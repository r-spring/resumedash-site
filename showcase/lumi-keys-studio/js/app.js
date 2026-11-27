// Lumi Keys Studio - transport, looper, panel switching and the frame loop.
// The looper stores note events, never audio, because that is what the instrument's
// microcontroller can afford: a two bar loop of sixteen notes is about 200 bytes.
window.LK = window.LK || {};
(function (LK) {
  'use strict';

  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var DRUM_IDS = ['BD', 'SD', 'CP', 'LT', 'HT', 'CH', 'OH', 'CB'];

  var S = {
    bpm: 112, swing: 0.14, bars: 2, playing: false, rec: false, metro: false,
    quant: 1,                      // 0 off, 1 = 1/16, 2 = 1/8
    startTime: 0, schedFrom: 0,
    panel: 0, panelFrom: -1, panelT: 0,
    armed: 'acid',
    pattern: [[], [], [], []],     // four drum patterns, each 8 rows x 16 steps
    patSel: 0,
    drumRow: 0,
    loops: { acid: [], poly: [], lead: [], fm: [], pads: [] },
    takes: { acid: 0, poly: 0, lead: 0, fm: 0, pads: 0 },
    patSnapshot: null,
    held: { acid: {}, poly: {}, lead: {}, fm: {}, drums: {}, pads: {} },
    recStart: {},
    padHit: new Float32Array(16),
    drumHitLevel: new Float32Array(8),
    step: -1,
    message: '', messageT: 0
  };

  for (var p = 0; p < 4; p++) for (var r = 0; r < 8; r++) S.pattern[p][r] = new Array(16).fill(0);

  var TRACK_COLOR = {};
  function trackColor(id) {
    if (!TRACK_COLOR[id]) {
      LK.audio.TRACKS.forEach(function (t) { TRACK_COLOR[t.id] = t.color; });
    }
    return TRACK_COLOR[id] || '#ffb020';
  }

  // ------------------------------------------------------------------ timing
  function spb() { return 60 / S.bpm; }
  function loopBeats() { return S.bars * 4; }
  function beatTime(b) { return S.startTime + b * spb(); }
  function beatNow() { return LK.audio.ready() ? (LK.audio.now() - S.startTime) / spb() : 0; }
  function loopPhase() {
    if (!S.playing) return 0;
    var b = beatNow(), lb = loopBeats();
    return ((b % lb) + lb) % lb / lb;
  }
  function quantize(b) {
    if (S.quant === 0) return b;
    var div = S.quant === 1 ? 4 : 2;
    return Math.round(b * div) / div;
  }

  function setBpm(v) {
    v = clamp(Math.round(v), 60, 190);
    if (S.playing && LK.audio.ready()) {
      var b = beatNow();
      S.bpm = v;
      S.startTime = LK.audio.now() - b * spb();
    } else S.bpm = v;
    LK.audio.setTempo(S.bpm);
  }

  function play() {
    LK.audio.init();
    if (S.playing) return;
    S.startTime = LK.audio.now() + 0.06;
    S.schedFrom = 0;
    S.playing = true;
    LK.audio.setTempo(S.bpm);
  }
  function stop() {
    S.playing = false; S.rec = false; S.step = -1;
    LK.audio.allOff();
  }
  function toggleRec() {
    if (!S.rec) {
      LK.audio.init();
      if (!S.playing) play();
      S.rec = true;
      S.patSnapshot = JSON.parse(JSON.stringify(S.pattern[S.patSel]));
      if (S.loops[S.armed]) S.takes[S.armed]++;
      note('REC on ' + S.armed.toUpperCase());
    } else S.rec = false;
  }
  function note(msg) { S.message = msg; S.messageT = performance.now(); }

  // ------------------------------------------------------------------ scheduling
  function scheduleRange(b0, b1) {
    var lb = loopBeats();

    // drums: sixteen steps per bar, the pattern repeats every bar
    var s0 = Math.ceil(b0 * 4 - 1e-9), s1 = Math.floor((b1 * 4) - 1e-9);
    for (var si = s0; si <= s1; si++) {
      var stepInBar = ((si % 16) + 16) % 16;
      var swingOff = (si % 2) ? S.swing * 0.5 * 0.25 : 0;
      var when = beatTime(si / 4 + swingOff);
      var pat = S.pattern[S.patSel];
      for (var r = 0; r < 8; r++) {
        var v = pat[r][stepInBar];
        if (!v) continue;
        var id = DRUM_IDS[r];
        LK.audio.drumHit(id, v === 2 ? 1 : 0.8, when, v === 2);
        LK.leds.drumLight(id, LK.audio.DRUMS[r].midi, v === 2 ? 1 : 0.75, when);
        // hats fire too often to each drop a ripple; the rest do
        if (id !== 'CH' && id !== 'OH') LK.leds.wave('drums', LK.audio.DRUMS[r].midi, v === 2 ? 1 : 0.7, when, trackColor('drums'));
      }
      if (S.metro && si % 4 === 0) LK.audio.metroClick(when, stepInBar === 0);
    }

    // instrument loops
    Object.keys(S.loops).forEach(function (tr) {
      var evs = S.loops[tr];
      if (!evs.length) return;
      var cyc = Math.floor(b0 / lb);
      for (var c = cyc; c <= cyc + 1; c++) {
        for (var i = 0; i < evs.length; i++) {
          var e = evs[i], occ = c * lb + e.beat;
          if (occ < b0 || occ >= b1) continue;
          if (e.skipAbs != null && Math.abs(occ - e.skipAbs) < 1e-6) continue;
          var when = beatTime(occ);
          LK.audio.noteOn(tr, e.midi, e.vel, when, { accent: e.accent, slide: e.slide });
          var dur = Math.max(0.05, e.len * spb());
          if (tr !== 'pads') LK.audio.noteOff(tr, e.midi, when + dur);
          // a pad has no pitch, so it gets a fixed place on the strip instead
          var lmidi = tr === 'pads' ? 36 + e.midi * 3 : e.midi;
          LK.leds.noteLight(tr, lmidi, e.vel, when, trackColor(tr));
          var vs = LK.leds.state.voices;
          vs[vs.length - 1].tOff = when + dur;
          LK.leds.wave(tr, lmidi, e.vel, when, trackColor(tr));
        }
      }
    });
  }

  function tick() {
    if (!S.playing || !LK.audio.ready()) return;
    var ahead = LK.audio.now() + 0.12;
    var bAhead = (ahead - S.startTime) / spb();
    // a backgrounded tab stops the frame loop; do not dump the missed beats out at once
    if (bAhead - S.schedFrom > 2) S.schedFrom = bAhead - 0.05;
    if (bAhead > S.schedFrom) {
      scheduleRange(S.schedFrom, bAhead);
      S.schedFrom = bAhead;
    }
    S.step = Math.floor(((beatNow() * 4) % 16 + 16) % 16);
  }

  // ------------------------------------------------------------------ live play
  function liveNoteOn(track, midi, vel, opts) {
    LK.audio.init();
    opts = opts || {};
    var chordAdd = [];
    if (track === 'poly' && LK.audio.params.poly.chord > 0) {
      chordAdd = [[], [7], [3, 7], [4, 7]][LK.audio.params.poly.chord];
    }
    LK.audio.noteOn(track, midi, vel, 0, opts);
    LK.leds.noteLight(track, midi, vel, LK.audio.now(), trackColor(track));
    LK.leds.wave(track, midi, vel, LK.audio.now(), trackColor(track));
    chordAdd.forEach(function (iv) {
      LK.audio.noteOn(track, midi + iv, vel * 0.8, 0, opts);
      LK.leds.noteLight(track, midi + iv, vel * 0.8, LK.audio.now(), trackColor(track));
    });
    S.held[track][midi] = 1;
    if (S.rec && S.playing && S.loops[track]) {
      S.recStart[track + ':' + midi] = { abs: beatNow(), vel: vel, accent: !!opts.accent, slide: !!opts.slide, chord: chordAdd };
    }
  }

  function liveNoteOff(track, midi) {
    LK.audio.noteOff(track, midi, 0);
    LK.leds.noteLightOff(track, midi, LK.audio.now());
    delete S.held[track][midi];
    if (track === 'poly' && LK.audio.params.poly.chord > 0) {
      [[], [7], [3, 7], [4, 7]][LK.audio.params.poly.chord].forEach(function (iv) {
        LK.audio.noteOff(track, midi + iv, 0);
        LK.leds.noteLightOff(track, midi + iv, LK.audio.now());
      });
    }
    var key = track + ':' + midi, st = S.recStart[key];
    if (st) {
      delete S.recStart[key];
      var lb = loopBeats();
      var len = Math.max(0.12, beatNow() - st.abs);
      var qAbs = quantize(st.abs);
      var beat = ((qAbs % lb) + lb) % lb;
      S.loops[track].push({
        beat: beat, midi: midi, vel: st.vel, len: Math.min(len, lb),
        accent: st.accent, slide: st.slide, take: S.takes[track], skipAbs: qAbs
      });
      if (st.chord && st.chord.length) {
        st.chord.forEach(function (iv) {
          S.loops[track].push({ beat: beat, midi: midi + iv, vel: st.vel * 0.8, len: Math.min(len, lb), take: S.takes[track], skipAbs: qAbs });
        });
      }
      S.loops[track].sort(function (a, b) { return a.beat - b.beat; });
    }
  }

  function hitDrum(row, accent) {
    LK.audio.init();
    var id = DRUM_IDS[row];
    LK.audio.drumHit(id, accent ? 1 : 0.85, 0, accent);
    LK.leds.drumLight(id, LK.audio.DRUMS[row].midi, accent ? 1 : 0.8, LK.audio.now());
    LK.leds.wave('drums', LK.audio.DRUMS[row].midi, accent ? 1 : 0.8, LK.audio.now(), trackColor('drums'));
    if (id !== 'CH' && id !== 'OH') LK.leds.wave('drums', LK.audio.DRUMS[row].midi, accent ? 1 : 0.8, LK.audio.now(), trackColor('drums'));
    S.drumHitLevel[row] = 1;
    if (S.rec && S.playing) {
      var st = Math.round(beatNow() * 4);
      S.pattern[S.patSel][row][((st % 16) + 16) % 16] = accent ? 2 : 1;
    }
  }

  function hitPad(i) {
    LK.audio.init();
    LK.audio.padTrigger(i, 1, 0);
    S.padHit[i] = 1;
    var midi = 36 + i * 3;
    LK.leds.noteLight('pads', midi, 1, LK.audio.now(), trackColor('pads'));
    var vs = LK.leds.state.voices; vs[vs.length - 1].tOff = LK.audio.now() + 0.25;
    LK.leds.wave('pads', midi, 1, LK.audio.now(), trackColor('pads'));
    if (S.rec && S.playing) {
      var lb = loopBeats(), qAbs = quantize(beatNow());
      S.loops.pads.push({ beat: ((qAbs % lb) + lb) % lb, midi: i, vel: 1, len: 0.25, take: S.takes.pads, skipAbs: qAbs });
    }
  }

  function clearTrack(tr) {
    if (tr === 'drums') { for (var r = 0; r < 8; r++) S.pattern[S.patSel][r].fill(0); }
    else S.loops[tr] = [];
    note('CLEARED ' + tr.toUpperCase());
  }
  function undoTrack(tr) {
    if (tr === 'drums') {
      if (S.patSnapshot) S.pattern[S.patSel] = JSON.parse(JSON.stringify(S.patSnapshot));
      return;
    }
    var t = S.takes[tr];
    S.loops[tr] = S.loops[tr].filter(function (e) { return e.take !== t; });
    S.takes[tr] = Math.max(0, t - 1);
    note('UNDO ' + tr.toUpperCase());
  }

  // A one bar acid line, in the same shape a 303 sequencer makes: mostly sixteenths,
  // a couple of slides, a couple of accents, notes from one minor pentatonic.
  function generateAcid() {
    var scale = [0, 3, 5, 7, 10], root = 36;
    var evs = [], lb = loopBeats();
    for (var s = 0; s < lb * 4; s++) {
      if (Math.random() < 0.32) continue;
      var deg = scale[Math.floor(Math.random() * scale.length)];
      var oct = Math.random() < 0.22 ? 12 : 0;
      evs.push({
        beat: s / 4, midi: root + deg + oct, vel: 0.9, len: Math.random() < 0.3 ? 0.5 : 0.23,
        accent: Math.random() < 0.25, slide: Math.random() < 0.22, take: ++S.takes.acid
      });
    }
    S.loops.acid = evs;
    note('ACID LINE GENERATED');
  }

  // ------------------------------------------------------------------ demo content
  function loadDemo() {
    var pat = S.pattern[0];
    [0, 4, 8, 12].forEach(function (s) { pat[0][s] = s === 0 ? 2 : 1; });          // kick
    [4, 12].forEach(function (s) { pat[1][s] = 1; });                              // snare
    pat[2][12] = 1;                                                                // clap
    [2, 6, 10, 14].forEach(function (s) { pat[5][s] = 1; });                       // closed hat
    [7, 15].forEach(function (s) { pat[6][s] = 1; });                              // open hat
    pat[4][10] = 1;

    var acid = [[0, 36, 1, 0], [0.25, 48, 0, 1], [0.75, 39, 0, 0], [1, 36, 0, 0], [1.5, 43, 1, 0],
    [2, 36, 0, 0], [2.25, 46, 0, 1], [2.75, 39, 0, 0], [3.25, 36, 1, 0], [3.75, 34, 0, 0],
    [4, 36, 1, 0], [4.5, 48, 0, 1], [5, 39, 0, 0], [5.5, 43, 0, 0], [6, 46, 1, 0],
    [6.5, 39, 0, 0], [7, 36, 0, 0], [7.5, 34, 0, 1]];
    S.loops.acid = acid.map(function (a) {
      return { beat: a[0], midi: a[1], vel: 0.9, len: 0.22, accent: !!a[2], slide: !!a[3], take: 1 };
    });
    S.takes.acid = 1;

    [[0, 48, [0, 3, 7, 10]], [2, 56, [0, 3, 7, 10]], [4, 51, [0, 4, 7, 11]], [6, 53, [0, 3, 7, 10]]]
      .forEach(function (ch) {
        ch[2].forEach(function (iv) {
          S.loops.poly.push({ beat: ch[0], midi: ch[1] + iv, vel: 0.65, len: 1.85, take: 1 });
        });
      });
    S.takes.poly = 1;
  }

  // ------------------------------------------------------------------ canvas plumbing
  var cv, g, scale = 1, dpr = 1;
  var pointers = {};

  function resize() {
    var wrap = document.getElementById('screen-wrap');
    var w = wrap.clientWidth;
    var h = w * LK.ui.H / LK.ui.W;
    dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    cv.style.width = w + 'px'; cv.style.height = h + 'px';
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    scale = (w * dpr) / LK.ui.W;
    var sc = document.getElementById('strip');
    var sw = sc.clientWidth, sh = sc.clientHeight;
    sc.width = Math.round(sw * dpr); sc.height = Math.round(sh * dpr);
  }

  function toLogical(ev) {
    var r = cv.getBoundingClientRect();
    return {
      x: (ev.clientX - r.left) / r.width * LK.ui.W,
      y: (ev.clientY - r.top) / r.height * LK.ui.H
    };
  }

  function widgetsNow() {
    return LK.panels.header().concat(LK.panels.list[S.panel].widgets);
  }

  function onDown(ev) {
    ev.preventDefault();
    LK.audio.init();
    var p = toLogical(ev), ws = widgetsNow();
    for (var i = ws.length - 1; i >= 0; i--) {
      var w = ws[i];
      if (w.hit && w.hit(p.x, p.y)) {
        var h = w.down(p.x, p.y, ev.pointerId);
        pointers[ev.pointerId] = h;
        cv.setPointerCapture(ev.pointerId);
        return;
      }
    }
    if (p.y > 34) {                       // nothing under the finger: swipe between panels
      pointers[ev.pointerId] = swipeHandler(p.x);
      cv.setPointerCapture(ev.pointerId);
    }
  }
  function onMove(ev) {
    var h = pointers[ev.pointerId];
    if (!h) return;
    var p = toLogical(ev);
    h.move(p.x, p.y);
  }
  function onUp(ev) {
    var h = pointers[ev.pointerId];
    if (!h) return;
    var p = toLogical(ev);
    h.up(p.x, p.y);
    delete pointers[ev.pointerId];
  }
  function swipeHandler(x0) {
    var moved = 0;
    return {
      move: function (mx) { moved = mx - x0; },
      up: function () {
        if (moved < -45) gotoPanel(S.panel + 1);
        else if (moved > 45) gotoPanel(S.panel - 1);
      }
    };
  }

  function gotoPanel(i) {
    var n = LK.panels.list.length;
    i = ((i % n) + n) % n;
    if (i === S.panel) return;
    S.panelFrom = S.panel;
    S.panelT = performance.now();
    S.panel = i;
    var tr = LK.panels.list[i].track;
    if (tr && tr !== 'drums') S.armed = tr;
    else if (tr === 'drums') S.armed = 'drums';
    LK.ui.active = null;
  }

  // ------------------------------------------------------------------ strip render
  var stripGlow;
  function drawStrip(buf) {
    var sc = document.getElementById('strip'), sg = sc.getContext('2d');
    var w = sc.width, h = sc.height, n = LK.leds.state.count;
    sg.clearRect(0, 0, w, h);
    sg.fillStyle = '#07080b';
    sg.fillRect(0, 0, w, h);
    var pad = 10 * dpr, usable = w - pad * 2;
    var step = usable / n, dot = Math.max(1.4 * dpr, Math.min(step * 0.62, 7 * dpr));
    var cy = h * 0.5;

    if (!stripGlow) stripGlow = document.createElement('canvas');
    if (stripGlow.width !== w || stripGlow.height !== h) { stripGlow.width = w; stripGlow.height = h; }
    var gg = stripGlow.getContext('2d');
    gg.clearRect(0, 0, w, h);

    for (var i = 0; i < n; i++) {
      var r = buf[i * 3], gr = buf[i * 3 + 1], b = buf[i * 3 + 2];
      var x = pad + (i + 0.5) * step;
      var lum = Math.max(r, Math.max(gr, b));
      var col = 'rgb(' + Math.round(clamp(r, 0, 1) * 255) + ',' + Math.round(clamp(gr, 0, 1) * 255) + ',' + Math.round(clamp(b, 0, 1) * 255) + ')';
      gg.fillStyle = col;
      gg.globalAlpha = Math.min(1, 0.25 + lum);
      gg.beginPath(); gg.arc(x, cy, dot / 2, 0, 6.2832); gg.fill();
      if (lum > 0.03) {
        gg.globalAlpha = Math.min(0.85, lum);
        gg.beginPath(); gg.arc(x, cy, dot * 1.6, 0, 6.2832); gg.fill();
      }
    }
    gg.globalAlpha = 1;
    sg.save();
    sg.filter = 'blur(' + (5 * dpr) + 'px)';
    sg.globalCompositeOperation = 'lighter';
    sg.drawImage(stripGlow, 0, 0);
    sg.filter = 'none';
    sg.drawImage(stripGlow, 0, 0);
    sg.restore();

    // octave boundaries and labels
    sg.globalAlpha = 1;
    sg.strokeStyle = 'rgba(255,255,255,0.13)';
    sg.lineWidth = 1 * dpr;
    for (var s = 1; s < LK.leds.state.sections; s++) {
      var sx = pad + usable * s / LK.leds.state.sections;
      sg.beginPath(); sg.moveTo(sx, h * 0.12); sg.lineTo(sx, h * 0.88); sg.stroke();
    }
  }

  // ------------------------------------------------------------------ frame
  var lastT = 0;
  function frame(ts) {
    requestAnimationFrame(frame);
    var t = ts / 1000, dt = Math.min(0.05, t - lastT || 0.016);
    lastT = t;
    tick();

    for (var i = 0; i < 16; i++) S.padHit[i] *= Math.exp(-dt * 6);
    for (var d = 0; d < 8; d++) S.drumHitLevel[d] *= Math.exp(-dt * 7);

    var at = LK.audio.ready() ? LK.audio.now() : t;
    var buf = LK.leds.update(at, dt, loopPhase(), S.bpm, S.playing);
    drawStrip(buf);
    LK.dom.tick(buf);

    g.save();
    g.setTransform(scale, 0, 0, scale, 0, 0);
    g.clearRect(0, 0, LK.ui.W, LK.ui.H);
    LK.panels.drawShell(g, t);
    var anim = Math.min(1, (performance.now() - S.panelT) / 220);
    var ease = 1 - Math.pow(1 - anim, 3);
    g.save();
    g.beginPath(); g.rect(0, 30, LK.ui.W, LK.ui.H - 30); g.clip();
    if (S.panelFrom >= 0 && anim < 1) {
      var dir = S.panel > S.panelFrom || (S.panelFrom === LK.panels.list.length - 1 && S.panel === 0) ? 1 : -1;
      g.save(); g.translate(-dir * ease * LK.ui.W, 0);
      LK.panels.drawPanel(g, LK.panels.list[S.panelFrom], t);
      g.restore();
      g.save(); g.translate(dir * (1 - ease) * LK.ui.W, 0);
      LK.panels.drawPanel(g, LK.panels.list[S.panel], t);
      g.restore();
    } else {
      S.panelFrom = -1;
      LK.panels.drawPanel(g, LK.panels.list[S.panel], t);
    }
    g.restore();
    LK.panels.drawHeader(g, t);
    if (!LK.audio.ready()) LK.panels.drawSplash(g, t);
    g.restore();
  }

  // ------------------------------------------------------------------ computer keyboard
  var KEYMAP = { a: 0, w: 1, s: 2, e: 3, d: 4, f: 5, t: 6, g: 7, y: 8, h: 9, u: 10, j: 11, k: 12, o: 13, l: 14, p: 15, ';': 16 };
  var kbOct = 0, kbDown = {};
  function keyDown(ev) {
    if (ev.repeat) return;
    var k = ev.key.toLowerCase();
    if (k === ' ') { ev.preventDefault(); S.playing ? stop() : play(); return; }
    if (k === 'r') { toggleRec(); return; }
    if (k === 'arrowright') { gotoPanel(S.panel + 1); return; }
    if (k === 'arrowleft') { gotoPanel(S.panel - 1); return; }
    if (k === 'z') { kbOct--; return; }
    if (k === 'x') { kbOct++; return; }
    var panel = LK.panels.list[S.panel];
    if (panel.track === 'drums' && '12345678'.indexOf(k) >= 0) { hitDrum(+k - 1, ev.shiftKey); return; }
    if (panel.track === 'pads' && KEYMAP[k] != null && KEYMAP[k] < 16) { hitPad(KEYMAP[k]); return; }
    if (KEYMAP[k] == null || !panel.keyboard) return;
    var midi = panel.keyboard.start + KEYMAP[k] + kbOct * 12;
    if (kbDown[k]) return;
    kbDown[k] = midi;
    liveNoteOn(panel.track, midi, 0.85, { accent: ev.shiftKey, slide: ev.altKey });
  }
  function keyUp(ev) {
    var k = ev.key.toLowerCase(), panel = LK.panels.list[S.panel];
    if (kbDown[k] != null && panel.track) { liveNoteOff(panel.track, kbDown[k]); delete kbDown[k]; }
  }

  function boot() {
    cv = document.getElementById('screen');
    g = cv.getContext('2d');
    LK.panels.build();
    loadDemo();
    resize();
    window.addEventListener('resize', resize);
    cv.addEventListener('pointerdown', onDown);
    cv.addEventListener('pointermove', onMove);
    cv.addEventListener('pointerup', onUp);
    cv.addEventListener('pointercancel', onUp);
    cv.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    window.addEventListener('keydown', keyDown);
    window.addEventListener('keyup', keyUp);
    LK.dom.build();
    requestAnimationFrame(frame);
  }

  LK.app = {
    S: S, DRUM_IDS: DRUM_IDS, boot: boot, play: play, stop: stop, toggleRec: toggleRec,
    setBpm: setBpm, gotoPanel: gotoPanel, liveNoteOn: liveNoteOn, liveNoteOff: liveNoteOff,
    hitDrum: hitDrum, hitPad: hitPad, clearTrack: clearTrack, undoTrack: undoTrack,
    generateAcid: generateAcid, loopBeats: loopBeats, beatNow: beatNow, loopPhase: loopPhase,
    trackColor: trackColor, note: note, resize: resize
  };
  window.addEventListener('DOMContentLoaded', boot);
})(window.LK);
