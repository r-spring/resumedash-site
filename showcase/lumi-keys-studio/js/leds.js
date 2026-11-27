// Lumi Keys Studio - the light engine.
// One strip of N pixels, divided into four equal sections. In every format except the
// analyser, a section is one octave: low notes live at the left end, high notes at the
// right. A "format" is a complete mapping from dimensions of sound to dimensions of light.
window.LK = window.LK || {};
(function (LK) {
  'use strict';

  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };

  var state = {
    count: 400,
    sections: 4,
    startMidi: 36,          // C2 at the left end; four octaves to B5 at the right
    brightness: 0.85,
    format: 0,
    buf: new Float32Array(400 * 3),
    voices: [],
    hits: [],
    waves: [],
    paint: new Float32Array(400 * 3),
    peaks: new Float32Array(400),
    breath: 0,
    t: 0,
    loopPhase: 0,
    bpm: 120,
    playing: false
  };

  var DRUM_STYLE = {
    BD: { style: 'bloom', spread: 0.26, color: [1, 0.3, 0.09], decay: 0.5 },
    SD: { style: 'flash', spread: 0.34, color: [1, 0.92, 0.78], decay: 0.28 },
    CP: { style: 'flash', spread: 0.26, color: [1, 0.72, 0.85], decay: 0.3 },
    LT: { style: 'spot', spread: 0.07, color: [1, 0.5, 0.2], decay: 0.4 },
    HT: { style: 'spot', spread: 0.06, color: [1, 0.72, 0.3], decay: 0.34 },
    CH: { style: 'sparkle', spread: 0.16, color: [0.72, 0.93, 1], decay: 0.1 },
    OH: { style: 'sparkle', spread: 0.22, color: [0.5, 0.86, 1], decay: 0.45 },
    CB: { style: 'spot', spread: 0.04, color: [1, 0.9, 0.35], decay: 0.3 }
  };

  var FORMATS = [
    {
      id: 'score', name: 'SCORE',
      blurb: 'The strip reads like sheet music: every note sits at its own pitch, in its own instrument colour.',
      dims: [['Pitch', 'Position along the strip'], ['Instrument', 'Colour'], ['Loudness', 'Brightness'],
      ['Filter cutoff', 'Width of the glow'], ['Resonance', 'White core and ringing edges'], ['Release', 'How long it stays lit']]
    },
    {
      id: 'chroma', name: 'CHROMA',
      blurb: 'Colour follows the note name around the circle of fifths, so chords that agree sit in neighbouring hues.',
      dims: [['Note name', 'Hue (circle of fifths)'], ['Octave', 'Which section washes'], ['Timbre', 'Saturation'],
      ['Loudness', 'Brightness'], ['Resonance', 'Shimmer rate'], ['Drums', 'Colour temperature']]
    },
    {
      id: 'spectrum', name: 'SPECTRUM',
      blurb: 'A live analyser. Sections become frequency bands, so you see the whole mix, samples included.',
      dims: [['Frequency', 'Position (log scale)'], ['Band energy', 'Brightness'], ['Band', 'Hue, red to violet'],
      ['Peaks', 'White hold dots'], ['Filter sweep', 'A bright peak that travels']]
    },
    {
      id: 'ripple', name: 'RIPPLE',
      blurb: 'Every note drops a stone at its pitch. Waves run outward and meet in the middle of the strip.',
      dims: [['Pitch', 'Where the wave starts'], ['Tempo', 'Wave speed'], ['Release', 'Wave lifetime'],
      ['Resonance', 'Number of rings'], ['Filter cutoff', 'Sharpness of the wave front'], ['Kick', 'The whole strip breathes']]
    },
    {
      id: 'clock', name: 'BEAT CLOCK',
      blurb: 'Position is time, not pitch: one loop is painted across the strip and repaints itself every cycle.',
      dims: [['Position in the bar', 'Position on the strip'], ['Pitch', 'Hue'], ['Loudness', 'Brightness'],
      ['The loop itself', 'A standing picture'], ['Playhead', 'A white comet']]
    }
  ];

  function setCount(n) {
    n = Math.round(clamp(n, 60, 600));
    state.count = n;
    state.buf = new Float32Array(n * 3);
    state.paint = new Float32Array(n * 3);
    state.peaks = new Float32Array(n);
  }

  function posOf(midi) {
    return clamp((midi - state.startMidi + 0.5) / (12 * state.sections), 0, 1);
  }

  function hsl(h, s, l) {
    h = ((h % 1) + 1) % 1;
    var c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(((h * 6) % 2) - 1)), m = l - c / 2;
    var r, g, b, k = Math.floor(h * 6);
    if (k === 0) { r = c; g = x; b = 0; } else if (k === 1) { r = x; g = c; b = 0; }
    else if (k === 2) { r = 0; g = c; b = x; } else if (k === 3) { r = 0; g = x; b = c; }
    else if (k === 4) { r = x; g = 0; b = c; } else { r = c; g = 0; b = x; }
    return [r + m, g + m, b + m];
  }

  function hex2rgb(hex) {
    var h = hex.replace('#', ''), n = parseInt(h, 16);
    return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  }

  // A soft blob of light centred on p (0..1) that is `width` of the strip across.
  function splat(buf, p, width, col, amp) {
    var n = state.count;
    var c = p * (n - 1), w = Math.max(0.7, width * n * 0.5);
    var i0 = Math.max(0, Math.floor(c - w * 2.2)), i1 = Math.min(n - 1, Math.ceil(c + w * 2.2));
    for (var i = i0; i <= i1; i++) {
      var d = (i - c) / w, f = Math.exp(-d * d) * amp;
      if (f < 0.002) continue;
      buf[i * 3] += col[0] * f; buf[i * 3 + 1] += col[1] * f; buf[i * 3 + 2] += col[2] * f;
    }
  }

  function bandSplat(buf, p0, p1, col, amp) {
    var n = state.count;
    var i0 = Math.max(0, Math.floor(p0 * (n - 1))), i1 = Math.min(n - 1, Math.ceil(p1 * (n - 1)));
    for (var i = i0; i <= i1; i++) {
      buf[i * 3] += col[0] * amp; buf[i * 3 + 1] += col[1] * amp; buf[i * 3 + 2] += col[2] * amp;
    }
  }

  // ---------------------------------------------------------- event registration
  function noteLight(track, midi, vel, when, color) {
    var p = LK.audio.lightParams(track);
    state.voices.push({
      track: track, midi: midi, vel: vel == null ? 1 : vel, t0: when, tOff: null,
      a: p.a, d: p.d, s: p.s, r: p.r, col: hex2rgb(color), pos: posOf(midi), ph: Math.random() * 6.28
    });
    if (state.voices.length > 64) state.voices.shift();
  }
  function noteLightOff(track, midi, when) {
    for (var i = state.voices.length - 1; i >= 0; i--) {
      var v = state.voices[i];
      if (v.track === track && v.midi === midi && v.tOff == null) { v.tOff = when; return; }
    }
  }
  function drumLight(id, midi, vel, when) {
    var st = DRUM_STYLE[id] || DRUM_STYLE.SD;
    state.hits.push({ id: id, t0: when, vel: vel == null ? 1 : vel, pos: posOf(midi), st: st, seed: Math.random() * 1000 });
    if (state.hits.length > 48) state.hits.shift();
  }

  function levelOf(v, t) {
    if (t < v.t0) return 0;
    var e = t - v.t0, lv;
    if (e < v.a) lv = e / Math.max(v.a, 0.001);
    else {
      var sus = v.s + (1 - v.s) * Math.exp(-(e - v.a) / Math.max(v.d, 0.02));
      lv = sus;
    }
    if (v.tOff != null && t > v.tOff) {
      var off = t - v.tOff;
      lv *= Math.exp(-off / Math.max(v.r, 0.02));
    }
    return clamp(lv, 0, 1) * v.vel;
  }

  function prune(t) {
    state.voices = state.voices.filter(function (v) {
      return !(v.tOff != null && t - v.tOff > Math.max(v.r, 0.05) * 6) && (t - v.t0 < 30);
    });
    state.hits = state.hits.filter(function (h) { return t - h.t0 < h.st.decay * 3 + 0.4; });
    state.waves = state.waves.filter(function (w) { return t - w.t0 < w.life; });
  }

  // ---------------------------------------------------------- formats
  function fmtScore(buf, t) {
    var guide = 0.018;
    for (var s = 0; s < state.sections; s++) {                       // dim octave guides
      var p0 = s / state.sections, p1 = (s + 1) / state.sections;
      bandSplat(buf, p0 + 0.002, p1 - 0.002, [0.10, 0.12, 0.2], guide);
      splat(buf, p0, 0.004, [0.5, 0.5, 0.6], 0.05);
    }
    state.voices.forEach(function (v) {
      var lv = levelOf(v, t);
      if (lv < 0.004) return;
      var lp = LK.audio.lightParams(v.track);
      var w = 0.004 + lp.cutoff * 0.03;                              // open filter, wide glow
      splat(buf, v.pos, w, v.col, lv * 0.9);
      if (lp.reso > 0.25) {                                          // resonance rings out
        var ring = lp.reso * 0.45 * lv * (0.6 + 0.4 * Math.sin(t * (8 + lp.reso * 30) + v.ph));
        splat(buf, v.pos - w * 2.1, w * 0.5, v.col, ring);
        splat(buf, v.pos + w * 2.1, w * 0.5, v.col, ring);
        splat(buf, v.pos, 0.002, [1, 1, 1], lv * lp.reso * 0.5);
      }
    });
    drawHits(buf, t, 1);
  }

  function fmtChroma(buf, t) {
    state.voices.forEach(function (v) {
      var lv = levelOf(v, t);
      if (lv < 0.004) return;
      var lp = LK.audio.lightParams(v.track);
      var pc = ((v.midi % 12) + 12) % 12;
      var hue = ((pc * 7) % 12) / 12;                                 // circle of fifths
      var sat = clamp(1 - lp.cutoff * 0.5, 0.35, 1);
      var shim = 1 + lp.reso * 0.4 * Math.sin(t * (5 + lp.reso * 45) + v.ph);
      var col = hsl(hue, sat, 0.5);
      var sec = clamp(Math.floor((v.midi - state.startMidi) / 12), 0, state.sections - 1);
      bandSplat(buf, sec / state.sections + 0.003, (sec + 1) / state.sections - 0.003, col, lv * 0.11 * shim);
      splat(buf, v.pos, 0.012, col, lv * 0.95 * shim);
      splat(buf, v.pos, 0.003, [1, 1, 1], lv * 0.25);
    });
    drawHits(buf, t, 2);
  }

  function fmtSpectrum(buf, t, dt) {
    var data = LK.audio.spectrum();
    var n = state.count;
    if (!data) return;
    var ctx = LK.audio.ctx();
    var binHz = ctx.sampleRate / 2 / data.length;
    var fLow = 45, fHigh = 11000, span = Math.log2(fHigh / fLow);
    for (var i = 0; i < n; i++) {
      var p = i / (n - 1);
      var f = fLow * Math.pow(2, p * span);
      var b = f / binHz;
      var b0 = Math.floor(b), frac = b - b0;
      var v = 0;
      var hi = Math.min(data.length - 1, Math.max(b0 + 1, Math.floor((fLow * Math.pow(2, (p + 1 / n) * span)) / binHz)));
      for (var k = b0; k <= hi; k++) v = Math.max(v, data[Math.min(data.length - 1, k)] || 0);
      v = Math.max(v, (data[Math.min(data.length - 1, b0 + 1)] || 0) * frac);
      var e = clamp((v / 255 - 0.12) / 0.88, 0, 1);
      e = Math.pow(e, 1.6);
      var col = hsl(0.02 + p * 0.74, 0.95, 0.5);
      buf[i * 3] += col[0] * e; buf[i * 3 + 1] += col[1] * e; buf[i * 3 + 2] += col[2] * e;
      state.peaks[i] = Math.max(e, state.peaks[i] - dt * 0.55);
      if (state.peaks[i] > 0.05) {
        var pk = state.peaks[i] * 0.5;
        buf[i * 3] += pk; buf[i * 3 + 1] += pk; buf[i * 3 + 2] += pk;
      }
    }
  }

  function fmtRipple(buf, t, dt) {
    var beatSec = 60 / state.bpm;
    state.waves.forEach(function (w) {
      var age = t - w.t0;
      if (age < 0) return;
      var d = (age / beatSec) * w.speed;
      var fade = Math.max(0, 1 - age / w.life);
      var width = 0.004 + (1 - w.sharp) * 0.035;
      for (var r = 0; r <= w.rings; r++) {
        var dd = d - r * 0.045;
        if (dd < 0) continue;
        var amp = w.amp * fade * Math.pow(0.55, r);
        splat(buf, w.pos + dd, width, w.col, amp);
        splat(buf, w.pos - dd, width, w.col, amp);
      }
      splat(buf, w.pos, 0.006, w.col, w.amp * fade * 0.5);
    });
    if (state.breath > 0.002) {
      var n = state.count;
      for (var i = 0; i < n; i++) {
        var edge = 1 - Math.abs(i / (n - 1) * 2 - 1);
        var f = state.breath * (0.12 + edge * 0.22);
        buf[i * 3] += f; buf[i * 3 + 1] += f * 0.42; buf[i * 3 + 2] += f * 0.16;
      }
    }
    drawHits(buf, t, 3);
  }

  function fmtClock(buf, t, dt) {
    var n = state.count, decay = Math.exp(-dt * 0.9);
    for (var i = 0; i < n * 3; i++) state.paint[i] *= decay;
    var p = state.loopPhase;
    state.voices.forEach(function (v) {
      var age = t - v.t0;
      if (age > 0.06) return;                                        // paint once, at the hit
      var pc = ((v.midi % 12) + 12) % 12;
      var col = hsl(((pc * 7) % 12) / 12, 0.9, 0.5);
      splat(state.paint, p, 0.01, col, v.vel * 1.1);
    });
    state.hits.forEach(function (h) {
      var age = t - h.t0;
      if (age > 0.06 || age < 0) return;
      splat(state.paint, p, h.id === 'BD' ? 0.02 : 0.008, h.st.color, h.vel * (h.id === 'BD' ? 1.3 : 0.8));
    });
    for (var j = 0; j < n * 3; j++) buf[j] += state.paint[j];
    if (state.playing) {
      splat(buf, p, 0.006, [1, 1, 1], 0.85);
      splat(buf, p - 0.012, 0.01, [0.6, 0.75, 1], 0.25);
    }
    for (var s = 1; s < state.sections; s++) splat(buf, s / state.sections, 0.002, [0.35, 0.4, 0.55], 0.06);
  }

  function drawHits(buf, t, mode) {
    state.hits.forEach(function (h) {
      var age = t - h.t0;
      if (age < 0) return;
      var lv = h.vel * Math.exp(-age / h.st.decay);
      if (lv < 0.006) return;
      var col = h.st.color;
      if (mode === 2) {                                              // chroma: colour temperature
        var warm = h.pos < 0.5;
        col = warm ? [1, 0.45 + h.pos * 0.3, 0.12] : [0.55, 0.8, 1];
      }
      if (h.st.style === 'bloom') {
        bandSplat(buf, 0, h.st.spread, col, lv * 0.55);
        splat(buf, h.pos, h.st.spread * 0.5, col, lv);
        if (mode === 3) state.breath = Math.max(state.breath, lv);
      } else if (h.st.style === 'flash') {
        splat(buf, 0.5, h.st.spread, col, lv * 0.6);
        splat(buf, h.pos, 0.02, col, lv);
      } else if (h.st.style === 'sparkle') {
        var n = 9;
        for (var i = 0; i < n; i++) {
          var rnd = Math.sin((h.seed + i * 17.3)) * 0.5 + 0.5;
          var p = clamp(h.pos - h.st.spread / 2 + rnd * h.st.spread, 0, 1);
          splat(buf, p, 0.0035, col, lv * (0.4 + rnd * 0.8));
        }
      } else {
        splat(buf, h.pos, h.st.spread, col, lv);
      }
    });
  }

  function idle(buf, t) {
    var n = state.count;
    for (var i = 0; i < n; i++) {
      var p = i / (n - 1);
      var w = 0.5 + 0.5 * Math.sin(p * 9 - t * 0.7);
      var w2 = 0.5 + 0.5 * Math.sin(p * 3 + t * 0.35);
      var f = 0.028 * w * w2 + 0.012;
      var col = hsl(0.58 + p * 0.22 + Math.sin(t * 0.2) * 0.05, 0.75, 0.5);
      buf[i * 3] += col[0] * f; buf[i * 3 + 1] += col[1] * f; buf[i * 3 + 2] += col[2] * f;
    }
    for (var s = 1; s < state.sections; s++) splat(buf, s / state.sections, 0.002, [0.4, 0.45, 0.6], 0.05);
  }

  // ---------------------------------------------------------- frame
  function update(t, dt, loopPhase, bpm, playing) {
    state.t = t; state.loopPhase = loopPhase; state.bpm = bpm; state.playing = playing;
    var buf = state.buf, n = state.count;
    for (var i = 0; i < n * 3; i++) buf[i] = 0;
    prune(t);
    state.breath *= Math.exp(-dt * 3.2);

    var anySound = state.voices.length || state.hits.length || state.waves.length;
    var f = FORMATS[state.format].id;
    if (f === 'score') fmtScore(buf, t);
    else if (f === 'chroma') fmtChroma(buf, t);
    else if (f === 'spectrum') fmtSpectrum(buf, t, dt);
    else if (f === 'ripple') fmtRipple(buf, t, dt);
    else if (f === 'clock') fmtClock(buf, t, dt);
    if (!anySound && !playing && f !== 'spectrum') idle(buf, t);

    var b = state.brightness;
    for (var k = 0; k < n * 3; k++) buf[k] = clamp(buf[k] * b, 0, 1);
    return buf;
  }

  // Waves are spawned by the app on every note, so RIPPLE has something to run.
  function wave(track, midi, vel, when, color) {
    var lp = LK.audio.lightParams(track);
    state.waves.push({
      pos: posOf(midi), t0: when, col: hex2rgb(color), amp: 0.5 + vel * 0.6,
      speed: 0.26, life: 0.7 + lp.d * 1.6 + lp.r * 2, sharp: lp.cutoff,
      rings: Math.round(lp.reso * 3)
    });
    if (state.waves.length > 40) state.waves.shift();
  }

  // Estimated draw: 20 mA per channel at full, plus 1 mA quiescent per pixel.
  function milliamps() {
    var sum = 0, n = state.count;
    for (var i = 0; i < n * 3; i++) sum += state.buf[i];
    return Math.round(sum * 20 + n);
  }

  LK.leds = {
    state: state, FORMATS: FORMATS, setCount: setCount, posOf: posOf,
    noteLight: noteLight, noteLightOff: noteLightOff, drumLight: drumLight, wave: wave,
    update: update, milliamps: milliamps, hsl: hsl
  };
})(window.LK);
