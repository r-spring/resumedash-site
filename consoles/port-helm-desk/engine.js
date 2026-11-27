/* The Helm Desk LED path, ported from multi_console/programs/helm_desk: effect.py (HelmEffect,
   the plan's effect reference), the LampWash and spin_pose of viewer.py, host.step_leds, and
   multi/driver/power_governor.py. Same state S, same order of operations, float64 as in the
   Python; the sparks use Math.random. The joystick overlay (fx.py) is not ported. */
(function () {
  "use strict";
  var UPPER = ["#c45cff", "#3aa0ff", "#3dffe0", "#ffe14a", "#ff7a3c", "#ff5ea8", "#fff6ee"];
  var LEFT = ["#fff6ee", "#7dff5a", "#ff4d4d", "#b388ff", "#8fd4ff", "#ffb067", "#ff8ad8", "#4de8ff", "#000000"];
  var WARM = "#ffd9a8";
  var PARAMS = [
    ["brightness", "float", 255, 0, 255], ["hue", "float", 18, -180, 180], ["speed", "float", 2.245, 0.1, 4],
    ["steer", "float", -0.35, -1, 1], ["bands", "int", 1, 1, 6], ["shift", "float", 0, 0, 1],
    ["mains", "bool", true], ["motion", "bool", true], ["limiter", "bool", false], ["spectrum", "bool", false],
    ["mirror", "bool", false], ["pulse", "bool", false], ["third0", "bool", true], ["third1", "bool", true],
    ["third2", "bool", true], ["wash", "bool", false],
    ["saturation", "float", 0.92, 0, 1], ["width", "float", 0.38, 0, 1], ["bloom", "float", 0.9, 0, 1],
    ["sparkle", "float", 0.18, 0, 1], ["floor", "float", 0.22, 0, 1], ["softness", "float", 0.5, 0, 1],
    ["spread", "float", 0, 0, 1], ["pulse_rate", "float", 0.5, 0.1, 2], ["pulse_depth", "float", 0.6, 0, 1],
    ["decay", "float", 0.5, 0, 1], ["coupling", "float", 0.3, 0, 1], ["tail", "float", 0.4, 0, 1],
    ["heads", "float", 0.25, 0, 1], ["opacity", "float", 1, 0, 1], ["drift", "float", 0, 0, 1],
    ["reverse", "bool", false], ["chase", "bool", false],
    ["start", "color", UPPER[0]], ["end", "color", UPPER[6]],
    ["sparkle_pigment", "color", LEFT[0]], ["floor_pigment", "color", LEFT[8]]
  ];
  var SPEC = {};
  PARAMS.forEach(function (p) { SPEC[p[0]] = p; });
  function defaults() { var d = {}; PARAMS.forEach(function (p) { d[p[0]] = p[2]; }); return d; }
  function rgb01(h) {
    if (typeof h !== "string" || h.length !== 7 || h[0] !== "#") return null;
    var v = parseInt(h.slice(1), 16);
    if (!isFinite(v)) return null;
    return [(v >> 16) / 255, (v >> 8 & 255) / 255, (v & 255) / 255];
  }
  function frac(x) { return x - Math.floor(x); }
  function clip(x, lo, hi) { return x < lo ? lo : x > hi ? hi : x; }

  function HelmEffect(n) {
    n = Math.max(1, Math.floor(n));
    this.n = n;
    this.u = new Float64Array(n);
    this.third = new Int32Array(n);
    for (var i = 0; i < n; i++) { this.u[i] = i / Math.max(n - 1, 1); this.third[i] = Math.floor(i * 3 / n); }
    this.out = new Float64Array(n * 3);
    this.spark = new Float64Array(n);
    this.c = new Float64Array(n * 3);
    this.U = new Float64Array(n); this.G = new Float64Array(n); this.E = new Float64Array(n);
    this.phase = 0;
    this.driftPhase = 0;
    this.colors = {};
  }
  HelmEffect.prototype.burst = function () { this.spark.fill(1); };
  HelmEffect.prototype.rgb = function (h) {
    var got = this.colors[h];
    if (!got) got = this.colors[h] = rgb01(h) || [1, 1, 1];
    return got;
  };
  function hsvToRgb(h, s, v, out, k3) {
    var ns = [5, 3, 1];
    for (var ch = 0; ch < 3; ch++) {
      var k = (ns[ch] + h * 6) % 6;
      if (k < 0) k += 6;
      out[k3 + ch] = v - v * s * clip(Math.min(k, 4 - k), 0, 1);
    }
  }
  HelmEffect.prototype.compute = function (S, t, dt, bell) {
    var n = this.n, u = this.u, out = this.out, c = this.c, U = this.U, G = this.G, E = this.E, i, ch;
    dt = dt > 0 ? dt : 0;
    bell = bell || 0;
    var master = S.brightness / 255 * (S.limiter ? 0.35 : 1) * S.opacity * S.bloom;
    if (S.pulse) master *= 1 - S.pulse_depth * 0.5 * (1 - Math.cos(2 * Math.PI * S.pulse_rate * t));
    master *= 1 - S.coupling * 0.35 * bell;
    if (!S.mains) master = 0;
    var direction = S.reverse ? -1 : 1, motion = S.motion;
    if (motion) {
      this.phase = frac(this.phase + direction * S.speed * 0.12 * dt);
      this.driftPhase = frac(this.driftPhase + S.drift * 0.11 * dt);
    }
    var travel = this.phase + S.steer * 0.35 + S.shift, width = S.width, w = 0.06 + width * 0.42;
    var bands = S.bands, sat = S.saturation;
    var thirds = [S.third0, S.third1, S.third2];
    for (i = 0; i < n; i++) U[i] = S.mirror ? 1 - Math.abs(u[i] * 2 - 1) : u[i];
    if (S.spectrum) {
      var k = (0.4 + width * 2.6) * bands;
      for (i = 0; i < n; i++) hsvToRgb(frac(U[i] * k + travel), sat, 1, c, i * 3);
    } else {
      if (S.chase) {
        var heads = 1 + Math.floor(S.heads * 3 + 0.5), tl = 0.05 + S.tail * 0.45;
        for (i = 0; i < n; i++) {
          var e = 0;
          for (var h = 0; h < heads; h++) {
            var g = 1 - frac(travel + h / heads - U[i]) / tl;
            g = g > 0 ? g * g : 0;
            if (g > e) e = g;
          }
          E[i] = e;
          G[i] = U[i];
        }
      } else {
        var tf = travel - Math.floor(travel), soft = S.softness * w + 1e-3;
        for (i = 0; i < n; i++) {
          var d = Math.abs(frac(U[i] * bands) - tf);
          d = Math.min(d, 1 - d);
          E[i] = clip((w - d) / soft, 0, 1);
          G[i] = frac(U[i] * bands + travel);
        }
      }
      var a = this.rgb(S.start), b = this.rgb(S.end), fp = this.rgb(S.floor_pigment), fl = S.floor;
      var blackFloor = fp[0] === 0 && fp[1] === 0 && fp[2] === 0;
      for (i = 0; i < n; i++) {
        for (ch = 0; ch < 3; ch++) c[i * 3 + ch] = G[i] * (b[ch] - a[ch]) + a[ch];
        var mean = (c[i * 3] + c[i * 3 + 1] + c[i * 3 + 2]) / 3;
        for (ch = 0; ch < 3; ch++) c[i * 3 + ch] = mean + (c[i * 3 + ch] - mean) * sat;
        var X = (1 - E[i]) * fl;
        if (blackFloor) for (ch = 0; ch < 3; ch++) c[i * 3 + ch] *= E[i] + X;
        else for (ch = 0; ch < 3; ch++) c[i * 3 + ch] = c[i * 3 + ch] * E[i] + X * fp[ch];
      }
    }
    // Hue turn in HSV: hue / 360 + drift phase + spread * u.
    var hueAdd = S.hue / 360 + this.driftPhase;
    for (i = 0; i < n; i++) {
      var r = c[i * 3], gg = c[i * 3 + 1], bb = c[i * 3 + 2];
      var V = Math.max(r, gg, bb), mn = Math.min(r, gg, bb), dd = V - mn, H;
      var X2 = Math.max(dd, 1e-300);
      if (V === r) H = (gg - bb) / X2;
      else if (V === gg) H = (bb - r) / X2 + 2;
      else H = (r - gg) / X2 + 4;
      H = frac(H / 6);
      if (dd === 0) H = 0;
      var Sv = dd / Math.max(V, 1e-300);
      hsvToRgb(frac(H + U[i] * S.spread + hueAdd), Sv, V, c, i * 3);
    }
    if (S.wash) {
      var warm = this.rgb(WARM);
      for (i = 0; i < n; i++) {
        var m4 = Math.max(c[i * 3], c[i * 3 + 1], c[i * 3 + 2]) * 0.4;
        for (ch = 0; ch < 3; ch++) c[i * 3 + ch] = c[i * 3 + ch] * 0.6 + m4 * warm[ch];
      }
    }
    // Sparks: lamps in a dark third always decay; lit lamps decay and spawn only with motion.
    var spark = this.spark, keep = Math.exp(-dt * (2 + (1 - S.decay) * 8)), chance = S.sparkle * dt * 14;
    for (i = 0; i < n; i++) {
      var on = thirds[this.third[i]];
      if (motion) {
        spark[i] *= keep;
        if (Math.random() < chance && on) spark[i] = 1;
      } else if (!on) spark[i] *= keep;
    }
    var sp = this.rgb(S.sparkle_pigment);
    for (i = 0; i < n; i++) {
      var lit = thirds[this.third[i]];
      for (ch = 0; ch < 3; ch++) {
        var v = Math.min(c[i * 3 + ch] + spark[i] * sp[ch], 1);
        out[i * 3 + ch] = lit ? v * master : 0;
      }
    }
    return out;
  };

  // ---- viewer.py: the camera, the spin clock and the lamp wash ----
  var RISE_S = 1.15, JUMP_S = 20, SPIN_S = 5, SPIN_A = 0.35, SPIN_B = 11.65, LIFT_S = 1.35, WHITE_S = 0.85;
  var CHARGE_AT = 6, FLASH_AT = 8.5, STREAK_AT = 9.05;
  function ease(u) { u = u < 0 ? 0 : u > 1 ? 1 : u; return u * u * (3 - 2 * u); }
  function spinPose(age) {
    age = age > 0 && isFinite(age) ? age : 0;
    var u = age >= SPIN_S ? 1 : age / SPIN_S, white;
    if (age >= SPIN_S) white = 1;
    else if (age <= SPIN_S - WHITE_S) white = 0;
    else { var t = (age - (SPIN_S - WHITE_S)) / WHITE_S; white = t >= 1 ? 1 : t * t; }
    return [u, ease(age >= LIFT_S ? 1 : age / LIFT_S), SPIN_A * age + SPIN_B * age * age * age / (3 * SPIN_S * SPIN_S), white];
  }
  function View() {
    this.mode = "desk"; this.u = 0; this.age = 0; this.jumpAge = 0; this.heldWhite = false; this.spinFromDesk = false;
  }
  View.prototype.blocks = function () { return this.mode !== "desk"; };
  View.prototype.lookUp = function () {
    if (this.mode !== "desk") return false;
    this.mode = "rising"; this.age = 0;
    return true;
  };
  View.prototype.lookDown = function () {
    if (this.mode === "spinning" && this.spinFromDesk) { this.mode = "desk"; this.u = 0; this.age = 0; this.heldWhite = false; return true; }
    if (["viewer", "jumping", "spinning"].indexOf(this.mode) < 0) return false;
    this.mode = "falling"; this.age = 0; this.u = 1; this.heldWhite = false;
    return true;
  };
  View.prototype.toggle = function () { return this.mode === "desk" ? this.lookUp() : this.lookDown(); };
  View.prototype.jump = function () {
    if (this.mode === "falling") return false;
    this.spinFromDesk = this.mode === "desk";
    this.mode = "spinning"; this.age = 0; this.heldWhite = false;
    if (!this.spinFromDesk) this.u = 1;
    return true;
  };
  View.prototype.tick = function (dt) {
    dt = dt > 0 && isFinite(dt) ? dt : 0;
    if (this.mode === "rising") {
      this.age += dt;
      this.u = Math.min(1, this.age / RISE_S);
      if (this.u >= 1) { this.mode = "viewer"; this.u = 1; this.age = 0; }
    } else if (this.mode === "falling") {
      this.age += dt;
      this.u = Math.max(0, 1 - this.age / RISE_S);
      if (this.u <= 0) { this.mode = "desk"; this.u = 0; this.age = 0; }
    } else if (this.mode === "spinning") {
      this.age += dt;
      this.u = 1;
      if (this.age >= SPIN_S) {
        this.age = SPIN_S;
        if (this.heldWhite) { this.mode = "jumping"; this.u = 1; this.jumpAge = STREAK_AT; this.heldWhite = false; }
        else this.heldWhite = true;
      }
    } else if (this.mode === "jumping") {
      this.jumpAge += dt;
      if (this.jumpAge >= JUMP_S) { this.mode = "viewer"; this.u = 1; }
    }
  };
  View.prototype.camera = function (h) { return ease(this.u) * h; };
  View.prototype.flash = function () {
    if (this.mode !== "rising") return 0;
    var x = (this.u - 0.55) / 0.1;
    return x <= -1 || x >= 1 ? 0 : (1 - x * x) * 0.78;
  };
  View.prototype.blur = function () {
    return this.mode === "rising" || this.mode === "falling" ? Math.sin(this.u * Math.PI) * 14 : 0;
  };

  var CRUISE = [46, 62, 150], CHARGE = [190, 220, 255], COOL = [28, 44, 120], HOT = [236, 246, 255];
  function band(x, phase, width) {
    var a = frac(x - phase);
    a = Math.min(a, 1 - a) / width;
    a = Math.max(1 - a, 0);
    return a * a;
  }
  function lampWash(levels, n, mode, u, jumpAge, spinAge) {
    var i, ch, k;
    if (mode === "desk") return;
    if (mode === "spinning") {
      var p = spinPose(spinAge), energy = 0.35 + 0.65 * ease(p[0]), keep = (1 - energy) * 0.25, heart = [255, 150, 60];
      for (i = 0; i < n * 3; i++) levels[i] = levels[i] * keep + (heart[i % 3] * (1 - p[3]) + 255 * p[3]) * energy;
      return;
    }
    if (mode === "rising" || mode === "falling") {
      k = ease(u);
      for (i = 0; i < n * 3; i++) levels[i] = levels[i] * (1 - 0.62 * k) + CHARGE[i % 3] * k;
      return;
    }
    if (mode === "viewer") {
      for (i = 0; i < n * 3; i++) levels[i] = levels[i] * 0.22 + CRUISE[i % 3];
      return;
    }
    var age = jumpAge > 0 ? jumpAge : 0;
    if (age < CHARGE_AT) {
      k = age / CHARGE_AT;
      for (i = 0; i < n * 3; i++) levels[i] = levels[i] * (0.3 + 0.15 * k) + CRUISE[i % 3] * (0.65 + 0.35 * k);
      return;
    }
    if (age < FLASH_AT) {
      k = (age - CHARGE_AT) / (FLASH_AT - CHARGE_AT);
      for (i = 0; i < n * 3; i++) levels[i] = levels[i] * (1 - k) + CHARGE[i % 3] * (0.45 + 0.55 * k);
      return;
    }
    if (age < STREAK_AT) { levels.fill(255); return; }
    var ph = age * (1.2 + (age - STREAK_AT) * 0.08);
    for (i = 0; i < n; i++) {
      var x = n > 1 ? i / (n - 1) : 0;
      var s = Math.max(band(x, ph, 0.055), band(x, ph + 0.41, 0.04));
      for (ch = 0; ch < 3; ch++) levels[i * 3 + ch] = s * (HOT[ch] - COOL[ch]) + COOL[ch];
    }
  }

  var RATED_MA_PER_LED = 60, MAX_MA_PER_LED = 50, HEADROOM = 0.94;
  function govern(frame, n, psuMa, out) {
    var total = 0, peak = 0, i;
    for (i = 0; i < n; i++) {
      var s = frame[i * 3] + frame[i * 3 + 1] + frame[i * 3 + 2];
      total += s;
      if (s > peak) peak = s;
    }
    var current = total / (n * 3 * 255) * (n * RATED_MA_PER_LED);
    var scale = Math.min(1, psuMa * HEADROOM / Math.max(current, 1e-9), MAX_MA_PER_LED / Math.max(peak * RATED_MA_PER_LED / 765, 1e-9));
    for (i = 0; i < n * 3; i++) out[i] = scale < 1 ? Math.floor(frame[i] * scale) : frame[i];
    return { ma: scale < 1 ? current * scale : current, scale: scale };
  }

  window.HD_ENGINE = {
    HelmEffect: HelmEffect, PARAMS: PARAMS, SPEC: SPEC, UPPER: UPPER, LEFT: LEFT, defaults: defaults,
    View: View, spinPose: spinPose, lampWash: lampWash, govern: govern, ease: ease,
    SPIN_S: SPIN_S, STREAK_AT: STREAK_AT, JUMP_S: JUMP_S
  };
})();
