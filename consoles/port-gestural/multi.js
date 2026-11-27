/* multi.js: the shared Multi Console pieces every console uses (multi/switch_button.py, flip.py,
   corner_code.py, handover.py), ported for the browser. */
(function () {
  "use strict";
  const M = {};
  window.MULTI = M;
  M.SCREEN_SIZE = [1920, 720];
  M.LABELS = { gestural: "GESTURAL", little_painter: "LITTLE PAINTER", engine_bay: "ENGINE BAY", helm_desk: "HELM DESK", studio: "STUDIO", drawn_light: "DRAWN LIGHT" };
  // programs/ folders with a __main__.py, sorted, without picker and system (handover.discover_programs)
  M.PROGRAMS = ["drawn_light", "engine_bay", "gestural", "helm_desk", "playground", "studio", "little_painter"];
  M.label = (name) => M.LABELS[name] || name.replace(/_/g, " ").toUpperCase();
  M.SLUGS = { drawn_light: "drawn-light", engine_bay: "engine-bay", gestural: "gestural", helm_desk: "helm-desk", playground: "deck", studio: "studio", little_painter: "little-painter", picker: "picker" };
  M.portHref = (name, from) => "../port-" + M.SLUGS[name] + "/index.html" + (from ? "?from=" + encodeURIComponent(from) : "");
  // The console's CONSOLES button (exit 42) opens the picker, which remembers where we came from.
  M.openPicker = (fromProgram) => { window.location.href = M.portHref("picker", fromProgram); };

  // ---- multi/switch_button.py
  M.SWITCH_LABEL = "CONSOLES";
  const FILL = [18, 22, 30], EDGE = [120, 150, 190], TEXT = [220, 232, 245], PRESSED = [48, 64, 88];
  M.SwitchButton = class {
    constructor(program, rect, o) {
      o = o || {};
      this.rect = new PG.Rect(rect);
      this.font_size = o.font_size || 15; this.font_file = o.font_file || "SpaceMono-Bold.ttf";
      this.fill = o.fill || FILL; this.edge = o.edge || EDGE; this.text_color = o.text_color || TEXT;
      this.radius = o.radius === undefined ? 8 : o.radius;
      this.target = "picker"; this.label = M.SWITCH_LABEL; this._down = new Set(); this._text = null;
    }
    _render_text() {
      if (!this._text) { this._font = PG.Font(this.font_file, this.font_size); this._text = this._font.render(this.label, true, this.text_color); }
      return this._text;
    }
    draw(surface) {
      PG.draw.rect(surface, this._down.size ? PRESSED : this.fill, this.rect, 0, this.radius);
      PG.draw.rect(surface, this.edge, this.rect, 2, this.radius);
      const t = this._render_text();
      surface.blit(t, t.get_rect({ center: this.rect.center }));
    }
    press(pointer, pos) { if (this.rect.collidepoint(pos)) { this._down.add(pointer); return true; } return false; }
    release(pointer, pos) { if (!this._down.has(pointer)) return false; this._down.delete(pointer); return this.rect.collidepoint(pos); }
    owns(pointer) { return this._down.has(pointer); }
    cancel(pointer) { if (pointer === undefined) this._down.clear(); else this._down.delete(pointer); }
  };

  // ---- multi/flip.py: one shared upside-down setting (kept in this browser only)
  const FLIP_KEY = "multi_console.display.flipped";
  M.Flip = class {
    constructor(size) {
      this.size = size || M.SCREEN_SIZE;
      this.on = false;
      try { this.on = window.localStorage.getItem(FLIP_KEY) === "1"; } catch (e) { this.on = false; }
    }
    pos(p) { if (!this.on) return p; return [this.size[0] - 1 - p[0], this.size[1] - 1 - p[1]]; }
    event(e) {
      if (!this.on) return e;
      const t = e.type;
      if (t === PG.FINGERDOWN || t === PG.FINGERUP || t === PG.FINGERMOTION) return Object.assign({}, e, { x: 1 - e.x, y: 1 - e.y });
      if (t === PG.MOUSEBUTTONDOWN || t === PG.MOUSEBUTTONUP || t === PG.MOUSEMOTION) {
        const d = Object.assign({}, e, { pos: this.pos(e.pos) });
        if (e.rel) d.rel = [-e.rel[0], -e.rel[1]];
        return d;
      }
      return e;
    }
    toggle() { this.on = !this.on; try { window.localStorage.setItem(FLIP_KEY, this.on ? "1" : "0"); } catch (e) { /* not kept */ } }
    present(screen) {
      if (!this.on) return;
      const f = PG.transform.flip(screen, true, true);
      screen.ctx.save(); screen.ctx.globalCompositeOperation = "copy"; screen.ctx.drawImage(f.canvas, 0, 0); screen.ctx.restore();
    }
  };

  // ---- multi/corner_code.py: four quick taps top left (the system menu, which is not ported)
  M.CornerCode = class {
    constructor(size, corner_px, taps, gap_s, total_s, corner) {
      this.size = size || M.SCREEN_SIZE; this.corner_px = corner_px || 220; this.taps = taps || 4;
      this.gap_s = gap_s || 1.5; this.total_s = total_s || 5.0; this.corner = corner || "tl"; this.reset();
    }
    reset() { this._count = 0; this._start = null; this._last = null; }
    inside(p) { if (p[0] >= this.corner_px) return false; return this.corner === "tl" ? p[1] < this.corner_px : p[1] >= this.size[1] - this.corner_px; }
    tap(p, t) {
      if (this._last !== null && (t - this._last > this.gap_s || t - this._start > this.total_s)) this.reset();
      if (this.inside(p)) {
        if (this._start === null) this._start = t;
        this._last = t; this._count += 1;
        if (this._count >= this.taps) { this.reset(); return true; }
        return false;
      }
      this.reset(); return false;
    }
  };

  M.queryFrom = () => { try { return new URLSearchParams(window.location.search).get("from") || ""; } catch (e) { return ""; } };
})();
