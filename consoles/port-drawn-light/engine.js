/* Drawn Light engine: a JavaScript port of programs/drawn_light/engine.py, dl_math.py and
   shapes.py (segments, the four drawing modes, mirror and scan, ripples, LED sampling, the
   effect underneath and the blend). Grids are Float32Array(gh * gw * 3), row-major, 0..1. */
'use strict';
(function () {
const TAU = Math.PI * 2;
const GRID_SIZES = [[32, 16], [40, 20], [48, 24], [60, 30]];
const DEFAULT_GRID = [40, 20];
const PALETTE = [[1, .64, .2], [1, .22, .55], [.2, .8, 1], [.45, 1, .3], [.6, .38, 1], [1, .95, .88]];
const PALETTE_NAMES = ['Amber', 'Rose', 'Ice', 'Lime', 'Violet', 'White'];
const BRUSH = [1.0, 1.6, 2.6];
const FADE = [.45, 1.0, 2.2];
const LEVEL_MAX = 0.6;
const EFFECTS = ['off', 'wave', 'plasma'];
const BLENDS = ['over', 'add', 'screen'];
const STAMP_CUT = .02, RIPPLE_CUT = .01, LINE_STEP_M = .35, LINE_MAX_POINTS = 4096;
const DECAY_FLOOR = Math.pow(2, -20);

const SHAPES = ['loop8', 'wave', 'spiral', 'line', 'circle'];
const SHAPE_LABELS = { loop8: 'Loop 8', wave: 'Wave', spiral: 'Spiral', line: 'Line', circle: 'Circle' };

const MAX_SEGMENTS = 8, MAX_LOOPS = 4, MAX_PATHS = 4, MAX_EMITTERS = 6, N_FRAMES = 6;
const MODES = ['loop', 'path', 'ripples', 'frames'];
const SYMS = [2, 3, 4, 6];
const BEAMS = ['sweep', 'radar', 'pulse'];
const MAX_POINTERS = 3, MAX_LOOP_PTS = 1500, MAX_LOOP_T = 600, MAX_PATH_PTS = 1500, MAX_STROKE_PTS = 4000;
const DT_MAX = 0.1, SPEED_MIN = .25, SPEED_MAX = 2.0;
const REF_W = 40, REF_H = 20, LOOP_GAP = .5, LOOP_MIN_PTS = 3, LOOP_MIN_DUR = .15;
const PATH_STEP = .4, PATH_V = 13 / PATH_STEP;
const PATH_MIN_LEN = 3, PATH_CLOSE_LEN = 8, PATH_CLOSE_GAP = 2.5, PATH_JUMP = 3;
const PATH_R = .9, PICK_R = 1.6, DRAG_MIN = .6, RING_RATE = 5, MIRROR_RATE = .3, FRAME_FPS = 6;
const TAU_LOOP = 1.1, TAU_PATH = .32, SCAN_HOLD = 10;
const LINE_STEP = .35;
const GRID_WIDTHS = GRID_SIZES.map(g => g[0]);

const clamp = (x, lo, hi) => (x < lo ? lo : x > hi ? hi : x);
const rd = (du, dv) => Math.hypot(du * REF_W, dv * REF_H);
const pmod = (a, m) => ((a % m) + m) % m;

// ---------------------------------------------------------------- shapes
function shapeUV(name, n) {
  const out = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    const s = n > 1 ? i / (n - 1) : 0;
    let u, v;
    if (name === 'wave') { u = .04 + .92 * s; v = .5 + .36 * Math.sin(TAU * 2.5 * s); }
    else if (name === 'spiral') { const r = (.6 + 9 * s) / 40, a = TAU * 3.2 * s; u = .5 + r * Math.cos(a); v = .5 + 2 * r * Math.sin(a); }
    else if (name === 'line') { u = .04 + .92 * s; v = .5; }
    else if (name === 'circle') { u = .5 + .21 * Math.cos(TAU * s); v = .5 + .42 * Math.sin(TAU * s); }
    else { u = .5 + .43 * Math.sin(TAU * s); v = .5 + .4 * Math.sin(2 * TAU * s); }
    out[2 * i] = u; out[2 * i + 1] = v;
  }
  return out;
}

// ---------------------------------------------------------------- maths
function newGrid(gw, gh) { return new Float32Array(gw * gh * 3); }

function decay(g, dt, tau) {
  if (!(dt > 0)) return;
  if (!(tau > 0)) { g.fill(0); return; }
  const f = Math.exp(-dt / tau);
  for (let i = 0; i < g.length; i++) { const v = g[i] * f; g[i] = v < DECAY_FLOOR ? 0 : v; }
}

const _gx = new Float32Array(64), _gy = new Float32Array(64);
function stamp(g, gw, gh, cx, cy, rgb, r) {
  if (!(r > 0) || !isFinite(cx) || !isFinite(cy)) return;
  const R = Math.ceil(r * 1.6);
  const x0 = Math.max(0, Math.floor(cx - R)), y0 = Math.max(0, Math.floor(cy - R));
  const x1 = Math.min(gw, Math.ceil(cx + R) + 1), y1 = Math.min(gh, Math.ceil(cy + R) + 1);
  if (x1 <= x0 || y1 <= y0) return;
  const ninv = -1 / (r * r);
  for (let x = x0; x < x1; x++) { const d = x + .5 - cx; _gx[x - x0] = Math.exp(d * d * ninv); }
  for (let y = y0; y < y1; y++) { const d = y + .5 - cy; _gy[y - y0] = Math.exp(d * d * ninv); }
  const r0 = rgb[0], r1 = rgb[1], r2 = rgb[2];
  for (let y = y0; y < y1; y++) {
    const wy = _gy[y - y0];
    let k = (y * gw + x0) * 3;
    for (let x = x0; x < x1; x++, k += 3) {
      const w = wy * _gx[x - x0];
      if (w < STAMP_CUT) continue;
      let c = r0 * w; if (c > g[k]) g[k] = c;
      c = r1 * w; if (c > g[k + 1]) g[k + 1] = c;
      c = r2 * w; if (c > g[k + 2]) g[k + 2] = c;
    }
  }
}

function mirrorPoints(x, y, gw, gh, n, rot) {
  n = Math.max(1, n | 0);
  const cx = gw / 2, cy = gh / 2, dx = x - cx, dy = y - cy, out = [];
  for (let k = 0; k < n; k++) {
    const a = rot + TAU * k / n, ca = Math.cos(a), sa = Math.sin(a);
    out.push([cx + dx * ca - dy * sa, cy + dx * sa + dy * ca]);
    out.push([cx + dx * ca + dy * sa, cy + dx * sa - dy * ca]);
  }
  return out;
}

function stampPoint(g, gw, gh, x, y, rgb, r, mirror) {
  if (!mirror) { stamp(g, gw, gh, x, y, rgb, r); return; }
  for (const p of mirrorPoints(x, y, mirror[2], mirror[3], mirror[0], mirror[1])) stamp(g, gw, gh, p[0], p[1], rgb, r);
}

function stampLine(g, gw, gh, ax, ay, bx, by, rgb, r, mirror) {
  if (!(isFinite(ax) && isFinite(ay) && isFinite(bx) && isFinite(by))) return;
  let n = Math.ceil(Math.hypot(bx - ax, by - ay) / LINE_STEP_M);
  n = n < 1 ? 1 : n > LINE_MAX_POINTS ? LINE_MAX_POINTS : n;
  for (let k = 1; k <= n; k++) {
    const t = k / n;
    stampPoint(g, gw, gh, ax + (bx - ax) * t, ay + (by - ay) * t, rgb, r, mirror);
  }
}

function ripples(g, gw, gh, src, K, fade) {
  // src: array of [x, y, rgb, ph] with ph the pre-wrapped phase (engine passes T = 0)
  const k = src.length;
  if (k === 0) { g.fill(0); return; }
  K = K > 1e-6 ? K : 1e-6;
  const fall = 9 * K * (fade > 1e-6 ? fade : 1e-6), a = .55 / K;
  const offs = src.map(s => pmod(0 - s[3], TAU) * .5);
  for (let j = 0; j < gh; j++) {
    const yc = j + .5;
    for (let i = 0; i < gw; i++) {
      const xc = i + .5;
      let m0 = 0, m1 = 0, m2 = 0;
      for (let q = 0; q < k; q++) {
        const s = src[q];
        const dist = Math.hypot(xc - s[0], yc - s[1]);
        let c = Math.cos(dist * a - offs[q]);
        c *= c; c *= c; c *= c; c *= c;
        const w = c * Math.exp(-dist / fall);
        if (w < RIPPLE_CUT) continue;
        const col = s[2];
        let v = col[0] * w; if (v > m0) m0 = v;
        v = col[1] * w; if (v > m1) m1 = v;
        v = col[2] * w; if (v > m2) m2 = v;
      }
      const o = (j * gw + i) * 3;
      g[o] = m0; g[o + 1] = m1; g[o + 2] = m2;
    }
  }
}

function beamPosition(kind, T, gw, K) {
  if (kind === 'radar') return T * 1.8;
  if (kind === 'pulse') return pmod(T * 9 * K, 30 * K);
  return pmod(T * 11 * K, gw + 16 * K) - 2 * K;
}

function scanApply(src, dst, gw, gh, kind, beam, K, fade) {
  fade = fade > 1e-6 ? fade : 1e-6;
  const cx = gw / 2, cy = gh / 2;
  if (kind === 'radar') {
    const b = pmod(beam, TAU), nn = -1 / (1.1 * fade);
    for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) {
      const ang = Math.atan2(j + .5 - cy, i + .5 - cx);
      const m = Math.exp(pmod(b - ang, TAU) * nn), o = (j * gw + i) * 3;
      dst[o] = src[o] * m; dst[o + 1] = src[o + 1] * m; dst[o + 2] = src[o + 2] * m;
    }
    return;
  }
  const pulse = kind === 'pulse', trail = (pulse ? 3.5 : 5.0) * K * fade, edge = -.6 * K;
  for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) {
    const cell = pulse ? Math.hypot(j + .5 - cy, i + .5 - cx) : i + .5;
    const d = beam - cell;
    const m = d < edge ? 0 : Math.exp(-Math.max(d, 0) / trail), o = (j * gw + i) * 3;
    dst[o] = src[o] * m; dst[o + 1] = src[o + 1] * m; dst[o + 2] = src[o + 2] * m;
  }
}

function resampleBilinear(g, ow, oh, nw, nh) {
  const out = new Float32Array(nw * nh * 3);
  const axis = (nn, no) => { const r = []; for (let i = 0; i < nn; i++) { let v = (i + .5) * (no / nn) - .5; v = Math.min(Math.max(v, 0), no - 1); const i0 = Math.floor(v); r.push([i0, Math.min(i0 + 1, no - 1), v - i0]); } return r; };
  const ax = axis(nw, ow), ay = axis(nh, oh);
  for (let j = 0; j < nh; j++) { const [y0, y1, fy] = ay[j];
    for (let i = 0; i < nw; i++) { const [x0, x1, fx] = ax[i];
      for (let c = 0; c < 3; c++) {
        const top = g[(y0 * ow + x0) * 3 + c] * (1 - fx) + g[(y0 * ow + x1) * 3 + c] * fx;
        const bot = g[(y1 * ow + x0) * 3 + c] * (1 - fx) + g[(y1 * ow + x1) * 3 + c] * fx;
        out[(j * nw + i) * 3 + c] = top * (1 - fy) + bot * fy;
      } } }
  return out;
}

function resampleNearest(r, ow, oh, nw, nh) {
  const out = new Int8Array(nw * nh);
  for (let j = 0; j < nh; j++) { const y = Math.min(oh - 1, Math.floor(((2 * j + 1) * oh) / (2 * nh)));
    for (let i = 0; i < nw; i++) { const x = Math.min(ow - 1, Math.floor(((2 * i + 1) * ow) / (2 * nw))); out[j * nw + i] = r[y * ow + x]; } }
  return out;
}

class Sampler {
  constructor(uv, gw, gh) {
    const n = uv.length / 2;
    this.n = n; this.gw = gw; this.gh = gh;
    this.idx = new Int32Array(n * 4); this.w = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      const gx = Math.min(Math.max(uv[2 * i] * gw - .5, 0), gw - 1), gy = Math.min(Math.max(uv[2 * i + 1] * gh - .5, 0), gh - 1);
      const x0 = Math.floor(gx), y0 = Math.floor(gy), x1 = Math.min(x0 + 1, gw - 1), y1 = Math.min(y0 + 1, gh - 1);
      const fx = gx - x0, fy = gy - y0;
      this.idx.set([y0 * gw + x0, y0 * gw + x1, y1 * gw + x0, y1 * gw + x1], 4 * i);
      this.w.set([(1 - fx) * (1 - fy), fx * (1 - fy), (1 - fx) * fy, fx * fy], 4 * i);
    }
  }
  sample(views, ledSeg, out) {
    for (let i = 0; i < this.n; i++) {
      const s = ledSeg[i], o = 3 * i;
      if (s < 0 || !views[s]) { out[o] = out[o + 1] = out[o + 2] = 0; continue; }
      const g = views[s];
      let r = 0, gg = 0, b = 0;
      for (let q = 0; q < 4; q++) { const c = this.idx[4 * i + q] * 3, w = this.w[4 * i + q]; r += g[c] * w; gg += g[c + 1] * w; b += g[c + 2] * w; }
      out[o] = r; out[o + 1] = gg; out[o + 2] = b;
    }
    return out;
  }
}

function effect(kind, uv, t, out) {
  const n = out.length / 3;
  if (kind === 'off') { out.fill(0); return out; }
  const OFF = [0, 4, 2];
  for (let i = 0; i < n; i++) {
    const u = uv[2 * i], v = uv[2 * i + 1];
    let h6;
    if (kind === 'wave') h6 = u * 4.8 + 6 * pmod(t * .12, 1);
    else h6 = Math.sin(u * 7 + pmod(t, TAU)) + Math.sin(v * 6 - pmod(t * 1.3, TAU)) + Math.sin((u + v) * 5 + pmod(t * .7, TAU)) + 6 * pmod(t * .04, 1);
    h6 -= 6 * Math.floor(h6 / 6);
    for (let c = 0; c < 3; c++) { let x = h6 + OFF[c]; x = Math.abs(Math.abs(x - 6) - 3) - 1; out[3 * i + c] = x < 0 ? 0 : x > 1 ? 1 : x; }
  }
  return out;
}

function blend(d, e, level, mode, out, mask) {
  let L = level > 0 ? level : 0; if (L > LEVEL_MAX) L = LEVEL_MAX;
  const n = out.length / 3;
  for (let i = 0; i < n; i++) {
    const o = 3 * i;
    if (mask && !mask[i]) { out[o] = out[o + 1] = out[o + 2] = 0; continue; }
    if (mode === 'over') {
      const m = Math.max(0, L - 1.5 * L * Math.max(d[o], d[o + 1], d[o + 2]));
      for (let c = 0; c < 3; c++) out[o + c] = clamp(d[o + c] + e[o + c] * m, 0, 1);
    } else if (mode === 'add') {
      for (let c = 0; c < 3; c++) out[o + c] = clamp(d[o + c] + e[o + c] * L, 0, 1);
    } else {
      for (let c = 0; c < 3; c++) out[o + c] = clamp(1 - (1 - e[o + c] * L) * (1 - d[o + c]), 0, 1);
    }
  }
  return out;
}

// ---------------------------------------------------------------- model
function resampleTrack(raw) {
  if (raw.length < 2) return null;
  let ax = raw[0][0] * REF_W, ay = raw[0][1] * REF_H;
  const xs = [ax], ys = [ay];
  let total = 0, carry = 0;
  for (let k = 1; k < raw.length; k++) {
    const bx = raw[k][0] * REF_W, by = raw[k][1] * REF_H, d = Math.hypot(bx - ax, by - ay);
    if (d === 0) continue;
    total += d;
    let t = PATH_STEP - carry;
    while (t <= d) { xs.push(ax + (bx - ax) * t / d); ys.push(ay + (by - ay) * t / d); t += PATH_STEP; }
    carry = d - (t - PATH_STEP);
    ax = bx; ay = by;
  }
  if (total < PATH_MIN_LEN || xs.length < 2) return null;
  const gap = rd(raw[0][0] - raw[raw.length - 1][0], raw[0][1] - raw[raw.length - 1][1]);
  let closed = total > PATH_CLOSE_LEN && gap < PATH_CLOSE_GAP;
  if (xs.length > MAX_PATH_PTS) { xs.length = MAX_PATH_PTS; ys.length = MAX_PATH_PTS; closed = false; }
  return [xs.map(x => x / REF_W), ys.map(y => y / REF_H), closed];
}

class Loop {
  constructor(us, vs, ts, col, r, t0) { Object.assign(this, { us, vs, ts, col, r, t0 }); this.dur = ts[ts.length - 1]; this.last = null; this.lastT = 0; }
  pos(t) {
    const ts = this.ts, us = this.us, vs = this.vs;
    if (t <= ts[0]) return [us[0], vs[0]];
    let lo = 0, hi = ts.length;                    // bisect_left
    while (lo < hi) { const m = (lo + hi) >> 1; if (ts[m] < t) lo = m + 1; else hi = m; }
    const i = lo;
    if (i >= ts.length) return [us[us.length - 1], vs[vs.length - 1]];
    const a = i - 1, f = (t - ts[a]) / Math.max(1e-6, ts[i] - ts[a]);
    return [us[a] + (us[i] - us[a]) * f, vs[a] + (vs[i] - vs[a]) * f];
  }
}

class Path {
  constructor(us, vs, closed, col, phase) { Object.assign(this, { us, vs, closed, col }); this.phase = pmod(phase, this.period); this.last = null; }
  get period() { const n = this.us.length; return this.closed ? n : 2 * (n - 1); }
  pos(t) {
    const n = this.us.length;
    if (this.closed) { t = pmod(t, n); if (t >= n) t = 0; }
    else { const span = 2 * (n - 1); t = pmod(t, span); if (t > n - 1) t = span - t; }
    const fi = Math.floor(t), i = Math.min(n - 1, fi), j = this.closed ? (i + 1) % n : Math.min(n - 1, i + 1), f = t - fi;
    return [this.us[i] + (this.us[j] - this.us[i]) * f, this.vs[i] + (this.vs[j] - this.vs[i]) * f];
  }
}

class Segment {
  constructor(start, stop, gw, gh) {
    this.start = start; this.stop = stop;
    this.mode = 'loop'; this.col = 0; this.brush = 1; this.fade = 1; this.speed = 1;
    this.mirror = false; this.scan = false; this.sym = 6; this.beam = 'sweep';
    this.T = 0;
    this.field = newGrid(gw, gh); this.out = newGrid(gw, gh);
    this.loops = []; this.paths = []; this.emitters = [];
    this.frames = []; for (let f = 0; f < N_FRAMES; f++) this.frames.push(new Int8Array(gw * gh).fill(-1));
    this.fsel = 0; this.fplay = true; this.fidx = 0; this.facc = 0;
    this.stale = true;
  }
  get usesMirror() { return this.mirror && this.mode !== 'frames'; }
  get usesScan() { return this.scan && this.mode !== 'frames'; }
  get count() { return this.stop - this.start; }
  get shownFrame() { return this.fplay ? this.fidx : this.fsel; }
}

function demoFrames() {
  const fr = [];
  for (let k = 0; k < N_FRAMES; k++) {
    const a = new Int8Array(800).fill(-1);
    const x = 5 + 6 * k, u = k / 5 * 2 - 1, y = 16 - 11 * (1 - u * u);
    for (let j = 0; j < 20; j++) for (let i = 0; i < 40; i++) if (Math.hypot(i + .5 - x, j + .5 - y) < 2.4) a[j * 40 + i] = 0;
    if (k % 2 === 0) { for (let i = 31; i < 36; i++) a[4 * 40 + i] = 2; for (let j = 2; j < 7; j++) a[j * 40 + 33] = 2; }
    for (let i = 2; i < 38; i++) a[18 * 40 + i] = (i + k) % 3 === 0 ? 1 : -1;
    fr.push(a);
  }
  return fr;
}

class Engine {
  constructor(nLeds, shape = 'loop8', gw = 40) {
    this.clock = () => performance.now() / 1000;
    this.nLeds = Math.max(1, Math.min(10000, nLeds | 0));
    this.gw = GRID_WIDTHS.includes(gw) ? gw : 40; this.gh = this.gw / 2;
    this.shape = SHAPES.includes(shape) ? shape : 'loop8';
    this.mix = { effect: 'wave', level: .3, blend: 'over' };
    this.t = 0; this.sel = 0; this.rev = 0;
    this.ptrs = new Map();
    this.buildLeds();
    this.seedDemo();
    this.mapLeds();
  }
  get k() { return this.gw / REF_W; }
  freeTail() { return this.nLeds - this.segments[this.segments.length - 1].stop; }
  buildLeds() {
    this.ledUV = shapeUV(this.shape, this.nLeds);
    this.sampler = new Sampler(this.ledUV, this.gw, this.gh);
    this.geom = (this.geom || 0) + 1;
    this._d = new Float32Array(this.nLeds * 3); this._e = new Float32Array(this.nLeds * 3);
  }
  mapLeds() {
    const seg = new Int8Array(this.nLeds).fill(-1);
    this.segments.forEach((s, k) => { for (let i = s.start; i < s.stop; i++) seg[i] = k; });
    this.ledSeg = seg;
    this.mask = seg.map(v => (v >= 0 ? 1 : 0));
    this.sel = clamp(this.sel, 0, this.segments.length - 1);
  }
  seedDemo() {
    const n = this.nLeds, gw = this.gw, gh = this.gh;
    const b1 = Math.floor(188 * n / 565 + .5), b2 = Math.floor(377 * n / 565 + .5);
    const s1 = new Segment(0, b1, gw, gh), s2 = new Segment(b1, b2, gw, gh), s3 = new Segment(b2, n, gw, gh);
    let us = [], vs = [], ts = [];
    for (let i = 0; i < 71; i++) { us.push((4 + 32 * i / 70) / REF_W); vs.push((10 + 6.5 * Math.sin(i / 70 * TAU * 1.5)) / REF_H); ts.push(i / 70 * 2); }
    s1.loops.push(new Loop(us, vs, ts, 0, 1.6, 0));
    us = []; vs = []; ts = [];
    for (let i = 0; i < 41; i++) { us.push((29 + 4.5 * Math.cos(i / 40 * TAU)) / REF_W); vs.push((6 + 3.5 * Math.sin(i / 40 * TAU)) / REF_H); ts.push(i / 40 * 1.3); }
    s1.loops.push(new Loop(us, vs, ts, 2, 1.3, -0.7));
    this.seedPaths(s1, 0, 2);
    s1.emitters.push({ u: 29 / REF_W, v: 8 / REF_H, col: 0, ph: 0 });
    s2.mode = 'ripples'; s2.col = 2;
    s2.emitters.push({ u: 11 / REF_W, v: 8 / REF_H, col: 2, ph: 0 }, { u: 30 / REF_W, v: 13 / REF_H, col: 4, ph: 2 });
    s3.mode = 'path'; s3.col = 1;
    this.seedPaths(s3, 1, 3);
    let frames = demoFrames();
    if (gw !== 40) frames = frames.map(f => resampleNearest(f, 40, 20, gw, gh));
    for (const s of [s1, s2, s3]) s.frames = frames.map(f => Int8Array.from(f));
    this.segments = [s1, s2, s3].filter(s => s.stop > s.start);
    this.sel = 0;
    for (const s of this.segments) for (let i = 0; i < 110; i++) this.update(s, 1 / 60);
  }
  seedPaths(s, c1, c2) {
    let raw = [];
    for (let i = 0; i < 61; i++) raw.push([(11 + 7 * Math.cos(i / 60 * TAU)) / REF_W, (10 + 6.5 * Math.sin(i / 60 * TAU)) / REF_H]);
    this.addPath(s, raw, c1, 0);
    raw = [];
    for (let i = 0; i < 51; i++) raw.push([(23 + 14 * i / 50) / REF_W, (10 + 7 * Math.sin(i / 50 * TAU * 1.25)) / REF_H]);
    this.addPath(s, raw, c2, .6);
  }
  changed(s) { this.rev++; if (s) s.stale = true; }

  step(dt) {
    dt = clamp(isFinite(dt) ? dt : 0, 0, DT_MAX);
    for (const s of this.segments) this.update(s, dt);
    this.t += dt;
  }
  update(s, dt) {
    dt *= s.speed; s.T += dt;
    if (s.mode === 'loop') this.updateLoops(s, dt);
    else if (s.mode === 'path') this.updatePaths(s, dt);
    else if (s.mode === 'ripples') this.updateRipples(s);
    else this.updateFrames(s, dt);
    if (s.usesScan) this.scan(s);
    s.stale = false;
  }
  mirrorOf(s) { return s.usesMirror ? [s.sym, pmod(s.T * MIRROR_RATE, TAU), this.gw, this.gh] : null; }
  updateLoops(s, dt) {
    decay(s.field, dt, (s.usesScan ? SCAN_HOLD : TAU_LOOP) * FADE[s.fade]);
    const gw = this.gw, gh = this.gh, K = this.k, mirror = this.mirrorOf(s), f = s.field;
    for (const L of s.loops) {
      const col = PALETTE[L.col], r = L.r * K, local = pmod(s.T - L.t0, L.dur + LOOP_GAP), last = L.last;
      if (local > L.dur) {
        if (last && L.lastT < L.dur) { const p = L.pos(L.dur); stampLine(f, gw, gh, last[0] * gw, last[1] * gh, p[0] * gw, p[1] * gh, col, r, mirror); }
        L.last = null; continue;
      }
      const p = L.pos(local);
      if (last && local >= L.lastT) stampLine(f, gw, gh, last[0] * gw, last[1] * gh, p[0] * gw, p[1] * gh, col, r, mirror);
      else if (local <= dt + 1e-9) { const a = L.pos(0); stampPoint(f, gw, gh, a[0] * gw, a[1] * gh, col, r, mirror); stampLine(f, gw, gh, a[0] * gw, a[1] * gh, p[0] * gw, p[1] * gh, col, r, mirror); }
      else stampPoint(f, gw, gh, p[0] * gw, p[1] * gh, col, r, mirror);
      L.last = p; L.lastT = local;
    }
  }
  updatePaths(s, dt) {
    decay(s.field, dt, (s.usesScan ? SCAN_HOLD : TAU_PATH) * FADE[s.fade]);
    const gw = this.gw, gh = this.gh, r = BRUSH[s.brush] * this.k * PATH_R, mirror = this.mirrorOf(s), at = s.T * PATH_V;
    for (const P of s.paths) {
      const p = P.pos(at + P.phase), last = P.last, col = PALETTE[P.col];
      if (last && rd(p[0] - last[0], p[1] - last[1]) < PATH_JUMP) stampLine(s.field, gw, gh, last[0] * gw, last[1] * gh, p[0] * gw, p[1] * gh, col, r, mirror);
      else stampPoint(s.field, gw, gh, p[0] * gw, p[1] * gh, col, r, mirror);
      P.last = p;
    }
  }
  updateRipples(s) {
    const gw = this.gw, gh = this.gh, src = [];
    if (s.usesMirror) {
      const rot = pmod(s.T * MIRROR_RATE, TAU);
      for (const e of s.emitters) for (const p of mirrorPoints(e.u * gw, e.v * gh, gw, gh, s.sym, rot)) src.push([p[0], p[1], PALETTE[e.col], pmod(e.ph - RING_RATE * s.T, TAU)]);
    } else for (const e of s.emitters) src.push([e.u * gw, e.v * gh, PALETTE[e.col], pmod(e.ph - RING_RATE * s.T, TAU)]);
    ripples(s.field, gw, gh, src, this.k, FADE[s.fade]);
  }
  updateFrames(s, dt) {
    if (s.fplay) { s.facc += dt; const st = 1 / FRAME_FPS; while (s.facc >= st - 1e-9) { s.facc -= st; s.fidx = (s.fidx + 1) % N_FRAMES; } }
    this.showFrame(s);
  }
  showFrame(s) {
    const fr = s.frames[s.shownFrame], f = s.field;
    for (let i = 0; i < fr.length; i++) { const c = fr[i], o = 3 * i; if (c < 0) { f[o] = f[o + 1] = f[o + 2] = 0; } else { const p = PALETTE[c]; f[o] = p[0]; f[o + 1] = p[1]; f[o + 2] = p[2]; } }
  }
  beam(s) { const b = beamPosition(s.beam, s.T, this.gw, this.k); return s.beam === 'radar' ? pmod(b, TAU) : b; }
  scan(s) { scanApply(s.field, s.out, this.gw, this.gh, s.beam, this.beam(s), this.k, FADE[s.fade]); }
  refresh(s) {
    if (s.mode === 'ripples') this.updateRipples(s);
    else if (s.mode === 'frames') this.showFrame(s);
    if (s.usesScan) this.scan(s);
    s.stale = false;
  }
  frame(out) {
    const views = this.segments.map(s => { if (s.stale) this.refresh(s); return s.usesScan ? s.out : s.field; });
    this.sampler.sample(views, this.ledSeg, this._d);
    effect(this.mix.effect, this.ledUV, this.t, this._e);
    blend(this._d, this._e, this.mix.level, this.mix.blend, out, this.mask);
    return out;
  }
  view() { const s = this.segments[this.sel]; if (s.stale) this.refresh(s); return s.usesScan ? s.out : s.field; }
  overlay() {
    const s = this.segments[this.sel], gw = this.gw, gh = this.gh;
    const sources = [];
    if (s.mode === 'ripples' && s.usesMirror) {
      const rot = pmod(s.T * MIRROR_RATE, TAU);
      for (const e of s.emitters) for (const p of mirrorPoints(e.u * gw, e.v * gh, gw, gh, s.sym, rot)) sources.push([p[0] / gw, p[1] / gh, e.col]);
    }
    const strokes = [];
    for (const p of this.ptrs.values()) if (p.seg === s && p.mode === 'path' && s.mode === 'path' && p.pts.length > 1) strokes.push(p.pts);
    return {
      paths: s.mode === 'path' ? s.paths : [],
      emitters: s.mode === 'ripples' ? s.emitters : [],
      mirror: s.usesMirror ? [s.sym, pmod(s.T * MIRROR_RATE, TAU)] : null,
      beam: s.usesScan ? [s.beam, this.beam(s)] : null,
      onion: s.mode === 'frames' && !s.fplay ? s.frames[pmod(s.fsel - 1, N_FRAMES)] : null,
      strokes, sources,
    };
  }

  // ----- touch (uv)
  touchDown(pid, u, v) {
    this.ptrs.delete(pid);
    if (this.ptrs.size >= MAX_POINTERS) return;
    u = clamp(u, 0, 1); v = clamp(v, 0, 1);
    const s = this.segments[this.sel], gw = this.gw, gh = this.gh;
    const p = { seg: s, mode: s.mode, u, v, su: u, sv: v, moved: false, t0: this.clock(), pts: null, drag: null, paint: -1 };
    if (s.mode === 'loop') { p.pts = [[u, v, 0]]; stampPoint(s.field, gw, gh, u * gw, v * gh, PALETTE[s.col], BRUSH[s.brush] * this.k, this.mirrorOf(s)); }
    else if (s.mode === 'path') p.pts = [[u, v]];
    else if (s.mode === 'ripples') {
      let best = null, bd = PICK_R;
      for (const e of s.emitters) { const d = rd(e.u - u, e.v - v); if (d < bd) { best = e; bd = d; } }
      p.drag = best;
    } else {
      s.fplay = false;
      const fr = s.frames[s.fsel], x = u * gw, y = v * gh;
      p.paint = fr[Math.min(gh - 1, Math.floor(y)) * gw + Math.min(gw - 1, Math.floor(x))] === s.col ? -1 : s.col;
      this.paint(s, fr, x, y, p.paint);
    }
    this.ptrs.set(pid, p);
    this.changed(s);
  }
  pointer(pid) {
    const p = this.ptrs.get(pid);
    if (p && (p.seg.mode !== p.mode || !this.segments.includes(p.seg))) { this.ptrs.delete(pid); return null; }
    return p || null;
  }
  touchMove(pid, u, v) {
    const p = this.pointer(pid);
    if (!p) return;
    u = clamp(u, 0, 1); v = clamp(v, 0, 1);
    const s = p.seg, gw = this.gw, gh = this.gh;
    if (rd(u - p.su, v - p.sv) > DRAG_MIN) p.moved = true;
    if (p.mode === 'loop') {
      if (p.pts.length < MAX_LOOP_PTS) { const t = (this.clock() - p.t0) * s.speed + 1e-3 * p.pts.length; p.pts.push([u, v, clamp(t, 0, MAX_LOOP_T)]); }
      stampLine(s.field, gw, gh, p.u * gw, p.v * gh, u * gw, v * gh, PALETTE[s.col], BRUSH[s.brush] * this.k, this.mirrorOf(s));
    } else if (p.mode === 'path') { if (p.pts.length < MAX_STROKE_PTS) p.pts.push([u, v]); }
    else if (p.mode === 'ripples') { if (p.drag && p.moved) { p.drag.u = u; p.drag.v = v; } }
    else this.paintLine(s, p.u * gw, p.v * gh, u * gw, v * gh, p.paint);
    p.u = u; p.v = v;
    this.changed(s);
  }
  touchUp(pid) {
    const p = this.pointer(pid);
    if (!p) return;
    this.ptrs.delete(pid);
    const s = p.seg;
    if (p.mode === 'loop') this.addLoop(s, p.pts);
    else if (p.mode === 'path') this.addPath(s, p.pts, s.col, s.T);
    else if (p.mode === 'ripples') {
      if (p.drag) { if (!p.moved) { const i = s.emitters.indexOf(p.drag); if (i >= 0) s.emitters.splice(i, 1); } }
      else if (!p.moved) { s.emitters.push({ u: p.su, v: p.sv, col: s.col, ph: pmod(-RING_RATE * s.T, TAU) }); if (s.emitters.length > MAX_EMITTERS) s.emitters.splice(0, s.emitters.length - MAX_EMITTERS); }
    }
    this.changed(s);
  }
  cancelTouches() { this.ptrs.clear(); }
  dropPointers(s) { for (const [pid, p] of [...this.ptrs]) if (p.seg === s) this.ptrs.delete(pid); }
  addLoop(s, pts) {
    if (pts.length < LOOP_MIN_PTS || pts[pts.length - 1][2] < LOOP_MIN_DUR) return false;
    s.loops.push(new Loop(pts.map(p => p[0]), pts.map(p => p[1]), pts.map(p => p[2]), s.col, BRUSH[s.brush], s.T));
    if (s.loops.length > MAX_LOOPS) s.loops.splice(0, s.loops.length - MAX_LOOPS);
    return true;
  }
  addPath(s, raw, col, phaseT) {
    const tr = resampleTrack(raw);
    if (!tr) return false;
    s.paths.push(new Path(tr[0], tr[1], tr[2], col, -phaseT * PATH_V));
    if (s.paths.length > MAX_PATHS) s.paths.splice(0, s.paths.length - MAX_PATHS);
    return true;
  }
  paint(s, fr, x, y, val) {
    const r = Math.max(0, Math.floor(s.brush * this.k + .5)), ci = Math.floor(x), cj = Math.floor(y);
    for (let j = Math.max(0, cj - r); j < Math.min(this.gh, cj + r + 1); j++)
      for (let i = Math.max(0, ci - r); i < Math.min(this.gw, ci + r + 1); i++) {
        const oi = i - ci, oj = j - cj;
        if (oi * oi + oj * oj <= r * r + .5) fr[j * this.gw + i] = val;
      }
  }
  paintLine(s, ax, ay, bx, by, val) {
    const fr = s.frames[s.fsel], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / LINE_STEP));
    let last = null;
    for (let k = 1; k <= n; k++) {
      const t = k / n, x = ax + (bx - ax) * t, y = ay + (by - ay) * t, c = Math.floor(x) + ',' + Math.floor(y);
      if (c !== last) { last = c; this.paint(s, fr, x, y, val); }
    }
  }

  // ----- segments
  select(k) { if (k >= 0 && k < this.segments.length && k !== this.sel) { this.sel = k; this.changed(); } }
  addSegment() {
    const segs = this.segments;
    if (segs.length >= MAX_SEGMENTS) return 'Eight segments is the limit. Remove one first.';
    const free = this.freeTail();
    let ns, msg;
    if (free > 0) {
      ns = new Segment(segs[segs.length - 1].stop, this.nLeds, this.gw, this.gh);
      segs.push(ns); this.sel = segs.length - 1;
      msg = `Segment ${this.sel + 1} added on the ${free} free LED${free > 1 ? 's' : ''} at the end.`;
    } else {
      const i = this.sel, s = segs[i];
      if (s.count < 2) return `Segment ${i + 1} has one LED and can't be split.`;
      const mid = s.start + Math.floor(s.count / 2);
      ns = new Segment(mid, s.stop, this.gw, this.gh);
      s.stop = mid; segs.splice(i + 1, 0, ns); this.sel = i + 1;
      msg = `Segment ${i + 1} split in half. The new half is segment ${i + 2}.`;
    }
    this.mapLeds();
    let cu = 0, cv = 0;
    for (let i = ns.start; i < ns.stop; i++) { cu += this.ledUV[2 * i]; cv += this.ledUV[2 * i + 1]; }
    cu /= ns.count; cv /= ns.count;
    const col = (segs.length + 1) % PALETTE.length;
    ns.mode = 'ripples'; ns.col = col;
    ns.emitters.push({ u: cu, v: cv, col, ph: 0 });
    for (let i = 0; i < 40; i++) this.update(ns, 1 / 60);
    this.changed(ns);
    return msg;
  }
  removeSegment() {
    const segs = this.segments;
    if (segs.length <= 1) return 'One segment always remains.';
    const i = this.sel, s = segs[i];
    if (i > 0) segs[i - 1].stop = s.stop; else segs[1].start = s.start;
    segs.splice(i, 1);
    this.dropPointers(s);
    this.sel = Math.max(0, i - 1);
    this.mapLeds(); this.changed();
    return i > 0 ? `Segment ${i + 1} removed. Its LEDs joined segment ${i}.` : 'Segment 1 removed. Its LEDs joined the next segment.';
  }
  setBoundary(b, led) {
    const segs = this.segments, n = segs.length;
    if (!(b >= 1 && b <= n) || !isFinite(led)) return false;
    const left = segs[b - 1], hi = b < n ? segs[b].stop - 1 : this.nLeds;
    const v = clamp(Math.floor(led + .5), left.start + 1, hi);
    if (v === left.stop) return false;
    left.stop = v;
    if (b < n) segs[b].start = v;
    this.mapLeds(); this.changed();
    return true;
  }
  resetTrails(s) { s.field.fill(0); s.out.fill(0); for (const L of s.loops) L.last = null; for (const P of s.paths) P.last = null; this.dropPointers(s); }
  setMode(m) { const s = this.segments[this.sel]; if (!MODES.includes(m) || s.mode === m) return; s.mode = m; this.resetTrails(s); this.changed(s); }
  setToggle(name, on) {
    const s = this.segments[this.sel];
    if (s.mode === 'frames') return name[0].toUpperCase() + name.slice(1) + ' works with Loop, Path and Ripples.';
    if (s[name] === on) return null;
    s[name] = on; this.resetTrails(s); this.changed(s); return null;
  }
  setParam(key, v) {
    const s = this.segments[this.sel];
    if (key === 'speed') v = clamp(v, SPEED_MIN, SPEED_MAX);
    else if (key === 'sym' && !SYMS.includes(v)) return;
    else if (key === 'beam' && !BEAMS.includes(v)) return;
    if (s[key] === v) return;
    s[key] = v; this.changed(s);
  }
  clear() {
    const s = this.segments[this.sel];
    if (s.mode === 'loop') s.loops = []; else if (s.mode === 'path') s.paths = []; else if (s.mode === 'ripples') s.emitters = []; else s.frames[s.fsel].fill(-1);
    this.resetTrails(s); this.changed(s);
  }
  setFrame(f) { const s = this.segments[this.sel]; if (s.fsel === f && !s.fplay) return; s.fsel = f; s.fplay = false; this.changed(s); }
  setFramesPlaying(on) { const s = this.segments[this.sel]; if (s.fplay === on) return; s.fplay = on; this.changed(s); }
  setGrid(gw) {
    if (!GRID_WIDTHS.includes(gw) || gw === this.gw) return;
    const gh = gw / 2, ow = this.gw, oh = this.gh;
    for (const s of this.segments) {
      s.field = resampleBilinear(s.field, ow, oh, gw, gh); s.out = resampleBilinear(s.out, ow, oh, gw, gh);
      s.frames = s.frames.map(f => resampleNearest(f, ow, oh, gw, gh)); s.stale = true;
    }
    this.gw = gw; this.gh = gh;
    this.sampler = new Sampler(this.ledUV, gw, gh); this.geom++;
    this.changed();
  }
  setShape(name) { if (!SHAPES.includes(name) || name === this.shape) return; this.shape = name; this.buildLeds(); this.changed(); }
  setMix(effectName, level, blendName) {
    if (effectName != null && EFFECTS.includes(effectName)) this.mix.effect = effectName;
    if (level != null && isFinite(level)) this.mix.level = clamp(level, 0, LEVEL_MAX);
    if (blendName != null && BLENDS.includes(blendName)) this.mix.blend = blendName;
    this.changed();
  }
}

window.DL = { Engine, PALETTE, PALETTE_NAMES, GRID_SIZES, LEVEL_MAX, EFFECTS, BLENDS, SHAPES, SHAPE_LABELS, MAX_SEGMENTS, N_FRAMES };
})();
