/* Sunborn Vancouver floating hotel: the appearance model from the 3D site viewer pipeline.
   Real model: FloatingSaunaRenders scripts/blender/build_sunborn_vancouver.py, built from
   references/sunborn_vancouver_canon.yaml (published drawings and renders, every value tagged
   CANON / DERIVED / MEASURED / OBSERVED / GUESS).
   Globe mode mirrors the private site viewer (docs/site/3d_site_viewer/index.html): Cesium 1.130 with
   Google Photorealistic 3D Tiles, the model placed from manifest.json at its lat/lon, heading 067 true
   and an ellipsoidal height of -19.5 m (Vancouver mean sea level), so the waterline sits on the water.
   The globe key (globe-key.js) only works on r-spring.github.io; elsewhere the model is shown on its
   own with the vendored model-viewer 4.0.0. */
(function () {
  var SLUG = "sunborn";
  var LAT = 49.2898369, LON = -123.1146641;              // manifest placement (stern, centreline)
  var HEADING = 67, ALT = -19.5;                         // bow bearing (deg true), ellipsoidal height of the waterline
  var STRETCH = 1 / Math.cos(LAT * Math.PI / 180);       // Web Mercator scale factor, sec(latitude)
  var CANON = { length: 136, beam: 18.4, height: 19.5 }; // published (canon), metres
  var FOOTPRINT = { x: 155.9, z: 77.1 };                 // measured bounding box incl. dock (model-viewer, 27 Nov 2026)
  var CESIUM = "https://cdn.jsdelivr.net/npm/cesium@1.130.0/Build/Cesium";

  var CSS = [
    ".rd-sunborn{display:flex;flex-direction:column;gap:12px}",
    ".rd-sunborn-tech{margin:0;color:var(--ink-2);font-size:14px}",
    ".rd-sunborn-tabs{display:inline-flex;gap:4px;padding:3px;border-radius:999px;background:var(--surface-2);align-self:flex-start;flex-wrap:wrap}",
    ".rd-sunborn-tabs button{min-height:36px;padding:7px 14px;border-radius:999px;border:0;background:transparent;color:var(--ink-2);font:600 13px/1 inherit;cursor:pointer}",
    ".rd-sunborn-tabs button[aria-selected=true]{background:var(--surface);color:var(--ink);box-shadow:0 1px 2px rgba(0,0,0,.2)}",
    ".rd-sunborn-tabs button:disabled{opacity:.5;cursor:not-allowed}",
    ".rd-sunborn-stage{position:relative;width:100%;aspect-ratio:16/10;min-height:280px;border-radius:12px;overflow:hidden;",
    "background:radial-gradient(ellipse at 50% 35%,#f4f7f9 0%,#d3dee5 55%,#a3b6c3 100%)}",
    ".rd-sunborn-stage model-viewer,.rd-sunborn-globe{position:absolute;inset:0;width:100%;height:100%;background:transparent}",
    ".rd-sunborn-globe .cesium-viewer-bottom{font-size:10px}",
    ".rd-sunborn-badge{position:absolute;left:10px;top:10px;z-index:2;background:rgba(8,16,22,.72);color:#e8eef2;",
    "font:600 11px/1.2 'JetBrains Mono',monospace;letter-spacing:.06em;padding:5px 9px;border-radius:999px;pointer-events:none}",
    ".rd-sunborn-load{position:absolute;inset:0;z-index:1;display:grid;place-items:center;padding:16px;text-align:center;color:#0f1d28;font:600 14px/1.4 inherit}",
    ".rd-sunborn-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}",
    ".rd-sunborn-row button{min-height:40px;padding:8px 14px;border-radius:999px;border:1px solid var(--line);",
    "background:var(--surface-2);color:var(--ink);font:600 14px/1 inherit;cursor:pointer}",
    ".rd-sunborn-row button[aria-pressed=true]{background:var(--c);border-color:var(--c);color:#0c1115}",
    ".rd-sunborn-row button:focus-visible,.rd-sunborn-tabs button:focus-visible{outline:2px solid var(--accent);outline-offset:2px}",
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
  function rad(d) { return d * Math.PI / 180; }
  function loadAbs(src) {
    return new Promise(function (ok, no) {
      var s = document.createElement("script"); s.src = src; s.onload = ok;
      s.onerror = function () { no(new Error("load failed: " + src)); }; document.head.appendChild(s);
    });
  }
  function loadCss(href) {
    if (document.querySelector('link[href="' + href + '"]')) return;
    var l = document.createElement("link"); l.rel = "stylesheet"; l.href = href; document.head.appendChild(l);
  }
  // Metres east/north of the stern point -> degrees (same latitude series as the site viewer's placement checks).
  function offset(eastM, northM) {
    var p = rad(LAT);
    var mlat = 111132.95 - 559.85 * Math.cos(2 * p), mlon = 111412.88 * Math.cos(p) - 93.5 * Math.cos(3 * p);
    return { lon: LON + eastM / mlon, lat: LAT + northM / mlat };
  }

  window.ResumeDash.registerDemo(12, {
    title: "Walk around the Sunborn floating hotel",
    blurb: "The appearance model of the Sunborn Vancouver floating hotel (approved in 2026, not built), rebuilt from the published drawings and renders and placed on Google's photorealistic 3D globe exactly as the private site viewer places it. Drag to look around, and switch on the flat-map stretch to see how far off it would be if it were measured from a flat web map.",
    source: "FloatingSaunaRenders: scripts/blender/build_sunborn_vancouver.py, references/sunborn_vancouver_canon.yaml, docs/site/3d_site_viewer/index.html and models/manifest.json",
    mount: function (container, ctx) {
      if (!document.getElementById("rd-sunborn-style")) {
        var st = document.createElement("style"); st.id = "rd-sunborn-style"; st.textContent = CSS; document.head.appendChild(st);
      }
      var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      var canGlobe = location.hostname === "r-spring.github.io";
      var root = el("div", "rd-" + SLUG);
      var tech = el("p", "rd-sunborn-tech");
      tech.innerHTML = "<b>Technique:</b> a model rebuilt to the published dimensions, then placed on the curved earth by latitude, longitude, heading and an ellipsoidal sea level.";
      root.appendChild(tech);

      var tabs = el("div", "rd-sunborn-tabs"); tabs.setAttribute("role", "tablist");
      var tGlobe = el("button", null, "On Google's 3D globe"), tModel = el("button", null, "Model only");
      [tGlobe, tModel].forEach(function (b) { b.type = "button"; b.setAttribute("role", "tab"); tabs.appendChild(b); });
      if (!canGlobe) { tGlobe.disabled = true; tGlobe.title = "The globe view works on the published site only"; }
      root.appendChild(tabs);

      var stage = el("div", "rd-sunborn-stage");
      var badge = el("div", "rd-sunborn-badge", "SUNBORN VANCOUVER · 1:1");
      var loading = el("div", "rd-sunborn-load", "");
      stage.appendChild(loading); stage.appendChild(badge);
      root.appendChild(stage);

      var row = el("div", "rd-sunborn-row");
      var bOver = el("button", null, "Overview"), bBow = el("button", null, "Bow"), bSide = el("button", null, "Side"), bTop = el("button", null, "Top");
      var bStretch = el("button", null, "Flat-map stretch: off");
      [bOver, bBow, bSide, bTop, bStretch].forEach(function (b) { b.type = "button"; row.appendChild(b); });
      bStretch.setAttribute("aria-pressed", "false");
      root.appendChild(row);

      var dims = el("div", "rd-sunborn-dims");
      var dL = el("div"), dB = el("div"), dH = el("div");
      [dL, dB, dH].forEach(function (d) { dims.appendChild(d); });
      root.appendChild(dims);
      var note = el("p", "rd-sunborn-note", "");
      root.appendChild(note);
      container.appendChild(root);

      var mode = null, stretched = false, dead = false, url = null;
      var mv = null, viewer = null, cModel = null, globeDiv = null;

      function setDims() {
        var k = stretched ? STRETCH : 1;
        dL.innerHTML = "<b>" + fmt(CANON.length * k) + "</b><span>" + (stretched ? "hull length, flat-map error" : "hull length (published)") + "</span>";
        dB.innerHTML = "<b>" + (FOOTPRINT.x * k).toFixed(0) + " × " + (FOOTPRINT.z * k).toFixed(0) + " m</b><span>whole model incl. dock (measured)</span>";
        dH.innerHTML = "<b>" + fmt(CANON.height) + "</b><span>height above water (published)</span>";
        note.className = "rd-sunborn-note" + (stretched ? " warn" : "");
        note.textContent = stretched
          ? "Stretched by 1 / cos(" + LAT.toFixed(2) + "°) = " + STRETCH.toFixed(3) + ": what you would get by measuring the footprint off Google's flat map at this latitude without correcting it. The real hull is " + CANON.length + " m, not " + Math.round(CANON.length * STRETCH) + " m."
          : (mode === "globe"
            ? "Placed at " + LAT.toFixed(5) + "°N, " + (-LON).toFixed(5) + "°W, bow heading 067° true, waterline at mean sea level (−19.5 m on the WGS84 ellipsoid). Imagery and 3D tiles: Google."
            : "Published size: " + CANON.length + " m long, " + CANON.beam + " m wide, " + CANON.height + " m above the water. The middle figure is measured from the model itself, dock and walkways included.");
      }

      function modelUrl() {
        if (url) return Promise.resolve(url);
        return ctx.loadScript("model.js").then(function () {
          var bin = atob(window.RD_DATA_sunborn), bytes = new Uint8Array(bin.length);
          for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
          url = URL.createObjectURL(new Blob([bytes], { type: "model/gltf-binary" }));
          return url;
        });
      }

      function teardown() {
        if (viewer) { try { viewer.destroy(); } catch (e) {} viewer = null; cModel = null; }
        if (globeDiv && globeDiv.parentNode) globeDiv.parentNode.removeChild(globeDiv);
        globeDiv = null;
        if (mv && mv.parentNode) mv.parentNode.removeChild(mv);
        mv = null;
      }

      function showLoading(text) { loading.textContent = text; loading.style.display = text ? "" : "none"; }

      // ---- model-only mode (model-viewer) ----
      var MV_VIEWS = { over: "35deg 75deg auto", bow: "65deg 75deg auto", side: "0deg 85deg auto", top: "0deg 1deg auto" };
      function startModel() {
        showLoading("Loading the 4.8 MB model…");
        return Promise.all([ctx.loadScript("model-viewer.classic.js"), modelUrl()]).then(function (r) {
          if (dead || mode !== "model") return;
          mv = document.createElement("model-viewer");
          mv.setAttribute("src", r[1]);
          mv.setAttribute("alt", "3D model of the Sunborn Vancouver floating hotel");
          mv.setAttribute("camera-controls", "");
          mv.setAttribute("touch-action", "pan-y");
          mv.setAttribute("shadow-intensity", "1");
          mv.setAttribute("exposure", "1.05");
          mv.setAttribute("camera-orbit", MV_VIEWS.over);
          mv.setAttribute("interaction-prompt", reduced ? "none" : "auto");
          if (stretched) mv.scale = STRETCH + " 1 " + STRETCH;
          if (!reduced) { mv.setAttribute("auto-rotate", ""); mv.setAttribute("auto-rotate-delay", "4000"); mv.setAttribute("rotation-per-second", "8deg"); }
          mv.addEventListener("load", function () { showLoading(""); });
          mv.addEventListener("error", function () { showLoading("The model could not be shown in this browser."); });
          stage.insertBefore(mv, badge);
        });
      }

      // ---- globe mode (Cesium + Google Photorealistic 3D Tiles), placement as in the site viewer ----
      function matrix(C, s) {
        var pos = C.Cartesian3.fromDegrees(LON, LAT, ALT);
        var m = C.Transforms.headingPitchRollToFixedFrame(pos, new C.HeadingPitchRoll(rad(HEADING), 0, 0));
        return C.Matrix4.multiplyByScale(m, new C.Cartesian3(s, s, 1), new C.Matrix4());
      }
      // Camera presets: [heading the camera looks along, pitch, range in metres], all aimed at mid-hull.
      var GLOBE_VIEWS = { over: [HEADING + 150, -24, 420], bow: [HEADING + 180, -10, 230], side: [HEADING + 90, -8, 300], top: [HEADING - 90, -89.5, 430] };
      function aim(view) {
        if (!viewer) return;
        var C = window.Cesium, v = GLOBE_VIEWS[view];
        var mid = offset(68 * Math.sin(rad(HEADING)), 68 * Math.cos(rad(HEADING)));
        var target = C.Cartesian3.fromDegrees(mid.lon, mid.lat, ALT + 8);
        viewer.camera.lookAt(target, new C.HeadingPitchRange(rad(v[0]), rad(v[1]), v[2]));
        viewer.camera.lookAtTransform(C.Matrix4.IDENTITY);
        viewer.scene.requestRender();
      }
      function startGlobe() {
        showLoading("Loading Google's 3D tiles and the model…");
        window.CESIUM_BASE_URL = CESIUM + "/";
        loadCss(CESIUM + "/Widgets/widgets.css");
        return Promise.all([window.Cesium ? Promise.resolve() : loadAbs(CESIUM + "/Cesium.js"), ctx.loadScript("globe-key.js"), modelUrl()])
          .then(function (r) {
            if (dead || mode !== "globe") return;
            var C = window.Cesium;
            globeDiv = el("div", "rd-sunborn-globe");
            stage.insertBefore(globeDiv, badge);
            viewer = new C.Viewer(globeDiv, {
              globe: false, baseLayer: false, baseLayerPicker: false, geocoder: false, homeButton: false,
              sceneModePicker: false, navigationHelpButton: false, animation: false, timeline: false,
              fullscreenButton: false, infoBox: false, selectionIndicator: false, requestRenderMode: true,
              maximumRenderTimeChange: Infinity
            });
            viewer.scene.skyAtmosphere.show = true;
            return C.createGooglePhotorealistic3DTileset({ key: window.RD_GLOBE_KEY }).then(function (tiles) {
              if (dead || !viewer) return;
              viewer.scene.primitives.add(tiles);
              tiles.tileFailed.addEventListener(function () { showLoading("Google's 3D tiles are unavailable right now (the daily limit may be reached). Try Model only."); });
              return C.Model.fromGltfAsync({ url: r[2], modelMatrix: matrix(C, stretched ? STRETCH : 1) });
            }).then(function (m) {
              if (dead || !viewer || !m) return;
              cModel = viewer.scene.primitives.add(m);
              aim("over");
              showLoading("");
            });
          })
          .catch(function () {
            showLoading("The globe could not load here. Showing the model on its own.");
            setTimeout(function () { if (!dead) switchTo("model"); }, 1500);
          });
      }

      function switchTo(next) {
        if (mode === next) return;
        teardown();
        mode = next;
        tGlobe.setAttribute("aria-selected", String(next === "globe"));
        tModel.setAttribute("aria-selected", String(next === "model"));
        setDims();
        (next === "globe" ? startGlobe : startModel)();
      }

      function view(name) {
        if (mode === "globe") aim(name);
        else if (mv) { mv.cameraOrbit = MV_VIEWS[name]; mv.cameraTarget = "auto auto auto"; mv.fieldOfView = "auto"; }
      }
      tGlobe.addEventListener("click", function () { if (canGlobe) switchTo("globe"); });
      tModel.addEventListener("click", function () { switchTo("model"); });
      bOver.addEventListener("click", function () { view("over"); });
      bBow.addEventListener("click", function () { view("bow"); });
      bSide.addEventListener("click", function () { view("side"); });
      bTop.addEventListener("click", function () { view("top"); });
      bStretch.addEventListener("click", function () {
        stretched = !stretched;
        bStretch.setAttribute("aria-pressed", String(stretched));
        bStretch.textContent = "Flat-map stretch: " + (stretched ? "on" : "off");
        var s = stretched ? STRETCH : 1;
        if (mv) mv.scale = s + " 1 " + s;
        if (cModel && viewer) { cModel.modelMatrix = matrix(window.Cesium, s); viewer.scene.requestRender(); }
        setDims();
      });

      switchTo(canGlobe ? "globe" : "model");

      return function cleanup() {
        dead = true;
        teardown();
        if (url) URL.revokeObjectURL(url);
      };
    }
  });
})();
