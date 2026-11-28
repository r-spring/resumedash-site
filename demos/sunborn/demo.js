/* Sunborn Vancouver floating hotel: the appearance model from the 3D site viewer pipeline.
   Real model: FloatingSaunaRenders scripts/blender/build_sunborn_vancouver.py, built from
   references/sunborn_vancouver_canon.yaml (published drawings and renders, every value tagged
   CANON / DERIVED / MEASURED / OBSERVED / GUESS). Placement in the private site viewer:
   docs/site/3d_site_viewer/models/manifest.json (lat 49.2898369). Shown here with the vendored
   model-viewer 4.0.0 instead of Google's 3D tiles, which need a private key. */
(function () {
  var SLUG = "sunborn";
  var LAT = 49.2898369;                                   // manifest placement latitude
  var STRETCH = 1 / Math.cos(LAT * Math.PI / 180);        // Web Mercator scale factor, sec(latitude)
  var CANON = { length: 136, beam: 18.4, height: 19.5 };  // canon: m, published

  var CSS = [
    ".rd-sunborn{display:flex;flex-direction:column;gap:12px}",
    ".rd-sunborn-tech{margin:0;color:var(--ink-2);font-size:14px}",
    ".rd-sunborn-stage{position:relative;width:100%;aspect-ratio:16/10;min-height:260px;border-radius:12px;overflow:hidden;",
    "background:radial-gradient(ellipse at 50% 35%,#f4f7f9 0%,#d3dee5 55%,#a3b6c3 100%)}",
    ".rd-sunborn-stage model-viewer{width:100%;height:100%;--poster-color:transparent;background:transparent}",
    ".rd-sunborn-badge{position:absolute;left:10px;top:10px;background:rgba(8,16,22,.72);color:#e8eef2;",
    "font:600 11px/1.2 'JetBrains Mono',monospace;letter-spacing:.06em;padding:5px 9px;border-radius:999px}",
    ".rd-sunborn-load{position:absolute;inset:0;display:grid;place-items:center;color:#0f1d28;font:600 14px/1.3 inherit}",
    ".rd-sunborn-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}",
    ".rd-sunborn-row button{min-height:40px;padding:8px 14px;border-radius:999px;border:1px solid var(--line);",
    "background:var(--surface-2);color:var(--ink);font:600 14px/1 inherit;cursor:pointer}",
    ".rd-sunborn-row button[aria-pressed=true]{background:var(--c);border-color:var(--c);color:#0c1115}",
    ".rd-sunborn-row button:focus-visible{outline:2px solid var(--accent);outline-offset:2px}",
    ".rd-sunborn-dims{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:1px;background:var(--line);",
    "border:1px solid var(--line);border-radius:10px;overflow:hidden}",
    ".rd-sunborn-dims div{background:var(--surface);padding:10px 12px;min-width:0}",
    ".rd-sunborn-dims b{display:block;font:700 18px/1.1 'Space Grotesk',sans-serif;font-variant-numeric:tabular-nums}",
    ".rd-sunborn-dims span{display:block;margin-top:4px;font-size:12px;color:var(--ink-3)}",
    ".rd-sunborn-note{margin:0;font-size:13px;color:var(--ink-2)}",
    ".rd-sunborn-note.warn{color:var(--ink)}"
  ].join("");

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function fmt(v) { return v.toFixed(1) + " m"; }

  window.ResumeDash.registerDemo(12, {
    title: "Walk around the Sunborn floating hotel",
    blurb: "The appearance model of the Sunborn Vancouver floating hotel (approved in 2026, not built), built from the published drawings and renders by the same pipeline as the site viewer. Drag to orbit, scroll or pinch to zoom, and switch on the flat-map stretch to see how far off a model would be if it were measured from a flat web map without correcting for latitude.",
    source: "FloatingSaunaRenders: scripts/blender/build_sunborn_vancouver.py, references/sunborn_vancouver_canon.yaml, docs/site/3d_site_viewer/models/manifest.json",
    mount: function (container, ctx) {
      if (!document.getElementById("rd-sunborn-style")) {
        var st = document.createElement("style"); st.id = "rd-sunborn-style"; st.textContent = CSS; document.head.appendChild(st);
      }
      var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      var root = el("div", "rd-" + SLUG);
      var tech = el("p", "rd-sunborn-tech");
      tech.innerHTML = "<b>Technique:</b> a model rebuilt to the published dimensions, every value tagged by where it came from, then placed with latitude-correct maths.";
      root.appendChild(tech);

      var stage = el("div", "rd-sunborn-stage");
      var badge = el("div", "rd-sunborn-badge", "SUNBORN VANCOUVER · 1:1");
      var loading = el("div", "rd-sunborn-load", "Loading the 4.8 MB model…");
      stage.appendChild(loading);
      root.appendChild(stage);

      var row = el("div", "rd-sunborn-row");
      var bBow = el("button", null, "Bow view"), bTop = el("button", null, "Top view"), bSide = el("button", null, "Side view");
      var bStretch = el("button", null, "Flat-map stretch: off");
      [bBow, bTop, bSide, bStretch].forEach(function (b) { b.type = "button"; row.appendChild(b); });
      bStretch.setAttribute("aria-pressed", "false");
      root.appendChild(row);

      var dims = el("div", "rd-sunborn-dims");
      var dL = el("div"), dB = el("div"), dH = el("div");
      [dL, dB, dH].forEach(function (d) { dims.appendChild(d); });
      root.appendChild(dims);
      var note = el("p", "rd-sunborn-note", "Published size: " + CANON.length + " m long, " + CANON.beam + " m wide, " + CANON.height + " m above the water.");
      root.appendChild(note);
      container.appendChild(root);

      var mv = null, url = null, stretched = false, dead = false, size = null;

      function setDims() {
        if (!size) return;
        var k = stretched ? STRETCH : 1;
        dL.innerHTML = "<b>" + fmt(CANON.length * k) + "</b><span>" + (stretched ? "hull length, flat-map error" : "hull length (published)") + "</span>";
        dB.innerHTML = "<b>" + (size.x * k).toFixed(0) + " × " + (size.z * k).toFixed(0) + " m</b><span>whole model incl. dock (measured)</span>";
        dH.innerHTML = "<b>" + fmt(CANON.height) + "</b><span>height above water (published)</span>";
        note.className = "rd-sunborn-note" + (stretched ? " warn" : "");
        note.textContent = stretched
          ? "Stretched by 1 / cos(" + LAT.toFixed(2) + "°) = " + STRETCH.toFixed(3) + ": what you would get by measuring the footprint off Google's flat map at this latitude without correcting it. The real hull is " + CANON.length + " m, not " + Math.round(CANON.length * STRETCH) + " m."
          : "Published size: " + CANON.length + " m long, " + CANON.beam + " m wide, " + CANON.height + " m above the water. The middle figure is measured from the model itself, dock and walkways included.";
      }
      function view(orbit) { if (mv) { mv.cameraOrbit = orbit; mv.cameraTarget = "auto auto auto"; mv.fieldOfView = "auto"; } }

      // Model frame (glTF): +X toward the bow, beam along Z. Azimuth 0 looks at the side, 90deg at the bow.
      bBow.addEventListener("click", function () { view("65deg 75deg auto"); });
      bTop.addEventListener("click", function () { view("0deg 1deg auto"); });
      bSide.addEventListener("click", function () { view("0deg 85deg auto"); });
      bStretch.addEventListener("click", function () {
        stretched = !stretched;
        bStretch.setAttribute("aria-pressed", String(stretched));
        bStretch.textContent = "Flat-map stretch: " + (stretched ? "on" : "off");
        if (mv) mv.scale = stretched ? (STRETCH + " 1 " + STRETCH) : "1 1 1";
        setDims();
      });

      Promise.all([ctx.loadScript("model-viewer.classic.js"), ctx.loadScript("model.js")]).then(function () {
        if (dead) return;
        var bin = atob(window.RD_DATA_sunborn), bytes = new Uint8Array(bin.length);
        for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        url = URL.createObjectURL(new Blob([bytes], { type: "model/gltf-binary" }));
        mv = document.createElement("model-viewer");
        mv.setAttribute("src", url);
        mv.setAttribute("alt", "3D model of the Sunborn Vancouver floating hotel");
        mv.setAttribute("camera-controls", "");
        mv.setAttribute("touch-action", "pan-y");
        mv.setAttribute("shadow-intensity", "1");
        mv.setAttribute("exposure", "1.05");
        mv.setAttribute("camera-orbit", "35deg 75deg auto");
        mv.setAttribute("interaction-prompt", reduced ? "none" : "auto");
        if (!reduced) { mv.setAttribute("auto-rotate", ""); mv.setAttribute("auto-rotate-delay", "4000"); mv.setAttribute("rotation-per-second", "8deg"); }
        mv.addEventListener("load", function () {
          if (loading.parentNode) loading.parentNode.removeChild(loading);
          var d = mv.getDimensions();
          size = { x: d.x, y: d.y, z: d.z };
          setDims();
        });
        mv.addEventListener("error", function () { loading.textContent = "The model could not be shown in this browser."; });
        stage.appendChild(mv);
        stage.appendChild(badge);
      }).catch(function () { loading.textContent = "The model files could not be loaded. Reload to try again."; });

      return function cleanup() {
        dead = true;
        if (mv && mv.parentNode) mv.parentNode.removeChild(mv);
        if (url) URL.revokeObjectURL(url);
      };
    }
  });
})();
