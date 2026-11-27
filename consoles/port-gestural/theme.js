/* programs/gestural/ui/theme.py, ported: palette, fonts and the procedural drawing helpers. */
(function () {
  "use strict";
  const G = window.GEST = window.GEST || {};
  const { draw, Rect } = PG;
  const T = G.T = {};
  Object.assign(T, {
    ALUMINUM_DARK: [16, 18, 22], ALUMINUM_BASE: [26, 30, 36], ALUMINUM_MID: [38, 43, 52], ALUMINUM_LIGHT: [55, 62, 74],
    ALUMINUM_HIGHLIGHT: [78, 88, 104], ALUMINUM_BEVEL_LIGHT: [95, 108, 128], ALUMINUM_BEVEL_DARK: [10, 11, 14],
    ALUMINUM_GROOVE: [8, 9, 12], ALUMINUM_SLOT: [4, 5, 7],
    BRASS_DEEP: [45, 30, 10], BRASS_SHADOW: [90, 65, 20], BRASS_BASE: [175, 130, 40], BRASS_MID: [205, 160, 58],
    BRASS_HIGHLIGHT: [240, 205, 105], BRASS_PALE: [255, 235, 165], BRASS_KNURL_NOTCH: [50, 35, 12],
    CYAN_CORE: [0, 240, 255], EMERALD_CORE: [0, 255, 136], AMBER_CORE: [255, 165, 0],
    WHITE: [255, 255, 255], BLACK: [0, 0, 0], TEXT_PRIMARY: [235, 242, 250], TEXT_MUTED: [140, 152, 168], TEXT_DIM: [80, 90, 104],
  });
  const FONT_PATHS = { mono: ["DMMono-Regular", "DMMono-Medium"], antonio: ["Antonio-Regular", "Antonio-Bold"], chakra: ["ChakraPetch-Regular", "ChakraPetch-Bold"] };
  const cache = new Map();
  T.get_font = function (name, size, bold) {
    name = (name || "mono").toLowerCase(); size = size || 14;
    const key = name + "|" + size + "|" + !!bold;
    let f = cache.get(key);
    if (!f) {
      const pair = FONT_PATHS[name];
      f = pair ? PG.Font(pair[bold ? 1 : 0], size) : PG.SysFont("sans", size, bold);
      cache.set(key, f);
    }
    return f;
  };
  T.draw_metallic_bevel = function (surface, rect, highlight, shadow, width) {
    highlight = highlight || T.ALUMINUM_BEVEL_LIGHT; shadow = shadow || T.ALUMINUM_BEVEL_DARK; width = width || 1;
    for (let i = 0; i < width; i++) {
      const r = new Rect(rect.left + i, rect.top + i, rect.width - i * 2, rect.height - i * 2);
      if (r.width <= 0 || r.height <= 0) break;
      draw.line(surface, highlight, [r.left, r.top], [r.right - 1, r.top]);
      draw.line(surface, highlight, [r.left, r.top], [r.left, r.bottom - 1]);
      draw.line(surface, shadow, [r.left, r.bottom - 1], [r.right - 1, r.bottom - 1]);
      draw.line(surface, shadow, [r.right - 1, r.top], [r.right - 1, r.bottom - 1]);
    }
  };
  T.draw_recessed_groove = function (surface, rect, bg, br, depth) {
    bg = bg || T.ALUMINUM_GROOVE; br = br === undefined ? 4 : br; depth = depth === undefined ? 3 : depth;
    draw.rect(surface, bg, rect, 0, br);
    for (let i = 0; i < depth; i++) {
      const s = new Rect(rect.left + i, rect.top + i, rect.width - i * 2, rect.height - i * 2);
      if (s.width <= 0 || s.height <= 0) break;
      draw.line(surface, T.ALUMINUM_SLOT, [s.left, s.top], [s.right - 1, s.top]);
      draw.line(surface, T.ALUMINUM_SLOT, [s.left, s.top], [s.left, s.bottom - 1]);
    }
    draw.line(surface, T.ALUMINUM_HIGHLIGHT, [rect.left + 1, rect.bottom], [rect.right - 1, rect.bottom]);
    draw.line(surface, T.ALUMINUM_HIGHLIGHT, [rect.right, rect.top + 1], [rect.right, rect.bottom]);
  };
  const glowCache = new Map();
  T.get_glow_circle_surface = function (radius, color, alpha) {
    alpha = alpha === undefined ? 160 : alpha;
    const key = radius + "|" + color.join(",") + "|" + alpha;
    let s = glowCache.get(key);
    if (s) return s;
    const size = radius * 2;
    s = new PG.Surface([size, size], true);
    const steps = Math.max(3, Math.floor(radius / 2));
    for (let i = steps; i > 0; i--) {
      const cur_r = Math.trunc(radius * (i / steps)), norm = 1 - i / steps, a = Math.trunc(alpha * norm * norm);
      if (a > 0 && cur_r > 0) draw.circle(s, [color[0], color[1], color[2], a], [radius, radius], cur_r);
    }
    glowCache.set(key, s);
    return s;
  };
  T.draw_glow_circle = function (surface, center, radius, color, glow_radius, alpha) {
    if (glow_radius > radius) {
      const h = T.get_glow_circle_surface(glow_radius, color, alpha);
      surface.blit(h, [center[0] - glow_radius, center[1] - glow_radius]);
    }
    draw.circle(surface, color, center, radius);
    if (radius > 3) draw.circle(surface, T.WHITE, center, Math.max(1, Math.floor(radius / 3)));
  };

  T.draw_knurled_knob_face = function (surface, center, radius, teeth, base, hi, lo, deep) {
    teeth = teeth || 36; base = base || T.BRASS_BASE; hi = hi || T.BRASS_HIGHLIGHT; lo = lo || T.BRASS_SHADOW; deep = deep || T.BRASS_DEEP;
    const [cx, cy] = center;
    if (radius <= 4) { draw.circle(surface, base, center, radius); return; }
    const tooth = Math.max(2, Math.trunc(radius * 0.12)), inner = radius - tooth;
    for (let i = 0; i < teeth; i++) {
      const a0 = 2 * Math.PI * i / teeth, am = 2 * Math.PI * (i + 0.5) / teeth, a1 = 2 * Math.PI * (i + 1) / teeth;
      const p0 = [cx + inner * Math.cos(a0), cy + inner * Math.sin(a0)], pk = [cx + radius * Math.cos(am), cy + radius * Math.sin(am)], p1 = [cx + inner * Math.cos(a1), cy + inner * Math.sin(a1)];
      const ld = -Math.cos(am) - Math.sin(am);
      let c1, c2;
      if (ld > 0.1) { c1 = hi; c2 = base; } else if (ld < -0.3) { c1 = lo; c2 = deep; } else { c1 = base; c2 = lo; }
      draw.polygon(surface, c1, [center, p0, pk]); draw.polygon(surface, c2, [center, pk, p1]);
    }
    const r1 = Math.max(2, inner - 2);
    draw.circle(surface, deep, center, r1 + 1, 1); draw.circle(surface, hi, center, r1);
    const rf = Math.max(2, r1 - 3);
    draw.circle(surface, base, center, rf);
    if (rf > 8) for (let rg = 4; rg < rf - 2; rg += 4) { draw.circle(surface, lo, center, rg, 1); draw.circle(surface, hi, center, rg + 1, 1); }
    if (rf > 6) {
      const off = Math.max(1, Math.floor(rf / 4)), cr = Math.max(2, Math.floor(rf / 2));
      const sp = new PG.Surface([cr * 2, cr * 2], true);
      draw.circle(sp, [255, 245, 190, 70], [cr, cr], cr);
      surface.blit(sp, [cx - off - cr, cy - off - cr]);
    }
  };
  T.draw_led_arc = function (surface, center, radius, start_deg, span_deg, norm, color, track_color, segments, dot_radius) {
    track_color = track_color || T.ALUMINUM_GROOVE; segments = segments || 24; dot_radius = dot_radius || 2;
    norm = Math.max(0, Math.min(1, norm));
    const active = Math.round(norm * segments);
    for (let i = 0; i < segments; i++) {
      const a = (start_deg + i / Math.max(1, segments - 1) * span_deg) * Math.PI / 180;
      const px = Math.trunc(center[0] + radius * Math.cos(a)), py = Math.trunc(center[1] + radius * Math.sin(a));
      if (i < active) T.draw_glow_circle(surface, [px, py], dot_radius, color, dot_radius + 3, 120);
      else draw.circle(surface, track_color, [px, py], dot_radius);
    }
  };
  // a full-screen SRCALPHA scratch surface, as the views build their translucent layers on one
  let scratch = null;
  T.scratch = function (w, h) { if (!scratch || scratch.w !== w || scratch.h !== h) scratch = new PG.Surface([w, h], true); scratch.fill([0, 0, 0, 0]); return scratch; };
})();
