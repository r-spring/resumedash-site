/* Sandscapes gallery section. Classic script; reads window.RD_SANDSCAPES.
   Usage: window.ResumeDash.renderSandscapes(containerElement) */
(function () {
  "use strict";

  var STYLE_ID = "rd-sandscapes-style";
  var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var KIND_LABEL = {
    installation: "Installation",
    build: "Build",
    world: "World",
    creature: "Creature",
    experiment: "Experiment"
  };

  var CSS = [
    ".rd-sandscapes{color:var(--ink);font:inherit;container-type:inline-size;}",
    ".rd-sandscapes *,.rd-sandscapes *::before,.rd-sandscapes *::after{box-sizing:border-box;}",
    ".rd-sandscapes [hidden]{display:none !important;}",
    ".rd-sandscapes .rd-sandscapes__grid{list-style:none;margin:0;padding:0;display:grid;gap:16px;grid-template-columns:repeat(auto-fill,minmax(min(100%,240px),1fr));}",
    ".rd-sandscapes .rd-sandscapes__item{margin:0;min-width:0;}",
    ".rd-sandscapes .rd-sandscapes__tile{all:unset;box-sizing:border-box;display:flex;flex-direction:column;width:100%;height:100%;cursor:pointer;background:var(--surface);border:1px solid var(--line);border-radius:12px;overflow:hidden;color:var(--ink);text-align:left;transition:border-color .15s ease,transform .15s ease;}",
    ".rd-sandscapes .rd-sandscapes__tile:hover{border-color:var(--ink-3);}",
    ".rd-sandscapes .rd-sandscapes__tile:focus-visible{outline:3px solid var(--accent);outline-offset:2px;}",
    ".rd-sandscapes .rd-sandscapes__tile[aria-expanded='true']{border-color:var(--accent);}",
    ".rd-sandscapes .rd-sandscapes__thumb{position:relative;display:block;aspect-ratio:4/3;background:var(--surface-2);overflow:hidden;}",
    ".rd-sandscapes .rd-sandscapes__thumb img{display:block;width:100%;height:100%;object-fit:cover;}",
    ".rd-sandscapes .rd-sandscapes__thumb img.rd-sandscapes__fit{object-fit:contain;}",
    ".rd-sandscapes .rd-sandscapes__thumb--empty{display:flex;align-items:center;justify-content:center;background-color:var(--surface-2);background-image:repeating-radial-gradient(circle at 30% 70%,transparent 0 14px,var(--line) 14px 15px);}",
    ".rd-sandscapes .rd-sandscapes__thumb--empty span{font-size:.8rem;letter-spacing:.06em;text-transform:uppercase;color:var(--ink-3);background:var(--surface-2);padding:4px 10px;border-radius:999px;border:1px solid var(--line);}",
    ".rd-sandscapes .rd-sandscapes__count{position:absolute;right:8px;bottom:8px;font-size:.75rem;line-height:1;padding:5px 8px;border-radius:999px;background:rgba(0,0,0,.62);color:#fff;}",
    ".rd-sandscapes .rd-sandscapes__body{display:flex;flex-direction:column;gap:6px;padding:12px 14px 16px;}",
    ".rd-sandscapes .rd-sandscapes__meta{display:flex;flex-wrap:wrap;gap:6px 10px;align-items:center;font-size:.78rem;color:var(--ink-3);}",
    ".rd-sandscapes .rd-sandscapes__kind{color:var(--accent);font-weight:600;letter-spacing:.04em;text-transform:uppercase;}",
    ".rd-sandscapes .rd-sandscapes__title{margin:0;font-size:1.05rem;font-weight:600;line-height:1.25;color:var(--ink);}",
    ".rd-sandscapes .rd-sandscapes__blurb{margin:0;font-size:.9rem;line-height:1.5;color:var(--ink-2);}",
    ".rd-sandscapes .rd-sandscapes__viewer{margin:0 0 20px;background:var(--surface);border:1px solid var(--line);border-radius:14px;overflow:hidden;}",
    ".rd-sandscapes .rd-sandscapes__viewer:focus-visible{outline:3px solid var(--accent);outline-offset:2px;}",
    ".rd-sandscapes .rd-sandscapes__viewer[hidden]{display:none;}",
    ".rd-sandscapes .rd-sandscapes__vhead{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;padding:14px 16px;border-bottom:1px solid var(--line);}",
    ".rd-sandscapes .rd-sandscapes__vtitle{margin:0;font-size:1.15rem;font-weight:600;color:var(--ink);}",
    ".rd-sandscapes .rd-sandscapes__vstage{position:relative;background:var(--surface-2);display:flex;align-items:center;justify-content:center;min-height:120px;}",
    ".rd-sandscapes .rd-sandscapes__vstage img{display:block;max-width:100%;max-height:min(70vh,640px);width:auto;height:auto;}",
    ".rd-sandscapes .rd-sandscapes__vnone{padding:28px 16px;color:var(--ink-3);font-size:.9rem;text-align:center;}",
    ".rd-sandscapes .rd-sandscapes__vfoot{display:flex;flex-wrap:wrap;align-items:center;gap:10px 14px;padding:12px 16px;border-top:1px solid var(--line);}",
    ".rd-sandscapes .rd-sandscapes__caption{flex:1 1 220px;margin:0;font-size:.88rem;line-height:1.45;color:var(--ink-2);}",
    ".rd-sandscapes .rd-sandscapes__nav{display:flex;align-items:center;gap:8px;}",
    ".rd-sandscapes .rd-sandscapes__pos{font-size:.82rem;color:var(--ink-3);min-width:3.5em;text-align:center;font-variant-numeric:tabular-nums;}",
    ".rd-sandscapes .rd-sandscapes__btn{appearance:none;font:inherit;font-size:.88rem;line-height:1;cursor:pointer;color:var(--ink);background:var(--surface-2);border:1px solid var(--line);border-radius:8px;padding:9px 12px;min-height:38px;min-width:38px;}",
    ".rd-sandscapes .rd-sandscapes__btn:hover:not(:disabled){border-color:var(--ink-3);}",
    ".rd-sandscapes .rd-sandscapes__btn:focus-visible{outline:3px solid var(--accent);outline-offset:2px;}",
    ".rd-sandscapes .rd-sandscapes__btn:disabled{opacity:.45;cursor:default;}",
    ".rd-sandscapes .rd-sandscapes__vtext{padding:12px 16px 16px;display:flex;flex-direction:column;gap:6px;}",
    ".rd-sandscapes .rd-sandscapes__source{margin:0;font-size:.78rem;color:var(--ink-3);overflow-wrap:anywhere;}",
    ".rd-sandscapes .rd-sandscapes__empty{color:var(--ink-3);}",
    "@container (max-width:520px){.rd-sandscapes .rd-sandscapes__grid{gap:12px;}.rd-sandscapes .rd-sandscapes__vhead,.rd-sandscapes .rd-sandscapes__vfoot,.rd-sandscapes .rd-sandscapes__vtext{padding-left:12px;padding-right:12px;}}",
    "@media (prefers-reduced-motion:reduce){.rd-sandscapes .rd-sandscapes__tile{transition:none;}}"
  ].join("\n");

  function injectStyle(doc) {
    if (doc.getElementById(STYLE_ID)) return;
    var s = doc.createElement("style");
    s.id = STYLE_ID;
    s.textContent = CSS;
    (doc.head || doc.documentElement).appendChild(s);
  }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function formatWhen(when) {
    if (!when) return "";
    var m = /^(\d{4})(?:-(\d{2}))?(?:-(\d{2}))?$/.exec(String(when));
    if (!m) return String(when);
    var y = m[1], mo = m[2] ? MONTHS[parseInt(m[2], 10) - 1] : "", d = m[3] ? String(parseInt(m[3], 10)) : "";
    return [d, mo, y].filter(Boolean).join(" ");
  }

  function altFor(project, img) {
    return img.caption ? project.title + ": " + img.caption : project.title;
  }

  var uid = 0;

  function render(container) {
    if (!container) return;
    injectStyle(container.ownerDocument || document);
    var data = Array.isArray(window.RD_SANDSCAPES) ? window.RD_SANDSCAPES : [];
    var id = "rd-sandscapes-" + (++uid);

    container.innerHTML = "";
    var root = el("div", "rd-sandscapes");
    container.appendChild(root);

    if (!data.length) {
      root.appendChild(el("p", "rd-sandscapes__empty", "No sandbox projects to show yet."));
      return;
    }

    /* ---- inline viewer ---- */
    var viewer = el("section", "rd-sandscapes__viewer");
    viewer.id = id + "-viewer";
    viewer.hidden = true;
    viewer.tabIndex = -1;
    viewer.setAttribute("aria-labelledby", id + "-vtitle");

    var vhead = el("div", "rd-sandscapes__vhead");
    var vheadText = el("div");
    var vmeta = el("div", "rd-sandscapes__meta");
    var vtitle = el("h3", "rd-sandscapes__vtitle");
    vtitle.id = id + "-vtitle";
    vheadText.appendChild(vmeta);
    vheadText.appendChild(vtitle);
    var closeBtn = el("button", "rd-sandscapes__btn", "Close");
    closeBtn.type = "button";
    closeBtn.setAttribute("aria-label", "Close viewer");
    vhead.appendChild(vheadText);
    vhead.appendChild(closeBtn);

    var vstage = el("div", "rd-sandscapes__vstage");
    var vimg = el("img");
    vimg.decoding = "async";
    var vnone = el("p", "rd-sandscapes__vnone", "No images of this project are in the repositories yet.");

    var vfoot = el("div", "rd-sandscapes__vfoot");
    var vcap = el("p", "rd-sandscapes__caption");
    vcap.setAttribute("aria-live", "polite");
    var nav = el("div", "rd-sandscapes__nav");
    var prevBtn = el("button", "rd-sandscapes__btn", "← Prev");
    prevBtn.type = "button";
    prevBtn.setAttribute("aria-label", "Previous image");
    var pos = el("span", "rd-sandscapes__pos");
    var nextBtn = el("button", "rd-sandscapes__btn", "Next →");
    nextBtn.type = "button";
    nextBtn.setAttribute("aria-label", "Next image");
    nav.appendChild(prevBtn);
    nav.appendChild(pos);
    nav.appendChild(nextBtn);
    vfoot.appendChild(vcap);
    vfoot.appendChild(nav);

    var vtext = el("div", "rd-sandscapes__vtext");
    var vblurb = el("p", "rd-sandscapes__blurb");
    var vsource = el("p", "rd-sandscapes__source");
    vtext.appendChild(vblurb);
    vtext.appendChild(vsource);

    viewer.appendChild(vhead);
    viewer.appendChild(vstage);
    viewer.appendChild(vfoot);
    viewer.appendChild(vtext);
    root.appendChild(viewer);

    /* ---- grid ---- */
    var grid = el("ul", "rd-sandscapes__grid");
    var tiles = [];
    data.forEach(function (p, i) {
      var li = el("li", "rd-sandscapes__item");
      var b = el("button", "rd-sandscapes__tile");
      b.type = "button";
      b.setAttribute("aria-controls", viewer.id);
      b.setAttribute("aria-expanded", "false");
      var imgs = p.images || [];

      var thumb = el("span", "rd-sandscapes__thumb" + (imgs.length ? "" : " rd-sandscapes__thumb--empty"));
      if (imgs.length) {
        var t = imgs[0];
        var im = el("img");
        im.src = t.src;
        im.alt = altFor(p, t);
        im.loading = "lazy";
        im.decoding = "async";
        if (t.w) im.width = t.w;
        if (t.h) im.height = t.h;
        if (t.w && t.h && (t.w / t.h > 1.6 || t.w / t.h < 1.1)) im.className = "rd-sandscapes__fit";
        thumb.appendChild(im);
        if (imgs.length > 1) {
          var c = el("span", "rd-sandscapes__count", imgs.length + " images");
          c.setAttribute("aria-hidden", "true");
          thumb.appendChild(c);
        }
      } else {
        var ph = el("span", null, KIND_LABEL[p.kind] || "Project");
        ph.setAttribute("aria-hidden", "true");
        thumb.appendChild(ph);
      }

      var body = el("span", "rd-sandscapes__body");
      var meta = el("span", "rd-sandscapes__meta");
      meta.appendChild(el("span", "rd-sandscapes__kind", KIND_LABEL[p.kind] || p.kind || ""));
      var w = formatWhen(p.when);
      if (w) {
        var tm = el("time", null, w);
        tm.dateTime = p.when;
        meta.appendChild(tm);
      }
      body.appendChild(meta);
      body.appendChild(el("span", "rd-sandscapes__title", p.title));
      body.appendChild(el("span", "rd-sandscapes__blurb", p.blurb));

      b.appendChild(thumb);
      b.appendChild(body);
      b.addEventListener("click", function () {
        if (state.project === i && !viewer.hidden) close();
        else open(i, 0);
      });
      li.appendChild(b);
      grid.appendChild(li);
      tiles.push(b);
    });
    root.appendChild(grid);

    var state = { project: -1, index: 0 };

    function show() {
      var p = data[state.project];
      var imgs = p.images || [];
      vmeta.innerHTML = "";
      vmeta.appendChild(el("span", "rd-sandscapes__kind", KIND_LABEL[p.kind] || p.kind || ""));
      var w = formatWhen(p.when);
      if (w) vmeta.appendChild(el("span", null, w));
      vtitle.textContent = p.title;
      vblurb.textContent = p.blurb;
      vsource.textContent = p.source ? "Source: " + p.source : "";

      vstage.innerHTML = "";
      if (imgs.length) {
        var img = imgs[state.index];
        vimg.src = img.src;
        vimg.alt = altFor(p, img);
        if (img.w) vimg.width = img.w; else vimg.removeAttribute("width");
        if (img.h) vimg.height = img.h; else vimg.removeAttribute("height");
        vstage.appendChild(vimg);
        vcap.textContent = img.caption || "";
        pos.textContent = (state.index + 1) + " / " + imgs.length;
        vfoot.hidden = false;
        // preload the neighbours so stepping feels instant
        [state.index + 1, state.index - 1].forEach(function (k) {
          var n = imgs[(k + imgs.length) % imgs.length];
          if (n && n !== img) { var pre = new Image(); pre.src = n.src; }
        });
      } else {
        vstage.appendChild(vnone);
        vfoot.hidden = true;
      }
      var many = imgs.length > 1;
      prevBtn.disabled = !many;
      nextBtn.disabled = !many;
      nav.hidden = !imgs.length;
    }

    function open(i, index) {
      state.project = i;
      state.index = index || 0;
      tiles.forEach(function (t, k) { t.setAttribute("aria-expanded", k === i ? "true" : "false"); });
      viewer.hidden = false;
      show();
      try { viewer.scrollIntoView({ block: "nearest", behavior: "smooth" }); } catch (e) { viewer.scrollIntoView(); }
      viewer.focus({ preventScroll: true });
    }

    function close() {
      var i = state.project;
      viewer.hidden = true;
      state.project = -1;
      tiles.forEach(function (t) { t.setAttribute("aria-expanded", "false"); });
      if (tiles[i]) tiles[i].focus();
    }

    function step(d) {
      if (state.project < 0) return;
      var n = (data[state.project].images || []).length;
      if (n < 2) return;
      state.index = (state.index + d + n) % n;
      show();
    }

    prevBtn.addEventListener("click", function () { step(-1); });
    nextBtn.addEventListener("click", function () { step(1); });
    closeBtn.addEventListener("click", close);
    viewer.addEventListener("keydown", function (e) {
      if (e.key === "ArrowLeft") { step(-1); e.preventDefault(); }
      else if (e.key === "ArrowRight") { step(1); e.preventDefault(); }
      else if (e.key === "Escape") { close(); e.preventDefault(); }
    });
  }

  window.ResumeDash = window.ResumeDash || {};
  window.ResumeDash.renderSandscapes = render;
})();
