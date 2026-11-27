/* The Engine Bay LED path, ported from multi_console/programs/engine_bay:
   effect.py (EngineBayEffect), frame.py (FrameCompute) and multi/driver/power_governor.py.
   Same parameters, same formulas, Float32 buffers; the sparkle noise uses Math.random. */
(function () {
  "use strict";

  var PARAMS = [
    ["near", "color", "#c45cff"], ["far", "color", "#8fd4ff"], ["spectrum", "bool", false],
    ["saturation", "float", 0.92, 0, 1], ["width", "float", 0.38, 0, 1], ["bloom", "float", 0.9, 0, 1],
    ["sparkle", "float", 0.18, 0, 1], ["hue", "float", 18, -180, 180], ["drift", "float", 0, 0, 1],
    ["speed", "float", 2.245, 0.1, 4], ["steer", "float", -0.35, -1, 1], ["reverse", "bool", false],
    ["motion", "bool", true], ["zones", "int", 65535, 0, 65535]
  ];

  function parseColor(v) {
    if (typeof v === "string") {
      var s = v.replace(/^#/, "");
      if (s.length === 3) s = s.split("").map(function (c) { return c + c; }).join("");
      var n = parseInt(s, 16);
      if (s.length === 6 && isFinite(n)) return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255];
    }
    return [1, 1, 1];
  }
  // Python colorsys, exactly.
  function rgbToHsv(r, g, b) {
    var maxc = Math.max(r, g, b), minc = Math.min(r, g, b), v = maxc;
    if (minc === maxc) return [0, 0, v];
    var s = (maxc - minc) / maxc;
    var rc = (maxc - r) / (maxc - minc), gc = (maxc - g) / (maxc - minc), bc = (maxc - b) / (maxc - minc), h;
    if (r === maxc) h = bc - gc;
    else if (g === maxc) h = 2 + rc - bc;
    else h = 4 + gc - rc;
    h = ((h / 6) % 1 + 1) % 1;
    return [h, s, v];
  }
  function hsvToRgb(h, s, v) {
    if (s === 0) return [v, v, v];
    var i = Math.floor(h * 6), f = h * 6 - i, p = v * (1 - s), q = v * (1 - s * f), t = v * (1 - s * (1 - f));
    i = ((i % 6) + 6) % 6;
    return [[v, t, p], [q, v, p], [p, v, t], [p, q, v], [t, p, v], [v, p, q]][i];
  }
  function mod1(x) { return ((x % 1) + 1) % 1; }
  function clip01(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }

  function EngineBayEffect(n) {
    this.n = n;
    this.out = new Float32Array(n * 4);
    this.u = new Float32Array(n);
    this.zone = new Int32Array(n);
    this.level = new Float32Array(n);
    this.scratch = new Float32Array(n);
    this.sparks = new Float32Array(n);
    for (var i = 0; i < n; i++) {
      this.u[i] = n > 1 ? i / (n - 1) : 0;
      this.zone[i] = Math.floor(i * 16 / Math.max(n, 1));
    }
    this.lastT = null;
    this.moving = true;
    this.phase = 0;
    this.huePhase = 0;
  }
  EngineBayEffect.PARAMS = PARAMS;
  EngineBayEffect.defaults = function () {
    var d = {};
    PARAMS.forEach(function (p) { d[p[0]] = p[2]; });
    return d;
  };
  EngineBayEffect.prototype.validate = function (params) {
    var out = {};
    PARAMS.forEach(function (spec) {
      var v = params[spec[0]];
      if (v === undefined) v = spec[2];
      if (spec[1] === "bool") v = typeof v === "boolean" ? v : spec[2];
      else if (spec[1] === "color") v = parseColor(v);
      else {
        if (typeof v !== "number" || !isFinite(v)) v = spec[2];
        v = Math.max(spec[3], Math.min(spec[4], v));
        if (spec[1] === "int") v = Math.trunc(v);
      }
      out[spec[0]] = v;
    });
    return out;
  };
  EngineBayEffect.prototype.compute = function (t, params, dt, speedScale) {
    var p = this.validate(params || {}), n = this.n, out = this.out, i;
    var motion = !!p.motion;
    if (dt == null) dt = this.lastT === null ? 0 : Math.max(0, t - this.lastT);
    dt = Math.max(0, dt) * Math.max(0, speedScale);
    this.lastT = t;
    if (!motion || !this.moving) dt = 0;
    this.moving = motion;
    var direction = p.reverse ? -1 : 1;
    this.phase = mod1(this.phase + dt * p.speed * direction * 0.12);
    this.huePhase = mod1(this.huePhase + dt * p.drift * 0.11);
    var hue = p.hue / 360 + this.huePhase, sat = p.saturation, width = p.width;
    var travel = this.phase + p.steer * 0.35;
    var level = this.level, u = this.u;
    if (p.spectrum) {
      var k = 0.4 + width * 2.6, offs = [0, 2 / 3, 1 / 3];
      for (i = 0; i < n; i++) {
        var pos = u[i] * k + travel + hue;
        for (var c = 0; c < 3; c++) {
          var x = mod1(pos + offs[c]) * 6 - 3;
          out[i * 4 + c] = clip01(Math.abs(x) - 1) * sat + (1 - sat);
        }
        level[i] = 1;
      }
    } else {
      var nr = rgbToHsv.apply(null, p.near), fr = rgbToHsv.apply(null, p.far);
      var a = hsvToRgb(mod1(nr[0] + hue), nr[1] * sat, nr[2]);
      var b = hsvToRgb(mod1(fr[0] + hue), fr[1] * sat, fr[2]);
      var wrapPos = travel % 1 !== 0, lobe = 0.06 + width * 0.42;
      for (i = 0; i < n; i++) {
        var q = wrapPos ? mod1(u[i] + travel) : u[i];
        out[i * 4] = q * (b[0] - a[0]) + a[0];
        out[i * 4 + 1] = q * (b[1] - a[1]) + a[1];
        out[i * 4 + 2] = q * (b[2] - a[2]) + a[2];
        var l = Math.abs(mod1(u[i] - travel + 0.5) - 0.5) / lobe;
        level[i] = clip01(1 - l) * 0.78 + 0.22;
      }
    }
    var sparkle = p.sparkle, bloom = p.bloom, sparks = this.sparks, scratch = this.scratch;
    if (dt > 0) {
      var decay = Math.exp(-5 * dt), chance = -Math.expm1(-sparkle * 3 * dt);
      for (i = 0; i < n; i++) {
        sparks[i] *= decay;
        if (Math.random() < chance) sparks[i] = 1;
      }
    }
    var zones = p.zones;
    for (i = 0; i < n; i++) {
      scratch[i] = sparks[i] * sparkle;
      var lv = Math.max(level[i], scratch[i]) * bloom;
      var zb = (zones >> this.zone[i]) & 1;
      out[i * 4 + 3] = zb;
      lv *= zb;
      var glint = scratch[i] * bloom * zb;
      out[i * 4] = clip01(out[i * 4] * lv + glint);
      out[i * 4 + 1] = clip01(out[i * 4 + 1] * lv + glint);
      out[i * 4 + 2] = clip01(out[i * 4 + 2] * lv + glint);
    }
    return out;
  };

  /* FrameCompute: the one layer over black, times opacity and master brightness, to bytes.
     The effect does not run (its clock and sparks stand still) while brightness is 0. */
  function FrameCompute(n) {
    this.n = n;
    this.out = new Uint8ClampedArray(n * 3);
  }
  FrameCompute.prototype.compute = function (t, layer, brightness, masterSpeed, dt) {
    var bright = brightness / 255, out = this.out, n = this.n;
    out.fill(0);
    if (bright > 0 && layer.enabled && layer.opacity > 0) {
      var rgba = layer.effect.compute(t, layer.params, dt, masterSpeed * layer.speed);
      for (var i = 0; i < n; i++) {
        var a = rgba[i * 4 + 3] * layer.opacity * bright;
        out[i * 3] = Math.round(clip01(rgba[i * 4] * a) * 255);
        out[i * 3 + 1] = Math.round(clip01(rgba[i * 4 + 1] * a) * 255);
        out[i * 3 + 2] = Math.round(clip01(rgba[i * 4 + 2] * a) * 255);
      }
    }
    return out;
  };

  /* PowerGovernor.govern_frame: scale the whole frame down when the estimated draw passes
     94 percent of the supply, or a single pixel passes 50 mA. */
  var RATED_MA_PER_LED = 60, MAX_MA_PER_LED = 50, HEADROOM = 0.94;
  function govern(frame, n, psuMa, out) {
    var total = 0, peak = 0, i;
    for (i = 0; i < n; i++) {
      var s = frame[i * 3] + frame[i * 3 + 1] + frame[i * 3 + 2];
      total += s;
      if (s > peak) peak = s;
    }
    var current = total / (n * 3 * 255) * (n * RATED_MA_PER_LED);
    var peakMa = peak * RATED_MA_PER_LED / 765;
    var scale = Math.min(1, psuMa * HEADROOM / Math.max(current, 1e-9), MAX_MA_PER_LED / Math.max(peakMa, 1e-9));
    for (i = 0; i < n * 3; i++) out[i] = scale < 1 ? Math.floor(frame[i] * scale) : frame[i];
    return { ma: scale < 1 ? current * scale : current, scale: scale };
  }

  window.EB_ENGINE = { EngineBayEffect: EngineBayEffect, FrameCompute: FrameCompute, govern: govern, parseColor: parseColor };
})();
