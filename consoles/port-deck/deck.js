/* The original LED console deck (src/ui/deck.py + panels.py, rig theme): ten brass panels in an
   endless vertical deck, driven by the spring-loaded shuttle lever and the panel dots on the
   right rail. One effect layer (src/effects via effects.js) runs through the master brightness,
   hue shift and speed of frame_compute.py into the simulated strip. 1024 x 600. */
'use strict';
(function () {
const { Effect, hsvToRgb, rgbToHsv, hexToRgb8, rgb8ToHex, pmod, clamp, TAU } = window.FX;
const W = 1024, H = 600, N = 300;
const B = {
  screen_bg: [10, 6, 4], panel_bg_top: [33, 20, 8], panel_bg_bot: [21, 12, 4], panel_alt_top: [26, 17, 8], panel_alt_bot: [10, 6, 4], well: [5, 2, 0],
  orange: [255, 153, 0], orange_dark: [102, 51, 0], amber: [255, 187, 51], gold: [204, 170, 102], peach: [255, 204, 102], cream: [255, 245, 214],
  brass_hi: [245, 231, 200], brass_mid: [216, 184, 112], brass_lo: [170, 122, 48], brass_deep: [90, 58, 16],
  text: [255, 204, 102], text_bright: [255, 245, 214], text_dim: [136, 102, 51], text_dimmer: [85, 58, 24], text_black: [42, 26, 5],
  led_green: [136, 255, 102], led_green_lo: [34, 102, 17], led_red: [255, 34, 0], led_amber: [255, 119, 51], danger: [204, 34, 0],
  header_orange: [255, 153, 0], header_orange_dark: [204, 106, 0], screw_lo: [10, 6, 4], screw_mid: [42, 31, 16], screw_hi: [106, 86, 56],
};
const MAX_LEVER_THROW_PX = 130, SPRING_HALF_LIFE_MS = 60, JUMP_DURATION_S = .35, DETENT_FLASH_S = .15, TOGGLE_THRESHOLD = .4, RAIL_W = 124;
const rgb = (c, a) => (a == null ? `rgb(${c[0]},${c[1]},${c[2]})` : `rgba(${c[0]},${c[1]},${c[2]},${a})`);
const R = (x, y, w, h) => ({ x, y, w, h, get right() { return this.x + this.w; }, get bottom() { return this.y + this.h; }, get cx() { return this.x + this.w / 2; }, get cy() { return this.y + this.h / 2; } });
const inR = (r, p) => p[0] >= r.x && p[0] < r.x + r.w && p[1] >= r.y && p[1] < r.y + r.h;
const antonio = (s, bold = true) => `${s}px "${bold ? 'Antonio-Bold' : 'Antonio-Regular'}", sans-serif`;
const mono = (s, bold = false) => `${s}px "${bold ? 'DMMono-Medium' : 'DMMono-Regular'}", monospace`;
function text(ctx, s, f, c, x, y, align = 'left', base = 'middle') { ctx.font = f; ctx.fillStyle = Array.isArray(c) ? rgb(c) : c; ctx.textAlign = align; ctx.textBaseline = base; ctx.fillText(s, x, y); }
function rrPath(ctx, r, rad) { const { x, y, w, h } = r; rad = Math.min(rad, w / 2, h / 2); ctx.beginPath(); ctx.moveTo(x + rad, y); ctx.arcTo(x + w, y, x + w, y + h, rad); ctx.arcTo(x + w, y + h, x, y + h, rad); ctx.arcTo(x, y + h, x, y, rad); ctx.arcTo(x, y, x + w, y, rad); ctx.closePath(); }
function vgrad(ctx, r, top, bot, rad = 0) { const g = ctx.createLinearGradient(0, r.y, 0, r.y + r.h); g.addColorStop(0, rgb(top)); g.addColorStop(1, rgb(bot)); ctx.fillStyle = g; if (rad) { rrPath(ctx, r, rad); ctx.fill(); } else ctx.fillRect(r.x, r.y, r.w, r.h); }
function deepWell(ctx, r, rad = 6) { vgrad(ctx, r, B.well, B.well, rad); ctx.strokeStyle = 'rgba(0,0,0,0.9)'; ctx.lineWidth = 2; rrPath(ctx, R(r.x + 1, r.y + 1, r.w - 2, r.h - 2), rad); ctx.stroke(); ctx.strokeStyle = 'rgba(255,180,80,0.08)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(r.x + rad, r.bottom - .5); ctx.lineTo(r.right - rad, r.bottom - .5); ctx.stroke(); }
function screw(ctx, x, y) { const g = ctx.createRadialGradient(x - 1.5, y - 1.5, 0, x, y, 6); g.addColorStop(0, rgb(B.screw_hi)); g.addColorStop(.6, rgb(B.screw_mid)); g.addColorStop(1, rgb(B.screw_lo)); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 5, 0, TAU); ctx.fill(); ctx.strokeStyle = rgb(B.screw_lo); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x - 3, y + 3); ctx.lineTo(x + 3, y - 3); ctx.stroke(); }
function chassis(ctx, r, rad = 8, screws = true, top = B.panel_bg_top, bot = B.panel_bg_bot) {
  vgrad(ctx, r, top, bot, rad);
  ctx.strokeStyle = 'rgba(255,200,120,0.12)'; ctx.lineWidth = 1; rrPath(ctx, R(r.x + .5, r.y + .5, r.w - 1, r.h - 1), rad); ctx.stroke();
  if (screws) for (const [x, y] of [[r.x + 10, r.y + 10], [r.right - 10, r.y + 10], [r.x + 10, r.bottom - 10], [r.right - 10, r.bottom - 10]]) screw(ctx, x, y);
}
function knob(ctx, x, y, d) { const g = ctx.createRadialGradient(x - d * .18, y - d * .2, 0, x, y, d / 2); g.addColorStop(0, rgb(B.brass_hi)); g.addColorStop(.45, rgb(B.brass_mid)); g.addColorStop(.8, rgb(B.brass_lo)); g.addColorStop(1, rgb(B.brass_deep)); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, d / 2, 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 1; ctx.stroke(); }
const darker = c => c.map(v => Math.round(v * .42));

class Button {
  constructor(rect, label, onClick, color = [58, 31, 8], fontSize = 14) { Object.assign(this, { rect, label, onClick, color, fontSize }); this.toggled = false; this.pressed = false; }
  draw(ctx) {
    const r = this.rect, lum = .299 * this.color[0] + .587 * this.color[1] + .114 * this.color[2];
    let top = this.color, bot = darker(this.color), tc = lum > 140 ? B.text_black : B.text_bright;
    if (this.toggled) { top = B.orange; bot = B.orange_dark; tc = B.text_black; }
    const y = r.y + (this.pressed ? 2 : 0);
    if (!this.pressed) { ctx.fillStyle = 'rgba(0,0,0,0.63)'; ctx.fillRect(r.x + 3, r.bottom, r.w - 6, 2); }
    vgrad(ctx, R(r.x, y, r.w, r.h), top, bot, 5);
    ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(r.x + 4, y + 1.5); ctx.lineTo(r.right - 4, y + 1.5); ctx.stroke();
    text(ctx, typeof this.label === 'function' ? this.label() : this.label, antonio(this.fontSize), tc, r.cx, y + r.h / 2 + 1, 'center');
  }
}
class Slider {
  constructor(rect, lo, hi, value, onChange, label, color = B.orange, fmt) { Object.assign(this, { rect, lo, hi, value, onChange, label, color, fmt }); this.drag = false; }
  set(x) { const r = this.rect; this.value = this.lo + clamp((x - r.x) / r.w, 0, 1) * (this.hi - this.lo); if (this.onChange) this.onChange(this.value); }
  draw(ctx) {
    const r = this.rect, f = (this.value - this.lo) / Math.max(1e-9, this.hi - this.lo), fw = Math.floor(f * (r.w - 4));
    deepWell(ctx, r, r.h / 2);
    if (fw > 4) vgrad(ctx, R(r.x + 2, r.y + 2, fw, r.h - 4), this.color, darker(this.color), (r.h - 4) / 2);
    const d = r.h + 4 + (this.drag ? 10 : 0); knob(ctx, r.x + Math.max(2, fw) + 2, r.cy, d);
    if (this.label) text(ctx, this.label.toUpperCase(), mono(9, true), B.text_dim, r.x, r.y - 7);
    if (this.fmt) text(ctx, this.fmt(this.value), mono(11, true), B.peach, r.right, r.y - 7, 'right');
  }
}

// ------------------------------------------------------------------ app state + frame_compute.py
const PALETTES = [
  ['FEDERATION', ['#0a0814', '#1a3a6a', '#3a7adc', '#9bdcff', '#fff5d6']], ['KLINGON', ['#0a0000', '#3a0408', '#a0181c', '#ff5c2a', '#ffd66b']],
  ['ROMULAN', ['#020a08', '#0a4030', '#2f9a6a', '#aedab0', '#f0fff5']], ['BORG', ['#020205', '#0a2a14', '#3aa050', '#80ff80', '#c4ffd0']],
  ['VULCAN', ['#100009', '#5a0c2a', '#c43880', '#ff9ad0', '#ffe2f0']], ['NEUTRAL', ['#1a0e04', '#5a3a10', '#cc9966', '#ffd8a8', '#fff5d6']],
];
const DEFAULTS = {
  solid: { color: '#ff5500', hue_drift: 0, brightness: 1 }, gradient: { stops: [{ pos: 0, color: '#ff0044' }, { pos: .5, color: '#ffcc00' }, { pos: 1, color: '#00aaff' }], speed: 0, brightness: 1 },
  chase: { color: '#00ff88', width: .12, speed: .4, brightness: 1, wrap: true }, rainbow: { wavelength: 1, speed: .2, saturation: 1, brightness: 1 },
  sparkle: { color: '#ffffff', density: .04, decay: 3, brightness: 1, color_jitter: 0 }, meteor: { color: '#ff4400', speed: .7, trail: .25, brightness: 1 },
  fire: { speed: 1, intensity: 1, brightness: 1 }, radial_wave: { origin_x: .5, origin_y: .5, freq: 4, speed: .6, saturation: 1, brightness: 1 },
  linear_wave: { origin_x: .5, origin_y: .5, angle_deg: 0, wavelength: .3, speed: .5, saturation: 1, brightness: 1 }, plasma: { scale: 3, speed: .3, palette: 'warm', brightness: 1 },
};
const FX_LABEL = { solid: 'SOLID', gradient: 'GLIDE', chase: 'SCAN', rainbow: 'SPECTRUM', sparkle: 'BURST', meteor: 'COMET', fire: 'EMBER', radial_wave: 'PULSE', linear_wave: 'WARP', plasma: 'PLASMA' };
const DENSITY_KEY = { chase: ['width', .01, .6], sparkle: ['density', 0, 1], meteor: ['trail', .02, 1], fire: ['intensity', .2, 2.5], radial_wave: ['freq', .5, 20], linear_wave: ['wavelength', .05, 2], plasma: ['scale', .5, 12], rainbow: ['wavelength', .1, 5], gradient: ['speed', -1, 1], solid: ['hue_drift', 0, 1] };
function applyPalette(id, params, stops) {
  if (!stops) return;
  const n = stops.length; params.palette_stops = stops.slice();
  if (id === 'gradient') params.stops = stops.map((s, i) => ({ pos: i / Math.max(1, n - 1), color: s }));
  if (['solid', 'chase', 'sparkle', 'meteor'].includes(id)) params.color = stops[Math.floor(n / 2)];
}
class App {
  constructor() {
    this.masterBrightness = 200; this.powerSave = 200; this.masterHue = 0; this.masterSpeed = 1;
    this.paletteIdx = 0; this.palette = PALETTES[0][1].slice();
    this.layer = null; this.setEffect('gradient');
    this.paused = false; this.frame = new Float32Array(N * 3); this.preview = new Float32Array(N * 3); this.held = new Float32Array(N * 3);
    this.t = 0; this.toastMsg = null; this.toastUntil = 0; this.scenes = []; this.fps = 60;
  }
  setEffect(id, keepSpeed) {
    const params = JSON.parse(JSON.stringify(DEFAULTS[id]));
    applyPalette(id, params, this.palette);
    const old = this.layer;
    this.layer = { id, params, effect: new Effect(id, N), speed: old ? old.speed : 1, dir: old ? old.dir : 1, opacity: old ? old.opacity : 1, enabled: old ? old.enabled : true };
  }
  setPalette(stops) { this.palette = stops.slice(); applyPalette(this.layer.id, this.layer.params, this.palette); }
  toast(m) { this.toastMsg = m; this.toastUntil = performance.now() / 1000 + 2.5; }
  step(dt) {
    this.t += dt * this.masterSpeed * this.layer.speed * this.layer.dir;
    const out = this.preview, bright = this.masterBrightness / 255;
    out.fill(0);
    if (this.layer.enabled && bright > 0) {
      const rgba = this.layer.effect.compute(this.t, this.layer.params), k = this.layer.opacity * bright;
      for (let i = 0; i < N; i++) { const a = rgba[4 * i + 3] * k; for (let c = 0; c < 3; c++) out[3 * i + c] = rgba[4 * i + c] * a; }
    }
    if (Math.abs(this.masterHue) > 1e-6) for (let i = 0; i < N; i++) {           // master hue rotation (frame_compute.py)
      const [h, s, v] = rgbToHsv(out[3 * i], out[3 * i + 1], out[3 * i + 2]), c = hsvToRgb(pmod(h + this.masterHue / 360, 1), s, v);
      out[3 * i] = c[0]; out[3 * i + 1] = c[1]; out[3 * i + 2] = c[2];
    }
    for (let i = 0; i < out.length; i++) out[i] = Math.round(clamp(out[i], 0, 1) * 255) / 255;
    if (this.tape && this.tape.mode === 'play' && this.tape.frames.length) { this.frame.set(this.tape.frames[this.tape.head]); this.tape.head = (this.tape.head + 1) % this.tape.frames.length; }
    else if (!this.paused) this.frame.set(out);
    if (this.tape && this.tape.mode === 'rec') { this.tape.frames.push(Float32Array.from(this.frame)); if (this.tape.frames.length >= 60 * 20) this.tape.mode = 'stop'; }
  }
  toDict() { return { id: this.layer.id, params: JSON.parse(JSON.stringify(this.layer.params)), speed: this.layer.speed, dir: this.layer.dir, opacity: this.layer.opacity, palette: this.palette.slice() }; }
  fromDict(d) { this.palette = d.palette.slice(); this.setEffect(d.id); this.layer.params = JSON.parse(JSON.stringify(d.params)); this.layer.speed = d.speed; this.layer.dir = d.dir; this.layer.opacity = d.opacity; }
}

// ------------------------------------------------------------------ panels
class Panel {
  constructor(app, num, name, mark = '·  CTRL  ·') { Object.assign(this, { app, num, name, mark }); this.ctrls = []; }
  static body(pr) { return R(pr.x + 22, pr.y + 1 + 44 + 14, pr.w - 44, pr.h - 59 - 14); }
  draw(ctx, pr) {
    chassis(ctx, pr);
    const hr = R(pr.x + 1, pr.y + 1, pr.w - 2, 44);
    ctx.save(); rrPath(ctx, R(pr.x, pr.y, pr.w, pr.h), 8); ctx.clip();
    vgrad(ctx, hr, B.header_orange, B.header_orange_dark);
    for (let x = hr.x; x < hr.right; x += 3) { ctx.fillStyle = 'rgba(255,255,255,0.055)'; ctx.fillRect(x, hr.y, 1, hr.h); ctx.fillStyle = 'rgba(0,0,0,0.047)'; ctx.fillRect(x + 2, hr.y, 1, hr.h); }
    ctx.restore();
    ctx.fillStyle = 'rgb(26,10,4)'; ctx.fillRect(hr.x, hr.bottom - 2, hr.w, 2);
    ctx.font = mono(11, true); const nw = ctx.measureText(this.num).width, bx = hr.x + 18;
    ctx.fillStyle = 'rgba(0,0,0,0.235)'; ctx.fillRect(bx - 6, hr.cy - 10, nw + 12, 20);
    text(ctx, this.num, mono(11, true), B.text_black, bx, hr.cy + 1);
    text(ctx, this.name.toUpperCase(), antonio(17), B.text_black, bx + nw + 16, hr.cy + 1);
    text(ctx, this.mark, mono(10), [90, 51, 0], hr.right - 18, hr.cy + 1, 'right');
    const body = Panel.body(pr); this.layout(body); this.drawBody(ctx, body);
  }
  layout() {}
  drawBody() {}
  down(p, body) { for (const c of this.ctrls) { if (c instanceof Button && inR(c.rect, p)) { c.pressed = true; this.pressedBtn = c; return true; } if (c instanceof Slider && inR(R(c.rect.x - 8, c.rect.y - 10, c.rect.w + 16, c.rect.h + 20), p)) { c.drag = true; this.dragSl = c; c.set(p[0]); return true; } } return false; }
  move(p) { if (this.dragSl) this.dragSl.set(p[0]); if (this.pressedBtn) this.pressedBtn.pressed = inR(this.pressedBtn.rect, p); }
  up(p) { if (this.dragSl) { this.dragSl.drag = false; this.dragSl = null; } if (this.pressedBtn) { const b = this.pressedBtn; b.pressed = false; this.pressedBtn = null; if (inR(R(b.rect.x, b.rect.y, b.rect.w, b.rect.h + 2), p) && b.onClick) b.onClick(); } }
  drawCtrls(ctx) { for (const c of this.ctrls) c.draw(ctx); }
}
function stripPreview(ctx, r, frame, n = N) {
  deepWell(ctx, r, 6);
  const inner = R(r.x + 6, r.y + 6, r.w - 12, r.h - 12), bw = inner.w / n;
  for (let i = 0; i < n; i++) {
    const c = [0, 1, 2].map(k => Math.round(frame[3 * i + k] * 255)), lit = c[0] + c[1] + c[2] > 12;
    ctx.fillStyle = lit ? rgb(c) : 'rgb(12,10,8)';
    ctx.fillRect(inner.x + i * bw, inner.y, Math.max(1, bw - .4), inner.h);
  }
  const g = ctx.createLinearGradient(0, inner.y, 0, inner.bottom); g.addColorStop(0, 'rgba(255,255,255,0.18)'); g.addColorStop(.35, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,0.35)');
  ctx.fillStyle = g; ctx.fillRect(inner.x, inner.y, inner.w, inner.h);
}
function statTile(ctx, r, label, value, col = B.peach) {
  chassis(ctx, r, 6, false, B.panel_alt_top, B.panel_alt_bot);
  text(ctx, label, mono(9, true), B.text_dim, r.x + 10, r.y + 12);
  text(ctx, value, antonio(20), col, r.x + 10, r.y + r.h - 16);
}

class ViewportPanel extends Panel {
  constructor(app) {
    super(app, '01', 'Lamp Conduit', '·  STAGE  ·');
    this.PATTERNS = [['SCAN', 'chase'], ['PULSE', 'radial_wave'], ['GLIDE', 'gradient'], ['WARP', 'linear_wave'], ['EMBER', 'fire'], ['BURST', 'sparkle']];
  }
  layout(b) {
    if (this.built && this.built.x === b.x && this.built.y === b.y) return; this.built = b;
    const a = this.app, bw = 100, bh = 44, gap = 8;
    this.strip = R(b.x, b.y, b.w, 120);
    this.tiles = [0, 1, 2, 3].map(i => R(b.x + i * ((b.w - 30) / 4 + 10), b.y + 132, (b.w - 30) / 4, 52));
    const lrY = b.y + 175 + 8 + 36 + 16 - 20;
    this.layerBtn = new Button(R(b.cx - 100, lrY, 200, 44), () => `L1 · ${FX_LABEL[a.layer.id]} · ${a.layer.enabled ? 'ON' : 'OFF'}`, () => { a.layer.enabled = !a.layer.enabled; }, B.amber, 14);
    const smY = lrY + 56, smX = b.cx - (320 + 12 + 180) / 2;
    this.shapeBtn = new Button(R(smX, smY, 320, 44), 'CONDUIT MAP · LINE', () => a.toast('The shape-map editor is not in the browser port'), B.gold, 14);
    this.perfBtn = new Button(R(smX + 332, smY, 180, 44), 'PERFORM', () => a.toast('Performance mode is not in the browser port'), B.danger, 14);
    let rowY = b.y + b.h - 2 * (bh + 12) - 50, x = b.x + (b.w - (6 * bw + 5 * gap)) / 2;
    this.patBtns = this.PATTERNS.map(([l, id], i) => new Button(R(x + i * (bw + gap), rowY, bw, bh), l, () => a.setEffect(id), B.amber, 14));
    rowY += bh + 12;
    this.palBtns = PALETTES.map(([l, stops], i) => new Button(R(x + i * (bw + gap), rowY, bw, bh), l, () => { a.paletteIdx = i; a.setPalette(stops); }, hexToRgb8(stops[2]), 14));
    this.pauseBtn = new Button(R(b.cx - 130, b.bottom - 48, 260, 44), '', () => { a.paused = !a.paused; }, B.orange, 18);
    this.ctrls = [this.layerBtn, this.shapeBtn, this.perfBtn, ...this.patBtns, ...this.palBtns, this.pauseBtn];
  }
  drawBody(ctx) {
    const a = this.app;
    stripPreview(ctx, this.strip, a.preview);
    if (a.paused) { text(ctx, 'PAUSED · STRIP HELD · PREVIEW LIVE', mono(11, true), B.led_amber, this.strip.right - 10, this.strip.y + 14, 'right'); }
    const pat = this.PATTERNS.find(p => p[1] === a.layer.id);
    statTile(ctx, this.tiles[0], 'PATTERN', pat ? pat[0] : FX_LABEL[a.layer.id]);
    statTile(ctx, this.tiles[1], 'PALETTE', a.paletteIdx >= 0 ? PALETTES[a.paletteIdx][0] : 'CUSTOM');
    statTile(ctx, this.tiles[2], 'OUTPUT', a.masterBrightness > 0 ? (a.paused ? 'HELD' : 'LIVE') : 'OFF', a.masterBrightness > 0 && !a.paused ? B.led_green : B.led_amber);
    statTile(ctx, this.tiles[3], 'CONDUIT', `${N} LEDS`);
    this.patBtns.forEach((b, i) => { b.toggled = this.PATTERNS[i][1] === a.layer.id; });
    this.palBtns.forEach((b, i) => { b.toggled = i === a.paletteIdx; });
    this.pauseBtn.color = a.paused ? B.danger : B.orange;
    this.drawCtrls(ctx);
    const r = this.pauseBtn.rect, cy = r.cy + (a.paused ? 3 : 0), pc = r.x + r.w / 4, qc = r.x + 3 * r.w / 4;   // play and pause glyphs
    ctx.fillStyle = rgb(a.paused ? [90, 30, 24] : [255, 245, 220]); ctx.beginPath(); ctx.moveTo(pc - 10, cy - 12); ctx.lineTo(pc - 10, cy + 12); ctx.lineTo(pc + 12, cy); ctx.fill();
    ctx.fillStyle = rgb(a.paused ? [255, 245, 220] : [90, 60, 20]); ctx.fillRect(qc - 11, cy - 12, 7, 24); ctx.fillRect(qc + 4, cy - 12, 7, 24);
  }
}
const STARS = ['SIRIUS', 'VEGA', 'RIGEL', 'DENEB', 'ALTAIR', 'POLARIS', 'ANTARES', 'SPICA', 'CAPELLA', 'ARCTURUS', 'PROCYON', 'REGULUS'];
class ChromaPanel extends Panel {
  constructor(app) { super(app, '02', 'Chroma Array', '·  COLOR  ·'); this.h = .6; this.s = .8; this.v = 1; this.slots = STARS.map((n, i) => hsvToRgb(i / 12, .85, 1)); this.sel = -1; }
  layout(b) {
    if (this.built && this.built.y === b.y) return; this.built = b;
    this.wheel = { cx: b.x + 150, cy: b.y + 160, r: 140 };
    this.valSl = new Slider(R(b.x + 20, b.y + 330, 260, 30), 0, 1, this.v, v => { this.v = v; }, 'VALUE', B.amber);
    this.regen = new Button(R(b.x + 20, b.y + 400, 260, 48), 'REGENERATE', () => this.apply(), B.orange, 18);
    this.slotRects = STARS.map((n, i) => R(b.x + 330 + (i % 3) * 168, b.y + 10 + Math.floor(i / 3) * 104, 156, 94));
    this.ctrls = [this.valSl, this.regen];
  }
  get colour() { return hsvToRgb(this.h, this.s, this.v).map(x => Math.round(x * 255)); }
  apply() {
    const [h, s, v] = [this.h, this.s, this.v];
    const stops = [[h, s, v * .06], [h, s, v * .3], [h, s, v * .7], [h, s * .55, v], [h, s * .15, v]].map(([a, b, c]) => rgb8ToHex(hsvToRgb(a, b, c).map(x => x * 255)));
    this.app.paletteIdx = -1; this.app.setPalette(stops); this.app.toast('Palette regenerated from ' + rgb8ToHex(this.colour));
  }
  down(p, b) {
    const w = this.wheel, dx = p[0] - w.cx, dy = p[1] - w.cy;
    if (Math.hypot(dx, dy) <= w.r) { this.wheelDrag = true; this.pick(p); return true; }
    const i = this.slotRects.findIndex(r => inR(r, p));
    if (i >= 0) { this.sel = i; const c = this.slots[i]; [this.h, this.s, this.v] = rgbToHsv(c[0], c[1], c[2]); this.valSl.value = this.v; this.apply(); return true; }
    return super.down(p, b);
  }
  move(p) { if (this.wheelDrag) this.pick(p); else super.move(p); }
  up(p) { if (this.wheelDrag) { this.wheelDrag = false; if (this.sel >= 0) this.slots[this.sel] = hsvToRgb(this.h, this.s, this.v); this.apply(); } else super.up(p); }
  pick(p) { const w = this.wheel, dx = p[0] - w.cx, dy = p[1] - w.cy; this.h = pmod(Math.atan2(dy, dx) / TAU, 1); this.s = clamp(Math.hypot(dx, dy) / w.r, 0, 1); }
  drawBody(ctx) {
    const w = this.wheel;
    if (!this.wheelImg) {
      const c = document.createElement('canvas'); c.width = c.height = 2 * w.r; const x = c.getContext('2d'), img = x.createImageData(2 * w.r, 2 * w.r);
      for (let j = 0; j < 2 * w.r; j++) for (let i = 0; i < 2 * w.r; i++) { const dx = i - w.r + .5, dy = j - w.r + .5, d = Math.hypot(dx, dy), o = 4 * (j * 2 * w.r + i); if (d > w.r) continue; const col = hsvToRgb(pmod(Math.atan2(dy, dx) / TAU, 1), d / w.r, 1); img.data.set([col[0] * 255, col[1] * 255, col[2] * 255, 255], o); }
      x.putImageData(img, 0, 0); this.wheelImg = c;
    }
    ctx.drawImage(this.wheelImg, w.cx - w.r, w.cy - w.r);
    ctx.fillStyle = `rgba(0,0,0,${1 - this.v})`; ctx.beginPath(); ctx.arc(w.cx, w.cy, w.r, 0, TAU); ctx.fill();
    ctx.strokeStyle = rgb(B.brass_lo); ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(w.cx, w.cy, w.r + 2, 0, TAU); ctx.stroke();
    const mx = w.cx + Math.cos(this.h * TAU) * this.s * w.r, my = w.cy + Math.sin(this.h * TAU) * this.s * w.r;
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(mx, my, 9, 0, TAU); ctx.stroke();
    this.slotRects.forEach((r, i) => {
      chassis(ctx, r, 6, false, B.panel_alt_top, B.panel_alt_bot);
      const c = this.slots[i].map(x => Math.round(x * 255));
      ctx.fillStyle = rgb(c); rrPath(ctx, R(r.x + 10, r.y + 10, r.w - 20, r.h - 44), 4); ctx.fill();
      if (i === this.sel) { ctx.strokeStyle = rgb(B.orange); ctx.lineWidth = 3; rrPath(ctx, R(r.x + 1.5, r.y + 1.5, r.w - 3, r.h - 3), 6); ctx.stroke(); }
      text(ctx, STARS[i], antonio(14), i === this.sel ? B.orange : B.peach, r.x + 10, r.bottom - 17);
      text(ctx, rgb8ToHex(c).toUpperCase(), mono(9), B.text_dim, r.right - 10, r.bottom - 17, 'right');
    });
    // the working palette under the slots
    const pr = R(this.slotRects[9].x, this.slotRects[11].bottom + 10, 3 * 168 - 12, 26);
    this.app.palette.forEach((h, i) => { ctx.fillStyle = h; ctx.fillRect(pr.x + i * pr.w / 5, pr.y, pr.w / 5 - 2, pr.h); });
    this.drawCtrls(ctx);
  }
}
class PatternPanel extends Panel {
  constructor(app) { super(app, '03', 'Pattern Subroutine', '·  MOTION  ·'); this.IDS = ['solid', 'gradient', 'chase', 'rainbow', 'sparkle', 'meteor', 'fire', 'radial_wave', 'linear_wave', 'plasma']; }
  layout(b) {
    if (this.built && this.built.y === b.y) return; this.built = b;
    const cw = (b.w - 40) / 5, ch = 120;
    this.cards = this.IDS.map((id, i) => R(b.x + (i % 5) * (cw + 10), b.y + 40 + Math.floor(i / 5) * (ch + 10), cw, ch));
    this.palBtns = PALETTES.map(([l, s], i) => new Button(R(b.x + i * ((b.w - 50) / 6 + 10), b.bottom - 52, (b.w - 50) / 6, 44), l, () => { this.app.paletteIdx = i; this.app.setPalette(s); }, hexToRgb8(s[2]), 14));
    this.ctrls = this.palBtns;
    this.minis = this.IDS.map(id => new Effect(id, 60));
  }
  down(p, b) { const i = this.cards.findIndex(r => inR(r, p)); if (i >= 0) { this.app.setEffect(this.IDS[i]); return true; } return super.down(p, b); }
  drawBody(ctx, b) {
    const a = this.app;
    text(ctx, `EDITING · L1   ${FX_LABEL[a.layer.id]}`, mono(11, true), B.text_dim, b.x, b.y + 12);
    this.cards.forEach((r, i) => {
      const id = this.IDS[i], on = id === a.layer.id;
      chassis(ctx, r, 6, false, on ? [70, 40, 8] : B.panel_alt_top, on ? [40, 22, 4] : B.panel_alt_bot);
      if (on) { ctx.strokeStyle = rgb(B.orange); ctx.lineWidth = 3; rrPath(ctx, R(r.x + 1.5, r.y + 1.5, r.w - 3, r.h - 3), 6); ctx.stroke(); }
      const p = JSON.parse(JSON.stringify(DEFAULTS[id])); applyPalette(id, p, a.palette);
      const px = this.minis[i].compute(a.t, p), wr = R(r.x + 10, r.y + 12, r.w - 20, 40), f = new Float32Array(180);
      for (let k = 0; k < 60; k++) for (let c = 0; c < 3; c++) f[3 * k + c] = px[4 * k + c] * px[4 * k + 3];
      stripPreview(ctx, wr, f, 60);
      text(ctx, FX_LABEL[id], antonio(20), on ? B.orange : B.peach, r.x + 12, r.y + 76);
      text(ctx, id.replace('_', ' '), mono(9), B.text_dim, r.x + 12, r.y + 100);
    });
    text(ctx, 'PALETTE LIBRARY', mono(9, true), B.text_dim, b.x, b.bottom - 62);
    this.palBtns.forEach((bt, i) => { bt.toggled = i === a.paletteIdx; });
    this.drawCtrls(ctx);
  }
}
class KineticPanel extends Panel {
  constructor(app) { super(app, '04', 'Kinetic Profile', '·  MOTION  ·'); }
  layout(b) {
    if (this.built && this.built.y === b.y) return; this.built = b;
    const a = this.app, sx = b.x + 200, sw = b.w - 330;
    this.rows = [0, 1, 2].map(i => R(b.x, b.y + 20 + i * 110, b.w, 92));
    this.vel = new Slider(R(sx, b.y + 56, sw, 30), .1, 4, a.layer.speed, v => { a.layer.speed = v; }, null, B.orange, v => v.toFixed(2) + '×');
    this.den = new Slider(R(sx, b.y + 166, sw, 30), 0, 1, .5, v => { const k = DENSITY_KEY[a.layer.id]; a.layer.params[k[0]] = k[1] + v * (k[2] - k[1]); }, null, B.amber, () => this.denText());
    this.lum = new Slider(R(sx, b.y + 276, sw, 30), 0, 1, a.layer.opacity, v => { a.layer.opacity = v; }, null, B.gold, v => Math.round(v * 100) + '%');
    this.rev = new Button(R(b.cx - 170, b.bottom - 60, 160, 50), 'REV', () => { a.layer.dir = -1; }, B.amber, 18);
    this.fwd = new Button(R(b.cx + 10, b.bottom - 60, 160, 50), 'FWD', () => { a.layer.dir = 1; }, B.amber, 18);
    this.ctrls = [this.vel, this.den, this.lum, this.rev, this.fwd];
  }
  denText() { const k = DENSITY_KEY[this.app.layer.id]; return `${k[0].replace('_', ' ').toUpperCase()} ${(+this.app.layer.params[k[0]]).toFixed(2)}`; }
  drawBody(ctx, b) {
    const a = this.app, k = DENSITY_KEY[a.layer.id];
    if (this.denFor !== a.layer) { this.denFor = a.layer; this.den.value = clamp((a.layer.params[k[0]] - k[1]) / (k[2] - k[1]), 0, 1); this.vel.value = a.layer.speed; this.lum.value = a.layer.opacity; }
    [['VELOCITY', 'layer speed'], ['DENSITY', 'pattern ' + k[0].replace('_', ' ')], ['LUMEN', 'layer level']].forEach(([l, s], i) => {
      const r = this.rows[i]; chassis(ctx, r, 6, false, B.panel_alt_top, B.panel_alt_bot);
      text(ctx, l, antonio(24), B.peach, r.x + 18, r.y + 34); text(ctx, s, mono(9), B.text_dim, r.x + 18, r.y + 62);
      const led = [B.led_green, B.led_amber, B.orange][i]; ctx.fillStyle = rgb(led); ctx.beginPath(); ctx.arc(r.right - 22, r.cy, 7, 0, TAU); ctx.fill();
    });
    this.rev.toggled = a.layer.dir < 0; this.fwd.toggled = a.layer.dir > 0;
    this.drawCtrls(ctx);
  }
}
const STOCK = [['WARP CORE RESONANCE', 'radial_wave', 2], ['PLASMA CONDUIT BYPASS', 'plasma', 1], ['NADION BEAM DISCHARGE', 'chase', 0], ['TACHYON DETONATION', 'sparkle', 4],
  ['SUBSPACE MODULATION', 'linear_wave', 0], ['CHRONOTON CASCADE', 'meteor', 2], ['VERTERON LATTICE', 'gradient', 3], ['QUANTUM SINGULARITY PULSE', 'radial_wave', 4],
  ['BUSSARD COLLECTOR HALO', 'fire', 1], ['HEISENBERG COMPENSATOR', 'rainbow', 5], ['INERTIAL DAMPER CASCADE', 'gradient', 5], ['POLARON LENS ARRAY', 'sparkle', 0]];
class LibraryPanel extends Panel {
  constructor(app) { super(app, '05', 'Sequence Library', '·  ARCHIVE  ·'); }
  layout(b) {
    if (this.built && this.built.y === b.y) return; this.built = b;
    const cw = (b.w - 30) / 4;
    this.cards = STOCK.map((s, i) => R(b.x + (i % 4) * (cw + 10), b.y + 24 + Math.floor(i / 4) * 76, cw, 68));
    this.ins = new Button(R(b.x, b.bottom - 50, 200, 46), 'INSCRIBE', () => { if (this.app.scenes.length >= 4) this.app.scenes.shift(); this.app.scenes.push(this.app.toDict()); this.app.toast('Inscribed (kept for this visit only)'); }, B.orange, 18);
    this.archive = [0, 1, 2, 3].map(i => R(b.x + 210 + i * ((b.w - 210) / 4), b.bottom - 50, (b.w - 210) / 4 - 8, 46));
    this.ctrls = [this.ins];
  }
  down(p, b) {
    const i = this.cards.findIndex(r => inR(r, p));
    if (i >= 0) { const [n, id, pal] = STOCK[i]; this.app.paletteIdx = pal; this.app.palette = PALETTES[pal][1].slice(); this.app.setEffect(id); this.picked = i; this.app.toast('Loaded ' + n); return true; }
    const j = this.archive.findIndex(r => inR(r, p));
    if (j >= 0 && this.app.scenes[j]) { this.app.fromDict(this.app.scenes[j]); this.app.paletteIdx = -1; this.picked = -1; return true; }
    return super.down(p, b);
  }
  drawBody(ctx, b) {
    text(ctx, 'STOCK SEQUENCES', mono(9, true), B.text_dim, b.x, b.y + 10);
    this.cards.forEach((r, i) => {
      const [n, id, pal] = STOCK[i], on = i === this.picked;
      chassis(ctx, r, 6, false, B.panel_alt_top, B.panel_alt_bot);
      if (on) { ctx.strokeStyle = rgb(B.orange); ctx.lineWidth = 2; rrPath(ctx, R(r.x + 1, r.y + 1, r.w - 2, r.h - 2), 6); ctx.stroke(); }
      ctx.save(); ctx.beginPath(); ctx.rect(r.x + 6, r.y, r.w - 12, r.h); ctx.clip();
      text(ctx, n, antonio(15), on ? B.orange : B.peach, r.x + 12, r.y + 22); ctx.restore();
      text(ctx, FX_LABEL[id], mono(9), B.text_dim, r.x + 12, r.y + 48);
      PALETTES[pal][1].forEach((h, k) => { ctx.fillStyle = h; ctx.fillRect(r.right - 70 + k * 12, r.y + 44, 10, 10); });
    });
    text(ctx, 'INSCRIBED ARCHIVE', mono(9, true), B.text_dim, this.archive[0].x, b.bottom - 60);
    this.archive.forEach((r, i) => { deepWell(ctx, r, 6); const s = this.app.scenes[i]; text(ctx, s ? `${i + 1} · ${FX_LABEL[s.id]}` : `${i + 1} · EMPTY`, antonio(14), s ? B.peach : B.text_dimmer, r.cx, r.cy, 'center'); });
    this.drawCtrls(ctx);
  }
}
class MasterPanel extends Panel {
  constructor(app) { super(app, '06', 'Master Control', '·  MAIN  ·'); this.undo = null; this.panicT = 0; }
  layout(b) {
    if (this.built && this.built.y === b.y) return; this.built = b;
    const a = this.app, sx = b.x + 270, sw = b.w - 280;
    this.fader = new Slider(R(sx, b.y + 40, sw, 40), 0, 255, a.masterBrightness, v => { a.masterBrightness = v; if (v > 0) a.powerSave = v; }, 'MASTER LUMEN', B.orange);
    this.hue = new Slider(R(sx, b.y + 122, sw, 40), -180, 180, a.masterHue, v => { a.masterHue = v; }, 'HUE SHIFT', B.amber);
    this.speed = new Slider(R(sx, b.y + 204, sw, 40), .1, 4, a.masterSpeed, v => { a.masterSpeed = v; }, 'MASTER SPEED', B.gold);
    this.power = R(b.x + 30, b.y + 10, 200, 130); this.panic = R(b.x + 60, b.y + 160, 140, 140);
    this.readout = R(b.x + 270, b.y + 264, b.w - 280, b.h - 274);
    this.ctrls = [this.fader, this.hue, this.speed];
  }
  down(p, b) {
    const a = this.app;
    if (inR(this.power, p)) { if (a.masterBrightness > 0) { a.powerSave = a.masterBrightness; a.masterBrightness = 0; } else a.masterBrightness = a.powerSave || 200; this.fader.value = a.masterBrightness; return true; }
    if (Math.hypot(p[0] - this.panic.cx, p[1] - this.panic.cy) <= this.panic.w / 2) {
      const now = performance.now() / 1000;
      if (this.undo && now - this.panicT < 10) { a.fromDict(this.undo); this.undo = null; return true; }
      this.undo = a.toDict(); this.panicT = now;
      const ids = ['rainbow', 'linear_wave', 'radial_wave', 'chase', 'sparkle', 'meteor', 'fire'];
      a.setEffect(ids[Math.floor(Math.random() * ids.length)]); const pi = Math.floor(Math.random() * PALETTES.length); a.paletteIdx = pi; a.setPalette(PALETTES[pi][1]);
      return true;
    }
    return super.down(p, b);
  }
  drawBody(ctx) {
    const a = this.app, on = a.masterBrightness > 0, pr = this.power;
    this.fader.value = a.masterBrightness;
    chassis(ctx, pr, 10, true, B.panel_alt_top, B.panel_alt_bot);
    const dc = [pr.cx, pr.y + 56], g = ctx.createRadialGradient(dc[0] - 10, dc[1] - 12, 2, dc[0], dc[1], 40);
    g.addColorStop(0, on ? 'rgb(220,255,200)' : 'rgb(120,40,30)'); g.addColorStop(.5, rgb(on ? B.led_green : B.danger)); g.addColorStop(1, rgb(on ? B.led_green_lo : [60, 10, 0]));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(dc[0], dc[1], 38, 0, TAU); ctx.fill(); ctx.strokeStyle = rgb(B.brass_lo); ctx.lineWidth = 4; ctx.stroke();
    text(ctx, on ? 'POWER ON' : 'CUT POWER', antonio(16), on ? B.led_green : B.led_red, pr.cx, pr.bottom - 18, 'center');
    const k = this.panic, armed = this.undo && performance.now() / 1000 - this.panicT < 10;
    ctx.fillStyle = 'rgb(40,24,6)'; ctx.beginPath(); ctx.arc(k.cx, k.cy, k.w / 2, 0, TAU); ctx.fill();
    for (let i = 0; i < 12; i++) { ctx.fillStyle = i % 2 ? 'rgb(20,12,4)' : rgb(B.amber); ctx.beginPath(); ctx.moveTo(k.cx, k.cy); ctx.arc(k.cx, k.cy, k.w / 2 - 2, i * TAU / 12, (i + 1) * TAU / 12); ctx.fill(); }
    const pg = ctx.createRadialGradient(k.cx - 12, k.cy - 14, 4, k.cx, k.cy, 46); pg.addColorStop(0, 'rgb(255,120,90)'); pg.addColorStop(1, rgb(B.danger));
    ctx.fillStyle = pg; ctx.beginPath(); ctx.arc(k.cx, k.cy, 46, 0, TAU); ctx.fill();
    text(ctx, armed ? 'PRESS TO UNDO' : 'PANIC', antonio(armed ? 13 : 20), B.cream, k.cx, k.cy, 'center');
    text(ctx, 'DO NOT PRESS', mono(9, true), B.text_dim, k.cx, k.bottom + 12, 'center');
    deepWell(ctx, this.readout, 8);
    const rows = [['MASTER', String(Math.round(a.masterBrightness))], ['HW CAP', '255'], ['EFFECTIVE', Math.round(a.masterBrightness / 255 * 100) + '%'], ['HUE SHIFT', (a.masterHue >= 0 ? '+' : '') + Math.round(a.masterHue) + '°'], ['SPEED', a.masterSpeed.toFixed(2) + '×']];
    const rh = (this.readout.h - 16) / rows.length;
    rows.forEach(([l, v], i) => { const y = this.readout.y + 8 + rh * (i + .5); text(ctx, l, mono(11, true), B.text_dim, this.readout.x + 16, y); text(ctx, v, mono(14, true), B.led_green, this.readout.right - 16, y, 'right'); });
    this.drawCtrls(ctx);
  }
}
class ChronoPanel extends Panel {
  constructor(app) { super(app, '07', 'Chronometer', '·  TIME  ·'); this.start = performance.now() / 1000; this.timing = false; this.lap = 0; this.lapStart = 0; }
  layout(b) { if (this.built && this.built.y === b.y) return; this.built = b; this.btn = new Button(R(b.right - 260, b.bottom - 60, 240, 50), () => (this.timing ? 'STOP' : 'START TIMING'), () => { const n = performance.now() / 1000; if (this.timing) { this.lap += n - this.lapStart; this.timing = false; } else { this.lapStart = n; this.timing = true; } }, B.orange, 18); this.reset = new Button(R(b.right - 260, b.bottom - 120, 240, 50), 'RESET', () => { this.lap = 0; this.lapStart = performance.now() / 1000; }, B.gold, 16); this.ctrls = [this.reset, this.btn]; }
  drawBody(ctx, b) {
    const now = performance.now() / 1000, el = this.lap + (this.timing ? now - this.lapStart : 0), c = [b.x + 230, b.cy], r = 210;
    knob(ctx, c[0], c[1], 2 * r + 20); ctx.fillStyle = 'rgb(16,10,4)'; ctx.beginPath(); ctx.arc(c[0], c[1], r - 6, 0, TAU); ctx.fill();
    for (let i = 0; i < 60; i++) { const a = i / 60 * TAU - Math.PI / 2, l = i % 5 ? 8 : 20; ctx.strokeStyle = rgb(i % 5 ? B.text_dim : B.peach); ctx.lineWidth = i % 5 ? 1 : 3; ctx.beginPath(); ctx.moveTo(c[0] + Math.cos(a) * (r - 14), c[1] + Math.sin(a) * (r - 14)); ctx.lineTo(c[0] + Math.cos(a) * (r - 14 - l), c[1] + Math.sin(a) * (r - 14 - l)); ctx.stroke(); }
    const d = new Date(), hand = (frac, len, w, col) => { const a = frac * TAU - Math.PI / 2; ctx.strokeStyle = rgb(col); ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(c[0], c[1]); ctx.lineTo(c[0] + Math.cos(a) * len, c[1] + Math.sin(a) * len); ctx.stroke(); };
    hand((d.getHours() % 12 + d.getMinutes() / 60) / 12, r * .5, 7, B.brass_mid); hand((d.getMinutes() + d.getSeconds() / 60) / 60, r * .75, 5, B.brass_hi); hand((el % 60) / 60, r * .85, 2, B.orange);
    knob(ctx, c[0], c[1], 22);
    const fmt = s => `${String(Math.floor(s / 3600)).padStart(2, '0')}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${(s % 60).toFixed(1).padStart(4, '0')}`;
    const rr2 = R(b.x + 480, b.y + 20, b.w - 480, 150); deepWell(ctx, rr2, 8);
    text(ctx, 'ELAPSED', mono(11, true), B.text_dim, rr2.x + 16, rr2.y + 22); text(ctx, fmt(el), mono(34, true), this.timing ? B.led_green : B.text_dim, rr2.x + 16, rr2.y + 80);
    text(ctx, this.timing ? 'TIMING' : 'IDLE', antonio(18), this.timing ? B.led_green : B.led_amber, rr2.x + 16, rr2.bottom - 24);
    text(ctx, 'SESSION ' + fmt(now - this.start), mono(11), B.text_dim, rr2.right - 16, rr2.bottom - 24, 'right');
    this.drawCtrls(ctx);
  }
}
class TapePanel extends Panel {
  constructor(app) { super(app, '08', 'Tape Recorder', '·  TAPE  ·'); app.tape = { mode: 'stop', frames: [], head: 0 }; }
  layout(b) {
    if (this.built && this.built.y === b.y) return; this.built = b;
    const t = this.app.tape, bw = (b.w - 30) / 4, y = b.bottom - 64;
    this.btns = [['REC', B.danger, () => { t.frames = []; t.head = 0; t.mode = 'rec'; }], ['PLAY', B.led_green_lo, () => { if (t.frames.length) { t.mode = 'play'; } else this.app.toast('Nothing on the tape yet: press REC'); }], ['STOP', B.amber, () => { t.mode = 'stop'; }], ['REW', B.gold, () => { t.head = 0; }]]
      .map(([l, c, f], i) => new Button(R(b.x + i * (bw + 10), y, bw, 56), l, f, c, 20));
    this.ctrls = this.btns;
  }
  drawBody(ctx, b) {
    const t = this.app.tape, spin = performance.now() / 1000 * (t.mode === 'stop' ? 0 : 3);
    const reel = (cx, label, fill) => {
      const cy = b.y + 150, r = 120; knob(ctx, cx, cy, 2 * r); ctx.fillStyle = 'rgb(30,18,6)'; ctx.beginPath(); ctx.arc(cx, cy, r * (.35 + .5 * fill), 0, TAU); ctx.fill();
      for (let i = 0; i < 3; i++) { const a = spin + i * TAU / 3; ctx.fillStyle = rgb(B.screen_bg); ctx.beginPath(); ctx.arc(cx + Math.cos(a) * r * .6, cy + Math.sin(a) * r * .6, r * .18, 0, TAU); ctx.fill(); }
      knob(ctx, cx, cy, 30); text(ctx, label, mono(10, true), B.text_dim, cx, cy + r + 18, 'center');
    };
    const fill = Math.min(1, t.frames.length / 1200), head = t.frames.length ? t.head / t.frames.length : 0;
    reel(b.x + 150, 'SUPPLY', t.mode === 'play' ? 1 - head : 1 - fill); reel(b.right - 150, 'TAKE-UP', t.mode === 'play' ? head : fill);
    const d = R(b.cx - 140, b.y + 90, 280, 120); deepWell(ctx, d, 8);
    text(ctx, t.mode === 'rec' ? '● REC' : t.mode === 'play' ? '▶ PLAY' : '■ STOP', antonio(26), t.mode === 'rec' ? B.led_red : t.mode === 'play' ? B.led_green : B.text_dim, d.cx, d.y + 36, 'center');
    text(ctx, `${(t.frames.length / 60).toFixed(1)} s ON TAPE`, mono(13, true), B.peach, d.cx, d.y + 74, 'center');
    text(ctx, 'records the strip, max 20 s', mono(9), B.text_dim, d.cx, d.y + 100, 'center');
    this.btns.forEach((bt, i) => { bt.toggled = ['rec', 'play', 'stop', null][i] === t.mode; });
    this.drawCtrls(ctx);
  }
}
class VaultPanel extends Panel {
  constructor(app) { super(app, '09', 'Strongroom', '·  VAULT  ·'); this.open = false; this.pull = 0; }
  layout(b) { if (this.built && this.built.y === b.y) return; this.built = b; this.handle = R(b.right - 140, b.y + 60, 100, 300); this.relock = new Button(R(b.right - 160, b.bottom - 60, 140, 50), 'RE-LOCK', () => { this.open = false; this.pull = 0; }, B.gold, 16); this.ctrls = [this.relock]; }
  down(p, b) { if (inR(this.handle, p) && !this.open) { this.drag = p[1]; return true; } return super.down(p, b); }
  move(p) { if (this.drag != null) { this.pull = clamp((p[1] - this.drag) / 200, 0, 1); if (this.pull >= 1) { this.open = true; this.drag = null; } } else super.move(p); }
  up(p) { if (this.drag != null) { this.drag = null; if (!this.open) this.pull = 0; } else super.up(p); }
  drawBody(ctx, b) {
    const door = R(b.x + 20, b.y + 10, b.w - 200, b.h - 20);
    if (this.open) {
      deepWell(ctx, door, 12);
      text(ctx, 'BEYOND THE GLASS', antonio(30), B.orange, door.cx, door.cy - 40, 'center');
      text(ctx, 'The hidden arcade of external games lives here on the real deck.', mono(12), B.peach, door.cx, door.cy + 4, 'center');
      text(ctx, 'It is not part of this browser port.', mono(12), B.text_dim, door.cx, door.cy + 28, 'center');
    } else {
      chassis(ctx, door, 14, true, [60, 40, 14], [26, 16, 4]);
      const c = [door.cx, door.cy]; knob(ctx, c[0], c[1], 200); ctx.fillStyle = 'rgb(30,18,6)'; ctx.beginPath(); ctx.arc(c[0], c[1], 70, 0, TAU); ctx.fill();
      for (let i = 0; i < 3; i++) { const a = i * TAU / 3 + this.pull * 2; ctx.strokeStyle = rgb(B.brass_mid); ctx.lineWidth = 12; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(c[0], c[1]); ctx.lineTo(c[0] + Math.cos(a) * 90, c[1] + Math.sin(a) * 90); ctx.stroke(); }
      text(ctx, 'III', antonio(22), B.text_black, c[0], c[1], 'center');
    }
    const h = this.handle; deepWell(ctx, h, 10);
    const gy = h.y + 30 + this.pull * (h.h - 80); vgrad(ctx, R(h.x + 14, gy, h.w - 28, 50), B.brass_hi, B.brass_deep, 10);
    text(ctx, this.open ? 'OPEN' : 'LOCKED', antonio(16), this.open ? B.led_green : B.led_red, h.cx, h.y - 12, 'center');
    if (!this.open) text(ctx, 'PULL', mono(10, true), B.text_dim, h.cx, h.bottom + 12, 'center');
    if (this.open) this.drawCtrls(ctx);
  }
}
class ScopePanel extends Panel {
  constructor(app) { super(app, '10', 'Oscilloscope', '·  SCOPE  ·'); this.amp = .6; this.tb = .5; }
  layout(b) { if (this.built && this.built.y === b.y) return; this.built = b; this.screen = R(b.x, b.y, b.w, b.h - 90); this.ampSl = new Slider(R(b.x + 20, b.bottom - 40, b.w / 2 - 40, 26), .1, 1, this.amp, v => { this.amp = v; }, 'AMPLITUDE', B.amber); this.tbSl = new Slider(R(b.cx + 20, b.bottom - 40, b.w / 2 - 40, 26), .1, 1, this.tb, v => { this.tb = v; }, 'TIMEBASE', B.gold); this.ctrls = [this.ampSl, this.tbSl]; }
  drawBody(ctx) {
    const s = this.screen, f = this.app.frame; deepWell(ctx, s, 10);
    ctx.strokeStyle = 'rgba(80,140,60,0.25)'; ctx.lineWidth = 1;
    for (let i = 1; i < 10; i++) { ctx.beginPath(); ctx.moveTo(s.x + i * s.w / 10, s.y); ctx.lineTo(s.x + i * s.w / 10, s.bottom); ctx.stroke(); }
    for (let i = 1; i < 6; i++) { ctx.beginPath(); ctx.moveTo(s.x, s.y + i * s.h / 6); ctx.lineTo(s.right, s.y + i * s.h / 6); ctx.stroke(); }
    const n = Math.max(20, Math.floor(N * this.tb));
    for (const [ch, col] of [[0, 'rgba(255,90,60,0.6)'], [1, 'rgba(120,255,100,0.6)'], [2, 'rgba(90,160,255,0.6)'], [-1, rgb(B.led_green)]]) {
      ctx.strokeStyle = col; ctx.lineWidth = ch < 0 ? 2.5 : 1.2; ctx.beginPath();
      for (let i = 0; i < n; i++) { const v = ch < 0 ? (f[3 * i] * .3 + f[3 * i + 1] * .59 + f[3 * i + 2] * .11) : f[3 * i + ch], x = s.x + 10 + i / (n - 1) * (s.w - 20), y = s.cy + (s.h / 2 - 14) * (.5 - v) * 2 * this.amp; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
      ctx.stroke();
    }
    text(ctx, 'CH 01 · LIVE', mono(11, true), B.led_green, s.x + 14, s.y + 16);
    text(ctx, 'LUMA + R G B ACROSS THE STRIP', mono(9), B.text_dim, s.right - 14, s.y + 16, 'right');
    this.drawCtrls(ctx);
  }
}

// ------------------------------------------------------------------ the deck and the lever rail (deck.py)
class Deck {
  constructor(app) {
    this.app = app; this.panelH = H; this.offset = 0; this.active = 0; this.jump = null; this.jumpTarget = null;
    this.panels = [new ViewportPanel(app), new ChromaPanel(app), new PatternPanel(app), new KineticPanel(app), new LibraryPanel(app), new MasterPanel(app), new ChronoPanel(app), new TapePanel(app), new VaultPanel(app), new ScopePanel(app)];
    this.viewport = R(0, 0, W - RAIL_W, H);
    this.rail = R(W - RAIL_W, 0, RAIL_W, H); this.mount = R(this.rail.cx - 48, 96, 96, 280); this.slot = R(this.mount.cx - 28, this.mount.y + 16, 56, this.mount.h - 32);
    this.ticker = R(this.rail.x + 8, this.mount.bottom + 8, RAIL_W - 16, 56);
    const top = this.ticker.bottom + 8, bot = this.rail.bottom - 26 - 8, rows = 5, dh = Math.floor((bot - top - 3 * (rows - 1)) / rows), dw = Math.floor((RAIL_W - 16 - 3) / 2);
    this.dots = this.panels.map((p, i) => R(this.rail.x + 8 + (i % 2) * (dw + 3), top + Math.floor(i / 2) * (dh + 3), dw, dh));
    this.throw = 0; this.dragging = false; this.flashT = -1; this.capture = null;
  }
  jumpTo(idx) {
    const n = this.panels.length, cur = this.offset, curIdx = Math.round(cur / this.panelH);
    let d = pmod(idx - pmod(curIdx, n), n); if (d > n / 2) d -= n;
    this.jump = [performance.now() / 1000, cur, (curIdx + d) * this.panelH]; this.jumpTarget = pmod(idx, n);
  }
  tick(dt) {
    if (this.jump) {
      const [t0, s, t] = this.jump, k = Math.min(1, (performance.now() / 1000 - t0) / JUMP_DURATION_S), e = 1 - (1 - k) ** 3;
      this.offset = s + (t - s) * e; if (k >= 1) { this.offset = t; this.jump = null; this.jumpTarget = null; }
    } else if (!this.dragging && this.throw) { this.throw *= Math.pow(.5, dt * 1000 / SPRING_HALF_LIFE_MS); if (Math.abs(this.throw) < .01) this.throw = 0; }
    const total = this.panels.length * this.panelH, norm = pmod(this.offset, total);
    this.active = Math.floor((norm + this.panelH / 2) / this.panelH) % this.panels.length;
  }
  panelRect(delta, off) { return R(10, 10 + delta * this.panelH - Math.floor(off), this.viewport.w - 20, this.panelH - 20); }
  visible() {
    const total = this.panels.length * this.panelH, norm = pmod(this.offset, total), base = Math.floor(norm / this.panelH), off = norm - base * this.panelH, out = [];
    for (const d of [0, 1]) out.push([pmod(base + d, this.panels.length), this.panelRect(d, off)]);
    return out;
  }
  pointer(type, id, x, y) {
    const p = [x, y];
    if (type === 'down') {
      if (this.capture != null) return;
      if (inR(this.mount, p)) { this.dragging = true; this.dragY = y; this.dragStart = this.throw; this.capture = { id, kind: 'lever' }; return; }
      const di = this.dots.findIndex(r => inR(r, p)); if (di >= 0) { this.jumpTo(di); this.capture = { id, kind: 'none' }; return; }
      if (inR(this.viewport, p) && !this.jump) {
        for (const [idx, pr] of this.visible()) if (inR(pr, p)) { const panel = this.panels[idx]; if (panel.down(p, Panel.body(pr))) this.capture = { id, kind: 'panel', panel }; else this.capture = { id, kind: 'none' }; return; }
      }
      this.capture = { id, kind: 'none' }; return;
    }
    const c = this.capture; if (!c || c.id !== id) return;
    if (type === 'move') {
      if (c.kind === 'lever' && this.dragging) {
        this.throw = clamp(this.dragStart + (y - this.dragY) / MAX_LEVER_THROW_PX, -1, 1);
        if (this.throw >= TOGGLE_THRESHOLD) { this.jumpTo(this.active + 1); this.flashT = performance.now() / 1000; this.dragging = false; this.throw = 0; }
        else if (this.throw <= -TOGGLE_THRESHOLD) { this.jumpTo(this.active - 1); this.flashT = performance.now() / 1000; this.dragging = false; this.throw = 0; }
      } else if (c.kind === 'panel') c.panel.move(p);
      return;
    }
    if (c.kind === 'lever') { this.dragging = false; this.throw = 0; }
    else if (c.kind === 'panel') c.panel.up(p);
    this.capture = null;
  }
  draw(ctx) {
    vgrad(ctx, this.viewport, B.panel_bg_top, B.screen_bg);
    ctx.save(); ctx.beginPath(); ctx.rect(this.viewport.x, this.viewport.y, this.viewport.w, this.viewport.h); ctx.clip();
    for (const [idx, pr] of this.visible()) if (pr.bottom > 0 && pr.y < H) this.panels[idx].draw(ctx, pr);
    ctx.restore();
    this.drawRail(ctx);
    const a = this.app;
    if (a.toastMsg && performance.now() / 1000 < a.toastUntil) {
      ctx.font = mono(13, true); const w = ctx.measureText(a.toastMsg).width + 40, r = R(this.viewport.cx - w / 2, H - 70, w, 40);
      ctx.fillStyle = 'rgba(10,6,4,0.92)'; rrPath(ctx, r, 6); ctx.fill(); ctx.strokeStyle = rgb(B.orange); ctx.lineWidth = 1.5; ctx.stroke();
      text(ctx, a.toastMsg, mono(13, true), B.peach, r.cx, r.cy, 'center');
    }
  }
  drawRail(ctx) {
    const r = this.rail; vgrad(ctx, r, [40, 26, 10], [14, 8, 3]);
    ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(r.x, 0, 2, H);
    text(ctx, 'SHUTTLE', antonio(14), B.peach, r.cx, 30, 'center'); text(ctx, '· DECK ·', mono(9), B.text_dim, r.cx, 50, 'center');
    screw(ctx, r.x + 14, 14); screw(ctx, r.right - 14, 14);
    chassis(ctx, this.mount, 8, false); deepWell(ctx, this.slot, 8);
    const rod = R(this.slot.cx - 4, this.slot.y + 12, 8, this.slot.h - 24); ctx.fillStyle = 'rgb(5,2,0)'; rrPath(ctx, rod, 4); ctx.fill();
    for (const [l, c, f] of [['FWD', B.led_amber, .06], ['·  ZERO  ·', B.text_dim, .5], ['REV', B.led_green, .94]]) text(ctx, l, mono(8, true), c, this.slot.cx, this.slot.y + this.slot.h * f, 'center');
    const age = performance.now() / 1000 - this.flashT;
    if (age < DETENT_FLASH_S) { ctx.fillStyle = rgb(B.orange, .45 * (1 - age / DETENT_FLASH_S)); rrPath(ctx, this.slot, 8); ctx.fill(); }
    // the lever: shaft, collar, grip with grooves, red cap
    const cx = this.mount.cx, gy = this.mount.cy + this.throw * MAX_LEVER_THROW_PX;
    vgrad(ctx, R(cx - 7, gy + 26, 14, 24), B.brass_mid, B.brass_deep); vgrad(ctx, R(cx - 15, gy + 24, 30, 8), B.brass_hi, B.brass_deep);
    const grip = R(cx - 32, gy - 36, 64, 60); vgrad(ctx, grip, B.brass_hi, B.brass_deep, 22);
    for (let i = 0; i < 3; i++) { ctx.fillStyle = 'rgba(0,0,0,0.31)'; ctx.fillRect(grip.x + 6, grip.y + 14 + i * 10, grip.w - 12, 2); }
    ctx.fillStyle = rgb(B.danger); ctx.beginPath(); ctx.arc(cx, gy - 24, 7, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,180,150,0.78)'; ctx.beginPath(); ctx.arc(cx - 2, gy - 26, 2, 0, TAU); ctx.fill();
    if (Math.abs(this.throw) > .1) { ctx.fillStyle = 'rgba(255,60,30,0.24)'; ctx.beginPath(); ctx.arc(cx, gy - 24, 21, 0, TAU); ctx.fill(); }
    // ticker
    const t = this.ticker; deepWell(ctx, t, 6);
    const idx = this.jumpTarget != null ? this.jumpTarget : this.active;
    ctx.font = mono(22, true); const bw = ctx.measureText(String(idx + 1).padStart(2, '0')).width; ctx.font = mono(11); const tw2 = ctx.measureText('/ 10').width, x0 = t.cx - (bw + 4 + tw2) / 2;
    text(ctx, String(idx + 1).padStart(2, '0'), mono(22, true), B.led_green, x0, t.y + 18); text(ctx, '/ 10', mono(11), [50, 80, 40], x0 + bw + 4, t.y + 22);
    ctx.font = antonio(9); let nm = this.panels[idx].name.toUpperCase(); while (ctx.measureText(nm).width > t.w - 8 && nm.length > 5) nm = nm.slice(0, -1);
    text(ctx, nm, antonio(9), B.text_dim, t.cx, t.bottom - 9, 'center');
    this.dots.forEach((d, i) => {
      const on = i === this.active; vgrad(ctx, d, on ? B.orange : [58, 40, 24], on ? B.orange_dark : [26, 14, 4], 4);
      ctx.strokeStyle = 'rgba(255,255,255,0.27)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(d.x + 2, d.y + 1.5); ctx.lineTo(d.right - 2, d.y + 1.5); ctx.stroke();
      text(ctx, String(i + 1).padStart(2, '0'), mono(11, true), on ? B.text_black : B.peach, d.cx, d.cy + 1, 'center');
    });
    const v = R(r.cx - 30, r.bottom - 30, 60, 22); deepWell(ctx, v, 3);
    for (let i = 0; i < 5; i++) { ctx.fillStyle = 'rgb(26,17,8)'; ctx.fillRect(v.x + 4, v.y + 4 + i * 3, v.w - 8, 2); }
  }
}

window.PortShell.loadFonts().then(() => {
  const app = new App(), deck = new Deck(app);
  window.DECK = deck;
  window.PortShell.start({
    width: W, height: H, stripHeight: 80,
    onPointer: (type, id, x, y) => deck.pointer(type, id, x, y),
    onFrame(ctx, dt) { deck.tick(dt); app.step(dt); deck.draw(ctx); },
    leds: () => ({ rgb: app.frame, n: N, label: `SIMULATED LED STRIP · ${N} LEDS${app.paused ? ' · HELD (PAUSED)' : ''}${app.tape.mode === 'play' ? ' · TAPE PLAYBACK' : ''}` }),
  });
});
})();
