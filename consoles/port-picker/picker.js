/* programs/picker/main.py, ported: title, one button per console, BACK, FLIP SCREEN. */
(function () {
  "use strict";
  const { Rect, draw } = PG;
  const FONT_FILE = "ChakraPetch-Bold.ttf", FONT_SIZE = 36, TITLE_SIZE = 48;
  const PAD_X = 28, PAD_Y = 16, GAP = 20, MARGIN = 40;
  const BACK = "back", FLIP = "_flip", FLIP_LABEL = "FLIP SCREEN";
  const BG = [8, 10, 14], FILL = [18, 22, 30], EDGE = [120, 150, 190], TEXT = [220, 232, 245], PRESSED = [48, 64, 88];
  const CURRENT_FILL = [30, 84, 120], CURRENT_EDGE = [150, 210, 255];
  const IDLE_TIMEOUT_S = 60.0;
  const PORTED = window.PICKER_PORTED || {};

  function layout(names, font, size) {
    const [w] = size;
    const top = MARGIN + PG.Font(FONT_FILE, TITLE_SIZE).get_height() + GAP * 2;
    const row_h = font.get_height() + 2 * PAD_Y;
    const rows = []; let cur = [], cur_w = 0;
    for (const name of names) {
      const bw = font.size(MULTI.label(name))[0] + 2 * PAD_X;
      if (cur.length && cur_w + GAP + bw > w - 2 * MARGIN) { rows.push(cur); cur = []; cur_w = 0; }
      cur_w += bw + (cur.length ? GAP : 0);
      cur.push([name, MULTI.label(name), bw]);
    }
    if (cur.length) rows.push(cur);
    const items = []; let y = top;
    for (const row of rows) {
      let x = Math.floor((w - (row.reduce((s, i) => s + i[2], 0) + GAP * (row.length - 1))) / 2);
      for (const [key, text, bw] of row) { items.push([key, text, new Rect(x, y, bw, row_h)]); x += bw + GAP; }
      y += row_h + GAP;
    }
    const bw = font.size("BACK")[0] + 2 * PAD_X, fw = font.size(FLIP_LABEL)[0] + 2 * PAD_X;
    const x = Math.floor((w - (bw + GAP + fw)) / 2);
    items.push([BACK, "BACK", new Rect(x, y + GAP, bw, row_h)]);
    items.push([FLIP, FLIP_LABEL, new Rect(x + bw + GAP, y + GAP, fw, row_h)]);
    return items;
  }

  class Picker {
    constructor(screen, from_program) {
      this.size = [1920, 720];
      this.screen = screen;
      this.from_program = from_program;
      this._down = new Map();
      this._last_touch = PG.time.monotonic();
      this.corner = new MULTI.CornerCode(this.size);
      this.flip = new MULTI.Flip(this.size);
      this.font = PG.Font(FONT_FILE, FONT_SIZE);
      this.title_font = PG.Font(FONT_FILE, TITLE_SIZE);
      this.items = layout(MULTI.PROGRAMS, this.font, this.size);
      this.note = ""; this.note_t = 0;
      this.left = false;
    }
    key_at(pos) { for (const [key, , rect] of this.items) if (rect.collidepoint(pos)) return key; return null; }
    handle_event(event) {
      event = this.flip.event(event);
      let pos, pointer, down;
      if (event.type === PG.FINGERDOWN || event.type === PG.FINGERUP) {
        const [w, h] = this.size;
        pos = [Math.min(w - 1, Math.max(0, Math.trunc(event.x * w))), Math.min(h - 1, Math.max(0, Math.trunc(event.y * h)))];
        pointer = "f" + event.finger_id; down = event.type === PG.FINGERDOWN;
      } else if ((event.type === PG.MOUSEBUTTONDOWN || event.type === PG.MOUSEBUTTONUP) && event.button === 1 && !event.touch) {
        pos = event.pos; pointer = "mouse"; down = event.type === PG.MOUSEBUTTONDOWN;
      } else return;
      this._last_touch = PG.time.monotonic();
      if (down && this.corner.tap(pos, this._last_touch)) {
        this.say("The system menu (four taps top left) is not part of the browser port.");
        return;
      }
      if (down) { this._down.set(pointer, this.key_at(pos)); return; }
      const started = this._down.has(pointer) ? this._down.get(pointer) : null;
      this._down.delete(pointer);
      if (started !== null && this.key_at(pos) === started) {
        if (started === FLIP) { this.flip.toggle(); this._down.clear(); return; }
        this.choose(started === BACK ? this.from_program : started);
      }
    }
    say(text) { this.note = text; this.note_t = PG.time.monotonic(); }
    choose(program) {
      if (!program) { this.say("Open a console from here; BACK returns to the console you came from."); return; }
      if (!PORTED[program]) { this.say(MULTI.label(program) + " is not ported to the browser yet."); return; }
      this.left = true;
      window.location.href = MULTI.portHref(program);
    }
    render() {
      const s = this.screen;
      s.fill(BG);
      const title = this.title_font.render("CONSOLES", true, TEXT);
      s.blit(title, title.get_rect({ midtop: [Math.floor(this.size[0] / 2), MARGIN] }));
      const pressed = new Set(this._down.values());
      for (const [key, text, rect] of this.items) {
        const here = key === this.from_program;
        const fill = pressed.has(key) ? PRESSED : here ? CURRENT_FILL : FILL;
        draw.rect(s, fill, rect, 0, 8);
        draw.rect(s, here ? CURRENT_EDGE : EDGE, rect, 2, 8);
        const surf = this.font.render(text, true, TEXT);
        s.blit(surf, surf.get_rect({ center: rect.center }));
      }
      // Browser port only: a short line when a choice cannot be followed here.
      if (this.note && PG.time.monotonic() - this.note_t < 4) {
        const f = PG.Font("ChakraPetch-Regular.ttf", 28);
        const t = f.render(this.note, true, [150, 210, 255]);
        s.blit(t, t.get_rect({ midbottom: [960, 700] }));
      }
      this.flip.present(s);
    }
    step() {
      for (const e of PG.event.get()) this.handle_event(e);
      if (this.from_program && PG.time.monotonic() - this._last_touch >= IDLE_TIMEOUT_S && !this.left) {
        this._last_touch = PG.time.monotonic();
        this.choose(this.from_program);       // 60 s without a touch: back to the console we came from
      }
      this.render();
    }
  }

  PG.fontsReady.then(() => {
    const shell = PG.mountShell({ stripHeight: 120 });
    const from = MULTI.queryFrom();
    const app = new Picker(shell.screen, MULTI.PROGRAMS.includes(from) ? from : "");
    window.__app = app;
    const strip = new PG.StripView(shell.stripCanvas, "STRIP BLANKED BY THE LAUNCHER (THE PICKER DRIVES NO LEDS)");
    const dark = new Uint8Array(300 * 3);
    PG.run(() => { app.step(); strip.draw(dark, 300); }, 30);
  });
})();
