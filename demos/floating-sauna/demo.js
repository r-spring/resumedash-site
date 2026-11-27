/*
 * Floating sauna: live parametric floor plan with checked layout constraints.
 *
 * Ported from the floating-sauna design repo (browser re-implementation, no z3):
 *   - src/floatsauna/recipe/variants/V5_design_pass.yaml   default design (platform + room rectangles)
 *   - scripts/z3_prove/kycmb3_plan.py                      single-source plan loader + sauna fit-out
 *                                                           (bench banks, heaters, door landing)
 *   - src/floatsauna/recipe/rules.yaml                     rule ids, thresholds and statements
 *   - src/floatsauna/recipe_prove/encode/*.py              z3 encodings (containment, separation,
 *                                                           adjacency R-SVC-06, door landing R-SAU-09)
 * In the real project these rules are validated geometrically and proved with the z3 SMT solver;
 * here each one is a plain JavaScript check on axis-aligned rectangles.
 */
(function () {
  "use strict";
  var SLUG = "floating-sauna";
  var P = ".rd-" + SLUG;

  // ---- Default design: V5_design_pass.yaml (feet, origin at platform south-west corner) ----
  // Parameterised so that the defaults reproduce the declared V5 rectangles exactly:
  //   SAU 20x13 @ (0,9)   ILG 14x13 @ (24,9)   XLG 12x13 @ (38,9)
  //   SVC 14x8  @ (6,1)   LOB 14x8  @ (24,1)   RFD 8x8   @ (38,1)   PLG 8x8 outboard @ (0,28.7)
  var DEFAULTS = {
    W: 50.0, D: 28.7, sw: 20, sd: 13, link: 4, lw: 14, xw: 12, bw: 14, vw: 14, row: 8
  };
  var SOUTH_MARGIN = 1.0;   // V5: entry row starts at y = 1.0
  var WEST_DECK = 6.0;      // V5: SVC starts at x = 6.0 (DCK arrival patch 6 x 9 at the origin)
  var STAIR = 8.0;          // RFD and PLG are 8 x 8 ft in V5
  var CAP = 1500;           // R-PLT-01 cap_ft2

  var SLIDERS = [
    ["W", "Platform width", 40, 60, 0.5],
    ["D", "Platform depth", 22, 36, 0.1],
    ["sw", "Sauna width", 8, 26, 0.5],
    ["sd", "Sauna depth", 8, 18, 0.5],
    ["link", "Covered link (sauna door landing)", 0, 8, 0.5],
    ["lw", "Interior lounge width", 8, 20, 0.5],
    ["xw", "Covered seating width", 0, 16, 0.5],
    ["bw", "Lobby width", 8, 18, 0.5],
    ["vw", "Service / change width", 8, 20, 0.5],
    ["row", "Entry row depth", 6, 12, 0.5]
  ];

  var ROOMS = {
    SAU: { name: "Sauna", kind: "wet", enclosed: true },
    ILG: { name: "Lounge", kind: "dry", enclosed: true },
    XLG: { name: "Covered seating", kind: "open", enclosed: false },
    LOB: { name: "Lobby", kind: "circ", enclosed: true },
    SVC: { name: "Service / change", kind: "svc", enclosed: true },
    RFD: { name: "Roof stair", kind: "stair", enclosed: true },
    PLG: { name: "Plunge", kind: "plunge", enclosed: false }
  };

  function layout(p) {
    var y0 = SOUTH_MARGIN, yr = SOUTH_MARGIN + p.row;
    var ilgX = p.sw + p.link;
    var r = {};
    r.SAU = [0, yr, p.sw, yr + p.sd];
    r.ILG = [ilgX, yr, ilgX + p.lw, yr + p.sd];
    r.XLG = [ilgX + p.lw, yr, ilgX + p.lw + p.xw, yr + p.sd];
    r.SVC = [WEST_DECK, y0, WEST_DECK + p.vw, y0 + p.row];
    r.LOB = [ilgX, y0, ilgX + p.bw, y0 + p.row];
    r.RFD = [ilgX + p.bw, y0, ilgX + p.bw + STAIR, y0 + STAIR];
    r.PLG = [0, p.D, STAIR, p.D + STAIR]; // outboard, in the water off the north edge
    if (p.xw <= 0) delete r.XLG;
    return r;
  }

  // ---- geometry helpers ----
  var E = 1e-6;
  function area(b) { return (b[2] - b[0]) * (b[3] - b[1]); }
  function overlapArea(a, b) {
    var w = Math.min(a[2], b[2]) - Math.max(a[0], b[0]);
    var h = Math.min(a[3], b[3]) - Math.max(a[1], b[1]);
    return w > 0 && h > 0 ? w * h : 0;
  }
  function inside(b, W, D) { return b[0] >= -E && b[1] >= -E && b[2] <= W + E && b[3] <= D + E; }
  // R-SVC-06 port (encode/adjacency.py): gap <= max_gap and shared edge >= min_shared on some side
  function adjacency(a, b) {
    var best = { gap: Infinity, shared: 0 };
    function ov(a0, a1, b0, b1) { return Math.min(a1, b1) - Math.max(a0, b0); }
    var cand = [
      [b[0] - a[2], ov(a[1], a[3], b[1], b[3])], [a[0] - b[2], ov(a[1], a[3], b[1], b[3])],
      [b[1] - a[3], ov(a[0], a[2], b[0], b[2])], [a[1] - b[3], ov(a[0], a[2], b[0], b[2])]
    ];
    cand.forEach(function (c) {
      if (c[0] >= -E && (c[0] < best.gap - E || (Math.abs(c[0] - best.gap) < E && c[1] > best.shared))) {
        best = { gap: c[0], shared: c[1] };
      }
    });
    return best;
  }

  // R-PLT-06 port: sample the boundary every 0.5 ft; a sample is covered when the 4 ft band
  // straight inboard from it is clear of every enclosed room (open covered seating does not block).
  function deckBand(p, r) {
    var obst = ["SAU", "ILG", "LOB", "SVC", "RFD"].map(function (k) { return r[k]; });
    var W = p.W, D = p.D, BAND = 4, STEP = 0.5;
    var edges = [[0, 0, W, 0, 0, 1], [W, 0, W, D, -1, 0], [W, D, 0, D, 0, -1], [0, D, 0, 0, 1, 0]];
    var tot = 0, ok = 0, segs = [];
    edges.forEach(function (e) {
      var L = Math.hypot(e[2] - e[0], e[3] - e[1]), n = Math.max(1, Math.round(L / STEP));
      for (var i = 0; i < n; i++) {
        var t = (i + 0.5) / n, px = e[0] + (e[2] - e[0]) * t, py = e[1] + (e[3] - e[1]) * t;
        var qx = px + BAND * e[4], qy = py + BAND * e[5];
        var x0 = Math.min(px, qx), x1 = Math.max(px, qx), y0 = Math.min(py, qy), y1 = Math.max(py, qy);
        var hit = obst.some(function (b) {
          return b[0] < x1 - E && b[2] > x0 + E && b[1] < y1 - E && b[3] > y0 + E;
        });
        tot += L / n; if (!hit) ok += L / n;
        segs.push([e[0] + (e[2] - e[0]) * i / n, e[1] + (e[3] - e[1]) * i / n,
          e[0] + (e[2] - e[0]) * (i + 1) / n, e[1] + (e[3] - e[1]) * (i + 1) / n, !hit]);
      }
    });
    return { frac: tot ? ok / tot : 0, segs: segs };
  }

  // Sauna fit-out, ported from kycmb3_plan._sau_items: bank A (3 tiers x 1.9 ft) runs the room
  // depth on the west wall, bank B (3 tiers) runs (width - 6 ft) on the north wall leaving a
  // cross-aisle; two 1.75 ft heaters and a 4 x 3 ft inner door landing sit in the remaining floor.
  var TIER = 1.9, TIERS = 3, HEATER = 1.75;
  function sauna(b) {
    var w = b[2] - b[0], d = b[3] - b[1], bank = TIER * TIERS;
    var runA = d, runB = Math.max(4, w - 6);
    var fits = w - bank >= runB - E && d >= bank;
    var clearW = w - bank, clearD = d - bank;
    var clear = clearW > 0 && clearD > 0 ? clearW * clearD - 2 * HEATER * HEATER - 4 * 3 : 0;
    return { w: w, d: d, bank: bank, runA: runA, runB: runB, fits: fits,
      fronts: fits ? TIERS * (runA + runB) : 0, clearW: clearW, clearD: clearD, clear: clear };
  }

  function f1(v) { return (Math.round(v * 10) / 10).toLocaleString("en-US"); }
  function f0(v) { return Math.round(v).toLocaleString("en-US"); }
  function ftin(v) {
    var neg = v < 0; v = Math.abs(v);
    var ft = Math.floor(v + 1e-9), inch = Math.round((v - ft) * 12);
    if (inch === 12) { ft += 1; inch = 0; }
    return (neg ? "-" : "") + ft + "'" + (inch ? "-" + inch + '"' : "");
  }

  function checks(p, r) {
    var out = [];
    var sau = sauna(r.SAU);
    // R-PLT-01: gross plan area plus outboard projection (PLG 8x8 in the water) <= 1,500 ft2
    var gross = p.W * p.D + STAIR * STAIR;
    out.push({ id: "R-PLT-01", text: "Platform area plus 64 ft² outboard plunge stair ≤ 1,500 ft²",
      val: f1(gross) + " ft²", ok: gross <= CAP + 1e-5, bad: [] });
    // R-PLT-05: rooms inside the outline, no pairwise overlap beyond 0.01 ft2
    var ids = ["SAU", "ILG", "XLG", "LOB", "SVC", "RFD"].filter(function (k) { return r[k]; });
    var bad = [], worst = 0;
    ids.forEach(function (k) { if (!inside(r[k], p.W, p.D)) bad.push(k); });
    for (var i = 0; i < ids.length; i++) for (var j = i + 1; j < ids.length; j++) {
      var o = overlapArea(r[ids[i]], r[ids[j]]);
      if (o > 0.01) { bad.push(ids[i], ids[j]); worst = Math.max(worst, o); }
    }
    var outside = ids.filter(function (k) { return !inside(r[k], p.W, p.D); });
    out.push({ id: "R-PLT-05", text: "Every room inside the platform outline, no overlaps",
      val: bad.length ? (outside.length ? outside.join(", ") + " outside" : "") +
        (worst ? (outside.length ? "; " : "") + f1(worst) + " ft² overlap" : "") : "all contained",
      ok: !bad.length, bad: bad });
    // R-PLT-06
    var band = deckBand(p, r);
    out.push({ id: "R-PLT-06", text: "4 ft clear deck band along ≥ 2/3 of the platform edge",
      val: f0(band.frac * 100) + "% of edge", ok: band.frac >= 0.667, bad: [], band: band });
    // R-SAU-04
    out.push({ id: "R-SAU-04", text: "Three bench tiers seat 20 at 42 in: front runs ≥ 70 ft",
      val: sau.fits ? f1(sau.fronts) + " ft" : "benches do not fit", ok: sau.fits && sau.fronts >= 70 - E, bad: ["SAU"] });
    // R-SAU-05
    var minAxis = Math.min(sau.clearW, sau.clearD);
    out.push({ id: "R-SAU-05", text: "Sauna clear floor ≥ 65 ft², ≥ 5 ft across, after benches, heaters, door",
      val: (sau.clear > 0 ? f1(sau.clear) : "0") + " ft², " + f1(Math.max(0, minAxis)) + " ft",
      ok: sau.clear >= 65 - E && minAxis >= 5 - E, bad: ["SAU"] });
    // R-SAU-09: 4 ft unobstructed landing outside the sauna door (east wall, onto the covered link)
    out.push({ id: "R-SAU-09", text: "4 ft clear landing outside the sauna door",
      val: f1(p.link) + " ft", ok: p.link >= 4 - E, bad: ["SAU", "ILG"] });
    // R-SVC-06: SVC shares >= 4 ft of wall with SAU, or lies within 1 ft
    var adj = adjacency(r.SVC, r.SAU);
    out.push({ id: "R-SVC-06", text: "Service room shares ≥ 4 ft of wall with the sauna (short heater feed)",
      val: f1(Math.max(0, adj.shared)) + " ft shared", ok: adj.gap <= 1 + E && adj.shared >= 4 - E, bad: ["SVC", "SAU"] });
    // R-LOB-01 / R-SVC-01: 100..120 ft2 bands
    var la = area(r.LOB), va = area(r.SVC);
    out.push({ id: "R-LOB-01", text: "Lobby area 100–120 ft²", val: f1(la) + " ft²",
      ok: la >= 100 - 1e-5 && la <= 120 + 1e-5, bad: ["LOB"] });
    out.push({ id: "R-SVC-01", text: "Service / mechanical area 100–120 ft²", val: f1(va) + " ft²",
      ok: va >= 100 - 1e-5 && va <= 120 + 1e-5, bad: ["SVC"] });
    // R-XLG-01: a real covered-seating footprint exists
    out.push({ id: "R-XLG-01", text: "Exterior covered seating has a real footprint",
      val: r.XLG ? f1(area(r.XLG)) + " ft²" : "none", ok: !!r.XLG && area(r.XLG) > 0, bad: [] });
    // R-SAU-02 is SOFT (owner ruling R1): reported against the 260 ft2 reference, never a gate
    var sa = area(r.SAU), dev = sa - 260;
    out.push({ id: "R-SAU-02", text: "Sauna area vs 260 ft² reference (advisory, not a gate)",
      val: f1(sa) + " ft² (" + (dev >= 0 ? "+" : "") + f1(dev) + ")", ok: Math.abs(dev) <= 13, soft: true, bad: [] });
    out.forEach(function (c) { if (c.ok) c.bad = []; });
    return out;
  }

  var CSS = [
    P + "{display:grid;gap:14px;font-size:14px}",
    P + " .fs-plan{background:var(--surface-2);border:1px solid var(--line);border-radius:12px;overflow:hidden;position:relative}",
    P + " .fs-plan svg{display:block;width:100%;height:auto}",
    P + " .fs-hint{margin:0;color:var(--ink-2);font-size:13px}",
    P + " .fs-hint b{color:var(--ink);font-weight:600}",
    P + " .fs-legend{margin:-6px 0 0;font-size:12px;color:var(--ink-3);line-height:1.45}",
    P + " .fs-sw{display:inline-block;width:14px;height:4px;vertical-align:middle;border-radius:1px}",
    P + " .fs-sw-ok{background:#2f8a5b}",
    P + " .fs-sw-no{background:var(--accent)}",
    P + " .fs-cols{display:grid;gap:14px;grid-template-columns:1fr}",
    "@media (min-width:640px){" + P + " .fs-cols{grid-template-columns:minmax(0,1fr) minmax(0,1.15fr)}}",
    P + " .fs-box{border:1px solid var(--line);border-radius:12px;padding:12px 14px;background:var(--surface);min-width:0}",
    P + " h4{font-family:'Space Grotesk',Inter,sans-serif;font-size:14px;margin:0 0 8px;display:flex;justify-content:space-between;gap:8px;align-items:baseline;flex-wrap:wrap}",
    P + " .fs-sl{display:grid;grid-template-columns:1fr auto;gap:2px 8px;margin:0 0 9px}",
    P + " .fs-sl label{font-size:13px;color:var(--ink-2)}",
    P + " .fs-sl output{font-family:'JetBrains Mono',ui-monospace,monospace;font-size:12.5px;color:var(--ink)}",
    P + " .fs-sl input{grid-column:1/-1;width:100%;margin:2px 0;accent-color:var(--c)}",
    P + " .fs-sl input:focus-visible{outline:2px solid var(--accent);outline-offset:3px;border-radius:4px}",
    P + " .fs-sl.fs-mod label{color:var(--ink);font-weight:600}",
    P + " button{font:inherit;font-size:13px;padding:5px 12px;border-radius:999px;border:1px solid var(--line);background:var(--surface-2);color:var(--ink);cursor:pointer}",
    P + " button:hover{border-color:var(--c)}",
    P + " button:focus-visible{outline:2px solid var(--accent);outline-offset:2px}",
    P + " ul{list-style:none;margin:0;padding:0;display:grid;gap:5px}",
    P + " li{display:grid;grid-template-columns:44px 1fr;gap:2px 8px;align-items:start;padding:5px 0;border-top:1px solid var(--line)}",
    P + " li:first-child{border-top:0}",
    P + " .fs-st{font-family:'JetBrains Mono',ui-monospace,monospace;font-size:11px;font-weight:500;text-align:center;border-radius:6px;padding:2px 0;grid-row:span 2}",
    P + " .fs-ok .fs-st{background:color-mix(in srgb,#2f8a5b 18%,transparent);color:var(--ink)}",
    P + " .fs-no .fs-st{background:var(--accent);color:var(--surface)}",
    P + " .fs-soft .fs-st{background:var(--surface-2);color:var(--ink-2);border:1px dashed var(--line)}",
    P + " .fs-id{font-family:'JetBrains Mono',ui-monospace,monospace;font-size:11px;color:var(--ink-3)}",
    P + " .fs-tx{font-size:13px;line-height:1.35;color:var(--ink)}",
    P + " .fs-val{font-family:'JetBrains Mono',ui-monospace,monospace;font-size:12px;color:var(--ink-2)}",
    P + " .fs-no .fs-val{color:var(--accent)}",
    P + " .fs-sum{font-family:'JetBrains Mono',ui-monospace,monospace;font-size:12px;font-weight:500;color:var(--ink-2)}",
    P + " .fs-sum.fs-bad{color:var(--accent)}",
    P + " .fs-note{margin:8px 0 0;font-size:12px;color:var(--ink-3);line-height:1.4}",
    // drawing
    P + " .fs-water{fill:color-mix(in srgb,#2f6fb3 9%,var(--surface))}",
    P + " .fs-deck{fill:color-mix(in srgb,#b8691b 10%,var(--surface));stroke:var(--ink);stroke-width:.32}",
    P + " .fs-room{stroke:var(--ink);stroke-width:.28}",
    P + " .fs-k-wet{fill:color-mix(in srgb,#c2542d 26%,var(--surface))}",
    P + " .fs-k-dry{fill:color-mix(in srgb,var(--c) 20%,var(--surface))}",
    P + " .fs-k-circ{fill:color-mix(in srgb,var(--c) 10%,var(--surface))}",
    P + " .fs-k-svc{fill:color-mix(in srgb,var(--ink-3) 22%,var(--surface))}",
    P + " .fs-k-open{fill:color-mix(in srgb,#2c8a6e 14%,var(--surface));stroke-dasharray:.8 .5}",
    P + " .fs-k-stair,.rd-floating-sauna .fs-k-plunge{fill:url(#fs-hatch);stroke-dasharray:.8 .5}",
    P + " .fs-hatch-l{stroke:var(--ink-3);stroke-width:.12}",
    P + " .fs-bad{stroke:var(--accent);stroke-width:.6;stroke-dasharray:none}",
    P + " .fs-bench{fill:color-mix(in srgb,#b8691b 30%,var(--surface));stroke:var(--ink-2);stroke-width:.08}",
    P + " .fs-heater{fill:var(--ink-2)}",
    P + " .fs-ldg{fill:none;stroke:var(--ink-3);stroke-width:.1;stroke-dasharray:.35 .25}",
    P + " .fs-door{fill:none;stroke:var(--ink);stroke-width:.12}",
    P + " .fs-lbl{fill:var(--ink);font-family:'Space Grotesk',Inter,sans-serif;font-weight:600;text-anchor:middle;dominant-baseline:middle}",
    P + " .fs-dimt{fill:var(--ink-2);font-family:'JetBrains Mono',ui-monospace,monospace;text-anchor:middle;dominant-baseline:middle}",
    P + " .fs-dim{stroke:var(--ink-2);stroke-width:.1;fill:none}",
    P + " .fs-band-ok{stroke:#2f8a5b;stroke-width:.55;stroke-linecap:butt}",
    P + " .fs-band-no{stroke:var(--accent);stroke-width:.55;stroke-linecap:butt}",
    P + " .fs-n{fill:var(--ink-2);font-family:'Space Grotesk',Inter,sans-serif;font-weight:700;text-anchor:middle}"
  ].join("\n");

  function injectStyle() {
    if (document.getElementById("rd-" + SLUG + "-style")) return;
    var s = document.createElement("style");
    s.id = "rd-" + SLUG + "-style";
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  var NS = "http://www.w3.org/2000/svg";
  function el(tag, attrs, parent, text) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (text != null) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  }

  window.ResumeDash.registerDemo(3, {
    title: "Drag the design, watch the constraints",
    blurb: "One parameter set drives the floor plan, its dimensions and the layout checks. It opens on the project's V5 reference design for a waterfront site. Each slider moves real rooms, and the rules from the design's rule set re-run on every change. The real project proves these constraints with the z3 solver. Here they are simplified to rectangle checks in plain JavaScript.",
    source: "src/floatsauna/recipe/variants/V5_design_pass.yaml, scripts/z3_prove/kycmb3_plan.py, src/floatsauna/recipe/rules.yaml, src/floatsauna/recipe_prove/encode/",
    mount: function (container, ctx) {
      injectStyle();
      var p = {};
      for (var k in DEFAULTS) p[k] = DEFAULTS[k];

      var root = document.createElement("div");
      root.className = "rd-" + SLUG;
      root.innerHTML =
        '<p class="fs-hint"><b>Parametric design + constraint checking:</b> drag a slider and the plan, the dimension strings and every rule update together from one source.</p>' +
        '<div class="fs-plan"></div>' +
        '<p class="fs-legend">Plan north is up; feet and inches. Platform edge: <span class="fs-sw fs-sw-ok"></span> 4 ft deck band clear, <span class="fs-sw fs-sw-no"></span> blocked (R-PLT-06). Hatched: stairs (plunge stair sits in the water). Dashed: open-air. Orange outline: room named by a failing rule.</p>' +
        '<div class="fs-cols">' +
        '<div class="fs-box"><h4><span>Design parameters (ft)</span><button type="button" class="fs-reset">Reset to V5</button></h4><div class="fs-sliders"></div></div>' +
        '<div class="fs-box"><h4><span>Layout constraints</span><span class="fs-sum" aria-live="polite"></span></h4><ul class="fs-list"></ul>' +
        '<p class="fs-note">Rule ids and thresholds come from the project’s rules.yaml. The checks here are simplified ports, not certification. Sauna benches, heaters and door landing follow the z3-solved fit-out in a simplified fixed arrangement.</p></div>' +
        "</div>";
      container.appendChild(root);

      var planBox = root.querySelector(".fs-plan");
      var slBox = root.querySelector(".fs-sliders");
      var list = root.querySelector(".fs-list");
      var sum = root.querySelector(".fs-sum");
      var inputs = {};

      SLIDERS.forEach(function (s) {
        var id = "rd-fs-" + s[0];
        var wrap = document.createElement("div");
        wrap.className = "fs-sl";
        wrap.innerHTML = '<label for="' + id + '">' + s[1] + '</label><output for="' + id + '"></output>' +
          '<input type="range" id="' + id + '" min="' + s[2] + '" max="' + s[3] + '" step="' + s[4] + '">';
        var inp = wrap.querySelector("input");
        inp.value = p[s[0]];
        inp.addEventListener("input", function () { p[s[0]] = parseFloat(inp.value); render(); });
        inputs[s[0]] = { inp: inp, out: wrap.querySelector("output"), wrap: wrap };
        slBox.appendChild(wrap);
      });
      var resetBtn = root.querySelector(".fs-reset");
      function onReset() {
        for (var k in DEFAULTS) { p[k] = DEFAULTS[k]; inputs[k].inp.value = DEFAULTS[k]; }
        render();
      }
      resetBtn.addEventListener("click", onReset);

      // Fixed drawing frame (feet) sized to the largest slider values, so changes read as growth.
      // Frame is fitted to the content each render, snapped to 2 ft so small drags do not jitter.
      var VX0 = -7, VX1 = 64, VY0 = -6.5, VY1 = 44;
      var svg = el("svg", { viewBox: "0 0 " + (VX1 - VX0) + " " + (VY1 - VY0), role: "img" });
      planBox.appendChild(svg);
      var title = el("title", {}, svg);
      var defs = el("defs", {}, svg);
      var pat = el("pattern", { id: "fs-hatch", width: "1", height: "1", patternUnits: "userSpaceOnUse", patternTransform: "rotate(45)" }, defs);
      el("rect", { width: "1", height: "1", fill: "transparent" }, pat);
      el("line", { x1: "0", y1: "0", x2: "0", y2: "1", class: "fs-hatch-l" }, pat);
      var water = el("rect", { x: 0, y: 0, class: "fs-water" }, svg);
      var g = el("g", {}, svg);

      // plan coords (y up) -> svg coords
      function X(x) { return x - VX0; }
      function Y(y) { return VY1 - y; }
      function rect(b, cls, parent) {
        return el("rect", { x: X(b[0]), y: Y(b[3]), width: Math.max(0, b[2] - b[0]), height: Math.max(0, b[3] - b[1]), class: cls }, parent || g);
      }
      var fs = 1.2; // label size in ft, recomputed from rendered width
      function textW(str, size) { return str.length * size * 0.6; }

      function hDim(x0, x1, y, label, tick) {
        // horizontal dimension line at plan y, extension marks of +-tick
        el("line", { x1: X(x0), y1: Y(y), x2: X(x1), y2: Y(y), class: "fs-dim" }, g);
        [x0, x1].forEach(function (x) {
          el("line", { x1: X(x), y1: Y(y) - tick, x2: X(x), y2: Y(y) + tick, class: "fs-dim" }, g);
          el("line", { x1: X(x) - 0.35, y1: Y(y) + 0.35, x2: X(x) + 0.35, y2: Y(y) - 0.35, class: "fs-dim" }, g);
        });
        var s = fs * 0.85;
        if (x1 - x0 > textW(label, s) + 0.6) {
          el("text", { x: X((x0 + x1) / 2), y: Y(y) - s * 0.62, class: "fs-dimt", "font-size": s }, g, label);
        }
      }
      function vDim(y0, y1, x, label, tick) {
        el("line", { x1: X(x), y1: Y(y0), x2: X(x), y2: Y(y1), class: "fs-dim" }, g);
        [y0, y1].forEach(function (y) {
          el("line", { x1: X(x) - tick, y1: Y(y), x2: X(x) + tick, y2: Y(y), class: "fs-dim" }, g);
          el("line", { x1: X(x) - 0.35, y1: Y(y) + 0.35, x2: X(x) + 0.35, y2: Y(y) - 0.35, class: "fs-dim" }, g);
        });
        var s = fs * 0.85;
        if (y1 - y0 > textW(label, s) + 0.6) {
          var cx = X(x) - s * 0.65, cy = Y((y0 + y1) / 2);
          el("text", { x: cx, y: cy, class: "fs-dimt", "font-size": s, transform: "rotate(-90 " + cx + " " + cy + ")" }, g, label);
        }
      }

      function draw(r, res) {
        while (g.firstChild) g.removeChild(g.firstChild);
        var maxX = p.W;
        ["SAU", "ILG", "XLG", "LOB", "SVC", "RFD"].forEach(function (k) { if (r[k]) maxX = Math.max(maxX, r[k][2]); });
        VX1 = Math.ceil((maxX + 7.5) / 2) * 2;
        VY1 = Math.ceil((Math.max(r.SAU[3], p.D) + STAIR + 5) / 2) * 2;
        svg.setAttribute("viewBox", "0 0 " + (VX1 - VX0) + " " + (VY1 - VY0));
        water.setAttribute("width", VX1 - VX0); water.setAttribute("height", VY1 - VY0);
        var pxPerFt = (planBox.clientWidth || 600) / (VX1 - VX0);
        fs = Math.max(1.05, 10.5 / pxPerFt);
        var badSet = {};
        res.forEach(function (c) { if (!c.ok && !c.soft) c.bad.forEach(function (k) { badSet[k] = 1; }); });

        rect([0, 0, p.W, p.D], "fs-deck");
        // R-PLT-06 perimeter band coverage drawn on the platform edge
        var band = res.filter(function (c) { return c.id === "R-PLT-06"; })[0].band;
        band.segs.forEach(function (s) {
          el("line", { x1: X(s[0]), y1: Y(s[1]), x2: X(s[2]), y2: Y(s[3]), class: s[4] ? "fs-band-ok" : "fs-band-no" }, g);
        });

        var order = ["XLG", "PLG", "RFD", "SVC", "LOB", "ILG", "SAU"];
        order.forEach(function (k) {
          if (!r[k]) return;
          rect(r[k], "fs-room fs-k-" + ROOMS[k].kind + (badSet[k] ? " fs-bad" : ""));
        });

        // sauna fit-out
        var b = r.SAU, sau = sauna(b);
        if (sau.w > 1 && sau.d > 1) {
          for (var t = 0; t < TIERS; t++) {
            var ax = b[0] + t * TIER;
            if (ax + TIER <= b[2] + E) rect([ax, b[1], ax + TIER, b[3]], "fs-bench");
            var by = b[3] - (t + 1) * TIER, bx0 = b[0] + sau.bank;
            if (by >= b[1] - E) rect([bx0, by, Math.min(b[2], bx0 + sau.runB), by + TIER], "fs-bench");
          }
          if (sau.clearW > 2 * HEATER + 1 && sau.clearD > HEATER + 0.6) {
            var hx = b[0] + sau.bank + 0.6, hy = b[1] + 0.5;
            rect([hx, hy, hx + HEATER, hy + HEATER], "fs-heater");
            rect([hx + HEATER + 0.8, hy, hx + 2 * HEATER + 0.8, hy + HEATER], "fs-heater");
          }
          // inner landing (kycmb3 DOOR-LDG 4 x 3 at x1-4.5, y0+0.5) and the outward door on the east wall
          if (sau.w > 6 && sau.d > 4) {
            rect([b[2] - 4.5, b[1] + 0.5, b[2] - 0.5, b[1] + 3.5], "fs-ldg");
            var dy0 = b[1] + 0.5, dw = 3;
            el("path", { d: "M" + X(b[2]) + " " + Y(dy0) + " L" + X(b[2] + dw) + " " + Y(dy0) +
              " A" + dw + " " + dw + " 0 0 0 " + X(b[2]) + " " + Y(dy0 + dw), class: "fs-door" }, g);
          }
        }

        // room labels
        order.forEach(function (k) {
          if (!r[k]) return;
          var q = r[k], w = q[2] - q[0], h = q[3] - q[1];
          var name = ROOMS[k].name, dims = ftin(w) + " × " + ftin(h);
          var cx = (q[0] + q[2]) / 2, cy = (q[1] + q[3]) / 2, s = fs;
          if (k === "SAU") { cx = q[0] + sau.bank + Math.max(0, sau.clearW) / 2; cy = q[1] + Math.max(0, sau.clearD) / 2 + 1; }
          var room = k === "SAU" ? Math.max(0, sau.clearW) : w;
          if (textW(name, s) > room - 0.6) name = k;
          if (textW(name, s) > room - 0.4 || h < s * 1.4) return;
          var two = h > s * 3 && textW(dims, s * 0.8) < room - 0.4;
          el("text", { x: X(cx), y: Y(cy) - (two ? s * 0.5 : 0), class: "fs-lbl", "font-size": s }, g, name);
          if (two) el("text", { x: X(cx), y: Y(cy) + s * 0.65, class: "fs-dimt", "font-size": s * 0.8 }, g, dims);
        });

        // dimension strings
        var tick = 0.6;
        hDim(0, p.W, -3.4, ftin(p.W), tick);                                // overall width, south
        vDim(0, p.D, -3.4, ftin(p.D), tick);                                // overall depth, west
        // chain along the north face of the main row: sauna | link | lounge | covered seating
        var top = Math.max(r.SAU[3], p.D) + STAIR + 2.2;
        var chain = [[r.SAU[0], r.SAU[2]], [r.SAU[2], r.ILG[0]], [r.ILG[0], r.ILG[2]]];
        if (r.XLG) chain.push([r.XLG[0], r.XLG[2]]);
        chain.forEach(function (c) { if (c[1] - c[0] > E) hDim(c[0], c[1], top, ftin(c[1] - c[0]), tick); });
        // chain on the east: margin | entry row | main row | north deck
        var east = Math.max(p.W, r.XLG ? r.XLG[2] : r.ILG[2], r.RFD[2]) + 3.4;
        var vc = [[0, SOUTH_MARGIN], [SOUTH_MARGIN, r.SAU[1]], [r.SAU[1], r.SAU[3]], [r.SAU[3], p.D]];
        vc.forEach(function (c) { if (c[1] - c[0] > E) vDim(c[0], c[1], east + fs * 0.7, ftin(c[1] - c[0]), tick); });

        // north arrow (design north = +y)
        var nx = -4.2, ny = p.D + 6;
        el("path", { d: "M" + X(nx) + " " + Y(ny + 1.6) + " L" + X(nx - 0.9) + " " + Y(ny - 0.6) + " L" + X(nx) + " " + Y(ny) + " L" + X(nx + 0.9) + " " + Y(ny - 0.6) + "Z", class: "fs-heater" }, g);
        el("text", { x: X(nx), y: Y(ny + 2.6), class: "fs-n", "font-size": fs }, g, "N");
      }

      function render() {
        SLIDERS.forEach(function (s) {
          var k = s[0], io = inputs[k];
          io.out.textContent = ftin(p[k]);
          io.wrap.classList.toggle("fs-mod", Math.abs(p[k] - DEFAULTS[k]) > 1e-9);
        });
        var r = layout(p);
        var res = checks(p, r);
        draw(r, res);
        list.innerHTML = "";
        var hard = res.filter(function (c) { return !c.soft; });
        var nOk = hard.filter(function (c) { return c.ok; }).length;
        res.forEach(function (c) {
          var li = document.createElement("li");
          li.className = c.soft ? "fs-soft" : c.ok ? "fs-ok" : "fs-no";
          var st = c.soft ? "NOTE" : c.ok ? "PASS" : "FAIL";
          li.innerHTML = '<span class="fs-st">' + st + '</span><span class="fs-tx"></span><span class="fs-val"></span>';
          li.querySelector(".fs-tx").innerHTML = '<span class="fs-id"></span> ';
          li.querySelector(".fs-id").textContent = c.id;
          li.querySelector(".fs-tx").appendChild(document.createTextNode(c.text));
          li.querySelector(".fs-val").textContent = c.val;
          list.appendChild(li);
        });
        sum.textContent = nOk + "/" + hard.length + " hard rules pass";
        sum.classList.toggle("fs-bad", nOk < hard.length);
        title.textContent = "Floor plan, platform " + ftin(p.W) + " by " + ftin(p.D) + ". " + nOk + " of " + hard.length + " hard rules pass.";
      }

      var ro = null, raf = 0;
      if (window.ResizeObserver) {
        ro = new ResizeObserver(function () {
          cancelAnimationFrame(raf);
          raf = requestAnimationFrame(render);
        });
        ro.observe(planBox);
      }
      render();

      return function () {
        if (ro) ro.disconnect();
        cancelAnimationFrame(raf);
        resetBtn.removeEventListener("click", onReset);
        if (root.parentNode) root.parentNode.removeChild(root);
      };
    }
  });
})();
