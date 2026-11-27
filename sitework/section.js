/* Salt & Sauna site iterations: timeline section.
   Usage: window.ResumeDash.renderSitework(container[, {base: "../"}])
   Reads window.RD_SITEWORK_DEV (earlier working history, optional) and window.RD_SITEWORK. */
(function () {
  "use strict";
  window.ResumeDash = window.ResumeDash || {};

  var STYLE_ID = "rd-sitework-style";
  var CSS = [
    ".rd-sitework{color:var(--ink);font:inherit;line-height:1.55;max-width:1100px;margin:0 auto;container-type:inline-size}",
    ".rd-sitework *{box-sizing:border-box}",
    ".rd-sitework .rd-sitework-intro{margin:0 0 1.25rem;color:var(--ink-2);max-width:62ch}",
    ".rd-sitework .rd-sitework-group{margin:2rem 0 .75rem;font-size:.78rem;letter-spacing:.12em;text-transform:uppercase;color:var(--ink-3);font-weight:600}",
    ".rd-sitework .rd-sitework-list{list-style:none;margin:0;padding:0 0 0 22px;position:relative}",
    ".rd-sitework .rd-sitework-list::before{content:'';position:absolute;left:6px;top:8px;bottom:8px;width:2px;background:var(--line);border-radius:2px}",
    ".rd-sitework .rd-sitework-item{position:relative;margin:0 0 1.25rem;padding:1rem;background:var(--surface);border:1px solid var(--line);border-radius:12px}",
    ".rd-sitework .rd-sitework-item::before{content:'';position:absolute;left:-21px;top:1.35rem;width:12px;height:12px;border-radius:50%;background:var(--surface);border:3px solid var(--accent)}",
    ".rd-sitework .rd-sitework-grid{display:grid;grid-template-columns:1fr;gap:1rem}",
    "@container (min-width:720px){.rd-sitework .rd-sitework-grid{grid-template-columns:minmax(0,5fr) minmax(0,7fr)}}",
    ".rd-sitework .rd-sitework-shot{display:block;border-radius:8px;overflow:hidden;border:1px solid var(--line);background:var(--surface-2);aspect-ratio:16/10}",
    ".rd-sitework .rd-sitework-shot img{display:block;width:100%;height:100%;object-fit:cover;object-position:top center}",
    ".rd-sitework .rd-sitework-meta{display:flex;flex-wrap:wrap;gap:.35rem .75rem;align-items:baseline;margin:0 0 .25rem;font-size:.82rem;color:var(--ink-3)}",
    ".rd-sitework .rd-sitework-step{font-weight:700;color:var(--accent)}",
    ".rd-sitework .rd-sitework-title{margin:0 0 .4rem;font-size:1.2rem;line-height:1.3;color:var(--ink);overflow-wrap:anywhere}",
    ".rd-sitework .rd-sitework-summary{margin:0 0 .6rem;color:var(--ink-2)}",
    ".rd-sitework .rd-sitework-changed{margin:0 0 .75rem;padding:.6rem .75rem;background:var(--surface-2);border-radius:8px;color:var(--ink-2);font-size:.92rem}",
    ".rd-sitework .rd-sitework-changed strong{color:var(--ink)}",
    ".rd-sitework .rd-sitework-subhead{margin:.25rem 0 .4rem;font-size:.8rem;letter-spacing:.08em;text-transform:uppercase;color:var(--ink-3);font-weight:600}",
    ".rd-sitework .rd-sitework-parts{list-style:none;margin:0 0 .85rem;padding:0;display:grid;gap:.5rem}",
    ".rd-sitework .rd-sitework-part{padding:.55rem .7rem;border:1px solid var(--line);border-left:3px solid var(--accent);border-radius:6px;font-size:.9rem;color:var(--ink-2)}",
    ".rd-sitework .rd-sitework-part b{color:var(--ink);display:block}",
    ".rd-sitework .rd-sitework-where{display:block;margin-top:.2rem;font-size:.84rem;color:var(--ink-3)}",
    ".rd-sitework .rd-sitework-actions{display:flex;flex-wrap:wrap;gap:.5rem 1rem;align-items:center}",
    ".rd-sitework .rd-sitework-open{display:inline-block;padding:.5rem .9rem;border-radius:8px;background:var(--accent);color:var(--bg);font-weight:600;text-decoration:none}",
    ".rd-sitework .rd-sitework-open:hover{filter:brightness(1.08)}",
    ".rd-sitework .rd-sitework-source{font-size:.8rem;color:var(--ink-3);overflow-wrap:anywhere}",
    ".rd-sitework .rd-sitework-source code{font-family:'JetBrains Mono',ui-monospace,monospace;font-size:.78rem}",
    ".rd-sitework .rd-sitework-toggle{font:inherit;font-size:.85rem;color:var(--ink);background:var(--surface-2);border:1px solid var(--line);border-radius:8px;padding:.45rem .8rem;cursor:pointer}",
    ".rd-sitework .rd-sitework-toggle:hover{border-color:var(--ink-3)}",
    ".rd-sitework a:focus-visible,.rd-sitework button:focus-visible{outline:3px solid var(--accent);outline-offset:3px;border-radius:6px}",
    ".rd-sitework .rd-sitework-parts[hidden]{display:none}"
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

  var uid = 0;

  function renderItem(entry, index, base) {
    var li = el("li", "rd-sitework-item");
    var grid = el("div", "rd-sitework-grid");
    li.appendChild(grid);

    var shotLink = el("a", "rd-sitework-shot");
    shotLink.href = base + entry.href;
    shotLink.setAttribute("aria-label", "Open " + entry.title);
    var img = el("img");
    img.src = base + entry.shot;
    img.alt = "Screenshot of the top of " + entry.title + " at desktop width";
    img.loading = "lazy";
    img.decoding = "async";
    img.width = 1280;
    img.height = 800;
    shotLink.appendChild(img);
    grid.appendChild(shotLink);

    var body = el("div", "rd-sitework-body");
    var meta = el("p", "rd-sitework-meta");
    meta.appendChild(el("span", "rd-sitework-step", "Step " + (index + 1)));
    if (entry.when) {
      var t = el("span", "rd-sitework-when", entry.when);
      meta.appendChild(t);
    }
    body.appendChild(meta);
    body.appendChild(el("h3", "rd-sitework-title", entry.title));
    body.appendChild(el("p", "rd-sitework-summary", entry.summary));
    if (entry.changed) {
      var ch = el("p", "rd-sitework-changed");
      ch.appendChild(el("strong", null, "What changed: "));
      ch.appendChild(document.createTextNode(entry.changed));
      body.appendChild(ch);
    }

    var parts = entry.interactive || [];
    if (parts.length) {
      var listId = "rd-sitework-parts-" + (++uid);
      body.appendChild(el("p", "rd-sitework-subhead", "Try it: interactive parts (" + parts.length + ")"));
      var ul = el("ul", "rd-sitework-parts");
      ul.id = listId;
      parts.forEach(function (p) {
        var item = el("li", "rd-sitework-part");
        item.appendChild(el("b", null, p.name));
        item.appendChild(document.createTextNode(p.what));
        if (p.where) item.appendChild(el("span", "rd-sitework-where", "Where: " + p.where));
        ul.appendChild(item);
      });
      var COLLAPSE_AT = 3;
      var toggle = null;
      if (parts.length > COLLAPSE_AT) {
        var extra = Array.prototype.slice.call(ul.children, COLLAPSE_AT);
        extra.forEach(function (n) { n.hidden = true; });
        toggle = el("button", "rd-sitework-toggle", "Show all " + parts.length);
        toggle.type = "button";
        toggle.setAttribute("aria-controls", listId);
        toggle.setAttribute("aria-expanded", "false");
        toggle.addEventListener("click", function () {
          var open = toggle.getAttribute("aria-expanded") !== "true";
          extra.forEach(function (n) { n.hidden = !open; });
          toggle.setAttribute("aria-expanded", String(open));
          toggle.textContent = open ? "Show fewer" : "Show all " + parts.length;
        });
      }
      body.appendChild(ul);
      if (toggle) {
        var tw = el("p");
        tw.style.margin = "0 0 .85rem";
        tw.appendChild(toggle);
        body.appendChild(tw);
      }
    }

    var actions = el("div", "rd-sitework-actions");
    var open = el("a", "rd-sitework-open", "Open this version");
    open.href = base + entry.href;
    open.setAttribute("aria-label", "Open this version: " + entry.title);
    actions.appendChild(open);
    if (entry.source) {
      var src = el("span", "rd-sitework-source", "Source: ");
      src.appendChild(el("code", null, entry.source));
      actions.appendChild(src);
    }
    body.appendChild(actions);
    grid.appendChild(body);
    return li;
  }

  window.ResumeDash.renderSitework = function (container, opts) {
    if (!container) return function () {};
    injectStyle();
    var base = (opts && opts.base) || "";
    var dev = Array.isArray(window.RD_SITEWORK_DEV) ? window.RD_SITEWORK_DEV : [];
    var mine = Array.isArray(window.RD_SITEWORK) ? window.RD_SITEWORK : [];

    var root = el("div", "rd-sitework");
    root.appendChild(el("p", "rd-sitework-intro",
      "Salt & Sauna (saltandsauna.ca) is a floating-sauna company in development. These are the iterations of its website, oldest first. Each one opens as a working copy: forms only show a notice and send nothing."));

    var step = 0;
    function group(label, entries) {
      if (!entries.length) return;
      if (label) root.appendChild(el("h3", "rd-sitework-group", label));
      var ol = el("ol", "rd-sitework-list");
      entries.forEach(function (e) { ol.appendChild(renderItem(e, step++, base)); });
      root.appendChild(ol);
    }
    var both = dev.length && mine.length;
    group(both ? "Working history" : "", dev);
    group(both ? "Standalone design previews" : "", mine);

    container.innerHTML = "";
    container.appendChild(root);
    return function () { if (root.parentNode) root.parentNode.removeChild(root); };
  };
})();
