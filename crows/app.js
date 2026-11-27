(function () {
  "use strict";
  var C = window.CROWS;
  if (!C) return;
  var IMG = "img/";

  function el(tag, attrs, html) {
    var n = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      if (k === "class") n.className = attrs[k];
      else if (k === "text") n.textContent = attrs[k];
      else n.setAttribute(k, attrs[k]);
    }
    if (html != null) n.innerHTML = html;
    return n;
  }
  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }

  /* ---------- cast ---------- */
  var cast = document.getElementById("cast");
  C.cast.forEach(function (c) {
    var a = el("article", { class: "card" + (c.name === "Bean" ? " card-bean" : "") });
    a.innerHTML =
      '<div class="card-img"><img src="' + IMG + c.img + '" loading="lazy" alt="' + esc(c.alt) +
      '" style="object-position:' + c.pos + '"></div>' +
      '<div class="card-body">' + (c.name === "Bean" ? '<p class="cast-across">Meanwhile, on Commercial Drive</p>' : '') + '<p class="card-gift">' + esc(c.gift) + '</p>' +
      '<h3>' + esc(c.name) + '</h3><p class="card-epithet">' + esc(c.epithet) + '</p>' +
      '<p class="card-meta">' + esc(c.meta) + '</p><p class="card-text">' + esc(c.text) + '</p></div>';
    cast.appendChild(a);
  });

  /* ---------- elders ---------- */
  var elders = document.getElementById("elders");
  C.elders.forEach(function (e) {
    var f = el("figure", { class: "elder" });
    f.innerHTML = '<img src="' + IMG + e.img + '" loading="lazy" alt="' + esc(e.alt) + '">' +
      '<figcaption><b>' + esc(e.name) + '</b><span class="age">' + esc(e.age) + ' years</span>' +
      '<span class="t">' + esc(e.title) + '</span><span class="d">' + esc(e.note) + '</span></figcaption>';
    elders.appendChild(f);
  });

  /* ---------- selectable lists (places, clans) ---------- */
  function makeListbox(container, items, label, onSelect) {
    var opts = items.map(function (it, i) {
      var b = el("button", { type: "button", role: "option", "aria-selected": "false", tabindex: i === 0 ? "0" : "-1", "data-i": String(i) });
      b.innerHTML = label(it);
      b.addEventListener("click", function () { select(i, true); });
      container.appendChild(b);
      return b;
    });
    container.addEventListener("keydown", function (ev) {
      var cur = opts.indexOf(document.activeElement);
      if (cur < 0) return;
      var next = null;
      if (ev.key === "ArrowDown" || ev.key === "ArrowRight") next = (cur + 1) % opts.length;
      else if (ev.key === "ArrowUp" || ev.key === "ArrowLeft") next = (cur - 1 + opts.length) % opts.length;
      else if (ev.key === "Home") next = 0;
      else if (ev.key === "End") next = opts.length - 1;
      if (next !== null) { ev.preventDefault(); select(next, true); opts[next].focus(); }
    });
    function select(i, user) {
      opts.forEach(function (o, j) {
        o.setAttribute("aria-selected", j === i ? "true" : "false");
        o.tabIndex = j === i ? 0 : -1;
      });
      onSelect(i, user);
    }
    return { select: select, opts: opts };
  }

  /* places + map */
  var pins = document.getElementById("pins");
  var detail = document.getElementById("place-detail");
  var pinEls = [];
  var places = C.places;
  var placeList = makeListbox(document.getElementById("place-list"), places,
    function (p) { return '<span class="num">' + p.n + '</span>' + esc(p.name); },
    function (i) { showPlace(i); });
  places.forEach(function (p, i) {
    var b = el("button", { type: "button", class: "pin", style: "left:" + p.x + "%;top:" + p.y + "%", "aria-label": p.n + ". " + p.name, tabindex: "-1" });
    b.innerHTML = '<span>' + p.n + '</span>';
    b.addEventListener("click", function () { placeList.select(i, true); });
    pins.appendChild(b);
    pinEls.push(b);
  });
  function showPlace(i) {
    var p = places[i];
    pinEls.forEach(function (b, j) { b.classList.toggle("on", j === i); });
    detail.innerHTML =
      '<div class="pd-img"><img src="' + IMG + p.img + '" alt="' + esc(p.alt) + '"></div>' +
      '<p class="pd-crow">' + esc(p.crow) + '</p><h4>' + p.n + '. ' + esc(p.name) + '</h4>' +
      '<p>' + esc(p.text) + '</p>' + (p.period ? '<p class="pd-period">' + esc(p.period) + '</p>' : "");
  }
  placeList.select(0, false);

  /* clans */
  var clanDetail = document.getElementById("clan-detail");
  var clans = makeListbox(document.getElementById("crest-row"), C.clans,
    function (c) { return '<img src="' + IMG + c.crest + '" alt="" loading="lazy"><span>' + esc(c.name) + '</span>'; },
    function (i) {
      var c = C.clans[i];
      clanDetail.innerHTML =
        '<img class="cd-crest" src="' + IMG + c.crest + '" alt="Woodcut crest of the ' + esc(c.name) + '">' +
        '<div><p class="cd-epithet">' + esc(c.epithet) + '</p><h3>' + esc(c.name) + '</h3>' +
        '<dl>' + c.facts.map(function (f) { return '<div><dt>' + esc(f[0]) + '</dt><dd>' + esc(f[1]) + '</dd></div>'; }).join("") + '</dl>' +
        '<p>' + esc(c.text) + '</p></div>';
    });
  clans.select(0, false);

  /* ---------- tabs ---------- */
  var tabs = Array.prototype.slice.call(document.querySelectorAll('[role="tab"]'));
  function activate(t, focus) {
    tabs.forEach(function (x) {
      var on = x === t;
      x.setAttribute("aria-selected", on ? "true" : "false");
      x.tabIndex = on ? 0 : -1;
      document.getElementById(x.getAttribute("aria-controls")).hidden = !on;
    });
    if (focus) t.focus();
  }
  tabs.forEach(function (t, i) {
    t.addEventListener("click", function () { activate(t, false); });
    t.addEventListener("keydown", function (ev) {
      var n = null;
      if (ev.key === "ArrowRight") n = (i + 1) % tabs.length;
      else if (ev.key === "ArrowLeft") n = (i - 1 + tabs.length) % tabs.length;
      else if (ev.key === "Home") n = 0;
      else if (ev.key === "End") n = tabs.length - 1;
      if (n !== null) { ev.preventDefault(); activate(tabs[n], true); }
    });
  });

  /* ---------- gallery ---------- */
  var grid = document.getElementById("grid");
  var filters = document.getElementById("filters");
  var all = C.gallery.map(function (g) { return { src: g[0], cap: g[1], cat: g[2], alt: g[3] }; });
  var cats = ["All"];
  all.forEach(function (g) { if (cats.indexOf(g.cat) < 0) cats.push(g.cat); });
  var shown = all.slice();
  cats.forEach(function (c, i) {
    var b = el("button", { type: "button", "aria-pressed": i === 0 ? "true" : "false" });
    b.textContent = c;
    b.addEventListener("click", function () {
      Array.prototype.forEach.call(filters.children, function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
      shown = c === "All" ? all.slice() : all.filter(function (g) { return g.cat === c; });
      renderGrid();
    });
    filters.appendChild(b);
  });
  function renderGrid() {
    grid.innerHTML = "";
    shown.forEach(function (g, i) {
      var li = el("li", { class: "tile tile-" + g.cat.toLowerCase().replace(/[^a-z]+/g, "-") });
      var b = el("button", { type: "button", "aria-label": "View larger: " + g.cap });
      b.innerHTML = '<img src="' + IMG + g.src + '" loading="lazy" alt="' + esc(g.alt) + '"><span class="tile-cap">' + esc(g.cap) + '</span>';
      b.addEventListener("click", function () { openLB(i, b); });
      li.appendChild(b);
      grid.appendChild(li);
    });
  }
  renderGrid();

  /* lightbox */
  var lb = document.getElementById("lightbox");
  var lbImg = document.getElementById("lb-img");
  var lbCap = document.getElementById("lb-cap");
  var lbCount = document.getElementById("lb-count");
  var lbClose = document.getElementById("lb-close");
  var lbPrev = document.getElementById("lb-prev");
  var lbNext = document.getElementById("lb-next");
  var cur = 0, opener = null;
  function showLB(i) {
    cur = (i + shown.length) % shown.length;
    var g = shown[cur];
    lbImg.src = IMG + g.src;
    lbImg.alt = g.alt;
    lbCap.textContent = g.cap + " · " + g.cat;
    lbCount.textContent = (cur + 1) + " / " + shown.length;
  }
  function openLB(i, from) {
    opener = from;
    showLB(i);
    lb.hidden = false;
    document.body.classList.add("lb-open");
    lbClose.focus();
  }
  function closeLB() {
    lb.hidden = true;
    document.body.classList.remove("lb-open");
    if (opener) opener.focus();
  }
  lbPrev.addEventListener("click", function () { showLB(cur - 1); });
  lbNext.addEventListener("click", function () { showLB(cur + 1); });
  lbClose.addEventListener("click", closeLB);
  lb.addEventListener("click", function (ev) { if (ev.target === lb || ev.target.classList.contains("lb-inner")) closeLB(); });
  document.addEventListener("keydown", function (ev) {
    if (lb.hidden) return;
    if (ev.key === "ArrowLeft") { ev.preventDefault(); showLB(cur - 1); }
    else if (ev.key === "ArrowRight") { ev.preventDefault(); showLB(cur + 1); }
    else if (ev.key === "Escape") { ev.preventDefault(); closeLB(); }
    else if (ev.key === "Tab") {
      var f = [lbClose, lbPrev, lbNext];
      var k = f.indexOf(document.activeElement);
      ev.preventDefault();
      f[(k + (ev.shiftKey ? -1 : 1) + f.length) % f.length].focus();
    }
  });
})();
