/*
 * AR Sandbox demo: a virtual sandbox that is coloured the way the projector paints the real one.
 *
 * Ported from the AR Sandbox repo (built on Oliver Kreylos's SARndbox, GPL-2):
 *   etc/ElectricStorm.cpt, EmeraldCircuit.cpt, CrimsonEclipse.cpt, ObsidianGold.cpt,
 *   PrismShock.cpt, Abyss.cpt, HeightColorMap.cpt   colour maps (elevation cm -> RGB), verbatim
 *   ElevationColorMap.cpp                            .cpt keys -> 256-entry linear map over [min,max]
 *   share/Shaders/SurfaceAddContourLines.fs          Kreylos's "thinnest possible" contour rule
 *   share/Shaders/SurfaceAddWaterColor.fs            water mix: min(depth * waterOpacity, 1),
 *                                                    specular pow(dot(n, L), 100) * reflection colour
 *   bin/electric-storm.sh, emerald-circuit.sh,
 *   abyss.sh, vanilla-default.sh                     per-world contour spacing + water colours
 *   tools/make-palettes.py water_colors()            water colours for the three worlds with no script
 *   tools/synth-kinect.cpp "islands" scene            elevation range of the starting terrain (now random noise; example data)
 *   etc/SARndbox.cfg sandBrushRadius/Rate             brush size 6 cm, 10 cm/s
 * Simplified: the water is a small "virtual pipes" flow on the CPU, not SARndbox's GPU
 * shallow-water (Saint-Venant) solver; the fish are simple drawn stand-ins for the
 * AI-generated creature sprites (not shipped: their source licences are mixed).
 */
(function () {
  "use strict";

  var SLUG = "ar-sandbox";
  var GW = 128, GH = 96;                 // height-field cells (4:3 like the 101.6 x 76.2 cm box)
  var BOX_W = 101.6, BOX_D = 76.2;       // cm, tools/synth-kinect.cpp
  var CELL = BOX_W / GW;                 // ~0.79 cm per cell
  var SCALE = 5;                         // canvas pixels per cell
  var RW = GW * SCALE, RH = GH * SCALE;  // 640 x 480 "projector" image
  var FLOOR = -10, TOP = 25;             // box floor / highest sand (cm)
  var WATER_OPACITY = 2.0;               // Sandbox.cpp default waterOpacity
  var BRUSH_R = 6.0, BRUSH_RATE = 10.0;  // etc/SARndbox.cfg

  // ---- Colour worlds (stops copied from etc/*.cpt; water from bin/*.sh water_profile) ----
  var WORLDS = [
    { id: "ElectricStorm", label: "Electric Storm", abyss: true, contour: 6.0,
      water: [0.16, 0.00, 0.37], refl: [0.63, 0.35, 0.94],
      cpt: [[-10, 5, 8, 30], [-8.3, 40, 0, 95], [-6.7, 10, 25, 120], [-5, 0, 75, 95], [-3.4, 110, 20, 220],
        [-1.8, 0, 130, 150], [-0.1, 0, 175, 170], [4, 110, 0, 230], [11, 255, 255, 0], [18, 255, 0, 200], [25, 255, 255, 255]] },
    { id: "EmeraldCircuit", label: "Emerald Circuit", abyss: true, contour: 5.0,
      water: [0.00, 0.18, 0.08], refl: [1.00, 0.35, 0.91],
      cpt: [[-10, 0, 12, 6], [-8.3, 0, 45, 20], [-6.7, 15, 35, 110], [-5, 0, 90, 35], [-3.4, 0, 85, 100],
        [-1.8, 0, 150, 55], [-0.1, 0, 190, 70], [4, 255, 0, 220], [11, 255, 200, 0], [18, 0, 90, 35], [25, 255, 255, 255]] },
    { id: "CrimsonEclipse", label: "Crimson Eclipse", abyss: false, contour: 5.0,
      water: [1.00, 0.961, 0.882], refl: [1.00, 0.605, 0.35],
      cpt: [[-10, 5, 0, 8], [-6.7, 255, 245, 225], [-5, 140, 0, 20], [-2.7, 250, 240, 220], [-1.7, 75, 0, 130],
        [-0.3, 255, 0, 190], [0, 255, 250, 235], [2, 255, 100, 0], [8, 255, 215, 0], [15, 170, 0, 25], [25, 255, 252, 240]] },
    { id: "ObsidianGold", label: "Obsidian Gold", abyss: false, contour: 5.0,
      water: [1.00, 0.918, 0.00], refl: [0.656, 0.35, 0.375],
      cpt: [[-10, 10, 5, 15], [-6.7, 255, 234, 0], [-5, 10, 15, 60], [-2.7, 255, 250, 235], [-1.7, 120, 0, 10],
        [-0.3, 255, 94, 0], [0, 255, 240, 180], [2, 120, 0, 10], [8, 255, 234, 0], [15, 0, 70, 60], [25, 255, 255, 245]] },
    { id: "PrismShock", label: "Prism Shock", abyss: false, contour: 5.0,
      water: [1.00, 1.00, 0.00], refl: [1.00, 0.35, 1.00],
      cpt: [[-10, 25, 0, 60], [-6.7, 255, 255, 0], [-5, 60, 0, 130], [-2.7, 255, 245, 0], [-1.7, 0, 80, 95],
        [-0.3, 255, 120, 0], [0, 255, 255, 255], [2, 255, 0, 255], [8, 50, 255, 0], [15, 140, 0, 120], [25, 255, 255, 255]] },
    { id: "Abyss", label: "The Abyss", abyss: true, contour: 10.0,
      water: [0.14, 0.00, 0.35], refl: [0.77, 0.53, 1.00],
      cpt: [[-10, 8, 0, 35], [-8.3, 35, 0, 90], [-6.7, 10, 25, 140], [-5, 0, 80, 160], [-3.4, 0, 120, 130],
        [-1.8, 0, 165, 150], [-0.1, 0, 185, 110], [4, 165, 70, 255], [11, 60, 225, 255], [18, 255, 60, 220], [25, 235, 240, 255]] },
    { id: "HeightColorMap", label: "Classic SARndbox", abyss: false, contour: 0.75,
      water: [0.00, 0.22, 0.95], refl: [0.82, 0.92, 1.00],
      cpt: [[-10, 0, 0, 0], [-8, 0, 0, 2], [-6, 9, 1, 29], [-4, 2, 9, 85], [-1, 13, 58, 184], [0, 0, 30, 15],
        [0.5, 2, 60, 9], [2, 49, 111, 9], [4, 170, 158, 27], [6, 223, 113, 8], [8, 219, 56, 4], [10, 192, 13, 6],
        [12, 153, 5, 21], [14, 121, 7, 66], [16, 79, 11, 107], [18, 49, 27, 149], [22, 49, 27, 149],
        [23.67, 255, 255, 255], [25, 255, 255, 255]] }
  ];

  // ElevationColorMap::load -> setColors(keys, colors, 256): 256 entries spaced evenly over
  // [first key, last key], linearly interpolated between the .cpt stops.
  function buildLut(cpt) {
    var lut = new Uint8Array(256 * 4), lo = cpt[0][0], hi = cpt[cpt.length - 1][0];
    for (var i = 0; i < 256; i++) {
      var e = lo + (hi - lo) * i / 255, s = 0;
      while (s < cpt.length - 2 && e > cpt[s + 1][0]) s++;
      var a = cpt[s], b = cpt[s + 1], t = (e - a[0]) / (b[0] - a[0]);
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      for (var c = 0; c < 3; c++) lut[i * 4 + c] = Math.round(a[c + 1] + (b[c + 1] - a[c + 1]) * t);
      lut[i * 4 + 3] = 255;
    }
    return { rgba: lut, lo: lo, hi: hi };
  }
  // Fine lookup that mimics GL_LINEAR sampling of the 256-texel 1D texture.
  var FINE = 2048;
  function buildFine(lut) {
    var f = new Uint8Array(FINE * 3);
    for (var i = 0; i < FINE; i++) {
      var p = i / (FINE - 1) * 255, i0 = Math.floor(p), i1 = Math.min(255, i0 + 1), t = p - i0;
      for (var c = 0; c < 3; c++) f[i * 3 + c] = Math.round(lut.rgba[i0 * 4 + c] * (1 - t) + lut.rgba[i1 * 4 + c] * t);
    }
    return f;
  }

  // ---- Starting terrain: tools/synth-kinect.cpp "islands" scene (example data) ----
  function smootherStep(x) { return x <= 0 ? 0 : x >= 1 ? 1 : x * x * x * (x * (x * 6 - 15) + 10); }
  function hermite(t, y0, m0, y1, m1) {
    var t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * y0 + (t3 - 2 * t2 + t) * m0 + (-2 * t3 + 3 * t2) * y1 + (t3 - t2) * m1;
  }
  function islandElevation(xc, yc, icx, icy) {
    var F = -10, PEAK = 13, SH = 9, PR = 2, SR = 7, RUN = 20, SLOPE = (SH - F) / RUN, ROUND = 6;
    var dx = xc - icx, dy = yc - icy, r = Math.sqrt(dx * dx + dy * dy);
    if (r < PR) return PEAK;
    if (r < SR) return PEAK + (SH - PEAK) * smootherStep((r - PR) / (SR - PR));
    var floorR = SR + RUN, roundStart = floorR - ROUND;
    if (r < roundStart) return SH - SLOPE * (r - SR);
    if (r < floorR) return hermite((r - roundStart) / ROUND, F + SLOPE * ROUND, -SLOPE * ROUND, F, 0);
    return F;
  }
  // Irregular hand-shaped terrain instead of the synth scene's three identical islands: fractal value
  // noise with a little domain warp, reseeded on every reset, in the same -10..14 cm range.
  // (islandElevation above is kept for reference to tools/synth-kinect.cpp.)
  var terrainSeed = (Math.random() * 4294967296) >>> 0;
  function hash2(ix, iy) {
    var h = (ix * 374761393 + iy * 668265263 + terrainSeed * 2246822519) >>> 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  function vnoise(x, y) {
    var ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
    var u = smootherStep(fx), v = smootherStep(fy);
    var a = hash2(ix, iy), b = hash2(ix + 1, iy), c = hash2(ix, iy + 1), d = hash2(ix + 1, iy + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  function fbm(x, y) {
    var s = 0, amp = 0.5, f = 1;
    for (var o = 0; o < 3; o++) { s += amp * vnoise(x * f, y * f); f *= 2.03; amp *= 0.5; }
    return s / 0.875;
  }
  function islandsElevation(xc, yc) {
    var halfW = BOX_W / 2, halfD = BOX_D / 2;
    var px = xc / 34, py = yc / 34;
    var wx = px + 0.8 * (fbm(px + 5.2, py + 1.3) - 0.5), wy = py + 0.8 * (fbm(px - 3.7, py + 8.1) - 0.5);
    var n = Math.min(1, Math.max(0, (fbm(wx, wy) - 0.28) / 0.5));
    var e = -10 + 23 * Math.pow(n, 1.25);
    var edge = Math.min(halfW - Math.abs(xc), halfD - Math.abs(yc));
    if (edge < 6) e = Math.max(e, edge < 1 ? 14 : 14 + (-10 - 14) * ((edge - 1) / 5));
    return e;
  }

  // ---- Shaders (WebGL path). Same maths as the 2D path below. ----
  var VS = "attribute vec2 aPos;void main(){gl_Position=vec4(aPos,0.0,1.0);}";
  var FS = [
    "precision highp float;",
    "uniform sampler2D uData;uniform sampler2D uSpec;uniform sampler2D uLut;",
    "uniform vec2 uGrid;uniform float uScale;uniform float uH;uniform float uFactor;",
    "uniform vec3 uWater;uniform vec3 uRefl;uniform vec2 uRange;uniform float uRaw;",
    "vec2 fetchC(vec2 c){c=clamp(c,vec2(0.0),uGrid-1.0);vec4 t=texture2D(uData,(c+0.5)/uGrid);",
    " return vec2((t.r*65280.0+t.g*255.0)/65535.0*60.0-20.0,(t.b*65280.0+t.a*255.0)/65535.0*40.0);}",
    "vec2 bil(vec2 p){vec2 i=floor(p);vec2 f=p-i;",
    " return mix(mix(fetchC(i),fetchC(i+vec2(1.0,0.0)),f.x),mix(fetchC(i+vec2(0.0,1.0)),fetchC(i+vec2(1.0,1.0)),f.x),f.y);}",
    "void main(){",
    " vec2 pix=vec2(gl_FragCoord.x-0.5,uH-gl_FragCoord.y-0.5);", // pixel index, row 0 at top
    " vec2 c0=bil(pix/uScale-0.5);vec2 c1=bil((pix+vec2(1.0,0.0))/uScale-0.5);",
    " vec2 c2=bil((pix+vec2(0.0,1.0))/uScale-0.5);vec2 c3=bil((pix+vec2(1.0,1.0))/uScale-0.5);",
    " float e=(c0.x+c1.x+c2.x+c3.x)*0.25;",
    " float t=clamp((e-uRange.x)/(uRange.y-uRange.x),0.0,1.0);",
    " if(uRaw>0.5){gl_FragColor=vec4(vec3(t),1.0);return;}",
    " vec4 base=texture2D(uLut,vec2(t*255.0/256.0+0.5/256.0,0.5));base.a=1.0;",
    // SurfaceAddContourLines.fs, "thinnest possible" variant
    " if(uFactor>0.0){",
    "  float k0=floor(c0.x*uFactor),k1=floor(c1.x*uFactor),k2=floor(c2.x*uFactor),k3=floor(c3.x*uFactor);",
    "  int m=0;int n=0;",
    "  if(k0!=k1){m+=1;n++;} if(k2!=k3){m+=2;n++;} if(k0!=k2){m+=4;n++;} if(k1!=k3){m+=8;n++;}",
    "  if(n>2||m==3||m==12||(n==2&&mod(pix.x+pix.y,2.0)==0.0)) base=vec4(0.0,0.0,0.0,1.0);",
    " }",
    // SurfaceAddWaterColor.fs (water part)
    " float w=(c0.y+c1.y+c2.y+c3.y)*0.25;",
    " if(w>1.0e-4){",
    "  float sp=texture2D(uSpec,((pix+0.5)/uScale)/uGrid).r;",
    "  vec4 wc=vec4(uWater+uRefl*sp,1.0);",
    "  base=mix(base,wc,min(w*" + WATER_OPACITY.toFixed(1) + ",1.0));",
    " }",
    " gl_FragColor=vec4(base.rgb,1.0);",
    "}"
  ].join("\n");

  var CSS = [
    ".rd-ar-sandbox{display:grid;gap:12px;color:var(--ink)}",
    ".rd-ar-sandbox .rd-ar-sandbox-tech{margin:0;font-size:13px;color:var(--ink-2)}",
    ".rd-ar-sandbox .rd-ar-sandbox-tech b{color:var(--ink);font-weight:600}",
    ".rd-ar-sandbox .rd-ar-sandbox-stage{position:relative;width:100%;aspect-ratio:4/3;background:#05060a;border-radius:10px;overflow:hidden;border:1px solid var(--line)}",
    ".rd-ar-sandbox .rd-ar-sandbox-stage canvas{position:absolute;inset:0;width:100%;height:100%;display:block}",
    ".rd-ar-sandbox .rd-ar-sandbox-top{touch-action:none;cursor:crosshair;outline:none}",
    ".rd-ar-sandbox .rd-ar-sandbox-stage:has(.rd-ar-sandbox-top:focus-visible){box-shadow:0 0 0 3px var(--accent)}",
    ".rd-ar-sandbox .rd-ar-sandbox-pill{position:absolute;left:8px;top:8px;padding:3px 10px;border-radius:999px;background:rgba(0,0,0,.6);color:#fff;font:600 13px/1.4 'Space Grotesk',Inter,sans-serif;pointer-events:none}",
    ".rd-ar-sandbox .rd-ar-sandbox-tag{position:absolute;right:8px;bottom:8px;padding:2px 8px;border-radius:999px;background:rgba(0,0,0,.6);color:#d8dbe2;font:11px/1.4 'JetBrains Mono',ui-monospace,monospace;pointer-events:none}",
    ".rd-ar-sandbox .rd-ar-sandbox-row{display:flex;flex-wrap:wrap;gap:6px;align-items:center}",
    ".rd-ar-sandbox .rd-ar-sandbox-lbl{font-size:12px;color:var(--ink-3);text-transform:uppercase;letter-spacing:.06em;margin-right:4px}",
    ".rd-ar-sandbox .rd-ar-sandbox-btn{font:inherit;font-size:14px;line-height:1.2;padding:7px 12px;min-height:36px;border-radius:999px;border:1px solid var(--line);background:var(--surface-2);color:var(--ink);cursor:pointer;display:inline-flex;align-items:center;gap:6px}",
    ".rd-ar-sandbox .rd-ar-sandbox-btn:hover{border-color:var(--ink-3)}",
    ".rd-ar-sandbox .rd-ar-sandbox-btn[aria-pressed=true]{background:var(--c,var(--accent));border-color:var(--c,var(--accent));color:var(--bg)}",
    ".rd-ar-sandbox .rd-ar-sandbox-btn:focus-visible{outline:2px solid var(--accent);outline-offset:2px}",
    ".rd-ar-sandbox .rd-ar-sandbox-sw{display:inline-block;width:28px;height:12px;border-radius:3px;border:1px solid rgba(0,0,0,.25)}",
    ".rd-ar-sandbox .rd-ar-sandbox-legend{display:grid;gap:3px}",
    ".rd-ar-sandbox .rd-ar-sandbox-bar{position:relative;height:12px;border-radius:3px;border:1px solid var(--line)}",
    ".rd-ar-sandbox .rd-ar-sandbox-sea{position:absolute;top:-3px;bottom:-3px;width:2px;background:var(--ink)}",
    ".rd-ar-sandbox .rd-ar-sandbox-ticks{display:flex;justify-content:space-between;font-size:12px;color:var(--ink-3);font-family:'JetBrains Mono',ui-monospace,monospace}",
    ".rd-ar-sandbox .rd-ar-sandbox-note{margin:0;font-size:12.5px;color:var(--ink-3)}",
    "@media (max-width:520px){.rd-ar-sandbox .rd-ar-sandbox-tag{display:none}.rd-ar-sandbox .rd-ar-sandbox-pill{font-size:11px;padding:1px 8px;left:5px;top:5px}}"
  ].join("\n");

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function mount(container) {
    if (!document.getElementById("rd-ar-sandbox-style")) {
      var st = document.createElement("style");
      st.id = "rd-ar-sandbox-style";
      st.textContent = CSS;
      document.head.appendChild(st);
    }
    var alive = true, raf = 0, last = 0;
    var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // ---- State ----
    var N = GW * GH;
    var B = new Float32Array(N), W = new Float32Array(N);
    var FL = new Float32Array(N), FR = new Float32Array(N), FT = new Float32Array(N), FB = new Float32Array(N);
    var SPEC = new Float32Array(N);
    var world = WORLDS[0], lut = null, fine = null;
    var tool = "pile", raw = false, waterOn = false, rainLeft = 0, dirty = true;
    var cursor = { x: GW / 2, y: GH / 2, show: false };
    var ptrDown = false, ptrInvert = false, keyDown = false;
    var fishPlaying = !reduced;
    var drops = [];

    function resetSand() {
      terrainSeed = (Math.random() * 4294967296) >>> 0;
      for (var y = 0; y < GH; y++) for (var x = 0; x < GW; x++) {
        var xc = ((x + 0.5) / GW - 0.5) * BOX_W, yc = (0.5 - (y + 0.5) / GH) * BOX_D;
        B[y * GW + x] = islandsElevation(xc, yc);
      }
      dirty = true;
    }
    function drain() {
      W.fill(0); FL.fill(0); FR.fill(0); FT.fill(0); FB.fill(0); SPEC.fill(0);
      waterOn = false; rainLeft = 0; drops.length = 0; dirty = true;
    }

    // ---- DOM ----
    var root = el("div", "rd-" + SLUG);
    var tech = el("p", "rd-ar-sandbox-tech");
    tech.innerHTML = "<b>Technique:</b> a height map coloured per pixel with the project's real colour-map files and Kreylos's contour-line rule from the GLSL shader, plus a simplified water flow.";
    root.appendChild(tech);

    var stage = el("div", "rd-ar-sandbox-stage");
    var top = el("canvas", "rd-ar-sandbox-top");
    top.width = RW; top.height = RH;
    top.tabIndex = 0;
    top.setAttribute("role", "img");
    top.setAttribute("aria-label", "Virtual sandbox. Drag to shape sand. Keyboard: arrow keys move the brush, hold Space or Enter to use the current tool.");
    var pill = el("div", "rd-ar-sandbox-pill");
    var tag = el("div", "rd-ar-sandbox-tag");
    root.appendChild(stage);

    var row1 = el("div", "rd-ar-sandbox-row");
    row1.appendChild(el("span", "rd-ar-sandbox-lbl", "Tool"));
    var toolBtns = {};
    [["pile", "Pile sand"], ["dig", "Dig"], ["pour", "Pour water"]].forEach(function (d) {
      var b = el("button", "rd-ar-sandbox-btn", d[1]);
      b.type = "button";
      b.addEventListener("click", function () { tool = d[0]; syncUi(); });
      toolBtns[d[0]] = b; row1.appendChild(b);
    });
    var rainBtn = el("button", "rd-ar-sandbox-btn", "Rain");
    var drainBtn = el("button", "rd-ar-sandbox-btn", "Drain");
    var resetBtn = el("button", "rd-ar-sandbox-btn", "Reset sand");
    var fishBtn = el("button", "rd-ar-sandbox-btn", "");
    var rawBtn = el("button", "rd-ar-sandbox-btn", "Show raw height map");
    [rainBtn, drainBtn, resetBtn, fishBtn, rawBtn].forEach(function (b) { b.type = "button"; });
    var row2 = el("div", "rd-ar-sandbox-row");
    row2.appendChild(el("span", "rd-ar-sandbox-lbl", "Water"));
    row2.appendChild(rainBtn); row2.appendChild(drainBtn);
    row2.appendChild(el("span", "rd-ar-sandbox-lbl", " View"));
    row2.appendChild(rawBtn); row2.appendChild(fishBtn); row2.appendChild(resetBtn);
    root.appendChild(row1); root.appendChild(row2);

    var row3 = el("div", "rd-ar-sandbox-row");
    row3.setAttribute("role", "group");
    row3.setAttribute("aria-label", "Colour world");
    row3.appendChild(el("span", "rd-ar-sandbox-lbl", "World"));
    var worldBtns = [];
    WORLDS.forEach(function (w) {
      var b = el("button", "rd-ar-sandbox-btn");
      b.type = "button";
      var sw = el("span", "rd-ar-sandbox-sw");
      sw.style.background = cptGradient(w.cpt);
      b.appendChild(sw);
      b.appendChild(document.createTextNode(w.label));
      b.addEventListener("click", function () { setWorld(w); });
      worldBtns.push(b); row3.appendChild(b);
    });
    root.appendChild(row3);

    var legend = el("div", "rd-ar-sandbox-legend");
    var bar = el("div", "rd-ar-sandbox-bar");
    var sea = el("div", "rd-ar-sandbox-sea");
    sea.style.left = ((0 - FLOOR) / (TOP - FLOOR) * 100) + "%";
    bar.appendChild(sea);
    var ticks = el("div", "rd-ar-sandbox-ticks");
    ticks.appendChild(el("span", null, "−10 cm (dug)"));
    ticks.appendChild(el("span", null, "0 sea level"));
    ticks.appendChild(el("span", null, "+25 cm (piled)"));
    legend.appendChild(bar); legend.appendChild(ticks);
    root.appendChild(legend);

    var note = el("p", "rd-ar-sandbox-note");
    root.appendChild(note);
    container.appendChild(root);

    function cptGradient(cpt) {
      var lo = cpt[0][0], hi = cpt[cpt.length - 1][0];
      return "linear-gradient(90deg," + cpt.map(function (s) {
        return "rgb(" + s[1] + "," + s[2] + "," + s[3] + ") " + ((s[0] - lo) / (hi - lo) * 100).toFixed(1) + "%";
      }).join(",") + ")";
    }

    // ---- Renderers ----
    var surf = null, renderer = null;
    function makeGL() {
      var c = document.createElement("canvas");
      c.width = RW; c.height = RH;
      var gl = null;
      try { gl = c.getContext("webgl", { antialias: false, alpha: false }) || c.getContext("experimental-webgl", { antialias: false, alpha: false }); } catch (e) { gl = null; }
      if (!gl) return null;
      var hp = gl.getShaderPrecisionFormat && gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT);
      if (!hp || hp.precision < 16) return null;
      function sh(type, src) {
        var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
        return s;
      }
      var prog;
      try {
        prog = gl.createProgram();
        gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS));
        gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
        gl.linkProgram(prog);
        if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
      } catch (e) { return null; }
      gl.useProgram(prog);
      var buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      var loc = gl.getAttribLocation(prog, "aPos");
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      function tex(unit, filter) {
        var t = gl.createTexture();
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, t);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        return t;
      }
      var tData = tex(0, gl.NEAREST), tSpec = tex(1, gl.LINEAR), tLut = tex(2, gl.LINEAR);
      function u(n) { return gl.getUniformLocation(prog, n); }
      gl.uniform1i(u("uData"), 0); gl.uniform1i(u("uSpec"), 1); gl.uniform1i(u("uLut"), 2);
      gl.uniform2f(u("uGrid"), GW, GH); gl.uniform1f(u("uScale"), SCALE); gl.uniform1f(u("uH"), RH);
      var uFactor = u("uFactor"), uWater = u("uWater"), uRefl = u("uRefl"), uRange = u("uRange"), uRaw = u("uRaw");
      var packed = new Uint8Array(N * 4), spec8 = new Uint8Array(N);
      gl.viewport(0, 0, RW, RH);
      var lost = false;
      c.addEventListener("webglcontextlost", function (ev) { ev.preventDefault(); lost = true; fallbackTo2D(); });
      return {
        canvas: c, name: "WebGL fragment shader",
        setWorld: function () {
          gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, tLut);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, lut.rgba);
          gl.uniform1f(uFactor, 1 / world.contour);
          gl.uniform3fv(uWater, world.water); gl.uniform3fv(uRefl, world.refl);
          gl.uniform2f(uRange, lut.lo, lut.hi);
        },
        draw: function () {
          if (lost) return;
          for (var i = 0; i < N; i++) {
            var e = Math.round((Math.min(40, Math.max(-20, B[i])) + 20) / 60 * 65535);
            var w = Math.round(Math.min(40, Math.max(0, W[i])) / 40 * 65535);
            var o = i * 4;
            packed[o] = e >> 8; packed[o + 1] = e & 255; packed[o + 2] = w >> 8; packed[o + 3] = w & 255;
            spec8[i] = Math.round(SPEC[i] * 255);
          }
          gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tData);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, GW, GH, 0, gl.RGBA, gl.UNSIGNED_BYTE, packed);
          gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tSpec);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, GW, GH, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, spec8);
          gl.uniform1f(uRaw, raw ? 1 : 0);
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        },
        destroy: function () {
          var ext = gl.getExtension("WEBGL_lose_context");
          if (ext && !lost) { lost = true; ext.loseContext(); }
        }
      };
    }

    function make2D() {
      var c = document.createElement("canvas");
      c.width = RW; c.height = RH;
      var ctx = c.getContext("2d");
      var img = ctx.createImageData(RW, RH), px = img.data;
      var CW = RW + 1, CH = RH + 1;
      // Precomputed bilinear indices for pixel corners (p = i/SCALE - 0.5) and centres.
      function axis(n, cells, centre) {
        var i0 = new Int32Array(n), i1 = new Int32Array(n), f = new Float32Array(n);
        for (var i = 0; i < n; i++) {
          var p = (i + (centre ? 0.5 : 0)) / SCALE - 0.5, fl = Math.floor(p);
          f[i] = p - fl;
          i0[i] = Math.min(cells - 1, Math.max(0, fl));
          i1[i] = Math.min(cells - 1, Math.max(0, fl + 1));
        }
        return { i0: i0, i1: i1, f: f };
      }
      var ax = axis(CW, GW, false), ay = axis(CH, GH, false), cx = axis(RW, GW, true), cy = axis(RH, GH, true);
      var cE = new Float32Array(CW * CH), cW = new Float32Array(CW * CH), cK = new Float64Array(CW * CH);
      function corners(src, dst) {
        for (var j = 0; j < CH; j++) {
          var r0 = ay.i0[j] * GW, r1 = ay.i1[j] * GW, fy = ay.f[j], o = j * CW;
          for (var i = 0; i < CW; i++) {
            var x0 = ax.i0[i], x1 = ax.i1[i], fx = ax.f[i];
            var a = src[r0 + x0] + (src[r0 + x1] - src[r0 + x0]) * fx;
            var b = src[r1 + x0] + (src[r1 + x1] - src[r1 + x0]) * fx;
            dst[o + i] = a + (b - a) * fy;
          }
        }
      }
      return {
        canvas: c, name: "Canvas 2D (CPU port of the shader)",
        setWorld: function () {},
        draw: function () {
          corners(B, cE);
          if (waterOn) corners(W, cW);
          var factor = 1 / world.contour, lo = lut.lo, span = lut.hi - lut.lo, n;
          for (n = 0; n < cE.length; n++) cK[n] = Math.floor(cE[n] * factor);
          var wr = world.water[0] * 255, wg = world.water[1] * 255, wb = world.water[2] * 255;
          var rr = world.refl[0] * 255, rg = world.refl[1] * 255, rb = world.refl[2] * 255;
          for (var y = 0; y < RH; y++) {
            var o0 = y * CW, o1 = o0 + CW, p = y * RW * 4;
            for (var x = 0; x < RW; x++, p += 4) {
              var a0 = o0 + x, a2 = o1 + x;
              var e = (cE[a0] + cE[a0 + 1] + cE[a2] + cE[a2 + 1]) * 0.25;
              var t = (e - lo) / span; t = t < 0 ? 0 : t > 1 ? 1 : t;
              var r, g, b;
              if (raw) { r = g = b = t * 255; px[p] = r; px[p + 1] = g; px[p + 2] = b; px[p + 3] = 255; continue; }
              var li = Math.round(t * (FINE - 1)) * 3;
              r = fine[li]; g = fine[li + 1]; b = fine[li + 2];
              // SurfaceAddContourLines.fs, thinnest-line variant
              var k0 = cK[a0], k1 = cK[a0 + 1], k2 = cK[a2], k3 = cK[a2 + 1], m = 0, ne = 0;
              if (k0 !== k1) { m += 1; ne++; }
              if (k2 !== k3) { m += 2; ne++; }
              if (k0 !== k2) { m += 4; ne++; }
              if (k1 !== k3) { m += 8; ne++; }
              if (ne > 2 || m === 3 || m === 12 || (ne === 2 && ((x + y) & 1) === 0)) { r = g = b = 0; }
              if (waterOn) {
                var w = (cW[a0] + cW[a0 + 1] + cW[a2] + cW[a2 + 1]) * 0.25;
                if (w > 1e-4) {
                  var X0 = cx.i0[x], X1 = cx.i1[x], fx = cx.f[x], R0 = cy.i0[y] * GW, R1 = cy.i1[y] * GW, fy = cy.f[y];
                  var s0 = SPEC[R0 + X0] + (SPEC[R0 + X1] - SPEC[R0 + X0]) * fx;
                  var s1 = SPEC[R1 + X0] + (SPEC[R1 + X1] - SPEC[R1 + X0]) * fx;
                  var sp = s0 + (s1 - s0) * fy;
                  var al = Math.min(w * WATER_OPACITY, 1);
                  r += (Math.min(255, wr + rr * sp) - r) * al;
                  g += (Math.min(255, wg + rg * sp) - g) * al;
                  b += (Math.min(255, wb + rb * sp) - b) * al;
                }
              }
              px[p] = r; px[p + 1] = g; px[p + 2] = b; px[p + 3] = 255;
            }
          }
          ctx.putImageData(img, 0, 0);
        },
        destroy: function () {}
      };
    }

    function install(r) {
      if (renderer) { renderer.destroy(); if (renderer.canvas.parentNode) renderer.canvas.parentNode.removeChild(renderer.canvas); }
      renderer = r;
      stage.insertBefore(r.canvas, stage.firstChild);
      r.setWorld();
      tag.textContent = r.name;
      dirty = true;
    }
    function fallbackTo2D() {
      if (!alive) return;
      install(make2D());
      schedule();
    }

    // ---- World switching ----
    function setWorld(w) {
      world = w;
      lut = buildLut(w.cpt);
      fine = buildFine(lut);
      bar.style.background = cptGradient(w.cpt);
      if (renderer) renderer.setWorld();
      dirty = true;
      syncUi();
      schedule();
    }

    function syncUi() {
      Object.keys(toolBtns).forEach(function (k) { toolBtns[k].setAttribute("aria-pressed", String(tool === k)); });
      worldBtns.forEach(function (b, i) { b.setAttribute("aria-pressed", String(WORLDS[i] === world)); });
      rawBtn.setAttribute("aria-pressed", String(raw));
      fishBtn.textContent = fishPlaying ? "Pause fish" : "Play fish";
      fishBtn.setAttribute("aria-pressed", String(fishPlaying));
      rainBtn.setAttribute("aria-pressed", String(rainLeft > 0));
      pill.textContent = raw ? "Raw height map (what the depth camera sees)" : world.label + (world.abyss ? " · abyss world" : "");
      note.textContent = "Colour map etc/" + world.id + ".cpt, contour every " + world.contour + " cm" +
        (world.id === "CrimsonEclipse" || world.id === "ObsidianGold" || world.id === "PrismShock" ? " (no world script in the repo; 5 cm assumed)" : "") +
        ". Starting terrain: random hills and hollows, new on every reset (example data, not a scan). " +
        "Water flow is simplified; fish are drawn stand-ins for the AI-generated creatures. Built on Oliver Kreylos's SARndbox.";
    }

    // ---- Sand brush (Gaussian, SARndbox.cfg sandBrushRadius 6 cm, sandBrushRate 10 cm/s) ----
    function applyBrush(mode, dt) {
      var rc = BRUSH_R / CELL, sig = rc / 2, reach = Math.ceil(rc * 1.2);
      var cx0 = cursor.x, cy0 = cursor.y;
      var x0 = Math.max(0, Math.floor(cx0 - reach)), x1 = Math.min(GW - 1, Math.ceil(cx0 + reach));
      var y0 = Math.max(0, Math.floor(cy0 - reach)), y1 = Math.min(GH - 1, Math.ceil(cy0 + reach));
      for (var y = y0; y <= y1; y++) for (var x = x0; x <= x1; x++) {
        var dx = x + 0.5 - cx0, dy = y + 0.5 - cy0, g = Math.exp(-(dx * dx + dy * dy) / (2 * sig * sig));
        if (g < 0.01) continue;
        var i = y * GW + x;
        if (mode === "pile") B[i] = Math.min(TOP, B[i] + BRUSH_RATE * dt * g);
        else if (mode === "dig") B[i] = Math.max(FLOOR, B[i] - BRUSH_RATE * dt * g);
        else { W[i] += 4 * dt * g; waterOn = true; }
      }
      dirty = true;
    }

    // ---- Simplified water: virtual-pipes flow on the height field, reflecting box walls ----
    var G = 30, DAMP = 0.96, EVAP = 0.03;
    function stepWater(dt) {
      var k = dt * G, x, y, i, maxW = 0;
      for (y = 0; y < GH; y++) for (x = 0; x < GW; x++) {
        i = y * GW + x;
        var wi = W[i];
        if (wi <= 0) { FL[i] = FR[i] = FT[i] = FB[i] = 0; continue; }
        var h = B[i] + wi;
        var fl = x > 0 ? Math.max(0, FL[i] * DAMP + k * (h - B[i - 1] - W[i - 1])) : 0;
        var fr = x < GW - 1 ? Math.max(0, FR[i] * DAMP + k * (h - B[i + 1] - W[i + 1])) : 0;
        var ft = y > 0 ? Math.max(0, FT[i] * DAMP + k * (h - B[i - GW] - W[i - GW])) : 0;
        var fb = y < GH - 1 ? Math.max(0, FB[i] * DAMP + k * (h - B[i + GW] - W[i + GW])) : 0;
        var sum = (fl + fr + ft + fb) * dt;
        if (sum > wi) { var s = wi / sum; fl *= s; fr *= s; ft *= s; fb *= s; }
        FL[i] = fl; FR[i] = fr; FT[i] = ft; FB[i] = fb;
      }
      for (y = 0; y < GH; y++) for (x = 0; x < GW; x++) {
        i = y * GW + x;
        var inflow = (x > 0 ? FR[i - 1] : 0) + (x < GW - 1 ? FL[i + 1] : 0) + (y > 0 ? FB[i - GW] : 0) + (y < GH - 1 ? FT[i + GW] : 0);
        var nw = W[i] + dt * (inflow - FL[i] - FR[i] - FT[i] - FB[i]) - EVAP * dt;
        W[i] = nw > 0 ? nw : 0;
        if (W[i] > maxW) maxW = W[i];
      }
      if (maxW < 0.002) { drain(); return; }
      dirty = true;
    }
    // Per-cell specular term from the water surface normal (SurfaceAddWaterColor.fs).
    var LX = 0.075 / Math.sqrt(1.01125), LZ = 1 / Math.sqrt(1.01125);
    // The surface is box-filtered (3x3) first: the pow(.,100) term is very sensitive to the
    // cell-scale ripples of this coarse CPU flow, which the real GPU solver does not have.
    var SURF = new Float32Array(N), TMP = new Float32Array(N);
    function computeSpec() {
      var x, y, i;
      for (i = 0; i < N; i++) SURF[i] = B[i] + W[i];
      for (y = 0; y < GH; y++) for (x = 0; x < GW; x++) {
        i = y * GW + x;
        TMP[i] = (SURF[x > 0 ? i - 1 : i] + SURF[i] + SURF[x < GW - 1 ? i + 1 : i]) / 3;
      }
      for (y = 0; y < GH; y++) for (x = 0; x < GW; x++) {
        i = y * GW + x;
        SURF[i] = (TMP[y > 0 ? i - GW : i] + TMP[i] + TMP[y < GH - 1 ? i + GW : i]) / 3;
      }
      for (y = 0; y < GH; y++) for (x = 0; x < GW; x++) {
        i = y * GW + x;
        if (W[i] <= 0) { SPEC[i] = 0; continue; }
        var l = x > 0 ? i - 1 : i, r = x < GW - 1 ? i + 1 : i, u = y > 0 ? i - GW : i, d = y < GH - 1 ? i + GW : i;
        var nx = (SURF[l] - SURF[r]) * CELL, ny = (SURF[d] - SURF[u]) * CELL, nz = 2 * CELL * CELL;
        var len = Math.sqrt(nx * nx + ny * ny + nz * nz);
        var dp = (nx * LX + ny * LX + nz * LZ) / len;
        SPEC[i] = dp > 0 ? Math.pow(dp, 100) : 0;
      }
    }

    // ---- Fish: stay in cells that are below sea level or under real water ----
    function nav(x, y) {
      if (x < 0 || y < 0 || x >= GW || y >= GH) return false;
      var i = (y | 0) * GW + (x | 0);
      return B[i] < -1.0 || W[i] > 0.8;
    }
    var fish = [];
    var FISH_COLORS = ["#ffe9a8", "#bff3ff", "#ffc2e6", "#c9ffc4", "#ffd0a8", "#e3d4ff"];
    function spawn(f) {
      for (var tries = 0; tries < 400; tries++) {
        var x = 2 + Math.random() * (GW - 4), y = 2 + Math.random() * (GH - 4);
        if (nav(x, y)) { f.x = x; f.y = y; f.a = Math.random() * Math.PI * 2; f.stuck = 0; f.alpha = 0; return true; }
      }
      f.alpha = 0; f.hidden = true; return false;
    }
    for (var fi = 0; fi < 8; fi++) {
      var f = { kind: fi === 0 ? "whale" : "fish", color: FISH_COLORS[fi % FISH_COLORS.length], phase: Math.random() * 6,
        speed: fi === 0 ? 3.2 : 5 + Math.random() * 4, size: fi === 0 ? 7 : 2.2 + Math.random() * 0.8 };
      fish.push(f);
    }
    function updateFish(dt) {
      for (var n = 0; n < fish.length; n++) {
        var f = fish[n];
        if (f.hidden) { if (Math.random() < dt) { f.hidden = false; spawn(f); } continue; }
        f.phase += dt * (f.kind === "whale" ? 4 : 9);
        f.a += (Math.random() - 0.5) * 1.6 * dt;
        if (!nav(f.x, f.y)) {
          f.stuck += dt;
          if (f.stuck > 0.5) { f.alpha -= dt * 3; if (f.alpha <= 0) spawn(f); }
          continue;
        }
        f.stuck = 0; f.alpha = Math.min(1, f.alpha + dt * 2);
        var look = f.size * 0.9 + 1.5;
        if (!nav(f.x + Math.cos(f.a) * look, f.y + Math.sin(f.a) * look)) {
          var turns = [0.5, -0.5, 1.0, -1.0, 1.6, -1.6, 2.3, -2.3, Math.PI], ok = false;
          for (var t = 0; t < turns.length; t++) {
            var na = f.a + turns[t];
            if (nav(f.x + Math.cos(na) * look, f.y + Math.sin(na) * look)) { f.a = na; ok = true; break; }
          }
          if (!ok) continue;
        }
        f.x += Math.cos(f.a) * f.speed * dt;
        f.y += Math.sin(f.a) * f.speed * dt;
      }
    }

    // ---- Overlay: fish, rain, brush ring ----
    var octx = top.getContext("2d");
    function drawOverlay() {
      octx.clearRect(0, 0, RW, RH);
      if (!raw) {
        for (var n = 0; n < fish.length; n++) {
          var f = fish[n];
          if (f.hidden || f.alpha <= 0) continue;
          octx.save();
          octx.globalAlpha = f.alpha * 0.92;
          octx.translate(f.x * SCALE, f.y * SCALE);
          octx.rotate(f.a);
          var L = f.size * SCALE, wig = Math.sin(f.phase) * 0.35;
          octx.fillStyle = f.kind === "whale" ? "#aebfd2" : f.color;
          octx.strokeStyle = "rgba(0,0,0,.55)";
          octx.lineWidth = 1;
          octx.beginPath();
          octx.ellipse(0, 0, L * 0.5, L * (f.kind === "whale" ? 0.17 : 0.2), 0, 0, Math.PI * 2);
          octx.fill(); octx.stroke();
          octx.beginPath();
          octx.moveTo(-L * 0.45, 0);
          octx.lineTo(-L * 0.75, -L * 0.2 + wig * L * 0.2);
          octx.lineTo(-L * 0.75, L * 0.2 + wig * L * 0.2);
          octx.closePath();
          octx.fill(); octx.stroke();
          octx.fillStyle = "#111";
          octx.beginPath();
          octx.arc(L * 0.3, -L * 0.06, Math.max(1, L * 0.045), 0, Math.PI * 2);
          octx.fill();
          octx.restore();
        }
      }
      if (rainLeft > 0) {
        octx.strokeStyle = "rgba(200,225,255,.7)";
        octx.lineWidth = 1;
        octx.beginPath();
        for (var d = 0; d < 90; d++) {
          var rx = Math.random() * RW, ry = Math.random() * RH;
          octx.moveTo(rx, ry); octx.lineTo(rx - 3, ry + 10);
        }
        octx.stroke();
      }
      if (cursor.show) {
        octx.strokeStyle = tool === "dig" ? "rgba(255,120,120,.9)" : tool === "pour" ? "rgba(140,200,255,.9)" : "rgba(255,255,255,.9)";
        octx.lineWidth = 2;
        octx.setLineDash([6, 5]);
        octx.beginPath();
        octx.arc(cursor.x * SCALE, cursor.y * SCALE, BRUSH_R / CELL * SCALE, 0, Math.PI * 2);
        octx.stroke();
        octx.setLineDash([]);
      }
    }

    // ---- Main loop ----
    function schedule() {
      if (!raf && alive && !document.hidden) raf = requestAnimationFrame(frame);
    }
    function frame(t) {
      raf = 0;
      if (!alive) return;
      var dt = last ? Math.min(0.05, (t - last) / 1000) : 1 / 60;
      last = t;
      var busy = false;
      if ((ptrDown || keyDown) && !raw) {
        var mode = tool;
        if (ptrInvert) mode = tool === "dig" ? "pile" : tool === "pile" ? "dig" : tool;
        applyBrush(mode, dt);
        busy = true;
      }
      if (rainLeft > 0) {
        rainLeft -= dt;
        for (var i = 0; i < N; i++) W[i] += 0.6 * dt * (0.5 + Math.random());
        waterOn = true;
        if (rainLeft <= 0) syncUi();
        busy = true;
      }
      if (waterOn) {
        for (var s = 0; s < 4 && waterOn; s++) stepWater(dt / 4);
        if (waterOn) computeSpec();
        busy = busy || waterOn;
      }
      if (dirty && renderer) { renderer.draw(); dirty = false; }
      if (fishPlaying) { updateFish(dt); busy = true; }
      drawOverlay();
      if (busy) schedule(); else last = 0;
    }

    // ---- Input ----
    function toCell(ev) {
      var r = top.getBoundingClientRect();
      cursor.x = Math.max(0, Math.min(GW, (ev.clientX - r.left) / r.width * GW));
      cursor.y = Math.max(0, Math.min(GH, (ev.clientY - r.top) / r.height * GH));
    }
    function onDown(ev) {
      if (ev.button !== 0 && ev.button !== 2) return;
      ev.preventDefault();
      top.focus({ preventScroll: true });
      try { top.setPointerCapture(ev.pointerId); } catch (e) { /* ignore */ }
      toCell(ev);
      ptrDown = true; ptrInvert = ev.button === 2 || ev.shiftKey; cursor.show = true;
      schedule();
    }
    function onMove(ev) { toCell(ev); cursor.show = true; if (ptrDown) ptrInvert = ptrInvert || ev.shiftKey; schedule(); }
    function onUp() { ptrDown = false; ptrInvert = false; schedule(); }
    function onLeave(ev) { if (!ptrDown && ev.pointerType === "mouse") { cursor.show = false; schedule(); } }
    function onCtx(ev) { ev.preventDefault(); }
    function onKey(ev) {
      var step = ev.shiftKey ? 4 : 1.5, handled = true;
      if (ev.key === "ArrowLeft") cursor.x = Math.max(0, cursor.x - step);
      else if (ev.key === "ArrowRight") cursor.x = Math.min(GW, cursor.x + step);
      else if (ev.key === "ArrowUp") cursor.y = Math.max(0, cursor.y - step);
      else if (ev.key === "ArrowDown") cursor.y = Math.min(GH, cursor.y + step);
      else if (ev.key === " " || ev.key === "Enter") keyDown = true;
      else handled = false;
      if (handled) { ev.preventDefault(); cursor.show = true; schedule(); }
    }
    function onKeyUp(ev) { if (ev.key === " " || ev.key === "Enter") { keyDown = false; schedule(); } }
    function onBlur() { keyDown = false; if (!ptrDown) cursor.show = false; schedule(); }
    function onFocus() { cursor.show = true; schedule(); }
    function onVis() { if (!document.hidden) { last = 0; schedule(); } }
    top.addEventListener("pointerdown", onDown);
    top.addEventListener("pointermove", onMove);
    top.addEventListener("pointerup", onUp);
    top.addEventListener("pointercancel", onUp);
    top.addEventListener("pointerleave", onLeave);
    top.addEventListener("contextmenu", onCtx);
    top.addEventListener("keydown", onKey);
    top.addEventListener("keyup", onKeyUp);
    top.addEventListener("blur", onBlur);
    top.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVis);

    rainBtn.addEventListener("click", function () { rainLeft = 2.5; waterOn = true; syncUi(); schedule(); });
    drainBtn.addEventListener("click", function () { drain(); syncUi(); schedule(); });
    resetBtn.addEventListener("click", function () { resetSand(); fish.forEach(function (f) { if (!nav(f.x, f.y)) spawn(f); }); schedule(); });
    fishBtn.addEventListener("click", function () { fishPlaying = !fishPlaying; syncUi(); schedule(); });
    rawBtn.addEventListener("click", function () { raw = !raw; dirty = true; syncUi(); schedule(); });

    // ---- Start ----
    resetSand();
    fish.forEach(spawn);
    fish.forEach(function (f) { f.alpha = 1; });
    stage.appendChild(top); stage.appendChild(pill); stage.appendChild(tag);
    setWorld(WORLDS[0]);
    install(makeGL() || make2D());
    syncUi();
    schedule();

    return function cleanup() {
      alive = false;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      document.removeEventListener("visibilitychange", onVis);
      top.removeEventListener("pointerdown", onDown);
      top.removeEventListener("pointermove", onMove);
      top.removeEventListener("pointerup", onUp);
      top.removeEventListener("pointercancel", onUp);
      top.removeEventListener("pointerleave", onLeave);
      top.removeEventListener("contextmenu", onCtx);
      top.removeEventListener("keydown", onKey);
      top.removeEventListener("keyup", onKeyUp);
      top.removeEventListener("blur", onBlur);
      top.removeEventListener("focus", onFocus);
      if (renderer) renderer.destroy();
      if (root.parentNode) root.parentNode.removeChild(root);
    };
  }

  window.ResumeDash.registerDemo(7, {
    title: "Sculpt sand, watch the projector paint it",
    blurb: "Drag to pile or dig sand; the height map is coloured live by elevation with contour lines, using the project's real colour worlds and the contour rule from Oliver Kreylos's SARndbox shaders. Rain adds water that flows downhill and pools (a simplified flow model, not the real shallow-water solver).",
    source: "share/Shaders/SurfaceAddContourLines.fs, share/Shaders/SurfaceAddWaterColor.fs, etc/*.cpt, bin/*.sh, tools/synth-kinect.cpp",
    mount: mount
  });
})();
