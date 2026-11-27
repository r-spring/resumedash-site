/* Studio: a browser port of programs/studio (the timeline LED desk). The show model (show.py),
   playback with per-lane crossfades (engine.py), the WLED-style segment maps and effect params
   (mapping.py), the ten effects (effects/), master brightness (frame.py) and the desk itself
   (ui.py, timeline.py, library.py, prompt.py and the shared touch keyboard). */
'use strict';
(function () {
const W = 1920, H = 720, N = 565;
const TAU = Math.PI * 2;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const pmod = (a, m) => ((a % m) + m) % m;
const lerp = (a, b, t) => a + (b - a) * t;

// ------------------------------------------------------------------ mapping.py
const EFFECTS = [['solid', 'Solid'], ['gradient', 'Gradient'], ['rainbow', 'Rainbow'], ['linear_wave', 'Wave'], ['radial_wave', 'Pulse'],
  ['chase', 'Chase'], ['sparkle', 'Twinkle'], ['meteor', 'Comet'], ['fire', 'Fire'], ['plasma', 'Plasma']];
const EFFECT_IDS = EFFECTS.map(e => e[0]);
const PALETTES = [
  ['colors', 'Slots', null],
  ['rainbow', 'Rainbow', ['#ff0000', '#ff8800', '#ffff00', '#00cc44', '#0088ff', '#8800ff']],
  ['party', 'Party', ['#ff0066', '#ff8800', '#ffe600', '#00e5a8', '#2266ff', '#c000ff']],
  ['ocean', 'Ocean', ['#001f3f', '#0072b2', '#3ad6e8', '#a5f3e0']],
  ['forest', 'Forest', ['#04140a', '#1d4d1d', '#7ab85e', '#d4e88a']],
  ['heat', 'Heat', ['#1a0000', '#7a0000', '#e63600', '#ffae42']],
  ['aurora', 'Aurora', ['#0a0033', '#1e8a4d', '#4cc9f0', '#b14aed']],
  ['lava', 'Lava', ['#140000', '#8a2200', '#ff4a18', '#ffd0a0']],
  ['ice', 'Ice', ['#041018', '#1a6a8a', '#b8e4f0', '#ffffff']],
  ['magenta', 'Magenta', ['#1a0018', '#a01860', '#ff4ac8', '#ffd0f0']],
  ['sunset', 'Sunset', ['#1a0033', '#ff4d2e', '#ffb347', '#ffe27a']],
  ['cloud', 'Cloud', ['#0c1220', '#6a7894', '#c9d4e4', '#fff8ee']],
];
const PALETTE_STOPS = {}; for (const [id, , s] of PALETTES) if (s) PALETTE_STOPS[id] = s;

function hexToRgb8(v) {
  let s = String(v).replace(/^#/, '');
  if (s.length === 3) s = s.split('').map(c => c + c).join('');
  if (s.length < 6) return [255, 85, 0];
  const r = parseInt(s.slice(0, 2), 16), g = parseInt(s.slice(2, 4), 16), b = parseInt(s.slice(4, 6), 16);
  return [r, g, b].some(isNaN) ? [255, 85, 0] : [r, g, b];
}
const rgb8ToHex = c => '#' + c.map(x => clamp(Math.round(x), 0, 255).toString(16).padStart(2, '0')).join('');
const hex01 = h => hexToRgb8(h).map(x => x / 255);
function rgbToHsv(r, g, b) {
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), v = mx;
  if (mn === mx) return [0, 0, v];
  const s = (mx - mn) / mx, rc = (mx - r) / (mx - mn), gc = (mx - g) / (mx - mn), bc = (mx - b) / (mx - mn);
  let h = r === mx ? bc - gc : g === mx ? 2 + rc - bc : 4 + gc - rc;
  return [pmod(h / 6, 1), s, v];
}
function hsvToRgb(h, s, v) {
  h = pmod(h, 1); let i = Math.floor(h * 6); const f = h * 6 - i; i %= 6;
  const p = v * (1 - s), q = v * (1 - s * f), t = v * (1 - s * (1 - f));
  return [[v, t, p], [q, v, p], [p, v, t], [p, q, v], [t, p, v], [v, p, q]][i];
}
const rgb8ToHsv = c => rgbToHsv(c[0] / 255, c[1] / 255, c[2] / 255);
const hsvToHex = (h, s, v) => rgb8ToHex(hsvToRgb(pmod(h, 1), clamp(s, 0, 1), clamp(v, 0, 1)).map(x => x * 255));
function kelvinToRgb(k) {
  const t = clamp(k, 1000, 40000) / 100;
  let r, g, b;
  if (t <= 66) { r = 255; g = 99.4708025861 * Math.log(t) - 161.1195681661; }
  else { r = 329.698727446 * Math.pow(t - 60, -0.1332047592); g = 288.1221695283 * Math.pow(t - 60, -0.0755148492); }
  if (t >= 66) b = 255; else if (t <= 19) b = 0; else b = 138.5177312231 * Math.log(t - 10) - 305.0447927307;
  return [r, g, b].map(c => clamp(Math.round(c), 0, 255));
}
function effectParams(name, speed, intensity, colors, stops, palette) {
  const sx = clamp(speed / 255, 0, 1), ix = clamp(intensity / 255, 0, 1), c0 = colors[0] || '#ff8800';
  switch (name) {
    case 'solid': return { color: c0, hue_drift: lerp(0, .12, sx), brightness: .2 + .8 * ix };
    case 'gradient': {
      let cols = stops && stops.length ? stops.slice() : colors.slice();
      if (cols.length < 2) cols = cols.length ? [cols[0], cols[0]] : ['#ffffff', '#000000'];
      const last = Math.max(1, cols.length - 1);
      return { stops: cols.map((c, i) => ({ pos: i / last, color: c })), speed: lerp(-.55, .55, sx), brightness: 1 };
    }
    case 'rainbow': return { wavelength: lerp(2.4, .35, ix), speed: lerp(-.7, .7, sx), saturation: 1, brightness: 1 };
    case 'chase': return { color: c0, width: lerp(.04, .5, ix), speed: lerp(-1.3, 1.3, sx), brightness: 1, wrap: true };
    case 'sparkle': return { color: c0, density: lerp(.004, .35, sx), decay: lerp(9, 1.1, ix), brightness: 1, color_jitter: (palette !== 'colors' && palette !== '') ? .35 : 0 };
    case 'meteor': return { color: c0, speed: lerp(-1.6, 1.6, sx), trail: lerp(.05, .85, ix), brightness: 1 };
    case 'fire': return { speed: lerp(.25, 3.6, sx), intensity: lerp(.35, 2.2, ix), brightness: 1 };
    case 'linear_wave': return { origin_x: .5, origin_y: .5, angle_deg: 0, wavelength: lerp(.9, .1, ix), speed: lerp(-1.4, 1.4, sx), saturation: 1, brightness: 1 };
    case 'radial_wave': return { origin_x: .5, origin_y: .5, freq: lerp(1, 14, ix), speed: lerp(-1.4, 1.4, sx), saturation: 1, brightness: 1 };
    case 'plasma': {
      const low = palette.toLowerCase();
      const choice = ['ocean', 'ice', 'cloud'].includes(low) ? 'ocean' : ['rainbow', 'aurora'].includes(low) ? 'rainbow' : ['party', 'magenta'].includes(low) ? 'neon' : 'warm';
      return { scale: lerp(1.2, 8, ix), speed: lerp(-1, 1, sx), palette: choice, brightness: 1 };
    }
  }
  return { color: c0, brightness: 1 };
}
function segmentMap(start, stop, grouping, spacing, reverse, mirror, offset, n) {
  start = clamp(start | 0, 0, n); stop = clamp(stop | 0, 0, n);
  if (stop < start) [start, stop] = [stop, start];
  const length = stop - start;
  if (length <= 0) return { phys: [], virt: [], vlen: 1, start, stop };
  grouping = Math.max(1, grouping | 0); spacing = Math.max(0, spacing | 0);
  const span = mirror ? Math.floor((length + 1) / 2) : length;
  const spanToV = new Int32Array(span).fill(-1);
  let i = 0, v = 0;
  while (i < span) {
    for (let g = 0; g < grouping && i < span; g++) spanToV[i++] = v;
    v++;
    for (let s = 0; s < spacing && i < span; s++) i++;
  }
  const vlen = Math.max(1, v), off = pmod(offset | 0, length), phys = [], virt = [];
  for (let p = 0; p < length; p++) {
    let src = mirror ? (p < span ? p : length - 1 - p) : p;
    src = clamp(src, 0, span - 1);
    let vi = spanToV[src];
    if (vi < 0) continue;
    if (reverse) vi = vlen - 1 - vi;
    phys.push(start + (p + off) % length); virt.push(vi);
  }
  return { phys, virt, vlen, start, stop };
}
function stopsFor(block) {
  if (PALETTE_STOPS[block.palette]) return PALETTE_STOPS[block.palette].slice();
  const cols = (block.colors || ['#ff8800', '#000000', '#ffffff']).slice();
  while (cols.length < 3) cols.push(cols[cols.length - 1]);
  return cols.slice(0, 3);
}

// ------------------------------------------------------------------ effects/
function b64u16(s) { const bin = atob(s), out = new Float32Array(bin.length / 2); for (let i = 0; i < out.length; i++) out[i] = (bin.charCodeAt(2 * i) | (bin.charCodeAt(2 * i + 1) << 8)) / 65535; return out; }
const FIRE_GRID = b64u16(window.STUDIO_NOISE.fire), PLASMA_GRID = b64u16(window.STUDIO_NOISE.plasma);
function interpLut(stops) {        // stops: [[pos, [r,g,b]], ...] -> 256 x 3
  const lut = new Float32Array(768);
  for (let i = 0; i < 256; i++) {
    const u = i / 255;
    let k = 0; while (k < stops.length - 2 && u > stops[k + 1][0]) k++;
    const [p0, c0] = stops[k], [p1, c1] = stops[Math.min(k + 1, stops.length - 1)];
    const f = u <= p0 ? 0 : u >= p1 ? 1 : (u - p0) / (p1 - p0);
    for (let c = 0; c < 3; c++) lut[3 * i + c] = c0[c] + (c1[c] - c0[c]) * f;
  }
  return lut;
}
const FIRE_LUT = interpLut([[0, [0, 0, 0]], [.2, [.65, 0, 0]], [.55, [1, .4, 0]], [.85, [1, .95, .2]], [1, [1, 1, .9]]]);
const PLASMA_LUTS = {
  warm: interpLut([[0, [.05, 0, .2]], [.5, [1, .4, .05]], [1, [1, .95, .7]]]),
  ocean: interpLut([[0, [0, .05, .2]], [.5, [0, .55, .85]], [1, [.85, 1, 1]]]),
  neon: interpLut([[0, [.1, 0, .3]], [.4, [.9, 0, .6]], [.7, [.2, .9, 1]], [1, [1, 1, .5]]]),
};
class Effect {
  constructor(name, n) { this.name = name; this.n = n; this.out = new Float32Array(n * 4); this.u = new Float32Array(n); for (let i = 0; i < n; i++) this.u[i] = n > 1 ? i / (n - 1) : 0; this.bri = new Float32Array(n); this.hue = new Float32Array(n); this.lastT = null; }
  set(i, r, g, b, a = 1) { const o = 4 * i; this.out[o] = r; this.out[o + 1] = g; this.out[o + 2] = b; this.out[o + 3] = a; }
  compute(t, p) {
    const n = this.n, u = this.u;
    switch (this.name) {
      case 'solid': {
        const base = hex01(p.color), drift = p.hue_drift, br = p.brightness;
        let c = base;
        if (drift > 0) { const [h, s, v] = rgbToHsv(...base); c = hsvToRgb(pmod(h + drift * t, 1), s, v); }
        for (let i = 0; i < n; i++) this.set(i, c[0] * br, c[1] * br, c[2] * br);
        break;
      }
      case 'gradient': {
        const st = p.stops.slice().sort((a, b) => a.pos - b.pos), pos = st.map(s => s.pos), cols = st.map(s => hex01(s.color));
        for (let i = 0; i < n; i++) {
          const x = p.speed === 0 ? u[i] : pmod(u[i] + p.speed * t, 1);
          let k = 0; while (k < pos.length - 2 && x > pos[k + 1]) k++;
          const f = x <= pos[k] ? 0 : x >= pos[k + 1] ? 1 : (x - pos[k]) / (pos[k + 1] - pos[k]);
          const a = cols[k], b = cols[k + 1];
          this.set(i, a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f);
        }
        break;
      }
      case 'rainbow':
        for (let i = 0; i < n; i++) { const c = hsvToRgb(pmod(u[i] * p.wavelength + p.speed * t, 1), p.saturation, p.brightness); this.set(i, c[0], c[1], c[2]); }
        break;
      case 'chase': {
        const c = hex01(p.color), center = pmod(p.speed * t, 1);
        for (let i = 0; i < n; i++) {
          let d = u[i] - center; if (p.wrap) d = pmod(d + .5, 1) - .5;
          const m = clamp(1 - (Math.abs(d) - p.width * .5) / .02, 0, 1);
          this.set(i, c[0] * m, c[1] * m, c[2] * m, m);
        }
        break;
      }
      case 'sparkle': {
        const c = hex01(p.color), gap = this.lastT == null ? 1 / 60 : Math.max(0, t - this.lastT);
        this.lastT = t;
        const dt = Math.min(gap, .1), k = Math.exp(-p.decay * gap), prob = Math.min(1, p.density * dt * 60), jit = p.color_jitter;
        for (let i = 0; i < n; i++) {
          this.bri[i] *= k;
          if (Math.random() < prob) { this.bri[i] = 1; if (jit > 0) this.hue[i] = Math.random() * jit; }
          let rgb = c;
          if (jit > 0) { const j = hsvToRgb(this.hue[i], 1, 1), bl = this.hue[i]; rgb = [c[0] * (1 - bl) + j[0] * bl, c[1] * (1 - bl) + j[1] * bl, c[2] * (1 - bl) + j[2] * bl]; }
          const b = this.bri[i] * p.brightness;
          this.set(i, rgb[0] * b, rgb[1] * b, rgb[2] * b, this.bri[i]);
        }
        break;
      }
      case 'meteor': {
        const c = hex01(p.color), head = pmod(p.speed * t, 1);
        for (let i = 0; i < n; i++) {
          const diff = pmod(p.speed >= 0 ? head - u[i] : u[i] - pmod(-head, 1), 1);
          const v = Math.exp(-diff / Math.max(p.trail, 1e-3));
          this.set(i, c[0] * v, c[1] * v, c[2] * v, v);
        }
        break;
      }
      case 'fire': {
        const Hh = 256, Wg = 64, tp = pmod(p.speed * t, Hh), lo = Math.floor(tp) % Hh, hi = (lo + 1) % Hh, fr = tp - Math.floor(tp);
        for (let i = 0; i < n; i++) {
          const cp = u[i] * Wg, cl = pmod(Math.floor(cp), Wg), ch = (cl + 1) % Wg, cf = cp - Math.floor(cp);
          const a = FIRE_GRID[lo * Wg + cl] * (1 - fr) + FIRE_GRID[hi * Wg + cl] * fr, b = FIRE_GRID[lo * Wg + ch] * (1 - fr) + FIRE_GRID[hi * Wg + ch] * fr;
          const v = clamp((a * (1 - cf) + b * cf) * p.intensity * (.35 + .65 * u[i]), 0, 1);
          const idx = clamp(Math.floor(v * 255), 0, 255);
          this.set(i, FIRE_LUT[3 * idx] * p.brightness, FIRE_LUT[3 * idx + 1] * p.brightness, FIRE_LUT[3 * idx + 2] * p.brightness, v);
        }
        break;
      }
      case 'linear_wave': {
        const wl = Math.max(p.wavelength, 1e-3);
        for (let i = 0; i < n; i++) {
          const ph = (u[i] - p.origin_x) / wl - p.speed * t, c = hsvToRgb(pmod(ph, 1), p.saturation, p.brightness), m = .5 + .5 * Math.cos(TAU * ph);
          this.set(i, c[0] * m, c[1] * m, c[2] * m, m);
        }
        break;
      }
      case 'radial_wave':
        for (let i = 0; i < n; i++) {
          const ph = Math.abs(u[i] - p.origin_x) * p.freq - p.speed * t, c = hsvToRgb(pmod(ph, 1), p.saturation, p.brightness), m = .5 + .5 * Math.cos(TAU * ph);
          this.set(i, c[0] * m, c[1] * m, c[2] * m, m);
        }
        break;
      case 'plasma': {
        const G = 256, lut = PLASMA_LUTS[p.palette] || PLASMA_LUTS.warm;
        for (let i = 0; i < n; i++) {
          const gx = u[i] * p.scale * (G / Math.max(p.scale, 1)), gy = .5 * p.scale * (G / Math.max(p.scale, 1));
          const fx = pmod(gx + p.speed * t * G * .05, G), fy = pmod(gy + p.speed * t * G * .03, G);
          const x0 = Math.floor(fx) % G, y0 = Math.floor(fy) % G, x1 = (x0 + 1) % G, y1 = (y0 + 1) % G, ax = fx - Math.floor(fx), ay = fy - Math.floor(fy);
          const v = PLASMA_GRID[y0 * G + x0] * (1 - ax) * (1 - ay) + PLASMA_GRID[y0 * G + x1] * ax * (1 - ay) + PLASMA_GRID[y1 * G + x0] * (1 - ax) * ay + PLASMA_GRID[y1 * G + x1] * ax * ay;
          let c;
          if (p.palette === 'rainbow') c = hsvToRgb(v, 1, 1);
          else { const k = clamp(Math.floor(v * 255), 0, 255); c = [lut[3 * k], lut[3 * k + 1], lut[3 * k + 2]]; }
          this.set(i, c[0] * p.brightness, c[1] * p.brightness, c[2] * p.brightness);
        }
        break;
      }
    }
    return this.out;
  }
}

// ------------------------------------------------------------------ show.py
const MAX_LANES = 6, MAX_BLOCKS = 64, MAX_SHOWS = 24, ALL_LANE = 0, MIN_LEN = 5, MAX_LEN = 600, LEN_STEP = 5, SNAP = .5, MIN_DUR = 1, NEW_DUR = 10, DEFAULT_FADE = .5, MAX_FADE = 5, DEFAULT_LEN = 40;
const DEFAULT_COLORS = ['#ff7a18', '#120c08', '#fff4e0'];
const snap = t => Math.round(t / SNAP) * SNAP;
const nextId = (used, high = 0) => { let i = Math.max(1, high + 1); while (used.has(i)) i++; return i; };
const defaultLane = (n, id, over = {}) => Object.assign({ id, name: 'Main', start: 0, stop: n, offset: 0, grouping: 1, spacing: 0, reverse: false, mirror: false, bri: 255, on: true }, over);
const defaultBlock = (id, lane, t0, dur, over = {}) => Object.assign({ id, lane, t0, dur, fade_s: DEFAULT_FADE, effect: 'solid', speed: 128, intensity: 128, palette: 'colors', colors: DEFAULT_COLORS.slice() }, over);
const S = {
  sort(show) { show.blocks.sort((a, b) => a.lane - b.lane || a.t0 - b.t0); },
  laneBlocks: (show, lid) => show.blocks.filter(b => b.lane === lid).sort((a, b) => a.t0 - b.t0),
  byId: (show, id) => show.blocks.find(b => b.id === id) || null,
  freeSpan(show, lid, t, ignore) {
    let lo = 0, hi = show.length_s;
    for (const b of show.blocks) {
      if (b.lane !== lid || b.id === ignore) continue;
      const end = b.t0 + b.dur;
      if (b.t0 <= t && t < end) return [t, t];
      if (end <= t) lo = Math.max(lo, end); else hi = Math.min(hi, b.t0);
    }
    return [lo, hi];
  },
  addBlock(show, lid, t, effect, high) {
    if (show.blocks.length >= MAX_BLOCKS) return null;
    if (lid !== ALL_LANE && !show.lanes.some(l => l.id === lid)) return null;
    t = clamp(snap(t), 0, show.length_s);
    const [lo, hi] = S.freeSpan(show, lid, t);
    if (hi - lo < MIN_DUR) return null;
    const t0 = Math.max(lo, Math.min(t, hi - MIN_DUR));
    const b = defaultBlock(nextId(new Set(show.blocks.map(b => b.id)), high), lid, t0, Math.min(NEW_DUR, hi - t0), { effect: EFFECT_IDS.includes(effect) ? effect : 'solid' });
    show.blocks.push(b); S.sort(show); return b;
  },
  moveBlock(show, id, t0) { const b = S.byId(show, id); if (!b) return; const [lo, hi] = S.freeSpan(show, b.lane, b.t0, id); b.t0 = clamp(snap(t0), lo, hi - b.dur); S.sort(show); },
  resizeBlock(show, id, dur) { const b = S.byId(show, id); if (!b) return; const [, hi] = S.freeSpan(show, b.lane, b.t0, id); b.dur = clamp(snap(dur), MIN_DUR, hi - b.t0); },
  deleteBlock(show, id) { show.blocks = show.blocks.filter(b => b.id !== id); },
  duplicateBlock(show, id, high) {
    const src = S.byId(show, id);
    if (!src || show.blocks.length >= MAX_BLOCKS) return null;
    const starts = [src.t0 + src.dur, 0].concat(S.laneBlocks(show, src.lane).map(b => b.t0 + b.dur));
    for (const t of starts) {
      if (t >= show.length_s) continue;
      const [lo, hi] = S.freeSpan(show, src.lane, t);
      if (hi - Math.max(lo, t) < MIN_DUR) continue;
      const b = JSON.parse(JSON.stringify(src));
      Object.assign(b, { id: nextId(new Set(show.blocks.map(x => x.id)), high), t0: Math.max(lo, t), dur: Math.min(src.dur, hi - Math.max(lo, t)) });
      show.blocks.push(b); S.sort(show); return b;
    }
    return null;
  },
  setLength(show, len) { len = clamp(snap(len), MIN_LEN, MAX_LEN); if (show.blocks.some(b => b.t0 + b.dur > len)) return false; show.length_s = len; return true; },
  addLane(show, n, splitId, high) {
    const lanes = show.lanes;
    if (lanes.length >= MAX_LANES) return null;
    const cov = new Uint8Array(n);
    for (const l of lanes) for (let i = l.start; i < Math.min(n, l.stop); i++) cov[i] = 1;
    let best = [0, 0], i = 0;
    while (i < n) { if (cov[i]) { i++; continue; } let j = i; while (j < n && !cov[j]) j++; if (j - i > best[1] - best[0]) best = [i, j]; i = j; }
    let start, stop;
    if (best[1] > best[0]) [start, stop] = best;
    else {
      const src = lanes.find(l => l.id === splitId) || lanes[lanes.length - 1], mid = Math.floor((src.start + src.stop) / 2);
      if (mid <= src.start || mid >= src.stop) return null;
      start = mid; stop = src.stop; src.stop = mid;
    }
    const lane = defaultLane(n, nextId(new Set(lanes.map(l => l.id)), high), { name: `Lane ${lanes.length + 1}`, start, stop });
    lanes.push(lane); return lane;
  },
  deleteLane(show, id) {
    if (show.lanes.length <= 1 || !show.lanes.some(l => l.id === id)) return -1;
    const gone = show.blocks.filter(b => b.lane === id).length;
    show.lanes = show.lanes.filter(l => l.id !== id); show.blocks = show.blocks.filter(b => b.lane !== id);
    return gone;
  },
};
function factoryShows(n) {
  const third = Math.max(1, Math.floor(n / 3)), half = Math.max(1, Math.floor(n / 2)), warm = ['#ff9320', '#1a1008', '#fff1d6'];
  const blk = (id, lane, t0, dur, effect, over = {}) => defaultBlock(id, lane, t0, dur, Object.assign({ effect }, over));
  const mk = (id, o) => Object.assign({ id, name: 'Show', length_s: DEFAULT_LEN, all_lane: false, lanes: [defaultLane(n, 1)], blocks: [] }, o);
  return [
    mk('warm-lamp', { name: 'Warm lamp', all_lane: true, blocks: [blk(1, ALL_LANE, 0, 40, 'solid', { speed: 0, intensity: 255, colors: warm })] }),
    mk('three-zones', { name: 'Three zones', lanes: [defaultLane(n, 1, { name: 'Left', start: 0, stop: third }), defaultLane(n, 2, { name: 'Middle', start: third, stop: 2 * third }), defaultLane(n, 3, { name: 'Right', start: 2 * third, stop: n })], blocks: [
      blk(1, 1, 0, 20, 'fire', { speed: 150, intensity: 170 }), blk(2, 1, 20, 20, 'gradient', { speed: 148, palette: 'ocean', fade_s: 2 }),
      blk(3, 2, 0, 40, 'rainbow', { speed: 150, intensity: 90, palette: 'rainbow' }),
      blk(4, 3, 0, 25, 'chase', { speed: 160, intensity: 180, colors: ['#408cff', '#000000', '#ff3388'] }),
      blk(5, 3, 25, 15, 'sparkle', { speed: 80, intensity: 160, colors: ['#fff6e4', '#000000', '#88ccff'], fade_s: 2 })] }),
    mk('ocean-drift', { name: 'Ocean drift', all_lane: true, blocks: [blk(1, 1, 0, 40, 'gradient', { speed: 148, palette: 'ocean' }),
      blk(2, ALL_LANE, 20, 10, 'sparkle', { speed: 80, intensity: 160, colors: ['#fff6e4', '#000000', '#88ccff'], fade_s: 2 })] }),
    mk('ember-to-twinkle', { name: 'Ember to twinkle', lanes: [defaultLane(n, 1, { name: 'Coals', start: 0, stop: half }), defaultLane(n, 2, { name: 'Embers', start: half, stop: n })], blocks: [
      blk(1, 1, 0, 20, 'fire', { speed: 140, intensity: 160, fade_s: 2 }), blk(2, 1, 20, 20, 'sparkle', { speed: 80, intensity: 160, colors: warm, fade_s: 2 }),
      blk(3, 2, 0, 20, 'fire', { speed: 150, intensity: 170, fade_s: 2 }), blk(4, 2, 20, 20, 'sparkle', { speed: 90, intensity: 150, colors: warm, fade_s: 2 })] }),
  ].map(s => { S.sort(s); return s; });
}

// ------------------------------------------------------------------ engine.py
const MAX_STEP_S = .5;
class ShowEngine {
  constructor(n) { this.n = n; this.out = new Float32Array(n * 3); this.show = null; this.playing = false; this._pos = 0; this.origin = 0; this.now = 0; this.cut = true; this.dirty = true; this.rows = []; this.geo = new Map(); this.fx = new Map(); this.state = new Map(); }
  load(show) { this.show = show; this._pos = 0; this.origin = this.now; this.state.clear(); this.fx.clear(); this.geo.clear(); this.cut = true; this.dirty = true; }
  touch() { this.dirty = true; }
  play() { this.playing = true; this.origin = this.now - this._pos; }
  stop() { this.playing = false; }
  seek(p) { const len = this.show ? this.show.length_s : 1; this._pos = clamp(p, 0, len - 1e-3); this.origin = this.now - this._pos; this.cut = true; }
  pos() { return this._pos; }
  laneRow(lane) {
    const key = [lane.start, lane.stop, lane.grouping, lane.spacing, lane.reverse, lane.mirror, lane.offset].join(',');
    let g = this.geo.get(lane.id);
    const rebuilt = !g || g.key !== key;
    if (rebuilt) {
      const m = segmentMap(lane.start, lane.stop, lane.grouping, lane.spacing, lane.reverse, lane.mirror, lane.offset, this.n);
      const span = Math.max(0, m.stop - m.start);
      g = { key, id: lane.id, phys: m.phys, virt: m.virt, vlen: Math.max(1, m.vlen), a: m.start, b: m.stop, from: new Float32Array(span * 3), active: null };
      this.geo.set(lane.id, g);
    }
    g.bri = clamp(lane.bri / 255, 0, 1);
    g.blocks = this.show.blocks.filter(b => b.lane === lane.id);
    for (const b of g.blocks) this.blockFx(b, g.vlen);
    if (!this.state.has(lane.id)) this.state.set(lane.id, [null, 0, 0, 0]);
    if (rebuilt) this.state.get(lane.id)[1] = 0;
    return g;
  }
  blockFx(b, vlen) {
    const key = b.effect + ':' + vlen, pkey = [b.effect, b.speed, b.intensity, b.palette, b.colors.join()].join('|');
    let rt = this.fx.get(b.id);
    if (!rt || rt.key !== key) { rt = { key, pkey: null, effect: new Effect(EFFECT_IDS.includes(b.effect) ? b.effect : 'solid', vlen), params: {} }; this.fx.set(b.id, rt); }
    if (rt.pkey !== pkey) { rt.params = effectParams(b.effect, b.speed, b.intensity, b.colors, stopsFor(b), b.palette); rt.pkey = pkey; }
  }
  refresh() {
    const show = this.show, rows = show.lanes.filter(l => l.on).map(l => this.laneRow(l));
    if (show.all_lane) rows.push(this.laneRow({ id: ALL_LANE, start: 0, stop: this.n, grouping: 1, spacing: 0, reverse: false, mirror: false, offset: 0, bri: 255 }));
    this.rows = rows;
    const live = new Set(show.blocks.map(b => b.id));
    for (const id of [...this.fx.keys()]) if (!live.has(id)) this.fx.delete(id);
    const ids = new Set(rows.map(r => r.id));
    for (const id of [...this.geo.keys()]) if (!ids.has(id)) { this.geo.delete(id); this.state.delete(id); }
    this._pos = Math.min(this._pos, show.length_s - 1e-3);
    this.dirty = false;
  }
  compute(now, dt) {
    dt = Math.max(0, dt); if (dt > MAX_STEP_S) dt = 0;
    this.now = now;
    const out = this.out;
    if (!this.show) { out.fill(0); return out; }
    if (this.dirty) this.refresh();
    if (this.playing) this._pos = pmod(now - this.origin, this.show.length_s);
    const pos = this._pos;
    for (const row of this.rows) {
      const block = row.blocks.find(c => c.t0 <= pos && pos < c.t0 + c.dur) || null;
      row.active = block;
      const st = this.state.get(row.id), bid = block ? block.id : null;
      if (bid !== st[0]) {
        const fade = block ? Math.min(block.fade_s, block.dur) : st[3];
        if (fade > 0 && !this.cut) { row.from.set(out.subarray(row.a * 3, row.b * 3)); st[1] = st[2] = fade; } else st[1] = 0;
        st[0] = bid; st[3] = block ? Math.min(block.fade_s, block.dur) : 0;
      }
    }
    this.cut = false;
    out.fill(0);
    for (const row of this.rows) {
      const a = row.a, b = row.b, block = row.active;
      if (block) {
        const rt = this.fx.get(block.id), rgba = rt.effect.compute(now, rt.params);
        out.fill(0, a * 3, b * 3);
        for (let k = 0; k < row.phys.length; k++) { const p = row.phys[k], v = row.virt[k]; for (let c = 0; c < 3; c++) out[3 * p + c] = rgba[4 * v + c] * row.bri; }
      }
      const st = this.state.get(row.id);
      if (st[1] > 0 && b > a) {
        const k = st[1] / st[2];
        for (let i = a * 3, j = 0; i < b * 3; i++, j++) out[i] = out[i] * (1 - k) + row.from[j] * k;
        st[1] = Math.max(0, st[1] - dt);
      }
    }
    for (let i = 0; i < out.length; i++) out[i] = clamp(out[i], 0, 1);
    return out;
  }
}

// ------------------------------------------------------------------ the desk (ui.py)
const BG = [14, 15, 20], PANEL = [26, 28, 36], PANEL_2 = [34, 38, 50], LINE = [62, 68, 84], TEXT = [234, 236, 242], DIM = [148, 152, 168];
const ACCENT = [64, 140, 255], OK = [52, 208, 138], DANGER = [226, 72, 86], AMBER = [255, 178, 72], BLACK = [8, 8, 12];
const PAGES = ['show', 'segments', 'shows'], PAGE_LABEL = { show: 'SHOW', segments: 'SEGMENTS', shows: 'SHOWS' };
const CONFIRM_S = 3, SLOT_LABEL = ['FX', 'BG', 'CS'];
const MARGIN = 12, HEADER_Y = 24, HEADER_H = 64, SWITCH_W = 232, TOP_BTN_W = 120, CORNER_PX = 220, LEFT = CORNER_PX + 16, RAIL_TOP = CORNER_PX + 12;
const DRAWER_FRAC = .4, ED_TAB_H = 44, ED_ROW_H = 44;
const TL = { PAD: 10, TRANSPORT_H: 56, RULER_H: 28, ROW_H: 56, ROW_GAP: 6, HEAD_W: 160, HANDLE_W: 40, MIN_HANDLE_BLOCK_W: 24, TAP_SLOP: 12 };
const TOAST_S = 2.5;

const rgb = c => `rgb(${c[0]},${c[1]},${c[2]})`;
const R = (x, y, w, h) => ({ x, y, w, h, get right() { return this.x + this.w; }, get bottom() { return this.y + this.h; }, get cx() { return this.x + this.w / 2; }, get cy() { return this.y + this.h / 2; } });
const inR = (r, p) => p[0] >= r.x && p[0] < r.x + r.w && p[1] >= r.y && p[1] < r.y + r.h;
function rr(ctx, r, rad) { const { x, y, w, h } = r; rad = Math.min(rad, w / 2, h / 2); ctx.beginPath(); ctx.moveTo(x + rad, y); ctx.arcTo(x + w, y, x + w, y + h, rad); ctx.arcTo(x + w, y + h, x, y + h, rad); ctx.arcTo(x, y + h, x, y, rad); ctx.arcTo(x, y, x + w, y, rad); ctx.closePath(); }
function box(ctx, r, c, rad = 8) { ctx.fillStyle = rgb(c); rr(ctx, r, rad); ctx.fill(); }
function frame(ctx, r, c, rad = 8, lw = 1) { ctx.strokeStyle = rgb(c); ctx.lineWidth = lw; rr(ctx, R(r.x + lw / 2, r.y + lw / 2, r.w - lw, r.h - lw), rad); ctx.stroke(); }
const fnt = (size, bold = true) => `${size}px "${bold ? 'SpaceMono-Bold' : 'SpaceMono-Regular'}", monospace`;
function txt(ctx, s, size, c, x, y, align = 'left', bold = true) { ctx.font = fnt(size, bold); ctx.fillStyle = rgb(c); ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillText(s, x, y + size * .06); }
function tw(ctx, s, size, bold = true) { ctx.font = fnt(size, bold); return ctx.measureText(s).width; }
function clipTo(ctx, r, fn) { ctx.save(); ctx.beginPath(); ctx.rect(r.x, r.y, r.w, r.h); ctx.clip(); fn(); ctx.restore(); }

class Keyboard {
  constructor(rect, initial, maxLen) { this.rect = rect; this.text = String(initial).slice(0, maxLen); this.maxLen = maxLen; this.shift = false; this.symbols = false; this.down = null; this.layout(); }
  layout() {
    const GAP = 8, { w, h } = this.rect, rowH = Math.floor((h - 6 * GAP) / 5), kw = l => Math.max(96, tw(this.ctx || document.createElement('canvas').getContext('2d'), l, 30) + 16);
    this.keys = [];
    const cancelW = kw('cancel');
    this.keys.push(['cancel', R(this.rect.x + w - GAP - cancelW, this.rect.y + GAP, cancelW, rowH)]);
    this.field = R(this.rect.x + GAP, this.rect.y + GAP, w - GAP - cancelW - 2 * GAP, rowH);
    let rows = this.symbols ? ['1234567890'.split(''), '!@#$%^&*()-_=+<>'.split(''), '[]{};:\'",./?\\|~`'.split(''), ['ABC', 'space', 'backspace', 'done']]
      : ['qwertyuiop'.split(''), 'asdfghjkl'.split(''), ['shift', ...'zxcvbnm'], ['123', 'space', 'backspace', 'done']];
    if (this.shift && !this.symbols) rows = rows.map(r => r.map(c => (c.length === 1 ? c.toUpperCase() : c)));
    rows.forEach((row, ri) => {
      const sizes = row.map(kw), spare = w - GAP * (row.length + 1) - sizes.reduce((a, b) => a + b, 0);
      let x = GAP;
      row.forEach((l, i) => { const k = sizes[i] + Math.floor(spare / row.length) + (i < spare % row.length ? 1 : 0); this.keys.push([l, R(this.rect.x + x, this.rect.y + GAP + (ri + 1) * (rowH + GAP), k, rowH)]); x += k + GAP; });
    });
  }
  keyAt(p) { const k = this.keys.find(([, r]) => inR(r, p)); return k ? k[0] : null; }
  press(p) { this.down = this.keyAt(p); }
  release(p) {
    const k = this.keyAt(p), d = this.down; this.down = null;
    if (!k || k !== d) return null;
    if (k === 'done') return ['done', this.text];
    if (k === 'cancel') return ['cancel', null];
    if (k === 'shift') this.shift = !this.shift;
    else if (k === '123' || k === 'ABC') { this.symbols = k === '123'; this.shift = false; }
    else if (k === 'backspace') this.text = this.text.slice(0, -1);
    else if (this.text.length < this.maxLen) { this.text += k === 'space' ? ' ' : k; this.shift = false; }
    this.layout(); return null;
  }
  draw(ctx) {
    const FILL = [18, 22, 30], EDGE = [120, 150, 190], KT = [220, 232, 245];
    ctx.fillStyle = rgb(FILL); ctx.fillRect(this.rect.x, this.rect.y, this.rect.w, this.rect.h);
    frame(ctx, this.field, EDGE, 8, 2);
    clipTo(ctx, R(this.field.x + 8, this.field.y + 4, this.field.w - 16, this.field.h - 8), () => {
      const w = tw(ctx, this.text, 30); txt(ctx, this.text, 30, KT, Math.min(this.field.x + 8, this.field.right - 8 - w), this.field.cy);
    });
    for (const [l, r] of this.keys) { box(ctx, r, this.down === l ? [48, 64, 88] : FILL); frame(ctx, r, EDGE, 8, 2); txt(ctx, l, 30, KT, r.cx, r.cy, 'center'); }
  }
}

class Studio {
  constructor() {
    this.n = N;
    this.shows = new Map(); for (const s of factoryShows(N)) this.shows.set(s.id, s);
    this.blockHigh = new Map(); this.laneHigh = new Map(); this.showHigh = 0;
    for (const s of this.shows.values()) this.noteIds(s);
    this.engine = new ShowEngine(N);
    this.loadedId = 'warm-lamp';
    this.engine.load(this.shows.get(this.loadedId)); this.engine.play();
    this.masterBrightness = 200; this.powerSave = 200;
    this.page = 'show'; this.selLane = 0; this.selBlock = null; this.armed = null;
    this.hsv = [.08, .9, 1]; this.kelvin = 2700; this.slot = 0; this.bri = 200;
    this.lastEffect = 'solid'; this.recent = ['#ff7a18', '#ffffff', '#0088ff', '#ff2266'];
    this.editorTab = 'effect'; this.drawer = null; this.drag = null; this.dragPtr = null;
    this.press = null; this.toastMsg = null; this.toastUntil = 0; this.modal = null; this.switchDown = null;
    this.pick = this.loadedId; this.frame = new Float32Array(N * 3); this.now = 0;
    this.layout();
  }
  get show() { return this.shows.get(this.loadedId); }
  noteIds(show) {
    this.blockHigh.set(show.id, Math.max(this.blockHigh.get(show.id) || 0, ...show.blocks.map(b => b.id), 0));
    this.laneHigh.set(show.id, Math.max(this.laneHigh.get(show.id) || 0, ...show.lanes.map(l => l.id), 0));
  }
  toast(m) { this.toastMsg = String(m); this.toastUntil = performance.now() / 1000 + TOAST_S; }
  edited() { this.engine.touch(); this.noteIds(this.show); this.layoutHits(); }
  lane() { const ls = this.show.lanes; this.selLane = clamp(this.selLane, 0, ls.length - 1); return ls[this.selLane]; }
  block() { return this.selBlock != null ? S.byId(this.show, this.selBlock) : null; }
  showArea() { return this.drawer ? R(this.body.x, this.body.y, this.drawer.x - 8 - this.body.x, this.body.h) : this.body; }
  selectBlock(id) { this.selBlock = id != null && S.byId(this.show, id) ? id : null; this.delKey = 'block' + this.selBlock; this.syncHsv(); this.layoutHits(); }
  confirm(key) { const now = performance.now() / 1000; if (this.armed && this.armed[0] === key && now - this.armed[1] <= CONFIRM_S) { this.armed = null; return true; } this.armed = [key, now]; return false; }
  isArmed(key) { return this.armed && this.armed[0] === key && performance.now() / 1000 - this.armed[1] <= CONFIRM_S; }
  syncHsv() { const b = this.block(); if (b) this.hsv = rgb8ToHsv(hexToRgb8(b.colors[this.slot])); }
  setSlotHex(hex, remember) {
    const b = this.block(); if (!b) return;
    hex = rgb8ToHex(hexToRgb8(hex)); b.colors[this.slot] = hex; this.syncHsv();
    if (remember) { this.recent = [hex].concat(this.recent.filter(c => c !== hex)).slice(0, 8); }
    this.edited();
  }
  setHsv(h, s, v) {
    const b = this.block(); if (!b) return;
    let [ch, cs, cv] = this.hsv;
    if (h != null) ch = pmod(h, 1); if (s != null) cs = clamp(s, 0, 1); if (v != null) cv = clamp(v, 0, 1);
    this.hsv = [ch, cs, cv]; b.colors[this.slot] = hsvToHex(ch, cs, cv); this.edited();
  }

  // ---- layout
  layout() {
    const w = W, h = H;
    this.corner = R(0, 0, CORNER_PX, CORNER_PX);
    this.switchRect = R(w - 24 - SWITCH_W, HEADER_Y, SWITCH_W, HEADER_H);
    this.power = R(this.switchRect.x - 12 - TOP_BTN_W, HEADER_Y, TOP_BTN_W, HEADER_H);
    this.setupRect = R(this.power.x - 12 - TOP_BTN_W, HEADER_Y, TOP_BTN_W, HEADER_H);
    this.briRect = R(LEFT, HEADER_Y, Math.max(40, this.setupRect.x - 16 - LEFT), HEADER_H);
    const top = this.briRect.bottom + 16;
    this.preview = R(MARGIN, h - 56, w - 2 * MARGIN, 44);
    this.body = R(LEFT, top, w - MARGIN - LEFT, this.preview.y - 8 - top);
    const railBottom = this.preview.y - 8, th = Math.max(40, Math.floor((railBottom - RAIL_TOP - 8 * (PAGES.length - 1)) / PAGES.length));
    this.tabs = PAGES.map((p, i) => [p, R(MARGIN, RAIL_TOP + i * (th + 8), LEFT - 16 - MARGIN, th)]);
    this.layoutHits();
  }
  layoutHits() {
    this.hits = [['power', this.power], ['setup', this.setupRect], ['bri', this.briRect]];
    for (const [p, r] of this.tabs) this.hits.push(['tab', r, p]);
    if (this.page === 'show') { this.layoutDrawer(); this.tlLayout(this.showArea()); this.hits.push(...this.tlHits()); return; }
    this.drawer = null;
    if (this.page === 'segments') this.layoutSegments(this.body); else this.layoutLibrary(this.body);
  }
  layoutDrawer() {
    if (this.page !== 'show' || !this.block()) { this.selBlock = this.block() ? this.selBlock : null; this.drawer = null; return; }
    const b = this.body, x = b.x + Math.floor(b.w * (1 - DRAWER_FRAC)) + 8, d = this.drawer = R(x, b.y, b.right - x, b.h), pad = 10;
    const tw2 = Math.floor((d.w - 2 * pad - 8) / 2);
    this.edTabs = { effect: R(d.x + pad, d.y + pad, tw2, ED_TAB_H), color: R(d.x + pad + tw2 + 8, d.y + pad, tw2, ED_TAB_H) };
    const by = d.bottom - pad - ED_ROW_H, fw = Math.floor((d.w - 2 * pad) * .4);
    this.edFade = R(d.x + pad, by, fw, ED_ROW_H);
    const bw = Math.floor((d.w - 2 * pad - fw - 24) / 3);
    this.edBtns = {}; ['dup', 'del', 'done'].forEach((k, i) => { this.edBtns[k] = R(this.edFade.right + 8 + i * (bw + 8), by, bw, ED_ROW_H); });
    const top = d.y + pad + ED_TAB_H + 8, mid = R(d.x, top, d.w, by - 8 - top);
    for (const [t, r] of Object.entries(this.edTabs)) this.hits.push(['ed_tab', r, t]);
    this.hits.push(['ed_fade', this.edFade]);
    for (const [k, r] of Object.entries(this.edBtns)) this.hits.push(['ed_' + k, r]);
    if (this.editorTab === 'color') { this.bakeWheel(mid); this.layoutColors(mid); } else this.layoutEffects(mid);
  }
  bakeWheel(area) {
    let side = Math.max(120, Math.floor(Math.min(area.h - 24, Math.floor(area.w / 2) - 16, 440)));
    if (side % 2) side--;
    this.wheelD = side;
    this.wheelRect = R(area.x + 16, area.y + Math.floor((area.h - side) / 2), side, side);
    if (this.wheelImg && this.wheelImg.width === side) return;
    const c = document.createElement('canvas'); c.width = c.height = side;
    const x = c.getContext('2d'), img = x.createImageData(side, side);
    for (let j = 0; j < side; j++) for (let i = 0; i < side; i++) {
      const xx = -1 + 2 * i / (side - 1), yy = -1 + 2 * j / (side - 1), r = Math.hypot(xx, yy), o = 4 * (j * side + i);
      if (r > 1 || r < .68) continue;
      const col = hsvToRgb(pmod(Math.atan2(yy, xx) / TAU, 1), 1, 1);
      img.data[o] = col[0] * 255; img.data[o + 1] = col[1] * 255; img.data[o + 2] = col[2] * 255; img.data[o + 3] = 255;
    }
    x.putImageData(img, 0, 0); this.wheelImg = c;
  }
  svRect() { const s = Math.max(32, Math.floor(this.wheelD * .46)); return R(this.wheelRect.cx - s / 2, this.wheelRect.cy - s / 2, s, s); }
  layoutColors(b) {
    this.hits.push(['wheel', this.wheelRect]);
    const col = R(this.wheelRect.right + 18, b.y + 10, b.right - this.wheelRect.right - 28, b.h - 20);
    this.colorCol = col;
    const sw = Math.floor((col.w - 12) / 3);
    this.slotRects = [0, 1, 2].map(i => { const r = R(col.x + i * (sw + 6), col.y, sw, 52); this.hits.push(['slot', r, i]); return r; });
    let y = col.y + 64;
    this.rgbRects = [0, 1, 2].map(i => { const r = R(col.x, y, col.w, 36); this.hits.push(['rgb', r, i]); y += 42; return r; });
    this.kelvinRect = R(col.x, y, col.w, 36); this.hits.push(['kelvin', this.kelvinRect]); y += 46;
    const chips = Math.min(8, this.recent.length, Math.max(1, Math.floor((col.w + 6) / 34))), cw = Math.max(28, Math.floor((col.w - 6 * (chips - 1)) / Math.max(1, chips)));
    this.recentRects = []; for (let i = 0; i < chips; i++) { const r = R(col.x + i * (cw + 6), y, cw, 36); this.recentRects.push(r); this.hits.push(['recent', r, i]); }
    const hexH = 24, free = col.bottom - (y + 36 + 6);
    this.hexPos = free >= hexH + 2 ? [col.x, col.bottom - hexH / 2 - 2] : null;
  }
  layoutEffects(b) {
    const pad = 10, cols = b.w >= 1400 ? 5 : b.w >= 700 ? 4 : 3, rows = Math.ceil(EFFECTS.length / cols);
    const gridH = Math.min(Math.floor(b.h / 2), 64 * rows + 8), cellW = Math.floor((b.w - pad * 2 - 8 * (cols - 1)) / cols), cellH = Math.max(40, Math.floor((gridH - 8 * (rows - 1)) / rows));
    this.fxRects = EFFECTS.map((e, i) => { const r = R(b.x + pad + (i % cols) * (cellW + 8), b.y + pad + Math.floor(i / cols) * (cellH + 8), cellW, cellH); this.hits.push(['effect', r, i]); return r; });
    const y = b.y + pad + rows * (cellH + 8) + 6;
    this.speedRect = R(b.x + pad, y, b.w - pad * 2, 40); this.intenRect = R(b.x + pad, y + 48, b.w - pad * 2, 40);
    this.hits.push(['speed', this.speedRect], ['intensity', this.intenRect]);
    const y2 = this.intenRect.bottom + 10, avail = b.bottom - y2 - 8, prow = avail >= 78 ? 2 : 1, per = Math.ceil(PALETTES.length / prow), pw = Math.max(48, Math.floor((b.w - pad * 2 - 6 * (per - 1)) / per));
    this.palRects = [];
    for (let i = 0; i < PALETTES.length; i++) {
      const c = i % per, r = Math.floor(i / per); if (r >= prow) break;
      const rect = R(b.x + pad + c * (pw + 6), y2 + r * 40, pw, 34);
      if (rect.bottom > b.bottom) continue;
      this.palRects.push([i, rect]); this.hits.push(['palette', rect, i]);
    }
  }
  layoutSegments(b) {
    const pad = 10, listW = Math.min(280, Math.max(180, Math.floor(b.w / 3)));
    this.segList = R(b.x + pad, b.y + pad, listW, b.h - pad * 2);
    const rowH = 44, lanes = this.show.lanes;
    this.segRects = lanes.map((l, i) => { const r = R(this.segList.x, this.segList.y + i * (rowH + 4), this.segList.w - 64, rowH); this.hits.push(['seg', r, i], ['lane_on', R(r.right + 6, r.y, 52, rowH), i]); return r; });
    const by = this.segList.y + lanes.length * (rowH + 4) + 6, bw = Math.floor((listW - 16) / 3);
    this.addRect = R(this.segList.x, by, bw, 40); this.delRect = R(this.addRect.right + 8, by, bw, 40); this.nameRect = R(this.delRect.right + 8, by, bw, 40);
    this.hits.push(['add', this.addRect], ['del', this.delRect], ['name', this.nameRect]);
    const rx = this.segList.right + 16, rw = b.right - pad - rx;
    this.geomRects = {}; let y = b.y + pad;
    for (const nm of ['start', 'stop', 'offset', 'group', 'space', 'segbri']) { this.geomRects[nm] = R(rx, y, rw, 36); this.hits.push([nm, this.geomRects[nm]]); y += 42; }
    this.revRect = R(rx, y + 4, 120, 42); this.mirRect = R(rx + 130, y + 4, 130, 42); this.allRect = R(rx + 270, y + 4, Math.min(200, Math.max(120, rw - 280)), 42);
    this.hits.push(['rev', this.revRect], ['mirror', this.mirRect], ['all', this.allRect]);
  }
  layoutLibrary(area) {
    const pad = 10, COLS = 6, ROWS = 4, GAP = 8, BTN_H = 48;
    if (!this.shows.has(this.pick)) this.pick = this.loadedId;
    const grid = R(area.x + pad, area.y + pad, area.w - 2 * pad, area.h - 3 * pad - BTN_H), cw = Math.floor((grid.w - GAP * (COLS - 1)) / COLS), ch = Math.floor((grid.h - GAP * (ROWS - 1)) / ROWS);
    this.cardRects = new Map(); let i = 0;
    for (const id of this.shows.keys()) { const r = R(grid.x + (i % COLS) * (cw + GAP), grid.y + Math.floor(i / COLS) * (ch + GAP), cw, ch); this.cardRects.set(id, r); this.hits.push(['show_card', r, id]); i++; }
    const btns = [['load', 'LOAD'], ['new', 'NEW'], ['dup', 'DUPLICATE'], ['rename', 'RENAME'], ['del', 'DELETE']], bw = Math.floor((grid.w - GAP * 4) / 5), y = area.bottom - pad - BTN_H;
    this.libBtns = btns.map(([k, l], j) => { const r = R(grid.x + j * (bw + GAP), y, bw, BTN_H); this.hits.push(['show_' + k, r]); return [k, l, r]; });
  }
  // timeline.py layout
  laneIds() { const ids = this.show.lanes.map(l => l.id); return this.show.all_lane ? [ALL_LANE].concat(ids) : ids; }
  tlLayout(a) {
    const P = TL.PAD, y = a.y + P;
    this.playRect = R(a.x + P, y, 160, TL.TRANSPORT_H);
    this.lenPlus = R(a.right - P - 72, y, 72, TL.TRANSPORT_H); this.lenMinus = R(this.lenPlus.x - 80, y, 72, TL.TRANSPORT_H);
    this.trackX = a.x + P + TL.HEAD_W + 8; this.trackW = Math.max(1, a.right - P - this.trackX);
    this.ruler = R(this.trackX, y + TL.TRANSPORT_H + 6, this.trackW, TL.RULER_H);
    const top = this.ruler.bottom + 6, ids = this.laneIds(), space = a.bottom - P - top;
    const rowH = Math.max(24, Math.min(TL.ROW_H, Math.floor((space - TL.ROW_GAP * (ids.length - 1)) / Math.max(1, ids.length))));
    this.rows = new Map();
    ids.forEach((id, i) => { const ry = top + i * (rowH + TL.ROW_GAP); this.rows.set(id, [R(a.x + P, ry, TL.HEAD_W, rowH), R(this.trackX, ry, this.trackW, rowH)]); });
  }
  tlHits() {
    const out = [['play', this.playRect], ['len-', this.lenMinus], ['len+', this.lenPlus], ['ruler', this.ruler]];
    for (const [id, [head, track]] of this.rows) { if (id !== ALL_LANE) out.push(['lane_head', head, id]); out.push(['track', track, id]); }
    return out;
  }
  tAt(x) { return clamp((x - this.trackX) / this.trackW, 0, 1) * this.show.length_s; }
  xAt(t) { return this.trackX + Math.round(t / this.show.length_s * this.trackW); }
  blockRect(b) { const track = this.rows.get(b.lane)[1], x0 = this.xAt(b.t0), x1 = this.xAt(b.t0 + b.dur); return R(x0, track.y + 2, Math.max(4, x1 - x0), track.h - 4); }
  handleW(r) { return r.w < TL.MIN_HANDLE_BLOCK_W ? 0 : Math.min(TL.HANDLE_W, Math.floor(r.w / 2)); }
  tlPress(lid, pos) {
    const block = S.laneBlocks(this.show, lid).find(b => inR(this.blockRect(b), pos)) || null;
    let mode = 'add', grab = 0, grabEnd = 0, bid = null;
    if (block) { const r = this.blockRect(block), hw = this.handleW(r); mode = hw > 0 && pos[0] >= r.right - hw ? 'resize' : 'move'; const t = this.tAt(pos[0]); grab = t - block.t0; grabEnd = t - (block.t0 + block.dur); bid = block.id; }
    this.press = { lane: lid, x: pos[0], mode, block: bid, grab, grabEnd, moved: false };
  }
  tlDrag(pos) {
    const p = this.press; if (!p) return;
    if (!p.moved && Math.abs(pos[0] - p.x) < TL.TAP_SLOP) return;
    p.moved = true;
    if (p.block == null) return;
    const b = S.byId(this.show, p.block); if (!b) return;
    if (p.mode === 'move') S.moveBlock(this.show, p.block, this.tAt(pos[0]) - p.grab);
    else S.resizeBlock(this.show, p.block, this.tAt(pos[0]) - p.grabEnd - b.t0);
    this.edited();
  }
  tlRelease() {
    const p = this.press; this.press = null;
    if (!p || p.moved) return;
    if (p.block != null) { this.selectBlock(p.block); return; }
    const b = S.addBlock(this.show, p.lane, this.tAt(p.x), this.lastEffect, this.blockHigh.get(this.show.id) || 0);
    if (!b) { this.toast(this.show.blocks.length >= MAX_BLOCKS ? "sixty-four blocks is the show's limit" : 'no room for a block there'); return; }
    this.edited(); this.selectBlock(b.id);
  }

  // ---- events
  pointer(type, pid, x, y) {
    const pos = [x, y];
    if (this.modal) {
      if (type === 'down') this.modal.board.press(pos);
      else if (type === 'up') { const r = this.modal.board.release(pos); if (r) { const m = this.modal; this.modal = null; if (r[0] === 'done') m.done(r[1]); } }
      return;
    }
    if (type === 'down') {
      if (inR(this.switchRect, pos)) { this.switchDown = pid; return; }
      if (this.drag != null && pid !== this.dragPtr) return;
      this.drag = this.hitAt(pos); this.dragPtr = pid;
      if (this.drag) this.apply(this.drag[0], this.drag[1], pos, true);
      else if (this.page === 'show' && this.selBlock != null && !(this.drawer && inR(this.drawer, pos)) && !inR(this.corner, pos)) this.selectBlock(null);
      return;
    }
    if (type === 'move') { if (this.drag && pid === this.dragPtr) this.apply(this.drag[0], this.drag[1], pos, false); return; }
    if (this.switchDown === pid) { this.switchDown = null; if (type === 'up' && inR(this.switchRect, pos)) window.location.href = '../port-picker/index.html'; return; }
    if (pid !== this.dragPtr) return;
    if (this.drag && this.drag[0] === 'track') { if (type === 'up') this.tlRelease(); else this.press = null; }
    if (this.drag && ['wheel', 'sv', 'rgb', 'kelvin'].includes(this.drag[0])) { const b = this.block(); if (b) this.setSlotHex(b.colors[this.slot], true); }
    this.drag = null; this.dragPtr = null;
  }
  hitAt(pos) {
    for (const h of this.hits) if (inR(h[1], pos)) return [h[0], h[2]];
    if (this.drawer && this.editorTab === 'color' && inR(this.svRect(), pos)) return ['sv', null];
    return null;
  }
  slider(r, pos, lo, hi) { return r.w <= 1 ? lo : lo + (hi - lo) * clamp((pos[0] - r.x) / r.w, 0, 1); }
  apply(a, arg, pos, down) {
    const show = this.show;
    if (a === 'tab' && down) { this.page = arg; this.layoutHits(); return; }
    if (a === 'power' && down) { this.togglePower(); return; }
    if (a === 'setup' && down) { this.toast('SETUP (LED count, supply, colour order) is not in the browser port'); return; }
    if (a === 'bri') { this.setBri(this.slider(this.briRect, pos, 0, 255)); return; }
    if (a === 'play' && down) { if (this.engine.playing) this.engine.stop(); else this.engine.play(); return; }
    if ((a === 'len-' || a === 'len+') && down) { if (!S.setLength(show, show.length_s + (a === 'len+' ? LEN_STEP : -LEN_STEP))) { this.toast('a block ends after that'); return; } this.edited(); return; }
    if (a === 'ruler') { this.engine.seek(this.tAt(pos[0])); return; }
    if (a === 'lane_head' && down) { this.selLane = show.lanes.findIndex(l => l.id === arg); this.page = 'segments'; this.layoutHits(); return; }
    if (a === 'track') { if (down) this.tlPress(arg, pos); else this.tlDrag(pos); return; }
    if (a === 'ed_tab' && down) { this.editorTab = arg; this.layoutHits(); return; }
    if (a === 'ed_fade') { const b = this.block(); if (b) { b.fade_s = Math.round(this.slider(this.edFade, pos, 0, MAX_FADE) * 10) / 10; this.edited(); } return; }
    if (a === 'ed_dup' && down) { const nb = S.duplicateBlock(show, this.selBlock, this.blockHigh.get(show.id) || 0); if (!nb) { this.toast('no room on this lane for a copy'); return; } this.edited(); this.selectBlock(nb.id); return; }
    if (a === 'ed_del' && down) { if (!this.confirm('block' + this.selBlock)) { this.toast('tap DELETE again to delete the block'); return; } S.deleteBlock(show, this.selBlock); this.edited(); this.selectBlock(null); return; }
    if (a === 'ed_done' && down) { this.selectBlock(null); return; }
    if (a === 'slot' && down) { if (!this.block()) return; this.slot = arg; this.syncHsv(); return; }
    if (a === 'wheel') { this.pickWheel(pos); return; }
    if (a === 'sv') { this.pickSv(pos); return; }
    if (a === 'rgb') { const b = this.block(); if (!b) return; const c = hexToRgb8(b.colors[this.slot]); c[arg] = Math.floor(this.slider(this.rgbRects[arg], pos, 0, 255)); this.setHsv(...rgb8ToHsv(c)); return; }
    if (a === 'kelvin') { if (!this.block()) return; this.kelvin = Math.floor(this.slider(this.kelvinRect, pos, 2000, 6500)); this.setHsv(...rgb8ToHsv(kelvinToRgb(this.kelvin))); return; }
    if (a === 'recent' && down) { this.setSlotHex(this.recent[arg], true); return; }
    if (['effect', 'speed', 'intensity', 'palette'].includes(a)) {
      const b = this.block(); if (!b) return;
      if (a === 'effect' && down) { b.effect = EFFECTS[arg][0]; this.lastEffect = b.effect; }
      else if (a === 'speed') b.speed = Math.floor(this.slider(this.speedRect, pos, 0, 255));
      else if (a === 'intensity') b.intensity = Math.floor(this.slider(this.intenRect, pos, 0, 255));
      else if (a === 'palette' && down) b.palette = PALETTES[arg][0];
      this.edited(); return;
    }
    if (a === 'seg' && down) { this.selLane = arg; return; }
    if (a === 'lane_on' && down) { const l = show.lanes[arg]; l.on = !l.on; this.edited(); return; }
    if (a === 'add' && down) {
      const l = S.addLane(show, this.n, this.lane().id, this.laneHigh.get(show.id) || 0);
      if (!l) { this.toast(show.lanes.length >= MAX_LANES ? "six lanes is the desk's limit" : 'no free LEDs to split'); return; }
      this.selLane = show.lanes.length - 1; this.edited(); return;
    }
    if (a === 'del' && down) {
      const l = this.lane();
      if (show.lanes.length <= 1) { this.toast('the desk keeps one lane'); return; }
      if (!this.confirm('lane' + l.id)) { this.toast(`tap DEL again to delete ${l.name}`); return; }
      const gone = S.deleteLane(show, l.id);
      if (this.selBlock != null && !S.byId(show, this.selBlock)) this.selBlock = null;
      this.toast(`lane and ${gone} blocks deleted`); this.edited(); return;
    }
    if (a === 'name' && down) { const l = this.lane(); this.openPrompt('Lane name', l.name, t => { if (t) { l.name = t.slice(0, 24).trim() || l.name; this.edited(); } }); return; }
    if (['start', 'stop', 'offset', 'group', 'space', 'segbri'].includes(a)) { this.geom(a, pos); return; }
    if (a === 'show_card' && down) { this.pick = arg; return; }
    if (a === 'show_load' && down) { this.loadShow(this.pick); return; }
    if (a === 'show_new' && down) { this.newShow(); return; }
    if (a === 'show_dup' && down) { this.dupShow(this.pick); return; }
    if (a === 'show_rename' && down) { const s = this.shows.get(this.pick); if (s) this.openPrompt('Show name', s.name, t => { if (t) s.name = t.slice(0, 24).trim() || s.name; }); return; }
    if (a === 'show_del' && down) { this.deleteShow(this.pick); return; }
    if (a === 'rev' && down) { this.lane().reverse = !this.lane().reverse; this.edited(); return; }
    if (a === 'mirror' && down) { this.lane().mirror = !this.lane().mirror; this.edited(); return; }
    if (a === 'all' && down) { show.all_lane = !show.all_lane; this.edited(); }
  }
  openPrompt(title, initial, done) {
    this.drag = null; this.press = null;
    const top = CORNER_PX + 16;
    this.modal = { title: title.toUpperCase(), board: new Keyboard(R(12, top, W - 24, H - top - 12), initial, 24), done };
  }
  loadShow(id) {
    if (!this.shows.has(id)) return;
    const playing = this.engine.playing;
    this.loadedId = id; this.engine.load(this.shows.get(id)); if (playing) this.engine.play();
    this.pick = id; this.selLane = 0; this.selBlock = null; this.layoutHits();
  }
  roomForShow() { if (this.shows.size >= MAX_SHOWS) { this.toast("twenty-four shows is the desk's limit"); return false; } return true; }
  newShowId() { let i = this.showHigh + 1; while (this.shows.has('show-' + i)) i++; this.showHigh = i; return 'show-' + i; }
  newShow() {
    if (!this.roomForShow()) return;
    const id = this.newShowId(), s = { id, name: `Show ${this.shows.size + 1}`, length_s: DEFAULT_LEN, all_lane: false, lanes: [defaultLane(this.n, 1)], blocks: [] };
    this.shows.set(id, s); this.noteIds(s); this.loadShow(id);
  }
  dupShow(id) {
    const src = this.shows.get(id); if (!src || !this.roomForShow()) return;
    const nid = this.newShowId(), d = JSON.parse(JSON.stringify(src)); d.id = nid; d.name = (src.name + ' copy').slice(0, 24);
    this.shows.set(nid, d); this.noteIds(d); this.pick = nid; this.layoutHits();
  }
  deleteShow(id) {
    if (!this.shows.has(id)) return;
    if (this.shows.size <= 1) { this.toast('the desk keeps one show'); return; }
    if (!this.confirm('show' + id)) { this.toast(`tap DELETE again to delete ${this.shows.get(id).name}`); return; }
    this.shows.delete(id);
    if (this.loadedId === id) this.loadShow(this.shows.keys().next().value); else { this.pick = this.loadedId; this.layoutHits(); }
  }
  pickWheel(pos) {
    const dx = pos[0] - this.wheelRect.cx, dy = pos[1] - this.wheelRect.cy;
    if (Math.hypot(dx, dy) < this.wheelD / 2 * .68) { this.pickSv(pos); return; }
    this.setHsv(pmod(Math.atan2(dy, dx) / TAU, 1));
  }
  pickSv(pos) { const r = this.svRect(); this.setHsv(null, (pos[0] - r.x) / r.w, 1 - (pos[1] - r.y) / r.h); }
  togglePower() {
    if (this.masterBrightness > 0) { this.powerSave = this.masterBrightness; this.bri = Math.floor(this.masterBrightness); this.masterBrightness = 0; }
    else { const r = this.powerSave || this.bri || 200; this.masterBrightness = r; this.bri = Math.floor(r); }
  }
  setBri(v) { v = clamp(Math.round(v), 0, 255); this.bri = v; this.masterBrightness = v; if (v > 0) this.powerSave = v; }
  geom(a, pos) {
    const seg = this.lane(), n = this.n, r = this.geomRects[a];
    if (a === 'start') { seg.start = Math.floor(this.slider(r, pos, 0, n - 1)); if (seg.stop <= seg.start) seg.stop = Math.min(n, seg.start + 1); }
    else if (a === 'stop') { seg.stop = Math.floor(this.slider(r, pos, 1, n)); if (seg.stop <= seg.start) seg.start = Math.max(0, seg.stop - 1); }
    else if (a === 'offset') seg.offset = Math.floor(this.slider(r, pos, 0, Math.max(1, seg.stop - seg.start) - 1));
    else if (a === 'group') seg.grouping = Math.floor(this.slider(r, pos, 1, 20));
    else if (a === 'space') seg.spacing = Math.floor(this.slider(r, pos, 0, 20));
    else if (a === 'segbri') seg.bri = Math.floor(this.slider(r, pos, 0, 255));
    this.edited();
  }

  // ---- the LED frame (host.step_leds + frame.py)
  step(t, dt) {
    this.now = t;
    const out = this.engine.compute(t, dt), bright = this.masterBrightness / 255, f = this.frame;
    for (let i = 0; i < f.length; i++) f[i] = Math.round(clamp(out[i] * bright, 0, 1) * 255) / 255;
  }

  // ---- drawing
  draw(ctx) {
    ctx.fillStyle = rgb(BG); ctx.fillRect(0, 0, W, H);
    box(ctx, this.body, PANEL, 8); frame(ctx, this.body, LINE, 8); box(ctx, this.preview, PANEL, 6);
    txt(ctx, 'STUDIO', 30, ACCENT, MARGIN + 12, HEADER_Y + HEADER_H / 2);
    txt(ctx, `${this.n} LEDS`, 14, DIM, MARGIN + 14, HEADER_Y + HEADER_H + 8 + 10);
    const on = this.masterBrightness > 0;
    box(ctx, this.power, on ? OK : DANGER); txt(ctx, on ? 'ON' : 'OFF', 16, BLACK, this.power.cx, this.power.cy, 'center');
    box(ctx, this.setupRect, PANEL_2); frame(ctx, this.setupRect, LINE); txt(ctx, 'SETUP', 15, TEXT, this.setupRect.cx, this.setupRect.cy, 'center');
    const r = this.briRect, shown = this.masterBrightness <= 0 ? this.bri : Math.floor(this.masterBrightness), fw = Math.floor(r.w * clamp(shown, 0, 255) / 255);
    box(ctx, r, PANEL); if (fw > 0) box(ctx, R(r.x, r.y, fw, r.h), ACCENT); frame(ctx, r, LINE);
    txt(ctx, 'BRIGHTNESS', 14, TEXT, r.x + 12, r.cy); txt(ctx, String(shown), 16, TEXT, r.right - 12, r.cy, 'right');
    for (const [p, tr] of this.tabs) { const o = p === this.page; box(ctx, tr, o ? ACCENT : PANEL_2); txt(ctx, PAGE_LABEL[p], 15, o ? BLACK : TEXT, tr.cx, tr.cy, 'center'); }
    if (this.page === 'show') { this.drawTimeline(ctx); if (this.drawer) this.drawDrawer(ctx); }
    else if (this.page === 'segments') this.drawSegments(ctx);
    else this.drawLibrary(ctx);
    this.drawPreview(ctx);
    // the CONSOLES switch button (multi/switch_button.py defaults: Space Mono Bold 15)
    const sr = this.switchRect;
    box(ctx, sr, this.switchDown != null ? [48, 64, 88] : [18, 22, 30], 8); frame(ctx, sr, [120, 150, 190], 8, 2);
    txt(ctx, 'CONSOLES', 15, [220, 232, 245], sr.cx, sr.cy, 'center');
    if (this.toastMsg && performance.now() / 1000 < this.toastUntil) {
      const w = tw(ctx, this.toastMsg, 18) + 32, b = R(W / 2 - w / 2, H - 72 - 26 - 8, w, 26 + 16);
      ctx.fillStyle = 'rgb(40,46,62)'; ctx.fillRect(b.x, b.y, b.w, b.h); txt(ctx, this.toastMsg, 18, TEXT, b.cx, b.cy, 'center');
    }
    if (this.modal) {
      ctx.fillStyle = 'rgba(0,0,0,0.784)'; ctx.fillRect(0, 0, W, H);
      const bd = this.modal.board;
      txt(ctx, this.modal.title, 30, ACCENT, bd.rect.x + 240, bd.rect.y - 36 - 22);
      txt(ctx, 'DONE SAVES THE NAME, CANCEL KEEPS THE OLD ONE', 14, DIM, bd.rect.x + 240, bd.rect.y - 12 - 10);
      bd.draw(ctx);
    }
  }
  slide(ctx, r, t, cap, val, fill = ACCENT) {
    t = clamp(t, 0, 1); box(ctx, r, BLACK, 6);
    const fw = Math.floor(r.w * t); if (fw > 0) box(ctx, R(r.x, r.y, Math.max(8, fw), r.h), fill, 6);
    frame(ctx, r, LINE, 6); txt(ctx, cap, 14, TEXT, r.x + 8, r.cy); txt(ctx, val, 15, TEXT, r.right - 8, r.cy, 'right');
  }
  drawTimeline(ctx) {
    const show = this.show, eng = this.engine, len = show.length_s, playing = eng.playing;
    box(ctx, this.playRect, playing ? OK : PANEL_2); txt(ctx, playing ? 'STOP' : 'PLAY', 18, playing ? BLACK : TEXT, this.playRect.cx, this.playRect.cy, 'center');
    const pos = eng.pos(), tenths = Math.floor(pos * 10), total = Math.floor(len * 10);
    const f2 = v => String(v).padStart(2, '0'), now = `${f2(Math.floor(tenths / 600))}:${f2(Math.floor(tenths % 600 / 10))}.${tenths % 10}`;
    let readout = `${now} / ${f2(Math.floor(total / 600))}:${f2(Math.floor(total % 600 / 10))}.${total % 10}`;
    const room = this.lenMinus.x - 16 - (this.playRect.right + 16);
    if (tw(ctx, readout, 20) > room) readout = now;
    txt(ctx, readout, 20, TEXT, this.playRect.right + 16, this.playRect.cy);
    const textRight = this.playRect.right + 16 + tw(ctx, readout, 20) + 16;
    for (const [rc, l] of [[this.lenMinus, '-5s'], [this.lenPlus, '+5s']]) { box(ctx, rc, PANEL_2); frame(ctx, rc, LINE); txt(ctx, l, 16, TEXT, rc.cx, rc.cy, 'center'); }
    const capX = this.lenMinus.x - 16 - tw(ctx, 'LENGTH', 14);
    if (capX >= textRight) { txt(ctx, 'LENGTH', 14, DIM, capX, this.lenMinus.cy); const lx = capX - 24 - tw(ctx, 'LOOP', 14); if (lx >= textRight) txt(ctx, 'LOOP', 14, DIM, lx, this.lenMinus.cy); }
    // ruler
    const ru = this.ruler; ctx.fillStyle = rgb(PANEL); ctx.fillRect(ru.x, ru.y, ru.w, ru.h);
    const step = len > 300 ? 60 : len > 120 ? 30 : 5;
    for (let i = 0; i * step <= len + 1e-6; i++) {
      const t = i * step, x = ru.x + Math.min(ru.w - 1, Math.round(t / len * ru.w)), major = i % 2 === 0, th = major ? ru.h / 2 : ru.h / 4;
      ctx.fillStyle = rgb(LINE); ctx.fillRect(x, ru.y + ru.h - th, 1, th);
      if (major) { const lab = `${Math.floor(t / 60)}:${f2(Math.floor(t) % 60)}`; txt(ctx, lab, 12, DIM, Math.max(ru.x, Math.min(ru.right - tw(ctx, lab, 12), x + 3)), ru.y + 9); }
    }
    const lanes = new Map(show.lanes.map(l => [l.id, l]));
    for (const [id, [head, track]] of this.rows) {
      box(ctx, head, PANEL_2, 6);
      const l = lanes.get(id), name = l ? l.name : 'ALL', span = l ? `${l.start}–${l.stop}` : `0–${this.n}`;
      clipTo(ctx, R(head.x + 6, head.y, head.w - 12, head.h), () => {
        const gap = Math.max(0, Math.floor((head.h - 22 - 19) / 2));
        if (gap > 0) { txt(ctx, name, 15, TEXT, head.x + 10, head.y + gap + 11); txt(ctx, span, 13, DIM, head.x + 10, head.y + gap + 22 + 9); }
        else txt(ctx, name, 15, TEXT, head.x + 10, head.cy);
      });
      box(ctx, track, BLACK, 6);
    }
    const fxLabel = Object.fromEntries(EFFECTS);
    for (const b of show.blocks) {
      if (!this.rows.has(b.lane)) continue;
      const rc = this.blockRect(b);
      box(ctx, rc, PANEL_2, 6);
      clipTo(ctx, rc, () => { ctx.fillStyle = b.colors[0]; rr(ctx, R(rc.x, rc.y, Math.min(10, rc.w) + 8, rc.h), 6); ctx.fill(); ctx.fillStyle = rgb(PANEL_2); ctx.fillRect(rc.x + Math.min(10, rc.w), rc.y, 8, rc.h); });
      clipTo(ctx, R(rc.x + 4, rc.y, rc.w - 8, rc.h), () => txt(ctx, fxLabel[b.effect] || b.effect, 14, TEXT, rc.x + 16, rc.cy));
      const hw = this.handleW(rc);
      if (hw > 0) { ctx.fillStyle = rgb(LINE); ctx.fillRect(rc.right - Math.floor(hw / 2) - 1, rc.y + Math.floor(rc.h / 4), 3, Math.floor(rc.h / 2)); }
      if (b.id === this.selBlock) frame(ctx, rc, ACCENT, 6, 2);
    }
    if (this.rows.size) {
      const bottom = Math.max(...[...this.rows.values()].map(v => v[1].bottom)), x = this.xAt(Math.min(pos, len));
      ctx.strokeStyle = rgb(AMBER); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, ru.y); ctx.lineTo(x, bottom); ctx.stroke();
    }
  }
  drawDrawer(ctx) {
    const b = this.block(); if (!b) return;
    box(ctx, this.drawer, PANEL_2); frame(ctx, this.drawer, LINE);
    for (const [t, r] of Object.entries(this.edTabs)) { const o = t === this.editorTab; box(ctx, r, o ? ACCENT : PANEL); txt(ctx, t === 'effect' ? 'EFFECT' : 'COLOR', o ? 16 : 15, o ? BLACK : TEXT, r.cx, r.cy, 'center'); }
    if (this.editorTab === 'color') this.drawColors(ctx, b); else this.drawEffects(ctx, b);
    this.slide(ctx, this.edFade, b.fade_s / MAX_FADE, 'FADE', b.fade_s.toFixed(1) + 's', AMBER);
    const armed = this.isArmed(this.delKey);
    for (const [k, l] of [['dup', 'DUP'], ['del', 'DELETE'], ['done', 'DONE']]) {
      const r = this.edBtns[k], hot = k === 'del' && armed;
      box(ctx, r, hot ? DANGER : PANEL); frame(ctx, r, LINE);
      let lab = l; if (k === 'del' && tw(ctx, l, hot ? 16 : 15) > r.w - 8) lab = 'DEL';
      clipTo(ctx, R(r.x + 2, r.y, r.w - 4, r.h), () => txt(ctx, lab, hot ? 16 : 15, hot ? BLACK : TEXT, r.cx, r.cy, 'center'));
    }
  }
  drawColors(ctx, b) {
    ctx.drawImage(this.wheelImg, this.wheelRect.x, this.wheelRect.y);
    const sv = this.svRect(), [h, s, v] = this.hsv;
    const g1 = ctx.createLinearGradient(sv.x, 0, sv.right, 0); const hc = hsvToRgb(h, 1, 1).map(x => Math.round(x * 255));
    g1.addColorStop(0, '#fff'); g1.addColorStop(1, rgb(hc)); ctx.fillStyle = g1; ctx.fillRect(sv.x, sv.y, sv.w, sv.h);
    const g2 = ctx.createLinearGradient(0, sv.y, 0, sv.bottom); g2.addColorStop(0, 'rgba(0,0,0,0)'); g2.addColorStop(1, '#000'); ctx.fillStyle = g2; ctx.fillRect(sv.x, sv.y, sv.w, sv.h);
    const ang = h * TAU, rr2 = this.wheelD * .42;
    ctx.strokeStyle = rgb(TEXT); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(this.wheelRect.cx + Math.cos(ang) * rr2, this.wheelRect.cy + Math.sin(ang) * rr2, 6, 0, TAU); ctx.stroke();
    ctx.beginPath(); ctx.arc(sv.x + s * (sv.w - 1), sv.y + (1 - v) * (sv.h - 1), 5, 0, TAU); ctx.stroke();
    this.slotRects.forEach((r, i) => {
      const c = hexToRgb8(b.colors[i]); box(ctx, r, c); if (i === this.slot) frame(ctx, r, TEXT, 8, 3);
      txt(ctx, SLOT_LABEL[i], 15, .3 * c[0] + .59 * c[1] + .11 * c[2] > 150 ? BLACK : TEXT, r.cx, r.cy, 'center');
    });
    const c = hexToRgb8(b.colors[this.slot]);
    ['R', 'G', 'B'].forEach((nm, i) => this.slide(ctx, this.rgbRects[i], c[i] / 255, nm, String(c[i]), [[220, 80, 80], [80, 190, 90], [80, 140, 230]][i]));
    this.slide(ctx, this.kelvinRect, (this.kelvin - 2000) / 4500, 'KELVIN', this.kelvin + 'K', AMBER);
    this.recentRects.forEach((r, i) => { box(ctx, r, hexToRgb8(this.recent[i]), 6); frame(ctx, r, LINE, 6); });
    if (this.hexPos) txt(ctx, b.colors[this.slot], 16, AMBER, this.hexPos[0], this.hexPos[1]);
  }
  drawEffects(ctx, b) {
    EFFECTS.forEach(([id, l], i) => { const r = this.fxRects[i], o = id === b.effect; box(ctx, r, o ? ACCENT : PANEL); txt(ctx, l, 16, o ? BLACK : TEXT, r.cx, r.cy, 'center'); });
    this.slide(ctx, this.speedRect, b.speed / 255, 'SPEED', String(b.speed));
    this.slide(ctx, this.intenRect, b.intensity / 255, 'INTENSITY', String(b.intensity));
    for (const [i, r] of this.palRects) { const [pid, l] = PALETTES[i], o = b.palette === pid; box(ctx, r, o ? ACCENT : PANEL, 6); clipTo(ctx, R(r.x + 3, r.y + 2, r.w - 6, r.h - 4), () => txt(ctx, l, 14, o ? BLACK : TEXT, r.cx, r.cy, 'center')); }
  }
  drawSegments(ctx) {
    const seg = this.lane(), lanes = this.show.lanes;
    this.segRects.forEach((r, i) => {
      const it = lanes[i], o = i === this.selLane; box(ctx, r, o ? ACCENT : PANEL_2, 6);
      clipTo(ctx, R(r.x + 4, r.y, r.w - 8, r.h), () => txt(ctx, `${i + 1}  ${it.name}`, 15, o ? BLACK : TEXT, r.x + 8, r.cy));
      box(ctx, R(r.right + 6, r.y, 52, r.h), it.on ? OK : DANGER, 6);
    });
    const armed = this.isArmed('lane' + seg.id);
    for (const [r, l] of [[this.addRect, 'ADD'], [this.delRect, 'DEL'], [this.nameRect, 'NAME']]) { const hot = armed && r === this.delRect; box(ctx, r, hot ? DANGER : PANEL_2, 6); txt(ctx, l, 15, hot ? BLACK : TEXT, r.cx, r.cy, 'center'); }
    const n = this.n, len = Math.max(1, seg.stop - seg.start), g = this.geomRects;
    this.slide(ctx, g.start, seg.start / Math.max(1, n - 1), 'START', String(seg.start));
    this.slide(ctx, g.stop, seg.stop / Math.max(1, n), 'STOP LED', String(seg.stop));
    this.slide(ctx, g.offset, pmod(seg.offset, len) / Math.max(1, len - 1), 'OFFSET', String(pmod(seg.offset, len)));
    this.slide(ctx, g.group, (seg.grouping - 1) / 19, 'GROUP', String(seg.grouping));
    this.slide(ctx, g.space, seg.spacing / 20, 'SPACE', String(seg.spacing));
    this.slide(ctx, g.segbri, seg.bri / 255, 'SEG BRI', String(seg.bri));
    for (const [r, f, l] of [[this.revRect, seg.reverse, 'REV'], [this.mirRect, seg.mirror, 'MIRROR'], [this.allRect, this.show.all_lane, 'ALL LANE']]) { box(ctx, r, f ? ACCENT : PANEL_2, 6); txt(ctx, l, 14, f ? BLACK : TEXT, r.cx, r.cy, 'center'); }
    txt(ctx, 'LATER PAINTS OVER EARLIER', 14, DIM, g.start.x, this.body.bottom - 4 - 11);
  }
  drawLibrary(ctx) {
    for (const [id, r] of this.cardRects) {
      const s = this.shows.get(id); if (!s) continue;
      const o = id === this.loadedId; box(ctx, r, o ? ACCENT : PANEL_2);
      if (id === this.pick) frame(ctx, r, TEXT, 8, 2);
      clipTo(ctx, R(r.x + 8, r.y + 2, r.w - 16, r.h - 4), () => {
        txt(ctx, s.name, 16, o ? BLACK : TEXT, r.x + 10, r.y + 10 + 12);
        txt(ctx, `${s.length_s}s  ${s.lanes.length} lanes  ${s.blocks.length} blocks`, 14, o ? BLACK : DIM, r.x + 10, r.y + 16 + 24 + 10);
      });
    }
    const armed = this.isArmed('show' + this.pick);
    for (const [k, l, r] of this.libBtns) { const hot = k === 'del' && armed; box(ctx, r, hot ? DANGER : PANEL_2); frame(ctx, r, LINE); txt(ctx, l, 15, TEXT, r.cx, r.cy, 'center'); }
  }
  drawPreview(ctx) {
    const pw = this.preview.w - 8, ph = this.preview.h - 8;
    if (!this.prevC) { this.prevC = document.createElement('canvas'); this.prevC.width = pw; this.prevC.height = 1; this.prevImg = this.prevC.getContext('2d').createImageData(pw, 1); }
    const d = this.prevImg.data;
    for (let x = 0; x < pw; x++) { const i = clamp(Math.floor(x * (this.n - 1) / (pw - 1)), 0, this.n - 1); for (let c = 0; c < 3; c++) d[4 * x + c] = Math.round(this.frame[3 * i + c] * 255); d[4 * x + 3] = 255; }
    this.prevC.getContext('2d').putImageData(this.prevImg, 0, 0);
    ctx.imageSmoothingEnabled = false; ctx.drawImage(this.prevC, this.preview.x + 4, this.preview.y + 4, pw, ph);
    frame(ctx, this.preview, LINE, 6);
  }
}

window.PortShell.loadFonts().then(() => {
  const st = new Studio();
  window.STUDIO = st;
  window.PortShell.start({
    width: W, height: H, stripHeight: 96,
    onPointer: (type, id, x, y) => st.pointer(type, id, x, y),
    onFrame(ctx, dt, t) { st.step(t, dt); st.draw(ctx); },
    leds: () => ({ rgb: st.frame, n: N, label: `SIMULATED LED STRIP · ${N} LEDS · ${st.show.name.toUpperCase()} · BRIGHTNESS ${Math.round(st.masterBrightness)}` }),
  });
});
})();
