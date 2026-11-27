/* Port shell: fixed-size console screen scaled to the window, pointer routing in screen pixels,
   embedded fonts, a paused-when-hidden frame loop and the simulated LED strip under the screen. */
'use strict';
(function () {
function loadFonts() {
  const all = [];
  const fonts = window.PORT_FONTS || {};
  for (const name of Object.keys(fonts)) {
    try {
      const bin = atob(fonts[name]);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const ff = new FontFace(name, bytes.buffer);
      all.push(ff.load().then(f => document.fonts.add(f)).catch(() => {}));
    } catch (e) { /* fall back to the system font */ }
  }
  return Promise.all(all);
}

function start(opts) {
  const W = opts.width, H = opts.height, SH = opts.stripHeight || 96;
  const stage = document.getElementById('stage');
  const screen = document.getElementById('screen');
  const strip = document.getElementById('strip');
  screen.width = W; screen.height = H;
  strip.width = W; strip.height = SH;
  stage.style.width = W + 'px'; stage.style.height = (H + SH) + 'px';
  const bar = document.getElementById('portbar');
  function fit() {
    const top = bar ? bar.offsetHeight : 0;
    const aw = document.documentElement.clientWidth, ah = window.innerHeight - top - 8;
    let s = Math.min(aw / W, ah / (H + SH));
    if (aw / W < 0.6) s = aw / W;                 // a phone: fit the width, scroll down if needed
    s = Math.max(0.05, s);
    stage.style.transform = 'scale(' + s + ')';
    stage.style.left = Math.max(0, (aw - W * s) / 2) + 'px';
    stage.style.top = top + 'px';
    document.getElementById('spacer').style.height = (top + (H + SH) * s + 8) + 'px';
  }
  window.addEventListener('resize', fit);
  fit();

  const toLocal = e => {
    const r = screen.getBoundingClientRect();
    return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height];
  };
  const live = new Set();
  screen.addEventListener('pointerdown', e => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.preventDefault();
    try { screen.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ }
    live.add(e.pointerId);
    const [x, y] = toLocal(e);
    opts.onPointer('down', e.pointerId, x, y);
  });
  screen.addEventListener('pointermove', e => {
    if (!live.has(e.pointerId)) { if (opts.onHover) { const [x, y] = toLocal(e); opts.onHover(x, y); } return; }
    e.preventDefault();
    const [x, y] = toLocal(e);
    opts.onPointer('move', e.pointerId, x, y);
  });
  const up = kind => e => {
    if (!live.has(e.pointerId)) return;
    live.delete(e.pointerId);
    const [x, y] = toLocal(e);
    opts.onPointer(kind, e.pointerId, x, y);
  };
  screen.addEventListener('pointerup', up('up'));
  screen.addEventListener('pointercancel', up('cancel'));
  screen.addEventListener('contextmenu', e => e.preventDefault());

  const ctx = screen.getContext('2d');
  const sctx = strip.getContext('2d');
  let prev = null, running = true, raf = 0;
  function frame(now) {
    raf = 0;
    if (!running) return;
    const t = now / 1000;
    const dt = prev == null ? 1 / 60 : Math.min(0.1, t - prev);
    prev = t;
    opts.onFrame(ctx, dt, t);
    const leds = opts.leds && opts.leds();
    if (leds) drawStrip(sctx, W, SH, leds);
    raf = requestAnimationFrame(frame);
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { running = false; if (raf) cancelAnimationFrame(raf); raf = 0; }
    else if (!running) { running = true; prev = null; raf = requestAnimationFrame(frame); }
  });
  raf = requestAnimationFrame(frame);
  return { ctx, W, H };
}

const glowCanvas = document.createElement('canvas');
/* leds: { rgb: Float32Array n*3 (0..1, already scaled by brightness), n, label } */
function drawStrip(ctx, W, SH, leds) {
  const n = leds.n, rgb = leds.rgb;
  ctx.fillStyle = '#030405';
  ctx.fillRect(0, 0, W, SH);
  ctx.fillStyle = '#7d8799';
  ctx.font = '600 20px "DMMono-Regular", "DMMono-Medium", monospace';
  ctx.textBaseline = 'top';
  ctx.fillText(leds.label || ('SIMULATED LED STRIP · ' + n + ' LEDS'), 16, 8);
  if (!n) return;
  if (glowCanvas.width !== n) { glowCanvas.width = n; glowCanvas.height = 1; }
  const g = glowCanvas.getContext('2d');
  const img = g.createImageData(n, 1);
  for (let i = 0; i < n; i++) {
    for (let c = 0; c < 3; c++) {
      const v = Math.max(0, Math.min(1, rgb[3 * i + c]));
      img.data[4 * i + c] = Math.round(255 * Math.pow(v, 0.7));
    }
    img.data[4 * i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const x0 = 16, w = W - 32, y = 40, h = 30;
  ctx.fillStyle = '#0b0d12';
  ctx.fillRect(x0 - 4, y - 4, w + 8, h + 8);
  ctx.imageSmoothingEnabled = false;
  ctx.save();
  try { ctx.filter = 'blur(6px)'; } catch (_) { /* no filter support */ }
  ctx.globalAlpha = 0.9;
  ctx.drawImage(glowCanvas, 0, 0, n, 1, x0, y - 6, w, h + 12);
  ctx.restore();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(glowCanvas, 0, 0, n, 1, x0, y + 8, w, h - 16);
  if (w / n >= 3) {                                // LED gaps when each LED is wide enough
    ctx.fillStyle = 'rgba(3,4,5,0.55)';
    for (let i = 1; i < n; i++) ctx.fillRect(Math.round(x0 + i * w / n) - 0.5, y + 8, 1, h - 16);
  }
}

window.PortShell = { loadFonts, start, drawStrip };
})();
