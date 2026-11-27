/* programs/gestural/ui/performance_mixer.py, ported (Interface 3, the Mixer). */
(function () {
  "use strict";
  const G = window.GEST, T = G.T;
  const { Rect, draw } = PG;
  const clamp = G.clamp;
  const P = {
    bg_dark: [12, 14, 18], panel_bg: [20, 24, 32], panel_alt: [26, 31, 42], panel_border: [42, 50, 68], well_bg: [10, 12, 16], well_border: [28, 34, 46], header_bg: [16, 19, 26],
    text_bright: [245, 248, 255], text_normal: [195, 205, 225], text_muted: [125, 140, 165], text_dim: [75, 88, 110], text_black: [10, 12, 16],
    ch1: [0, 235, 255], ch2: [255, 30, 160], ch3: [255, 175, 0], ch4: [0, 255, 145], bus_a: [0, 220, 255], bus_b: [255, 140, 30], bus_thru: [180, 195, 215],
    fx_strobe: [245, 250, 255], fx_glitch: [225, 40, 255], fx_reverse: [255, 130, 0], fx_freeze: [0, 215, 255],
    fader_cap: [70, 78, 94], fader_cap_hi: [110, 122, 146], fader_cap_lo: [40, 46, 58], knob_body: [34, 40, 52], knob_indicator: [255, 255, 255],
    active_led: [0, 255, 140], danger_red: [255, 45, 45], warn_amber: [255, 180, 20],
  };
  const BLEND_MODES = ["ADD", "SCR", "MPY", "CDG"];
  const BLEND_MODE_MAP = { ADD: "ADD", SCR: "SCREEN", MPY: "MULTIPLY", CDG: "COLOR_DODGE" };
  const BLEND_REVERSE_MAP = { ADD: "ADD", SCREEN: "SCR", MULTIPLY: "MPY", COLOR_DODGE: "CDG" };
  const CROSSFADE_CURVES = ["CONST_PWR", "LINEAR", "CUT", "EXP"];
  const CURVE_LABELS = { CONST_PWR: "CONST PWR", LINEAR: "LINEAR", CUT: "FAST CUT", EXP: "EXP" };
  const get_font = (size, bold, mono) => T.get_font(mono ? "mono" : "chakra", size, !!(bold || mono));
  function panel(s, r, bg, border, radius, bw) {
    radius = radius === undefined ? 6 : radius; bw = bw === undefined ? 1 : bw;
    draw.rect(s, bg, r, 0, radius); if (border && bw > 0) draw.rect(s, border, r, bw, radius);
  }
  const gains = (pos, curve) => G.calculate_crossfader_gains(pos, curve);
  // blend_buffers on Float32Array rgb (n*3), returns a new or the same array
  function blend_buffers(base, layer, alpha, mode) {
    if (alpha <= 0.001) return base;
    const out = new Float32Array(base.length);
    for (let i = 0; i < base.length; i++) {
      const b = base[i], l = layer[i] * alpha;
      let v;
      if (mode === "SCREEN") v = 1 - (1 - b) * (1 - l);
      else if (mode === "MULTIPLY") v = b * (1 - alpha + l);
      else if (mode === "COLOR_DODGE") v = clamp(b / Math.max(0.001, 1 - l), 0, 1);
      else v = clamp(b + l, 0, 1);
      out[i] = v;
    }
    return out;
  }

  class MotorizedFader {
    constructor(rect, accent, value, label, on_change) {
      this.rect = new Rect(rect); this.accent_color = accent; this.value = clamp(value, 0, 1); this.target_value = this.value;
      this.motor_active = false; this.motor_speed = 3.2; this.is_dragging = false; this.label = label; this.on_change = on_change;
      this.travel_px = this.rect.height - 48;
      this.slot_rect = new Rect(this.rect.centerx - 3, this.rect.top + 24, 6, this.travel_px);
      this.cap_w = 64; this.cap_h = 32;
      this.ticks = [[1, "+6"], [0.75, " 0"], [0.5, "-6"], [0.35, "-12"], [0.2, "-24"], [0, "-inf"]];
    }
    _hit_rect() { return this.rect.inflate(16, 20); }
    _y_for_value(v) { return Math.trunc(this.slot_rect.bottom - v * this.travel_px); }
    _value_for_y(y) { return (this.slot_rect.bottom - clamp(y, this.slot_rect.top, this.slot_rect.bottom)) / this.travel_px; }
    set_target(t) { this.target_value = clamp(t, 0, 1); if (Math.abs(this.target_value - this.value) > 0.002) this.motor_active = true; }
    update(dt) {
      if (this.is_dragging) { this.target_value = this.value; this.motor_active = false; return; }
      if (this.motor_active) {
        const d = this.target_value - this.value, m = this.motor_speed * dt;
        if (Math.abs(d) <= m) { this.value = this.target_value; this.motor_active = false; } else this.value += Math.sign(d) * m;
        if (this.on_change) this.on_change(this.value);
      }
    }
    handle_event(e) {
      if (e.type === PG.MOUSEBUTTONDOWN && e.button === 1) {
        if (this._hit_rect().collidepoint(e.pos)) {
          this.is_dragging = true; this.motor_active = false;
          const nv = this._value_for_y(e.pos[1]);
          if (Math.abs(nv - this.value) > 0.001) { this.value = nv; this.target_value = nv; if (this.on_change) this.on_change(nv); }
          return true;
        }
      } else if (e.type === PG.MOUSEBUTTONUP && e.button === 1) { if (this.is_dragging) { this.is_dragging = false; return true; } }
      else if (e.type === PG.MOUSEMOTION && this.is_dragging) {
        const nv = this._value_for_y(e.pos[1]);
        if (Math.abs(nv - this.value) > 0.001) { this.value = nv; this.target_value = nv; if (this.on_change) this.on_change(nv); }
        return true;
      }
      return false;
    }
    draw(s) {
      const f = get_font(11, false, true), sr = this.slot_rect;
      for (const [fr, lb] of this.ticks) {
        const y = this._y_for_value(fr);
        draw.line(s, [55, 65, 85], [sr.left - 18, y], [sr.left - 8, y], 1); draw.line(s, [55, 65, 85], [sr.right + 8, y], [sr.right + 18, y], 1);
        s.blit(f.render(lb, true, P.text_dim), [sr.right + 22, y - 6]);
      }
      draw.rect(s, [8, 10, 14], sr, 0, 3); draw.rect(s, [30, 36, 48], sr, 1, 3);
      const cy = this._y_for_value(this.value), lh = sr.bottom - cy;
      if (lh > 0) draw.rect(s, this.accent_color, new Rect(sr.left + 1, cy, sr.width - 2, lh));
      const cr = new Rect(this.rect.centerx - Math.floor(this.cap_w / 2), cy - Math.floor(this.cap_h / 2), this.cap_w, this.cap_h);
      const sh = cr.copy(); sh.y += 3; draw.rect(s, [4, 5, 8], sh, 0, 4);
      draw.rect(s, P.fader_cap, cr, 0, 4); draw.rect(s, P.fader_cap_hi, cr, 1, 4);
      for (const ox of [-12, -6, 0, 6, 12]) draw.line(s, [45, 52, 66], [cr.centerx + ox, cr.top + 6], [cr.centerx + ox, cr.bottom - 6], 1);
      draw.line(s, this.accent_color, [cr.left + 4, cr.centery], [cr.right - 4, cr.centery], 2);
      if (this.motor_active) s.blit(get_font(9, true).render("MOTO", true, P.active_led), [cr.right - 28, cr.top + 2]);
    }
  }

  class VUMeter {
    constructor(rect, segments) { this.rect = new Rect(rect); this.segments = segments || 28; this.current_level = 0; this.peak_level = 0; this.peak_decay_timer = 0; this.fall_speed = 1.4; }
    set_level(l) { this.current_level = clamp(l, 0, 1); if (this.current_level >= this.peak_level) { this.peak_level = this.current_level; this.peak_decay_timer = 0.45; } }
    update(dt) {
      if (this.peak_decay_timer > 0) { const ex = dt - this.peak_decay_timer; this.peak_decay_timer = Math.max(0, this.peak_decay_timer - dt); if (ex > 0) this.peak_level = Math.max(0, this.peak_level - this.fall_speed * ex); }
      else this.peak_level = Math.max(0, this.peak_level - this.fall_speed * dt);
    }
    draw(s) {
      draw.rect(s, [10, 12, 16], this.rect, 0, 3); draw.rect(s, [32, 38, 50], this.rect, 1, 3);
      const sh = (this.rect.height - 6) / this.segments, sw = this.rect.width - 6, x = this.rect.left + 3;
      const lit = Math.trunc(this.current_level * this.segments), pk = Math.trunc(this.peak_level * this.segments);
      for (let i = 0; i < this.segments; i++) {
        const y = Math.trunc(this.rect.bottom - 4 - (i + 1) * sh), fr = i / this.segments;
        let on, off;
        if (fr < 0.65) { on = [0, 230, 120]; off = [12, 40, 25]; } else if (fr < 0.85) { on = [255, 195, 25]; off = [48, 38, 10]; }
        else if (fr < 0.94) { on = [255, 130, 20]; off = [52, 28, 8]; } else { on = [255, 45, 45]; off = [55, 15, 15]; }
        draw.rect(s, (i < lit || i === pk) ? on : off, new Rect(x, y, sw, Math.max(2, Math.trunc(sh - 2))), 0, 1);
      }
    }
  }

  class GainKnob {
    constructor(rect, accent, value) { this.rect = new Rect(rect); this.accent_color = accent; this.value = clamp(value, 0, 2); this.is_dragging = false; this._last_y = 0; }
    handle_event(e) {
      if (e.type === PG.MOUSEBUTTONDOWN && e.button === 1) { if (this.rect.inflate(12, 12).collidepoint(e.pos)) { this.is_dragging = true; this._last_y = e.pos[1]; return true; } }
      else if (e.type === PG.MOUSEBUTTONUP && e.button === 1) { if (this.is_dragging) { this.is_dragging = false; return true; } }
      else if (e.type === PG.MOUSEMOTION && this.is_dragging) {
        const dy = this._last_y - e.pos[1]; this._last_y = e.pos[1];
        let nv = clamp(this.value + dy * 0.015, 0, 2);
        if (Math.abs(nv - 1) < 0.03) nv = 1;
        this.value = nv; return true;
      }
      return false;
    }
    draw(s) {
      const cx = this.rect.centerx, cy = this.rect.top + 28, radius = 18;
      const sa = 135 * Math.PI / 180, ea = 405 * Math.PI / 180, vf = this.value / 2;
      draw.circle(s, [28, 34, 46], [cx, cy], radius + 4, 2);
      for (let i = 0; i < 24; i++) {
        const fs = i / 24;
        if (fs <= vf) { const a = sa + fs * (ea - sa); draw.circle(s, this.accent_color, [Math.trunc(cx - Math.cos(a) * (radius + 4)), Math.trunc(cy - Math.sin(a) * (radius + 4))], 2); }
      }
      draw.circle(s, P.knob_body, [cx, cy], radius); draw.circle(s, [60, 70, 90], [cx, cy], radius, 1);
      const pa = -Math.PI * 0.5 + (vf - 0.5) * (Math.PI * 1.5);
      draw.line(s, P.text_bright, [cx, cy], [Math.trunc(cx + Math.cos(pa) * (radius - 4)), Math.trunc(cy + Math.sin(pa) * (radius - 4))], 2);
      draw.circle(s, this.accent_color, [cx, cy], 3);
      const db = (this.value - 1) * 12, str = Math.abs(db) > 0.05 ? (db >= 0 ? "+" : "") + db.toFixed(1) + "dB" : "0.0dB";
      const t = get_font(11, false, true).render(str, true, P.text_normal);
      s.blit(t, [cx - Math.floor(t.get_width() / 2), cy + radius + 8]);
    }
  }

  class BlendModeSelector {
    constructor(rect, accent, mode, on_change) {
      this.rect = new Rect(rect); this.accent_color = accent; this.active_mode = mode; this.on_change = on_change;
      const bw = Math.floor((this.rect.width - 9) / 4);
      this.btn_rects = BLEND_MODES.map((m, i) => [m, new Rect(this.rect.left + i * (bw + 3), this.rect.top, bw, this.rect.height)]);
    }
    handle_event(e) {
      if (e.type === PG.MOUSEBUTTONDOWN && e.button === 1) for (const [m, r] of this.btn_rects) if (r.collidepoint(e.pos)) { if (m !== this.active_mode) { this.active_mode = m; if (this.on_change) this.on_change(m); } return true; }
      return false;
    }
    draw(s) {
      const f = get_font(11, true);
      for (const [m, r] of this.btn_rects) {
        let tc;
        if (m === this.active_mode) { draw.rect(s, this.accent_color, r, 0, 4); tc = P.text_black; }
        else { draw.rect(s, [22, 26, 36], r, 0, 4); draw.rect(s, [40, 48, 64], r, 1, 4); tc = P.text_muted; }
        const t = f.render(m, true, tc); s.blit(t, [r.centerx - Math.floor(t.get_width() / 2), r.centery - Math.floor(t.get_height() / 2)]);
      }
    }
  }

  class ChannelStrip {
    constructor(rect, id, name, accent, track) {
      this.rect = new Rect(rect); this.track_id = id; this.name = name; this.accent_color = accent; this.track = track;
      this.bus_assignment = id <= 2 ? "A" : "B"; this.muted = false; this.soloed = false;
      const top = this.rect.top;
      this.gain_knob = new GainKnob(new Rect(this.rect.left + 16, top + 52, this.rect.width - 32, 68), accent, 1);
      this.blend_sel = new BlendModeSelector(new Rect(this.rect.left + 12, top + 134, this.rect.width - 24, 26), accent, BLEND_REVERSE_MAP[track ? track.blend_mode : "ADD"] || "ADD", (m) => { if (this.track) this.track.blend_mode = BLEND_MODE_MAP[m] || "ADD"; });
      const by = top + 172;
      this.btn_bus_a = new Rect(this.rect.left + 12, by, 32, 26); this.btn_bus_thru = new Rect(this.rect.left + 47, by, 42, 26); this.btn_bus_b = new Rect(this.rect.left + 92, by, 32, 26);
      this.btn_mute = new Rect(this.rect.right - 84, by, 34, 26); this.btn_solo = new Rect(this.rect.right - 46, by, 34, 26);
      const ly = top + 210, lh = this.rect.bottom - ly - 14;
      this.vu_meter = new VUMeter(new Rect(this.rect.left + 14, ly, 24, lh - 24), 30);
      this.fader = new MotorizedFader(new Rect(this.rect.left + 46, ly, this.rect.width - 60, lh), accent, track ? track.level : 0.75, "CH" + id, (v) => { if (this.track) this.track.level = v; });
    }
    handle_event(e) {
      if (this.gain_knob.handle_event(e) || this.blend_sel.handle_event(e) || this.fader.handle_event(e)) return true;
      if (e.type === PG.MOUSEBUTTONDOWN && e.button === 1) {
        const p = e.pos;
        if (this.btn_bus_a.collidepoint(p)) { this.bus_assignment = "A"; return true; }
        if (this.btn_bus_thru.collidepoint(p)) { this.bus_assignment = "THRU"; return true; }
        if (this.btn_bus_b.collidepoint(p)) { this.bus_assignment = "B"; return true; }
        if (this.btn_mute.collidepoint(p)) { this.muted = !this.muted; if (this.track) this.track.muted = this.muted; return true; }
        if (this.btn_solo.collidepoint(p)) { this.soloed = !this.soloed; if (this.track) this.track.soloed = this.soloed; return true; }
      }
      return false;
    }
    update(dt, sig) { this.fader.update(dt); this.vu_meter.set_level(sig * this.gain_knob.value * this.fader.value); this.vu_meter.update(dt); }
    draw(s) {
      panel(s, this.rect, P.panel_bg, P.panel_border, 8);
      const hr = new Rect(this.rect.left + 10, this.rect.top + 10, this.rect.width - 20, 34);
      panel(s, hr, [14, 17, 24], P.well_border, 5);
      const pr = new Rect(hr.left + 6, hr.top + 6, 44, 22);
      draw.rect(s, this.accent_color, pr, 0, 4);
      const it = get_font(12, true).render("CH " + this.track_id, true, P.text_black);
      s.blit(it, [pr.centerx - Math.floor(it.get_width() / 2), pr.centery - Math.floor(it.get_height() / 2)]);
      s.blit(get_font(11, true).render(this.name.slice(0, 12), true, P.text_bright), [pr.right + 8, hr.top + 4]);
      const st = this.track ? this.track.state.slice(0, 4) : "READY";
      const sc = st === "PLAY" ? P.active_led : st === "REC" ? [255, 45, 45] : P.text_dim;
      s.blit(get_font(9, false, true).render(st, true, sc), [pr.right + 8, hr.top + 18]);
      this.gain_knob.draw(s); this.blend_sel.draw(s);
      const bf = get_font(10, true);
      for (const [id, r] of [["A", this.btn_bus_a], ["THRU", this.btn_bus_thru], ["B", this.btn_bus_b]]) {
        let bg, tc;
        if (this.bus_assignment === id) { bg = id === "A" ? P.bus_a : id === "B" ? P.bus_b : [160, 175, 195]; tc = P.text_black; } else { bg = [18, 22, 30]; tc = P.text_muted; }
        draw.rect(s, bg, r, 0, 3); draw.rect(s, [45, 55, 75], r, 1, 3);
        const bt = bf.render(id, true, tc); s.blit(bt, [r.centerx - Math.floor(bt.get_width() / 2), r.centery - Math.floor(bt.get_height() / 2)]);
      }
      draw.rect(s, this.muted ? P.danger_red : [24, 28, 38], this.btn_mute, 0, 3);
      draw.rect(s, this.muted ? [60, 40, 40] : [45, 55, 75], this.btn_mute, 1, 3);
      const mt = bf.render("M", true, this.muted ? P.text_bright : P.text_muted);
      s.blit(mt, [this.btn_mute.centerx - Math.floor(mt.get_width() / 2), this.btn_mute.centery - Math.floor(mt.get_height() / 2)]);
      draw.rect(s, this.soloed ? P.warn_amber : [24, 28, 38], this.btn_solo, 0, 3);
      draw.rect(s, this.soloed ? [70, 60, 30] : [45, 55, 75], this.btn_solo, 1, 3);
      const so = bf.render("S", true, this.soloed ? P.text_black : P.text_muted);
      s.blit(so, [this.btn_solo.centerx - Math.floor(so.get_width() / 2), this.btn_solo.centery - Math.floor(so.get_height() / 2)]);
      this.vu_meter.draw(s); this.fader.draw(s);
    }
  }

  class PunchInFXPad {
    constructor(rect, name, sub, accent, fx) { this.rect = new Rect(rect); this.name = name; this.subtext = sub; this.accent_color = accent; this.fx_id = fx; this.is_pressed = false; this.is_latched = false; this.remote_held = false; this.pulse_phase = 0; this._last_click_t = 0; }
    get is_active() { return this.is_pressed || this.is_latched || this.remote_held; }
    handle_event(e) {
      if (e.type === PG.MOUSEBUTTONDOWN && e.button === 1) {
        if (this.rect.collidepoint(e.pos)) { const now = PG.time.monotonic(); if (now - this._last_click_t < 0.32) this.is_latched = !this.is_latched; this._last_click_t = now; this.is_pressed = true; return true; }
      } else if (e.type === PG.MOUSEBUTTONUP && e.button === 1) { if (this.is_pressed) { this.is_pressed = false; return true; } }
      return false;
    }
    update(dt) { this.pulse_phase = this.is_active ? (this.pulse_phase + dt * 8) % (Math.PI * 2) : 0; }
    draw(s) {
      draw.rect(s, [14, 17, 24], this.rect, 0, 8); draw.rect(s, [36, 44, 60], this.rect, 1, 8);
      const by = this.rect.top + 4 + ((this.is_pressed || this.remote_held) ? 2 : 0);
      const pr = new Rect(this.rect.left + 4, by, this.rect.width - 8, this.rect.height - 8);
      let tc, sc;
      if (this.is_active) {
        const pm = 0.85 + 0.15 * Math.sin(this.pulse_phase);
        draw.rect(s, this.accent_color.map((c) => Math.trunc(c * pm)), pr, 0, 6); draw.rect(s, [255, 255, 255], pr, 2, 6);
        tc = P.text_black; sc = [30, 35, 45];
      } else { draw.rect(s, [24, 28, 38], pr, 0, 6); draw.rect(s, [45, 55, 75], pr, 1, 6); tc = P.text_bright; sc = P.text_muted; }
      draw.circle(s, this.is_active ? this.accent_color : [40, 50, 68], [pr.right - 12, pr.top + 12], 4);
      if (this.is_latched) draw.circle(s, [255, 255, 255], [pr.right - 12, pr.top + 12], 6, 1);
      this._draw_icon(s, pr.centerx, pr.top + 38, this.is_active);
      const t = get_font(13, true).render(this.name, true, tc); s.blit(t, [pr.centerx - Math.floor(t.get_width() / 2), pr.bottom - 46]);
      const u = get_font(10, false, true).render(this.subtext, true, sc); s.blit(u, [pr.centerx - Math.floor(u.get_width() / 2), pr.bottom - 24]);
    }
    _draw_icon(s, cx, cy, active) {
      const col = active ? [10, 12, 16] : this.accent_color;
      if (this.fx_id === "strobe") draw.polygon(s, col, [[cx + 2, cy - 14], [cx - 8, cy - 2], [cx, cy - 2], [cx - 3, cy + 14], [cx + 8, cy + 1], [cx + 1, cy + 1]]);
      else if (this.fx_id === "glitch") {
        for (const oy of [-8, -2, 4, 10]) { const w = ((oy % 4) + 4) % 4 === 0 ? 18 : 12, xo = oy > 0 ? 3 : -3; draw.rect(s, col, new Rect(cx - Math.floor(w / 2) + xo, cy + oy, w, 3), 0, 1); }
      } else if (this.fx_id === "reverse") {
        draw.polygon(s, col, [[cx - 2, cy - 8], [cx - 10, cy], [cx - 2, cy + 8]]); draw.polygon(s, col, [[cx + 8, cy - 8], [cx, cy], [cx + 8, cy + 8]]);
      } else if (this.fx_id === "freeze") {
        for (const d of [0, 60, 120]) { const r = d * Math.PI / 180, dx = Math.cos(r) * 11, dy = Math.sin(r) * 11; draw.line(s, col, [cx - dx, cy - dy], [cx + dx, cy + dy], 2); }
        draw.circle(s, col, [cx, cy], 3);
      }
    }
  }

  class MasterCrossfader {
    constructor(rect) {
      this.rect = new Rect(rect); this.position = 0.5; this.curve = "CONST_PWR"; this.is_dragging = false;
      const by = this.rect.top + 34, sx = this.rect.centerx - 170;
      this.curve_btn_rects = CROSSFADE_CURVES.map((c, i) => [c, new Rect(sx + i * 88, by, 82, 24)]);
      const sw = this.rect.width - 180;
      this.slot_rect = new Rect(this.rect.centerx - Math.floor(sw / 2), this.rect.bottom - 46, sw, 8);
      this.cap_w = 46; this.cap_h = 42;
    }
    get_gains() { return gains(this.position, this.curve); }
    _x_for_pos(p) { return Math.trunc(this.slot_rect.left + p * this.slot_rect.width); }
    _pos_for_x(x) { return (clamp(x, this.slot_rect.left, this.slot_rect.right) - this.slot_rect.left) / this.slot_rect.width; }
    handle_event(e) {
      if (e.type === PG.MOUSEBUTTONDOWN && e.button === 1) {
        for (const [c, r] of this.curve_btn_rects) if (r.collidepoint(e.pos)) { this.curve = c; return true; }
        if (this.slot_rect.inflate(20, 48).collidepoint(e.pos)) { this.is_dragging = true; let p = this._pos_for_x(e.pos[0]); if (Math.abs(p - 0.5) < 0.03) p = 0.5; this.position = p; return true; }
      } else if (e.type === PG.MOUSEBUTTONUP && e.button === 1) { if (this.is_dragging) { this.is_dragging = false; return true; } }
      else if (e.type === PG.MOUSEMOTION && this.is_dragging) { let p = this._pos_for_x(e.pos[0]); if (Math.abs(p - 0.5) < 0.03) p = 0.5; this.position = p; return true; }
      return false;
    }
    draw(s) {
      panel(s, this.rect, P.panel_bg, P.panel_border, 8);
      const t = get_font(12, true).render("MASTER A/B CROSSFADER", true, P.text_bright);
      s.blit(t, [this.rect.centerx - Math.floor(t.get_width() / 2), this.rect.top + 10]);
      const cf = get_font(10, true);
      for (const [c, r] of this.curve_btn_rects) {
        let tc;
        if (c === this.curve) { draw.rect(s, P.bus_thru, r, 0, 3); tc = P.text_black; } else { draw.rect(s, [22, 26, 36], r, 0, 3); draw.rect(s, [45, 55, 75], r, 1, 3); tc = P.text_muted; }
        const x = cf.render(CURVE_LABELS[c], true, tc); s.blit(x, [r.centerx - Math.floor(x.get_width() / 2), r.centery - Math.floor(x.get_height() / 2)]);
      }
      const pr = new Rect(this.rect.left + 24, this.rect.top + 30, 48, 28);
      draw.rect(s, [10, 12, 16], pr, 0, 3); draw.rect(s, [36, 44, 60], pr, 1, 3);
      const pa = [], pb = [];
      for (let k = 0; k < 20; k++) {
        const f = k / 19, [ga, gb] = gains(f, this.curve), px = pr.left + 3 + Math.trunc(f * (pr.width - 6));
        pa.push([px, pr.bottom - 3 - Math.trunc(ga * (pr.height - 6))]); pb.push([px, pr.bottom - 3 - Math.trunc(gb * (pr.height - 6))]);
      }
      draw.lines(s, P.bus_a, false, pa, 1); draw.lines(s, P.bus_b, false, pb, 1);
      const [ga, gb] = this.get_gains(), bf = get_font(14, true), mf = get_font(10, false, true), sr = this.slot_rect;
      s.blit(bf.render("BUS A", true, P.bus_a), [sr.left - 72, sr.centery - 18]);
      s.blit(mf.render(Math.trunc(ga * 100) + "%", true, P.text_muted), [sr.left - 72, sr.centery + 2]);
      s.blit(bf.render("BUS B", true, P.bus_b), [sr.right + 20, sr.centery - 18]);
      s.blit(mf.render(Math.trunc(gb * 100) + "%", true, P.text_muted), [sr.right + 20, sr.centery + 2]);
      draw.rect(s, [8, 10, 14], sr, 0, 4); draw.rect(s, [36, 44, 60], sr, 1, 4);
      draw.line(s, [70, 85, 115], [sr.centerx, sr.top - 6], [sr.centerx, sr.bottom + 6], 2);
      const cx = this._x_for_pos(this.position), cr = new Rect(cx - Math.floor(this.cap_w / 2), sr.centery - Math.floor(this.cap_h / 2), this.cap_w, this.cap_h);
      const sh = cr.copy(); sh.y += 2; draw.rect(s, [4, 5, 8], sh, 0, 4);
      draw.rect(s, P.fader_cap, cr, 0, 4); draw.rect(s, P.fader_cap_hi, cr, 1, 4);
      draw.line(s, [255, 255, 255], [cr.centerx, cr.top + 4], [cr.centerx, cr.bottom - 4], 2);
    }
  }

  class MasterOutputVisualizer {
    constructor(rect, n) { this.rect = new Rect(rect); this.led_count = n; this.current_frame = new Float32Array(n * 3); this.fps = 60; this.amps = 0; this.scale = 1; this.headroom_pct = 75; }
    set_frame(f, fps, amps, scale) {
      const n = f.length / 3;
      if (n !== this.led_count) { const cf = new Float32Array(this.led_count * 3); for (let i = 0; i < this.led_count; i++) { const j = Math.trunc(i * (n - 1) / Math.max(1, this.led_count - 1)); for (let k = 0; k < 3; k++) cf[i * 3 + k] = f[j * 3 + k]; } this.current_frame = cf; }
      else this.current_frame = f;
      this.fps = fps; this.amps = amps; this.scale = scale;
      const mb = 7500 * 0.94 / 1000;
      this.headroom_pct = Math.max(0, Math.trunc((1 - amps / Math.max(0.1, mb)) * 100));
    }
    draw(s) {
      panel(s, this.rect, P.panel_bg, P.panel_border, 8);
      s.blit(get_font(12, true).render("MASTER OUTPUT VISUALIZER", true, P.text_bright), [this.rect.left + 16, this.rect.top + 10]);
      const fm = get_font(10, false, true);
      const chips = ["FPS: " + this.fps.toFixed(1), "PSU: " + this.amps.toFixed(2) + "A", "SCALE: " + Math.trunc(this.scale * 100) + "%", "HEADROOM: " + this.headroom_pct + "%"];
      let cx = this.rect.right - 16;
      for (const c of chips.slice().reverse()) {
        const cs = fm.render(c, true, P.text_normal); cx -= cs.get_width() + 14;
        const cr = new Rect(cx, this.rect.top + 8, cs.get_width() + 10, 20);
        draw.rect(s, [14, 18, 24], cr, 0, 3); draw.rect(s, [36, 44, 60], cr, 1, 3); s.blit(cs, [cr.left + 5, cr.top + 3]);
      }
      const sr = new Rect(this.rect.left + 16, this.rect.top + 36, this.rect.width - 32, 34), sh = 34;
      draw.rect(s, [6, 8, 12], sr, 0, 6); draw.rect(s, [32, 38, 52], sr, 1, 6);
      const F = this.current_frame, n = this.led_count, pw = sr.width / n;
      for (let i = 0; i < n; i++) {
        const r = F[i * 3], g = F[i * 3 + 1], b = F[i * 3 + 2];
        if (r <= 0.001 && g <= 0.001 && b <= 0.001) continue;
        const cr = Math.trunc(clamp(r * 255, 0, 255)), cg = Math.trunc(clamp(g * 255, 0, 255)), cb = Math.trunc(clamp(b * 255, 0, 255));
        const x = sr.left + Math.trunc(i * pw), w = Math.max(1, Math.trunc(pw + 1));
        draw.rect(s, [cr, cg, cb], new Rect(x, sr.top + 8, w, sh - 16));
        if (r > 0.4 || g > 0.4 || b > 0.4) draw.rect(s, [Math.floor(cr / 3), Math.floor(cg / 3), Math.floor(cb / 3)], new Rect(x, sr.top + 2, w, sh - 4));
      }
      const sy = sr.bottom + 8, sch = this.rect.bottom - sy - 12, sc = new Rect(this.rect.left + 16, sy, this.rect.width - 32, sch);
      draw.rect(s, [8, 10, 14], sc, 0, 4); draw.rect(s, [28, 34, 46], sc, 1, 4);
      draw.line(s, [22, 28, 38], [sc.left, sc.centery], [sc.right, sc.centery], 1);
      const pts = [], step = Math.max(1, Math.floor(n / Math.floor(sc.width / 2)));
      for (let i = 0; i < n; i += step) { const it = (F[i * 3] + F[i * 3 + 1] + F[i * 3 + 2]) / 3; pts.push([sc.left + Math.trunc(i / n * sc.width), Math.trunc(sc.bottom - 4 - it * (sch - 8))]); }
      if (pts.length > 1) draw.lines(s, P.ch1, false, pts, 2);
    }
  }

  class PerformanceMixer {
    constructor(n, tracks, w, h) {
      this.screen_w = w; this.screen_h = h; this.led_count = n; this.tracks = tracks;
      this.bpm = 120; this.master_t = 0; this.clock_running = true;
      this.master_buffer = new Float32Array(n * 3); this.governor = null;
      const sw = 252, m = 16, gap = 8;
      const c1 = new Rect(m, 56, sw, 624), c2 = new Rect(m + sw + gap, 56, sw, 624), c3 = new Rect(1392, 56, sw, 624), c4 = new Rect(1392 + sw + gap, 56, sw, 624);
      this.strip1 = new ChannelStrip(c1, 1, "LEAD PULSE", P.ch1, tracks[0]); this.strip2 = new ChannelStrip(c2, 2, "BASS SWEEP", P.ch2, tracks[1]);
      this.strip3 = new ChannelStrip(c3, 3, "NEON SHIMMER", P.ch3, tracks[2]); this.strip4 = new ChannelStrip(c4, 4, "GLITCH DRUM", P.ch4, tracks[3]);
      this.channel_strips = [this.strip1, this.strip2, this.strip3, this.strip4];
      const cx = c2.right + gap, cw = c3.left - cx - gap;
      this.visualizer = new MasterOutputVisualizer(new Rect(cx, 56, cw, 204), n);
      const fy = 268, fh = 138, pg = 12, pw = Math.floor((cw - pg * 3) / 4);
      this.pad_strobe = new PunchInFXPad(new Rect(cx, fy, pw, fh), "STROBE PUNCH", "30Hz HYPER FLASH", P.fx_strobe, "strobe");
      this.pad_glitch = new PunchInFXPad(new Rect(cx + (pw + pg), fy, pw, fh), "GLITCH STUTTER", "1/16 BEAT REPEAT", P.fx_glitch, "glitch");
      this.pad_reverse = new PunchInFXPad(new Rect(cx + 2 * (pw + pg), fy, pw, fh), "REVERSE ALL", "INVERT DIR", P.fx_reverse, "reverse");
      this.pad_freeze = new PunchInFXPad(new Rect(cx + 3 * (pw + pg), fy, pw, fh), "FREEZE LOOP", "INFINITE ECHO", P.fx_freeze, "freeze");
      this.fx_pads = [this.pad_strobe, this.pad_glitch, this.pad_reverse, this.pad_freeze];
      this.crossfader = new MasterCrossfader(new Rect(cx, 414, cw, 266));
      this.btn_recall_0db = new Rect(777, 18, 140, 30); this.btn_blackout = new Rect(941, 18, 100, 30); this.blackout_active = false;
    }
    handle_event(e) {
      if (e.type === PG.MOUSEBUTTONDOWN && e.button === 1) {
        if (this.btn_recall_0db.collidepoint(e.pos)) { this.motorized_snap_all(0.75); return true; }
        if (this.btn_blackout.collidepoint(e.pos)) { this.blackout_active = !this.blackout_active; return true; }
      }
      for (const p of this.fx_pads) if (p.handle_event(e)) return true;
      if (this.crossfader.handle_event(e)) return true;
      for (const s of this.channel_strips) if (s.handle_event(e)) return true;
      return false;
    }
    sync_from_tracks() {
      for (const s of this.channel_strips) {
        const t = s.track; if (!t) continue;
        s.muted = !!t.muted; s.soloed = !!t.soloed;
        const lv = clamp(t.level, 0, 1); s.fader.value = s.fader.target_value = lv; s.fader.motor_active = false;
        s.blend_sel.active_mode = BLEND_REVERSE_MAP[t.blend_mode] || "ADD";
      }
    }
    motorized_snap_all(v) { for (const s of this.channel_strips) s.fader.set_target(v); }
    update(dt) {
      let eff_t;
      if (this.pad_glitch.is_active) { const sd = (60 / this.bpm) * 0.25; eff_t = Math.floor(this.master_t / sd) * sd; } else eff_t = this.master_t;
      if (this.clock_running) this.master_t += dt;
      const sm = this.pad_reverse.is_active ? -1 : 1, fd = this.pad_freeze.is_active ? 0.999 : null;
      for (const p of this.fx_pads) p.update(dt);
      const solo = this.channel_strips.some((s) => s.soloed), n = this.led_count;
      let A = new Float32Array(n * 3), B = new Float32Array(n * 3), TH = new Float32Array(n * 3);
      for (const strip of this.channel_strips) {
        const t = strip.track, os = t.speed, od = t.decay_tail;
        t.speed = os * sm; if (fd !== null) t.decay_tail = fd;
        const buf = t.render(eff_t, this.bpm, n, solo);
        t.speed = os; t.decay_tail = od;
        const gain = strip.gain_knob.value, rgb = new Float32Array(n * 3);
        let amax = 0, sq = 0;
        for (let i = 0; i < n; i++) {
          for (let k = 0; k < 3; k++) { const v = buf[i * 4 + k] * gain; rgb[i * 3 + k] = v; sq += v * v; }
          if (buf[i * 4 + 3] > amax) amax = buf[i * 4 + 3];
        }
        const alpha = amax * strip.fader.value, mode = BLEND_MODE_MAP[strip.blend_sel.active_mode] || "ADD";
        if (strip.bus_assignment === "A") A = blend_buffers(A, rgb, alpha, mode);
        else if (strip.bus_assignment === "B") B = blend_buffers(B, rgb, alpha, mode);
        else TH = blend_buffers(TH, rgb, alpha, mode);
        strip.update(dt, Math.sqrt(sq / (n * 3)) * 2.5);
      }
      const [ga, gb] = this.crossfader.get_gains();
      let fin = new Float32Array(n * 3);
      for (let i = 0; i < fin.length; i++) fin[i] = clamp(A[i] * ga + B[i] * gb + TH[i], 0, 1);
      if (this.pad_strobe.is_active && Math.trunc(PG.time.monotonic() * 28) % 2 === 0) fin.fill(1);
      if (this.blackout_active) fin.fill(0);
      let amps = 0, scale = 1;
      if (this.governor) {
        const [g, a, sc] = this.governor.govern_frame(fin, 3); amps = a; scale = sc;
        this.master_buffer = new Float32Array(g.length); for (let i = 0; i < g.length; i++) this.master_buffer[i] = g[i] / 255;
      } else this.master_buffer = fin;
      this.visualizer.set_frame(this.master_buffer, 1 / Math.max(0.001, dt), amps, scale);
    }
    draw(s) {
      s.fill(P.bg_dark);
      const hr = new Rect(0, 0, 1920, 52);
      draw.rect(s, P.header_bg, hr); draw.line(s, P.panel_border, [0, 52], [1920, 52], 1);
      s.blit(get_font(15, true).render("INTERFACE 3 : 4 TRACK PERFORMANCE MIXER", true, P.text_bright), [20, 16]);
      s.blit(get_font(10, false, true).render("GESTURAL LED CONSOLE", true, P.ch1), [20, 34]);
      draw.rect(s, [28, 34, 46], this.btn_recall_0db, 0, 4); draw.rect(s, [55, 68, 92], this.btn_recall_0db, 1, 4);
      const st = get_font(11, true).render("MOTOR SNAP 0dB", true, P.text_bright);
      s.blit(st, [this.btn_recall_0db.centerx - Math.floor(st.get_width() / 2), this.btn_recall_0db.centery - Math.floor(st.get_height() / 2)]);
      draw.rect(s, this.blackout_active ? P.danger_red : [28, 34, 46], this.btn_blackout, 0, 4); draw.rect(s, [75, 40, 40], this.btn_blackout, 1, 4);
      const bt = get_font(11, true).render("BLACKOUT", true, this.blackout_active ? P.text_bright : P.danger_red);
      s.blit(bt, [this.btn_blackout.centerx - Math.floor(bt.get_width() / 2), this.btn_blackout.centery - Math.floor(bt.get_height() / 2)]);
      const bs = get_font(12, false, true).render("CLOCK: " + this.bpm.toFixed(1) + " BPM", true, P.text_normal);
      s.blit(bs, [1920 - bs.get_width() - 24, 18]);
      for (const c of this.channel_strips) c.draw(s);
      this.visualizer.draw(s);
      for (const p of this.fx_pads) p.draw(s);
      this.crossfader.draw(s);
      draw.rect(s, [14, 16, 22], new Rect(0, 688, 1920, 32)); draw.line(s, [28, 34, 46], [0, 688], [1920, 688], 1);
      s.blit(get_font(10, false, true).render("LIVE ENGINE READY • SPI0.0 6.4MHz • " + this.led_count + " PIXELS MAPPED • TOUCH ACTIVE", true, P.text_muted), [20, 698]);
    }
  }
  G.PerformanceMixer = PerformanceMixer;
})();
