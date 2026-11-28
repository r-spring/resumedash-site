/* Engine Bay page: drawing (EngineBayUI.render and _dashboard, SetupScreen.draw, the
   CONSOLES switch button), the frame loop (main.py: events, ui.tick, host.step_leds, render),
   pointer and keyboard input, the fit-to-window scale and the simulated LED strip. */
(function () {
  "use strict";
  var M = window.EB_UI, W = M.W, H = M.H, Rect = M.Rect, CONTROLS = M.CONTROLS;
  var STRIP_H = 96;

  var host = new M.Host(), ui = new M.UI(host), setup = new M.Setup();
  var cv = document.getElementById("screen"), ctx = cv.getContext("2d");
  var sv = document.getElementById("strip"), sctx = sv.getContext("2d");
  var lamp = document.createElement("canvas"), lctx;
  lamp.width = ui.area.w; lamp.height = ui.area.h;
  lctx = lamp.getContext("2d");
  var switchDown = {};
  var FONT = "'Space Mono', ui-monospace, monospace";

  ui.onSetup = function () { setup.open(host.settings); };

  // ---- fonts: Space Mono, embedded ----
  (function loadFonts() {
    if (!window.FontFace || !window.PORT_FONTS) return;
    window.PORT_FONTS.forEach(function (f) {
      try {
        var bin = atob(f.data), buf = new Uint8Array(bin.length);
        for (var i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
        var face = new FontFace(f.family, buf.buffer, { weight: f.weight });
        face.load().then(function (ff) { document.fonts.add(ff); }).catch(function () {});
      } catch (e) { /* the fallback monospace face draws instead */ }
    });
  })();

  // ---- drawing helpers ----
  function rgb(c) { return typeof c === "string" ? c : "rgb(" + c[0] + "," + c[1] + "," + c[2] + ")"; }
  function font(size, bold) { return (bold ? "700 " : "400 ") + size + "px " + FONT; }
  function text(s, x, y, color, size, bold) {
    ctx.font = font(size, bold);
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = rgb(color);
    ctx.fillText(s, x, y + Math.round(size * 1.12));
  }
  function centered(s, r, color, size, bold) {
    ctx.font = font(size, bold);
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = rgb(color);
    ctx.fillText(s, r.x + r.w / 2, r.y + r.h / 2 + size * 0.375);
  }
  function rr(x, y, w, h, r) {
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, w, h, r);
    else {
      ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
    }
  }
  function box(r, fill, radius) { rr(r.x, r.y, r.w, r.h, radius); ctx.fillStyle = rgb(fill); ctx.fill(); }
  function edge(r, color, width, radius) {
    rr(r.x + width / 2, r.y + width / 2, r.w - width, r.h - width, Math.max(0, radius - width / 2));
    ctx.strokeStyle = rgb(color); ctx.lineWidth = width; ctx.stroke();
  }

  var GOLD = [229, 198, 139], MUTED = [148, 155, 159], CYAN = [118, 224, 204];

  function render() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
    ctx.fillStyle = "rgb(12,13,17)";
    ctx.fillRect(0, 0, W, H);
    var a = ui.area, p = ui.plate;
    ctx.save();
    ctx.beginPath();
    var cx0 = Math.max(a.x, p.x), cy0 = Math.max(a.y, p.y);
    ctx.rect(cx0, cy0, Math.min(a.x + a.w, p.x + p.w) - cx0, Math.min(a.y + a.h, p.y + p.h) - cy0);
    ctx.clip();
    ctx.setTransform(p.w / 960, 0, 0, p.h / 720, p.x, p.y);
    ui.bay.draw(ctx);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.restore();
    ctx.save();
    ctx.beginPath();
    ctx.rect(a.x, a.y, a.w, a.h);
    ctx.clip();
    drawLamps();
    if (ui.focusVisible) focusRing();
    ctx.restore();
    for (var name in ui.buttons) {
      box(ui.buttons[name], [44, 40, 35], 5);
      centered(name, ui.buttons[name], [242, 217, 175], 16, true);
    }
    dashboard();
    if (host.modal) drawSetup();
    var sw = ui.switchRect;
    box(sw, Object.keys(switchDown).length ? [48, 64, 88] : [18, 22, 30], 8);
    edge(sw, [120, 150, 190], 2, 8);
    centered("CONSOLES", sw, [220, 232, 245], 15, true);
  }

  function frameColor(frame, i, n) {
    var k = Math.round(i * (n - 1) / 47) * 3;
    return [frame[k], frame[k + 1], frame[k + 2]];
  }
  function drawLamps() {
    var frame = host.frame, n = host.led_count;
    if (!frame || !n) return;
    lctx.globalCompositeOperation = "source-over";
    lctx.fillStyle = "#000";
    lctx.fillRect(0, 0, lamp.width, lamp.height);
    var radius = Math.max(2, Math.round(ui.plate.w * 0.012)), ax = ui.area.x, ay = ui.area.y;
    ui.lampPoints.forEach(function (points) {
      points.forEach(function (pt, i) {
        var c = host.output_enabled ? frameColor(frame, i, n) : [0, 0, 0];
        lctx.fillStyle = rgb([Math.trunc(c[0] * 0.3), Math.trunc(c[1] * 0.3), Math.trunc(c[2] * 0.3)]);
        lctx.beginPath(); lctx.arc(pt[0] - ax, pt[1] - ay, radius, 0, 2 * Math.PI); lctx.fill();
        lctx.fillStyle = rgb([Math.trunc(c[0] * 0.7), Math.trunc(c[1] * 0.7), Math.trunc(c[2] * 0.7)]);
        lctx.beginPath(); lctx.arc(pt[0] - ax, pt[1] - ay, Math.max(1, radius >> 1), 0, 2 * Math.PI); lctx.fill();
      });
    });
    ctx.globalCompositeOperation = "lighter";
    ctx.drawImage(lamp, ax, ay);
    ctx.globalCompositeOperation = "source-over";
  }
  function focusRing() {
    var g = ui.geo[ui.selected], r = ui.hits[ui.selected];
    if (!g || !r || !r.w || !r.h) return;
    ctx.strokeStyle = rgb(GOLD); ctx.lineWidth = 2;
    if (g.round) {
      var sx = ui.plate.w / 960;
      ctx.beginPath();
      ctx.arc(Math.round(ui.plate.x + g.cx * sx), Math.round(ui.plate.y + g.cy * ui.plate.h / 720), Math.max(3, Math.round(g.r * sx) + 2) - 1, 0, 2 * Math.PI);
      ctx.stroke();
    } else edge(r, GOLD, 2, 5);
  }

  function dashboard() {
    text("ENGINE BAY", 24, 100, GOLD, 30, true);
    text("LIGHT CONTROL / 01", 24, 144, MUTED, 13);
    ctx.fillStyle = "rgb(70,65,55)";
    ctx.fillRect(24, 181, ui.area.x - 48 + 1, 1);
    var sel = CONTROLS[ui.selected];
    text(sel[0].toUpperCase(), 24, 208, CYAN, 16, true);
    text(ui.value(ui.selected), 24, 242, GOLD, 16, true);
    text(sel[1], 24, 275, MUTED, 13);
    text("SIMULATION", 24, 332, MUTED, 16, true);
    text(host.led_count + " pixels  /  engine_bay", 24, 366, MUTED, 13);
    text("Master level  " + Math.round(host.master_brightness / 255 * 100) + "%", 24, 396, GOLD, 16, true);
    text("Hardware applies its power limits.", 24, 429, MUTED, 13);
    if (!host.output_enabled) text("Mains off. Set thrust, then enable.", 24, 462, GOLD, 13);
    else if (!host.layer.enabled || host.layer.opacity === 0) text("Layer muted. Turn up the opacity dial.", 24, 462, GOLD, 13);
    text("Tab selects. Arrows adjust.", 24, 496, MUTED, 13);
    text("Enter activates a switch or socket.", 24, 518, MUTED, 13);
    var x = ui.rail.x;
    [["POWER AND MOTION", 112], ["NEAR PIGMENT", 288], ["FAR PIGMENT", 364], ["STRIP ZONES", 464]].forEach(function (l) { text(l[0], x, l[1], MUTED, 13); });
    for (var key in ui.quick) {
      var rect = ui.quick[key], value = ui.value(key);
      var active = ["On", "Running", "Dim", "Rainbow", "Reverse", "Selected"].indexOf(value) >= 0;
      var pig = /^(near|far)\d$/.test(key), color = active ? [44, 64, 61] : [31, 34, 39];
      if (pig) {
        var row = key.indexOf("near") === 0 ? "near" : "far";
        color = (row === "near" ? M.NEAR : M.FAR)[parseInt(key.slice(row.length), 10)];
      }
      box(rect, color, 5);
      var sel2 = key === ui.selected;
      edge(rect, sel2 ? GOLD : active ? CYAN : [66, 67, 65], active || sel2 ? 2 : 1, 5);
      var caption;
      if (pig) {
        if (active) {
          var c = [rect.x + Math.floor(rect.w / 2), rect.y + Math.floor(rect.h / 2)];
          ctx.fillStyle = "rgb(15,22,25)"; ctx.beginPath(); ctx.arc(c[0], c[1], 6, 0, 2 * Math.PI); ctx.fill();
          ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(c[0], c[1], 3, 0, 2 * Math.PI); ctx.fill();
        }
        caption = "";
      } else if (/^z\d\d$/.test(key)) caption = value !== "Empty" ? String(parseInt(key.slice(1), 10) + 1) : "·";
      else caption = (key === "trim" ? "Direction" : CONTROLS[key][0]) + ": " + value;
      if (caption) centered(caption, rect, active ? [255, 255, 255] : MUTED, 13);
    }
    text("COMPUTED STRIP", x, 666, MUTED, 13);
    var frame = host.frame, n = host.led_count, cw = Math.floor(ui.rail.w / 48);
    for (var i = 0; i < 48; i++) {
      var col = frame && n && host.output_enabled ? frameColor(frame, i, n) : [0, 0, 0];
      ctx.fillStyle = rgb(col);
      ctx.fillRect(x + Math.floor(i * ui.rail.w / 48), 688, Math.max(1, cw - 1), 12);
    }
  }

  function drawSetup() {
    ctx.fillStyle = "rgba(0,0,0,0.745)";
    ctx.fillRect(0, 0, W, H);
    var r = setup.rect, x = r.x, y = r.y;
    box(r, [20, 21, 25], 8);
    edge(r, [70, 65, 55], 2, 8);
    text("LED SETUP", x + 40, y + 26, GOLD, 30, true);
    text("This strip only. The other program keeps its own settings.", x + 40, y + 70, MUTED, 13);
    var shown = { count: String(setup.led_count), psu: setup.psu_ma + " mA", order: setup.color_order };
    var held = Object.keys(setup.down).map(function (k) { return setup.down[k]; });
    [["count", "LED COUNT"], ["psu", "SUPPLY"], ["order", "COLOR ORDER"]].forEach(function (row, i) {
      var top = y + 104 + i * 110;
      text(row[1], x + 40, top, MUTED, 13);
      text(shown[row[0]], x + 40, top + 20, GOLD, 30, true);
    });
    setup.keys.forEach(function (k, i) {
      var isHeld = held.indexOf(i) >= 0;
      if (k[0] === "save" || k[0] === "cancel") {
        box(k[2], isHeld ? [78, 70, 58] : k[0] === "save" ? [44, 64, 61] : [44, 40, 35], 6);
        if (k[0] === "save") edge(k[2], CYAN, 2, 6);
        centered(k[0].toUpperCase(), k[2], [242, 217, 175], 16, true);
        return;
      }
      var chosen = k[0] === "order" && k[1] === setup.color_order;
      box(k[2], isHeld ? [78, 70, 58] : chosen ? [44, 64, 61] : [44, 40, 35], 5);
      if (chosen) edge(k[2], CYAN, 2, 5);
      centered(k[0] === "order" ? k[1] : (k[1] > 0 ? "+" : "") + k[1], k[2], [242, 217, 175], 16, true);
    });
    text("Saving restarts the strip with these values.", x + 300, r.y + r.h - 74, MUTED, 13);
  }

  // ---- the simulated strip (what the governor lets through to the LEDs) ----
  function drawStrip() {
    var n = host.led_count, f = host.strip, w = sv.width, h = sv.height;
    sctx.globalCompositeOperation = "source-over";
    sctx.filter = "none";
    sctx.fillStyle = "#07080b";
    sctx.fillRect(0, 0, w, h);
    var x0 = 24, x1 = w - 24, y = 58, pitch = (x1 - x0) / n, dot = Math.max(1, Math.min(6, pitch * 0.8));
    sctx.fillStyle = "#15171d";
    sctx.fillRect(x0 - 6, y - 10, x1 - x0 + 12, 20);
    var lit = host.output_enabled;
    for (var i = 0; i < n; i++) {
      var r = lit ? f[i * 3] : 0, g = lit ? f[i * 3 + 1] : 0, b = lit ? f[i * 3 + 2] : 0;
      sctx.fillStyle = "rgb(" + r + "," + g + "," + b + ")";
      sctx.fillRect(x0 + i * pitch, y - 4, Math.max(1, pitch - 0.4), 8);
    }
    // A soft bloom from the same pixels.
    try {
      sctx.filter = "blur(7px)";
      sctx.globalCompositeOperation = "lighter";
      sctx.globalAlpha = 0.9;
      sctx.drawImage(sv, 0, y - 12, w, 24, 0, y - 12, w, 24);
    } catch (e) { /* no canvas filter: the plain dots stay */ }
    sctx.filter = "none";
    sctx.globalAlpha = 1;
    sctx.globalCompositeOperation = "source-over";
    sctx.font = "400 18px " + FONT;
    sctx.textAlign = "left";
    sctx.textBaseline = "alphabetic";
    sctx.fillStyle = "rgb(148,155,159)";
    var pw = host.power, amps = (pw.ma / 1000).toFixed(2);
    sctx.fillText("SIMULATED STRIP  " + n + " LEDs  " + host.settings.color_order + "  " + (lit ? "est. " + amps + " A of " + (host.settings.psu_ma / 1000).toFixed(1) + " A supply" : "mains off: black"), 24, 28);
    sctx.textAlign = "right";
    sctx.fillStyle = pw.scale < 1 ? "rgb(229,198,139)" : "rgb(148,155,159)";
    sctx.fillText(pw.scale < 1 ? "power governor scaling to " + Math.round(pw.scale * 100) + "%" : "within power budget", w - 24, 28);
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
    render();
    drawStrip();
  }
  function startLoop() { if (!raf) { prev = null; raf = requestAnimationFrame(frame); } }
  function stopLoop() { if (raf) cancelAnimationFrame(raf); raf = 0; }
  document.addEventListener("visibilitychange", function () { if (document.hidden) stopLoop(); else startLoop(); });

  // ---- input ----
  var wrapEl = document.getElementById("stage"), scale = 1;
  function toStage(e) {
    var r = cv.getBoundingClientRect();
    return [Math.min(W - 1, Math.max(0, Math.floor((e.clientX - r.left) * W / r.width))),
      Math.min(H - 1, Math.max(0, Math.floor((e.clientY - r.top) * H / r.height)))];
  }
  function route(type, id, pos) {
    var sw = ui.switchRect;
    if (type === "down" && sw.contains(pos)) { switchDown[id] = true; return; }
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
      else if (e.key === "Escape") { host.modal = null; e.preventDefault(); }
      return;
    }
    if (e.key === "Tab" || /^Arrow/.test(e.key) || e.key === " " || e.key === "Enter") {
      ui.key(e.key, e.shiftKey);
      e.preventDefault();
    }
  });
  cv.addEventListener("contextmenu", function (e) { e.preventDefault(); });

  // ---- fit the 1920 x (720 + strip) surface to the window ----
  function fit() {
    var avail = Math.max(120, window.innerHeight - 64);
    scale = Math.min(window.innerWidth / W, avail / (H + STRIP_H));
    var inner = document.getElementById("surface");
    inner.style.transform = "scale(" + scale + ")";
    wrapEl.style.width = Math.floor(W * scale) + "px";
    wrapEl.style.height = Math.floor((H + STRIP_H) * scale) + "px";
  }
  window.addEventListener("resize", fit);
  fit();
  window.EB_APP = { host: host, ui: ui, setup: setup };
  startLoop();
})();
