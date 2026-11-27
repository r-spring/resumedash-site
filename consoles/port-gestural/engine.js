/* Gestural engine, ported from programs/gestural/engine (spline.py, track.py, compositor.py,
   scene_store.py) and multi/driver/power_governor.py. Buffers are Float32Array RGBA, n*4. */
(function () {
  "use strict";
  const G = window.GEST = window.GEST || {};
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const mod = (a, b) => ((a % b) + b) % b;
  G.mod = mod; G.clamp = clamp;

  // ---- config.py
  G.config = { DEFAULT_LED_COUNT: 300, DEFAULT_COLOR_ORDER: "GRB", RATED_MA_PER_LED: 60.0, MAX_MA_PER_LED: 50.0,
    DEFAULT_PSU_MA: 7500, PSU_HARD_CEILING_MA: 8000, PSU_MIN_MA: 500, HEADROOM: 0.94, SCREEN_W: 1920, SCREEN_H: 720, TARGET_FPS: 60,
    MAX_LED_COUNT: Math.floor((65536 - 512) / 24) };

  // ---- spline.py
  class GesturePoint {
    constructor(t, pos, width, color) { this.t = t; this.pos = pos; this.width = width; this.color = color; }
  }
  G.GesturePoint = GesturePoint;
  const byT = (a, b) => a.t - b.t;      // Array.sort is stable, like Python's
  class CatmullRomSpline {
    constructor(points) { this.points = (points || []).slice(); this.rev = 0; }
    clear() { this.points.length = 0; this.rev++; }
    add_point(p) { this.points.push(p); this.points.sort(byT); this.rev++; }
    extend(ps) { for (const p of ps) this.points.push(p); this.points.sort(byT); this.rev++; }
    replace(ps) { this.points = ps.slice(); this.points.sort(byT); this.rev++; }
    evaluate(t_norm) {
      const P = this.points, n = P.length;
      if (!n) return [0, 0, [0, 0, 0, 0]];
      if (n === 1) return [P[0].pos, P[0].width, P[0].color];
      const t = mod(t_norm, 1.0);
      // bisect_left by t
      let lo = 0, hi = n;
      while (lo < hi) { const m = (lo + hi) >> 1; if (P[m].t < t) lo = m + 1; else hi = m; }
      let idx = lo; if (idx === n) idx = 0;
      const p0 = P[mod(idx - 2, n)], p1 = P[mod(idx - 1, n)], p2 = P[idx], p3 = P[mod(idx + 1, n)];
      let dt = p2.t - p1.t; if (dt < 0) dt += 1.0;
      let u;
      if (dt <= 1e-6) u = 0.0;
      else { let cur = t - p1.t; if (cur < 0) cur += 1.0; u = clamp(cur / dt, 0, 1); }
      const u2 = u * u, u3 = u2 * u;
      const f = (v0, v1, v2, v3) => 0.5 * ((2 * v1) + (-v0 + v2) * u + (2 * v0 - 5 * v1 + 4 * v2 - v3) * u2 + (-v0 + 3 * v1 - 3 * v2 + v3) * u3);
      const pos = clamp(f(p0.pos, p1.pos, p2.pos, p3.pos), 0, 1);
      const width = clamp(f(p0.width, p1.width, p2.width, p3.width), 0.01, 0.3);
      const c = [0, 1, 2, 3].map((k) => clamp(f(p0.color[k], p1.color[k], p2.color[k], p3.color[k]), 0, 1));
      return [pos, width, c];
    }
  }
  G.CatmullRomSpline = CatmullRomSpline;
  function splat_to_leds(pos_norm, width_norm, rgba, buf) {
    const num = buf.length / 4;
    const center = pos_norm * (num - 1);
    const sigma = Math.max(0.8, width_norm * num * 0.5);
    const [r, g, b, a] = rgba;
    if (a <= 0.001) return;
    const min_i = Math.max(0, Math.trunc(center - 3 * sigma)), max_i = Math.min(num - 1, Math.trunc(center + 3 * sigma));
    const inv = 1.0 / (2 * sigma * sigma);
    for (let i = min_i; i <= max_i; i++) {
      const d = i - center, w = Math.exp(-(d * d) * inv) * a, o = i * 4;
      if (r * w > buf[o]) buf[o] = r * w;
      if (g * w > buf[o + 1]) buf[o + 1] = g * w;
      if (b * w > buf[o + 2]) buf[o + 2] = b * w;
      if (w > buf[o + 3]) buf[o + 3] = w;
    }
  }
  G.splat_to_leds = splat_to_leds;

  // ---- track.py
  class LoopTrack {
    constructor(track_id, name, default_color, bars) {
      this.track_id = track_id; this.name = name; this.default_color = default_color; this.bars = bars || 4;
      this.state = "EMPTY"; this.muted = false; this.soloed = false;
      this.speed = 1.0; this.phase_shift = 0.0; this.decay_tail = 0.82; this.smoothing = 0.65; this.blend_mode = "ADD"; this.level = 1.0;
      this.spline = new CatmullRomSpline(); this._raw_points = []; this._record_start_t = 0.0; this._trail_buffer = null;
    }
    _ensure_buffer(n) { if (!this._trail_buffer || this._trail_buffer.length !== n * 4) this._trail_buffer = new Float32Array(n * 4); }
    loop_duration_s(bpm) { return this.bars * 4.0 * (60.0 / Math.max(20.0, bpm)); }
    start_recording(t) { this.state = "RECORDING"; this._record_start_t = t; this._raw_points.length = 0; }
    start_overdubbing(t, bpm) { this._raw_points.length = 0; const d = this.loop_duration_s(bpm); this._record_start_t = t - mod(t, d); this.state = "OVERDUBBING"; }
    add_touch_point(pos_norm, width_norm, t, bpm) {
      if (this.state !== "RECORDING" && this.state !== "OVERDUBBING") return;
      const dur = this.loop_duration_s(bpm);
      const t_norm = mod((t - this._record_start_t) / dur, 1.0);
      if (this._raw_points.length) {
        const prev = this._raw_points[this._raw_points.length - 1];
        if (mod(t_norm - prev.t, 1.0) * dur < 0.1) {
          const s = clamp(this.smoothing, 0, 0.95);
          pos_norm = prev.pos * s + pos_norm * (1 - s);
        }
      }
      this._raw_points.push(new GesturePoint(t_norm, clamp(pos_norm, 0, 1), clamp(width_norm, 0.02, 0.25), this.default_color));
    }
    finish_recording() {
      if (this._raw_points.length) {
        if (this.state !== "OVERDUBBING") this.spline.replace(this._raw_points); else this.spline.extend(this._raw_points);
        this.state = "PLAYING";
      } else this.state = this.spline.points.length ? "PLAYING" : "EMPTY";
      this._raw_points = [];
    }
    clear() { this.spline.clear(); this._raw_points = []; if (this._trail_buffer) this._trail_buffer.fill(0); this.state = "EMPTY"; }
    render(master_t, bpm, n, active_solo) {
      this._ensure_buffer(n);
      const buf = this._trail_buffer;
      if (this.muted || (active_solo && !this.soloed) || this.level <= 0.001) { buf.fill(0); return buf; }
      const d = this.decay_tail;
      for (let i = 0; i < buf.length; i++) buf[i] *= d;
      if ((this.state === "PLAYING" || this.state === "RECORDING" || this.state === "OVERDUBBING") && this.spline.points.length) {
        const dur = this.loop_duration_s(bpm);
        const eff_t = master_t * this.speed + this.phase_shift * dur;
        const [pos, width, c] = this.spline.evaluate(mod(eff_t / dur, 1.0));
        splat_to_leds(pos, width, [c[0], c[1], c[2], c[3] * this.level], buf);
      }
      if ((this.state === "RECORDING" || this.state === "OVERDUBBING") && this._raw_points.length) {
        const p = this._raw_points[this._raw_points.length - 1], c = p.color;
        splat_to_leds(p.pos, p.width, [c[0], c[1], c[2], c[3] * this.level], buf);
      }
      return buf;
    }
  }
  G.LoopTrack = LoopTrack;

  // ---- compositor.py
  function normalize_curve(c) {
    c = c.toLowerCase().trim();
    if (c === "linear" || c === "lin") return "linear";
    if (c === "log" || c === "logarithmic") return "log";
    if (["cosine", "cos", "equal_power", "const_pwr"].includes(c)) return "cosine";
    if (["smooth", "smooth_s", "smoothstep", "s_curve", "scurve"].includes(c)) return "smooth_s";
    if (c === "cut" || c === "fast_cut") return "cut";
    if (c === "exp" || c === "exponential") return "exp";
    throw new Error("Unknown crossfader curve: " + c);
  }
  G.calculate_crossfader_gains = function (position, curve) {
    const x = clamp(+position, 0, 1), c = normalize_curve(curve || "linear");
    let a, b;
    if (c === "linear") { a = 1 - x; b = x; }
    else if (c === "cosine") { const ang = x * Math.PI * 0.5; a = Math.cos(ang); b = Math.sin(ang); }
    else if (c === "smooth_s") { const s = x * x * (3 - 2 * x); a = 1 - s; b = s; }
    else if (c === "log") { a = Math.log10(1 + 9 * (1 - x)); b = Math.log10(1 + 9 * x); }
    else if (c === "cut") { a = x < 0.95 ? 1 : (1 - x) / 0.05; b = x > 0.05 ? 1 : x / 0.05; }
    else if (c === "exp") { a = (1 - x) ** 2; b = x ** 2; }
    else { a = 1 - x; b = x; }
    return [clamp(a, 0, 1), clamp(b, 0, 1)];
  };
  class MasterClock {
    constructor(bpm) { this.bpm = clamp(bpm || 120, 20, 300); this.master_t = 0; }
  }
  class Compositor {
    constructor(num_leds, bpm) {
      this.num_leds = num_leds; this.clock = new MasterClock(bpm);
      this.track_1 = new LoopTrack(1, "Track 1", [0.0, 0.8, 1.0, 1.0], 4);
      this.track_2 = new LoopTrack(2, "Track 2", [1.0, 0.2, 0.6, 1.0], 4);
      this.track_3 = new LoopTrack(3, "Track 3", [1.0, 0.8, 0.0, 1.0], 4);
      this.track_4 = new LoopTrack(4, "Track 4", [0.1, 1.0, 0.4, 1.0], 4);
      this.tracks = [this.track_1, this.track_2, this.track_3, this.track_4];
      for (const t of this.tracks) t._ensure_buffer(num_leds);
    }
    set_num_leds(n) { if (n !== this.num_leds) { this.num_leds = Math.max(1, n); for (const t of this.tracks) t._ensure_buffer(this.num_leds); } }
  }
  G.Compositor = Compositor;

  // ---- multi/driver/power_governor.py
  class PowerGovernor {
    constructor(led_count, psu_ma) {
      const C = G.config;
      this.led_count = clamp(Math.trunc(led_count || 300), 1, C.MAX_LED_COUNT);
      this.set_psu_ma(psu_ma || 7500);
      this.max_ma_per_led = C.MAX_MA_PER_LED; this.headroom = C.HEADROOM;
    }
    get max_budget_ma() { return this.psu_ma * this.headroom; }
    get worst_case_amps() { return this.led_count * this.max_ma_per_led / 1000; }
    set_psu_ma(ma) { this.psu_ma = Math.min(Math.max(G.config.PSU_MIN_MA, Math.trunc(ma)), G.config.PSU_HARD_CEILING_MA); }
    set_led_count(n) { this.led_count = clamp(Math.trunc(n), 1, G.config.MAX_LED_COUNT); }
    estimate_draw_ma(rgb) {
      let s = 0; for (let i = 0; i < rgb.length; i++) s += rgb[i];
      const n = rgb.length / 3;
      return s / (n * 3 * 255) * (n * G.config.RATED_MA_PER_LED);
    }
    // frame: float rgb in [0,1] with stride (3 or 4), or a Uint8Array rgb. Returns [Uint8Array rgb, amps, scale]
    govern_frame(frame, stride) {
      let raw;
      if (frame instanceof Uint8Array || frame instanceof Uint8ClampedArray) raw = frame;
      else {
        stride = stride || 3;
        const n = frame.length / stride; raw = new Uint8Array(n * 3);
        for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) raw[i * 3 + k] = clamp(Math.trunc(frame[i * stride + k] * 255), 0, 255);
      }
      const n = raw.length / 3;
      if (n !== this.led_count) this.set_led_count(n);
      const current = this.estimate_draw_ma(raw);
      let peak = 0;
      for (let i = 0; i < n; i++) { const s = raw[i * 3] + raw[i * 3 + 1] + raw[i * 3 + 2]; if (s > peak) peak = s; }
      const peak_ma = peak * G.config.RATED_MA_PER_LED / 765;
      const scale = Math.min(1, this.max_budget_ma / Math.max(current, 1e-9), this.max_ma_per_led / Math.max(peak_ma, 1e-9));
      let gov = raw;
      if (scale < 1) { gov = new Uint8Array(raw.length); for (let i = 0; i < raw.length; i++) gov[i] = Math.trunc(Math.fround(raw[i] * scale)); }
      return [gov, this.estimate_draw_ma(gov) / 1000, scale];
    }
  }
  G.PowerGovernor = PowerGovernor;

  // ---- scene_store.py: presets from the real code; saved scenes live in this browser (localStorage)
  const KEY = "gestural.scenes.";
  const BLEND = ["ADD", "SCREEN", "MULTIPLY", "COLOR_DODGE"];
  function num(v, what, lo, hi) {
    if (typeof v === "boolean" || (typeof v !== "number" && typeof v !== "string")) throw new Error(what + " is not a number");
    let x = Number(v); if (!isFinite(x)) throw new Error(what + " is not finite");
    if (lo !== undefined && x < lo) x = lo; if (hi !== undefined && x > hi) x = hi; return x;
  }
  const color4 = (v, what) => { if (!Array.isArray(v) || v.length !== 4) throw new Error(what + " is not 4 numbers"); return v.map((c) => num(c, what, 0, 1)); };
  function parse_scene(d, tracks) {
    if (!d || typeof d !== "object") throw new Error("scene is not an object");
    const bpm = num(d.bpm === undefined ? 120 : d.bpm, "bpm", 20, 300);
    const mb = num(d.master_brightness === undefined ? 1 : d.master_brightness, "master_brightness", 0, 1);
    const cfgs = d.tracks || []; const out = [];
    tracks.forEach((trk, i) => {
      if (i >= cfgs.length) return;
      const c = cfgs[i];
      const bars = num(c.bars === undefined ? trk.bars : c.bars, "bars", 1, 16);
      const v = { name: String(c.name === undefined ? trk.name : c.name).slice(0, 64), bars: Math.trunc(bars),
        level: num(c.level === undefined ? trk.level : c.level, "level", 0, 1), muted: !!c.muted, soloed: !!c.soloed,
        speed: num(c.speed === undefined ? 1 : c.speed, "speed", -8, 8), phase_shift: num(c.phase_shift === undefined ? 0 : c.phase_shift, "phase", 0, 1),
        decay_tail: num(c.decay_tail === undefined ? 0.85 : c.decay_tail, "decay", 0, 0.999), smoothing: num(c.smoothing === undefined ? 0.65 : c.smoothing, "smoothing", 0, 1) };
      if (c.blend_mode !== undefined) { if (!BLEND.includes(c.blend_mode)) throw new Error("blend_mode"); v.blend_mode = c.blend_mode; }
      if (c.default_color && c.default_color.length === 4) v.default_color = color4(c.default_color, "default_color");
      const def = v.default_color || trk.default_color;
      v.points = (c.points || []).map((p, j) => {
        if (!p || p.t === undefined || p.pos === undefined) throw new Error("point " + j + " has no t or pos");
        return new GesturePoint(num(p.t, "t", 0, 1), num(p.pos, "pos", 0, 1), num(p.width === undefined ? 0.08 : p.width, "width", 0.02, 0.25), p.color ? color4(p.color, "color") : def);
      });
      out.push(v);
    });
    return [bpm, mb, out];
  }
  G.scene_store = {
    load_scene(name) {
      let raw = null;
      try { raw = window.localStorage.getItem(KEY + name); } catch (e) { raw = null; }
      if (raw) return JSON.parse(raw);
      if (window.GESTURAL_PRESETS[name]) return JSON.parse(JSON.stringify(window.GESTURAL_PRESETS[name]));
      const err = new Error("no scene named " + name); err.notFound = true; throw err;
    },
    save_scene(data) {
      try { window.localStorage.setItem(KEY + data.name, JSON.stringify(data)); } catch (e) { throw new Error("browser storage unavailable"); }
    },
    apply_scene_to_tracks(data, tracks) {
      const [bpm, mb, cfgs] = parse_scene(data, tracks);
      cfgs.forEach((cfg, i) => {
        const trk = tracks[i];
        const pts = cfg.points; delete cfg.points;
        const col = cfg.default_color; delete cfg.default_color;
        Object.assign(trk, cfg);
        if (col) trk.default_color = col;
        trk.spline.replace(pts);
        trk.state = trk.spline.points.length ? "PLAYING" : "EMPTY";
      });
      return [bpm, mb];
    },
    extract_scene_from_tracks(name, tracks, bpm, mb) {
      const r = (v, k) => Math.round(v * 10 ** k) / 10 ** k;
      return { schema_version: 1, name: name, description: "Captured gestural scene with " + tracks.length + " tracks",
        bpm: r(bpm, 1), master_brightness: r(mb, 3),
        tracks: tracks.map((t) => ({ track_id: t.track_id, name: t.name, default_color: t.default_color.map((c) => r(c, 3)), bars: t.bars,
          level: r(t.level, 3), muted: t.muted, soloed: t.soloed, speed: r(t.speed, 3), phase_shift: r(t.phase_shift, 3), decay_tail: r(t.decay_tail, 3),
          smoothing: r(t.smoothing, 3), blend_mode: t.blend_mode || "ADD",
          points: t.spline.points.map((p) => ({ t: r(p.t, 4), pos: r(p.pos, 4), width: r(p.width, 4), color: p.color.map((c) => r(c, 3)) })) })) };
    },
  };
})();
