/* pg.js: a small pygame look-alike on Canvas 2D, so the console drawing code can be ported line by line.
   Browser port of the Pygame consoles; the LED strip is simulated. */
(function () {
  "use strict";
  const PG = {};
  window.PG = PG;

  // ---------------------------------------------------------------- colours
  function rgba(c, opaque) {
    if (typeof c === "string") return c;
    const a = (c.length > 3 && !opaque) ? Math.max(0, Math.min(255, c[3])) / 255 : 1;
    return "rgba(" + (c[0] | 0) + "," + (c[1] | 0) + "," + (c[2] | 0) + "," + a + ")";
  }
  PG.rgba = rgba;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  PG.clamp = clamp;

  // ---------------------------------------------------------------- Rect
  class Rect {
    constructor(a, b, c, d) {
      if (a instanceof Rect) { this.x = a.x; this.y = a.y; this.w = a.w; this.h = a.h; return; }
      if (Array.isArray(a) && a.length === 4) { [a, b, c, d] = a; }
      else if (Array.isArray(a) && Array.isArray(b)) { d = b[1]; c = b[0]; b = a[1]; a = a[0]; }
      this.x = Math.trunc(a || 0); this.y = Math.trunc(b || 0);
      this.w = Math.trunc(c || 0); this.h = Math.trunc(d || 0);
    }
    get left() { return this.x; } set left(v) { this.x = Math.trunc(v); }
    get top() { return this.y; } set top(v) { this.y = Math.trunc(v); }
    get width() { return this.w; } set width(v) { this.w = Math.trunc(v); }
    get height() { return this.h; } set height(v) { this.h = Math.trunc(v); }
    get right() { return this.x + this.w; } set right(v) { this.x = Math.trunc(v) - this.w; }
    get bottom() { return this.y + this.h; } set bottom(v) { this.y = Math.trunc(v) - this.h; }
    get centerx() { return this.x + Math.floor(this.w / 2); } set centerx(v) { this.x = Math.trunc(v) - Math.floor(this.w / 2); }
    get centery() { return this.y + Math.floor(this.h / 2); } set centery(v) { this.y = Math.trunc(v) - Math.floor(this.h / 2); }
    get center() { return [this.centerx, this.centery]; } set center(p) { this.centerx = p[0]; this.centery = p[1]; }
    get topleft() { return [this.x, this.y]; } set topleft(p) { this.x = Math.trunc(p[0]); this.y = Math.trunc(p[1]); }
    get topright() { return [this.right, this.y]; } set topright(p) { this.right = p[0]; this.top = p[1]; }
    get bottomleft() { return [this.x, this.bottom]; } set bottomleft(p) { this.left = p[0]; this.bottom = p[1]; }
    get bottomright() { return [this.right, this.bottom]; } set bottomright(p) { this.right = p[0]; this.bottom = p[1]; }
    get midtop() { return [this.centerx, this.y]; } set midtop(p) { this.centerx = p[0]; this.top = p[1]; }
    get midbottom() { return [this.centerx, this.bottom]; } set midbottom(p) { this.centerx = p[0]; this.bottom = p[1]; }
    get midleft() { return [this.x, this.centery]; } set midleft(p) { this.left = p[0]; this.centery = p[1]; }
    get midright() { return [this.right, this.centery]; } set midright(p) { this.right = p[0]; this.centery = p[1]; }
    get size() { return [this.w, this.h]; } set size(p) { this.w = Math.trunc(p[0]); this.h = Math.trunc(p[1]); }
    copy() { return new Rect(this.x, this.y, this.w, this.h); }
    move(dx, dy) { if (Array.isArray(dx)) { dy = dx[1]; dx = dx[0]; } return new Rect(this.x + dx, this.y + dy, this.w, this.h); }
    move_ip(dx, dy) { if (Array.isArray(dx)) { dy = dx[1]; dx = dx[0]; } this.x += Math.trunc(dx); this.y += Math.trunc(dy); }
    inflate(dx, dy) {
      if (Array.isArray(dx)) { dy = dx[1]; dx = dx[0]; }
      dx = Math.trunc(dx); dy = Math.trunc(dy);
      // pygame: x -= dx // 2 (floor division)
      return new Rect(this.x - Math.floor(dx / 2), this.y - Math.floor(dy / 2), this.w + dx, this.h + dy);
    }
    inflate_ip(dx, dy) { const r = this.inflate(dx, dy); Object.assign(this, { x: r.x, y: r.y, w: r.w, h: r.h }); }
    collidepoint(x, y) {
      if (Array.isArray(x)) { y = x[1]; x = x[0]; }
      return x >= this.x && x < this.x + this.w && y >= this.y && y < this.y + this.h;
    }
    colliderect(o) { return this.x < o.x + o.w && o.x < this.x + this.w && this.y < o.y + o.h && o.y < this.y + this.h && this.w > 0 && this.h > 0 && o.w > 0 && o.h > 0; }
    contains(o) { return o.x >= this.x && o.y >= this.y && o.right <= this.right && o.bottom <= this.bottom; }
    clip(o) {
      const x = Math.max(this.x, o.x), y = Math.max(this.y, o.y);
      const r = Math.min(this.right, o.right), b = Math.min(this.bottom, o.bottom);
      if (r <= x || b <= y) return new Rect(this.x, this.y, 0, 0);
      return new Rect(x, y, r - x, b - y);
    }
    union(o) {
      const x = Math.min(this.x, o.x), y = Math.min(this.y, o.y);
      return new Rect(x, y, Math.max(this.right, o.right) - x, Math.max(this.bottom, o.bottom) - y);
    }
    clamp(o) {
      const r = this.copy();
      if (r.w >= o.w) r.x = o.centerx - Math.floor(r.w / 2); else if (r.x < o.x) r.x = o.x; else if (r.right > o.right) r.right = o.right;
      if (r.h >= o.h) r.y = o.centery - Math.floor(r.h / 2); else if (r.y < o.y) r.y = o.y; else if (r.bottom > o.bottom) r.bottom = o.bottom;
      return r;
    }
    fit(o) {
      const s = Math.max(this.w / o.w, this.h / o.h);
      const w = Math.trunc(this.w / s), h = Math.trunc(this.h / s);
      return new Rect(o.x + Math.floor((o.w - w) / 2), o.y + Math.floor((o.h - h) / 2), w, h);
    }
    toArray() { return [this.x, this.y, this.w, this.h]; }
    apply(kw) { if (kw) for (const k in kw) this[k] = kw[k]; return this; }
  }
  PG.Rect = Rect;
  const R = (r) => (r instanceof Rect ? r : new Rect(r));
  PG.R = R;

  // ---------------------------------------------------------------- Surface
  class Surface {
    constructor(size, srcalpha, _shared) {
      const w = Math.max(0, Math.trunc(size[0])), h = Math.max(0, Math.trunc(size[1]));
      this.w = w; this.h = h;
      this.srcalpha = !!srcalpha;
      this.alpha = null;
      this.ox = 0; this.oy = 0;
      if (_shared) { this.canvas = _shared.canvas; this.ctx = _shared.ctx; return; }
      this.canvas = document.createElement("canvas");
      this.canvas.width = Math.max(1, w); this.canvas.height = Math.max(1, h);
      this.ctx = this.canvas.getContext("2d");
      this.ctx.save();
      this._clip = null;
      if (!this.srcalpha) { this.ctx.fillStyle = "#000"; this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height); }
    }
    static fromCanvas(canvas, srcalpha) {
      const s = new Surface([canvas.width, canvas.height], srcalpha, { canvas: canvas, ctx: canvas.getContext("2d") });
      s.ctx.save(); s._clip = null; return s;
    }
    get_width() { return this.w; }
    get_height() { return this.h; }
    get_size() { return [this.w, this.h]; }
    get_rect(kw) { return new Rect(0, 0, this.w, this.h).apply(kw); }
    convert() { return this; }
    convert_alpha() { return this; }
    set_alpha(a) { this.alpha = a == null ? null : clamp(a, 0, 255); }
    get_alpha() { return this.alpha == null ? 255 : this.alpha; }
    set_colorkey() { }
    get_flags() { return this.srcalpha ? PG.SRCALPHA : 0; }
    set_clip(r) {
      this._clip = r ? R(r).clip(new Rect(0, 0, this.w, this.h)) : null;
      const c = this.ctx; c.restore(); c.save();
      if (this._clip) { c.beginPath(); c.rect(this._clip.x + this.ox, this._clip.y + this.oy, this._clip.w, this._clip.h); c.clip(); }
    }
    get_clip() { return this._clip ? this._clip.copy() : new Rect(0, 0, this.w, this.h); }
    fill(color, rect) {
      let r = rect ? R(rect) : new Rect(0, 0, this.w, this.h);
      const c = this.ctx;
      if (r.w <= 0 || r.h <= 0) return r;
      c.save(); c.translate(this.ox, this.oy);
      if (this.srcalpha) { c.clearRect(r.x, r.y, r.w, r.h); c.fillStyle = rgba(color); }
      else c.fillStyle = rgba(color, true);
      c.globalAlpha = 1; c.fillRect(r.x, r.y, r.w, r.h);
      c.restore();
      return r;
    }
    blit(src, dest, area, flags) {
      if (!src || src.w <= 0 || src.h <= 0) return new Rect(0, 0, 0, 0);
      let dx, dy;
      if (dest instanceof Rect) { dx = dest.x; dy = dest.y; } else if (dest.length === 4) { dx = dest[0]; dy = dest[1]; } else { dx = dest[0]; dy = dest[1]; }
      dx = Math.trunc(dx); dy = Math.trunc(dy);
      let sx = 0, sy = 0, sw = src.w, sh = src.h;
      if (area) { const a = R(area).clip(new Rect(0, 0, src.w, src.h)); sx = a.x; sy = a.y; sw = a.w; sh = a.h; }
      if (sw <= 0 || sh <= 0) return new Rect(dx, dy, 0, 0);
      const c = this.ctx;
      c.save();
      c.globalAlpha = src.alpha == null ? 1 : src.alpha / 255;
      if (flags === PG.BLEND_ADD || flags === PG.BLEND_RGB_ADD) c.globalCompositeOperation = "lighter";
      else if (flags === PG.BLEND_MULT || flags === PG.BLEND_RGB_MULT || flags === PG.BLEND_RGBA_MULT) c.globalCompositeOperation = "multiply";
      else if (flags === PG.BLEND_MAX || flags === PG.BLEND_RGB_MAX) c.globalCompositeOperation = "lighten";
      c.drawImage(src.canvas, sx + src.ox, sy + src.oy, sw, sh, dx + this.ox, dy + this.oy, sw, sh);
      c.restore();
      return new Rect(dx, dy, sw, sh);
    }
    blits(seq) { for (const s of seq) this.blit(s[0], s[1], s[2]); }
    copy() {
      const s = new Surface([this.w, this.h], this.srcalpha);
      s.ctx.clearRect(0, 0, s.w, s.h);
      if (this.w > 0 && this.h > 0) s.ctx.drawImage(this.canvas, this.ox, this.oy, this.w, this.h, 0, 0, this.w, this.h);
      s.alpha = this.alpha; return s;
    }
    subsurface(rect) {
      const r = R(rect);
      const s = new Surface([r.w, r.h], this.srcalpha, { canvas: this.canvas, ctx: this.ctx });
      s.ox = this.ox + r.x; s.oy = this.oy + r.y; s._clip = null;
      // drawing on a subsurface must stay inside it: callers that need that clip use set_clip themselves
      return s;
    }
    get_at(p) {
      if (!Surface._px) { const c = document.createElement("canvas"); c.width = c.height = 1; Surface._px = c.getContext("2d", { willReadFrequently: true }); }
      const px = Surface._px; px.clearRect(0, 0, 1, 1);
      px.drawImage(this.canvas, p[0] + this.ox, p[1] + this.oy, 1, 1, 0, 0, 1, 1);
      const d = px.getImageData(0, 0, 1, 1).data;
      return [d[0], d[1], d[2], d[3]];
    }
  }
  PG.Surface = Surface;
  PG.SRCALPHA = 65536;
  PG.BLEND_ADD = 1; PG.BLEND_RGB_ADD = 1; PG.BLEND_MULT = 3; PG.BLEND_RGB_MULT = 3; PG.BLEND_RGBA_MULT = 8; PG.BLEND_MAX = 5; PG.BLEND_RGB_MAX = 5;
  PG.surface = (size, flags) => new Surface(size, !!(flags & PG.SRCALPHA));

  // ---------------------------------------------------------------- draw
  function begin(surf, color, replace) {
    const c = surf.ctx;
    c.save();
    c.translate(surf.ox, surf.oy);
    const opaque = !surf.srcalpha;
    const st = rgba(color, opaque);
    c.fillStyle = st; c.strokeStyle = st;
    c._replace = surf.srcalpha && color.length > 3 && color[3] < 255 && replace !== false;
    return c;
  }
  function end(c) { c.restore(); }
  // On SRCALPHA surfaces pygame replaces pixels instead of blending: punch the shape out first.
  function paint(c, fillOrStroke, pathFn) {
    if (c._replace) {
      const op = c.globalCompositeOperation;
      c.globalCompositeOperation = "destination-out";
      const fs = c.fillStyle, ss = c.strokeStyle;
      c.fillStyle = "#000"; c.strokeStyle = "#000";
      pathFn(); if (fillOrStroke === "fill") c.fill(); else c.stroke();
      c.fillStyle = fs; c.strokeStyle = ss; c.globalCompositeOperation = op;
    }
    pathFn(); if (fillOrStroke === "fill") c.fill(); else c.stroke();
  }
  const draw = {};
  draw.rect = function (surf, color, rect, width, br, tl, tr, bl, bri) {
    const r = R(rect); width = width || 0; br = br || 0;
    if (r.w <= 0 || r.h <= 0) return r;
    const c = begin(surf, color);
    let rad = Math.min(br, Math.floor(Math.min(r.w, r.h) / 2));
    const radii = (tl !== undefined && tl >= 0) || (tr !== undefined && tr >= 0) || (bl !== undefined && bl >= 0) || (bri !== undefined && bri >= 0)
      ? [tl >= 0 ? tl : rad, tr >= 0 ? tr : rad, bri >= 0 ? bri : rad, bl >= 0 ? bl : rad] : rad;
    if (width <= 0 || width * 2 >= Math.min(r.w, r.h)) {
      if (rad > 0 || Array.isArray(radii)) paint(c, "fill", () => { c.beginPath(); c.roundRect(r.x, r.y, r.w, r.h, radii); });
      else if (c._replace) { c.clearRect(r.x, r.y, r.w, r.h); c.fillRect(r.x, r.y, r.w, r.h); }
      else c.fillRect(r.x, r.y, r.w, r.h);
    } else {
      c.lineWidth = width;
      const h = width / 2;
      if (rad > 0) {
        const rr = Array.isArray(radii) ? radii.map((v) => Math.max(0, v - h)) : Math.max(0, rad - h);
        paint(c, "stroke", () => { c.beginPath(); c.roundRect(r.x + h, r.y + h, r.w - width, r.h - width, rr); });
      } else {
        paint(c, "stroke", () => { c.beginPath(); c.rect(r.x + h, r.y + h, r.w - width, r.h - width); });
      }
    }
    end(c);
    return r;
  };
  draw.line = function (surf, color, a, b, width) {
    width = width === undefined ? 1 : width;
    if (width < 1) return new Rect(a[0], a[1], 0, 0);
    const x0 = Math.round(a[0]), y0 = Math.round(a[1]), x1 = Math.round(b[0]), y1 = Math.round(b[1]);
    const c = begin(surf, color);
    const off = Math.floor((width - 1) / 2);
    if (y0 === y1) {
      const x = Math.min(x0, x1), w = Math.abs(x1 - x0) + 1;
      if (c._replace) c.clearRect(x, y0 - off, w, width);
      c.fillRect(x, y0 - off, w, width);
    } else if (x0 === x1) {
      const y = Math.min(y0, y1), h = Math.abs(y1 - y0) + 1;
      if (c._replace) c.clearRect(x0 - off, y, width, h);
      c.fillRect(x0 - off, y, width, h);
    } else {
      c.lineWidth = width; c.lineCap = width === 1 ? "square" : width >= 3 ? "round" : "butt";
      const o = width % 2 === 1 ? 0.5 : 0;
      paint(c, "stroke", () => { c.beginPath(); c.moveTo(x0 + o, y0 + o); c.lineTo(x1 + o, y1 + o); });
    }
    end(c);
    return new Rect(Math.min(x0, x1), Math.min(y0, y1), Math.abs(x1 - x0) + 1, Math.abs(y1 - y0) + 1);
  };
  draw.aaline = function (surf, color, a, b) {
    const c = begin(surf, color);
    c.lineWidth = 1;
    paint(c, "stroke", () => { c.beginPath(); c.moveTo(a[0] + 0.5, a[1] + 0.5); c.lineTo(b[0] + 0.5, b[1] + 0.5); });
    end(c);
  };
  draw.lines = function (surf, color, closed, pts, width) {
    width = width === undefined ? 1 : width;
    if (!pts || pts.length < 2) return;
    const c = begin(surf, color);
    c.lineWidth = width; c.lineJoin = "round"; c.lineCap = width > 2 ? "round" : "square";
    const o = width % 2 === 1 ? 0.5 : 0;
    paint(c, "stroke", () => {
      c.beginPath(); c.moveTo(pts[0][0] + o, pts[0][1] + o);
      for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0] + o, pts[i][1] + o);
      if (closed) c.closePath();
    });
    end(c);
  };
  draw.aalines = function (surf, color, closed, pts) { draw.lines(surf, color, closed, pts, 1); };
  draw.circle = function (surf, color, center, radius, width) {
    width = width || 0;
    if (radius < 1) return new Rect(center[0], center[1], 0, 0);
    const cx = Math.trunc(center[0]), cy = Math.trunc(center[1]);
    const c = begin(surf, color);
    if (width <= 0 || width >= radius) {
      paint(c, "fill", () => { c.beginPath(); c.arc(cx, cy, radius, 0, Math.PI * 2); });
    } else {
      c.lineWidth = width;
      paint(c, "stroke", () => { c.beginPath(); c.arc(cx, cy, radius - width / 2, 0, Math.PI * 2); });
    }
    end(c);
    return new Rect(cx - radius, cy - radius, radius * 2, radius * 2);
  };
  draw.ellipse = function (surf, color, rect, width) {
    const r = R(rect); width = width || 0;
    if (r.w <= 0 || r.h <= 0) return r;
    const c = begin(surf, color);
    const cx = r.x + r.w / 2, cy = r.y + r.h / 2;
    if (width <= 0) paint(c, "fill", () => { c.beginPath(); c.ellipse(cx, cy, r.w / 2, r.h / 2, 0, 0, Math.PI * 2); });
    else { c.lineWidth = width; paint(c, "stroke", () => { c.beginPath(); c.ellipse(cx, cy, Math.max(0.5, r.w / 2 - width / 2), Math.max(0.5, r.h / 2 - width / 2), 0, 0, Math.PI * 2); }); }
    end(c);
    return r;
  };
  draw.arc = function (surf, color, rect, start, stop, width) {
    const r = R(rect); width = width === undefined ? 1 : width;
    if (r.w <= 0 || r.h <= 0 || width <= 0) return r;
    const c = begin(surf, color);
    c.lineWidth = width;
    const cx = r.x + r.w / 2, cy = r.y + r.h / 2;
    let a0 = -stop, a1 = -start;
    paint(c, "stroke", () => { c.beginPath(); c.ellipse(cx, cy, Math.max(0.5, r.w / 2 - width / 2), Math.max(0.5, r.h / 2 - width / 2), 0, a0, a1); });
    end(c);
    return r;
  };
  draw.polygon = function (surf, color, pts, width) {
    width = width || 0;
    if (!pts || pts.length < 3) return;
    const c = begin(surf, color);
    const path = () => {
      c.beginPath(); c.moveTo(pts[0][0] + 0.5, pts[0][1] + 0.5);
      for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0] + 0.5, pts[i][1] + 0.5);
      c.closePath();
    };
    if (width <= 0) { paint(c, "fill", path); c.lineWidth = 1; if (!c._replace) { path(); c.stroke(); } }
    else { c.lineWidth = width; c.lineJoin = "miter"; paint(c, "stroke", path); }
    end(c);
  };
  PG.draw = draw;
  PG.gfxdraw = {
    aacircle: (s, x, y, r, col) => draw.circle(s, col, [x, y], r, 1),
    filled_circle: (s, x, y, r, col) => draw.circle(s, col, [x, y], r),
    aapolygon: (s, pts, col) => draw.polygon(s, col, pts, 1),
    filled_polygon: (s, pts, col) => draw.polygon(s, col, pts),
    box: (s, rect, col) => draw.rect(s, col, rect),
    pixel: (s, x, y, col) => draw.rect(s, col, [x, y, 1, 1]),
    hline: (s, x1, x2, y, col) => draw.line(s, col, [x1, y], [x2, y]),
    vline: (s, x, y1, y2, col) => draw.line(s, col, [x, y1], [x, y2]),
    line: (s, x1, y1, x2, y2, col) => draw.line(s, col, [x1, y1], [x2, y2]),
    arc: (s, x, y, r, a0, a1, col) => {
      const c = begin(s, col); c.lineWidth = 1; c.beginPath(); c.arc(x, y, r, a0 * Math.PI / 180, a1 * Math.PI / 180); c.stroke(); end(c);
    },
  };

  // ---------------------------------------------------------------- transform
  PG.transform = {
    smoothscale(src, size) {
      const s = new Surface(size, true);
      s.ctx.clearRect(0, 0, s.w, s.h);
      s.ctx.imageSmoothingQuality = "high";
      if (src.w > 0 && src.h > 0 && s.w > 0 && s.h > 0) s.ctx.drawImage(src.canvas, src.ox, src.oy, src.w, src.h, 0, 0, s.w, s.h);
      s.srcalpha = src.srcalpha; return s;
    },
    scale(src, size) {
      const s = new Surface(size, true);
      s.ctx.clearRect(0, 0, s.w, s.h);
      s.ctx.imageSmoothingEnabled = false;
      if (src.w > 0 && src.h > 0 && s.w > 0 && s.h > 0) s.ctx.drawImage(src.canvas, src.ox, src.oy, src.w, src.h, 0, 0, s.w, s.h);
      s.srcalpha = src.srcalpha; return s;
    },
    rotate(src, deg) {
      const a = deg * Math.PI / 180, cs = Math.abs(Math.cos(a)), sn = Math.abs(Math.sin(a));
      const w = Math.ceil(src.w * cs + src.h * sn), h = Math.ceil(src.w * sn + src.h * cs);
      const s = new Surface([w, h], true); s.ctx.clearRect(0, 0, w, h);
      s.ctx.translate(w / 2, h / 2); s.ctx.rotate(-a);
      s.ctx.drawImage(src.canvas, src.ox, src.oy, src.w, src.h, -src.w / 2, -src.h / 2, src.w, src.h);
      s.ctx.setTransform(1, 0, 0, 1, 0, 0);
      return s;
    },
    rotozoom(src, deg, scale) { return PG.transform.rotate(PG.transform.smoothscale(src, [Math.max(1, src.w * scale), Math.max(1, src.h * scale)]), deg); },
    flip(src, fx, fy) {
      const s = new Surface([src.w, src.h], true); s.ctx.clearRect(0, 0, s.w, s.h);
      s.ctx.translate(fx ? s.w : 0, fy ? s.h : 0); s.ctx.scale(fx ? -1 : 1, fy ? -1 : 1);
      s.ctx.drawImage(src.canvas, src.ox, src.oy, src.w, src.h, 0, 0, src.w, src.h);
      s.ctx.setTransform(1, 0, 0, 1, 0, 0); return s;
    },
  };

  // ---------------------------------------------------------------- fonts
  // pygame (SDL_ttf) metrics per pixel of size, measured from the real font files.
  const RATIOS = {
    "Antonio-Bold": [1.155, -0.139, 1.294, 1.294], "Antonio-Regular": [1.155, -0.139, 1.294, 1.294],
    "ChakraPetch-Bold": [0.992, -0.308, 1.3, 1.3], "ChakraPetch-Regular": [0.992, -0.308, 1.3, 1.3], "ChakraPetch-SemiBold": [0.992, -0.308, 1.3, 1.3],
    "DMMono-Medium": [0.992, -0.31, 1.302, 1.302], "DMMono-Regular": [0.992, -0.31, 1.302, 1.302],
    "SpaceMono-Bold": [1.12, -0.361, 1.481, 1.481], "SpaceMono-Regular": [1.12, -0.361, 1.481, 1.481],
    "freesansbold": [0.8, -0.2, 1.0, 1.09],
  };
  PG.FONT_RATIOS = RATIOS;
  const measureCtx = document.createElement("canvas").getContext("2d");
  class Font {
    constructor(file, size) {
      let name = file == null ? "freesansbold" : String(file).replace(/^.*[\\/]/, "").replace(/\.(ttf|otf)$/i, "");
      if (file == null) size = Math.trunc(size * 0.6875);
      if (!RATIOS[name] && !(window.PG_FONTS && window.PG_FONTS[name])) name = "freesansbold";
      this.name = name; this.pt = Math.max(1, Math.trunc(size));
      const r = RATIOS[name] || [0.8, -0.2, 1, 1.09];
      this.ascent = Math.ceil(r[0] * this.pt - 1e-6);
      this.descent = Math.ceil(r[1] * this.pt - 1e-6);
      this.height = Math.ceil(r[2] * this.pt - 1e-6);
      this.linesize = Math.ceil(r[3] * this.pt - 1e-6);
      this.css = this.pt + 'px "' + name + '"';
      this.bold = false; this.italic = false; this.underline = false;
      this._w = new Map();
    }
    get_height() { return this.height; }
    get_linesize() { return this.linesize; }
    get_ascent() { return this.ascent; }
    get_descent() { return this.descent; }
    set_bold(b) { this.bold = !!b; } set_italic(b) { this.italic = !!b; } set_underline(b) { this.underline = !!b; }
    get_bold() { return this.bold; }
    _width(text) {
      let w = this._w.get(text);
      if (w === undefined) {
        // SDL_ttf lays glyphs out on whole-pixel (hinted) advances: sum the rounded advance of each glyph
        measureCtx.font = this.css;
        let cw = this._cw; if (!cw) cw = this._cw = new Map();
        w = 0;
        for (const ch of text) {
          let a = cw.get(ch);
          if (a === undefined) { a = Math.round(measureCtx.measureText(ch).width); cw.set(ch, a); }
          w += a;
        }
        if (this._w.size > 4000) this._w.clear();
        this._w.set(text, w);
      }
      return w;
    }
    size(text) { return [this._width(String(text)), this.height]; }
    render(text, aa, color, background) {
      text = String(text);
      const w = this._width(text);
      const s = new Surface([w, this.height], !background);
      const c = s.ctx;
      if (background) { c.fillStyle = rgba(background, true); c.fillRect(0, 0, s.canvas.width, s.canvas.height); }
      else c.clearRect(0, 0, s.canvas.width, s.canvas.height);
      if (w > 0) {
        c.font = this.css; c.textBaseline = "alphabetic"; c.fillStyle = rgba(color, true);
        const n = [...text].length;
        if (n > 1 && "letterSpacing" in c) {
          const nat = c.measureText(text).width;
          c.letterSpacing = ((w - nat) / n).toFixed(2) + "px";
        }
        c.fillText(text, 0, this.ascent);
        if (this.bold && this.name !== "freesansbold") { c.lineWidth = Math.max(0.6, this.pt / 28); c.strokeStyle = c.fillStyle; c.strokeText(text, 0, this.ascent); }
        if (this.underline) c.fillRect(0, this.ascent + 1, w, Math.max(1, Math.round(this.pt / 14)));
      }
      if (color.length > 3 && color[3] < 255) s.alpha = color[3];
      return s;
    }
  }
  PG.Font = function (file, size) { const f = new Font(file, size); const fn = f; return fn; };
  PG.Font.prototype = Font.prototype;
  PG.FontClass = Font;
  // pygame.font.SysFont: a monospace name maps to the bundled DM Mono, anything else to pygame's own
  // default face (freesansbold) at the asked size, as SysFont gives for a found system font.
  PG.SysFont = function (name, size, bold) {
    const n = String(name || "").toLowerCase();
    const mono = /courier|lucida|mono|consol/.test(n);
    const fonts = window.PG_FONTS || {};
    let f;
    if (mono && (fonts["DMMono-Medium"] || fonts["DMMono-Regular"])) f = new Font(fonts["DMMono-Medium"] && bold ? "DMMono-Medium" : (fonts["DMMono-Regular"] ? "DMMono-Regular" : "DMMono-Medium"), size);
    else f = new Font("freesansbold", size);
    return f;
  };

  PG.fontsReady = (async function () {
    const list = window.PG_FONTS || {};
    const jobs = [];
    for (const name in list) {
      try {
        const bin = atob(list[name]);
        const buf = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
        const ff = new FontFace(name, buf.buffer);
        document.fonts.add(ff);
        jobs.push(ff.load());
      } catch (e) { /* fall back to the browser font */ }
    }
    await Promise.all(jobs.map((p) => p.catch(() => null)));
  })();

  // ---------------------------------------------------------------- time
  PG.time = {
    monotonic: () => performance.now() / 1000,
    get_ticks: () => Math.floor(performance.now()),
    perf_counter: () => performance.now() / 1000,
    wall: () => Date.now() / 1000,
  };

  // ---------------------------------------------------------------- events
  PG.QUIT = "QUIT"; PG.KEYDOWN = "KEYDOWN"; PG.KEYUP = "KEYUP";
  PG.MOUSEBUTTONDOWN = "MOUSEBUTTONDOWN"; PG.MOUSEBUTTONUP = "MOUSEBUTTONUP"; PG.MOUSEMOTION = "MOUSEMOTION"; PG.MOUSEWHEEL = "MOUSEWHEEL";
  PG.FINGERDOWN = "FINGERDOWN"; PG.FINGERUP = "FINGERUP"; PG.FINGERMOTION = "FINGERMOTION";
  PG.TEXTINPUT = "TEXTINPUT";
  const queue = [];
  PG.event = {
    get() { const q = queue.splice(0, queue.length); return q; },
    post(e) { queue.push(e); },
    Event(type, d) { return Object.assign({ type: type }, d || {}); },
    clear() { queue.length = 0; },
  };
  PG.mouse = { _pos: [0, 0], _pressed: [false, false, false], get_pos: () => PG.mouse._pos.slice(), get_pressed: () => PG.mouse._pressed.slice(), set_visible() { } };
  const KEYMAP = { Escape: "K_ESCAPE", " ": "K_SPACE", Enter: "K_RETURN", Backspace: "K_BACKSPACE", Tab: "K_TAB", ArrowLeft: "K_LEFT", ArrowRight: "K_RIGHT", ArrowUp: "K_UP", ArrowDown: "K_DOWN", Delete: "K_DELETE", F11: "K_F11" };
  PG.keyName = (e) => KEYMAP[e.key] || (e.key.length === 1 ? "K_" + e.key.toLowerCase() : "K_" + e.key);

  // Map pointer events on a canvas (scaled by CSS) to pygame events, like SDL on the Pi:
  // touches give FINGER events, and the first touch also a mouse event marked touch=true.
  PG.attachInput = function (canvas, W, H, opts) {
    opts = opts || {};
    const down = new Map();
    let primary = null;
    const pos = (e) => {
      const r = canvas.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width * W, y = (e.clientY - r.top) / r.height * H;
      return [clamp(Math.floor(x), 0, W - 1), clamp(Math.floor(y), 0, H - 1)];
    };
    canvas.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      try { canvas.setPointerCapture(e.pointerId); } catch (_) { }
      const p = pos(e);
      if (e.pointerType === "mouse") {
        PG.mouse._pos = p; PG.mouse._pressed[e.button === 2 ? 2 : 0] = true;
        queue.push({ type: PG.MOUSEBUTTONDOWN, pos: p, button: e.button === 2 ? 3 : e.button === 1 ? 2 : 1, touch: false });
        down.set(e.pointerId, "mouse");
        return;
      }
      down.set(e.pointerId, "finger");
      queue.push({ type: PG.FINGERDOWN, x: p[0] / W, y: p[1] / H, finger_id: e.pointerId, touch_id: 1, dx: 0, dy: 0 });
      if (primary === null) {
        primary = e.pointerId; PG.mouse._pos = p; PG.mouse._pressed[0] = true;
        queue.push({ type: PG.MOUSEMOTION, pos: p, rel: [0, 0], buttons: [0, 0, 0], touch: true });
        queue.push({ type: PG.MOUSEBUTTONDOWN, pos: p, button: 1, touch: true });
      }
    });
    canvas.addEventListener("pointermove", (e) => {
      const p = pos(e);
      const kind = down.get(e.pointerId);
      if (e.pointerType === "mouse") {
        const old = PG.mouse._pos; PG.mouse._pos = p;
        queue.push({ type: PG.MOUSEMOTION, pos: p, rel: [p[0] - old[0], p[1] - old[1]], buttons: [kind ? 1 : 0, 0, 0], touch: false });
        return;
      }
      if (!kind) return;
      queue.push({ type: PG.FINGERMOTION, x: p[0] / W, y: p[1] / H, finger_id: e.pointerId, touch_id: 1 });
      if (e.pointerId === primary) {
        const old = PG.mouse._pos; PG.mouse._pos = p;
        queue.push({ type: PG.MOUSEMOTION, pos: p, rel: [p[0] - old[0], p[1] - old[1]], buttons: [1, 0, 0], touch: true });
      }
    });
    const up = (e) => {
      const kind = down.get(e.pointerId);
      if (!kind) return;
      down.delete(e.pointerId);
      const p = pos(e);
      if (kind === "mouse") {
        PG.mouse._pos = p; PG.mouse._pressed[e.button === 2 ? 2 : 0] = false;
        queue.push({ type: PG.MOUSEBUTTONUP, pos: p, button: e.button === 2 ? 3 : e.button === 1 ? 2 : 1, touch: false });
        return;
      }
      queue.push({ type: PG.FINGERUP, x: p[0] / W, y: p[1] / H, finger_id: e.pointerId, touch_id: 1 });
      if (e.pointerId === primary) {
        primary = null; PG.mouse._pos = p; PG.mouse._pressed[0] = false;
        queue.push({ type: PG.MOUSEBUTTONUP, pos: p, button: 1, touch: true });
      }
    };
    canvas.addEventListener("pointerup", up);
    canvas.addEventListener("pointercancel", up);
    canvas.addEventListener("contextmenu", (e) => e.preventDefault());
    canvas.addEventListener("wheel", (e) => {
      e.preventDefault();
      PG.mouse._pos = pos(e);
      queue.push({ type: PG.MOUSEWHEEL, x: 0, y: e.deltaY < 0 ? 1 : -1, pos: PG.mouse._pos });
    }, { passive: false });
    if (opts.keys !== false) {
      window.addEventListener("keydown", (e) => {
        if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA")) return;
        const key = PG.keyName(e);
        if (["K_SPACE", "K_TAB", "K_UP", "K_DOWN", "K_LEFT", "K_RIGHT", "K_BACKSPACE"].includes(key)) e.preventDefault();
        queue.push({ type: PG.KEYDOWN, key: key, unicode: e.key.length === 1 ? e.key : "", mod: (e.shiftKey ? 1 : 0) | (e.ctrlKey ? 64 : 0) });
      });
    }
  };

  // ---------------------------------------------------------------- page shell
  // Builds the page: the 1920x720 console screen, the simulated strip under it, both scaled to fit.
  PG.mountShell = function (opts) {
    const W = opts.width || 1920, H = opts.height || 720, SH = opts.stripHeight === undefined ? 120 : opts.stripHeight;
    const root = document.getElementById("stage");
    root.style.width = W + "px"; root.style.height = (H + SH) + "px";
    const screen = document.getElementById("screen");
    screen.width = W; screen.height = H;
    const strip = document.getElementById("strip");
    if (strip) { strip.width = W; strip.height = SH; }
    function fit() {
      const top = document.getElementById("bar").offsetHeight + 4;
      const avW = window.innerWidth, avH = Math.max(120, window.innerHeight - top - 4);
      const s = Math.min(avW / W, avH / (H + SH));
      root.style.transform = "scale(" + s + ")";
      const wrap = document.getElementById("wrap");
      wrap.style.height = Math.ceil((H + SH) * s) + "px";
      wrap.style.width = Math.floor(W * s) + "px";
    }
    window.addEventListener("resize", fit);
    fit();
    const surf = Surface.fromCanvas(screen, false);
    PG.attachInput(screen, W, H, opts);
    return { screen: surf, stripCanvas: strip, W: W, H: H, fit: fit };
  };

  // Main loop: one step per animation frame, dt capped like the consoles; paused while the tab is hidden.
  PG.run = function (step, fps) {
    const frameMs = 1000 / (fps || 60);
    let lastStep = performance.now(), raf = 0;
    function tick(now) {
      raf = requestAnimationFrame(tick);
      if (now - lastStep < frameMs - 3) return;          // a 120 Hz screen still runs the console at its own rate
      const dt = Math.min(0.1, Math.max(0.001, (now - lastStep) / 1000));
      lastStep = now;
      try { step(dt); } catch (e) { console.error(e); cancelAnimationFrame(raf); throw e; }
    }
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) { cancelAnimationFrame(raf); raf = 0; }
      else if (!raf) { lastStep = performance.now(); raf = requestAnimationFrame(tick); }
    });
    raf = requestAnimationFrame(tick);
  };

  // ---------------------------------------------------------------- simulated strip
  // Draws n RGB pixels (Uint8 rgb triples) as a diffused WS2812B strip seen from the side.
  PG.StripView = class {
    constructor(canvas, label) {
      this.canvas = canvas; this.ctx = canvas.getContext("2d"); this.label = label || "SIMULATED LED STRIP";
      this.sprite = document.createElement("canvas"); this.sprite.width = this.sprite.height = 64;
      const g = this.sprite.getContext("2d"), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.25, "rgba(255,255,255,0.55)"); gr.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
      this.tint = document.createElement("canvas"); this.tintCtx = this.tint.getContext("2d");
    }
    draw(rgb, n, info) {
      const c = this.ctx, W = this.canvas.width, H = this.canvas.height;
      c.globalCompositeOperation = "source-over";
      c.fillStyle = "#05070a"; c.fillRect(0, 0, W, H);
      c.fillStyle = "#8a96a8"; c.font = '15px "DMMono-Regular", monospace'; c.textBaseline = "top";
      c.fillText(this.label + (n ? "  ·  " + n + " LEDS" : ""), 24, 8);
      if (info) { c.textAlign = "right"; c.fillText(info, W - 24, 8); c.textAlign = "left"; }
      const x0 = 24, x1 = W - 24, cy = Math.round(H * 0.62), th = Math.min(46, H - 44);
      c.fillStyle = "#0c0f14"; c.beginPath(); c.roundRect(x0 - 8, cy - th / 2, x1 - x0 + 16, th, th / 2); c.fill();
      c.strokeStyle = "#2a3140"; c.lineWidth = 2; c.stroke();
      if (!n) return;
      const step = (x1 - x0) / n;
      // tint row: one pixel per LED, smoothed across the tube
      this.tint.width = n; this.tint.height = 1;
      const img = this.tintCtx.createImageData(n, 1);
      for (let i = 0; i < n; i++) { img.data[i * 4] = rgb[i * 3]; img.data[i * 4 + 1] = rgb[i * 3 + 1]; img.data[i * 4 + 2] = rgb[i * 3 + 2]; img.data[i * 4 + 3] = 255; }
      this.tintCtx.putImageData(img, 0, 0);
      c.save();
      c.beginPath(); c.roundRect(x0 - 6, cy - th / 2 + 2, x1 - x0 + 12, th - 4, th / 2); c.clip();
      c.imageSmoothingEnabled = true;
      c.globalCompositeOperation = "lighter";
      c.globalAlpha = 0.55; c.drawImage(this.tint, 0, 0, n, 1, x0, cy - th / 2, x1 - x0, th);
      c.globalAlpha = 1;
      c.restore();
      c.globalCompositeOperation = "lighter";
      const dot = Math.max(1.5, Math.min(5, step * 0.38));
      for (let i = 0; i < n; i++) {
        const r = rgb[i * 3], g = rgb[i * 3 + 1], b = rgb[i * 3 + 2];
        const x = x0 + (i + 0.5) * step;
        if (r + g + b < 6) { c.fillStyle = "#1a1f28"; c.globalCompositeOperation = "source-over"; c.fillRect(x - dot / 2, cy - dot / 2, dot, dot); c.globalCompositeOperation = "lighter"; continue; }
        c.fillStyle = "rgb(" + r + "," + g + "," + b + ")";
        c.fillRect(x - dot / 2, cy - dot / 2, dot, dot);
      }
      // glow pass on a lower resolution
      c.filter = "blur(6px)"; c.globalAlpha = 0.9;
      c.drawImage(this.tint, 0, 0, n, 1, x0, cy - th / 2 - 6, x1 - x0, th + 12);
      c.filter = "none"; c.globalAlpha = 1;
      c.globalCompositeOperation = "source-over";
    }
  };
})();
