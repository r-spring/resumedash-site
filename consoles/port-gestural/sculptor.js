/* programs/gestural/ui/spline_sculptor.py, ported (Interface 2, the Sculptor). */
(function () {
  "use strict";
  const G = window.GEST, T = G.T;
  const { Rect, draw } = PG;
  const clamp = G.clamp, mod = G.mod;
  const P = {
    bg_chassis: [16, 18, 22], panel_base: [24, 28, 34], panel_groove: [12, 14, 18], panel_highlight: [62, 70, 82], panel_shadow: [8, 9, 12],
    grid_major: [34, 42, 54], grid_minor: [22, 27, 36], grid_text: [100, 114, 132], node_fill: [0, 240, 255], node_core: [255, 255, 255],
    node_ring: [0, 140, 180], node_selected: [0, 255, 136], tangent_line: [0, 180, 225], tangent_handle: [140, 250, 255], ribbon_core: [0, 240, 255],
    playhead: [255, 210, 80], brass_base: [175, 130, 40], brass_hi: [240, 205, 105], brass_shadow: [90, 65, 20], btn_active: [0, 255, 136],
    btn_idle: [36, 42, 50], btn_text: [235, 242, 250], text_bright: [240, 246, 255], text_muted: [140, 152, 168], text_dim: [80, 90, 104],
    led_on: [0, 255, 136], led_off: [14, 20, 24],
  };
  const f2 = (v) => v.toFixed(2);

  class SculptNode {
    constructor(t, pos, width, color, selected) { this.t = t; this.pos = pos; this.width = width === undefined ? 0.08 : width; this.color = color || [0, 1, 0.53, 1]; this.selected = !!selected; }
    to_gesture_point() { return new G.GesturePoint(clamp(this.t, 0, 1), clamp(this.pos, 0, 1), clamp(this.width, 0.02, 0.25), this.color); }
    static from_gesture_point(p) { return new SculptNode(p.t, p.pos, p.width, p.color); }
  }
  G.SculptNode = SculptNode;

  class TactileButton {
    constructor(rect, label, o) {
      o = o || {};
      this.rect = new Rect(rect); this.label = label; this.color_active = o.color_active || P.btn_active; this.color_idle = o.color_idle || P.btn_idle;
      this.is_toggle = !!o.is_toggle; this.active = !!o.active; this.on_click = o.on_click; this.pressed = false;
    }
    handle_event(e) {
      if (e.type === PG.MOUSEBUTTONDOWN && e.button === 1) { if (this.rect.collidepoint(e.pos)) { this.pressed = true; return true; } }
      else if (e.type === PG.MOUSEBUTTONUP && e.button === 1) {
        if (this.pressed) { this.pressed = false; if (this.rect.collidepoint(e.pos)) { if (this.is_toggle) this.active = !this.active; if (this.on_click) this.on_click(); return true; } }
      }
      return false;
    }
    draw(s, font) {
      draw.rect(s, (this.active || this.pressed) ? this.color_active : this.color_idle, this.rect, 0, 4);
      const hi = this.active ? [180, 255, 220] : P.panel_highlight;
      draw.rect(s, P.panel_shadow, this.rect, 1, 4);
      draw.line(s, hi, [this.rect.left + 1, this.rect.top + 1], [this.rect.right - 2, this.rect.top + 1]);
      if (this.active) {
        const jc = [this.rect.left + 10, this.rect.centery];
        draw.circle(s, this.color_active, jc, 3);
        T.draw_glow_circle(s, jc, 2, this.color_active, 6, 160);
      }
      const ls = font.render(this.label, true, this.active ? P.text_bright : P.text_muted);
      const lr = ls.get_rect({ center: this.rect.center });
      if (this.active && this.rect.width > 60) lr.centerx += 4;
      s.blit(ls, lr);
    }
  }

  class TactileSlider {
    constructor(rect, label, value, range, unit, accent, on_change) {
      this.rect = new Rect(rect); this.label = label; this.val_range = range; this.unit = unit; this.accent_color = accent; this.on_change = on_change; this.dragging = false;
      this.value = value;
    }
    get value() { return this.val_range[0] + this.norm * (this.val_range[1] - this.val_range[0]); }
    set value(v) { const [lo, hi] = this.val_range; this.norm = clamp((v - lo) / Math.max(1e-6, hi - lo), 0, 1); }
    handle_event(e) {
      const tr = new Rect(this.rect.left + 10, this.rect.centery + 4, this.rect.width - 20, 16);
      if (e.type === PG.MOUSEBUTTONDOWN && e.button === 1) { if (tr.inflate(10, 16).collidepoint(e.pos)) { this.dragging = true; this._update_from_x(e.pos[0]); return true; } }
      else if (e.type === PG.MOUSEBUTTONUP && e.button === 1) { if (this.dragging) { this.dragging = false; return true; } }
      else if (e.type === PG.MOUSEMOTION && this.dragging) { this._update_from_x(e.pos[0]); return true; }
      return false;
    }
    _update_from_x(mx) {
      const old = this.value;
      this.norm = clamp((mx - (this.rect.left + 10)) / Math.max(1, this.rect.width - 20), 0, 1);
      if (Math.abs(this.value - old) > 1e-4 && this.on_change) this.on_change(this.value);
    }
    draw(s, fl, fv) {
      s.blit(fl.render(this.label, true, P.text_muted), [this.rect.left, this.rect.top]);
      const vd = this.unit === "%" ? Math.trunc(this.value * 100) + this.unit : this.value.toFixed(2) + this.unit;
      const vs = fv.render(vd, true, this.dragging ? this.accent_color : P.text_bright);
      s.blit(vs, vs.get_rect({ right: this.rect.right, top: this.rect.top }));
      const tw = this.rect.width - 20, ty = this.rect.centery + 10;
      const tr = new Rect(this.rect.left + 10, ty - 3, tw, 6);
      draw.rect(s, P.panel_groove, tr, 0, 3); draw.rect(s, P.panel_shadow, tr, 1, 3);
      const fw = Math.trunc(this.norm * tw);
      if (fw > 0) draw.rect(s, this.accent_color, new Rect(tr.left, tr.top, fw, tr.height), 0, 3);
      const hx = tr.left + fw, hr = new Rect(hx - 7, ty - 9, 14, 18);
      draw.rect(s, [180, 190, 205], hr, 0, 3); draw.rect(s, P.panel_shadow, hr, 1, 3);
      draw.line(s, this.accent_color, [hx, hr.top + 3], [hx, hr.bottom - 4], 2);
    }
  }

  class KnurledRotaryKnob {
    constructor(center, radius, label, value, range, unit, accent, on_change) {
      this.center = center; this.radius = radius; this.label = label; this.val_range = range; this.unit = unit; this.accent_color = accent; this.on_change = on_change;
      this.dragging = false; this.drag_start_angle = 0; this.drag_start_norm = 0; this.value = value;
    }
    get value() { return this.val_range[0] + this.norm * (this.val_range[1] - this.val_range[0]); }
    set value(v) { const [lo, hi] = this.val_range; this.norm = clamp((v - lo) / Math.max(1e-6, hi - lo), 0, 1); }
    handle_event(e) {
      const [cx, cy] = this.center, hit = this.radius + 14;
      if (e.type === PG.MOUSEBUTTONDOWN && e.button === 1) {
        if (Math.hypot(e.pos[0] - cx, e.pos[1] - cy) <= hit) { this.dragging = true; this.drag_start_angle = Math.atan2(e.pos[1] - cy, e.pos[0] - cx); this.drag_start_norm = this.norm; return true; }
      } else if (e.type === PG.MOUSEBUTTONUP && e.button === 1) { if (this.dragging) { this.dragging = false; return true; } }
      else if (e.type === PG.MOUSEMOTION && this.dragging) {
        let d = Math.atan2(e.pos[1] - cy, e.pos[0] - cx) - this.drag_start_angle;
        while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
        const nn = clamp(this.drag_start_norm + d / (270 * Math.PI / 180), 0, 1);
        if (Math.abs(nn - this.norm) > 1e-4) { this.norm = nn; if (this.on_change) this.on_change(this.value); }
        return true;
      } else if (e.type === PG.MOUSEWHEEL) {
        const [mx, my] = e.pos || PG.mouse.get_pos();
        if (Math.hypot(mx - cx, my - cy) <= hit) { this.norm = clamp(this.norm + e.y * 0.03, 0, 1); if (this.on_change) this.on_change(this.value); return true; }
      }
      return false;
    }
    draw(s, fl, fv) {
      const [cx, cy] = this.center;
      T.draw_led_arc(s, this.center, this.radius + 8, 135, 270, this.norm, this.accent_color, P.panel_groove, 28, 2);
      T.draw_knurled_knob_face(s, this.center, this.radius, 30, P.brass_base, P.brass_hi, P.brass_shadow, [50, 35, 12]);
      const a = (135 + this.norm * 270) * Math.PI / 180, ri = Math.max(3, this.radius - 12), ro = Math.max(6, this.radius - 2);
      const p1 = [cx + ri * Math.cos(a), cy + ri * Math.sin(a)], p2 = [cx + ro * Math.cos(a), cy + ro * Math.sin(a)];
      draw.line(s, [20, 15, 6], p1, p2, 4); draw.line(s, this.accent_color, p1, p2, 2);
      T.draw_glow_circle(s, [Math.trunc(p2[0]), Math.trunc(p2[1])], 2, this.accent_color, 6, 150);
      const vs = fv.render("+" + this.value.toFixed(1) + this.unit, true, this.dragging ? this.accent_color : P.text_bright);
      s.blit(vs, vs.get_rect({ center: [cx, cy + this.radius + 18] }));
      const ls = fl.render(this.label, true, P.text_muted);
      s.blit(ls, ls.get_rect({ center: [cx, cy + this.radius + 32] }));
    }
  }

  class SplineSculptorLab {
    constructor(size, num_leds, track) {
      [this.w, this.h] = size; this.num_leds = Math.max(1, num_leds); this.track = track;
      this.nodes = []; this._init_default_nodes();
      this.is_playing = true; this.playback_t = 0; this.bpm = 120; this.loop_duration = this.track.loop_duration_s(this.bpm);
      this.speed_multiplier = 1; this.is_reversed = false; this.phase_shift_deg = 0; this.jitter_smoothing = 0.65; this.decay_tail = 0.85; this.decay_echo_enabled = true;
      this.active_tool = "select"; this.selected_node_idx = null; this.hovered_node_idx = null; this.dragging_node_idx = null;
      this._sample_count = 240; this._sampled_curve = [];
      this._led_buffer = new Float32Array(this.num_leds * 4);
      this._init_layout(); this._init_widgets(); this._recompute_spline();
    }
    _init_layout() {
      this.rect_top_bar = new Rect(0, 0, this.w, 42);
      this.rect_left_panel = new Rect(8, 48, 186, this.h - 56);
      const ew = 1236, eh = 464;
      this.rect_editor = new Rect(202, 48, ew, eh);
      this.rect_timeline = new Rect(202, 48 + eh + 8, ew, this.h - (48 + eh + 12));
      const rx = 202 + ew + 10, rw = this.w - rx - 8;
      this.rect_macro_panel = new Rect(rx, 48, rw, 448);
      const sy = 48 + 448 + 8;
      this.rect_subpixel_panel = new Rect(rx, sy, rw, this.h - sy - 8);
    }
    _init_default_nodes() {
      if (this.track.spline.points.length) { this.nodes = this.track.spline.points.map((p) => SculptNode.from_gesture_point(p)); return; }
      const pre = [[0, 0.28, 0.07], [0.18, 0.72, 0.14], [0.38, 0.88, 0.18], [0.55, 0.40, 0.09], [0.74, 0.18, 0.05], [0.88, 0.65, 0.22], [1, 0.28, 0.07]];
      this.nodes = pre.map(([t, p, w]) => new SculptNode(t, p, w, this.track.default_color));
    }
    _init_widgets() {
      const r = this.rect_macro_panel, bw = 58, bh = 28, sx = r.left + 16, sy = r.top + 64;
      this.speed_buttons = [0.5, 1, 2, 4].map((spd, i) => new TactileButton(new Rect(sx + i * (bw + 6), sy, bw + (spd === 1 ? 6 : 0), bh),
        spd === 1 ? "1x (Act)" : spd === 0.5 ? "0.5x" : spd + "x", { active: spd === this.speed_multiplier, on_click: () => this._set_speed_multiplier(spd) }));
      this.btn_reverse = new TactileButton(new Rect(sx + 4 * (bw + 6) + 6, sy, 76, bh), "Reverse", { is_toggle: true, active: this.is_reversed, on_click: () => this._toggle_reverse() });
      const kx = r.left + 90, ky = r.top + 160;
      this.knob_phase = new KnurledRotaryKnob([kx, ky], 32, "PHASE SHIFT", this.phase_shift_deg, [0, 360], "°", P.node_fill, (d) => this._on_phase_change(d));
      this.btn_phase_down = new TactileButton(new Rect(kx + 52, ky - 18, 38, 24), "< 45", { on_click: () => this._nudge_phase(-45) });
      this.btn_phase_up = new TactileButton(new Rect(kx + 94, ky - 18, 38, 24), "> 45", { on_click: () => this._nudge_phase(45) });
      this.slider_smoothing = new TactileSlider(new Rect(r.left + 16, r.top + 236, r.width - 32, 42), "Spline Smoothing Jitter Filter", this.jitter_smoothing, [0, 1], "%", P.node_fill, (v) => this._on_smoothing_change(v));
      const ey = r.top + 296;
      this.btn_decay_toggle = new TactileButton(new Rect(r.right - 68, ey, 52, 22), "ON", { is_toggle: true, active: this.decay_echo_enabled, on_click: () => this._toggle_decay_echo() });
      this.slider_decay = new TactileSlider(new Rect(r.left + 16, ey + 26, r.width - 32, 42), "Decay Tail", this.decay_tail, [0.5, 0.99], "%", P.btn_active, (v) => this._on_decay_change(v));
      this.btn_apply_macro = new TactileButton(new Rect(r.left + 16, r.bottom - 46, r.width - 32, 36), "Apply Macro Modifiers", { color_active: P.btn_active, color_idle: [30, 75, 50], on_click: () => this._apply_macro_modifiers() });
      const tl = this.rect_timeline;
      this.btn_play_pause = new TactileButton(new Rect(tl.left + 14, tl.top + 10, 44, 28), "PLAY", { active: this.is_playing, is_toggle: true, on_click: () => this._toggle_play_pause() });
      this.btn_stop = new TactileButton(new Rect(tl.left + 64, tl.top + 10, 44, 28), "STOP", { on_click: () => this._on_stop() });
      this.btn_rewind = new TactileButton(new Rect(tl.left + 114, tl.top + 10, 44, 28), "REW", { on_click: () => this._on_rewind() });
      const lp = this.rect_left_panel;
      this.tool_buttons = {};
      ["select", "smooth", "distort", "scale"].forEach((n, i) => {
        this.tool_buttons[n] = new TactileButton(new Rect(lp.left + 12, lp.top + 48 + i * 36, lp.width - 24, 30), n[0].toUpperCase() + n.slice(1), { active: n === this.active_tool, on_click: () => this._set_tool(n) });
      });
    }
    _set_speed_multiplier(spd) {
      this.speed_multiplier = spd;
      for (const b of this.speed_buttons) {
        const m = b.label.startsWith(spd.toFixed(1)) || b.label.startsWith(String(Math.trunc(spd)));
        b.active = m;
        if (m && spd === 1) b.label = "1x (Act)"; else if (spd === 1) b.label = "1x";
      }
      this._update_track_engine_parameters();
    }
    _toggle_reverse() { this.is_reversed = this.btn_reverse.active; this._update_track_engine_parameters(); }
    _on_phase_change(d) { this.phase_shift_deg = d; this._update_track_engine_parameters(); }
    _nudge_phase(d) { const v = mod(this.phase_shift_deg + d, 360); this.phase_shift_deg = v; this.knob_phase.value = v; this._update_track_engine_parameters(); }
    _on_smoothing_change(v) { this.jitter_smoothing = v; this._update_track_engine_parameters(); }
    _toggle_decay_echo() { this.decay_echo_enabled = this.btn_decay_toggle.active; this.btn_decay_toggle.label = this.decay_echo_enabled ? "ON" : "OFF"; this._update_track_engine_parameters(); }
    _on_decay_change(v) { this.decay_tail = v; this._update_track_engine_parameters(); }
    sync_from_track() {
      const t = this.track;
      this.is_reversed = t.speed < 0; this.speed_multiplier = Math.abs(t.speed);
      [0.5, 1, 2, 4].forEach((spd, i) => { const b = this.speed_buttons[i]; b.active = spd === this.speed_multiplier; if (spd === 1) b.label = b.active ? "1x (Act)" : "1x"; });
      this.btn_reverse.active = this.is_reversed;
      this.phase_shift_deg = mod(t.phase_shift, 1) * 360; this.knob_phase.value = this.phase_shift_deg;
      this.jitter_smoothing = t.smoothing; this.slider_smoothing.value = t.smoothing;
      this.decay_echo_enabled = t.decay_tail > 0; this.btn_decay_toggle.active = this.decay_echo_enabled; this.btn_decay_toggle.label = this.decay_echo_enabled ? "ON" : "OFF";
      if (this.decay_echo_enabled) { this.decay_tail = t.decay_tail; this.slider_decay.value = t.decay_tail; }
    }
    _update_track_engine_parameters() {
      this.track.speed = this.speed_multiplier * (this.is_reversed ? -1 : 1);
      this.track.phase_shift = this.phase_shift_deg / 360; this.track.smoothing = this.jitter_smoothing;
      this.track.decay_tail = this.decay_echo_enabled ? this.decay_tail : 0;
    }
    _apply_macro_modifiers() { if (this.jitter_smoothing > 0.05 && this.nodes.length > 2) this._apply_jitter_smoothing_filter(this.jitter_smoothing); this._recompute_spline(); }
    _apply_jitter_smoothing_filter(strength) {
      const n = this.nodes.length; if (n < 3) return;
      const w = strength * 0.45, np = this.nodes.map((x) => x.pos);
      for (let i = 0; i < n; i++) np[i] = (1 - w) * this.nodes[i].pos + w * ((this.nodes[mod(i - 1, n)].pos + this.nodes[(i + 1) % n].pos) * 0.5);
      for (let i = 0; i < n; i++) this.nodes[i].pos = clamp(np[i], 0.02, 0.98);
    }
    _set_tool(name) { this.active_tool = name; for (const k in this.tool_buttons) this.tool_buttons[k].active = k === name; }
    _toggle_play_pause() { this.is_playing = !this.is_playing; this.btn_play_pause.active = this.is_playing; this.btn_play_pause.label = this.is_playing ? "PLAY" : "PAUS"; }
    _on_stop() { this.is_playing = false; this.btn_play_pause.active = false; this.btn_play_pause.label = "PLAY"; this.playback_t = 0; }
    _on_rewind() { this.playback_t = 0; }
    _recompute_spline() {
      this.nodes.sort((a, b) => a.t - b.t);
      this.track.spline.replace(this.nodes.map((n) => n.to_gesture_point()));
      this.track.state = this.nodes.length ? "PLAYING" : "EMPTY";
      this._sampled_curve = [];
      if (!this.nodes.length) return;
      for (let i = 0; i < this._sample_count; i++) {
        const t = i / Math.max(1, this._sample_count - 1);
        const [pos, width] = this.track.spline.evaluate(t);
        const [pa] = this.track.spline.evaluate(mod(t + 0.01, 1));
        const [sx, sy] = this._norm_to_screen(t, pos);
        this._sampled_curve.push([sx, sy, width, Math.abs(pa - pos) / 0.01]);
      }
    }
    _norm_to_screen(t, p) { const r = this.rect_editor; return [r.left + 42 + t * (r.width - 84), (r.bottom - 36) - p * (r.height - 72)]; }
    _screen_to_norm(sx, sy) {
      const r = this.rect_editor;
      return [clamp((sx - (r.left + 42)) / Math.max(1, r.width - 84), 0, 1), clamp(((r.bottom - 36) - sy) / Math.max(1, r.height - 72), 0, 1)];
    }
    handle_event(e) {
      for (const b of this.speed_buttons) if (b.handle_event(e)) return true;
      for (const w of [this.btn_reverse, this.knob_phase, this.btn_phase_down, this.btn_phase_up, this.slider_smoothing, this.btn_decay_toggle, this.slider_decay, this.btn_apply_macro, this.btn_play_pause, this.btn_stop, this.btn_rewind]) if (w.handle_event(e)) return true;
      for (const k in this.tool_buttons) if (this.tool_buttons[k].handle_event(e)) return true;
      if (e.type === PG.MOUSEBUTTONDOWN && e.button === 1) {
        const [mx, my] = e.pos;
        if (this.rect_editor.collidepoint(mx, my)) return this._handle_editor_click(mx, my);
        if (this.rect_timeline.collidepoint(mx, my)) return this._handle_timeline_click(mx, my);
      } else if (e.type === PG.MOUSEBUTTONUP && e.button === 1) {
        if (this.dragging_node_idx !== null) { this.dragging_node_idx = null; return true; }
      } else if (e.type === PG.MOUSEMOTION) {
        const [mx, my] = e.pos;
        if (this.dragging_node_idx !== null) return this._handle_node_drag(mx, my);
        if (this.rect_editor.collidepoint(mx, my)) this._update_hover_node(mx, my);
      } else if (e.type === PG.MOUSEWHEEL) {
        const [mx, my] = e.pos || PG.mouse.get_pos();
        if ((this.rect_editor.collidepoint(mx, my) || (mx === 0 && my === 0)) && this.selected_node_idx !== null) {
          const n = this.nodes[this.selected_node_idx]; n.width = clamp(n.width + e.y * 0.01, 0.02, 0.25); this._recompute_spline(); return true;
        }
      } else if (e.type === PG.KEYDOWN) {
        if (e.key === "K_SPACE") { this._toggle_play_pause(); return true; }
        if ((e.key === "K_DELETE" || e.key === "K_BACKSPACE") && this.selected_node_idx !== null && this.nodes.length > 2) {
          this.nodes.splice(this.selected_node_idx, 1); this.selected_node_idx = null; this._recompute_spline(); return true;
        }
      }
      return false;
    }
    _handle_editor_click(mx, my) {
      if (this.active_tool === "smooth") { this._apply_jitter_smoothing_filter(this.jitter_smoothing); this._recompute_spline(); return true; }
      for (let i = 0; i < this.nodes.length; i++) {
        const node = this.nodes[i], [nx, ny] = this._norm_to_screen(node.t, node.pos);
        if (Math.hypot(mx - nx, my - ny) <= 14) {
          this.selected_node_idx = i; this.dragging_node_idx = i;
          this._scale_origin = [node.pos, this.nodes.map((p) => [p.pos, p.width])];
          for (const n of this.nodes) n.selected = false; node.selected = true; return true;
        }
      }
      if (this.active_tool !== "select") return false;
      const [t, p] = this._screen_to_norm(mx, my);
      const nn = new SculptNode(t, p, 0.08, this.track.default_color, true);
      for (const n of this.nodes) n.selected = false;
      this.nodes.push(nn); this.nodes.sort((a, b) => a.t - b.t);
      this.selected_node_idx = this.nodes.indexOf(nn); this.dragging_node_idx = this.selected_node_idx;
      this._recompute_spline(); return true;
    }
    _handle_node_drag(mx, my) {
      if (this.dragging_node_idx === null || this.dragging_node_idx >= this.nodes.length) return false;
      const node = this.nodes[this.dragging_node_idx], [t, p] = this._screen_to_norm(mx, my);
      if (this.active_tool === "scale") {
        const [origin, pts] = this._scale_origin, f = clamp(1 + (p - origin) * 4, 0.25, 4);
        this.nodes.forEach((pt, i) => { if (i < pts.length) { pt.pos = clamp(0.5 + (pts[i][0] - 0.5) * f, 0, 1); pt.width = clamp(pts[i][1] * f, 0.02, 0.25); } });
      } else if (this.active_tool === "distort") {
        const d = p - node.pos;
        for (const pt of this.nodes) pt.pos = clamp(pt.pos + d * Math.max(0, 1 - Math.abs(pt.t - node.t) / 0.25), 0, 1);
      } else { node.t = t; node.pos = p; }
      this._recompute_spline(); this.dragging_node_idx = this.nodes.indexOf(node); return true;
    }
    _update_hover_node(mx, my) {
      this.hovered_node_idx = null;
      for (let i = 0; i < this.nodes.length; i++) { const [nx, ny] = this._norm_to_screen(this.nodes[i].t, this.nodes[i].pos); if (Math.hypot(mx - nx, my - ny) <= 14) { this.hovered_node_idx = i; break; } }
    }
    _handle_timeline_click(mx, my) {
      const tl = this.rect_timeline;
      if (Math.abs(my - (tl.top + 46)) <= 18) { this.playback_t = clamp((mx - (tl.left + 50)) / Math.max(1, tl.width - 100), 0, 1) * this.loop_duration; return true; }
      return false;
    }
    update(dt) {
      if (this.is_playing) {
        this.playback_t += dt; this.loop_duration = this.track.loop_duration_s(this.bpm);
        if (this.loop_duration > 0.001) this.playback_t = mod(this.playback_t, this.loop_duration);
      }
      this.track.render(this.playback_t, this.bpm, this.num_leds, false);
      if (this.track._trail_buffer && this.track._trail_buffer.length === this._led_buffer.length) this._led_buffer.set(this.track._trail_buffer);
    }
    draw(s) {
      s.fill(P.bg_chassis);
      this._draw_header(s); this._draw_left_panel(s); this._draw_spline_editor(s); this._draw_macro_panel(s); this._draw_timeline(s); this._draw_subpixel_monitor(s);
    }
    _draw_header(s) {
      const r = this.rect_top_bar;
      draw.rect(s, P.panel_base, r); draw.line(s, P.panel_highlight, [0, r.bottom - 1], [this.w, r.bottom - 1]);
      s.blit(T.get_font("chakra", 18, true).render("SYNAPSE", true, P.node_fill), [16, 10]);
      s.blit(T.get_font("antonio", 13, false).render("LED CONTROL SYSTEM | INTERFACE 2: SPLINE SCULPTOR LAB", true, P.text_muted), [110, 13]);
      s.blit(T.get_font("mono", 12, false).render("Active: " + this.track.name + " (" + this.nodes.length + " Nodes)", true, P.btn_active), [this.w - 380, 13]);
    }
    _draw_left_panel(s) {
      const r = this.rect_left_panel;
      draw.rect(s, P.panel_base, r, 0, 4); T.draw_metallic_bevel(s, r, P.panel_highlight, P.panel_shadow);
      const fh = T.get_font("antonio", 13, true), fs = T.get_font("mono", 11, false);
      s.blit(fh.render("TOOL PALETTE", true, P.text_bright), [r.left + 12, r.top + 14]);
      for (const k in this.tool_buttons) this.tool_buttons[k].draw(s, fs);
      const tt = r.top + 210;
      draw.line(s, P.panel_shadow, [r.left + 8, tt], [r.right - 8, tt]); draw.line(s, P.panel_highlight, [r.left + 8, tt + 1], [r.right - 8, tt + 1]);
      s.blit(fh.render("ACTIVE SPLINES", true, P.text_bright), [r.left + 12, tt + 14]);
      [["Spline 01 (Emerald)", true, [0, 255, 136]], ["Spline 02 (Cyan)", false, [0, 240, 255]], ["Spline 03 (Amber)", false, [255, 170, 30]], ["Spline 04 (Violet)", false, [195, 95, 255]]].forEach(([name, act, col], i) => {
        const ir = new Rect(r.left + 10, tt + 42 + i * 28, r.width - 20, 24);
        if (act) { draw.rect(s, [18, 42, 32], ir, 0, 3); draw.rect(s, col, ir, 1, 3); }
        draw.circle(s, col, [ir.left + 12, ir.centery], 4);
        s.blit(fs.render(name, true, act ? P.text_bright : P.text_dim), [ir.left + 24, ir.top + 5]);
      });
    }
    _draw_spline_editor(s) {
      const r = this.rect_editor;
      draw.rect(s, P.panel_groove, r, 0, 4); T.draw_metallic_bevel(s, r, P.panel_highlight, P.panel_shadow);
      this._draw_editor_grid(s); this._draw_velocity_ribbon(s); this._draw_pressure_ribbon(s); this._draw_control_nodes(s); this._draw_editor_playhead(s); this._draw_node_tooltip(s);
    }
    _draw_editor_grid(s) {
      const r = this.rect_editor, fa = T.get_font("mono", 10, false);
      for (let i = 0; i <= 8; i++) {
        const nt = i / 8, gx = r.left + 42 + nt * (r.width - 84);
        draw.line(s, P.grid_major, [gx, r.top + 36], [gx, r.bottom - 36], 1);
        s.blit(fa.render((nt * this.loop_duration).toFixed(2) + "s", true, P.grid_text), [gx - 12, r.top + 14]);
      }
      for (let j = 0; j <= 6; j++) {
        const np = j / 6, gy = (r.bottom - 36) - np * (r.height - 72);
        draw.line(s, P.grid_major, [r.left + 42, gy], [r.right - 42, gy], 1);
        s.blit(fa.render(np.toFixed(2), true, P.grid_text), [r.left + 10, gy - 6]);
      }
    }
    _draw_velocity_ribbon(s) {
      const C = this._sampled_curve; if (C.length < 2) return;
      for (const om of [-3, -2, -1, 1, 2, 3]) {
        const pts = [];
        for (let i = 0; i < C.length - 1; i++) {
          const [sx, sy, , vel] = C[i], [nx2, ny2] = C[i + 1];
          const dx = nx2 - sx, dy = ny2 - sy, len = Math.max(1e-5, Math.hypot(dx, dy));
          const off = om * (2 + Math.min(12, vel * 2.5));
          pts.push([sx + (-dy / len) * off, sy + (dx / len) * off]);
        }
        if (pts.length >= 2) {
          const alpha = Math.max(35, 120 - Math.abs(om) * 28);
          const g = T.scratch(this.w, this.h);
          for (let j = 0; j < pts.length - 1; j++) {
            const v = C[j][3];
            const col = v > 2.5 ? [180, 255, 250, alpha] : v > 1 ? [0, 220, 210, alpha] : [0, 140, 150, alpha];
            draw.line(g, col, pts[j], pts[j + 1], 1);
          }
          s.blit(g, [0, 0]);
        }
      }
    }
    _draw_pressure_ribbon(s) {
      const C = this._sampled_curve; if (C.length < 2) return;
      const up = [], lo = [];
      for (let i = 0; i < C.length - 1; i++) {
        const [sx, sy, w] = C[i], [nx2, ny2] = C[i + 1];
        const dx = nx2 - sx, dy = ny2 - sy, len = Math.max(1e-5, Math.hypot(dx, dy)), nx = -dy / len, ny = dx / len, hw = w * 110;
        up.push([sx + nx * hw, sy + ny * hw]); lo.push([sx - nx * hw, sy - ny * hw]);
      }
      if (up.length >= 2) {
        const g = T.scratch(this.w, this.h);
        draw.polygon(g, [0, 240, 200, 75], up.concat(lo.slice().reverse()));
        for (let j = 0; j < up.length - 1; j++) { draw.line(g, [140, 255, 230, 140], up[j], up[j + 1], 2); draw.line(g, [140, 255, 230, 140], lo[j], lo[j + 1], 2); }
        s.blit(g, [0, 0]);
      }
      draw.lines(s, P.ribbon_core, false, C.map((c) => [c[0], c[1]]), 2);
    }
    _draw_control_nodes(s) {
      this.nodes.forEach((node, i) => {
        const [nx, ny] = this._norm_to_screen(node.t, node.pos);
        const pin = [nx - 38, ny], pout = [nx + 38, ny];
        draw.line(s, P.tangent_line, pin, pout, 1);
        draw.circle(s, P.tangent_handle, [Math.trunc(pin[0]), Math.trunc(pin[1])], 3); draw.circle(s, P.tangent_handle, [Math.trunc(pout[0]), Math.trunc(pout[1])], 3);
        const sel = i === this.selected_node_idx, hov = i === this.hovered_node_idx, nr = (sel || hov) ? 7 : 5;
        const gc = sel ? P.node_selected : P.node_fill, c = [Math.trunc(nx), Math.trunc(ny)];
        T.draw_glow_circle(s, c, nr, gc, nr + 7, 160);
        draw.circle(s, P.node_ring, c, nr + 2, 1); draw.circle(s, gc, c, nr); draw.circle(s, P.node_core, c, Math.max(1, nr - 3));
      });
    }
    _draw_editor_playhead(s) {
      const r = this.rect_editor; if (this.loop_duration <= 0.001) return;
      const nt = mod(this.playback_t / this.loop_duration, 1), px = r.left + 42 + nt * (r.width - 84);
      draw.line(s, P.playhead, [px, r.top + 36 - 8], [px, r.bottom - 36 + 8], 2);
      const [pos] = this.track.spline.evaluate(nt), [, py] = this._norm_to_screen(nt, pos);
      T.draw_glow_circle(s, [Math.trunc(px), Math.trunc(py)], 5, P.playhead, 12, 180);
    }
    _draw_node_tooltip(s) {
      const idx = this.hovered_node_idx !== null ? this.hovered_node_idx : this.selected_node_idx;
      if (idx === null || idx >= this.nodes.length) return;
      const node = this.nodes[idx], [nx, ny] = this._norm_to_screen(node.t, node.pos), ft = T.get_font("mono", 11, false);
      const ls = ["Node " + (idx + 1) + " | Time: " + node.t.toFixed(3), "Position: " + node.pos.toFixed(3) + " | Width: " + node.width.toFixed(3)].map((l) => ft.render(l, true, P.text_bright));
      const tw = Math.max(...ls.map((x) => x.get_width())) + 16, th = ls.length * 16 + 12;
      const tx = Math.min(this.rect_editor.right - tw - 12, nx + 14), ty = Math.max(this.rect_editor.top + 12, ny - th - 12), tr = new Rect(tx, ty, tw, th);
      draw.rect(s, [14, 18, 24], tr, 0, 4); draw.rect(s, P.node_fill, tr, 1, 4);
      ls.forEach((x, j) => s.blit(x, [tx + 8, ty + 6 + j * 16]));
    }
    _draw_macro_panel(s) {
      const r = this.rect_macro_panel;
      draw.rect(s, P.panel_base, r, 0, 4); T.draw_metallic_bevel(s, r, P.panel_highlight, P.panel_shadow);
      const fh = T.get_font("antonio", 14, true), fs = T.get_font("antonio", 12, false), fm = T.get_font("mono", 11, false);
      s.blit(fh.render("MACRO MODIFIERS LAB", true, P.text_bright), [r.left + 16, r.top + 14]);
      s.blit(fs.render("LOOP SPEED", true, P.text_muted), [r.left + 16, r.top + 44]);
      for (const b of this.speed_buttons) b.draw(s, fm);
      this.btn_reverse.draw(s, fm);
      this.knob_phase.draw(s, fs, fm); this.btn_phase_down.draw(s, fm); this.btn_phase_up.draw(s, fm);
      this.slider_smoothing.draw(s, fs, fm);
      s.blit(fs.render("TRAIL ECHO DIFFUSION", true, P.text_muted), [r.left + 16, r.top + 298]);
      this.btn_decay_toggle.draw(s, fm); this.slider_decay.draw(s, fs, fm);
      this._draw_exponential_decay_graph(s);
      this.btn_apply_macro.draw(s, fh);
    }
    _draw_exponential_decay_graph(s) {
      const r = this.rect_macro_panel, gw = r.width - 32, gh = 42, gx = r.left + 16, gy = r.top + 360, gr = new Rect(gx, gy, gw, gh);
      draw.rect(s, P.panel_groove, gr, 0, 3); draw.rect(s, P.panel_shadow, gr, 1, 3);
      const k = Math.max(0.5, (1 - this.decay_tail) * 22), pts = [];
      for (let i = 0; i <= 60; i++) { const nx = i / 60, yv = this.decay_echo_enabled ? Math.exp(-k * nx * 2.5) : 0; pts.push([gx + nx * gw, (gy + gh - 2) - yv * (gh - 4)]); }
      const g = T.scratch(this.w, this.h);
      draw.polygon(g, [0, 255, 136, 45], pts.concat([[gx + gw, gy + gh - 2], [gx, gy + gh - 2]]));
      s.blit(g, [0, 0]);
      draw.lines(s, P.btn_active, false, pts, 2);
      s.blit(T.get_font("mono", 9, false).render("Decay Envelope: " + this.decay_tail.toFixed(2), true, P.text_dim), [gx + 6, gy + 4]);
    }
    _draw_timeline(s) {
      const tl = this.rect_timeline;
      draw.rect(s, P.panel_base, tl, 0, 4); T.draw_metallic_bevel(s, tl, P.panel_highlight, P.panel_shadow);
      const fh = T.get_font("antonio", 13, true), fs = T.get_font("mono", 11, false), fc = T.get_font("mono", 18, true);
      this.btn_play_pause.draw(s, fh); this.btn_stop.draw(s, fh); this.btn_rewind.draw(s, fh);
      s.blit(fh.render("TIMELINE SEQUENCER", true, P.text_bright), [tl.left + 175, tl.top + 14]);
      const p2 = (n) => String(n).padStart(2, "0");
      const clk = p2(Math.floor(this.playback_t / 60)) + ":" + p2(Math.trunc(mod(this.playback_t, 60))) + ":" + p2(Math.trunc(mod(this.playback_t * 60, 60)));
      s.blit(fc.render(clk, true, P.playhead), [tl.right - 140, tl.top + 10]);
      const rx = tl.left + 50, rw = tl.width - 100, ry = tl.top + 60, rh = 32, tr = new Rect(rx, ry, rw, rh);
      draw.rect(s, P.panel_groove, tr, 0, 3); draw.rect(s, P.panel_shadow, tr, 1, 3);
      for (let b = 0; b <= 4; b++) { const bx = rx + (b / 4) * rw; draw.line(s, P.grid_major, [bx, ry], [bx, ry + rh], 1); s.blit(fs.render("Bar " + (b + 1), true, P.grid_text), [bx + 4, ry + 4]); }
      this.nodes.forEach((node, i) => {
        const kx = rx + node.t * rw, sel = i === this.selected_node_idx, kc = sel ? P.node_selected : P.node_fill;
        const pts = [[kx, ry + 12], [kx + 6, ry + 18], [kx, ry + 24], [kx - 6, ry + 18]];
        draw.polygon(s, kc, pts); draw.polygon(s, P.panel_shadow, pts, 1);
        s.blit(fs.render("N" + (i + 1), true, sel ? kc : P.text_dim), [kx - 8, ry + rh + 4]);
      });
      if (this.loop_duration > 0.001) {
        const sx = rx + mod(this.playback_t / this.loop_duration, 1) * rw;
        draw.line(s, P.playhead, [sx, ry - 6], [sx, ry + rh + 16], 2);
        draw.polygon(s, P.playhead, [[sx - 5, ry - 6], [sx + 5, ry - 6], [sx, ry + 2]]);
      }
    }
    _draw_subpixel_monitor(s) {
      const r = this.rect_subpixel_panel;
      draw.rect(s, P.panel_base, r, 0, 4); T.draw_metallic_bevel(s, r, P.panel_highlight, P.panel_shadow);
      const fh = T.get_font("antonio", 13, true), fm = T.get_font("mono", 10, false);
      s.blit(fh.render("SUBPIXEL LED SAMPLING MONITOR", true, P.text_bright), [r.left + 14, r.top + 10]);
      s.blit(fm.render("32x32 Grid | 60 FPS", true, P.btn_active), [r.right - 140, r.top + 12]);
      const cols = 16, rows = 8, dr = 4, gap = 12, gx = r.left + 16, gy = r.top + 38, B = this._led_buffer, n = this.num_leds;
      const stride = Math.max(1, Math.floor(n / (cols * rows)));
      for (let row = 0; row < rows; row++) for (let col = 0; col < cols; col++) {
        const li = Math.min(n - 1, (row * cols + col) * stride);
        const ri = Math.trunc(clamp(B[li * 4], 0, 1) * 255), gi = Math.trunc(clamp(B[li * 4 + 1], 0, 1) * 255), bi = Math.trunc(clamp(B[li * 4 + 2], 0, 1) * 255);
        const dx = gx + col * gap, dy = gy + row * gap;
        if (ri > 20 || gi > 20 || bi > 20) T.draw_glow_circle(s, [dx, dy], dr, [ri, gi, bi], dr + 3, 150);
        else { draw.circle(s, P.led_off, [dx, dy], dr); draw.circle(s, P.panel_shadow, [dx, dy], dr, 1); }
      }
      const sx = gx + cols * gap + 16, sr = new Rect(sx, gy - 2, r.right - sx - 16, rows * gap);
      draw.rect(s, P.panel_groove, sr, 0, 3); draw.rect(s, P.panel_shadow, sr, 1, 3);
      const sp = [];
      for (let k = 0; k < 32; k++) { const x = k / 31; sp.push([sr.left + x * sr.width, (sr.bottom - 2) - x * x * (3 - 2 * x) * (sr.height - 4)]); }
      draw.lines(s, P.node_fill, false, sp, 2);
      const sw = r.width - 32, st = new Rect(r.left + 16, r.bottom - 26, sw, 14);
      draw.rect(s, P.panel_groove, st, 0, 2);
      for (let px = 0; px < sw; px++) {
        const li = Math.trunc(px / Math.max(1, sw - 1) * (n - 1));
        const c = [0, 1, 2].map((k) => Math.trunc(clamp(B[li * 4 + k], 0, 1) * 255));
        if (c[0] || c[1] || c[2]) draw.line(s, c, [st.left + px, st.top], [st.left + px, st.bottom]);
      }
    }
  }
  G.SplineSculptorLab = SplineSculptorLab;
})();
