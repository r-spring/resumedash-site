/* programs/gestural/ui/touch_keypad.py (SettingsDialog, NumericTouchKeypad) and widgets.SiliconeButton,
   ported: the SETUP dialog. Settings are kept in this browser; they set the simulated strip. */
(function () {
  "use strict";
  const G = window.GEST, T = G.T;
  const { Rect, draw } = PG;
  const clamp = G.clamp;
  Object.assign(T, {
    EMERALD_DIM: [8, 75, 42], EMERALD_DEEP: [5, 28, 18], EMERALD_MID: [8, 150, 82], AMBER_DEEP: [32, 18, 5], AMBER_MID: [200, 120, 10], AMBER_DIM: [110, 60, 8],
  });
  const brushedCache = new Map();
  T.create_brushed_aluminum = function (w, h, base, grain) {
    base = base || T.ALUMINUM_BASE; grain = grain || 7;
    const key = w + "x" + h + base;
    let s = brushedCache.get(key);
    if (!s) {
      s = new PG.Surface([w, h], false); s.fill(base);
      for (let y = 0; y < h; y++) {
        const seed = Number((BigInt(y) * 2654435761n) & 0xFFFFFFFFn);
        const v = (seed % (grain * 2 + 1)) - grain, grad = Math.trunc((0.5 - y / Math.max(1, h - 1)) * 10);
        draw.line(s, base.map((c) => clamp(c + v + grad, 0, 255)), [0, y], [w - 1, y]);
      }
      draw.line(s, T.ALUMINUM_HIGHLIGHT, [0, 0], [w - 1, 0]); draw.line(s, T.ALUMINUM_HIGHLIGHT, [0, 0], [0, h - 1]);
      draw.line(s, T.ALUMINUM_DARK, [0, h - 1], [w - 1, h - 1]); draw.line(s, T.ALUMINUM_DARK, [w - 1, 0], [w - 1, h - 1]);
      brushedCache.set(key, s);
    }
    return s;
  };

  class SiliconeButton {
    constructor(rect, label, led_color, on_click, led_active) { this.rect = new Rect(rect); this.label = label; this.led_color = led_color; this.on_click = on_click; this.led_active = !!led_active; this._pressed = false; }
    handle_event(e) {
      if (e.type === PG.MOUSEBUTTONDOWN && e.button === 1) { if (this.rect.collidepoint(e.pos)) { this._pressed = true; return true; } }
      else if (e.type === PG.MOUSEBUTTONUP && e.button === 1) { if (this._pressed) { this._pressed = false; if (this.rect.collidepoint(e.pos) && this.on_click) this.on_click(); return true; } }
      else if (e.type === PG.MOUSEMOTION) { if (this._pressed && !this.rect.collidepoint(e.pos)) this._pressed = false; }
      return false;
    }
    draw(s) {
      T.draw_recessed_groove(s, this.rect, T.ALUMINUM_GROOVE, 5, 2);
      const ys = this._pressed ? 2 : 0, br = new Rect(this.rect.left + 3, this.rect.top + 3 + ys, this.rect.width - 6, this.rect.height - 6 - (this._pressed ? 0 : 2));
      draw.rect(s, this._pressed ? T.ALUMINUM_DARK : T.ALUMINUM_MID, br, 0, 4);
      T.draw_metallic_bevel(s, br, this._pressed ? T.ALUMINUM_MID : T.ALUMINUM_LIGHT, this._pressed ? T.ALUMINUM_DARK : T.ALUMINUM_GROOVE, 1);
      if (this.label) {
        const ls = T.get_font("antonio", 13, true).render(this.label.toUpperCase(), true, this._pressed ? T.TEXT_MUTED : T.TEXT_PRIMARY);
        s.blit(ls, ls.get_rect({ center: [br.centerx, br.centery + 3] }));
      }
      const lc = [br.centerx, br.top + 6];
      if (this.led_active) T.draw_glow_circle(s, lc, 3, this.led_color, 8, 180);
      else { draw.circle(s, T.ALUMINUM_SLOT, lc, 3); draw.circle(s, T.ALUMINUM_DARK, lc, 3, 1); }
    }
  }

  class KeyButton {
    constructor(rect, label, value, type) { this.rect = new Rect(rect); this.label = label; this.value = value; this.btn_type = type || "digit"; this.pressed = false; }
    handle_event(e) {
      if (e.type === PG.MOUSEBUTTONDOWN && e.button === 1) { if (this.rect.collidepoint(e.pos)) { this.pressed = true; return true; } }
      else if (e.type === PG.MOUSEBUTTONUP && e.button === 1) { if (this.pressed) { this.pressed = false; return this.rect.collidepoint(e.pos); } }
      else if (e.type === PG.MOUSEMOTION) { if (this.pressed && !this.rect.collidepoint(e.pos)) this.pressed = false; }
      return false;
    }
    draw(s) {
      const p = this.pressed, dr = new Rect(this.rect.left, this.rect.top + (p ? 2 : 0), this.rect.width, this.rect.height - (p ? 0 : 2));
      let base, hi, lo, tc;
      if (this.btn_type === "confirm") { base = p ? T.EMERALD_DEEP : T.EMERALD_DIM; hi = T.EMERALD_CORE; lo = T.EMERALD_MID; tc = p ? T.WHITE : T.EMERALD_CORE; }
      else if (this.btn_type === "cancel") { base = p ? T.ALUMINUM_GROOVE : T.AMBER_DEEP; hi = T.AMBER_MID; lo = T.AMBER_DIM; tc = T.AMBER_CORE; }
      else if (this.btn_type === "action") { base = p ? T.ALUMINUM_MID : T.ALUMINUM_LIGHT; hi = T.ALUMINUM_HIGHLIGHT; lo = T.ALUMINUM_DARK; tc = T.TEXT_PRIMARY; }
      else { base = p ? T.ALUMINUM_DARK : T.ALUMINUM_MID; hi = T.ALUMINUM_LIGHT; lo = T.ALUMINUM_GROOVE; tc = T.TEXT_PRIMARY; }
      draw.rect(s, base, dr, 0, 4); T.draw_metallic_bevel(s, dr, hi, lo, 1);
      if (this.btn_type === "confirm" && !p) T.draw_glow_circle(s, [dr.centerx, dr.top + 5], 2, T.EMERALD_CORE, 6, 140);
      const short = this.label.length <= 2;
      const ts = T.get_font(short ? "mono" : "antonio", short ? 18 : 13, true).render(this.label, true, tc);
      s.blit(ts, ts.get_rect({ center: [dr.centerx, dr.centery + (p ? 1 : 0)] }));
    }
  }

  class NumericTouchKeypad {
    constructor(center, w, h) {
      this.width = w || 540; this.height = h || 500;
      this.rect = new Rect(center[0] - Math.floor(this.width / 2), center[1] - Math.floor(this.height / 2), this.width, this.height);
      this.is_open = false; this.title = "ENTER VALUE"; this.unit = ""; this.min_val = 1; this.max_val = 10000; this.current_str = "300"; this.on_confirm = null; this.keys = [];
      const px = 24, pt = 80, cw = Math.floor((this.width - px * 2 - 24) / 4), rh = 58, gap = 8;
      const grid = [[["7", "7", "digit"], ["8", "8", "digit"], ["9", "9", "digit"], ["BKSP", "backspace", "action"]],
        [["4", "4", "digit"], ["5", "5", "digit"], ["6", "6", "digit"], ["CLR", "clear", "action"]],
        [["1", "1", "digit"], ["2", "2", "digit"], ["3", "3", "digit"], ["MIN", "min", "action"]],
        [["0", "0", "digit"], ["MAX", "max", "action"], ["CANCEL", "cancel", "cancel"], ["OK", "confirm", "confirm"]]];
      grid.forEach((row, r) => row.forEach(([l, v, t], c) => this.keys.push(new KeyButton(new Rect(this.rect.left + px + c * (cw + gap), this.rect.top + pt + r * (rh + gap), cw, rh), l, v, t))));
      const qy = this.rect.top + pt + 4 * (rh + gap) + 6;
      ["-50", "-10", "+10", "+50"].forEach((l, i) => this.keys.push(new KeyButton(new Rect(this.rect.left + px + i * (cw + gap), qy, cw, 42), l, l, "action")));
    }
    open(init, min, max, title, unit, on_confirm) { this.title = title; this.unit = unit; this.min_val = min; this.max_val = max; this.current_str = String(clamp(init, min, max)); this.on_confirm = on_confirm; this.is_open = true; }
    close() { this.is_open = false; }
    handle_event(e) {
      if (!this.is_open) return false;
      if (e.type === PG.MOUSEBUTTONDOWN && e.button === 1 && !this.rect.collidepoint(e.pos)) { this._cancel(); return true; }
      if (e.type === PG.KEYDOWN) {
        if (e.key === "K_RETURN") { this._confirm(); return true; }
        if (e.key === "K_ESCAPE") { this._cancel(); return true; }
        if (e.key === "K_BACKSPACE") { this._back(); return true; }
        if (/^K_[0-9]$/.test(e.key)) { this._append(e.key.slice(2)); return true; }
      }
      for (const b of this.keys) { const was = b.pressed; if (b.handle_event(e)) { if (was && !b.pressed) this._action(b.value); return true; } }
      return true;
    }
    _action(v) {
      if (/^[0-9]$/.test(v)) this._append(v);
      else if (v === "backspace") this._back(); else if (v === "clear") this.current_str = "0";
      else if (v === "min") this.current_str = String(this.min_val); else if (v === "max") this.current_str = String(this.max_val);
      else if (v === "confirm") this._confirm(); else if (v === "cancel") this._cancel();
      else if (v[0] === "+" || v[0] === "-") this.current_str = String(clamp(parseInt(this.current_str || "0", 10) + parseInt(v, 10), this.min_val, this.max_val));
    }
    _append(c) { const n = (this.current_str === "0" || this.current_str === "") ? c : this.current_str + c; if (parseInt(n, 10) <= this.max_val) this.current_str = n; }
    _back() { this.current_str = this.current_str.length > 1 ? this.current_str.slice(0, -1) : "0"; }
    _confirm() { const v = clamp(parseInt(this.current_str || "0", 10), this.min_val, this.max_val); this.is_open = false; if (this.on_confirm) this.on_confirm(v); }
    _cancel() { this.is_open = false; }
    draw(s) {
      if (!this.is_open) return;
      const bd = new PG.Surface([s.w, s.h], true); bd.fill([0, 0, 0, 190]); s.blit(bd, [0, 0]);
      s.blit(T.create_brushed_aluminum(this.rect.width, this.rect.height), this.rect.topleft);
      T.draw_metallic_bevel(s, this.rect, T.BRASS_HIGHLIGHT, T.BRASS_DEEP, 2);
      for (const [bx, by] of [[10, 10], [this.rect.width - 10, 10], [10, this.rect.height - 10], [this.rect.width - 10, this.rect.height - 10]]) {
        const cx = this.rect.left + bx, cy = this.rect.top + by; draw.circle(s, T.BRASS_SHADOW, [cx, cy], 4); draw.circle(s, T.BRASS_HIGHLIGHT, [cx - 1, cy - 1], 2);
      }
      s.blit(T.get_font("antonio", 15, true).render(this.title.toUpperCase(), true, T.BRASS_HIGHLIGHT), [this.rect.left + 24, this.rect.top + 14]);
      const dr = new Rect(this.rect.left + 24, this.rect.top + 34, this.rect.width - 48, 38);
      T.draw_recessed_groove(s, dr, T.ALUMINUM_GROOVE, 4, 2);
      const vs = T.get_font("mono", 22, true).render((this.current_str + " " + this.unit).trim(), true, T.CYAN_CORE);
      s.blit(vs, vs.get_rect({ right: dr.right - 12, centery: dr.centery }));
      const hs = T.get_font("mono", 10, false).render("[" + this.min_val + " to " + this.max_val + "]", true, T.TEXT_DIM);
      s.blit(hs, hs.get_rect({ left: dr.left + 10, centery: dr.centery }));
      for (const k of this.keys) k.draw(s);
    }
  }

  const ORDERS = ["GRB", "RGB", "BGR", "BRG", "GBR", "RBG"];
  class SettingsDialog {
    constructor(center, on_save, app) {
      this.width = 980; this.height = 580; this.app = app;
      this.rect = new Rect(center[0] - 490, center[1] - 290, 980, 580);
      this.on_save = on_save; this.is_open = false; this.status_message = ""; this.status_time = 0;
      this.led_count = 300; this.psu_ma = 7500; this.color_order = "GRB"; this.max_ma_per_led = 50; this.headroom = 0.94;
      this.keypad = new NumericTouchKeypad(center);
      const r = this.rect, b = (rect, label, col, fn, lit) => new SiliconeButton(rect, label, col, fn, lit);
      this.buttons = [b(new Rect(r.right - 44, r.top + 10, 34, 30), "X", T.AMBER_CORE, () => this.close())];
      const y1 = r.top + 114;
      this.buttons.push(b(new Rect(r.left + 320, y1, 110, 36), "KEYPAD", T.CYAN_CORE, () => this.keypad.open(this.led_count, 1, G.config.MAX_LED_COUNT, "SET ACTIVE LED STRIP COUNT", "LEDs", (v) => { this.led_count = clamp(v, 1, G.config.MAX_LED_COUNT); })));
      [["-50", -50], ["-10", -10], ["+10", 10], ["+50", 50]].forEach(([t, d], i) => this.buttons.push(b(new Rect(r.left + 440 + i * 62, y1, 54, 36), t, T.CYAN_CORE, () => { this.led_count = clamp(this.led_count + d, 1, G.config.MAX_LED_COUNT); })));
      [60, 144, 300, 600].forEach((c, i) => this.buttons.push(b(new Rect(r.left + 696 + i * 62, y1, 54, 36), String(c), T.CYAN_CORE, () => { this.led_count = c; })));
      const y2 = r.top + 224;
      this.buttons.push(b(new Rect(r.left + 320, y2, 110, 36), "KEYPAD", T.AMBER_CORE, () => this.keypad.open(this.psu_ma, 500, 8000, "SET POWER SUPPLY CAPACITY (MILLIAMPS)", "mA", (v) => { this.psu_ma = clamp(v, 500, 8000); })));
      [["3.0A", 3000], ["5.0A", 5000], ["7.5A", 7500], ["8.0A", 8000]].forEach(([t, m], i) => this.buttons.push(b(new Rect(r.left + 440 + i * 76, y2, 68, 36), t, T.AMBER_CORE, () => { this.psu_ma = m; })));
      const fy = r.bottom - 60;
      this.buttons.push(b(new Rect(r.right - 240, fy, 210, 44), "SAVE & APPLY", T.EMERALD_CORE, () => this.save(), true));
      this.buttons.push(b(new Rect(r.left + 30, fy, 170, 44), "DEFAULTS", T.AMBER_CORE, () => this.reset_defaults()));
      this.buttons.push(b(new Rect(r.left + 215, fy, 140, 44), "CANCEL", T.ALUMINUM_HIGHLIGHT, () => this.close()));
    }
    load() { const a = this.app; if (a) { this.led_count = a.governor.led_count; this.psu_ma = a.governor.psu_ma; this.color_order = a.color_order; } }
    open() { this.load(); this.is_open = true; this.status_message = ""; }
    close() { this.is_open = false; if (this.keypad.is_open) this.keypad.close(); }
    reset_defaults() { this.led_count = 300; this.psu_ma = 7500; this.color_order = "GRB"; this.status_message = "Values reset to system defaults"; this.status_time = PG.time.monotonic(); }
    save() {
      const d = { led_count: this.led_count, psu_ma: this.psu_ma, color_order: this.color_order, max_ma_per_led: this.max_ma_per_led, headroom: this.headroom };
      this.status_message = "Settings saved to settings.json"; this.status_time = PG.time.monotonic();
      if (this.on_save) this.on_save(d);
    }
    handle_event(e) {
      if (!this.is_open) return false;
      if (this.keypad.is_open) return this.keypad.handle_event(e);
      if (e.type === PG.MOUSEBUTTONDOWN && e.button === 1 && !this.rect.collidepoint(e.pos)) { this.close(); return true; }
      if (e.type === PG.KEYDOWN && e.key === "K_ESCAPE") { this.close(); return true; }
      if (e.type === PG.MOUSEBUTTONDOWN && e.button === 1) {
        for (let i = 0; i < ORDERS.length; i++) if (new Rect(this.rect.left + 30 + i * 102, this.rect.top + 338, 90, 38).collidepoint(e.pos)) { this.color_order = ORDERS[i]; return true; }
      }
      for (const b of this.buttons) if (b.handle_event(e)) return true;
      return true;
    }
    draw(s) {
      if (!this.is_open) return;
      const r = this.rect;
      const bd = new PG.Surface([s.w, s.h], true); bd.fill([0, 0, 0, 180]); s.blit(bd, [0, 0]);
      s.blit(T.create_brushed_aluminum(r.width, r.height), r.topleft);
      T.draw_metallic_bevel(s, r, T.BRASS_HIGHLIGHT, T.BRASS_DEEP, 2);
      s.blit(T.get_font("antonio", 20, true).render("HARDWARE & SAFETY GOVERNOR SETTINGS", true, T.BRASS_HIGHLIGHT), [r.left + 30, r.top + 16]);
      s.blit(T.get_font("mono", 11, false).render("Touchscreen parameters for WS2812B SPI driver and linear power governor", true, T.TEXT_MUTED), [r.left + 30, r.top + 42]);
      draw.line(s, T.BRASS_SHADOW, [r.left + 24, r.top + 64], [r.right - 24, r.top + 64], 1);
      const fl = T.get_font("antonio", 15, true), fv = T.get_font("mono", 18, true), fm = T.get_font("mono", 11, false);
      const s1 = r.top + 80;
      s.blit(fl.render("LED STRIP COUNT", true, T.TEXT_PRIMARY), [r.left + 30, s1]);
      const lw = new Rect(r.left + 30, s1 + 28, 270, 48); T.draw_recessed_groove(s, lw, T.ALUMINUM_GROOVE, 4, 2);
      s.blit(fv.render(this.led_count + " PIXELS", true, T.CYAN_CORE), [lw.left + 16, lw.top + 12]);
      const worst = this.led_count * this.max_ma_per_led / 1000;
      s.blit(fm.render("Pixel limit before supply scaling: " + worst.toFixed(2) + " A (" + this.max_ma_per_led.toFixed(0) + " mA per pixel)", true, T.TEXT_MUTED), [r.left + 30, s1 + 82]);
      const s2 = r.top + 190;
      s.blit(fl.render("POWER SUPPLY CAPACITY", true, T.TEXT_PRIMARY), [r.left + 30, s2]);
      const pw = new Rect(r.left + 30, s2 + 28, 270, 48); T.draw_recessed_groove(s, pw, T.ALUMINUM_GROOVE, 4, 2);
      s.blit(fv.render(this.psu_ma + " mA (" + (this.psu_ma / 1000).toFixed(1) + " A)", true, T.AMBER_CORE), [pw.left + 16, pw.top + 12]);
      const bma = this.psu_ma * this.headroom;
      s.blit(fm.render("Safe budget: " + bma.toFixed(0) + " mA (" + (bma / 1000).toFixed(2) + " A with " + Math.trunc(this.headroom * 100) + "% headroom)", true, T.TEXT_MUTED), [r.left + 30, s2 + 82]);
      const gov = worst * 1000 > bma;
      s.blit(fm.render(gov ? "GOVERNOR ACTIVE: Linear scaling protects PSU during full white spikes" : "HEADROOM VERIFIED: Power supply handles 100% white without throttling", true, gov ? T.AMBER_CORE : T.EMERALD_CORE), [r.left + 30, s2 + 100]);
      const s3 = r.top + 310;
      s.blit(fl.render("SUBPIXEL COLOR ORDER", true, T.TEXT_PRIMARY), [r.left + 30, s3]);
      ORDERS.forEach((o, i) => {
        const pr = new Rect(r.left + 30 + i * 102, s3 + 28, 90, 38), act = o === this.color_order;
        draw.rect(s, act ? T.ALUMINUM_BASE : T.ALUMINUM_MID, pr, 0, 4);
        T.draw_metallic_bevel(s, pr, act ? T.BRASS_HIGHLIGHT : T.ALUMINUM_LIGHT, act ? T.BRASS_SHADOW : T.ALUMINUM_GROOVE, act ? 2 : 1);
        if (act) T.draw_glow_circle(s, [pr.left + 12, pr.centery], 3, T.CYAN_CORE, 8, 160);
        const ts = fv.render(o, true, act ? T.CYAN_CORE : T.TEXT_MUTED);
        s.blit(ts, ts.get_rect({ center: [pr.centerx + (act ? 18 : 0), pr.centery] }));
      });
      s.blit(fm.render("(Standard WS2812B is GRB; WS2811 / WS2813 is usually RGB)", true, T.TEXT_DIM), [r.left + 30, s3 + 72]);
      if (this.status_message && PG.time.monotonic() - this.status_time < 3.5) s.blit(fm.render(this.status_message.toUpperCase(), true, T.EMERALD_CORE), [r.left + 380, r.bottom - 46]);
      for (const b of this.buttons) b.draw(s);
      if (this.keypad.is_open) this.keypad.draw(s);
    }
  }
  G.SettingsDialog = SettingsDialog;
})();
