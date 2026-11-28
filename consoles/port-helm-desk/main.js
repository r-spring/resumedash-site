/* Helm Desk page: drawing (HelmUI.render, the viewport rise and the jump, SetupScreen.draw, the
   SETUP and CONSOLES buttons), the frame loop (main.py: events, ui.tick, host.step_leds,
   render), pointer and keyboard input, the fit-to-window scale and the simulated LED strip. */
(function () {
  "use strict";
  var M = window.HD_UI, E = window.HD_ENGINE, A = window.HD_ASSETS, W = M.W, H = M.H;
  var STRIP_H = 96, FEATHER = 72;
  var FONT = "'Chakra Petch', 'Space Mono', ui-monospace, monospace";

  var host = new M.Host(), ui = new M.UI(host), setup = new M.Setup();
  var cv = document.getElementById("screen"), ctx = cv.getContext("2d");
  var sv = document.getElementById("strip"), sctx = sv.getContext("2d");
  var switchDown = {};
  ui.onSetup = function () { setup.open(host.settings); host.modal = "setup"; };

  (function loadFonts() {
    if (!window.FontFace || !window.PORT_FONTS) return;
    window.PORT_FONTS.forEach(function (f) {
      try {
        var bin = atob(f.data), buf = new Uint8Array(bin.length);
        for (var i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
        new FontFace(f.family, buf.buffer, { weight: f.weight }).load().then(function (ff) { document.fonts.add(ff); }).catch(function () {});
      } catch (e) { /* the fallback face draws instead */ }
    });
  })();

  // ---- the viewport, the spin frames and the jump film: loaded on the first look up ----
  var view = null, spin = null, film = null, filmOk = false;
  function ensureViewer() {
    if (view) return;
    view = new Image();
    view.src = A.viewport;
    spin = A.spin.map(function (src) { var im = new Image(); im.src = src; return im; });
    film = document.createElement("video");
    film.muted = true;
    film.playsInline = true;
    film.preload = "auto";
    film.setAttribute("muted", "");
    film.setAttribute("playsinline", "");
    film.addEventListener("error", function () { filmOk = false; });
    film.addEventListener("loadeddata", function () { filmOk = true; });
    film.src = A.film;
  }
  function ready(img) { return img && img.complete && img.naturalWidth > 0; }

  // ---- drawing helpers ----
  function rgb(c) { return "rgb(" + c[0] + "," + c[1] + "," + c[2] + ")"; }
  function rr(c, x, y, w, h, r) {
    c.beginPath();
    if (c.roundRect) c.roundRect(x, y, w, h, r);
    else { c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  }
  function box(r, fill, radius) { rr(ctx, r.x, r.y, r.w, r.h, radius); ctx.fillStyle = rgb(fill); ctx.fill(); }
  function edge(r, color, width, radius) {
    rr(ctx, r.x + width / 2, r.y + width / 2, r.w - width, r.h - width, Math.max(0, radius - width / 2));
    ctx.strokeStyle = rgb(color); ctx.lineWidth = width; ctx.stroke();
  }
  function text(s, x, y, color, size, bold) {
    ctx.font = (bold ? "700 " : "400 ") + size + "px " + FONT;
    ctx.textAlign = "left"; ctx.textBaseline = "alphabetic"; ctx.fillStyle = rgb(color);
    ctx.fillText(s, x, y + size);
  }
  function centered(s, r, color, size, bold) {
    ctx.font = (bold ? "700 " : "400 ") + size + "px " + FONT;
    ctx.textAlign = "center"; ctx.textBaseline = "alphabetic"; ctx.fillStyle = rgb(color);
    ctx.fillText(s, r.x + r.w / 2, r.y + r.h / 2 + size * 0.35);
  }
  var FILL = [18, 22, 30], EDGE = [120, 150, 190], TEXT = [220, 232, 245], PRESSED = [48, 64, 88];
  var GOLD = [229, 198, 139], MUTED = [148, 155, 159], CYAN = [118, 224, 204];

  var desk = document.createElement("canvas"), dctx;
  desk.width = W; desk.height = H; dctx = desk.getContext("2d");
  var feather = document.createElement("canvas"), fctx;
  feather.width = W; feather.height = FEATHER; fctx = feather.getContext("2d");
  var soft = document.createElement("canvas"), softx;
  soft.width = W / 5; soft.height = H / 5; softx = soft.getContext("2d");

  function render() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
    var v = ui.viewer;
    if (v.mode === "desk") {
      ui.tintConduits();
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip();
      ui.bay.draw(ctx);
      ctx.restore();
      box(ui.setupRect, Object.keys(ui.setupDown).length ? PRESSED : FILL, 8);
      edge(ui.setupRect, EDGE, 2, 8);
      centered("SETUP", ui.setupRect, TEXT, 30, true);
    } else if (v.mode === "spinning") {
      drawSpin(v.age);
    } else {
      ui.tintConduits();
      dctx.setTransform(1, 0, 0, 1, 0, 0);
      dctx.globalCompositeOperation = "source-over";
      dctx.fillStyle = "#000"; dctx.fillRect(0, 0, W, H);
      ui.bay.draw(dctx);
      var cam = Math.round(v.camera(H)), showedJump = false;
      ctx.fillStyle = "#000"; ctx.fillRect(0, 0, W, H);
      if (v.mode === "jumping" && film && filmOk && film.readyState >= 2) {
        ctx.drawImage(film, 0, 0, W, H);
        showedJump = true;
      }
      if (!showedJump && ready(view)) ctx.drawImage(view, 0, cam - H, W, H);
      if (!showedJump) blitDesk(cam);
      var fl = v.flash();
      if (fl) { ctx.fillStyle = "rgba(255,248,240," + fl + ")"; ctx.fillRect(0, 0, W, H); }
      var blur = v.blur();
      if (blur > 1) {
        softx.drawImage(cv, 0, 0, W, H, 0, 0, soft.width, soft.height);
        ctx.globalAlpha = Math.min(190, blur * 12) / 255;
        ctx.drawImage(soft, 0, 0, W, H);
        ctx.globalAlpha = 1;
      }
    }
    if (host.modal) drawSetup();
    if (v.mode === "desk") {
      box(ui.switchRect, Object.keys(switchDown).length ? PRESSED : FILL, 8);
      edge(ui.switchRect, EDGE, 2, 8);
      centered("CONSOLES", ui.switchRect, TEXT, 30, true);
    }
  }
  function blitDesk(cam) {
    if (cam >= H) return;
    if (cam <= 1) { ctx.drawImage(desk, 0, cam); return; }
    if (cam + FEATHER < H) ctx.drawImage(desk, 0, FEATHER, W, H - FEATHER, 0, cam + FEATHER, W, H - FEATHER);
    fctx.globalCompositeOperation = "source-over";
    fctx.clearRect(0, 0, W, FEATHER);
    fctx.drawImage(desk, 0, 0, W, FEATHER, 0, 0, W, FEATHER);
    var g = fctx.createLinearGradient(0, 0, 0, FEATHER);
    g.addColorStop(0, "rgba(0,0,0," + (1 / FEATHER) + ")");
    g.addColorStop(1, "rgba(0,0,0,1)");
    fctx.globalCompositeOperation = "destination-in";
    fctx.fillStyle = g;
    fctx.fillRect(0, 0, W, FEATHER);
    ctx.drawImage(feather, 0, cam);
  }
  // EngineFrames.draw: age across the sequence, neighbouring frames crossfading.
  function drawSpin(age) {
    ctx.fillStyle = "#000"; ctx.fillRect(0, 0, W, H);
    var n = spin ? spin.length : 0;
    if (n < 2 || !ready(spin[0])) return;
    var x = Math.min(n - 1, Math.max(0, age / E.SPIN_S * (n - 1))), i = Math.floor(x), f = x - i;
    if (i >= n - 1) { i = n - 1; f = 0; }
    if (ready(spin[i])) ctx.drawImage(spin[i], 0, 0, W, H);
    if (f > 0.001 && ready(spin[i + 1])) {
      ctx.globalAlpha = Math.round(f * 255) / 255;
      ctx.drawImage(spin[i + 1], 0, 0, W, H);
      ctx.globalAlpha = 1;
    }
  }
  function drawSetup() {
    ctx.fillStyle = "rgba(0,0,0,0.745)"; ctx.fillRect(0, 0, W, H);
    var r = setup.rect, x = r.x, y = r.y;
    box(r, [20, 21, 25], 8);
    edge(r, [70, 65, 55], 2, 8);
    text("LED SETUP", x + 40, y + 22, GOLD, 30, true);
    text("This strip only. Each console keeps its own settings.", x + 40, y + 62, MUTED, 24);
    var shown = [String(setup.led_count), setup.psu_ma + " mA", setup.color_order];
    ["LED COUNT", "SUPPLY", "COLOR ORDER"].forEach(function (label, i) {
      var top = y + 110 + i * 116;
      text(label, x + 40, top - 4, MUTED, 24);
      text(shown[i], x + 40, top + 26, GOLD, 30, true);
    });
    var held = Object.keys(setup.down).map(function (k) { return setup.down[k]; });
    setup.keys.forEach(function (k, i) {
      var isHeld = held.indexOf(i) >= 0;
      if (k[0] === "save" || k[0] === "cancel") {
        box(k[2], isHeld ? [78, 70, 58] : k[0] === "save" ? [44, 64, 61] : [44, 40, 35], 6);
        if (k[0] === "save") edge(k[2], CYAN, 2, 6);
        centered(k[0].toUpperCase(), k[2], [242, 217, 175], 30, true);
        return;
      }
      var chosen = k[0] === "order" && k[1] === setup.color_order;
      box(k[2], isHeld ? [78, 70, 58] : chosen ? [44, 64, 61] : [44, 40, 35], 5);
      if (chosen) edge(k[2], CYAN, 2, 5);
      centered(k[0] === "order" ? k[1] : (k[1] > 0 ? "+" : "") + k[1], k[2], [242, 217, 175], 30, true);
    });
    text("Saving restarts the strip.", x + 300, r.y + r.h - 76, MUTED, 24);
  }

  // ---- the simulated strip ----
  function drawStrip() {
    var n = host.led_count, f = host.strip, w = sv.width, h = sv.height;
    sctx.globalCompositeOperation = "source-over"; sctx.filter = "none"; sctx.globalAlpha = 1;
    sctx.fillStyle = "#07080b"; sctx.fillRect(0, 0, w, h);
    var x0 = 24, x1 = w - 24, y = 58, pitch = (x1 - x0) / n;
    sctx.fillStyle = "#15171d"; sctx.fillRect(x0 - 6, y - 10, x1 - x0 + 12, 20);
    for (var i = 0; i < n; i++) {
      sctx.fillStyle = "rgb(" + f[i * 3] + "," + f[i * 3 + 1] + "," + f[i * 3 + 2] + ")";
      if (pitch >= 6) { sctx.beginPath(); sctx.arc(x0 + (i + 0.5) * pitch, y, Math.min(6, pitch * 0.36), 0, 2 * Math.PI); sctx.fill(); }
      else sctx.fillRect(x0 + i * pitch, y - 4, Math.max(1, pitch - 0.4), 8);
    }
    try {
      sctx.filter = "blur(7px)"; sctx.globalCompositeOperation = "lighter"; sctx.globalAlpha = 0.9;
      sctx.drawImage(sv, 0, y - 14, w, 28, 0, y - 14, w, 28);
    } catch (e) { /* no canvas filter: the plain dots stay */ }
    sctx.filter = "none"; sctx.globalAlpha = 1; sctx.globalCompositeOperation = "source-over";
    sctx.font = "400 20px " + FONT; sctx.textBaseline = "alphabetic";
    sctx.textAlign = "left"; sctx.fillStyle = "rgb(148,155,159)";
    var pw = host.power, mode = ui.viewer.mode;
    sctx.fillText("SIMULATED STRIP  " + n + " LEDs  " + host.settings.color_order + "  est. " + (pw.ma / 1000).toFixed(2) + " A of " + (host.settings.psu_ma / 1000).toFixed(1) + " A supply" + (mode !== "desk" ? "  /  view: " + mode : ""), 24, 28);
    sctx.textAlign = "right";
    sctx.fillStyle = pw.scale < 1 ? "rgb(229,198,139)" : "rgb(148,155,159)";
    sctx.fillText(pw.scale < 1 ? "power governor scaling to " + Math.round(pw.scale * 100) + "%" : "within power budget", w - 24, 28);
  }

  // ---- the jump film follows the viewer clock ----
  var lastMode = "desk";
  function syncFilm() {
    var mode = ui.viewer.mode;
    if (mode !== "desk") ensureViewer();
    if (film) {
      if (mode === "jumping") {
        var want = Math.max(0, ui.viewer.jumpAge - E.STREAK_AT);
        if (lastMode !== "jumping") {
          try { film.currentTime = want; } catch (e) { /* not seekable yet */ }
          var p = film.play();
          if (p && p.catch) p.catch(function () { filmOk = false; });
        } else if (Math.abs(film.currentTime - want) > 0.5 && !film.seeking) {
          try { film.currentTime = want; } catch (e) { /* ignore */ }
        }
      } else if (!film.paused) film.pause();
    }
    lastMode = mode;
  }

  // ---- loop ----
  var start = null, prev = null, raf = 0;
  function frame(ts) {
    raf = requestAnimationFrame(frame);
    var tnow = ts / 1000;
    if (start === null) start = tnow;
    if (prev === null) prev = tnow;
    var dt = Math.min(0.25, Math.max(0, tnow - prev));
    prev = tnow;
    ui.tick(dt);
    host.stepLeds(tnow - start, dt);
    syncFilm();
    render();
    drawStrip();
  }
  function startLoop() { if (!raf) { prev = null; raf = requestAnimationFrame(frame); } }
  function stopLoop() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    if (film && !film.paused) film.pause();
    lastMode = "paused";
  }
  document.addEventListener("visibilitychange", function () { if (document.hidden) stopLoop(); else startLoop(); });

  // ---- input (main.py handle_event order: corner code, CONSOLES, SETUP screen, desk) ----
  function toStage(e) {
    var r = cv.getBoundingClientRect();
    return [Math.min(W - 1, Math.max(0, Math.floor((e.clientX - r.left) * W / r.width))),
      Math.min(H - 1, Math.max(0, Math.floor((e.clientY - r.top) * H / r.height)))];
  }
  function route(type, id, pos) {
    if (type === "down" && ui.lightsTap(pos, performance.now() / 1000)) { ui.resetLights(); return; }
    var sw = ui.switchRect;
    if (ui.viewer.mode === "desk") {
      if (type === "down" && sw.contains(pos)) { switchDown[id] = true; return; }
    }
    if (switchDown[id]) {
      if (type === "up" || type === "cancel") {
        delete switchDown[id];
        if (type === "up" && sw.contains(pos)) window.location.href = "../../dashboard.html";
      }
      return;
    }
    if (host.modal) {
      var act = setup.event(type, id, pos);
      if (act === "save") { host.applySettings({ led_count: setup.led_count, psu_ma: setup.psu_ma, color_order: setup.color_order }); host.modal = null; }
      else if (act === "cancel") host.modal = null;
      return;
    }
    ui.pointer(type, id, pos);
  }
  cv.addEventListener("pointerdown", function (e) {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    cv.focus({ preventScroll: true });
    try { cv.setPointerCapture(e.pointerId); } catch (x) { /* capture is a nicety */ }
    route("down", e.pointerId, toStage(e));
    e.preventDefault();
  });
  cv.addEventListener("pointermove", function (e) { route("move", e.pointerId, toStage(e)); });
  cv.addEventListener("pointerup", function (e) { route("up", e.pointerId, toStage(e)); });
  cv.addEventListener("pointercancel", function (e) { route("cancel", e.pointerId, toStage(e)); });
  cv.addEventListener("lostpointercapture", function (e) { route("cancel", e.pointerId, [0, 0]); });
  window.addEventListener("blur", function () { switchDown = {}; ui.cancelTouches(); });
  cv.addEventListener("keydown", function (e) {
    if (host.modal) {
      if (e.key === "Enter") { host.applySettings({ led_count: setup.led_count, psu_ma: setup.psu_ma, color_order: setup.color_order }); host.modal = null; e.preventDefault(); }
      return;
    }
    var k = e.key.toLowerCase();
    if (k === "v") { ui.cancelTouches(); ui.viewer.toggle(); e.preventDefault(); }
    else if (k === "j" || k === "e") { ui.cancelTouches(); ui.viewer.jump(); e.preventDefault(); }
  });
  cv.addEventListener("contextmenu", function (e) { e.preventDefault(); });

  function fit() {
    var avail = Math.max(120, window.innerHeight - 96);
    var scale = Math.min(window.innerWidth / W, avail / (H + STRIP_H));
    document.getElementById("surface").style.transform = "scale(" + scale + ")";
    var stage = document.getElementById("stage");
    stage.style.width = Math.floor(W * scale) + "px";
    stage.style.height = Math.floor((H + STRIP_H) * scale) + "px";
  }
  window.addEventListener("resize", fit);
  fit();
  window.HD_APP = { host: host, ui: ui, setup: setup };
  startLoop();
})();
