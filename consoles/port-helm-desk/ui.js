/* Helm Desk console: a browser port of multi_console/programs/helm_desk (theme.py HelmUI,
   host.py, setup_screen.py, main.py). Every control of the desk, with the engine bay's
   gestures and motion constants, writes the desk state S that the LED effect reads. */
(function () {
  "use strict";
  var E = window.HD_ENGINE, LS = window.HD_LAYERS, clamp = LS.clamp, SPEC = E.SPEC;
  var W = 1920, H = 720;

  // Engine bay motion constants (programs/engine_bay/theme.py), shared by both desks.
  var EASE_IN = 1, EASE_OUT = 2;
  var SWITCH_S = 0.18, SWITCH_SETTLE_S = 0.07, SWITCH_AMP = 0.05;
  var KEY_DOWN_S = 0.07, KEY_UP_S = 0.14, TRIM_DOWN_S = 0.08, TRIM_UP_S = 0.12, JACK_S = 0.2, JACK_FLASH = 1.35;
  var STICK_W = 20, STICK_Z = 0.62, NEEDLE_W = 19, NEEDLE_Z = 0.7, COAST_TAU = 0.35, COAST_MAX = 900;
  var STICK_REACH = 60, FLICK_SPEED = 0.6, FLICK_S = 0.18, KICK_S = 0.09, STICK_SWITCH = 1.4;
  var STICK_FADE_S = 0.08, STICK_FADE_T = 0.15, TAP_SLOP = 6, TAP_S = 0.25;
  var PULL_FOLLOW = 14.91, PULL_SNAP = 4e-4, THRUST_SNAP = 30, DETENT_PX = 4;
  // Helm constants (theme.py).
  var KEY_TURN_S = 0.18, JELLY_FADE_S = 0.25, LOOP_S = 5, AGIT_S = 3, TRAVEL_PX = 180, THRUST_REST_Y = 174;
  var THRUST_FRAMES = 24, KNOB_DEG = [-135, 135], GAUGE_DEG = [-120, 120], STICK_R_HZ = 3;
  var STICK_SPEED_RATE = 0.45, STICK_STEER_RATE = 0.6, CORNER_PX = 220;
  var LOOK = [500, 0, 1000, 118], DOWN_H = 96;

  var TOGGLES = ["tog_u0", "tog_u1", "tog_u2", "tog_u3", "tog_u4", "tog_u5", "tog_l0", "tog_l1", "tog_l2", "tog_side"];
  var TOGGLE_PARAM = ["mains", "motion", "limiter", "spectrum", "mirror", "pulse", "third0", "third1", "third2", "wash"];
  var KNOBS = ["knob_b0", "knob_b1", "knob_b2", "knob_b3", "knob_l0", "knob_l1", "knob_l2", "knob_m0", "knob_m1", "knob_rs", "knob_rl", "knob_ru0", "knob_ru1"];
  var KNOB_PARAM = ["saturation", "width", "bloom", "sparkle", "floor", "softness", "spread", "pulse_rate", "pulse_depth", "decay", "coupling", "tail", "heads"];
  var GAUGES = ["gauge_white", "gauge_pink"], GAUGE_PARAM = ["opacity", "drift"];
  var BUTTONS = ["btn_blue", "btn_teal", "btn_violet", "btn_gem"];
  var UPPER = E.UPPER, LEFT = E.LEFT;
  var PRESETS = { btn_blue: [UPPER[1], UPPER[2]], btn_teal: [UPPER[2], UPPER[3]], btn_violet: [UPPER[0], UPPER[5]] };
  var STICKS = ["stick_c", "stick_r"];
  function ids(g) { return { n: g + "_n", s: g + "_s", e: g + "_e", w: g + "_w" }; }
  var STICK_IDS = { stick_c: ids("stick_c"), stick_r: ids("stick_r"), stick_l: ids("stick_l") };
  var JELLIES = ["jelly_l", "jelly_r"];
  var JACKS = [];
  [["jack_u", "start", UPPER], ["jack_v", "end", UPPER], ["jack_a", "sparkle_pigment", LEFT], ["jack_b", "floor_pigment", LEFT]].forEach(function (r) {
    r[2].forEach(function (pig, i) { JACKS.push([r[0] + i, r[1], pig]); });
  });
  function hexRgb(h) { var v = parseInt(h.slice(1), 16); return [v >> 16, v >> 8 & 255, v & 255]; }
  var JACK_GLOW = JACKS.map(function (j) { return j[0] + "_glow"; }), JACK_RGB = JACKS.map(function (j) { return hexRgb(j[2]); });
  function index(arr) { var o = {}; arr.forEach(function (k, i) { o[k] = i; }); return o; }
  var TOG_INDEX = index(TOGGLES), KNOB_INDEX = index(KNOBS), GAUGE_INDEX = index(GAUGES), BTN_INDEX = index(BUTTONS);
  var JACK_INDEX = index(JACKS.map(function (j) { return j[0]; }));
  var OPP = { n: "s", s: "n", e: "w", w: "e" };
  var TOUCH = [["stick_c", 0], ["stick_r", 0], ["wheel", 1], ["thrust", 2]]
    .concat(TOGGLES.map(function (k) { return [k, 2]; }), GAUGES.map(function (k) { return [k, 2]; }),
      KNOBS.map(function (k) { return [k, 2]; }), BUTTONS.map(function (k) { return [k, 2]; }),
      [["gland", 2], ["key", 2]], JACKS.map(function (j) { return [j[0], 2]; }), [["jelly_r", 2]]);

  function wrap(h) { h = h % 360; if (h > 180) h -= 360; if (h < -180) h += 360; return h; }
  function smooth(u) { return u * u * (3 - 2 * u); }

  // ---- motion primitives (engine bay theme.py) ----
  function Tween(v) { this.t0 = 0; this.ease = EASE_OUT; this.amp = 0; this.pose(v || 0); }
  Tween.prototype.pose = function (v) { this.v = this.frm = this.to = v; this.dur = this.settle = 0; this.pulse = false; };
  Tween.prototype.at = function (now) {
    if (this.dur <= 0 && this.settle <= 0) { this.v = this.to; return this.v; }
    var u = this.dur > 0 ? Math.max(0, (now - this.t0) / this.dur) : 1;
    if (u < 1) { this.v = this.frm + (this.to - this.frm) * (this.ease === EASE_IN ? u * u : u * (2 - u)); return this.v; }
    var s = this.settle > 0 ? (now - this.t0 - this.dur) / this.settle : 1;
    if (s < 1) { this.v = this.to - (this.to > this.frm ? 1 : -1) * this.amp * Math.sin(Math.PI * s); return this.v; }
    this.dur = this.settle = 0; this.v = this.to;
    return this.v;
  };
  Tween.prototype.go = function (to, secs, now, ease, settle, amp) {
    this.at(now);
    var dist = Math.abs(to - this.v);
    this.frm = this.v; this.to = to; this.t0 = now; this.ease = ease || EASE_OUT;
    if (dist < 1e-4) { this.v = this.to; this.dur = this.settle = 0; return; }
    this.dur = Math.max(0.001, secs * dist); this.settle = settle || 0; this.amp = (amp || 0) * Math.min(1, dist);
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
    var a = zz * w, wd = w * Math.sqrt(1 - zz * zz), k = Math.exp(-a * dt), c = Math.cos(wd * dt), s = Math.sin(wd * dt), b = (v + a * x) / wd;
    var nx = k * (x * c + b * s), nv = k * ((b * wd - a * x) * c - (x * wd + a * b) * s);
    if (Math.abs(nx) < 5e-4 && Math.abs(nv) < 5e-3) { st.x = target; st.v = 0; return; }
    st.x = target + nx; st.v = nv;
  }
  function Stick() { this.rest(); }
  Stick.prototype.rest = function () { this.mode = "rest"; this.dir = "n"; this.x = 0; this.v = 0; this.t0 = this.last = this.frm = 0; this.peak = 1; this.axis = null; this.fade = null; };
  Stick.prototype.pose = function () { return this.x < 0 ? [OPP[this.dir], -this.x] : [this.dir, this.x]; };
  Stick.prototype.fadeFrom = function (now, direction, tilt) {
    var p = this.pose();
    if (Math.max(p[1], Math.abs(tilt)) > STICK_FADE_T && (p[0] !== direction || Math.abs(p[1] - Math.abs(tilt)) > 1e-3)) this.fade = [p[0], p[1], now];
  };
  function stickAim(dx, dy) { return Math.abs(dy) >= Math.abs(dx) ? (dy < 0 ? "n" : "s") : (dx > 0 ? "e" : "w"); }
  function stickHold(axis, dx, dy) {
    var ax = Math.abs(dx), ay = Math.abs(dy);
    if (axis === null) { if (!(ax > 0 || ay > 0)) return null; axis = ay >= ax ? "v" : "h"; }
    else if (axis === "v" && ax > STICK_SWITCH * ay) axis = "h";
    else if (axis === "h" && ay > STICK_SWITCH * ax) axis = "v";
    var c = axis === "v" ? -dy : dx;
    return [axis, axis === "v" ? (c >= 0 ? "n" : "s") : (c >= 0 ? "e" : "w"), clamp(Math.abs(c) / STICK_REACH)];
  }
  function trailPush(trail, s) { trail.push(s); while (trail.length > 2 && s[0] - trail[0][0] > 0.12) trail.shift(); }
  function trailVel(trail, now) {
    if (!trail.length) return [0, 0, 0];
    var last = trail[trail.length - 1], first = null;
    for (var i = 0; i < trail.length; i++) if (trail[i][0] >= now - 0.06) { first = trail[i]; break; }
    if (first === null || first === last || last[0] - first[0] < 0.001) return [0, 0, 0];
    var k = 1 / ((last[0] - first[0]) * 1000);
    return [(last[1] - first[1]) * k, (last[2] - first[2]) * k, (last[3] - first[3]) * k];
  }

  // ---- hit geometry helpers (theme.py) ----
  function clipHit(hit, ph) {
    if (!hit) return null;
    var sq = [[0, 0, CORNER_PX, CORNER_PX], [0, ph - CORNER_PX, CORNER_PX, ph]], k;
    if (hit.round) {
      var r = hit.r;
      for (k = 0; k < 2; k++) {
        var s = sq[k], d = Math.hypot(hit.cx - clamp(hit.cx, s[0], s[2]), hit.cy - clamp(hit.cy, s[1], s[3]));
        if (d === 0) return null;
        r = Math.min(r, d);
      }
      return r === hit.r ? hit : new LS.Hit({ circle: [hit.cx, hit.cy, r] });
    }
    var x0 = hit.x, y0 = hit.y, x1 = hit.x + hit.w, y1 = hit.y + hit.h;
    for (var it = 0; it < 3; it++) {
      var q = null;
      for (k = 0; k < 2; k++) { var t = sq[k]; if (x0 < t[2] && x1 > t[0] && y0 < t[3] && y1 > t[1]) { q = t; break; } }
      if (q === null) break;
      var parts = [[q[2], y0, x1, y1], [x0, q[3], x1, y1], [x0, y0, x1, q[1]]], best = null, area = 0;
      parts.forEach(function (b) { var a = b[2] > b[0] && b[3] > b[1] ? (b[2] - b[0]) * (b[3] - b[1]) : 0; if (best === null || a > area) { best = b; area = a; } });
      if (!(best[2] > best[0] && best[3] > best[1])) return null;
      x0 = best[0]; y0 = best[1]; x1 = best[2]; y1 = best[3];
      if (it === 2) return null;
    }
    if (x0 === hit.x && y0 === hit.y && x1 === hit.x + hit.w && y1 === hit.y + hit.h) return hit;
    return new LS.Hit({ rect: [x0, y0, x1 - x0, y1 - y0] });
  }
  function toPlane(inv, x, y) { return inv ? [inv[0][0] * x + inv[0][1] * y, inv[1][0] * x + inv[1][1] * y] : [x, y]; }
  function clockDeg(v) { return Math.atan2(v[0], -v[1]) * 180 / Math.PI; }
  function fingerDeg(p, cx, cy, inv) { var v = toPlane(inv, p[0] - cx, p[1] - cy); return Math.atan2(v[1], v[0]) * 180 / Math.PI; }
  function dialFromPoint(g, p, prev) {
    var a = clockDeg(toPlane(g[4], p[0] - g[0], p[1] - g[1])) - g[5], sweep = g[3] - g[2], span = Math.abs(sweep);
    if (span < 1) return prev;
    var rel = (((sweep < 0 ? -1 : 1) * (a - g[2])) % 360 + 360) % 360;
    if (rel <= span) return rel / span;
    if (prev < 0.25) return 0;
    if (prev > 0.75) return 1;
    return rel - span < 360 - rel ? 1 : 0;
  }
  function bellAt(bell, t) {
    if (!bell || !bell.length) return 0;
    var x = clamp(t) * (bell.length - 1), i = Math.floor(x), v0 = bell[i], v1 = i + 1 < bell.length ? bell[i + 1] : v0;
    return clamp(v0 + (v1 - v0) * (x - i));
  }
  function planeInverse(d) {
    var A = null, e = d.ellipse;
    if (e && e.ratio > 0) {
      var r = e.ratio, ax = (e.major_axis_deg || 0) * Math.PI / 180, c = Math.cos(ax), s = Math.sin(ax);
      A = [[c * c + r * s * s, c * s - r * s * c], [s * c - r * c * s, s * s + r * c * c]];
    } else if (d.affine) A = d.affine;
    if (!A) return null;
    var det = A[0][0] * A[1][1] - A[0][1] * A[1][0];
    if (!(Math.abs(det) > 1e-9)) return null;
    return [[A[1][1] / det, -A[0][1] / det], [-A[1][0] / det, A[0][0] / det]];
  }

  function Drag(key, pos, now) {
    this.key = key; this.x0 = pos[0]; this.y0 = pos[1]; this.p = [pos[0], pos[1]]; this.t0 = now;
    this.moved = false; this.trail = []; this.v0 = this.a = 0; this.caught = false; this.resume = null; this.acc = 0;
  }
  function Rect(x, y, w, h) { this.x = x; this.y = y; this.w = w; this.h = h; }
  Rect.prototype.contains = function (p) { return p[0] >= this.x && p[0] < this.x + this.w && p[1] >= this.y && p[1] < this.y + this.h; };

  // ---- host (host.py) ----
  var DEFAULT_SETTINGS = { led_count: 120, psu_ma: 5600, color_order: "GRB", brightness: 255 };
  function Host() {
    this.settings = Object.assign({}, DEFAULT_SETTINGS);
    this.state = E.defaults();
    this.bell = 0;
    this.resize(this.settings.led_count);
    this.modal = null;
    this.lampWash = null;
    this.power = { ma: 0, scale: 1 };
  }
  Host.prototype.resize = function (n) {
    this.led_count = n;
    this.effect = new E.HelmEffect(n);
    this.frame = new Uint8ClampedArray(n * 3);
    this.strip = new Uint8ClampedArray(n * 3);
    this.levels = new Float64Array(n * 3);
  };
  Host.prototype.stepLeds = function (t, dt) {
    var lamps = this.effect.compute(this.state, t, dt, this.bell), n = this.led_count, lv = this.levels, i;
    for (i = 0; i < n * 3; i++) lv[i] = lamps[i] * this.settings.brightness;
    if (this.lampWash) this.lampWash(lv);
    for (i = 0; i < n * 3; i++) { lv[i] = Math.round(Math.min(255, Math.max(0, lv[i]))); this.frame[i] = lv[i]; }
    this.power = E.govern(this.frame, n, this.settings.psu_ma, this.strip);
    return this.frame;
  };
  Host.prototype.applySettings = function (v) {
    this.settings.psu_ma = v.psu_ma;
    this.settings.color_order = v.color_order;
    if (v.led_count !== this.led_count) { this.settings.led_count = v.led_count; this.resize(v.led_count); }
  };

  // ---- SETUP (setup_screen.py, the helm's kiosk sizes) ----
  var COLOR_ORDERS = ["GRB", "RGB", "BGR", "BRG", "GBR", "RBG"];
  var SROWS = [["count", "LED COUNT", [-100, -10, -1, 1, 10, 100]], ["psu", "SUPPLY", [-1000, -500, -100, 100, 500, 1000]], ["order", "COLOR ORDER", COLOR_ORDERS]];
  function Setup() {
    var pw = Math.min(1040, W - 32), ph = Math.min(600, H - 64 - 16);
    this.rect = new Rect(Math.floor((W - pw) / 2), 64 + Math.floor((H - 64 - ph) / 2), pw, ph);
    this.down = {};
    this.keys = [];
    var x = this.rect.x, y = this.rect.y, self = this;
    SROWS.forEach(function (row, r) { row[2].forEach(function (step, i) { self.keys.push([row[0], step, new Rect(x + 320 + i * 116, y + 110 + r * 116, 104, 64)]); }); });
    this.keys.push(["cancel", null, new Rect(x + 40, y + ph - 96, 220, 70)]);
    this.keys.push(["save", null, new Rect(x + pw - 260, y + ph - 96, 220, 70)]);
  }
  Setup.prototype.open = function (s) { this.led_count = s.led_count; this.psu_ma = s.psu_ma; this.color_order = s.color_order; this.down = {}; };
  Setup.prototype.event = function (type, id, pos) {
    if (type === "down") {
      for (var i = 0; i < this.keys.length; i++) if (this.keys[i][2].contains(pos)) {
        var held = Object.keys(this.down).map(function (p) { return this.down[p]; }, this);
        if (held.indexOf(i) < 0) this.down[id] = i;
        break;
      }
    } else if (type === "up") {
      var key = this.down[id];
      delete this.down[id];
      if (key !== undefined && this.keys[key][2].contains(pos)) {
        var k = this.keys[key];
        if (k[0] === "save" || k[0] === "cancel") return k[0];
        if (k[0] === "count") this.led_count = Math.max(1, Math.min(2709, this.led_count + k[1]));
        else if (k[0] === "psu") this.psu_ma = Math.max(500, Math.min(8000, this.psu_ma + k[1]));
        else this.color_order = k[1];
      }
    } else if (type === "cancel") delete this.down[id];
    return null;
  };

  // ---- the desk (HelmUI) ----
  function Jelly(bay, group) {
    this.group = group; this.idle = group + "_idle"; this.agit = group + "_agit";
    var idle = bay.info(this.idle), agit = bay.info(this.agit);
    this.loopS = (idle && idle.loopS) || LOOP_S;
    this.agitS = (agit && agit.agitS) || AGIT_S;
    this.live = [!!idle, !!agit];
    this.bells = [idle ? idle.bell : [], agit ? agit.bell : []];
    this.phase = 0; this.prog = 0; this.mode = "idle"; this.t0 = this.tb = -1e9;
  }

  function UI(host) {
    var self = this;
    this.host = host;
    this.bay = new LS.LayerSet();
    this.switchRect = new Rect(1726, 8, 186, 44);
    this.setupRect = new Rect(1593, 8, 125, 44);
    this.now = 0;
    this.drags = {};
    this.setupDown = {};
    this.tog = TOGGLES.map(function () { return new Tween(); });
    this.btn = BUTTONS.map(function () { return new Tween(); });
    this.glandT = new Tween(); this.keyT = new Tween();
    this.envs = JACKS.map(function () { return new Env(); });
    this.knobSp = KNOBS.map(function () { return { x: 0, v: 0 }; });
    this.needles = GAUGES.map(function () { return { x: 0, v: 0 }; });
    this.sticks = { stick_c: new Stick(), stick_r: new Stick() };
    this.coast = null; this.coastLast = 0; this.coastFling = false;
    this.wheelDeg = 0;
    this.pullView = this.thrustOff = 0;
    var thrust = this.bay.info("thrust");
    this.thrustGiven = thrust && thrust.travel ? thrust.travel : 0;
    this.thrustTravel = this.thrustGiven || TRAVEL_PX;
    this.thrustNearest = !!(thrust && thrust.nearest);
    // The frame count the Pygame layer has (the port thins the drawn sequence).
    this.thrustCount = thrust ? thrust.d.src_count || thrust.d.frames.length : THRUST_FRAMES;
    this.geo = {};
    TOUCH.forEach(function (t) {
      var h = clipHit(self.bay.controls[t[0]] || null, self.bay.ph);
      if (h) self.geo[t[0]] = h;
    });
    this.touch = TOUCH.filter(function (t) { return self.geo[t[0]]; }).map(function (t) { return [t[1], t[0], self.geo[t[0]]]; });
    var wheel = this.bay.info("wheel"), wh = this.geo.wheel;
    this.wheelCenter = wheel && wheel.pivotSet ? wheel.pivot : [wh.cx, wh.cy];
    this.wheelInv = wheel ? planeInverse(wheel.d) : null;
    this.wheelIds = this.bay.layers.filter(function (l) { return l.kind === "rotate" && l.id.indexOf("wheel") === 0; }).map(function (l) { return l.id; });
    function dial(key, rng) {
      var lay = self.bay.info(key);
      lay = lay && lay.kind === "rotate" ? lay : null;
      var d = lay ? lay.d : {}, h = self.geo[key];
      var c = lay && lay.pivotSet ? lay.pivot : [h.cx, h.cy], inv = lay ? planeInverse(d) : null;
      var rest = (d.rest_deg || 0) * Math.PI / 180;
      var flat = !(d.affine && d.plane_min_deg != null && d.plane_max_deg != null);
      var lo = flat ? (d.min_deg != null ? d.min_deg : rng[0]) : d.plane_min_deg;
      var hi = flat ? (d.max_deg != null ? d.max_deg : rng[1]) : d.plane_max_deg;
      return [c[0], c[1], lo, hi, inv, clockDeg(toPlane(inv, Math.sin(rest), -Math.cos(rest)))];
    }
    this.gauges = GAUGES.map(function (k) { return dial(k, GAUGE_DEG); });
    this.knobs = KNOBS.map(function (k) { return dial(k, KNOB_DEG); });
    this.knobRange = KNOB_PARAM.map(function (p) { return [SPEC[p][3], SPEC[p][4]]; });
    this.jellies = JELLIES.map(function (g) { return new Jelly(self.bay, g); });
    var galaxy = this.bay.info("galaxy");
    this.galaxyLoop = (galaxy && galaxy.loopS) || LOOP_S;
    this.galaxyPhase = 0;
    this.conduits = this.bay.layers.filter(function (l) { return l.kind === "glow" && (l.id === "capsule_glow" || l.id.indexOf("tube_") === 0); })
      .map(function (l) { return [l.id, l.id === "capsule_glow" ? null : (l.stripU || 0)]; });
    this.viewer = new E.View();
    this.lights = { count: 0, start: null, last: null };
    this.restorePoses();
    host.lampWash = function (levels) {
      var v = self.viewer;
      E.lampWash(levels, host.led_count, v.mode, v.u, v.jumpAge, v.mode === "spinning" ? v.age : 0);
    };
  }
  Object.defineProperty(UI.prototype, "state", { get: function () { return this.host.state; } });

  UI.prototype.photoHit = function (pos) {
    var x = pos[0], y = pos[1], ph = this.bay.ph;
    if (!(x >= 0 && x < this.bay.pw && y >= 0 && y < ph)) return null;
    if (x < CORNER_PX && (y < CORNER_PX || y >= ph - CORNER_PX)) return null;
    var best = null, bestD = Infinity, bestTier = 9;
    for (var i = 0; i < this.touch.length; i++) {
      var t = this.touch[i];
      if (t[0] > bestTier) break;
      if (t[2].contains(x, y)) {
        var d = (x - t[2].cx) * (x - t[2].cx) + (y - t[2].cy) * (y - t[2].cy);
        if (d < bestD) { best = t[1]; bestD = d; bestTier = t[0]; }
      }
    }
    return best;
  };
  UI.prototype.togDown = function (i) { var p = TOGGLE_PARAM[i]; return this.state[p] !== SPEC[p][2]; };
  UI.prototype.knobU = function (i) { var r = this.knobRange[i]; return clamp((this.state[KNOB_PARAM[i]] - r[0]) / (r[1] - r[0])); };
  UI.prototype.setKnobU = function (i, u) { var r = this.knobRange[i]; this.state[KNOB_PARAM[i]] = r[0] + clamp(u) * (r[1] - r[0]); };
  UI.prototype.pull = function () { return clamp(1 - this.state.brightness / 255); };
  UI.prototype.setPull = function (v) { this.state.brightness = (1 - clamp(v)) * 255; };
  UI.prototype.forward = function () { return clamp((this.state.speed - 0.1) / 3.9); };
  UI.prototype.setForward = function (f) { this.state.speed = 0.1 + clamp(f) * 3.9; };
  UI.prototype.setSteer = function (s) { this.state.steer = clamp(s, -1, 1); };
  UI.prototype.setWheel = function (deg) {
    if (Math.abs(deg) > 3600) { var turns = (deg % 360) - deg; deg += turns; if (this.coast !== null) this.coast += turns; }
    this.wheelDeg = deg;
    this.state.hue = wrap(18 + deg);
  };
  UI.prototype.changed = function () { this.reconcile(this.now); };
  UI.prototype.reconcile = function (now) {
    var S = this.state, i, target;
    for (i = 0; i < TOGGLES.length; i++) {
      target = this.togDown(i) ? 1 : 0;
      if (this.tog[i].to !== target) this.tog[i].go(target, SWITCH_S, now, EASE_IN, SWITCH_SETTLE_S, SWITCH_AMP);
    }
    if (this.busy("gland") === null) {
      target = S.reverse ? 1 : 0;
      if (this.glandT.to !== target) this.glandT.go(target, target ? TRIM_DOWN_S : TRIM_UP_S, now, EASE_OUT);
    }
    target = S.chase ? 1 : 0;
    if (this.keyT.to !== target) this.keyT.go(target, KEY_TURN_S, now, EASE_IN);
    for (i = 0; i < JACKS.length; i++) {
      var on = S[JACKS[i][1]] === JACKS[i][2];
      if (this.envs[i].on !== on) this.envs[i].go(on, now);
    }
  };
  UI.prototype.restorePoses = function () {
    var S = this.state, i, self = this;
    for (i = 0; i < TOGGLES.length; i++) this.tog[i].pose(this.togDown(i) ? 1 : 0);
    this.btn.forEach(function (t) { t.pose(0); });
    this.glandT.pose(S.reverse ? 1 : 0);
    this.keyT.pose(S.chase ? 1 : 0);
    for (i = 0; i < JACKS.length; i++) this.envs[i].pose(S[JACKS[i][1]] === JACKS[i][2]);
    for (i = 0; i < KNOBS.length; i++) { this.knobSp[i].x = this.knobU(i); this.knobSp[i].v = 0; }
    GAUGE_PARAM.forEach(function (p, k) { self.needles[k].x = S[p]; self.needles[k].v = 0; });
    STICKS.forEach(function (k) { self.sticks[k].rest(); });
    this.coast = null;
    this.wheelDeg = wrap(S.hue - 18);
    this.pullView = this.pull();
    this.thrustOff = this.thrustGoal(this.pullView);
    this.pushPoses();
  };
  UI.prototype.thrustGoal = function (v) {
    var n = this.thrustCount, spacing = this.thrustGiven && n > 1 ? this.thrustGiven / (n - 1) : Infinity;
    if (v !== this.pull() || this.thrustNearest || spacing <= DETENT_PX || n < 2) return 0;
    return Math.floor(v * (n - 1) + 0.5) / (n - 1) - v;
  };
  UI.prototype.busy = function (key) {
    for (var id in this.drags) if (this.drags[id].key === key) return this.drags[id];
    return null;
  };

  UI.prototype.activate = function (key) {
    var S = this.state, now = this.now;
    if (key in TOG_INDEX) { var p = TOGGLE_PARAM[TOG_INDEX[key]]; S[p] = !S[p]; }
    else if (key in JACK_INDEX) { var j = JACK_INDEX[key]; S[JACKS[j][1]] = JACKS[j][2]; this.envs[j].go(true, now); }
    else if (key in BTN_INDEX) { var tw = this.btn[BTN_INDEX[key]]; tw.go(1, KEY_DOWN_S, now, EASE_OUT); tw.pulse = true; this.pressButton(key); }
    else if (key === "gland") S.reverse = !S.reverse;
    else if (key === "key") S.chase = !S.chase;
    else if (key in KNOB_INDEX) this.stepKnob(KNOB_INDEX[key]);
    else if (key in GAUGE_INDEX) this.stepGauge(GAUGE_INDEX[key]);
    else if (key === "wheel") this.nudgeWheel(15);
    else if (key === "thrust") this.setPull(this.pull() + 1 / 23);
    else if (key === "jelly_r") this.agitate(this.jellies[1]);
    else return;
    this.changed();
  };
  UI.prototype.resetLights = function () {
    var S = this.state, d = E.defaults();
    Object.keys(S).forEach(function (k) { delete S[k]; });
    Object.assign(S, d);
    this.cancelTouches();
    this.restorePoses();
    this.agitate(this.jellies[0]);
  };
  UI.prototype.pressButton = function (key) {
    var S = this.state, self = this;
    if (key === "btn_gem") { this.host.effect.burst(); this.jellies.forEach(function (j) { self.agitate(j); }); }
    else { S.start = PRESETS[key][0]; S.end = PRESETS[key][1]; }
  };
  UI.prototype.agitate = function (j) { if (j.mode !== "agit" && j.live[1]) { j.mode = "agit"; j.t0 = this.now; j.prog = 0; } };
  UI.prototype.stepKnob = function (i) { var u = this.knobU(i) + 0.1; this.setKnobU(i, u > 1 + 1e-9 ? 0 : Math.round(u * 1000) / 1000); };
  UI.prototype.stepGauge = function (i) {
    var S = this.state, v = S[GAUGE_PARAM[i]];
    if (i === 0) S.opacity = v > 0.92 ? 0.35 : clamp(v + 0.15);
    else S.drift = v > 0.9 ? 0 : clamp(v + 0.15);
  };
  UI.prototype.nudgeWheel = function (deg) {
    if (this.coast === null) { this.coast = this.wheelDeg; this.coastLast = this.now; }
    this.coast += deg; this.coastFling = false;
  };
  UI.prototype.stickStep = function (key, dir) {
    var S = this.state;
    if (key === "stick_c") {
      if (dir === "n") this.setForward(this.forward() + 0.08);
      else if (dir === "s") this.setForward(this.forward() - 0.08);
      else if (dir === "e") this.setSteer(S.steer + 0.12);
      else this.setSteer(S.steer - 0.12);
    } else if (dir === "n" || dir === "s") S.bands = Math.max(1, Math.min(6, S.bands + (dir === "n" ? 1 : -1)));
    else { var k = Math.round(S.shift * 24) + (dir === "e" ? 1 : -1); S.shift = (((k % 24) + 24) % 24) / 24; }
  };
  UI.prototype.stickKick = function (st, dir, peak, now) {
    st.frm = st.dir === dir && st.x > 0 ? Math.min(st.x, peak) : 0;
    if (st.pose()[0] !== dir) st.fadeFrom(now, dir, st.frm);
    st.dir = dir; st.peak = peak; st.t0 = now; st.v = 0; st.mode = "flick";
  };

  UI.prototype.grab = function (d) {
    var key = d.key, now = this.now;
    if (key === "thrust") d.v0 = this.pull();
    else if (key === "wheel") {
      if (this.coast !== null) { d.caught = this.coastFling; d.resume = this.coastFling ? null : this.coast; }
      this.coast = null;
      d.a = fingerDeg(d.p, this.wheelCenter[0], this.wheelCenter[1], this.wheelInv);
      trailPush(d.trail, [now, 0, 0, this.wheelDeg]);
    } else if (this.sticks[key]) {
      var st = this.sticks[key];
      st.fadeFrom(now, st.dir, 0);
      st.mode = "held"; st.x = 0; st.v = 0; st.axis = null;
      trailPush(d.trail, [now, d.p[0], d.p[1], 0]);
    } else if (key in GAUGE_INDEX) d.v0 = this.state[GAUGE_PARAM[GAUGE_INDEX[key]]];
    else if (key === "gland") this.glandT.go(1, TRIM_DOWN_S, now, EASE_OUT);
    else if (key in BTN_INDEX) { var tw = this.btn[BTN_INDEX[key]]; tw.pulse = false; tw.go(1, KEY_DOWN_S, now, EASE_OUT); }
  };
  UI.prototype.move = function (d, p) {
    d.p = p;
    var key = d.key, now = this.now, dx = p[0] - d.x0, dy = p[1] - d.y0, i;
    if (!d.moved && dx * dx + dy * dy > TAP_SLOP * TAP_SLOP) d.moved = true;
    if (key === "thrust") {
      var pull = clamp(d.v0 + dy / this.thrustTravel);
      if (pull !== this.pull()) this.setPull(pull);
    } else if (key === "wheel") {
      var c = this.wheelCenter, a = fingerDeg(p, c[0], c[1], this.wheelInv);
      if (Math.hypot(p[0] - c[0], p[1] - c[1]) > 8) this.setWheel(this.wheelDeg + wrap(a - d.a));
      d.a = a;
      trailPush(d.trail, [now, 0, 0, this.wheelDeg]);
    } else if (this.sticks[key]) {
      var st = this.sticks[key], got = stickHold(st.axis, dx, dy);
      if (got !== null) {
        if (st.axis && got[0] !== st.axis) st.fadeFrom(now, got[1], got[2]);
        st.axis = got[0]; st.dir = got[1]; st.x = got[2];
      }
      trailPush(d.trail, [now, p[0], p[1], 0]);
    } else if (key in GAUGE_INDEX && d.moved) {
      i = GAUGE_INDEX[key];
      this.state[GAUGE_PARAM[i]] = dialFromPoint(this.gauges[i], p, this.state[GAUGE_PARAM[i]]);
    } else if (key in KNOB_INDEX && d.moved) {
      i = KNOB_INDEX[key];
      this.setKnobU(i, dialFromPoint(this.knobs[i], p, this.knobU(i)));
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
    } else if (this.sticks[key]) {
      var st = this.sticks[key];
      st.mode = "spring"; st.v = 0; st.last = now;
      if (cancelled) return;
      var v = trailVel(d.trail, now), speed = Math.hypot(v[0], v[1]);
      var quick = now - d.t0 < FLICK_S && Math.hypot(dx, dy) >= 12;
      if (speed > FLICK_SPEED || quick) {
        var dir = speed > FLICK_SPEED ? stickAim(v[0], v[1]) : stickAim(dx, dy);
        this.stickStep(key, dir);
        this.stickKick(st, dir, 1, now);
        this.changed();
      }
    } else if (key in BTN_INDEX) {
      this.btn[BTN_INDEX[key]].go(0, KEY_UP_S, now, EASE_OUT);
      if (!cancelled) { this.pressButton(key); this.changed(); }
    } else if (key === "gland") {
      if (cancelled) this.glandT.go(this.state.reverse ? 1 : 0, TRIM_UP_S, now, EASE_OUT);
      else this.activate("gland");
    } else if (cancelled) return;
    else if (key === "thrust") {
      if (!d.moved) {
        var handle = THRUST_REST_Y + this.pull() * this.thrustTravel;
        this.setPull(this.pull() + (d.y0 < handle ? -1 : 1) / 23);
        this.changed();
      }
    } else if (key in GAUGE_INDEX || key in KNOB_INDEX) {
      if (!d.moved) this.activate(key); else this.changed();
    } else if (key in TOG_INDEX) {
      if (Math.abs(dy) >= 10 && Math.abs(dy) > Math.abs(dx)) {
        if ((dy > 0) !== this.togDown(TOG_INDEX[key])) this.activate(key);
      } else this.activate(key);
    } else this.activate(key);
  };

  // The lights-on code: three quick taps in the top left square (multi/corner_code.py).
  UI.prototype.lightsTap = function (pos, t) {
    var L = this.lights;
    if (L.last !== null && (t - L.last > 1.5 || t - L.start > 5)) { L.count = 0; L.start = L.last = null; }
    if (pos[0] < CORNER_PX && pos[1] < CORNER_PX) {
      if (L.start === null) L.start = t;
      L.count += 1; L.last = t;
      if (L.count >= 3) { L.count = 0; L.start = L.last = null; return true; }
    } else { L.count = 0; L.start = L.last = null; }
    return false;
  };

  UI.prototype.pointer = function (type, id, pos) {
    if (this.host.modal) { this.cancelTouches(); return; }
    var d;
    if (type === "down") {
      if (this.viewer.blocks()) {
        if (this.viewer.mode !== "rising" && this.viewer.mode !== "falling") this.viewerPress(pos);
        return;
      }
      if (this.drags[id] || this.setupDown[id]) return;
      if (this.setupRect.contains(pos)) { this.setupDown[id] = true; return; }
      var key = this.photoHit(pos);
      if (key === null || this.busy(key) !== null) {
        if (key === null && pos[0] >= LOOK[0] && pos[0] < LOOK[0] + LOOK[2] && pos[1] >= LOOK[1] && pos[1] < LOOK[1] + LOOK[3]) this.viewer.lookUp();
        return;
      }
      d = this.drags[id] = new Drag(key, pos, this.now);
      this.grab(d);
    } else if (type === "move" && this.drags[id]) this.move(this.drags[id], pos);
    else if (type === "up") {
      if (this.setupDown[id]) {
        delete this.setupDown[id];
        if (this.setupRect.contains(pos)) { this.cancelTouches(); this.onSetup(); }
      } else if (this.drags[id]) {
        d = this.drags[id];
        delete this.drags[id];
        this.move(d, pos);
        this.release(d, false);
      }
    } else if (type === "cancel") {
      delete this.setupDown[id];
      if (this.drags[id]) { d = this.drags[id]; delete this.drags[id]; this.release(d, true); }
    }
  };
  UI.prototype.viewerPress = function (pos) {
    if (pos[1] >= this.bay.ph - DOWN_H) this.viewer.lookDown();
    else if (this.viewer.mode !== "spinning") this.viewer.jump();
  };
  UI.prototype.cancelTouches = function () {
    this.setupDown = {};
    var drags = this.drags;
    this.drags = {};
    for (var id in drags) this.release(drags[id], true);
  };

  UI.prototype.tick = function (dt) {
    if (this.host.modal && (Object.keys(this.drags).length || Object.keys(this.setupDown).length)) this.cancelTouches();
    dt = dt > 0 && isFinite(dt) ? dt : 0;
    this.now += dt;
    this.advance(this.now, dt);
    var pull = this.pull();
    if (Math.abs(pull - this.pullView) < PULL_SNAP) this.pullView = pull;
    else this.pullView += (pull - this.pullView) * (1 - Math.exp(-dt * PULL_FOLLOW));
    var e = this.thrustGoal(this.pullView) - this.thrustOff;
    this.thrustOff += Math.abs(e) < 1e-4 ? e : e * (1 - Math.exp(-dt * THRUST_SNAP));
    this.live(dt);
    this.pushPoses();
    this.viewer.tick(dt);
  };
  UI.prototype.advance = function (now, dt) {
    var S = this.state, rate = Math.min(dt, 0.1), i, self = this;
    if (this.coast !== null) {
      var ws = Math.max(0, now - this.coastLast);
      this.coastLast = Math.max(this.coastLast, now);
      var rem = this.coast - this.wheelDeg;
      if (Math.abs(rem) < 0.01) { this.setWheel(this.coast); this.coast = null; }
      else this.setWheel(this.wheelDeg + rem * (1 - Math.exp(-ws / COAST_TAU)));
    }
    this.btn.forEach(function (tw) {
      tw.at(now);
      if (tw.pulse && tw.dur === 0 && tw.v === 1) { tw.pulse = false; tw.go(0, KEY_UP_S, now, EASE_OUT); }
    });
    STICKS.forEach(function (key) {
      var st = self.sticks[key];
      if (st.mode === "held") {
        if (key === "stick_c") {
          if (st.x > 0) {
            var a = st.x * rate;
            if (st.dir === "n") self.setForward(self.forward() + STICK_SPEED_RATE * a);
            else if (st.dir === "s") self.setForward(self.forward() - STICK_SPEED_RATE * a);
            else if (st.dir === "e") self.setSteer(S.steer + STICK_STEER_RATE * a);
            else self.setSteer(S.steer - STICK_STEER_RATE * a);
          }
        } else if (st.x > 0) {
          var d = self.busy(key);
          if (d !== null) {
            d.acc += st.x * rate * STICK_R_HZ;
            while (d.acc >= 1) { d.acc -= 1; self.stickStep(key, st.dir); }
          }
        }
      } else if (st.mode === "flick") {
        var u = Math.max(0, (now - st.t0) / KICK_S);
        if (u < 1) st.x = st.frm + (st.peak - st.frm) * u * (2 - u);
        else { st.x = st.peak; st.v = 0; st.mode = "spring"; springStep(st, 0, now - st.t0 - KICK_S, STICK_W, STICK_Z); st.last = now; }
      } else if (st.mode === "spring") {
        springStep(st, 0, Math.max(0, now - st.last), STICK_W, STICK_Z);
        st.last = Math.max(st.last, now);
        if (st.x === 0 && st.v === 0) st.mode = "rest";
      }
    });
    GAUGE_PARAM.forEach(function (p, k) { springStep(self.needles[k], S[p], dt, NEEDLE_W, NEEDLE_Z); });
    for (i = 0; i < KNOBS.length; i++) springStep(this.knobSp[i], this.knobU(i), dt, NEEDLE_W, NEEDLE_Z);
  };
  UI.prototype.live = function (dt) {
    var S = this.state, now = this.now, rate = 0.5 + S.brightness / 255, total = 0, count = 0;
    this.jellies.forEach(function (j) {
      if (j.mode === "agit") {
        var e = now - j.t0;
        j.prog = clamp(e / j.agitS);
        if (e >= j.agitS) { j.mode = "back"; j.tb = j.t0 + j.agitS; j.phase = 0; }
      } else {
        var p = j.phase + dt * rate / j.loopS;
        j.phase = p - Math.floor(p);
      }
      if (j.mode === "back" && now - j.tb >= JELLY_FADE_S) j.mode = "idle";
      var agit = j.mode === "agit" ? 1 : 0;
      if (j.live[agit]) { total += bellAt(j.bells[agit], agit ? j.prog : j.phase); count++; }
    });
    this.host.bell = count ? total / count : 0;
    var g = this.galaxyPhase + dt * (0.3 + S.drift * 1.5) / this.galaxyLoop;
    this.galaxyPhase = g - Math.floor(g);
  };
  UI.prototype.pushPoses = function () {
    var now = this.now, bay = this.bay, i, self = this;
    TOGGLES.forEach(function (id, k) { bay.setT(id, self.tog[k].at(now)); });
    BUTTONS.forEach(function (id, k) { bay.setT(id, self.btn[k].at(now)); });
    bay.setT("gland", this.glandT.at(now));
    bay.setT("key", this.keyT.at(now));
    for (i = 0; i < JACKS.length; i++) bay.setGlow(JACK_GLOW[i], JACK_RGB[i], this.envs[i].at(now));
    KNOBS.forEach(function (id, k) { var g = self.knobs[k]; bay.setAngle(id, g[2] + self.knobSp[k].x * (g[3] - g[2])); });
    GAUGES.forEach(function (id, k) { var g = self.gauges[k]; bay.setAngle(id, g[2] + self.needles[k].x * (g[3] - g[2])); });
    this.wheelIds.forEach(function (id) { bay.setAngle(id, self.wheelDeg); });
    this.pushStick(this.sticks.stick_c, now, ["stick_c"]);
    this.pushStick(this.sticks.stick_r, now, ["stick_r", "stick_l"]);
    bay.setT("thrust", this.pullView + this.thrustOff);
    this.jellies.forEach(function (j) {
      bay.setT(j.idle, j.phase);
      if (j.mode === "agit") {
        bay.setT(j.agit, j.prog);
        bay.show(j.group, j.agit);
        bay.fade(j.group, j.idle, j.phase, smooth(clamp((now - j.t0) / JELLY_FADE_S)));
      } else if (j.mode === "back") {
        bay.setT(j.agit, 1);
        bay.show(j.group, j.idle);
        bay.fade(j.group, j.agit, 1, smooth(clamp((now - j.tb) / JELLY_FADE_S)));
      } else {
        bay.show(j.group, j.idle);
        bay.fade(j.group);
      }
    });
    bay.setT("galaxy", this.galaxyPhase);
  };
  UI.prototype.pushStick = function (st, now, groups) {
    var bay = this.bay, pose = st.pose(), direction = pose[0], t = pose[1], fade = st.fade, u = 1;
    if (fade !== null) {
      u = (now - fade[2]) / STICK_FADE_S;
      if (u >= 1 || u < 0) { st.fade = fade = null; u = 1; } else u = smooth(u);
    }
    if (fade !== null && fade[0] === direction) { t = fade[1] + (t - fade[1]) * u; fade = null; }
    if (fade === null && t < 1e-4) { direction = "n"; t = 0; }
    groups.forEach(function (g) {
      var id = STICK_IDS[g];
      bay.setT(id[direction], t);
      bay.show(g, id[direction]);
      if (fade !== null) bay.fade(g, id[fade[0]], fade[1], u); else bay.fade(g);
    });
  };
  // Conduit glows show the computed strip: each at its strip_u, the capsule the strip average.
  UI.prototype.tintConduits = function () {
    var host = this.host, n = host.led_count, f = host.frame, lv = host.levels, bay = this.bay;
    this.conduits.forEach(function (c) {
      if (c[1] === null) {
        var r = 0, g = 0, b = 0;
        for (var i = 0; i < n; i++) { r += lv[i * 3]; g += lv[i * 3 + 1]; b += lv[i * 3 + 2]; }
        bay.setGlow(c[0], [Math.floor(r / n + 0.5), Math.floor(g / n + 0.5), Math.floor(b / n + 0.5)], 1);
      } else {
        var k = Math.round(c[1] * (n - 1)) * 3;
        bay.setGlow(c[0], [f[k], f[k + 1], f[k + 2]], 1);
      }
    });
  };

  window.HD_UI = { UI: UI, Host: Host, Setup: Setup, Rect: Rect, W: W, H: H, TOGGLES: TOGGLES, KNOBS: KNOBS };
})();
