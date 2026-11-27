/* Marrowmere: a playable conversation and the town census.
 *
 * Ported from the private Marrowmere repo:
 *   game/story/dialogue_runner.gd   open / view / choose / resolve_game (start, recap, END, games)
 *   game/story/story_cond.gd        conditions: flags, not, items, history, phase, time, trust
 *   game/story/story_outcome.gd     outcomes: set, add, unlock, clear, take, shelf, evidence, history
 *   game/data/story/compiled/story.json   trees T07 and T11, loaded as-is (data.js)
 *   game/assets/portraits/<id>/<expr>.png 64x64 busts (portraits.js)
 *   data/census-2026.csv, data/census-notes.json, data/canon.json lineages (census.js)
 * Art and fonts from the public companion site (assets/img/places, assets/fonts).
 * Simplified: the mini-games are not included (the visitor chooses win or lose), the story clock is
 * fixed in the BUSY phase, and scene/clock/talk-cost outcomes are ignored.
 */
(function () {
  "use strict";
  var SLUG = "marrowmere";
  var STYLE_ID = "rd-marrowmere-style";

  var CSS = function (base) {
    return [
      '@font-face{font-family:"RD Marrow Silkscreen";src:url("' + base + 'silkscreen.woff2") format("woff2");font-display:swap}',
      '@font-face{font-family:"RD Marrow Fell";src:url("' + base + 'imfell.woff2") format("woff2");font-display:swap}',
      ".rd-marrowmere{container-type:inline-size;color:var(--ink);font-size:15px;line-height:1.5}",
      ".rd-marrowmere *{box-sizing:border-box}",
      ".rd-marrowmere button{font:inherit;color:inherit;cursor:pointer}",
      ".rd-marrowmere button:focus-visible,.rd-marrowmere input:focus-visible{outline:3px solid var(--accent);outline-offset:2px}",
      ".rd-marrowmere .rd-marrowmere-skill{margin:0 0 10px;color:var(--ink-2);font-size:13.5px}",
      ".rd-marrowmere .rd-marrowmere-skill b{color:var(--ink)}",
      ".rd-marrowmere .rd-marrowmere-tabs{display:flex;gap:6px;margin:0 0 10px;flex-wrap:wrap}",
      ".rd-marrowmere .rd-marrowmere-tab{border:1px solid var(--line);background:var(--surface-2);border-radius:999px;padding:5px 14px;font-weight:600;font-size:14px}",
      ".rd-marrowmere .rd-marrowmere-tab[aria-selected=true]{background:var(--c,var(--accent));border-color:var(--c,var(--accent));color:var(--bg)}",
      ".rd-marrowmere .rd-marrowmere-who{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 10px}",
      ".rd-marrowmere .rd-marrowmere-who button{border:1px solid var(--line);background:var(--surface);border-radius:8px;padding:5px 10px;font-size:13.5px;text-align:left}",
      ".rd-marrowmere .rd-marrowmere-who button[aria-pressed=true]{border-color:var(--c,var(--accent));box-shadow:inset 0 0 0 1px var(--c,var(--accent))}",
      ".rd-marrowmere .rd-marrowmere-who small{color:var(--ink-3);font-family:'JetBrains Mono',monospace;font-size:11.5px}",
      ".rd-marrowmere .rd-marrowmere-grid{display:grid;gap:12px;grid-template-columns:minmax(0,1fr)}",
      "@container (min-width:640px){.rd-marrowmere .rd-marrowmere-grid{grid-template-columns:minmax(0,1fr) 232px}}",
      /* the game screen: fixed night palette from the companion site's css/site.css */
      ".rd-marrowmere .rd-marrowmere-screen{background:#120f24;color:#d9d4e6;border-radius:6px;overflow:hidden;border:2px solid #0b0a10;font-family:'RD Marrow Fell','IM Fell English',Georgia,serif}",
      ".rd-marrowmere .rd-marrowmere-scene{position:relative;aspect-ratio:2.5/1;background:#1d1838 center/cover no-repeat;image-rendering:pixelated}",
      ".rd-marrowmere .rd-marrowmere-place{position:absolute;left:8px;top:8px;font-family:'RD Marrow Silkscreen',monospace;font-size:11px;letter-spacing:.04em;background:rgba(11,10,16,.78);color:#f2b552;padding:2px 7px;border-radius:2px}",
      ".rd-marrowmere .rd-marrowmere-stage{margin:0;padding:6px 10px;background:#1d1838;border-top:1px solid #3b2d6b;color:#a9a5b4;font-style:italic;font-size:13.5px;line-height:1.4}",
      ".rd-marrowmere .rd-marrowmere-stage span{font-style:normal;font-family:'RD Marrow Silkscreen',monospace;font-size:10px;color:#b88a8f;margin-right:6px;letter-spacing:.04em}",
      ".rd-marrowmere .rd-marrowmere-box{display:flex;gap:12px;padding:12px;min-height:152px;background:#0b0a10;border-top:2px solid #3b2d6b;align-items:flex-start}",
      ".rd-marrowmere .rd-marrowmere-bust{flex:0 0 auto;width:128px;height:128px;background:#1d1838;border:2px solid #3b2d6b;border-radius:2px;image-rendering:pixelated;display:block}",
      ".rd-marrowmere .rd-marrowmere-bust[hidden]{display:none}",
      "@container (max-width:420px){.rd-marrowmere .rd-marrowmere-bust{width:64px;height:64px}}",
      ".rd-marrowmere .rd-marrowmere-say{flex:1 1 auto;min-width:0}",
      ".rd-marrowmere .rd-marrowmere-name{font-family:'RD Marrow Silkscreen',monospace;color:#f2b552;font-size:13px;letter-spacing:.04em;margin:0 0 2px}",
      ".rd-marrowmere .rd-marrowmere-name.is-thought{color:#a7c3e6}",
      ".rd-marrowmere .rd-marrowmere-text{margin:0;font-size:18px;line-height:1.4;color:#e9ecf5;overflow-wrap:break-word}",
      ".rd-marrowmere .rd-marrowmere-text.is-thought{font-style:italic;color:#a7c3e6}",
      ".rd-marrowmere .rd-marrowmere-count{font-family:'RD Marrow Silkscreen',monospace;font-size:10px;color:#a9a5b4;margin-left:6px}",
      ".rd-marrowmere .rd-marrowmere-acts{display:flex;flex-direction:column;gap:6px;padding:0 12px 12px;background:#0b0a10}",
      ".rd-marrowmere .rd-marrowmere-act{display:block;width:100%;text-align:left;background:#1d1838;color:#e9ecf5;border:1px solid #3b2d6b;border-radius:2px;padding:7px 10px;font-family:'RD Marrow Fell','IM Fell English',Georgia,serif;font-size:16px;line-height:1.3}",
      ".rd-marrowmere .rd-marrowmere-act:hover{border-color:#f2b552}",
      ".rd-marrowmere .rd-marrowmere-act:focus-visible{outline:3px solid #f2b552;outline-offset:1px}",
      ".rd-marrowmere .rd-marrowmere-act b{font-family:'RD Marrow Silkscreen',monospace;font-weight:400;color:#f2b552;font-size:12px;margin-right:8px}",
      ".rd-marrowmere .rd-marrowmere-act.is-next{width:auto;align-self:flex-end;font-family:'RD Marrow Silkscreen',monospace;font-size:12px;color:#ffd88a;padding:6px 12px}",
      ".rd-marrowmere .rd-marrowmere-act.is-game{border-color:#e6c45a}",
      ".rd-marrowmere .rd-marrowmere-sys{margin:0;font-family:'RD Marrow Silkscreen',monospace;font-size:11px;color:#b88a8f;letter-spacing:.03em}",
      ".rd-marrowmere .rd-marrowmere-tip{margin:8px 0 0;color:var(--ink-2);font-size:13px}",
      ".rd-marrowmere .rd-marrowmere-note{background:var(--surface);border:1px solid var(--line);border-radius:10px;padding:10px 12px;font-size:13.5px;align-self:start}",
      ".rd-marrowmere .rd-marrowmere-note h4{margin:8px 0 4px;font:600 12px/1.3 'Space Grotesk',sans-serif;text-transform:uppercase;letter-spacing:.06em;color:var(--ink-3)}",
      ".rd-marrowmere .rd-marrowmere-note h4:first-child{margin-top:0}",
      ".rd-marrowmere .rd-marrowmere-note ul{list-style:none;margin:0;padding:0}",
      ".rd-marrowmere .rd-marrowmere-note li{margin:0 0 6px;padding-left:10px;border-left:3px solid var(--c,var(--accent))}",
      ".rd-marrowmere .rd-marrowmere-note li.is-new{background:var(--surface-2)}",
      ".rd-marrowmere .rd-marrowmere-note .rd-marrowmere-empty{color:var(--ink-3);border-left-color:var(--line);font-style:italic}",
      ".rd-marrowmere .rd-marrowmere-note code{font-family:'JetBrains Mono',monospace;font-size:11.5px;color:var(--ink-2);overflow-wrap:anywhere}",
      ".rd-marrowmere .rd-marrowmere-note small{display:block;color:var(--ink-2)}",
      ".rd-marrowmere .rd-marrowmere-reset{margin-top:6px;border:1px solid var(--line);background:var(--surface-2);border-radius:6px;padding:4px 10px;font-size:12.5px}",
      /* census */
      ".rd-marrowmere .rd-marrowmere-cs{display:grid;gap:12px;grid-template-columns:minmax(0,1fr)}",
      "@container (min-width:640px){.rd-marrowmere .rd-marrowmere-cs{grid-template-columns:240px minmax(0,1fr)}}",
      ".rd-marrowmere .rd-marrowmere-search{display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin:0 0 8px}",
      ".rd-marrowmere .rd-marrowmere-search label{font-weight:600;font-size:13.5px}",
      ".rd-marrowmere .rd-marrowmere-search input{flex:1 1 140px;min-width:0;font:inherit;padding:6px 9px;border:1px solid var(--line);border-radius:8px;background:var(--surface);color:var(--ink)}",
      ".rd-marrowmere .rd-marrowmere-chips{display:flex;flex-wrap:wrap;gap:4px;margin:0 0 10px}",
      ".rd-marrowmere .rd-marrowmere-chip{border:1px solid var(--line);background:var(--surface-2);border-radius:999px;padding:2px 9px;font-size:12.5px}",
      ".rd-marrowmere .rd-marrowmere-list{max-height:340px;overflow:auto;border:1px solid var(--line);border-radius:10px;background:var(--surface)}",
      ".rd-marrowmere .rd-marrowmere-list button,.rd-marrowmere .rd-marrowmere-pp{display:flex;gap:8px;align-items:baseline;width:100%;text-align:left;background:none;border:0;border-bottom:1px solid var(--line);padding:6px 10px;font-size:13.5px}",
      ".rd-marrowmere .rd-marrowmere-list button[aria-current=true]{background:var(--surface-2);box-shadow:inset 3px 0 0 var(--c,var(--accent))}",
      ".rd-marrowmere .rd-marrowmere-list small,.rd-marrowmere .rd-marrowmere-pp small{color:var(--ink-3);margin-left:auto;white-space:nowrap;font-family:'JetBrains Mono',monospace;font-size:11px}",
      ".rd-marrowmere .rd-marrowmere-dot{flex:0 0 auto;width:9px;height:9px;border-radius:50%;display:inline-block;align-self:center}",
      ".rd-marrowmere .rd-marrowmere-dot.living{background:#d99a2b}.rd-marrowmere .rd-marrowmere-dot.kept{background:#5d8fd0}.rd-marrowmere .rd-marrowmere-dot.other{background:#8a6bd1}.rd-marrowmere .rd-marrowmere-dot.gone{background:transparent;border:1.5px dashed var(--ink-3)}",
      ".rd-marrowmere .rd-marrowmere-card{background:var(--surface);border:1px solid var(--line);border-radius:10px;padding:12px 14px;min-width:0}",
      ".rd-marrowmere .rd-marrowmere-card h4{margin:0 0 2px;font:600 18px/1.25 'Space Grotesk',sans-serif}",
      ".rd-marrowmere .rd-marrowmere-card h5{margin:12px 0 4px;font:600 12px/1.3 'Space Grotesk',sans-serif;text-transform:uppercase;letter-spacing:.06em;color:var(--ink-3)}",
      ".rd-marrowmere .rd-marrowmere-card dl{display:grid;grid-template-columns:max-content minmax(0,1fr);gap:2px 10px;margin:6px 0;font-size:13.5px}",
      ".rd-marrowmere .rd-marrowmere-card dt{color:var(--ink-3)}.rd-marrowmere .rd-marrowmere-card dd{margin:0;overflow-wrap:break-word}",
      ".rd-marrowmere .rd-marrowmere-flav{font-style:italic;color:var(--ink-2);margin:6px 0}",
      ".rd-marrowmere .rd-marrowmere-links{display:flex;flex-wrap:wrap;gap:4px}",
      ".rd-marrowmere .rd-marrowmere-links button,.rd-marrowmere .rd-marrowmere-links span{display:inline-flex;gap:5px;align-items:center;border:1px solid var(--line);background:var(--surface-2);border-radius:6px;padding:2px 8px;font-size:12.5px}",
      ".rd-marrowmere .rd-marrowmere-links span{background:none;color:var(--ink-2)}",
      ".rd-marrowmere .rd-marrowmere-links .is-me{border-color:var(--c,var(--accent));font-weight:600}",
      ".rd-marrowmere .rd-marrowmere-gen{display:grid;grid-template-columns:22px minmax(0,1fr);gap:4px;align-items:start;margin:0 0 4px}",
      ".rd-marrowmere .rd-marrowmere-gen>i{font-style:normal;color:var(--ink-3);font-family:'JetBrains Mono',monospace;font-size:11px;padding-top:4px}",
      ".rd-marrowmere .rd-marrowmere-legend{font-size:12px;color:var(--ink-2);display:flex;gap:10px;flex-wrap:wrap;margin:6px 0 0}",
      ".rd-marrowmere .rd-marrowmere-legend span{display:inline-flex;gap:4px;align-items:center}",
      ".rd-marrowmere .rd-marrowmere-muted{color:var(--ink-3);font-size:12.5px;margin:4px 0}"
    ].join("\n");
  };

  var TREES = [
    { id: "T07", label: "Suzon, Posy and Hedge", where: "Hedge's kitchen", img: "I08.jpg" },
    { id: "T11", label: "Maudie Danielson", where: "The Mere, in Maudie's boat", img: "E10.jpg" }
  ];
  // Node-specific backdrop: the drowned chapel seen through glass water (companion site place I38).
  var NODE_IMG = { "T11:glass_win": "I38.jpg" };

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function list(v) { return v == null ? [] : Array.isArray(v) ? v : [v]; }

  /* ---------------- story state + runner (port of StoryState / StoryCond / StoryOutcome / DialogueRunner) */
  function newState() {
    return { flags: {}, history: [], shelf: [], items: [], games_won: {}, won_with: {}, visits: {}, talked: {},
      phase: "BUSY", clock: 19 * 60, fresh: {} };
  }

  function cond(c, s) {
    if (c == null) return true;
    for (var k in c) {
      var v = c[k];
      if (k === "flags") { if (!list(v).every(function (f) { return !!s.flags[f]; })) return false; }
      else if (k === "not") { if (list(v).some(function (f) { return !!s.flags[f]; })) return false; }
      else if (k === "items") { if (!list(v).every(function (i) { return s.items.indexOf(i) >= 0; })) return false; }
      else if (k === "history") { if (!list(v).every(function (h) { return s.history.indexOf(h) >= 0; })) return false; }
      else if (k === "phase") { var ph = list(v); if (ph.indexOf("ANY") < 0 && ph.indexOf(s.phase) < 0) return false; }
      else if (k === "time") {
        var t = s.clock;
        if (v.op) { var m = v.min; if (!({ ">=": t >= m, "<=": t <= m, ">": t > m, "<": t < m, "==": t === m })[v.op]) return false; }
        else if (t < v.from || t > v.to) return false;
      } else if (k === "trust") {
        // story_cond.gd: that principal's game won, and talked to again since.
        var ok = list(v).every(function (id) { return id in s.won_with && (s.talked[id] || 0) > s.won_with[id]; });
        if (!ok) return false;
      }
    }
    return true;
  }

  function apply(o, s) {
    if (!o) return;
    var mark = function (k) { s.fresh[k] = true; };
    if (o.set) {
      if (Array.isArray(o.set)) o.set.forEach(function (f) { if (!s.flags[f]) mark("f:" + f); s.flags[f] = true; });
      else for (var f in o.set) { s.flags[f] = o.set[f]; mark("f:" + f); }
    }
    if (o.add) for (var a in o.add) s.flags[a] = (+s.flags[a] || 0) + o.add[a];
    list(o.unlock).forEach(function (f) { if (!s.flags[f]) mark("f:" + f); s.flags[f] = true; });
    list(o.clear).forEach(function (f) { delete s.flags[f]; });
    list(o.take).forEach(function (i) { s.items = [i]; });
    if (o.drop) s.items = [];
    list(o.shelf).forEach(function (k) { if (s.shelf.indexOf(k) < 0) { s.shelf.push(k); mark("s:" + k); } });
    list(o.evidence).forEach(function (e) { s.flags["EV_" + e] = true; mark("f:EV_" + e); });
    list(o.history).forEach(function (h) { if (s.history.indexOf(h) < 0) { s.history.push(h); mark("h:" + h); } });
  }

  function trustIds(v, into) {
    if (Array.isArray(v)) v.forEach(function (x) { trustIds(x, into); });
    else if (v && typeof v === "object") {
      if (v.trust != null) list(v.trust).forEach(function (w) { if (into.indexOf(w) < 0) into.push(w); });
      for (var k in v) trustIds(v[k], into);
    }
    return into;
  }

  function Runner(tree, state) {
    this.tree = tree; this.s = state; this.node = null; this.nodeId = ""; this.lines = [];
    this.closed = true; this.waiting = null;
  }
  Runner.prototype.open = function () {
    var t = this.tree, s = this.s;
    var seen = s.visits[t.id] || 0;
    s.visits[t.id] = seen + 1;
    var speaker = t.speakers_ids[0];
    trustIds(t.nodes, [speaker]).forEach(function (w) { s.talked[w] = (s.talked[w] || 0) + 1; });
    this.closed = false; this.waiting = null;
    var go = t.start;
    if (seen > 0) {
      var rows = list(t.recap);
      for (var i = 0; i < rows.length; i++) if (cond(rows[i]["if"], s)) { go = rows[i].go; break; }
    }
    this.follow(go);
  };
  Runner.prototype.target = function (go) {
    if (typeof go === "string") return go;
    var rows = list(go);
    for (var i = 0; i < rows.length; i++) if (cond(rows[i]["if"], this.s)) return rows[i].to;
    return "END";
  };
  Runner.prototype.follow = function (go) {
    var to = this.target(go);
    if (to === "END") { this.close(); return; }
    var n = this.tree.nodes[to];
    if (!n) { this.close(); this.lines = [{ who: "thought", text: "[missing: " + to + "]" }]; return; }
    this.nodeId = to; this.node = n; this.lines = n.say.slice();
    apply(n["do"], this.s);
    if (!n.choices.length) this.closed = true;
  };
  Runner.prototype.close = function () { this.closed = true; this.node = null; this.nodeId = ""; this.lines = []; this.waiting = null; };
  Runner.prototype.choices = function () {
    if (this.closed || this.waiting || !this.node) return [];
    var s = this.s;
    return this.node.choices.map(function (c, i) { return { c: c, i: i }; })
      .filter(function (x) { return cond(x.c["if"], s); });
  };
  Runner.prototype.choose = function (i) {
    var c = this.node && this.node.choices[i];
    if (!c || this.closed || this.waiting || !cond(c["if"], this.s)) return;
    apply(c["do"], this.s);
    if (c.play) {
      var g = this.tree.games[c.play];
      this.waiting = { id: c.play, plays: g.plays, win: g.win, retry: g.retry };
      this.lines = [];
    } else this.follow(c.go);
  };
  Runner.prototype.resolveGame = function (won) {
    var g = this.waiting; if (!g) return;
    this.waiting = null;
    if (!won) { this.lines = g.retry.slice(); return; }
    var s = this.s;
    s.games_won[g.id] = true;
    // dialogue_runner.gd _principal: first trust id in the win node's choices, else the speaker.
    var ids = trustIds(this.tree.nodes[g.win] && this.tree.nodes[g.win].choices, []);
    var who = ids[0] || this.tree.speakers_ids[0];
    if (!(who in s.won_with)) s.won_with[who] = s.talked[who] || 0;
    this.follow(g.win);
  };

  /* ---------------- mount */
  function mount(container, ctx) {
    var base = ctx.base || "demos/" + SLUG + "/";
    if (!document.getElementById(STYLE_ID)) {
      var st = document.createElement("style");
      st.id = STYLE_ID; st.textContent = CSS(base);
      document.head.appendChild(st);
    }
    var root = el("div", "rd-marrowmere");
    container.appendChild(root);
    var loading = el("p", "rd-marrowmere-skill", "Loading the dialogue trees…");
    root.appendChild(loading);
    var dead = false;

    Promise.all([ctx.loadScript("data.js"), ctx.loadScript("portraits.js")]).then(function () {
      if (dead) return;
      root.removeChild(loading);
      build();
    }).catch(function (e) { loading.textContent = "Could not load the demo data (" + e.message + ")."; });

    function build() {
      var D = window.RD_DATA_marrowmere, P = window.RD_PORTRAITS_marrowmere;
      var state = newState();
      var cur = null, runner = null, idx = 0;

      var skill = el("p", "rd-marrowmere-skill");
      skill.innerHTML = "<b>Technique:</b> the game's own compiled YAML dialogue trees, run by a JavaScript port of its dialogue runner: conditions, outcomes, clue awards and the trust rule. Every line is from the project.";
      root.appendChild(skill);

      var tabs = el("div", "rd-marrowmere-tabs"); tabs.setAttribute("role", "tablist");
      var tabTalk = el("button", "rd-marrowmere-tab", "Talk"), tabCensus = el("button", "rd-marrowmere-tab", "Census");
      [tabTalk, tabCensus].forEach(function (b) { b.type = "button"; b.setAttribute("role", "tab"); tabs.appendChild(b); });
      root.appendChild(tabs);
      var talkPane = el("div"), censusPane = el("div");
      talkPane.setAttribute("role", "tabpanel"); censusPane.setAttribute("role", "tabpanel");
      root.appendChild(talkPane); root.appendChild(censusPane);
      var censusBuilt = false;
      function showTab(which) {
        tabTalk.setAttribute("aria-selected", which === "talk"); tabCensus.setAttribute("aria-selected", which === "census");
        talkPane.hidden = which !== "talk"; censusPane.hidden = which !== "census";
        if (which === "census" && !censusBuilt) {
          censusBuilt = true;
          censusPane.appendChild(el("p", "rd-marrowmere-muted", "Loading the census…"));
          ctx.loadScript("census.js").then(function () { if (!dead) { censusPane.innerHTML = ""; buildCensus(censusPane); } })
            .catch(function () { censusPane.textContent = "Could not load the census."; });
        }
      }
      tabTalk.onclick = function () { showTab("talk"); };
      tabCensus.onclick = function () { showTab("census"); };

      /* talk pane */
      var who = el("div", "rd-marrowmere-who"); who.setAttribute("aria-label", "Who to talk to");
      var whoBtns = TREES.map(function (t) {
        var b = el("button"); b.type = "button";
        b.appendChild(document.createTextNode(t.label + " "));
        b.appendChild(el("small", null, t.id));
        b.onclick = function () { openTree(t, true); };
        who.appendChild(b); return b;
      });
      talkPane.appendChild(who);
      var grid = el("div", "rd-marrowmere-grid");
      talkPane.appendChild(grid);
      var screen = el("div", "rd-marrowmere-screen");
      var scene = el("div", "rd-marrowmere-scene"); scene.setAttribute("role", "img");
      var placeTag = el("div", "rd-marrowmere-place");
      scene.appendChild(placeTag);
      var stage = el("p", "rd-marrowmere-stage");
      var box = el("div", "rd-marrowmere-box"); box.setAttribute("aria-live", "polite");
      var bust = el("img", "rd-marrowmere-bust"); bust.alt = ""; bust.width = 128; bust.height = 128;
      var say = el("div", "rd-marrowmere-say");
      var nameEl = el("p", "rd-marrowmere-name"), textEl = el("p", "rd-marrowmere-text");
      say.appendChild(nameEl); say.appendChild(textEl);
      box.appendChild(bust); box.appendChild(say);
      var acts = el("div", "rd-marrowmere-acts");
      screen.appendChild(scene); screen.appendChild(stage); screen.appendChild(box); screen.appendChild(acts);
      var stageCol = el("div");
      stageCol.appendChild(screen);
      var tip = el("p", "rd-marrowmere-tip", "Tip: residents only tell their secret once you have their trust. As in the game, that means winning their mini-game, leaving, and talking to them again. Clues found in one conversation open new choices in the other.");
      stageCol.appendChild(tip);
      grid.appendChild(stageCol);
      var note = el("aside", "rd-marrowmere-note"); note.setAttribute("aria-label", "Notebook");
      grid.appendChild(note);

      function act(label, key, cls, fn) {
        var b = el("button", "rd-marrowmere-act" + (cls ? " " + cls : ""));
        b.type = "button";
        if (key) b.appendChild(el("b", null, key));
        b.appendChild(document.createTextNode(label));
        b.onclick = fn; acts.appendChild(b); return b;
      }

      function openTree(t, focus) {
        cur = t; runner = new Runner(D.trees[t.id], state); runner.open(); idx = 0;
        whoBtns.forEach(function (b, i) { b.setAttribute("aria-pressed", TREES[i] === t); });
        render(focus);
      }

      function render(focus) {
        var t = cur;
        var nodeImg = NODE_IMG[t.id + ":" + runner.nodeId] || t.img;
        scene.style.backgroundImage = "url('" + base + nodeImg + "')";
        scene.setAttribute("aria-label", t.where);
        placeTag.textContent = t.where.toUpperCase();
        var stg = runner.node && runner.node.stage;
        stage.innerHTML = "";
        if (runner.waiting) { stage.appendChild(el("span", null, "MINI-GAME")); stage.appendChild(document.createTextNode(runner.waiting.plays)); }
        else if (stg) { stage.appendChild(el("span", null, "STAGE")); stage.appendChild(document.createTextNode(stg)); }
        stage.hidden = !stage.firstChild;

        var line = runner.lines[idx];
        if (line) {
          var thought = line.who === "thought";
          nameEl.className = "rd-marrowmere-name" + (thought ? " is-thought" : "");
          nameEl.textContent = thought ? "Thought" : (D.cast[line.who] || line.who);
          if (runner.lines.length > 1) nameEl.appendChild(el("span", "rd-marrowmere-count", (idx + 1) + "/" + runner.lines.length));
          textEl.className = "rd-marrowmere-text" + (thought ? " is-thought" : "");
          textEl.textContent = line.text;
          var faces = P[line.who];
          bust.hidden = !faces;
          if (faces) { bust.src = faces[line.expr || "neutral"] || faces.neutral; bust.alt = (D.cast[line.who] || "") + ", " + (line.expr || "neutral"); }
        } else if (runner.waiting) {
          bust.hidden = true; nameEl.className = "rd-marrowmere-name"; nameEl.textContent = "Mini-game";
          textEl.className = "rd-marrowmere-text"; textEl.textContent = runner.waiting.plays;
        } else {
          bust.hidden = true; nameEl.className = "rd-marrowmere-name is-thought"; nameEl.textContent = "The conversation ends";
          textEl.className = "rd-marrowmere-text is-thought";
          textEl.textContent = "You leave " + t.where.replace(/^The /, "the ") + ". Visits so far: " + (state.visits[t.id] || 0) + ".";
        }

        acts.innerHTML = "";
        var first = null;
        if (line && idx < runner.lines.length - 1) {
          first = act("Next ▸", null, "is-next", function () { idx++; render(true); });
        } else if (runner.waiting) {
          acts.appendChild(el("p", "rd-marrowmere-sys", "The mini-games are not part of this demo. Choose how it went:"));
          first = act("Win the game", "W", "is-game", function () { runner.resolveGame(true); idx = 0; render(true); });
          act("Lose the game", "L", "is-game", function () { runner.resolveGame(false); idx = 0; render(true); });
        } else if (!runner.closed) {
          runner.choices().forEach(function (x, n) {
            var c = x.c, label = c.text;
            var b = act(label, String(n + 1), c.play ? "is-game" : "", function () { runner.choose(x.i); idx = 0; render(true); });
            if (!first) first = b;
          });
        } else {
          first = act("Talk again (a later visit)", null, "", function () { openTree(cur, true); });
          var other = TREES[TREES.indexOf(cur) ? 0 : 1];
          act("Go and talk to " + other.label, null, "", function () { openTree(other, true); });
        }
        renderNote();
        if (focus && first && root.contains(document.activeElement)) first.focus({ preventScroll: true });
      }

      function li(ul, html, isNew) {
        var x = el("li", isNew ? "is-new" : ""); x.innerHTML = html; ul.appendChild(x);
      }
      function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

      function renderNote() {
        note.innerHTML = "";
        note.appendChild(el("h4", null, "Notebook: clues"));
        var ul = el("ul"); note.appendChild(ul);
        if (!state.history.length) li(ul, "No clues yet. Win a mini-game to find one.", false), ul.lastChild.className = "rd-marrowmere-empty";
        state.history.forEach(function (h) {
          var r = D.history[h];
          li(ul, "<strong>" + esc(r.title) + "</strong> <code>" + h + "</code><small>" + esc(r.text) + "</small>", state.fresh["h:" + h]);
        });
        note.appendChild(el("h4", null, "Keepsake shelf"));
        ul = el("ul"); note.appendChild(ul);
        if (!state.shelf.length) { li(ul, "Empty.", false); ul.lastChild.className = "rd-marrowmere-empty"; }
        state.shelf.forEach(function (k) {
          var r = D.shelf[k];
          li(ul, "<strong>" + esc(r.name) + "</strong><small>" + esc(r.look) + "</small>", state.fresh["s:" + k]);
        });
        note.appendChild(el("h4", null, "Trust"));
        ul = el("ul"); note.appendChild(ul);
        var tr = D.trees[cur.id];
        trustIds(tr.nodes, []).forEach(function (id) {
          var won = id in state.won_with, ok = cond({ trust: id }, state);
          li(ul, esc(D.cast[id]) + ": " + (ok ? "<strong>trusted</strong>" : won ? "game won; talk again" : "not yet"), false);
        });
        note.appendChild(el("h4", null, "Flags set"));
        ul = el("ul"); note.appendChild(ul);
        var fl = Object.keys(state.flags);
        if (!fl.length) { li(ul, "None.", false); ul.lastChild.className = "rd-marrowmere-empty"; }
        fl.forEach(function (f) { li(ul, "<code>" + esc(f) + "</code>", state.fresh["f:" + f]); });
        var reset = el("button", "rd-marrowmere-reset", "Start the evening over");
        reset.type = "button";
        reset.onclick = function () { state = newState(); openTree(cur, false); };
        note.appendChild(reset);
        state.fresh = {};
      }

      showTab("talk");
      openTree(TREES[0], false);
    }

    /* ---------------- census tab */
    function buildCensus(pane) {
      var C = window.RD_CENSUS_marrowmere;
      var col = {}; C.cols.forEach(function (c, i) { col[c] = i; });
      var rows = C.rows.map(function (r, i) {
        var o = {}; C.cols.forEach(function (c, j) { o[c] = r[j]; }); o.i = i; return o;
      });
      function surnames(name) {
        var out = [];
        var m = name.match(/\(born ([^)]+)\)/); if (m) out.push(m[1]);
        var base = name.replace(/\(.*?\)/g, "").replace(/,.*$/, "").trim().split(/\s+/);
        out.push(base[base.length - 1]);
        return out.map(function (s) { return s.toLowerCase(); });
      }
      rows.forEach(function (r) { r.sn = surnames(r.name); });
      var byId = {}; rows.forEach(function (r) { if (r.id) byId[r.id] = r; });
      // A lineage entry without a principal id is the census row with the same name and birth year.
      function findByName(n, born) {
        var i;
        for (i = 0; i < rows.length; i++) if (rows[i].name === n && (!rows[i].born || +rows[i].born === +born)) return rows[i];
        var parts = n.split(" "), first = parts[0], last = parts[parts.length - 1].toLowerCase();
        for (i = 0; i < rows.length; i++) {
          var r = rows[i];
          if (+r.born === +born && r.sn.indexOf(last) >= 0 && (r.name.indexOf(first + " ") === 0 || r.name.indexOf("'" + first + "'") >= 0)) return r;
        }
        return null;
      }
      var counts = { living: 0, kept: 0, other: 0 };
      rows.forEach(function (r) { counts[r.status] = (counts[r.status] || 0) + 1; });

      pane.appendChild(el("p", "rd-marrowmere-skill",
        "The project's generated census: " + rows.length + " fictional residents (" + counts.living + " living, " + counts.kept + " kept, " + counts.other + " other), " +
        "with households and the canon family lines. Names are canon v2, before the game renamed some families (Cattermole became Cadieux, Dimmock became Danielson)."));
      var cs = el("div", "rd-marrowmere-cs"); pane.appendChild(cs);
      var left = el("div"), card = el("div", "rd-marrowmere-card");
      cs.appendChild(left); cs.appendChild(card);
      var form = el("div", "rd-marrowmere-search");
      var lab = el("label", null, "Surname"); lab.htmlFor = "rd-marrowmere-q";
      var inp = el("input"); inp.id = "rd-marrowmere-q"; inp.type = "search"; inp.autocomplete = "off"; inp.spellcheck = false;
      inp.value = "Cattermole";
      form.appendChild(lab); form.appendChild(inp); left.appendChild(form);
      var chips = el("div", "rd-marrowmere-chips");
      Object.keys(C.lineages).forEach(function (f) {
        var b = el("button", "rd-marrowmere-chip", f); b.type = "button";
        b.onclick = function () { inp.value = f; search(); };
        chips.appendChild(b);
      });
      left.appendChild(chips);
      var countEl = el("p", "rd-marrowmere-muted"); left.appendChild(countEl);
      var listEl = el("div", "rd-marrowmere-list"); listEl.setAttribute("aria-label", "Matching residents");
      left.appendChild(listEl);
      var legend = el("div", "rd-marrowmere-legend");
      [["living", "living"], ["kept", "kept (stayed after death)"], ["other", "other"], ["gone", "gone / not in census"]].forEach(function (x) {
        var s = el("span"); s.appendChild(el("i", "rd-marrowmere-dot " + x[0])); s.appendChild(document.createTextNode(x[1])); legend.appendChild(s);
      });
      left.appendChild(legend);
      var selected = null;

      function years(r) { return r.born + "–" + (r.died || ""); }
      function search() {
        var q = inp.value.trim().toLowerCase();
        listEl.innerHTML = "";
        var hits = q ? rows.filter(function (r) { return r.sn.some(function (s) { return s.indexOf(q) === 0; }); }) : [];
        hits.sort(function (a, b) { return (+a.born) - (+b.born); });
        countEl.textContent = q ? hits.length + " resident" + (hits.length === 1 ? "" : "s") + " named " + inp.value.trim() + "…" : "Type a surname.";
        hits.slice(0, 120).forEach(function (r) {
          var b = el("button"); b.type = "button";
          b.appendChild(el("i", "rd-marrowmere-dot " + r.status));
          b.appendChild(el("span", null, r.name));
          b.appendChild(el("small", null, years(r)));
          if (r === selected) b.setAttribute("aria-current", "true");
          b.onclick = function () { show(r); if (root.clientWidth < 640) card.scrollIntoView({ block: "start" }); };
          listEl.appendChild(b);
        });
        if (q && !hits.length) countEl.textContent = "No resident with that surname. Try one of the family names above.";
      }
      inp.addEventListener("input", search);

      function personBtn(r, me) {
        var b = el("button", me ? "is-me" : ""); b.type = "button";
        b.appendChild(el("i", "rd-marrowmere-dot " + r.status));
        b.appendChild(document.createTextNode(r.name));
        b.onclick = function () { show(r, true); };
        return b;
      }

      function show(r, fromLink) {
        selected = r;
        card.innerHTML = "";
        card.appendChild(el("h4", null, r.name));
        var dl = el("dl");
        function row(k, v) { if (!v) return; dl.appendChild(el("dt", null, k)); dl.appendChild(el("dd", null, v)); }
        row("Status", r.status + (r.status === "kept" ? " (apparent age " + r.apparent_age + ")" : r.status === "living" ? ", " + r.apparent_age : ""));
        row("Born", r.born); row("Died", r.died);
        row("Street", r.street); row("Household", r.household); row("Occupation", r.occupation);
        row("Census note", r.note && r.note.indexOf("principal") === 0 ? "a principal resident" : r.note);
        card.appendChild(dl);
        if (r.flavour) card.appendChild(el("p", "rd-marrowmere-flav", r.flavour));

        var hh = r.household ? rows.filter(function (o) { return o.household === r.household; }) : [];
        if (hh.length > 1) {
          card.appendChild(el("h5", null, "Same household (" + hh.length + ")"));
          var links = el("div", "rd-marrowmere-links");
          hh.slice(0, 40).forEach(function (o) { links.appendChild(personBtn(o, o === r)); });
          card.appendChild(links);
        }

        // Family line from canon.json lineages: by principal id, else by name.
        var fam = null;
        Object.keys(C.lineages).forEach(function (f) {
          C.lineages[f].line.forEach(function (g) { g.forEach(function (p) {
            if ((p.pid && p.pid === r.id) || ((p.pid && byId[p.pid]) || findByName(p.name, p.born)) === r) fam = fam || f;
          }); });
        });
        if (!fam) {
          var sn = r.sn[r.sn.length - 1];
          Object.keys(C.lineages).forEach(function (f) { if (f.toLowerCase() === sn) fam = fam || f; });
          if (fam) card.appendChild(el("h5", null, "The " + fam + " line (" + C.lineages[fam].trade + "): " + r.name.split(" ")[0] + " is not on it"));
        } else card.appendChild(el("h5", null, "The " + fam + " line (" + C.lineages[fam].trade + "), oldest first"));
        if (fam) {
          C.lineages[fam].line.forEach(function (g, gi) {
            var gr = el("div", "rd-marrowmere-gen");
            gr.appendChild(el("i", null, String(gi + 1)));
            var lk = el("div", "rd-marrowmere-links");
            g.forEach(function (p, pi) {
              var target = (p.pid && byId[p.pid]) || findByName(p.name, p.born);
              var extra = (pi > 0 && p.note ? " (" + p.note + ")" : "");
              if (target) {
                var b = personBtn(target, target === r);
                b.lastChild.textContent = p.name + extra;
                lk.appendChild(b);
              } else {
                var s = el("span"); s.appendChild(el("i", "rd-marrowmere-dot gone"));
                s.appendChild(document.createTextNode(p.name + " " + p.born + "–" + (p.died || "") + extra));
                lk.appendChild(s);
              }
            });
            gr.appendChild(lk); card.appendChild(gr);
          });
        } else card.appendChild(el("p", "rd-marrowmere-muted", "No canon family line for this surname; the household is the family link."));
        search();
        if (fromLink) card.querySelector("h4").setAttribute("tabindex", "-1"), card.querySelector("h4").focus({ preventScroll: true });
      }
      search();
      show(byId.P14 || rows[0]);
    }

    return function cleanup() {
      dead = true;
      if (root.parentNode) root.parentNode.removeChild(root);
    };
  }

  window.ResumeDash.registerDemo(9, {
    title: "Talk to the residents of Marrowmere",
    blurb: "Play two real conversation trees from the game: choices, portraits and clue rewards come straight from its compiled dialogue data, and the census tab searches the project's generated 929-person town census. Simplified: the mini-games are replaced by a win or lose choice, and the evening's clock is fixed.",
    source: "marrowmere/game/story/dialogue_runner.gd, game/data/story/compiled/story.json (T07, T11), data/census-2026.csv",
    mount: mount
  });
})();
