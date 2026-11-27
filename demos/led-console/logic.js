/*
 * LED Console: browser port of the strip logic behind the Light Playground.
 *
 * Ported (same maths, NumPy loops written out as JS loops) from the Python source:
 *   src/shape_map.py                     presets + resample_arc_length
 *   src/effects/base.py                  hsv_to_rgb_vec, parse_color
 *   src/effects/index_effects.py         solid, gradient, chase, rainbow, sparkle, meteor, fire
 *   src/effects/spatial_effects.py       radial_wave, linear_wave, plasma, paint (paint_segment)
 *   src/frame_compute.py                 normal blend over black + master brightness -> uint8
 *   multi_console/multi/driver/power_governor.py   estimate_draw_ma / govern_frame
 *   multi_console/multi/driver/config.py           RATED_MA_PER_LED, MAX_MA_PER_LED, HEADROOM
 *   src/led_setup.py                     safe_brightness (worst-case cap), MA_PER_LED, HEADROOM
 *
 * Simplification: fire and plasma sample a precomputed noise grid. The Pi builds it with
 * the opensimplex package when installed, else with the repo's own summed-sines fallback
 * (_build_simplex_grid). This port uses that fallback, seeded with a small JS PRNG, so the
 * flames look like the real ones but are not bit-identical.
 */
(function () {
  "use strict";

  // ---------- src/effects/base.py ----------
  function hsv(h, s, v, out, o) {
    h = h - Math.floor(h);
    var i = Math.floor(h * 6), f = h * 6 - i;
    i = i % 6;
    var p = v * (1 - s), q = v * (1 - s * f), t = v * (1 - s * (1 - f)), r, g, b;
    if (i === 0) { r = v; g = t; b = p; } else if (i === 1) { r = q; g = v; b = p; }
    else if (i === 2) { r = p; g = v; b = t; } else if (i === 3) { r = p; g = q; b = v; }
    else if (i === 4) { r = t; g = p; b = v; } else { r = v; g = p; b = q; }
    out[o] = r; out[o + 1] = g; out[o + 2] = b;
  }
  function parseColor(hex) {
    var s = String(hex).replace("#", "");
    if (s.length === 3) s = s[0] + s[0] + s[1] + s[1] + s[2] + s[2];
    return [parseInt(s.slice(0, 2), 16) / 255, parseInt(s.slice(2, 4), 16) / 255, parseInt(s.slice(4, 6), 16) / 255];
  }
  function mod1(x) { return x - Math.floor(x); }
  function interp(x, xp, fp) {
    if (x <= xp[0]) return fp[0];
    for (var k = 1; k < xp.length; k++) {
      if (x <= xp[k]) { var a = (x - xp[k - 1]) / (xp[k] - xp[k - 1] || 1); return fp[k - 1] + a * (fp[k] - fp[k - 1]); }
    }
    return fp[fp.length - 1];
  }
  function linspace(a, b, n) { var u = new Float32Array(n); for (var i = 0; i < n; i++) u[i] = n > 1 ? a + (b - a) * i / (n - 1) : a; return u; }

  // ---------- src/shape_map.py ----------
  function resampleArcLength(pts, n) {
    var m = pts.length, cum = [0];
    for (var i = 1; i < m; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    var total = cum[m - 1], out = new Float32Array(n * 2), xs = pts.map(function (p) { return p[0]; }), ys = pts.map(function (p) { return p[1]; });
    for (var j = 0; j < n; j++) { var tg = total * j / (n - 1); out[2 * j] = interp(tg, cum, xs); out[2 * j + 1] = interp(tg, cum, ys); }
    return out;
  }
  function fromXY(n, fx, fy) { var o = new Float32Array(n * 2); for (var i = 0; i < n; i++) { o[2 * i] = fx(i); o[2 * i + 1] = fy(i); } return o; }
  var PRESETS = {
    line: function (n) { return fromXY(n, function (i) { return 0.05 + 0.9 * i / (n - 1); }, function () { return 0.5; }); },
    circle: function (n) { return fromXY(n, function (i) { return 0.5 + 0.4 * Math.cos(2 * Math.PI * i / n); }, function (i) { return 0.5 + 0.4 * Math.sin(2 * Math.PI * i / n); }); },
    ellipse: function (n) { return fromXY(n, function (i) { return 0.5 + 0.45 * Math.cos(2 * Math.PI * i / n); }, function (i) { return 0.5 + 0.28 * Math.sin(2 * Math.PI * i / n); }); },
    spiral: function (n) {
      return fromXY(n, function (i) { var t = 6 * Math.PI * i / (n - 1), r = 0.02 + 0.40 * i / (n - 1); return 0.5 + r * Math.cos(t); },
        function (i) { var t = 6 * Math.PI * i / (n - 1), r = 0.02 + 0.40 * i / (n - 1); return 0.5 + r * Math.sin(t); });
    },
    sine: function (n) {
      return fromXY(n, function (i) { return 0.05 + 0.9 * i / (n - 1); },
        function (i) { var x = 0.05 + 0.9 * i / (n - 1); return 0.5 + 0.18 * Math.sin(2 * Math.PI * 2 * (x - 0.05) / 0.9); });
    },
    zigzag: function (n) {
      var rows = 5, poly = [];
      for (var i = 0; i < rows; i++) { var y = 0.1 + 0.8 * i / (rows - 1); if (i % 2 === 0) { poly.push([0.05, y], [0.95, y]); } else { poly.push([0.95, y], [0.05, y]); } }
      return resampleArcLength(poly, n);
    },
    s_curve: function (n) {
      return fromXY(n, function (i) { return 0.06 + 0.88 * i / (n - 1); },
        function (i) { var x = 0.06 + 0.88 * i / (n - 1); return 0.5 + 0.32 * Math.sin(Math.PI * (x - 0.06) / 0.44); });
    }
  };

  // ---------- noise grid + fire palette (index_effects._build_simplex_grid fallback) ----------
  function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function buildGrid(h, w, seed) {
    var rnd = mulberry32(seed), g = new Float32Array(h * w), k, x, y;
    for (k = 0; k < 6; k++) {
      var fx = 0.05 + 0.2 * rnd(), fy = 0.05 + 0.2 * rnd(), ph = 6.28 * rnd();
      for (y = 0; y < h; y++) for (x = 0; x < w; x++) g[y * w + x] += Math.sin(x * fx + y * fy + ph);
    }
    var lo = Infinity, hi = -Infinity;
    for (k = 0; k < g.length; k++) { if (g[k] < lo) lo = g[k]; if (g[k] > hi) hi = g[k]; }
    for (k = 0; k < g.length; k++) g[k] = (g[k] - lo) / Math.max(hi - lo, 1e-6);
    return g;
  }
  function buildPalette(stops) {
    var pos = stops.map(function (s) { return s[0]; }), lut = new Float32Array(256 * 3);
    for (var i = 0; i < 256; i++) for (var c = 0; c < 3; c++) lut[i * 3 + c] = interp(i / 255, pos, stops.map(function (s) { return s[1][c]; }));
    return lut;
  }
  var FIRE_PALETTE = buildPalette([[0, [0, 0, 0]], [0.2, [0.65, 0, 0]], [0.55, [1, 0.4, 0]], [0.85, [1, 0.95, 0.2]], [1, [1, 1, 0.9]]]);
  var WARM_PALETTE = buildPalette([[0, [0.05, 0, 0.2]], [0.5, [1, 0.4, 0.05]], [1, [1, 0.95, 0.7]]]);
  var FIRE_GRID = null, PLASMA_GRID = null;

  // ---------- effects: each fills out (n*4 RGBA in [0,1]) like Effect.compute ----------
  function makeEffect(name, n, shape) {
    var out = new Float32Array(n * 4), u = linspace(0, 1, n), tmp = new Float32Array(3);
    function fill(i, r, g, b, a) { out[4 * i] = r; out[4 * i + 1] = g; out[4 * i + 2] = b; out[4 * i + 3] = a; }
    var e = { name: name, out: out };
    if (name === "solid") {
      e.params = { color: "#ff5500" };
      e.compute = function () { var c = parseColor(e.params.color); for (var i = 0; i < n; i++) fill(i, c[0], c[1], c[2], 1); return out; };
    } else if (name === "gradient") {
      var gp = [0, 0.5, 1], gc = ["#ff0044", "#ffcc00", "#00aaff"].map(parseColor);
      e.compute = function () {
        for (var i = 0; i < n; i++) fill(i, interp(u[i], gp, gc.map(function (c) { return c[0]; })), interp(u[i], gp, gc.map(function (c) { return c[1]; })), interp(u[i], gp, gc.map(function (c) { return c[2]; })), 1);
        return out;
      };
    } else if (name === "rainbow") {
      e.compute = function (t) { for (var i = 0; i < n; i++) { hsv(u[i] * 1 + 0.2 * t, 1, 1, tmp, 0); fill(i, tmp[0], tmp[1], tmp[2], 1); } return out; };
    } else if (name === "chase") {
      e.params = { color: "#00ff88" };
      e.compute = function (t) {
        var c = parseColor(e.params.color), center = mod1(0.4 * t), w = 0.12;
        for (var i = 0; i < n; i++) {
          var d = mod1(u[i] - center + 0.5) - 0.5, m = Math.min(1, Math.max(0, 1 - (Math.abs(d) - w * 0.5) / 0.02));
          fill(i, c[0] * m, c[1] * m, c[2] * m, m);
        }
        return out;
      };
    } else if (name === "sparkle") {
      e.params = { color: "#ffffff" };
      var sb = new Float32Array(n), last = null;
      e.compute = function (t) {
        var c = parseColor(e.params.color), dt = last === null ? 1 / 60 : Math.max(0, t - last);
        last = t;
        var k = Math.exp(-3 * dt), p = Math.min(1, 0.04 * dt * 60);
        for (var i = 0; i < n; i++) { sb[i] *= k; if (Math.random() < p) sb[i] = 1; fill(i, c[0] * sb[i], c[1] * sb[i], c[2] * sb[i], sb[i]); }
        return out;
      };
    } else if (name === "meteor") {
      e.params = { color: "#ff4400" };
      e.compute = function (t) {
        var c = parseColor(e.params.color), head = mod1(0.7 * t);
        for (var i = 0; i < n; i++) { var v = Math.exp(-mod1(head - u[i]) / 0.25); fill(i, c[0] * v, c[1] * v, c[2] * v, v); }
        return out;
      };
    } else if (name === "fire") {
      if (!FIRE_GRID) FIRE_GRID = buildGrid(256, 64, 42);
      e.compute = function (t) {
        var H = 256, W = 64, tp = (1 * t) % H, lo = Math.floor(tp) % H, hi = (lo + 1) % H, fr = tp - Math.floor(tp);
        for (var i = 0; i < n; i++) {
          var cp = u[i] * W, cl = Math.floor(cp) % W, ch = (cl + 1) % W, cf = cp - Math.floor(cp);
          var bl = FIRE_GRID[lo * W + cl] * (1 - fr) + FIRE_GRID[hi * W + cl] * fr;
          var bh = FIRE_GRID[lo * W + ch] * (1 - fr) + FIRE_GRID[hi * W + ch] * fr;
          var v = (bl * (1 - cf) + bh * cf) * 1 * (0.35 + 0.65 * u[i]);
          v = Math.min(1, Math.max(0, v));
          var idx = Math.min(255, Math.floor(v * 255)) * 3;
          fill(i, FIRE_PALETTE[idx], FIRE_PALETTE[idx + 1], FIRE_PALETTE[idx + 2], v);
        }
        return out;
      };
    } else if (name === "radial_wave" || name === "linear_wave") {
      var geo = new Float32Array(n);
      for (var i0 = 0; i0 < n; i0++) {
        var dx = shape[2 * i0] - 0.5, dy = shape[2 * i0 + 1] - 0.5;
        geo[i0] = name === "radial_wave" ? Math.sqrt(dx * dx + dy * dy) * 4 : dx / 0.3; // freq 4 / wavelength 0.3, angle 0
      }
      var spd = name === "radial_wave" ? 0.6 : 0.5;
      e.compute = function (t) {
        for (var i = 0; i < n; i++) {
          var ph = geo[i] - spd * t, it = 0.5 + 0.5 * Math.cos(2 * Math.PI * ph);
          hsv(mod1(ph), 1, 1, tmp, 0);
          fill(i, tmp[0] * it, tmp[1] * it, tmp[2] * it, it);
        }
        return out;
      };
    } else if (name === "plasma") {
      if (!PLASMA_GRID) PLASMA_GRID = buildGrid(256, 256, 17);
      e.compute = function (t) {
        var G = 256, sc = 3, k = sc * (G / Math.max(sc, 1));
        for (var i = 0; i < n; i++) {
          var fx = ((shape[2 * i] * k + 0.3 * t * G * 0.05) % G + G) % G, fy = ((shape[2 * i + 1] * k + 0.3 * t * G * 0.03) % G + G) % G;
          var x0 = Math.floor(fx) % G, y0 = Math.floor(fy) % G, x1 = (x0 + 1) % G, y1 = (y0 + 1) % G, ax = fx - Math.floor(fx), ay = fy - Math.floor(fy);
          var v = PLASMA_GRID[y0 * G + x0] * (1 - ax) * (1 - ay) + PLASMA_GRID[y0 * G + x1] * ax * (1 - ay) + PLASMA_GRID[y1 * G + x0] * (1 - ax) * ay + PLASMA_GRID[y1 * G + x1] * ax * ay;
          var idx = Math.min(255, Math.max(0, Math.floor(v * 255))) * 3;
          fill(i, WARM_PALETTE[idx], WARM_PALETTE[idx + 1], WARM_PALETTE[idx + 2], 1);
        }
        return out;
      };
    }
    return e;
  }

  // ---------- spatial_effects.PaintOnTouchEffect (locked, decay 0 in the Playground) ----------
  function makePaint(n) {
    var rgb = new Float32Array(n * 3), bright = new Float32Array(n), out = new Float32Array(n * 4);
    return {
      name: "paint", rgb: rgb, bright: bright, out: out,
      paintSegment: function (shape, x0, y0, x1, y1, color, radius, falloff) {
        var vx = x1 - x0, vy = y1 - y0, l2 = vx * vx + vy * vy;
        for (var i = 0; i < n; i++) {
          var dx = shape[2 * i] - x0, dy = shape[2 * i + 1] - y0;
          if (l2 > 1e-12) { var pr = Math.min(1, Math.max(0, (dx * vx + dy * vy) / l2)); dx -= pr * vx; dy -= pr * vy; }
          var m = Math.pow(Math.min(1, Math.max(0, 1 - Math.sqrt(dx * dx + dy * dy) / Math.max(radius, 1e-4))), falloff);
          if (m <= 0) continue;
          for (var c = 0; c < 3; c++) rgb[3 * i + c] = rgb[3 * i + c] * (1 - m) + m * color[c];
          if (m > bright[i]) bright[i] = m;
        }
      },
      clear: function () { rgb.fill(0); bright.fill(0); },
      compute: function () {
        for (var i = 0; i < n; i++) { for (var c = 0; c < 3; c++) out[4 * i + c] = rgb[3 * i + c] * bright[i]; out[4 * i + 3] = bright[i]; }
        return out;
      }
    };
  }

  // ---------- src/frame_compute.py: one layer, blend "normal" over black, master brightness ----------
  function composeFrame(rgba, n, brightness, outU8) {
    var b = brightness / 255;
    for (var i = 0; i < n; i++) {
      var a = rgba[4 * i + 3];
      for (var c = 0; c < 3; c++) {
        var v = Math.min(1, Math.max(0, rgba[4 * i + c] * a * b));
        outU8[3 * i + c] = Math.round(v * 255);
      }
    }
    return outU8;
  }

  // ---------- multi_console/multi/driver/power_governor.py + driver/config.py ----------
  var GOV = { RATED_MA_PER_LED: 60.0, MAX_MA_PER_LED: 50.0, HEADROOM: 0.94, PSU_MIN_MA: 500, PSU_HARD_CEILING_MA: 8000 };
  function estimateDrawMa(frame, n) {
    var s = 0; for (var i = 0; i < n * 3; i++) s += frame[i];
    return s / (n * 3 * 255) * (n * GOV.RATED_MA_PER_LED);
  }
  function governFrame(raw, n, psuMa, outU8) {
    psuMa = Math.min(Math.max(GOV.PSU_MIN_MA, psuMa), GOV.PSU_HARD_CEILING_MA);
    var current = estimateDrawMa(raw, n), budget = psuMa * GOV.HEADROOM, peak = 0;
    for (var i = 0; i < n; i++) { var p = raw[3 * i] + raw[3 * i + 1] + raw[3 * i + 2]; if (p > peak) peak = p; }
    var peakMa = peak * GOV.RATED_MA_PER_LED / 765;
    var supplyScale = budget / Math.max(current, 1e-9), pixelScale = GOV.MAX_MA_PER_LED / Math.max(peakMa, 1e-9);
    var scale = Math.min(1, supplyScale, pixelScale);
    for (var j = 0; j < n * 3; j++) outU8[j] = scale < 1 ? Math.floor(raw[j] * scale) : raw[j];
    return {
      requestedMa: current, budgetMa: budget, psuMa: psuMa, scale: scale, peakMa: peakMa,
      limiter: scale >= 1 ? "none" : (supplyScale <= pixelScale ? "supply" : "pixel"),
      sentMa: estimateDrawMa(outU8, n)
    };
  }

  // ---------- src/led_setup.py: the static worst-case cap the src/ console sends at ----------
  function safeBrightness(count, psuMa) {
    var MA_PER_LED = 60, HEADROOM = 0.94, PSU_HARD_MAX_MA = 7500, MAX_MA_PER_LED = 55;
    var budget = Math.max(0, Math.min(psuMa, PSU_HARD_MAX_MA)) * HEADROOM;
    var cap = 255 * budget / (Math.max(1, count) * MA_PER_LED);
    var perLed = Math.max(1, Math.min(255, Math.floor(255 * MAX_MA_PER_LED / MA_PER_LED)));
    return Math.max(0, Math.min(perLed, Math.floor(cap)));
  }

  window.RD_LED_CONSOLE = {
    PRESETS: PRESETS, makeEffect: makeEffect, makePaint: makePaint, composeFrame: composeFrame,
    governFrame: governFrame, safeBrightness: safeBrightness, GOV: GOV
  };
})();
