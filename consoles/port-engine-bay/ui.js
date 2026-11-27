/* Engine Bay console: a browser port of multi_console/programs/engine_bay (theme.py,
   host.py, setup_screen.py, main.py). The 1920 by 720 surface is drawn on one canvas exactly
   as the Pygame theme draws it: dashboard on the left, the photographic panel in the middle,
   the quick rail on the right. Controls, motion constants and the LED path are the Python
   numbers. The strip is simulated below the surface. */
(function () {
  "use strict";
  var E = window.EB_ENGINE, LS = window.EB_LAYERS, clamp = LS.clamp;
  var W = 1920, H = 720;

  // ---- theme constants (theme.py) ----------------------------------------------
  var NEAR = ["#c45cff", "#3aa0ff", "#3dffe0", "#ffe14a", "#ff7a3c", "#ff5ea8"];
  var FAR = ["#fff6ee", "#7dff5a", "#ff4d4d", "#b388ff", "#8fd4ff", "#ffb067"];
  var KNOBS = ["saturation", "width", "bloom", "sparkle"];
  var KNOB_DEFAULT = [0.92, 0.38, 0.9, 0.18];
  var SWITCHES = ["Mains", "Motion", "Limiter", "Spectrum"];
  var SAT_WRAP = 1.0, KNOB_WRAP = 0.15;
  var EASE_IN = 1, EASE_OUT = 2;
  var SWITCH_S = 0.18, SWITCH_SETTLE_S = 0.07, SWITCH_AMP = 0.05, ZONE_S = 0.14;
  var KEY_DOWN_S = 0.07, KEY_UP_S = 0.14, HOLD_S = 0.4, SWEEP = 0.5;
  var TRIM_DOWN_S = 0.08, TRIM_UP_S = 0.12, JACK_S = 0.2, JACK_FLASH = 1.35;
  var STICK_W = 20, STICK_Z = 0.62, NEEDLE_W = 19, NEEDLE_Z = 0.7;
  var COAST_TAU = 0.35, COAST_MAX = 900;
  var STICK_REACH = 60, FLICK_SPEED = 0.6, FLICK_S = 0.18, KICK_S = 0.09;
  var STICK_SWITCH = 1.4, STICK_FADE_S = 0.08, STICK_FADE_T = 0.15;
  var TAP_SLOP = 6, TAP_S = 0.25, PULL_FOLLOW = 14.91, PULL_SNAP = 4e-4, THRUST_SNAP = 30;
  var TRAVEL_PX = 158.4, DETENT_PX = 4, SWITCH_W = 232, SWITCH_H = 64;
  var DEFAULT_BRIGHTNESS = 150;

  function hexRgb(h) { var c = E.parseColor(h); return [Math.round(c[0] * 255), Math.round(c[1] * 255), Math.round(c[2] * 255)]; }
  var SW_ID = ["sw0", "sw1", "sw2", "sw3"], K_ID = ["k0", "k1", "k2", "k3"];
  var K_GLOW = ["k0_glow", "k1_glow", "k2_glow", "k3_glow"];
  var K_TINT = ["#c890ff", "#7ff5e6", "#c890ff", "#c890ff"].map(hexRgb);
  var ZID = [], NEAR_ID = [], FAR_ID = [], NEAR_GLOW = [], FAR_GLOW = [];
  for (var z = 0; z < 16; z++) ZID.push("z" + (z < 10 ? "0" : "") + z);
  for (var j = 0; j < 6; j++) { NEAR_ID.push("near" + j); FAR_ID.push("far" + j); NEAR_GLOW.push("near" + j + "_glow"); FAR_GLOW.push("far" + j + "_glow"); }
  var NEAR_RGB = NEAR.map(hexRgb), FAR_RGB = FAR.map(hexRgb);
  var STICK = { n: "stick_n", s: "stick_s", e: "stick_e", w: "stick_w" };
  var OPP = { n: "s", s: "n", e: "w", w: "e" };
  function indexOf(arr) { var o = {}; arr.forEach(function (k, i) { o[k] = i; }); return o; }
  var SW_INDEX = indexOf(SW_ID), K_INDEX = indexOf(K_ID), Z_INDEX = indexOf(ZID);
  var JACKS = {};
  NEAR_ID.forEach(function (k, i) { JACKS[k] = ["near", i]; });
  FAR_ID.forEach(function (k, i) { JACKS[k] = ["far", i]; });

  function title(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  var CONTROLS = {};
  CONTROLS.thrust = ["Brightness", "Drag to adjust"];
  CONTROLS.wheel = ["Hue", "Turn the wheel"];
  CONTROLS.g1 = ["Opacity", "Drag around the dial"];
  CONTROLS.g2 = ["Hue drift", "Drag around the dial"];
  CONTROLS.stick = ["Speed and steering", "Push or flick"];
  SWITCHES.forEach(function (n, i) { CONTROLS[SW_ID[i]] = [n, "Tap or flick"]; });
  for (j = 0; j < 6; j++) {
    CONTROLS[NEAR_ID[j]] = ["Near color " + (j + 1), "Tap to select"];
    CONTROLS[FAR_ID[j]] = ["Far color " + (j + 1), "Tap to select"];
  }
  for (z = 0; z < 16; z++) CONTROLS[ZID[z]] = ["Zone " + (z + 1), "Tap to change"];
  KNOBS.forEach(function (n, i) { CONTROLS[K_ID[i]] = [title(n), "Tap to step, hold to sweep"]; });
  CONTROLS.trim = ["Reverse", "Tap to change"];
  var ORDER = Object.keys(CONTROLS);

  function wrap(h) {
    h = h % 360;
    if (h > 180) h -= 360;
    if (h < -180) h += 360;
    return h;
  }
  function num(v, d) { return typeof v === "number" && isFinite(v) ? v : d; }
  function pct(v) { return Math.round(v * 100) + "%"; }
  function signed(v) { return (v >= 0 ? "+" : "") + v.toFixed(2); }

  // ---- motion primitives ------------------------------------------------------
  function Tween(v) { this.t0 = 0; this.ease = EASE_OUT; this.amp = 0; this.pose(v || 0); }
  Tween.prototype.pose = function (v) { this.v = this.frm = this.to = v; this.dur = this.settle = 0; this.pulse = false; };
  Tween.prototype.at = function (now) {
    if (this.dur <= 0 && this.settle <= 0) { this.v = this.to; return this.v; }
    var u = this.dur > 0 ? Math.max(0, (now - this.t0) / this.dur) : 1;
    if (u < 1) {
      var e = this.ease === EASE_IN ? u * u : u * (2 - u);
      this.v = this.frm + (this.to - this.frm) * e;
      return this.v;
    }
    var s = this.settle > 0 ? (now - this.t0 - this.dur) / this.settle : 1;
    if (s < 1) {
      this.v = this.to - (this.to > this.frm ? 1 : -1) * this.amp * Math.sin(Math.PI * s);
      return this.v;
    }
    this.dur = this.settle = 0;
    this.v = this.to;
    return this.v;
  };
  Tween.prototype.go = function (to, secs, now, ease, settle, amp) {
    this.at(now);
    var dist = Math.abs(to - this.v);
    this.frm = this.v; this.to = to; this.t0 = now; this.ease = ease || EASE_OUT;
    if (dist < 1e-4) { this.v = this.to; this.dur = this.settle = 0; return; }
    this.dur = Math.max(0.001, secs * dist);
    this.settle = settle || 0;
    this.amp = (amp || 0) * Math.min(1, dist);
  };

  function Env() { this.v = this.frm = this.t0 = 0; this.on = this.busy = false; }
  Env.prototype.pose = function (on) { this.busy = false; this.on = on; this.v = on ? 1 : 0; };
  Env.prototype.go = function (on, now) { this.at(now); this.frm = this.v; this.on = on; this.t0 = now; this.busy = true; };
  Env.prototype.at = function (now) {
    if (!this.busy) return this.v;
    var u = Math.max(0, (now - this.t0) / JACK_S);
    if (u >= 1) { this.busy = false; this.v = this.on ? 1 : 0; }
    else if (!this.on) this.v = this.frm * (1 - u * (2 - u));
    else if (u < 0.35) { var a = u / 0.35; this.v = this.frm + (JACK_FLASH - this.frm) * a * (2 - a); }
    else { var b = (u - 0.35) / 0.65; this.v = JACK_FLASH - (JACK_FLASH - 1) * b * b * (3 - 2 * b); }
    return this.v;
  };

  function springStep(st, target, dt, w, zz) {
    if (!(dt > 0)) return;
    var x = st.x - target, v = st.v;
    if (x === 0 && v === 0) return;
    var a = zz * w, wd = w * Math.sqrt(1 - zz * zz), k = Math.exp(-a * dt);
    var c = Math.cos(wd * dt), s = Math.sin(wd * dt), b = (v + a * x) / wd;
    var nx = k * (x * c + b * s), nv = k * ((b * wd - a * x) * c - (x * wd + a * b) * s);
    if (Math.abs(nx) < 5e-4 && Math.abs(nv) < 5e-3) { st.x = target; st.v = 0; return; }
    st.x = target + nx; st.v = nv;
  }

  function Stick() { this.rest(); }
  Stick.prototype.rest = function () {
    this.mode = "rest"; this.dir = "n"; this.x = 0; this.v = 0;
    this.t0 = this.last = this.frm = 0; this.peak = 1; this.axis = null; this.fade = null;
  };
  Stick.prototype.pose = function () { return this.x < 0 ? [OPP[this.dir], -this.x] : [this.dir, this.x]; };
  Stick.prototype.fadeFrom = function (now, direction, tilt) {
    var p = this.pose();
    if (Math.max(p[1], Math.abs(tilt)) > STICK_FADE_T && (p[0] !== direction || Math.abs(p[1] - Math.abs(tilt)) > 1e-3)) this.fade = [p[0], p[1], now];
  };
  function stickAim(dx, dy) { return Math.abs(dy) >= Math.abs(dx) ? (dy < 0 ? "n" : "s") : (dx > 0 ? "e" : "w"); }
  function stickHold(axis, dx, dy) {
    var ax = Math.abs(dx), ay = Math.abs(dy);
    if (axis === null) {
      if (!(ax > 0 || ay > 0)) return null;
      axis = ay >= ax ? "v" : "h";
    } else if (axis === "v" && ax > STICK_SWITCH * ay) axis = "h";
    else if (axis === "h" && ay > STICK_SWITCH * ax) axis = "v";
    var c = axis === "v" ? -dy : dx;
    var direction = axis === "v" ? (c >= 0 ? "n" : "s") : (c >= 0 ? "e" : "w");
    return [axis, direction, clamp(Math.abs(c) / STICK_REACH)];
  }
  function trailPush(trail, s) {
    trail.push(s);
    while (trail.length > 2 && s[0] - trail[0][0] > 0.12) trail.shift();
  }
  function trailVel(trail, now) {
    if (!trail.length) return [0, 0, 0];
    var last = trail[trail.length - 1], first = null;
    for (var i = 0; i < trail.length; i++) if (trail[i][0] >= now - 0.06) { first = trail[i]; break; }
    if (first === null || first === last || last[0] - first[0] < 0.001) return [0, 0, 0];
    var k = 1 / ((last[0] - first[0]) * 1000);
    return [(last[1] - first[1]) * k, (last[2] - first[2]) * k, (last[3] - first[3]) * k];
  }
  function Drag(key, kind, pos, p, now) {
    this.key = key; this.kind = kind; this.origin = pos; this.last = pos;
    this.x0 = p[0]; this.y0 = p[1]; this.p = p; this.t0 = now; this.moved = false; this.trail = [];
    this.v0 = this.a = this.swept = 0; this.hold = false; this.dir = 1; this.caught = false; this.resume = null;
  }

  function Rect(x, y, w, h) { this.x = x; this.y = y; this.w = w; this.h = h; }
  Rect.prototype.contains = function (p) { return p[0] >= this.x && p[0] < this.x + this.w && p[1] >= this.y && p[1] < this.y + this.h; };
  Rect.prototype.cx = function () { return this.x + this.w / 2; };
  Rect.prototype.cy = function () { return this.y + this.h / 2; };

  // ---- host (host.py): one layer running the effect, brightness, mains, settings ----
  var DEFAULT_SETTINGS = { led_count: 565, psu_ma: 5600, color_order: "GRB", brightness: 255 };
  function Host() {
    this.settings = Object.assign({}, DEFAULT_SETTINGS);
    this.led_count = this.settings.led_count;
    this.master_brightness = DEFAULT_BRIGHTNESS;
    this.output_enabled = true;
    this.master_hue = 0;
    this.master_speed = 1;
    var effect = new E.EngineBayEffect(this.led_count);
    this.layer = { effect: effect, params: E.EngineBayEffect.defaults(), enabled: true, opacity: 1, speed: 1 };
    this.fc = new E.FrameCompute(this.led_count);
    this.black = new Uint8ClampedArray(this.led_count * 3);
    this.strip = new Uint8ClampedArray(this.led_count * 3);
    this.frame = null;
    this.modal = null;
    this.power = { ma: 0, scale: 1 };
  }
  Host.prototype.stepLeds = function (t, dt) {
    var frame;
    if (!this.output_enabled) frame = this.black;
    else frame = this.fc.compute(t, this.layer, this.master_brightness * this.settings.brightness / 255, this.master_speed, dt);
    this.frame = frame;
    this.power = E.govern(frame, this.led_count, this.settings.psu_ma, this.strip);
    return frame;
  };
  Host.prototype.onBrightness = function (v) {
    v = Math.max(0, Math.min(255, v));
    this.output_enabled = v > 0;
    this.master_brightness = v;
    if (!this.output_enabled) this.frame = this.black;
  };
  Host.prototype.applySettings = function (v) {
    this.settings.psu_ma = v.psu_ma;
    this.settings.color_order = v.color_order;
    if (v.led_count !== this.led_count) {
      this.settings.led_count = this.led_count = v.led_count;
      this.layer.effect = new E.EngineBayEffect(v.led_count);
      this.fc = new E.FrameCompute(v.led_count);
      this.black = new Uint8ClampedArray(v.led_count * 3);
      this.strip = new Uint8ClampedArray(v.led_count * 3);
      this.frame = null;
    }
  };

  // ---- SETUP screen (setup_screen.py) ---------------------------------------------
  var COLOR_ORDERS = ["GRB", "RGB", "BGR", "BRG", "GBR", "RBG"];
  var SROWS = [["count", "LED COUNT", [-100, -10, -1, 1, 10, 100]], ["psu", "SUPPLY", [-1000, -500, -100, 100, 500, 1000]], ["order", "COLOR ORDER", COLOR_ORDERS]];
  function Setup() {
    var pw = Math.min(1000, W - 32), ph = Math.min(580, H - 56 - 16);
    this.rect = new Rect(Math.floor((W - pw) / 2), 56 + Math.floor((H - 56 - ph) / 2), pw, ph);
    this.down = {};
    this.keys = [];
    var x = this.rect.x, y = this.rect.y, self = this;
    SROWS.forEach(function (row, r) {
      row[2].forEach(function (step, i) { self.keys.push([row[0], step, new Rect(x + 300 + i * 112, y + 104 + r * 110, 100, 64)]); });
    });
    this.keys.push(["cancel", null, new Rect(x + 40, this.rect.y + this.rect.h - 100, 220, 70)]);
    this.keys.push(["save", null, new Rect(this.rect.x + this.rect.w - 260, this.rect.y + this.rect.h - 100, 220, 70)]);
  }
  Setup.prototype.open = function (s) { this.led_count = s.led_count; this.psu_ma = s.psu_ma; this.color_order = s.color_order; this.down = {}; };
  Setup.prototype.keyAt = function (pos) {
    for (var i = 0; i < this.keys.length; i++) if (this.keys[i][2].contains(pos)) return i;
    return -1;
  };
  Setup.prototype.event = function (type, id, pos) {
    if (type === "down") {
      var k = this.keyAt(pos);
      var held = Object.keys(this.down).map(function (p) { return this.down[p]; }, this);
      if (k >= 0 && held.indexOf(k) < 0) this.down[id] = k;
    } else if (type === "up") {
      var key = this.down[id];
      delete this.down[id];
      if (key !== undefined && this.keys[key][2].contains(pos)) return this.press(this.keys[key]);
    } else if (type === "cancel") delete this.down[id];
    return null;
  };
  Setup.prototype.press = function (k) {
    if (k[0] === "save" || k[0] === "cancel") return k[0];
    if (k[0] === "count") this.led_count = Math.max(1, Math.min(2709, this.led_count + k[1]));
    else if (k[0] === "psu") this.psu_ma = Math.max(500, Math.min(8000, this.psu_ma + k[1]));
    else this.color_order = k[1];
    return null;
  };

  // ---- the UI (EngineBayUI) ------------------------------------------------------------
  function UI(host) {
    this.app = host;
    this.selected = "thrust";
    this.view = "Panel";
    var panelWidth = Math.round(H * 4 / 3), side = Math.floor((W - panelWidth) / 2);
    this.side = side;
    this.area = new Rect(side, 0, panelWidth, H);
    this.buttons = {};
    var self = this;
    ["Panel", "Patch", "Zones", "Setup"].forEach(function (name, i) {
      self.buttons[name] = new Rect(16 + (i % 2) * Math.floor((side - 32) / 2), H - 160 + Math.floor(i / 2) * 48, Math.floor((side - 44) / 2), 40);
    });
    var right = W - side + 24;
    this.rail = new Rect(right, 112, side - 48, H - 132);
    this.quick = {};
    var cell = Math.floor((this.rail.w - 8) / 2), i;
    for (i = 0; i < 4; i++) this.quick["sw" + i] = new Rect(right + (i % 2) * (cell + 8), 148 + Math.floor(i / 2) * 58, cell, 48);
    ["near", "far"].forEach(function (name, row) {
      var c = Math.floor(self.rail.w / 6);
      for (var k = 0; k < 6; k++) self.quick[name + k] = new Rect(right + k * c, 316 + row * 76, c - 6, 46);
    });
    cell = Math.floor(this.rail.w / 8);
    for (i = 0; i < 16; i++) this.quick[ZID[i]] = new Rect(right + (i % 8) * cell, 500 + Math.floor(i / 8) * 50, cell - 5, 44);
    this.quick.trim = new Rect(right, 610, this.rail.w, 44);
    this.switchRect = new Rect(this.rail.x + this.rail.w - SWITCH_W, 24, SWITCH_W, SWITCH_H);
    this.bay = new LS.LayerSet(function () { self.dirty = true; });
    this.initMotion();
    this.layout();
    this.params.panel_pull = this.params.panel_pull === undefined ? 1 - host.master_brightness / 255 : this.params.panel_pull;
    this.params.limit = this.params.limit === true;
    this.sync();
    this.restorePoses();
    this.lastBrightness = host.master_brightness;
  }
  Object.defineProperty(UI.prototype, "params", { get: function () { return this.app.layer.params; } });

  UI.prototype.initMotion = function () {
    var i;
    this.now = 0;
    this.drags = {};
    this.focusVisible = false;
    this.sw = []; this.kt = []; this.zt = [];
    for (i = 0; i < 4; i++) { this.sw.push(new Tween()); this.kt.push(new Tween()); }
    for (i = 0; i < 16; i++) this.zt.push(new Tween());
    this.trimT = new Tween();
    this.nearEnv = []; this.farEnv = [];
    for (i = 0; i < 6; i++) { this.nearEnv.push(new Env()); this.farEnv.push(new Env()); }
    this.needles = [{ x: 1, v: 0 }, { x: 0, v: 0 }];
    this.stick = new Stick();
    this.coast = null; this.coastLast = 0; this.coastFling = false;
    this.wheelDeg = 0;
    this.pullView = this.thrustOff = 0;
    var thrust = this.bay.info("thrust");
    this.thrustGiven = thrust && thrust.travel ? thrust.travel : 0;
    this.thrustTravel = this.thrustGiven || TRAVEL_PX;
    this.thrustNearest = !!(thrust && thrust.nearest);
    this.geo = this.bay.controls;
    var wheel = this.bay.info("wheel"), hit = this.geo.wheel;
    this.wheelCenter = wheel && wheel.pivotSet ? wheel.pivot : [hit.cx, hit.cy];
    this.wheelIds = this.bay.layers.filter(function (l) { return l.kind === "rotate" && l.id.indexOf("wheel") === 0; }).map(function (l) { return l.id; });
    this.gauges = [];
    var self = this;
    ["g1", "g2"].forEach(function (key) {
      var lay = self.bay.info(key), h = self.geo[key];
      if (lay && lay.kind === "rotate") {
        var c = lay.pivotSet ? lay.pivot : [h.cx, h.cy];
        self.gauges.push([c[0], c[1], lay.minDeg, lay.maxDeg, lay.restDeg, lay.drawDeg[0], lay.drawDeg[1]]);
      } else self.gauges.push([h.cx, h.cy, -120, 120, 0, -120, 120]);
    });
  };

  UI.prototype.layout = function () {
    var box = { Panel: [0, 0, 100, 100], Patch: [76, 38, 24, 16], Zones: [10, 81, 35, 19] }[this.view];
    var x = box[0], y = box[1], w = box[2], h = box[3];
    var scale = Math.min(this.area.w / (w * 9.6), this.area.h / (h * 7.2));
    var pw = Math.round(960 * scale), ph = Math.round(720 * scale);
    this.plate = new Rect(Math.round(this.area.cx() - (x + w / 2) * pw / 100), Math.round(this.area.cy() - (y + h / 2) * ph / 100), pw, ph);
    this.layoutHits();
    var self = this;
    this.lampPoints = [];
    [[[10, 9], [24, 8.8], [32, 9.4], [40, 8.6], [56, 6.3], [64, 8.8], [72, 7.3], [80, 7.4], [96, 7.4]],
      [[8, 70], [16, 74.4], [22, 70], [28, 69.1], [40, 70.3], [52, 70.7]]].forEach(function (path) {
      var dist = [0];
      for (var i = 1; i < path.length; i++) dist.push(dist[i - 1] + Math.hypot((path[i][0] - path[i - 1][0]) * 4 / 3, path[i][1] - path[i - 1][1]));
      var total = dist[dist.length - 1], pts = [];
      for (var s = 0; s < 48; s++) {
        var u = total * s / 47, k = 1;
        while (k < dist.length - 1 && dist[k] < u) k++;
        var f = (u - dist[k - 1]) / (dist[k] - dist[k - 1] || 1);
        var px = path[k - 1][0] + (path[k][0] - path[k - 1][0]) * f, py = path[k - 1][1] + (path[k][1] - path[k - 1][1]) * f;
        pts.push([Math.round(self.plate.x + self.plate.w * px / 100), Math.round(self.plate.y + self.plate.h * py / 100)]);
      }
      self.lampPoints.push(pts);
    });
  };
  UI.prototype.layoutHits = function () {
    var sx = this.plate.w / this.bay.pw, sy = this.plate.h / this.bay.ph, self = this;
    this.hits = {};
    ORDER.forEach(function (key) {
      var g = self.geo[key];
      if (!g) return;
      var x0 = Math.round(self.plate.x + g.x * sx), y0 = Math.round(self.plate.y + g.y * sy);
      var x1 = x0 + Math.max(1, Math.round(g.w * sx)), y1 = y0 + Math.max(1, Math.round(g.h * sy));
      var a = self.area, cx0 = Math.max(x0, a.x), cy0 = Math.max(y0, a.y), cx1 = Math.min(x1, a.x + a.w), cy1 = Math.min(y1, a.y + a.h);
      self.hits[key] = new Rect(cx0, cy0, Math.max(0, cx1 - cx0), Math.max(0, cy1 - cy0));
    });
  };
  UI.prototype.platePt = function (pos) {
    return [(pos[0] - this.plate.x) * this.bay.pw / this.plate.w, (pos[1] - this.plate.y) * this.bay.ph / this.plate.h];
  };
  UI.prototype.photoHit = function (pos) {
    if (!this.area.contains(pos)) return null;
    var p = this.platePt(pos);
    for (var i = ORDER.length - 1; i >= 0; i--) {
      var g = this.geo[ORDER[i]];
      if (g && g.contains(p[0], p[1])) return ORDER[i];
    }
    return null;
  };

  // ---- state readers and writers ----
  UI.prototype.pnum = function (name, d) { return num(this.params[name], d); };
  UI.prototype.knob = function (i) { return this.pnum(KNOBS[i], KNOB_DEFAULT[i]); };
  UI.prototype.setKnob = function (i, v) { this.params[KNOBS[i]] = clamp(v); };
  UI.prototype.swDown = function (i) {
    var p = this.params;
    if (i === 0) return !this.app.output_enabled;
    if (i === 1) return p.motion === false;
    return p[["limit", "spectrum"][i - 2]] === true;
  };
  UI.prototype.zones = function () { return Math.trunc(clamp(num(this.params.zones, 65535), 0, 65535)); };
  UI.prototype.jack = function (row) { return (row === "near" ? NEAR : FAR).indexOf(String(this.params[row]).toLowerCase()); };
  UI.prototype.forward = function () { return clamp((this.pnum("speed", 2.245) - 0.1) / 3.9); };
  UI.prototype.setForward = function (f) { this.params.speed = 0.1 + clamp(f) * 3.9; };
  UI.prototype.setSteer = function (s) { this.params.steer = clamp(s, -1, 1); };
  UI.prototype.opacity = function () { return num(this.app.layer.opacity, 1); };
  UI.prototype.setWheel = function (deg) {
    if (Math.abs(deg) > 3600) {
      var turns = (deg % 360) - deg;
      deg += turns;
      if (this.coast !== null) this.coast += turns;
    }
    this.wheelDeg = deg;
    this.params.hue = wrap(18 + deg);
  };
  UI.prototype.brightness = function () {
    if (this.app.output_enabled) this.app.onBrightness((1 - this.params.panel_pull) * 255 * (this.params.limit ? 0.35 : 1));
  };
  UI.prototype.changed = function () {
    this.lastBrightness = this.app.master_brightness;
    this.sync();
  };
  UI.prototype.sync = function () {
    var p = this.params, self = this;
    E.EngineBayEffect.PARAMS.forEach(function (spec) {
      if (spec[1] === "color") return;
      var v = p[spec[0]];
      if (v === undefined) v = spec[2];
      if (spec[1] === "bool") p[spec[0]] = typeof v === "boolean" ? v : spec[2];
      else p[spec[0]] = clamp(typeof v === "number" && isFinite(v) ? v : spec[2], spec[3], spec[4]);
    });
    p.panel_pull = typeof p.panel_pull === "number" && isFinite(p.panel_pull) ? clamp(p.panel_pull) : 1;
    p.limit = p.limit === true;
    if (Math.abs(wrap(18 + this.wheelDeg - p.hue)) > 1e-4) {
      this.wheelDeg = wrap(p.hue - 18);
      this.coast = null;
    }
    this.reconcile(self.now);
  };
  UI.prototype.reconcile = function (now) {
    var i, target;
    for (i = 0; i < 4; i++) {
      target = this.swDown(i) ? 1 : 0;
      if (this.sw[i].to !== target) this.sw[i].go(target, SWITCH_S, now, EASE_IN, SWITCH_SETTLE_S, SWITCH_AMP);
    }
    var zones = this.zones();
    for (i = 0; i < 16; i++) {
      target = (zones >> i) & 1 ? 0 : 1;
      if (this.zt[i].to !== target) this.zt[i].go(target, ZONE_S, now, EASE_IN);
    }
    if (this.busy("trim") === null) {
      target = this.params.reverse === true ? 1 : 0;
      if (this.trimT.to !== target) this.trimT.go(target, target ? TRIM_DOWN_S : TRIM_UP_S, now, EASE_OUT);
    }
    var self = this;
    [["near", this.nearEnv], ["far", this.farEnv]].forEach(function (r) {
      var chosen = self.jack(r[0]);
      for (var k = 0; k < 6; k++) if (r[1][k].on !== (k === chosen)) r[1][k].go(k === chosen, now);
    });
  };
  UI.prototype.restorePoses = function () {
    var i, self = this;
    for (i = 0; i < 4; i++) { this.sw[i].pose(this.swDown(i) ? 1 : 0); this.kt[i].pose(0); }
    var zones = this.zones();
    for (i = 0; i < 16; i++) this.zt[i].pose((zones >> i) & 1 ? 0 : 1);
    this.trimT.pose(this.params.reverse === true ? 1 : 0);
    [["near", this.nearEnv], ["far", this.farEnv]].forEach(function (r) {
      var chosen = self.jack(r[0]);
      for (var k = 0; k < 6; k++) r[1][k].pose(k === chosen);
    });
    this.needles[0].x = this.opacity(); this.needles[0].v = 0;
    this.needles[1].x = this.pnum("drift", 0); this.needles[1].v = 0;
    this.stick.rest();
    this.coast = null;
    this.wheelDeg = wrap(this.pnum("hue", 18) - 18);
    this.pullView = clamp(this.pnum("panel_pull", 0));
    this.thrustOff = this.thrustGoal(this.pullView);
    this.pushPoses();
  };
  UI.prototype.thrustGoal = function (v) {
    var lay = this.bay.info("thrust"), n = lay ? lay.d.frames.length : 24;
    var spacing = this.thrustGiven && n > 1 ? this.thrustGiven / (n - 1) : Infinity;
    if (v !== clamp(this.pnum("panel_pull", 0)) || this.thrustNearest || spacing <= DETENT_PX || n < 2) return 0;
    return Math.floor(v * (n - 1) + 0.5) / (n - 1) - v;
  };
  UI.prototype.busy = function (key) {
    for (var id in this.drags) { var d = this.drags[id]; if (d.key === key && d.kind === "photo") return d; }
    return null;
  };

  // ---- discrete actions ----
  UI.prototype.activate = function (key) {
    if (!CONTROLS[key]) return;
    var p = this.params, app = this.app, now = this.now, i;
    if (key in SW_INDEX) {
      i = SW_INDEX[key];
      if (i === 0) app.onBrightness(app.output_enabled ? 0 : (1 - p.panel_pull) * 255 * (p.limit ? 0.35 : 1));
      else {
        var name = ["motion", "limit", "spectrum"][i - 1];
        p[name] = !(p[name] === undefined ? name === "motion" : p[name]);
        if (name === "limit") this.brightness();
      }
    } else if (key in Z_INDEX) p.zones = this.zones() ^ (1 << Z_INDEX[key]);
    else if (key in JACKS) {
      var r = JACKS[key];
      p[r[0]] = (r[0] === "near" ? NEAR : FAR)[r[1]];
      (r[0] === "near" ? this.nearEnv : this.farEnv)[r[1]].go(true, now);
    } else if (key === "trim") p.reverse = !p.reverse;
    else if (key in K_INDEX) {
      i = K_INDEX[key];
      this.stepKnob(i);
      this.kt[i].go(1, KEY_DOWN_S, now, EASE_OUT);
      this.kt[i].pulse = true;
    } else if (key === "wheel") this.nudgeWheel(15);
    else if (key === "g1" || key === "g2") this.stepGauge(key);
    else if (key === "thrust") { p.panel_pull = clamp(p.panel_pull + 1 / 23); this.brightness(); }
    this.changed();
  };
  UI.prototype.stepKnob = function (i) {
    var old = this.knob(i), v;
    if (i === 0) { v = old - 0.1; if (v < KNOB_WRAP - 1e-9) v = SAT_WRAP; }
    else { v = old + 0.1; if (v > 1 + 1e-9) v = KNOB_WRAP; }
    this.setKnob(i, Math.round(v * 1000) / 1000);
  };
  UI.prototype.stepGauge = function (key) {
    if (key === "g1") { var v = this.opacity(); this.app.layer.opacity = v > 0.92 ? 0.35 : clamp(v + 0.15); }
    else { var d = this.pnum("drift", 0); this.params.drift = d > 0.9 ? 0 : clamp(d + 0.15); }
  };
  UI.prototype.nudgeWheel = function (deg) {
    if (this.coast === null) { this.coast = this.wheelDeg; this.coastLast = this.now; }
    this.coast += deg;
    this.coastFling = false;
  };
  UI.prototype.stickStep = function (dir) {
    if (dir === "n") this.setForward(this.forward() + 0.08);
    else if (dir === "s") this.setForward(this.forward() - 0.08);
    else if (dir === "e") this.setSteer(this.pnum("steer", -0.35) + 0.12);
    else this.setSteer(this.pnum("steer", -0.35) - 0.12);
  };
  UI.prototype.stickKick = function (dir, peak, now) {
    var st = this.stick;
    st.frm = st.dir === dir && st.x > 0 ? Math.min(st.x, peak) : 0;
    if (st.pose()[0] !== dir) st.fadeFrom(now, dir, st.frm);
    st.dir = dir; st.peak = peak; st.t0 = now; st.v = 0; st.mode = "flick";
  };
  UI.prototype.gaugeFromPoint = function (i, p, prev) {
    var g = this.gauges[i], cx = g[0], cy = g[1], lo = g[2], hi = g[3], rest = g[4];
    var a = Math.atan2(p[0] - cx, -(p[1] - cy)) * 180 / Math.PI - rest;
    var sweep = hi - lo, span = Math.abs(sweep);
    if (span < 1) return prev;
    var rel = (((sweep < 0 ? -1 : 1) * (a - lo)) % 360 + 360) % 360;
    if (rel <= span) return rel / span;
    if (prev < 0.25) return 0;
    if (prev > 0.75) return 1;
    return rel - span < 360 - rel ? 1 : 0;
  };
  UI.prototype.needleDeg = function (i) {
    var g = this.gauges[i];
    return g[5] + this.needles[i].x * (g[6] - g[5]);
  };

  // ---- gestures ----
  UI.prototype.grab = function (d) {
    var key = d.key, now = this.now;
    if (key === "thrust") d.v0 = clamp(this.pnum("panel_pull", 0));
    else if (key === "wheel") {
      if (this.coast !== null) { d.caught = this.coastFling; d.resume = this.coastFling ? null : this.coast; }
      this.coast = null;
      d.a = Math.atan2(d.p[1] - this.wheelCenter[1], d.p[0] - this.wheelCenter[0]) * 180 / Math.PI;
      trailPush(d.trail, [now, 0, 0, this.wheelDeg]);
    } else if (key === "stick") {
      var st = this.stick;
      st.fadeFrom(now, st.dir, 0);
      st.mode = "held"; st.x = 0; st.v = 0; st.axis = null;
      trailPush(d.trail, [now, d.p[0], d.p[1], 0]);
    } else if (key === "g1" || key === "g2") d.v0 = key === "g1" ? this.opacity() : this.pnum("drift", 0);
    else if (key === "trim") this.trimT.go(1, TRIM_DOWN_S, now, EASE_OUT);
    else if (key in K_INDEX) {
      var tw = this.kt[K_INDEX[key]];
      tw.pulse = false;
      tw.go(1, KEY_DOWN_S, now, EASE_OUT);
    }
  };
  UI.prototype.move = function (d, p) {
    d.p = p;
    var key = d.key, now = this.now, dx = p[0] - d.x0, dy = p[1] - d.y0;
    if (!d.moved && dx * dx + dy * dy > TAP_SLOP * TAP_SLOP) d.moved = true;
    if (key === "thrust") {
      var pull = clamp(d.v0 + dy / this.thrustTravel);
      if (pull !== this.params.panel_pull) { this.params.panel_pull = pull; this.brightness(); this.changed(); }
    } else if (key === "wheel") {
      var c = this.wheelCenter, a = Math.atan2(p[1] - c[1], p[0] - c[0]) * 180 / Math.PI;
      if (Math.hypot(p[0] - c[0], p[1] - c[1]) > 8) this.setWheel(this.wheelDeg + wrap(a - d.a));
      d.a = a;
      trailPush(d.trail, [now, 0, 0, this.wheelDeg]);
    } else if (key === "stick") {
      var st = this.stick, got = stickHold(st.axis, dx, dy);
      if (got !== null) {
        if (st.axis && got[0] !== st.axis) st.fadeFrom(now, got[1], got[2]);
        st.axis = got[0]; st.dir = got[1]; st.x = got[2];
      }
      trailPush(d.trail, [now, p[0], p[1], 0]);
    } else if ((key === "g1" || key === "g2") && d.moved) {
      if (key === "g1") this.app.layer.opacity = this.gaugeFromPoint(0, p, this.opacity());
      else this.params.drift = this.gaugeFromPoint(1, p, this.pnum("drift", 0));
    }
  };
  UI.prototype.release = function (d, cancelled) {
    var key = d.key, now = this.now, dx = d.p[0] - d.x0, dy = d.p[1] - d.y0;
    if (key === "wheel") {
      if (cancelled) return;
      if (!d.moved) {
        if (!d.caught && now - d.t0 < TAP_S) {
          if (d.resume !== null) { this.coast = d.resume; this.coastLast = now; }
          this.nudgeWheel(15);
        }
        return;
      }
      var spin = clamp(trailVel(d.trail, now)[2] * 1000, -COAST_MAX, COAST_MAX);
      if (Math.abs(spin) > 20) { this.coast = this.wheelDeg + spin * COAST_TAU; this.coastLast = now; this.coastFling = true; }
    } else if (key === "stick") {
      var st = this.stick;
      st.mode = "spring"; st.v = 0; st.last = now;
      if (cancelled) return;
      var v = trailVel(d.trail, now), speed = Math.hypot(v[0], v[1]);
      var quick = now - d.t0 < FLICK_S && Math.hypot(dx, dy) >= 12;
      if (speed > FLICK_SPEED || quick) {
        var dir = speed > FLICK_SPEED ? stickAim(v[0], v[1]) : stickAim(dx, dy);
        this.stickStep(dir);
        this.stickKick(dir, 1, now);
        this.changed();
      }
    } else if (key in K_INDEX) {
      var i = K_INDEX[key];
      this.kt[i].go(0, KEY_UP_S, now, EASE_OUT);
      if (!cancelled && !d.hold && now - d.t0 < HOLD_S) { this.stepKnob(i); this.changed(); }
    } else if (key === "trim") {
      if (cancelled) this.trimT.go(this.params.reverse === true ? 1 : 0, TRIM_UP_S, now, EASE_OUT);
      else this.activate("trim");
    } else if (cancelled) return;
    else if (key === "thrust") {
      if (!d.moved) {
        this.params.panel_pull = clamp(this.params.panel_pull + (d.y0 < 259.2 ? -1 : 1) / 23);
        this.brightness();
        this.changed();
      }
    } else if (key === "g1" || key === "g2") {
      if (!d.moved) this.stepGauge(key);
      this.changed();
    } else if (key in SW_INDEX) {
      if (Math.abs(dy) >= 10 && Math.abs(dy) > Math.abs(dx)) {
        if ((dy > 0) !== this.swDown(SW_INDEX[key])) this.activate(key);
      } else this.activate(key);
    } else this.activate(key);
  };
  UI.prototype.keyAdjust = function (key, code) {
    if (this.busy(key) !== null || ["thrust", "wheel", "g1", "g2", "stick"].concat(K_ID).indexOf(key) < 0) return;
    var sign = code === "ArrowUp" || code === "ArrowRight" ? 1 : -1, p = this.params;
    if (key === "thrust") { p.panel_pull = clamp(p.panel_pull - sign / 23); this.brightness(); }
    else if (key === "wheel") this.nudgeWheel(sign * 5);
    else if (key in K_INDEX) this.setKnob(K_INDEX[key], this.knob(K_INDEX[key]) + sign * 0.05);
    else if (key === "g1") this.app.layer.opacity = clamp(this.opacity() + sign * 0.05);
    else if (key === "g2") p.drift = clamp(this.pnum("drift", 0) + sign * 0.05);
    else {
      var dir = { ArrowUp: "n", ArrowDown: "s", ArrowRight: "e" }[code] || "w";
      if (dir === "e" || dir === "w") this.setSteer(this.pnum("steer", -0.35) + sign * 0.05);
      else this.setForward(this.forward() + sign * 0.05);
      this.stickKick(dir, 0.5, this.now);
    }
    this.changed();
  };

  // ---- pointer events (handle_event) ----
  UI.prototype.pointer = function (type, id, pos) {
    var d;
    if (type === "down") {
      if (this.drags[id] || Object.keys(this.drags).some(function (k) { return this.drags[k].kind === "nav"; }, this)) return;
      for (var name in this.buttons) {
        if (this.buttons[name].contains(pos)) {
          if (!Object.keys(this.drags).length) this.drags[id] = new Drag(name, "nav", pos, [0, 0], this.now);
          return;
        }
      }
      var key = null, kind = "rail";
      for (var q in this.quick) if (this.quick[q].contains(pos)) { key = q; break; }
      if (key === null) { key = this.photoHit(pos); kind = "photo"; }
      if (key === null) return;
      for (var k in this.drags) if (this.drags[k].key === key) return;
      this.selected = key;
      this.focusVisible = false;
      d = new Drag(key, kind, pos, this.platePt(pos), this.now);
      this.drags[id] = d;
      if (kind === "photo") this.grab(d);
    } else if (type === "move" && this.drags[id]) {
      d = this.drags[id];
      if (d.kind === "photo") this.move(d, this.platePt(pos));
      else d.moved = d.moved || Math.abs(pos[0] - d.origin[0]) + Math.abs(pos[1] - d.origin[1]) > 6;
      d.last = pos;
    } else if (type === "up" && this.drags[id]) {
      d = this.drags[id];
      delete this.drags[id];
      if (d.kind === "photo") { this.move(d, this.platePt(pos)); this.release(d, false); return; }
      var rect = d.kind === "nav" ? this.buttons[d.key] : this.quick[d.key];
      if (!d.moved && rect && rect.contains(pos)) {
        if (d.key === "Panel" || d.key === "Patch" || d.key === "Zones") {
          this.cancelTouches();
          this.view = d.key;
          this.layout();
        } else if (d.key === "Setup") {
          this.cancelTouches();
          this.app.modal = "setup";
          this.onSetup();
        } else this.activate(d.key);
      }
    } else if (type === "cancel" && this.drags[id]) {
      d = this.drags[id];
      delete this.drags[id];
      if (d.kind === "photo") this.release(d, true);
    }
  };
  UI.prototype.cancelTouches = function () {
    var drags = this.drags;
    this.drags = {};
    for (var id in drags) if (drags[id].kind === "photo") this.release(drags[id], true);
  };
  UI.prototype.key = function (code, shift) {
    if (code === "Tab") {
      var keys = [], self = this;
      Object.keys(this.hits).concat(Object.keys(this.quick)).forEach(function (k) {
        var r = self.hits[k] || self.quick[k];
        if (r.w && r.h && keys.indexOf(k) < 0) keys.push(k);
      });
      var index = keys.indexOf(this.selected);
      this.selected = keys[((index + (shift ? -1 : 1)) % keys.length + keys.length) % keys.length];
      this.focusVisible = true;
    } else if (/^Arrow/.test(code)) {
      this.focusVisible = true;
      this.keyAdjust(this.selected, code);
    } else if (code === " " || code === "Enter") {
      this.focusVisible = true;
      if (this.busy(this.selected) === null) this.activate(this.selected);
    }
  };

  // ---- frame loop ----
  UI.prototype.tick = function (dt) {
    dt = dt > 0 ? dt : 0;
    this.now += dt;
    if (this.app.master_brightness !== this.lastBrightness && this.app.output_enabled) {
      var factor = this.params.limit ? 0.35 : 1;
      this.params.panel_pull = clamp(1 - this.app.master_brightness / (255 * factor));
    }
    this.lastBrightness = this.app.master_brightness;
    this.sync();
    this.advance(this.now, dt);
    var pull = clamp(this.pnum("panel_pull", 0));
    if (Math.abs(pull - this.pullView) < PULL_SNAP) this.pullView = pull;
    else this.pullView += (pull - this.pullView) * (1 - Math.exp(-dt * PULL_FOLLOW));
    var e = this.thrustGoal(this.pullView) - this.thrustOff;
    this.thrustOff += Math.abs(e) < 1e-4 ? e : e * (1 - Math.exp(-dt * THRUST_SNAP));
    this.pushPoses();
  };
  UI.prototype.advance = function (now, dt) {
    var rate = Math.min(dt, 0.1), i;
    if (this.coast !== null) {
      var ws = Math.max(0, now - this.coastLast);
      this.coastLast = Math.max(this.coastLast, now);
      var rem = this.coast - this.wheelDeg;
      if (Math.abs(rem) < 0.01) { this.setWheel(this.coast); this.coast = null; }
      else this.setWheel(this.wheelDeg + rem * (1 - Math.exp(-ws / COAST_TAU)));
    }
    for (i = 0; i < 4; i++) {
      var d = this.busy(K_ID[i]);
      if (d !== null) {
        if (!d.hold && now - d.t0 >= HOLD_S) { d.hold = true; d.swept = d.t0 + HOLD_S; d.dir = i === 0 ? -1 : 1; }
        if (d.hold) {
          var run = Math.min(10, Math.max(0, now - d.swept));
          d.swept = Math.max(d.swept, now);
          var v = this.knob(i) + d.dir * SWEEP * run;
          while (v > 1 || v < 0) {
            if (v > 1) { v = 2 - v; d.dir = -1; } else { v = -v; d.dir = 1; }
          }
          this.setKnob(i, v);
        }
      }
      var tw = this.kt[i];
      tw.at(now);
      if (tw.pulse && tw.dur === 0 && tw.v === 1) { tw.pulse = false; tw.go(0, KEY_UP_S, now, EASE_OUT); }
    }
    var st = this.stick;
    if (st.mode === "held") {
      if (st.x > 0) {
        var a = st.x * rate;
        if (st.dir === "n") this.setForward(this.forward() + 0.45 * a);
        else if (st.dir === "s") this.setForward(this.forward() - 0.45 * a);
        else if (st.dir === "e") this.setSteer(this.pnum("steer", -0.35) + 0.6 * a);
        else this.setSteer(this.pnum("steer", -0.35) - 0.6 * a);
      }
    } else if (st.mode === "flick") {
      var u = Math.max(0, (now - st.t0) / KICK_S);
      if (u < 1) st.x = st.frm + (st.peak - st.frm) * u * (2 - u);
      else {
        st.x = st.peak; st.v = 0; st.mode = "spring";
        springStep(st, 0, now - st.t0 - KICK_S, STICK_W, STICK_Z);
        st.last = now;
      }
    } else if (st.mode === "spring") {
      springStep(st, 0, Math.max(0, now - st.last), STICK_W, STICK_Z);
      st.last = Math.max(st.last, now);
      if (st.x === 0 && st.v === 0) st.mode = "rest";
    }
    springStep(this.needles[0], this.opacity(), dt, NEEDLE_W, NEEDLE_Z);
    springStep(this.needles[1], this.pnum("drift", 0), dt, NEEDLE_W, NEEDLE_Z);
  };
  UI.prototype.pushPoses = function () {
    var now = this.now, bay = this.bay, i;
    for (i = 0; i < 4; i++) {
      bay.setT(SW_ID[i], this.sw[i].at(now));
      bay.setT(K_ID[i], this.kt[i].at(now));
      bay.setGlow(K_GLOW[i], K_TINT[i], this.knob(i));
    }
    for (i = 0; i < 16; i++) bay.setT(ZID[i], this.zt[i].at(now));
    bay.setT("trim", this.trimT.at(now));
    for (i = 0; i < 6; i++) {
      bay.setGlow(NEAR_GLOW[i], NEAR_RGB[i], this.nearEnv[i].at(now));
      bay.setGlow(FAR_GLOW[i], FAR_RGB[i], this.farEnv[i].at(now));
    }
    for (i = 0; i < this.wheelIds.length; i++) bay.setAngle(this.wheelIds[i], this.wheelDeg);
    bay.setAngle("g1", this.needleDeg(0));
    bay.setAngle("g2", this.needleDeg(1));
    var st = this.stick, pose = st.pose(), direction = pose[0], t = pose[1], fade = st.fade, u = 1;
    if (fade !== null) {
      u = (now - fade[2]) / STICK_FADE_S;
      if (u >= 1 || u < 0) { st.fade = fade = null; u = 1; }
      else u = u * u * (3 - 2 * u);
    }
    if (fade !== null && fade[0] === direction) { t = fade[1] + (t - fade[1]) * u; fade = null; }
    if (fade !== null) {
      bay.setT(STICK[direction], t);
      bay.show("stick", STICK[direction]);
      bay.fade("stick", STICK[fade[0]], fade[1], u);
    } else {
      if (t < 1e-4) { direction = "n"; t = 0; }
      bay.setT(STICK[direction], t);
      bay.show("stick", STICK[direction]);
      bay.fade("stick");
    }
    bay.setT("thrust", this.pullView + this.thrustOff);
  };

  // ---- readouts ----
  UI.prototype.value = function (key) {
    var p = this.params, app = this.app;
    if (/^z\d\d$/.test(key)) {
      var zone = parseInt(key.slice(1), 10), count = app.led_count;
      if (Math.floor((zone * count + 15) / 16) === Math.floor(((zone + 1) * count + 15) / 16)) return "Empty";
      return p.zones & (1 << zone) ? "On" : "Off";
    }
    if (/^(near|far)\d$/.test(key)) {
      var row = key.indexOf("near") === 0 ? "near" : "far";
      var color = (row === "near" ? NEAR : FAR)[parseInt(key.slice(row.length), 10)];
      return p[row] === color ? "Selected" : "Select";
    }
    var sp = (p.speed * app.master_speed * app.layer.speed).toFixed(2);
    var values = {
      thrust: Math.round((1 - p.panel_pull) * 100) + "% requested",
      wheel: (p.hue + app.master_hue).toFixed(0) + " degrees",
      g1: pct(app.layer.opacity), g2: pct(p.drift),
      sw0: app.output_enabled ? "On" : "Off", sw1: p.motion ? "Running" : "Held",
      sw2: p.limit ? "Dim" : "Full", sw3: p.spectrum ? "Rainbow" : "Gradient",
      trim: p.reverse ? "Reverse" : "Forward",
      stick: sp + " speed / " + signed(p.steer) + " position"
    };
    KNOBS.forEach(function (n, i) { values["k" + i] = pct(p[n]); });
    return values[key] || "";
  };

  window.EB_UI = { UI: UI, Host: Host, Setup: Setup, Rect: Rect, CONTROLS: CONTROLS, NEAR: NEAR, FAR: FAR, W: W, H: H, SWITCH_W: SWITCH_W };
})();
