/*
 * Quest Card: build a card, then send the order through the pipeline.
 *
 * Ported from the quest-card-pipeline monorepo (everything runs in the browser, nothing is sent):
 *   Card (part 1)
 *     packages/renderer/templates/quest-card-front.html.hbs   front template (markup + CSS)
 *     packages/renderer/templates/quest-card-back.html.hbs    back template, no-ink address zone
 *     packages/renderer/templates/partials/base.css.hbs       shared bleed/heading/theme CSS
 *     packages/renderer/src/dimensions.ts                     6x9 postcard at 300 dpi + bleed
 *     packages/renderer/src/theme.ts                          palettes, hex gate, resolveTheme()
 *     packages/renderer/src/quest-card.ts                     front data shape (title/body/chips/note/QR)
 *     packages/renderer/fonts/PlayfairDisplay-Bold.woff2      heading face (font.js)
 *     docs/images/*_cover.png                                 AI cover art (four, resized)
 *   Pipeline (part 2)
 *     packages/db/src/schema/_shared.ts                       payment/render/review/mailing status enums
 *     apps/web/src/lib/webhook-fulfillment.ts                 Stripe webhook: verify, reconcile, dedup, enqueue
 *     packages/db/src/repos/order.ts                          markPaidWithDedup (ledger + compare-and-set)
 *     packages/db/src/schema/webhook-events.ts                unique(provider, event_id) ledger
 *     packages/queue/src/submission-automation.queue.ts       jobId submission-<orderId>, attempts 10
 *     packages/core/src/submission/run-submission-automation.ts  claimStep leases, send-then-record, markDone
 *     apps/worker/src/jobs/redemption-due.ts                  mail-card fan-out, singletonKey mail-card-<id>
 *     packages/core/src/fulfillment/mailings.ts               reserve() + provider idempotency key
 *     apps/worker/src/index.ts                                stalledInterval / maxStalledCount
 */
(function () {
  "use strict";

  var SLUG = "quest-card";
  var STYLE_ID = "rd-quest-card-style";

  // ---- dimensions.ts -------------------------------------------------------------------
  var DPI = 300;
  function inToPx(i) { return Math.round(i * DPI); }
  var DIM = {
    bleed: { w: inToPx(9 + 0.125 * 2), h: inToPx(6 + 0.125 * 2) }, // 2775 x 1875
    safe: inToPx(0.125),                                             // 38
    noInk: { w: inToPx(4), h: inToPx(2.375) },                        // 1200 x 713
    noInkRight: inToPx(0.275),                                       // 83
    noInkBottom: inToPx(0.25)                                        // 75
  };

  // ---- theme.ts ------------------------------------------------------------------------
  var SANS = "'Inter', 'Helvetica Neue', Arial, sans-serif";
  var SERIF = "'RD QC Playfair', 'Playfair Display', 'Georgia', serif";
  var DEFAULT_THEME = { primary: "#0f172a", accent: "#38bdf8", textOn: "#f8fafc", fontHeading: SERIF + ", " + SANS, fontBody: SANS };
  var PALETTES = {
    sunset: { primary: "#3a1212", accent: "#ff7a00", textOn: "#fff7ed" },
    forest: { primary: "#0b2e1a", accent: "#34d399", textOn: "#ecfdf5" },
    ocean: { primary: "#0c2840", accent: "#38bdf8", textOn: "#f0f9ff" }
  };
  var HEX = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;
  function parseNotes(notes) {
    var out = {};
    notes.split("\n").forEach(function (line) {
      var idx = line.indexOf(":");
      if (idx === -1) return;
      var key = line.slice(0, idx).trim().toLowerCase();
      if (key) out[key] = line.slice(idx + 1).trim();
    });
    return out;
  }
  function resolveTheme(campaignNotes) {
    var notes = parseNotes(campaignNotes || "");
    var base = Object.assign({}, DEFAULT_THEME);
    var palette = notes.palette ? PALETTES[notes.palette.toLowerCase()] : undefined;
    if (palette) Object.assign(base, palette);
    if (notes.accent && HEX.test(notes.accent)) base.accent = notes.accent;
    if (notes.primary && HEX.test(notes.primary)) base.primary = notes.primary;
    return base;
  }

  // ---- invented example quests (no real recipients, givers or notes) --------------------
  var QUESTS = [
    { id: "cave", img: "cover-cave.jpg", short: "Cave paddle", title: "Paddle the Hidden Cave",
      chips: ["Morning", "~2 hr"], body: "Rent a kayak at the pier and follow the cliffs north until the rock opens into a lagoon.",
      notes: "palette: forest", back: "Your next quest is waiting. Scan the front to start." },
    { id: "lagoon", img: "cover-lagoon.jpg", short: "Lagoon boat", title: "Longtail to the Lagoon",
      chips: ["Midday", "~3 hr", "Boat"], body: "Hop a longtail boat at the beach and ask the captain for the quiet bay.",
      notes: "palette: ocean", back: "Complete this quest to unlock your keepsake card." },
    { id: "pagoda", img: "cover-pagoda.jpg", short: "Sunset climb", title: "Climb to the Sunset Pagoda",
      chips: ["Evening", "~1 hr"], body: "Take the stone stairs up the hill and reach the top before the sun goes down.",
      notes: "palette: sunset", back: "One more stamp and the keepsake is yours." },
    { id: "reef", img: "cover-reef.jpg", short: "Reef snorkel", title: "Snorkel the Reef Wall",
      chips: ["Morning", "~2 hr", "Swim"], body: "Borrow a mask, swim out past the buoy and count three kinds of fish.",
      notes: "", back: "Your next quest is waiting. Scan the front to start." }
  ];
  var PALETTE_OPTIONS = [
    { v: "auto", label: "Quest default" },
    { v: "", label: "Default (navy)" },
    { v: "sunset", label: "Sunset" },
    { v: "forest", label: "Forest" },
    { v: "ocean", label: "Ocean" }
  ];

  // ---- small helpers -------------------------------------------------------------------
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function hash(str) {
    var h = 2166136261 >>> 0;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return h;
  }
  function rng(seed) {
    var s = seed || 1;
    return function () { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  }
  function shortId(prefix, seed) {
    var r = rng(seed), chars = "abcdefghjkmnpqrstuvwxyz23456789", out = "";
    for (var i = 0; i < 6; i++) out += chars[Math.floor(r() * chars.length)];
    return prefix + out;
  }

  // Placeholder QR: finder patterns + seeded modules. Looks like a QR, does not scan.
  function qrSvg(seed) {
    var N = 25, r = rng(seed), d = "";
    function finder(x, y) {
      d += "M" + x + " " + y + "h7v7h-7z M" + (x + 1) + " " + (y + 1) + "v5h5v-5z M" + (x + 2) + " " + (y + 2) + "h3v3h-3z ";
    }
    function inFinder(x, y) {
      return (x < 8 && y < 8) || (x > N - 9 && y < 8) || (x < 8 && y > N - 9);
    }
    finder(0, 0); finder(N - 7, 0); finder(0, N - 7);
    for (var y = 0; y < N; y++) {
      for (var x = 0; x < N; x++) {
        if (inFinder(x, y)) continue;
        var on = (y === 6 || x === 6) ? ((x + y) % 2 === 0) : r() < 0.48;
        if (on) d += "M" + x + " " + y + "h1v1h-1z";
      }
    }
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + N + " " + N + '" shape-rendering="crispEdges">' +
      '<path fill="#000" fill-rule="evenodd" d="' + d + '"/></svg>';
  }

  // ---- card rendering (quest-card-front / quest-card-back templates) -------------------
  // Text goes in with textContent, the browser equivalent of the renderer's Handlebars escaping.
  function buildCard(data, side, base) {
    var theme = data.theme;
    var print = el("div", "rd-quest-card__print");
    print.style.setProperty("--qc-primary", theme.primary);
    print.style.setProperty("--qc-accent", theme.accent);
    print.style.setProperty("--qc-text", theme.textOn);
    print.style.setProperty("--qc-fh", theme.fontHeading);
    print.style.setProperty("--qc-fb", theme.fontBody);
    var bleed = el("div", "rd-quest-card__bleed");
    print.appendChild(bleed);
    if (side === "back") {
      bleed.classList.add("rd-quest-card__bg-primary");
      var back = el("div", "rd-quest-card__back");
      back.appendChild(el("p", "rd-quest-card__msg rd-quest-card__heading", data.back));
      bleed.appendChild(back);
      var zone = el("div", "rd-quest-card__addr-zone");
      zone.appendChild(el("span", "rd-quest-card__addr-label", "No-ink zone: the print-mail service prints the address and barcode here"));
      bleed.appendChild(zone);
      return print;
    }
    var img = el("img", "rd-quest-card__cover-img");
    img.alt = "";
    img.src = base + data.img;
    bleed.appendChild(img);
    bleed.appendChild(el("div", "rd-quest-card__scrim"));
    var qrWrap = el("div", "rd-quest-card__qr-wrap");
    var qr = el("div", "rd-quest-card__qr");
    qr.innerHTML = qrSvg(data.qrSeed);
    qrWrap.appendChild(qr);
    bleed.appendChild(qrWrap);
    var content = el("div", "rd-quest-card__content");
    content.appendChild(el("div", "rd-quest-card__title rd-quest-card__heading", data.title));
    var chips = el("div", "rd-quest-card__chips");
    data.chips.forEach(function (c) { chips.appendChild(el("span", "rd-quest-card__chip", c)); });
    content.appendChild(chips);
    content.appendChild(el("div", "rd-quest-card__body", data.body));
    content.appendChild(el("div", "rd-quest-card__note", "“" + data.note + "”"));
    content.appendChild(el("div", "rd-quest-card__note-by", "— " + data.gifterName));
    bleed.appendChild(content);
    return print;
  }

  // ---- styles --------------------------------------------------------------------------
  var S = ".rd-quest-card";
  var CSS = [
    S + "{--qc-c:var(--c,var(--accent));display:flex;flex-direction:column;gap:18px;color:var(--ink);font-size:15px;line-height:1.5;min-width:0}",
    S + " *{box-sizing:border-box}",
    S + " .rd-quest-card__lede{margin:0;color:var(--ink-2);font-size:14px}",
    S + " .rd-quest-card__lede b{color:var(--ink)}",
    S + " .rd-quest-card__sim{display:inline-block;font-size:12px;padding:1px 8px;border-radius:999px;background:var(--surface-2);color:var(--ink-2);border:1px solid var(--line);margin-left:4px;white-space:nowrap}",
    S + " .rd-quest-card__h{font-family:'Space Grotesk',Inter,sans-serif;font-size:17px;font-weight:600;margin:0 0 4px;display:flex;align-items:baseline;gap:8px;flex-wrap:wrap}",
    S + " .rd-quest-card__h small{font-family:inherit;font-weight:400;font-size:13px;color:var(--ink-3)}",
    S + " .rd-quest-card__panel{background:var(--surface);border:1px solid var(--line);border-radius:14px;padding:14px;min-width:0}",
    S + " .rd-quest-card__build{display:grid;grid-template-columns:minmax(0,1fr);gap:14px}",
    S + " .rd-quest-card__build.is-wide{grid-template-columns:minmax(220px,270px) minmax(0,1fr)}",
    S + " .rd-quest-card__controls{display:flex;flex-direction:column;gap:10px;min-width:0}",
    S + " .rd-quest-card__quests{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}",
    S + " .rd-quest-card__quest{display:flex;align-items:center;gap:8px;padding:5px;border-radius:10px;border:1px solid var(--line);background:var(--surface-2);color:var(--ink);font:inherit;font-size:13px;cursor:pointer;text-align:left;min-width:0}",
    S + " .rd-quest-card__quest img{width:34px;height:34px;border-radius:6px;object-fit:cover;flex:none}",
    S + " .rd-quest-card__quest span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
    S + " .rd-quest-card__quest[aria-pressed=true]{border-color:var(--qc-c);box-shadow:inset 0 0 0 1px var(--qc-c);background:var(--surface)}",
    S + " label{display:flex;flex-direction:column;gap:3px;font-size:13px;color:var(--ink-2)}",
    S + " input[type=text]," + S + " textarea," + S + " select{font:inherit;font-size:14px;color:var(--ink);background:var(--bg);border:1px solid var(--line);border-radius:8px;padding:7px 9px;width:100%;min-width:0}",
    S + " textarea{resize:vertical;min-height:58px}",
    S + " .rd-quest-card__count{font-size:11px;color:var(--ink-3);align-self:flex-end}",
    S + " button{font:inherit;cursor:pointer}",
    S + " button:focus-visible," + S + " input:focus-visible," + S + " textarea:focus-visible," + S + " select:focus-visible{outline:2px solid var(--qc-c);outline-offset:2px}",
    S + " .rd-quest-card__seg{display:inline-flex;border:1px solid var(--line);border-radius:999px;overflow:hidden;align-self:flex-start}",
    S + " .rd-quest-card__seg button{border:0;background:transparent;color:var(--ink-2);padding:4px 12px;font-size:13px}",
    S + " .rd-quest-card__seg button[aria-pressed=true]{background:var(--qc-c);color:var(--surface)}",
    S + " .rd-quest-card__preview{display:flex;flex-direction:column;gap:6px;min-width:0}",
    S + " .rd-quest-card__stage{position:relative;width:100%;aspect-ratio:2775/1875;overflow:hidden;border-radius:8px;background:#111;box-shadow:0 1px 2px rgba(0,0,0,.1),0 8px 22px rgba(0,0,0,.14)}",
    S + " .rd-quest-card__caption{font-size:12px;color:var(--ink-3);margin:0}",
    // ported template CSS, at true print pixels (2775 x 1875), scaled with transform
    S + " .rd-quest-card__print{position:absolute;left:0;top:0;width:" + DIM.bleed.w + "px;height:" + DIM.bleed.h + "px;transform-origin:0 0;font-family:var(--qc-fb);color:var(--qc-text);line-height:normal;-webkit-print-color-adjust:exact;print-color-adjust:exact}",
    S + " .rd-quest-card__print *{margin:0;padding:0;box-sizing:border-box}",
    S + " .rd-quest-card__bleed{position:relative;width:" + DIM.bleed.w + "px;height:" + DIM.bleed.h + "px;overflow:hidden}",
    S + " .rd-quest-card__heading{font-family:var(--qc-fh)}",
    S + " .rd-quest-card__bg-primary{background:var(--qc-primary)}",
    S + " .rd-quest-card__cover-img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}",
    S + " .rd-quest-card__scrim{position:absolute;inset:0;background:linear-gradient(to top,rgba(0,0,0,0.78) 0%,rgba(0,0,0,0.1) 55%,rgba(0,0,0,0.35) 100%)}",
    S + " .rd-quest-card__content{position:absolute;left:" + DIM.safe + "px;right:" + DIM.safe + "px;bottom:" + DIM.safe + "px}",
    S + " .rd-quest-card__title{font-size:104px;font-weight:800;line-height:1.05}",
    S + " .rd-quest-card__chips{display:flex;gap:20px;margin:24px 0;flex-wrap:wrap}",
    S + " .rd-quest-card__chip{font-size:36px;padding:12px 28px;border-radius:999px;background:var(--qc-accent);color:#0b0b0b;font-weight:700}",
    S + " .rd-quest-card__body{font-size:42px;line-height:1.4;margin-bottom:28px}",
    S + " .rd-quest-card__note{font-size:40px;font-style:italic;opacity:0.95;margin-bottom:8px;overflow-wrap:anywhere}",
    S + " .rd-quest-card__note-by{font-size:34px;opacity:0.8}",
    S + " .rd-quest-card__qr-wrap{position:absolute;top:" + DIM.safe + "px;right:" + DIM.safe + "px;background:#fff;padding:18px;border-radius:24px}",
    S + " .rd-quest-card__qr{width:240px;height:240px;display:block}",
    S + " .rd-quest-card__qr svg{width:100%;height:100%;display:block}",
    S + " .rd-quest-card__back{position:absolute;inset:0;padding:" + DIM.safe + "px}",
    S + " .rd-quest-card__msg{font-size:48px;max-width:50%;line-height:1.35}",
    S + " .rd-quest-card__addr-zone{position:absolute;right:" + DIM.noInkRight + "px;bottom:" + DIM.noInkBottom + "px;width:" + DIM.noInk.w + "px;height:" + DIM.noInk.h + "px;background:#ffffff;display:flex;align-items:center;justify-content:center;padding:60px}",
    // demo-only annotation inside the zone (the real zone is left plain white)
    S + " .rd-quest-card__addr-label{font:500 54px/1.3 Inter,sans-serif;color:#9aa0a8;text-align:center;border:6px dashed #c9cdd3;border-radius:24px;padding:40px;width:100%;height:100%;display:flex;align-items:center;justify-content:center}",
    // pipeline
    S + " .rd-quest-card__bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center}",
    S + " .rd-quest-card__btn{border:1px solid var(--line);background:var(--surface-2);color:var(--ink);border-radius:999px;padding:7px 14px;font-size:14px;line-height:1.2}",
    S + " .rd-quest-card__btn:hover{border-color:var(--ink-3)}",
    S + " .rd-quest-card__btn.is-primary{background:var(--qc-c);border-color:var(--qc-c);color:var(--surface);font-weight:600}",
    S + " .rd-quest-card__btn:disabled{opacity:.45;cursor:default}",
    S + " .rd-quest-card__spacer{flex:1 1 0}",
    S + " .rd-quest-card__status{font-size:13px;color:var(--ink-2);margin:0;min-height:1.5em}",
    S + " .rd-quest-card__lanes{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}",
    S + " .rd-quest-card__lanes.is-narrow{grid-template-columns:repeat(2,minmax(0,1fr))}",
    S + " .rd-quest-card__lane{border:1px solid var(--line);border-radius:10px;padding:8px 9px;background:var(--surface-2);min-width:0;transition:border-color .2s,box-shadow .2s}",
    S + " .rd-quest-card__lane.is-active{border-color:var(--qc-c);box-shadow:inset 0 0 0 1px var(--qc-c);background:var(--surface)}",
    S + " .rd-quest-card__lane-h{display:flex;align-items:center;gap:6px;font-weight:600;font-size:13px}",
    S + " .rd-quest-card__lane-sub{font-size:11px;color:var(--ink-3);margin-bottom:4px}",
    S + " .rd-quest-card__lane-last{font:12px/1.35 'JetBrains Mono',ui-monospace,monospace;color:var(--ink-2);overflow-wrap:anywhere;min-height:2.7em}",
    S + " .rd-quest-card__dot{width:8px;height:8px;border-radius:50%;flex:none}",
    S + " .rd-quest-card__grid2{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:10px}",
    S + " .rd-quest-card__grid2.is-narrow{grid-template-columns:minmax(0,1fr)}",
    S + " .rd-quest-card__log{list-style:none;margin:0;padding:0;max-height:260px;overflow:auto;font:12px/1.45 'JetBrains Mono',ui-monospace,monospace;border:1px solid var(--line);border-radius:10px;background:var(--bg)}",
    S + " .rd-quest-card__log li{display:grid;grid-template-columns:2.6em 4.6em minmax(0,1fr);gap:6px;padding:3px 8px;border-bottom:1px solid var(--line)}",
    S + " .rd-quest-card__log li:last-child{border-bottom:0}",
    S + " .rd-quest-card__log .n{color:var(--ink-3)}",
    S + " .rd-quest-card__log .m{overflow-wrap:anywhere;color:var(--ink-2)}",
    S + " .rd-quest-card__log li.is-warn{background:color-mix(in srgb,var(--accent) 12%,transparent)}",
    S + " .rd-quest-card__log li.is-warn .m{color:var(--ink)}",
    S + " .rd-quest-card__log li.is-good .m{color:var(--ink)}",
    S + " .rd-quest-card__log li.is-empty{display:block;color:var(--ink-3)}",
    S + " .rd-quest-card__tag{font-size:11px;font-weight:600;border-radius:4px;padding:0 4px;align-self:start;text-align:center;color:#fff}",
    S + " .rd-quest-card__rows{display:flex;flex-direction:column;gap:8px;font:12px/1.4 'JetBrains Mono',ui-monospace,monospace}",
    S + " .rd-quest-card__table{border:1px solid var(--line);border-radius:10px;overflow:hidden}",
    S + " .rd-quest-card__table-h{font:600 12px/1.4 Inter,sans-serif;background:var(--surface-2);padding:4px 8px;color:var(--ink-2);display:flex;justify-content:space-between;gap:6px}",
    S + " .rd-quest-card__kv{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px 8px;padding:5px 8px}",
    S + " .rd-quest-card__kv span:nth-child(odd){color:var(--ink-3);overflow-wrap:anywhere}",
    S + " .rd-quest-card__kv span:nth-child(even){text-align:right;overflow-wrap:anywhere}",
    S + " .rd-quest-card__val.is-changed{color:var(--qc-c);font-weight:600}",
    S + " .rd-quest-card__none{padding:5px 8px;color:var(--ink-3)}",
    S + " .rd-quest-card__stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}",
    S + " .rd-quest-card__stats.is-narrow{grid-template-columns:repeat(2,minmax(0,1fr))}",
    S + " .rd-quest-card__stat{border:1px solid var(--line);border-radius:10px;padding:6px 9px;background:var(--surface-2)}",
    S + " .rd-quest-card__stat b{display:block;font-family:'Space Grotesk',Inter,sans-serif;font-size:22px;line-height:1.1}",
    S + " .rd-quest-card__stat span{font-size:12px;color:var(--ink-2)}",
    S + " .rd-quest-card__stat.is-hot{border-color:var(--qc-c)}",
    S + " .rd-quest-card__out{display:flex;gap:12px;align-items:center;flex-wrap:wrap}",
    S + " .rd-quest-card__out .rd-quest-card__stage{width:220px;flex:none}",
    S + " .rd-quest-card__out p{margin:0;font-size:13px;color:var(--ink-2);flex:1 1 200px}",
    S + " .rd-quest-card__out[hidden]{display:none}",
    "@media (prefers-reduced-motion:reduce){" + S + " .rd-quest-card__lane{transition:none}}"
  ].join("\n");

  var LANES = [
    { id: "web", name: "Web app", sub: "Next.js API routes", color: "#2f6fb3" },
    { id: "queue", name: "Queue", sub: "BullMQ on Redis", color: "#b0436b" },
    { id: "worker", name: "Worker", sub: "Node + headless renderer", color: "#2c8a6e" },
    { id: "mail", name: "Print mail", sub: "postcard API (stand-in)", color: "#a5552c" }
  ];

  window.ResumeDash.registerDemo(8, {
    title: "Build a quest card and push it through the pipeline",
    blurb: "Design a card with the real print template and cover art, then watch the order travel web app → queue → worker → print mail. Duplicate payment webhooks and a worker crash are handled by the same dedup ledger, job IDs and idempotency keys the project uses. Everything here is simulated in the browser: no payment, queue or printer is called.",
    source: "packages/renderer/templates/quest-card-front.html.hbs, apps/web/src/lib/webhook-fulfillment.ts, packages/core/src/submission/run-submission-automation.ts, packages/core/src/fulfillment/mailings.ts",
    mount: function (container, ctx) {
      var base = (ctx && ctx.base) || "demos/quest-card/";
      var disposed = false;
      var listeners = [];
      var fontFace = null;

      if (!document.getElementById(STYLE_ID)) {
        var st = document.createElement("style");
        st.id = STYLE_ID;
        st.textContent = CSS;
        document.head.appendChild(st);
      }

      function on(target, type, fn, opts) {
        target.addEventListener(type, fn, opts);
        listeners.push(function () { target.removeEventListener(type, fn, opts); });
      }

      var root = el("div", "rd-quest-card");
      container.appendChild(root);

      var lede = el("p", "rd-quest-card__lede");
      lede.innerHTML = "<b>Technique:</b> exactly-once order processing across services: a Postgres dedup ledger, deterministic BullMQ job IDs, per-step leases and a print-provider idempotency key. ";
      lede.appendChild(el("span", "rd-quest-card__sim", "simulated in your browser"));
      root.appendChild(lede);

      // ================= Part 1: build a card =================
      var p1 = el("section", "rd-quest-card__panel");
      var h1 = el("h3", "rd-quest-card__h", "1. Build a card ");
      h1.appendChild(el("small", null, "real front/back template, 6×9 in postcard at 300 dpi"));
      p1.appendChild(h1);
      var build = el("div", "rd-quest-card__build");
      p1.appendChild(build);
      var controls = el("div", "rd-quest-card__controls");
      build.appendChild(controls);

      var qLabel = el("div", null);
      qLabel.style.cssText = "font-size:13px;color:var(--ink-2)";
      qLabel.textContent = "Example quest";
      controls.appendChild(qLabel);
      var questWrap = el("div", "rd-quest-card__quests");
      questWrap.setAttribute("role", "group");
      questWrap.setAttribute("aria-label", "Example quest");
      controls.appendChild(questWrap);
      var questBtns = QUESTS.map(function (q, i) {
        var b = el("button", "rd-quest-card__quest");
        b.type = "button";
        var im = el("img"); im.alt = ""; im.src = base + q.img;
        b.appendChild(im);
        b.appendChild(el("span", null, q.short));
        b.setAttribute("aria-pressed", i === 0 ? "true" : "false");
        on(b, "click", function () { state.quest = i; questBtns.forEach(function (x, j) { x.setAttribute("aria-pressed", j === i ? "true" : "false"); }); renderCard(); });
        questWrap.appendChild(b);
        return b;
      });

      var nameLabel = el("label", null, "Gift-giver name");
      var nameIn = el("input"); nameIn.type = "text"; nameIn.maxLength = 40; nameIn.value = "Sam"; nameIn.autocomplete = "off";
      nameLabel.appendChild(nameIn);
      controls.appendChild(nameLabel);

      var noteLabel = el("label", null, "Short note");
      var noteIn = el("textarea"); noteIn.maxLength = 140; noteIn.rows = 2; noteIn.value = "Pack snacks and wave at the boats for me.";
      noteLabel.appendChild(noteIn);
      var noteCount = el("span", "rd-quest-card__count");
      noteLabel.appendChild(noteCount);
      controls.appendChild(noteLabel);

      var palLabel = el("label", null, "Palette (campaign notes → resolveTheme)");
      var palSel = el("select");
      PALETTE_OPTIONS.forEach(function (o) { var op = el("option", null, o.label); op.value = o.v; palSel.appendChild(op); });
      palLabel.appendChild(palSel);
      controls.appendChild(palLabel);

      var seg = el("div", "rd-quest-card__seg");
      seg.setAttribute("role", "group"); seg.setAttribute("aria-label", "Card side");
      var segFront = el("button", null, "Front"); segFront.type = "button"; segFront.setAttribute("aria-pressed", "true");
      var segBack = el("button", null, "Back"); segBack.type = "button"; segBack.setAttribute("aria-pressed", "false");
      seg.appendChild(segFront); seg.appendChild(segBack);
      controls.appendChild(seg);

      var preview = el("div", "rd-quest-card__preview");
      build.appendChild(preview);
      var stage = el("div", "rd-quest-card__stage");
      stage.setAttribute("role", "img");
      preview.appendChild(stage);
      preview.appendChild(el("p", "rd-quest-card__caption",
        "Ported from quest-card-front/back.html.hbs at the real 2775×1875 px print size, scaled to fit. Cover art is from the project's AI generator; the QR is a placeholder pattern (the real one links to the giftee's claim page). Quests, names and notes are invented examples."));
      root.appendChild(p1);

      var state = { quest: 0, side: "front" };

      function currentData() {
        var q = QUESTS[state.quest];
        var notes = palSel.value === "auto" ? q.notes : (palSel.value ? "palette: " + palSel.value : "");
        var name = nameIn.value.trim() || "A friend";
        var note = noteIn.value.trim() || "Have fun out there.";
        return {
          img: q.img, title: q.title, chips: q.chips.slice(), body: q.body, back: q.back,
          gifterName: name, note: note, theme: resolveTheme(notes),
          qrSeed: hash(q.id + "|" + name)
        };
      }

      // scale every stage to its width (print pixels -> CSS pixels)
      var ro = null;
      function fit(stg) {
        var p = stg.firstChild;
        if (!p) return;
        var w = stg.clientWidth;
        if (w > 0) p.style.transform = "scale(" + (w / DIM.bleed.w) + ")";
      }
      if (typeof ResizeObserver !== "undefined") {
        ro = new ResizeObserver(function (entries) {
          entries.forEach(function (e) { if (e.target.classList.contains("rd-quest-card__stage")) fit(e.target); else layout(); });
        });
      }

      function renderCard() {
        var d = currentData();
        stage.textContent = "";
        stage.appendChild(buildCard(d, state.side, base));
        stage.setAttribute("aria-label", state.side === "front"
          ? "Card front: " + d.title + ", note from " + d.gifterName + ": " + d.note
          : "Card back: " + d.back);
        fit(stage);
        noteCount.textContent = noteIn.value.length + "/140";
      }
      on(nameIn, "input", renderCard);
      on(noteIn, "input", renderCard);
      on(palSel, "change", renderCard);
      function setSide(s) { state.side = s; segFront.setAttribute("aria-pressed", s === "front" ? "true" : "false"); segBack.setAttribute("aria-pressed", s === "back" ? "true" : "false"); renderCard(); }
      on(segFront, "click", function () { setSide("front"); });
      on(segBack, "click", function () { setSide("back"); });

      // ================= Part 2: pipeline =================
      var p2 = el("section", "rd-quest-card__panel");
      var h2 = el("h3", "rd-quest-card__h", "2. Send it through the pipeline ");
      h2.appendChild(el("small", null, "example order, simulated services"));
      p2.appendChild(h2);
      p2.style.display = "flex"; p2.style.flexDirection = "column"; p2.style.gap = "10px";

      var bar = el("div", "rd-quest-card__bar");
      function mkBtn(label, cls) { var b = el("button", "rd-quest-card__btn" + (cls ? " " + cls : ""), label); b.type = "button"; bar.appendChild(b); return b; }
      var bOrder = mkBtn("Place order", "is-primary");
      var bDup = mkBtn("Deliver the payment webhook twice");
      var bCrash = mkBtn("Worker crashes mid-job");
      bar.appendChild(el("span", "rd-quest-card__spacer"));
      var bPause = mkBtn("Pause");
      var bStep = mkBtn("Step");
      p2.appendChild(bar);

      var status = el("p", "rd-quest-card__status");
      status.setAttribute("aria-live", "polite");
      p2.appendChild(status);

      var lanesEl = el("div", "rd-quest-card__lanes");
      var laneEls = {};
      LANES.forEach(function (L) {
        var box = el("div", "rd-quest-card__lane");
        var hh = el("div", "rd-quest-card__lane-h");
        var dot = el("span", "rd-quest-card__dot"); dot.style.background = L.color;
        hh.appendChild(dot); hh.appendChild(el("span", null, L.name));
        box.appendChild(hh);
        box.appendChild(el("div", "rd-quest-card__lane-sub", L.sub));
        var last = el("div", "rd-quest-card__lane-last", "idle");
        box.appendChild(last);
        lanesEl.appendChild(box);
        laneEls[L.id] = { box: box, last: last };
      });
      p2.appendChild(lanesEl);

      var statsEl = el("div", "rd-quest-card__stats");
      function mkStat(label) { var s = el("div", "rd-quest-card__stat"); var b = el("b", null, "0"); s.appendChild(b); s.appendChild(el("span", null, label)); statsEl.appendChild(s); return { box: s, b: b }; }
      var stDeliv = mkStat("payment webhook deliveries");
      var stDup = mkStat("duplicates ignored");
      var stAttempts = mkStat("job attempts (all queues)");
      var stPrints = mkStat("postcards printed");
      p2.appendChild(statsEl);

      var grid = el("div", "rd-quest-card__grid2");
      var logWrap = el("div");
      var logH = el("div", "rd-quest-card__lane-sub", "Job log");
      logH.style.cssText = "font-size:12px;margin-bottom:4px";
      logWrap.appendChild(logH);
      var logEl = el("ol", "rd-quest-card__log");
      logEl.setAttribute("aria-label", "Job log");
      logEl.tabIndex = 0;
      logWrap.appendChild(logEl);
      grid.appendChild(logWrap);
      var rowsWrap = el("div");
      var rowsH = el("div", "rd-quest-card__lane-sub", "Database rows (Postgres, simulated)");
      rowsH.style.cssText = "font-size:12px;margin-bottom:4px";
      rowsWrap.appendChild(rowsH);
      var rowsEl = el("div", "rd-quest-card__rows");
      rowsWrap.appendChild(rowsEl);
      grid.appendChild(rowsWrap);
      p2.appendChild(grid);

      var out = el("div", "rd-quest-card__out");
      out.hidden = true;
      var outStage = el("div", "rd-quest-card__stage");
      outStage.setAttribute("role", "img");
      var outText = el("p");
      out.appendChild(outStage); out.appendChild(outText);
      p2.appendChild(out);
      root.appendChild(p2);

      // ---------------- simulation ----------------
      var sim = null;
      var paused = false;
      var seq = 0;
      var STEP_MS = 750;

      function newSim(opts) {
        seq++;
        var seed = hash(Date.now() + ":" + seq);
        var oid = shortId("ord_", seed);
        var s = {
          orderId: oid, sessionId: shortId("cs_test_", seed + 1), eventId: shortId("evt_", seed + 2),
          questCardId: oid.replace("ord_", "qc_"),
          card: currentData(), steps: [], n: 0, done: false,
          deliveries: 0, dupIgnored: 0, attempts: 0, prints: 0,
          dupArmed: !!opts.dup, crashArmed: !!opts.crash,
          order: { payment_status: null, automation_status: null, render_status: null, review_status: null, card_cover_url: null, card_details_url: null, email_sent_at: null },
          changed: {},
          ledger: [], jobs: [], mailing: null, provider: {}, active: null
        };
        return s;
      }

      function log(lane, msg, kind) {
        if (logEl.firstChild && logEl.firstChild.classList.contains("is-empty")) logEl.textContent = "";
        var li = el("li", kind ? "is-" + kind : "");
        li.appendChild(el("span", "n", String(sim.n).padStart(2, "0")));
        var L = LANES.filter(function (x) { return x.id === lane; })[0];
        var tag = el("span", "rd-quest-card__tag", L.name.split(" ")[0].toLowerCase());
        tag.style.background = L.color;
        li.appendChild(tag);
        li.appendChild(el("span", "m", msg));
        logEl.appendChild(li);
        logEl.scrollTop = logEl.scrollHeight;
        laneEls[lane].last.textContent = msg;
        sim.active = lane;
      }
      function setOrder(k, v) { sim.order[k] = v; sim.changed["o." + k] = sim.n; }
      function job(id, queue) {
        var j = sim.jobs.filter(function (x) { return x.id === id; })[0];
        if (!j) { j = { id: id, queue: queue, state: "waiting", attempts: 0 }; sim.jobs.push(j); }
        return j;
      }
      function push(fn) { sim.steps.push(fn); }
      function pushFront(fn) { sim.steps.unshift(fn); }

      // --- steps (each one is one tick) ---
      function stCheckout() {
        log("web", "POST /c/<share>/pay → INSERT orders " + sim.orderId + " (payment_status=pending)");
        setOrder("payment_status", "pending"); setOrder("automation_status", "pending");
        setOrder("render_status", "pending"); setOrder("review_status", "pending");
        log("web", "Stripe Checkout session " + sim.sessionId + " created (example total 2500 usd)");
        push(function () { stWebhook(1); });
      }
      function stWebhook(n) {
        sim.deliveries++;
        log("web", "POST /api/webhooks/stripe checkout.session.completed " + sim.eventId + " (delivery #" + n + ")");
        log("web", "signature verified · amount 2500 usd reconciles to the order total");
        var key = "stripe:" + sim.eventId;
        if (sim.ledger.indexOf(key) !== -1) {
          sim.dupIgnored++;
          sim.changed.ledger = sim.n;
          log("web", "INSERT webhook_events ON CONFLICT (provider, event_id) DO NOTHING → 0 rows → outcome duplicate_event", "warn");
          log("web", "200 OK to Stripe. Order not touched, nothing enqueued.", "good");
          return;
        }
        sim.ledger.push(key); sim.changed.ledger = sim.n;
        log("web", "BEGIN; INSERT webhook_events (stripe, " + sim.eventId + ") → 1 row");
        setOrder("payment_status", "paid");
        log("web", "UPDATE orders SET payment_status='paid' WHERE payment_status='pending' → outcome paid; COMMIT");
        push(stEnqueueSubmission);
        if (sim.dupArmed) { sim.dupArmed = false; push(function () { stWebhook(2); }); }
      }
      function stEnqueueSubmission() {
        var id = "submission-" + sim.orderId;
        var exists = sim.jobs.some(function (x) { return x.id === id; });
        var j = job(id, "submission-automation");
        log("queue", exists ? "add(jobId " + id + ") → job already exists, no-op" : "add submission-automation jobId " + id + " (attempts 10, exponential backoff)");
        if (!exists) { j.state = "waiting"; push(function () { stPick(id, stCover); }); }
      }
      function stPick(id, next) {
        var j = job(id);
        j.attempts++; j.state = "active"; sim.attempts++;
        log("queue", "job " + id + " waiting → active (attempt " + j.attempts + "), worker holds the lock");
        push(next);
      }
      function stCover() {
        if (sim.order.automation_status === "done") {
          log("worker", "automation_status is done → no-op", "good");
          job("submission-" + sim.orderId).state = "completed";
          return;
        }
        log("worker", "runSubmissionAutomation(" + sim.orderId + "): automation_status=pending, price↔model check ok");
        log("worker", "claimStep(cardCoverUrl): UPDATE … WHERE card_cover_claimed_at IS NULL AND card_cover_url IS NULL → won");
        log("worker", "cover art: prompt-hash cache miss → generate + upscale (simulated; image shown is real project art)");
        setOrder("card_cover_url", "…/card-cover.png");
        push(stDetails);
      }
      function stDetails() {
        log("worker", "claimStep(cardDetailsUrl) → won; headless render of card-details, stored in private bucket");
        setOrder("card_details_url", "orders/" + sim.orderId + "/card-details.png");
        push(stEmail);
      }
      function stEmail() {
        log("worker", "send architect review alert first, then recordEmailSent() (compare-and-set)");
        setOrder("email_sent_at", "now()");
        push(stMarkDone);
      }
      function stMarkDone() {
        setOrder("automation_status", "done"); setOrder("render_status", "rendered");
        job("submission-" + sim.orderId).state = "completed";
        log("worker", "markDone(): automation_status=done, render_status=rendered · job completed", "good");
        showOutput("rendered");
        push(stApprove);
      }
      function stApprove() {
        setOrder("review_status", "approved");
        log("web", "architect reviews the proof → review_status=approved (a human step, auto-approved here)");
        push(stRedemptionDue);
      }
      function stRedemptionDue() {
        var id = "mail-card-" + sim.questCardId;
        job(id, "mail-card").state = "waiting";
        log("queue", "redemption-due tick: campaign due → send mail-card { questCardId } singletonKey " + id);
        push(function () { stPick(id, stMailReserve); });
      }
      function stMailReserve() {
        var key = "redemption-" + sim.questCardId;
        log("worker", "mail-card: compose front/back HTML from the card templates");
        if (!sim.mailing) {
          sim.mailing = { idempotency_key: key, provider_id: null, status: "queued" };
          sim.changed.mailing = sim.n;
          log("worker", "mailings.reserve(" + key + ") → created=true (status queued)");
        } else if (sim.mailing.provider_id) {
          log("worker", "mailings.reserve(" + key + ") → created=false, provider_id set → exactly-once short circuit", "good");
          job("mail-card-" + sim.questCardId).state = "completed";
          return;
        } else {
          log("worker", "mailings.reserve(" + key + ") → created=false, provider_id NULL → call the provider again with the SAME key", "warn");
        }
        push(stProvider);
      }
      function stProvider() {
        var key = sim.mailing.idempotency_key;
        var existing = sim.provider[key];
        if (existing) {
          log("mail", "createPostcard(Idempotency-Key " + key + ") → key seen before, returns existing " + existing + ". Nothing new printed.", "good");
        } else {
          var pid = shortId("psc_", hash(key));
          sim.provider[key] = pid; sim.prints++;
          log("mail", "createPostcard 6x9 (Idempotency-Key " + key + ") → " + pid + " created, queued for print");
        }
        if (sim.crashArmed) { sim.crashArmed = false; push(stCrash); } else push(stAttach);
      }
      function stCrash() {
        var j = job("mail-card-" + sim.questCardId);
        j.state = "active (lock lost)";
        log("worker", "worker process killed before attachProvider() → mailings.provider_id is still NULL", "warn");
        push(stStalled);
      }
      function stStalled() {
        var id = "mail-card-" + sim.questCardId;
        job(id).state = "waiting";
        log("queue", "stalled check (every 30 s): lock expired → job moved back to waiting (maxStalledCount 3)", "warn");
        push(function () { stPick(id, stMailReserve); });
      }
      function stAttach() {
        var pid = sim.provider[sim.mailing.idempotency_key];
        sim.mailing.provider_id = pid; sim.mailing.status = "submitted"; sim.changed.mailing = sim.n;
        job("mail-card-" + sim.questCardId).state = "completed";
        log("worker", "attachProvider(" + pid + ") → mailings.status=submitted · job completed");
        push(stMailed);
      }
      function stMailed() {
        sim.mailing.status = "mailed"; sim.changed.mailing = sim.n;
        log("mail", "print-mail tracking webhook → dedup on (provider, event_id) → mailings.status=mailed", "good");
        showOutput("mailed");
      }

      function showOutput(stage2) {
        sim.outMode = stage2;
        out.hidden = false;
        outStage.textContent = "";
        outStage.appendChild(buildCard(sim.card, "front", base));
        outStage.setAttribute("aria-label", "Rendered card for order " + sim.orderId);
        fit(outStage);
        updateOutText();
      }
      function updateOutText() {
        if (!sim || !sim.outMode) return;
        outText.textContent = sim.outMode === "mailed"
          ? "Mailed. Order " + sim.orderId + " was charged once and produced " + sim.prints + " printed postcard" + (sim.prints === 1 ? "" : "s") + ", after " + sim.deliveries + " webhook deliver" + (sim.deliveries === 1 ? "y" : "ies") + " and " + sim.attempts + " job attempts."
          : "Rendered: the card for order " + sim.orderId + " (note pinned when the order was placed). Waiting for review and the mailing run.";
      }

      // --- rendering of state ---
      function kvTable(title, pairs, right) {
        var t = el("div", "rd-quest-card__table");
        var h = el("div", "rd-quest-card__table-h");
        h.appendChild(el("span", null, title));
        if (right) h.appendChild(el("span", null, right));
        t.appendChild(h);
        if (!pairs.length) { t.appendChild(el("div", "rd-quest-card__none", "no rows")); return t; }
        var kv = el("div", "rd-quest-card__kv");
        pairs.forEach(function (p) {
          kv.appendChild(el("span", null, p[0]));
          var v = el("span", "rd-quest-card__val" + (p[2] ? " is-changed" : ""), p[1] == null ? "NULL" : String(p[1]));
          kv.appendChild(v);
        });
        t.appendChild(kv);
        return t;
      }
      function renderState() {
        rowsEl.textContent = "";
        if (!sim) {
          rowsEl.appendChild(kvTable("orders", []));
          rowsEl.appendChild(kvTable("webhook_events", []));
          rowsEl.appendChild(kvTable("jobs", []));
          rowsEl.appendChild(kvTable("mailings", []));
        } else {
          var o = sim.order, ch = function (k) { return sim.changed[k] === sim.n; };
          rowsEl.appendChild(kvTable("orders", o.payment_status ? [
            ["payment_status", o.payment_status, ch("o.payment_status")],
            ["automation_status", o.automation_status, ch("o.automation_status")],
            ["render_status", o.render_status, ch("o.render_status")],
            ["review_status", o.review_status, ch("o.review_status")],
            ["card_cover_url", o.card_cover_url ? "set" : null, ch("o.card_cover_url")],
            ["card_details_url", o.card_details_url ? "set" : null, ch("o.card_details_url")],
            ["email_sent_at", o.email_sent_at, ch("o.email_sent_at")]
          ] : [], sim.orderId));
          rowsEl.appendChild(kvTable("webhook_events", sim.ledger.map(function (k) { var p = k.split(":"); return [p[0], p[1], ch("ledger")]; }), "unique(provider, event_id)"));
          rowsEl.appendChild(kvTable("jobs (Redis)", sim.jobs.map(function (j) { return [j.id.replace(sim.orderId, "…").replace(sim.questCardId, "…"), j.state + " · " + j.attempts + "x"]; })));
          var m = sim.mailing;
          rowsEl.appendChild(kvTable("mailings", m ? [
            ["idempotency_key", m.idempotency_key, ch("mailing")],
            ["provider_id", m.provider_id, ch("mailing")],
            ["status", m.status, ch("mailing")]
          ] : []));
        }
        updateOutText();
        stDeliv.b.textContent = sim ? sim.deliveries : 0;
        stDup.b.textContent = sim ? sim.dupIgnored : 0;
        stAttempts.b.textContent = sim ? sim.attempts : 0;
        stPrints.b.textContent = sim ? sim.prints : 0;
        stDup.box.classList.toggle("is-hot", !!(sim && sim.dupIgnored));
        stPrints.box.classList.toggle("is-hot", !!(sim && sim.prints));
        LANES.forEach(function (L) { laneEls[L.id].box.classList.toggle("is-active", !!(sim && sim.active === L.id && !sim.done)); });
        var running = sim && !sim.done;
        bPause.disabled = !running;
        bStep.disabled = !running || !paused;
        bPause.textContent = paused ? "Resume" : "Pause";
        bPause.setAttribute("aria-pressed", paused ? "true" : "false");
        if (!sim) status.textContent = "Press Place order to send the card above through the pipeline.";
        else if (sim.done) status.textContent = "Done. " + (sim.prints === 1 ? "One postcard printed" : sim.prints + " postcards printed") + (sim.dupIgnored ? ", " + sim.dupIgnored + " duplicate webhook ignored" : "") + ". Try the other buttons, or redeliver the webhook now.";
        else status.textContent = (paused ? "Paused at step " : "Running, step ") + sim.n + (sim.crashArmed ? " · crash armed for the mail-card job" : "") + (sim.dupArmed ? " · duplicate delivery armed" : "");
      }

      function tick() {
        if (!sim || sim.done) return;
        var fn = sim.steps.shift();
        if (!fn) { sim.done = true; sim.active = null; renderState(); return; }
        sim.n++;
        fn();
        if (!sim.steps.length) { sim.done = true; }
        renderState();
      }
      var timer = null;
      function schedule() {
        if (timer) { clearTimeout(timer); timer = null; }
        if (disposed || paused || !sim || sim.done) return;
        timer = setTimeout(function () {
          timer = null;
          if (disposed) return;
          if (document.hidden) { schedule(); return; }
          tick();
          schedule();
        }, STEP_MS);
      }

      function start(opts) {
        sim = newSim(opts);
        paused = false;
        logEl.textContent = "";
        out.hidden = true;
        LANES.forEach(function (L) { laneEls[L.id].last.textContent = "idle"; });
        push(stCheckout);
        tick();
        schedule();
      }

      on(bOrder, "click", function () { start({}); });
      on(bDup, "click", function () {
        if (sim && sim.ledger.length) {
          // order already paid: redeliver the same event right now
          var n = sim.deliveries + 1;
          var wasDone = sim.done;
          sim.done = false;
          pushFront(function () { stWebhook(n); });
          if (wasDone) { tick(); } else if (paused) { renderState(); } else { schedule(); }
          return;
        }
        if (sim && !sim.done) { sim.dupArmed = true; renderState(); return; }
        start({ dup: true });
      });
      on(bCrash, "click", function () {
        if (sim && !sim.done && sim.prints === 0) { sim.crashArmed = true; renderState(); return; }
        start({ crash: true });
      });
      on(bPause, "click", function () { paused = !paused; renderState(); schedule(); });
      on(bStep, "click", function () { if (paused) tick(); });
      on(document, "visibilitychange", function () { if (!document.hidden) schedule(); });

      var empty = el("li", "is-empty", "No jobs yet.");
      logEl.appendChild(empty);

      // ---- layout (container width, not viewport) ----
      function layout() {
        var w = root.clientWidth;
        build.classList.toggle("is-wide", w >= 640);
        lanesEl.classList.toggle("is-narrow", w < 600);
        statsEl.classList.toggle("is-narrow", w < 600);
        grid.classList.toggle("is-narrow", w < 640);
        fit(stage); fit(outStage);
      }
      if (ro) { ro.observe(root); ro.observe(stage); ro.observe(outStage); }
      else on(window, "resize", layout);

      // ---- heading font (vendored Playfair Display Bold, embedded so file:// works) ----
      function loadFont() {
        var data = window.RD_DATA_quest_card;
        if (!data || !data.playfairBoldWoff2Base64 || typeof FontFace === "undefined") return;
        try {
          var bin = atob(data.playfairBoldWoff2Base64), buf = new Uint8Array(bin.length);
          for (var i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
          fontFace = new FontFace("RD QC Playfair", buf.buffer, { weight: "100 900" });
          fontFace.load().then(function (f) { if (!disposed) document.fonts.add(f); }).catch(function () {});
        } catch (e) { /* falls back to Georgia, as theme.ts does */ }
      }
      var loader = (ctx && ctx.loadScript) ? ctx.loadScript("font.js") : Promise.resolve();
      loader.then(function () { if (!disposed) loadFont(); }).catch(function () {});

      renderCard();
      renderState();
      layout();

      return function cleanup() {
        disposed = true;
        if (timer) clearTimeout(timer);
        listeners.forEach(function (off) { off(); });
        if (ro) ro.disconnect();
        if (fontFace && document.fonts && document.fonts.delete) { try { document.fonts.delete(fontFace); } catch (e) {} }
        if (root.parentNode) root.parentNode.removeChild(root);
      };
    }
  });
})();
