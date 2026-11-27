/*
 * LED Console: Light Playground, browser port.
 *
 * The real console is Pygame on KMSDRM on a Raspberry Pi 4 driving a WS2812B strip. This
 * demo re-implements its Light Playground screen in a canvas. UI flow follows
 * src/ui/themes/playground.py (five colours, two painting fingers, one-step Undo, Start over,
 * Effects panel, Draw again, Light on/off) and src/ui/playground_tools.py (the ten EFFECTS).
 * The strip maths lives in logic.js (shape_map, effects, frame_compute and the power
 * governor from multi_console/multi/driver/power_governor.py).
 */
(function () {
  "use strict";

  var SLUG = "led-console";
  var N = 565;            // multi_console/multi/driver/config.py DEFAULT_LED_COUNT (example setup)
  var PSU_DEFAULT = 5600; // multi_console/multi/driver/config.py DEFAULT_PSU_MA (example setup)
  var COLOURS = [         // src/ui/themes/playground.py COLOURS
    ["Pink", [255, 107, 184]], ["Orange", [255, 170, 96]], ["Yellow", [255, 225, 101]],
    ["Green", [97, 228, 180]], ["Blue", [110, 170, 255]]
  ];
  var EFFECTS = [         // src/ui/playground_tools.py EFFECTS
    ["solid", "Solid"], ["gradient", "Gradient"], ["rainbow", "Rainbow"], ["chase", "Chase"],
    ["sparkle", "Sparkle"], ["meteor", "Meteor"], ["fire", "Fire"], ["radial_wave", "Rings"],
    ["linear_wave", "Wave"], ["plasma", "Plasma"]
  ];
  var SHAPES = [["s_curve", "S-curve"], ["spiral", "Spiral"], ["sine", "Wave"], ["zigzag", "Zig-zag"],
    ["circle", "Circle"], ["ellipse", "Ellipse"], ["line", "Line"]];
  var WELL = "rgb(8,14,28)", GUIDE = [28, 38, 57];

  var CSS = [
    ".rd-led-console{--rdl-gap:10px;display:flex;flex-direction:column;gap:var(--rdl-gap);color:var(--ink);min-width:0}",
    ".rd-led-console *{box-sizing:border-box}",
    ".rd-led-console .rdl-top{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}",
    ".rd-led-console .rdl-title{font-family:'Space Grotesk',inherit;font-weight:600;font-size:18px;margin:0}",
    ".rd-led-console .rdl-sub{color:var(--ink-2);font-size:14px;margin:0}",
    ".rd-led-console button,.rd-led-console select{font:inherit;font-size:14px;color:var(--ink);background:var(--surface-2);border:1px solid var(--line);border-radius:10px;padding:8px 12px;min-height:40px;cursor:pointer}",
    ".rd-led-console button:hover{border-color:var(--c,var(--accent))}",
    ".rd-led-console button:disabled{opacity:.45;cursor:default;border-color:var(--line)}",
    ".rd-led-console button:focus-visible,.rd-led-console select:focus-visible,.rd-led-console input:focus-visible,.rd-led-console canvas:focus-visible{outline:2px solid var(--accent);outline-offset:2px}",
    ".rd-led-console .rdl-power .rdl-dot{display:inline-block;width:10px;height:10px;border-radius:50%;background:var(--ink-3);margin-right:8px;vertical-align:middle}",
    ".rd-led-console .rdl-power[aria-pressed=true] .rdl-dot{background:#3fcf8e;box-shadow:0 0 6px #3fcf8e}",
    ".rd-led-console .rdl-stage{position:relative;border-radius:16px;overflow:hidden;background:#080e1c;border:1px solid var(--line)}",
    ".rd-led-console canvas{display:block;width:100%;touch-action:none;cursor:crosshair}",
    ".rd-led-console .rdl-fx{position:absolute;inset:0;background:rgba(10,14,28,.92);padding:12px;display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px;align-content:safe center;overflow:auto}",
    ".rd-led-console .rdl-fx[hidden]{display:none}",
    ".rd-led-console .rdl-fx button{background:#242c43;color:#f4f4fb;border-color:#3a4766}",
    ".rd-led-console .rdl-fx button[aria-pressed=true]{border:2px solid #f4f4fb}",
    "@media (max-width:560px){.rd-led-console .rdl-fx{grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;padding:8px}.rd-led-console .rdl-fx button{min-height:32px;padding:4px 8px}}",
    ".rd-led-console .rdl-bar{display:flex;flex-wrap:wrap;gap:8px;align-items:stretch}",
    ".rd-led-console .rdl-swatches{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px;flex:1 1 300px}",
    ".rd-led-console .rdl-sw{display:flex;flex-direction:column;align-items:center;gap:2px;padding:6px 4px;font-size:12px}",
    ".rd-led-console .rdl-sw span.rdl-blob{width:26px;height:26px;border-radius:50%;display:grid;place-items:center;color:#10152a;font-weight:700;font-size:15px;line-height:1}",
    ".rd-led-console .rdl-sw[aria-pressed=true]{border:2px solid var(--ink)}",
    ".rd-led-console .rdl-actions{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;flex:1 1 260px}",
    ".rd-led-console .rdl-actions[hidden],.rd-led-console .rdl-swatches[hidden]{display:none}",
    ".rd-led-console .rdl-fxbtn[aria-expanded=true]{border:2px solid var(--c,var(--accent))}",
    ".rd-led-console .rdl-meter{background:var(--surface-2);border:1px solid var(--line);border-radius:12px;padding:10px 12px;display:flex;flex-direction:column;gap:6px}",
    ".rd-led-console .rdl-mhead{display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;font-size:13px;color:var(--ink-2)}",
    ".rd-led-console .rdl-mhead strong{color:var(--ink);font-family:'Space Grotesk',inherit}",
    ".rd-led-console .rdl-badge{font-family:'JetBrains Mono',monospace;font-size:12px;padding:2px 8px;border-radius:999px;border:1px solid var(--line);background:var(--surface)}",
    ".rd-led-console .rdl-badge.rdl-on{background:#d9822b;border-color:#d9822b;color:#1a1206}",
    ".rd-led-console .rdl-track{position:relative;height:16px;border-radius:8px;background:var(--surface);border:1px solid var(--line);overflow:hidden}",
    ".rd-led-console .rdl-req{position:absolute;left:0;top:0;bottom:0;background:repeating-linear-gradient(45deg,rgba(217,130,43,.35) 0 6px,rgba(217,130,43,.15) 6px 12px)}",
    ".rd-led-console .rdl-sent{position:absolute;left:0;top:0;bottom:0;background:linear-gradient(90deg,#b8691b,#e7a94a)}",
    ".rd-led-console .rdl-budget{position:absolute;top:-2px;bottom:-2px;width:2px;background:var(--ink)}",
    ".rd-led-console .rdl-figs{font-family:'JetBrains Mono',monospace;font-size:12px;color:var(--ink-2);display:flex;flex-wrap:wrap;gap:4px 14px}",
    ".rd-led-console .rdl-figs b{color:var(--ink);font-weight:500}",
    ".rd-led-console .rdl-grown{display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center;font-size:13px;color:var(--ink-2)}",
    ".rd-led-console .rdl-grown label{display:flex;align-items:center;gap:6px;flex-wrap:nowrap}",
    ".rd-led-console .rdl-grown select{min-height:34px;padding:4px 8px;font-size:13px}",
    ".rd-led-console .rdl-grown input[type=range]{width:130px;accent-color:var(--c,var(--accent))}",
    ".rd-led-console .rdl-note{margin:0;font-size:13px;color:var(--ink-3)}",
    ".rd-led-console .rdl-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}"
  ].join("\n");

  function el(tag, attrs, kids) {
    var e = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      if (k === "text") e.textContent = attrs[k];
      else if (k === "cls") e.className = attrs[k];
      else e.setAttribute(k, attrs[k]);
    }
    (kids || []).forEach(function (c) { e.appendChild(c); });
    return e;
  }
  function hex(rgb) { return "#" + rgb.map(function (v) { return ("0" + v.toString(16)).slice(-2); }).join(""); }

  window.ResumeDash.registerDemo(6, {
    title: "Paint the light tube",
    blurb: "The real console is Pygame on a Raspberry Pi 4 driving a WS2812B strip; this is a browser port of the same Light Playground logic: painting, the ten effects and the per-frame power cap. Simplified: an example setup of 565 LEDs on a 5.6 A supply, and Fire/Plasma use the repo's fallback noise grid.",
    source: "src/ui/themes/playground.py, src/ui/playground_tools.py, src/effects/index_effects.py, src/effects/spatial_effects.py, src/shape_map.py, src/frame_compute.py, src/led_setup.py, multi_console/multi/driver/power_governor.py",
    mount: function (container, ctx) {
      var dead = false, cleanupFns = [];
      if (!document.getElementById("rd-led-console-style")) {
        var st = document.createElement("style");
        st.id = "rd-led-console-style";
        st.textContent = CSS;
        document.head.appendChild(st);
      }
      var root = el("div", { cls: "rd-led-console" });
      container.appendChild(root);
      root.appendChild(el("p", { cls: "rdl-sub", text: "Loading the light tube…" }));

      ctx.loadScript("logic.js").then(function () { if (!dead) build(); })
        .catch(function () { root.textContent = "Could not load the LED logic."; });

      function build() {
        var L = window.RD_LED_CONSOLE;
        root.textContent = "";
        var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

        // ---------- state (mirrors PlaygroundUI fields) ----------
        var S = {
          shapeName: "s_curve", shape: L.PRESETS.s_curve(N), selected: 0, painting: true, effectsOpen: false,
          output: true, brightness: 128, psu: PSU_DEFAULT, undo: null, effect: null, playing: true,
          t: 0, lastNow: null, contacts: new Map(), painters: 0, kb: 0, kbFocus: false, gov: null
        };
        var paint = L.makePaint(N);
        var rawU8 = new Uint8Array(N * 3), govU8 = new Uint8Array(N * 3), disp = new Uint8Array(N * 3);

        // ---------- DOM ----------
        var powerBtn = el("button", { type: "button", cls: "rdl-power", "aria-pressed": "true" });
        var top = el("div", { cls: "rdl-top" }, [
          el("div", null, [el("p", { cls: "rdl-title", text: "Colour the light!" }),
            el("p", { cls: "rdl-sub", id: "rdl-sub", text: "Pick a colour. Draw on the tube with a mouse or one or two fingers." })]),
          powerBtn
        ]);
        var sub = top.querySelector(".rdl-sub");
        var canvas = el("canvas", { tabindex: "0", role: "img", "aria-label": "LED light tube. Drag to paint. With keyboard focus, arrow keys paint along the tube." });
        var fxPanel = el("div", { cls: "rdl-fx", hidden: "", role: "group", "aria-label": "Effects" });
        var fxButtons = EFFECTS.map(function (e) {
          var b = el("button", { type: "button", "aria-pressed": "false", text: e[1] });
          b.addEventListener("click", function () { chooseEffect(e[0]); });
          fxPanel.appendChild(b);
          return b;
        });
        var stage = el("div", { cls: "rdl-stage" }, [canvas, fxPanel]);

        var swatches = el("div", { cls: "rdl-swatches", role: "group", "aria-label": "Colours" });
        var swButtons = COLOURS.map(function (c, i) {
          var blob = el("span", { cls: "rdl-blob" });
          blob.style.background = hex(c[1]);
          var b = el("button", { type: "button", cls: "rdl-sw", "aria-pressed": i === 0 ? "true" : "false" }, [blob, el("span", { text: c[0] })]);
          b.addEventListener("click", function () { S.selected = i; syncUI(); });
          swatches.appendChild(b);
          return b;
        });
        var undoBtn = el("button", { type: "button", text: "Undo" });
        var clearBtn = el("button", { type: "button", text: "Start over" });
        var fxBtn = el("button", { type: "button", cls: "rdl-fxbtn", "aria-expanded": "false", text: "Effects" });
        var drawAgainBtn = el("button", { type: "button", text: "Draw again" });
        var playBtn = el("button", { type: "button", text: "Pause" });
        var actions = el("div", { cls: "rdl-actions" }, [undoBtn, clearBtn, drawAgainBtn, playBtn, fxBtn]);
        var bar = el("div", { cls: "rdl-bar" }, [swatches, actions]);

        var badge = el("span", { cls: "rdl-badge", text: "Under budget" });
        var trReq = el("div", { cls: "rdl-req" }), trSent = el("div", { cls: "rdl-sent" }), trBud = el("div", { cls: "rdl-budget" });
        var figs = el("div", { cls: "rdl-figs", "aria-live": "polite" });
        var staticCap = el("p", { cls: "rdl-note" });
        var meter = el("div", { cls: "rdl-meter" }, [
          el("div", { cls: "rdl-mhead" }, [el("strong", { text: "Power governor" }), badge]),
          el("div", { cls: "rdl-track", role: "img", "aria-label": "Estimated current against the supply budget" }, [trReq, trSent, trBud]),
          figs, staticCap
        ]);

        var shapeSel = el("select", { "aria-label": "Shape preset" });
        SHAPES.forEach(function (s) { shapeSel.appendChild(el("option", { value: s[0], text: s[1] })); });
        var psuSel = el("select", { "aria-label": "Power supply" });
        [[3000, "3.0 A"], [5600, "5.6 A (driver default)"], [8000, "8.0 A (hard ceiling)"]].forEach(function (p) {
          var o = el("option", { value: String(p[0]), text: p[1] });
          if (p[0] === PSU_DEFAULT) o.selected = true;
          psuSel.appendChild(o);
        });
        var brRange = el("input", { type: "range", min: "5", max: "255", step: "1", value: "128", "aria-label": "Brightness" });
        var brOut = el("span", { cls: "rdl-figs", text: "50%" });
        var grown = el("div", { cls: "rdl-grown" }, [
          el("span", { text: "Grown-ups:" }),
          el("label", null, [el("span", { text: "Shape" }), shapeSel]),
          el("label", null, [el("span", { text: "Supply" }), psuSel]),
          el("label", null, [el("span", { text: "Brightness" }), brRange, brOut])
        ]);
        var note = el("p", { cls: "rdl-note", text: "Technique: pointer input mapped onto an arc-length LED map, vectorised effect maths, and per-frame current estimation that scales the frame to fit the supply. Example setup, not a measurement; the tube preview is drawn at full screen brightness, so any dimming you see is the power cap." });
        [top, stage, bar, meter, grown, note].forEach(function (n) { root.appendChild(n); });

        // ---------- geometry (PlaygroundUI._ensure_map) ----------
        var G = { w: 0, h: 0, dpr: 1, scale: 1, ox: 0, oy: 0, tube: 8, radiusPx: 16, pts: null };
        var g2 = canvas.getContext("2d");
        function layout() {
          var w = Math.max(200, Math.floor(stage.clientWidth || 300));
          var h = Math.round(Math.min(400, Math.max(260, w >= 600 ? w * 0.42 : w * 0.72)));
          G.dpr = Math.min(2, window.devicePixelRatio || 1);
          G.w = w; G.h = h;
          canvas.width = Math.round(w * G.dpr); canvas.height = Math.round(h * G.dpr);
          canvas.style.height = h + "px";
          fitShape();
          draw();
        }
        function fitShape() {
          var sh = S.shape, lx = 1, ly = 1, hx = 0, hy = 0;
          for (var i = 0; i < N; i++) {
            var x = sh[2 * i], y = sh[2 * i + 1];
            if (x < lx) lx = x; if (x > hx) hx = x; if (y < ly) ly = y; if (y > hy) hy = y;
          }
          var pad = Math.max(18, G.w * 0.04), iw = G.w - 2 * pad, ih = G.h - 2 * pad - 14;
          G.scale = Math.min(iw / Math.max(hx - lx, 0.001), ih / Math.max(hy - ly, 0.001));
          G.ox = G.w / 2 - (lx + hx) * 0.5 * G.scale;
          G.oy = (G.h - 14) / 2 - (ly + hy) * 0.5 * G.scale;
          G.tube = Math.max(6, G.w * 0.011);
          G.radiusPx = Math.max(16, G.w * 0.026);
          G.pts = new Float32Array(N * 2);
          for (var j = 0; j < N; j++) { G.pts[2 * j] = G.ox + sh[2 * j] * G.scale; G.pts[2 * j + 1] = G.oy + sh[2 * j + 1] * G.scale; }
        }

        // ---------- frame pipeline: effect -> frame_compute -> governor ----------
        function computeFrame() {
          var rgba = S.painting ? paint.compute() : S.effect.compute(S.t, S.shape);
          L.composeFrame(rgba, N, S.brightness, rawU8);
          S.gov = L.governFrame(rawU8, N, S.psu, govU8);
          var i;
          if (!S.output) {
            if (S.painting) {
              // "Honest preview-only painting while the worker remains black."
              for (i = 0; i < N; i++) for (var c = 0; c < 3; c++) disp[3 * i + c] = Math.round(Math.min(1, paint.rgb[3 * i + c] * paint.bright[i]) * 255);
            } else disp.fill(0);
          } else {
            var k = 255 / S.brightness;
            for (i = 0; i < N * 3; i++) disp[i] = Math.min(255, Math.round(govU8[i] * k));
          }
        }

        function draw() {
          if (!G.pts) return;
          var c = g2;
          c.setTransform(G.dpr, 0, 0, G.dpr, 0, 0);
          c.fillStyle = WELL; c.fillRect(0, 0, G.w, G.h);
          if (S.effectsOpen) return;
          c.lineCap = "round"; c.lineWidth = G.tube;
          var p = G.pts;
          for (var i = 0; i < N; i++) {
            var r = Math.max(disp[3 * i], GUIDE[0]), g = Math.max(disp[3 * i + 1], GUIDE[1]), b = Math.max(disp[3 * i + 2], GUIDE[2]);
            c.strokeStyle = "rgb(" + r + "," + g + "," + b + ")";
            var j = i ? i - 1 : 0;
            c.beginPath(); c.moveTo(p[2 * j], p[2 * j + 1]); c.lineTo(p[2 * i] + (i ? 0 : 0.01), p[2 * i + 1]); c.stroke();
          }
          c.strokeStyle = "#f4f4fb"; c.lineWidth = 2;
          S.contacts.forEach(function (ct) {
            if (ct.role === "paint" && ct.pos) { c.beginPath(); c.arc(ct.pos[0], ct.pos[1], G.radiusPx, 0, Math.PI * 2); c.stroke(); }
          });
          if (S.kbFocus && S.painting) {
            c.setLineDash([4, 4]); c.beginPath(); c.arc(p[2 * S.kb], p[2 * S.kb + 1], G.radiusPx, 0, Math.PI * 2); c.stroke(); c.setLineDash([]);
          }
          c.fillStyle = "rgb(183,187,209)";
          c.font = (G.w < 480 ? 11 : 13) + "px Inter, system-ui, sans-serif";
          var hint = !S.output ? "Light is off · your drawing is kept" : S.painting ? "Two fingers can paint together" : "Enjoy the light! Tap Draw again to colour your light.";
          c.fillText(hint, 12, G.h - 10);
        }

        // ---------- meter ----------
        var lastMeter = 0;
        function fmtA(ma) { return (ma / 1000).toFixed(2) + " A"; }
        function updateMeter(force) {
          var now = performance.now();
          if (!force && now - lastMeter < 120) return;
          lastMeter = now;
          var gv = S.gov, on = S.output;
          var req = on ? gv.requestedMa : 0, sent = on ? gv.sentMa : 0, bud = gv.budgetMa;
          var max = Math.max(req, bud) * 1.12;
          trReq.style.width = (req / max * 100) + "%";
          trSent.style.width = (sent / max * 100) + "%";
          trBud.style.left = (bud / max * 100) + "%";
          var capping = on && gv.scale < 1;
          badge.className = "rdl-badge" + (capping ? " rdl-on" : "");
          badge.textContent = !on ? "Light off · 0 A" : capping ? "CAP " + Math.round(gv.scale * 100) + "% (" + (gv.limiter === "supply" ? "supply budget" : "50 mA per pixel") + ")" : "Under budget";
          figs.innerHTML = "";
          [["frame asks", fmtA(req)], ["budget", fmtA(bud) + " (94% of " + (gv.psuMa / 1000).toFixed(1) + " A)"], ["sent", fmtA(sent)], ["LEDs", String(N)]].forEach(function (f) {
            var s = el("span", { text: f[0] + " " }); s.appendChild(el("b", { text: f[1] })); figs.appendChild(s);
          });
        }
        function updateStaticCap() {
          var cap = L.safeBrightness(N, S.psu);
          staticCap.textContent = "The single-strip console (src/led_setup.py) also fixes a worst-case cap at start-up: safe_brightness(" + N + " LEDs, " + Math.min(S.psu, 7500) + " mA) = " + cap + "/255, so even full white on every pixel stays inside the supply.";
        }

        function render(meterForce) { computeFrame(); draw(); updateMeter(meterForce); }

        // ---------- animation loop: effects only, paused when hidden ----------
        var raf = 0;
        function wantLoop() { return !S.painting && S.playing && !document.hidden; }
        function loop(now) {
          raf = 0;
          if (dead || !wantLoop()) return;
          if (S.lastNow !== null) S.t += Math.min(0.1, (now - S.lastNow) / 1000);
          S.lastNow = now;
          render(false);
          raf = requestAnimationFrame(loop);
        }
        function kick() { if (!raf && wantLoop()) { S.lastNow = null; raf = requestAnimationFrame(loop); } }
        function stopLoop() { if (raf) cancelAnimationFrame(raf); raf = 0; }
        function onVis() { if (document.hidden) stopLoop(); else kick(); }
        document.addEventListener("visibilitychange", onVis);
        cleanupFns.push(function () { document.removeEventListener("visibilitychange", onVis); stopLoop(); });

        // ---------- actions (PlaygroundUI._action) ----------
        function snapshot() { S.undo = { rgb: paint.rgb.slice(), bright: paint.bright.slice() }; }
        function cancelContacts() { S.contacts.forEach(function (c) { c.role = "ignored"; c.pos = null; }); S.painters = 0; }
        function chooseEffect(name) {
          cancelContacts();
          var e = L.makeEffect(name, N, S.shape);
          if (e.params && "color" in e.params) e.params.color = hex(COLOURS[S.selected][1]);
          S.effect = e; S.painting = false; S.effectsOpen = false; S.undo = null; S.t = 0;
          S.playing = !reduce;
          syncUI(); render(true); kick();
        }
        fxBtn.addEventListener("click", function () { cancelContacts(); S.effectsOpen = !S.effectsOpen; syncUI(); draw(); });
        undoBtn.addEventListener("click", function () {
          if (!S.undo) return;
          cancelContacts(); paint.rgb.set(S.undo.rgb); paint.bright.set(S.undo.bright); S.undo = null; syncUI(); render(true);
        });
        clearBtn.addEventListener("click", function () { cancelContacts(); snapshot(); paint.clear(); syncUI(); render(true); });
        drawAgainBtn.addEventListener("click", function () {
          cancelContacts(); stopLoop(); S.painting = true; S.effect = null; S.effectsOpen = false; S.undo = null; syncUI(); render(true);
        });
        playBtn.addEventListener("click", function () { S.playing = !S.playing; syncUI(); if (S.playing) kick(); else stopLoop(); });
        powerBtn.addEventListener("click", function () { cancelContacts(); S.output = !S.output; syncUI(); render(true); });
        shapeSel.addEventListener("change", function () {
          cancelContacts(); S.shapeName = shapeSel.value; S.shape = L.PRESETS[S.shapeName](N); S.undo = null; S.kb = 0;
          if (S.effect) { var e = L.makeEffect(S.effect.name, N, S.shape); e.params = S.effect.params; S.effect = e; }
          fitShape(); syncUI(); render(true);
        });
        psuSel.addEventListener("change", function () { S.psu = +psuSel.value; updateStaticCap(); render(true); });
        brRange.addEventListener("input", function () { S.brightness = +brRange.value; brOut.textContent = Math.round(S.brightness / 255 * 100) + "%"; render(true); });

        function syncUI() {
          powerBtn.setAttribute("aria-pressed", String(S.output));
          powerBtn.innerHTML = "";
          powerBtn.appendChild(el("span", { cls: "rdl-dot" }));
          powerBtn.appendChild(document.createTextNode(S.output ? "Light on" : "Light off"));
          powerBtn.setAttribute("aria-label", S.output ? "Light on. Press to turn the light off" : "Light off. Press to turn the light on");
          swButtons.forEach(function (b, i) {
            b.setAttribute("aria-pressed", String(i === S.selected));
            b.firstChild.textContent = i === S.selected ? "✓" : "";
          });
          swatches.hidden = !S.painting;
          undoBtn.hidden = clearBtn.hidden = !S.painting;
          drawAgainBtn.hidden = playBtn.hidden = S.painting;
          undoBtn.disabled = !S.undo;
          playBtn.textContent = S.playing ? "Pause" : "Play";
          fxBtn.setAttribute("aria-expanded", String(S.effectsOpen));
          fxPanel.hidden = !S.effectsOpen;
          fxButtons.forEach(function (b, i) { b.setAttribute("aria-pressed", String(!S.painting && S.effect && S.effect.name === EFFECTS[i][0])); });
          sub.textContent = S.painting ? "Pick a colour. Draw on the tube with a mouse or one or two fingers." : "Playing an effect. Draw again returns to your painting.";
        }

        // ---------- painting input (PlaygroundUI.handle_event / _stamp) ----------
        function toShape(pos) { return [(pos[0] - G.ox) / G.scale, (pos[1] - G.oy) / G.scale]; }
        function stamp(old, pos) {
          if (pos[0] < 0 || pos[1] < 0 || pos[0] > G.w || pos[1] > G.h) return null; // outside the well lifts the brush
          var b = toShape(pos), a = old ? toShape(old) : b;
          var col = COLOURS[S.selected][1].map(function (v) { return v / 255; });
          paint.paintSegment(S.shape, a[0], a[1], b[0], b[1], col, G.radiusPx / G.scale, 1);
          return pos;
        }
        function evPos(ev) { var r = canvas.getBoundingClientRect(); return [ev.clientX - r.left, ev.clientY - r.top]; }
        function onDown(ev) {
          if (ev.button !== undefined && ev.button !== 0) return;
          if (S.contacts.has(ev.pointerId) || S.contacts.size >= 10) return;
          var role = "ignored", pos = evPos(ev);
          if (S.painting && !S.effectsOpen && S.painters < 2) {
            role = "paint";
            if (S.painters === 0) snapshot();
            S.painters++;
            pos = stamp(null, pos);
            ev.preventDefault();
          }
          try { canvas.setPointerCapture(ev.pointerId); } catch (e) { /* ignore */ }
          S.contacts.set(ev.pointerId, { role: role, pos: pos });
          if (role === "paint") { syncUI(); render(false); }
        }
        function onMove(ev) {
          var ct = S.contacts.get(ev.pointerId);
          if (!ct || ct.role !== "paint") return;
          ct.pos = stamp(ct.pos, evPos(ev));
          render(false);
        }
        function onUp(ev) {
          var ct = S.contacts.get(ev.pointerId);
          if (!ct) return;
          S.contacts.delete(ev.pointerId);
          if (ct.role === "paint") { stamp(ct.pos, evPos(ev)); S.painters = Math.max(0, S.painters - 1); render(true); }
        }
        function onCancel(ev) {
          var ct = S.contacts.get(ev.pointerId);
          if (!ct) return;
          S.contacts.delete(ev.pointerId);
          if (ct.role === "paint") S.painters = Math.max(0, S.painters - 1);
          render(true);
        }
        function onKey(ev) {
          if (!S.painting || S.effectsOpen) return;
          var step = Math.max(1, Math.round(N / 80)), d = 0;
          if (ev.key === "ArrowRight" || ev.key === "ArrowUp") d = step;
          else if (ev.key === "ArrowLeft" || ev.key === "ArrowDown") d = -step;
          else return;
          ev.preventDefault();
          if (!ev.repeat) snapshot();
          var a = S.kb, b = Math.max(0, Math.min(N - 1, S.kb + d));
          var col = COLOURS[S.selected][1].map(function (v) { return v / 255; });
          paint.paintSegment(S.shape, S.shape[2 * a], S.shape[2 * a + 1], S.shape[2 * b], S.shape[2 * b + 1], col, G.radiusPx / G.scale, 1);
          S.kb = b; syncUI(); render(true);
        }
        function onFocus() { S.kbFocus = true; draw(); }
        function onBlur() { S.kbFocus = false; draw(); }
        var listeners = [["pointerdown", onDown], ["pointermove", onMove], ["pointerup", onUp], ["pointercancel", onCancel],
          ["lostpointercapture", onCancel], ["keydown", onKey], ["focus", onFocus], ["blur", onBlur]];
        listeners.forEach(function (l) { canvas.addEventListener(l[0], l[1]); });
        cleanupFns.push(function () { listeners.forEach(function (l) { canvas.removeEventListener(l[0], l[1]); }); });

        var ro = null;
        if (window.ResizeObserver) {
          var lastW = 0;
          ro = new ResizeObserver(function () { var w = Math.floor(stage.clientWidth); if (w && w !== lastW) { lastW = w; layout(); } });
          ro.observe(stage);
          cleanupFns.push(function () { ro.disconnect(); });
        } else {
          window.addEventListener("resize", layout);
          cleanupFns.push(function () { window.removeEventListener("resize", layout); });
        }

        // ---------- sample drawing so the page opens lit ----------
        layout();
        function sampleStroke(ci, from, to) {
          var col = COLOURS[ci][1].map(function (v) { return v / 255; }), a = Math.floor(from * N), b = Math.floor(to * N);
          for (var i = a; i < b; i += 6) {
            var j = Math.min(b, i + 6);
            paint.paintSegment(S.shape, S.shape[2 * i], S.shape[2 * i + 1], S.shape[2 * j], S.shape[2 * j + 1], col, 0.03, 1);
          }
        }
        sampleStroke(0, 0.04, 0.16); sampleStroke(2, 0.40, 0.50); sampleStroke(4, 0.78, 0.92);
        updateStaticCap(); syncUI(); render(true);
      }

      return function () {
        dead = true;
        cleanupFns.forEach(function (f) { try { f(); } catch (e) { /* ignore */ } });
        cleanupFns = [];
        container.innerHTML = "";
      };
    }
  });
})();
