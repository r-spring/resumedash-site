/* Drawn Light screen: a port of programs/drawn_light/ui.py (the mode rail, the 1440 x 720 drawing
   canvas with the strip laid over it, the DRAW / STRIP / MIX panel and the dock), drawn on a
   1920 x 720 canvas 2D context. */
'use strict';
(function () {
const { Engine, PALETTE, PALETTE_NAMES, GRID_SIZES, LEVEL_MAX, EFFECTS, BLENDS, SHAPES, SHAPE_LABELS, MAX_SEGMENTS } = window.DL;

const W = 1920, H = 720;
const rgb = c => `rgb(${c[0]},${c[1]},${c[2]})`;
const BEZEL = [5, 7, 10], STAGE = [6, 8, 12], PANEL = [19, 23, 34], PANEL_2 = [26, 31, 45], LINE = [38, 44, 59];
const EDGE_ON = [52, 59, 77], PRESSED = [44, 51, 70], FG = [232, 234, 240], MUTED = [143, 152, 172], CAPTION = [93, 102, 123];
const AMBER = [255, 178, 74], AMBER_INK = [29, 20, 7], AMBER_DEEP = [58, 47, 28];
const ICE = [95, 211, 255], ICE_INK = [4, 18, 26], ICE_BG = [15, 29, 38], ICE_EDGE = [31, 74, 92];
const READOUT = [110, 120, 145], HINT = [207, 213, 226], BADGE_BG = [11, 13, 18], BADGE_EDGE = [74, 83, 103], BADGE_TEXT = [196, 202, 215];
const GRID_LINE = [16, 19, 26], AXIS_LINE = [29, 33, 46], TUBE = [21, 27, 40], TUBE_SEL = [58, 47, 28], TUBE_FREE = [10, 13, 19];
const FREE_DASH = [42, 49, 66], TICK = [154, 163, 184], ONION = [76, 79, 86], MIRROR_AXIS = [40, 37, 60], BEAM = [57, 129, 158];
const STROKE = [184, 186, 190], LED_FREE = [28, 34, 48], HATCH_BG = [11, 14, 21];
const PAL8 = PALETTE.map(p => p.map(c => Math.round(Math.min(1, Math.max(0, c)) * 255)));

const RAIL_W = 120, PANEL_W = 360, RAIL_X0 = 8, RAIL_X1 = RAIL_W - 8, CORNER_PX = 220, RAIL_TOP = CORNER_PX + 8;
const RAIL_GAP = 6, TOG_H = 80, MORE_H = 56, PAD = 16, TOP_Y = 10, TOP_H = 64, SWITCH_W = 200, TAB_Y = 84, TAB_H = 56;
const CONTENT_Y = 152, DOCK_H = 64, LABEL_H = 28, ROW_H = 52, GAP = 8, SLIDER_H = 48, INLINE_LABEL_W = 88;
const U = 36, TUBE_R = U * .25, TUBE_SEL_R = U * .31, BADGE_R = 19, BADGE_OFF = 1.15 * U, EMIT_R = U * .7, EMIT_DOT = U * .16, COPY_DOT = U * .12;
const PAINT_A0 = .06, PAINT_A1 = .3, PAINT_MIN = .02, GHOST = .16, DOT_BASE = [.16, .19, .26], DOT_LIFT = .25;
const GLOW_OFFSETS = [[-2, 0, .3], [2, 0, .3], [0, -2, .3], [0, 2, .3], [-1, -1, .5], [1, -1, .5], [-1, 1, .5], [1, 1, .5],
  [-1, 0, .66], [1, 0, .66], [0, -1, .66], [0, 1, .66], [0, 0, .8]];
const PW = 360, PH = 180;
const HOLD_DELAY_S = .4, HOLD_STEP_S = .08, HOLD_FAST_AFTER_S = 1, HOLD_FAST_STEP_S = .05, HOLD_FAST_K = 5, BAR_GRAB_PX = 18, TAP_SLOP = 8;
const TOAST_S = 2.4, TOAST_FADE_S = .2;
const MODE_NAME = { loop: 'Loop', path: 'Path', ripples: 'Ripples', frames: 'Frames' };
const HINTS = {
  loop: 'Draw a stroke. Lift your finger and it replays on loop, with your timing.',
  path: 'Draw a road for light to travel. Close the shape to circle it, leave it open to bounce.',
  ripples: 'Tap to drop a ripple. Drag one to move it. Tap it again to remove it.',
  frames: 'Tap or drag across cells to paint this frame. The faint outline is the previous frame.',
};
const BLEND_NOTE = { over: 'Effect dims under strokes.', add: 'Light adds up; overlaps clip.', screen: 'Like Add, but clips gently.' };
const EFFECT_OFF_NOTE = 'No effect: drawing only.';
const EFFECT_LABEL = { off: 'Off', wave: 'Wave', plasma: 'Plasma' }, BLEND_LABEL = { over: 'Over', add: 'Add', screen: 'Screen' };
const BRUSH_LABEL = ['S', 'M', 'L'], FADE_LABEL = ['Short', 'Med', 'Long'], SYMS = [2, 3, 4, 6];
const BEAMS = [['sweep', 'Sweep'], ['radar', 'Radar'], ['pulse', 'Pulse']];
const TABS = [['draw', 'DRAW'], ['strip', 'STRIP'], ['mix', 'MIX']];
const SPEED_RANGE = [.25, 2, .05], LEVEL_RANGE = [0, LEVEL_MAX, .05], BRIGHT_RANGE = [.05, 1, .01];
const MM_PER_PX = .12758;
const FONTS = {
  lbl: ['DMMono-Medium', 24], mono: ['DMMono-Regular', 24], body: ['ChakraPetch-Regular', 24], btn: ['ChakraPetch-SemiBold', 26],
  btn24: ['ChakraPetch-SemiBold', 24], rail: ['Antonio-Bold', 26], num: ['Antonio-Bold', 26], title: ['Antonio-Bold', 34],
  big: ['Antonio-Bold', 38], badge: ['DMMono-Medium', 24], hint: ['ChakraPetch-Regular', 26], hintb: ['ChakraPetch-SemiBold', 26],
  toast: ['ChakraPetch-Regular', 26], switch: ['SpaceMono-Bold', 24],
};
const font = k => `${FONTS[k][1]}px "${FONTS[k][0]}", sans-serif`;
const mixc = (a, b, f) => a.map((x, i) => Math.round(x + (b[i] - x) * f));
const dim = (c, f = .62) => mixc(c, BEZEL, f);
const quant = (v, lo, hi, st) => { v = Math.min(hi, Math.max(lo, v)); return Math.round((Math.round((v - lo) / st) * st + lo) * 1e4) / 1e4; };
const inRect = (r, x, y) => x >= r[0] && x < r[0] + r[2] && y >= r[1] && y < r[1] + r[3];
const fmtG = v => String(Math.round(v * 1e6) / 1e6);

function rr(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function fillRR(ctx, r, rad, c) { ctx.fillStyle = rgb(c); rr(ctx, r[0], r[1], r[2], r[3], rad); ctx.fill(); }
function strokeRR(ctx, r, rad, c, lw = 1) { ctx.strokeStyle = rgb(c); ctx.lineWidth = lw; rr(ctx, r[0] + lw / 2, r[1] + lw / 2, r[2] - lw, r[3] - lw, rad); ctx.stroke(); }
function circle(ctx, x, y, r, c) { ctx.fillStyle = typeof c === 'string' ? c : rgb(c); ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }
function ring(ctx, x, y, r, c, lw) { ctx.strokeStyle = rgb(c); ctx.lineWidth = lw; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke(); }
function line(ctx, c, a, b, lw = 1) { ctx.strokeStyle = rgb(c); ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); }

function text(ctx, k, s, c, x, y, align = 'center') {
  ctx.font = font(k); ctx.fillStyle = rgb(c);
  ctx.textBaseline = align.startsWith('top') ? 'top' : 'middle';
  ctx.textAlign = align.endsWith('left') ? 'left' : align.endsWith('right') ? 'right' : 'center';
  ctx.fillText(s, x, y);
}
function glyphs(ctx, k, s, c, cx, cy) {          // centre the visible glyphs on (cx, cy)
  ctx.font = font(k); ctx.fillStyle = rgb(c); ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  const m = ctx.measureText(s);
  const gw = m.actualBoundingBoxRight + m.actualBoundingBoxLeft, gh = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
  ctx.fillText(s, cx - gw / 2 + m.actualBoundingBoxLeft, cy - gh / 2 + m.actualBoundingBoxAscent);
}
function tw(ctx, k, s) { ctx.font = font(k); return ctx.measureText(s).width; }

class UI {
  constructor(engine, actions) {
    this.e = engine; this.actions = actions;
    this.canvas = [RAIL_W, 0, W - RAIL_W - PANEL_W, H];
    this.cw = this.canvas[2]; this.ch = this.canvas[3];
    this.px = W - PANEL_W; this.cx0 = this.px + PAD; this.cwid = PANEL_W - 2 * PAD;
    this.dockY = H - 8 - DOCK_H;
    this.switchRect = [this.cx0, TOP_Y, SWITCH_W, TOP_H];
    const by = CONTENT_Y + LABEL_H;
    this.barRect = [this.cx0, by, this.cwid, 76]; this.barStrip = [this.cx0, by, this.cwid, 18]; this.barBlocks = [this.cx0, by + 24, this.cwid, 52];
    this.tab = 'draw'; this.more = false; this.running = true; this.now = 0;
    this.roles = new Map(); this.toastMsg = null; this.toastLeft = 0; this.switchDown = new Set();
    // canvas caches
    this.small = new Uint8ClampedArray(60 * 30 * 3);
    this.base = new Uint8ClampedArray(PW * PH * 4);
    this.pv = document.createElement('canvas'); this.pv.width = PW; this.pv.height = PH; this.pvx = this.pv.getContext('2d');
    this.pvImg = this.pvx.createImageData(PW, PH);
    this.tube = document.createElement('canvas'); this.tube.width = PW; this.tube.height = PH;
    this.under = null; this.underKey = null;
    this.layer = document.createElement('canvas'); this.layer.width = this.cw; this.layer.height = this.ch; this.layerKey = null;
    this.glowSet = new Int32Array(PW * PH); this.glowVal = new Float32Array(PW * PH * 3); this.glowStamp = 1;
    this.geomKey = null;
    this.build();
  }
  seg() { const e = this.e; return e.segments[Math.max(0, Math.min(e.segments.length - 1, e.sel))]; }
  toast(m) { if (!m) return; this.toastMsg = String(m); this.toastLeft = TOAST_S; }

  // ------------------------------------------------------------ layout
  build() {
    const s = this.seg();
    this.W = []; this.T = []; this.deco = [];
    this.layoutRail(s); this.layoutTop();
    if (this.tab === 'draw') this.layoutDraw(s); else if (this.tab === 'strip') this.layoutStrip(s); else this.layoutMix();
    this.layoutDock();
  }
  wdg(wid, rect, o = {}) { const w = Object.assign({ wid, rect, kind: 'btn', style: 'btn', label: '', on: false, enabled: true, dim: false, font: 'btn' }, o); this.W.push(w); return w; }
  layoutRail(s) {
    const fm = s.mode === 'frames', show = this.more || fm;
    const modes = ['loop', 'path', 'ripples'].concat(show ? ['frames'] : []), showMore = !fm;
    const togTop = H - 8 - 2 * TOG_H - RAIL_GAP, area = togTop - 16 - RAIL_TOP;
    const gaps = (modes.length - 1 + (showMore ? 1 : 0)) * RAIL_GAP;
    const bh = Math.floor((area - (showMore ? MORE_H : 0) - gaps) / modes.length);
    let y = RAIL_TOP;
    for (const m of modes) { this.wdg(['mode', m], [RAIL_X0, y, RAIL_X1 - RAIL_X0, bh], { style: 'mode', label: MODE_NAME[m].toUpperCase(), on: m === s.mode, font: 'rail' }); y += bh + RAIL_GAP; }
    if (showMore) this.wdg(['more'], [RAIL_X0, y, RAIL_X1 - RAIL_X0, MORE_H], { style: 'more', label: this.more ? 'LESS' : 'MORE', font: 'rail' });
    this.railDivider = togTop - 8;
    ['mirror', 'scan'].forEach((n, i) => this.wdg(['tog', n], [RAIL_X0, togTop + i * (TOG_H + RAIL_GAP), RAIL_X1 - RAIL_X0, TOG_H],
      { style: 'tog', label: n.toUpperCase(), on: !!s[n] && !fm, dim: fm, font: 'rail' }));
  }
  layoutTop() {
    const x0 = this.cx0, cw = this.cwid, sx = x0 + SWITCH_W + GAP;
    this.wdg(['setup'], [sx, TOP_Y, x0 + cw - sx, TOP_H], { label: 'SETUP' });
    this.options(['tab'], TABS, this.tab, [x0, TAB_Y, cw, TAB_H], { style: 'tab' });
  }
  options(prefix, items, cur, r, o = {}) {
    const n = items.length, enabled = o.enabled !== false;
    if (o.frame !== false) this.deco.push([r, enabled]);
    items.forEach(([val, label], i) => {
      const a = r[0] + Math.round(i * r[2] / n), b = r[0] + Math.round((i + 1) * r[2] / n);
      this.wdg(prefix.concat([val]), [a, r[1], b - a, r[3]], { style: o.style || 'opt', label, on: val === cur, enabled, font: o.font || 'btn' });
    });
  }
  label(y, left, right, rc = FG, rf = 'lbl') {
    this.T.push(['text', this.cx0, y + LABEL_H / 2, 'lbl', left, MUTED, 'midleft']);
    if (right) this.T.push(['text', this.cx0 + this.cwid, y + LABEL_H / 2, rf, right, rc, 'midright']);
    return y + LABEL_H;
  }
  inline(y, label, prefix, items, cur, h = 56) {
    this.T.push(['text', this.cx0, y + h / 2, 'lbl', label, MUTED, 'midleft']);
    this.options(prefix, items, cur, [this.cx0 + INLINE_LABEL_W, y, this.cwid - INLINE_LABEL_W, h]);
    return y + h + GAP;
  }
  layoutDraw(s) {
    const x0 = this.cx0, cw = this.cwid, frames = s.mode === 'frames';
    let y = this.label(CONTENT_Y, 'COLOUR', PALETTE_NAMES[s.col].toUpperCase());
    for (let i = 0; i < PALETTE.length; i++) {
      const a = x0 + Math.round(i * cw / PALETTE.length), b = x0 + Math.round((i + 1) * cw / PALETTE.length);
      this.wdg(['col', i], [a, y, b - a, 56], { style: 'swatch', on: i === s.col });
    }
    y += 56 + GAP;
    y = this.inline(y, 'BRUSH', ['brush'], [0, 1, 2].map(i => [i, BRUSH_LABEL[i]]), s.brush);
    if (frames) {
      y = this.label(y, 'FRAMES', `${s.fsel + 1} / 6`);
      const th = 54;
      for (let f = 0; f < 6; f++) {
        const r = Math.floor(f / 3), c = f % 3;
        const a = x0 + Math.round(c * (cw + GAP) / 3), b = x0 + Math.round((c + 1) * (cw + GAP) / 3) - GAP;
        this.wdg(['thumb', f], [a, y + r * (th + 6), b - a, th], { style: 'thumb', on: !s.fplay && f === s.fsel });
      }
      y += 2 * th + 6 + GAP;
      this.wdg(['fplay'], [x0, y, cw, 56], { label: s.fplay ? 'Pause frames' : 'Play frames' });
      y += 56 + GAP;
    } else y = this.inline(y, 'FADE', ['fade'], [0, 1, 2].map(i => [i, FADE_LABEL[i]]), s.fade);
    y = this.label(y, 'SPEED', s.speed.toFixed(2) + '×', FG, 'mono');
    this.wdg(['slider', 'speed'], [x0, y, cw, SLIDER_H], { kind: 'slider', style: 'slider', rng: SPEED_RANGE, value: s.speed });
    y += SLIDER_H + GAP;
    if (s.mirror && !frames) { y = this.label(y, 'MIRROR · SYMMETRY'); this.options(['sym'], SYMS.map(n => [n, String(n)]), s.sym, [x0, y, cw, ROW_H]); y += ROW_H + GAP; }
    if (s.scan && !frames) { y = this.label(y, 'SCAN · BEAM'); this.options(['beam'], BEAMS, s.beam, [x0, y, cw, ROW_H]); y += ROW_H + GAP; }
  }
  layoutStrip(s) {
    const e = this.e, x0 = this.cx0, cw = this.cwid, n = e.nLeds, segs = e.segments, L = segs.length, sel = e.sel;
    let y = this.label(CONTENT_Y, 'SEGMENTS', `${L} / ${MAX_SEGMENTS}`);
    this.wdg(['segbar'], this.barRect, { kind: 'segbar', style: 'segbar' });
    y = this.barRect[1] + this.barRect[3] + GAP;
    const free = Math.max(0, n - segs[L - 1].stop), sLen = s.stop - s.start, canAdd = L < MAX_SEGMENTS && (free > 0 || sLen >= 2), addW = 200;
    this.wdg(['add'], [x0, y, addW, 56], { label: free > 0 ? `+ Add ${free} free` : '+ Split', dim: !canAdd });
    this.wdg(['remove'], [x0 + addW + GAP, y, cw - addW - GAP, 56], { label: '− Remove', dim: L <= 1 });
    y += 56 + GAP;
    const half = Math.floor((cw - GAP) / 2);
    this.T.push(['text', x0, y + LABEL_H / 2, 'lbl', 'START', MUTED, 'midleft']);
    this.T.push(['text', x0 + half + GAP, y + LABEL_H / 2, 'lbl', 'STOP', MUTED, 'midleft']);
    y += LABEL_H;
    const start = s.start, stop = s.stop, prevStart = sel > 0 ? segs[sel - 1].start : 0, nextStop = sel < L - 1 ? segs[sel + 1].stop : n;
    const en = { 'start-1': sel > 0 && start - 1 > prevStart, 'start1': sel > 0 && start + 1 < stop, 'stop-1': stop - 1 > start, 'stop1': sel < L - 1 ? stop + 1 < nextStop : stop < n };
    const bw = 48;
    [['start', start], ['stop', stop]].forEach(([which, val], i) => {
      const sx = x0 + i * (half + GAP);
      this.deco.push([[sx, y, half, 56], true]);
      this.wdg(['step', which, -1], [sx, y, bw, 56], { kind: 'step', style: 'step', label: '−', enabled: en[which + '-1'] });
      this.wdg(['step', which, 1], [sx + half - bw, y, bw, 56], { kind: 'step', style: 'step', label: '+', enabled: en[which + '1'] });
      this.T.push(['vsep', sx + bw, y, 56]); this.T.push(['vsep', sx + half - bw, y, 56]);
      this.T.push(['text', sx + half / 2, y + 28, 'mono', String(val), FG, 'center']);
    });
    y += 56 + GAP;
    this.T.push(['text', x0, y + LABEL_H / 2, 'body', `LEDs ${start}–${stop - 1} · ${sLen} LED${sLen !== 1 ? 's' : ''}`, MUTED, 'midleft']);
    y += LABEL_H;
    if (free > 0) this.T.push(['text', x0, y + LABEL_H / 2, 'body', `${free} free LED${free > 1 ? 's stay' : ' stays'} dark`, MUTED, 'midleft']);
    y += LABEL_H + GAP;
    y = this.label(y, 'STRIP SHAPE');
    const names = SHAPES.map(k => [k, SHAPE_LABELS[k]]);
    this.options(['shape'], names.slice(0, 3), e.shape, [x0, y, cw, ROW_H]); y += ROW_H + 6;
    this.options(['shape'], names.slice(3), e.shape, [x0, y, cw, ROW_H]);
  }
  layoutMix() {
    const e = this.e, x0 = this.cx0, cw = this.cwid, eff = e.mix.effect, off = eff === 'off', level = e.mix.level;
    let y = this.label(CONTENT_Y, 'EFFECT UNDERNEATH');
    this.options(['fx'], EFFECTS.map(k => [k, EFFECT_LABEL[k]]), eff, [x0, y, cw, ROW_H]); y += ROW_H + 6;
    const dimc = off ? dim(MUTED, .5) : MUTED;
    this.T.push(['text', x0, y + LABEL_H / 2, 'lbl', 'LEVEL', dimc, 'midleft']);
    this.T.push(['text', x0 + cw, y + LABEL_H / 2, 'mono', `${Math.round(level * 100)}% · max ${Math.round(LEVEL_MAX * 100)}%`, off ? dim(FG, .5) : FG, 'midright']);
    y += LABEL_H;
    this.wdg(['slider', 'level'], [x0, y, cw, SLIDER_H], { kind: 'slider', style: 'slider', rng: LEVEL_RANGE, value: level, enabled: !off }); y += SLIDER_H + 6;
    this.T.push(['text', x0, y + LABEL_H / 2, 'lbl', 'BLEND', dimc, 'midleft']); y += LABEL_H;
    this.options(['blend'], BLENDS.map(k => [k, BLEND_LABEL[k]]), e.mix.blend, [x0, y, cw, ROW_H], { enabled: !off }); y += ROW_H + 2;
    this.T.push(['text', x0, y + LABEL_H / 2, 'body', off ? EFFECT_OFF_NOTE : BLEND_NOTE[e.mix.blend], MUTED, 'midleft']); y += LABEL_H + 6;
    y = this.label(y, 'GRID');
    this.options(['grid'], GRID_SIZES.map(([gw, gh]) => [gw, `${gw} x ${gh}`]), e.gw, [x0, y, cw, ROW_H], { font: 'num' }); y += ROW_H + 2;
    this.T.push(['text', x0, y + LABEL_H / 2, 'body', this.gridInfo(), MUTED, 'midleft']); y += LABEL_H + 6;
    const bri = this.actions.brightness;
    y = this.label(y, 'BRIGHTNESS', `${Math.round(bri * 100)}%`, FG, 'mono');
    this.wdg(['slider', 'bright'], [x0, y, cw, SLIDER_H], { kind: 'slider', style: 'slider', rng: BRIGHT_RANGE, value: bri });
  }
  gridInfo() {
    const e = this.e, gw = e.gw, gh = e.gh, px = this.cw / gw, n = e.nLeds, uv = e.ledUV, seen = new Set();
    for (let i = 0; i < n; i++) seen.add(Math.min(gh - 1, Math.max(0, Math.floor(uv[2 * i + 1] * gh))) * gw + Math.min(gw - 1, Math.max(0, Math.floor(uv[2 * i] * gw))));
    return `${fmtG(px)} px · ${(px * MM_PER_PX).toFixed(1)} mm · ${(n / Math.max(1, seen.size)).toFixed(1)} LEDs/cell`;
  }
  layoutDock() {
    const x0 = this.cx0, cw = this.cwid, y = this.dockY, pw = 124;
    this.wdg(['pause'], [x0, y, pw, DOCK_H], { label: this.running ? 'Pause all' : 'Play all' });
    this.wdg(['clear'], [x0 + pw + GAP, y, cw - pw - GAP, DOCK_H], { style: 'primary', label: `Clear segment ${this.e.sel + 1}`, font: 'btn24' });
  }

  // ------------------------------------------------------------ touch
  hit(x, y) {
    if (inRect(this.switchRect, x, y)) return ['switch', null];
    if (inRect(this.canvas, x, y)) return ['canvas', null];
    for (const w of this.W) if (inRect(w.rect, x, y)) return [w.kind, w];
    return ['none', null];
  }
  uv(x, y) { return [Math.min(1, Math.max(0, (x - this.canvas[0]) / this.cw)), Math.min(1, Math.max(0, (y - this.canvas[1]) / this.ch))]; }
  pointer(type, pid, x, y) {
    if (type === 'down') { if (this.roles.has(pid)) this.release(pid, x, y, false); this.press(pid, x, y); }
    else if (type === 'move') { if (this.roles.has(pid)) this.move(pid, x, y); }
    else if (this.roles.has(pid)) this.release(pid, x, y, type === 'up');
  }
  press(pid, x, y) {
    const [kind, w] = this.hit(x, y);
    const role = { kind, w, inside: true, b: 0, moved: false, x0: x, y0: y, t0: this.now, next: this.now + HOLD_DELAY_S, last: null };
    this.roles.set(pid, role);
    if (kind === 'canvas') { const [u, v] = this.uv(x, y); this.e.touchDown(pid, u, v); }
    else if (kind === 'step') { if (!w.enabled) role.kind = 'none'; else this.step(w, 1); }
    else if (kind === 'slider') { if (!w.enabled) role.kind = 'none'; else this.slide(role, x); }
    else if (kind === 'segbar') this.barPress(role, x);
    else if (kind === 'btn' && !w.enabled) role.kind = 'none';
  }
  move(pid, x, y) {
    const role = this.roles.get(pid);
    if (!role.moved && (Math.abs(x - role.x0) > TAP_SLOP || Math.abs(y - role.y0) > TAP_SLOP)) role.moved = true;
    const k = role.kind;
    if (k === 'canvas') { const [u, v] = this.uv(x, y); this.e.touchMove(pid, u, v); }
    else if (k === 'btn' || k === 'step') role.inside = inRect(role.w.rect, x, y);
    else if (k === 'switch') role.inside = inRect(this.switchRect, x, y);
    else if (k === 'slider') this.slide(role, x);
    else if (k === 'segbar' && role.b) { const led = this.barLed(x); if (led !== role.last) { role.last = led; this.e.setBoundary(role.b, led); this.build(); } }
  }
  release(pid, x, y, fire) {
    const role = this.roles.get(pid); this.roles.delete(pid);
    const k = role.kind;
    if (k === 'canvas') this.e.touchUp(pid);
    else if (k === 'btn') { if (fire && inRect(role.w.rect, x, y)) this.fire(role.w); }
    else if (k === 'switch') { if (fire && inRect(this.switchRect, x, y)) this.actions.consoles(); }
    else if (k === 'segbar' && role.b && !role.moved && fire) this.barSelect(role.x0);
    this.build();
  }
  fire(w) {
    const e = this.e, s = this.seg(), a = w.wid[0], v = w.wid[1];
    if (a === 'mode') { if (s.mode !== v) e.setMode(v); if (v === 'frames') this.more = true; }
    else if (a === 'more') this.more = !this.more;
    else if (a === 'tog') { const m = e.setToggle(v, !s[v]); if (m) this.toast(m); }
    else if (a === 'tab') this.tab = v;
    else if (a === 'setup') this.actions.openSetup();
    else if (['col', 'brush', 'fade', 'sym', 'beam'].includes(a)) e.setParam(a, v);
    else if (a === 'thumb') { e.setFrame(v); if (s.fplay) e.setFramesPlaying(false); }
    else if (a === 'fplay') e.setFramesPlaying(!s.fplay);
    else if (a === 'fx') e.setMix(v, null, null);
    else if (a === 'blend') e.setMix(null, null, v);
    else if (a === 'grid') e.setGrid(v);
    else if (a === 'shape') e.setShape(v);
    else if (a === 'add') this.toast(e.addSegment());
    else if (a === 'remove') this.toast(e.removeSegment());
    else if (a === 'pause') this.running = !this.running;
    else if (a === 'clear') e.clear();
    this.build();
  }
  step(w, k) {
    const e = this.e, [, which, sign] = w.wid, s = this.seg();
    if (which === 'start') { if (e.sel > 0) e.setBoundary(e.sel, s.start + sign * k); }
    else e.setBoundary(e.sel + 1, s.stop + sign * k);
    this.build();
  }
  slide(role, x) {
    const w = role.w, [lo, hi, st] = w.rng, x0 = w.rect[0] + 14, span = Math.max(1, w.rect[2] - 28);
    const v = quant(lo + (x - x0) / span * (hi - lo), lo, hi, st);
    if (v === role.last) return;
    role.last = v;
    if (w.wid[1] === 'speed') this.e.setParam('speed', v);
    else if (w.wid[1] === 'level') this.e.setMix(null, v, null);
    else this.actions.setBrightness(v);
    this.build();
  }
  barLed(x) { const r = this.barRect; return Math.round(Math.min(1, Math.max(0, (x - r[0]) / r[2])) * this.e.nLeds); }
  barPress(role, x) {
    const e = this.e, n = Math.max(1, e.nLeds), r = this.barRect;
    let best = 0, bd = BAR_GRAB_PX + 1;
    for (let b = 1; b <= e.segments.length; b++) { const d = Math.abs(r[0] + e.segments[b - 1].stop / n * r[2] - x); if (d < bd) { best = b; bd = d; } }
    if (best) { role.b = best; role.last = null; } else this.barSelect(x);
  }
  barSelect(x) {
    const e = this.e, r = this.barRect, i = Math.floor((x - r[0]) / r[2] * e.nLeds);
    if (i >= 0 && i < e.nLeds) { const k = e.ledSeg[i]; if (k >= 0 && k !== e.sel) e.select(k); }
    this.build();
  }
  tick(t, dt) {
    this.now = t;
    if (this.toastLeft > 0) this.toastLeft = Math.max(0, this.toastLeft - dt);
    for (const role of this.roles.values()) {
      if (role.kind !== 'step' || !role.inside) continue;
      let fired = 0;
      while (role.next <= this.now && fired < 4) {
        const fast = this.now - role.t0 >= HOLD_FAST_AFTER_S;
        this.step(role.w, fast ? HOLD_FAST_K : 1);
        role.next += fast ? HOLD_FAST_STEP_S : HOLD_STEP_S; fired++;
      }
      if (role.next <= this.now) role.next = this.now + HOLD_STEP_S;
    }
  }

  // ------------------------------------------------------------ draw
  draw(ctx, led) {
    this.build();
    ctx.fillStyle = rgb(BEZEL); ctx.fillRect(0, 0, W, H);
    this.drawCanvas(ctx, led);
    this.drawRail(ctx);
    this.drawPanel(ctx, led);
  }
  pressedSet() { const p = new Set(); for (const r of this.roles.values()) if ((r.kind === 'btn' || r.kind === 'step') && r.inside) p.add(r.w); return p; }
  drawRail(ctx) {
    ctx.fillStyle = rgb(BEZEL); ctx.fillRect(0, 0, RAIL_W, H);
    text(ctx, 'title', 'DRAWN', FG, 14, 14 + 2, 'topleft'); text(ctx, 'title', 'LIGHT', AMBER, 14, 52 + 2, 'topleft');
    const cy = 140;
    circle(ctx, RAIL_W / 2, cy, 28, AMBER);
    text(ctx, 'big', String(this.e.sel + 1), AMBER_INK, RAIL_W / 2, cy + 3);
    text(ctx, 'lbl', 'SEGMENT', MUTED, RAIL_W / 2, cy + 50);
    line(ctx, LINE, [18, this.railDivider + .5], [RAIL_W - 18, this.railDivider + .5]);
    const pressed = this.pressedSet();
    for (const w of this.W) if (w.rect[0] < RAIL_W) this.drawWidget(ctx, w, pressed.has(w));
    line(ctx, [16, 20, 29], [RAIL_W - .5, 0], [RAIL_W - .5, H]);
  }
  drawPanel(ctx, led) {
    ctx.fillStyle = rgb(BEZEL); ctx.fillRect(this.px, 0, PANEL_W, H);
    line(ctx, [16, 20, 29], [this.px + .5, 0], [this.px + .5, H]);
    for (const [r, en] of this.deco) { fillRR(ctx, r, 12, en ? PANEL : dim(PANEL, .4)); strokeRR(ctx, r, 12, en ? LINE : dim(LINE, .5)); }
    for (const t of this.T) {
      if (t[0] === 'text') text(ctx, t[3], t[4], t[5], t[1], t[2], t[6]);
      else if (t[0] === 'vsep') line(ctx, LINE, [t[1] + .5, t[2] + 1], [t[1] + .5, t[2] + t[3] - 2]);
    }
    const pressed = this.pressedSet();
    for (const w of this.W) if (w.rect[0] >= this.px) this.drawWidget(ctx, w, pressed.has(w));
    if (this.tab === 'strip') { this.drawBarBlocks(ctx); this.drawLiveStrip(ctx, led); }
    // the CONSOLES switch button (multi/switch_button.py), 24 px Space Mono
    const r = this.switchRect, down = [...this.roles.values()].some(x => x.kind === 'switch' && x.inside);
    fillRR(ctx, r, 8, down ? [48, 64, 88] : [18, 22, 30]); strokeRR(ctx, r, 8, [120, 150, 190], 2);
    text(ctx, 'switch', 'CONSOLES', [220, 232, 245], r[0] + r[2] / 2, r[1] + r[3] / 2 + 1);
  }
  centerText(ctx, w, col, r) {
    let k = w.font;
    if (k === 'btn' && tw(ctx, k, w.label) > r[2] - 12) k = 'btn24';
    text(ctx, k, w.label, col, r[0] + r[2] / 2, r[1] + r[3] / 2 + 1);
  }
  drawWidget(ctx, w, down) {
    const r = w.rect, st = w.style;
    if (st === 'mode' || st === 'more') this.drawMode(ctx, w, down);
    else if (st === 'tog') this.drawTog(ctx, w, down);
    else if (st === 'opt' || st === 'tab') {
      const inner = [r[0] + 3, r[1] + 3, r[2] - 6, r[3] - 6];
      if (w.on) { fillRR(ctx, inner, 9, PANEL_2); strokeRR(ctx, inner, 9, EDGE_ON); }
      else if (down) fillRR(ctx, inner, 9, PRESSED);
      let col = w.on ? FG : MUTED;
      if (!w.enabled) col = dim(col, .55);
      if (w.font === 'num') glyphs(ctx, 'num', w.label, col, inner[0] + inner[2] / 2, inner[1] + inner[3] / 2);
      else this.centerText(ctx, w, col, inner);
    } else if (st === 'swatch') {
      const c = PAL8[w.wid[1]], cx = r[0] + r[2] / 2, cy = r[1] + r[3] / 2;
      if (w.on) { circle(ctx, cx, cy, 27, FG); circle(ctx, cx, cy, 24, BEZEL); }
      circle(ctx, cx, cy, down ? 19 : 21, c);
    } else if (st === 'thumb') this.drawThumb(ctx, w);
    else if (st === 'step') {
      if (down && w.enabled) fillRR(ctx, [r[0] + 2, r[1] + 2, r[2] - 4, r[3] - 4], 8, PRESSED);
      text(ctx, 'btn', w.label, w.enabled ? FG : dim(FG, .7), r[0] + r[2] / 2, r[1] + r[3] / 2 + 1);
    } else if (st === 'slider') this.drawSlider(ctx, w);
    else if (st === 'segbar') { /* drawn by drawBarBlocks */ }
    else {
      let fill, edge, col;
      if (st === 'primary') { fill = edge = down ? mixc(AMBER, BEZEL, .25) : AMBER; col = AMBER_INK; }
      else { fill = down ? PRESSED : PANEL; edge = LINE; col = FG; if (w.dim || !w.enabled) { col = dim(FG, .55); edge = dim(LINE, .3); } }
      fillRR(ctx, r, 12, fill); strokeRR(ctx, r, 12, edge);
      this.centerText(ctx, w, col, r);
    }
  }
  drawMode(ctx, w, down) {
    const r = w.rect, on = w.on;
    if (on) { fillRR(ctx, r, 12, PANEL_2); strokeRR(ctx, r, 12, AMBER_DEEP, 2); }
    else if (down) fillRR(ctx, r, 12, PANEL);
    const col = on ? AMBER : MUTED, cx = r[0] + r[2] / 2;
    if (w.style === 'more') {
      const lw = tw(ctx, 'rail', w.label), total = lw + 30, x = cx - total / 2, cy = r[1] + r[3] / 2;
      for (let i = 0; i < 3; i++) circle(ctx, x + 4 + i * 9, cy, 3, col);
      glyphs(ctx, 'rail', w.label, col, x + 30 + lw / 2, cy);
      return;
    }
    if (r[3] >= 68) { this.icon(ctx, w.wid[1], cx, r[1] + 22, col); glyphs(ctx, 'rail', w.label, col, cx, r[1] + 56); }
    else glyphs(ctx, 'rail', w.label, col, cx, r[1] + r[3] / 2);
  }
  icon(ctx, mode, x, y, col) {
    ctx.strokeStyle = rgb(col); ctx.lineWidth = 2; ctx.lineJoin = 'round';
    if (mode === 'loop') {
      ctx.beginPath(); for (let i = 0; i < 16; i++) ctx.lineTo(x - 15 + i * 2, y + 4 - 8 * Math.sin(i / 15 * Math.PI * 1.6)); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x + 9, y - 10); ctx.lineTo(x + 15, y - 6); ctx.lineTo(x + 9, y - 2); ctx.stroke();
    } else if (mode === 'path') {
      const pts = []; for (let i = 0; i < 16; i++) pts.push([x - 15 + i * 2, y + 10 - 18 * Math.sin(i / 15 * Math.PI)]);
      for (let i = 0; i < 15; i += 2) line(ctx, col, pts[i], pts[i + 1], 2);
      circle(ctx, x, y - 8, 5, col);
    } else if (mode === 'ripples') { circle(ctx, x, y, 3, col); ring(ctx, x, y, 7, col, 2); ring(ctx, x, y, 13, col, 2); }
    else if (mode === 'frames') { strokeRR(ctx, [x - 15, y - 9, 16, 19], 2, col, 2); strokeRR(ctx, [x - 1, y - 9, 16, 19], 2, col, 2); }
  }
  drawTog(ctx, w, down) {
    const r = w.rect, on = w.on, offState = w.dim;
    let fill, edge, col;
    if (on) { fill = ICE_BG; edge = ICE_EDGE; col = ICE; } else { fill = down ? PANEL : BEZEL; edge = LINE; col = MUTED; }
    if (offState) { fill = dim(fill, .5); edge = dim(edge, .6); col = dim(col, .68); }
    fillRR(ctx, r, 12, fill); strokeRR(ctx, r, 12, edge);
    glyphs(ctx, 'rail', w.label, col, r[0] + r[2] / 2, r[1] + 22);
    let pf, pt, pe;
    if (on) { pf = ICE; pt = ICE_INK; pe = ICE; } else { pf = PANEL; pt = CAPTION; pe = LINE; }
    if (offState) { pf = dim(pf, .5); pt = dim(pt, .6); pe = dim(pe, .6); }
    const st = on ? 'ON' : 'OFF', pw = tw(ctx, 'lbl', st) + 20, pr = [r[0] + r[2] / 2 - pw / 2, r[1] + r[3] - 8 - 32, pw, 32];
    fillRR(ctx, pr, 16, pf); strokeRR(ctx, pr, 16, pe);
    text(ctx, 'lbl', st, pt, pr[0] + pr[2] / 2, pr[1] + 17);
  }
  drawSlider(ctx, w) {
    const r = w.rect, [lo, hi] = w.rng, f = hi <= lo ? 0 : Math.min(1, Math.max(0, (w.value - lo) / (hi - lo)));
    const x0 = r[0] + 14, span = r[2] - 28, cy = r[1] + r[3] / 2, on = w.enabled ? AMBER : dim(AMBER, .6);
    fillRR(ctx, [x0, cy - 4, span, 8], 4, w.enabled ? LINE : dim(LINE, .5));
    fillRR(ctx, [x0, cy - 4, Math.max(8, Math.floor(span * f)), 8], 4, on);
    const kx = Math.floor(x0 + span * f);
    circle(ctx, kx, cy, 14, on); circle(ctx, kx, cy, 5, w.enabled ? BEZEL : dim(BEZEL, .5));
  }
  drawThumb(ctx, w) {
    const s = this.seg(), f = w.wid[1], r = w.rect, e = this.e, fr = s.frames[f];
    const inner = [r[0] + 2, r[1] + 2, r[2] - 4, r[3] - 4];
    if (!this.thumbC) { this.thumbC = document.createElement('canvas'); }
    const tc = this.thumbC; if (tc.width !== e.gw || tc.height !== e.gh) { tc.width = e.gw; tc.height = e.gh; }
    const tx = tc.getContext('2d'), img = tx.createImageData(e.gw, e.gh);
    for (let i = 0; i < fr.length; i++) { const c = fr[i] < 0 ? [13, 15, 23] : PAL8[fr[i]]; img.data[4 * i] = c[0]; img.data[4 * i + 1] = c[1]; img.data[4 * i + 2] = c[2]; img.data[4 * i + 3] = 255; }
    tx.putImageData(img, 0, 0);
    ctx.imageSmoothingEnabled = false; ctx.drawImage(tc, inner[0], inner[1], inner[2], inner[3]);
    const playing = s.fplay && s.fidx === f;
    strokeRR(ctx, r, 7, playing ? ICE : w.on ? AMBER : LINE, 2);
    ctx.font = font('lbl'); const nw = ctx.measureText(String(f + 1)).width;
    ctx.fillStyle = 'rgb(13,15,23)'; ctx.fillRect(r[0] + 5, r[1] + 3, nw, 26);
    text(ctx, 'lbl', String(f + 1), MUTED, r[0] + 5, r[1] + 3 + 2, 'topleft');
  }
  drawBarBlocks(ctx) {
    const e = this.e, n = Math.max(1, e.nLeds), r = this.barBlocks, segs = e.segments, tail = segs[segs.length - 1].stop;
    const bx = i => r[0] + i / n * r[2];
    if (tail < n) {
      const hx = Math.floor(bx(tail)), hr = [hx, r[1], r[0] + r[2] - hx, r[3]];
      ctx.fillStyle = rgb(HATCH_BG); ctx.fillRect(...hr);
      ctx.save(); ctx.beginPath(); ctx.rect(...hr); ctx.clip();
      for (let x = hr[0] - r[3]; x < hr[0] + hr[2] + 10; x += 10) line(ctx, LINE, [x, hr[1] + hr[3]], [x + r[3], hr[1]], 2);
      ctx.restore();
    }
    segs.forEach((sg, k) => {
      const x0 = Math.floor(bx(sg.start)), x1 = Math.floor(bx(sg.stop)), on = k === e.sel, blk = [x0, r[1], Math.max(1, x1 - x0), r[3]];
      ctx.fillStyle = rgb(on ? AMBER_DEEP : PANEL_2); ctx.fillRect(...blk);
      if (on) { ctx.strokeStyle = rgb(AMBER); ctx.lineWidth = 3; ctx.strokeRect(blk[0] + 1.5, blk[1] + 1.5, blk[2] - 3, blk[3] - 3); }
      if (x1 - x0 > 26) text(ctx, 'lbl', String(k + 1), on ? AMBER : MUTED, blk[0] + blk[2] / 2, blk[1] + blk[3] / 2);
    });
    ctx.fillStyle = rgb(FG);
    for (let b = 1; b <= segs.length; b++) { const x = Math.floor(bx(segs[b - 1].stop)); ctx.fillRect(Math.min(r[0] + r[2] - 4, Math.max(r[0], x - 2)), r[1] - 6, 4, r[3] + 8); }
  }
  drawLiveStrip(ctx, led) {
    const e = this.e, n = e.nLeds, sr = this.barStrip;
    if (!this.stripC) { this.stripC = document.createElement('canvas'); }
    const sc = this.stripC; if (sc.width !== n) { sc.width = n; sc.height = 1; }
    const sx = sc.getContext('2d'), img = sx.createImageData(n, 1);
    for (let i = 0; i < n; i++) {
      const free = e.ledSeg[i] < 0;
      for (let c = 0; c < 3; c++) img.data[4 * i + c] = free ? [10, 12, 18][c] : Math.min(255, Math.max(0, led[3 * i + c] * 247 + 8));
      img.data[4 * i + 3] = 255;
    }
    sx.putImageData(img, 0, 0);
    ctx.imageSmoothingEnabled = false; ctx.drawImage(sc, sr[0], sr[1], sr[2], sr[3]);
    ctx.fillStyle = rgb(BEZEL);
    for (const sg of e.segments.slice(1)) ctx.fillRect(sr[0] + Math.floor(sg.start / n * sr[2]) - 1, sr[1], 2, sr[3]);
  }

  // ------------------------------------------------------------ canvas
  ensureGeometry() {
    const e = this.e, key = e.shape + ':' + e.nLeds;
    if (key === this.geomKey) return;
    this.geomKey = key; this.underKey = null; this.layerKey = null;
    const n = e.nLeds, uv = e.ledUV, cw = this.cw, ch = this.ch;
    this.lp = new Float64Array(n * 2);
    for (let i = 0; i < n; i++) { this.lp[2 * i] = uv[2 * i] * cw; this.lp[2 * i + 1] = uv[2 * i + 1] * ch; }
    this.nrm = new Float64Array(n * 2);
    for (let i = 0; i < n; i++) {
      const a = Math.max(0, Math.min(n - 1, i - 3)), b = Math.max(0, Math.min(n - 1, i + 3));
      const tx = this.lp[2 * b] - this.lp[2 * a], ty = this.lp[2 * b + 1] - this.lp[2 * a + 1];
      const l = Math.hypot(tx, ty) || 1; this.nrm[2 * i] = -ty / l; this.nrm[2 * i + 1] = tx / l;
    }
    // glow: preview pixel per (offset, LED), the last write wins
    this.gq = new Int32Array(n * 2);
    for (let i = 0; i < n; i++) { this.gq[2 * i] = Math.floor(uv[2 * i] * PW); this.gq[2 * i + 1] = Math.floor(uv[2 * i + 1] * PH); }
  }
  bounds() { return this.e.segments.map(s => s.start + '-' + s.stop).join(','); }
  ensureUnder() {
    const e = this.e, key = this.geomKey + '|' + e.sel + '|' + this.bounds();
    if (key === this.underKey) return;
    this.underKey = key;
    const n = e.nLeds, segs = e.segments, tail = segs[segs.length - 1].stop, s = this.seg();
    const t = this.tube.getContext('2d', { willReadFrequently: true });
    t.fillStyle = rgb(STAGE); t.fillRect(0, 0, PW, PH);
    const k = PW / this.cw;
    for (let i = 0; i < n; i++) circle(t, this.lp[2 * i] * k, this.lp[2 * i + 1] * k, TUBE_R * k, i >= tail ? TUBE_FREE : TUBE);
    for (let i = s.start; i < s.stop; i++) circle(t, this.lp[2 * i] * k, this.lp[2 * i + 1] * k, TUBE_SEL_R * k, TUBE_SEL);
    this.under = t.getImageData(0, 0, PW, PH).data;
  }
  marks() {
    const segs = this.e.segments, n = this.e.nLeds, m = segs.slice(1).map(s => s.start), tail = segs[segs.length - 1].stop;
    if (tail < n) { m.push(tail); return [m, tail]; }
    return [m, null];
  }
  tickLine(b) {
    const n = this.e.nLeds, i = Math.max(0, Math.min(n - 1, b)), j = Math.max(0, i - 1), p = this.lp;
    const x = (p[2 * j] + p[2 * i]) / 2, y = (p[2 * j + 1] + p[2 * i + 1]) / 2, nx = this.nrm[2 * i], ny = this.nrm[2 * i + 1], h = U * .5;
    return [[x - nx * h, y - ny * h], [x + nx * h, y + ny * h]];
  }
  ensureLayer(ov) {
    const e = this.e, gw = e.gw, gh = e.gh;
    const pk = ov.paths.map(P => P.us.length + ':' + P.col + ':' + P.closed + ':' + P.us[0] + ':' + P.vs[P.vs.length - 1]).join('/');
    const ok = ov.onion ? Array.prototype.join.call(ov.onion, '') : '';
    const key = [this.geomKey, gw, e.sel, this.bounds(), pk, ok].join('|');
    if (key === this.layerKey) return;
    this.layerKey = key;
    const c = this.layer.getContext('2d'), Wc = this.cw, Hc = this.ch, cwc = Wc / gw, chc = Hc / gh;
    c.clearRect(0, 0, Wc, Hc);
    c.fillStyle = rgb(GRID_LINE);
    for (let i = 1; i < gw; i++) c.fillRect(Math.round(i * cwc), 0, 1, Hc);
    for (let j = 1; j < gh; j++) c.fillRect(0, Math.round(j * chc), Wc, 1);
    c.fillStyle = rgb(AXIS_LINE);
    for (let y = 0; y < Hc; y += 8) c.fillRect(Wc / 2, y, 1, 2);
    for (let x = 0; x < Wc; x += 8) c.fillRect(x, Hc / 2, 2, 1);
    const n = e.nLeds, p = this.lp, s = this.seg();
    c.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < n; i++) circle(c, p[2 * i], p[2 * i + 1], (i >= s.start && i < s.stop ? TUBE_SEL_R : TUBE_R) + .5, '#000');
    c.globalCompositeOperation = 'source-over';
    const [marks, tail] = this.marks();
    if (tail != null) for (let i = tail; i < n - 1; i += 2) line(c, FREE_DASH, [p[2 * i], p[2 * i + 1]], [p[2 * i + 2], p[2 * i + 3]], 2);
    for (const b of marks) { const [a, bb] = this.tickLine(b); line(c, TICK, a, bb, 3); }
    for (const P of ov.paths) {
      const col = mixc(STAGE, PAL8[P.col], .55), m = P.us.length, last = P.closed ? m : m - 1;
      c.strokeStyle = rgb(col); c.lineWidth = 2; c.beginPath();
      for (let i = 0; i < last; i++) {
        const x0 = P.us[i] * Wc, y0 = P.vs[i] * Hc, x1 = P.us[(i + 1) % m] * Wc, y1 = P.vs[(i + 1) % m] * Hc, dx = x1 - x0, dy = y1 - y0, dd = Math.hypot(dx, dy);
        if (dd < 1e-6) continue;
        for (let t = 0; t < dd; t += 11) { const t1 = Math.min(dd, t + 5); c.moveTo(x0 + dx * t / dd, y0 + dy * t / dd); c.lineTo(x0 + dx * t1 / dd, y0 + dy * t1 / dd); }
      }
      c.stroke();
    }
    if (ov.onion) {
      const ocw = Wc / gw, och = Hc / gh;
      c.strokeStyle = rgb(ONION); c.lineWidth = 1;
      for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) if (ov.onion[j * gw + i] >= 0)
        c.strokeRect(Math.floor(i * ocw) + 2.5, Math.floor(j * och) + 2.5, Math.floor(ocw) - 4, Math.floor(och) - 4);
    }
  }
  paintBase(view, ghost, frames) {
    // the selected segment's grid -> dim paint (alpha .06 + .3 m), scaled to 360 x 180, plus the tube
    const e = this.e, gw = e.gw, gh = e.gh, sm = this.small;
    for (let i = 0; i < gw * gh; i++) {
      let r = view[3 * i], g = view[3 * i + 1], b = view[3 * i + 2];
      if (ghost) { r = Math.max(r, ghost[3 * i] * GHOST); g = Math.max(g, ghost[3 * i + 1] * GHOST); b = Math.max(b, ghost[3 * i + 2] * GHOST); }
      const m = Math.max(r, g, b);
      let a = 0;
      if (m >= PAINT_MIN) a = (Math.min(m, 1) * PAINT_A1 * 255 + PAINT_A0 * 255) / Math.max(m, PAINT_MIN);
      sm[3 * i] = Math.floor(Math.min(255, r * a)); sm[3 * i + 1] = Math.floor(Math.min(255, g * a)); sm[3 * i + 2] = Math.floor(Math.min(255, b * a));
    }
    const base = this.base, under = this.under;
    for (let Y = 0; Y < PH; Y++) {
      let sy = (Y + .5) * gh / PH - .5; if (sy < 0) sy = 0; if (sy > gh - 1) sy = gh - 1;
      const y0 = Math.floor(sy), y1 = Math.min(gh - 1, y0 + 1), fy = sy - y0, ny = Math.min(gh - 1, Math.floor(Y * gh / PH));
      for (let X = 0; X < PW; X++) {
        const o = 4 * (Y * PW + X);
        if (frames) {
          const q = 3 * (ny * gw + Math.min(gw - 1, Math.floor(X * gw / PW)));
          base[o] = sm[q] + under[o]; base[o + 1] = sm[q + 1] + under[o + 1]; base[o + 2] = sm[q + 2] + under[o + 2];
        } else {
          let sx = (X + .5) * gw / PW - .5; if (sx < 0) sx = 0; if (sx > gw - 1) sx = gw - 1;
          const x0 = Math.floor(sx), x1 = Math.min(gw - 1, x0 + 1), fx = sx - x0;
          const a = 3 * (y0 * gw + x0), b = 3 * (y0 * gw + x1), c = 3 * (y1 * gw + x0), d = 3 * (y1 * gw + x1);
          for (let k = 0; k < 3; k++) {
            const top = sm[a + k] + (sm[b + k] - sm[a + k]) * fx, bot = sm[c + k] + (sm[d + k] - sm[c + k]) * fx;
            base[o + k] = top + (bot - top) * fy + under[o + k];
          }
        }
        base[o + 3] = 255;
      }
    }
  }
  glow(led) {
    const n = this.e.nLeds, q = this.gq, gs = this.glowSet, gv = this.glowVal, st = ++this.glowStamp, data = this.pvImg.data;
    data.set(this.base);
    const touched = [];
    for (const [ox, oy, w] of GLOW_OFFSETS) {
      const ww = w * 255;
      for (let i = 0; i < n; i++) {
        const x = Math.min(PW - 1, Math.max(0, q[2 * i] + ox)), y = Math.min(PH - 1, Math.max(0, q[2 * i + 1] + oy)), p = y * PW + x;
        if (gs[p] !== st) { gs[p] = st; touched.push(p); }
        gv[3 * p] = led[3 * i] * ww; gv[3 * p + 1] = led[3 * i + 1] * ww; gv[3 * p + 2] = led[3 * i + 2] * ww;
      }
    }
    for (const p of touched) for (let k = 0; k < 3; k++) { const v = Math.min(255, gv[3 * p + k]); if (v > data[4 * p + k]) data[4 * p + k] = v; }
  }
  drawCanvas(ctx, led) {
    const e = this.e, s = this.seg();
    this.ensureGeometry(); this.ensureUnder();
    const view = e.view(), ov = e.overlay();
    this.ensureLayer(ov);
    const frames = s.mode === 'frames', ghost = s.scan && !frames ? s.field : null;
    this.paintBase(view, ghost, frames);
    this.glow(led);
    this.pvx.putImageData(this.pvImg, 0, 0);
    const X0 = this.canvas[0], Wc = this.cw, Hc = this.ch;
    ctx.save();
    ctx.beginPath(); ctx.rect(X0, 0, Wc, Hc); ctx.clip();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(this.pv, X0, 0, Wc, Hc);
    ctx.drawImage(this.layer, X0, 0);
    ctx.translate(X0, 0);
    this.guides(ctx, ov);
    this.dots(ctx, led);
    this.badges(ctx);
    this.readout(ctx);
    this.hint(ctx, s);
    this.drawToast(ctx);
    ctx.restore();
  }
  guides(ctx, ov) {
    const e = this.e, Wc = this.cw, Hc = this.ch, cx = Wc / 2, cy = Hc / 2;
    if (ov.mirror) {
      const [nf, rot] = ov.mirror;
      for (let k = 0; k < nf; k++) { const a = rot + Math.PI * k / nf, ca = Math.cos(a) * Wc, sa = Math.sin(a) * Wc; line(ctx, MIRROR_AXIS, [cx - ca, cy - sa], [cx + ca, cy + sa], 1); }
    }
    if (ov.beam) {
      const [kind, b] = ov.beam, cell = Wc / Math.max(1, e.gw);
      ctx.fillStyle = rgb(BEAM);
      if (kind === 'sweep') { const x = Math.floor(b * cell); if (x >= 0 && x < Wc) ctx.fillRect(x - 1, 0, 2, Hc); }
      else if (kind === 'radar') line(ctx, BEAM, [cx, cy], [cx + Math.cos(b) * Wc, cy + Math.sin(b) * Wc], 2);
      else ring(ctx, cx, cy, Math.max(1, Math.floor(Math.max(.1, b) * cell)), BEAM, 2);
    }
    if (ov.emitters.length) {
      if (ov.mirror) for (const [u, v, col] of ov.sources) { const x = u * Wc, y = v * Hc; if (x >= 0 && x < Wc && y >= 0 && y < Hc) circle(ctx, Math.floor(x), Math.floor(y), Math.floor(COPY_DOT), mixc(STAGE, PAL8[col], .5)); }
      for (const em of ov.emitters) {
        const c = mixc(STAGE, PAL8[em.col], .9), x = Math.floor(em.u * Wc), y = Math.floor(em.v * Hc);
        ring(ctx, x, y, EMIT_R - .5, c, 2);
        circle(ctx, x, y, Math.floor(EMIT_DOT), [255, 255, 255]);
      }
    }
    for (const st of ov.strokes) {
      ctx.strokeStyle = rgb(STROKE); ctx.lineWidth = 2; ctx.beginPath();
      st.forEach((p, i) => (i ? ctx.lineTo(p[0] * Wc, p[1] * Hc) : ctx.moveTo(p[0] * Wc, p[1] * Hc)));
      ctx.stroke();
    }
  }
  dots(ctx, led) {
    const e = this.e, n = e.nLeds, p = this.lp;
    for (let i = 0; i < n; i++) {
      let c;
      if (e.ledSeg[i] < 0) c = LED_FREE;
      else {
        const k = Math.min(1, Math.max(0, Math.max(led[3 * i], led[3 * i + 1], led[3 * i + 2])));
        c = [0, 1, 2].map(q => Math.min(255, Math.max(0, Math.floor(((led[3 * i + q] - DOT_BASE[q]) * k + DOT_BASE[q] + k * DOT_LIFT) * 255))));
      }
      ctx.fillStyle = rgb(c);
      const x = Math.round(p[2 * i]), y = Math.round(p[2 * i + 1]);
      ctx.fillRect(x - 2, y, 5, 1); ctx.fillRect(x - 1, y - 1, 3, 3); ctx.fillRect(x, y - 2, 1, 5);
    }
  }
  badges(ctx) {
    const e = this.e, n = e.nLeds, p = this.lp, nr = this.nrm, pos = [];
    e.segments.forEach((sg, k) => {
      if (sg.stop <= sg.start) return;
      const mid = Math.min(n - 1, Math.floor((sg.start + sg.stop - 1) / 2));
      pos.push([k, Math.floor(Math.min(this.cw - 22, Math.max(22, p[2 * mid] + nr[2 * mid] * BADGE_OFF))), Math.floor(Math.min(this.ch - 22, Math.max(22, p[2 * mid + 1] + nr[2 * mid + 1] * BADGE_OFF)))]);
    });
    const one = (k, x, y, on) => {
      circle(ctx, x, y, BADGE_R, on ? AMBER : BADGE_EDGE);
      circle(ctx, x, y, BADGE_R - 2, on ? rgb(AMBER) : `rgba(${BADGE_BG.join(',')},${230 / 255})`);
      text(ctx, 'badge', String(k + 1), on ? AMBER_INK : BADGE_TEXT, x, y + 1);
    };
    for (const [k, x, y] of pos) if (k !== e.sel) one(k, x, y, false);
    for (const [k, x, y] of pos) if (k === e.sel) one(k, x, y, true);
  }
  readout(ctx) {
    const e = this.e, L = e.segments.length;
    let t = `${e.gw} × ${e.gh} GRID · ${e.nLeds} LEDS · ${L} SEGMENT${L > 1 ? 'S' : ''}`;
    if (!this.running) t = 'PAUSED · ' + t;
    text(ctx, 'mono', t, this.running ? READOUT : AMBER, this.cw - 22, 14 + 2, 'topright');
  }
  hint(ctx, s) {
    const sel = this.e.sel, mods = [];
    if (s.mode !== 'frames') { if (s.mirror) mods.push(`Mirror ×${s.sym}`); if (s.scan) mods.push(`Scan: ${s.beam}`); }
    const runs = [['hintb', `Segment ${sel + 1} · ${MODE_NAME[s.mode]}`, AMBER]];
    if (mods.length) runs.push(['hintb', ' ' + mods.join(' · '), ICE]);
    runs.push(['hintb', '.', AMBER]); runs.push(['hint', ' ' + HINTS[s.mode], HINT]);
    this.rich(ctx, runs, this.cw - 48, 21, this.ch - 11, 'bottom');
  }
  rich(ctx, runs, maxW, x0, y0, anchor) {
    const words = [];
    for (const [fk, t, col] of runs) t.split(' ').forEach((p, i) => { if (i > 0) words.push([fk, ' ', col]); if (p) words.push([fk, p, col]); });
    const lines = []; let ln = [], lw = 0;
    for (const [fk, wt, col] of words) {
      const ww = tw(ctx, fk, wt);
      if (wt !== ' ' && lw + ww > maxW && ln.length) { while (ln.length && ln[ln.length - 1][1] === ' ') lw -= ln.pop()[3]; lines.push(ln); ln = []; lw = 0; }
      if (wt === ' ' && !ln.length) continue;
      ln.push([fk, wt, col, ww]); lw += ww;
    }
    if (ln.length) lines.push(ln);
    const lh = 35, h = lh * Math.max(1, lines.length) + 6;
    let y = (anchor === 'bottom' ? y0 - h : y0) + 3;
    ctx.textBaseline = 'top'; ctx.textAlign = 'left';
    for (const l of lines) {
      let x = x0 + 3;
      for (const [fk, wt, col, ww] of l) {
        if (wt !== ' ') {
          ctx.font = font(fk);
          ctx.fillStyle = 'rgba(0,0,0,0.59)';
          for (const [dx, dy] of [[-2, 0], [2, 0], [0, -2], [0, 2], [-1, -1], [1, 1], [1, -1], [-1, 1]]) ctx.fillText(wt, x + dx, y + dy + 4);
          ctx.fillStyle = rgb(col); ctx.fillText(wt, x, y + 4);
        }
        x += ww;
      }
      y += lh;
    }
  }
  drawToast(ctx) {
    if (this.toastLeft <= 0 || !this.toastMsg) return;
    const left = this.toastLeft;
    let a = 1;
    if (left < TOAST_FADE_S) a = left / TOAST_FADE_S; else if (TOAST_S - left < TOAST_FADE_S) a = (TOAST_S - left) / TOAST_FADE_S;
    ctx.save(); ctx.globalAlpha = Math.max(0, Math.min(1, a));
    const w = Math.min(this.cw - 80, tw(ctx, 'toast', this.toastMsg));
    const r = [22, 16, w + 32, 36 + 20];
    ctx.fillStyle = 'rgba(19,23,34,0.925)'; rr(ctx, r[0], r[1], r[2], r[3], 10); ctx.fill(); strokeRR(ctx, r, 10, LINE);
    text(ctx, 'toast', this.toastMsg, FG, r[0] + 16, r[1] + 10 + 3, 'topleft');
    ctx.restore();
  }
}

// ------------------------------------------------------------ boot
const N_LEDS = 565;
window.PortShell.loadFonts().then(() => {
  const engine = new Engine(N_LEDS);
  const led = new Float32Array(N_LEDS * 3), scaled = new Float32Array(N_LEDS * 3);
  const actions = {
    brightness: 0.6,
    setBrightness(v) { this.brightness = Math.round(Math.max(0, Math.min(1, v)) * 1000) / 1000; },
    openSetup() { ui.toast('SETUP (LED count, supply, colour order) is not part of the browser port.'); },
    consoles() { window.location.href = '../port-picker/index.html'; },
  };
  const ui = new UI(engine, actions);
  window.DL_UI = ui;
  window.PortShell.start({
    width: W, height: H, stripHeight: 96,
    onPointer: (type, id, x, y) => ui.pointer(type, id, x, y),
    onFrame(ctx, dt, t) {
      if (ui.running) engine.step(dt);
      engine.frame(led);
      ui.tick(t, dt);
      ui.draw(ctx, led);
    },
    leds() {
      const b = actions.brightness;
      for (let i = 0; i < led.length; i++) scaled[i] = led[i] * b;
      return { rgb: scaled, n: N_LEDS, label: `SIMULATED LED STRIP · ${N_LEDS} LEDS · BRIGHTNESS ${Math.round(b * 100)}%` };
    },
  });
});
})();
