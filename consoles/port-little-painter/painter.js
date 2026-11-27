/* Little Painter: a browser port of programs/little_painter (main.py, ui.py, paint.py, wheel.py, tidy.py,
   show.py, sound.py). Freestyle, Easy and Complex pages, four brushes and the eraser, the size
   slider, the colour wheel and shade bar, Undo and Clear, the picture picker, a ting and sparkle
   per shape coloured in, and DONE!'s snap to neat colours. The pages are pages.py's line art,
   rendered once with pygame (pages.js). */
'use strict';
(function () {
const W = 1920, H = 720, TAU = Math.PI * 2;
const R = (x, y, w, h) => ({ x, y, w, h, get right() { return this.x + this.w; }, get bottom() { return this.y + this.h; }, get cx() { return this.x + this.w / 2; }, get cy() { return this.y + this.h / 2; } });
const inR = (r, p) => p[0] >= r.x && p[0] < r.x + r.w && p[1] >= r.y && p[1] < r.y + r.h;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const rgb = c => `rgb(${c[0]},${c[1]},${c[2]})`;
function hsv(h, s, v) {
  h = ((h % 1) + 1) % 1; let i = Math.floor(h * 6); const f = h * 6 - i; i %= 6;
  const p = v * (1 - s), q = v * (1 - s * f), t = v * (1 - s * (1 - f));
  return [[v, t, p], [q, v, p], [p, v, t], [p, q, v], [t, p, v], [v, p, q]][i].map(x => Math.round(x * 255));
}

// ---------------------------------------------------------------- ui.py layout
const CANVAS = R(240, 120, 1280, 500), TITLE = R(10, 10, 220, 100);
const MODES = ['easy', 'complex', 'free'], MODE_LABELS = { easy: 'EASY', complex: 'COMPLEX', free: 'FREESTYLE' };
const MODE_RECTS = {}; MODES.forEach((m, i) => { MODE_RECTS[m] = R(425 + i * 310, 10, 290, 100); });
const CONSOLES = R(1920 - 20 - 250, 22, 250, 76), VOLUME = R(1350, 22, 290, 76), VOL_X0 = VOLUME.x + 106, VOL_X1 = VOLUME.right - 30;
const BRUSHES = ['round', 'crayon', 'spray', 'rainbow'], ERASER = 'eraser', MIN_RADIUS = 3, MAX_RADIUS = 44, BRUSH_RADIUS = 14, ERASER_RADIUS = 24;
const PAPER = [255, 255, 255], UNDO_MAX = 15, RAINBOW_PX = 400;
const BRUSH_RECTS = {}; BRUSHES.forEach((b, i) => { BRUSH_RECTS[b] = R(14 + (i % 2) * 112, 232 + Math.floor(i / 2) * 102, 100, 96); });
const ERASER_R = R(14, 436, 212, 76), SLIDER = R(14, 520, 212, 102), KNOB_X0 = SLIDER.x + 14, KNOB_X1 = SLIDER.right - MAX_RADIUS - 4, SLIDER_CURVE = 1.6;
const UNDO = R(14, 630, 212, 80), CLEAR = R(CANVAS.cx - 160, 630, 320, 80), PICTURES = R(CANVAS.right - 320, 630, 320, 80), SAVE = PICTURES, GALLERY = R(CANVAS.x, 630, 320, 80);
const BIN = 60, THUMB = [396, 154];
function gridRect(i) { const cw = CANVAS.w / 3, ch = CANVAS.h / 3; return R(Math.round(CANVAS.x + cw * (i % 3 + .5)) - THUMB[0] / 2, Math.round(CANVAS.y + ch * (Math.floor(i / 3) + .5)) - THUMB[1] / 2, THUMB[0], THUMB[1]); }
const PICK_RECTS = [...Array(9).keys()].map(gridRect), GALLERY_ROW = CANVAS.h / 3, DRAG_SLOP = 18;
const DONE = R(1545, 618, 350, 92), BACK = UNDO, REPLAY = CLEAR, MOVIE = R(1560, 400, 320, 150), TEDDY = R(1560, 230, 320, 150);
const GOLD = [255, 196, 40], WHEEL_CENTER = [1720, 300], WHEEL_RADIUS = 170, SHADE = R(1545, 520, 350, 64);
const BG = [252, 246, 238], PANEL = [255, 255, 255], EDGE = [214, 200, 186], INK = [70, 58, 72], SELECT = [255, 146, 36], LINE = [34, 30, 40];
const SAVED_SHOW = 1.5, FINISH_DELAY = .8;
const MIN_REGION = 40, MIN_SHARE = .25, OPEN_SHARE = .5, COMPLETE_SHARE = .5, MIN_TRACKED = 300, SECONDS = 1.2;

const font = s => `${s}px "ChakraPetch-Bold", sans-serif`;
function text(ctx, s, size, c, x, y, align = 'left') { ctx.font = font(size); ctx.fillStyle = rgb(c); ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillText(s, x, y + size * .04); }
function rrPath(ctx, r, rad) { const { x, y, w, h } = r; rad = Math.min(rad, w / 2, h / 2); ctx.beginPath(); ctx.moveTo(x + rad, y); ctx.arcTo(x + w, y, x + w, y + h, rad); ctx.arcTo(x + w, y + h, x, y + h, rad); ctx.arcTo(x, y + h, x, y, rad); ctx.arcTo(x, y, x + w, y, rad); ctx.closePath(); }
function box(ctx, r, c, rad) { ctx.fillStyle = rgb(c); rrPath(ctx, r, rad); ctx.fill(); }
function frame(ctx, r, c, lw, rad) { ctx.strokeStyle = rgb(c); ctx.lineWidth = lw; rrPath(ctx, R(r.x + lw / 2, r.y + lw / 2, r.w - lw, r.h - lw), rad); ctx.stroke(); }
function poly(ctx, pts, c, lw) { ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath(); if (lw) { ctx.strokeStyle = rgb(c); ctx.lineWidth = lw; ctx.lineJoin = 'round'; ctx.stroke(); } else { ctx.fillStyle = rgb(c); ctx.fill(); } }
function disc(ctx, x, y, r, c) { ctx.fillStyle = rgb(c); ctx.beginPath(); ctx.arc(x, y, Math.max(.5, r), 0, TAU); ctx.fill(); }
function ring(ctx, x, y, r, c, lw) { ctx.strokeStyle = rgb(c); ctx.lineWidth = lw; ctx.beginPath(); ctx.arc(x, y, r - lw / 2, 0, TAU); ctx.stroke(); }
function seg(ctx, a, b, c, lw) { ctx.strokeStyle = rgb(c); ctx.lineWidth = lw; ctx.lineCap = 'butt'; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); }
function arc(ctx, cx, cy, r, a0, a1, c, lw) { ctx.strokeStyle = rgb(c); ctx.lineWidth = lw; ctx.beginPath(); ctx.arc(cx, cy, r - lw / 2, -a1, -a0); ctx.stroke(); }   // pygame arcs run anticlockwise
function button(ctx, r, selected = false, enabled = true) { box(ctx, r, enabled ? PANEL : [238, 232, 226], 18); frame(ctx, r, selected ? SELECT : EDGE, selected ? 6 : 3, 18); }
const sliderRadius = x => Math.round(MIN_RADIUS + (MAX_RADIUS - MIN_RADIUS) * Math.pow(clamp((x - KNOB_X0) / (KNOB_X1 - KNOB_X0), 0, 1), SLIDER_CURVE));
const sliderX = r => KNOB_X0 + Math.pow((clamp(r, MIN_RADIUS, MAX_RADIUS) - MIN_RADIUS) / (MAX_RADIUS - MIN_RADIUS), 1 / SLIDER_CURVE) * (KNOB_X1 - KNOB_X0);
const starPts = (c, ro, ri, k = 5) => [...Array(2 * k).keys()].map(i => [c[0] + (i % 2 ? ri : ro) * Math.cos(-Math.PI / 2 + i * Math.PI / k), c[1] + (i % 2 ? ri : ro) * Math.sin(-Math.PI / 2 + i * Math.PI / k)]);

// ---------------------------------------------------------------- icons (ui.py)
const icons = {
  mode(ctx, mode, r, c) {
    const cx = r.x + 56, cy = r.cy;
    if (mode === 'easy') poly(ctx, [...Array(10).keys()].map(k => [cx + 36 * Math.cos(Math.PI / 2 + k * Math.PI / 5) * (k % 2 ? .45 : 1), cy - 36 * Math.sin(Math.PI / 2 + k * Math.PI / 5) * (k % 2 ? .45 : 1)]), c, 5);
    else if (mode === 'complex') {
      const top = [cx, cy - 40], bot = [cx, cy + 40], l = [cx - 26, cy - 10], rr = [cx + 26, cy - 10], ll = [cx - 18, cy + 18], r2 = [cx + 18, cy + 18], m = [cx, cy + 4];
      poly(ctx, [top, rr, r2, bot, ll, l], c, 4);
      for (const [a, b] of [[top, m], [l, m], [rr, m], [m, bot], [l, ll], [rr, r2]]) seg(ctx, a, b, c, 3);
    } else { ctx.strokeStyle = rgb(c); ctx.lineWidth = 7; ctx.beginPath(); for (let k = 0; k < 26; k++) ctx.lineTo(cx - 38 + k * 3, cy + 22 * Math.sin(k / 3.2)); ctx.stroke(); }
  },
  brush(ctx, b, r, c) {
    const cx = r.cx, cy = r.cy;
    if (b === 'round') disc(ctx, cx, cy, 30, c);
    else if (b === 'crayon') {
      const body = [[cx - 34, cy + 14], [cx + 12, cy - 32], [cx + 28, cy - 16], [cx - 18, cy + 30]];
      poly(ctx, body, c); poly(ctx, [[cx - 34, cy + 14], [cx - 18, cy + 30], [cx - 40, cy + 38]], c); poly(ctx, body, INK, 3);
    } else if (b === 'spray') for (let k = 0; k < 26; k++) { const a = k * 2.39996, d = 30 * Math.sqrt((k + .5) / 26); disc(ctx, cx + d * Math.cos(a), cy + d * Math.sin(a), 3, c); }
    else for (let k = 0; k < 6; k++) { const d = 76 - k * 10; arc(ctx, cx, cy + 14, d / 2, 0, Math.PI, hsv(k / 7, .85, 1), 6); }
  },
  eraser(ctx, r) {
    const cx = r.x + 52, cy = r.cy, body = [[cx - 30, cy + 6], [cx + 2, cy - 26], [cx + 30, cy + 2], [cx - 2, cy + 34]];
    poly(ctx, body, [255, 150, 170]); poly(ctx, [[cx - 30, cy + 6], [cx - 14, cy - 10], [cx + 14, cy + 18], [cx - 2, cy + 34]], [120, 170, 235]); poly(ctx, body, INK, 3);
  },
  undo(ctx, r) { const cx = r.x + 50, cy = r.cy + 6; arc(ctx, cx, cy, 22, -Math.PI / 2, Math.PI, INK, 7); poly(ctx, [[cx - 34, cy - 2], [cx - 10, cy - 2], [cx - 22, cy + 16]], INK); },
  clear(ctx, r) { const cx = r.x + 52, cy = r.cy; for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, r1 = k % 2 ? 14 : 26; seg(ctx, [cx, cy], [cx + r1 * Math.cos(a), cy + r1 * Math.sin(a)], SELECT, 6); } },
  pictures(ctx, r) {
    const f = R(r.x + 22, r.cy - 24, 64, 48); frame(ctx, f, INK, 4, 4);
    ctx.strokeStyle = rgb(INK); ctx.lineWidth = 3; ctx.beginPath(); [[f.x + 6, f.bottom - 5], [f.x + 24, f.y + 18], [f.x + 38, f.bottom - 14], [f.x + 46, f.y + 24], [f.right - 6, f.bottom - 5]].forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p))); ctx.closePath(); ctx.stroke();
    disc(ctx, f.right - 14, f.y + 13, 7, SELECT);
  },
  save(ctx, r) { const cx = r.x + 54, cy = r.cy + 2; disc(ctx, cx - 13, cy - 10, 16, SELECT); disc(ctx, cx + 13, cy - 10, 16, SELECT); poly(ctx, [[cx - 28, cy - 4], [cx + 28, cy - 4], [cx, cy + 26]], SELECT); },
  gallery(ctx, r) { [-14, 0, 14].forEach((dx, k) => { const f = R(r.x + 36 + dx, r.cy - 22 - (k === 1 ? 6 : 0), 44, 36); box(ctx, f, PANEL, 4); frame(ctx, f, k === 1 ? SELECT : INK, 4, 4); }); },
  back(ctx, r) { const cx = r.x + 50, cy = r.cy; poly(ctx, [[cx - 26, cy], [cx, cy - 24], [cx, cy - 10], [cx + 26, cy - 10], [cx + 26, cy + 10], [cx, cy + 10], [cx, cy + 24]], INK); },
  replay(ctx, r) { const cx = r.x + 52, cy = r.cy; arc(ctx, cx, cy, 26, .6, TAU - .3, SELECT, 7); poly(ctx, [[cx + 30, cy - 30], [cx + 32, cy - 4], [cx + 8, cy - 12]], SELECT); },
  bin(ctx, r, armed) {
    box(ctx, r, armed ? [230, 50, 50] : PANEL, 12); frame(ctx, r, INK, 3, 12);
    const ink = armed ? PANEL : INK, cx = r.cx, top = r.y + 14;
    seg(ctx, [cx - 16, top], [cx + 16, top], ink, 4); seg(ctx, [cx - 5, top - 4], [cx + 5, top - 4], ink, 4);
    poly(ctx, [[cx - 13, top + 5], [cx + 13, top + 5], [cx + 10, r.bottom - 10], [cx - 10, r.bottom - 10]], ink, 4);
  },
};

// ---------------------------------------------------------------- sound.py (WebAudio, made in code)
const NOTES = [1047, 1175, 1319, 1568, 1760, 2093, 2349, 2637], RATE = 48000, VOL = .32;
class Sounds {
  constructor() { this.ctx = null; this.volume = 1; this.tings = []; this.tadaBuf = null; }
  wake() {                                   // only after a press: browsers start audio on a gesture
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    try { this.ctx = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: RATE }); } catch (e) { this.ctx = null; return; }
    const bell = (f, sec = .5, decay = 7) => { const n = Math.floor(RATE * sec), w = new Float32Array(n); for (let i = 0; i < n; i++) { const t = i / RATE; w[i] = (Math.sin(TAU * f * t) * Math.exp(-t * decay) + .35 * Math.sin(TAU * f * 2.01 * t) * Math.exp(-t * decay * 1.7) + .12 * Math.sin(TAU * f * 3.02 * t) * Math.exp(-t * decay * 2.5)) * Math.min(1, t / .004); } return w; };
    const buf = w => { const b = this.ctx.createBuffer(1, w.length, RATE), d = b.getChannelData(0); for (let i = 0; i < w.length; i++) d[i] = clamp(w[i] * VOL, -1, 1); return b; };
    this.tings = NOTES.map(f => buf(bell(f)));
    const tune = new Float32Array(Math.floor(RATE * 1.1));
    [1047, 1319, 1568, 2093].forEach((f, k) => { const note = bell(f, k === 3 ? .9 : .35, k === 3 ? 4 : 8), at = Math.floor(RATE * .11 * k); for (let i = 0; i < note.length && at + i < tune.length; i++) tune[at + i] += note[i]; });
    for (let i = 0; i < tune.length; i++) tune[i] *= .8;
    this.tadaBuf = buf(tune);
  }
  play(b) { if (!this.ctx || !b || this.volume <= 0) return; const s = this.ctx.createBufferSource(), g = this.ctx.createGain(); g.gain.value = this.volume; s.buffer = b; s.connect(g).connect(this.ctx.destination); s.start(); }
  ting(step) { if (this.tings.length) this.play(this.tings[step % this.tings.length]); }
  tada() { this.play(this.tadaBuf); }
}

// ---------------------------------------------------------------- pages: line art, outlines, regions (tidy.py)
const PAGE_NAMES = window.LP_PAGE_NAMES, pageCache = {};
function loadPages() {
  return Promise.all(Object.entries(window.LP_PAGES).map(([k, src]) => new Promise(res => { const im = new Image(); im.onload = () => { pageCache[k] = { img: im }; res(); }; im.onerror = res; im.src = src; })));
}
function page(name, level) {
  const p = pageCache[`${name}-${level}`];
  if (!p.mask) {
    const c = document.createElement('canvas'); c.width = 1280; c.height = 500;
    const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(p.img, 0, 0);
    const d = x.getImageData(0, 0, 1280, 500).data, mask = new Uint8Array(1280 * 500);
    for (let i = 0; i < mask.length; i++) mask[i] = d[4 * i] < 128 ? 1 : 0;
    p.mask = mask;
    const o = document.createElement('canvas'); o.width = 1280; o.height = 500;           // the outline layer: lines over the paint
    const ox = o.getContext('2d'), od = ox.createImageData(1280, 500);
    for (let i = 0; i < mask.length; i++) if (mask[i]) { od.data[4 * i] = LINE[0]; od.data[4 * i + 1] = LINE[1]; od.data[4 * i + 2] = LINE[2]; od.data[4 * i + 3] = 255; }
    ox.putImageData(od, 0, 0); p.outline = o;
  }
  return p;
}
function thumbnail(name, level) {
  const p = page(name, level);
  if (!p.thumb) {
    const big = document.createElement('canvas'); big.width = 1280; big.height = 500;
    const bx = big.getContext('2d'); bx.fillStyle = '#fff'; bx.fillRect(0, 0, 1280, 500); bx.drawImage(p.outline, 0, 0);
    const t = document.createElement('canvas'); t.width = THUMB[0]; t.height = THUMB[1];
    const tx = t.getContext('2d'); tx.imageSmoothingQuality = 'high'; tx.drawImage(big, 0, 0, THUMB[0], THUMB[1]); p.thumb = t;
  }
  return p.thumb;
}
function regions(name, level) {
  const p = page(name, level);
  if (p.regions) return p.regions;
  const Wd = 1280, Hd = 500, mask = p.mask, labels = new Int32Array(Wd * Hd), stack = new Int32Array(Wd * Hd);
  let count = 0;
  const comp = [];
  for (let s = 0; s < labels.length; s++) {
    if (mask[s] || labels[s]) continue;
    const id = ++count; let sp = 0, n = 0; stack[sp++] = s; labels[s] = id; const px = [];
    while (sp) {
      const i = stack[--sp]; px.push(i); n++;
      const x = i % Wd, y = (i - x) / Wd;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= Wd || yy >= Hd) continue;
        const j = yy * Wd + xx; if (!mask[j] && !labels[j]) { labels[j] = id; stack[sp++] = j; }
      }
    }
    comp.push(px);
  }
  // specks under MIN_REGION stay unlabelled (0), as pygame's connected_components(MIN_REGION) leaves them
  const out = new Int32Array(Wd * Hd); let k = 0;
  for (const px of comp) { if (px.length < MIN_REGION) continue; k++; for (const i of px) out[i] = k; }
  const sizes = new Int32Array(k + 1), sx = new Float64Array(k + 1), sy = new Float64Array(k + 1), open = new Uint8Array(k + 1);
  for (let i = 0; i < out.length; i++) { const r = out[i]; sizes[r]++; sx[r] += i % Wd; sy[r] += Math.floor(i / Wd); }
  for (let x = 0; x < Wd; x++) { open[out[x]] = 1; open[out[(Hd - 1) * Wd + x]] = 1; }
  for (let y = 0; y < Hd; y++) { open[out[y * Wd]] = 1; open[out[y * Wd + Wd - 1]] = 1; }
  open[0] = 1;
  const cx = [...sizes].map((s, r) => sx[r] / s), cy = [...sizes].map((s, r) => sy[r] / s);
  const pixels = Array.from({ length: k + 1 }, () => []);
  for (let i = 0; i < out.length; i++) if (out[i]) pixels[out[i]].push(i);
  p.regions = { labels: out, count: k, sizes, open, cx, cy, pixels };
  return p.regions;
}
function regionColours(rg, data) {          // tidy.Regions.colours
  const out = new Array(rg.count + 1).fill(null), best = new Map(), per = new Int32Array(rg.count + 1);
  for (let i = 0; i < rg.labels.length; i++) {
    const r = rg.labels[i]; if (!r) continue;
    const R0 = data[4 * i], G0 = data[4 * i + 1], B0 = data[4 * i + 2];
    if (R0 === 255 && G0 === 255 && B0 === 255) continue;
    per[r]++;
    const key = r * 32768 + ((R0 >> 3) << 10 | (G0 >> 3) << 5 | (B0 >> 3));
    let e = best.get(key); if (!e) { e = [0, 0, 0, 0]; best.set(key, e); }
    e[0]++; e[1] += R0; e[2] += G0; e[3] += B0;
  }
  const top = new Map();
  for (const [key, e] of best) { const r = Math.floor(key / 32768); const t = top.get(r); if (!t || e[0] > t[0]) top.set(r, e); }
  for (const [r, e] of top) if (per[r] >= (rg.open[r] ? OPEN_SHARE : MIN_SHARE) * rg.sizes[r]) out[r] = [Math.round(e[1] / e[0]), Math.round(e[2] / e[0]), Math.round(e[3] / e[0])];
  return out;
}
class Progress {
  constructor(rg, data) { this.rg = rg; this.tracked = rg.sizes.map((s, r) => (!rg.open[r] && s >= MIN_TRACKED ? 1 : 0)); this.total = this.tracked.reduce((a, b) => a + b, 0); this.reset(data); }
  isPaint(d, i) { return !(d[4 * i] === 255 && d[4 * i + 1] === 255 && d[4 * i + 2] === 255); }
  reset(d) {
    this.painted = new Uint8Array(this.rg.labels.length); this.counts = new Int32Array(this.rg.count + 1);
    for (let i = 0; i < this.painted.length; i++) if (this.isPaint(d, i)) { this.painted[i] = 1; this.counts[this.rg.labels[i]]++; }
    this.done = this.calc();
  }
  calc() { return this.tracked.map((t, r) => (t && this.counts[r] >= COMPLETE_SHARE * this.rg.sizes[r] ? 1 : 0)); }
  update(d, rect) {
    const x0 = Math.max(0, rect.x), y0 = Math.max(0, rect.y), x1 = Math.min(1280, rect.right), y1 = Math.min(500, rect.bottom);
    if (x0 >= x1 || y0 >= y1) return [];
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      const i = y * 1280 + x, n = this.isPaint(d, i) ? 1 : 0;
      if (n !== this.painted[i]) { this.counts[this.rg.labels[i]] += n ? 1 : -1; this.painted[i] = n; }
    }
    const done = this.calc(), fresh = [];
    done.forEach((v, r) => { if (v && !this.done[r]) fresh.push(r); });
    this.done = done; return fresh;
  }
  get complete() { return this.total > 0 && this.done.reduce((a, b) => a + b, 0) === this.total; }
}

// ---------------------------------------------------------------- paint.py
let rngState = 12345;
const rnd = () => { rngState = (rngState * 1103515245 + 12345) & 0x7fffffff; return rngState / 0x7fffffff; };
class Canvas {
  constructor() {
    this.el = document.createElement('canvas'); this.el.width = 1280; this.el.height = 500;
    this.ctx = this.el.getContext('2d', { willReadFrequently: true });
    this.ctx.fillStyle = '#fff'; this.ctx.fillRect(0, 0, 1280, 500);
    this.undoStack = []; this.brush = 'round'; this.radius = BRUSH_RADIUS; this.dirty = null; this.color = [230, 40, 70];
    this.page = null; this.last = new Map(); this.travel = new Map(); this.stamps = new Map();
  }
  begin(p, pos) { if (!this.last.size) this.checkpoint(); this.last.set(p, pos); this.travel.set(p, 0); this.segment(p, pos, pos); }
  move(p, pos) { const l = this.last.get(p); if (!l) return; this.segment(p, l, pos); this.last.set(p, pos); }
  end(p) { this.last.delete(p); this.travel.delete(p); }
  endAll() { this.last.clear(); this.travel.clear(); }
  hold() {
    if (this.brush !== 'spray' || !this.last.size) return false;
    for (const pos of this.last.values()) { const r = this.radius; this.mark(R(pos[0] - r - 3, pos[1] - r - 3, 2 * r + 7, 2 * r + 7)); this.spray(pos); }
    return true;
  }
  checkpoint() { this.undoStack.push([this.ctx.getImageData(0, 0, 1280, 500), this.page]); if (this.undoStack.length > UNDO_MAX) this.undoStack.shift(); }
  undo() { this.endAll(); if (!this.undoStack.length) return false; const [img, pg] = this.undoStack.pop(); this.ctx.putImageData(img, 0, 0); this.page = pg; return true; }
  fillPaper() { this.ctx.fillStyle = '#fff'; this.ctx.fillRect(0, 0, 1280, 500); }
  newPage(pg) { this.endAll(); if (this.page != null) this.checkpoint(); this.fillPaper(); this.page = pg; }
  clear() { this.endAll(); this.checkpoint(); this.fillPaper(); }
  load(img) { this.endAll(); this.checkpoint(); this.page = null; this.ctx.putImageData(img, 0, 0); }
  mark(r) { if (!this.dirty) this.dirty = r; else { const x0 = Math.min(this.dirty.x, r.x), y0 = Math.min(this.dirty.y, r.y), x1 = Math.max(this.dirty.right, r.right), y1 = Math.max(this.dirty.bottom, r.bottom); this.dirty = R(x0, y0, x1 - x0, y1 - y0); } }
  segment(p, a, b) {
    const r = this.radius, c = this.ctx;
    this.mark(R(Math.floor(Math.min(a[0], b[0]) - r - 2), Math.floor(Math.min(a[1], b[1]) - r - 2), Math.abs(a[0] - b[0]) + 2 * r + 6, Math.abs(a[1] - b[1]) + 2 * r + 6));
    const dist = Math.hypot(b[0] - a[0], b[1] - a[1]);
    let spacing = Math.max(1, r * (this.brush === 'crayon' ? .5 : .35));
    if (this.brush === 'spray') spacing = Math.max(spacing, r * .8);
    const steps = Math.max(1, Math.floor(dist / spacing)), start = this.travel.get(p) || 0;
    for (let i = dist === 0 ? 0 : 1; i <= steps; i++) {
      const t = i / steps, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t;
      if (this.brush === 'round') disc(c, x, y, r, this.color);
      else if (this.brush === ERASER) disc(c, x, y, r, PAPER);
      else if (this.brush === 'rainbow') disc(c, x, y, r, hsv(((start + dist * t) / RAINBOW_PX) % 1, .85, 1));
      else if (this.brush === 'crayon') c.drawImage(this.stamp(), Math.round(x - r), Math.round(y - r));
      else this.spray([x, y]);
    }
    this.travel.set(p, start + dist);
  }
  spray(p) {
    const r = this.radius, dot = r < 10 ? 1 : 2;
    for (let k = 0; k < 4 + Math.floor(r / 2); k++) { const a = rnd() * TAU, d = r * Math.sqrt(rnd()); disc(this.ctx, p[0] + d * Math.cos(a), p[1] + d * Math.sin(a), dot, this.color); }
  }
  stamp() {                                   // a waxy dab: the colour with speckled gaps (crayon_stamp)
    const key = this.color.join() + '/' + this.radius;
    let s = this.stamps.get(key);
    if (!s) {
      if (this.stamps.size >= 8) this.stamps.delete(this.stamps.keys().next().value);
      const r = this.radius, d = 2 * r; s = document.createElement('canvas'); s.width = s.height = d;
      const x = s.getContext('2d'), img = x.createImageData(d, d);
      for (let j = 0; j < d; j++) for (let i = 0; i < d; i++) {
        const o = 4 * (j * d + i), inside = (i - r + .5) ** 2 + (j - r + .5) ** 2 <= r * r;
        img.data[o] = this.color[0]; img.data[o + 1] = this.color[1]; img.data[o + 2] = this.color[2]; img.data[o + 3] = inside && rnd() < .6 ? 210 : 0;
      }
      x.putImageData(img, 0, 0); this.stamps.set(key, s);
    }
    return s;
  }
  blank() { const d = this.ctx.getImageData(0, 0, 1280, 500).data; for (let i = 0; i < d.length; i += 4) if (d[i] !== 255 || d[i + 1] !== 255 || d[i + 2] !== 255) return false; return true; }
}

// ---------------------------------------------------------------- wheel.py
const shade = (base, t) => (t <= .5 ? base.map(c => Math.round(c * t / .5)) : base.map(c => Math.round(c + (255 - c) * (t - .5) / .5)));
class ColorWheel {
  constructor() {
    this.hue = .97; this.sat = 1; this.t = .5;
    const r = WHEEL_RADIUS, d = 2 * r; this.wheel = document.createElement('canvas'); this.wheel.width = this.wheel.height = d;
    const x = this.wheel.getContext('2d'), img = x.createImageData(d, d);
    for (let j = 0; j < d; j++) for (let i = 0; i < d; i++) {
      const xx = i - r + .5, yy = j - r + .5, dist = Math.hypot(xx, yy), c = hsv(((Math.atan2(-yy, xx) / TAU) % 1 + 1) % 1, Math.min(1, dist / r), 1), o = 4 * (j * d + i);
      img.data[o] = c[0]; img.data[o + 1] = c[1]; img.data[o + 2] = c[2]; img.data[o + 3] = clamp(r - dist + .5, 0, 1) * 255;
    }
    x.putImageData(img, 0, 0);
  }
  get base() { return hsv(this.hue, this.sat, 1); }
  get color() { return shade(this.base, this.t); }
  inWheel(p) { return Math.hypot(p[0] - WHEEL_CENTER[0], p[1] - WHEEL_CENTER[1]) <= WHEEL_RADIUS + 10; }
  inBar(p) { return inR(R(SHADE.x, SHADE.y - 10, SHADE.w, SHADE.h + 20), p); }
  pickWheel(p) { const dx = p[0] - WHEEL_CENTER[0], dy = p[1] - WHEEL_CENTER[1]; this.hue = ((Math.atan2(-dy, dx) / TAU) % 1 + 1) % 1; this.sat = Math.min(1, Math.hypot(dx, dy) / WHEEL_RADIUS); this.t = .5; }
  pickBar(p) { this.t = clamp((p[0] - SHADE.x) / Math.max(1, SHADE.w - 1), 0, 1); }
  draw(ctx) {
    const [cx, cy] = WHEEL_CENTER; ctx.drawImage(this.wheel, cx - WHEEL_RADIUS, cy - WHEEL_RADIUS);
    const mx = cx + Math.cos(this.hue * TAU) * this.sat * WHEEL_RADIUS, my = cy - Math.sin(this.hue * TAU) * this.sat * WHEEL_RADIUS;
    ring(ctx, mx, my, 14, [255, 255, 255], 5); ring(ctx, mx, my, 16, [40, 34, 40], 2);
    const g = ctx.createLinearGradient(SHADE.x, 0, SHADE.right, 0), b = this.base;
    g.addColorStop(0, '#000'); g.addColorStop(.5, rgb(b)); g.addColorStop(1, '#fff'); ctx.fillStyle = g; ctx.fillRect(SHADE.x, SHADE.y, SHADE.w, SHADE.h);
    frame(ctx, SHADE, [40, 34, 40], 2, 8);
    const bx = SHADE.x + this.t * (SHADE.w - 1), knob = R(bx - 11, SHADE.cy - (SHADE.h + 16) / 2, 22, SHADE.h + 16);
    box(ctx, knob, this.color, 8); frame(ctx, knob, [255, 255, 255], 4, 8); frame(ctx, R(knob.x - 2, knob.y - 2, knob.w + 4, knob.h + 4), [40, 34, 40], 2, 10);
  }
}

// ---------------------------------------------------------------- show.py: the snap, and the sparkle
const STAR_SIZES = [8, 12, 16, 22, 28];
function drawStar(ctx, x, y, size) {
  const c = size / 2, pts = [...Array(8).keys()].map(k => [x - c + c + (k % 2 ? c * .28 : c) * Math.cos(k * Math.PI / 4 - Math.PI / 2), y - c + c + (k % 2 ? c * .28 : c) * Math.sin(k * Math.PI / 4 - Math.PI / 2)]);
  poly(ctx, pts, [255, 205, 60]); disc(ctx, x, y, Math.max(1, Math.floor(size / 6)), [255, 255, 240]);
}
class Burst {
  constructor(x, y, seed) { let s = seed * 9301 + 49297; const r = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; }; this.x = x; this.y = y; this.t = 0; this.bits = [...Array(7)].map(() => [r() * TAU, 36 + r() * 34, 1 + Math.floor(r() * 4)]); }
  get done() { return this.t >= .7; }
  draw(ctx, ox, oy) {
    const f = Math.min(1, this.t / .7), e = 1 - (1 - f) ** 2;
    for (const [a, d, s] of this.bits) drawStar(ctx, ox + this.x + Math.cos(a) * d * e, oy + this.y + Math.sin(a) * d * e, STAR_SIZES[clamp(Math.round(s * (1 - f * .8)), 0, 4)]);
    if (f < .35) drawStar(ctx, ox + this.x, oy + this.y, 28);
  }
}
class Show {
  constructor(before, rg, colours) {
    this.c = document.createElement('canvas'); this.c.width = 1280; this.c.height = 500; this.x = this.c.getContext('2d');
    this.img = new ImageData(new Uint8ClampedArray(before.data), 1280, 500); this.x.putImageData(this.img, 0, 0);
    this.t = 0; this.rg = rg; this.final = false;
    if (rg) {
      const order = [...Array(rg.count).keys()].map(i => i + 1);
      order.sort((a, b) => Math.hypot(rg.cx[a] - 640, (rg.cy[a] - 250) * 2.2) - Math.hypot(rg.cx[b] - 640, (rg.cy[b] - 250) * 2.2));
      this.pops = order; this.fill = colours.map(c => c || PAPER); this.popAt = order.map((_, i) => SECONDS * (i + 1) / Math.max(1, order.length)); this.next = 0;
      // the neat picture: every region its colour, lines and specks white
      this.after = new ImageData(1280, 500);
      for (let i = 0; i < rg.labels.length; i++) { const r = rg.labels[i], c = r && colours[r] ? colours[r] : PAPER; this.after.data.set([c[0], c[1], c[2], 255], 4 * i); }
    }
  }
  get done() { return this.t >= SECONDS; }
  finish() { this.update(SECONDS); }
  update(dt) {
    this.t = Math.min(SECONDS, this.t + dt);
    if (this.final) return false;
    let changed = false;
    if (this.rg) {
      while (this.next < this.pops.length && this.popAt[this.next] <= this.t) {
        const r = this.pops[this.next++], c = this.fill[r];
        for (const i of this.rg.pixels[r]) { this.img.data[4 * i] = c[0]; this.img.data[4 * i + 1] = c[1]; this.img.data[4 * i + 2] = c[2]; }
        changed = true;
      }
      if (changed) this.x.putImageData(this.img, 0, 0);
    }
    if (this.t >= SECONDS) { if (this.after) this.x.putImageData(this.after, 0, 0); this.final = true; changed = true; }
    return changed;
  }
}

// ---------------------------------------------------------------- the app (main.py)
class App {
  constructor() {
    this.canvases = {}; for (const m of MODES) this.canvases[m] = new Canvas();
    this.mode = 'free'; this.brushRadius = BRUSH_RADIUS; this.eraserRadius = ERASER_RADIUS;
    this.sounds = new Sounds(); this.volume = 1; this.progressBy = {}; this.bursts = []; this.steps = 0; this.finishAt = null; this.savedUntil = 0;
    this.saved = []; this.gallery = null; this.galleryScroll = 0; this.galleryPress = null; this.deleting = null;
    this.wheel = new ColorWheel(); this.canvas.color = this.wheel.color; this.picking = false;
    this.view = 'paint'; this.show = null; this.playing = null; this.owner = new Map(); this.switchDown = null; this.now = 0;
  }
  get canvas() { return this.canvases[this.mode]; }
  local(p) { return [p[0] - CANVAS.x, p[1] - CANVAS.y]; }
  pointer(kind, pid, x, y) {
    const pos = [x, y];
    if (kind === 'down') { this.sounds.wake(); this.down(pid, pos); return; }
    const owner = this.owner.get(pid);
    if (kind === 'move') {
      if (owner === 'canvas') this.canvas.move(pid, this.local(pos));
      else if (owner === 'wheel' || owner === 'shade') this.pick(owner, pos);
      else if (owner === 'slider') this.slide(pos);
      else if (owner === 'gallery') this.galleryDrag(pid, pos);
      else if (owner === 'volume') this.setVolume(pos);
      return;
    }
    this.owner.delete(pid);
    if (owner === 'gallery') { const pr = this.galleryPress; this.galleryPress = null; if (pr && pr[0] === pid && !pr[3] && this.gallery) this.loadAt(pr[1]); }
    if (owner === 'volume') { this.setVolume(pos); this.sounds.ting(0); }
    if (owner === 'switch') { if (kind === 'up' && inR(CONSOLES, pos)) window.location.href = '../port-picker/index.html'; this.switchDown = null; }
    else if (owner === 'canvas') this.canvas.end(pid);
  }
  down(pid, pos) {
    if (inR(CONSOLES, pos)) { this.owner.set(pid, 'switch'); this.switchDown = pid; return; }
    if (inR(VOLUME, pos)) { this.owner.set(pid, 'volume'); this.setVolume(pos); return; }
    if (this.view === 'show') { this.owner.set(pid, 'ui'); this.showTap(pos); return; }
    if (inR(CANVAS, pos) && this.gallery) { this.owner.set(pid, 'gallery'); this.galleryPress = [pid, pos, this.galleryScroll, false]; return; }
    if (inR(CANVAS, pos) && this.picking) { this.owner.set(pid, 'ui'); this.chooseAt(pos); return; }
    if (inR(CANVAS, pos)) {
      if (this.finishAt != null) { this.owner.set(pid, 'ui'); return; }
      this.owner.set(pid, 'canvas'); this.canvas.begin(pid, this.local(pos)); return;
    }
    if (inR(SLIDER, pos)) { this.owner.set(pid, 'slider'); this.slide(pos); return; }
    if (this.wheel.inWheel(pos) || this.wheel.inBar(pos)) { const o = this.wheel.inWheel(pos) ? 'wheel' : 'shade'; this.owner.set(pid, o); this.pick(o, pos); return; }
    this.owner.set(pid, 'ui'); this.tap(pos);
  }
  tap(pos) {
    const galleryTap = inR(GALLERY, pos) && this.mode === 'free';
    if (this.gallery) this.gallery = null;
    else if (galleryTap) { this.deleting = null; this.galleryScroll = 0; this.openGallery(); }
    for (const m of MODES) if (inR(MODE_RECTS[m], pos)) this.setMode(m);
    for (const b of BRUSHES) if (inR(BRUSH_RECTS[b], pos)) { this.canvas.brush = b; this.canvas.radius = this.brushRadius; }
    if (inR(ERASER_R, pos)) { this.canvas.brush = ERASER; this.canvas.radius = this.eraserRadius; }
    if (inR(UNDO, pos)) { this.canvas.undo(); this.releaseCanvas(); this.closePicker(); this.recount(); }
    else if (inR(CLEAR, pos)) { this.canvas.clear(); this.releaseCanvas(); this.closePicker(); this.recount(); }
    else if (inR(PICTURES, pos) && this.mode !== 'free') { this.picking = !this.picking || this.canvas.page == null; this.releaseCanvas(); }
    else if (inR(SAVE, pos) && this.mode === 'free') this.save();
    else if (inR(DONE, pos) && !this.picking) this.finish();
  }
  slide(pos) { const r = sliderRadius(pos[0]); if (this.canvas.brush === ERASER) this.eraserRadius = r; else this.brushRadius = r; this.canvas.radius = r; }
  setVolume(pos) { this.volume = clamp((pos[0] - VOL_X0) / (VOL_X1 - VOL_X0), 0, 1); this.sounds.volume = this.volume; }
  get sliding() { return [...this.owner.values()].includes('slider'); }
  save() {
    const c = this.canvas; c.endAll(); this.releaseCanvas();
    if (c.blank()) return;
    this.savedUntil = this.now + SAVED_SHOW;
    const img = c.ctx.getImageData(0, 0, 1280, 500), sig = Array.prototype.join.call(img.data.subarray(0, 4000), '') + img.data.length;
    if (this.lastSig === sig && this.saved.length) return;
    const t = document.createElement('canvas'); t.width = THUMB[0]; t.height = THUMB[1]; t.getContext('2d').drawImage(c.el, 0, 0, THUMB[0], THUMB[1]);
    this.saved.unshift({ img, thumb: t }); this.lastSig = sig; this.sounds.tada();
  }
  openGallery() { this.canvas.endAll(); this.releaseCanvas(); this.gallery = this.saved.map((s, i) => [s, gridRect(i)]); this.galleryScroll = Math.min(this.galleryScroll, this.maxScroll()); }
  maxScroll() { const rows = Math.ceil((this.gallery || []).length / 3); return Math.max(0, Math.round(rows * GALLERY_ROW - CANVAS.h)); }
  galleryDrag(pid, pos) {
    const pr = this.galleryPress; if (!pr || pr[0] !== pid) return;
    const dy = pos[1] - pr[1][1]; if (!pr[3] && Math.abs(dy) < DRAG_SLOP) return;
    pr[3] = true; this.galleryScroll = clamp(Math.round(pr[2] - dy), 0, this.maxScroll());
  }
  binRect(r) { return R(r.right - BIN - 6, r.y + 6, BIN, BIN); }
  loadAt(pos) {
    const shown = this.gallery.map(([s, r]) => [s, R(r.x, r.y - this.galleryScroll, r.w, r.h)]);
    for (const [s, r] of shown) if (inR(this.binRect(r), pos)) { if (this.deleting === s) { this.saved = this.saved.filter(x => x !== s); this.deleting = null; this.lastSig = null; } else this.deleting = s; this.openGallery(); return; }
    if (this.deleting) { this.deleting = null; this.openGallery(); return; }
    for (const [s, r] of shown) if (inR(r, pos)) { this.canvas.load(s.img); this.gallery = null; return; }
  }
  progress() {
    const c = this.canvas; if (c.page == null) return null;
    let e = this.progressBy[this.mode];
    if (!e || e[0] !== c.page) { e = this.progressBy[this.mode] = [c.page, new Progress(regions(c.page, this.mode), c.ctx.getImageData(0, 0, 1280, 500).data)]; c.dirty = null; }
    return e[1];
  }
  recount() { const p = this.progress(); if (p) p.reset(this.canvas.ctx.getImageData(0, 0, 1280, 500).data); this.canvas.dirty = null; }
  paintTick(dt) {
    this.canvas.hold();
    if (this.savedUntil && this.now >= this.savedUntil) this.savedUntil = 0;
    const c = this.canvas;
    if (c.dirty) {
      const rect = c.dirty; c.dirty = null;
      const p = this.progress();
      if (p && this.finishAt == null) {
        const was = p.complete, x0 = clamp(rect.x, 0, 1280), y0 = clamp(rect.y, 0, 500), w = clamp(rect.right, 0, 1280) - x0, h = clamp(rect.bottom, 0, 500) - y0;
        if (w > 0 && h > 0) {
          const part = c.ctx.getImageData(x0, y0, w, h).data, full = this.scratch || (this.scratch = new Uint8ClampedArray(1280 * 500 * 4));
          for (let y = 0; y < h; y++) full.set(part.subarray(y * w * 4, (y + 1) * w * 4), ((y0 + y) * 1280 + x0) * 4);
          for (const r of p.update(full, R(x0, y0, w, h))) { this.steps++; this.sounds.ting(this.steps); this.bursts.push(new Burst(p.rg.cx[r], p.rg.cy[r], this.steps)); }
        }
        if (p.complete && !was) { c.endAll(); this.releaseCanvas(); this.finishAt = this.now + FINISH_DELAY; }
      }
    }
    for (const b of this.bursts) b.t += dt;
    this.bursts = this.bursts.filter(b => !b.done);
    if (this.finishAt != null && this.now >= this.finishAt) { this.finishAt = null; this.bursts = []; this.sounds.tada(); this.finish(); }
  }
  finish() {
    const c = this.canvas;
    if (c.blank()) return;
    c.endAll(); this.releaseCanvas();
    const before = c.ctx.getImageData(0, 0, 1280, 500);
    if (c.page != null) { const rg = regions(c.page, this.mode); this.show = new Show(before, rg, regionColours(rg, before.data)); this.showOutline = page(c.page, this.mode).outline; }
    else { this.show = new Show(before, null, null); this.show.finish(); this.showOutline = null; }
    this.view = 'show'; this.playing = 'show';
  }
  showTap(pos) {
    for (const m of MODES) if (inR(MODE_RECTS[m], pos)) { this.leaveShow(); this.setMode(m); return; }
    if (inR(BACK, pos)) this.leaveShow();
    else if (inR(REPLAY, pos)) { const c = this.canvas; this.finish(); if (c.page == null) this.show.finish(); }
    else if (inR(CANVAS, pos) && this.playing === 'show') this.show.finish();
  }
  leaveShow() { this.view = 'paint'; this.show = null; this.playing = null; }
  setMode(m) {
    if (m === this.mode) return;
    const old = this.canvas; old.endAll(); this.releaseCanvas(); this.gallery = null; this.mode = m;
    const n = this.canvas; n.brush = old.brush; n.radius = old.radius; n.color = old.color;
    this.picking = m !== 'free' && n.page == null;
  }
  chooseAt(pos) { PAGE_NAMES.forEach((name, i) => { if (inR(PICK_RECTS[i], pos)) { if (this.canvas.page !== name) { this.canvas.newPage(name); this.recount(); } this.picking = false; } }); }
  closePicker() { if (this.canvas.page != null) this.picking = false; }
  releaseCanvas() { for (const [p, o] of this.owner) if (o === 'canvas') this.owner.set(p, 'ui'); }
  pick(o, pos) { if (o === 'wheel') this.wheel.pickWheel(pos); else this.wheel.pickBar(pos); this.canvas.color = this.wheel.color; }
  tick(t, dt) {
    this.now = t;
    if (this.view === 'show') { if (this.playing === 'show') { this.show.update(dt); if (this.show.done) this.playing = null; } }
    else this.paintTick(dt);
  }

  // ---- drawing (render and _draw_chrome)
  draw(ctx) {
    ctx.fillStyle = rgb(BG); ctx.fillRect(0, 0, W, H);
    let x = TITLE.x + 6;                                         // the title, a rainbow letter by letter
    ctx.font = font(46); ctx.textBaseline = 'top'; ctx.textAlign = 'left';
    [...'Little'].forEach((ch, i) => { ctx.fillStyle = rgb(hsv(i / 7, .8, .9)); ctx.fillText(ch, x, TITLE.y + 4); x += ctx.measureText(ch).width; });
    x = TITLE.x + 6; [...'Painter'].forEach((ch, i) => { ctx.fillStyle = rgb(hsv((i + 3) / 7, .8, .9)); ctx.fillText(ch, x, TITLE.y + 50); x += ctx.measureText(ch).width; });
    for (const m of MODES) { const r = MODE_RECTS[m]; button(ctx, r, m === this.mode); icons.mode(ctx, m, r, INK); text(ctx, MODE_LABELS[m], 30, INK, r.x + 108, r.cy); }
    box(ctx, CONSOLES, this.switchDown != null ? [48, 64, 88] : PANEL, 18); frame(ctx, CONSOLES, EDGE, 2, 18); text(ctx, 'CONSOLES', 30, this.switchDown != null ? [255, 255, 255] : INK, CONSOLES.cx, CONSOLES.cy, 'center');
    this.drawVolume(ctx);
    if (this.view === 'show') {
      button(ctx, BACK); icons.back(ctx, BACK); text(ctx, 'BACK', 30, INK, BACK.x + 92, BACK.cy);
      button(ctx, REPLAY); icons.replay(ctx, REPLAY); text(ctx, 'AGAIN', 34, INK, REPLAY.x + 100, REPLAY.cy);
      frame(ctx, R(CANVAS.x - 4, CANVAS.y - 4, CANVAS.w + 8, CANVAS.h + 8), EDGE, 4, 6);
      ctx.drawImage(this.show.c, CANVAS.x, CANVAS.y); if (this.showOutline) ctx.drawImage(this.showOutline, CANVAS.x, CANVAS.y);
      this.movieButton(ctx, MOVIE, this.mode === 'free' ? 'BALLOON' : 'MOVIE');
      if (this.mode === 'free') this.movieButton(ctx, TEDDY, '3D');
      return;
    }
    const color = this.canvas.color, erasing = this.canvas.brush === ERASER;
    for (const b of BRUSHES) { button(ctx, BRUSH_RECTS[b], b === this.canvas.brush); icons.brush(ctx, b, BRUSH_RECTS[b], color); }
    button(ctx, ERASER_R, erasing); icons.eraser(ctx, ERASER_R); text(ctx, 'ERASER', 27, INK, ERASER_R.x + 92, ERASER_R.cy);
    box(ctx, SLIDER, PANEL, 18); frame(ctx, SLIDER, EDGE, 3, 18);
    const cy = SLIDER.cy; poly(ctx, [[KNOB_X0, cy - 2], [KNOB_X1, cy - 12], [KNOB_X1, cy + 12], [KNOB_X0, cy + 2]], EDGE); disc(ctx, KNOB_X1, cy, 12, EDGE);
    const kx = sliderX(this.canvas.radius); disc(ctx, kx, cy, this.canvas.radius, erasing ? PAPER : color); ring(ctx, kx, cy, this.canvas.radius + 2, INK, 3);
    button(ctx, UNDO); icons.undo(ctx, UNDO); text(ctx, 'UNDO', 30, INK, UNDO.x + 92, UNDO.cy);
    button(ctx, CLEAR); icons.clear(ctx, CLEAR); text(ctx, 'CLEAR', 34, INK, CLEAR.x + 100, CLEAR.cy);
    if (this.mode !== 'free') { button(ctx, PICTURES, this.picking); icons.pictures(ctx, PICTURES); text(ctx, 'PICTURES', 34, INK, PICTURES.x + 104, PICTURES.cy); }
    else {
      const sv = !!this.savedUntil; button(ctx, SAVE, sv); icons.save(ctx, SAVE); text(ctx, sv ? 'SAVED!' : 'SAVE', 34, INK, SAVE.x + 104, SAVE.cy);
      button(ctx, GALLERY, !!this.gallery); icons.gallery(ctx, GALLERY); text(ctx, 'GALLERY', 34, INK, GALLERY.x + 104, GALLERY.cy);
    }
    this.wheel.draw(ctx);
    box(ctx, DONE, GOLD, 22); frame(ctx, DONE, INK, 4, 22);
    const sc = [DONE.x + 62, DONE.cy]; poly(ctx, starPts(sc, 38, 16), [255, 255, 255]); poly(ctx, starPts(sc, 38, 16), INK, 4); text(ctx, 'DONE!', 46, INK, DONE.x + 120, DONE.cy);
    frame(ctx, R(CANVAS.x - 4, CANVAS.y - 4, CANVAS.w + 8, CANVAS.h + 8), EDGE, 4, 6);
    if (this.gallery) { this.drawGallery(ctx); return; }
    if (this.picking) {
      ctx.fillStyle = rgb(BG); ctx.fillRect(CANVAS.x, CANVAS.y, CANVAS.w, CANVAS.h);
      PAGE_NAMES.forEach((name, i) => { const r = PICK_RECTS[i], on = name === this.canvas.page; ctx.drawImage(thumbnail(name, this.mode), r.x, r.y); frame(ctx, R(r.x - 4, r.y - 4, r.w + 8, r.h + 8), on ? SELECT : EDGE, on ? 6 : 3, 8); });
      return;
    }
    ctx.drawImage(this.canvas.el, CANVAS.x, CANVAS.y);
    if (this.canvas.page != null) ctx.drawImage(page(this.canvas.page, this.mode).outline, CANVAS.x, CANVAS.y);
    for (const b of this.bursts) b.draw(ctx, CANVAS.x, CANVAS.y);
    if (this.sliding) { const r = this.canvas.radius; disc(ctx, CANVAS.cx, CANVAS.cy, r, erasing ? PAPER : color); ring(ctx, CANVAS.cx, CANVAS.cy, r + 2, INK, 3); ring(ctx, CANVAS.cx, CANVAS.cy, r + 8, SELECT, 3); }
  }
  drawVolume(ctx) {
    box(ctx, VOLUME, PANEL, 18); frame(ctx, VOLUME, EDGE, 3, 18);
    const cx = VOLUME.x + 40, cy = VOLUME.cy, v = this.volume;
    poly(ctx, [[cx - 22, cy - 9], [cx - 10, cy - 9], [cx + 6, cy - 24], [cx + 6, cy + 24], [cx - 10, cy + 9], [cx - 22, cy + 9]], INK);
    if (v <= 0) { seg(ctx, [cx + 14, cy - 12], [cx + 34, cy + 12], [230, 50, 50], 6); seg(ctx, [cx + 14, cy + 12], [cx + 34, cy - 12], [230, 50, 50], 6); }
    else for (let k = 0; k < 1 + Math.round(v * 2); k++) arc(ctx, cx + 6, cy, 14 + 9 * k, -.7, .7, INK, 4);
    const x = VOL_X0 + v * (VOL_X1 - VOL_X0);
    seg(ctx, [VOL_X0, cy], [VOL_X1, cy], EDGE, 12); seg(ctx, [VOL_X0, cy], [x, cy], SELECT, 12);
    disc(ctx, x, cy, 22, PANEL); ring(ctx, x, cy, 22, INK, 4);
  }
  movieButton(ctx, r, word) {           // 'none': greyed (the movie clips and the balloon are not in this port)
    box(ctx, r, [238, 232, 226], 26); frame(ctx, r, EDGE, 4, 26);
    const cx = r.x + 78, cy = r.cy, tri = [[cx - 26, cy - 38], [cx + 40, cy], [cx - 26, cy + 38]];
    poly(ctx, tri, [248, 244, 240]); poly(ctx, tri, [190, 180, 176], 5);
    text(ctx, word, word.length < 6 ? 44 : 36, [190, 180, 176], r.x + 140, cy);
  }
  drawGallery(ctx) {
    ctx.fillStyle = rgb(BG); ctx.fillRect(CANVAS.x, CANVAS.y, CANVAS.w, CANVAS.h);
    if (!this.gallery.length) { text(ctx, 'Nothing saved yet: draw, then tap SAVE', 40, INK, CANVAS.cx, CANVAS.cy, 'center'); return; }
    ctx.save(); ctx.beginPath(); ctx.rect(CANVAS.x, CANVAS.y, CANVAS.w, CANVAS.h); ctx.clip();
    for (const [s, r0] of this.gallery) {
      const r = R(r0.x, r0.y - this.galleryScroll, r0.w, r0.h), armed = s === this.deleting;
      ctx.drawImage(s.thumb, r.x, r.y); frame(ctx, R(r.x - 4, r.y - 4, r.w + 8, r.h + 8), armed ? [230, 50, 50] : EDGE, armed ? 6 : 3, 8);
      icons.bin(ctx, this.binRect(r), armed);
    }
    ctx.restore();
  }
}

Promise.all([window.PortShell.loadFonts(), loadPages()]).then(() => {
  const app = new App();
  window.LITTLE_PAINTER = app;
  const dark = new Float32Array(565 * 3);
  window.PortShell.start({
    width: W, height: H, stripHeight: 96,
    onPointer: (type, id, x, y) => app.pointer(type, id, x, y),
    onFrame(ctx, dt, t) { app.tick(t, dt); app.draw(ctx); },
    leds: () => ({ rgb: dark, n: 565, label: 'SIMULATED LED STRIP · LITTLE PAINTER DRIVES NO LEDS: THE LAUNCHER BLANKS THE STRIP, IT STAYS DARK' }),
  });
});
})();
