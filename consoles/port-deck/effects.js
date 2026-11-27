/* Effects shared from the Studio port: studio/effects is a copy of the deck's src/effects (index + spatial). */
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
        const G = 256, lut = p.palette_stops ? (this.lutKey === p.palette_stops.join() ? this.lut : (this.lutKey = p.palette_stops.join(), this.lut = interpLut(p.palette_stops.map((h, i, a) => [i / Math.max(1, a.length - 1), hex01(h)])))) : (PLASMA_LUTS[p.palette] || PLASMA_LUTS.warm);
        for (let i = 0; i < n; i++) {
          const gx = u[i] * p.scale * (G / Math.max(p.scale, 1)), gy = .5 * p.scale * (G / Math.max(p.scale, 1));
          const fx = pmod(gx + p.speed * t * G * .05, G), fy = pmod(gy + p.speed * t * G * .03, G);
          const x0 = Math.floor(fx) % G, y0 = Math.floor(fy) % G, x1 = (x0 + 1) % G, y1 = (y0 + 1) % G, ax = fx - Math.floor(fx), ay = fy - Math.floor(fy);
          const v = PLASMA_GRID[y0 * G + x0] * (1 - ax) * (1 - ay) + PLASMA_GRID[y0 * G + x1] * ax * (1 - ay) + PLASMA_GRID[y1 * G + x0] * (1 - ax) * ay + PLASMA_GRID[y1 * G + x1] * ax * ay;
          let c;
          if (p.palette === 'rainbow' && !p.palette_stops) c = hsvToRgb(v, 1, 1);
          else { const k = clamp(Math.floor(v * 255), 0, 255); c = [lut[3 * k], lut[3 * k + 1], lut[3 * k + 2]]; }
          this.set(i, c[0] * p.brightness, c[1] * p.brightness, c[2] * p.brightness);
        }
        break;
      }
    }
    return this.out;
  }
}

window.FX = { Effect, hsvToRgb, rgbToHsv, hexToRgb8, rgb8ToHex, hex01, interpLut, PLASMA_LUTS, pmod, clamp, lerp, TAU };
})();
