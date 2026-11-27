/*
 * Touch Light Instrument: a simulated Light Studio screen driving a simulated WS2812B strip.
 *
 * The effects engine below is a JavaScript port of the firmware's C++ (wled-touch-remote):
 *   src/effects.cpp         effects_render(): all 21 effect IDs, line for line
 *   src/led_renderer.cpp    LedRenderer::render(): sections, scratch pool, mirror/reverse, levels
 *   include/engine_math.h   speed_rate, advance_phase, pattern_step, source_index, scale_channel
 *   src/state_logic.cpp     led_state_normalize, led_state_resize (presets authored for 50 LEDs)
 *   src/presets.cpp         the 18 built-in presets (names, ranges, colours, speeds, intensities)
 *   src/led_state.cpp       EFFECT_NAMES / EFFECT_HINTS
 *   include/led_config.h    led_cap_for (supply brightness cap, shown as a number)
 *   src/studio/drums.cpp    the RHYTHM drum voices (808 / 909 models), ported to a ScriptProcessor
 *   src/studio/groove.cpp   step timing: 16ths, swing on odd steps, 0.8 velocity, defaults
 * Browser-only additions: the canvas drawing, the master speed offset, and the example beat.
 */
(function () {
  "use strict";

  /* ------------------------------------------------------------------ engine (ported) */
  var LED_MAX = 1000, MAX_SECTIONS = 8, PATTERN_STEPS = 16;
  var FX = { SOLID: 0, GRADIENT: 1, RAINBOW: 2, BREATHE: 3, CHASE: 4, THEATER: 5, SCANNER: 6, WIPE: 7,
    SPARKLE: 8, TWINKLE: 9, METEOR: 10, FIRE: 11, ICE: 12, CANDLE: 13, PLASMA: 14, PULSE: 15,
    STROBE: 16, TWOTONE: 17, METER: 18, OFF: 19, PATTERN: 20 };
  var EFFECT_NAMES = ["Solid", "Gradient", "Rainbow", "Breathe", "Chase", "Theatre chase", "Scanner", "Colour wipe",
    "Sparkle", "Twinkle", "Meteor", "Fire", "Ice", "Candle", "Plasma", "Pulse centre",
    "Soft strobe", "Two-tone", "Level meter", "Off", "Pattern"];
  var EFFECT_HINTS = ["One colour (A).", "A to B, drifting with speed.", "Intensity = rainbows per section.",
    "A fades in and out. Intensity raises the floor.", "Comet of A. Intensity = tail.",
    "Every third LED marches. A on dim B.", "A bar of A bounces end to end.", "Fills with A, wipes to B.",
    "Random flashes of A. Intensity = how many.", "Soft stars between A and B.", "A streaks with a sputtering trail.",
    "Heat rises from the section start.", "Fire in blues and whites.", "Warm flicker of A, no travel.",
    "Two waves interfere between A and B.", "Rings of A expand from the middle.", "Quick flashes of A over a dim rest.",
    "Halves alternate A and B.", "Bouncing bar, green to A.", "Section stays dark.",
    "Paint 8 or 16 colours. Repeat, drift or mirror."];
  var DEFAULT_PATTERN = [0xff6a00, 0xff9a30, 0xffd28a, 0xc060ff, 0x2040ff, 0x40a0ff, 0x20d0c0, 0x000000,
    0xff6a00, 0xff9a30, 0xffd28a, 0xc060ff, 0x2040ff, 0x40a0ff, 0x20d0c0, 0x000000];

  function rgb(hex) { return [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255]; }
  function frac(x) { return x - Math.floor(x); }
  function rnd() { return Math.floor(Math.random() * 10000) / 10000; }           // random(10000) / 10000.0f
  function random(a, b) {                                                          // Arduino random()
    if (b === undefined) { b = a; a = 0; }
    if (b <= a) return a;
    return a + Math.floor(Math.random() * (b - a));
  }
  function clamp01(m) { return Math.max(0, Math.min(m, 1)); }

  // include/engine_math.h
  function speed_rate(speed) { return Math.pow(2, (speed - 128) / 64); }
  function pattern_step(pixel, length, steps, repeats, phase, move) {
    if (!length) return 0;
    steps = steps === 16 ? 16 : 8;
    repeats = repeats < 1 ? 1 : (repeats > 16 ? 16 : repeats);
    var spatial = Math.floor(pixel * steps * repeats / length);
    var drift = move ? Math.floor(Math.floor(phase * steps * 0.2) % steps) : 0;
    return (spatial + drift) % steps;
  }
  function source_index(pixel, length, mirror, reverse) {
    var rendered = mirror ? (length + 1) >> 1 : length;
    var source = mirror && pixel >= rendered ? length - 1 - pixel : pixel;
    return reverse ? rendered - 1 - source : source;
  }
  function scale_channel(v, gain) { return Math.floor(v * gain / 255); }

  // NeoPixelBus HslColor -> RgbColor
  function hue2rgb(p, q, t) {
    if (t < 0) t += 1; if (t > 1) t -= 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  }
  function hsl(h, s, l, o, i) {
    var q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
    o[i * 3] = hue2rgb(p, q, h + 1 / 3) * 255;
    o[i * 3 + 1] = hue2rgb(p, q, h) * 255;
    o[i * 3 + 2] = hue2rgb(p, q, h - 1 / 3) * 255;
  }

  // Colour helpers from src/effects.cpp. o is a Uint8Array of RGB triples (float -> uint8 truncates, as in C++).
  function put(o, i, r, g, b) { o[i * 3] = r; o[i * 3 + 1] = g; o[i * 3 + 2] = b; }
  function putSc(o, i, c, m) { m = clamp01(m); put(o, i, c[0] * m, c[1] * m, c[2] * m); }
  function mixc(a, b, k) { return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; }
  function putHeat(o, i, h) { if (h < 85) put(o, i, h * 3, 0, 0); else if (h < 170) put(o, i, 255, (h - 85) * 3, 0); else put(o, i, 255, 255, (h - 170) * 3); }
  function putIce(o, i, h) { if (h < 85) put(o, i, 0, 0, h * 3); else if (h < 170) put(o, i, 0, (h - 85) * 3, 255); else put(o, i, (h - 170) * 3, 255, 255); }

  // FxPool: per-LED scratch shared by all sections, sliced per section (z.off) plus per-section acc/init (z.k).
  function newPool() {
    return { f1: new Float32Array(LED_MAX), f2: new Float32Array(LED_MAX), h: new Uint8Array(LED_MAX),
      acc: new Float32Array(MAX_SECTIONS), init: new Uint8Array(MAX_SECTIONS) };
  }

  function fx_fire_steps(s, dt, n, P, off, k) {
    P.acc[k] += dt * 35;
    var h = P.h;
    while (P.acc[k] >= 1) {
      P.acc[k] -= 1;
      var cooling = 40 + ((255 - s.inten) >> 2);
      var i;
      for (i = 0; i < n; i++) { var c = random(0, Math.floor((cooling * 10) / n) + 2); h[off + i] = h[off + i] > c ? h[off + i] - c : 0; }
      for (i = n - 1; i >= 2; i--) h[off + i] = Math.floor((h[off + i - 1] + h[off + i - 2] * 2) / 3);
      if (random(255) < 120) { var y = random(0, n < 7 ? n : 7); var v = h[off + y] + random(160, 255); h[off + y] = v > 255 ? 255 : v; }
    }
  }

  function effects_render(s, t, dt, o, n, P, off, k) {
    if (!n) return;
    dt = Math.max(dt, 0);
    var A = s.a, B = s.b, i, f1 = P.f1, f2 = P.f2;
    switch (s.fx) {
      case FX.SOLID: for (i = 0; i < n; i++) put(o, i, A[0], A[1], A[2]); break;
      case FX.GRADIENT: { var goff = t * 0.04; for (i = 0; i < n; i++) { var gk = frac(i / (n > 1 ? n - 1 : 1) + goff); var gc = mixc(A, B, gk < 0.5 ? gk * 2 : 2 - gk * 2); put(o, i, gc[0], gc[1], gc[2]); } break; }
      case FX.RAINBOW: { var cyc = 0.5 + s.inten / 64, roff = t * 0.06; for (i = 0; i < n; i++) hsl(frac(i / n * cyc + roff), 1, 0.5, o, i); break; }
      case FX.BREATHE: { var bk = 0.5 + 0.5 * Math.sin(t * 0.9), fl = 0.08 + s.inten / 255 * 0.3; for (i = 0; i < n; i++) putSc(o, i, A, fl + (1 - fl) * bk); break; }
      case FX.CHASE: { var head = (t * 7) % n, tail = 3 + (s.inten >> 5); for (i = 0; i < n; i++) { var d = (head - i + n) % n; putSc(o, i, A, d < tail ? 1 - d / tail : 0); } break; }
      case FX.THEATER: { var ph = Math.floor(t * 2.5) % 3; for (i = 0; i < n; i++) { if (i % 3 === ph) put(o, i, A[0], A[1], A[2]); else putSc(o, i, B, 0.15); } break; }
      case FX.SCANNER: { var p = (t * 0.25) % 2, pos = (p < 1 ? p : 2 - p) * (n - 1), w = 2 + s.inten / 64; for (i = 0; i < n; i++) putSc(o, i, A, Math.max(0, 1 - Math.abs(i - pos) / w)); break; }
      case FX.WIPE: { var wp = (t * 0.16) % 2, fill = Math.floor(frac(wp) * (n + 1)), fwd = wp < 1; for (i = 0; i < n; i++) { var wc = ((i < fill) === fwd) ? A : B; put(o, i, wc[0], wc[1], wc[2]); } break; }
      case FX.SPARKLE: {
        var dec = Math.exp(-dt * 2);
        for (i = 0; i < n; i++) f1[off + i] *= dec;
        var sp = n * (0.02 + s.inten / 255 * 0.35) * dt;
        var cnt = Math.floor(sp) + (dt > 0 && rnd() < frac(sp) ? 1 : 0);
        while (cnt-- > 0) f1[off + random(n)] = 1;
        for (i = 0; i < n; i++) putSc(o, i, A, f1[off + i]);
        break;
      }
      case FX.TWINKLE: {
        if (!P.init[k]) { P.init[k] = 1; for (i = 0; i < n; i++) { f1[off + i] = rnd() * 6.28; f2[off + i] = 0.5 + rnd(); } }
        for (i = 0; i < n; i++) {
          var tk = 0.5 + 0.5 * Math.sin(t * 0.6 * f2[off + i] + f1[off + i]);
          putSc(o, i, mixc(B, A, tk), 0.15 + 0.85 * tk * tk * tk * (0.3 + s.inten / 255 * 0.7));
        }
        break;
      }
      case FX.METEOR: {
        // 24 scratch steps per effect second, independent of render rate.
        P.acc[k] += dt * 24;
        while (P.acc[k] >= 1) {
          P.acc[k] -= 1;
          var mh = ((t - P.acc[k] / 24) * 9) % (n + 10);
          for (i = 0; i < n; i++) {
            if (rnd() < 0.12) f1[off + i] *= 1 - (0.1 + s.inten / 255 * 0.5);
            if (Math.abs(i - mh) < 1.5) f1[off + i] = 1;
          }
        }
        for (i = 0; i < n; i++) putSc(o, i, A, f1[off + i]);
        break;
      }
      case FX.FIRE: fx_fire_steps(s, dt, n, P, off, k); for (i = 0; i < n; i++) putHeat(o, i, P.h[off + i]); break;
      case FX.ICE: fx_fire_steps(s, dt, n, P, off, k); for (i = 0; i < n; i++) putIce(o, i, P.h[off + i]); break;
      case FX.CANDLE: {
        if (!P.init[k]) { P.init[k] = 1; for (i = 0; i < n; i++) f1[off + i] = 1; }
        for (i = 0; i < n; i++) { if (dt > 0) f1[off + i] += (0.85 + rnd() * 0.3 - f1[off + i]) * Math.min(1, dt * 4); putSc(o, i, A, 0.6 + 0.4 * f1[off + i]); }
        break;
      }
      case FX.PLASMA: for (i = 0; i < n; i++) { var v = 0.5 + 0.5 * Math.sin(i * 0.35 + t * 0.45) * Math.sin(i * 0.11 - t * 0.25); var pc = mixc(A, B, v); put(o, i, pc[0], pc[1], pc[2]); } break;
      case FX.PULSE: {
        var c = (n - 1) / 2, pp = (t * 4.5) % (c + 6), base = [Math.floor(B[0] * 0.1), Math.floor(B[1] * 0.1), Math.floor(B[2] * 0.1)];
        for (i = 0; i < n; i++) { var pd = Math.abs(i - c); var pk = Math.max(0, 1 - Math.abs(pd - pp) / (2 + s.inten / 64)); var mc = mixc(base, A, pk); put(o, i, mc[0], mc[1], mc[2]); }
        break;
      }
      case FX.STROBE: { var sph = frac(t * 1.1); for (i = 0; i < n; i++) putSc(o, i, A, sph < 0.12 ? 1 : 0.08); break; }
      case FX.TWOTONE: { var tph = Math.floor(t * 0.6) % 2, half = n / 2; for (i = 0; i < n; i++) { var tc = ((i < half) === (tph === 0)) ? A : B; put(o, i, tc[0], tc[1], tc[2]); } break; }
      case FX.METER: {
        var lvl = 0.4 + 0.3 * Math.sin(t * 1.4) + 0.3 * Math.sin(t * 3.3), top = lvl * n;
        for (i = 0; i < n; i++) { if (i < top) { var lc = mixc([40, 200, 60], A, i / n); put(o, i, lc[0], lc[1], lc[2]); } else put(o, i, 0, 0, 0); }
        break;
      }
      case FX.PATTERN:
        for (i = 0; i < n; i++) {
          var col = s.pattern[pattern_step(i, n, s.pattern_len, s.pattern_repeat, t, s.pattern_move)];
          put(o, i, (col >> 16) & 255, (col >> 8) & 255, col & 255);
        }
        break;
      default: for (i = 0; i < n; i++) put(o, i, 0, 0, 0);
    }
  }

  // src/led_renderer.cpp (without the scene-sequence crossfade and the supply cap, which are shown as text)
  function Renderer() {
    this.pool = newPool();
    this.phase = new Float64Array(MAX_SECTIONS);
    this.keys = [];
    for (var k = 0; k < MAX_SECTIONS; k++) this.keys.push({ valid: false });
    this.frame = new Uint8Array(LED_MAX * 3);
    this.tmp = new Uint8Array(LED_MAX * 3);
  }
  Renderer.prototype.render = function (state, seconds) {
    var count = Math.max(1, Math.min(LED_MAX, state.count));
    var frame = this.frame, tmp = this.tmp, P = this.pool;
    frame.fill(0);
    for (var k = 0; k < state.nsec && k < MAX_SECTIONS; k++) {
      var s = state.sec[k];
      var first = Math.min(s.start, s.end);
      var end = Math.min(Math.max(s.start, s.end), count - 1);
      if (first >= count || first > end) continue;
      var length = end - first + 1;
      var rendered = s.mir ? (length + 1) >> 1 : length;
      var key = this.keys[k];
      var changed = !key.valid || key.start !== first || key.end !== end || key.fx !== s.fx || key.mir !== s.mir;
      if (changed) {
        P.f1.fill(0, first, first + length); P.f2.fill(0, first, first + length); P.h.fill(0, first, first + length);
        P.acc[k] = 0; P.init[k] = 0; this.phase[k] = 0;
        key.start = first; key.end = end; key.fx = s.fx; key.mir = s.mir; key.valid = true;
      }
      var step = 0;
      if (!changed && !state.paused && seconds > 0) {          // engine::advance_phase
        var speed = Math.max(0, Math.min(255, s.speed + (state.speedOffset || 0)));
        step = Math.min(seconds, 0.2) * (state.beat_sync ? state.bpm / 120 : 1) * speed_rate(speed);
        this.phase[k] += step;
      }
      effects_render(s, this.phase[k], step, tmp, rendered, P, first, k);
      if (!s.enabled || (state.solo >= 0 && state.solo !== k)) continue;
      for (var i = 0; i < length; i++) {
        var si = source_index(i, length, s.mir, s.rev) * 3, di = (first + i) * 3;
        frame[di] = scale_channel(scale_channel(tmp[si], s.bri), state.bri);
        frame[di + 1] = scale_channel(scale_channel(tmp[si + 1], s.bri), state.bri);
        frame[di + 2] = scale_channel(scale_channel(tmp[si + 2], s.bri), state.bri);
      }
    }
    for (var j = state.nsec; j < MAX_SECTIONS; j++) this.keys[j].valid = false;
    return frame;
  };

  // src/presets.cpp: S() takes 1-based LED numbers.
  function Sec(start1, end1, fx, a, b, speed, inten, bri, rev, mir) {
    return { start: start1 - 1, end: end1 - 1, fx: fx, a: rgb(a), b: rgb(b),
      speed: speed === undefined ? 128 : speed, inten: inten === undefined ? 128 : inten,
      bri: bri === undefined ? 255 : bri, rev: rev ? 1 : 0, mir: mir ? 1 : 0, enabled: 1,
      pattern_len: 8, pattern_repeat: 1, pattern_move: 0, pattern: DEFAULT_PATTERN.slice() };
  }
  function Pre(name, bri) { return { name: name, count: 50, bri: bri, sec: Array.prototype.slice.call(arguments, 2) }; }
  var BUILTIN = [
    Pre("Three zones", 200, Sec(1, 15, FX.FIRE, 0xff6a00, 0, 128, 160), Sec(16, 24, FX.RAINBOW, 0xffffff, 0, 150, 128), Sec(25, 50, FX.TWINKLE, 0xffd28a, 0x2040ff, 90, 140)),
    Pre("Rainbow", 200, Sec(1, 50, FX.RAINBOW, 0xffffff, 0, 100, 96)),
    Pre("Sunset", 200, Sec(1, 50, FX.GRADIENT, 0xff6a00, 0x5a2a9a, 70, 128)),
    Pre("Fire and ice", 200, Sec(1, 25, FX.FIRE, 0xff6a00, 0, 128, 150, 255, 1), Sec(26, 50, FX.ICE, 0x40a0ff, 0, 128, 150)),
    Pre("Runway", 200, Sec(1, 16, FX.CHASE, 0xffffff, 0, 140, 64, 255, 1), Sec(17, 33, FX.SOLID, 0xffd28a, 0, 128, 128, 120), Sec(34, 50, FX.CHASE, 0xffffff, 0, 140, 64)),
    Pre("Candles", 200, Sec(1, 6, FX.CANDLE, 0xff9a30, 0, 100), Sec(12, 17, FX.CANDLE, 0xff9a30, 0, 110), Sec(23, 28, FX.CANDLE, 0xff9a30, 0, 90), Sec(34, 39, FX.CANDLE, 0xff9a30, 0, 120), Sec(45, 50, FX.CANDLE, 0xff9a30, 0, 95)),
    Pre("Scanner", 200, Sec(1, 50, FX.SCANNER, 0xff2020, 0, 128, 100)),
    Pre("Marquee", 200, Sec(1, 50, FX.THEATER, 0xffd28a, 0xff6a00, 90, 128)),
    Pre("Deep sea", 200, Sec(1, 35, FX.PLASMA, 0x2040ff, 0x20d0c0, 80, 128), Sec(36, 50, FX.METEOR, 0xffffff, 0, 110, 128)),
    Pre("Traffic light", 200, Sec(1, 16, FX.SOLID, 0xff2020, 0), Sec(18, 33, FX.SOLID, 0xff9a30, 0), Sec(35, 50, FX.SOLID, 0x20c040, 0)),
    Pre("Heartbeat", 200, Sec(1, 10, FX.BREATHE, 0xff2020, 0, 100, 20, 90), Sec(11, 40, FX.BREATHE, 0xff2020, 0, 180, 40), Sec(41, 50, FX.BREATHE, 0xff2020, 0, 100, 20, 90)),
    Pre("Party", 200, Sec(1, 17, FX.SPARKLE, 0xffffff, 0, 160, 200), Sec(18, 33, FX.RAINBOW, 0xffffff, 0, 220, 200), Sec(34, 50, FX.STROBE, 0xff40a0, 0, 120, 128, 200)),
    Pre("Night light", 200, Sec(1, 50, FX.SOLID, 0xff9a30, 0, 128, 128, 40)),
    Pre("Pulse centre", 200, Sec(1, 50, FX.PULSE, 0xc060ff, 0x2040ff, 128, 128)),
    Pre("Colour wipe", 200, Sec(1, 50, FX.WIPE, 0x20d0c0, 0xff40a0, 128, 128)),
    Pre("Meter", 200, Sec(1, 50, FX.METER, 0xff2020, 0, 128, 128)),
    Pre("Twin comets", 200, Sec(1, 25, FX.CHASE, 0x40a0ff, 0, 150, 96), Sec(26, 50, FX.CHASE, 0x40a0ff, 0, 150, 96, 255, 1)),
    Pre("Mirror rainbow", 200, Sec(1, 50, FX.RAINBOW, 0xffffff, 0, 120, 64, 255, 0, 1))
  ];

  function cloneSec(s) { var c = {}; for (var key in s) c[key] = Array.isArray(s[key]) ? s[key].slice() : s[key]; return c; }

  // src/state_logic.cpp
  function normalize(st) {
    st.count = Math.max(1, Math.min(LED_MAX, st.count));
    if (st.nsec > MAX_SECTIONS) st.nsec = MAX_SECTIONS;
    if (st.nsec > st.count) st.nsec = st.count;
    var order = [], i;
    for (i = 0; i < st.nsec; i++) order.push(i);
    order.sort(function (x, y) { return st.sec[x].start - st.sec[y].start || x - y; });
    var next = 0;
    for (i = 0; i < st.nsec; i++) {
      var x = st.sec[order[i]], last = st.count - (st.nsec - i);
      if (x.start < next) x.start = next;
      if (x.start > last) x.start = last;
      if (x.end < x.start) x.end = x.start;
      if (x.end > last) x.end = last;
      next = x.end + 1;
    }
  }
  function resize(st, to) {
    normalize(st);
    var from = st.count;
    to = Math.max(1, Math.min(LED_MAX, to));
    if (from === to) return;
    for (var i = 0; i < st.nsec; i++) {
      var x = st.sec[i];
      x.start = Math.floor(x.start * to / from);
      var endEx = Math.floor((x.end + 1) * to / from);
      x.end = endEx > 0 ? endEx - 1 : 0;
    }
    st.count = to;
    normalize(st);
  }
  // preset_apply(): the scene changes the look, the live LED count stays.
  function applyPreset(st, p) {
    var live = st.count;
    st.count = p.count; st.bri = p.bri; st.nsec = p.sec.length; st.solo = -1;
    st.sec = p.sec.map(cloneSec);
    resize(st, live);
  }
  // include/led_config.h, default 2000 mA supply
  function ledCap(count) { var cap = Math.floor((255 * 2000 * 85 / 100) / (count * 60)); return cap > 255 ? 255 : cap; }

  /* ------------------------------------------------------------------ drums (ported, src/studio/drums.cpp) */
  var kBD = 0, kSD = 1, kCP = 2, kLT = 3, kHT = 4, kCH = 5, kOH = 6, kCB = 7, kDrumCount = 8;
  var DRUM_NAMES = ["BD", "SD", "CP", "LT", "HT", "CH", "OH", "CB"];
  var DRUM_LONG = ["Bass drum", "Snare", "Clap", "Low tom", "High tom", "Closed hat", "Open hat", "Cowbell"];

  function makeDrums(rate) {
    var kPi = Math.PI, kSilent = 1e-4;
    function fall(sec) { if (sec < 0.001) sec = 0.001; return Math.exp(-9.21034 / (sec * rate)); }
    function inc_of(hz) { var i = hz / rate; return i > 0.45 ? 0.45 : i; }
    function bent(ph) { var t = ph < 0.5 ? 4 * ph - 1 : 3 - 4 * ph; return t * (1.5 - 0.5 * t * t); }
    function tri(ph) { return ph < 0.5 ? 4 * ph - 1 : 3 - 4 * ph; }
    var kHatHz = [263, 400, 421, 474, 587, 845], kKickDrive = 8, kTomDrive = 1.5, kHat808 = 0.6 * 3.5;
    var kClapAt = [0, 0.011, 0.022, 0.034];
    function Biquad() { this.b0 = this.b1 = this.b2 = this.a1 = this.a2 = this.z1 = this.z2 = 0; }
    Biquad.prototype.set = function (band, hz, q) {
      if (hz > 0.45 * rate) hz = 0.45 * rate;
      var w0 = 2 * kPi * hz / rate, cs = Math.cos(w0), sn = Math.sin(w0), alpha = sn / (2 * q), a0 = 1 + alpha;
      if (band) { this.b0 = alpha / a0; this.b1 = 0; this.b2 = -alpha / a0; }
      else { this.b0 = (1 + cs) * 0.5 / a0; this.b1 = -(1 + cs) / a0; this.b2 = this.b0; }
      this.a1 = -2 * cs / a0; this.a2 = (1 - alpha) / a0; this.z1 = this.z2 = 0;
    };
    Biquad.prototype.run = function (x) { var y = this.b0 * x + this.z1; this.z1 = this.b1 * x - this.a1 * y + this.z2; this.z2 = this.b2 * x - this.a2 * y; return y; };
    var HIGH = 0, BAND = 1;
    var v_ = [];
    for (var d = 0; d < kDrumCount; d++) v_.push({ on: false, ph: [0, 0, 0, 0, 0, 0], inc: [0, 0, 0, 0, 0, 0], w: [0, 0, 0, 0, 0, 0], tf: new Biquad(), tf2: new Biquad(), nf: new Biquad() });
    var noise = 0x9e3779b9;
    function nextNoise() { noise = (noise ^ (noise << 13)) >>> 0; noise = (noise ^ (noise >>> 17)) >>> 0; noise = (noise ^ (noise << 5)) >>> 0; return (noise | 0) / 2147483648; }

    function trigger(id, vel, accent, kit, p) {
      var v = v_[id];
      var tune = p.tune / 255, tone = p.tone / 255, decay = p.decay / 255;
      var g = vel * (p.level / 255) * (accent ? 1.35 : 1), dec = 0.15 + decay * 1.4, i;
      v.on = true; v.id = id; v.t = 0; v.oscs = 0; v.shape = 0; v.sweep_mul = 1; v.sweep_n = 0;
      v.attack_n = Math.floor(0.001 * rate); v.amp = v.namp = v.camp = 0; v.amp_mul = v.namp_mul = v.camp_mul = 0;
      v.bursts = 0; v.tone_filtered = false; v.drive = 0; v.cph = 0; v.cinc = 0;
      for (i = 0; i < 6; i++) { v.ph[i] = 0; v.inc[i] = 0; v.w[i] = 0; }
      switch (id) {
        case kBD: {
          var k = 0.6 + tune * 0.9, f0 = (kit ? 210 : 150) * k, f1 = (kit ? 55 : 50) * k, sweep = kit ? 0.05 : 0.09;
          v.oscs = 1; v.w[0] = 1; v.inc[0] = inc_of(f0);
          v.sweep_n = Math.floor(sweep * rate); v.sweep_mul = Math.pow(f1 / f0, 1 / v.sweep_n);
          v.attack_n = Math.floor(0.002 * rate);
          v.amp = 0.95 * g; v.amp_mul = fall(dec * (kit ? 0.7 : 1));
          v.drive = kKickDrive; v.cinc = inc_of(1400); v.cph = 0;
          v.camp = 0.28 * g * (0.3 + tone); v.camp_mul = fall(0.02);
          break;
        }
        case kSD: {
          var ks = 0.7 + tune * 0.6;
          v.oscs = 2; v.shape = 1;
          v.inc[0] = inc_of(185 * ks); v.w[0] = 0.5; v.inc[1] = inc_of(331 * ks); v.w[1] = 0.3;
          v.amp = g; v.amp_mul = fall(dec * 0.35);
          v.nf.set(HIGH, 1100 + tone * 2600, 0.707);
          v.namp = (kit ? 0.7 : 0.5) * g; v.namp_mul = fall(dec * (kit ? 0.7 : 0.45));
          break;
        }
        case kCP:
          v.nf.set(BAND, 900 + tone * 1200, 1.6);
          v.namp = 0.4 * g; v.namp_mul = fall(0.016); v.bursts = 3;
          v.amp = g; v.amp_mul = fall(0.18 + decay * 0.3);
          break;
        case kLT: case kHT: {
          var base = (id === kLT ? 105 : 190) * (0.6 + tune * 0.9);
          v.oscs = 1; v.w[0] = 1; v.inc[0] = inc_of(base * 1.6);
          v.sweep_n = Math.floor(0.08 * rate); v.sweep_mul = Math.pow(1 / 1.6, 1 / v.sweep_n);
          v.attack_n = Math.floor(0.002 * rate);
          v.amp = 0.8 * g; v.amp_mul = fall(dec * 0.6); v.drive = kTomDrive;
          v.nf.set(BAND, base * 3, 1.2); v.namp = 0.18 * g * tone; v.namp_mul = fall(0.05);
          break;
        }
        case kCH: case kOH: {
          var hd = id === kCH ? 0.02 + decay * 0.09 : 0.14 + decay * 0.6;
          if (kit) { v.nf.set(HIGH, 6500 + tone * 3000, 0.707); v.namp = 0.5 * g; v.namp_mul = fall(hd); }
          else {
            var kh = 0.8 + tune * 0.5;
            v.oscs = 6; v.shape = 2;
            for (i = 0; i < 6; i++) { v.inc[i] = inc_of(kHatHz[i] * kh); v.w[i] = 0.16; }
            v.tone_filtered = true; v.tf.set(BAND, 5000 + tone * 2000, 0.9); v.tf2.set(HIGH, 4500, 0.707);
            v.amp = kHat808 * g; v.amp_mul = fall(hd);
          }
          if (id === kCH && v_[kOH].on) v_[kOH].amp_mul = v_[kOH].namp_mul = Math.exp(-1 / (0.008 * rate));
          break;
        }
        default: {
          var kc = 0.7 + tune * 0.7;
          v.oscs = 2; v.shape = 2;
          v.inc[0] = inc_of(540 * kc); v.w[0] = 0.3; v.inc[1] = inc_of(800 * kc); v.w[1] = 0.3;
          v.tone_filtered = true; v.tf.set(BAND, 2600, 2); v.tf2.set(HIGH, 20, 0.707);
          v.amp = 0.5 * g; v.amp_mul = fall(0.1 + decay * 0.25);
        }
      }
      if (v.drive > 0) v.drive_norm = (1 + v.drive) / v.drive;
    }

    function render(out, n, from) {
      for (var k = 0; k < kDrumCount; k++) {
        var v = v_[k];
        if (!v.on) continue;
        var clap = v.id === kCP;
        for (var i = from; i < n; i++) {
          var att = v.t < v.attack_n ? v.t / v.attack_n : 1, s = 0;
          if (v.oscs) {
            var sum = 0;
            for (var o = 0; o < v.oscs; o++) {
              var ph = v.ph[o];
              sum += v.w[o] * (v.shape === 0 ? bent(ph) : v.shape === 1 ? tri(ph) : (ph < 0.5 ? 1 : -1));
              v.ph[o] = ph + v.inc[o] >= 1 ? ph + v.inc[o] - 1 : ph + v.inc[o];
            }
            if (v.t < v.sweep_n) v.inc[0] *= v.sweep_mul;
            if (v.tone_filtered) sum = v.tf2.run(v.tf.run(sum));
            if (v.drive > 0) { var x = sum * v.drive; sum = x / (1 + Math.abs(x)) * v.drive_norm; }
            s += sum * v.amp * att; v.amp *= v.amp_mul;
          }
          if (v.camp > kSilent) { s += tri(v.cph) * v.camp * att; v.cph += v.cinc; if (v.cph >= 1) v.cph -= 1; v.camp *= v.camp_mul; }
          if (clap && v.bursts && v.t >= Math.floor(kClapAt[4 - v.bursts] * rate)) {
            --v.bursts; v.namp = (v.bursts ? 0.4 : 0.55) * v.amp; v.namp_mul = v.bursts ? fall(0.016) : v.amp_mul;
          }
          if (v.namp > kSilent) { s += v.nf.run(nextNoise()) * v.namp * (clap ? 1 : att); v.namp *= v.namp_mul; }
          out[i] += s; ++v.t;
        }
        var toneLeft = v.oscs && v.amp > kSilent;
        if (!toneLeft && v.camp <= kSilent && v.namp <= kSilent && !(clap && v.bursts)) v.on = false;
      }
    }
    return { trigger: trigger, render: render };
  }

  /* ------------------------------------------------------------------ styles */
  var CSS = [
    ".rd-touch-light{display:grid;gap:14px;color:var(--ink);font-size:14px;line-height:1.45}",
    ".rd-touch-light.is-wide{grid-template-columns:minmax(300px,360px) minmax(0,1fr);align-items:start}",
    ".rd-touch-light.is-wide{grid-template-rows:auto 1fr}",
    ".rd-touch-light.is-wide .rd-touch-light-device{grid-column:1;grid-row:1 / span 2}",
    ".rd-touch-light.is-wide .rd-touch-light-stage{grid-column:2;grid-row:1}",
    ".rd-touch-light.is-wide .rd-touch-light-info{grid-column:2;grid-row:2;align-self:start}",
    ".rd-touch-light-info{display:grid;gap:10px;min-width:0}",
    ".rd-touch-light-stage{display:grid;gap:10px;min-width:0}",
    ".rd-touch-light-canvaswrap{position:relative;border-radius:14px;overflow:hidden;background:#06090d;border:1px solid var(--line)}",
    ".rd-touch-light-canvas{display:block;width:100%;touch-action:pan-y;cursor:default}",
    ".rd-touch-light.is-paint .rd-touch-light-canvas{touch-action:none;cursor:crosshair}",
    ".rd-touch-light-badge{position:absolute;left:10px;top:8px;font:500 12px/1.3 'JetBrains Mono',ui-monospace,monospace;color:#c9d4e0;pointer-events:none}",
    ".rd-touch-light-badge2{left:auto;right:10px;text-align:right;color:#8a96a3}",
    ".rd-touch-light-bar{display:flex;flex-wrap:wrap;gap:6px;align-items:center}",
    ".rd-touch-light-btn{font:inherit;font-size:13px;padding:6px 11px;border-radius:8px;border:1px solid var(--line);background:var(--surface);color:var(--ink);cursor:pointer;min-height:34px}",
    ".rd-touch-light-btn:hover{background:var(--surface-2)}",
    ".rd-touch-light-btn[aria-pressed=true]{background:var(--c,var(--accent));border-color:var(--c,var(--accent));color:#fff}",
    ".rd-touch-light button:focus-visible,.rd-touch-light input:focus-visible{outline:2px solid var(--accent);outline-offset:2px}",
    ".rd-touch-light-sep{flex:1}",
    ".rd-touch-light-small{color:var(--ink-3);font-size:12px}",
    ".rd-touch-light-secs{display:grid;gap:4px;margin:0;padding:0;list-style:none}",
    ".rd-touch-light-secs li{display:flex;gap:8px;align-items:baseline;font-size:13px;color:var(--ink-2)}",
    ".rd-touch-light-secs b{color:var(--ink);font-weight:600}",
    ".rd-touch-light-sw{flex:none;width:10px;height:10px;border-radius:50%;transform:translateY(1px);border:1px solid var(--line)}",
    ".rd-touch-light-mono{font-family:'JetBrains Mono',ui-monospace,monospace;font-size:12px}",
    ".rd-touch-light-tech{font-size:13px;color:var(--ink-2);border-left:3px solid var(--c,var(--accent));padding:2px 0 2px 10px;margin:0}",
    /* The device: a fixed dark LVGL screen inside a bezel, like the hardware. */
    ".rd-touch-light-device{background:#1b2027;border-radius:20px;padding:8px;box-shadow:var(--shadow);min-width:0}",
    ".rd-touch-light-screen{background:#0a1119;color:#e6edf5;border-radius:12px;padding:10px;display:grid;gap:10px;min-width:0}",
    ".rd-touch-light-screen button{font:inherit;color:#e6edf5;background:#121d2a;border:1px solid #22324a;border-radius:9px;cursor:pointer}",
    ".rd-touch-light-screen button:hover{background:#18273a}",
    ".rd-touch-light-screen button:focus-visible,.rd-touch-light-screen input:focus-visible{outline:2px solid #7fd3ff;outline-offset:1px}",
    ".rd-touch-light-head{display:grid;grid-template-columns:40px 1fr 40px;align-items:center;border-bottom:1px solid #1d2a3a;padding-bottom:8px}",
    ".rd-touch-light-head button{height:36px;font-size:18px;background:transparent;border-color:transparent}",
    ".rd-touch-light-title{text-align:center;font:600 20px/1.2 'Space Grotesk',Inter,sans-serif}",
    ".rd-touch-light-tabs{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}",
    ".rd-touch-light-tabs button{padding:6px 4px;font-size:13px}",
    ".rd-touch-light-screen button[aria-pressed=true]{background:#123a44;border-color:#2b8a9a;color:#9be7f2}",
    ".rd-touch-light-page{min-height:250px}",
    ".rd-touch-light-tiles{display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:7px;max-height:300px;overflow-y:auto;padding:2px;scrollbar-color:#2a3a50 transparent}",
    ".rd-touch-light-tile{display:grid;justify-items:center;gap:3px;padding:7px 4px 6px!important;font-size:12px!important;line-height:1.2;text-align:center}",
    ".rd-touch-light-tile canvas{width:58px;height:58px;display:block}",
    ".rd-touch-light-ctl{display:grid;gap:2px}",
    ".rd-touch-light-ctl label{display:flex;justify-content:space-between;font-size:13px;color:#b8c4d2}",
    ".rd-touch-light-ctl output{font:600 15px/1.2 'Space Grotesk',Inter,sans-serif;color:#fff}",
    ".rd-touch-light-range{width:100%;accent-color:#ff7f6a;height:26px;margin:0}",
    ".rd-touch-light-steps{display:grid;grid-template-columns:repeat(8,1fr);gap:5px;touch-action:none}",
    ".rd-touch-light-step{aspect-ratio:1;border-radius:8px!important;font-size:12px!important;font-weight:600;padding:0!important;min-height:30px}",
    ".rd-touch-light-paints{display:flex;flex-wrap:wrap;gap:6px}",
    ".rd-touch-light-paint{width:30px;height:30px;border-radius:50%!important;padding:0!important}",
    ".rd-touch-light-paint[aria-pressed=true]{outline:3px solid #fff;outline-offset:2px}",
    ".rd-touch-light-row{display:flex;flex-wrap:wrap;gap:6px;align-items:center}",
    ".rd-touch-light-row button{padding:6px 10px;font-size:13px;min-height:32px}",
    ".rd-touch-light-note{font-size:12px;color:#8fa0b3;margin:0}",
    ".rd-touch-light-grid{display:grid;grid-template-columns:26px repeat(16,minmax(0,1fr));gap:2px;align-items:center}",
    ".rd-touch-light-grid span{font:500 10px/1 'JetBrains Mono',ui-monospace,monospace;color:#8fa0b3}",
    ".rd-touch-light-cell{aspect-ratio:1;min-width:0;padding:0!important;border-radius:3px!important;background:#16212f!important;border-color:#22324a!important}",
    ".rd-touch-light-cell.q{background:#1c2a3b!important}",
    ".rd-touch-light-cell[aria-pressed=true]{background:#ff7f6a!important;border-color:#ff9a88!important}",
    ".rd-touch-light-cell.now{box-shadow:inset 0 0 0 2px #9be7f2}",
    "@media (prefers-reduced-motion:reduce){.rd-touch-light *{transition:none!important}}"
  ].join("\n");

  function injectStyle() {
    if (document.getElementById("rd-touch-light-style")) return;
    var st = document.createElement("style");
    st.id = "rd-touch-light-style";
    st.textContent = CSS;
    document.head.appendChild(st);
  }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function hexStr(c) { return "#" + ("00000" + c.toString(16)).slice(-6); }

  // Screen-display lift: LEDs at low PWM look brighter in a room than the same value on a monitor.
  var LIFT = new Uint8Array(256);
  for (var li = 1; li < 256; li++) LIFT[li] = Math.round(255 * Math.pow(li / 255, 0.6));

  /* ------------------------------------------------------------------ demo */
  window.ResumeDash.registerDemo(5, {
    title: "Play the light instrument",
    blurb: "A simulated Light Studio screen driving a simulated LED strip. The effects, the 18 built-in scenes and the drum voices are the firmware's own C++ ported to the browser; the scene crossfades, cue sequencer, colour editor and per-section editing screens of the device are left out.",
    source: "wled-touch-remote: src/effects.cpp, src/led_renderer.cpp, include/engine_math.h, src/presets.cpp, src/state_logic.cpp, src/studio/drums.cpp",
    mount: function (container) {
      injectStyle();
      var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      var root = el("div", "rd-touch-light");
      container.appendChild(root);

      var state = { count: 50, bri: 200, nsec: 1, sec: [], solo: -1, paused: false, beat_sync: false, bpm: 120, speedOffset: 0 };
      var patternSec = Sec(1, 50, FX.PATTERN, 0xff6a00, 0, 128, 128);
      patternSec.pattern = [0xff6a00, 0xff9a30, 0xffd28a, 0x000000, 0x2040ff, 0x40a0ff, 0x20d0c0, 0x000000,
        0xff2020, 0xff40a0, 0xc060ff, 0x000000, 0x20c040, 0xffffff, 0xffd28a, 0x000000];
      patternSec.pattern_repeat = 2; patternSec.pattern_move = 1;
      var current = 0;      // preset index, or -1 for the painted pattern
      var renderer = new Renderer();
      var frame = renderer.frame;
      var running = !reduce;

      /* ---------- stage (LED view) */
      var stage = el("div", "rd-touch-light-stage");
      var wrap = el("div", "rd-touch-light-canvaswrap");
      var canvas = el("canvas", "rd-touch-light-canvas");
      canvas.setAttribute("role", "img");
      var badge = el("div", "rd-touch-light-badge");
      var badge2 = el("div", "rd-touch-light-badge rd-touch-light-badge2");
      wrap.appendChild(canvas); wrap.appendChild(badge); wrap.appendChild(badge2);
      stage.appendChild(wrap);

      var bar = el("div", "rd-touch-light-bar");
      var playBtn = el("button", "rd-touch-light-btn");
      playBtn.type = "button";
      bar.appendChild(playBtn);
      bar.appendChild(el("span", "rd-touch-light-sep"));
      bar.appendChild(el("span", "rd-touch-light-small", "LEDs"));
      var countBtns = [50, 150, 1000].map(function (n) {
        var b = el("button", "rd-touch-light-btn", String(n));
        b.type = "button";
        b.setAttribute("aria-label", n + " LEDs");
        b.addEventListener("click", function () { setCount(n); });
        bar.appendChild(b);
        return { n: n, b: b };
      });
      stage.appendChild(bar);
      var info = el("div", "rd-touch-light-info");
      var secList = el("ul", "rd-touch-light-secs");
      info.appendChild(secList);
      var capNote = el("p", "rd-touch-light-small");
      capNote.style.margin = "0";
      info.appendChild(capNote);
      var tech = el("p", "rd-touch-light-tech", "Technique: a fixed-memory effects engine that renders up to eight LED sections per 24 fps frame, each with its own effect, scratch slice and phase clock; this is that C++ code running in JavaScript.");
      info.appendChild(tech);

      /* ---------- device */
      var device = el("div", "rd-touch-light-device");
      var screen = el("div", "rd-touch-light-screen");
      device.appendChild(screen);
      var head = el("div", "rd-touch-light-head");
      var prevB = el("button", null, "‹"); prevB.type = "button"; prevB.setAttribute("aria-label", "Previous screen");
      var title = el("div", "rd-touch-light-title", "Scenes");
      var nextB = el("button", null, "›"); nextB.type = "button"; nextB.setAttribute("aria-label", "Next screen");
      head.appendChild(prevB); head.appendChild(title); head.appendChild(nextB);
      screen.appendChild(head);
      var PAGES = ["Scenes", "Pattern", "Rhythm"];
      var tabs = el("div", "rd-touch-light-tabs");
      var tabBtns = PAGES.map(function (name, i) {
        var b = el("button", null, name); b.type = "button";
        b.addEventListener("click", function () { showPage(i); });
        tabs.appendChild(b); return b;
      });
      screen.appendChild(tabs);
      var pages = PAGES.map(function () { var p = el("div", "rd-touch-light-page"); screen.appendChild(p); return p; });

      // Global controls (Light level from the Light screen, Relative speed from Motion)
      function slider(label, min, max, val, aria) {
        var box = el("div", "rd-touch-light-ctl");
        var lab = el("label"); var sp = el("span", null, label); var out = el("output");
        lab.appendChild(sp); lab.appendChild(out);
        var inp = el("input", "rd-touch-light-range");
        inp.type = "range"; inp.min = min; inp.max = max; inp.value = val; inp.setAttribute("aria-label", aria);
        var id = "rd-tl-" + Math.random().toString(36).slice(2, 8);
        inp.id = id; lab.htmlFor = id;
        box.appendChild(lab); box.appendChild(inp);
        screen.appendChild(box);
        return { inp: inp, out: out };
      }
      var briS = slider("Light level", 0, 255, 200, "Light level");
      var spdS = slider("Relative speed", -128, 127, 0, "Relative speed");

      /* Scenes page */
      var tiles = el("div", "rd-touch-light-tiles");
      pages[0].appendChild(tiles);
      var tileBtns = BUILTIN.map(function (p, i) {
        var b = el("button", "rd-touch-light-tile"); b.type = "button";
        var c = document.createElement("canvas");
        c.width = 116; c.height = 116;
        c.setAttribute("aria-hidden", "true");
        b.appendChild(c); b.appendChild(el("span", null, p.name));
        b.addEventListener("click", function () { choosePreset(i); });
        tiles.appendChild(b);
        return { b: b, c: c };
      });

      /* Pattern page */
      var pp = pages[1];
      var playPat = el("button", null, "Play this pattern"); playPat.type = "button";
      playPat.style.cssText = "width:100%;padding:9px;margin-bottom:8px";
      playPat.addEventListener("click", function () { usePattern(); });
      pp.appendChild(playPat);
      var lenRow = el("div", "rd-touch-light-row");
      var len8 = el("button", null, "8 steps"), len16 = el("button", null, "16 steps");
      len8.type = len16.type = "button";
      len8.addEventListener("click", function () { patternSec.pattern_len = 8; usePattern(); syncPattern(); });
      len16.addEventListener("click", function () { patternSec.pattern_len = 16; usePattern(); syncPattern(); });
      lenRow.appendChild(len8); lenRow.appendChild(len16);
      pp.appendChild(lenRow);
      var stepsBox = el("div", "rd-touch-light-steps");
      stepsBox.style.margin = "8px 0";
      var stepBtns = [];
      for (var si = 0; si < PATTERN_STEPS; si++) {
        (function (i) {
          var b = el("button", "rd-touch-light-step", String(i + 1)); b.type = "button";
          b.dataset.step = i;
          b.addEventListener("click", function (e) { if (e.detail === 0) paintStep(i); });
          stepBtns.push(b); stepsBox.appendChild(b);
        })(si);
      }
      pp.appendChild(stepsBox);
      var PAINTS = [0xff6a00, 0xff9a30, 0xffd28a, 0xff2020, 0xff40a0, 0xc060ff, 0x2040ff, 0x40a0ff, 0x20d0c0, 0x20c040, 0xffffff, 0x000000];
      var paint = 0x20d0c0;
      var paintRow = el("div", "rd-touch-light-paints");
      var paintBtns = PAINTS.map(function (c) {
        var b = el("button", "rd-touch-light-paint"); b.type = "button";
        b.style.background = hexStr(c);
        b.setAttribute("aria-label", "Paint colour " + hexStr(c) + (c === 0 ? " (off)" : ""));
        b.addEventListener("click", function () { paint = c; syncPattern(); });
        paintRow.appendChild(b); return { c: c, b: b };
      });
      pp.appendChild(paintRow);
      var optRow = el("div", "rd-touch-light-row");
      optRow.style.marginTop = "8px";
      var repLess = el("button", null, "−"), repMore = el("button", null, "+"), repOut = el("span", "rd-touch-light-note");
      repLess.type = repMore.type = "button";
      repLess.setAttribute("aria-label", "Fewer repeats"); repMore.setAttribute("aria-label", "More repeats");
      repLess.addEventListener("click", function () { patternSec.pattern_repeat = Math.max(1, patternSec.pattern_repeat - 1); usePattern(); syncPattern(); });
      repMore.addEventListener("click", function () { patternSec.pattern_repeat = Math.min(16, patternSec.pattern_repeat + 1); usePattern(); syncPattern(); });
      var driftB = el("button", null, "Drift"); driftB.type = "button";
      driftB.addEventListener("click", function () { patternSec.pattern_move = patternSec.pattern_move ? 0 : 1; usePattern(); syncPattern(); });
      var mirB = el("button", null, "Mirror"); mirB.type = "button";
      mirB.addEventListener("click", function () { patternSec.mir = patternSec.mir ? 0 : 1; usePattern(); syncPattern(); });
      optRow.appendChild(repLess); optRow.appendChild(repOut); optRow.appendChild(repMore); optRow.appendChild(driftB); optRow.appendChild(mirB);
      pp.appendChild(optRow);
      var patNote = el("p", "rd-touch-light-note", "Pick a colour, then drag across the steps, or straight across the LEDs.");
      patNote.style.marginTop = "8px";
      pp.appendChild(patNote);

      /* Rhythm page */
      var rp = pages[2];
      var rRow = el("div", "rd-touch-light-row");
      var drumPlay = el("button", null, "Start drums"); drumPlay.type = "button";
      var kit808 = el("button", null, "808"), kit909 = el("button", null, "909");
      kit808.type = kit909.type = "button";
      var clearB = el("button", null, "Clear"); clearB.type = "button";
      var linkB = el("button", null, "Kick flashes LEDs"); linkB.type = "button";
      rRow.appendChild(drumPlay); rRow.appendChild(kit808); rRow.appendChild(kit909); rRow.appendChild(clearB);
      rp.appendChild(rRow);
      var bpmBox = el("div", "rd-touch-light-ctl");
      bpmBox.style.margin = "8px 0";
      var bpmLab = el("label"), bpmOut = el("output");
      bpmLab.appendChild(el("span", null, "Tempo")); bpmLab.appendChild(bpmOut);
      var bpmIn = el("input", "rd-touch-light-range"); bpmIn.type = "range"; bpmIn.min = 60; bpmIn.max = 190; bpmIn.value = 112;
      bpmIn.id = "rd-tl-bpm-" + Math.random().toString(36).slice(2, 8); bpmLab.htmlFor = bpmIn.id;
      bpmBox.appendChild(bpmLab); bpmBox.appendChild(bpmIn);
      rp.appendChild(bpmBox);
      var grid = el("div", "rd-touch-light-grid");
      var steps = [];   // steps[row][col] booleans: an example beat, not from the device
      var EX = { 0: [0, 3, 8, 10], 1: [4, 12], 2: [12], 5: [0, 2, 4, 6, 8, 10, 12], 6: [14], 4: [15] };
      var cells = [];
      for (var r = 0; r < kDrumCount; r++) {
        steps.push([]); cells.push([]);
        var lab = el("span", null, DRUM_NAMES[r]); lab.title = DRUM_LONG[r];
        grid.appendChild(lab);
        for (var cIx = 0; cIx < 16; cIx++) {
          (function (row, col) {
            steps[row][col] = !!(EX[row] && EX[row].indexOf(col) >= 0);
            var b = el("button", "rd-touch-light-cell" + ((col >> 2) & 1 ? " q" : "")); b.type = "button";
            b.setAttribute("aria-label", DRUM_LONG[row] + " step " + (col + 1));
            b.setAttribute("aria-pressed", String(steps[row][col]));
            b.addEventListener("click", function () {
              steps[row][col] = !steps[row][col];
              b.setAttribute("aria-pressed", String(steps[row][col]));
              if (steps[row][col] && audio) audio.hit(row);
            });
            grid.appendChild(b); cells[row].push(b);
          })(r, cIx);
        }
      }
      rp.appendChild(grid);
      var rRow2 = el("div", "rd-touch-light-row"); rRow2.style.marginTop = "8px";
      rRow2.appendChild(linkB);
      rp.appendChild(rRow2);
      rp.appendChild(el("p", "rd-touch-light-note", "Example beat. Drum voices ported from the RHYTHM panel's engine (808 and 909 models, 22.05 kHz). Sound starts only when you press Start."));

      root.appendChild(stage);
      root.appendChild(device);
      root.appendChild(info);

      /* ---------- behaviour */
      var page = 0;
      function showPage(i) {
        page = (i + PAGES.length) % PAGES.length;
        title.textContent = PAGES[page];
        pages.forEach(function (p, k) { p.hidden = k !== page; });
        tabBtns.forEach(function (b, k) { b.setAttribute("aria-pressed", String(k === page)); });
        root.classList.toggle("is-paint", page === 1);
        updateBadges();
      }
      prevB.addEventListener("click", function () { showPage(page - 1); });
      nextB.addEventListener("click", function () { showPage(page + 1); });

      function prime() {   // a still frame for reduced motion or after a change while paused
        if (running) return;
        for (var i = 0; i < 48; i++) renderer.render(state, 1 / 24);
        draw();
      }
      function refresh() { if (!running) { renderer.render(state, 0); draw(); } }

      function choosePreset(i) {
        current = i;
        applyPreset(state, BUILTIN[i]);
        briS.inp.value = state.bri;
        syncAll();
        prime();
      }
      function usePattern() {
        if (current !== -1) {
          current = -1;
          var live = state.count;
          state.count = 50; state.nsec = 1; state.solo = -1;
          var s = patternSec; s.start = 0; s.end = 49;
          state.sec = [s];
          resize(state, live);
          syncAll();
          prime();
        } else refresh();
        tileBtns.forEach(function (t) { t.b.setAttribute("aria-pressed", "false"); });
      }
      function paintStep(i) {
        patternSec.pattern[i] = paint;
        if (i >= patternSec.pattern_len && patternSec.pattern_len === 8) patternSec.pattern_len = 16;
        usePattern(); syncPattern();
      }
      function setCount(n) {
        resize(state, n);
        syncAll();
        resizeCanvas();
        prime();
      }

      function syncPattern() {
        len8.setAttribute("aria-pressed", String(patternSec.pattern_len === 8));
        len16.setAttribute("aria-pressed", String(patternSec.pattern_len === 16));
        stepBtns.forEach(function (b, i) {
          var c = patternSec.pattern[i];
          b.style.background = hexStr(c);
          var lum = ((c >> 16) & 255) * 0.3 + ((c >> 8) & 255) * 0.59 + (c & 255) * 0.11;
          b.style.color = lum > 140 ? "#111" : "#fff";
          b.style.opacity = i < patternSec.pattern_len ? "1" : "0.35";
        });
        paintBtns.forEach(function (p) { p.b.setAttribute("aria-pressed", String(p.c === paint)); });
        repOut.textContent = "Repeat ×" + patternSec.pattern_repeat;
        driftB.setAttribute("aria-pressed", String(!!patternSec.pattern_move));
        mirB.setAttribute("aria-pressed", String(!!patternSec.mir));
        playPat.setAttribute("aria-pressed", String(current === -1));
      }

      function syncAll() {
        tileBtns.forEach(function (t, i) { t.b.setAttribute("aria-pressed", String(i === current)); });
        countBtns.forEach(function (c) { c.b.setAttribute("aria-pressed", String(c.n === state.count)); });
        briS.out.textContent = Math.round(state.bri / 255 * 100) + "%";
        spdS.out.textContent = speed_rate(128 + state.speedOffset).toFixed(2) + "x";
        playBtn.textContent = running ? "Pause" : "Play";
        playBtn.setAttribute("aria-pressed", String(running));
        secList.textContent = "";
        for (var k = 0; k < state.nsec; k++) {
          var s = state.sec[k], li = el("li");
          var sw = el("span", "rd-touch-light-sw");
          sw.style.background = s.fx === FX.RAINBOW ? "conic-gradient(red,yellow,lime,cyan,blue,magenta,red)" :
            s.fx === FX.FIRE ? "#ff6a00" : s.fx === FX.ICE ? "#40a0ff" : s.fx === FX.PATTERN ? "conic-gradient(#ff6a00,#2040ff,#20d0c0,#ff6a00)" :
            "rgb(" + s.a.join(",") + ")";
          li.appendChild(sw);
          var txt = el("span");
          var b = el("b", null, EFFECT_NAMES[s.fx]);
          txt.appendChild(el("span", "rd-touch-light-mono", "LEDs " + (s.start + 1) + "–" + (s.end + 1) + " "));
          txt.appendChild(b);
          txt.appendChild(document.createTextNode(" · " + EFFECT_HINTS[s.fx] + (s.rev ? " Reversed." : "") + (s.mir ? " Mirrored." : "")));
          li.appendChild(txt);
          secList.appendChild(li);
        }
        capNote.textContent = "Section ranges rescale when you change the LED count (presets are authored for 50). On the device a 2 A supply caps brightness at " +
          ledCap(state.count) + "/255 for " + state.count + " LEDs; the drawing shows the frame before that cap.";
        syncPattern();
        updateBadges();
      }
      function updateBadges() {
        badge.textContent = (current >= 0 ? BUILTIN[current].name : "Painted pattern") + " · " + state.nsec + (state.nsec === 1 ? " section" : " sections");
        badge2.textContent = page === 1 ? "drag to paint" : state.count + " LEDs";
        canvas.setAttribute("aria-label", "Simulated strip of " + state.count + " LEDs showing " + badge.textContent);
      }

      briS.inp.addEventListener("input", function () { state.bri = +briS.inp.value; syncAll(); refresh(); });
      spdS.inp.addEventListener("input", function () { state.speedOffset = +spdS.inp.value; syncAll(); });
      playBtn.addEventListener("click", function () { running = !running; last = 0; syncAll(); });

      /* ---------- canvas drawing */
      var ctx2 = canvas.getContext("2d");
      var W = 0, H = 0, dpr = 1, layout = null;
      function resizeCanvas() {
        var w = wrap.clientWidth || 320;
        dpr = Math.min(2, window.devicePixelRatio || 1);
        var n = state.count;
        var ring = n <= 150;
        var h = ring ? Math.min(w, 340) : Math.round(Math.min(w * 0.5, 360));
        W = w; H = h;
        canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
        canvas.style.height = h + "px";
        var pos = new Float32Array(n * 2), dot;
        if (ring) {
          var R = Math.min(w, h) / 2 - (n > 60 ? 16 : 24), cx = w / 2, cy = h / 2 + 6;
          for (var i = 0; i < n; i++) {
            var a = -Math.PI / 2 + i / n * Math.PI * 2;
            pos[i * 2] = cx + Math.cos(a) * R; pos[i * 2 + 1] = cy + Math.sin(a) * R;
          }
          dot = Math.min(9, (2 * Math.PI * R / n) * 0.36);
          layout = { ring: true, cx: cx, cy: cy, R: R, pos: pos, dot: dot, n: n };
        } else {
          var cols = 50, rows = Math.ceil(n / cols), padX = 14, top = 30, padB = 12;
          var sx = (w - padX * 2) / cols, sy = (h - top - padB) / rows;
          for (var j = 0; j < n; j++) {
            var row = Math.floor(j / cols), col = j % cols;
            if (row & 1) col = cols - 1 - col;      // serpentine wiring, as a strip laid back and forth
            pos[j * 2] = padX + (col + 0.5) * sx; pos[j * 2 + 1] = top + (row + 0.5) * sy;
          }
          dot = Math.max(1.2, Math.min(sx, sy) * 0.4);
          layout = { ring: false, pos: pos, dot: dot, n: n, sx: sx, sy: sy, padX: padX, top: top, cols: cols };
        }
        draw();
      }
      function draw() {
        if (!layout) return;
        var g = ctx2, n = Math.min(layout.n, state.count), pos = layout.pos, d = layout.dot;
        g.setTransform(dpr, 0, 0, dpr, 0, 0);
        g.globalCompositeOperation = "source-over";
        g.fillStyle = "#06090d";
        g.fillRect(0, 0, W, H);
        if (layout.ring) {
          g.strokeStyle = "#111a24"; g.lineWidth = d * 2.6;
          g.beginPath(); g.arc(layout.cx, layout.cy, layout.R, 0, Math.PI * 2); g.stroke();
        }
        // unlit LED bodies
        g.fillStyle = "#18212c";
        g.beginPath();
        for (var i = 0; i < n; i++) { g.moveTo(pos[i * 2] + d, pos[i * 2 + 1]); g.arc(pos[i * 2], pos[i * 2 + 1], d, 0, Math.PI * 2); }
        g.fill();
        g.globalCompositeOperation = "lighter";
        var glow = n <= 150;
        for (var k = 0; k < n; k++) {
          var r = LIFT[frame[k * 3]], gg = LIFT[frame[k * 3 + 1]], b = LIFT[frame[k * 3 + 2]];
          if (!(r | gg | b)) continue;
          var x = pos[k * 2], y = pos[k * 2 + 1];
          if (glow) {
            g.fillStyle = "rgba(" + r + "," + gg + "," + b + ",0.16)";
            g.beginPath(); g.arc(x, y, d * 2.4, 0, Math.PI * 2); g.fill();
          }
          g.fillStyle = "rgb(" + r + "," + gg + "," + b + ")";
          g.beginPath(); g.arc(x, y, d, 0, Math.PI * 2); g.fill();
        }
        g.globalCompositeOperation = "source-over";
      }

      // Thumbnails: each preset rendered by its own engine instance on a 24-LED ring, as on the Scenes screen.
      function drawThumbs() {
        tileBtns.forEach(function (t, i) {
          var st = { count: 50, bri: 255, nsec: 0, sec: [], solo: -1, paused: false, beat_sync: false, bpm: 120, speedOffset: 0 };
          applyPreset(st, BUILTIN[i]);
          resize(st, 24);
          var rr = new Renderer();
          for (var f = 0; f < 60; f++) rr.render(st, 1 / 24);
          var fr = rr.frame, g = t.c.getContext("2d"), c = 58, R = 46;
          g.clearRect(0, 0, 116, 116);
          for (var k = 0; k < 24; k++) {
            var a = -Math.PI / 2 + k / 24 * Math.PI * 2, x = c + Math.cos(a) * R, y = c + Math.sin(a) * R;
            var r = LIFT[fr[k * 3]], gg = LIFT[fr[k * 3 + 1]], b = LIFT[fr[k * 3 + 2]];
            g.fillStyle = (r | gg | b) ? "rgb(" + r + "," + gg + "," + b + ")" : "#1d2836";
            g.beginPath(); g.arc(x, y, 6.5, 0, Math.PI * 2); g.fill();
          }
        });
      }

      /* ---------- painting on the LEDs */
      function ledAt(ev) {
        var rect = canvas.getBoundingClientRect(), x = ev.clientX - rect.left, y = ev.clientY - rect.top;
        if (!layout) return -1;
        if (layout.ring) {
          var dx = x - layout.cx, dy = y - layout.cy, dist = Math.sqrt(dx * dx + dy * dy);
          if (Math.abs(dist - layout.R) > Math.max(24, layout.dot * 3)) return -1;
          var a = Math.atan2(dy, dx) + Math.PI / 2; if (a < 0) a += Math.PI * 2;
          return Math.round(a / (Math.PI * 2) * layout.n) % layout.n;
        }
        var col = Math.floor((x - layout.padX) / layout.sx), row = Math.floor((y - layout.top) / layout.sy);
        if (col < 0 || col >= layout.cols || row < 0) return -1;
        if (row & 1) col = layout.cols - 1 - col;
        var idx = row * layout.cols + col;
        return idx < layout.n ? idx : -1;
      }
      function paintLed(idx) {
        if (idx < 0) return;
        if (current !== -1) usePattern();
        var s = state.sec[0], length = s.end - s.start + 1;
        var local = idx - s.start;
        if (local < 0 || local >= length) return;
        // invert the renderer: output pixel -> rendered pixel -> pattern step (engine::pattern_step)
        var src = source_index(local, length, s.mir, s.rev), rendered = s.mir ? (length + 1) >> 1 : length;
        var step = pattern_step(src, rendered, s.pattern_len, s.pattern_repeat, renderer.phase[0], s.pattern_move);
        if (s.pattern[step] !== paint) { s.pattern[step] = paint; syncPattern(); refresh(); }
      }
      var painting = false;
      function onDown(e) {
        if (page !== 1) return;
        painting = true;
        try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
        paintLed(ledAt(e));
        e.preventDefault();
      }
      function onMove(e) { if (painting) paintLed(ledAt(e)); }
      function onUp() { painting = false; }
      function onCanvasClick() { if (page !== 1) showPage(1); }
      canvas.addEventListener("click", onCanvasClick);
      canvas.addEventListener("pointerdown", onDown);
      canvas.addEventListener("pointermove", onMove);
      canvas.addEventListener("pointerup", onUp);
      canvas.addEventListener("pointercancel", onUp);

      // dragging across the step buttons
      var stepDrag = false;
      function stepFromEvent(e) {
        var t = document.elementFromPoint(e.clientX, e.clientY);
        return t && t.dataset && t.dataset.step != null && stepsBox.contains(t) ? +t.dataset.step : -1;
      }
      stepsBox.addEventListener("pointerdown", function (e) {
        var i = stepFromEvent(e); if (i < 0) return;
        stepDrag = true; paintStep(i);
        try { stepsBox.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
        e.preventDefault();
      });
      stepsBox.addEventListener("pointermove", function (e) {
        if (!stepDrag) return;
        var i = stepFromEvent(e); if (i >= 0 && patternSec.pattern[i] !== paint) paintStep(i);
      });
      function endStep() { stepDrag = false; }
      stepsBox.addEventListener("pointerup", endStep);
      stepsBox.addEventListener("pointercancel", endStep);

      /* ---------- audio (drum box) */
      var audio = null, kit = 0, kickLink = true, kickFlash = 0;
      function syncDrums() {
        kit808.setAttribute("aria-pressed", String(kit === 0));
        kit909.setAttribute("aria-pressed", String(kit === 1));
        drumPlay.textContent = audio && audio.playing ? "Stop drums" : "Start drums";
        drumPlay.setAttribute("aria-pressed", String(!!(audio && audio.playing)));
        linkB.setAttribute("aria-pressed", String(kickLink));
        bpmOut.textContent = bpmIn.value + " BPM";
      }
      function startAudio() {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        var ac;
        try { ac = new AC({ sampleRate: 22050 }); } catch (e) { ac = new AC(); }
        var rate = ac.sampleRate;
        var drums = makeDrums(rate);
        var params = { level: 217, tune: 128, decay: 128, tone: 128 };    // groove_default()
        var swing = 36;                                                    // groove_default(kSwing)
        var node = ac.createScriptProcessor(1024, 0, 1);
        var bus = new Float32Array(1024);
        var a = { ac: ac, node: node, playing: true, pos: 0, step: -1, pending: [] };
        a.hit = function (row) { a.pending.push(row); };
        node.onaudioprocess = function (ev) {
          var out = ev.outputBuffer.getChannelData(0), n = out.length, i;
          for (i = 0; i < n; i++) bus[i] = 0;
          while (a.pending.length) drums.trigger(a.pending.shift(), 0.8, false, kit, params);
          if (!a.playing) { drums.render(bus, n, 0); }
          else {
            var stepLen = rate * 60 / (+bpmIn.value) / 4, loop = stepLen * 16, sw = swing * (stepLen / 2) / 255;
            // split the block at each step start (odd 16ths late by the swing), as Groove::fire_drums
            var t0 = a.pos, cursor = 0;
            var evs = [];
            for (var s = 0; s < 16; s++) {
              var at = s * stepLen + (s & 1 ? sw : 0);
              var off = at - t0; if (off < 0) off += loop;
              if (off < n) evs.push({ off: Math.floor(off), s: s });
            }
            evs.sort(function (x, y) { return x.off - y.off; });
            for (var e = 0; e < evs.length; e++) {
              drums.render(bus, evs[e].off, cursor);
              cursor = Math.max(cursor, evs[e].off);
              var col = evs[e].s;
              a.step = col;
              for (var row = 0; row < kDrumCount; row++) {
                if (steps[row][col]) { drums.trigger(row, 0.8, false, kit, params); if (row === kBD) a.kick = true; }
              }
            }
            drums.render(bus, n, cursor);
            a.pos = (a.pos + n) % loop;
          }
          for (i = 0; i < n; i++) { var v = bus[i] * 0.62; out[i] = v > 1 ? 1 : v < -1 ? -1 : v; }
        };
        node.connect(ac.destination);
        return a;
      }
      drumPlay.addEventListener("click", function () {
        if (!audio) { audio = startAudio(); if (!audio) { drumPlay.textContent = "No Web Audio"; return; } }
        else if (audio.playing) { audio.playing = false; audio.step = -1; }
        else { audio.playing = true; audio.pos = 0; if (audio.ac.state === "suspended") audio.ac.resume(); }
        syncDrums();
      });
      kit808.addEventListener("click", function () { kit = 0; syncDrums(); });
      kit909.addEventListener("click", function () { kit = 1; syncDrums(); });
      clearB.addEventListener("click", function () {
        for (var r2 = 0; r2 < kDrumCount; r2++) for (var c2 = 0; c2 < 16; c2++) { steps[r2][c2] = false; cells[r2][c2].setAttribute("aria-pressed", "false"); }
      });
      linkB.addEventListener("click", function () { kickLink = !kickLink; syncDrums(); });
      bpmIn.addEventListener("input", syncDrums);

      /* ---------- loop */
      var raf = 0, last = 0, acc = 0, shownStep = -1;
      function tick(now) {
        raf = requestAnimationFrame(tick);
        if (document.hidden) { last = 0; return; }
        var dt = last ? Math.min(0.25, (now - last) / 1000) : 0;
        last = now;
        // playhead on the drum grid
        var st = audio && audio.playing ? audio.step : -1;
        if (st !== shownStep) {
          for (var r3 = 0; r3 < kDrumCount; r3++) {
            if (shownStep >= 0) cells[r3][shownStep].classList.remove("now");
            if (st >= 0) cells[r3][st].classList.add("now");
          }
          shownStep = st;
        }
        if (audio && audio.kick) {
          audio.kick = false;
          if (kickLink && !reduce) kickFlash = 1;
        }
        if (!running && !(kickFlash > 0)) return;
        acc += dt;
        var did = false;
        if (running) {
          var guard = 0;
          while (acc >= 1 / 24 && guard++ < 4) { renderer.render(state, 1 / 24); acc -= 1 / 24; did = true; }
          if (acc > 1 / 24) acc = 0;
        }
        if (kickFlash > 0) {
          // drum link (browser-only): a kick lifts the global level for a moment
          var keep = state.bri;
          state.bri = Math.min(255, keep + Math.round((255 - keep) * kickFlash));
          renderer.render(state, 0); state.bri = keep;
          kickFlash = Math.max(0, kickFlash - dt * 6);
          did = true;
        }
        if (did) draw();
      }

      function onVis() {
        if (!audio) return;
        if (document.hidden) audio.ac.suspend(); else audio.ac.resume();
      }
      document.addEventListener("visibilitychange", onVis);

      var ro = null, wasWide = null;
      function onResize() {
        var wide = container.clientWidth >= 640;
        if (wide !== wasWide) { root.classList.toggle("is-wide", wide); wasWide = wide; }
        resizeCanvas();
      }
      if (window.ResizeObserver) { ro = new ResizeObserver(function () { onResize(); }); ro.observe(container); }
      else window.addEventListener("resize", onResize);

      // start
      showPage(0);
      choosePreset(0);
      syncDrums();
      onResize();
      drawThumbs();
      if (!running) prime(); else { for (var pf = 0; pf < 24; pf++) renderer.render(state, 1 / 24); draw(); }
      raf = requestAnimationFrame(tick);

      return function cleanup() {
        cancelAnimationFrame(raf);
        document.removeEventListener("visibilitychange", onVis);
        if (ro) ro.disconnect(); else window.removeEventListener("resize", onResize);
        if (audio) {
          try { audio.node.onaudioprocess = null; audio.node.disconnect(); } catch (e) { /* ignore */ }
          try { audio.ac.close(); } catch (e) { /* ignore */ }
          audio = null;
        }
        root.remove();
      };
    }
  });
})();
