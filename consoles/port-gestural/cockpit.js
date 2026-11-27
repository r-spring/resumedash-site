/* programs/gestural/ui/cockpit_looper.py, ported (Interface 4, the Cockpit). */
(function () {
  "use strict";
  const G = window.GEST;
  const { Rect, draw } = PG;
  const clamp = G.clamp, mod = G.mod;
  const P = {
    chassis_base: [22, 24, 27], chassis_grain: [30, 33, 38], chassis_bevel_hi: [62, 68, 76], chassis_bevel_lo: [10, 11, 13], plate_recess: [14, 15, 17],
    plate_bevel_hi: [48, 52, 58], plate_bevel_lo: [8, 9, 10], hex_bolt_rim: [160, 168, 178], hex_bolt_core: [12, 13, 15],
    brass_hi: [252, 226, 146], brass_mid: [212, 172, 82], brass_lo: [142, 102, 38], brass_dark: [72, 50, 18], brass_groove: [34, 24, 10],
    screen_bezel_outer: [16, 18, 20], screen_bezel_inner: [6, 7, 8], screen_glass_bg: [8, 10, 13], screen_grid_line: [20, 26, 34],
    trk1_emerald: [40, 240, 130], trk2_cyan: [30, 220, 255], trk3_amber: [255, 170, 30], trk4_violet: [195, 95, 255],
    rec_active: [255, 45, 45], rec_idle: [90, 20, 20], play_active: [50, 245, 115], play_idle: [20, 80, 40], dub_active: [255, 165, 30], dub_idle: [85, 55, 15],
    stop_active: [220, 220, 230], stop_idle: [50, 52, 58], silicone_body: [32, 35, 40], silicone_bevel: [55, 60, 68],
    text_bright: [245, 242, 235], text_mid: [175, 170, 160], text_dim: [105, 102, 98], text_brass: [225, 185, 95],
    vu_green: [45, 230, 85], vu_yellow: [245, 215, 45], vu_red: [255, 45, 35], vu_off: [18, 25, 20],
  };
  const pyround = (x) => { const f = Math.floor(x), d = x - f; return d > 0.5 ? f + 1 : d < 0.5 ? f : (f % 2 === 0 ? f : f + 1); };
  const p2 = (n) => String(n).padStart(2, "0");

  function hexBolt(s, cx, cy, r) {
    r = r || 7;
    draw.circle(s, P.hex_bolt_rim, [cx, cy], r); draw.circle(s, P.chassis_bevel_lo, [cx, cy], r, 1);
    draw.circle(s, P.chassis_bevel_hi, [cx - 1, cy - 1], r - 2); draw.circle(s, [90, 96, 106], [cx, cy], r - 3);
    const pts = []; for (let i = 0; i < 6; i++) { const a = (30 + i * 60) * Math.PI / 180; pts.push([cx + Math.cos(a) * r * 0.52, cy + Math.sin(a) * r * 0.52]); }
    draw.polygon(s, P.hex_bolt_core, pts); draw.polygon(s, [5, 5, 6], pts, 1);
  }

  class KnurledBrassKnob {
    constructor(cx, cy, radius, label, value, range, steps, on_change) {
      this.cx = cx; this.cy = cy; this.radius = radius; this.label = label; this.value = value; this.value_range = range; this.steps = steps || 0; this.on_change = on_change;
      this.dragging = false; this.drag_start_y = 0; this.drag_start_val = 0;
    }
    actual_value() {
      const [lo, hi] = this.value_range;
      if (this.steps > 1) return lo + (pyround(this.value * (this.steps - 1)) / (this.steps - 1)) * (hi - lo);
      return lo + this.value * (hi - lo);
    }
    set_actual_value(v) { const [lo, hi] = this.value_range; this.value = clamp((v - lo) / Math.max(1e-6, hi - lo), 0, 1); }
    handle_event(e) {
      if (e.type === PG.MOUSEBUTTONDOWN && e.button === 1) {
        if (Math.hypot(e.pos[0] - this.cx, e.pos[1] - this.cy) <= this.radius + 12) { this.dragging = true; this.drag_start_y = e.pos[1]; this.drag_start_val = this.value; return true; }
      } else if (e.type === PG.MOUSEBUTTONUP && e.button === 1) { if (this.dragging) { this.dragging = false; return true; } }
      else if (e.type === PG.MOUSEMOTION && this.dragging) {
        let nv = clamp(this.drag_start_val + (this.drag_start_y - e.pos[1]) * (this.steps === 0 ? 0.005 : 0.008), 0, 1);
        if (this.steps > 1) nv = pyround(nv * (this.steps - 1)) / (this.steps - 1);
        if (nv !== this.value) { this.value = nv; if (this.on_change) this.on_change(this.actual_value()); }
        return true;
      }
      return false;
    }
    draw(s, fl, fv) {
      const a0 = 135 * Math.PI / 180, a1 = 405 * Math.PI / 180, tc = this.steps > 1 ? this.steps : 17;
      for (let i = 0; i < tc; i++) {
        const fr = i / (tc - 1), a = a0 + fr * (a1 - a0), r1 = this.radius + 4, r2 = this.radius + 9;
        draw.line(s, fr <= this.value ? P.brass_mid : P.plate_bevel_hi, [this.cx + Math.cos(a) * r1, this.cy + Math.sin(a) * r1], [this.cx + Math.cos(a) * r2, this.cy + Math.sin(a) * r2], (i === 0 || i === tc - 1 || fr === 0.5) ? 2 : 1);
      }
      for (let i = 0; i < 28; i++) {
        const ta = i / 28 * 2 * Math.PI;
        draw.line(s, P.brass_dark, [this.cx + Math.cos(ta) * (this.radius - 1), this.cy + Math.sin(ta) * (this.radius - 1)], [this.cx + Math.cos(ta) * (this.radius + 2), this.cy + Math.sin(ta) * (this.radius + 2)], 2);
      }
      draw.circle(s, P.brass_dark, [this.cx, this.cy], this.radius);
      draw.circle(s, P.brass_mid, [this.cx - 2, this.cy - 2], this.radius - 2);
      draw.circle(s, P.brass_hi, [this.cx - 4, this.cy - 4], this.radius - 5);
      draw.circle(s, P.brass_groove, [this.cx, this.cy], this.radius - 7);
      draw.circle(s, P.brass_mid, [this.cx, this.cy], this.radius - 10);
      const ca = a0 + this.value * (a1 - a0), ix = Math.trunc(this.cx + Math.cos(ca) * (this.radius - 14)), iy = Math.trunc(this.cy + Math.sin(ca) * (this.radius - 14));
      draw.circle(s, [255, 255, 245], [ix, iy], 3); draw.circle(s, P.brass_dark, [ix, iy], 3, 1);
      const ls = fl.render(this.label, true, P.text_brass);
      s.blit(ls, [this.cx - Math.floor(ls.get_width() / 2), this.cy + this.radius + 12]);
      const av = this.actual_value();
      let vs;
      if (this.steps > 0) vs = Number.isInteger(av) ? String(Math.trunc(av)) : av.toFixed(1);
      else if (this.value_range[1] > 20) vs = av.toFixed(0);
      else vs = av.toFixed(2);
      const v = fv.render(vs, true, P.text_mid);
      s.blit(v, [this.cx - Math.floor(v.get_width() / 2), this.cy + this.radius + 25]);
    }
  }

  class VerticalChannelFader {
    constructor(x, y, w, h, label, accent, value, on_change) { this.rect = new Rect(x, y, w, h); this.label = label; this.accent_color = accent; this.value = value; this.on_change = on_change; this.dragging = false; this.vu_level = 0; }
    handle_event(e) {
      if (e.type === PG.MOUSEBUTTONDOWN && e.button === 1) { if (this.rect.inflate(14, 0).collidepoint(e.pos)) { this.dragging = true; this._update_val(e.pos[1]); return true; } }
      else if (e.type === PG.MOUSEBUTTONUP && e.button === 1) { if (this.dragging) { this.dragging = false; return true; } }
      else if (e.type === PG.MOUSEMOTION && this.dragging) { this._update_val(e.pos[1]); return true; }
      return false;
    }
    _update_val(my) {
      const st = this.rect.top + 16, sh = Math.max(1, this.rect.height - 32), nv = clamp(1 - (my - st) / sh, 0, 1);
      if (nv !== this.value) { this.value = nv; if (this.on_change) this.on_change(nv); }
    }
    draw(s, fl, fd) {
      const st = this.rect.top + 16, sh = this.rect.height - 32, sx = this.rect.left + 16;
      const gr = new Rect(sx - 3, st, 6, sh);
      draw.rect(s, [8, 9, 11], gr, 0, 3); draw.rect(s, P.plate_bevel_lo, gr, 1, 3);
      for (const [fr, txt] of [[1, "+6dB"], [0.75, "0dB"], [0.5, "-6dB"], [0.25, "-18dB"], [0, "-inf"]]) {
        const ty = Math.trunc(st + (1 - fr) * sh);
        draw.line(s, P.plate_bevel_hi, [sx - 14, ty], [sx - 7, ty], 1);
        const t = fd.render(txt, true, P.text_dim); s.blit(t, [sx - 16 - t.get_width(), ty - 4]);
      }
      const vx = sx + 14;
      for (let k = 0; k < 12; k++) {
        const sf = k / 11, sy = Math.trunc(st + sh - (k + 1) * 6), lit = sf <= this.vu_level;
        const col = k >= 10 ? (lit ? P.vu_red : [40, 15, 15]) : k >= 7 ? (lit ? P.vu_yellow : [35, 30, 10]) : (lit ? P.vu_green : P.vu_off);
        draw.rect(s, col, new Rect(vx, sy, 8, 4), 0, 1);
      }
      const hy = Math.trunc(st + (1 - this.value) * sh), hr = new Rect(sx - 14, hy - 9, 28, 18);
      draw.rect(s, [4, 5, 6], hr.inflate(2, 2), 0, 2); draw.rect(s, [140, 145, 155], hr, 0, 2);
      draw.rect(s, [190, 195, 205], hr.inflate(-2, -2), 0, 1); draw.rect(s, [70, 75, 82], hr, 1, 2);
      draw.line(s, this.accent_color, [hr.left + 3, hy], [hr.right - 3, hy], 2);
      const l = fl.render(this.label, true, this.accent_color); s.blit(l, [sx - Math.floor(l.get_width() / 2), this.rect.bottom - 8]);
    }
  }

  class SiliconeButton {
    constructor(rect, label, active_color, idle_color, on_click, is_toggle) { this.rect = rect; this.label = label; this.active_color = active_color; this.idle_color = idle_color; this.on_click = on_click; this.is_toggle = !!is_toggle; this.active = false; this.pressed = false; }
    handle_event(e) {
      if (e.type === PG.MOUSEBUTTONDOWN && e.button === 1) { if (this.rect.collidepoint(e.pos)) { this.pressed = true; return true; } }
      else if (e.type === PG.MOUSEBUTTONUP && e.button === 1) {
        if (this.pressed) { this.pressed = false; if (this.rect.collidepoint(e.pos)) { if (this.is_toggle) this.active = !this.active; if (this.on_click) this.on_click(); return true; } }
      }
      return false;
    }
    draw(s, font) {
      const cc = this.active ? this.active_color : this.idle_color;
      draw.rect(s, P.plate_bevel_lo, this.rect.inflate(4, 4), 0, 5);
      const br = this.rect.copy(); if (this.pressed) br.y += 1;
      draw.rect(s, P.silicone_body, br, 0, 4); draw.rect(s, P.silicone_bevel, br, 1, 4);
      if (this.active) {
        const g = new PG.Surface([br.width + 12, br.height + 12], true);
        draw.rect(g, [cc[0], cc[1], cc[2], 50], g.get_rect(), 0, 8); s.blit(g, [br.x - 6, br.y - 6]);
      }
      const lw = Math.max(6, br.width - 16);
      draw.rect(s, cc, new Rect(br.centerx - Math.floor(lw / 2), br.top + 5, lw, 3), 0, 1);
      const t = font.render(this.label, true, this.active ? P.text_bright : P.text_mid);
      s.blit(t, [br.centerx - Math.floor(t.get_width() / 2), br.centery - 2]);
    }
  }

  class CockpitLooperConsole {
    constructor(size, num_leds, governor, compositor) {
      [this.w, this.h] = size; this.num_leds = num_leds; this.compositor = compositor;
      this.font_title = PG.SysFont("Courier New", 14, true); this.font_mono = PG.SysFont("Lucida Console", 11, true);
      this.font_knob_lbl = PG.SysFont("Arial", 10, true); this.font_knob_val = PG.SysFont("Courier New", 9, true);
      this.font_btn = PG.SysFont("Arial", 11, true); this.font_hud = PG.SysFont("Lucida Console", 12, true); this.font_db = PG.SysFont("Courier New", 8);
      this.playing = true; this.recording = false; this.overdubbing = false; this.freeze_active = false; this.active_track_idx = 0;
      this.bpm = 124; this.quantize_mode = "1/8"; this.reverse_playback = false;
      this.input_gain = 1; this.decay_tail_global = 0.85; this.smoothing_global = 0.65; this.master_brightness = 0.9;
      this.master_t = 0; this.governor = governor; this.live_telemetry = { amps: 1.45, scale: 1, fps: 60, peak_led: 0 };
      this.tracks = compositor.tracks; this.is_touching = false; this.sparkles = []; this.frame_rgb = null;
      this._init_chassis_layout();
    }
    _init_chassis_layout() {
      const pad = 16, hh = 44;
      this.left_bank_rect = new Rect(pad, hh + 10, 310, this.h - hh - pad - 10);
      const sx = this.left_bank_rect.right + 16, sw = this.w - 310 - 310 - 64;
      this.screen_viewport = new Rect(sx, hh + 10, sw, this.h - hh - pad - 10);
      this.right_bank_rect = new Rect(this.screen_viewport.right + 16, hh + 10, 310, this.h - hh - pad - 10);
      const c1 = this.left_bank_rect.left + 78, c2 = this.left_bank_rect.left + 232, kb = this.left_bank_rect.top + 72, rh = 100;
      this.knob_input_gain = new KnurledBrassKnob(c1, kb, 32, "INPUT GAIN", (this.input_gain - 0.2) / 2.3, [0.2, 2.5], 0, (v) => { this.input_gain = v; });
      this.knob_track_level = new KnurledBrassKnob(c2, kb, 32, "TRACK LEVEL", 0.85, [0, 1], 0, (v) => this._on_active_track_level_change(v));
      this.knob_loop_length = new KnurledBrassKnob(c1, kb + rh, 28, "LOOP LENGTH", (this.tracks[0].bars - 1) / 15, [1, 16], 0, (v) => this._on_loop_bars_change(v));
      this.knob_decay_tail = new KnurledBrassKnob(c2, kb + rh, 28, "DECAY TAIL", (this.decay_tail_global - 0.4) / 0.58, [0.4, 0.98], 0, (v) => this._set_track_macro("decay_tail", v));
      this.knob_smoothing = new KnurledBrassKnob(c1, kb + rh * 2, 26, "SMOOTHING", (this.smoothing_global - 0.1) / 0.85, [0.1, 0.95], 0, (v) => this._set_track_macro("smoothing", v));
      this.knob_bpm = new KnurledBrassKnob(c2, kb + rh * 2, 26, "MASTER BPM", (124 - 60) / 120, [60, 180], 0, (v) => { this.bpm = v; });
      this.knobs = [this.knob_input_gain, this.knob_track_level, this.knob_loop_length, this.knob_decay_tail, this.knob_smoothing, this.knob_bpm];
      const by = this.left_bank_rect.bottom - 75, bw = 82, L = this.left_bank_rect.left;
      this.btn_tap = new SiliconeButton(new Rect(L + 16, by, bw, 36), "TAP BPM", P.trk2_cyan, [20, 50, 60], () => this._on_tap_tempo());
      this.btn_rev = new SiliconeButton(new Rect(L + 112, by, bw, 36), "REVERSE", P.trk4_violet, [50, 25, 70], () => this._on_toggle_reverse(), true);
      this.btn_quant = new SiliconeButton(new Rect(L + 208, by, bw, 36), "QUANTIZE", P.trk3_amber, [60, 45, 15], () => this._on_cycle_quantize());
      this.left_buttons = [this.btn_tap, this.btn_rev, this.btn_quant];
      const fy = this.right_bank_rect.top + 70, tcs = [P.trk1_emerald, P.trk2_cyan, P.trk3_amber, P.trk4_violet], RB = this.right_bank_rect;
      this.faders = [];
      for (let i = 0; i < 4; i++) this.faders.push(new VerticalChannelFader(RB.left + 20 + i * 54, fy, 46, 240, "TRK " + (i + 1), tcs[i], 0.85, (v) => this._on_fader_change(i, v)));
      this.fader_master = new VerticalChannelFader(RB.left + 242, fy, 48, 240, "MASTER", [250, 240, 220], 0.9, (v) => { this.master_brightness = v; });
      this.faders.push(this.fader_master);
      const py = RB.bottom - 110;
      this.right_buttons = [];
      for (let i = 0; i < 4; i++) { const b = new SiliconeButton(new Rect(RB.left + 16 + i * 70, py, 64, 30), "TRK " + (i + 1), tcs[i], [30, 32, 38], () => this._select_track(i)); if (i === 0) b.active = true; this.right_buttons.push(b); }
      this.btn_mute = new SiliconeButton(new Rect(RB.left + 24, py + 44, 120, 34), "MUTE TRACK", [255, 120, 40], [60, 30, 15], () => this._toggle_mute_active_track(), true);
      this.btn_solo = new SiliconeButton(new Rect(RB.left + 160, py + 44, 120, 34), "SOLO TRACK", [255, 220, 40], [60, 55, 15], () => this._toggle_solo_active_track(), true);
      this.right_buttons.push(this.btn_mute, this.btn_solo);
      const vx = this.screen_viewport.left + 12, vw = this.screen_viewport.width - 24;
      this.hud_rect = new Rect(vx, this.screen_viewport.top + 10, vw, 40);
      this.ribbon_rect = new Rect(vx, this.hud_rect.bottom + 8, vw, 350);
      this.diode_rect = new Rect(vx, this.ribbon_rect.bottom + 10, vw, 54);
      const ty = this.diode_rect.bottom + 12, tw = 95, th = 44, tg = 12, bx = (k) => new Rect(vx + 10 + k * (tw + tg), ty, tw, th);
      this.btn_rec = new SiliconeButton(bx(0), "RECORD", P.rec_active, P.rec_idle, () => this._on_rec_click());
      this.btn_play = new SiliconeButton(bx(1), "PLAY", P.play_active, P.play_idle, () => this._on_play_click()); this.btn_play.active = true;
      this.btn_dub = new SiliconeButton(bx(2), "OVERDUB", P.dub_active, P.dub_idle, () => this._on_dub_click());
      this.btn_stop = new SiliconeButton(bx(3), "STOP", P.stop_active, P.stop_idle, () => this._on_stop_click());
      this.btn_clear = new SiliconeButton(bx(4), "CLEAR", [255, 90, 40], [70, 30, 20], () => this._on_clear_click());
      this.btn_freeze = new SiliconeButton(bx(5), "FREEZE", [100, 210, 255], [25, 55, 75], () => this._on_freeze_click(), true);
      this.transport_buttons = [this.btn_rec, this.btn_play, this.btn_dub, this.btn_stop, this.btn_clear, this.btn_freeze];
    }
    _on_active_track_level_change(v) { this.tracks[this.active_track_idx].level = v; this.faders[this.active_track_idx].value = v; }
    _on_fader_change(i, v) { this.tracks[i].level = v; if (i === this.active_track_idx) this.knob_track_level.value = v; }
    _on_loop_bars_change(bv) {
      let best = 1; for (const b of [1, 2, 4, 8, 16]) if (Math.abs(b - bv) < Math.abs(best - bv)) best = b;
      this.tracks[this.active_track_idx].bars = best; this.knob_loop_length.set_actual_value(best);
    }
    _select_track(i) {
      this.active_track_idx = i;
      for (let k = 0; k < 4; k++) this.right_buttons[k].active = k === i;
      const t = this.tracks[i];
      this.knob_track_level.value = t.level; this.knob_loop_length.set_actual_value(t.bars); this.btn_mute.active = t.muted; this.btn_solo.active = t.soloed;
    }
    sync_from_tracks(mb) {
      if (mb !== undefined && mb !== null) this.master_brightness = clamp(mb, 0, 1);
      this.fader_master.value = this.master_brightness;
      for (let i = 0; i < 4; i++) this.faders[i].value = this.tracks[i].level;
      this._select_track(this.active_track_idx);
    }
    _toggle_mute_active_track() { const t = this.tracks[this.active_track_idx]; t.muted = !t.muted; this.btn_mute.active = t.muted; }
    _toggle_solo_active_track() { const t = this.tracks[this.active_track_idx]; t.soloed = !t.soloed; this.btn_solo.active = t.soloed; }
    _on_tap_tempo() {
      const now = PG.time.monotonic();
      if (this._last_tap_t === undefined) { this._last_tap_t = now; return; }
      const d = now - this._last_tap_t; this._last_tap_t = now;
      if (d >= 0.2 && d <= 2) { this.bpm = clamp(60 / d, 40, 240); this.knob_bpm.set_actual_value(this.bpm); }
    }
    _on_toggle_reverse() { this.reverse_playback = !this.reverse_playback; for (const t of this.tracks) t.speed = this.reverse_playback ? -1 : 1; }
    _on_cycle_quantize() { const m = ["OFF", "1/16", "1/8", "1/4", "1 BAR"]; this.quantize_mode = m[(m.indexOf(this.quantize_mode) + 1) % m.length]; }
    _on_rec_click() {
      const t = this.tracks[this.active_track_idx];
      if (this.recording) { t.finish_recording(); this.recording = false; this.btn_rec.active = false; this.btn_play.active = true; }
      else { this.recording = true; this.overdubbing = false; this.btn_rec.active = true; this.btn_dub.active = false; this.btn_play.active = true; t.start_recording(this.master_t); }
    }
    _on_dub_click() {
      const t = this.tracks[this.active_track_idx];
      if (this.overdubbing) { t.finish_recording(); this.overdubbing = false; this.btn_dub.active = false; }
      else {
        this.overdubbing = true; this.recording = false; this.btn_dub.active = true; this.btn_rec.active = false; this.btn_play.active = true;
        if (t.state === "EMPTY") t.start_recording(this.master_t); else t.start_overdubbing(this.master_t, this.bpm);
      }
    }
    _on_play_click() {
      this.playing = !this.playing; this.btn_play.active = this.playing;
      if (!this.playing) { this.btn_rec.active = false; this.btn_dub.active = false; this.recording = false; this.overdubbing = false; }
    }
    _on_stop_click() {
      this.playing = false; this.recording = false; this.overdubbing = false; this.master_t = 0;
      this.btn_play.active = false; this.btn_rec.active = false; this.btn_dub.active = false;
      for (const t of this.tracks) if (t.state === "RECORDING" || t.state === "OVERDUBBING") t.finish_recording();
    }
    _on_clear_click() { this.tracks[this.active_track_idx].clear(); this.recording = false; this.overdubbing = false; this.btn_rec.active = false; this.btn_dub.active = false; }
    _set_track_macro(name, v) { this[name + "_global"] = v; for (const t of this.tracks) t[name] = v; }
    _on_freeze_click() { this.freeze_active = this.btn_freeze.active; }
    handle_event(e) {
      if (e.type === PG.KEYDOWN) {
        if (e.key === "K_SPACE") { this._on_play_click(); return true; }
        if (e.key === "K_r") { this._on_rec_click(); return true; }
        const k = ["K_1", "K_2", "K_3", "K_4"].indexOf(e.key); if (k >= 0) { this._select_track(k); return true; }
      }
      for (const k of this.knobs) if (k.handle_event(e)) return true;
      for (const b of this.left_buttons) if (b.handle_event(e)) return true;
      for (const f of this.faders) if (f.handle_event(e)) return true;
      for (const b of this.right_buttons) if (b.handle_event(e)) return true;
      for (const b of this.transport_buttons) if (b.handle_event(e)) return true;
      if (e.type === PG.MOUSEBUTTONDOWN && e.button === 1) { if (this.ribbon_rect.collidepoint(e.pos)) { this.is_touching = true; this._process_touch_input(e.pos); return true; } }
      else if (e.type === PG.MOUSEBUTTONUP && e.button === 1) {
        if (this.is_touching) {
          this.is_touching = false;
          if (this.recording) { this.tracks[this.active_track_idx].finish_recording(); this.recording = false; this.btn_rec.active = false; }
          return true;
        }
      } else if (e.type === PG.MOUSEMOTION && this.is_touching) { if (this.ribbon_rect.collidepoint(e.pos)) { this._process_touch_input(e.pos); return true; } }
      return false;
    }
    _process_touch_input(pos) {
      const rx = (pos[0] - this.ribbon_rect.left) / this.ribbon_rect.width, ry = (pos[1] - this.ribbon_rect.top) / this.ribbon_rect.height;
      this.record_ribbon_sample(rx, 1 - ry);
      const c = this.tracks[this.active_track_idx].default_color, rgb = [Math.trunc(c[0] * 255), Math.trunc(c[1] * 255), Math.trunc(c[2] * 255)];
      for (let i = 0; i < 3; i++) this.sparkles.push({ x: pos[0], y: pos[1], vx: Math.random() * 80 - 40, vy: Math.random() * 80 - 40, life: 1, color: rgb });
    }
    record_ribbon_sample(rx, vert, mt) {
      const np = clamp(rx, 0, 1), nw = clamp((0.04 + vert * 0.12) * this.input_gain, 0.02, 0.25), t = this.tracks[this.active_track_idx];
      if (this.recording || this.overdubbing) {
        t.add_touch_point(np, nw, mt === undefined ? this.master_t : mt, this.bpm);
        const sub = { "1/16": 16, "1/8": 8, "1/4": 4, "1 BAR": 1 }[this.quantize_mode];
        if (sub && t._raw_points.length) { const steps = sub * t.bars, p = t._raw_points[t._raw_points.length - 1]; p.t = mod(pyround(p.t * steps) / steps, 1); }
      }
    }
    update(dt) {
      if (this.playing && !this.freeze_active) this.master_t += dt;
      this.sparkles = this.sparkles.filter((sp) => { sp.x += sp.vx * dt; sp.y += sp.vy * dt; sp.life -= dt * 2.5; return sp.life > 0; });
      if (!this.freeze_active || !this.frame_rgb) this._composite_frame();
    }
    _composite_frame() {
      const solo = this.tracks.some((t) => t.soloed), n = this.num_leds, C = new Float32Array(n * 4);
      this.tracks.forEach((t, i) => {
        const b = t.render(this.master_t, this.bpm, n, solo);
        let sq = 0;
        for (let j = 0; j < n; j++) {
          const o = j * 4, a = b[o + 3];
          sq += b[o] * b[o] + b[o + 1] * b[o + 1] + b[o + 2] * b[o + 2];
          C[o] += b[o] * a; C[o + 1] += b[o + 1] * a; C[o + 2] += b[o + 2] * a; if (a > C[o + 3]) C[o + 3] = a;
        }
        this.faders[i].vu_level = Math.max(Math.min(1, Math.sqrt(sq / (n * 3)) * 1.8), this.faders[i].vu_level - 0.05);
      });
      let msq = 0;
      const rgb = new Uint8Array(n * 3);
      for (let j = 0; j < n; j++) for (let k = 0; k < 3; k++) {
        const v = clamp(C[j * 4 + k] * this.master_brightness, 0, 1); msq += v * v; rgb[j * 3 + k] = Math.trunc(v * 255);
      }
      this.fader_master.vu_level = Math.max(Math.min(1, Math.sqrt(msq / (n * 3)) * 1.5), this.fader_master.vu_level - 0.05);
      const [g, amps, scale] = this.governor.govern_frame(rgb);
      this.frame_rgb = g; this.live_telemetry.amps = amps; this.live_telemetry.scale = scale;
    }
    render(s) { this._render_chassis(s); this._render_left_bank(s); this._render_right_bank(s); this._render_touchscreen(s); }
    _render_chassis(s) {
      s.fill(P.chassis_base);
      for (let y = 0; y < this.h; y += 4) draw.line(s, P.chassis_grain, [0, y], [this.w, y], 1);
      draw.rect(s, P.chassis_bevel_hi, new Rect(0, 0, this.w, this.h), 2); draw.rect(s, P.chassis_bevel_lo, new Rect(2, 2, this.w - 4, this.h - 4), 2);
      for (const [x, y] of [[18, 18], [this.w - 18, 18], [18, this.h - 18], [this.w - 18, this.h - 18], [this.left_bank_rect.right + 8, 18], [this.right_bank_rect.left - 8, 18], [this.left_bank_rect.right + 8, this.h - 18], [this.right_bank_rect.left - 8, this.h - 18]]) hexBolt(s, x, y, 7);
      s.blit(this.font_title.render("GESTURAL COCKPIT LOOPER // INTERFACE 04 // MK-IV PERFORMANCE CONSOLE", true, P.text_brass), [this.left_bank_rect.left + 8, 16]);
      const st = this.font_mono.render("POWER: " + this.live_telemetry.amps.toFixed(2) + "A / " + (this.governor.psu_ma / 1000).toFixed(2) + "A | 60 FPS | SPI0: 6.4MHz", true, P.text_mid);
      s.blit(st, [this.w - st.get_width() - 32, 16]);
    }
    _plate(s, r) {
      draw.rect(s, P.plate_recess, r, 0, 6); draw.rect(s, P.plate_bevel_lo, r, 2, 6); draw.rect(s, P.plate_bevel_hi, r.inflate(-2, -2), 1, 5);
      hexBolt(s, r.left + 12, r.top + 12, 5); hexBolt(s, r.right - 12, r.top + 12, 5); hexBolt(s, r.left + 12, r.bottom - 12, 5); hexBolt(s, r.right - 12, r.bottom - 12, 5);
    }
    _render_left_bank(s) {
      const r = this.left_bank_rect; this._plate(s, r);
      s.blit(this.font_title.render("ANALOG MACROS & INPUT", true, P.text_bright), [r.left + 24, r.top + 18]);
      for (const k of this.knobs) k.draw(s, this.font_knob_lbl, this.font_knob_val);
      for (const b of this.left_buttons) b.draw(s, this.font_btn);
    }
    _render_right_bank(s) {
      const r = this.right_bank_rect; this._plate(s, r);
      s.blit(this.font_title.render("CHANNEL STRIPS & MASTER BUS", true, P.text_bright), [r.left + 24, r.top + 18]);
      for (const f of this.faders) f.draw(s, this.font_knob_lbl, this.font_db);
      for (const b of this.right_buttons) b.draw(s, this.font_btn);
    }
    _render_touchscreen(s) {
      const v = this.screen_viewport;
      draw.rect(s, P.screen_bezel_outer, v.inflate(8, 8), 0, 8); draw.rect(s, P.screen_bezel_inner, v.inflate(2, 2), 0, 6); draw.rect(s, P.screen_glass_bg, v, 0, 4);
      const rh = Math.trunc(v.height * 0.35), rs = new PG.Surface([v.width, rh], true);
      draw.polygon(rs, [255, 255, 255, 6], [[0, 0], [v.width, 0], [v.width, Math.trunc(rh * 0.5)], [0, rh]]);
      s.blit(rs, [v.left, v.top]);
      this._render_hud(s); this._render_ribbons(s); this._render_diode_strip(s);
      for (const b of this.transport_buttons) b.draw(s, this.font_btn);
    }
    _render_hud(s) {
      const h = this.hud_rect;
      draw.rect(s, [14, 18, 24], h, 0, 4); draw.rect(s, P.screen_grid_line, h, 1, 4);
      const tb = this.master_t / (60 / Math.max(20, this.bpm));
      const clk = "BAR " + p2(Math.floor(tb / 4) + 1) + "." + (Math.trunc(mod(tb, 4)) + 1) + "." + Math.trunc(mod(tb, 1) * 10) + " | TIME " + p2(Math.floor(this.master_t / 60)) + ":" + p2(Math.trunc(mod(this.master_t, 60))) + "." + p2(Math.trunc(mod(this.master_t, 1) * 100)) + " | BPM " + this.bpm.toFixed(1);
      s.blit(this.font_hud.render(clk, true, P.trk2_cyan), [h.left + 16, h.centery - 6]);
      const t = this.tracks[this.active_track_idx], sc = this.recording ? P.rec_active : this.overdubbing ? P.dub_active : P.trk1_emerald;
      const lbl = "TRK " + t.track_id + ": " + t.name.toUpperCase() + " [" + t.state + "]";
      s.blit(this.font_hud.render(lbl, true, sc), [h.centerx - lbl.length * 3, h.centery - 6]);
      const ps = this.font_hud.render("CURRENT: " + this.live_telemetry.amps.toFixed(2) + "A / 7.50A | GOV: " + Math.trunc(this.live_telemetry.scale * 100) + "%", true, P.text_bright);
      s.blit(ps, [h.right - ps.get_width() - 16, h.centery - 6]);
    }
    _render_ribbons(s) {
      const R = this.ribbon_rect;
      s.set_clip(R);
      draw.rect(s, [10, 13, 18], R, 0, 4); draw.rect(s, P.screen_grid_line, R, 1, 4);
      const lh = R.height / 4;
      for (let i = 0; i < 4; i++) {
        const ly = R.top + i * lh;
        draw.line(s, [18, 23, 30], [R.left, Math.trunc(ly)], [R.right, Math.trunc(ly)], 1);
        const t = this.tracks[i], c = t.default_color, rgb = [Math.trunc(c[0] * 255), Math.trunc(c[1] * 255), Math.trunc(c[2] * 255)];
        s.blit(this.font_mono.render("CH " + t.track_id + " // " + t.name + " (" + t.bars + " BARS)", true, rgb), [R.left + 12, Math.trunc(ly + 6)]);
        this._draw_track_ribbon(s, t, Math.trunc(ly), Math.trunc(lh));
      }
      for (const sp of this.sparkles) draw.circle(s, sp.color, [Math.trunc(sp.x), Math.trunc(sp.y)], 3);
      s.set_clip(null);
    }
    _draw_track_ribbon(s, t, top, lh) {
      if (!t.spline.points.length) return;
      const c = t.default_color, rgb = [Math.trunc(c[0] * 255), Math.trunc(c[1] * 255), Math.trunc(c[2] * 255)], cy = top + lh * 0.58, R = this.ribbon_rect;
      const pts = [];
      for (let k = 0; k < 160; k++) { const tn = k / 159, [pos, w] = t.spline.evaluate(tn); pts.push([R.left + pos * R.width, cy + Math.sin(tn * 2 * Math.PI) * (lh * 0.22), w]); }
      for (let k = 0; k < pts.length - 1; k++) draw.line(s, rgb, [pts[k][0], pts[k][1]], [pts[k + 1][0], pts[k + 1][1]], Math.max(2, Math.trunc(pts[k][2] * lh * 1.5)));
      const dur = t.loop_duration_s(this.bpm), ct = mod((this.master_t * t.speed + t.phase_shift * dur) / dur, 1);
      const [pos] = t.spline.evaluate(ct), hx = Math.trunc(R.left + pos * R.width), hc = t.state === "PLAYING" ? P.trk2_cyan : P.rec_active;
      draw.line(s, hc, [hx, top + 2], [hx, top + lh - 2], 2);
      draw.circle(s, [255, 255, 255], [hx, Math.trunc(cy)], 5); draw.circle(s, hc, [hx, Math.trunc(cy)], 3);
    }
    _render_diode_strip(s) {
      const D = this.diode_rect;
      draw.rect(s, [10, 11, 14], D, 0, 4); draw.rect(s, [4, 5, 7], D, 1, 4);
      if (!this.frame_rgb) return;
      const nd = Math.min(this.num_leds, 160), sx = (D.width - 16) / nd, cy = D.centery, F = this.frame_rgb;
      for (let i = 0; i < nd; i++) {
        const si = Math.min(this.num_leds - 1, Math.trunc(i * (this.num_leds / nd)));
        const r = F[si * 3], g = F[si * 3 + 1], b = F[si * 3 + 2], dx = Math.trunc(D.left + 8 + i * sx);
        draw.rect(s, [18, 19, 22], new Rect(dx - 4, cy - 6, 8, 12), 0, 2); draw.circle(s, [30, 32, 36], [dx, cy], 5);
        if (r > 5 || g > 5 || b > 5) {
          const mx = Math.max(r, g, b);
          if (mx > 100) draw.circle(s, [Math.floor(r / 3), Math.floor(g / 3), Math.floor(b / 3)], [dx, cy], mx > 180 ? 7 : 6);
          draw.circle(s, [r, g, b], [dx, cy], 4);
          if (mx > 200) draw.circle(s, [255, 255, 250], [dx, cy], 1);
        }
      }
    }
  }
  G.CockpitLooperConsole = CockpitLooperConsole;
})();
