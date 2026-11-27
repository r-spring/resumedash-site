/* programs/gestural/ui/looper_deck.py, ported (Interface 1, the Looper). */
(function () {
  "use strict";
  const G = window.GEST;
  const { Rect, draw } = PG;
  const clamp = G.clamp, mod = G.mod;

  function get_font(name, size) {
    const l = name.toLowerCase();
    const family = l.includes("antonio") ? "antonio" : l.includes("chakra") ? "chakra" : "mono";
    const bold = l.includes("bold") || l.includes("medium");
    return G.T.get_font(family, size, bold);
  }
  const TEXT_CACHE = new Map();
  function render_text(font_name, size, text, color) {
    const key = font_name + "|" + size + "|" + text + "|" + color.join(",");
    let s = TEXT_CACHE.get(key);
    if (!s) { if (TEXT_CACHE.size > 1024) TEXT_CACHE.clear(); s = get_font(font_name, size).render(text, true, color); TEXT_CACHE.set(key, s); }
    return s;
  }
  G.render_text = render_text;

  const FRAME_H = 64, EDGE = 16, GAP = 10, BORDER = 2, PAD_X = 13, BUTTON_RADIUS = 9;
  const BAND_Y = 70, BAND_H = 50, SQUARE_W = 56, DISPLAY_PAD = 14, DISPLAY_GAP = 10, DISPLAY_BASELINE = 44;
  const ROW_Y0 = 130, ROW_PITCH = 134, ROW_H = 128, ROW_RADIUS = 12, INFO_X = 12, INFO_W = 196, NAME_CY = 39, STATUS_CY = 74;
  const LEVEL_Y = 96, LEVEL_H = 7, GRID_X = 222, GRID_COL_GAP = 8, GRID_ROW_GAP = 6, GRID_BTN_H = 52, GRID_TOP = 12;
  const RIBBON_GAP = 14, RIBBON_TOP = 11, RIBBON_H = 106, RIBBON_RIGHT_PAD = 12, RIBBON_RADIUS = 10, RIBBON_PAD = 8;
  const LED_Y = 668, LED_H = 40;
  const FONT_LABEL = "ChakraPetch-Bold.ttf", FONT_BIG = "Antonio-Bold.ttf", FONT_UNIT = "DMMono-Medium.ttf";
  const LABEL_PX = 30, NAME_PX = 34, SQUARE_PX = 38, BIG_PX = 40, UNIT_PX = 24;
  const QUANTIZE_MODES = ["FREE", "1/16", "1/8", "1/4", "1 BAR"];
  const QUANTIZE_STEPS_PER_BAR = { "1/16": 16, "1/8": 8, "1/4": 4, "1 BAR": 1 };
  const QUANTIZE_LABELS = {}; for (const m of QUANTIZE_MODES) QUANTIZE_LABELS[m] = "QUANTIZE " + m;
  const BAR_CYCLE = { 1: 2, 2: 4, 4: 8, 8: 1 };
  const BAR_LABELS = { 1: "1 BAR", 2: "2 BARS", 4: "4 BARS", 8: "8 BARS" };
  const bars_label = (b) => BAR_LABELS[b] || b + " BARS";
  const label_width = (label, size) => get_font(FONT_LABEL, size || LABEL_PX).size(label)[0] + 2 * PAD_X + 2 * BORDER;
  function grid_column_widths() {
    const col3 = ["CLR"].concat(Object.values(BAR_LABELS));
    return [Math.max(...["REC", "MUTE"].map((s) => label_width(s))), Math.max(...["DUB", "SOLO"].map((s) => label_width(s))), Math.max(...col3.map((s) => label_width(s)))];
  }
  const DECK = {
    screen_bg: [10, 14, 21], text: [230, 237, 246], text_dim: [159, 176, 198], disp_bg: [11, 16, 23], disp_border: [29, 38, 53],
    row_bg: [15, 20, 29], row_border: [29, 38, 53], row_border_active: [79, 106, 143], level_bg: [35, 44, 59], ribbon_bg: [7, 10, 16],
    bar_line: [26, 33, 48], muted_curve: [91, 100, 116], playhead: [244, 247, 251], rec_trail: [255, 92, 108], amps: [255, 199, 102],
    tube_bg: [5, 7, 11], tube_border: [29, 38, 53],
  };
  const STATUS_COLORS = { PLAYING: [52, 227, 155], RECORDING: [255, 92, 108], OVERDUB: [255, 176, 32], MUTED: [154, 164, 181], SOLO: [61, 180, 255], EMPTY: [91, 100, 116] };
  const TRACK_COLORS = [[34 / 255, 211 / 255, 238 / 255, 1], [1, 61 / 255, 168 / 255, 1], [1, 176 / 255, 32 / 255, 1], [166 / 255, 107 / 255, 1, 1]];
  const DECK_STYLES = {
    plain: { idle: [[22, 29, 41], [43, 54, 72], [230, 237, 246]], on: [[15, 52, 64], [39, 213, 238], [234, 252, 255]], glow: null },
    go: { idle: [[22, 29, 41], [43, 54, 72], [230, 237, 246]], on: [[17, 64, 46], [52, 227, 155], [220, 255, 238]], glow: null },
    danger: { idle: [[22, 29, 41], [122, 43, 54], [255, 201, 207]], on: [[70, 22, 30], [255, 92, 108], [255, 255, 255]], glow: null },
    rec: { idle: [[22, 29, 41], [109, 42, 51], [255, 179, 187]], on: [[106, 24, 34], [255, 92, 108], [255, 255, 255]], glow: [255, 92, 108, 115] },
    dub: { idle: [[22, 29, 41], [107, 82, 32], [255, 215, 150]], on: [[92, 62, 14], [255, 176, 32], [255, 255, 255]], glow: [255, 176, 32, 100] },
    mute: { idle: [[22, 29, 41], [43, 54, 72], [230, 237, 246]], on: [[59, 65, 77], [154, 164, 181], [255, 255, 255]], glow: null },
    solo: { idle: [[22, 29, 41], [43, 54, 72], [191, 230, 255]], on: [[18, 58, 85], [61, 180, 255], [255, 255, 255]], glow: [61, 180, 255, 100] },
  };
  const GLOW_PAD = 8;
  const glowCache = new Map();
  function glow_surface(size, rgba) {
    const key = size.join("x") + "|" + rgba.join(",");
    let s = glowCache.get(key);
    if (!s) {
      const [w, h] = size;
      s = new PG.Surface([w + GLOW_PAD * 2, h + GLOW_PAD * 2], true);
      const steps = 4;
      for (let k = 0; k < steps; k++) {
        const inset = k * Math.floor(GLOW_PAD / steps), alpha = Math.trunc(rgba[3] * (k + 1) / steps);
        draw.rect(s, [rgba[0], rgba[1], rgba[2], alpha], s.get_rect().inflate(-2 * inset, -2 * inset), 0, BUTTON_RADIUS + GLOW_PAD - inset);
      }
      glowCache.set(key, s);
    }
    return s;
  }
  class DeckButton {
    constructor(rect, label, style, callback, font_size) {
      this.rect = rect; this.label = label; this.style = style || "plain"; this.callback = callback; this.font_size = font_size || LABEL_PX;
      this.is_active = false; this.is_pressed = false; this.pulse_phase = 0; this.is_toggle = false; this.font_name = FONT_LABEL;
    }
    contains_point(x, y) { return this.rect.collidepoint(x, y); }
    on_press() { this.is_pressed = true; if (this.callback) this.callback(); }
    on_release() { this.is_pressed = false; }
    update(dt) { this.pulse_phase = (this.pulse_phase + dt * 6) % (2 * Math.PI); }
    render(surface) {
      const st = DECK_STYLES[this.style] || DECK_STYLES.plain;
      let [body, outline, text] = this.is_active ? st.on : st.idle;
      if (this.is_active && st.glow) surface.blit(glow_surface(this.rect.size, st.glow), [this.rect.x - GLOW_PAD, this.rect.y - GLOW_PAD]);
      if (this.is_pressed) body = body.map((c) => Math.min(255, c + 22));
      draw.rect(surface, body, this.rect, 0, BUTTON_RADIUS);
      draw.rect(surface, outline, this.rect, BORDER, BUTTON_RADIUS);
      const lbl = render_text(this.font_name, this.font_size, this.label, text);
      surface.blit(lbl, lbl.get_rect({ center: this.rect.center }));
    }
  }
  function render_display(surface, rect, big, big_color, unit, big_slot) {
    draw.rect(surface, DECK.disp_bg, rect, 0, BUTTON_RADIUS);
    draw.rect(surface, DECK.disp_border, rect, BORDER, BUTTON_RADIUS);
    const bs = render_text(FONT_BIG, BIG_PX, big, big_color), us = render_text(FONT_UNIT, UNIT_PX, unit, DECK.text_dim);
    const baseline = rect.y + DISPLAY_BASELINE, x = rect.x + BORDER + DISPLAY_PAD;
    surface.blit(bs, [x, baseline - get_font(FONT_BIG, BIG_PX).get_ascent()]);
    const ux = x + Math.max(big_slot || 0, bs.get_width()) + DISPLAY_GAP;
    surface.blit(us, [ux, baseline - get_font(FONT_UNIT, UNIT_PX).get_ascent()]);
  }
  const display_width = (big_w, unit) => 2 * BORDER + 2 * DISPLAY_PAD + big_w + DISPLAY_GAP + get_font(FONT_UNIT, UNIT_PX).size(unit)[0];

  class WaveformRibbon {
    constructor(rect, track, color, row_index) {
      this.rect = rect; this.track = track; this.track_color = color; this.row_index = row_index; this.sample_points = 240;
      this._curve_surf = new PG.Surface([rect.w, rect.h], true); this._curve_key = null;
    }
    curve_y(pos) { return this.rect.y + RIBBON_PAD + (1 - pos) * (this.rect.h - 2 * RIBBON_PAD); }
    curve_color() { return this.track.muted ? DECK.muted_curve : this.track_color; }
    _rebuild_curve(key) {
      this._curve_key = key;
      const surf = this._curve_surf; surf.fill([0, 0, 0, 0]);
      if (!this.track.spline.points.length) return;
      const w = this.rect.w, h = this.rect.h, span = h - 2 * RIBBON_PAD;
      const upper = [], lower = [], spine = [];
      for (let i = 0; i <= this.sample_points; i++) {
        const t = i / this.sample_points;
        const [pos, width] = this.track.spline.evaluate(t);
        const x = t * (w - 1), y = RIBBON_PAD + (1 - pos) * span, half = Math.max(2, width * span * 0.45);
        upper.push([x, Math.max(1, y - half)]); lower.push([x, Math.min(h - 1, y + half)]); spine.push([x, y]);
      }
      const [r, g, b] = this.curve_color();
      draw.polygon(surf, [r, g, b, this.track.muted ? 120 : 185], upper.concat(lower.reverse()));
      draw.lines(surf, [r, g, b, 255], false, spine, 3);
    }
    render(surface, master_t, bpm, touches) {
      const rect = this.rect;
      draw.rect(surface, DECK.ribbon_bg, rect, 0, RIBBON_RADIUS);
      const bars = Math.max(1, Math.trunc(this.track.bars));
      for (let b = 1; b < bars; b++) { const x = rect.x + Math.trunc(b * rect.w / bars); draw.line(surface, DECK.bar_line, [x, rect.y], [x, rect.bottom - 1], 2); }
      const pts = this.track.spline.points;
      let hsum = 0; for (let i = 0; i < pts.length; i++) hsum += (pts[i].t * 31.7 + pts[i].pos * 17.3 + pts[i].width * 7.1) * (i + 1);
      const key = this.track.track_id + "|" + this.track.muted + "|" + this.track_color + "|" + pts.length + "|" + hsum;
      if (key !== this._curve_key || this._track_ref !== this.track) { this._track_ref = this.track; this._rebuild_curve(key); }
      if (pts.length) surface.blit(this._curve_surf, rect.topleft);
      if ((this.track.state === "RECORDING" || this.track.state === "OVERDUBBING") && this.track._raw_points.length) {
        for (const rp of this.track._raw_points.slice(-60)) {
          const rx = rect.x + Math.trunc(rp.t * (rect.w - 1));
          draw.circle(surface, DECK.rec_trail, [rx, Math.trunc(this.curve_y(rp.pos))], 4);
        }
      }
      const dur = this.track.loop_duration_s(bpm);
      const eff = master_t * this.track.speed + this.track.phase_shift * dur;
      const tc = dur > 0 ? mod(eff / dur, 1) : 0;
      const cx = rect.x + Math.trunc(tc * (rect.w - 1));
      draw.line(surface, DECK.playhead, [cx, rect.y], [cx, rect.bottom - 1], 3);
      for (const t of touches) {
        if (t.is_ribbon && t.track_idx === this.row_index) {
          const tx = Math.trunc(t.curr_pos[0]), ty = Math.trunc(t.curr_pos[1]);
          if (t.history.length >= 2) draw.lines(surface, this.track_color, false, t.history.slice(-16).map((p) => [Math.trunc(p[0]), Math.trunc(p[1])]), 3);
          draw.circle(surface, [255, 255, 255], [tx, ty], 16, 2);
          draw.circle(surface, this.track_color, [tx, ty], 9);
          draw.circle(surface, [255, 255, 255], [tx, ty], 3);
        }
      }
    }
  }

  class TrackRow {
    constructor(track_id, name, rect, color_rgba, on_action) {
      this.track_id = track_id; this.name = name; this.rect = rect; this.color_rgba = color_rgba;
      this.color_rgb = [0, 1, 2].map((k) => Math.round(color_rgba[k] * 255));
      this.on_action = on_action;
      this.track = new G.LoopTrack(track_id, name, color_rgba, 4);
      this.info_x = rect.x + INFO_X;
      this.level_rect = new Rect(this.info_x, rect.y + LEVEL_Y, INFO_W, LEVEL_H);
      const widths = grid_column_widths();
      const col_x = [rect.x + GRID_X];
      for (const w of widths.slice(0, -1)) col_x.push(col_x[col_x.length - 1] + w + GRID_COL_GAP);
      const top_y = rect.y + GRID_TOP, bottom_y = top_y + GRID_BTN_H + GRID_ROW_GAP;
      const cell = (c, y) => new Rect(col_x[c], y, widths[c], GRID_BTN_H);
      const act = (a) => () => this.on_action(this.track_id, a);
      this.btn_rec = new DeckButton(cell(0, top_y), "REC", "rec", act("REC"));
      this.btn_overdub = new DeckButton(cell(1, top_y), "DUB", "dub", act("OVERDUB"));
      this.btn_clear = new DeckButton(cell(2, top_y), "CLR", "plain", act("CLEAR"));
      this.btn_mute = new DeckButton(cell(0, bottom_y), "MUTE", "mute", act("MUTE"));
      this.btn_solo = new DeckButton(cell(1, bottom_y), "SOLO", "solo", act("SOLO"));
      this.btn_bars = new DeckButton(cell(2, bottom_y), bars_label(4), "plain", act("BARS"));
      this.buttons = [this.btn_rec, this.btn_overdub, this.btn_clear, this.btn_mute, this.btn_solo, this.btn_bars];
      const grid_right = col_x[col_x.length - 1] + widths[widths.length - 1];
      const rx = grid_right + RIBBON_GAP;
      this.ribbon_rect = new Rect(rx, rect.y + RIBBON_TOP, rect.right - RIBBON_RIGHT_PAD - rx, RIBBON_H);
      this.waveform_ribbon = new WaveformRibbon(this.ribbon_rect, this.track, this.color_rgb, track_id);
    }
    status() {
      const t = this.track;
      if (t.soloed) return "SOLO"; if (t.muted) return "MUTED"; if (t.state === "RECORDING") return "RECORDING";
      if (t.state === "OVERDUBBING") return "OVERDUB"; if (t.state === "PLAYING") return "PLAYING"; return "EMPTY";
    }
    sync_button_states() {
      this.btn_rec.is_active = this.track.state === "RECORDING"; this.btn_overdub.is_active = this.track.state === "OVERDUBBING";
      this.btn_mute.is_active = this.track.muted; this.btn_solo.is_active = this.track.soloed; this.btn_bars.label = bars_label(this.track.bars);
    }
    update(dt) { for (const b of this.buttons) b.update(dt); }
    render(surface, master_t, bpm, is_active, touches) {
      draw.rect(surface, DECK.row_bg, this.rect, 0, ROW_RADIUS);
      draw.rect(surface, is_active ? DECK.row_border_active : DECK.row_border, this.rect, BORDER, ROW_RADIUS);
      const ns = render_text(FONT_LABEL, NAME_PX, this.name, this.color_rgb);
      surface.blit(ns, ns.get_rect({ midleft: [this.info_x, this.rect.y + NAME_CY] }));
      const word = this.status();
      const ss = render_text(FONT_UNIT, UNIT_PX, word, STATUS_COLORS[word]);
      surface.blit(ss, ss.get_rect({ midleft: [this.info_x, this.rect.y + STATUS_CY] }));
      draw.rect(surface, DECK.level_bg, this.level_rect, 0, 4);
      const fw = Math.trunc(this.level_rect.w * clamp(this.track.level, 0, 1));
      if (fw > 0) draw.rect(surface, this.color_rgb, new Rect(this.level_rect.x, this.level_rect.y, fw, this.level_rect.h), 0, 4);
      this.sync_button_states();
      for (const b of this.buttons) b.render(surface);
      this.waveform_ribbon.render(surface, master_t, bpm, touches);
    }
  }

  const pad2 = (n) => String(n).padStart(2, "0");
  class TopBar {
    constructor(rect, cb) {
      this.rect = rect; this.cb = cb;
      const y = rect.y, h = rect.h; let x = rect.x;
      const place = (w) => { const r = new Rect(x, y, w, h); x += w + GAP; return r; };
      this.btn_master_play = new DeckButton(place(Math.max(label_width("PAUSE"), label_width("RUN"))), "PAUSE", "go", cb.play);
      this.btn_master_restart = new DeckButton(place(label_width("RESET")), "RESET", "plain", cb.restart);
      this.btn_clear_all = new DeckButton(place(label_width("CLEAR ALL")), "CLEAR ALL", "danger", cb.clear_all);
      const big = get_font(FONT_BIG, BIG_PX);
      let slot = 0; for (let b = 1; b < 5; b++) for (let k = 1; k < 5; k++) slot = Math.max(slot, big.size("BAR " + b + "." + k)[0]);
      this.clock_slot = slot;
      const cuw = get_font(FONT_UNIT, UNIT_PX).size("00:00.0")[0];
      this.clock_rect = place(2 * BORDER + 2 * DISPLAY_PAD + this.clock_slot + DISPLAY_GAP + cuw);
      this.btn_tap = new DeckButton(place(label_width("TAP")), "TAP", "plain", cb.tap);
      this.btn_bpm_minus = new DeckButton(place(SQUARE_W), "−", "plain", () => cb.adjust(-1), SQUARE_PX);
      let bs = 0; for (let d = 0; d < 10; d++) bs = Math.max(bs, big.size("" + d + d + d + "." + d)[0]);
      this.bpm_slot = bs;
      this.bpm_rect = place(display_width(this.bpm_slot, "BPM"));
      this.btn_bpm_plus = new DeckButton(place(SQUARE_W), "+", "plain", () => cb.adjust(1), SQUARE_PX);
      this.btn_quantize = new DeckButton(place(Math.max(...Object.values(QUANTIZE_LABELS).map((s) => label_width(s)))), QUANTIZE_LABELS["1/16"], "plain", cb.quantize);
      this.amps_rect = new Rect(rect.right, y, 0, h); this.amps_labels = ["", ""]; this._amps_key = null;
      this.clock_labels = ["BAR 1.1", "00:00.0"]; this._clock_key = null; this.bpm_label = "120.0"; this._bpm_key = null;
      this.buttons = [this.btn_master_play, this.btn_master_restart, this.btn_clear_all, this.btn_tap, this.btn_bpm_minus, this.btn_bpm_plus, this.btn_quantize];
      this.tempo_flash = 0;
    }
    trigger_tap_flash() { this.tempo_flash = 1; }
    update(dt) { for (const b of this.buttons) b.update(dt); if (this.tempo_flash > 0) this.tempo_flash = Math.max(0, this.tempo_flash - dt * 4); }
    update_labels(master_t, bpm, amps, psu_ma) {
      const beat_s = 60 / Math.max(20, bpm), total = Math.floor(master_t / beat_s), tenths = Math.round(master_t * 10);
      const ck = (mod(total, 16)) + "|" + tenths;
      if (ck !== this._clock_key) {
        this._clock_key = ck;
        const bar = mod(Math.floor(total / 4), 4) + 1, beat = mod(total, 4) + 1;
        this.clock_labels = ["BAR " + bar + "." + beat, pad2(Math.floor(tenths / 600)) + ":" + (mod(tenths, 600) / 10).toFixed(1).padStart(4, "0")];
      }
      const bk = Math.round(bpm * 10);
      if (bk !== this._bpm_key) { this._bpm_key = bk; this.bpm_label = bpm.toFixed(1); }
      const ak = Math.round(amps * 10) + "|" + Math.trunc(psu_ma);
      if (ak !== this._amps_key) {
        this._amps_key = ak;
        this.amps_labels = [(Math.round(amps * 10) / 10).toFixed(1) + " A", "OF " + (Math.trunc(psu_ma) / 1000).toFixed(1) + " A"];
        const w = display_width(get_font(FONT_BIG, BIG_PX).size(this.amps_labels[0])[0], this.amps_labels[1]);
        this.amps_rect = new Rect(this.rect.right - w, this.rect.y, w, this.rect.h);
      }
    }
    render(surface, master_t, bpm, is_playing, qmode, amps, psu_ma) {
      this.update_labels(master_t, bpm, amps, psu_ma);
      this.btn_master_play.label = is_playing ? "PAUSE" : "RUN";
      this.btn_master_play.is_active = is_playing;
      this.btn_tap.is_active = this.tempo_flash > 0;
      this.btn_quantize.label = QUANTIZE_LABELS[qmode] || QUANTIZE_LABELS.FREE;
      render_display(surface, this.clock_rect, this.clock_labels[0], is_playing ? DECK.text : DECK.text_dim, this.clock_labels[1], this.clock_slot);
      render_display(surface, this.bpm_rect, this.bpm_label, DECK.text, "BPM", this.bpm_slot);
      render_display(surface, this.amps_rect, this.amps_labels[0], DECK.amps, this.amps_labels[1]);
      for (const b of this.buttons) b.render(surface);
    }
  }

  const GAMMA = new Uint8Array(256); for (let i = 0; i < 256; i++) GAMMA[i] = Math.round(255 * (i / 255) ** 0.45);
  G.PREVIEW_GAMMA = GAMMA;
  class LEDStripPreview {
    constructor(rect, n) { this.rect = rect; this.led_count = n; this.diff = document.createElement("canvas"); this.dctx = this.diff.getContext("2d"); }
    render(surface, rgb) {
      const r = this.rect, radius = Math.floor(r.h / 2);
      draw.rect(surface, DECK.tube_bg, r, 0, radius);
      const n = rgb ? rgb.length / 3 : 0;
      if (n > 0) {
        if (this.diff.width !== n) { this.diff.width = n; this.diff.height = 1; }
        const img = this.dctx.createImageData(n, 1);
        for (let i = 0; i < n; i++) { img.data[i * 4] = GAMMA[rgb[i * 3]]; img.data[i * 4 + 1] = GAMMA[rgb[i * 3 + 1]]; img.data[i * 4 + 2] = GAMMA[rgb[i * 3 + 2]]; img.data[i * 4 + 3] = 255; }
        this.dctx.putImageData(img, 0, 0);
        const ix = r.x + radius, iw = Math.max(1, r.w - 2 * radius), th = Math.max(1, r.h - 12);
        const c = surface.ctx; c.save(); c.globalCompositeOperation = "lighter"; c.imageSmoothingEnabled = true;
        c.drawImage(this.diff, 0, 0, n, 1, ix, r.y + 6, iw, th);
        const cy = r.centery, pitch = iw / n;
        for (let i = 0; i < n; i++) {
          const R = img.data[i * 4], Gc = img.data[i * 4 + 1], B = img.data[i * 4 + 2];
          if (Math.max(R, Gc, B) > 24) { c.fillStyle = "rgb(" + R + "," + Gc + "," + B + ")"; c.fillRect(ix + Math.trunc((i + 0.5) * pitch) - 2, cy - 6, 4, 12); }
        }
        c.restore();
      }
      draw.rect(surface, DECK.tube_border, r, BORDER, radius);
    }
  }

  class GesturalLooperDeck {
    constructor(screen_w, screen_h, governor) {
      this.screen_w = screen_w; this.screen_h = screen_h; this.governor = governor;
      this.master_t = 0; this.bpm = 120; this.is_playing = true; this.quantize_mode = "1/16";
      this.active_touches = new Map(); this.active_track_idx = 0; this.touch_recording_active = new Map(); this._tap_history = [];
      this.top_bar = new TopBar(new Rect(EDGE, BAND_Y, screen_w - 2 * EDGE, BAND_H), {
        tap: () => this.handle_tap_tempo(), adjust: (d) => this.adjust_bpm(d), quantize: () => this.cycle_quantize_mode(),
        play: () => this.toggle_master_play(), restart: () => this.restart_master_clock(), clear_all: () => this.clear_all_tracks() });
      this.track_rows = [];
      for (let i = 0; i < 4; i++) this.track_rows.push(new TrackRow(i, "TRACK " + (i + 1), new Rect(EDGE, ROW_Y0 + i * ROW_PITCH, screen_w - 2 * EDGE, ROW_H), TRACK_COLORS[i], (id, a) => this.handle_track_action(id, a)));
      this.led_preview = new LEDStripPreview(new Rect(EDGE, LED_Y, screen_w - 2 * EDGE, LED_H), governor.led_count);
      this.governed_rgb = new Uint8Array(governor.led_count * 3); this.current_amps = 0; this.current_scale = 1;
      this.composite = new Float32Array(governor.led_count * 4);
    }
    get tracks() { return this.track_rows.map((r) => r.track); }
    all_buttons() { let b = this.top_bar.buttons.slice(); for (const r of this.track_rows) b = b.concat(r.buttons); return b; }
    toggle_master_play() { this.is_playing = !this.is_playing; }
    restart_master_clock() { this.master_t = 0; }
    clear_all_tracks() { for (const r of this.track_rows) r.track.clear(); }
    adjust_bpm(d) { this.bpm = clamp(Math.round((this.bpm + d) * 10) / 10, 30, 300); }
    handle_tap_tempo() {
      const now = PG.time.monotonic(); this.top_bar.trigger_tap_flash();
      const h = this._tap_history;
      if (h.length && now - h[h.length - 1] > 2.2) h.length = 0;
      h.push(now); if (h.length > 8) h.shift();
      if (h.length >= 2) {
        let s = 0; for (let i = 1; i < h.length; i++) s += h[i] - h[i - 1];
        const avg = s / (h.length - 1);
        if (avg > 0.05) this.bpm = clamp(Math.round(60 / avg * 10) / 10, 40, 240);
      }
    }
    cycle_quantize_mode() { const i = QUANTIZE_MODES.indexOf(this.quantize_mode); this.quantize_mode = QUANTIZE_MODES[(i + 1) % QUANTIZE_MODES.length]; }
    handle_track_action(id, action) {
      const track = this.track_rows[id].track; this.active_track_idx = id;
      if (action === "REC") { if (track.state === "RECORDING") track.finish_recording(); else track.start_recording(this.master_t); }
      else if (action === "OVERDUB") { if (track.state === "OVERDUBBING") track.finish_recording(); else track.start_overdubbing(this.master_t, this.bpm); }
      else if (action === "MUTE") track.muted = !track.muted;
      else if (action === "SOLO") track.soloed = !track.soloed;
      else if (action === "CLEAR") track.clear();
      else if (action === "BARS") track.bars = BAR_CYCLE[track.bars] || 4;
    }
    _quantize_time(t, bars) {
      const s = QUANTIZE_STEPS_PER_BAR[this.quantize_mode]; if (!s) return t;
      const total = Math.max(1, Math.trunc(bars)) * s;
      // Python round() is banker's rounding
      const x = t * total, fl = Math.floor(x), d = x - fl;
      const rn = d > 0.5 ? fl + 1 : d < 0.5 ? fl : (fl % 2 === 0 ? fl : fl + 1);
      return mod(rn / total, 1);
    }
    _record_sample(track, pos, width, mt) {
      const raw = track._raw_points, before = raw.length;
      track.add_touch_point(pos, width, mt === undefined ? this.master_t : mt, this.bpm);
      if (raw.length === before || !(this.quantize_mode in QUANTIZE_STEPS_PER_BAR)) return;
      const p = raw[raw.length - 1]; p.t = this._quantize_time(p.t, track.bars);
      for (let i = raw.length - 2; i >= 0; i--) if (Math.abs(raw[i].t - p.t) < 1e-9) { raw.splice(i, 1); break; }
    }
    static ribbon_width(v, pressure) { return clamp(0.04 + 0.14 * v * Math.max(0.5, pressure === undefined ? 1 : pressure), 0.02, 0.25); }
    _ribbon_sample(rect, x, y, p) {
      return [clamp((x - rect.x) / rect.w, 0, 1), GesturalLooperDeck.ribbon_width(clamp(1 - (y - rect.y) / rect.h, 0, 1), p)];
    }
    _on_touch_down(id, x, y, p) {
      if (y < FRAME_H) return;
      for (const b of this.all_buttons()) if (b.contains_point(x, y)) { b.on_press(); this.active_touches.set(id, { touch_id: id, start_pos: [x, y], curr_pos: [x, y], track_idx: -1, is_ribbon: false, button: b, pressure: 1, history: [] }); return; }
      for (const row of this.track_rows) {
        if (row.ribbon_rect.collidepoint(x, y)) {
          this.active_track_idx = row.track_id; const track = row.track;
          if (track.state === "EMPTY") { track.start_recording(this.master_t); this.touch_recording_active.set(id, true); }
          else if (track.state === "RECORDING" || track.state === "OVERDUBBING") this.touch_recording_active.set(id, true);
          if (track.state === "RECORDING" || track.state === "OVERDUBBING") { const [pn, wn] = this._ribbon_sample(row.ribbon_rect, x, y, p); this._record_sample(track, pn, wn); }
          this.active_touches.set(id, { touch_id: id, start_pos: [x, y], curr_pos: [x, y], track_idx: row.track_id, is_ribbon: true, button: null, pressure: p, history: [[x, y]] });
          return;
        }
      }
    }
    _on_touch_move(id, x, y, p) {
      const t = this.active_touches.get(id); if (!t) return;
      t.curr_pos = [x, y]; t.pressure = p; t.history.push([x, y]); if (t.history.length > 32) t.history.shift();
      if (t.is_ribbon) {
        const row = this.track_rows[t.track_idx], track = row.track;
        if (track.state === "RECORDING" || track.state === "OVERDUBBING") { const [pn, wn] = this._ribbon_sample(row.ribbon_rect, x, y, p); this._record_sample(track, pn, wn); }
      }
    }
    _on_touch_up(id) {
      const t = this.active_touches.get(id); if (!t) return;
      if (t.button) t.button.on_release();
      if (t.is_ribbon && this.touch_recording_active.get(id)) { this.track_rows[t.track_idx].track.finish_recording(); this.touch_recording_active.set(id, false); }
      this.active_touches.delete(id);
    }
    handle_event(e) {
      const W = this.screen_w, H = this.screen_h;
      if (e.type === PG.FINGERDOWN) this._on_touch_down(e.finger_id, Math.trunc(e.x * W), Math.trunc(e.y * H), 1);
      else if (e.type === PG.FINGERMOTION) this._on_touch_move(e.finger_id, Math.trunc(e.x * W), Math.trunc(e.y * H), 1);
      else if (e.type === PG.FINGERUP) this._on_touch_up(e.finger_id);
      else if (e.type === PG.MOUSEBUTTONDOWN && e.button === 1) this._on_touch_down(-1, e.pos[0], e.pos[1], 1);
      else if (e.type === PG.MOUSEMOTION && e.buttons && e.buttons[0]) this._on_touch_move(-1, e.pos[0], e.pos[1], 1);
      else if (e.type === PG.MOUSEBUTTONUP && e.button === 1) this._on_touch_up(-1);
    }
    update(dt) {
      if (this.is_playing) this.master_t += dt;
      this.top_bar.update(dt); for (const r of this.track_rows) r.update(dt);
      this._composite_led_frame();
    }
    _composite_led_frame() {
      const n = this.governor.led_count;
      if (this.composite.length !== n * 4) this.composite = new Float32Array(n * 4);
      const c = this.composite; c.fill(0);
      const solo = this.track_rows.some((r) => r.track.soloed);
      for (const row of this.track_rows) {
        const tb = row.track.render(this.master_t, this.bpm, n, solo);
        for (let i = 0; i < n; i++) {
          const o = i * 4, a = tb[o + 3];
          c[o] += tb[o] * a; c[o + 1] += tb[o + 1] * a; c[o + 2] += tb[o + 2] * a;
          if (a > c[o + 3]) c[o + 3] = a;
        }
      }
      for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) c[i * 4 + k] = clamp(c[i * 4 + k], 0, 1);
      const [g, amps, scale] = this.governor.govern_frame(c, 4);
      this.governed_rgb = g; this.current_amps = amps; this.current_scale = scale;
    }
    get_composite_frame() { return this.governed_rgb; }
    render(surface) {
      surface.fill(DECK.screen_bg);
      this.top_bar.render(surface, this.master_t, this.bpm, this.is_playing, this.quantize_mode, this.current_amps, this.governor.psu_ma);
      const touches = Array.from(this.active_touches.values());
      this.track_rows.forEach((row, i) => row.render(surface, this.master_t, this.bpm, i === this.active_track_idx, touches));
      this.led_preview.render(surface, this.governed_rgb);
    }
  }
  G.GesturalLooperDeck = GesturalLooperDeck;
})();
