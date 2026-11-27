// Interactive demo for project #2: Wyarden 3D Monitor.
// Runs the real Wyarden 3D Monitor layout, event model, 3D canvas engine, keyboard/list
// navigator and NEXUS / Glasshouse looks directly in the browser, driven by the project's
// seeded event-stream simulator (no network, no server, no VS Code host required).
// Source: wyarden/ui-concepts/monitor-3d-live/media/{layout,model,engine,look-nexus,look-glasshouse,nav}.js
//         wyarden/ui-concepts/monitor-3d/feed.js
(function () {
  "use strict";

  var STYLE_ID = "rd-wyarden-style";
  var CSS = [
    ".rd-wyarden{--w-bg:#040b12;--w-panel:#07121b;--w-line:#28566b;--w-ink:#e8fcff;--w-text:#c3dde4;--w-muted:#86a7b6;--w-accent:#61e5f5;--w-font:Consolas,'JetBrains Mono',ui-monospace,monospace;container-type:inline-size;display:flex;flex-direction:column;gap:8px;min-width:0;color:var(--ink)}",
    ".rd-wyarden *{box-sizing:border-box}",
    ".rd-wyarden .rdw-note{margin:0;font-size:13px;line-height:1.45;color:var(--ink-2)}",
    ".rd-wyarden .rdw-note b{color:var(--ink)}",
    ".rd-wyarden .rdw-shell{display:flex;flex-direction:column;border:1px solid var(--w-line);border-radius:10px;overflow:hidden;background:var(--w-bg);color:var(--w-text);font:12px/1.45 Inter,system-ui,-apple-system,sans-serif}",
    ".rd-wyarden .rdw-bar{display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px;padding:7px 10px;border-bottom:1px solid var(--w-line);background:var(--w-panel)}",
    ".rd-wyarden .rdw-brand{display:flex;align-items:baseline;gap:8px;margin-right:auto;min-width:0}",
    ".rd-wyarden .rdw-brand strong{font:700 12px/1.2 'Space Grotesk',Inter,sans-serif;letter-spacing:.14em;color:var(--w-ink)}",
    ".rd-wyarden .rdw-badge{font-size:11px;color:var(--w-muted);white-space:nowrap}",
    ".rd-wyarden .rdw-grp{display:flex;flex-wrap:wrap;align-items:center;gap:5px}",
    ".rd-wyarden .rdw-lbl{font-size:11px;color:var(--w-muted)}",
    ".rd-wyarden .rdw-seg{display:inline-flex}",
    ".rd-wyarden .rdw-shell button{font:inherit;font-size:11.5px;color:var(--w-text);background:transparent;border:1px solid var(--w-line);border-radius:4px;min-height:26px;padding:2px 8px;cursor:pointer;line-height:1.2}",
    ".rd-wyarden .rdw-shell button:hover:not(:disabled){border-color:var(--w-accent);color:var(--w-ink)}",
    ".rd-wyarden .rdw-shell button[aria-pressed='true']{border-color:var(--w-accent);color:var(--w-ink);box-shadow:inset 0 -2px 0 var(--w-accent);background:color-mix(in srgb,var(--w-accent) 12%,transparent)}",
    ".rd-wyarden .rdw-shell button:disabled{opacity:.5;cursor:default}",
    ".rd-wyarden .rdw-shell button:focus-visible,.rd-wyarden .rdw-shell canvas:focus-visible,.rd-wyarden .rdw-twin:focus-visible,.rd-wyarden .rdw-shell summary:focus-visible{outline:2px solid var(--w-accent);outline-offset:2px}",
    ".rd-wyarden .rdw-seg button{border-radius:0;margin-left:-1px}",
    ".rd-wyarden .rdw-seg button:first-child{border-radius:4px 0 0 4px;margin-left:0}",
    ".rd-wyarden .rdw-seg button:last-child{border-radius:0 4px 4px 0}",
    ".rd-wyarden .rdw-work{display:grid;grid-template-columns:1fr;min-width:0;position:relative}",
    "@container (min-width:680px){.rd-wyarden .rdw-work{grid-template-columns:minmax(0,1fr) 244px}}",
    ".rd-wyarden .rdw-stage{position:relative;height:380px;min-width:0;overflow:hidden;background:var(--w-bg)}",
    "@container (min-width:680px){.rd-wyarden .rdw-stage{height:430px}}",
    ".rd-wyarden .rdw-canvas{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;cursor:grab}",
    ".rd-wyarden .rdw-canvas.pointing{cursor:pointer}",
    ".rd-wyarden .rdw-canvas.dragging{cursor:grabbing}",
    ".rd-wyarden .rdw-canvas:focus-visible{outline-offset:-3px}",
    ".rd-wyarden .rdw-viewbtns{position:absolute;top:8px;right:8px;display:flex;flex-wrap:wrap;justify-content:flex-end;gap:4px;max-width:calc(100% - 16px)}",
    ".rd-wyarden .rdw-viewbtns button{background:color-mix(in srgb,var(--w-panel) 90%,transparent);font-size:11px;min-height:24px;padding:2px 7px}",
    ".rd-wyarden .rdw-hud{position:absolute;left:8px;bottom:8px;display:flex;flex-wrap:wrap;gap:2px 10px;max-width:calc(100% - 16px);padding:3px 8px;border:1px solid var(--w-line);border-radius:4px;background:color-mix(in srgb,var(--w-panel) 90%,transparent);font:11px/1.45 var(--w-font);color:var(--w-muted);pointer-events:none}",
    ".rd-wyarden .rdw-hud b{font-weight:600;color:var(--w-ink)}",
    ".rd-wyarden .rdw-twin-panel{display:none;flex-direction:column;background:var(--w-panel);border-top:1px solid var(--w-line);max-height:220px;overflow:hidden}",
    ".rd-wyarden .rdw-shell.show-list .rdw-twin-panel{display:flex}",
    "@container (min-width:680px){.rd-wyarden .rdw-shell.show-list .rdw-twin-panel{position:absolute;z-index:12;left:0;top:0;bottom:0;width:236px;max-height:none;border-top:0;border-right:1px solid var(--w-line);box-shadow:4px 0 18px rgba(0,0,0,.35)}}",
    ".rd-wyarden .rdw-twin-head{display:flex;align-items:center;justify-content:space-between;padding:7px 10px 4px}",
    ".rd-wyarden .rdw-twin-head strong{font-size:12px;color:var(--w-ink)}",
    ".rd-wyarden .rdw-hint{margin:0;padding:0 10px 6px;font-size:11px;color:var(--w-muted)}",
    ".rd-wyarden .rdw-twin{flex:1;min-height:0;overflow:auto;padding-bottom:8px}",
    ".rd-wyarden .rdw-twin-title{padding:6px 10px 2px;font-size:11px;font-weight:600;color:var(--w-muted);position:sticky;top:0;background:var(--w-panel)}",
    ".rd-wyarden .rdw-twin-row{padding:3px 10px 3px 16px;font-size:11px;cursor:pointer;overflow-wrap:anywhere;border-left:2px solid transparent}",
    ".rd-wyarden .rdw-twin-row:hover{color:var(--w-ink)}",
    ".rd-wyarden .rdw-twin-row[aria-selected='true']{color:var(--w-ink);border-left-color:var(--w-accent);background:color-mix(in srgb,var(--w-accent) 14%,transparent)}",
    ".rd-wyarden .rdw-side{background:var(--w-panel);border-top:1px solid var(--w-line);display:flex;flex-direction:column;min-width:0;max-height:320px;overflow:hidden}",
    "@container (min-width:680px){.rd-wyarden .rdw-side{border-top:0;border-left:1px solid var(--w-line);height:430px;max-height:430px}}",
    ".rd-wyarden .rdw-insp{flex:1;min-height:0;overflow:auto;padding:10px}",
    ".rd-wyarden .rdw-insp h5{margin:0;font-size:13.5px;color:var(--w-ink);overflow-wrap:anywhere}",
    ".rd-wyarden .rdw-insp h6{margin:10px 0 4px;font-size:10.5px;text-transform:uppercase;letter-spacing:.06em;color:var(--w-muted)}",
    ".rd-wyarden .rdw-insp p{margin:4px 0 0;font-size:11.5px;color:var(--w-muted)}",
    ".rd-wyarden .rdw-insp-head{display:flex;align-items:center;gap:8px}",
    ".rd-wyarden .rdw-insp-head canvas{flex:none}",
    ".rd-wyarden .rdw-insp-cls{font-size:10.5px;color:var(--w-muted);margin:0}",
    ".rd-wyarden .rdw-insp-state{display:flex;align-items:center;gap:5px;margin:7px 0 2px;color:var(--w-ink);font-size:11.5px}",
    ".rd-wyarden .rdw-facts{display:grid;grid-template-columns:max-content minmax(0,1fr);gap:2px 8px;margin:7px 0 0;font-size:11px}",
    ".rd-wyarden .rdw-facts dt{color:var(--w-muted)}",
    ".rd-wyarden .rdw-facts dd{margin:0;color:var(--w-ink);overflow-wrap:anywhere}",
    ".rd-wyarden .rdw-plain{margin:0;padding:0;list-style:none}",
    ".rd-wyarden .rdw-plain li{font:11px/1.45 var(--w-font);color:var(--w-text);overflow-wrap:anywhere}",
    ".rd-wyarden .rdw-acts{margin:4px 0 0;padding:0;list-style:none}",
    ".rd-wyarden .rdw-acts li{margin-top:4px;padding-left:8px;border-left:2px dotted var(--w-line);font-size:11px}",
    ".rd-wyarden .rdw-acts b{display:block;color:var(--w-ink);font-weight:600}",
    ".rd-wyarden .rdw-acts span{color:var(--w-muted)}",
    ".rd-wyarden .rdw-legend{flex:none;max-height:46%;overflow:auto;border-top:1px solid var(--w-line);padding:7px 10px 9px}",
    ".rd-wyarden .rdw-legend summary{cursor:pointer;font-size:11.5px;font-weight:600;color:var(--w-ink)}",
    ".rd-wyarden .rdw-legend h6{margin:7px 0 3px;font-size:10.5px;text-transform:uppercase;letter-spacing:.06em;color:var(--w-muted)}",
    ".rd-wyarden .rdw-lgrid{display:grid;grid-template-columns:1fr 1fr;gap:3px 6px}",
    ".rd-wyarden .rdw-lgrid.wide{grid-template-columns:1fr}",
    ".rd-wyarden .rdw-litem{display:flex;align-items:center;gap:5px;min-width:0;font-size:11px;color:var(--w-text)}",
    ".rd-wyarden .rdw-litem canvas{flex:none}",
    ".rd-wyarden .rdw-litem i{font-style:normal;color:var(--w-muted)}",
    ".rd-wyarden .rdw-sr{position:absolute;width:1px;height:1px;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}"
  ].join("\n");

  function injectStyle() {
    if (document.getElementById(STYLE_ID)) return;
    var s = document.createElement("style");
    s.id = STYLE_ID;
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function isDarkPage() {
    var t = document.documentElement.dataset.theme;
    if (t === "dark") return true;
    if (t === "light") return false;
    return !!(window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches);
  }

  window.ResumeDash.registerDemo(2, {
    title: "Explore the 3D agent monitor",
    blurb: "The real Wyarden 3D Monitor layout, event model, 3D canvas engine and NEXUS / Glasshouse looks, driven here by the project's seeded event simulator instead of live VS Code hooks. Click any shape to inspect it, drag to orbit, or switch agent count and look.",
    source: "wyarden/ui-concepts/monitor-3d-live/media/{layout,model,engine,look-nexus,look-glasshouse,nav}.js + ui-concepts/monitor-3d/feed.js",
    mount: function (container, ctx) {
      injectStyle();
      var dead = false;
      var unmountedCleanup = null;

      var wrap = el("div", "rd-wyarden");
      var loading = el("p", "rdw-note", "Loading 3D monitor engine…");
      wrap.appendChild(loading);
      container.replaceChildren(wrap);

      var scripts = [
        "layout.js",
        "model.js",
        "engine.js",
        "look-nexus.js",
        "look-glasshouse.js",
        "nav.js",
        "feed.js"
      ];

      (async function boot() {
        for (var i = 0; i < scripts.length; i++) {
          await ctx.loadScript(scripts[i]);
          if (dead) return;
        }

        var L = window.MonitorLayout;
        var M = window.MonitorModel;
        var F = window.MonitorFeed;
        var E = window.MonitorEngine;
        var N = window.MonitorNav;
        var LOOKS = window.MonitorLooks;
        if (!L || !M || !F || !E || !N || !LOOKS) {
          loading.textContent = "Could not initialise 3D monitor modules.";
          return;
        }

        var reducedMotion = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
        var state = {
          agents: 4,
          load: "busy",
          seed: 7,
          look: isDarkPage() ? "nexus" : "glasshouse",
          speed: 1,
          selected: "",
          owner: "",
          memo: {},
          attention: "",
          wasRunningBeforeHide: false
        };

        var uid = "rdw-" + Math.random().toString(36).slice(2, 7);
        wrap.replaceChildren();

        var note = el("p", "rdw-note");
        note.innerHTML =
          "<b>Floors for classes, columns for sessions, stable slots:</b> " +
          "drag to orbit, Shift-drag to pan, scroll to zoom, or click any icosahedron (agent), dodecahedron (subagent), tool, MCP server or file. Draws only when data or camera changes." +
          (reducedMotion ? " Reduced motion is active, so the simulated feed starts paused; press Start to step it live." : "");
        wrap.appendChild(note);

        var shell = el("div", "rdw-shell");
        wrap.appendChild(shell);

        // ---- Top bar ----
        var bar = el("div", "rdw-bar");
        var brand = el("div", "rdw-brand");
        brand.append(el("strong", "", "WYARDEN 3D"), el("span", "rdw-badge", "Example data · simulated feed"));

        var feedGrp = el("div", "rdw-grp");
        feedGrp.setAttribute("role", "group");
        feedGrp.setAttribute("aria-label", "Simulated feed");
        var playBtn = el("button", "", reducedMotion ? "Start" : "Pause");
        playBtn.type = "button";
        var speedBtn = el("button", "", "Speed 1x");
        speedBtn.type = "button";

        var agSeg = el("span", "rdw-seg");
        agSeg.setAttribute("role", "group");
        agSeg.setAttribute("aria-label", "Number of agents");
        var agBtns = [1, 4, 12].map(function (n) {
          var b = el("button", "", String(n));
          b.type = "button";
          b.dataset.agents = String(n);
          b.setAttribute("aria-pressed", String(n === state.agents));
          agSeg.appendChild(b);
          return b;
        });

        var loadSeg = el("span", "rdw-seg");
        loadSeg.setAttribute("role", "group");
        loadSeg.setAttribute("aria-label", "Load");
        var loadBtns = [["quiet", "Quiet"], ["busy", "Busy"]].map(function (pair) {
          var b = el("button", "", pair[1]);
          b.type = "button";
          b.dataset.load = pair[0];
          b.setAttribute("aria-pressed", String(pair[0] === state.load));
          loadSeg.appendChild(b);
          return b;
        });
        feedGrp.append(playBtn, speedBtn, el("span", "rdw-lbl", "Agents"), agSeg, loadSeg);

        var lookGrp = el("div", "rdw-grp");
        lookGrp.setAttribute("role", "group");
        lookGrp.setAttribute("aria-label", "Look");
        var lookSeg = el("span", "rdw-seg");
        var lookBtns = [["nexus", "NEXUS"], ["glasshouse", "Glasshouse"]].map(function (pair) {
          var b = el("button", "", pair[1]);
          b.type = "button";
          b.dataset.look = pair[0];
          b.setAttribute("aria-pressed", String(pair[0] === state.look));
          lookSeg.appendChild(b);
          return b;
        });
        var motionBtn = el("button", "", reducedMotion ? "Motion off (reduced)" : "Motion off");
        motionBtn.type = "button";
        motionBtn.setAttribute("aria-pressed", "false");
        if (reducedMotion) motionBtn.disabled = true;
        lookGrp.append(lookSeg, motionBtn);

        bar.append(brand, feedGrp, lookGrp);
        shell.appendChild(bar);

        // ---- Workspace: stage + overlay list twin + side inspector/legend ----
        var work = el("div", "rdw-work");
        shell.appendChild(work);

        // Stage
        var stage = el("div", "rdw-stage");
        var canvas = el("canvas", "rdw-canvas");
        canvas.tabIndex = 0;
        canvas.setAttribute("role", "application");
        canvas.setAttribute("aria-label", "Wyarden 3D Monitor scene: agents, tools, resources and MCP servers");
        var sceneHelp = el("p", "rdw-sr", "Arrow keys move selection; Shift with arrows orbits camera; plus and minus zoom; F frames all; R resets camera; Enter isolates selected column; Escape clears isolation or selection.");
        sceneHelp.id = uid + "-help";
        canvas.setAttribute("aria-describedby", sceneHelp.id);

        var viewBtns = el("div", "rdw-viewbtns");
        viewBtns.setAttribute("role", "group");
        viewBtns.setAttribute("aria-label", "View controls");
        var frameBtn = el("button", "", "Frame all"); frameBtn.type = "button";
        var spreadBtn = el("button", "", "Separate floors"); spreadBtn.type = "button"; spreadBtn.setAttribute("aria-pressed", "false");
        var isolateBtn = el("button", "", "Isolate"); isolateBtn.type = "button"; isolateBtn.setAttribute("aria-pressed", "false"); isolateBtn.disabled = true;
        var tidyBtn = el("button", "", "Tidy"); tidyBtn.type = "button";
        var listBtn = el("button", "", "List"); listBtn.type = "button"; listBtn.setAttribute("aria-pressed", "false");
        viewBtns.append(frameBtn, spreadBtn, isolateBtn, tidyBtn, listBtn);

        var hudBox = el("div", "rdw-hud");
        hudBox.setAttribute("aria-hidden", "true");
        var live = el("p", "rdw-sr");
        live.setAttribute("role", "status");
        live.setAttribute("aria-live", "polite");

        stage.append(canvas, sceneHelp, viewBtns, hudBox, live);
        work.appendChild(stage);

        // List twin (accessible text twin, toggled with List button)
        var twinPanel = el("div", "rdw-twin-panel");
        twinPanel.setAttribute("aria-label", "Everything in the scene, as a list");
        var twinHead = el("div", "rdw-twin-head");
        var twinClose = el("button", "", "Close");
        twinClose.type = "button";
        twinClose.setAttribute("aria-label", "Close scene list");
        twinHead.append(el("strong", "", "Scene list"), twinClose);
        var twinHint = el("p", "rdw-hint", "Up/Down move selection. Waiting agents appear first.");
        twinHint.id = uid + "-th";
        var twin = el("div", "rdw-twin");
        twin.setAttribute("role", "listbox");
        twin.tabIndex = 0;
        twin.setAttribute("aria-label", "Everything in the scene");
        twin.setAttribute("aria-describedby", twinHint.id);
        twinPanel.append(twinHead, twinHint, twin);
        work.appendChild(twinPanel);

        // Side panel: Inspector + Legend
        var side = el("div", "rdw-side");
        var inspBox = el("div", "rdw-insp");
        var legendDet = el("details", "rdw-legend");
        var legendSum = el("summary", "", "Legend (shapes, provider colours, states)");
        var legendBody = el("div");
        legendDet.append(legendSum, legendBody);
        side.append(inspBox, legendDet);
        work.appendChild(side);

        // ---- Model, Feed, View ----
        var model = M.create();
        var feed = F.create({ seed: state.seed, agents: state.agents, load: state.load });
        var pendingRafs = new Set();
        var view = new E.View(canvas, {
          model: model,
          look: LOOKS[state.look],
          onSelect: function (id) { select(id, "scene"); },
          onFrame: onFrame,
          onKey: onKey,
          env: {
            raf: function (fn) {
              if (dead) return 0;
              var rid = requestAnimationFrame(function (ts) {
                pendingRafs.delete(rid);
                if (!dead) fn(ts);
              });
              pendingRafs.add(rid);
              return rid;
            }
          }
        });

        var unsub = feed.subscribe(function (ev) {
          if (dead) return;
          try { model.apply(ev); } catch (e) { model.counts.rejected++; }
          view.dataChanged();
        });

        // ---- HUD ----
        var hud = {};
        [["frames", "frames"], ["ms", "ms"], ["nodes", "nodes"], ["links", "open calls"], ["labels", "captions"], ["events", "events"]].forEach(function (pair) {
          var sp = el("span");
          hud[pair[0]] = el("b", "", "0");
          sp.append(pair[1] + " ", hud[pair[0]]);
          hudBox.appendChild(sp);
        });

        function onFrame(stats, reasons) {
          if (dead) return;
          if (reasons && reasons.has("data")) syncPanels();
          hud.frames.textContent = String(stats.frames);
          hud.ms.textContent = stats.ms.toFixed(1);
          hud.nodes.textContent = String(stats.nodes);
          hud.links.textContent = String(stats.links);
          hud.labels.textContent = String(stats.labels);
          hud.events.textContent = String(model.counts.events);
        }

        // ---- Selection & keyboard ----
        function select(id, from) {
          var n = id ? model.nodes.get(id) : null;
          state.selected = n ? id : "";
          state.owner = n ? (n.owner || "") : "";
          view.setSelected(state.selected);
          renderInspector();
          markTwin(from !== "twin");
          isolateBtn.disabled = view.isolated == null && !(n && n.col !== L.DOCK);
          if (from === "scene" || from === "keys") {
            live.textContent = n ? "Selected. " + N.line(n, model) : "Nothing selected.";
          }
        }

        function keepSelection() {
          if (!state.selected) return;
          var n = model.nodes.get(state.selected);
          if (n && !n.folded) return;
          var next = n ? model.stackId(n.col, n.floor) : (model.nodes.has("a:" + state.owner) ? "a:" + state.owner : "");
          select(next, "model");
        }

        function setIsolated(on) {
          var n = model.nodes.get(state.selected);
          if (on && n && n.col !== L.DOCK) view.isolate(n.col);
          else view.release();
          isolateBtn.setAttribute("aria-pressed", String(view.isolated != null));
          isolateBtn.disabled = view.isolated == null && !(n && n.col !== L.DOCK);
        }

        function onKey(e) {
          if (e.ctrlKey || e.metaKey || e.altKey) return false;
          if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].indexOf(e.key) >= 0 && e.shiftKey) return false;
          if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End"].indexOf(e.key) >= 0) {
            select(N.move(model, state.selected, e.key, state.memo), "keys");
            return true;
          }
          if (e.key === "Escape") {
            if (view.isolated != null) { setIsolated(false); e.stopPropagation(); return true; }
            if (state.selected) { select("", "keys"); e.stopPropagation(); return true; }
            return false;
          }
          if (e.key === "Enter") { setIsolated(view.isolated == null); return true; }
          return false;
        }

        // Prevent parent <dialog> from closing on Escape while clearing isolation, selection, or open scene list.
        var parentDlg = container.closest("dialog");
        function onDlgCancel(e) {
          if (shell.classList.contains("show-list")) {
            e.preventDefault();
            shell.classList.remove("show-list");
            listBtn.setAttribute("aria-pressed", "false");
            listBtn.focus();
            return;
          }
          if (view.isolated != null) {
            e.preventDefault();
            setIsolated(false);
            return;
          }
          if (state.selected && (document.activeElement === canvas || document.activeElement === twin)) {
            e.preventDefault();
            select("", "keys");
          }
        }
        if (parentDlg) parentDlg.addEventListener("cancel", onDlgCancel);

        // ---- Inspector & Legend helpers ----
        function iconCanvas(key, color, size) {
          var c = el("canvas");
          c.width = c.height = size * 2;
          c.style.width = c.style.height = size + "px";
          var g = c.getContext("2d");
          g.scale(2, 2);
          E.drawIcon(g, LOOKS[state.look], key, color, size);
          c.setAttribute("aria-hidden", "true");
          return c;
        }

        function badgeCanvas(status, size) {
          var c = el("canvas");
          var lk = LOOKS[state.look];
          c.width = c.height = size * 2;
          c.style.width = c.style.height = size + "px";
          var g = c.getContext("2d");
          g.scale(2, 2);
          E.drawBadge(g, M.STATES[status].shape, size / 2, size / 2, size * 0.3, lk.palette.state[status], lk.palette.panel);
          c.setAttribute("aria-hidden", "true");
          return c;
        }

        function renderInspector() {
          var n = model.nodes.get(state.selected);
          if (!n) {
            inspBox.replaceChildren(
              el("h5", "", "Inspector"),
              el("p", "", "Click any 3D shape (or focus the scene and use arrow keys) to inspect its live state, recent calls and VS Code actions.")
            );
            return;
          }
          var d = N.describe(n, model);
          var v = view.visual(n);
          var head = el("div", "rdw-insp-head");
          var names = el("div");
          names.append(el("p", "rdw-insp-cls", d.className + (d.kindName ? ": " + d.kindName : "")), el("h5", "", d.title));
          head.append(iconCanvas(v.mesh, v.color, 34), names);
          var parts = [head];
          if (d.stateLine) {
            var sl = el("div", "rdw-insp-state");
            if (M.STATES[d.status] && M.STATES[d.status].shape) sl.append(badgeCanvas(d.status, 16));
            sl.append(el("span", "", d.stateLine));
            parts.push(sl);
          }
          var facts = el("dl", "rdw-facts");
          d.facts.forEach(function (pair) { facts.append(el("dt", "", pair[0]), el("dd", "", pair[1])); });
          parts.push(facts);
          d.lists.forEach(function (list) {
            var ul = el("ul", "rdw-plain");
            list.items.slice(0, 8).forEach(function (item) { ul.append(el("li", "", item)); });
            parts.push(el("h6", "", list.title), ul);
          });
          if (d.actions && d.actions.length) {
            var acts = el("ul", "rdw-acts");
            d.actions.forEach(function (a) {
              var li = el("li");
              li.append(el("b", "", a.label), el("span", "", a.detail));
              acts.append(li);
            });
            parts.push(el("h6", "", "In VS Code"), acts);
          }
          inspBox.replaceChildren.apply(inspBox, parts);
        }

        var countOf = {};
        function buildLegend() {
          var lk = LOOKS[state.look], pal = lk.palette;
          countOf = {};
          function litem(mark, name, key) {
            var row = el("div", "rdw-litem");
            var sp = el("span", "", name);
            if (key) { countOf[key] = el("i", "", ""); sp.append(" ", countOf[key]); }
            row.append(mark, sp);
            return row;
          }
          var classes = el("div", "rdw-lgrid");
          classes.append(
            litem(iconCanvas("agent", pal.provider.claude, 20), "Claude", "agent"),
            litem(iconCanvas("agent", pal.provider.codex, 20), "Codex"),
            litem(iconCanvas("agent", pal.provider.antigravity, 20), "Antigravity"),
            litem(iconCanvas("agent", pal.provider.grok, 20), "Grok"),
            litem(iconCanvas("subagent", pal.cls.subagent, 20), "Subagent", "subagent"),
            litem(iconCanvas("tool", pal.cls.tool, 20), "Tool", "tool"),
            litem(iconCanvas("mcp", pal.cls.mcp, 20), "MCP server", "mcp"),
            litem(iconCanvas("resource.file", pal.cls.resource, 20), "Files", "file")
          );
          var states = el("div", "rdw-lgrid");
          Object.keys(M.STATES).forEach(function (k) {
            if (M.STATES[k].shape) states.append(litem(badgeCanvas(k, 16), M.STATES[k].name));
          });
          legendBody.replaceChildren(
            el("h6", "", "Providers & classes"), classes,
            el("h6", "", "States"), states
          );
          countLegend();
        }

        function countLegend() {
          var counts = Object.assign(model.classCounts(), { file: 0, url: 0, context: 0 });
          model.nodes.forEach(function (n) { if (n.cls === "resource") counts[n.kind]++; });
          Object.keys(countOf).forEach(function (k) { countOf[k].textContent = "(" + (counts[k] || 0) + ")"; });
        }

        // ---- List twin ----
        var rowOf = new Map();
        var rowSeq = 0;
        function rebuildTwin() {
          rowOf.clear();
          var parts = [];
          N.rows(model).forEach(function (group) {
            var box = el("div");
            box.setAttribute("role", "group");
            box.setAttribute("aria-label", group.title);
            var title = el("div", "rdw-twin-title", group.title);
            title.setAttribute("aria-hidden", "true");
            box.appendChild(title);
            group.rows.forEach(function (row) {
              var item = el("div", "rdw-twin-row", row.text);
              item.id = uid + "-r" + (++rowSeq);
              item.setAttribute("role", "option");
              item.dataset.node = row.id;
              item.setAttribute("aria-selected", "false");
              rowOf.set(row.key, item);
              box.appendChild(item);
            });
            parts.push(box);
          });
          if (!parts.length) parts.push(el("p", "rdw-hint", "No session yet."));
          twin.replaceChildren.apply(twin, parts);
          markTwin(false);
        }

        function refreshTwin(ids) {
          ids.forEach(function (id) {
            var n = model.nodes.get(id);
            if (!n || n.folded) return;
            var text = N.line(n, model);
            [id, "attention " + id].forEach(function (key) {
              var item = rowOf.get(key);
              if (item && item.textContent !== text) item.textContent = text;
            });
          });
        }

        function markTwin(scroll) {
          twin.querySelectorAll("[aria-selected='true']").forEach(function (it) { it.setAttribute("aria-selected", "false"); });
          var item = rowOf.get(state.selected);
          if (!item) { twin.removeAttribute("aria-activedescendant"); return; }
          item.setAttribute("aria-selected", "true");
          twin.setAttribute("aria-activedescendant", item.id);
          if (scroll && shell.classList.contains("show-list")) item.scrollIntoView({ block: "nearest" });
        }

        twin.addEventListener("click", function (e) {
          var item = e.target.closest(".rdw-twin-row");
          if (item) select(item.dataset.node, "twin");
        });
        twin.addEventListener("keydown", function (e) {
          var items = Array.prototype.slice.call(twin.querySelectorAll(".rdw-twin-row"));
          var at = items.findIndex(function (it) { return it.getAttribute("aria-selected") === "true"; });
          var map = { ArrowDown: Math.min(items.length - 1, at + 1), ArrowUp: Math.max(0, at - 1), Home: 0, End: items.length - 1 };
          if (map[e.key] === undefined || !items.length) {
            if (e.key === "Escape") { select("", "twin"); e.stopPropagation(); }
            return;
          }
          e.preventDefault();
          var to = map[e.key];
          select(items[to].dataset.node, "twin");
          items[to].scrollIntoView({ block: "nearest" });
          twin.setAttribute("aria-activedescendant", items[to].id);
        });

        function syncPanels() {
          var changes = model.takeChanges();
          keepSelection();
          var waiting = [];
          model.nodes.forEach(function (n) { if (n.cls === "agent" && n.status === "needs") waiting.push(n); });
          waiting.sort(function (a, b) { return a.since - b.since; });
          var attention = waiting.map(function (n) { return n.id; }).join(" ");
          if (changes.structure || attention !== state.attention) { rebuildTwin(); countLegend(); }
          else refreshTwin(changes.ids);
          state.attention = attention;
          if (state.selected && changes.ids.has(state.selected)) renderInspector();
        }

        // ---- Controls ----
        function applyLook() {
          var lk = LOOKS[state.look], pal = lk.palette;
          var vars = [
            ["--w-bg", pal.bg], ["--w-panel", pal.panel], ["--w-line", pal.line],
            ["--w-ink", pal.ink], ["--w-text", pal.caption], ["--w-muted", pal.muted],
            ["--w-accent", pal.accent], ["--w-font", lk.font]
          ];
          vars.forEach(function (pair) { wrap.style.setProperty(pair[0], pair[1]); });
          lookBtns.forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.look === state.look)); });
          view.setLook(lk);
          buildLegend();
          renderInspector();
        }

        function setPlaying(on) {
          if (on) feed.start(); else feed.pause();
          playBtn.textContent = on ? "Pause" : "Start";
        }

        function restart() {
          model = M.create();
          state.attention = "";
          state.memo = {};
          view.setModel(model);
          feed.preset({ agents: state.agents, load: state.load, seed: state.seed });
          feed.warm(45000);
          agBtns.forEach(function (b) { b.setAttribute("aria-pressed", String(Number(b.dataset.agents) === state.agents)); });
          loadBtns.forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.load === state.load)); });
          isolateBtn.setAttribute("aria-pressed", "false");
          select("", "model");
          rebuildTwin();
          countLegend();
          var cols = [];
          for (var c = 0; c < state.agents; c++) cols.push(c);
          view.resetCamera(cols);
        }

        function keepClear() {
          var base = canvas.getBoundingClientRect();
          if (!base.width || !base.height) return;
          view.keepClear = [viewBtns, hudBox].map(function (box) {
            var r = box.getBoundingClientRect();
            return { x: r.left - base.left - 4, y: r.top - base.top - 4, w: r.width + 8, h: r.height + 8 };
          });
        }

        playBtn.addEventListener("click", function () { setPlaying(!feed.running()); });
        speedBtn.addEventListener("click", function () {
          var steps = F.PRESETS.speed;
          state.speed = steps[(steps.indexOf(state.speed) + 1) % steps.length];
          feed.setSpeed(state.speed);
          speedBtn.textContent = "Speed " + state.speed + "x";
        });
        agBtns.forEach(function (b) {
          b.addEventListener("click", function () { state.agents = Number(b.dataset.agents); restart(); });
        });
        loadBtns.forEach(function (b) {
          b.addEventListener("click", function () { state.load = b.dataset.load; restart(); });
        });
        lookBtns.forEach(function (b) {
          b.addEventListener("click", function () { state.look = b.dataset.look; applyLook(); });
        });
        motionBtn.addEventListener("click", function () {
          view.setMotion(!view.motion);
          motionBtn.textContent = view.motion ? "Motion on" : "Motion off";
          motionBtn.setAttribute("aria-pressed", String(view.motion));
        });
        frameBtn.addEventListener("click", function () {
          view.frame(view.isolated == null ? undefined : [view.isolated]);
        });
        spreadBtn.addEventListener("click", function () {
          var on = view.spread === 1;
          view.setSpread(on ? L.SPREAD : 1);
          spreadBtn.setAttribute("aria-pressed", String(on));
          view.frame(view.isolated == null ? undefined : [view.isolated]);
        });
        isolateBtn.addEventListener("click", function () { setIsolated(view.isolated == null); });
        tidyBtn.addEventListener("click", function () { model.tidy(); view.dataChanged(); });
        listBtn.addEventListener("click", function () {
          var on = shell.classList.toggle("show-list");
          listBtn.setAttribute("aria-pressed", String(on));
          if (on) twin.focus();
        });
        twinClose.addEventListener("click", function () {
          shell.classList.remove("show-list");
          listBtn.setAttribute("aria-pressed", "false");
          listBtn.focus();
        });

        function onVis() {
          if (document.hidden) {
            state.wasRunningBeforeHide = feed.running();
            feed.pause();
          } else if (state.wasRunningBeforeHide) {
            state.wasRunningBeforeHide = false;
            feed.start();
          }
        }
        document.addEventListener("visibilitychange", onVis);

        var ro = new ResizeObserver(function () {
          if (dead) return;
          view.resize();
          keepClear();
        });
        ro.observe(stage);

        view.resize();
        applyLook();
        restart();
        keepClear();
        setPlaying(!reducedMotion);

        unmountedCleanup = function () {
          feed.pause();
          unsub();
          ro.disconnect();
          document.removeEventListener("visibilitychange", onVis);
          if (parentDlg) parentDlg.removeEventListener("cancel", onDlgCancel);
          pendingRafs.forEach(function (rid) { cancelAnimationFrame(rid); });
          pendingRafs.clear();
          wrap.remove();
        };
      })().catch(function (err) {
        if (!dead) loading.textContent = "Could not load 3D monitor demo: " + (err && err.message ? err.message : err);
      });

      return function cleanup() {
        dead = true;
        if (unmountedCleanup) { unmountedCleanup(); unmountedCleanup = null; }
      };
    }
  });
})();
