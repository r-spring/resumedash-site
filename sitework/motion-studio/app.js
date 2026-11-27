/* ---- salt.js ---- */
/* Salt Constellation: decorative typography experiment, driven by the studio clock. */
(() => {
  'use strict';
  window.BoldEffects ||= {};
  window.BoldEffects.salt = ({ doc, win, reduced, onFrame }) => {
    if (reduced) return () => {};
    const glyphs = [...doc.querySelectorAll('.salt, .ampersand, .row-bottom')];
    if (glyphs.length !== 3) return () => {};

    const canvas = doc.createElement('canvas');
    canvas.className = 'salt-constellation-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:4;';
    const paint = canvas.getContext('2d');
    if (!paint) return () => {};
    const mask = doc.createElement('canvas');
    const ink = mask.getContext('2d', { willReadFrequently: true });
    const material = doc.createElement('canvas');
    const crystal = material.getContext('2d');
    const surface = doc.createElement('canvas');
    const film = surface.getContext('2d');
    if (!ink || !crystal || !film) return () => {};

    const style = doc.createElement('style');
    style.textContent = `
      body.salt-constellation-ready :is(.salt,.ampersand,.row-bottom) {
        color: transparent !important; -webkit-text-fill-color: transparent !important;
        background: none !important; text-shadow: none !important;
      }
      body.salt-constellation-ready .accent-line {
        background: linear-gradient(90deg,#e7fcff,#67caff,transparent) !important;
        box-shadow: 0 0 18px #87daff75;
      }
    `;
    const halo = doc.createElement('div');
    halo.setAttribute('aria-hidden', 'true');
    halo.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:2;background:radial-gradient(ellipse at 50% 35%,#4fa2e029,transparent 59%);';
    doc.head.append(style);
    doc.body.append(halo, canvas);

    let w = 0, h = 0, dpr = 1, cx = 0, cy = 0, cloud = [], stars = [];
    let bx = 0, by = 0, bw = 0, bh = 0, buckets = [], scars = [], disturbance = 0;
    let start = null, lastTime = 0, destroyed = false, ready = false, dirty = true;
    let seed = 9317;
    const random = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    const cursor = { x: -10000, y: -10000, down: false, until: -1 };
    const colors = ['#c8efff', '#78bfe9', '#f4fcff', '#468ec7'];
    const clamp = (value, a, b) => Math.max(a, Math.min(b, value));

    function setup() {
      dirty = false;
      w = win.innerWidth;
      h = win.innerHeight;
      // Supersample even standard-density displays; retina devices retain their pixels.
      dpr = Math.min(Math.max(win.devicePixelRatio || 1, 1.5), 3);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);

      // A zero-size baseline marker reproduces the actual browser line boxes.
      // Pixel sampling is generated typography, never measurement of a source photograph.
      let minX = w, minY = h, maxX = 0, maxY = 0;
      const records = [];
      for (const node of glyphs) {
        const computed = win.getComputedStyle(node);
        const bounds = node.getBoundingClientRect();
        const baseline = doc.createElement('i');
        baseline.style.cssText = 'display:inline-block;width:0;height:0;padding:0;margin:0;border:0;vertical-align:baseline;';
        node.append(baseline);
        const baselineY = baseline.getBoundingClientRect().top;
        baseline.remove();
        records.push({
          text: node.textContent.trim(), x: bounds.left, baselineY,
          font: `${computed.fontStyle} ${computed.fontWeight} ${computed.fontSize} ${computed.fontFamily}`,
          spacing: computed.letterSpacing,
        });
        minX = Math.min(minX, bounds.left);
        minY = Math.min(minY, bounds.top);
        maxX = Math.max(maxX, bounds.right);
        maxY = Math.max(maxY, bounds.bottom);
      }
      cx = (minX + maxX) / 2;
      cy = (minY + maxY) / 2;
      halo.style.background = `radial-gradient(ellipse at ${cx}px ${cy}px,#4fa2e02b,transparent 64%)`;
      // Crop the high-density material buffers to the logo, not the whole viewport.
      bx = Math.floor(minX - 30);
      by = Math.floor(minY - 30);
      bw = Math.ceil(maxX - bx + 35);
      bh = Math.ceil(maxY - by + 30);
      for (const buffer of [mask, material, surface]) {
        buffer.width = Math.ceil(bw * dpr);
        buffer.height = Math.ceil(bh * dpr);
      }
      ink.setTransform(dpr, 0, 0, dpr, -bx * dpr, -by * dpr);
      ink.fillStyle = '#fff';
      ink.textAlign = 'left';
      ink.textBaseline = 'alphabetic';
      for (const record of records) {
        ink.font = record.font;
        if ('letterSpacing' in ink) ink.letterSpacing = record.spacing;
        ink.fillText(record.text, record.x, record.baselineY);
      }
      const pixels = ink.getImageData(0, 0, mask.width, mask.height).data;
      const candidates = [];
      const mobile = w < 600;
      const spacing = mobile ? 0.62 : 0.85;
      for (let y = 0; y < bh; y += spacing) {
        for (let x = 0; x < bw; x += spacing) {
          const px = clamp(x + (random() - 0.5) * spacing, 0, bw - 1);
          const py = clamp(y + (random() - 0.5) * spacing, 0, bh - 1);
          const pixel = (Math.floor(py * dpr) * mask.width + Math.floor(px * dpr)) * 4;
          if (pixels[pixel + 3] > 125) candidates.push({ x: px + bx, y: py + by });
        }
      }
      if (!candidates.length) {
        doc.body.classList.remove('salt-constellation-ready');
        ready = false;
        cloud = [];
        return;
      }
      // An evenly distributed shuffle avoids row bands when applying the particle cap.
      for (let i = candidates.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
      }
      const cap = mobile ? 3500 : 11000;
      const count = Math.min(cap, candidates.length);
      const grainRadius = clamp(spacing * Math.sqrt(candidates.length / count) * 0.35, 0.18, 0.7);
      const settled = ready;
      cloud = candidates.slice(0, count).map((target, index) => {
        const angle = random() * Math.PI * 2;
        const radius = Math.max(w, h) * (0.24 + random() * 0.55);
        return {
          hx: target.x, hy: target.y,
          x: settled ? target.x : cx + Math.cos(angle) * radius,
          y: settled ? target.y : cy + Math.sin(angle) * radius * 0.65,
          vx: settled ? 0 : -Math.sin(angle) * 150,
          vy: settled ? 0 : Math.cos(angle) * 150,
          phase: random() * Math.PI * 2,
          size: grainRadius * (0.56 + random() * 0.82),
          color: index % 13 === 0 ? 3 : index % 7 === 0 ? 2 : index % 3 === 0 ? 1 : 0,
          sparkle: index % 223 === 0,
          trail: index % 9 === 0,
        };
      });
      buckets = colors.map((_, index) => cloud.filter(particle => particle.color === index));
      scars = [];

      // Continuous, antialiased serif edges underneath a fine salt-crystal surface.
      // This dense body is erased locally during breakup; it is never a permanent ghost logo.
      crystal.setTransform(1, 0, 0, 1, 0, 0);
      crystal.drawImage(mask, 0, 0);
      crystal.globalCompositeOperation = 'source-in';
      crystal.setTransform(dpr, 0, 0, dpr, 0, 0);
      const glaze = crystal.createLinearGradient(0, 0, bw * 0.55, bh);
      glaze.addColorStop(0, '#88c8ea');
      glaze.addColorStop(0.3, '#5ca4d3');
      glaze.addColorStop(0.52, '#baeafa');
      glaze.addColorStop(0.7, '#70b7df');
      glaze.addColorStop(1, '#468bc1');
      crystal.fillStyle = glaze;
      crystal.fillRect(0, 0, bw, bh);
      crystal.globalCompositeOperation = 'source-atop';
      for (let i = 0; i < count; i++) {
        const grain = cloud[i];
        const gx = grain.hx - bx, gy = grain.hy - by;
        crystal.globalAlpha = i % 5 === 0 ? 0.22 : 0.09;
        crystal.fillStyle = i % 4 === 0 ? '#244f89' : '#f3fcff';
        const facet = grain.size * (1.4 + random());
        crystal.beginPath();
        crystal.moveTo(gx - facet, gy);
        crystal.lineTo(gx - facet * 0.25, gy - facet * 0.72);
        crystal.lineTo(gx + facet, gy - facet * 0.13);
        crystal.lineTo(gx + facet * 0.35, gy + facet * 0.82);
        crystal.closePath();
        crystal.fill();
      }
      crystal.globalAlpha = 1;
      crystal.globalCompositeOperation = 'source-over';
      stars = Array.from({ length: mobile ? 24 : 48 }, () => ({
        x: random() * w, y: random() * h, speed: 3 + random() * 9,
        phase: random() * Math.PI * 2, size: 0.5 + random() * 1.1,
      }));
      doc.body.classList.add('salt-constellation-ready');
      ready = true;
      canvas.dataset.particles = String(count);
      canvas.dataset.renderScale = String(dpr);
      canvas.dataset.material = 'retina-crystalline-surface-and-round-micrograins';
    }

    const resize = () => { dirty = true; };
    const move = event => {
      cursor.x = event.clientX;
      cursor.y = event.clientY;
      cursor.until = lastTime + (event.pointerType === 'touch' ? 1.3 : 30);
    };
    const down = event => {
      if (event.target.closest('input,button,a,form')) return;
      move(event);
      cursor.down = true;
    };
    const up = () => { cursor.down = false; };
    const leave = () => { cursor.until = -1; cursor.down = false; };
    win.addEventListener('resize', resize);
    win.addEventListener('scroll', resize, { passive: true });
    doc.addEventListener('pointermove', move, { passive: true });
    doc.addEventListener('pointerdown', down, { passive: true });
    doc.addEventListener('pointerup', up, { passive: true });
    doc.addEventListener('pointercancel', leave, { passive: true });
    doc.documentElement.addEventListener('pointerleave', leave, { passive: true });

    const unsubscribe = onFrame(({ time, dt, paused }) => {
      if (destroyed) return;
      if (start === null) start = time;
      const t = time - start;
      lastTime = t;
      if (dirty) setup();
      if (!ready) return;
      const step = paused ? 0 : Math.min(dt, 0.035);
      paint.setTransform(dpr, 0, 0, dpr, 0, 0);
      paint.clearRect(0, 0, w, h);
      paint.globalCompositeOperation = 'source-over';

      for (const star of stars) {
        const x = star.x + Math.sin(t * 0.17 + star.phase) * 28;
        const y = ((star.y - t * star.speed) % h + h) % h;
        paint.globalAlpha = 0.09 + (Math.sin(t * 1.1 + star.phase) + 1) * 0.09;
        paint.fillStyle = '#c3edff';
        paint.beginPath();
        paint.arc(x, y, star.size * 0.45, 0, Math.PI * 2);
        paint.fill();
      }

      const cycle = ((t - 7) % 12 + 12) % 12;
      const current = t > 7 && cycle < 2.8 ? Math.sin(cycle / 2.8 * Math.PI) ** 2 : 0;
      const radius = w < 600 ? 92 : 155;
      const activePointer = cursor.until > t;
      const appearance = clamp(t / 0.65, 0, 1);
      const damping = Math.exp(-7.2 * step);
      disturbance = Math.max(current, disturbance * Math.exp(-3.4 * step));

      // Brief, overlapping dissolution marks follow the pointer and fade as grains return.
      if (step > 0) {
        scars = scars.filter(scar => (scar.life -= step) > 0);
        if (activePointer) {
          const nearby = scars.find(scar => Math.hypot(scar.x - cursor.x, scar.y - cursor.y) < radius * 0.2);
          if (nearby) nearby.life = 1.05;
          else {
            scars.push({ x: cursor.x, y: cursor.y, life: 1.05 });
            if (scars.length > 12) scars.shift();
          }
        }
      }
      film.setTransform(dpr, 0, 0, dpr, 0, 0);
      film.clearRect(0, 0, bw, bh);
      film.globalCompositeOperation = 'source-over';
      film.drawImage(material, 0, 0, material.width, material.height, 0, 0, bw, bh);
      film.globalCompositeOperation = 'destination-out';
      for (const scar of scars) {
        const sx = scar.x - bx, sy = scar.y - by;
        if (sx < -radius || sx > bw + radius || sy < -radius || sy > bh + radius) continue;
        const strength = clamp(scar.life / 0.85, 0, 1);
        const dissolve = film.createRadialGradient(sx, sy, 0, sx, sy, radius);
        dissolve.addColorStop(0, `rgba(0,0,0,${strength})`);
        dissolve.addColorStop(0.3, `rgba(0,0,0,${strength})`);
        dissolve.addColorStop(0.72, `rgba(0,0,0,${strength * 0.65})`);
        dissolve.addColorStop(1, 'rgba(0,0,0,0)');
        film.fillStyle = dissolve;
        film.fillRect(sx - radius, sy - radius, radius * 2, radius * 2);
      }
      film.globalCompositeOperation = 'source-over';
      const gathering = clamp((t - 1.5) / 1.7, 0, 1);
      paint.globalAlpha = gathering * gathering * (3 - gathering * 2) * (1 - disturbance) ** 2;
      paint.drawImage(surface, 0, 0, surface.width, surface.height, bx, by, bw, bh);

      // All motion is computed in CSS pixels. Round paths are rasterized at device scale.
      for (const particle of cloud) {
        const localWave = particle.hy * 0.022 + particle.hx * 0.01;
        const targetX = particle.hx + (current > 0 ? Math.sin(localWave + t * 2.6) * current * 63 : 0);
        const targetY = particle.hy + (current > 0 ? Math.cos(localWave + t * 2.6) * current * 28 : 0);
        particle.vx += (targetX - particle.x) * 27 * step;
        particle.vy += (targetY - particle.y) * 27 * step;
        if (activePointer) {
          const dx = particle.x - cursor.x;
          const dy = particle.y - cursor.y;
          const distance = Math.hypot(dx, dy);
          if (distance < radius) {
            const force = (1 - distance / radius) ** 2 * (cursor.down ? 2600 : 1550);
            const inverseDistance = 1 / Math.max(distance, 4);
            particle.vx += (dx * 0.95 - dy * 1.4) * inverseDistance * force * step;
            particle.vy += (dy * 0.95 + dx * 1.4) * inverseDistance * force * step;
          }
        }
        particle.vx *= damping;
        particle.vy *= damping;
        particle.x += particle.vx * step;
        particle.y += particle.vy * step;
      }

      // Four batched fills avoid a canvas draw call and a state change per micrograin.
      for (let color = 0; color < buckets.length; color++) {
        paint.globalAlpha = appearance * (color === 2 ? 0.86 : 0.62);
        paint.fillStyle = colors[color];
        paint.beginPath();
        for (const particle of buckets[color]) {
          paint.moveTo(particle.x + particle.size, particle.y);
          paint.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
        }
        paint.fill();
      }

      paint.globalAlpha = appearance * 0.15;
      paint.strokeStyle = '#b6e9ff';
      paint.lineWidth = 0.45;
      paint.beginPath();
      for (const particle of cloud) {
        if (particle.trail && particle.vx * particle.vx + particle.vy * particle.vy > 6400) {
          paint.moveTo(particle.x, particle.y);
          paint.lineTo(particle.x - particle.vx * 0.032, particle.y - particle.vy * 0.032);
        }
      }
      paint.stroke();
      for (const particle of cloud) {
        if (particle.sparkle) {
          const glint = Math.max(0, Math.sin(t * 1.6 + particle.phase)) ** 16;
          if (glint > 0.07) {
            const arm = 1 + glint * 4.5;
            paint.globalAlpha = glint * appearance * 0.7;
            paint.strokeStyle = '#f5fdff';
            paint.lineWidth = 0.45;
            paint.beginPath();
            paint.moveTo(particle.x - arm, particle.y);
            paint.lineTo(particle.x + arm, particle.y);
            paint.moveTo(particle.x, particle.y - arm);
            paint.lineTo(particle.x, particle.y + arm);
            paint.stroke();
          }
        }
      }
      paint.globalAlpha = 1;
    });

    return () => {
      destroyed = true;
      unsubscribe?.();
      win.removeEventListener('resize', resize);
      win.removeEventListener('scroll', resize);
      doc.removeEventListener('pointermove', move);
      doc.removeEventListener('pointerdown', down);
      doc.removeEventListener('pointerup', up);
      doc.removeEventListener('pointercancel', leave);
      doc.documentElement.removeEventListener('pointerleave', leave);
      doc.body.classList.remove('salt-constellation-ready');
      canvas.remove();
      halo.remove();
      style.remove();
      cloud = [];
      stars = [];
      buckets = [];
      scars = [];
      for (const buffer of [canvas, mask, material, surface]) {
        buffer.width = 0;
        buffer.height = 0;
      }
    };
  };
})();

;
/* ---- glass.js ---- */
/* Steam Glass. Numeric values are proposed visual settings, except source-pinned brand colours. */
window.BoldEffects ||= {};
window.BoldEffects.glass = function steamGlass(ctx) {
  const { doc, win, reduced, onFrame } = ctx;
  const style = doc.createElement('style');
  style.textContent = `
    /* CANON: SiteDev/Site/index.html:L24 */
    body { background: #2B4E8A !important; }
    .atmosphere { opacity: .16 !important; }
    .salt, .ampersand, .row-bottom {
      /* CANON: SiteDev/Site/index.html:L25; reveal the actual original logo colour. */
      color: #2E6DB4 !important;
      background: none !important;
      -webkit-text-fill-color: #2E6DB4 !important;
      text-shadow: none !important;
    }
    /* CANON: SiteDev/Site/index.html:L25 */
    .accent-line { background: #2E6DB4 !important; }
    .signup-section { position: relative; }
    .sg-glow, .sg-glass { pointer-events: none; position: fixed; inset: 0; }
    .sg-glow {
      z-index: 0;
      background: radial-gradient(ellipse at 64% 24%, #93c4e010, transparent 52%),
        radial-gradient(ellipse at 5% 70%, #7fcbe818, transparent 65%);
    }
    .sg-glass { z-index: 100; width: 100%; height: 100%; }
  `;
  doc.head.append(style);
  const glow = doc.createElement('div');
  glow.className = 'sg-glow';
  glow.setAttribute('aria-hidden', 'true');
  doc.body.prepend(glow);
  const canvas = doc.createElement('canvas');
  canvas.className = 'sg-glass';
  canvas.setAttribute('aria-hidden', 'true');
  if (reduced) canvas.style.opacity = '.22';
  doc.body.append(canvas);
  const g = canvas.getContext('2d');
  const mask = doc.createElement('canvas');
  const m = mask.getContext('2d');
  const grain = doc.createElement('canvas');
  grain.width = grain.height = 192;
  const ng = grain.getContext('2d');
  const noise = ng.createImageData(192, 192);
  let seed = 8361;
  const rand = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  for (let i = 0; i < noise.data.length; i += 4) {
    noise.data[i] = noise.data[i + 1] = noise.data[i + 2] = rand() > .5 ? 255 : 17;
    noise.data[i + 3] = rand() * 24;
  }
  ng.putImageData(noise, 0, 0);
  const droplets = Array.from({ length: 130 }, () => ({
    x: rand(), y: rand(), r: .9 + Math.pow(rand(), 4) * 6,
    speed: .001 + rand() * .0018, tail: rand() > .8, phase: rand() * 10
  }));
  const vapors = Array.from({ length: 24 }, () => ({
    x: rand(), y: rand(), radius: .11 + rand() * .25,
    speed: .018 + rand() * .022, phase: rand() * Math.PI * 2,
    density: .09 + rand() * .08
  }));
  let w = 0, h = 0, scale = 1, logo = null, cutoff = 0;
  let currentTime = 0, paused = false, disposed = false, previousPointer = null;
  let lastWipeTime = -Infinity;
  let introPrevious = null, introDone = false;
  let lastRendered = -1;

  function resize() {
    // Resizing a canvas clears it. Carry the existing clear tracks across first,
    // including while paused, so changing the viewport cannot refog the window.
    const retainedMask = doc.createElement('canvas');
    if (w && h) {
      retainedMask.width = mask.width;
      retainedMask.height = mask.height;
      retainedMask.getContext('2d').drawImage(mask, 0, 0);
    }
    w = win.innerWidth;
    h = win.innerHeight;
    // Internal backing resolution stays moderate on high-DPI phones.
    scale = Math.min(win.devicePixelRatio || 1, 1.25);
    canvas.width = mask.width = Math.ceil(w * scale);
    canvas.height = mask.height = Math.ceil(h * scale);
    g.setTransform(scale, 0, 0, scale, 0, 0);
    m.setTransform(scale, 0, 0, scale, 0, 0);
    if (retainedMask.width && retainedMask.height) {
      m.drawImage(retainedMask, 0, 0, w, h);
    }
    const top = doc.querySelector('.row-top')?.getBoundingClientRect();
    const bottom = doc.querySelector('.row-bottom')?.getBoundingClientRect();
    const copy = doc.querySelector('.coming-soon')?.getBoundingClientRect();
    logo = {
      left: Math.min(top?.left ?? w * .22, bottom?.left ?? w * .22),
      right: Math.max(top?.right ?? w * .78, bottom?.right ?? w * .78),
      top: top?.top ?? h * .2,
      bottom: bottom?.bottom ?? h * .6
    };
    cutoff = Math.min(h, copy?.top ?? h * .75);
    previousPointer = null;
    introPrevious = null;
    lastRendered = -1;
  }

  function wipePoint(x, y, radius, alpha = 1) {
    const gradient = m.createRadialGradient(x, y, radius * .42, x, y, radius);
    gradient.addColorStop(0, `rgba(255,255,255,${alpha})`);
    gradient.addColorStop(.26, `rgba(255,255,255,${alpha})`);
    gradient.addColorStop(.60, `rgba(255,255,255,${alpha * .93})`);
    gradient.addColorStop(.84, `rgba(255,255,255,${alpha * .44})`);
    gradient.addColorStop(1, 'rgba(255,255,255,0)');
    m.fillStyle = gradient;
    m.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }

  function wipe(from, to, radius) {
    lastWipeTime = currentTime;
    const start = from || to;
    const distance = Math.hypot(to.x - start.x, to.y - start.y);
    const steps = Math.max(1, Math.ceil(distance / (radius * .22)));
    for (let i = 1; i <= steps; i++) {
      wipePoint(start.x + (to.x - start.x) * i / steps,
        start.y + (to.y - start.y) * i / steps, radius, 1);
    }
  }

  function pointer(event) {
    if (reduced || paused || disposed) return;
    if (event.pointerType === 'touch' && event.type === 'pointermove' && !event.buttons) return;
    const point = { x: event.clientX, y: event.clientY };
    if (point.y > cutoff + 20) { previousPointer = null; return; }
    wipe(previousPointer, point, Math.max(48, Math.min(90, w * .095)));
    previousPointer = point;
  }
  function resetPointer() { previousPointer = null; }

  function draw(time, dt) {
    if (!g || !m || disposed) return;
    g.clearRect(0, 0, w, h);
    // Translucent cool frost desaturates the original blue beneath it. Wiping
    // removes this coating completely in the track's centre; no recoloured logo.
    const veil = g.createLinearGradient(0, 0, w, h * .72);
    veil.addColorStop(0, 'rgba(167,198,218,.58)');
    veil.addColorStop(.42, 'rgba(190,211,229,.43)');
    veil.addColorStop(1, 'rgba(123,169,199,.57)');
    g.fillStyle = veil;
    g.fillRect(0, 0, w, h);
    for (const vapor of vapors) {
      const x = (vapor.x * w + Math.sin(time * vapor.speed + vapor.phase) * w * .16);
      const y = ((vapor.y - time * vapor.speed * .17 + 2) % 1) * h;
      const radius = vapor.radius * Math.max(w, h);
      const fog = g.createRadialGradient(x, y, 0, x, y, radius);
      fog.addColorStop(0, `rgba(216,235,246,${vapor.density})`);
      fog.addColorStop(1, 'rgba(220,250,255,0)');
      g.fillStyle = fog;
      g.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    }
    g.fillStyle = g.createPattern(grain, 'repeat');
    g.fillRect(0, 0, w, h);
    // Tiny specular beads, plus occasional long gravity streaks.
    for (const droplet of droplets) {
      const x = droplet.x * w;
      const y = ((droplet.y + time * droplet.speed * (droplet.tail ? 1 : .12)) % 1) * h;
      const r = droplet.r;
      if (droplet.tail) {
        const tail = g.createLinearGradient(x, y - r * 12, x, y);
        tail.addColorStop(0, 'rgba(235,253,255,0)');
        tail.addColorStop(1, 'rgba(245,255,255,.28)');
        g.strokeStyle = tail;
        g.lineWidth = Math.max(.7, r * .35);
        g.beginPath();
        g.moveTo(x + Math.sin(droplet.phase) * 2, y - r * 12);
        g.quadraticCurveTo(x - r, y - r * 5, x, y);
        g.stroke();
      }
      const bead = g.createRadialGradient(x - r * .26, y - r * .4, r * .1, x, y, r);
      bead.addColorStop(0, 'rgba(255,255,255,.70)');
      bead.addColorStop(.28, 'rgba(213,245,252,.10)');
      bead.addColorStop(.70, 'rgba(31,71,94,.16)');
      bead.addColorStop(1, 'rgba(248,255,255,.45)');
      g.fillStyle = bead;
      g.beginPath();
      g.ellipse(x, y, r * .74, r * 1.13, 0, 0, Math.PI * 2);
      g.fill();
    }
    if (reduced) {
      // Static frost around a fully clear logo: no interaction needed to read it.
      const cx = (logo.left + logo.right) / 2;
      const cy = (logo.top + logo.bottom) / 2;
      wipePoint(cx, cy, Math.max(logo.right - logo.left, logo.bottom - logo.top) * .76, 1);
    } else {
      // Briefly hold a freshly wiped track fully clear before condensation returns.
      if (time - lastWipeTime > .55) {
        m.globalCompositeOperation = 'destination-out';
        m.fillStyle = `rgba(0,0,0,${Math.min(.02, dt / 10)})`;
        m.fillRect(0, 0, w, h);
        m.globalCompositeOperation = 'source-over';
      }
      // An unmistakable broad S-shaped swipe opens the glass on arrival.
      if (!introDone && time > .5 && dt > 0 && !paused) {
        const p = Math.min(1, (time - .5) / 3.2);
        const travel = .5 - Math.cos(Math.PI * p) * .5;
        const point = {
          x: (logo.left + logo.right) / 2 - Math.cos(travel * Math.PI * 3) * (logo.right - logo.left) * .42,
          y: logo.top + (logo.bottom - logo.top) * travel
        };
        wipe(introPrevious, point, Math.max(62, Math.min(120, (logo.right - logo.left) * .24)));
        introPrevious = point;
        if (p === 1) introDone = true;
      }
    }
    g.globalCompositeOperation = 'destination-out';
    g.drawImage(mask, 0, 0, w, h);
    // Keep existing copy and signup accessible, while the glass dissolves below the logo.
    const lowerFade = g.createLinearGradient(0, Math.max(0, cutoff - 90), 0, cutoff + 5);
    lowerFade.addColorStop(0, 'rgba(0,0,0,0)');
    lowerFade.addColorStop(1, 'rgba(0,0,0,1)');
    g.fillStyle = lowerFade;
    g.fillRect(0, Math.max(0, cutoff - 90), w, h);
    g.globalCompositeOperation = 'source-over';
  }

  resize();
  draw(0, 0);
  const unsubscribe = onFrame(({ time, dt, paused: isPaused }) => {
    paused = isPaused;
    currentTime = time;
    if (reduced || isPaused) return;
    // 30 fps is enough for slow-moving moisture and keeps canvas work bounded.
    if (lastRendered >= 0 && time - lastRendered < 1 / 30) return;
    const elapsed = lastRendered < 0 ? dt : Math.min(.1, time - lastRendered);
    lastRendered = time;
    draw(time, elapsed);
  });
  const onResize = () => { resize(); draw(currentTime, 0); };
  win.addEventListener('resize', onResize);
  win.addEventListener('scroll', onResize, { passive: true });
  doc.addEventListener('pointermove', pointer, { passive: true });
  doc.addEventListener('pointerdown', pointer, { passive: true });
  doc.addEventListener('pointerup', resetPointer, { passive: true });
  doc.addEventListener('pointerleave', resetPointer, { passive: true });
  return () => {
    disposed = true;
    unsubscribe?.();
    win.removeEventListener('resize', onResize);
    win.removeEventListener('scroll', onResize);
    doc.removeEventListener('pointermove', pointer);
    doc.removeEventListener('pointerdown', pointer);
    doc.removeEventListener('pointerup', resetPointer);
    doc.removeEventListener('pointerleave', resetPointer);
    canvas.remove(); glow.remove(); style.remove();
  };
};

;
/* ---- tide.js ---- */
(() => {
  window.BoldEffects ||= {};
  window.BoldEffects.tide = ({doc,win,reduced,onFrame}) => {
    const style=doc.createElement('style');
    style.textContent=`.atmosphere{background:radial-gradient(ellipse at 55% 35%,#10436a,#081b37 80%)!important}.grain{opacity:.04}.signup-copy,.coming-soon{color:#b7d5e7}.accent-line{background:#65dfe6}.signup-btn{background:#217d9b}.salt,.ampersand,.row-bottom{color:#80ebee}`;
    doc.head.append(style);
    if(reduced)return()=>style.remove();
    const canvas=doc.createElement('canvas');canvas.setAttribute('aria-hidden','true');canvas.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:4';doc.body.append(canvas);
    const ctx=canvas.getContext('2d'),mask=doc.createElement('canvas'),m=mask.getContext('2d'),water=doc.createElement('canvas'),w=water.getContext('2d');
    const nodes=[...doc.querySelectorAll('.salt,.ampersand,.row-bottom')];
    let width,height,dpr,items=[],box={},px=.5,py=.5,target=.5,level=.5,tilt=0;
    function resize(){
      width=win.innerWidth;height=win.innerHeight;dpr=Math.min(win.devicePixelRatio||1,1.6);
      for(const c of [canvas,mask,water]){c.width=width*dpr;c.height=height*dpr;}
      for(const c of [ctx,m,w])c.setTransform(dpr,0,0,dpr,0,0);
      items=nodes.map(el=>{const r=el.getBoundingClientRect(),s=win.getComputedStyle(el);return {r,font:`${s.fontStyle} ${s.fontWeight} ${s.fontSize} ${s.fontFamily}`,size:parseFloat(s.fontSize),text:el.textContent,spacing:s.letterSpacing};});
      box={x:Math.min(...items.map(i=>i.r.left)),right:Math.max(...items.map(i=>i.r.left+(i.text==='sauna'?i.r.width*.81:i.r.width))),y:Math.min(...items.map(i=>i.r.top-parseFloat(i.size)*.13)),bottom:Math.max(...items.map(i=>i.r.bottom))};
      m.clearRect(0,0,width,height);
      for(const i of items){m.font=i.font;m.letterSpacing=i.spacing;m.textBaseline='alphabetic';m.fillStyle='white';const metrics=m.measureText(i.text);i.base=i.r.top+(i.r.height-(metrics.fontBoundingBoxAscent+metrics.fontBoundingBoxDescent))/2+metrics.fontBoundingBoxAscent;m.fillText(i.text,i.r.left,i.base);}
    }
    resize();nodes.forEach(n=>n.style.color='transparent');
    function move(e){px=e.clientX/width;py=e.clientY/height;target=Math.max(.06,Math.min(.98,(e.clientY-box.y)/(box.bottom-box.y)));}
    doc.addEventListener('pointermove',move);win.addEventListener('resize',resize);
    let touched=false;const mark=()=>{touched=true};doc.addEventListener('pointermove',mark,{once:true});
    function wavePath(t,base,amp){
      w.beginPath();w.moveTo(0,height);
      for(let x=0;x<=width+10;x+=7){const y=base+Math.sin(x*.024+t*2.1)*amp+Math.sin(x*.049-t*1.5)*amp*.37+(x-width*.5)*tilt;w.lineTo(x,y);}
      w.lineTo(width,height);w.closePath();
    }
    const off=onFrame(({time:t,dt})=>{
      level+=( (touched?target:.5+Math.sin(t*.42)*.32)-level)*Math.min(1,dt*2.8);tilt+=((px-.5)*.14-tilt)*Math.min(1,dt*2.5);
      ctx.clearRect(0,0,width,height);w.clearRect(0,0,width,height);
      const base=box.y+(box.bottom-box.y)*level;
      const deep=w.createLinearGradient(0,base-40,0,box.bottom+30);deep.addColorStop(0,'#dcffff');deep.addColorStop(.22,'#51e6e4');deep.addColorStop(.58,'#2c9add');deep.addColorStop(1,'#484ec5');
      w.fillStyle='rgba(72,156,201,.65)';wavePath(t+.8,base-9,9);w.fill();w.fillStyle=deep;wavePath(t,base,12);w.fill();
      w.save();w.globalCompositeOperation='screen';
      for(let j=0;j<26;j++){const bx=box.x+((j*47.39)%(box.right-box.x));const by=box.bottom-((t*22+j*18.7)%(box.bottom-box.y+25));if(by>base+4){w.strokeStyle='rgba(215,255,255,.6)';w.lineWidth=1;w.beginPath();w.arc(bx+Math.sin(t+j)*4,by,1.5+(j%3),0,Math.PI*2);w.stroke();}}
      w.restore();w.globalCompositeOperation='destination-in';w.drawImage(mask,0,0,width,height);w.globalCompositeOperation='source-over';
      ctx.save();ctx.globalAlpha=.25;ctx.drawImage(mask,0,0,width,height);ctx.restore();
      ctx.drawImage(water,0,0,width,height);
      for(const i of items){ctx.font=i.font;ctx.letterSpacing=i.spacing;ctx.textBaseline='alphabetic';ctx.strokeStyle='rgba(180,235,251,.36)';ctx.lineWidth=.65;ctx.strokeText(i.text,i.r.left,i.base);}
      // A broad light current through the empty blue space, clear of the copy.
      ctx.save();ctx.globalCompositeOperation='screen';ctx.globalAlpha=.23;
      const glow=ctx.createRadialGradient(width*.6,base,0,width*.6,base,width*.52);glow.addColorStop(0,'rgba(35,172,211,.22)');glow.addColorStop(1,'transparent');ctx.fillStyle=glow;ctx.fillRect(0,0,width,height);ctx.restore();
    });
    return()=>{off();doc.removeEventListener('pointermove',move);doc.removeEventListener('pointermove',mark);win.removeEventListener('resize',resize);nodes.forEach(n=>n.style.removeProperty('color'));canvas.remove();style.remove();};
  };
})();

;
/* ---- portal.js ---- */
(() => {
  window.BoldEffects ||= {};
  window.BoldEffects.portal = ({doc,win,reduced,onFrame}) => {
    const style=doc.createElement('style');
    style.textContent=`.atmosphere{background:#080e22!important}.salt,.row-bottom{color:#e6eef5}.ampersand{color:#b3eff8;text-shadow:0 0 35px #5ed1ed66}.coming-soon{color:#c1dbe9}.signup-copy{color:#c1d1e1}.signup-section{position:relative;background:linear-gradient(180deg,transparent,#0b1626d9 80%);border-radius:8px}.signup-form{background:#102338d9}.accent-line{background:#bdedef}`;
    doc.head.append(style);if(reduced)return()=>style.remove();
    const canvas=doc.createElement('canvas');canvas.setAttribute('aria-hidden','true');canvas.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:2';doc.body.append(canvas);
    const c=canvas.getContext('2d');let width,height,dpr,mx=.5,my=.4,heat=0,impulse=0,center={},font='';
    function resize(){width=win.innerWidth;height=win.innerHeight;dpr=Math.min(win.devicePixelRatio||1,1.6);canvas.width=width*dpr;canvas.height=height*dpr;c.setTransform(dpr,0,0,dpr,0,0);const el=doc.querySelector('.ampersand'),r=el.getBoundingClientRect(),s=win.getComputedStyle(el);center={x:r.left+r.width*.5,y:r.top+r.height*.5};font=`italic 400 300px ${s.fontFamily}`;}
    resize();win.addEventListener('resize',resize);
    const move=e=>{mx=e.clientX/width;my=e.clientY/height;};
    const down=e=>{if(e.target.closest('.row-top,.row-bottom'))impulse=1;};
    doc.addEventListener('pointermove',move);doc.addEventListener('pointerdown',down);
    const off=onFrame(({time:t,dt})=>{
      heat+=(impulse-heat)*Math.min(1,dt*3);impulse=Math.max(0,impulse-dt*.25);
      c.clearRect(0,0,width,height);
      const x=center.x+(mx-.5)*95,y=center.y+(my-.4)*75;
      const g=c.createRadialGradient(x,y,0,x,y,Math.max(width,height)*.72);g.addColorStop(0,heat>.3?'#522342':'#163d67');g.addColorStop(.3,heat>.3?'#28122d':'#0b213f');g.addColorStop(1,'#070c1b');c.fillStyle=g;c.fillRect(0,0,width,height);
      c.save();c.globalCompositeOperation='screen';c.font=font;c.textAlign='center';c.textBaseline='middle';
      for(let j=0;j<23;j++){
        const z=((j/23+t*.065+heat*.035)%1),scale=.08+Math.pow(z,2.1)*9;
        c.save();c.translate(x,y);c.rotate(Math.sin(t*.22)*.12+(1-z)*1.15+heat*.5);c.scale(scale,scale);
        const hue=202-heat*176+z*28,alpha=Math.sin(z*Math.PI)*.38;
        c.strokeStyle=`hsla(${hue},85%,${45+z*35}%,${alpha})`;c.lineWidth=(.8+z*1.1)/scale;c.strokeText('&',0,0);c.restore();
      }
      c.restore();
      // Fine sparks carry the same forward motion through the tunnel.
      c.save();c.globalCompositeOperation='screen';
      for(let j=0;j<70;j++){const z=((j*.618+t*.028)%1),angle=j*2.399+t*.03;const radius=z*z*Math.max(width,height)*.85;const sx=x+Math.cos(angle)*radius,sy=y+Math.sin(angle)*radius*.7;c.fillStyle=`rgba(${heat>.3?'255,177,126':'151,219,250'},${z*.48})`;c.beginPath();c.arc(sx,sy,.5+z*1.2,0,Math.PI*2);c.fill();}
      c.restore();
    });
    return()=>{off();win.removeEventListener('resize',resize);doc.removeEventListener('pointermove',move);doc.removeEventListener('pointerdown',down);canvas.remove();style.remove();};
  };
})();

;
/* ---- ampersand-outline.js ---- */
/* Exact Playfair Display italic 400 ampersand; regenerate with build_ampersand_outline.py. */
window.AmpersandOutline = {"unitsPerEm":1000,"advance":817,"commands":[["M",540,214],["Q",531,199,516,184],["Q",501,169,478,158.5],["Q",455,148,421,148],["Q",394,148,369.5,157],["Q",345,166,329,187.5],["Q",313,209,313,246],["Q",313,308,358,345.5],["Q",403,383,479,411],["Q",497,418,529,429],["Q",561,440,598.5,453.5],["Q",636,467,673,482],["Q",710,497,738,510],["Q",768,524,791,540],["Q",814,556,827.5,576],["Q",841,596,841,621],["Q",841,658,812.5,682.5],["Q",784,707,742,707],["Q",716,707,710,698],["Q",721,692,726,681.5],["Q",731,671,731,660],["Q",731,645,721.5,632],["Q",712,619,697,611],["Q",682,603,665,603],["Q",646,603,633,614],["Q",620,625,620,645],["Q",620,667,635,683],["Q",650,699,670,708],["Q",687,716,705.5,719],["Q",724,722,743,722],["Q",780,722,808,710],["Q",836,698,852,673],["Q",868,648,868,608],["Q",868,575,855.5,546.5],["Q",843,518,816,493.5],["Q",789,469,746,447],["Q",719,434,680,418.5],["Q",641,403,598,387],["Q",555,371,515,356.5],["Q",475,342,445,330],["Q",425,322,400,309.5],["Q",375,297,357.5,278],["Q",340,259,340,231],["Q",340,199,365.5,181.5],["Q",391,164,425,164],["Q",456,164,477,176],["Q",498,188,510.5,202],["Q",523,216,527,223],["Z"],["M",421,558],["Q",448,558,465.5,572.5],["Q",483,587,483,613],["Q",483,647,455,666.5],["Q",427,686,386,686],["Q",345,686,313,666.5],["Q",281,647,263,613.5],["Q",245,580,245,537],["Q",245,517,250,495.5],["Q",255,474,267,454],["Q",285,457,303,458.5],["Q",321,460,330,460],["Q",366,460,366,439],["Q",366,428,356,423],["Q",346,418,335,418],["Q",316,418,296.5,426.5],["Q",277,435,266,440],["Q",221,427,186.5,397.5],["Q",152,368,132.5,328.5],["Q",113,289,113,243],["Q",113,183,145.5,142.5],["Q",178,102,235,81],["Q",292,60,364,60],["Q",422,60,472,73],["Q",522,86,559.5,110.5],["Q",597,135,618,169.5],["Q",639,204,639,246],["Q",639,283,620.5,321.5],["Q",602,360,560,385],["L",574,392],["Q",615,362,637,322.5],["Q",659,283,659,233],["Q",659,184,637,139.5],["Q",615,95,572,60.5],["Q",529,26,467.5,6],["Q",406,-14,326,-14],["Q",238,-14,173.5,11.5],["Q",109,37,73.5,84],["Q",38,131,38,197],["Q",38,257,66.5,307.5],["Q",95,358,143.5,394.5],["Q",192,431,253,448],["Q",219,467,201,497],["Q",183,527,183,560],["Q",183,606,214,637.5],["Q",245,669,290.5,685.5],["Q",336,702,381,702],["Q",437,702,470.5,678],["Q",504,654,504,615],["Q",504,577,476.5,558.5],["Q",449,540,419,540],["Z"]],"bounds":{"xMin":38,"yMin":-14,"xMax":868,"yMax":722},"source":{"css":"https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,500;0,600;0,700;0,800;0,900;1,400;1,500;1,600;1,700;1,800;1,900&family=Montserrat:wght@300;400;500;600;700&family=DM+Sans:ital,opsz,wght@0,9..40,300;0,9..40,400;0,9..40,500;1,9..40,300;1,9..40,400&display=swap","fontUrl":"https://fonts.gstatic.com/s/playfairdisplay/v40/nuFkD-vYSZviVYUb_rj3ij__anPXDTnogkk7.woff2","family":"Playfair Display","style":"italic","weight":400,"glyph":"ampersand","fontSha256":"54af24bd0f911f0fd7399d5445ea2023ff501d6a69f2d728f1213072f977ab14","page":"Site/index.html:12,95-100,120-129","coordinateSystem":"font units; origin at text baseline; positive Y up"}};

;
/* ---- glyph-steam.js ---- */
/* Animate the actual font outline: the upper curl becomes the steam. */
(() => {
  const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
  const smooth=(a,b,v)=>{const p=clamp((v-a)/(b-a));return p*p*(3-2*p);};
  const rgba=(hex,a)=>{const n=parseInt(hex.replace('#',''),16);return `rgba(${n>>16},${(n>>8)&255},${n&255},${clamp(a)})`;};
  const mix=(a,b,t)=>{const x=parseInt(a.slice(1),16),y=parseInt(b.slice(1),16);return '#'+[16,8,0].map(s=>Math.round(((x>>s)&255)*(1-t)+((y>>s)&255)*t).toString(16).padStart(2,'0')).join('');};
  let contours;
  function flatten(){
    if(contours)return contours;
    const out=[];let path=[],last=[0,0],first=[0,0];
    for(const command of window.AmpersandOutline.commands){
      const [op,...p]=command;
      if(op==='M'){if(path.length)out.push(path);path=[[p[0],p[1]]];last=first=[p[0],p[1]];}
      else if(op==='L'){path.push([p[0],p[1]]);last=[p[0],p[1]];}
      else if(op==='Q'){
        const start=last;for(let k=1;k<=20;k++){const t=k/20,u=1-t;path.push([u*u*start[0]+2*u*t*p[0]+t*t*p[2],u*u*start[1]+2*u*t*p[1]+t*t*p[3]]);}last=[p[2],p[3]];
      }else if(op==='C'){
        const start=last;for(let k=1;k<=24;k++){const t=k/24,u=1-t;path.push([u*u*u*start[0]+3*u*u*t*p[0]+3*u*t*t*p[2]+t*t*t*p[4],u*u*u*start[1]+3*u*u*t*p[1]+3*u*t*t*p[3]+t*t*t*p[5]]);}last=[p[4],p[5]];
      }else if(op==='Z'){path.push(first);out.push(path);path=[];last=first;}
    }if(path.length)out.push(path);contours=out;return out;
  }
  window.GlyphSteam={create:({reduced=false}={})=>({
    draw(g,glyph,time,options={}){
      const O=window.AmpersandOutline,b=O.bounds,shape=flatten();
      const size=glyph.size||parseFloat(glyph.font.match(/([\d.]+)px/)?.[1])||168;
      const scale=size/O.unitsPerEm,x0=glyph.x,y0=glyph.y;
      const h=(b.yMax-b.yMin)*scale,w=(b.xMax-b.xMin)*scale;
      const top=y0-b.yMax*scale,bottom=y0-b.yMin*scale,cx=x0+(b.xMin+b.xMax)*scale*.5;
      const phase=reduced?0:(time%12)/12,heat=clamp(options.heat||0);
      const travel=reduced?0:smooth(.12,.92,phase),body=options.color||'#efa75f',light=options.light||'#ffe1a7',dark=options.dark||'#a85f31',steam=options.steamColor||'#c4e5ef';
      // The source font has exactly two contours: its S ribbon first, body second.
      // Those are real glyph components, not an artificial horizontal crop.
      const ribbon=shape[0],bowl=shape.slice(1);
      const curlLow=Math.min(...ribbon.map(p=>p[1])),curlHigh=Math.max(...ribbon.map(p=>p[1]));
      const pivot=x0+421*scale; // CANON: ampersand-outline.js, S-contour lower return at (421,148).
      const raw=p=>[x0+p[0]*scale,y0-p[1]*scale];
      function trace(paths,map=raw){g.beginPath();for(const contour of paths){for(let j=0;j<contour.length;j++){const p=map(contour[j]);j?g.lineTo(...p):g.moveTo(...p);}g.closePath();}}
      g.save();
      const warm=g.createLinearGradient(0,bottom,0,top);warm.addColorStop(0,dark);warm.addColorStop(.48,body);warm.addColorStop(1,light);
      if(!reduced&&options.glow!==0){g.shadowColor=rgba(body,.38);g.shadowBlur=(options.glow??8)*(w/140)*(1+heat*.8);}
      trace(bowl);g.fillStyle=warm;g.fill('nonzero');g.shadowBlur=0;
      g.strokeStyle=rgba(light,.65);g.lineWidth=.65;g.stroke();
      if(options.style==='ribs'){
        g.save();trace(bowl);g.clip('nonzero');g.strokeStyle=rgba(light,.62);g.lineWidth=.6;
        for(let y=bottom-h*.48;y<bottom;y+=Math.max(2.3,size*.024)){g.beginPath();g.moveTo(cx-w,y);g.lineTo(cx+w,y);g.stroke();}g.restore();
      }
      function drawCurl(progress,opacity){
        if(opacity<.002)return;
        function map(point,echo=0){
          const p=clamp((point[1]-curlLow)/(curlHigh-curlLow));
          const [x,y]=raw(point),narrow=1-progress*.43*(.35+p*.65);
          const waft=Math.sin(phase*Math.PI*2+p*3.7)*w*.14*progress*(.18+p*.82);
          return [pivot+(x-pivot)*narrow+waft+echo*p,y-h*progress*(.45+p*.9)*(1+heat*.10)-Math.abs(echo)*p];
        }
        const vapor=g.createLinearGradient(0,bottom-h*progress*.5,0,top-h*progress*1.4);
        const cooling=smooth(0,.42,progress);
        vapor.addColorStop(0,mix(dark,steam,cooling));vapor.addColorStop(.48,mix(body,steam,cooling));vapor.addColorStop(1,rgba(mix(light,steam,cooling),1-progress*.6));
        g.globalAlpha=opacity;trace([ribbon],p=>map(p));g.fillStyle=progress===0?warm:vapor;g.fill('nonzero');
        g.strokeStyle=rgba(steam,.7);g.lineWidth=Math.max(.4,size*.003);g.stroke();
        if(progress>.08){g.globalAlpha=opacity*progress*.2;for(const echo of [-2,2,4]){trace([ribbon],p=>map(p,echo*w/140));g.stroke();}}
        g.globalAlpha=1;
      }
      drawCurl(travel,1-smooth(.63,.97,phase));
      // A fresh instance reforms inside the body only as the emitted curl fades.
      if(!reduced&&phase>.73)drawCurl(0,smooth(.73,.99,phase));
      g.restore();
    },
    dispose(){}
  })};
})();

;
/* ---- float-core.js ---- */
/* Shared tools for abstract typographic structures. No real-world dimensions. */
(() => {
  const rgba=(hex,a)=>{const v=parseInt(hex.replace('#',''),16);return `rgba(${v>>16},${(v>>8)&255},${v&255},${a})`;};
  window.FloatArt={rgba};
  window.FloatArt.create=({doc,win,reduced,onFrame},palette)=>{
    const style=doc.createElement('style');
    style.textContent=`.atmosphere{background:${palette.background}!important}.grain{opacity:.02}.salt,.ampersand,.row-bottom{color:transparent!important;-webkit-text-fill-color:transparent!important}.coming-soon,.signup-copy{color:${palette.copy}!important}.accent-line{opacity:0!important}.signup-form{background:${palette.form||'rgba(50,100,150,.1)'};border-color:${palette.border||'rgba(150,195,220,.3)'}}.signup-input{color:${palette.copy}}.signup-input::placeholder{color:${palette.copy};opacity:.55}.signup-btn{background:${palette.button||'#2e6db4'}}.privacy-link{color:${palette.copy}}`;
    doc.head.append(style);
    style.textContent+='\n.coming-soon{margin-top:clamp(1.2rem,2.5vw,2rem)!important}';
    const canvas=doc.createElement('canvas');canvas.setAttribute('aria-hidden','true');canvas.style.cssText='position:fixed;inset:0;width:100%;height:100%;z-index:2;pointer-events:none';doc.body.append(canvas);
    const c=canvas.getContext('2d');
    const glyphSteam=window.GlyphSteam.create({doc,win,reduced});
    const state={doc,win,c,canvas,reduced,width:0,height:0,dpr:1,items:[],box:{},amp:{},pointer:{x:0,y:0,heat:0,kick:0},pose:{x:0,y:0,heat:0,kick:0},layers:[],version:0};
    const elements=[...doc.querySelectorAll('.salt,.ampersand,.row-bottom')];
    function resize(){
      if(win.document!==doc || win.innerWidth<1 || win.innerHeight<1)return;
      state.width=win.innerWidth;state.height=win.innerHeight;state.dpr=Math.min(win.devicePixelRatio||1,2.5);
      for(const layer of [canvas,...state.layers]){layer.width=Math.round(state.width*state.dpr);layer.height=Math.round(state.height*state.dpr);layer.getContext('2d').setTransform(state.dpr,0,0,state.dpr,0,0);}
      state.items=elements.map(el=>{
        const s=win.getComputedStyle(el),r=el.getBoundingClientRect();
        const marker=doc.createElement('span');marker.style.cssText='display:inline-block;width:0;height:0;vertical-align:baseline;padding:0;margin:0';el.append(marker);const baseline=marker.getBoundingClientRect().top;marker.remove();
        const font=`${s.fontStyle} ${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;c.font=font;c.letterSpacing=s.letterSpacing;const metrics=c.measureText(el.textContent.trim());
        return {el,font,spacing:s.letterSpacing,text:el.textContent.trim(),x:r.left,y:baseline,top:baseline-metrics.actualBoundingBoxAscent,bottom:baseline+metrics.actualBoundingBoxDescent,left:r.left-metrics.actualBoundingBoxLeft,right:r.left+metrics.actualBoundingBoxRight,width:metrics.width,size:parseFloat(s.fontSize)};
      });
      state.box={left:Math.min(...state.items.map(i=>i.left)),right:Math.max(...state.items.map(i=>i.right)),top:Math.min(...state.items.map(i=>i.top)),bottom:Math.max(...state.items.map(i=>i.bottom))};state.box.width=state.box.right-state.box.left;state.box.height=state.box.bottom-state.box.top;state.box.cx=(state.box.left+state.box.right)/2;state.box.cy=(state.box.top+state.box.bottom)/2;
      state.amp=state.items.find(i=>i.text==='&');state.version++;
    }
    state.layer=()=>{const layer=doc.createElement('canvas');layer.width=canvas.width;layer.height=canvas.height;layer.getContext('2d').setTransform(state.dpr,0,0,state.dpr,0,0);state.layers.push(layer);return layer;};
    state.text=(g,{fill=null,stroke=null,line=1,which='all',dx=0,dy=0}={})=>{
      for(const i of state.items){if(which==='words'&&i.text==='&'||which==='heater'&&i.text!=='&')continue;g.font=i.font;g.letterSpacing=i.spacing;g.textBaseline='alphabetic';g.textAlign='left';if(fill){g.fillStyle=fill;g.fillText(i.text,i.x+dx,i.y+dy);}if(stroke){g.strokeStyle=stroke;g.lineWidth=line;g.lineJoin='round';g.strokeText(i.text,i.x+dx,i.y+dy);}}
    };
    state.rigid=(g,t,amount=1)=>{const b=state.box;const bob=(Math.sin(t*1.05)*3.1+Math.sin(t*.63)*1.2)*amount;const angle=(Math.sin(t*.73)*.009+state.pose.x*.012)*amount;g.translate(b.cx,b.bottom);g.rotate(angle);g.translate(-b.cx,-b.bottom+bob);return bob;};
    state.heater=(g,t,opts={})=>{
      glyphSteam.draw(g,state.amp,t,{steamColor:palette.steam||'#cde6ec',heat:state.pose.heat,...opts});
    };
    state.water=(g,t,opts={})=>{
      const b=state.box,base=opts.y||b.bottom+22,lines=opts.lines||16,ink=opts.color||palette.water||'#4c91b7',span=state.width;
      g.save();g.lineWidth=opts.line||.65;
      for(let j=0;j<lines;j++){
        const y=base+(opts.perspective?Math.pow(j/lines,1.7)*state.height*.5:j*(opts.spacing||12));const amp=(opts.amplitude||6)+state.pose.kick*10;
        g.strokeStyle=rgba(ink,(opts.alpha||.35)*(1-j/lines));g.beginPath();
        for(let x=0;x<=span+12;x+=12){const wave=Math.sin(x*.018+t*1.2-j*.6)*amp+Math.sin(x*.008-t*.58+j*.5)*amp*.5;const yy=y+wave;if(x===0)g.moveTo(x,yy);else g.lineTo(x,yy);}g.stroke();
      }g.restore();
    };
    state.reflection=(g,layer,t,waterY,alpha=.28)=>{
      const b=state.box,range=Math.min(b.height*.5,80);g.save();
      for(let y=0;y<range;y+=3){const sy=waterY-y-3;if(sy<0)continue;const shift=Math.sin(y*.13+t*1.7)*4+Math.sin(t*.7+y*.27)*2;g.globalAlpha=alpha*Math.pow(1-y/range,1.8);g.drawImage(layer,0,sy*state.dpr,state.width*state.dpr,3*state.dpr,shift,waterY+y,state.width,3);}
      g.restore();
    };
    const move=e=>{const b=state.box;state.pointer.x=Math.max(-1,Math.min(1,(e.clientX-b.cx)/(b.width*.6)));state.pointer.y=Math.max(-1,Math.min(1,(e.clientY-b.cy)/(b.height*.8)));const a=state.amp;state.pointer.heat=e.clientX>a.left-10&&e.clientX<a.right+10&&e.clientY>a.top-15&&e.clientY<a.bottom+12?.65:0;};
    const down=e=>{move(e);if(e.clientY<state.box.bottom+25&&e.clientY>state.box.top-20){state.pointer.kick=1;state.pointer.heat=1;}};
    const leave=()=>{state.pointer.x=0;state.pointer.y=0;state.pointer.heat=0;};
    doc.addEventListener('pointermove',move,{passive:true});doc.addEventListener('pointerdown',down,{passive:true});doc.documentElement.addEventListener('pointerleave',leave);win.addEventListener('resize',resize);win.addEventListener('scroll',resize,{passive:true});resize();
    let unsubscribe=()=>{},renderer=null,last=0;
    state.loop=fn=>{renderer=fn;if(canvas.width&&canvas.height)fn({time:reduced?2:0,dt:0,paused:reduced});if(!reduced)unsubscribe=onFrame(frame=>{if(win.document!==doc||!canvas.isConnected||!canvas.width||!canvas.height)return;if(frame.dt){const blend=Math.min(1,frame.dt*3);for(const key of ['x','y','heat','kick'])state.pose[key]+=(state.pointer[key]-state.pose[key])*blend;state.pointer.kick=Math.max(0,state.pointer.kick-frame.dt*.38);}last=frame.time;fn(frame);});};
    const staticResize=()=>{if(reduced&&renderer)renderer({time:last||2,dt:0,paused:true});};win.addEventListener('resize',staticResize);win.addEventListener('scroll',staticResize,{passive:true});
    state.cleanup=()=>{unsubscribe();glyphSteam.dispose();doc.removeEventListener('pointermove',move);doc.removeEventListener('pointerdown',down);doc.documentElement.removeEventListener('pointerleave',leave);win.removeEventListener('resize',resize);win.removeEventListener('scroll',resize);win.removeEventListener('resize',staticResize);win.removeEventListener('scroll',staticResize);canvas.remove();style.remove();};
    return state;
  };
})();

;
/* ---- curl-study.js ---- */
(() => {
  window.BoldEffects ||= {};
  window.BoldEffects.curlstudy=ctx=>{
    const K=FloatArt.create(ctx,{background:'radial-gradient(ellipse at 52% 38%,#193e62,#0b2039 85%)',copy:'#c5d6e6',steam:'#c9e6ef'}),{c}=K;
    K.loop(({time:t})=>{
      c.clearRect(0,0,K.width,K.height);
      K.text(c,{fill:'#73a2c5',which:'words'});
      K.heater(c,t,{color:'#ddb17e',dark:'#ae784b',light:'#f5d5a5',steamColor:'#cfe7ed',glow:5});
      const b=K.box;c.fillStyle='#5385a6';c.fillRect(b.left,b.bottom+15,Math.min(120,b.width*.33),2);
    });return K.cleanup;
  };
})();

;
/* ---- linehouse.js ---- */
(() => {
  window.BoldEffects ||= {};
  window.BoldEffects.linehouse=ctx=>{
    const K=FloatArt.create(ctx,{background:'radial-gradient(ellipse at 50% 34%,#163c62,#081b34 85%)',copy:'#bed4e6',water:'#66b6d5',steam:'#d6eef5'}),{c}=K;
    const structure=K.layer(),g=structure.getContext('2d');
    K.loop(({time:t})=>{
      const b=K.box,deck=b.bottom+12,depth=Math.max(6,b.width*.021),left=b.left-12,right=b.right+13;
      c.clearRect(0,0,K.width,K.height);g.clearRect(0,0,K.width,K.height);
      // Water is a large, moving contour field supporting the letter-building.
      K.water(c,t,{y:deck+depth+5,lines:22,spacing:9,color:'#5ba5c7',alpha:.42,amplitude:4});
      g.save();K.rigid(g,t,1.3);
      // Thin offset outlines make the lettering read as a constructed volume.
      for(let j=10;j>=1;j-=2)K.text(g,{stroke:FloatArt.rgba('#77c9e8',.10+(10-j)*.013),line:.65,which:'words',dx:j*.65,dy:-j*.4});
      K.text(g,{fill:'#123450',stroke:'#a5d9ea',line:.95,which:'words'});
      // Cedar-like members within the glazed letter walls.
      const wall=K.layerCache||(K.layerCache=K.layer()),w=wall.getContext('2d');w.clearRect(0,0,K.width,K.height);K.text(w,{fill:'#ffffff',which:'words'});w.globalCompositeOperation='source-in';w.strokeStyle='#c6e1ed';w.lineWidth=.45;
      w.beginPath();for(let x=b.left;x<b.right;x+=7){w.moveTo(x,b.top);w.lineTo(x,b.bottom);}w.stroke();w.globalCompositeOperation='source-over';g.globalAlpha=.24;g.drawImage(wall,0,0,K.width,K.height);g.globalAlpha=1;
      // Shared floating deck, with a low rail and three visible buoyant chambers.
      g.fillStyle='#183d58';g.strokeStyle='#91cee3';g.lineWidth=.85;g.beginPath();g.moveTo(left,deck);g.lineTo(right,deck);g.lineTo(right-9,deck+depth);g.lineTo(left+7,deck+depth);g.closePath();g.fill();g.stroke();
      for(let j=0;j<3;j++){const x=left+(right-left)*(j+.1)/3;g.fillStyle='#184765';g.fillRect(x,deck+depth,(right-left)*.21,4);}
      g.strokeStyle='#72aabe';g.lineWidth=.5;for(let x=left+5;x<right;x+=9){g.beginPath();g.moveTo(x,deck);g.lineTo(x+4,deck+depth);g.stroke();}
      K.heater(g,t,{color:'#f2b26e'});g.restore();
      K.reflection(c,structure,t,deck+depth+6,.30);c.drawImage(structure,0,0,K.width,K.height);
      // Reflected heater light shivers along the same water surface.
      c.save();c.strokeStyle='#d9a365';for(let j=0;j<11;j++){c.globalAlpha=.22*(1-j/11);const yy=deck+depth+10+j*5,xx=K.amp.x+K.amp.width*.5+Math.sin(t*1.5+j)*7;const len=18+Math.sin(j+t)*10;c.beginPath();c.moveTo(xx-len,yy);c.lineTo(xx+len,yy);c.stroke();}c.restore();
    });return K.cleanup;
  };
})();

;
/* ---- isometric.js ---- */
(() => {
  window.BoldEffects ||= {};
  window.BoldEffects.isometric=ctx=>{
    const K=FloatArt.create(ctx,{background:'radial-gradient(ellipse at 52% 33%,#244f6c,#102a46 78%)',copy:'#c6dbea',water:'#79c5d8',steam:'#f3e8c9'}),{c}=K;
    const art=K.layer(),g=art.getContext('2d');
    K.loop(({time:t})=>{
      const b=K.box,d=b.width*.061,water=b.bottom+22;
      c.clearRect(0,0,K.width,K.height);g.clearRect(0,0,K.width,K.height);
      K.water(c,t,{y:water,lines:24,perspective:true,alpha:.32,amplitude:4,line:.55});
      // Recurring cross-lines give the sea a projected architectural grid.
      c.save();c.strokeStyle='rgba(135,214,230,.10)';c.lineWidth=.65;for(let j=-10;j<11;j++){c.beginPath();c.moveTo(b.cx+j*34,water);c.lineTo(b.cx+j*120,K.height);c.stroke();}c.restore();
      g.save();K.rigid(g,t,1.15);g.translate(b.cx,b.bottom);g.transform(1,-.06+K.pose.x*.025,.18,.93,0,0);g.translate(-b.cx,-b.bottom);
      // Letter walls extruded into a continuous pavilion volume.
      for(let j=Math.ceil(d);j>=1;j--){const ratio=j/d;K.text(g,{fill:ratio>.65?'#35718b':'#528899',which:'words',dx:j,dy:-j*.72});if(j%4===0)K.text(g,{stroke:'rgba(205,237,233,.22)',line:.5,which:'words',dx:j,dy:-j*.72});}
      K.text(g,{fill:'#d2e1da',stroke:'#f2f4d9',line:.75,which:'words'});
      // A cantilevered floating slab is wide enough to read as one hull.
      const l=b.left-13,r=b.right+15,y=b.bottom+9;
      g.fillStyle='#85aeb4';g.strokeStyle='#c6e2dd';g.lineWidth=.8;g.beginPath();g.moveTo(l,y);g.lineTo(r,y);g.lineTo(r+d,y-d*.5);g.lineTo(l+d,y-d*.5);g.closePath();g.fill();g.stroke();
      g.fillStyle='#275774';g.beginPath();g.moveTo(l,y);g.lineTo(r,y);g.lineTo(r,y+8);g.lineTo(l,y+8);g.closePath();g.fill();g.stroke();
      g.strokeStyle='rgba(13,48,67,.35)';g.lineWidth=.6;for(let x=l;x<r;x+=8){g.beginPath();g.moveTo(x,y);g.lineTo(x+d,y-d*.5);g.stroke();}
      // The actual ampersand curl wafts out of its stationary lower body.
      K.heater(g,t,{color:'#f6b46f',light:'#fff1bd',dark:'#c57d4e'});
      // Struts connect the heater visibly to the raft.
      g.strokeStyle='#d6aa70';g.lineWidth=.8;for(const f of [.25,.7]){g.beginPath();g.moveTo(K.amp.x+K.amp.width*f,K.amp.bottom+4);g.lineTo(K.amp.x+K.amp.width*f,b.bottom+6);g.stroke();}
      g.restore();K.reflection(c,art,t,water,.33);c.drawImage(art,0,0,K.width,K.height);
    });return K.cleanup;
  };
})();

;
/* ---- atlas.js ---- */
(() => {
  window.BoldEffects ||= {};
  window.BoldEffects.atlas=ctx=>{
    const K=FloatArt.create(ctx,{background:'radial-gradient(ellipse at 55% 30%,#f5f4e9,#dfe9e9 82%)',copy:'#234a6d',water:'#2e7a9e',steam:'#397b9b',button:'#2e6db4',form:'rgba(255,255,255,.30)',border:'rgba(46,109,180,.26)'}),{c}=K;
    const art=K.layer(),g=art.getContext('2d'),mask=K.layer(),m=mask.getContext('2d');
    K.loop(({time:t})=>{
      const b=K.box,base=b.bottom+15;
      c.clearRect(0,0,K.width,K.height);g.clearRect(0,0,K.width,K.height);m.clearRect(0,0,K.width,K.height);
      // Fine survey-grid rhythm, without dimensions or engineering labels.
      c.save();c.strokeStyle='rgba(45,101,133,.07)';c.lineWidth=.6;
      for(let x=0;x<K.width;x+=34){c.beginPath();c.moveTo(x,0);c.lineTo(x,K.height);c.stroke();}for(let y=0;y<K.height;y+=34){c.beginPath();c.moveTo(0,y);c.lineTo(K.width,y);c.stroke();}c.restore();
      K.water(c,t,{y:base+10,lines:26,perspective:true,color:'#337f9c',alpha:.25,amplitude:5,line:.65});
      g.save();K.rigid(g,t,1.7);
      // Cutaway letter contours show the changing water level through the structure.
      K.text(g,{fill:'#d1e1e4',stroke:'#2e6db4',line:1.15,which:'words'});
      K.text(m,{fill:'#fff',which:'words'});m.globalCompositeOperation='source-in';
      const tideY=b.top+b.height*(.6+Math.sin(t*.55)*.15+K.pose.y*.1);
      m.fillStyle='#5fa5bc';m.beginPath();m.moveTo(0,K.height);for(let x=0;x<=K.width+10;x+=8){m.lineTo(x,tideY+Math.sin(x*.034+t*1.6)*7);}m.lineTo(K.width,K.height);m.fill();m.globalCompositeOperation='source-over';
      g.globalAlpha=.75;g.drawImage(mask,0,0,K.width,K.height);g.globalAlpha=1;
      // The shared pontoon is drawn as a cluster of nested lines on the sea.
      for(let j=0;j<4;j++){g.strokeStyle=FloatArt.rgba('#2e6db4',.65-j*.12);g.lineWidth=.75;g.beginPath();g.roundRect(b.left-10+j*3,base+j*2,b.width+20-j*6,7,3);g.stroke();}
      K.heater(g,t,{color:'#df8657',light:'#f6c590',dark:'#b86442',stroke:'#b0603d'});
      g.restore();K.reflection(c,art,t,base+13,.22);c.drawImage(art,0,0,K.width,K.height);
    });return K.cleanup;
  };
})();

;
/* ---- ember.js ---- */
/* Ember Pavilion: abstract typographic sculpture; geometry is proposed artwork,
   not a representation of actual sauna construction or facility dimensions. */
(() => {
  'use strict';
  window.BoldEffects ||= {};
  window.BoldEffects.ember = ({ doc, win, reduced, onFrame }) => {
    const nodes = [...doc.querySelectorAll('.salt, .ampersand, .row-bottom')];
    if (nodes.length !== 3) return () => {};
    const style = doc.createElement('style');
    style.textContent = `
      body { background: #081b2b !important; }
      .atmosphere { opacity: .08 !important; }
      body.ember-ready :is(.salt,.ampersand,.row-bottom) {
        color: transparent !important; -webkit-text-fill-color: transparent !important;
        background: none !important; text-shadow: none !important;
      }
      body.ember-ready .accent-line { opacity: 0 !important; }
      body.ember-ready .coming-soon { margin-top: clamp(52px, 8vh, 80px) !important; }
      body.ember-ready .signup-section { position: relative; z-index: 8; }
      body.ember-ready .coming-soon { position: relative; z-index: 8; }
      .ember-pavilion { position: fixed; inset: 0; width: 100%; height: 100%; z-index: 4; pointer-events: none; }
    `;
    doc.head.append(style);
    doc.body.classList.add('ember-ready');
    const canvas = doc.createElement('canvas');
    canvas.className = 'ember-pavilion';
    canvas.setAttribute('aria-hidden', 'true');
    doc.body.append(canvas);
    const g = canvas.getContext('2d');
    if (!g) { canvas.remove(); style.remove(); doc.body.classList.remove('ember-ready'); return () => {}; }
    const makeSurface = () => {
      const surface = doc.createElement('canvas');
      return { canvas: surface, g: surface.getContext('2d') };
    };
    const facade = makeSurface(), depth = makeSurface(), scene = makeSurface();
    const glyphSteam = window.GlyphSteam.create({ doc, win, reduced });
    let w = 0, h = 0, dpr = 1, bounds, amp, deckY = 0, cutoff = 0;
    let dirty = true, destroyed = false, paused = false, lastTime = 0, heat = .22, swell = 0;
    let hover = false, pressed = false, targetSwell = 0;
    const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
    let glyphs = [];

    function setText(context, glyph) {
      context.font = glyph.font;
      context.textBaseline = 'alphabetic';
      context.textAlign = 'left';
      if ('letterSpacing' in context) context.letterSpacing = glyph.spacing;
      context.fontKerning = 'normal';
    }
    function paintGlyph(context, glyph, stroke = false) {
      setText(context, glyph);
      if (stroke) context.strokeText(glyph.text, glyph.x, glyph.y);
      else context.fillText(glyph.text, glyph.x, glyph.y);
    }
    function setup() {
      dirty = false;
      w = win.innerWidth; h = win.innerHeight;
      dpr = Math.min(win.devicePixelRatio || 1, 2.5);
      for (const surface of [{ canvas, g }, facade, depth, scene]) {
        surface.canvas.width = Math.round(w * dpr);
        surface.canvas.height = Math.round(h * dpr);
        surface.g.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      glyphs = nodes.map(node => {
        const computed = win.getComputedStyle(node);
        const rect = node.getBoundingClientRect();
        const marker = doc.createElement('i');
        marker.style.cssText = 'display:inline-block;vertical-align:baseline;width:0;height:0;padding:0;margin:0;border:0;';
        node.append(marker);
        const baseline = marker.getBoundingClientRect().top;
        marker.remove();
        const glyph = {
          text: node.textContent.trim(), x: rect.left, y: baseline,
          font: `${computed.fontStyle} ${computed.fontWeight} ${computed.fontSize} ${computed.fontFamily}`,
          size: parseFloat(computed.fontSize),
          spacing: computed.letterSpacing,
          isHeater: node.classList.contains('ampersand')
        };
        setText(g, glyph);
        const metrics = g.measureText(glyph.text);
        glyph.left = glyph.x - metrics.actualBoundingBoxLeft;
        glyph.right = glyph.x + metrics.actualBoundingBoxRight;
        glyph.top = baseline - metrics.actualBoundingBoxAscent;
        glyph.bottom = baseline + metrics.actualBoundingBoxDescent;
        return glyph;
      });
      bounds = {
        left: Math.min(...glyphs.map(n => n.left)), right: Math.max(...glyphs.map(n => n.right)),
        top: Math.min(...glyphs.map(n => n.top)), bottom: Math.max(...glyphs.map(n => n.bottom))
      };
      bounds.cx = (bounds.left + bounds.right) / 2;
      bounds.width = bounds.right - bounds.left;
      amp = glyphs.find(n => n.isHeater);
      amp.cx = (amp.left + amp.right) / 2;
      amp.cy = (amp.top + amp.bottom) / 2;
      deckY = bounds.bottom + 13;
      cutoff = Math.min(h, (doc.querySelector('.coming-soon')?.getBoundingClientRect().top ?? deckY + 130) - 13);

      // Each architectural surface is clipped inside the original browser glyphs.
      const fg = facade.g;
      fg.fillStyle = '#fff';
      glyphs.filter(n => !n.isHeater).forEach(n => paintGlyph(fg, n));
      fg.globalCompositeOperation = 'source-in';
      const timber = fg.createLinearGradient(bounds.left, bounds.top, bounds.right, bounds.bottom);
      timber.addColorStop(0, '#a16a3c'); timber.addColorStop(.23, '#f8d39b');
      timber.addColorStop(.49, '#b17a45'); timber.addColorStop(.76, '#f5d2a0'); timber.addColorStop(1, '#a77543');
      fg.fillStyle = timber; fg.fillRect(0, 0, w, h);
      fg.globalCompositeOperation = 'source-atop';
      const rib = clamp(bounds.width / 95, 3.8, 6.3);
      for (let x = bounds.left - 10; x < bounds.right + 12; x += rib) {
        fg.fillStyle = '#122536bb'; fg.fillRect(x, bounds.top - 4, rib * .38, bounds.bottom - bounds.top + 10);
        fg.fillStyle = '#ffedcaa6'; fg.fillRect(x + rib * .40, bounds.top - 4, .7, bounds.bottom - bounds.top + 10);
      }
      fg.lineWidth = .65;
      for (let y = bounds.top + 11; y < bounds.bottom; y += 18) {
        fg.strokeStyle = '#ffedbd80'; fg.beginPath(); fg.moveTo(bounds.left, y); fg.lineTo(bounds.right, y); fg.stroke();
        fg.strokeStyle = '#091e3066'; fg.beginPath(); fg.moveTo(bounds.left, y + 1.8); fg.lineTo(bounds.right, y + 1.8); fg.stroke();
      }
      // Warmer interior light pools nearest the heater, keeping the ribs legible.
      const interior = fg.createRadialGradient(amp.cx, amp.cy, 6, amp.cx, amp.cy, bounds.width * .6);
      interior.addColorStop(0, '#ffd29d66'); interior.addColorStop(1, '#e5873200');
      fg.fillStyle = interior; fg.fillRect(0, 0, w, h);
      fg.globalCompositeOperation = 'source-over';
      fg.lineWidth = .95; fg.strokeStyle = '#ffe2ab';
      glyphs.filter(n => !n.isHeater).forEach(n => paintGlyph(fg, n, true));

      depth.g.fillStyle = '#523e2d';
      glyphs.filter(n => !n.isHeater).forEach(n => paintGlyph(depth.g, n));
    }

    function path(context, points, close = false) {
      context.beginPath();
      points.forEach(([x, y], i) => i ? context.lineTo(x, y) : context.moveTo(x, y));
      if (close) context.closePath();
    }
    function surface(context, bitmap, alpha = 1) {
      context.globalAlpha = alpha;
      context.drawImage(bitmap, 0, 0, w, h);
      context.globalAlpha = 1;
    }
    function draw(time) {
      g.clearRect(0, 0, w, h);
      const bob = reduced ? 0 : Math.sin(time * .78) * 3.4 + Math.sin(time * 1.19) * .7;
      const roll = reduced ? 0 : Math.sin(time * .63) * .011 + swell * .012;
      const deckLeft = bounds.left - 17, deckRight = bounds.right + 20;
      const waterY = deckY + 14;
      const pool = g.createRadialGradient(amp.cx, amp.cy, 0, amp.cx, amp.cy, bounds.width * .78);
      pool.addColorStop(0, `rgba(231,145,69,${.075 + heat * .035})`);
      pool.addColorStop(.47, 'rgba(64,108,127,.04)'); pool.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = pool; g.fillRect(0, 0, w, cutoff);

      const s = scene.g;
      s.clearRect(0, 0, w, h);
      s.save(); s.translate(bounds.cx, deckY + bob); s.rotate(roll); s.translate(-bounds.cx, -deckY);
      // Deep floating base, with finely drawn deck planks and illuminated rim.
      path(s, [[deckLeft - 13, deckY + 9], [deckRight + 13, deckY + 9], [deckRight + 10, deckY + 19], [deckLeft - 10, deckY + 19]], true);
      s.fillStyle = '#102532'; s.fill(); s.strokeStyle = '#7d8471'; s.lineWidth = .7; s.stroke();
      path(s, [[deckLeft, deckY], [deckRight, deckY], [deckRight + 13, deckY + 9], [deckLeft - 13, deckY + 9]], true);
      s.fillStyle = '#786042'; s.fill(); s.strokeStyle = '#ddb981'; s.lineWidth = .8; s.stroke();
      for (let x = deckLeft; x < deckRight; x += 9) {
        s.strokeStyle = '#c5a776'; s.lineWidth = .45;
        path(s, [[x, deckY + .5], [x + (x - bounds.cx) * .04, deckY + 8.5]]); s.stroke();
      }
      s.strokeStyle = '#ecc28a'; s.lineWidth = 1;
      path(s, [[deckLeft - 10, deckY + 11], [deckRight + 10, deckY + 11]]); s.stroke();
      for (let step = 8; step >= 1; step--) {
        s.save(); s.translate(step * .65, step * .47); surface(s, depth.canvas); s.restore();
      }
      surface(s, facade.canvas);
      // The original ampersand's upper curl becomes steam; its lower bowl stays
      // the heater. No complete static ampersand or separate smoke is overlaid.
      glyphSteam.draw(s, amp, time, {
        color: '#ffd482', light: '#fff4c0', dark: '#d2482b',
        steamColor: '#c9e4e5', heat, style: 'ribs', glow: 11 + heat * 20
      });
      const furnace = s.createRadialGradient(amp.cx, amp.cy, 0, amp.cx, amp.cy, (amp.right - amp.left) * .77);
      furnace.addColorStop(0, `rgba(255,156,58,${.035 + heat * .06})`); furnace.addColorStop(1, 'rgba(255,100,20,0)');
      s.fillStyle = furnace; s.fillRect(amp.left - 25, amp.top - 25, amp.right - amp.left + 50, amp.bottom - amp.top + 50);
      s.restore();

      // The moving type/deck is mirrored as one object, then broken by water strips.
      g.save();
      g.beginPath(); g.rect(0, waterY - 4, w, Math.max(0, cutoff - waterY + 4)); g.clip();
      const reflectionHeight = Math.min(115, Math.max(0, cutoff - waterY));
      for (let y = 0; y < reflectionHeight; y += 1.6) {
        const sourceY = waterY - y * 1.85;
        if (sourceY < 0) continue;
        const drift = Math.sin(y * .15 + time * 1.2) * (1.1 + y * .037) + Math.sin(y * .054 - time * .8) * 2;
        g.globalAlpha = Math.pow(1 - y / reflectionHeight, 1.6) * .42;
        g.drawImage(scene.canvas, 0, sourceY * dpr, w * dpr, 2.96 * dpr, drift, waterY + y, w, 1.6);
      }
      g.globalAlpha = 1;
      for (let line = 0; line < 25; line++) {
        const y = waterY + line * 4.5;
        if (y > cutoff) break;
        const spread = bounds.width * .55 + line * 8;
        const fade = (1 - line / 26) * .22;
        g.strokeStyle = line % 4 === 0 ? `rgba(230,185,121,${fade})` : `rgba(114,165,184,${fade})`;
        g.lineWidth = line % 4 === 0 ? .75 : .45; g.beginPath();
        for (let x = bounds.cx - spread; x <= bounds.cx + spread; x += 5) {
          const dy = Math.sin(x * .028 + time * .75 + line * .6) * (1 + line * .045);
          if (x === bounds.cx - spread) g.moveTo(x, y + dy); else g.lineTo(x, y + dy);
        }
        g.stroke();
      }
      g.restore();
      surface(g, scene.canvas);
      // Small contact ripples originate at the raft corners instead of floating elsewhere.
      g.strokeStyle = '#b5b79144'; g.lineWidth = .75;
      for (const side of [-1, 1]) {
        const x = bounds.cx + side * (bounds.width * .5 + 16);
        for (let ring = 0; ring < 3; ring++) {
          const progress = reduced ? ring / 3 : (time * .18 + ring / 3) % 1;
          g.globalAlpha = (1 - progress) * .7;
          g.beginPath(); g.ellipse(x, waterY + 4, 13 + progress * 55, 2 + progress * 5, 0, 0, Math.PI * 2); g.stroke();
        }
      }
      g.globalAlpha = 1;
    }

    function move(event) {
      if (!amp || paused || reduced) return;
      hover = event.clientX >= amp.left - 18 && event.clientX <= amp.right + 18 &&
        event.clientY >= amp.top - 15 && event.clientY <= amp.bottom + 15;
      targetSwell = clamp((event.clientX / w - .5) * 2, -1, 1);
    }
    function down(event) { move(event); if (hover && !paused && !reduced) pressed = true; }
    function up() { pressed = false; }
    function leave() { hover = false; pressed = false; targetSwell = 0; }
    function invalidate() { dirty = true; }
    doc.addEventListener('pointermove', move, { passive: true });
    doc.addEventListener('pointerdown', down, { passive: true });
    doc.addEventListener('pointerup', up, { passive: true });
    doc.addEventListener('pointerleave', leave, { passive: true });
    win.addEventListener('resize', invalidate);
    win.addEventListener('scroll', invalidate, { passive: true });
    setup(); draw(0);
    const unsubscribe = onFrame(({ time, dt, paused: frozen }) => {
      if (destroyed) return;
      paused = frozen;
      const resized = dirty;
      if (dirty) setup();
      if (frozen || reduced) {
        // A paused scrub explicitly selects a new absolute frame. Repaint that
        // frame without integrating hover heat or pointer-driven swell.
        const frameTime = reduced ? 0 : time;
        if (resized || frameTime !== lastTime) {
          lastTime = frameTime;
          draw(frameTime);
        }
        return;
      }
      const smoothing = 1 - Math.exp(-dt * 4.2);
      heat += ((pressed ? 1 : hover ? .78 : .22) - heat) * smoothing;
      swell += (targetSwell - swell) * smoothing;
      lastTime = time;
      draw(time);
    });
    return () => {
      destroyed = true; unsubscribe?.(); glyphSteam.dispose();
      doc.removeEventListener('pointermove', move); doc.removeEventListener('pointerdown', down);
      doc.removeEventListener('pointerup', up); doc.removeEventListener('pointerleave', leave);
      win.removeEventListener('resize', invalidate); win.removeEventListener('scroll', invalidate);
      doc.body.classList.remove('ember-ready'); style.remove(); canvas.remove();
    };
  };
})();

;
/* ---- steam-mist.js ---- */
/* Cold-air mist: the exact curl becomes an advected, translucent density field. */
(() => {
  window.SteamRenderers ||= {};
  window.SteamRenderers.mist=(S,options={})=>{
    const surface=S.doc.createElement('canvas');surface.width=600;surface.height=720;
    const gl=surface.getContext('webgl',{alpha:true,premultipliedAlpha:false,antialias:false,preserveDrawingBuffer:true});
    let program,buffer,texture,clock;
    const vertex='attribute vec2 p; varying vec2 uv; void main(){uv=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
    const fragment=`precision highp float;
      varying vec2 uv; uniform float time; uniform sampler2D mask;
      uniform vec4 character; uniform vec3 motion;
      float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
      float fbm(vec2 p){float z=0.,a=.5;for(int j=0;j<5;j++){z+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.7;a*=.5;}return z;}
      float source(vec2 p){return texture2D(mask,vec2(p.x,1.-p.y)).a*step(0.,p.x)*step(p.x,1.)*step(0.,p.y)*step(p.y,1.);}
      void main(){
        vec2 p=vec2(-.25+uv.x*1.9,.8-(uv.y*1.95));
        float rise=clamp((.48-p.y)/1.75,0.,1.);
        vec2 wind=vec2(fbm(p*4.+vec2(time*.03,time*.09)),fbm(p*4.+vec2(8.3,time*.12)))-.5;
        vec2 q=p+wind*(.007+rise*.12);
        float grain=fbm(q*19.+vec2(time*.05,time*.43));
        float material=source(q)*(1.-smoothstep(.14,.48,p.y))*(.10+.8*smoothstep(.28,.72,grain));
        float haze=0.;
        for(int i=1;i<=7;i++){
          float d=float(i)*.004;vec2 drift=vec2(sin(time*.22+p.y*7.)*d,d);
          haze+=source(q+drift+wind*d)*(.043-float(i)*.003);
        }
        float yy=clamp((.3-p.y)/1.5,0.,1.);
        float pt=time*motion.x;
        float center=.74+sin(p.y*5.+pt*.15)*(.015+yy*character.y)+motion.y*pow(yy,1.7);
        float width=.025+yy*character.x;
        float curl=fbm(p*5.+vec2(1.,pt*.15));
        float dist=(p.x-center+(curl-.5)*yy*character.z)/width;
        float envelope=exp(-dist*dist*1.4)*(1.-smoothstep(.05,.31,p.y))*smoothstep(-1.05,-.42,p.y);
        float detail=fbm(p*vec2(11.,8.)+wind*2.+vec2(pt*.03,pt*.28));
        float folds=pow(max(0.,1.-abs(detail-.52)*2.1),motion.z);
        float plume=envelope*folds*(.34+.5*grain)*character.w;
        float density=material+haze*(1.-smoothstep(.08,.4,p.y))+plume;
        float alpha=1.-exp(-density*1.8);
        vec3 color=mix(vec3(.70,.83,.87),vec3(.98,.99,.98),clamp(grain*1.3+wind.x,0.,1.));
        gl_FragColor=vec4(color,alpha);
      }`;
    if(gl){
      const compile=(type,source)=>{const shader=gl.createShader(type);gl.shaderSource(shader,source);gl.compileShader(shader);if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));return shader;};
      const vs=compile(gl.VERTEX_SHADER,vertex),fs=compile(gl.FRAGMENT_SHADER,fragment);
      program=gl.createProgram();gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);gl.deleteShader(vs);gl.deleteShader(fs);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);
      buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]),gl.STATIC_DRAW);
      const loc=gl.getAttribLocation(program,'p');gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
      const mask=S.doc.createElement('canvas');mask.width=mask.height=768;const m=mask.getContext('2d');m.scale(768,768);m.fillStyle='white';m.fill(S.paths.curl);
      texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,mask);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      clock=gl.getUniformLocation(program,'time');
      gl.uniform4f(gl.getUniformLocation(program,'character'),options.width??.22,options.sway??.12,options.turbulence??.29,options.density??1);
      gl.uniform3f(gl.getUniformLocation(program,'motion'),options.speed??1,options.breeze??0,options.folds??5);
    }
    let last=-1;
    return {
      draw(g,t){
        S.body(g);S.root(g,{fadeStart:.40,fadeEnd:.13});
        if(S.reduced){g.save();g.fillStyle=S.ink;g.fill(S.paths.curl);g.restore();return;}
        if(gl){
          if(last!==t){gl.uniform1f(clock,t+7);gl.drawArrays(gl.TRIANGLES,0,6);last=t;}
          g.drawImage(surface,-.25,-1.15,1.9,1.95);
        }else{
          // Smooth canvas fallback remains attached along the same curl.
          for(let i=0;i<140;i++){const u=i/139,p=S.curve(u);S.puff(g,p.x+Math.sin(t*(options.speed??1)*.3+i*.29)*u*.08+(options.breeze??0)*u*u,p.y,.015+u*.095*((options.width??.22)/.22),(1-u)*.15*(options.density??1));}
        }
      },
      dispose(){if(gl){gl.deleteTexture(texture);gl.deleteBuffer(buffer);gl.deleteProgram(program);gl.getExtension('WEBGL_lose_context')?.loseContext();}}
    };
  };
  window.SteamRenderers.mistquiet=S=>window.SteamRenderers.mist(S,{speed:.55,width:.14,sway:.07,turbulence:.16,density:.72,folds:4.2});
  window.SteamRenderers.mistwinter=S=>window.SteamRenderers.mist(S,{speed:.72,width:.36,sway:.14,turbulence:.40,density:1.65,folds:3.6});
  window.SteamRenderers.mistbreeze=S=>window.SteamRenderers.mist(S,{speed:1.1,width:.22,sway:.10,turbulence:.28,density:1.15,folds:4.6,breeze:.65});
})();

;
/* ---- steam-filaments.js ---- */
/* Steam made of tapered vapor ribbons, rooted in the original ampersand curl. */
(() => {
  'use strict';
  window.SteamRenderers ||= {};
  window.SteamRenderers.filaments = S => {
    const count = 30;
    const steps = 68;
    const base = Array.from({ length: steps + 1 }, (_, index) => {
      const u = index / steps;
      const point = S.curve(u);
      const before = S.curve(Math.max(0, u - 0.007));
      const after = S.curve(Math.min(1, u + 0.007));
      const dx = after.x - before.x, dy = after.y - before.y;
      const length = Math.hypot(dx, dy) || 1;
      return { u, x: point.x, y: point.y, nx: -dy / length, ny: dx / length };
    });

    function ribbon(g, points, expansion) {
      g.beginPath();
      for (let i = 0; i < points.length; i++) {
        const p = points[i];
        const previous = points[Math.max(0, i - 1)];
        const next = points[Math.min(points.length - 1, i + 1)];
        const dx = next.x - previous.x, dy = next.y - previous.y;
        const length = Math.hypot(dx, dy) || 1;
        p.nx = -dy / length;
        p.ny = dx / length;
        const x = p.x + p.nx * p.width * expansion;
        const y = p.y + p.ny * p.width * expansion;
        if (i === 0) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
      for (let i = points.length - 1; i >= 0; i--) {
        const p = points[i];
        g.lineTo(p.x - p.nx * p.width * expansion, p.y - p.ny * p.width * expansion);
      }
      g.closePath();
      g.fill();
    }

    return {
      draw(g, time) {
        const t = S.reduced ? 0 : time;
        g.save();
        S.body(g);
        if (S.reduced) {
          g.fillStyle = S.ink;
          g.fill(S.paths.curl);
          g.restore();
          return;
        }
        g.save();
        g.beginPath();
        g.rect(-2, -3, 5, 3.47);
        g.clip();

        const source = base[0], end = base[base.length - 1];
        const vapor = g.createLinearGradient(source.x, source.y, end.x, end.y);
        vapor.addColorStop(0, 'rgba(216,235,230,0.47)');
        vapor.addColorStop(0.18, 'rgba(221,238,233,0.46)');
        vapor.addColorStop(0.48, 'rgba(211,231,232,0.34)');
        vapor.addColorStop(0.78, 'rgba(202,224,230,0.16)');
        vapor.addColorStop(1, 'rgba(202,224,230,0)');
        // A broad, low-density veil gives the separating sheets soft translucent edges.
        for (let index = 15; index < base.length; index += 3) {
          const p = base[index];
          const loose = S.smooth(0.23, 0.65, p.u);
          const fade = 1 - S.smooth(0.7, 1, p.u);
          S.puff(g,
            p.x + Math.sin(p.u * 7 - t * 0.15) * loose * 0.085,
            p.y, 0.03 + loose * 0.13, fade * 0.054, '#d2e5e6');
        }
        g.fillStyle = vapor;

        // Broad feathered shoulders and narrow translucent cores share one moving ribbon.
        // This avoids drawing hard lines or translating a solid ampersand silhouette.
        for (let strand = 0; strand < count; strand++) {
          const seed = strand * 2.399963;
          const sheet = Math.floor(strand / 5);
          const lane = sheet / 5 - 0.5;
          const inner = (strand % 5 - 2) * 0.008;
          const broad = strand % 5 === 0;
          const thickness = broad ? 0.026 : 0.0048 + (strand % 4) * 0.0014;
          const points = base.map(p => {
            const rooted = S.smooth(0.22, 0.58, p.u) * (1 - S.smooth(0.35, 0.47, p.y));
            const widening = 0.02 + rooted * 0.48;
            const wandering = (S.noise(p.u * 3.8 + sheet * 1.9, t * 0.09 + sheet) - 0.5);
            const braid = Math.sin(p.u * 11.5 - t * 0.39 + sheet * 1.7);
            const offset = rooted * (lane * widening + inner + wandering * 0.12 + braid * 0.065);
            const ebb = 0.55 + 0.45 * Math.sin(p.u * 15.5 - t * 0.6 + seed) ** 2;
            const taper = S.smooth(0, 0.05, p.u) * (1 - S.smooth(0.64, 1, p.u));
            return {
              x: p.x + p.nx * offset + rooted * Math.sin(t * 0.15 + sheet * 1.3) * 0.055,
              y: p.y + p.ny * offset,
              width: thickness * taper * ebb * (0.34 + rooted * 0.66),
            };
          });
          for (const [expansion, alpha] of [[3.4, 0.09], [2.35, 0.13], [1.55, 0.2], [1, 0.29]]) {
            g.globalAlpha = alpha * (broad ? 0.68 : 1);
            ribbon(g, points, expansion);
          }
        }

        // A continuous, faint source breath joins all threads to the unchanged lower bowl.
        g.globalAlpha = 1;
        S.puff(g, source.x, source.y - 0.08, 0.048, 0.14, '#dbddd0');
        g.restore();
        S.root(g, { color: S.ink, fadeStart: 0.43, fadeEnd: 0.25, alpha: 1 });
        g.restore();
      },
      dispose() {},
    };
  };
})();

;
/* ---- steam-billows.js ---- */
/* Wet, rolling vapor volumes following the actual curl, with an attached source. */
(() => {
  'use strict';
  window.SteamRenderers ||= {};
  window.SteamRenderers.billows = S => {
    const steps = 48;
    const base = Array.from({ length: steps + 1 }, (_, index) => {
      const u = index / steps;
      const point = S.curve(u);
      const before = S.curve(Math.max(0, u - 0.008));
      const after = S.curve(Math.min(1, u + 0.008));
      const dx = after.x - before.x, dy = after.y - before.y;
      const length = Math.hypot(dx, dy) || 1;
      return { u, x: point.x, y: point.y, nx: -dy / length, ny: dx / length };
    });

    function cloud(g, x, y, radius, alpha, stretch, turn, color) {
      g.save();
      g.translate(x, y);
      g.rotate(turn);
      g.scale(stretch, 1 / Math.sqrt(stretch));
      S.puff(g, 0, 0, radius, alpha, color);
      g.restore();
    }

    return {
      draw(g, time) {
        const t = S.reduced ? 0 : time;
        g.save();
        S.body(g);
        if (S.reduced) {
          g.fillStyle = S.ink;
          g.fill(S.paths.curl);
          g.restore();
          return;
        }
        g.save();
        g.beginPath();
        g.rect(-2, -3, 5, 3.47);
        g.clip();

        // A standing column exists at t=0. Travelling density waves billow through it;
        // nothing spawns as a detached circle or carries away an opaque glyph.
        for (let i = base.length - 1; i >= 0; i--) {
          const p = base[i];
          const rooted = S.smooth(0.25, 0.64, p.u) * (1 - S.smooth(0.35, 0.47, p.y));
          const spread = Math.pow(p.u, 1.1);
          const roll = p.u * 11.5 - t * 0.32;
          const pulse = (0.5 + 0.5 * Math.sin(p.u * 11 - t * 0.42)) ** 2.6;
          const drift = (S.noise(p.u * 3.6, t * 0.062 + 8) - 0.5) * rooted * 0.31;
          const x = p.x + p.nx * drift + Math.sin(t * 0.12 + p.u * 5) * rooted * 0.12;
          const y = p.y + p.ny * drift;
          const radius = 0.022 + rooted * (0.13 + pulse * 0.14) + spread * 0.025;
          const fade = 1 - S.smooth(0.69, 1, p.u);
          const density = (0.135 + pulse * 0.15) * fade;

          // The broad veil connects the denser, rotating lobes into one wet cloud.
          cloud(g, x, y, radius * 1.6, density * 0.72, 1.25, roll * 0.2, '#c6dbdf');
          for (let lobe = 0; lobe < 3; lobe++) {
            const angle = roll + lobe * 2.0944;
            const orbit = radius * (0.48 + 0.27 * Math.sin(p.u * 7 - t * 0.16 + lobe));
            const lx = x + Math.cos(angle) * orbit;
            const ly = y + Math.sin(angle) * orbit * 0.7;
            cloud(g, lx, ly, radius * (0.74 + lobe * 0.12), density, 1.18 + lobe * 0.18, angle, '#e1eae5');
          }
          // Inward-moving shadows of lower density produce soft eddies, not hard outlines.
          cloud(g,
            x + Math.cos(roll + 0.8) * radius * 0.31,
            y + Math.sin(roll + 0.8) * radius * 0.22,
            radius * 0.43, density * 0.49, 1.45, -roll * 0.65, '#eff1e7');
        }

        // Low, warm condensation stays attached while successive upper billows expand.
        const source = base[0];
        const exhale = 0.78 + Math.sin(t * 0.28) * 0.16;
        cloud(g, source.x, source.y - 0.09, 0.049, 0.3 * exhale, 1.3, -0.2, '#e0dfcb');
        cloud(g, source.x + 0.005, source.y - 0.105, 0.043, 0.25, 1.1, 0.5, '#dde8df');
        g.restore();
        S.root(g, { color: S.ink, fadeStart: 0.43, fadeEnd: 0.25, alpha: 1 });
        g.restore();
      },
      dispose() {},
    };
  };
})();

;
/* ---- steam-sublimation.js ---- */
/* Slow sublimation. The exact curl stays rooted; only its material evaporates. */
(() => {
  'use strict';
  window.SteamRenderers ||= {};
  window.SteamRenderers.sublimation = S => {
    const region = { x: .24, y: -.065, width: .71, height: .68 };
    const densityCanvas = S.doc.createElement('canvas');
    densityCanvas.width = 208; densityCanvas.height = 200;
    const density = densityCanvas.getContext('2d');
    const pixels = density.createImageData(densityCanvas.width, densityCanvas.height);
    const material = S.doc.createElement('canvas');
    const resolution = 900;
    material.width = Math.ceil(region.width * resolution);
    material.height = Math.ceil(region.height * resolution);
    const ink = material.getContext('2d');
    const vapor = S.doc.createElement('canvas');
    vapor.width = material.width; vapor.height = material.height;
    const mist = vapor.getContext('2d');
    let lastFrame = null;
    const clamp = n => Math.max(0, Math.min(1, n));
    const mix = (a, b, p) => a + (b - a) * p;
    const fract = n => n - Math.floor(n);
    const seeded = n => fract(Math.sin(n * 127.13 + 41.77) * 43758.5453);
    // CANON: bold/ampersand-outline.js, first contour, upper outer quadratic
    // segments. Font units converted by x/1000, (722-y)/1000.
    const upperEdge = [
      [[.743, 0], [.780, 0], [.808, .012]],
      [[.808, .012], [.836, .024], [.852, .049]],
      [[.852, .049], [.868, .074], [.868, .114]],
      [[.868, .114], [.868, .147], [.8555, .1755]],
      [[.8555, .1755], [.843, .204], [.816, .2285]],
      [[.816, .2285], [.789, .253], [.746, .275]]
    ];
    function edge(u) {
      const position = clamp(u) * upperEdge.length;
      const index = Math.min(upperEdge.length - 1, Math.floor(position));
      const p = position - index, q = 1 - p;
      const [a, b, c] = upperEdge[index];
      return { x: q * q * a[0] + 2 * q * p * b[0] + p * p * c[0],
        y: q * q * a[1] + 2 * q * p * b[1] + p * p * c[1] };
    }

    function build(t) {
      // Absolute-time noise flows through a stationary source silhouette. No
      // rigid translation, repeated ampersand copies, or particle trajectories.
      const frame = S.reduced ? 0 : Math.floor(t * 24) / 24;
      if (lastFrame === frame) return;
      lastFrame = frame;
      for (let py = 0; py < densityCanvas.height; py++) {
        const y = region.y + py / (densityCanvas.height - 1) * region.height;
        const evaporated = 1 - S.smooth(.035, .48, y);
        const solid = S.smooth(.34, .51, y);
        for (let px = 0; px < densityCanvas.width; px++) {
          const x = region.x + px / (densityCanvas.width - 1) * region.width;
          const broad = S.noise(x * 10 + frame * .075, y * 12 + frame * .29);
          const fine = S.noise(x * 24 - frame * .12, y * 26 + frame * .41);
          const micro = S.noise(x * 54 + frame * .18, y * 52 + frame * .55);
          const field = broad * .66 + fine * .30 + micro * .04;
          // Continuous opacity variation gives the upper curl porous, wispy
          // edges; its lower root retains solid material and exact geometry.
          const erosion = S.smooth(.27 + evaporated * .23, .77, field);
          const alpha = mix(.020 + erosion * .58, .96, solid);
          const lightness = clamp(evaporated * .92 + (field - .5) * .12);
          const index = (py * densityCanvas.width + px) * 4;
          pixels.data[index] = mix(48, 233, lightness);
          pixels.data[index + 1] = mix(113, 245, lightness);
          pixels.data[index + 2] = mix(181, 247, lightness);
          pixels.data[index + 3] = alpha * 255;
        }
      }
      density.putImageData(pixels, 0, 0);
      ink.setTransform(1, 0, 0, 1, 0, 0);
      ink.clearRect(0, 0, material.width, material.height);
      ink.setTransform(resolution, 0, 0, resolution, -region.x * resolution, -region.y * resolution);
      ink.save(); ink.clip(S.paths.curl);
      ink.imageSmoothingEnabled = true; ink.imageSmoothingQuality = 'high';
      ink.drawImage(densityCanvas, region.x, region.y, region.width, region.height);
      ink.restore();
      // Extract only the evaporating upper material for a soft fringe; the
      // stationary lower bowl and root never receive a blur.
      mist.setTransform(1, 0, 0, 1, 0, 0);
      mist.clearRect(0, 0, vapor.width, vapor.height);
      mist.drawImage(material, 0, 0);
      mist.globalCompositeOperation = 'destination-in';
      const fade = mist.createLinearGradient(0, (.17 - region.y) * resolution, 0, (.43 - region.y) * resolution);
      fade.addColorStop(0, 'rgba(255,255,255,.9)'); fade.addColorStop(1, 'rgba(255,255,255,0)');
      mist.fillStyle = fade; mist.fillRect(0, 0, vapor.width, vapor.height);
      mist.globalCompositeOperation = 'source-over';
    }

    function draw(g, suppliedTime) {
      const t = S.reduced ? 0 : suppliedTime;
      build(t);
      g.save();
      S.body(g, { color: '#2E6DB4' });
      S.root(g, { color: '#2E6DB4', fadeStart: .49, fadeEnd: .35, alpha: 1 });

      // The mist immediately outside the original upper edge is continuous
      // with its eroding material. Layers broaden density, never move the curl.
      const transform = g.getTransform();
      const screenEm = Math.hypot(transform.a, transform.b);
      g.save();
      g.filter = `blur(${screenEm * .025}px)`;
      g.globalAlpha = .66;
      g.drawImage(vapor, region.x - .02, region.y - .012, region.width + .04, region.height + .018);
      g.filter = `blur(${screenEm * .009}px)`;
      g.globalAlpha = .77;
      g.drawImage(vapor, region.x - .005, region.y - .006, region.width + .01, region.height + .008);
      g.filter = 'none';
      g.restore();
      // Preserve the crisp solid return. Above it, progressively softened
      // material loses the hard cutout edge as its density becomes steam.
      g.save();
      g.beginPath(); g.rect(region.x, .405, region.width, .3); g.clip();
      g.drawImage(material, region.x, region.y, region.width, region.height);
      g.restore();
      g.save();
      g.beginPath(); g.rect(region.x - .06, region.y - .06, region.width + .12, .405 - region.y + .06); g.clip();
      g.filter = `blur(${screenEm * .011}px)`;
      g.drawImage(material, region.x, region.y, region.width, region.height);
      g.restore();

      // A connected, fine mist leaves the upper surface at different rates.
      // Overlapping translucent density patches merge into steam rather than
      // visible particles, while the stationary shape remains readable below.
      const emissions = S.reduced ? 70 : 168;
      for (let i = 0; i < emissions; i++) {
        const seed = seeded(i + 3);
        const phase = S.reduced ? seeded(i + 31) : fract(t * (.061 + seeded(i + 44) * .032) + seeded(i + 31));
        const origin = edge(seed * .89);
        const age = phase;
        const lift = age * (.35 + seed * .26);
        const drift = (S.noise(seed * 21, t * .15 - age * .9) - .5) * (.027 + age * .19)
          + Math.sin(age * Math.PI * 2 + t * .15 + seed * 5) * .05 * age;
        const x = origin.x + drift;
        const y = origin.y - lift;
        const radius = .028 + age * .066 + seeded(i + 9) * .020;
        const envelope = Math.sin(Math.PI * age) * Math.pow(1 - age, .65);
        const alpha = envelope * (.070 + seed * .060);
        S.puff(g, x, y, radius, alpha, '#e5f0f0');
      }
      // Fine connected evaporation seam follows the original upper curl. It
      // supplies visible density at the root of the haze without outlining a
      // second letter or sending a solid cutout into the air.
      for (let i = 0; i < 29; i++) {
        const point = edge(i / 28);
        const flicker = S.reduced ? .5 : S.noise(i * .29, t * .19);
        S.puff(g, point.x, point.y, .025 + flicker * .021,
          .10 + flicker * .060, '#d4e9ed');
      }
      g.restore();
    }
    return {
      draw,
      dispose() {
        densityCanvas.width = densityCanvas.height = 1;
        material.width = material.height = 1;
        vapor.width = vapor.height = 1;
        lastFrame = null;
      }
    };
  };
})();

;
/* ---- steam-forms.js ---- */
/* Four material studies. Source outline: ampersand-outline.js, font units / 1000.
   All other coordinates below are artistic settings, not architectural measurements. */
(() => {
  const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
  const smooth=(a,b,v)=>{const n=clamp((v-a)/(b-a));return n*n*(3-2*n);};
  const hash=(x,y)=>{const v=Math.sin(x*127.1+y*311.7)*43758.5453;return v-Math.floor(v);};
  const noise=(x,y)=>{const ix=Math.floor(x),iy=Math.floor(y),fx=smooth(0,1,x-ix),fy=smooth(0,1,y-iy);return (hash(ix,iy)*(1-fx)+hash(ix+1,iy)*fx)*(1-fy)+(hash(ix,iy+1)*(1-fx)+hash(ix+1,iy+1)*fx)*fy;};
  function paths(){
    const parts=[];let p;
    // CANON: ampersand-outline.js:2. The first closed contour is the S curl.
    for(const [op,...v] of AmpersandOutline.commands){
      if(op==='M'){p=new Path2D();p.moveTo(v[0]/1000,(722-v[1])/1000);}
      else if(op==='L')p.lineTo(v[0]/1000,(722-v[1])/1000);
      else if(op==='Q')p.quadraticCurveTo(v[0]/1000,(722-v[1])/1000,v[2]/1000,(722-v[3])/1000);
      else if(op==='C')p.bezierCurveTo(v[0]/1000,(722-v[1])/1000,v[2]/1000,(722-v[3])/1000,v[4]/1000,(722-v[5])/1000);
      else if(op==='Z'){p.closePath();parts.push(p);}
    }
    const full=new Path2D();parts.forEach(p=>full.addPath(p));return {curl:parts[0],body:parts[1],full};
  }
  // Artistic flow guide follows the source S, then continues into air.
  const knots=[[.421,.566],[.338,.524],[.342,.437],[.449,.362],[.611,.302],[.776,.222],[.85,.11],[.786,.012],[.67,.04],[.68,-.12],[.78,-.32],[.71,-.56],[.57,-.81],[.66,-1.08]];
  function curve(u){
    const v=clamp(u)*(knots.length-1),i=Math.min(knots.length-2,Math.floor(v)),t=v-i;
    const a=knots[Math.max(0,i-1)],b=knots[i],c=knots[i+1],d=knots[Math.min(knots.length-1,i+2)];
    const out=k=>.5*((2*b[k])+(-a[k]+c[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t*t+(-a[k]+3*b[k]-3*c[k]+d[k])*t*t*t);
    return {x:out(0),y:out(1)};
  }
  const palettes={
    mist:{background:'radial-gradient(ellipse at 57% 32%,#213d4c 0%,#10212e 55%,#0a1724 100%)',words:'#80a4bb',ink:'#d6ac77'},
    filaments:{background:'radial-gradient(ellipse at 55% 30%,#243549,#101e31 68%,#0c1624)',words:'#849ab7',ink:'#dbb784'},
    billows:{background:'radial-gradient(ellipse at 52% 35%,#263b3b,#112626 60%,#0a1a20)',words:'#7ea6a9',ink:'#d0a173'},
    sublimation:{background:'radial-gradient(ellipse at 56% 34%,#173e59,#102840 63%,#0a1a2c)',words:'#7faccb',ink:'#2E6DB4'}
  };
  for(const id of ['mistquiet','mistwinter','mistbreeze'])palettes[id]={...palettes.mist};
  function create(K,palette){
    const S={doc:K.doc,win:K.win,reduced:K.reduced,paths:paths(),smooth,noise,curve,clamp,ink:palette.ink};
    S.body=(g,options={})=>{
      const color=options.color||palette.ink;
      g.save();const gradient=g.createLinearGradient(0,.74,0,0);gradient.addColorStop(0,color);gradient.addColorStop(1,'#ead2ac');
      g.fillStyle=options.color?color:gradient;g.fill(S.paths.body);g.restore();
    };
    S.root=(g,{color=palette.ink,fadeStart=.36,fadeEnd=.08,alpha=1}={})=>{
      g.save();g.globalAlpha*=alpha;
      const grad=g.createLinearGradient(0,fadeEnd,0,fadeStart);
      grad.addColorStop(0,color+'00');grad.addColorStop(.6,color+'66');grad.addColorStop(1,color);
      g.fillStyle=grad;g.fill(S.paths.curl);g.restore();
    };
    const sprites=new Map();
    S.puff=(g,x,y,r,alpha,color='#e5f4f5')=>{
      if(r<=0||alpha<=0)return;
      if(!sprites.has(color)){
        const c=K.doc.createElement('canvas');c.width=c.height=128;const q=c.getContext('2d'),gradient=q.createRadialGradient(64,64,0,64,64,64);
        gradient.addColorStop(0,color+'b8');gradient.addColorStop(.25,color+'85');gradient.addColorStop(.55,color+'38');gradient.addColorStop(1,color+'00');q.fillStyle=gradient;q.fillRect(0,0,128,128);sprites.set(color,c);
      }
      g.save();g.globalAlpha*=clamp(alpha);g.drawImage(sprites.get(color),x-r,y-r,r*2,r*2);g.restore();
    };
    return S;
  }
  window.SteamForms={create};
  window.BoldEffects ||= {};
  for(const id of Object.keys(palettes))window.BoldEffects[id]=ctx=>{
    const palette=palettes[id],K=FloatArt.create(ctx,{background:palette.background,copy:'#b4c9d7',form:'rgba(35,68,90,.14)',border:'#456276'}),S=create(K,palette);
    const effect=window.SteamRenderers[id](S);
    K.canvas.dataset.steam=id;
    K.loop(({time})=>{
      const g=K.c;g.clearRect(0,0,K.width,K.height);
      K.text(g,{fill:palette.words,which:'words'});
      const a=K.amp;g.save();g.translate(a.x,a.y-a.size*.722);g.scale(a.size,a.size);
      if(ctx.reduced){g.fillStyle=palette.ink;g.fill(S.paths.full);}
      else{
        effect.draw(g,time);
        // Fixed material at the attachment, and the complete original body.
        // No vapor compositing is allowed to make these anchor regions flutter.
        g.save();g.beginPath();g.rect(-.25,.48,1.75,.4);g.clip();g.fillStyle=palette.ink;g.fill(S.paths.curl);g.restore();
        S.body(g,{color:palette.ink});
      }
      g.restore();
      const b=K.box;g.save();g.fillStyle='#668c9e';g.globalAlpha=.55;g.fillRect(b.left,b.bottom+16,Math.min(110,b.width*.27),1);g.restore();
    });
    return ()=>{effect.dispose?.();K.cleanup();};
  };
})();

;
/* ---- linehouse-heater.js ---- */
/* The selected Cold-air Mist, mounted as the Linehouse's rooted heater.
   Colour, glow and rib settings are proposed visual treatments. */
(() => {
  'use strict';
  window.LinehouseHeater = {
    create(K, ctx) {
      const reduced = Boolean(ctx.reduced);
      const S = window.SteamForms.create(K, { ink: '#f2b26e' });
      const variants = new Set(['mist', 'mistquiet', 'mistwinter', 'mistbreeze']);
      const normalizeVariant = id => variants.has(id) &&
        typeof window.SteamRenderers[id] === 'function' ? id : 'mist';
      let variant = normalizeVariant(ctx.steamVariant);
      // One instance retains the existing renderer's own absolute-time shader.
      // Reduced motion needs no shader or animated vapor at all.
      let mist = reduced ? null : window.SteamRenderers[variant](S);
      K.canvas.dataset.steamVariant = variant;
      let disposed = false;

      function setVariant(id) {
        if (disposed) return variant;
        const next = normalizeVariant(id);
        if (next === variant) return variant;
        mist?.dispose();
        mist = null;
        variant = next;
        if (!reduced) mist = window.SteamRenderers[variant](S);
        K.canvas.dataset.steamVariant = variant;
        // Scene time and pose remain owned by the existing K.loop. Its next
        // frame paints this renderer at the same time, including when paused.
        return variant;
      }

      function material(g) {
        // CANON: ampersand-outline.js:2; normalized ink extends from 0 to .736.
        const heat = g.createLinearGradient(0, .025, 0, .736);
        heat.addColorStop(0, '#aebfc5');
        heat.addColorStop(.29, '#d8bc99');
        heat.addColorStop(.57, '#ffcf8a');
        heat.addColorStop(.78, '#ffb35f');
        heat.addColorStop(1, '#eb8b42');
        return heat;
      }

      function draw(g, t) {
        if (disposed) return;
        const a = K.amp;
        if (!a || !(a.size > 0)) return;
        g.save();
        // CANON: ampersand-outline.js:2, yMax=722, unitsPerEm=1000.
        // Caller has already applied K.rigid; keep the heater on that structure.
        g.translate(a.x, a.y - a.size * .722);
        g.scale(a.size, a.size);
        const heat = material(g);
        const transform = g.getTransform();
        const screenEm = Math.hypot(transform.a, transform.b);

        if (reduced) {
          g.fillStyle = heat;
          g.fill(S.paths.full);
          g.restore();
          return;
        }

        // Use the current selected mist exactly as implemented by the shared
        // renderer. No older floating-cutout effect or substitute smoke layer.
        mist.draw(g, t);

        // The real body receives a restrained furnace glow. Repainting after
        // vapor restores both its exact silhouette and its steady attachment.
        g.save();
        g.fillStyle = heat;
        g.shadowColor = 'rgba(255,150,60,.38)';
        g.shadowBlur = screenEm * .029;
        g.fill(S.paths.body);
        g.restore();

        // Shared steam-study attachment boundary: the original lower return
        // remains solid, fixed to the body, and warmed by the same material.
        g.save();
        g.beginPath(); g.rect(-.25, .48, 1.75, .4); g.clip();
        g.fillStyle = heat;
        g.fill(S.paths.curl);
        g.restore();

        // Very fine heat ribs sit inside the lower bowl only. They do not add
        // to, move, or replace any part of the original ampersand contour.
        g.save();
        g.clip(S.paths.body);
        g.beginPath(); g.rect(-.1, .46, 1.2, .3); g.clip();
        g.strokeStyle = 'rgba(138,71,28,.16)';
        g.lineWidth = .0025;
        g.beginPath();
        for (let y = .49; y < .74; y += .028) {
          g.moveTo(.02, y); g.lineTo(.68, y);
        }
        g.stroke();
        g.restore();
        g.restore();
      }

      return {
        draw,
        setVariant,
        dispose() {
          if (disposed) return;
          disposed = true;
          mist?.dispose();
          mist = null;
        }
      };
    }
  };
})();

;
/* ---- kyc-panorama.js ---- */
/* Generated vector routes. Source and method: kyc-pier-panorama.md. */
window.KycPanorama={"source":"kyc-pier-panorama.png","sourceWidth":2171,"sourceHeight":724,"strokes":[{"kind":"ridge","points":[[0,-0.775411],[0,-0.778739],[0.002764,-0.778739],[0.002764,-0.775411],[0.012437,-0.778739],[0.0152,-0.762098],[0.019807,-0.765426],[0.02211,-0.755442],[0.024873,-0.752113],[0.025334,-0.745457],[0.024873,-0.742129],[0.02257,-0.742129],[0.02211,-0.745457],[0.021649,-0.742129],[0.018885,-0.742129],[0.018425,-0.745457],[0.009673,-0.748785],[0.008291,-0.742129],[0.006449,-0.742129],[0.005988,-0.745457],[0.004606,-0.742129],[0.002303,-0.752113],[0.002303,-0.755442],[0.001382,-0.755442]]},{"kind":"ridge","points":[[0,-0.492511],[0.000461,-0.49584],[0.001842,-0.492511],[0.001842,-0.489183],[0.003224,-0.489183],[0.003685,-0.479199],[0.005527,-0.479199],[0.006449,-0.47587],[0.006449,-0.469214],[0.008752,-0.469214],[0.008752,-0.472542],[0.011976,-0.469214],[0.012897,-0.465886],[0.012437,-0.445916],[0.0152,-0.442588],[0.015661,-0.435932],[0.017964,-0.435932],[0.018425,-0.442588],[0.019346,-0.442588],[0.019346,-0.449244],[0.018425,-0.449244]]},{"kind":"ridge","points":[[0.005988,-0.545763],[0.005527,-0.519137],[0.004606,-0.519137],[0.004606,-0.525794],[0.006449,-0.525794],[0.006909,-0.529122]]},{"kind":"ridge","points":[[0.006449,-0.469214],[0.001382,-0.469214],[0.000921,-0.465886]]},{"kind":"ridge","points":[[0.008291,-0.469214],[0.00783,-0.459229],[0.002764,-0.459229]]},{"kind":"ridge","points":[[0.010134,-0.55242],[0.011976,-0.555748],[0.012897,-0.549091],[0.014279,-0.549091],[0.0152,-0.555748],[0.018425,-0.555748],[0.019807,-0.565733],[0.021649,-0.565733],[0.02211,-0.559076],[0.025334,-0.562404],[0.026255,-0.555748],[0.025795,-0.542435]]},{"kind":"ridge","points":[[0.010134,-0.55242],[0.009673,-0.529122],[0.012437,-0.529122],[0.012897,-0.522466],[0.0152,-0.522466],[0.015661,-0.525794],[0.016582,-0.522466],[0.019807,-0.522466],[0.019807,-0.515809],[0.020728,-0.512481]]},{"kind":"ridge","points":[[0.010134,-0.55242],[0.009212,-0.559076],[0.00783,-0.559076],[0.00783,-0.55242],[0.006909,-0.545763],[0.005067,-0.545763]]},{"kind":"ridge","points":[[0.012437,-0.445916],[0.010594,-0.442588],[0.010594,-0.445916],[0.008291,-0.452573],[0.005067,-0.43926],[0.000921,-0.43926],[0.000461,-0.442588],[0,-0.43926]]},{"kind":"ridge","points":[[0.019346,-0.442588],[0.019807,-0.432603],[0.023952,-0.432603]]},{"kind":"ridge","points":[[0.020728,-0.522466],[0.02211,-0.522466],[0.02257,-0.515809],[0.024413,-0.515809],[0.024873,-0.522466],[0.025795,-0.522466],[0.030861,-0.509153],[0.034546,-0.509153],[0.034086,-0.49584],[0.036849,-0.49584],[0.036849,-0.499168],[0.038692,-0.502496],[0.042837,-0.49584],[0.043759,-0.502496],[0.04514,-0.502496],[0.046983,-0.49584],[0.048825,-0.49584],[0.049747,-0.479199],[0.046522,-0.479199],[0.046522,-0.482527],[0.04468,-0.489183],[0.040995,-0.482527],[0.041456,-0.49584]]},{"kind":"ridge","points":[[0.020728,-0.432603],[0.021188,-0.422619],[0.023031,-0.422619],[0.023491,-0.425947],[0.025334,-0.425947],[0.025795,-0.422619],[0.031783,-0.425947],[0.033164,-0.422619],[0.035468,-0.429275]]},{"kind":"ridge","points":[[0.025334,-0.745457],[0.033164,-0.745457],[0.033164,-0.752113],[0.034086,-0.755442],[0.036389,-0.755442],[0.040995,-0.768755],[0.042377,-0.75877],[0.04468,-0.752113],[0.046522,-0.752113],[0.048825,-0.745457],[0.051589,-0.745457],[0.05205,-0.738801],[0.055735,-0.742129],[0.060801,-0.725488],[0.065408,-0.728816],[0.065868,-0.722159],[0.068171,-0.722159],[0.068632,-0.718831],[0.080147,-0.715503],[0.080147,-0.708846],[0.079226,-0.708846],[0.079226,-0.715503]]},{"kind":"ridge","points":[[0.026255,-0.545763],[0.029019,-0.542435],[0.02948,-0.55242],[0.030861,-0.55242],[0.031322,-0.542435],[0.035007,-0.542435],[0.035468,-0.539107],[0.039152,-0.539107],[0.040074,-0.542435],[0.041456,-0.53245],[0.042377,-0.53245],[0.045601,-0.539107],[0.048825,-0.535778],[0.050668,-0.549091],[0.051589,-0.542435],[0.051589,-0.535778],[0.053892,-0.522466],[0.053892,-0.509153],[0.055274,-0.509153]]},{"kind":"ridge","points":[[0.028098,-0.708846],[0.029019,-0.708846],[0.030401,-0.698862],[0.033625,-0.698862],[0.036389,-0.705518],[0.03731,-0.698862],[0.039152,-0.70219]]},{"kind":"ridge","points":[[0.028098,-0.515809],[0.028098,-0.505824],[0.02948,-0.499168],[0.031783,-0.502496],[0.031783,-0.509153]]},{"kind":"ridge","points":[[0.033164,-0.745457],[0.033164,-0.742129],[0.038692,-0.742129],[0.039152,-0.745457]]},{"kind":"ridge","points":[[0.033164,-0.422619],[0.033164,-0.41929],[0.039613,-0.415962],[0.039613,-0.409306],[0.03731,-0.405978]]},{"kind":"ridge","points":[[0.042377,-0.738801],[0.041916,-0.745457],[0.040995,-0.742129],[0.040995,-0.738801],[0.043759,-0.738801],[0.045601,-0.732144],[0.048365,-0.732144],[0.05205,-0.738801]]},{"kind":"ridge","points":[[0.046983,-0.405978],[0.046062,-0.409306],[0.042377,-0.409306],[0.042377,-0.415962],[0.04468,-0.425947],[0.046062,-0.422619],[0.048825,-0.425947],[0.048825,-0.41929],[0.051589,-0.412634],[0.05251,-0.412634],[0.05251,-0.415962],[0.054813,-0.422619],[0.058498,-0.405978],[0.062183,-0.409306],[0.062644,-0.399321],[0.05942,-0.399321],[0.05942,-0.405978]]},{"kind":"ridge","points":[[0.048365,-0.685549],[0.05251,-0.678892],[0.053432,-0.668908]]},{"kind":"ridge","points":[[0.049286,-0.405978],[0.05251,-0.399321],[0.058038,-0.399321],[0.058498,-0.405978]]},{"kind":"ridge","points":[[0.054813,-0.519137],[0.057117,-0.512481],[0.058959,-0.515809],[0.061262,-0.499168],[0.062183,-0.499168],[0.062644,-0.505824],[0.063565,-0.505824],[0.064947,-0.49584],[0.065868,-0.49584],[0.066789,-0.502496],[0.068171,-0.502496],[0.068632,-0.499168],[0.068632,-0.482527],[0.069553,-0.479199],[0.072317,-0.479199],[0.072778,-0.485855],[0.074159,-0.489183],[0.078766,-0.489183],[0.078766,-0.492511],[0.084293,-0.489183]]},{"kind":"ridge","points":[[0.058498,-0.53245],[0.056195,-0.529122],[0.054813,-0.519137],[0.053892,-0.519137]]},{"kind":"ridge","points":[[0.05988,-0.469214],[0.060341,-0.462557],[0.062183,-0.462557],[0.062644,-0.452573],[0.064486,-0.452573],[0.064947,-0.449244],[0.068171,-0.452573],[0.068632,-0.462557]]},{"kind":"ridge","points":[[0.062644,-0.402649],[0.064026,-0.402649],[0.064026,-0.409306],[0.066789,-0.412634],[0.066789,-0.415962],[0.070014,-0.415962],[0.070935,-0.41929],[0.072778,-0.412634],[0.072778,-0.395993],[0.066789,-0.392665],[0.066789,-0.395993],[0.064486,-0.395993],[0.064026,-0.402649]]},{"kind":"ridge","points":[[0.064026,-0.725488],[0.064026,-0.715503],[0.058498,-0.712175],[0.056195,-0.705518],[0.056195,-0.70219],[0.053892,-0.70219]]},{"kind":"ridge","points":[[0.068632,-0.455901],[0.072317,-0.452573],[0.072778,-0.445916],[0.071856,-0.442588],[0.071856,-0.445916],[0.070935,-0.445916],[0.070935,-0.452573]]},{"kind":"ridge","points":[[0.071856,-0.622312],[0.072778,-0.622312],[0.073238,-0.615656],[0.076002,-0.612328],[0.077384,-0.599015],[0.078766,-0.595687]]},{"kind":"ridge","points":[[0.072778,-0.445916],[0.07462,-0.445916],[0.074159,-0.429275],[0.075081,-0.422619],[0.076002,-0.422619],[0.076002,-0.41929],[0.077384,-0.422619],[0.081069,-0.41929],[0.081529,-0.425947],[0.08245,-0.425947],[0.08245,-0.432603],[0.079226,-0.429275],[0.078766,-0.435932],[0.077384,-0.43926]]},{"kind":"ridge","points":[[0.073238,-0.522466],[0.07462,-0.522466],[0.075541,-0.515809],[0.076462,-0.515809],[0.076462,-0.512481],[0.077844,-0.512481],[0.079687,-0.505824],[0.082911,-0.505824],[0.082911,-0.515809],[0.077844,-0.515809],[0.077844,-0.512481]]},{"kind":"ridge","points":[[0.076923,-0.512481],[0.076462,-0.505824],[0.072778,-0.502496],[0.072778,-0.505824],[0.070474,-0.505824],[0.069093,-0.515809],[0.064486,-0.515809],[0.063105,-0.512481],[0.063105,-0.505824]]},{"kind":"ridge","points":[[0.078766,-0.489183],[0.079687,-0.482527],[0.079687,-0.472542],[0.079226,-0.469214],[0.077384,-0.469214],[0.077384,-0.455901],[0.075541,-0.455901],[0.074159,-0.462557],[0.071856,-0.462557],[0.071856,-0.465886],[0.06725,-0.462557],[0.064486,-0.472542],[0.061262,-0.47587],[0.060341,-0.485855],[0.058959,-0.489183],[0.056656,-0.489183],[0.054353,-0.482527],[0.05205,-0.485855],[0.05205,-0.479199],[0.052971,-0.472542],[0.057577,-0.47587],[0.058959,-0.469214],[0.060801,-0.469214]]},{"kind":"ridge","points":[[0.079687,-0.479199],[0.086135,-0.479199],[0.087978,-0.47587],[0.088439,-0.469214],[0.092584,-0.469214],[0.093505,-0.47587],[0.095348,-0.472542],[0.095808,-0.465886],[0.098572,-0.465886],[0.099033,-0.462557],[0.102718,-0.459229]]},{"kind":"ridge","points":[[0.080147,-0.712175],[0.085214,-0.708846],[0.085214,-0.705518],[0.086596,-0.70219],[0.09719,-0.70219],[0.097651,-0.705518],[0.102718,-0.705518],[0.106403,-0.712175],[0.111009,-0.692205],[0.112391,-0.692205],[0.113312,-0.685549],[0.115615,-0.682221],[0.116997,-0.672236],[0.124827,-0.658923]]},{"kind":"ridge","points":[[0.081069,-0.41929],[0.081069,-0.412634],[0.08199,-0.409306],[0.083372,-0.409306],[0.083372,-0.415962],[0.087517,-0.412634],[0.087517,-0.399321],[0.088439,-0.395993],[0.090742,-0.395993],[0.090742,-0.402649],[0.088899,-0.409306],[0.08936,-0.415962],[0.093045,-0.415962],[0.093966,-0.412634],[0.093966,-0.395993],[0.09719,-0.395993],[0.09719,-0.399321],[0.098111,-0.399321],[0.100875,-0.379352],[0.100875,-0.369367],[0.091663,-0.369367],[0.091202,-0.372695]]},{"kind":"ridge","points":[[0.08245,-0.429275],[0.087057,-0.425947],[0.087057,-0.435932],[0.084754,-0.435932],[0.084293,-0.429275]]},{"kind":"ridge","points":[[0.090281,-0.522466],[0.087978,-0.519137],[0.087057,-0.525794],[0.085675,-0.525794],[0.084293,-0.515809],[0.084293,-0.512481],[0.08936,-0.505824],[0.08936,-0.49584],[0.084754,-0.49584],[0.083372,-0.499168],[0.082911,-0.505824]]},{"kind":"ridge","points":[[0.090742,-0.502496],[0.090742,-0.49584],[0.091202,-0.49584],[0.090742,-0.482527],[0.088899,-0.482527],[0.088439,-0.49584]]},{"kind":"ridge","points":[[0.091202,-0.505824],[0.095808,-0.502496],[0.095808,-0.499168],[0.10456,-0.49584],[0.105942,-0.489183],[0.107324,-0.492511],[0.107324,-0.49584],[0.108706,-0.492511],[0.11193,-0.49584]]},{"kind":"ridge","points":[[0.091202,-0.492511],[0.093505,-0.492511],[0.095808,-0.482527],[0.099033,-0.482527],[0.099493,-0.489183],[0.100415,-0.489183],[0.100415,-0.47587],[0.107784,-0.479199],[0.111009,-0.469214],[0.116076,-0.465886],[0.116997,-0.459229]]},{"kind":"ridge","points":[[0.09719,-0.678892],[0.098572,-0.678892],[0.098572,-0.675564],[0.102257,-0.678892],[0.102257,-0.675564],[0.104099,-0.672236],[0.109166,-0.672236],[0.111469,-0.665579]]},{"kind":"ridge","points":[[0.101796,-0.529122],[0.101796,-0.519137],[0.105021,-0.515809],[0.105942,-0.502496],[0.107784,-0.502496],[0.109166,-0.505824],[0.109166,-0.509153],[0.11193,-0.505824]]},{"kind":"ridge","points":[[0.104099,-0.47587],[0.10456,-0.459229],[0.107324,-0.455901],[0.107324,-0.459229],[0.108706,-0.462557],[0.11193,-0.452573],[0.11193,-0.449244],[0.112851,-0.449244]]},{"kind":"ridge","points":[[0.105481,-0.505824],[0.100415,-0.509153],[0.099493,-0.505824],[0.099493,-0.499168]]},{"kind":"ridge","points":[[0.107324,-0.53245],[0.113312,-0.53245],[0.113772,-0.529122],[0.11976,-0.529122],[0.120221,-0.53245],[0.121603,-0.529122],[0.122985,-0.535778],[0.127591,-0.522466],[0.128052,-0.509153],[0.125749,-0.509153],[0.125288,-0.512481],[0.125749,-0.525794]]},{"kind":"ridge","points":[[0.107324,-0.53245],[0.107784,-0.519137],[0.111009,-0.519137],[0.11193,-0.515809],[0.11193,-0.49584],[0.113772,-0.499168],[0.114233,-0.49584],[0.118839,-0.49584],[0.120221,-0.492511]]},{"kind":"ridge","points":[[0.107324,-0.53245],[0.105942,-0.539107],[0.10456,-0.529122],[0.101336,-0.529122],[0.100415,-0.535778],[0.099493,-0.529122],[0.099493,-0.519137],[0.090281,-0.519137],[0.090281,-0.529122],[0.099493,-0.529122]]},{"kind":"ridge","points":[[0.109627,-0.482527],[0.116076,-0.479199],[0.1193,-0.469214],[0.120682,-0.469214],[0.121603,-0.485855],[0.123445,-0.482527]]},{"kind":"ridge","points":[[0.11193,-0.509153],[0.114694,-0.509153],[0.114694,-0.505824],[0.116536,-0.509153],[0.118839,-0.505824],[0.1193,-0.509153],[0.121142,-0.502496],[0.122985,-0.502496],[0.123445,-0.505824],[0.123906,-0.502496],[0.128512,-0.502496],[0.128973,-0.49584],[0.131276,-0.49584],[0.131737,-0.492511],[0.136343,-0.492511]]},{"kind":"ridge","points":[[0.112851,-0.662251],[0.115615,-0.655595],[0.11976,-0.655595],[0.124827,-0.642282]]},{"kind":"ridge","points":[[0.117457,-0.445916],[0.11976,-0.449244],[0.120682,-0.442588],[0.122985,-0.442588],[0.124367,-0.432603],[0.124367,-0.425947],[0.123445,-0.425947]]},{"kind":"ridge","points":[[0.120682,-0.469214],[0.121603,-0.462557],[0.123445,-0.462557],[0.123445,-0.459229],[0.124827,-0.455901],[0.128512,-0.455901],[0.129433,-0.452573],[0.130355,-0.445916],[0.129894,-0.435932],[0.129894,-0.415962],[0.130355,-0.412634],[0.131737,-0.415962],[0.131276,-0.43926],[0.132658,-0.442588],[0.13404,-0.43926],[0.134961,-0.429275],[0.138185,-0.429275],[0.138646,-0.425947],[0.138185,-0.415962],[0.139106,-0.412634],[0.139567,-0.399321]]},{"kind":"ridge","points":[[0.125749,-0.638954],[0.128973,-0.638954],[0.130815,-0.635625],[0.130815,-0.632297],[0.132658,-0.632297]]},{"kind":"ridge","points":[[0.134961,-0.542435],[0.136803,-0.515809],[0.138185,-0.515809],[0.139567,-0.522466],[0.142791,-0.519137],[0.145094,-0.512481],[0.144634,-0.502496],[0.148779,-0.499168],[0.150161,-0.492511],[0.152464,-0.492511],[0.152464,-0.485855],[0.154307,-0.485855],[0.15661,-0.479199],[0.15661,-0.469214],[0.157992,-0.469214],[0.158913,-0.47587],[0.162598,-0.472542]]},{"kind":"ridge","points":[[0.135882,-0.525794],[0.133118,-0.522466],[0.132197,-0.529122],[0.131276,-0.522466],[0.128973,-0.522466],[0.128052,-0.515809]]},{"kind":"ridge","points":[[0.138185,-0.515809],[0.138646,-0.502496],[0.136343,-0.49584],[0.136343,-0.489183],[0.137725,-0.485855],[0.140488,-0.489183],[0.14187,-0.479199],[0.142791,-0.479199],[0.142791,-0.482527],[0.146937,-0.482527],[0.146937,-0.479199],[0.148779,-0.47587],[0.148779,-0.472542],[0.150161,-0.47587]]},{"kind":"ridge","points":[[0.138646,-0.422619],[0.14187,-0.41929],[0.142791,-0.412634],[0.142791,-0.402649],[0.151543,-0.405978],[0.152004,-0.395993],[0.152925,-0.395993],[0.153846,-0.389336],[0.153846,-0.376023],[0.152004,-0.376023],[0.152004,-0.369367],[0.152925,-0.366039],[0.155689,-0.366039],[0.15707,-0.359382],[0.158913,-0.362711],[0.161216,-0.359382],[0.161216,-0.376023],[0.162137,-0.379352],[0.163519,-0.376023],[0.163519,-0.372695],[0.167665,-0.376023],[0.168125,-0.362711],[0.169047,-0.359382],[0.17135,-0.359382],[0.17135,-0.362711],[0.174574,-0.359382],[0.174574,-0.349398],[0.17181,-0.352726],[0.17135,-0.359382]]},{"kind":"ridge","points":[[0.140028,-0.389336],[0.143713,-0.389336],[0.146016,-0.38268],[0.148319,-0.38268],[0.150622,-0.372695],[0.152004,-0.372695]]},{"kind":"ridge","points":[[0.141409,-0.535778],[0.142331,-0.545763],[0.144634,-0.542435],[0.144634,-0.529122],[0.143252,-0.529122],[0.142791,-0.519137]]},{"kind":"ridge","points":[[0.142791,-0.479199],[0.143713,-0.469214],[0.146016,-0.472542],[0.148779,-0.459229]]},{"kind":"ridge","points":[[0.144173,-0.469214],[0.144173,-0.462557],[0.145555,-0.452573],[0.147858,-0.445916]]},{"kind":"ridge","points":[[0.144634,-0.53245],[0.148319,-0.515809],[0.148319,-0.509153],[0.145094,-0.509153]]},{"kind":"ridge","points":[[0.148319,-0.512481],[0.14924,-0.512481],[0.152004,-0.499168],[0.154307,-0.502496],[0.157531,-0.492511],[0.159834,-0.492511],[0.160295,-0.489183],[0.162137,-0.492511]]},{"kind":"ridge","points":[[0.150161,-0.452573],[0.151543,-0.449244],[0.155689,-0.452573],[0.15661,-0.445916],[0.158452,-0.445916],[0.158913,-0.452573],[0.163058,-0.449244]]},{"kind":"ridge","points":[[0.153846,-0.379352],[0.15707,-0.379352],[0.157992,-0.386008],[0.159834,-0.386008],[0.161216,-0.376023]]},{"kind":"ridge","points":[[0.155689,-0.429275],[0.157992,-0.435932],[0.158913,-0.432603],[0.158913,-0.425947],[0.160295,-0.425947]]},{"kind":"ridge","points":[[0.160295,-0.47587],[0.160295,-0.465886],[0.16398,-0.462557],[0.16398,-0.452573],[0.163058,-0.449244],[0.163058,-0.442588],[0.165822,-0.442588],[0.166283,-0.445916],[0.165822,-0.452573],[0.16398,-0.455901]]},{"kind":"ridge","points":[[0.160755,-0.489183],[0.160755,-0.485855],[0.163519,-0.485855],[0.16444,-0.479199],[0.169507,-0.479199],[0.169968,-0.482527],[0.169968,-0.485855],[0.168586,-0.485855]]},{"kind":"ridge","points":[[0.165822,-0.595687],[0.166743,-0.58903],[0.169047,-0.585702],[0.169047,-0.582374],[0.17181,-0.582374],[0.173653,-0.575717],[0.177338,-0.572389],[0.17918,-0.562404],[0.183326,-0.562404],[0.183326,-0.559076],[0.184708,-0.559076],[0.184708,-0.555748],[0.185629,-0.555748],[0.188392,-0.542435],[0.191617,-0.542435],[0.191617,-0.539107],[0.195302,-0.529122],[0.197144,-0.529122],[0.198526,-0.522466],[0.200368,-0.522466],[0.202672,-0.515809],[0.20866,-0.515809],[0.212345,-0.505824],[0.214187,-0.492511],[0.216029,-0.492511],[0.218333,-0.485855],[0.221096,-0.485855],[0.221557,-0.482527],[0.225242,-0.482527],[0.225702,-0.485855],[0.229848,-0.469214],[0.236297,-0.462557],[0.236297,-0.459229],[0.237218,-0.459229],[0.238139,-0.465886],[0.239521,-0.455901],[0.241363,-0.459229],[0.242745,-0.452573],[0.244588,-0.452573],[0.245048,-0.455901],[0.250576,-0.43926],[0.252879,-0.43926],[0.254721,-0.429275],[0.257946,-0.425947],[0.260709,-0.415962],[0.264855,-0.415962],[0.265776,-0.409306],[0.26854,-0.402649],[0.26854,-0.392665],[0.266697,-0.392665]]},{"kind":"ridge","points":[[0.165822,-0.442588],[0.166283,-0.432603],[0.168586,-0.432603],[0.169507,-0.425947],[0.170889,-0.425947],[0.170889,-0.429275],[0.172731,-0.432603],[0.173653,-0.425947],[0.175035,-0.425947]]},{"kind":"ridge","points":[[0.166283,-0.449244],[0.167665,-0.449244],[0.168586,-0.442588],[0.172271,-0.445916],[0.173192,-0.43926],[0.175035,-0.43926],[0.176877,-0.425947],[0.178719,-0.425947],[0.17918,-0.432603],[0.180562,-0.432603],[0.181483,-0.43926],[0.184708,-0.43926],[0.184708,-0.442588]]},{"kind":"ridge","points":[[0.175956,-0.485855],[0.179641,-0.489183],[0.180562,-0.485855],[0.180562,-0.479199],[0.178719,-0.479199],[0.177798,-0.485855]]},{"kind":"ridge","points":[[0.175956,-0.485855],[0.175495,-0.47587],[0.174574,-0.47587],[0.174113,-0.469214],[0.183786,-0.465886]]},{"kind":"ridge","points":[[0.175956,-0.485855],[0.170428,-0.47587],[0.170428,-0.472542],[0.174113,-0.469214]]},{"kind":"ridge","points":[[0.181483,-0.435932],[0.181483,-0.432603],[0.185168,-0.422619],[0.185168,-0.415962],[0.19438,-0.422619],[0.19438,-0.425947],[0.198065,-0.422619],[0.198065,-0.425947],[0.199447,-0.429275]]},{"kind":"ridge","points":[[0.185168,-0.415962],[0.17918,-0.412634],[0.178719,-0.405978],[0.177338,-0.402649]]},{"kind":"ridge","points":[[0.191156,-0.449244],[0.192999,-0.449244],[0.193459,-0.452573],[0.195762,-0.449244],[0.196684,-0.455901],[0.198987,-0.442588],[0.199447,-0.429275],[0.200829,-0.429275],[0.200829,-0.445916],[0.20129,-0.449244],[0.205435,-0.449244]]},{"kind":"ridge","points":[[0.192538,-0.465886],[0.192538,-0.459229],[0.191156,-0.455901],[0.190696,-0.43926],[0.188392,-0.43926],[0.187932,-0.449244],[0.184247,-0.449244],[0.184247,-0.445916],[0.185168,-0.442588],[0.185168,-0.449244]]},{"kind":"ridge","points":[[0.19438,-0.472542],[0.192538,-0.465886],[0.191617,-0.47587],[0.191156,-0.472542],[0.187932,-0.47587],[0.187011,-0.469214],[0.182865,-0.472542],[0.182865,-0.465886]]},{"kind":"ridge","points":[[0.196223,-0.472542],[0.196684,-0.469214],[0.197605,-0.479199],[0.199908,-0.472542],[0.202672,-0.472542],[0.203132,-0.479199],[0.204053,-0.479199],[0.204514,-0.469214],[0.205896,-0.465886],[0.207738,-0.469214],[0.20866,-0.465886],[0.213726,-0.469214],[0.215108,-0.465886],[0.215108,-0.462557],[0.219254,-0.462557]]},{"kind":"ridge","points":[[0.198065,-0.422619],[0.198065,-0.41929],[0.205896,-0.41929]]},{"kind":"ridge","points":[[0.204053,-0.785396],[0.203132,-0.785396],[0.20175,-0.772083],[0.199447,-0.765426],[0.198987,-0.75877],[0.197144,-0.755442],[0.19438,-0.735472],[0.193459,-0.735472],[0.193459,-0.732144],[0.190696,-0.722159],[0.189314,-0.712175],[0.18655,-0.70219],[0.186089,-0.695534],[0.185168,-0.695534],[0.184708,-0.688877],[0.183326,-0.685549],[0.181944,-0.675564],[0.180562,-0.675564],[0.179641,-0.682221],[0.177338,-0.685549],[0.177338,-0.688877],[0.175035,-0.688877],[0.175035,-0.692205],[0.168586,-0.695534],[0.167204,-0.688877],[0.16398,-0.70219],[0.154307,-0.705518],[0.152004,-0.712175],[0.152004,-0.715503],[0.149701,-0.718831],[0.149701,-0.722159],[0.148319,-0.722159],[0.148319,-0.725488],[0.143252,-0.728816],[0.139567,-0.705518],[0.136803,-0.705518],[0.13404,-0.692205],[0.130815,-0.688877],[0.128512,-0.675564],[0.125288,-0.668908],[0.124827,-0.658923],[0.12713,-0.652267],[0.128973,-0.652267],[0.128973,-0.648938],[0.130815,-0.648938],[0.130815,-0.64561],[0.133118,-0.64561],[0.133118,-0.642282],[0.134961,-0.642282],[0.137725,-0.635625],[0.141409,-0.635625],[0.141409,-0.632297],[0.143713,-0.632297],[0.146937,-0.625641],[0.148779,-0.628969],[0.150622,-0.625641],[0.15661,-0.625641],[0.158913,-0.618984],[0.158913,-0.615656],[0.159834,-0.615656],[0.160755,-0.609],[0.161677,-0.609],[0.161677,-0.605671],[0.163519,-0.599015],[0.165822,-0.595687],[0.165822,-0.602343],[0.169507,-0.615656],[0.169507,-0.618984],[0.17918,-0.662251],[0.17918,-0.665579],[0.180101,-0.665579],[0.180562,-0.675564]]},{"kind":"ridge","points":[[0.204053,-0.442588],[0.204053,-0.432603],[0.204975,-0.425947],[0.210963,-0.422619],[0.212345,-0.41929],[0.213266,-0.412634],[0.213266,-0.405978],[0.20912,-0.412634]]},{"kind":"ridge","points":[[0.204514,-0.778739],[0.198065,-0.725488],[0.193459,-0.698862]]},{"kind":"ridge","points":[[0.205896,-0.698862],[0.205435,-0.688877],[0.200829,-0.658923],[0.200829,-0.652267],[0.198987,-0.642282],[0.197605,-0.625641],[0.188392,-0.562404]]},{"kind":"ridge","points":[[0.205896,-0.425947],[0.206357,-0.412634],[0.20912,-0.405978],[0.20912,-0.402649],[0.211423,-0.392665]]},{"kind":"ridge","points":[[0.206357,-0.465886],[0.205896,-0.452573],[0.206357,-0.445916],[0.211884,-0.442588],[0.211884,-0.429275],[0.216029,-0.432603],[0.21649,-0.435932],[0.217411,-0.432603],[0.218333,-0.435932],[0.219714,-0.452573],[0.221557,-0.449244],[0.222478,-0.455901],[0.22386,-0.455901],[0.224321,-0.462557],[0.220636,-0.462557],[0.220175,-0.452573]]},{"kind":"ridge","points":[[0.208199,-0.81535],[0.204514,-0.792052],[0.204514,-0.785396],[0.204975,-0.782067],[0.206357,-0.785396],[0.20912,-0.808693]]},{"kind":"ridge","points":[[0.211423,-0.372695],[0.212345,-0.379352],[0.21649,-0.379352],[0.217411,-0.372695],[0.221557,-0.372695]]},{"kind":"ridge","points":[[0.213266,-0.429275],[0.213266,-0.425947],[0.216029,-0.422619],[0.216029,-0.41929],[0.220175,-0.41929]]},{"kind":"ridge","points":[[0.214187,-0.782067],[0.210963,-0.755442],[0.209581,-0.752113],[0.203593,-0.708846],[0.20175,-0.70219],[0.197605,-0.668908],[0.196684,-0.668908],[0.195302,-0.655595],[0.19438,-0.655595],[0.193459,-0.64561],[0.192538,-0.64561],[0.192538,-0.642282],[0.191156,-0.638954],[0.189774,-0.628969]]},{"kind":"ridge","points":[[0.219714,-0.85196],[0.217411,-0.845304],[0.217411,-0.841976],[0.21649,-0.841976],[0.21649,-0.838647],[0.211423,-0.831991],[0.20866,-0.822006],[0.208199,-0.81535],[0.209581,-0.808693],[0.209581,-0.812022],[0.210502,-0.812022],[0.211423,-0.818678]]},{"kind":"ridge","points":[[0.220175,-0.392665],[0.213726,-0.389336]]},{"kind":"ridge","points":[[0.221557,-0.399321],[0.222478,-0.405978],[0.222478,-0.399321],[0.221096,-0.399321],[0.220175,-0.392665],[0.220175,-0.386008],[0.223399,-0.386008],[0.225702,-0.379352],[0.225702,-0.372695],[0.222478,-0.372695],[0.222018,-0.376023],[0.221557,-0.366039],[0.225702,-0.359382]]},{"kind":"ridge","points":[[0.222018,-0.399321],[0.222018,-0.392665],[0.225242,-0.392665],[0.225242,-0.389336],[0.229848,-0.392665]]},{"kind":"ridge","points":[[0.223399,-0.435932],[0.224781,-0.41929],[0.226163,-0.41929],[0.226163,-0.422619],[0.228006,-0.425947],[0.229848,-0.422619],[0.230309,-0.435932]]},{"kind":"ridge","points":[[0.225702,-0.452573],[0.228006,-0.452573],[0.228466,-0.442588],[0.229387,-0.442588],[0.229387,-0.445916],[0.234454,-0.445916],[0.235836,-0.442588],[0.235836,-0.432603],[0.237678,-0.432603],[0.238139,-0.429275],[0.239521,-0.435932],[0.240442,-0.432603],[0.244127,-0.432603],[0.24597,-0.429275],[0.24597,-0.41929],[0.247812,-0.41929],[0.247812,-0.425947],[0.24597,-0.425947]]},{"kind":"ridge","points":[[0.229387,-0.442588],[0.229848,-0.435932],[0.233994,-0.435932],[0.233994,-0.425947]]},{"kind":"ridge","points":[[0.237678,-0.805365],[0.237218,-0.802037],[0.237218,-0.778739],[0.236757,-0.778739],[0.235836,-0.765426],[0.235836,-0.748785],[0.235375,-0.745457],[0.236757,-0.728816]]},{"kind":"ridge","points":[[0.237678,-0.725488],[0.237678,-0.705518],[0.236297,-0.665579],[0.237218,-0.655595],[0.238139,-0.628969],[0.239521,-0.618984],[0.239982,-0.595687]]},{"kind":"ridge","points":[[0.239982,-0.918525],[0.2386,-0.921853],[0.232151,-0.921853],[0.228466,-0.905212],[0.226624,-0.888571],[0.224321,-0.881914],[0.223399,-0.87193],[0.222478,-0.87193],[0.221096,-0.861945],[0.221557,-0.848632],[0.220175,-0.845304],[0.219714,-0.855289],[0.221096,-0.858617]]},{"kind":"ridge","points":[[0.239982,-0.868601],[0.239521,-0.878586],[0.236757,-0.898556],[0.235375,-0.898556],[0.235375,-0.895227],[0.234454,-0.895227],[0.233072,-0.885243],[0.23123,-0.858617],[0.230309,-0.831991],[0.228466,-0.805365],[0.228466,-0.785396],[0.227545,-0.775411],[0.227545,-0.765426],[0.224781,-0.732144],[0.224781,-0.718831],[0.225242,-0.715503],[0.224781,-0.682221],[0.226163,-0.665579],[0.227084,-0.635625]]},{"kind":"ridge","points":[[0.241363,-0.841976],[0.242745,-0.835319],[0.242285,-0.822006],[0.242745,-0.822006],[0.243667,-0.805365],[0.248273,-0.775411],[0.249194,-0.762098]]},{"kind":"ridge","points":[[0.24643,-0.968448],[0.24643,-0.945151],[0.245509,-0.941823],[0.245509,-0.951807],[0.244127,-0.951807],[0.243667,-0.938494]]},{"kind":"ridge","points":[[0.247351,-0.389336],[0.247351,-0.392665],[0.250576,-0.392665],[0.250576,-0.389336],[0.253339,-0.386008]]},{"kind":"ridge","points":[[0.247351,-0.389336],[0.247812,-0.38268],[0.249655,-0.379352],[0.249194,-0.369367],[0.250115,-0.372695],[0.249655,-0.376023]]},{"kind":"ridge","points":[[0.247351,-0.389336],[0.244127,-0.389336],[0.243667,-0.395993],[0.241363,-0.395993],[0.240903,-0.389336],[0.237678,-0.386008],[0.235375,-0.392665],[0.234454,-0.386008],[0.23169,-0.38268],[0.23123,-0.376023],[0.232151,-0.372695],[0.236297,-0.372695],[0.236297,-0.369367],[0.239982,-0.369367],[0.240442,-0.366039],[0.243667,-0.366039],[0.244127,-0.362711],[0.24643,-0.362711],[0.247812,-0.356054],[0.253339,-0.366039],[0.253339,-0.372695],[0.250115,-0.372695]]},{"kind":"ridge","points":[[0.247812,-0.422619],[0.252879,-0.41929],[0.255643,-0.409306],[0.257485,-0.412634],[0.259788,-0.402649],[0.260709,-0.402649],[0.260709,-0.399321],[0.261631,-0.399321]]},{"kind":"ridge","points":[[0.251958,-0.971777],[0.244127,-0.968448],[0.242745,-0.958464],[0.240442,-0.925181],[0.239982,-0.925181],[0.239982,-0.915197],[0.243206,-0.885243],[0.250576,-0.835319],[0.256564,-0.772083],[0.261631,-0.742129],[0.26117,-0.722159],[0.262552,-0.725488],[0.262552,-0.738801],[0.263473,-0.745457],[0.264394,-0.772083],[0.264855,-0.772083],[0.265316,-0.785396],[0.266697,-0.79538],[0.267619,-0.79538],[0.271764,-0.765426],[0.271764,-0.75877],[0.27591,-0.732144]]},{"kind":"ridge","points":[[0.255643,-0.981761],[0.255643,-0.98509],[0.253339,-0.98509],[0.253339,-0.981761],[0.251958,-0.978433],[0.251958,-0.958464],[0.251036,-0.941823]]},{"kind":"ridge","points":[[0.255643,-0.981761],[0.256564,-0.981761],[0.257024,-0.971777],[0.259327,-0.958464],[0.259788,-0.948479],[0.262091,-0.938494]]},{"kind":"ridge","points":[[0.255643,-0.981761],[0.255182,-0.971777],[0.255643,-0.971777],[0.257024,-0.938494],[0.257946,-0.935166],[0.257946,-0.921853],[0.257024,-0.915197],[0.257024,-0.901884],[0.256564,-0.901884],[0.255643,-0.868601]]},{"kind":"ridge","points":[[0.255643,-0.921853],[0.253339,-0.905212],[0.252418,-0.875258]]},{"kind":"ridge","points":[[0.261631,-0.915197],[0.262552,-0.90854],[0.265776,-0.861945],[0.264855,-0.861945],[0.265316,-0.868601]]},{"kind":"ridge","points":[[0.261631,-0.722159],[0.261631,-0.712175],[0.265316,-0.688877],[0.265776,-0.675564],[0.269,-0.658923],[0.270382,-0.632297],[0.273607,-0.612328]]},{"kind":"ridge","points":[[0.267158,-0.845304],[0.270843,-0.818678],[0.273146,-0.812022],[0.27591,-0.788724]]},{"kind":"ridge","points":[[0.267619,-0.865273],[0.271764,-0.828663]]},{"kind":"ridge","points":[[0.26854,-0.399321],[0.272225,-0.399321],[0.272685,-0.395993],[0.27591,-0.399321],[0.277292,-0.389336],[0.279595,-0.389336],[0.280977,-0.38268],[0.28328,-0.386008],[0.28328,-0.389336],[0.286504,-0.386008],[0.286965,-0.372695],[0.286504,-0.369367],[0.282819,-0.369367],[0.282358,-0.366039],[0.282819,-0.352726],[0.286043,-0.356054],[0.286043,-0.369367]]},{"kind":"ridge","points":[[0.274988,-0.898556],[0.27591,-0.905212],[0.277292,-0.905212],[0.277292,-0.898556],[0.281437,-0.87193],[0.280516,-0.865273]]},{"kind":"ridge","points":[[0.275449,-0.948479],[0.274988,-0.92851],[0.274067,-0.918525],[0.274067,-0.898556],[0.271304,-0.885243],[0.269922,-0.868601],[0.274988,-0.825334],[0.27591,-0.808693],[0.280055,-0.785396],[0.280977,-0.772083],[0.282819,-0.75877],[0.28328,-0.748785],[0.286043,-0.732144],[0.287886,-0.70219],[0.290649,-0.682221],[0.292031,-0.682221],[0.295716,-0.715503],[0.29848,-0.725488],[0.302626,-0.75877],[0.305389,-0.772083],[0.306771,-0.785396],[0.308153,-0.788724],[0.314141,-0.835319],[0.315983,-0.831991],[0.315523,-0.841976],[0.316905,-0.838647],[0.316444,-0.848632],[0.317365,-0.845304],[0.316905,-0.841976]]},{"kind":"ridge","points":[[0.279595,-0.991746],[0.279595,-0.995074],[0.281437,-0.995074],[0.282358,-0.981761],[0.284201,-0.978433],[0.286043,-0.968448],[0.287425,-0.968448],[0.288346,-0.978433],[0.289728,-0.981761],[0.290649,-0.971777],[0.292031,-0.968448],[0.293874,-0.955135],[0.293874,-0.941823]]},{"kind":"ridge","points":[[0.279595,-0.991746],[0.279595,-0.975105],[0.279134,-0.975105],[0.278673,-0.948479],[0.278213,-0.948479],[0.278213,-0.925181],[0.277752,-0.921853]]},{"kind":"ridge","points":[[0.279595,-0.991746],[0.278213,-0.988418],[0.278213,-0.981761],[0.277752,-0.981761],[0.27591,-0.948479],[0.274528,-0.948479],[0.271304,-0.975105],[0.269,-0.975105],[0.265776,-0.961792],[0.265316,-0.955135],[0.264394,-0.955135],[0.262091,-0.938494],[0.262091,-0.931838],[0.266237,-0.895227],[0.265776,-0.888571]]},{"kind":"ridge","points":[[0.280977,-0.865273],[0.281898,-0.858617],[0.284201,-0.855289],[0.285583,-0.845304],[0.285122,-0.831991],[0.286043,-0.831991],[0.286043,-0.838647],[0.285583,-0.838647]]},{"kind":"ridge","points":[[0.286043,-0.831991],[0.286043,-0.825334],[0.287886,-0.81535],[0.290189,-0.792052],[0.290189,-0.785396],[0.291571,-0.775411],[0.292492,-0.75877]]},{"kind":"ridge","points":[[0.287425,-0.968448],[0.287425,-0.951807],[0.285583,-0.938494],[0.28328,-0.931838],[0.282358,-0.921853],[0.279595,-0.918525]]},{"kind":"ridge","points":[[0.287425,-0.831991],[0.289268,-0.825334],[0.29111,-0.808693],[0.294795,-0.79538],[0.295716,-0.788724],[0.297559,-0.75877]]},{"kind":"ridge","points":[[0.289268,-0.369367],[0.292953,-0.369367],[0.294795,-0.38268],[0.296177,-0.38268],[0.297098,-0.366039],[0.29848,-0.366039],[0.300322,-0.379352],[0.302165,-0.379352],[0.303547,-0.369367],[0.304468,-0.369367],[0.304929,-0.379352],[0.30631,-0.38268],[0.307692,-0.366039]]},{"kind":"ridge","points":[[0.290649,-0.961792],[0.29111,-0.938494],[0.292031,-0.92851],[0.292953,-0.92851],[0.295256,-0.918525],[0.296177,-0.918525],[0.297098,-0.92851],[0.298019,-0.92851],[0.298019,-0.935166],[0.297098,-0.941823],[0.295256,-0.945151],[0.294795,-0.951807],[0.293874,-0.951807]]},{"kind":"ridge","points":[[0.290649,-0.682221],[0.290649,-0.662251],[0.290189,-0.662251],[0.289268,-0.64561]]},{"kind":"ridge","points":[[0.290649,-0.672236],[0.289728,-0.672236],[0.286504,-0.658923],[0.284201,-0.635625],[0.279595,-0.602343],[0.27591,-0.585702],[0.270382,-0.569061],[0.265776,-0.535778],[0.263012,-0.53245],[0.256564,-0.485855],[0.252879,-0.472542]]},{"kind":"ridge","points":[[0.290649,-0.602343],[0.288346,-0.595687],[0.287886,-0.58903],[0.286965,-0.58903],[0.286965,-0.585702],[0.285583,-0.582374],[0.284201,-0.572389]]},{"kind":"ridge","points":[[0.292031,-0.638954],[0.288346,-0.628969],[0.287886,-0.622312],[0.284661,-0.612328],[0.284201,-0.605671],[0.281898,-0.599015],[0.280977,-0.58903],[0.280055,-0.58903],[0.278673,-0.579045]]},{"kind":"ridge","points":[[0.300322,-0.938494],[0.300322,-0.92851],[0.299401,-0.918525],[0.29848,-0.911868],[0.297559,-0.911868]]},{"kind":"ridge","points":[[0.303086,-0.915197],[0.302626,-0.905212],[0.303086,-0.891899],[0.305389,-0.875258],[0.305389,-0.868601],[0.308614,-0.848632],[0.309074,-0.838647]]},{"kind":"ridge","points":[[0.303086,-0.868601],[0.303086,-0.875258],[0.302165,-0.875258],[0.300322,-0.845304],[0.298941,-0.841976],[0.298019,-0.828663],[0.297559,-0.828663],[0.297098,-0.79538],[0.29848,-0.772083]]},{"kind":"ridge","points":[[0.304007,-0.941823],[0.308153,-0.945151],[0.309995,-0.931838],[0.310456,-0.918525],[0.312298,-0.911868],[0.31322,-0.898556],[0.317826,-0.868601],[0.319208,-0.87193],[0.320129,-0.878586],[0.320129,-0.885243],[0.32105,-0.888571],[0.32105,-0.895227],[0.323814,-0.911868],[0.32842,-0.911868],[0.328881,-0.915197],[0.333026,-0.918525],[0.333026,-0.921853],[0.334869,-0.921853],[0.334869,-0.925181],[0.339475,-0.921853],[0.339014,-0.911868]]},{"kind":"ridge","points":[[0.307692,-0.931838],[0.308614,-0.925181],[0.309995,-0.901884],[0.309535,-0.891899]]},{"kind":"ridge","points":[[0.315523,-0.831991],[0.315523,-0.825334],[0.315062,-0.825334],[0.314141,-0.808693],[0.31368,-0.808693],[0.31322,-0.792052],[0.309995,-0.768755],[0.307232,-0.755442],[0.303086,-0.725488],[0.303086,-0.718831],[0.301244,-0.705518]]},{"kind":"ridge","points":[[0.32059,-0.748785],[0.319208,-0.745457],[0.317365,-0.732144],[0.315983,-0.732144],[0.314602,-0.725488],[0.311377,-0.70219],[0.307232,-0.685549],[0.306771,-0.678892],[0.301244,-0.652267],[0.300783,-0.64561],[0.298941,-0.642282],[0.297559,-0.628969],[0.295716,-0.625641],[0.295256,-0.618984],[0.294334,-0.618984],[0.292953,-0.609]]},{"kind":"ridge","points":[[0.321971,-0.685549],[0.321971,-0.678892],[0.319208,-0.662251],[0.318747,-0.64561],[0.317365,-0.628969],[0.312759,-0.599015],[0.312298,-0.58903],[0.307692,-0.555748],[0.30631,-0.55242],[0.304007,-0.535778],[0.302165,-0.512481],[0.298941,-0.499168],[0.298019,-0.482527],[0.297559,-0.482527],[0.297559,-0.47587]]},{"kind":"ridge","points":[[0.323814,-0.888571],[0.324735,-0.891899],[0.324735,-0.881914],[0.323814,-0.878586],[0.323353,-0.85196]]},{"kind":"ridge","points":[[0.330263,-0.835319],[0.331184,-0.818678],[0.331184,-0.805365],[0.331644,-0.802037],[0.334408,-0.805365],[0.333947,-0.79538],[0.334869,-0.79538],[0.335329,-0.802037],[0.334408,-0.802037]]},{"kind":"ridge","points":[[0.331184,-0.765426],[0.331184,-0.75877],[0.329802,-0.748785],[0.329341,-0.728816],[0.326578,-0.715503],[0.323814,-0.682221]]},{"kind":"ridge","points":[[0.331644,-0.802037],[0.328881,-0.782067],[0.327038,-0.778739],[0.326117,-0.772083],[0.322893,-0.762098]]},{"kind":"ridge","points":[[0.334869,-0.79538],[0.33579,-0.785396],[0.339475,-0.772083],[0.339475,-0.752113],[0.338093,-0.742129],[0.338093,-0.728816],[0.339475,-0.728816],[0.339936,-0.722159],[0.339475,-0.688877],[0.338554,-0.682221],[0.338554,-0.675564],[0.337172,-0.668908],[0.337172,-0.662251],[0.336711,-0.662251],[0.335329,-0.638954],[0.334408,-0.635625],[0.333026,-0.615656],[0.332566,-0.615656],[0.331184,-0.582374],[0.329802,-0.575717],[0.329341,-0.562404],[0.328881,-0.562404],[0.327038,-0.53245],[0.326578,-0.53245],[0.325656,-0.512481],[0.323353,-0.49584],[0.323353,-0.489183],[0.322893,-0.489183],[0.322893,-0.482527],[0.322432,-0.482527],[0.321511,-0.465886]]},{"kind":"ridge","points":[[0.335329,-0.891899],[0.335329,-0.878586],[0.330723,-0.848632],[0.330723,-0.841976]]},{"kind":"ridge","points":[[0.335329,-0.798709],[0.337172,-0.79538],[0.338554,-0.785396],[0.342699,-0.775411]]},{"kind":"ridge","points":[[0.347766,-0.442588],[0.341317,-0.41929],[0.339475,-0.41929],[0.339475,-0.422619],[0.338093,-0.425947],[0.336711,-0.409306],[0.333026,-0.409306],[0.332566,-0.412634],[0.330723,-0.409306],[0.32842,-0.395993],[0.326578,-0.392665],[0.326117,-0.38268],[0.332566,-0.386008],[0.332566,-0.389336],[0.335329,-0.395993],[0.336251,-0.402649],[0.336251,-0.409306]]},{"kind":"ridge","points":[[0.353293,-0.685549],[0.354675,-0.682221],[0.356518,-0.665579],[0.35836,-0.658923],[0.359281,-0.652267],[0.359281,-0.64561],[0.361124,-0.638954],[0.362506,-0.625641],[0.363427,-0.625641],[0.369415,-0.582374]]},{"kind":"ridge","points":[[0.353754,-0.941823],[0.353754,-0.945151],[0.356518,-0.941823],[0.35836,-0.92851],[0.363427,-0.915197],[0.364348,-0.90854],[0.364348,-0.901884],[0.362045,-0.891899]]},{"kind":"ridge","points":[[0.353754,-0.941823],[0.354215,-0.925181],[0.352372,-0.925181],[0.351912,-0.918525],[0.349608,-0.918525],[0.349608,-0.911868],[0.348687,-0.90854],[0.348687,-0.915197],[0.349608,-0.915197]]},{"kind":"ridge","points":[[0.353754,-0.941823],[0.352372,-0.941823],[0.352372,-0.938494],[0.349608,-0.935166],[0.349608,-0.931838],[0.344081,-0.921853],[0.34362,-0.90854],[0.344542,-0.90854],[0.344542,-0.895227],[0.34316,-0.895227],[0.339936,-0.905212],[0.340396,-0.918525],[0.339475,-0.918525]]},{"kind":"ridge","points":[[0.355596,-0.735472],[0.356057,-0.722159],[0.35836,-0.708846],[0.358821,-0.698862]]},{"kind":"ridge","points":[[0.360203,-0.412634],[0.362966,-0.415962],[0.364348,-0.41929],[0.364348,-0.422619],[0.366191,-0.422619],[0.367112,-0.415962],[0.370336,-0.415962],[0.370797,-0.412634],[0.372639,-0.415962],[0.376324,-0.405978],[0.376785,-0.395993],[0.379088,-0.395993]]},{"kind":"ridge","points":[[0.360203,-0.412634],[0.35836,-0.41929],[0.356057,-0.41929],[0.355596,-0.422619],[0.352372,-0.412634],[0.35099,-0.415962],[0.349148,-0.405978],[0.347766,-0.405978],[0.346384,-0.412634],[0.34362,-0.412634],[0.341778,-0.399321],[0.339475,-0.405978],[0.336251,-0.402649]]},{"kind":"ridge","points":[[0.360663,-0.838647],[0.358821,-0.835319],[0.3579,-0.828663],[0.355136,-0.825334]]},{"kind":"ridge","points":[[0.366191,-0.695534],[0.366191,-0.688877],[0.367112,-0.682221],[0.367112,-0.672236],[0.367573,-0.672236],[0.368494,-0.655595]]},{"kind":"ridge","points":[[0.372179,-0.935166],[0.372639,-0.925181],[0.369876,-0.90854],[0.369415,-0.895227]]},{"kind":"ridge","points":[[0.372179,-0.935166],[0.371257,-0.935166],[0.369876,-0.925181],[0.36573,-0.911868],[0.36573,-0.895227]]},{"kind":"ridge","points":[[0.374942,-0.895227],[0.374021,-0.895227],[0.373561,-0.888571],[0.372179,-0.885243],[0.370797,-0.87193],[0.368954,-0.868601],[0.368954,-0.865273],[0.366651,-0.858617],[0.366651,-0.855289],[0.36573,-0.855289],[0.36573,-0.85196],[0.364809,-0.85196],[0.364809,-0.848632],[0.363888,-0.848632]]},{"kind":"ridge","points":[[0.376324,-0.955135],[0.382312,-0.948479],[0.384155,-0.941823],[0.384155,-0.938494],[0.386458,-0.935166],[0.38784,-0.921853],[0.392446,-0.918525],[0.392906,-0.911868],[0.39521,-0.911868],[0.39521,-0.901884],[0.396131,-0.901884],[0.396131,-0.90854],[0.39521,-0.90854]]},{"kind":"ridge","points":[[0.376324,-0.955135],[0.376324,-0.938494],[0.375403,-0.931838],[0.374021,-0.941823],[0.374021,-0.945151],[0.374942,-0.941823],[0.376324,-0.945151]]},{"kind":"ridge","points":[[0.390143,-0.728816],[0.389682,-0.728816],[0.389682,-0.722159],[0.387379,-0.692205],[0.386458,-0.688877],[0.382773,-0.625641],[0.38047,-0.609],[0.380009,-0.592358],[0.378167,-0.579045],[0.375403,-0.562404],[0.373561,-0.559076],[0.371257,-0.542435],[0.368954,-0.535778],[0.367573,-0.525794],[0.364809,-0.519137],[0.361585,-0.49584],[0.3579,-0.479199],[0.352372,-0.462557],[0.351451,-0.449244],[0.350069,-0.43926],[0.349148,-0.43926]]},{"kind":"ridge","points":[[0.392446,-0.722159],[0.389682,-0.665579],[0.3883,-0.658923],[0.386918,-0.642282],[0.384615,-0.628969],[0.383694,-0.615656],[0.381391,-0.599015],[0.380009,-0.599015]]},{"kind":"ridge","points":[[0.394749,-0.782067],[0.394749,-0.788724],[0.39567,-0.79538],[0.397052,-0.79538],[0.398434,-0.785396],[0.398434,-0.778739],[0.398895,-0.778739],[0.399816,-0.762098],[0.400737,-0.75877],[0.401658,-0.738801]]},{"kind":"ridge","points":[[0.394749,-0.782067],[0.394749,-0.768755],[0.393828,-0.762098],[0.392446,-0.765426],[0.392906,-0.775411],[0.393828,-0.782067],[0.394749,-0.782067]]},{"kind":"ridge","points":[[0.396131,-0.905212],[0.397513,-0.901884],[0.397513,-0.898556],[0.403501,-0.885243],[0.407646,-0.885243],[0.408107,-0.881914],[0.412252,-0.885243]]},{"kind":"ridge","points":[[0.397973,-0.652267],[0.397973,-0.642282],[0.397052,-0.628969],[0.396591,-0.628969],[0.39521,-0.609],[0.394749,-0.609],[0.393828,-0.592358],[0.392906,-0.58903],[0.392906,-0.582374],[0.391985,-0.579045],[0.389682,-0.55242],[0.387379,-0.539107],[0.386918,-0.529122],[0.383234,-0.502496]]},{"kind":"ridge","points":[[0.40304,-0.49584],[0.402119,-0.49584],[0.401658,-0.489183],[0.400276,-0.485855],[0.396591,-0.459229],[0.392906,-0.455901],[0.392906,-0.452573],[0.391064,-0.449244],[0.390143,-0.435932],[0.38784,-0.432603],[0.386458,-0.415962],[0.385076,-0.415962],[0.383694,-0.405978],[0.381391,-0.409306],[0.379088,-0.399321],[0.379088,-0.389336],[0.38093,-0.386008],[0.38093,-0.38268],[0.383234,-0.376023],[0.385076,-0.379352]]},{"kind":"ridge","points":[[0.409489,-0.728816],[0.403961,-0.705518],[0.402579,-0.688877],[0.400276,-0.678892],[0.398434,-0.652267],[0.396591,-0.648938],[0.394749,-0.625641],[0.393367,-0.622312],[0.389222,-0.58903]]},{"kind":"ridge","points":[[0.417319,-0.748785],[0.417319,-0.738801],[0.415477,-0.708846]]},{"kind":"ridge","points":[[0.422386,-0.395993],[0.422386,-0.399321],[0.421004,-0.402649],[0.41778,-0.399321],[0.416859,-0.392665],[0.415016,-0.392665],[0.414095,-0.386008],[0.412252,-0.386008],[0.411792,-0.379352],[0.407186,-0.376023]]},{"kind":"ridge","points":[[0.422386,-0.395993],[0.421465,-0.389336],[0.419162,-0.389336],[0.418701,-0.386008],[0.416398,-0.386008],[0.416398,-0.392665]]},{"kind":"ridge","points":[[0.423768,-0.881914],[0.422386,-0.861945],[0.421004,-0.85196],[0.419162,-0.818678],[0.41778,-0.808693],[0.417319,-0.788724],[0.415016,-0.768755],[0.414095,-0.768755],[0.412713,-0.75877],[0.412252,-0.772083],[0.415016,-0.828663],[0.419162,-0.868601],[0.420083,-0.865273],[0.420083,-0.858617]]},{"kind":"ridge","points":[[0.423768,-0.881914],[0.421465,-0.881914],[0.420083,-0.875258],[0.41778,-0.875258],[0.417319,-0.878586],[0.413634,-0.875258]]},{"kind":"ridge","points":[[0.42561,-0.895227],[0.42561,-0.891899],[0.424689,-0.891899],[0.424689,-0.881914],[0.434823,-0.885243],[0.434823,-0.888571],[0.436205,-0.888571]]},{"kind":"ridge","points":[[0.42561,-0.802037],[0.422386,-0.785396],[0.41778,-0.748785],[0.413634,-0.742129],[0.411331,-0.732144],[0.41041,-0.732144],[0.409949,-0.738801],[0.411792,-0.755442],[0.411792,-0.762098],[0.412252,-0.762098]]},{"kind":"ridge","points":[[0.426532,-0.918525],[0.426992,-0.925181],[0.428835,-0.925181],[0.428835,-0.921853],[0.432059,-0.915197],[0.433441,-0.905212],[0.435283,-0.901884],[0.436205,-0.888571],[0.447259,-0.885243],[0.450944,-0.875258],[0.456011,-0.87193],[0.456011,-0.868601],[0.457393,-0.868601],[0.457393,-0.865273],[0.458775,-0.861945],[0.459696,-0.868601],[0.461078,-0.868601],[0.46292,-0.855289],[0.466605,-0.848632],[0.468448,-0.85196],[0.468908,-0.848632],[0.470751,-0.848632],[0.470751,-0.845304],[0.471672,-0.845304],[0.471672,-0.831991],[0.474436,-0.822006]]},{"kind":"ridge","points":[[0.426532,-0.918525],[0.426532,-0.90854],[0.42515,-0.898556],[0.42561,-0.895227],[0.426992,-0.898556]]},{"kind":"ridge","points":[[0.426532,-0.918525],[0.42515,-0.918525],[0.421925,-0.905212],[0.421925,-0.901884],[0.419622,-0.898556],[0.419622,-0.895227],[0.415016,-0.895227],[0.414095,-0.888571],[0.412252,-0.888571],[0.412252,-0.878586],[0.413634,-0.878586],[0.413634,-0.868601],[0.411331,-0.861945],[0.410871,-0.855289],[0.408107,-0.845304],[0.406725,-0.835319],[0.403961,-0.828663],[0.40304,-0.818678],[0.401198,-0.81535]]},{"kind":"ridge","points":[[0.428374,-0.402649],[0.427453,-0.392665],[0.426071,-0.392665],[0.426532,-0.402649],[0.428374,-0.402649]]},{"kind":"ridge","points":[[0.433901,-0.79538],[0.433441,-0.818678],[0.431138,-0.835319],[0.430216,-0.828663],[0.430677,-0.778739]]},{"kind":"ridge","points":[[0.434362,-0.405978],[0.433441,-0.402649],[0.431138,-0.409306],[0.429756,-0.405978],[0.429756,-0.399321],[0.43252,-0.399321],[0.43252,-0.402649]]},{"kind":"ridge","points":[[0.436205,-0.685549],[0.435744,-0.675564],[0.434362,-0.668908],[0.433441,-0.652267]]},{"kind":"ridge","points":[[0.438968,-0.75877],[0.438047,-0.755442],[0.436665,-0.725488],[0.435283,-0.715503],[0.43298,-0.675564],[0.431138,-0.662251],[0.428374,-0.652267],[0.426532,-0.632297],[0.424228,-0.615656],[0.421925,-0.605671],[0.421004,-0.58903],[0.41778,-0.572389],[0.417319,-0.562404],[0.415016,-0.55242],[0.415016,-0.549091],[0.414095,-0.549091],[0.412713,-0.535778],[0.41041,-0.53245],[0.406264,-0.502496],[0.403961,-0.49584]]},{"kind":"ridge","points":[[0.442193,-0.861945],[0.442193,-0.868601],[0.441271,-0.87193],[0.433441,-0.865273],[0.42561,-0.808693],[0.426071,-0.792052],[0.42515,-0.778739],[0.423307,-0.768755],[0.422847,-0.75877],[0.420544,-0.742129],[0.418701,-0.718831],[0.418701,-0.712175],[0.41778,-0.708846],[0.41778,-0.70219],[0.417319,-0.70219],[0.416398,-0.685549],[0.415477,-0.682221],[0.415477,-0.675564],[0.415016,-0.675564],[0.414095,-0.658923],[0.413634,-0.632297]]},{"kind":"ridge","points":[[0.442653,-0.742129],[0.442193,-0.742129],[0.438047,-0.692205],[0.437126,-0.688877],[0.436205,-0.692205],[0.434362,-0.682221],[0.433441,-0.682221]]},{"kind":"ridge","points":[[0.444956,-0.728816],[0.443574,-0.708846],[0.443114,-0.708846],[0.443114,-0.70219],[0.441271,-0.692205]]},{"kind":"ridge","points":[[0.44772,-0.865273],[0.449562,-0.865273],[0.450023,-0.858617],[0.448641,-0.848632],[0.446338,-0.85196],[0.443574,-0.831991],[0.441271,-0.798709],[0.440811,-0.778739],[0.442653,-0.775411],[0.443574,-0.782067],[0.444035,-0.798709]]},{"kind":"ridge","points":[[0.44772,-0.848632],[0.44772,-0.841976],[0.447259,-0.841976],[0.447259,-0.835319],[0.446338,-0.828663],[0.446338,-0.808693]]},{"kind":"ridge","points":[[0.448641,-0.788724],[0.445417,-0.772083],[0.442653,-0.748785],[0.442653,-0.742129],[0.444035,-0.745457]]},{"kind":"ridge","points":[[0.457854,-0.838647],[0.459235,-0.838647],[0.459235,-0.835319],[0.457854,-0.831991],[0.457854,-0.838647],[0.456932,-0.838647],[0.456472,-0.831991],[0.454629,-0.835319],[0.453247,-0.828663],[0.451865,-0.828663],[0.449562,-0.79538],[0.449562,-0.785396],[0.449102,-0.785396],[0.448641,-0.792052],[0.449562,-0.792052]]},{"kind":"ridge","points":[[0.459235,-0.835319],[0.460617,-0.831991],[0.460617,-0.828663],[0.464302,-0.825334],[0.467526,-0.812022],[0.469369,-0.81535],[0.469369,-0.818678],[0.468448,-0.818678]]},{"kind":"ridge","points":[[0.463842,-0.705518],[0.464763,-0.692205],[0.466605,-0.685549],[0.467526,-0.668908],[0.47029,-0.648938],[0.471211,-0.648938],[0.470751,-0.665579],[0.46983,-0.675564],[0.469369,-0.70219]]},{"kind":"ridge","points":[[0.469369,-0.81535],[0.47029,-0.81535],[0.471672,-0.805365],[0.472593,-0.805365],[0.475357,-0.782067]]},{"kind":"ridge","points":[[0.47029,-0.625641],[0.471211,-0.602343],[0.472593,-0.585702]]},{"kind":"ridge","points":[[0.471211,-0.648938],[0.471211,-0.642282],[0.473975,-0.622312],[0.473975,-0.582374]]},{"kind":"ridge","points":[[0.471672,-0.841976],[0.473515,-0.841976],[0.475357,-0.835319],[0.478121,-0.81535],[0.480424,-0.812022],[0.482266,-0.805365],[0.482266,-0.802037],[0.483187,-0.802037],[0.483187,-0.798709],[0.486412,-0.79538],[0.489175,-0.785396],[0.4924,-0.785396],[0.4924,-0.782067],[0.493782,-0.782067],[0.493782,-0.778739],[0.495624,-0.775411],[0.500691,-0.772083],[0.501152,-0.778739],[0.505758,-0.785396],[0.50714,-0.798709],[0.508521,-0.798709],[0.510364,-0.805365],[0.510364,-0.808693],[0.512667,-0.81535],[0.513128,-0.822006],[0.515431,-0.831991],[0.516813,-0.831991],[0.516813,-0.838647],[0.518194,-0.848632],[0.519116,-0.848632],[0.519116,-0.85196],[0.520037,-0.85196],[0.520958,-0.858617],[0.524182,-0.858617],[0.532013,-0.881914],[0.535698,-0.888571],[0.538922,-0.888571],[0.538922,-0.885243],[0.541225,-0.881914],[0.541225,-0.878586],[0.543989,-0.875258],[0.54491,-0.868601],[0.549056,-0.861945],[0.551359,-0.841976],[0.55228,-0.841976],[0.555504,-0.818678],[0.555044,-0.805365],[0.553662,-0.805365],[0.55228,-0.798709],[0.550438,-0.798709],[0.549516,-0.788724],[0.547674,-0.785396]]},{"kind":"ridge","points":[[0.473054,-0.579045],[0.474436,-0.572389],[0.475357,-0.549091],[0.476278,-0.542435],[0.476278,-0.529122],[0.478121,-0.515809],[0.478581,-0.502496]]},{"kind":"ridge","points":[[0.473975,-0.425947],[0.474896,-0.41929],[0.475357,-0.395993],[0.473054,-0.395993],[0.472593,-0.38268],[0.471211,-0.372695],[0.471672,-0.362711],[0.47766,-0.369367],[0.479503,-0.379352],[0.480424,-0.372695],[0.481806,-0.372695],[0.482727,-0.38268],[0.484109,-0.38268],[0.484569,-0.389336],[0.486412,-0.389336],[0.486412,-0.386008],[0.491018,-0.389336],[0.491018,-0.386008],[0.4924,-0.386008],[0.493321,-0.395993],[0.499309,-0.399321],[0.499309,-0.405978],[0.498388,-0.409306],[0.494242,-0.409306],[0.493782,-0.422619],[0.49286,-0.422619],[0.491939,-0.415962],[0.491939,-0.409306],[0.488254,-0.412634],[0.487794,-0.422619],[0.486872,-0.425947],[0.485951,-0.425947],[0.485491,-0.415962],[0.484569,-0.415962],[0.482727,-0.425947],[0.479963,-0.422619],[0.479963,-0.41929],[0.478121,-0.41929],[0.478121,-0.432603],[0.47766,-0.435932],[0.475818,-0.43926],[0.475818,-0.442588],[0.473054,-0.43926],[0.472593,-0.445916],[0.471211,-0.445916],[0.47029,-0.435932],[0.469369,-0.435932],[0.468908,-0.442588],[0.467066,-0.442588],[0.466605,-0.435932],[0.46292,-0.435932],[0.46246,-0.43926],[0.460617,-0.435932],[0.460617,-0.432603],[0.456932,-0.435932],[0.456472,-0.43926],[0.454629,-0.432603],[0.454169,-0.425947],[0.452787,-0.429275],[0.452326,-0.425947],[0.450023,-0.425947],[0.448641,-0.41929],[0.447259,-0.41929],[0.447259,-0.415962],[0.443574,-0.415962],[0.442653,-0.409306],[0.438047,-0.412634],[0.437586,-0.402649],[0.438508,-0.399321]]},{"kind":"ridge","points":[[0.478121,-0.41929],[0.478121,-0.405978],[0.476739,-0.402649],[0.477199,-0.386008],[0.476278,-0.379352],[0.475357,-0.376023],[0.471672,-0.376023]]},{"kind":"ridge","points":[[0.479503,-0.41929],[0.479503,-0.409306],[0.483648,-0.409306],[0.484569,-0.415962]]},{"kind":"ridge","points":[[0.481806,-0.765426],[0.484569,-0.762098],[0.484569,-0.75877],[0.487333,-0.75877],[0.488715,-0.752113],[0.490097,-0.752113],[0.493321,-0.742129],[0.496085,-0.745457],[0.495624,-0.738801],[0.494703,-0.738801],[0.494703,-0.742129]]},{"kind":"ridge","points":[[0.490557,-0.728816],[0.491479,-0.682221]]},{"kind":"ridge","points":[[0.493782,-0.668908],[0.493321,-0.638954],[0.491939,-0.622312],[0.491939,-0.615656],[0.490097,-0.605671],[0.489175,-0.572389],[0.487794,-0.555748],[0.486412,-0.549091],[0.486412,-0.542435],[0.485491,-0.535778],[0.48503,-0.509153],[0.484569,-0.509153],[0.484569,-0.502496],[0.484109,-0.502496],[0.481806,-0.47587]]},{"kind":"ridge","points":[[0.495624,-0.38268],[0.496545,-0.38268],[0.496085,-0.372695],[0.49286,-0.376023]]},{"kind":"ridge","points":[[0.496085,-0.742129],[0.503455,-0.728816],[0.503915,-0.722159],[0.506679,-0.718831],[0.5076,-0.708846],[0.509903,-0.698862],[0.510825,-0.698862],[0.510825,-0.695534],[0.511746,-0.695534],[0.511746,-0.692205],[0.513588,-0.692205],[0.513588,-0.688877],[0.515891,-0.685549],[0.516352,-0.678892],[0.517734,-0.675564],[0.519576,-0.662251],[0.526025,-0.638954],[0.52971,-0.612328],[0.531092,-0.609],[0.532934,-0.595687],[0.535237,-0.58903],[0.536619,-0.575717],[0.540765,-0.562404],[0.540765,-0.559076],[0.541686,-0.559076],[0.541686,-0.555748],[0.542607,-0.555748],[0.543528,-0.545763]]},{"kind":"ridge","points":[[0.500691,-0.772083],[0.501152,-0.765426],[0.506679,-0.755442],[0.506679,-0.752113],[0.5076,-0.752113],[0.508521,-0.745457],[0.510825,-0.745457],[0.513128,-0.735472],[0.515431,-0.732144],[0.515431,-0.728816],[0.517273,-0.728816],[0.517273,-0.725488],[0.52234,-0.722159],[0.525564,-0.708846],[0.527867,-0.705518],[0.527867,-0.70219],[0.531092,-0.698862],[0.532474,-0.695534],[0.532474,-0.692205],[0.533855,-0.692205],[0.533855,-0.688877],[0.53754,-0.682221],[0.53754,-0.678892],[0.538922,-0.678892],[0.538922,-0.675564],[0.541686,-0.668908],[0.543068,-0.668908],[0.543989,-0.678892],[0.545831,-0.682221],[0.545831,-0.685549],[0.547674,-0.685549],[0.549056,-0.695534],[0.551359,-0.698862],[0.552741,-0.712175],[0.556426,-0.725488],[0.557347,-0.735472],[0.561032,-0.745457],[0.562414,-0.745457]]},{"kind":"ridge","points":[[0.513588,-0.386008],[0.513588,-0.392665],[0.512206,-0.392665],[0.509903,-0.379352],[0.503915,-0.372695],[0.503915,-0.366039],[0.506218,-0.366039]]},{"kind":"ridge","points":[[0.516352,-0.825334],[0.512667,-0.788724]]},{"kind":"ridge","points":[[0.520958,-0.432603],[0.520037,-0.429275],[0.518655,-0.432603],[0.517734,-0.429275],[0.517273,-0.41929],[0.515891,-0.41929],[0.515431,-0.425947],[0.512667,-0.422619],[0.511746,-0.429275],[0.510364,-0.41929],[0.508061,-0.422619],[0.50714,-0.405978],[0.504836,-0.405978],[0.504836,-0.409306],[0.502533,-0.409306],[0.502073,-0.412634],[0.502533,-0.422619],[0.504376,-0.422619],[0.504836,-0.425947],[0.505297,-0.422619]]},{"kind":"ridge","points":[[0.521879,-0.841976],[0.521419,-0.831991],[0.520497,-0.828663],[0.520497,-0.822006],[0.520037,-0.822006],[0.519576,-0.802037]]},{"kind":"ridge","points":[[0.526485,-0.415962],[0.526485,-0.405978],[0.521879,-0.402649],[0.521419,-0.395993],[0.519576,-0.395993],[0.519116,-0.402649]]},{"kind":"ridge","points":[[0.52971,-0.861945],[0.525564,-0.828663],[0.525104,-0.818678],[0.524182,-0.81535],[0.521419,-0.778739],[0.518655,-0.75877]]},{"kind":"ridge","points":[[0.532474,-0.435932],[0.532474,-0.425947],[0.53754,-0.425947],[0.53754,-0.429275],[0.539383,-0.432603]]},{"kind":"ridge","points":[[0.535237,-0.409306],[0.536619,-0.409306],[0.53708,-0.415962],[0.54445,-0.415962],[0.54491,-0.412634],[0.548595,-0.409306],[0.548595,-0.402649],[0.549977,-0.395993],[0.549977,-0.386008],[0.546753,-0.38268]]},{"kind":"ridge","points":[[0.535698,-0.462557],[0.535698,-0.449244],[0.534777,-0.445916],[0.534316,-0.435932],[0.529249,-0.435932],[0.527867,-0.432603],[0.527407,-0.445916]]},{"kind":"ridge","points":[[0.538462,-0.735472],[0.53754,-0.735472],[0.53754,-0.738801],[0.534777,-0.735472],[0.533395,-0.725488],[0.532474,-0.725488],[0.532013,-0.715503]]},{"kind":"ridge","points":[[0.543068,-0.668908],[0.543068,-0.665579],[0.54491,-0.662251],[0.54491,-0.658923],[0.546292,-0.658923],[0.547213,-0.652267],[0.549516,-0.648938],[0.549516,-0.64561],[0.550438,-0.64561],[0.550438,-0.642282],[0.551359,-0.642282],[0.551359,-0.638954],[0.55228,-0.638954],[0.55228,-0.635625],[0.553201,-0.635625],[0.553201,-0.632297],[0.554123,-0.632297],[0.554123,-0.628969],[0.555044,-0.628969],[0.555044,-0.625641],[0.555965,-0.625641],[0.559189,-0.612328],[0.560571,-0.612328],[0.561953,-0.625641],[0.564717,-0.635625],[0.565177,-0.642282],[0.567941,-0.648938],[0.568402,-0.655595],[0.570705,-0.665579]]},{"kind":"ridge","points":[[0.543989,-0.47587],[0.543068,-0.469214],[0.541686,-0.469214],[0.541686,-0.472542],[0.53708,-0.469214],[0.536619,-0.462557],[0.529249,-0.452573],[0.528328,-0.445916],[0.526946,-0.445916],[0.526946,-0.449244],[0.524643,-0.445916],[0.524182,-0.449244],[0.521879,-0.442588],[0.520958,-0.43926],[0.520958,-0.432603],[0.522801,-0.429275],[0.522801,-0.415962],[0.520497,-0.412634],[0.519576,-0.402649],[0.513588,-0.399321],[0.513128,-0.405978],[0.511746,-0.409306]]},{"kind":"ridge","points":[[0.545371,-0.43926],[0.552741,-0.442588],[0.552741,-0.432603],[0.550898,-0.429275]]},{"kind":"ridge","points":[[0.545831,-0.479199],[0.545831,-0.489183],[0.543989,-0.485855],[0.54445,-0.472542],[0.545831,-0.472542],[0.545831,-0.479199],[0.549056,-0.479199],[0.549516,-0.462557],[0.545831,-0.465886],[0.545371,-0.472542]]},{"kind":"ridge","points":[[0.549516,-0.469214],[0.551819,-0.47587],[0.553201,-0.469214],[0.553662,-0.452573],[0.555504,-0.449244]]},{"kind":"ridge","points":[[0.549977,-0.389336],[0.551819,-0.386008],[0.552741,-0.392665],[0.553662,-0.392665],[0.553662,-0.395993],[0.556426,-0.399321],[0.557347,-0.38268],[0.559189,-0.38268],[0.560571,-0.376023],[0.561953,-0.376023],[0.561953,-0.38268],[0.564717,-0.386008],[0.564717,-0.389336],[0.566099,-0.392665],[0.567941,-0.379352],[0.568862,-0.379352],[0.568862,-0.38268],[0.570705,-0.386008],[0.570705,-0.389336],[0.572087,-0.389336],[0.572087,-0.392665],[0.57439,-0.392665],[0.575311,-0.386008],[0.579456,-0.379352]]},{"kind":"ridge","points":[[0.55228,-0.768755],[0.546753,-0.755442],[0.545831,-0.748785],[0.54445,-0.748785],[0.539843,-0.735472]]},{"kind":"ridge","points":[[0.55228,-0.575717],[0.553201,-0.575717],[0.554123,-0.565733],[0.555044,-0.565733],[0.556426,-0.55242]]},{"kind":"ridge","points":[[0.560571,-0.612328],[0.561032,-0.605671],[0.564256,-0.595687],[0.564256,-0.592358],[0.565177,-0.592358],[0.571626,-0.562404],[0.575772,-0.555748],[0.579456,-0.539107],[0.585905,-0.522466],[0.58959,-0.505824],[0.591433,-0.505824],[0.592814,-0.499168],[0.594196,-0.499168],[0.594657,-0.492511],[0.59696,-0.492511],[0.598802,-0.479199],[0.601105,-0.47587],[0.601105,-0.465886],[0.598802,-0.465886],[0.596499,-0.472542],[0.596039,-0.469214],[0.594196,-0.472542],[0.592814,-0.472542],[0.592814,-0.469214],[0.58959,-0.472542],[0.589129,-0.469214],[0.588208,-0.472542],[0.587748,-0.462557],[0.586366,-0.462557],[0.585905,-0.469214],[0.58222,-0.465886],[0.582681,-0.485855]]},{"kind":"ridge","points":[[0.563795,-0.455901],[0.560571,-0.459229],[0.55965,-0.452573],[0.558729,-0.452573],[0.558268,-0.462557],[0.555965,-0.465886],[0.555965,-0.462557],[0.554583,-0.459229],[0.554583,-0.452573]]},{"kind":"ridge","points":[[0.564717,-0.415962],[0.565638,-0.405978],[0.566559,-0.405978],[0.56748,-0.412634],[0.570705,-0.402649],[0.570705,-0.399321],[0.571626,-0.399321]]},{"kind":"ridge","points":[[0.57439,-0.792052],[0.572547,-0.785396],[0.572547,-0.782067],[0.571626,-0.782067],[0.571626,-0.778739],[0.56702,-0.765426],[0.56702,-0.762098],[0.568402,-0.755442],[0.573468,-0.755442],[0.573929,-0.752113],[0.575772,-0.752113],[0.575772,-0.755442],[0.577153,-0.75877],[0.580838,-0.75877]]},{"kind":"ridge","points":[[0.57439,-0.43926],[0.575311,-0.445916],[0.578075,-0.452573],[0.578535,-0.459229],[0.580378,-0.462557],[0.581299,-0.455901],[0.583141,-0.452573],[0.583602,-0.445916],[0.587287,-0.445916],[0.587748,-0.43926],[0.589129,-0.43926]]},{"kind":"ridge","points":[[0.57485,-0.692205],[0.572547,-0.685549],[0.571165,-0.672236],[0.572547,-0.668908],[0.57439,-0.675564],[0.575311,-0.685549]]},{"kind":"ridge","points":[[0.576232,-0.818678],[0.576232,-0.822006],[0.573468,-0.822006],[0.573468,-0.818678],[0.572087,-0.81535],[0.568402,-0.81535],[0.56748,-0.822006],[0.565638,-0.822006],[0.563795,-0.81535],[0.561953,-0.81535],[0.561492,-0.818678],[0.557807,-0.822006],[0.557347,-0.81535],[0.555504,-0.812022]]},{"kind":"ridge","points":[[0.576232,-0.818678],[0.578535,-0.81535],[0.578535,-0.812022],[0.580378,-0.808693],[0.580378,-0.805365],[0.582681,-0.798709],[0.582681,-0.79538],[0.586366,-0.79538],[0.586366,-0.792052],[0.588208,-0.788724],[0.593275,-0.788724],[0.595117,-0.792052],[0.595117,-0.79538],[0.59696,-0.79538],[0.597881,-0.788724],[0.597421,-0.778739],[0.598342,-0.782067],[0.597881,-0.785396]]},{"kind":"ridge","points":[[0.577153,-0.38268],[0.577153,-0.376023],[0.568862,-0.376023],[0.568402,-0.372695]]},{"kind":"ridge","points":[[0.578996,-0.479199],[0.578075,-0.469214],[0.575772,-0.469214],[0.573468,-0.459229],[0.573008,-0.452573],[0.570705,-0.452573],[0.570705,-0.455901],[0.569784,-0.455901],[0.569784,-0.459229],[0.567941,-0.465886],[0.566099,-0.462557]]},{"kind":"ridge","points":[[0.583602,-0.395993],[0.585905,-0.402649],[0.586366,-0.395993],[0.588208,-0.392665]]},{"kind":"ridge","points":[[0.587748,-0.41929],[0.590051,-0.415962],[0.590051,-0.409306],[0.592354,-0.412634]]},{"kind":"ridge","points":[[0.588669,-0.585702],[0.582681,-0.549091]]},{"kind":"ridge","points":[[0.589129,-0.445916],[0.58959,-0.435932],[0.593275,-0.445916],[0.599263,-0.445916],[0.599724,-0.449244],[0.601566,-0.445916],[0.602027,-0.452573],[0.603869,-0.452573],[0.603869,-0.445916],[0.605251,-0.442588]]},{"kind":"ridge","points":[[0.590511,-0.768755],[0.585905,-0.75877],[0.584984,-0.745457],[0.58222,-0.745457],[0.581299,-0.738801],[0.580378,-0.738801],[0.578996,-0.725488],[0.578996,-0.715503],[0.577614,-0.712175],[0.57485,-0.688877],[0.576693,-0.685549],[0.580838,-0.70219]]},{"kind":"ridge","points":[[0.595117,-0.792052],[0.595117,-0.782067],[0.592814,-0.775411],[0.592354,-0.768755],[0.593275,-0.768755],[0.593275,-0.775411]]},{"kind":"ridge","points":[[0.598342,-0.782067],[0.598802,-0.782067],[0.598342,-0.772083],[0.600645,-0.772083],[0.602027,-0.75877],[0.605251,-0.755442],[0.606172,-0.748785],[0.606172,-0.742129],[0.602948,-0.738801],[0.600184,-0.728816]]},{"kind":"ridge","points":[[0.599724,-0.628969],[0.596499,-0.622312],[0.593736,-0.599015],[0.592814,-0.599015],[0.590972,-0.585702]]},{"kind":"ridge","points":[[0.601105,-0.472542],[0.602487,-0.472542],[0.603409,-0.465886],[0.607094,-0.459229],[0.607094,-0.452573],[0.60479,-0.452573]]},{"kind":"ridge","points":[[0.606172,-0.745457],[0.609857,-0.745457],[0.610778,-0.752113],[0.614924,-0.75877],[0.616766,-0.745457],[0.617688,-0.745457],[0.618148,-0.738801],[0.620451,-0.732144],[0.620451,-0.728816],[0.621373,-0.728816],[0.621833,-0.722159],[0.622754,-0.722159],[0.623215,-0.715503],[0.625979,-0.712175],[0.627821,-0.705518],[0.632888,-0.70219],[0.640719,-0.685549],[0.648088,-0.678892],[0.648549,-0.675564],[0.64947,-0.675564],[0.650392,-0.682221],[0.652234,-0.685549],[0.652234,-0.688877],[0.654998,-0.688877],[0.65684,-0.682221],[0.661446,-0.688877],[0.661907,-0.695534],[0.665131,-0.70219],[0.666974,-0.708846],[0.666974,-0.712175],[0.670659,-0.722159],[0.670659,-0.725488],[0.672501,-0.725488],[0.672501,-0.712175],[0.673422,-0.708846],[0.673422,-0.70219]]},{"kind":"ridge","points":[[0.606633,-0.41929],[0.608936,-0.422619],[0.608936,-0.425947],[0.610318,-0.429275],[0.61216,-0.41929],[0.61216,-0.409306],[0.614463,-0.405978],[0.615845,-0.415962],[0.617227,-0.412634]]},{"kind":"ridge","points":[[0.61907,-0.459229],[0.617688,-0.459229],[0.617688,-0.455901],[0.611239,-0.455901]]},{"kind":"ridge","points":[[0.620451,-0.482527],[0.622754,-0.482527],[0.623215,-0.47587],[0.625518,-0.479199],[0.626439,-0.472542],[0.629664,-0.472542],[0.631046,-0.469214],[0.631506,-0.462557],[0.632427,-0.462557]]},{"kind":"ridge","points":[[0.621373,-0.482527],[0.621373,-0.462557],[0.620912,-0.459229],[0.621373,-0.455901],[0.625518,-0.452573]]},{"kind":"ridge","points":[[0.624597,-0.442588],[0.626439,-0.442588],[0.627361,-0.452573],[0.631046,-0.442588],[0.635652,-0.442588]]},{"kind":"ridge","points":[[0.625979,-0.555748],[0.625058,-0.555748],[0.624597,-0.542435],[0.623215,-0.53245],[0.622294,-0.53245],[0.620912,-0.522466],[0.61953,-0.522466],[0.61907,-0.515809],[0.618148,-0.515809],[0.617227,-0.509153],[0.616306,-0.509153]]},{"kind":"ridge","points":[[0.63427,-0.462557],[0.635652,-0.465886],[0.637034,-0.455901],[0.639337,-0.455901],[0.639797,-0.459229],[0.642561,-0.452573],[0.643482,-0.445916],[0.644864,-0.449244],[0.644864,-0.452573],[0.646707,-0.452573],[0.647628,-0.459229],[0.650852,-0.462557]]},{"kind":"ridge","points":[[0.637955,-0.455901],[0.637955,-0.442588],[0.638876,-0.435932],[0.640258,-0.435932],[0.640258,-0.43926],[0.645785,-0.435932],[0.645785,-0.452573]]},{"kind":"ridge","points":[[0.640258,-0.435932],[0.640719,-0.422619],[0.637494,-0.41929]]},{"kind":"ridge","points":[[0.641179,-0.602343],[0.635191,-0.58903]]},{"kind":"ridge","points":[[0.645325,-0.38268],[0.6421,-0.379352],[0.641179,-0.369367],[0.6421,-0.369367],[0.64164,-0.376023]]},{"kind":"ridge","points":[[0.645785,-0.435932],[0.645785,-0.432603],[0.64901,-0.425947],[0.651773,-0.425947],[0.652234,-0.435932],[0.654076,-0.435932]]},{"kind":"ridge","points":[[0.646707,-0.638954],[0.65638,-0.625641]]},{"kind":"ridge","points":[[0.649931,-0.602343],[0.650392,-0.609],[0.653155,-0.609],[0.653155,-0.605671],[0.657301,-0.602343],[0.657301,-0.599015],[0.659604,-0.595687]]},{"kind":"ridge","points":[[0.650392,-0.678892],[0.650392,-0.672236],[0.652234,-0.672236],[0.659604,-0.658923],[0.664671,-0.658923],[0.664671,-0.655595],[0.665592,-0.655595],[0.665592,-0.652267],[0.666513,-0.652267],[0.666513,-0.648938],[0.667434,-0.648938],[0.668816,-0.638954],[0.671119,-0.632297],[0.678489,-0.628969],[0.678489,-0.625641],[0.680332,-0.625641],[0.680792,-0.622312],[0.687241,-0.618984],[0.687241,-0.615656],[0.692308,-0.615656],[0.698296,-0.602343],[0.700599,-0.602343]]},{"kind":"ridge","points":[[0.658683,-0.442588],[0.658683,-0.452573],[0.660064,-0.452573],[0.660064,-0.442588],[0.658222,-0.442588],[0.657761,-0.43926]]},{"kind":"ridge","points":[[0.659143,-0.628969],[0.662368,-0.622312],[0.663749,-0.625641],[0.665131,-0.618984],[0.677568,-0.615656],[0.677568,-0.612328],[0.680332,-0.609],[0.680332,-0.605671],[0.681253,-0.605671],[0.684017,-0.592358]]},{"kind":"ridge","points":[[0.659604,-0.442588],[0.659604,-0.432603],[0.661907,-0.432603],[0.661907,-0.425947],[0.660525,-0.425947]]},{"kind":"ridge","points":[[0.659604,-0.432603],[0.658683,-0.425947],[0.654998,-0.415962],[0.653616,-0.422619],[0.651773,-0.422619],[0.651773,-0.425947]]},{"kind":"ridge","points":[[0.660986,-0.592358],[0.669737,-0.582374]]},{"kind":"ridge","points":[[0.661907,-0.429275],[0.666053,-0.41929],[0.666053,-0.412634],[0.665592,-0.409306],[0.662368,-0.409306],[0.662368,-0.412634],[0.661446,-0.412634],[0.660525,-0.41929],[0.658222,-0.415962]]},{"kind":"ridge","points":[[0.662368,-0.409306],[0.661907,-0.402649],[0.660064,-0.402649],[0.660064,-0.399321],[0.65638,-0.392665]]},{"kind":"ridge","points":[[0.667895,-0.47587],[0.66421,-0.472542],[0.664671,-0.449244],[0.66421,-0.445916],[0.662368,-0.445916]]},{"kind":"ridge","points":[[0.672501,-0.722159],[0.674344,-0.722159],[0.674344,-0.718831],[0.676647,-0.712175],[0.678029,-0.712175],[0.678029,-0.708846],[0.680332,-0.70219],[0.681713,-0.692205],[0.682635,-0.692205],[0.682635,-0.688877],[0.685398,-0.675564],[0.687241,-0.672236]]},{"kind":"ridge","points":[[0.672501,-0.715503],[0.671119,-0.712175],[0.67158,-0.70219],[0.669277,-0.682221]]},{"kind":"ridge","points":[[0.672962,-0.41929],[0.673883,-0.41929],[0.673883,-0.412634],[0.672962,-0.41929],[0.669737,-0.415962],[0.668356,-0.425947],[0.666974,-0.422619],[0.667434,-0.412634],[0.669737,-0.412634],[0.669737,-0.415962]]},{"kind":"ridge","points":[[0.674344,-0.485855],[0.676647,-0.499168],[0.677568,-0.492511],[0.677568,-0.482527],[0.67895,-0.479199],[0.681713,-0.482527],[0.682174,-0.479199]]},{"kind":"ridge","points":[[0.674344,-0.485855],[0.672962,-0.492511],[0.672041,-0.489183],[0.671119,-0.47587],[0.669737,-0.47587]]},{"kind":"ridge","points":[[0.679871,-0.675564],[0.67895,-0.678892],[0.67895,-0.685549],[0.677107,-0.698862],[0.676186,-0.698862],[0.675725,-0.685549],[0.675265,-0.685549],[0.674804,-0.675564],[0.673883,-0.672236],[0.673883,-0.665579],[0.672501,-0.655595]]},{"kind":"ridge","points":[[0.679871,-0.479199],[0.680332,-0.459229],[0.67941,-0.455901],[0.674344,-0.455901],[0.674344,-0.462557],[0.673422,-0.465886],[0.670198,-0.465886],[0.667895,-0.455901],[0.666974,-0.455901]]},{"kind":"ridge","points":[[0.680332,-0.465886],[0.682635,-0.465886],[0.682635,-0.462557],[0.68632,-0.455901],[0.687241,-0.449244],[0.691386,-0.452573],[0.69369,-0.445916]]},{"kind":"ridge","points":[[0.683556,-0.582374],[0.684938,-0.579045],[0.68632,-0.565733],[0.687702,-0.565733],[0.689083,-0.559076]]},{"kind":"ridge","points":[[0.684938,-0.43926],[0.683095,-0.43926],[0.682174,-0.432603],[0.681253,-0.432603],[0.681253,-0.429275],[0.67941,-0.429275],[0.676647,-0.422619]]},{"kind":"ridge","points":[[0.687702,-0.515809],[0.689544,-0.522466],[0.691386,-0.509153],[0.692308,-0.489183],[0.69415,-0.489183],[0.69415,-0.485855],[0.695532,-0.485855],[0.696453,-0.479199],[0.696453,-0.469214],[0.69369,-0.452573],[0.69415,-0.442588],[0.697374,-0.445916],[0.697835,-0.442588],[0.706126,-0.43926],[0.707508,-0.429275],[0.709811,-0.425947]]},{"kind":"ridge","points":[[0.687702,-0.515809],[0.685859,-0.509153],[0.684938,-0.492511],[0.685859,-0.485855],[0.687702,-0.485855]]},{"kind":"ridge","points":[[0.687702,-0.449244],[0.687702,-0.442588],[0.684938,-0.445916],[0.684938,-0.43926],[0.685859,-0.43926],[0.685859,-0.442588]]},{"kind":"ridge","points":[[0.692308,-0.559076],[0.695532,-0.549091],[0.696914,-0.549091],[0.696914,-0.545763],[0.701981,-0.539107]]},{"kind":"ridge","points":[[0.699217,-0.469214],[0.700138,-0.472542],[0.70152,-0.469214],[0.702902,-0.459229],[0.704744,-0.462557],[0.705205,-0.455901]]},{"kind":"ridge","points":[[0.707508,-0.452573],[0.709351,-0.449244],[0.709811,-0.442588],[0.712575,-0.445916],[0.713496,-0.43926],[0.715339,-0.435932],[0.715339,-0.425947],[0.713496,-0.425947]]},{"kind":"ridge","points":[[0.710272,-0.376023],[0.711654,-0.376023],[0.711654,-0.386008],[0.712575,-0.392665],[0.713496,-0.392665],[0.714878,-0.379352],[0.717181,-0.386008],[0.719945,-0.38268],[0.719945,-0.386008],[0.721327,-0.389336],[0.723169,-0.38268],[0.723169,-0.379352],[0.724551,-0.379352],[0.725012,-0.366039],[0.726854,-0.362711]]},{"kind":"ridge","points":[[0.715339,-0.432603],[0.717642,-0.429275],[0.718102,-0.422619],[0.719945,-0.41929]]},{"kind":"ridge","points":[[0.715799,-0.722159],[0.715799,-0.712175],[0.714878,-0.708846],[0.714417,-0.698862],[0.713035,-0.695534]]},{"kind":"ridge","points":[[0.719484,-0.432603],[0.719945,-0.43926],[0.720866,-0.435932],[0.721327,-0.422619],[0.723169,-0.425947],[0.725012,-0.412634],[0.729157,-0.41929],[0.730078,-0.412634],[0.731,-0.412634],[0.731,-0.409306],[0.732842,-0.409306],[0.732842,-0.405978],[0.735145,-0.405978],[0.735606,-0.409306],[0.736527,-0.402649],[0.734684,-0.399321],[0.734684,-0.405978]]},{"kind":"ridge","points":[[0.727775,-0.725488],[0.725012,-0.732144],[0.719484,-0.735472],[0.71672,-0.722159],[0.714878,-0.722159],[0.714878,-0.725488],[0.713035,-0.725488],[0.712575,-0.728816],[0.707508,-0.728816],[0.707047,-0.725488],[0.700599,-0.722159],[0.700599,-0.718831],[0.699678,-0.718831],[0.697374,-0.708846],[0.697374,-0.705518],[0.690926,-0.682221],[0.687702,-0.675564],[0.687241,-0.665579],[0.694611,-0.632297],[0.694611,-0.628969],[0.700599,-0.609],[0.701059,-0.599015],[0.703823,-0.595687],[0.703823,-0.592358],[0.705205,-0.58903],[0.707508,-0.58903],[0.707508,-0.585702],[0.70889,-0.585702],[0.712575,-0.575717],[0.720866,-0.575717],[0.720866,-0.572389],[0.723169,-0.569061],[0.723169,-0.565733],[0.726393,-0.562404],[0.726393,-0.559076],[0.729157,-0.555748],[0.729157,-0.55242],[0.731,-0.55242],[0.73146,-0.549091],[0.734684,-0.55242],[0.739291,-0.539107],[0.743436,-0.539107],[0.747121,-0.529122],[0.750345,-0.529122],[0.75403,-0.515809],[0.756333,-0.515809],[0.757715,-0.509153],[0.76094,-0.509153],[0.765546,-0.49584],[0.771994,-0.492511],[0.774298,-0.482527],[0.774298,-0.479199],[0.778904,-0.469214],[0.781207,-0.455901],[0.786274,-0.452573],[0.789037,-0.43926],[0.794565,-0.425947],[0.799632,-0.41929],[0.801474,-0.412634],[0.803777,-0.412634],[0.805159,-0.405978],[0.80562,-0.389336]]},{"kind":"ridge","points":[[0.729618,-0.38268],[0.729618,-0.389336],[0.728696,-0.392665],[0.727315,-0.389336],[0.727315,-0.38268],[0.732842,-0.379352],[0.733303,-0.386008],[0.734224,-0.386008],[0.734684,-0.379352],[0.736527,-0.376023]]},{"kind":"ridge","points":[[0.736527,-0.402649],[0.741594,-0.399321],[0.742515,-0.409306],[0.743436,-0.402649],[0.746661,-0.402649],[0.749885,-0.392665],[0.755412,-0.395993],[0.755873,-0.386008],[0.751727,-0.386008],[0.751267,-0.392665]]},{"kind":"ridge","points":[[0.736988,-0.386008],[0.741133,-0.38268],[0.741594,-0.372695],[0.743436,-0.372695],[0.743436,-0.376023],[0.744818,-0.379352]]},{"kind":"ridge","points":[[0.741133,-0.539107],[0.741594,-0.529122],[0.742976,-0.529122],[0.742976,-0.525794],[0.746661,-0.519137]]},{"kind":"ridge","points":[[0.7462,-0.748785],[0.748503,-0.755442],[0.748503,-0.75877],[0.749424,-0.75877],[0.749424,-0.762098],[0.751267,-0.762098],[0.751267,-0.75877],[0.752188,-0.75877],[0.753109,-0.752113],[0.756333,-0.748785],[0.757255,-0.742129],[0.760018,-0.738801],[0.763243,-0.712175],[0.766928,-0.718831],[0.767849,-0.725488],[0.769231,-0.725488],[0.769231,-0.728816],[0.770152,-0.728816],[0.771073,-0.735472],[0.776601,-0.735472],[0.779364,-0.725488],[0.781667,-0.725488],[0.781667,-0.722159],[0.784892,-0.715503]]},{"kind":"ridge","points":[[0.7462,-0.748785],[0.745739,-0.755442],[0.744818,-0.755442],[0.744818,-0.75877],[0.742515,-0.768755],[0.736066,-0.762098],[0.736066,-0.75877],[0.735145,-0.75877],[0.732842,-0.742129],[0.729157,-0.728816],[0.729157,-0.718831],[0.730539,-0.718831]]},{"kind":"ridge","points":[[0.749424,-0.512481],[0.752649,-0.499168],[0.753109,-0.492511],[0.75403,-0.492511],[0.754491,-0.499168]]},{"kind":"ridge","points":[[0.7614,-0.705518],[0.7614,-0.698862],[0.755412,-0.682221],[0.754952,-0.675564],[0.752188,-0.668908],[0.752188,-0.665579],[0.749885,-0.658923],[0.748503,-0.648938]]},{"kind":"ridge","points":[[0.763243,-0.712175],[0.762782,-0.705518],[0.757255,-0.708846]]},{"kind":"ridge","points":[[0.765085,-0.395993],[0.763243,-0.395993],[0.762782,-0.389336],[0.760018,-0.389336]]},{"kind":"ridge","points":[[0.765546,-0.38268],[0.767388,-0.38268],[0.767388,-0.386008],[0.769691,-0.389336],[0.771073,-0.386008],[0.771073,-0.379352],[0.775679,-0.379352],[0.777061,-0.372695]]},{"kind":"ridge","points":[[0.771994,-0.725488],[0.767849,-0.695534]]},{"kind":"ridge","points":[[0.772455,-0.405978],[0.773376,-0.409306],[0.774758,-0.392665],[0.776601,-0.395993],[0.780746,-0.395993],[0.781667,-0.392665],[0.782589,-0.399321],[0.785352,-0.399321]]},{"kind":"ridge","points":[[0.789498,-0.412634],[0.789037,-0.41929],[0.788577,-0.415962],[0.786734,-0.415962],[0.786734,-0.412634],[0.785352,-0.409306],[0.785352,-0.395993],[0.788116,-0.395993],[0.788577,-0.392665],[0.791801,-0.395993],[0.792722,-0.389336],[0.794104,-0.392665],[0.794104,-0.386008],[0.793183,-0.386008],[0.793183,-0.389336]]},{"kind":"ridge","points":[[0.793183,-0.692205],[0.793183,-0.672236],[0.792722,-0.672236],[0.792722,-0.665579],[0.791801,-0.658923],[0.791801,-0.648938],[0.79088,-0.635625],[0.788116,-0.618984],[0.787655,-0.592358],[0.785352,-0.575717],[0.782589,-0.525794]]},{"kind":"ridge","points":[[0.799171,-0.752113],[0.799171,-0.742129],[0.796868,-0.728816],[0.795486,-0.705518]]},{"kind":"ridge","points":[[0.805159,-0.405978],[0.80562,-0.409306],[0.807923,-0.409306],[0.808383,-0.405978],[0.812068,-0.409306],[0.812068,-0.395993],[0.812989,-0.392665],[0.812989,-0.38268],[0.810226,-0.38268],[0.810226,-0.376023],[0.810686,-0.372695],[0.812529,-0.372695]]},{"kind":"ridge","points":[[0.805159,-0.402649],[0.802856,-0.395993],[0.802856,-0.392665],[0.801013,-0.395993],[0.800553,-0.392665],[0.795486,-0.392665],[0.794104,-0.389336]]},{"kind":"ridge","points":[[0.80608,-0.788724],[0.813911,-0.788724],[0.815292,-0.785396],[0.815292,-0.782067],[0.823123,-0.772083],[0.823123,-0.768755],[0.825887,-0.762098],[0.826808,-0.762098],[0.82819,-0.772083],[0.836481,-0.772083],[0.836942,-0.775411],[0.84339,-0.775411],[0.845233,-0.772083],[0.845693,-0.775411],[0.847536,-0.775411]]},{"kind":"ridge","points":[[0.80608,-0.788724],[0.804698,-0.788724],[0.799632,-0.752113],[0.796407,-0.752113],[0.796407,-0.748785],[0.795025,-0.748785],[0.795025,-0.745457],[0.793183,-0.742129],[0.789959,-0.742129],[0.789498,-0.735472],[0.785352,-0.718831],[0.784431,-0.712175],[0.784431,-0.705518],[0.782589,-0.698862],[0.782128,-0.692205],[0.775219,-0.662251],[0.775219,-0.655595],[0.772916,-0.638954],[0.771994,-0.638954],[0.770152,-0.625641],[0.769231,-0.625641],[0.766928,-0.605671],[0.765085,-0.602343],[0.761861,-0.579045]]},{"kind":"ridge","points":[[0.806541,-0.768755],[0.807462,-0.768755],[0.808844,-0.752113],[0.808844,-0.745457],[0.812068,-0.732144],[0.81345,-0.718831],[0.814832,-0.715503],[0.815292,-0.705518],[0.818517,-0.688877],[0.818977,-0.678892],[0.821281,-0.672236],[0.821741,-0.665579],[0.822662,-0.665579],[0.823584,-0.655595],[0.824505,-0.655595]]},{"kind":"ridge","points":[[0.810226,-0.712175],[0.810226,-0.705518],[0.809304,-0.70219],[0.809304,-0.692205],[0.808844,-0.692205],[0.808844,-0.685549],[0.808383,-0.685549],[0.806541,-0.652267],[0.80608,-0.652267],[0.80608,-0.64561],[0.80562,-0.64561],[0.805159,-0.622312],[0.804698,-0.622312],[0.804238,-0.609],[0.802856,-0.599015],[0.802395,-0.572389],[0.801935,-0.572389],[0.801474,-0.559076],[0.800092,-0.55242],[0.799632,-0.539107],[0.79871,-0.535778],[0.797789,-0.515809],[0.796407,-0.509153],[0.795486,-0.49584]]},{"kind":"ridge","points":[[0.812989,-0.386008],[0.818517,-0.386008],[0.82082,-0.379352],[0.824044,-0.379352]]},{"kind":"ridge","points":[[0.821741,-0.399321],[0.821741,-0.392665],[0.824044,-0.386008],[0.824044,-0.379352],[0.826347,-0.386008]]},{"kind":"ridge","points":[[0.827269,-0.542435],[0.829572,-0.525794],[0.830493,-0.512481]]},{"kind":"ridge","points":[[0.832796,-0.708846],[0.834178,-0.695534],[0.83556,-0.692205],[0.836942,-0.682221]]},{"kind":"ridge","points":[[0.838323,-0.662251],[0.836481,-0.662251],[0.836481,-0.658923],[0.83556,-0.658923],[0.832796,-0.64561],[0.831875,-0.618984],[0.832335,-0.615656],[0.832335,-0.602343]]},{"kind":"ridge","points":[[0.841087,-0.502496],[0.840166,-0.502496],[0.838784,-0.489183],[0.83556,-0.482527],[0.832796,-0.459229],[0.831875,-0.459229]]},{"kind":"ridge","points":[[0.853524,-0.725488],[0.851221,-0.698862],[0.85076,-0.678892],[0.848918,-0.665579],[0.848918,-0.658923],[0.848457,-0.658923],[0.848457,-0.652267],[0.847075,-0.635625]]},{"kind":"ridge","points":[[0.857209,-0.838647],[0.856287,-0.838647],[0.848918,-0.785396],[0.847536,-0.782067],[0.847996,-0.772083],[0.85076,-0.775411]]},{"kind":"ridge","points":[[0.85813,-0.841976],[0.85813,-0.845304],[0.863197,-0.845304],[0.866421,-0.838647],[0.872409,-0.838647],[0.872409,-0.835319],[0.876094,-0.835319],[0.876555,-0.831991],[0.877015,-0.835319],[0.8807,-0.835319],[0.881161,-0.831991],[0.886228,-0.831991],[0.886688,-0.828663],[0.890834,-0.828663],[0.891294,-0.825334],[0.898204,-0.831991],[0.898664,-0.822006],[0.897743,-0.81535]]},{"kind":"ridge","points":[[0.859051,-0.825334],[0.858591,-0.81535],[0.854906,-0.792052]]},{"kind":"ridge","points":[[0.859972,-0.762098],[0.858591,-0.75877],[0.858591,-0.748785],[0.859972,-0.745457],[0.861354,-0.718831],[0.863197,-0.708846],[0.863197,-0.70219]]},{"kind":"ridge","points":[[0.860433,-0.465886],[0.859051,-0.462557],[0.855827,-0.43926]]},{"kind":"ridge","points":[[0.867342,-0.785396],[0.864579,-0.782067],[0.863197,-0.788724],[0.861815,-0.788724],[0.859972,-0.782067],[0.855366,-0.785396],[0.855366,-0.782067],[0.852602,-0.778739]]},{"kind":"ridge","points":[[0.867803,-0.792052],[0.867342,-0.785396],[0.869185,-0.782067],[0.873791,-0.798709],[0.876555,-0.798709],[0.884385,-0.772083]]},{"kind":"ridge","points":[[0.898204,-0.665579],[0.894979,-0.64561],[0.894519,-0.635625],[0.892676,-0.632297],[0.892216,-0.625641],[0.891294,-0.625641],[0.888991,-0.605671],[0.88807,-0.605671],[0.886688,-0.592358],[0.885306,-0.58903],[0.883464,-0.575717],[0.882543,-0.555748],[0.8807,-0.549091]]},{"kind":"ridge","points":[[0.899585,-0.712175],[0.899585,-0.688877],[0.901428,-0.675564]]},{"kind":"ridge","points":[[0.900507,-0.831991],[0.900967,-0.835319],[0.90327,-0.835319],[0.905573,-0.828663],[0.905573,-0.825334],[0.906495,-0.825334],[0.906495,-0.822006],[0.912022,-0.812022],[0.912022,-0.808693],[0.913404,-0.808693],[0.913404,-0.805365],[0.914786,-0.805365],[0.914786,-0.802037],[0.919392,-0.792052],[0.919392,-0.782067],[0.91755,-0.778739]]},{"kind":"ridge","points":[[0.900507,-0.831991],[0.900507,-0.822006],[0.899585,-0.818678],[0.898204,-0.79538]]},{"kind":"ridge","points":[[0.909258,-0.628969],[0.906495,-0.618984],[0.904192,-0.602343],[0.901889,-0.595687],[0.901428,-0.585702],[0.899585,-0.579045],[0.897282,-0.559076],[0.896361,-0.559076],[0.894979,-0.549091],[0.893597,-0.545763],[0.890373,-0.522466],[0.884385,-0.49584],[0.883464,-0.485855],[0.881161,-0.479199],[0.8807,-0.472542],[0.879779,-0.472542],[0.879318,-0.465886],[0.878397,-0.465886],[0.877936,-0.459229],[0.877015,-0.459229],[0.876094,-0.449244],[0.87333,-0.435932]]},{"kind":"ridge","points":[[0.91018,-0.445916],[0.907416,-0.43926],[0.905573,-0.425947],[0.903731,-0.422619],[0.903731,-0.41929],[0.901428,-0.409306]]},{"kind":"ridge","points":[[0.919392,-0.785396],[0.920313,-0.788724],[0.926301,-0.788724],[0.926762,-0.792052],[0.94012,-0.792052],[0.942883,-0.785396],[0.950253,-0.785396],[0.95486,-0.79538],[0.95486,-0.798709],[0.958084,-0.798709],[0.958084,-0.79538],[0.959466,-0.79538],[0.967757,-0.775411],[0.974205,-0.768755],[0.976969,-0.75877],[0.982036,-0.752113],[0.989406,-0.735472],[0.998618,-0.725488],[0.999079,-0.722159],[0.999539,-0.725488]]},{"kind":"ridge","points":[[0.929526,-0.738801],[0.925841,-0.735472],[0.923538,-0.742129],[0.923538,-0.738801],[0.922156,-0.738801],[0.920774,-0.732144],[0.915707,-0.732144],[0.915707,-0.735472],[0.912943,-0.735472],[0.908798,-0.745457],[0.906955,-0.738801],[0.906495,-0.732144],[0.901889,-0.732144],[0.900507,-0.735472],[0.899125,-0.732144],[0.899125,-0.728816],[0.897282,-0.728816],[0.895901,-0.735472],[0.894058,-0.735472],[0.891294,-0.722159],[0.889452,-0.722159],[0.887609,-0.712175],[0.886228,-0.712175],[0.884846,-0.698862],[0.883003,-0.695534],[0.876555,-0.665579],[0.873791,-0.658923],[0.871948,-0.64561],[0.870567,-0.642282],[0.868724,-0.625641],[0.867342,-0.622312],[0.8655,-0.605671],[0.861815,-0.595687],[0.860433,-0.582374],[0.859051,-0.582374],[0.857209,-0.575717],[0.855827,-0.562404],[0.852602,-0.555748],[0.850299,-0.535778],[0.846154,-0.525794],[0.844311,-0.512481],[0.84339,-0.512481]]},{"kind":"ridge","points":[[0.934592,-0.735472],[0.94058,-0.718831],[0.946568,-0.722159],[0.947029,-0.715503],[0.951175,-0.705518],[0.952096,-0.698862],[0.959926,-0.695534],[0.959926,-0.698862],[0.961308,-0.70219],[0.963151,-0.695534],[0.968217,-0.695534],[0.97052,-0.685549],[0.972363,-0.685549]]},{"kind":"ridge","points":[[0.935514,-0.502496],[0.933211,-0.49584],[0.93275,-0.489183],[0.930447,-0.485855],[0.930447,-0.482527],[0.926762,-0.485855],[0.92538,-0.482527],[0.92538,-0.479199],[0.923998,-0.479199],[0.923998,-0.47587],[0.920774,-0.462557]]},{"kind":"ridge","points":[[0.952096,-0.549091],[0.953478,-0.555748],[0.958084,-0.559076],[0.960387,-0.565733],[0.968678,-0.565733],[0.97052,-0.559076],[0.976048,-0.555748],[0.97789,-0.542435],[0.982497,-0.545763],[0.986642,-0.53245],[0.989406,-0.535778],[0.993551,-0.525794],[0.993551,-0.522466],[0.996776,-0.522466],[0.999539,-0.515809]]},{"kind":"ridge","points":[[0.975587,-0.682221],[0.976509,-0.682221],[0.97743,-0.675564],[0.982957,-0.675564],[0.9848,-0.668908],[0.988485,-0.668908],[0.988945,-0.672236],[0.993551,-0.655595],[0.995394,-0.658923],[0.998158,-0.648938],[0.999539,-0.648938]]},{"kind":"ridge","points":[[0.980654,-0.38268],[0.981115,-0.379352],[0.987563,-0.379352]]},{"kind":"faces","points":[[0.000921,-0.372695],[0.001842,-0.372695],[0.002764,-0.366039],[0.006909,-0.366039],[0.00737,-0.359382],[0.009673,-0.359382],[0.010594,-0.366039],[0.012437,-0.366039],[0.012897,-0.356054],[0.01474,-0.352726],[0.023952,-0.346069],[0.023952,-0.339413],[0.021649,-0.339413],[0.021188,-0.336085],[0.018425,-0.336085],[0.017964,-0.339413],[0.016582,-0.336085],[0.015661,-0.3261],[0.013819,-0.319444],[0.013819,-0.312787],[0.011515,-0.309459],[0.011515,-0.306131],[0.004606,-0.302802],[0.004146,-0.299474],[0.002764,-0.299474],[0.002303,-0.306131],[0.002764,-0.309459],[0.008291,-0.309459],[0.008291,-0.302802]]},{"kind":"faces","points":[[0.004146,-0.186314],[0.001382,-0.186314],[0.001382,-0.163017],[0.005067,-0.163017]]},{"kind":"faces","points":[[0.00737,-0.359382],[0.003224,-0.359382],[0.002764,-0.356054],[0.004146,-0.346069],[0.004146,-0.339413],[0.001382,-0.339413],[0.001382,-0.329428],[0.002303,-0.322772],[0.003224,-0.3261],[0.00783,-0.3261],[0.009212,-0.319444],[0.011976,-0.319444],[0.012437,-0.309459]]},{"kind":"faces","points":[[0.009212,-0.216268],[0.008291,-0.216268],[0.00737,-0.206284],[0.00737,-0.192971],[0.00783,-0.189643],[0.00737,-0.17633],[0.009212,-0.173001]]},{"kind":"faces","points":[[0.011976,-0.219597],[0.013819,-0.216268],[0.014279,-0.17633],[0.012437,-0.17633],[0.011976,-0.219597],[0.009212,-0.219597],[0.009212,-0.163017],[0.009673,-0.159688],[0.018885,-0.159688],[0.018885,-0.166345],[0.018425,-0.166345],[0.018885,-0.17633],[0.019807,-0.179658],[0.023491,-0.179658],[0.023491,-0.209612],[0.023952,-0.21294],[0.026716,-0.21294],[0.026716,-0.216268],[0.031783,-0.209612],[0.031783,-0.169673],[0.032704,-0.169673],[0.032704,-0.189643],[0.033625,-0.192971],[0.037771,-0.192971],[0.038231,-0.189643],[0.040534,-0.192971],[0.040534,-0.186314],[0.041456,-0.182986]]},{"kind":"faces","points":[[0.012437,-0.256207],[0.012437,-0.249551],[0.011515,-0.242894],[0.010594,-0.242894],[0.010134,-0.249551],[0.009212,-0.246222],[0.00737,-0.249551],[0.006909,-0.239566],[0.005067,-0.239566],[0.004606,-0.246222],[0.001842,-0.246222],[0,-0.239566],[0,-0.23291]]},{"kind":"faces","points":[[0.01474,-0.266192],[0.015661,-0.266192],[0.016122,-0.256207],[0.020267,-0.256207],[0.021188,-0.252879],[0.021188,-0.242894],[0.019346,-0.246222],[0.019346,-0.256207]]},{"kind":"faces","points":[[0.021188,-0.249551],[0.024873,-0.249551],[0.025795,-0.252879],[0.026716,-0.249551],[0.026716,-0.242894],[0.024873,-0.242894],[0.024413,-0.23291],[0.02257,-0.236238],[0.021188,-0.23291],[0.016582,-0.23291],[0.016122,-0.229581],[0.012437,-0.229581],[0.011976,-0.23291]]},{"kind":"faces","points":[[0.02211,-0.422619],[0.02211,-0.415962],[0.024873,-0.412634],[0.024873,-0.402649],[0.024413,-0.402649],[0.024413,-0.389336],[0.021188,-0.389336],[0.021188,-0.379352],[0.024873,-0.369367],[0.029019,-0.366039],[0.030861,-0.359382],[0.034086,-0.362711],[0.036849,-0.352726],[0.039152,-0.352726],[0.039152,-0.346069],[0.035468,-0.346069],[0.035007,-0.342741],[0.035007,-0.336085],[0.040074,-0.339413],[0.040074,-0.332756],[0.038231,-0.332756],[0.038231,-0.339413]]},{"kind":"faces","points":[[0.02257,-0.339413],[0.023031,-0.3261],[0.023491,-0.3261],[0.023031,-0.309459],[0.02257,-0.306131],[0.019346,-0.306131],[0.017964,-0.302802],[0.017503,-0.296146],[0.016582,-0.296146]]},{"kind":"faces","points":[[0.023491,-0.196299],[0.017964,-0.196299],[0.017503,-0.189643],[0.017964,-0.186314],[0.017964,-0.169673],[0.018425,-0.169673]]},{"kind":"faces","points":[[0.023952,-0.342741],[0.025795,-0.342741],[0.027176,-0.349398],[0.030861,-0.342741],[0.031783,-0.349398],[0.032704,-0.349398],[0.033164,-0.336085],[0.031322,-0.336085],[0.030861,-0.342741]]},{"kind":"faces","points":[[0.026716,-0.246222],[0.028558,-0.246222],[0.030401,-0.252879],[0.032704,-0.239566],[0.032704,-0.229581],[0.035468,-0.229581],[0.035928,-0.23291],[0.038692,-0.229581],[0.038231,-0.219597]]},{"kind":"faces","points":[[0.028098,-0.21294],[0.027637,-0.163017],[0.042377,-0.163017]]},{"kind":"faces","points":[[0.034546,-0.336085],[0.035007,-0.3261],[0.03731,-0.319444],[0.040074,-0.299474],[0.040995,-0.299474],[0.041916,-0.309459],[0.044219,-0.309459],[0.04514,-0.302802],[0.047444,-0.306131],[0.049286,-0.296146],[0.050207,-0.296146],[0.051589,-0.312787],[0.05251,-0.312787],[0.05251,-0.316115],[0.054353,-0.319444],[0.054353,-0.322772],[0.058038,-0.3261],[0.058498,-0.332756]]},{"kind":"faces","points":[[0.034546,-0.329428],[0.034086,-0.3261],[0.029019,-0.322772],[0.027637,-0.319444],[0.027637,-0.316115],[0.028098,-0.312787],[0.02994,-0.312787],[0.02994,-0.316115],[0.030861,-0.316115],[0.030861,-0.312787],[0.032243,-0.312787],[0.032243,-0.316115],[0.036389,-0.312787],[0.036849,-0.319444]]},{"kind":"faces","points":[[0.038692,-0.222925],[0.041456,-0.216268],[0.041456,-0.179658],[0.042377,-0.17633],[0.042377,-0.163017],[0.045601,-0.163017]]},{"kind":"faces","points":[[0.049286,-0.346069],[0.044219,-0.346069],[0.044219,-0.339413],[0.05205,-0.339413],[0.053892,-0.342741],[0.054353,-0.336085],[0.05942,-0.332756],[0.058959,-0.346069],[0.061262,-0.346069],[0.060801,-0.329428],[0.062183,-0.322772],[0.063565,-0.322772],[0.065408,-0.329428],[0.06725,-0.3261],[0.069093,-0.332756],[0.070474,-0.332756],[0.070474,-0.342741],[0.071856,-0.346069],[0.077384,-0.346069],[0.077384,-0.349398],[0.078766,-0.352726],[0.080608,-0.349398],[0.081529,-0.342741],[0.084293,-0.339413],[0.084293,-0.329428],[0.081069,-0.329428],[0.081069,-0.319444],[0.088439,-0.312787],[0.091663,-0.302802],[0.093505,-0.302802],[0.093966,-0.306131],[0.096269,-0.302802],[0.09673,-0.309459],[0.097651,-0.309459],[0.098572,-0.299474],[0.102257,-0.296146],[0.103639,-0.309459],[0.105021,-0.312787],[0.110088,-0.309459]]},{"kind":"faces","points":[[0.049286,-0.229581],[0.050207,-0.23291],[0.051589,-0.229581],[0.051589,-0.179658],[0.05942,-0.17633]]},{"kind":"faces","points":[[0.049286,-0.229581],[0.048825,-0.17633],[0.049286,-0.173001],[0.051129,-0.173001],[0.051129,-0.179658],[0.051589,-0.179658]]},{"kind":"faces","points":[[0.049286,-0.229581],[0.046983,-0.229581],[0.046062,-0.222925],[0.046522,-0.21294],[0.046062,-0.209612],[0.045601,-0.163017],[0.049747,-0.163017],[0.049747,-0.173001]]},{"kind":"faces","points":[[0.053432,-0.209612],[0.053892,-0.202955],[0.056195,-0.202955],[0.056656,-0.222925],[0.058038,-0.222925],[0.058038,-0.209612],[0.058498,-0.206284],[0.060341,-0.206284],[0.061262,-0.199627],[0.061262,-0.192971],[0.062644,-0.192971],[0.062644,-0.196299],[0.066789,-0.192971]]},{"kind":"faces","points":[[0.054353,-0.179658],[0.054353,-0.163017],[0.055274,-0.159688],[0.063105,-0.163017]]},{"kind":"faces","points":[[0.063565,-0.289489],[0.05942,-0.286161],[0.058959,-0.292818],[0.057117,-0.296146],[0.055274,-0.292818],[0.054813,-0.286161],[0.053892,-0.286161]]},{"kind":"faces","points":[[0.067711,-0.289489],[0.069553,-0.289489],[0.073238,-0.262864],[0.07462,-0.262864],[0.076002,-0.276177],[0.077384,-0.276177],[0.077844,-0.26952],[0.079226,-0.266192],[0.079226,-0.259535],[0.081529,-0.256207]]},{"kind":"faces","points":[[0.072317,-0.329428],[0.073699,-0.329428],[0.075081,-0.322772],[0.081069,-0.3261]]},{"kind":"faces","points":[[0.073699,-0.262864],[0.073699,-0.249551],[0.073238,-0.246222],[0.073699,-0.242894],[0.075541,-0.242894],[0.076002,-0.23291],[0.076923,-0.23291],[0.077844,-0.222925],[0.080147,-0.216268],[0.081529,-0.219597],[0.08199,-0.236238],[0.08245,-0.236238],[0.08245,-0.242894],[0.080608,-0.249551]]},{"kind":"faces","points":[[0.08245,-0.239566],[0.083832,-0.236238],[0.084293,-0.216268],[0.085214,-0.216268],[0.086135,-0.209612],[0.086135,-0.196299],[0.085214,-0.189643],[0.083832,-0.189643],[0.082911,-0.199627],[0.080147,-0.199627],[0.078766,-0.209612],[0.078305,-0.202955],[0.076462,-0.199627],[0.075081,-0.189643],[0.068171,-0.189643],[0.068171,-0.196299],[0.066789,-0.196299],[0.066789,-0.163017],[0.076002,-0.159688],[0.076002,-0.166345],[0.074159,-0.179658],[0.074159,-0.189643]]},{"kind":"faces","points":[[0.083832,-0.189643],[0.083832,-0.173001],[0.090281,-0.17633],[0.091663,-0.166345],[0.094887,-0.169673],[0.095808,-0.159688],[0.106863,-0.163017],[0.106863,-0.179658],[0.106403,-0.182986]]},{"kind":"faces","points":[[0.083832,-0.173001],[0.081529,-0.169673],[0.081069,-0.163017],[0.081529,-0.159688],[0.091202,-0.159688],[0.091663,-0.166345]]},{"kind":"faces","points":[[0.086135,-0.339413],[0.095808,-0.339413],[0.096269,-0.336085],[0.099493,-0.339413],[0.099493,-0.342741],[0.10456,-0.339413]]},{"kind":"faces","points":[[0.099954,-0.249551],[0.099954,-0.252879],[0.102257,-0.249551],[0.102257,-0.192971],[0.107324,-0.189643],[0.110548,-0.21294],[0.11193,-0.21294],[0.113312,-0.202955],[0.115615,-0.202955],[0.116536,-0.219597],[0.117918,-0.222925],[0.117918,-0.206284],[0.122064,-0.196299],[0.122064,-0.189643],[0.121142,-0.182986],[0.121142,-0.163017],[0.122985,-0.163017],[0.123445,-0.159688],[0.133579,-0.163017],[0.133579,-0.169673],[0.1345,-0.173001],[0.1345,-0.186314],[0.134961,-0.186314],[0.135421,-0.199627],[0.136343,-0.199627],[0.136343,-0.189643],[0.134961,-0.189643]]},{"kind":"faces","points":[[0.099954,-0.249551],[0.099954,-0.189643],[0.098572,-0.189643],[0.09719,-0.196299],[0.09719,-0.239566],[0.098111,-0.249551],[0.099954,-0.249551]]},{"kind":"faces","points":[[0.100875,-0.376023],[0.104099,-0.376023],[0.105021,-0.372695],[0.105021,-0.362711],[0.107784,-0.362711],[0.109166,-0.356054],[0.111469,-0.356054],[0.111469,-0.366039],[0.110548,-0.369367],[0.105021,-0.369367]]},{"kind":"faces","points":[[0.108245,-0.359382],[0.108706,-0.346069],[0.107784,-0.339413],[0.10456,-0.342741],[0.10456,-0.336085],[0.105942,-0.336085],[0.105942,-0.339413]]},{"kind":"faces","points":[[0.109166,-0.309459],[0.109627,-0.299474],[0.111469,-0.292818],[0.111469,-0.286161],[0.105021,-0.279505],[0.104099,-0.286161],[0.102257,-0.289489],[0.101796,-0.296146]]},{"kind":"faces","points":[[0.110548,-0.209612],[0.110548,-0.202955],[0.111469,-0.196299],[0.11193,-0.17633],[0.112851,-0.17633],[0.112851,-0.179658],[0.116536,-0.179658],[0.117457,-0.173001],[0.117457,-0.159688],[0.110548,-0.159688],[0.108706,-0.163017],[0.109166,-0.173001],[0.109166,-0.192971],[0.108706,-0.196299]]},{"kind":"faces","points":[[0.111469,-0.362711],[0.112391,-0.359382],[0.115154,-0.362711],[0.116076,-0.359382],[0.116076,-0.349398],[0.111469,-0.352726],[0.111469,-0.356054]]},{"kind":"faces","points":[[0.11193,-0.346069],[0.113772,-0.332756],[0.120221,-0.3261],[0.120221,-0.316115],[0.121142,-0.312787],[0.121603,-0.312787],[0.121603,-0.319444],[0.128973,-0.319444],[0.128973,-0.3261],[0.122524,-0.3261],[0.122524,-0.319444]]},{"kind":"faces","points":[[0.116997,-0.299474],[0.116997,-0.289489],[0.116536,-0.289489],[0.116997,-0.279505],[0.120221,-0.282833],[0.120221,-0.279505],[0.122524,-0.272848],[0.122524,-0.26952],[0.126209,-0.26952],[0.12667,-0.259535],[0.128973,-0.252879],[0.129894,-0.252879],[0.129894,-0.256207],[0.131737,-0.259535],[0.1345,-0.272848],[0.136343,-0.26952]]},{"kind":"faces","points":[[0.117918,-0.359382],[0.11976,-0.359382],[0.120682,-0.349398],[0.123445,-0.349398],[0.125288,-0.336085],[0.128052,-0.336085],[0.128973,-0.342741],[0.132197,-0.346069]]},{"kind":"faces","points":[[0.125288,-0.21294],[0.125288,-0.202955],[0.12667,-0.196299],[0.12667,-0.189643],[0.133579,-0.189643],[0.133579,-0.196299],[0.132197,-0.202955],[0.131276,-0.196299],[0.131276,-0.189643]]},{"kind":"faces","points":[[0.126209,-0.312787],[0.126209,-0.309459],[0.127591,-0.306131],[0.127591,-0.299474],[0.128973,-0.299474],[0.131276,-0.289489],[0.131276,-0.286161],[0.134961,-0.286161]]},{"kind":"faces","points":[[0.128973,-0.322772],[0.135421,-0.332756],[0.136343,-0.3261],[0.140949,-0.322772],[0.141409,-0.309459],[0.142791,-0.309459],[0.143252,-0.316115],[0.144634,-0.316115],[0.146476,-0.309459],[0.148779,-0.309459],[0.148779,-0.316115],[0.152004,-0.316115],[0.153386,-0.309459],[0.154767,-0.312787],[0.155689,-0.306131],[0.15707,-0.306131],[0.15707,-0.309459],[0.158913,-0.309459],[0.158913,-0.306131],[0.163519,-0.309459]]},{"kind":"faces","points":[[0.130355,-0.322772],[0.130355,-0.319444],[0.1345,-0.319444],[0.134961,-0.316115],[0.140949,-0.316115]]},{"kind":"faces","points":[[0.1345,-0.17633],[0.136343,-0.17633],[0.138185,-0.169673],[0.138185,-0.159688],[0.133579,-0.159688],[0.133579,-0.163017]]},{"kind":"faces","points":[[0.136343,-0.192971],[0.141409,-0.189643],[0.141409,-0.17633],[0.140949,-0.166345],[0.140488,-0.166345],[0.140949,-0.159688],[0.149701,-0.163017]]},{"kind":"faces","points":[[0.142791,-0.182986],[0.142791,-0.196299],[0.145555,-0.199627],[0.146016,-0.189643],[0.145555,-0.17633],[0.146937,-0.17633]]},{"kind":"faces","points":[[0.146937,-0.302802],[0.146937,-0.292818],[0.145094,-0.292818],[0.145094,-0.289489],[0.143252,-0.289489],[0.143252,-0.292818],[0.139106,-0.289489],[0.138646,-0.279505],[0.136343,-0.272848],[0.136343,-0.259535],[0.137264,-0.252879],[0.136803,-0.242894],[0.137725,-0.242894],[0.137725,-0.249551],[0.137264,-0.249551]]},{"kind":"faces","points":[[0.151082,-0.199627],[0.150622,-0.206284],[0.147858,-0.206284],[0.146937,-0.17633],[0.149701,-0.17633],[0.149701,-0.163017],[0.154307,-0.163017],[0.154767,-0.159688],[0.161216,-0.163017]]},{"kind":"faces","points":[[0.151082,-0.199627],[0.155228,-0.199627],[0.156149,-0.209612],[0.157531,-0.21294],[0.159374,-0.206284],[0.159374,-0.186314]]},{"kind":"faces","points":[[0.152464,-0.266192],[0.152925,-0.262864],[0.155689,-0.262864],[0.155689,-0.259535],[0.160755,-0.259535],[0.161677,-0.252879],[0.163058,-0.252879],[0.163058,-0.256207],[0.165362,-0.262864],[0.168125,-0.266192]]},{"kind":"faces","points":[[0.152925,-0.302802],[0.152925,-0.289489],[0.153846,-0.286161],[0.155689,-0.286161],[0.15661,-0.292818],[0.159374,-0.296146]]},{"kind":"faces","points":[[0.152925,-0.262864],[0.152464,-0.256207],[0.150622,-0.256207],[0.149701,-0.262864],[0.146937,-0.262864],[0.146937,-0.256207],[0.145555,-0.256207]]},{"kind":"faces","points":[[0.161216,-0.359382],[0.162598,-0.349398],[0.169047,-0.349398],[0.176416,-0.332756],[0.180101,-0.332756],[0.180562,-0.329428],[0.183786,-0.332756],[0.184247,-0.329428],[0.189774,-0.3261],[0.190235,-0.322772],[0.196684,-0.316115],[0.196684,-0.306131],[0.193459,-0.306131],[0.192538,-0.296146],[0.190696,-0.296146],[0.190235,-0.279505],[0.191156,-0.279505]]},{"kind":"faces","points":[[0.162137,-0.302802],[0.17135,-0.302802],[0.17181,-0.306131],[0.173653,-0.302802],[0.174113,-0.309459],[0.175956,-0.312787],[0.176416,-0.306131],[0.183786,-0.302802],[0.184247,-0.296146],[0.185629,-0.299474]]},{"kind":"faces","points":[[0.16444,-0.21294],[0.164901,-0.219597],[0.165822,-0.219597],[0.166743,-0.199627],[0.17181,-0.202955]]},{"kind":"faces","points":[[0.16444,-0.21294],[0.162137,-0.21294],[0.160755,-0.202955],[0.160755,-0.179658],[0.161677,-0.159688],[0.167665,-0.159688],[0.167665,-0.17633],[0.170889,-0.17633],[0.17135,-0.163017],[0.173653,-0.163017],[0.174113,-0.159688],[0.176416,-0.159688],[0.176416,-0.163017],[0.177338,-0.159688],[0.184708,-0.159688],[0.185168,-0.163017],[0.187471,-0.163017],[0.187471,-0.186314],[0.190696,-0.186314],[0.190696,-0.189643],[0.192538,-0.192971]]},{"kind":"faces","points":[[0.172731,-0.362711],[0.174113,-0.372695],[0.174574,-0.369367],[0.175956,-0.372695],[0.177338,-0.369367],[0.177338,-0.362711],[0.17918,-0.366039],[0.180562,-0.356054],[0.183326,-0.359382],[0.185629,-0.352726]]},{"kind":"faces","points":[[0.176416,-0.262864],[0.173192,-0.262864],[0.170889,-0.256207],[0.170889,-0.249551],[0.177798,-0.242894],[0.178719,-0.236238],[0.181483,-0.236238],[0.182865,-0.229581],[0.187011,-0.23291],[0.187932,-0.222925],[0.190696,-0.222925],[0.191156,-0.219597],[0.191156,-0.206284],[0.192999,-0.206284],[0.192999,-0.21294],[0.191156,-0.216268]]},{"kind":"faces","points":[[0.182865,-0.219597],[0.177798,-0.216268],[0.176416,-0.21294],[0.175495,-0.202955],[0.172731,-0.209612],[0.17181,-0.202955],[0.172731,-0.182986]]},{"kind":"faces","points":[[0.183326,-0.346069],[0.184708,-0.342741],[0.192538,-0.346069],[0.192999,-0.342741],[0.197144,-0.339413],[0.197605,-0.349398],[0.198526,-0.352726],[0.200368,-0.349398],[0.200829,-0.356054],[0.202672,-0.359382],[0.203132,-0.352726],[0.205435,-0.342741],[0.205435,-0.336085],[0.204514,-0.336085]]},{"kind":"faces","points":[[0.189774,-0.186314],[0.189774,-0.173001],[0.190235,-0.169673],[0.191156,-0.169673],[0.191156,-0.173001],[0.195302,-0.169673],[0.196223,-0.17633],[0.202672,-0.173001],[0.203132,-0.169673],[0.204053,-0.169673],[0.204975,-0.17633],[0.214648,-0.169673],[0.215108,-0.17633]]},{"kind":"faces","points":[[0.190696,-0.169673],[0.191156,-0.159688],[0.230309,-0.159688],[0.230309,-0.166345]]},{"kind":"faces","points":[[0.191156,-0.209612],[0.183786,-0.206284],[0.183326,-0.199627],[0.180562,-0.196299],[0.180101,-0.189643],[0.17918,-0.189643],[0.178259,-0.196299],[0.175495,-0.192971],[0.175035,-0.202955]]},{"kind":"faces","points":[[0.197144,-0.222925],[0.200368,-0.219597],[0.20129,-0.229581],[0.203132,-0.226253],[0.204975,-0.229581],[0.206817,-0.222925],[0.206357,-0.21294],[0.207278,-0.209612],[0.207738,-0.219597],[0.206817,-0.219597]]},{"kind":"faces","points":[[0.204514,-0.302802],[0.204975,-0.289489],[0.207278,-0.292818],[0.207738,-0.289489],[0.210963,-0.289489],[0.212805,-0.282833]]},{"kind":"faces","points":[[0.210502,-0.196299],[0.210502,-0.199627],[0.20866,-0.202955],[0.207278,-0.196299],[0.207278,-0.189643],[0.209581,-0.186314],[0.210502,-0.196299],[0.211884,-0.196299]]},{"kind":"faces","points":[[0.215108,-0.296146],[0.216951,-0.292818],[0.217411,-0.282833],[0.218333,-0.282833],[0.219254,-0.292818],[0.220636,-0.292818],[0.221096,-0.286161]]},{"kind":"faces","points":[[0.217872,-0.189643],[0.219254,-0.182986],[0.219254,-0.169673],[0.21649,-0.169673],[0.21649,-0.17633],[0.217872,-0.189643]]},{"kind":"faces","points":[[0.219254,-0.222925],[0.220636,-0.226253],[0.220636,-0.229581],[0.222939,-0.229581],[0.223399,-0.219597],[0.220636,-0.219597],[0.220636,-0.21294],[0.222018,-0.21294],[0.222018,-0.219597]]},{"kind":"faces","points":[[0.219254,-0.222925],[0.219254,-0.21294],[0.210963,-0.216268],[0.210963,-0.222925],[0.212345,-0.226253],[0.213726,-0.222925],[0.213726,-0.216268]]},{"kind":"faces","points":[[0.224781,-0.173001],[0.224781,-0.179658],[0.223399,-0.182986],[0.221096,-0.17633],[0.221096,-0.169673],[0.224781,-0.169673],[0.224781,-0.173001],[0.228006,-0.173001],[0.228006,-0.17633],[0.228927,-0.17633],[0.228927,-0.169673],[0.228006,-0.169673],[0.228006,-0.173001]]},{"kind":"faces","points":[[0.228006,-0.322772],[0.225242,-0.319444],[0.225242,-0.316115],[0.224321,-0.322772],[0.219714,-0.316115],[0.218333,-0.329428],[0.216029,-0.336085],[0.211884,-0.322772],[0.210502,-0.312787],[0.210041,-0.299474],[0.20129,-0.306131]]},{"kind":"faces","points":[[0.228927,-0.173001],[0.230309,-0.166345],[0.23123,-0.166345],[0.23169,-0.173001],[0.24643,-0.169673]]},{"kind":"faces","points":[[0.230769,-0.166345],[0.23123,-0.159688],[0.249655,-0.159688]]},{"kind":"faces","points":[[0.23123,-0.379352],[0.230309,-0.379352],[0.229848,-0.362711],[0.233072,-0.362711],[0.233533,-0.359382],[0.237218,-0.362711],[0.237678,-0.356054],[0.239982,-0.356054],[0.240442,-0.359382],[0.243206,-0.359382],[0.243206,-0.366039]]},{"kind":"faces","points":[[0.237678,-0.339413],[0.23906,-0.339413],[0.239982,-0.332756],[0.239982,-0.3261],[0.2386,-0.329428],[0.234915,-0.3261],[0.233994,-0.332756],[0.233072,-0.329428],[0.229848,-0.332756],[0.228006,-0.3261],[0.228006,-0.319444],[0.229387,-0.316115],[0.229387,-0.312787],[0.23169,-0.312787],[0.232151,-0.309459],[0.234454,-0.309459],[0.234915,-0.312787],[0.241363,-0.309459],[0.241363,-0.312787],[0.244127,-0.316115]]},{"kind":"faces","points":[[0.239521,-0.309459],[0.239521,-0.302802],[0.238139,-0.296146],[0.238139,-0.289489],[0.236757,-0.289489],[0.236757,-0.296146],[0.233072,-0.292818],[0.233072,-0.286161],[0.234915,-0.286161]]},{"kind":"faces","points":[[0.240903,-0.252879],[0.240903,-0.246222],[0.248733,-0.236238]]},{"kind":"faces","points":[[0.243206,-0.222925],[0.243206,-0.216268],[0.241363,-0.216268],[0.239982,-0.209612],[0.237218,-0.21294],[0.237218,-0.216268],[0.235375,-0.216268],[0.233072,-0.206284],[0.232612,-0.199627]]},{"kind":"faces","points":[[0.244588,-0.179658],[0.24643,-0.17633],[0.24643,-0.169673],[0.251958,-0.169673],[0.251958,-0.173001],[0.253339,-0.173001]]},{"kind":"faces","points":[[0.245509,-0.239566],[0.244127,-0.229581],[0.244127,-0.222925],[0.252418,-0.226253],[0.252418,-0.23291],[0.251497,-0.23291],[0.251497,-0.239566],[0.254721,-0.239566],[0.254721,-0.23291],[0.255643,-0.23291],[0.256103,-0.226253],[0.259788,-0.229581]]},{"kind":"faces","points":[[0.246891,-0.286161],[0.249194,-0.292818],[0.251497,-0.292818],[0.251497,-0.289489],[0.252879,-0.289489],[0.252879,-0.286161],[0.254261,-0.282833],[0.257946,-0.282833],[0.258406,-0.286161],[0.262552,-0.289489],[0.264394,-0.279505],[0.266697,-0.279505]]},{"kind":"faces","points":[[0.251036,-0.362711],[0.251497,-0.346069],[0.250576,-0.342741],[0.250115,-0.332756],[0.249194,-0.3261],[0.248273,-0.3261],[0.248273,-0.322772],[0.244127,-0.3261],[0.244127,-0.316115],[0.245509,-0.316115]]},{"kind":"faces","points":[[0.252418,-0.272848],[0.250115,-0.26952],[0.250115,-0.266192],[0.248273,-0.259535],[0.245048,-0.262864],[0.241824,-0.252879],[0.237678,-0.252879],[0.237218,-0.256207],[0.233994,-0.249551],[0.234454,-0.23291],[0.236757,-0.23291],[0.2386,-0.226253],[0.240903,-0.23291],[0.243206,-0.23291]]},{"kind":"faces","points":[[0.257946,-0.332756],[0.257946,-0.322772],[0.256564,-0.322772],[0.255643,-0.316115],[0.247812,-0.316115],[0.247812,-0.322772]]},{"kind":"faces","points":[[0.258406,-0.186314],[0.257024,-0.186314],[0.256103,-0.173001],[0.2538,-0.17633],[0.253339,-0.173001],[0.253339,-0.159688],[0.255182,-0.159688],[0.255643,-0.173001]]},{"kind":"faces","points":[[0.260249,-0.206284],[0.260249,-0.192971],[0.26117,-0.189643],[0.26117,-0.182986],[0.262552,-0.182986],[0.263473,-0.192971],[0.265316,-0.192971]]},{"kind":"faces","points":[[0.263473,-0.362711],[0.263473,-0.356054],[0.265776,-0.356054],[0.266697,-0.349398],[0.269922,-0.346069],[0.269922,-0.339413],[0.26854,-0.339413],[0.26854,-0.346069]]},{"kind":"faces","points":[[0.266237,-0.229581],[0.265776,-0.209612],[0.263473,-0.209612],[0.263934,-0.196299],[0.264855,-0.199627],[0.264855,-0.209612]]},{"kind":"faces","points":[[0.267619,-0.372695],[0.264855,-0.376023],[0.263934,-0.369367],[0.263934,-0.362711],[0.264855,-0.362711],[0.264855,-0.349398],[0.261631,-0.346069],[0.260249,-0.356054],[0.258867,-0.359382],[0.258867,-0.352726],[0.259788,-0.352726],[0.259788,-0.356054]]},{"kind":"faces","points":[[0.26854,-0.339413],[0.268079,-0.316115],[0.272685,-0.309459],[0.272685,-0.302802],[0.270382,-0.302802],[0.270382,-0.296146],[0.275449,-0.296146],[0.275449,-0.302802],[0.272685,-0.306131]]},{"kind":"faces","points":[[0.269,-0.266192],[0.270843,-0.272848],[0.274528,-0.26952],[0.277752,-0.256207],[0.277752,-0.249551],[0.276831,-0.242894],[0.277752,-0.236238],[0.279134,-0.239566],[0.279134,-0.252879],[0.280055,-0.259535],[0.281437,-0.259535],[0.28328,-0.249551]]},{"kind":"faces","points":[[0.269,-0.266192],[0.268079,-0.26952],[0.267158,-0.266192],[0.265776,-0.26952],[0.261631,-0.266192],[0.259788,-0.246222],[0.259788,-0.229581],[0.261631,-0.226253],[0.262552,-0.236238],[0.263934,-0.239566],[0.266237,-0.229581],[0.269922,-0.226253],[0.271764,-0.229581],[0.271764,-0.236238],[0.273607,-0.236238],[0.274988,-0.246222],[0.27591,-0.242894],[0.27591,-0.23291],[0.274067,-0.23291],[0.273607,-0.236238]]},{"kind":"faces","points":[[0.269461,-0.199627],[0.269461,-0.192971],[0.26854,-0.186314],[0.26854,-0.179658],[0.268079,-0.179658],[0.268079,-0.163017],[0.266697,-0.159688],[0.266237,-0.163017],[0.266697,-0.173001],[0.268079,-0.17633]]},{"kind":"faces","points":[[0.273607,-0.339413],[0.273146,-0.332756],[0.262091,-0.322772],[0.262091,-0.329428],[0.263473,-0.329428],[0.263473,-0.332756],[0.264855,-0.336085],[0.266237,-0.332756]]},{"kind":"faces","points":[[0.274528,-0.206284],[0.274528,-0.199627],[0.272685,-0.189643],[0.272685,-0.182986],[0.273607,-0.182986],[0.274528,-0.173001],[0.278213,-0.17633],[0.280977,-0.186314],[0.282358,-0.186314],[0.282819,-0.192971],[0.28374,-0.192971],[0.284201,-0.199627],[0.285583,-0.199627],[0.285583,-0.202955]]},{"kind":"faces","points":[[0.274988,-0.356054],[0.275449,-0.349398],[0.279595,-0.349398],[0.280055,-0.346069],[0.280055,-0.339413],[0.278213,-0.336085],[0.278213,-0.329428],[0.279134,-0.322772],[0.28328,-0.3261],[0.284661,-0.319444],[0.286504,-0.319444],[0.289268,-0.309459],[0.290649,-0.309459],[0.291571,-0.306131],[0.291571,-0.299474],[0.293413,-0.299474],[0.293874,-0.296146],[0.295256,-0.299474],[0.297098,-0.292818],[0.300322,-0.292818],[0.301244,-0.302802],[0.302165,-0.302802],[0.303086,-0.309459],[0.300322,-0.316115],[0.299862,-0.332756],[0.298941,-0.336085],[0.293874,-0.339413],[0.293874,-0.336085],[0.292031,-0.332756],[0.29111,-0.339413],[0.285583,-0.342741]]},{"kind":"faces","points":[[0.278213,-0.389336],[0.278213,-0.372695],[0.278673,-0.372695],[0.278213,-0.362711],[0.274067,-0.356054],[0.272685,-0.362711],[0.270843,-0.362711],[0.270382,-0.366039]]},{"kind":"faces","points":[[0.279134,-0.322772],[0.279134,-0.312787],[0.276831,-0.309459],[0.27637,-0.299474],[0.279595,-0.299474],[0.280055,-0.302802],[0.280977,-0.296146],[0.284661,-0.289489],[0.285122,-0.282833],[0.285122,-0.242894],[0.286965,-0.242894],[0.288346,-0.246222],[0.288346,-0.249551],[0.289728,-0.249551],[0.289728,-0.252879],[0.292953,-0.252879],[0.295256,-0.266192],[0.298019,-0.266192],[0.299401,-0.279505],[0.300322,-0.279505],[0.300322,-0.292818]]},{"kind":"faces","points":[[0.28328,-0.239566],[0.281898,-0.236238],[0.280055,-0.219597],[0.277752,-0.216268],[0.275449,-0.206284],[0.272685,-0.21294],[0.272225,-0.219597],[0.271764,-0.216268]]},{"kind":"faces","points":[[0.284661,-0.319444],[0.284661,-0.316115],[0.28374,-0.316115],[0.28374,-0.306131],[0.286043,-0.306131],[0.286965,-0.299474],[0.291571,-0.299474]]},{"kind":"faces","points":[[0.292492,-0.246222],[0.292492,-0.242894],[0.29111,-0.239566],[0.289728,-0.229581],[0.288346,-0.226253],[0.287886,-0.219597],[0.285122,-0.209612],[0.285583,-0.202955],[0.286504,-0.202955]]},{"kind":"faces","points":[[0.300322,-0.282833],[0.302165,-0.279505],[0.302165,-0.282833],[0.30585,-0.286161],[0.30631,-0.279505],[0.307232,-0.279505],[0.308153,-0.286161],[0.309995,-0.289489],[0.310917,-0.286161],[0.310456,-0.26952],[0.311377,-0.26952],[0.311838,-0.282833],[0.31322,-0.286161],[0.315523,-0.279505]]},{"kind":"faces","points":[[0.305389,-0.196299],[0.306771,-0.202955],[0.310456,-0.209612],[0.311838,-0.199627],[0.312298,-0.186314],[0.31368,-0.189643],[0.31368,-0.192971],[0.316905,-0.189643],[0.318287,-0.159688],[0.320129,-0.159688],[0.32105,-0.169673],[0.322432,-0.169673],[0.323353,-0.179658],[0.324735,-0.182986],[0.325196,-0.192971],[0.326578,-0.192971],[0.327499,-0.186314],[0.328881,-0.189643],[0.331184,-0.186314],[0.332566,-0.192971],[0.334408,-0.182986],[0.335329,-0.199627],[0.336251,-0.199627],[0.337172,-0.17633],[0.33579,-0.169673],[0.334869,-0.169673],[0.334408,-0.17633],[0.331644,-0.173001],[0.330723,-0.186314]]},{"kind":"faces","points":[[0.305389,-0.196299],[0.30585,-0.173001],[0.304929,-0.166345],[0.302626,-0.169673],[0.301704,-0.179658],[0.300783,-0.179658],[0.300322,-0.166345],[0.299401,-0.166345],[0.29848,-0.159688],[0.298019,-0.146376],[0.296177,-0.149704],[0.294334,-0.149704],[0.293874,-0.146376],[0.293874,-0.126406],[0.294795,-0.11975],[0.296177,-0.123078]]},{"kind":"faces","points":[[0.310456,-0.3261],[0.31368,-0.3261],[0.314141,-0.319444],[0.317365,-0.319444],[0.317365,-0.309459],[0.312759,-0.312787],[0.312298,-0.3261]]},{"kind":"faces","points":[[0.312298,-0.186314],[0.312298,-0.179658],[0.310917,-0.173001],[0.309995,-0.159688],[0.309995,-0.143047],[0.311377,-0.143047],[0.31368,-0.163017],[0.315062,-0.166345],[0.318287,-0.159688]]},{"kind":"faces","points":[[0.320129,-0.372695],[0.317826,-0.372695],[0.316905,-0.379352],[0.315523,-0.379352],[0.31368,-0.369367],[0.310917,-0.369367],[0.310917,-0.362711],[0.307232,-0.366039],[0.306771,-0.362711],[0.303547,-0.362711],[0.302626,-0.359382]]},{"kind":"faces","points":[[0.326117,-0.38268],[0.32059,-0.376023],[0.320129,-0.366039],[0.323353,-0.366039],[0.324735,-0.356054],[0.327038,-0.356054],[0.32842,-0.346069],[0.330723,-0.346069],[0.331644,-0.339413]]},{"kind":"faces","points":[[0.326117,-0.309459],[0.327499,-0.299474],[0.327499,-0.282833],[0.330263,-0.276177],[0.332566,-0.289489],[0.338093,-0.289489],[0.338554,-0.286161],[0.345002,-0.289489]]},{"kind":"faces","points":[[0.329802,-0.359382],[0.330723,-0.362711],[0.332105,-0.359382],[0.334869,-0.369367],[0.335329,-0.366039],[0.338554,-0.366039],[0.339014,-0.359382],[0.340857,-0.359382],[0.341317,-0.362711],[0.342239,-0.356054],[0.344542,-0.356054],[0.345924,-0.339413],[0.348687,-0.342741],[0.349608,-0.336085],[0.35099,-0.336085],[0.351912,-0.342741],[0.353754,-0.342741],[0.354215,-0.336085],[0.355136,-0.336085],[0.355136,-0.339413],[0.356978,-0.342741],[0.356978,-0.339413],[0.359742,-0.339413],[0.361124,-0.329428],[0.368494,-0.332756],[0.368954,-0.336085],[0.373561,-0.332756],[0.376785,-0.339413],[0.378167,-0.339413],[0.379088,-0.329428],[0.38047,-0.329428],[0.38093,-0.336085],[0.383234,-0.339413],[0.383234,-0.346069],[0.38093,-0.356054],[0.380009,-0.349398],[0.378627,-0.349398],[0.378167,-0.356054],[0.377246,-0.356054],[0.375403,-0.349398],[0.374942,-0.336085]]},{"kind":"faces","points":[[0.330723,-0.276177],[0.331184,-0.262864],[0.330263,-0.256207],[0.324735,-0.259535],[0.32105,-0.23291],[0.319208,-0.229581],[0.318287,-0.222925]]},{"kind":"faces","points":[[0.333947,-0.3261],[0.334408,-0.336085],[0.336711,-0.336085],[0.337172,-0.332756],[0.336711,-0.316115],[0.340396,-0.319444],[0.346384,-0.306131],[0.349148,-0.306131],[0.349148,-0.296146],[0.345463,-0.299474],[0.345002,-0.289489],[0.346845,-0.289489],[0.347305,-0.296146]]},{"kind":"faces","points":[[0.333947,-0.3261],[0.333947,-0.322772],[0.330263,-0.316115],[0.330263,-0.312787],[0.327038,-0.312787],[0.325196,-0.309459],[0.325196,-0.306131],[0.322432,-0.306131],[0.321511,-0.289489],[0.32059,-0.289489],[0.319668,-0.296146],[0.316905,-0.296146],[0.315983,-0.289489],[0.315983,-0.282833],[0.315523,-0.282833],[0.315983,-0.26952],[0.317826,-0.26952],[0.320129,-0.259535],[0.322432,-0.262864]]},{"kind":"faces","points":[[0.338554,-0.286161],[0.338554,-0.276177],[0.334408,-0.266192],[0.333026,-0.252879],[0.329802,-0.242894],[0.328881,-0.236238]]},{"kind":"faces","points":[[0.35053,-0.179658],[0.352372,-0.192971],[0.355136,-0.192971],[0.358821,-0.179658],[0.360203,-0.169673]]},{"kind":"faces","points":[[0.358821,-0.302802],[0.356057,-0.306131],[0.355136,-0.296146],[0.352372,-0.289489],[0.35099,-0.296146],[0.35099,-0.309459],[0.352833,-0.316115],[0.353754,-0.312787],[0.354215,-0.309459],[0.354215,-0.296146]]},{"kind":"faces","points":[[0.361585,-0.306131],[0.362506,-0.306131],[0.363888,-0.316115],[0.368033,-0.312787],[0.368033,-0.306131],[0.368954,-0.299474],[0.368954,-0.289489],[0.369876,-0.289489],[0.369415,-0.276177],[0.371718,-0.276177],[0.371718,-0.286161],[0.3731,-0.289489],[0.376324,-0.289489],[0.376324,-0.292818],[0.38047,-0.289489],[0.381852,-0.312787],[0.385076,-0.316115],[0.38784,-0.306131],[0.3883,-0.299474],[0.389682,-0.299474],[0.390603,-0.306131],[0.391985,-0.302802],[0.393367,-0.292818],[0.393367,-0.279505],[0.393828,-0.276177],[0.397973,-0.276177],[0.399355,-0.272848],[0.399355,-0.26952],[0.405804,-0.262864],[0.406264,-0.256207],[0.408107,-0.256207],[0.408107,-0.259535],[0.41041,-0.259535],[0.412713,-0.252879],[0.420544,-0.256207],[0.420544,-0.252879],[0.421925,-0.252879],[0.422847,-0.242894],[0.426071,-0.242894],[0.426992,-0.249551],[0.429756,-0.249551],[0.432059,-0.23291],[0.435744,-0.23291],[0.436205,-0.229581],[0.438047,-0.236238],[0.441271,-0.222925],[0.443574,-0.226253],[0.443114,-0.216268],[0.443574,-0.209612],[0.445417,-0.209612],[0.448181,-0.199627],[0.449562,-0.189643],[0.450023,-0.179658],[0.451405,-0.17633],[0.451865,-0.163017],[0.452787,-0.159688],[0.452787,-0.153032],[0.454169,-0.153032],[0.45555,-0.109765],[0.458314,-0.113093],[0.459696,-0.103109],[0.460617,-0.103109],[0.461078,-0.113093],[0.461999,-0.113093],[0.46246,-0.086467],[0.463381,-0.079811],[0.464763,-0.086467],[0.467526,-0.086467],[0.467066,-0.103109],[0.468448,-0.106437],[0.471211,-0.106437],[0.472593,-0.09978],[0.474896,-0.09978],[0.475818,-0.093124],[0.479963,-0.096452],[0.479963,-0.103109],[0.480884,-0.103109],[0.481806,-0.109765],[0.481806,-0.123078],[0.481345,-0.126406]]},{"kind":"faces","points":[[0.361585,-0.306131],[0.361585,-0.292818],[0.359742,-0.292818],[0.358821,-0.299474],[0.358821,-0.306131],[0.359742,-0.306131],[0.359742,-0.309459],[0.361585,-0.306131]]},{"kind":"faces","points":[[0.368954,-0.163017],[0.368954,-0.166345],[0.367573,-0.166345],[0.368033,-0.15636],[0.368954,-0.15636],[0.368954,-0.163017],[0.369876,-0.163017],[0.371718,-0.173001],[0.372639,-0.173001],[0.374482,-0.163017]]},{"kind":"faces","points":[[0.369876,-0.26952],[0.368494,-0.26952],[0.366651,-0.262864],[0.36573,-0.249551],[0.363888,-0.236238],[0.362045,-0.23291],[0.362045,-0.226253],[0.366191,-0.222925],[0.367573,-0.23291],[0.370336,-0.23291]]},{"kind":"faces","points":[[0.378627,-0.196299],[0.379088,-0.199627],[0.38093,-0.199627],[0.38093,-0.202955],[0.385076,-0.199627],[0.386918,-0.206284],[0.38784,-0.206284],[0.3883,-0.199627],[0.389682,-0.196299]]},{"kind":"faces","points":[[0.38047,-0.289489],[0.381852,-0.282833],[0.382773,-0.282833],[0.382773,-0.286161],[0.386458,-0.286161],[0.386918,-0.289489],[0.389222,-0.286161]]},{"kind":"faces","points":[[0.382773,-0.282833],[0.382773,-0.266192],[0.377246,-0.26952],[0.377246,-0.266192],[0.375403,-0.262864]]},{"kind":"faces","points":[[0.389222,-0.356054],[0.389222,-0.362711],[0.387379,-0.362711],[0.387379,-0.346069],[0.386918,-0.342741],[0.383234,-0.342741]]},{"kind":"faces","points":[[0.392906,-0.256207],[0.394288,-0.259535],[0.39521,-0.249551],[0.400737,-0.252879]]},{"kind":"faces","points":[[0.398434,-0.362711],[0.398434,-0.346069],[0.399816,-0.346069],[0.399816,-0.349398],[0.401198,-0.352726],[0.403961,-0.349398],[0.404883,-0.356054],[0.407186,-0.346069],[0.407186,-0.336085],[0.406264,-0.3261],[0.408107,-0.312787],[0.410871,-0.312787],[0.412252,-0.319444],[0.412713,-0.336085],[0.410871,-0.342741],[0.410871,-0.349398],[0.412252,-0.352726],[0.413174,-0.349398],[0.41824,-0.352726],[0.418701,-0.359382],[0.420544,-0.362711],[0.421925,-0.352726],[0.422847,-0.352726],[0.422847,-0.342741],[0.416859,-0.342741],[0.415016,-0.339413],[0.415016,-0.332756],[0.420544,-0.329428],[0.421925,-0.336085],[0.421925,-0.342741]]},{"kind":"faces","points":[[0.400276,-0.173001],[0.400276,-0.169673],[0.401658,-0.169673],[0.402579,-0.163017],[0.405804,-0.166345],[0.408567,-0.153032],[0.41041,-0.153032],[0.411331,-0.159688],[0.414556,-0.169673],[0.415016,-0.17633],[0.416398,-0.17633],[0.416398,-0.179658],[0.41824,-0.182986],[0.420083,-0.169673],[0.421004,-0.169673],[0.421004,-0.166345],[0.422386,-0.166345],[0.423307,-0.159688],[0.426071,-0.15636],[0.426992,-0.17633],[0.427913,-0.182986],[0.428835,-0.182986],[0.429295,-0.169673],[0.431138,-0.163017],[0.431138,-0.15636],[0.432059,-0.149704],[0.432059,-0.143047],[0.431138,-0.139719],[0.430216,-0.11975],[0.431138,-0.11975],[0.431138,-0.126406],[0.430677,-0.126406]]},{"kind":"faces","points":[[0.406264,-0.366039],[0.405804,-0.369367],[0.404422,-0.369367],[0.404422,-0.366039],[0.401658,-0.369367],[0.400276,-0.366039],[0.400276,-0.362711],[0.39567,-0.362711],[0.39567,-0.356054],[0.396591,-0.356054],[0.397052,-0.362711]]},{"kind":"faces","points":[[0.408107,-0.219597],[0.407646,-0.21294],[0.406725,-0.21294],[0.403961,-0.199627],[0.40304,-0.189643],[0.400737,-0.182986],[0.398895,-0.182986],[0.398434,-0.173001],[0.400276,-0.173001],[0.400276,-0.182986]]},{"kind":"faces","points":[[0.409028,-0.259535],[0.409028,-0.249551],[0.411792,-0.239566],[0.413174,-0.239566],[0.412713,-0.229581],[0.413634,-0.229581],[0.413634,-0.236238],[0.413174,-0.236238]]},{"kind":"faces","points":[[0.418701,-0.309459],[0.41778,-0.302802],[0.41824,-0.286161],[0.416398,-0.272848],[0.413174,-0.272848],[0.412713,-0.282833],[0.411331,-0.282833],[0.409489,-0.276177]]},{"kind":"faces","points":[[0.421004,-0.289489],[0.420544,-0.282833],[0.422847,-0.279505],[0.422847,-0.272848],[0.423768,-0.26952],[0.426071,-0.272848],[0.426992,-0.266192],[0.431138,-0.26952],[0.431138,-0.272848],[0.43298,-0.276177],[0.43298,-0.282833]]},{"kind":"faces","points":[[0.422847,-0.242894],[0.422386,-0.239566],[0.41824,-0.239566],[0.41778,-0.236238],[0.413634,-0.23291]]},{"kind":"faces","points":[[0.429756,-0.319444],[0.430677,-0.319444],[0.432059,-0.329428],[0.43298,-0.329428],[0.435744,-0.312787],[0.44035,-0.309459],[0.44035,-0.302802],[0.439429,-0.296146],[0.438047,-0.296146]]},{"kind":"faces","points":[[0.431598,-0.356054],[0.432059,-0.346069],[0.436665,-0.349398],[0.436665,-0.352726],[0.439429,-0.349398],[0.44035,-0.359382],[0.442193,-0.356054],[0.442193,-0.346069],[0.444956,-0.346069],[0.444956,-0.352726],[0.451865,-0.352726]]},{"kind":"faces","points":[[0.435283,-0.362711],[0.434362,-0.369367],[0.433441,-0.369367],[0.432059,-0.356054],[0.430677,-0.359382],[0.428835,-0.356054],[0.428374,-0.349398],[0.426532,-0.349398],[0.426532,-0.346069],[0.422847,-0.346069]]},{"kind":"faces","points":[[0.435744,-0.26952],[0.435744,-0.276177],[0.437126,-0.279505],[0.438047,-0.262864],[0.440811,-0.262864],[0.441732,-0.26952],[0.442653,-0.26952],[0.445877,-0.262864],[0.445877,-0.256207],[0.444035,-0.252879],[0.444035,-0.266192]]},{"kind":"faces","points":[[0.44035,-0.306131],[0.442653,-0.306131],[0.444035,-0.316115],[0.447259,-0.316115],[0.448641,-0.296146],[0.449102,-0.299474],[0.454629,-0.299474]]},{"kind":"faces","points":[[0.443574,-0.222925],[0.447259,-0.226253],[0.449102,-0.219597],[0.450484,-0.222925],[0.450484,-0.226253],[0.45555,-0.226253],[0.458314,-0.216268],[0.460157,-0.216268],[0.461078,-0.209612],[0.465223,-0.21294],[0.465684,-0.206284],[0.466605,-0.206284],[0.467987,-0.196299],[0.46983,-0.196299],[0.46983,-0.199627],[0.472133,-0.202955],[0.471672,-0.21294],[0.46983,-0.219597],[0.468448,-0.21294],[0.467066,-0.21294],[0.466605,-0.206284]]},{"kind":"faces","points":[[0.445877,-0.256207],[0.447259,-0.246222],[0.44772,-0.249551],[0.449562,-0.249551],[0.450484,-0.256207],[0.452787,-0.246222],[0.454169,-0.246222],[0.45509,-0.252879],[0.456932,-0.246222],[0.457393,-0.256207],[0.457854,-0.256207],[0.457854,-0.266192],[0.458314,-0.26952],[0.460157,-0.26952],[0.460617,-0.249551],[0.461538,-0.242894],[0.461999,-0.246222],[0.463842,-0.246222]]},{"kind":"faces","points":[[0.446799,-0.366039],[0.448641,-0.369367],[0.449562,-0.362711],[0.451405,-0.362711],[0.451865,-0.352726],[0.452787,-0.352726],[0.452787,-0.349398],[0.456932,-0.356054],[0.457393,-0.362711],[0.461999,-0.362711],[0.46246,-0.349398],[0.461078,-0.349398],[0.461078,-0.362711]]},{"kind":"faces","points":[[0.46246,-0.316115],[0.46246,-0.309459],[0.461078,-0.306131],[0.460617,-0.309459],[0.45509,-0.309459],[0.454629,-0.299474],[0.45555,-0.296146],[0.456472,-0.299474],[0.459696,-0.299474],[0.459696,-0.309459]]},{"kind":"faces","points":[[0.463842,-0.3261],[0.464763,-0.3261],[0.464302,-0.316115],[0.46246,-0.316115],[0.46246,-0.322772],[0.461538,-0.3261],[0.461078,-0.322772],[0.458314,-0.322772]]},{"kind":"faces","points":[[0.469369,-0.3261],[0.471211,-0.329428],[0.471211,-0.3261],[0.473515,-0.319444],[0.473515,-0.322772],[0.474896,-0.322772],[0.474896,-0.329428],[0.473975,-0.329428],[0.473975,-0.322772]]},{"kind":"faces","points":[[0.47029,-0.179658],[0.470751,-0.169673],[0.472133,-0.173001],[0.472133,-0.17633],[0.473975,-0.17633],[0.474436,-0.179658],[0.478121,-0.17633]]},{"kind":"faces","points":[[0.471211,-0.359382],[0.471672,-0.349398],[0.473515,-0.349398],[0.473975,-0.352726],[0.474896,-0.346069],[0.476278,-0.346069],[0.477199,-0.356054],[0.479963,-0.356054],[0.480424,-0.349398],[0.481806,-0.349398]]},{"kind":"faces","points":[[0.471672,-0.379352],[0.469369,-0.38268],[0.467987,-0.379352],[0.466605,-0.369367],[0.466605,-0.362711],[0.467526,-0.359382],[0.471211,-0.366039]]},{"kind":"faces","points":[[0.471672,-0.26952],[0.471672,-0.282833],[0.47029,-0.286161],[0.468908,-0.276177],[0.468908,-0.262864],[0.466145,-0.262864],[0.465684,-0.266192],[0.464302,-0.262864],[0.463842,-0.239566],[0.465223,-0.236238],[0.465684,-0.246222],[0.463842,-0.249551]]},{"kind":"faces","points":[[0.471672,-0.26952],[0.475357,-0.26952],[0.476278,-0.262864],[0.47766,-0.262864],[0.478121,-0.249551],[0.478581,-0.249551],[0.478121,-0.236238],[0.479042,-0.236238],[0.479042,-0.242894],[0.478581,-0.242894]]},{"kind":"faces","points":[[0.471672,-0.26952],[0.471211,-0.266192],[0.471211,-0.236238],[0.473515,-0.239566],[0.473515,-0.242894],[0.476278,-0.236238],[0.478121,-0.239566]]},{"kind":"faces","points":[[0.474896,-0.3261],[0.47766,-0.3261],[0.478121,-0.319444],[0.479963,-0.316115],[0.48503,-0.316115],[0.48503,-0.319444],[0.485951,-0.319444],[0.485491,-0.329428],[0.48503,-0.3261],[0.479042,-0.3261]]},{"kind":"faces","points":[[0.479042,-0.236238],[0.479042,-0.23291],[0.481806,-0.23291],[0.482727,-0.242894],[0.483648,-0.242894],[0.484109,-0.236238],[0.485951,-0.236238],[0.486872,-0.239566],[0.487333,-0.249551],[0.488715,-0.249551],[0.490557,-0.23291],[0.491479,-0.23291],[0.491939,-0.239566],[0.493782,-0.239566],[0.494703,-0.229581],[0.496085,-0.229581],[0.496545,-0.256207],[0.497467,-0.262864],[0.498388,-0.259535],[0.498388,-0.23291],[0.498848,-0.226253],[0.502073,-0.226253]]},{"kind":"faces","points":[[0.482727,-0.21294],[0.478581,-0.209612],[0.478581,-0.206284],[0.475357,-0.199627],[0.472133,-0.206284]]},{"kind":"faces","points":[[0.48503,-0.219597],[0.486412,-0.219597],[0.487794,-0.206284],[0.490097,-0.206284],[0.491479,-0.199627],[0.491939,-0.202955],[0.495164,-0.202955],[0.496085,-0.196299],[0.498848,-0.196299],[0.500691,-0.189643],[0.504376,-0.196299],[0.504836,-0.202955],[0.505758,-0.202955],[0.5076,-0.21294],[0.509443,-0.21294]]},{"kind":"faces","points":[[0.490557,-0.3261],[0.493782,-0.329428],[0.494703,-0.322772],[0.494703,-0.316115],[0.491018,-0.306131],[0.489636,-0.319444]]},{"kind":"faces","points":[[0.494703,-0.372695],[0.494242,-0.362711],[0.49286,-0.366039],[0.491939,-0.359382],[0.490097,-0.359382],[0.488715,-0.352726],[0.486872,-0.352726],[0.486872,-0.356054],[0.485491,-0.359382],[0.484569,-0.346069],[0.483648,-0.346069]]},{"kind":"faces","points":[[0.494703,-0.319444],[0.498388,-0.316115],[0.498848,-0.3261],[0.497467,-0.332756],[0.496085,-0.3261],[0.496085,-0.319444]]},{"kind":"faces","points":[[0.500691,-0.312787],[0.50023,-0.299474],[0.497006,-0.302802],[0.495624,-0.296146],[0.491939,-0.296146],[0.491939,-0.292818],[0.491018,-0.292818],[0.491018,-0.286161],[0.491479,-0.282833],[0.493321,-0.286161],[0.493321,-0.296146]]},{"kind":"faces","points":[[0.502073,-0.329428],[0.503915,-0.3261],[0.503915,-0.299474],[0.504376,-0.289489],[0.504836,-0.289489],[0.504376,-0.259535],[0.502994,-0.249551],[0.49977,-0.246222]]},{"kind":"faces","points":[[0.511746,-0.316115],[0.511746,-0.302802],[0.513128,-0.296146],[0.51497,-0.296146],[0.515891,-0.302802],[0.519576,-0.299474]]},{"kind":"faces","points":[[0.511746,-0.316115],[0.510825,-0.316115],[0.509903,-0.322772],[0.508521,-0.319444],[0.508061,-0.312787],[0.508521,-0.302802],[0.511746,-0.302802]]},{"kind":"faces","points":[[0.520497,-0.306131],[0.521419,-0.306131],[0.52234,-0.299474],[0.524643,-0.299474],[0.525564,-0.306131],[0.529249,-0.309459],[0.530631,-0.296146],[0.532934,-0.296146],[0.533395,-0.292818],[0.534777,-0.292818],[0.536158,-0.302802],[0.538001,-0.302802],[0.538922,-0.292818],[0.539843,-0.292818],[0.540765,-0.302802],[0.542146,-0.306131],[0.543068,-0.302802],[0.543528,-0.289489],[0.545371,-0.286161],[0.545371,-0.279505],[0.543989,-0.279505],[0.543989,-0.289489]]},{"kind":"faces","points":[[0.520497,-0.206284],[0.521419,-0.206284],[0.521419,-0.189643],[0.520497,-0.17633],[0.519116,-0.169673],[0.520037,-0.153032]]},{"kind":"faces","points":[[0.52234,-0.272848],[0.526485,-0.272848],[0.526485,-0.216268],[0.529249,-0.21294],[0.528789,-0.239566],[0.527407,-0.256207],[0.527407,-0.26952],[0.526485,-0.26952]]},{"kind":"faces","points":[[0.52234,-0.272848],[0.520958,-0.272848],[0.520037,-0.266192],[0.520037,-0.216268],[0.520497,-0.206284],[0.518194,-0.196299],[0.517273,-0.196299],[0.517273,-0.192971],[0.515431,-0.189643],[0.513128,-0.192971],[0.513128,-0.182986],[0.51497,-0.179658],[0.51497,-0.189643]]},{"kind":"faces","points":[[0.526025,-0.346069],[0.526485,-0.349398],[0.528328,-0.349398],[0.528328,-0.342741],[0.532934,-0.346069],[0.533855,-0.339413],[0.538922,-0.339413],[0.538922,-0.346069],[0.538462,-0.349398],[0.536158,-0.349398],[0.536158,-0.346069],[0.535237,-0.346069],[0.535237,-0.339413]]},{"kind":"faces","points":[[0.526485,-0.216268],[0.524182,-0.206284],[0.523261,-0.206284],[0.523261,-0.17633],[0.524643,-0.159688],[0.524182,-0.153032]]},{"kind":"faces","points":[[0.529249,-0.21294],[0.53017,-0.206284],[0.533855,-0.202955],[0.535698,-0.196299],[0.535237,-0.182986],[0.536619,-0.182986],[0.538001,-0.189643],[0.539843,-0.189643]]},{"kind":"faces","points":[[0.535237,-0.186314],[0.533855,-0.186314],[0.531552,-0.169673],[0.530631,-0.169673],[0.528328,-0.159688],[0.524643,-0.15636]]},{"kind":"faces","points":[[0.540304,-0.222925],[0.540304,-0.216268],[0.539383,-0.209612],[0.539843,-0.186314],[0.541686,-0.186314],[0.543528,-0.192971],[0.547213,-0.189643],[0.549977,-0.209612],[0.549516,-0.216268]]},{"kind":"faces","points":[[0.543989,-0.252879],[0.545831,-0.246222],[0.550438,-0.246222],[0.550898,-0.242894],[0.551819,-0.242894],[0.552741,-0.249551],[0.554123,-0.249551],[0.557807,-0.236238]]},{"kind":"faces","points":[[0.549977,-0.346069],[0.549056,-0.352726],[0.547213,-0.352726],[0.547213,-0.349398],[0.545831,-0.352726],[0.543989,-0.349398],[0.543528,-0.339413],[0.549977,-0.342741],[0.549977,-0.346069],[0.551359,-0.346069],[0.551359,-0.349398],[0.552741,-0.352726],[0.554583,-0.346069],[0.555044,-0.349398],[0.556426,-0.346069]]},{"kind":"faces","points":[[0.549977,-0.21294],[0.55228,-0.209612],[0.553662,-0.219597],[0.555504,-0.222925],[0.560111,-0.222925],[0.561032,-0.216268],[0.56748,-0.209612],[0.568862,-0.219597],[0.573008,-0.226253],[0.573929,-0.209612],[0.575772,-0.209612],[0.576232,-0.21294],[0.578075,-0.209612],[0.578075,-0.202955],[0.57485,-0.192971],[0.572547,-0.192971],[0.571165,-0.182986],[0.569323,-0.182986],[0.567941,-0.186314],[0.567941,-0.189643],[0.566559,-0.189643],[0.564256,-0.17633],[0.561032,-0.182986],[0.560111,-0.173001],[0.561492,-0.163017],[0.561953,-0.166345],[0.563795,-0.166345],[0.563795,-0.17633]]},{"kind":"faces","points":[[0.563335,-0.289489],[0.560571,-0.286161],[0.55965,-0.292818],[0.555965,-0.292818],[0.555044,-0.302802],[0.553662,-0.306131],[0.552741,-0.296146],[0.551359,-0.292818],[0.551359,-0.289489],[0.549056,-0.286161],[0.549056,-0.282833],[0.545371,-0.282833]]},{"kind":"faces","points":[[0.56748,-0.286161],[0.571626,-0.286161],[0.573008,-0.279505],[0.573468,-0.282833],[0.577614,-0.286161],[0.577614,-0.279505],[0.575772,-0.279505],[0.575772,-0.282833]]},{"kind":"faces","points":[[0.568402,-0.349398],[0.570705,-0.352726],[0.570705,-0.346069],[0.571626,-0.346069],[0.571626,-0.342741],[0.576693,-0.349398],[0.577614,-0.342741],[0.577614,-0.336085],[0.578996,-0.329428]]},{"kind":"faces","points":[[0.576232,-0.302802],[0.57439,-0.302802],[0.57439,-0.309459],[0.572547,-0.316115],[0.569323,-0.296146],[0.565638,-0.299474],[0.565177,-0.302802],[0.563795,-0.299474],[0.563795,-0.296146],[0.560111,-0.299474]]},{"kind":"faces","points":[[0.579456,-0.356054],[0.581299,-0.342741],[0.584063,-0.342741],[0.584063,-0.346069],[0.585444,-0.349398],[0.587287,-0.346069]]},{"kind":"faces","points":[[0.58176,-0.376023],[0.584063,-0.376023],[0.584984,-0.369367],[0.587287,-0.369367],[0.587748,-0.362711],[0.587287,-0.346069],[0.590972,-0.349398],[0.590972,-0.356054],[0.587748,-0.359382]]},{"kind":"faces","points":[[0.58222,-0.17633],[0.585444,-0.182986],[0.585444,-0.186314],[0.586826,-0.186314],[0.587748,-0.179658],[0.594657,-0.186314],[0.59696,-0.17633],[0.598342,-0.17633]]},{"kind":"faces","points":[[0.582681,-0.209612],[0.585905,-0.209612],[0.587748,-0.202955],[0.591893,-0.206284]]},{"kind":"faces","points":[[0.589129,-0.332756],[0.591433,-0.3261],[0.591433,-0.322772],[0.592814,-0.322772],[0.593275,-0.316115],[0.594657,-0.312787],[0.596499,-0.316115],[0.598342,-0.309459],[0.598342,-0.306131],[0.601105,-0.306131],[0.601566,-0.302802],[0.603409,-0.306131],[0.603869,-0.302802]]},{"kind":"faces","points":[[0.590972,-0.352726],[0.596039,-0.352726],[0.59696,-0.346069],[0.598802,-0.346069],[0.600184,-0.332756],[0.602027,-0.3261],[0.602948,-0.312787],[0.605712,-0.316115],[0.608015,-0.306131],[0.608475,-0.296146],[0.609857,-0.296146],[0.611239,-0.306131],[0.615845,-0.309459],[0.61907,-0.292818],[0.61907,-0.282833],[0.615845,-0.282833],[0.614924,-0.276177],[0.613082,-0.276177],[0.61216,-0.282833],[0.610318,-0.282833],[0.610318,-0.276177],[0.611239,-0.276177],[0.611239,-0.282833]]},{"kind":"faces","points":[[0.590972,-0.222925],[0.592354,-0.216268],[0.591893,-0.202955],[0.592814,-0.202955],[0.592814,-0.209612],[0.594196,-0.209612],[0.595578,-0.216268],[0.597421,-0.216268],[0.598802,-0.206284],[0.599263,-0.209612],[0.602948,-0.206284],[0.602948,-0.21294],[0.605712,-0.216268],[0.608475,-0.196299]]},{"kind":"faces","points":[[0.597421,-0.246222],[0.602027,-0.249551],[0.603409,-0.242894],[0.613542,-0.242894]]},{"kind":"faces","points":[[0.601566,-0.286161],[0.598802,-0.286161],[0.598802,-0.282833],[0.597421,-0.282833],[0.595578,-0.276177],[0.589129,-0.279505],[0.588669,-0.272848],[0.586366,-0.286161],[0.584063,-0.286161],[0.58176,-0.276177],[0.580378,-0.279505],[0.580378,-0.282833],[0.577614,-0.282833]]},{"kind":"faces","points":[[0.607554,-0.362711],[0.607094,-0.352726],[0.608936,-0.352726],[0.610318,-0.362711],[0.61216,-0.359382],[0.612621,-0.362711],[0.614463,-0.362711]]},{"kind":"faces","points":[[0.608475,-0.222925],[0.610778,-0.23291],[0.61216,-0.23291],[0.613542,-0.229581],[0.614463,-0.216268],[0.616306,-0.216268],[0.617227,-0.222925],[0.61907,-0.216268],[0.622294,-0.219597]]},{"kind":"faces","points":[[0.613542,-0.192971],[0.614003,-0.199627],[0.615385,-0.202955],[0.616766,-0.196299],[0.618609,-0.173001],[0.618148,-0.15636],[0.61907,-0.15636],[0.61907,-0.166345],[0.620451,-0.169673],[0.620451,-0.173001],[0.624136,-0.17633],[0.625058,-0.169673],[0.625058,-0.163017],[0.625518,-0.163017],[0.625518,-0.153032],[0.6269,-0.153032],[0.628743,-0.169673],[0.631046,-0.169673],[0.631506,-0.17633]]},{"kind":"faces","points":[[0.616306,-0.216268],[0.616306,-0.209612],[0.617688,-0.209612],[0.61907,-0.202955],[0.61907,-0.196299],[0.620451,-0.182986],[0.621833,-0.189643],[0.623215,-0.189643],[0.624597,-0.179658],[0.625979,-0.189643],[0.627821,-0.189643],[0.628743,-0.182986],[0.630585,-0.182986],[0.631506,-0.17633],[0.631967,-0.179658],[0.633809,-0.179658]]},{"kind":"faces","points":[[0.625058,-0.226253],[0.625058,-0.229581],[0.626439,-0.23291],[0.628282,-0.23291],[0.628282,-0.239566],[0.630124,-0.249551],[0.633349,-0.246222],[0.635652,-0.236238],[0.637494,-0.219597],[0.639337,-0.216268],[0.639337,-0.206284],[0.639797,-0.206284],[0.639797,-0.192971],[0.638876,-0.189643],[0.637494,-0.189643],[0.637494,-0.192971],[0.636112,-0.196299],[0.634731,-0.192971],[0.633809,-0.17633],[0.635191,-0.166345],[0.635191,-0.159688],[0.636573,-0.159688],[0.637955,-0.173001],[0.639797,-0.173001],[0.640719,-0.166345],[0.640719,-0.159688],[0.641179,-0.163017],[0.643022,-0.163017],[0.643482,-0.159688],[0.644864,-0.169673],[0.645785,-0.169673],[0.648549,-0.182986],[0.64947,-0.169673],[0.650392,-0.166345],[0.650392,-0.149704],[0.649931,-0.146376],[0.651313,-0.143047],[0.651313,-0.09978],[0.652234,-0.09978],[0.652695,-0.113093]]},{"kind":"faces","points":[[0.63427,-0.346069],[0.632888,-0.342741],[0.632427,-0.352726],[0.631506,-0.356054],[0.629664,-0.352726],[0.628743,-0.359382],[0.6269,-0.359382],[0.625979,-0.352726],[0.624597,-0.352726],[0.621373,-0.342741]]},{"kind":"faces","points":[[0.634731,-0.366039],[0.63427,-0.362711],[0.634731,-0.339413],[0.638876,-0.336085],[0.641179,-0.346069],[0.642561,-0.336085],[0.643943,-0.339413],[0.644404,-0.336085],[0.646246,-0.339413],[0.647167,-0.339413],[0.647167,-0.336085],[0.651313,-0.339413],[0.651773,-0.336085]]},{"kind":"faces","points":[[0.641179,-0.372695],[0.638876,-0.376023],[0.637955,-0.38268],[0.637034,-0.38268],[0.637034,-0.379352],[0.632888,-0.379352],[0.632427,-0.38268],[0.629664,-0.379352],[0.628743,-0.389336],[0.627361,-0.392665],[0.625979,-0.389336],[0.625058,-0.369367],[0.622754,-0.369367],[0.621833,-0.362711],[0.620451,-0.362711],[0.61953,-0.369367],[0.618609,-0.369367],[0.617227,-0.359382],[0.614463,-0.359382],[0.614463,-0.362711],[0.615845,-0.366039],[0.615845,-0.359382]]},{"kind":"faces","points":[[0.643482,-0.312787],[0.643022,-0.306131],[0.640719,-0.309459],[0.638876,-0.299474],[0.637494,-0.302802],[0.637494,-0.306131],[0.636573,-0.306131],[0.635652,-0.299474],[0.632888,-0.302802],[0.631967,-0.296146],[0.630585,-0.296146],[0.630585,-0.299474],[0.629203,-0.302802],[0.628282,-0.302802],[0.627361,-0.296146],[0.623676,-0.296146],[0.623215,-0.299474],[0.620912,-0.286161],[0.61907,-0.286161]]},{"kind":"faces","points":[[0.645325,-0.38268],[0.647167,-0.38268],[0.64947,-0.376023],[0.64947,-0.362711],[0.650392,-0.356054],[0.651313,-0.356054],[0.652695,-0.366039],[0.652234,-0.372695],[0.64947,-0.372695]]},{"kind":"faces","points":[[0.645785,-0.312787],[0.646246,-0.299474],[0.647167,-0.296146],[0.647167,-0.286161],[0.644404,-0.286161],[0.644404,-0.282833],[0.643022,-0.282833],[0.642561,-0.276177],[0.640258,-0.26952],[0.633349,-0.266192],[0.629664,-0.276177],[0.625979,-0.276177],[0.625058,-0.272848]]},{"kind":"faces","points":[[0.647628,-0.239566],[0.648549,-0.242894],[0.652695,-0.242894],[0.654998,-0.229581],[0.654998,-0.219597],[0.653616,-0.209612],[0.652695,-0.209612],[0.650852,-0.226253],[0.649931,-0.226253],[0.64947,-0.222925],[0.646707,-0.222925],[0.645785,-0.216268],[0.643943,-0.219597],[0.643022,-0.216268],[0.643022,-0.209612],[0.644404,-0.209612],[0.644404,-0.216268]]},{"kind":"faces","points":[[0.64901,-0.336085],[0.64901,-0.322772],[0.646707,-0.312787],[0.64164,-0.316115]]},{"kind":"faces","points":[[0.653155,-0.192971],[0.653616,-0.163017],[0.655919,-0.166345],[0.65684,-0.179658],[0.657761,-0.179658],[0.659143,-0.163017],[0.660064,-0.163017],[0.660525,-0.173001],[0.661907,-0.179658],[0.666974,-0.166345],[0.667434,-0.189643]]},{"kind":"faces","points":[[0.657301,-0.322772],[0.654998,-0.322772],[0.654537,-0.3261],[0.653616,-0.322772],[0.653616,-0.312787],[0.658683,-0.306131]]},{"kind":"faces","points":[[0.660525,-0.329428],[0.661446,-0.302802],[0.667434,-0.302802],[0.667434,-0.306131],[0.669737,-0.302802],[0.669737,-0.306131],[0.673883,-0.319444],[0.675725,-0.316115],[0.676186,-0.319444],[0.681713,-0.316115],[0.681713,-0.322772],[0.682635,-0.329428],[0.684938,-0.329428],[0.685398,-0.3261],[0.685398,-0.319444],[0.684017,-0.309459],[0.681713,-0.312787],[0.681713,-0.316115]]},{"kind":"faces","points":[[0.663749,-0.362711],[0.666513,-0.359382],[0.666513,-0.352726],[0.662828,-0.352726],[0.661907,-0.342741],[0.660064,-0.342741],[0.659604,-0.346069],[0.655458,-0.346069],[0.654998,-0.356054],[0.653616,-0.359382],[0.652234,-0.349398]]},{"kind":"faces","points":[[0.666513,-0.272848],[0.664671,-0.272848],[0.663749,-0.262864],[0.662828,-0.262864],[0.660986,-0.276177],[0.657761,-0.279505],[0.65638,-0.26952],[0.652695,-0.259535]]},{"kind":"faces","points":[[0.666513,-0.222925],[0.668356,-0.222925],[0.670198,-0.209612],[0.670198,-0.202955],[0.668356,-0.189643],[0.666974,-0.192971],[0.666513,-0.222925],[0.663749,-0.222925],[0.663289,-0.226253],[0.658683,-0.222925],[0.657301,-0.21294],[0.654998,-0.219597]]},{"kind":"faces","points":[[0.666974,-0.279505],[0.666513,-0.26952],[0.669737,-0.272848],[0.670659,-0.26952],[0.670659,-0.256207],[0.67158,-0.256207],[0.672501,-0.242894],[0.674804,-0.242894],[0.675265,-0.239566],[0.678029,-0.239566],[0.67941,-0.246222],[0.682174,-0.246222],[0.682635,-0.249551],[0.683095,-0.246222],[0.684938,-0.246222],[0.684938,-0.252879],[0.683556,-0.256207],[0.682174,-0.266192],[0.682174,-0.272848]]},{"kind":"faces","points":[[0.678489,-0.219597],[0.681253,-0.219597],[0.681253,-0.216268],[0.685398,-0.219597],[0.68632,-0.216268],[0.688162,-0.229581],[0.689083,-0.222925],[0.689083,-0.216268],[0.688623,-0.21294],[0.68632,-0.21294],[0.685859,-0.209612],[0.68632,-0.196299],[0.687702,-0.196299],[0.688162,-0.21294]]},{"kind":"faces","points":[[0.678489,-0.219597],[0.677568,-0.192971],[0.675725,-0.17633],[0.675725,-0.169673],[0.677107,-0.169673]]},{"kind":"faces","points":[[0.678489,-0.219597],[0.677568,-0.226253],[0.674344,-0.226253],[0.673422,-0.219597],[0.672501,-0.206284],[0.672041,-0.206284],[0.672041,-0.186314],[0.673422,-0.182986],[0.672962,-0.173001]]},{"kind":"faces","points":[[0.67941,-0.362711],[0.67941,-0.366039],[0.677107,-0.366039],[0.677107,-0.359382],[0.67941,-0.359382],[0.67941,-0.362711],[0.684477,-0.359382]]},{"kind":"faces","points":[[0.679871,-0.296146],[0.678029,-0.299474],[0.677107,-0.292818],[0.672501,-0.292818],[0.67158,-0.279505],[0.675725,-0.282833],[0.676186,-0.292818]]},{"kind":"faces","points":[[0.689083,-0.216268],[0.690465,-0.209612],[0.690926,-0.169673],[0.692768,-0.153032],[0.692768,-0.146376],[0.691386,-0.143047],[0.691386,-0.139719],[0.690465,-0.146376],[0.689083,-0.143047],[0.689083,-0.123078],[0.690926,-0.123078],[0.693229,-0.109765],[0.69415,-0.113093],[0.69415,-0.11975],[0.696914,-0.123078],[0.697374,-0.126406],[0.697374,-0.139719],[0.699217,-0.139719],[0.701059,-0.153032],[0.701059,-0.166345],[0.700138,-0.169673],[0.700138,-0.182986],[0.699217,-0.189643],[0.699217,-0.202955],[0.699678,-0.206284],[0.700599,-0.206284],[0.702902,-0.216268],[0.704284,-0.216268],[0.705205,-0.206284],[0.706126,-0.209612],[0.709351,-0.209612]]},{"kind":"faces","points":[[0.689544,-0.322772],[0.689544,-0.312787],[0.690465,-0.309459],[0.691386,-0.296146],[0.69369,-0.296146],[0.695071,-0.306131],[0.694611,-0.312787]]},{"kind":"faces","points":[[0.689544,-0.312787],[0.68632,-0.309459],[0.684938,-0.299474],[0.679871,-0.299474],[0.679871,-0.289489],[0.681253,-0.272848],[0.684477,-0.276177],[0.68678,-0.26952]]},{"kind":"faces","points":[[0.690465,-0.209612],[0.692308,-0.219597],[0.69369,-0.209612],[0.69415,-0.199627],[0.699217,-0.192971]]},{"kind":"faces","points":[[0.696914,-0.369367],[0.696914,-0.372695],[0.695071,-0.372695],[0.694611,-0.362711],[0.695993,-0.362711],[0.696914,-0.369367],[0.700599,-0.366039]]},{"kind":"faces","points":[[0.700138,-0.332756],[0.699678,-0.3261],[0.698756,-0.3261],[0.699217,-0.316115],[0.701059,-0.316115],[0.703823,-0.329428],[0.707047,-0.3261],[0.707047,-0.319444],[0.705666,-0.319444],[0.705666,-0.316115],[0.703363,-0.316115],[0.702902,-0.322772]]},{"kind":"faces","points":[[0.701059,-0.279505],[0.70152,-0.256207],[0.698296,-0.256207],[0.696914,-0.252879],[0.696453,-0.246222],[0.693229,-0.246222]]},{"kind":"faces","points":[[0.701981,-0.282833],[0.701981,-0.289489],[0.702902,-0.292818],[0.703823,-0.292818],[0.704284,-0.279505],[0.707969,-0.286161],[0.709351,-0.272848],[0.711193,-0.272848],[0.711654,-0.26952],[0.711654,-0.256207],[0.71672,-0.259535],[0.717181,-0.252879],[0.720405,-0.252879],[0.720866,-0.256207],[0.720405,-0.26952]]},{"kind":"faces","points":[[0.701981,-0.282833],[0.70152,-0.279505],[0.698756,-0.282833],[0.697374,-0.272848],[0.693229,-0.276177]]},{"kind":"faces","points":[[0.702441,-0.376023],[0.701059,-0.372695],[0.700599,-0.366039],[0.705205,-0.362711],[0.706126,-0.372695],[0.707508,-0.372695],[0.709351,-0.366039],[0.70889,-0.352726],[0.706126,-0.352726]]},{"kind":"faces","points":[[0.705666,-0.206284],[0.705666,-0.192971],[0.706587,-0.189643],[0.708429,-0.166345],[0.709811,-0.166345],[0.710732,-0.173001],[0.713035,-0.173001],[0.715339,-0.189643],[0.71626,-0.173001],[0.71672,-0.173001],[0.71672,-0.166345],[0.719023,-0.166345],[0.719484,-0.159688]]},{"kind":"faces","points":[[0.710272,-0.3261],[0.712575,-0.3261],[0.712575,-0.316115],[0.708429,-0.316115],[0.708429,-0.319444],[0.707047,-0.322772]]},{"kind":"faces","points":[[0.712114,-0.173001],[0.712114,-0.153032],[0.713035,-0.153032],[0.713957,-0.143047],[0.714878,-0.149704],[0.715339,-0.169673],[0.71626,-0.173001]]},{"kind":"faces","points":[[0.715339,-0.302802],[0.714417,-0.302802],[0.714417,-0.296146],[0.719023,-0.299474],[0.719484,-0.292818],[0.721787,-0.289489]]},{"kind":"faces","points":[[0.725012,-0.366039],[0.72409,-0.366039],[0.72363,-0.359382],[0.71672,-0.362711],[0.715339,-0.356054],[0.712114,-0.356054],[0.712114,-0.349398],[0.713035,-0.349398]]},{"kind":"shore","points":[[0.566559,-0.013246],[0.451865,-0.013246],[0.451405,-0.009918],[0.440811,-0.009918],[0.439429,-0.00659]]},{"kind":"shore","points":[[0.846154,-0.009918],[0.846154,-0.00659],[0.859051,-0.00659],[0.859512,-0.003262],[0.879779,0.000067],[0.88024,0.003395],[0.891755,0.006723],[0.892216,0.010051],[0.929526,0.020036],[0.929986,0.023364],[0.937356,0.023364],[0.937817,0.026692],[0.945647,0.026692],[0.946108,0.030021],[0.974205,0.030021],[0.974666,0.033349],[0.999539,0.033349],[0.999539,0.030021]]},{"kind":"forest","points":[[0.004606,-0.096452],[0.063565,-0.096452]]},{"kind":"forest","points":[[0.032704,-0.016575],[0.038692,-0.016575],[0.039152,-0.019903],[0.066329,-0.019903],[0.066789,-0.023231],[0.122524,-0.019903],[0.122985,-0.016575],[0.129433,-0.016575]]},{"kind":"forest","points":[[0.049747,-0.069826],[0.087057,-0.069826]]},{"kind":"forest","points":[[0.080608,-0.106437],[0.105481,-0.106437],[0.105942,-0.103109],[0.110088,-0.103109]]},{"kind":"forest","points":[[0.115615,-0.129734],[0.158452,-0.129734]]},{"kind":"forest","points":[[0.125749,-0.066498],[0.144173,-0.066498],[0.144634,-0.069826],[0.146937,-0.069826],[0.147398,-0.066498],[0.162598,-0.066498]]},{"kind":"forest","points":[[0.154767,-0.083139],[0.181483,-0.083139],[0.181944,-0.079811],[0.189314,-0.079811]]},{"kind":"forest","points":[[0.185629,-0.0432],[0.187471,-0.046529],[0.215569,-0.0432]]},{"kind":"forest","points":[[0.210963,-0.013246],[0.212805,-0.013246],[0.213266,-0.016575],[0.232151,-0.013246]]},{"kind":"forest","points":[[0.212345,-0.073154],[0.219254,-0.073154],[0.219714,-0.076483],[0.222018,-0.073154]]},{"kind":"forest","points":[[0.23123,-0.033216],[0.23169,-0.036544],[0.234454,-0.036544],[0.234915,-0.033216],[0.247351,-0.029888]]},{"kind":"forest","points":[[0.23123,0.023364],[0.233533,0.023364],[0.233994,0.020036],[0.252879,0.023364]]},{"kind":"forest","points":[[0.249194,-0.109765],[0.249194,-0.096452],[0.250115,-0.093124],[0.253339,-0.096452],[0.253339,-0.106437],[0.250115,-0.106437],[0.249655,-0.109765]]},{"kind":"forest","points":[[0.251497,-0.169673],[0.251036,-0.149704],[0.250115,-0.143047],[0.248273,-0.139719],[0.247351,-0.126406],[0.24597,-0.123078],[0.245509,-0.133063],[0.244127,-0.133063],[0.243667,-0.126406],[0.243667,-0.116421],[0.245509,-0.109765],[0.249655,-0.109765],[0.251036,-0.11975]]},{"kind":"forest","points":[[0.254721,-0.159688],[0.254721,-0.136391],[0.254261,-0.136391],[0.2538,-0.126406],[0.254261,-0.123078],[0.257485,-0.123078],[0.257485,-0.129734],[0.256564,-0.123078]]},{"kind":"forest","points":[[0.255643,0.003395],[0.275449,0.003395],[0.27591,0.006723]]},{"kind":"forest","points":[[0.26117,-0.113093],[0.258406,-0.109765],[0.258406,-0.09978],[0.264394,-0.09978],[0.266697,-0.109765],[0.269461,-0.109765],[0.269461,-0.113093]]},{"kind":"forest","points":[[0.269461,-0.059842],[0.266697,-0.059842],[0.266237,-0.056513],[0.259788,-0.056513],[0.259327,-0.059842],[0.257946,-0.056513]]},{"kind":"forest","points":[[0.272685,-0.182986],[0.272225,-0.182986],[0.272225,-0.169673],[0.271304,-0.163017],[0.270382,-0.143047],[0.26854,-0.126406],[0.26854,-0.11975],[0.269461,-0.113093],[0.270382,-0.109765],[0.27637,-0.113093],[0.27637,-0.11975],[0.278213,-0.11975],[0.278673,-0.123078],[0.278673,-0.143047],[0.280055,-0.143047],[0.280055,-0.149704]]},{"kind":"forest","points":[[0.274528,-0.096452],[0.274528,-0.083139],[0.27637,-0.079811],[0.282819,-0.079811],[0.284661,-0.089796]]},{"kind":"forest","points":[[0.274528,-0.083139],[0.270843,-0.073154],[0.269461,-0.059842],[0.269922,-0.056513],[0.272225,-0.056513],[0.272685,-0.059842],[0.273146,-0.056513],[0.27591,-0.056513],[0.277752,-0.059842],[0.278213,-0.066498],[0.280516,-0.066498],[0.280516,-0.069826],[0.285122,-0.069826],[0.286504,-0.06317],[0.287886,-0.066498],[0.292953,-0.066498],[0.292953,-0.06317],[0.295256,-0.059842],[0.295256,-0.053185],[0.279134,-0.053185],[0.277752,-0.059842]]},{"kind":"forest","points":[[0.275449,-0.113093],[0.274988,-0.096452],[0.267158,-0.096452],[0.265776,-0.09978],[0.265776,-0.103109]]},{"kind":"forest","points":[[0.282358,-0.186314],[0.282819,-0.17633],[0.279595,-0.153032],[0.280055,-0.149704],[0.281898,-0.149704],[0.282358,-0.133063],[0.284201,-0.136391],[0.284661,-0.133063],[0.286504,-0.133063],[0.286504,-0.126406]]},{"kind":"forest","points":[[0.282819,-0.133063],[0.282819,-0.113093],[0.29111,-0.116421],[0.291571,-0.126406],[0.293874,-0.126406]]},{"kind":"forest","points":[[0.290189,0.000067],[0.31322,0.000067],[0.31368,0.003395],[0.320129,0.003395]]},{"kind":"forest","points":[[0.29111,-0.116421],[0.29111,-0.09978],[0.289268,-0.086467],[0.289728,-0.079811],[0.295256,-0.079811],[0.295256,-0.076483],[0.29848,-0.076483],[0.298941,-0.073154],[0.304929,-0.076483],[0.305389,-0.073154],[0.314141,-0.073154],[0.314141,-0.069826],[0.323353,-0.069826],[0.322893,-0.083139],[0.323353,-0.086467]]},{"kind":"forest","points":[[0.297098,-0.023231],[0.275449,-0.019903]]},{"kind":"forest","points":[[0.29848,-0.023231],[0.333026,-0.023231]]},{"kind":"forest","points":[[0.300783,-0.059842],[0.302165,-0.059842],[0.302165,-0.049857],[0.359742,-0.049857],[0.360203,-0.053185],[0.364348,-0.053185]]},{"kind":"forest","points":[[0.309535,-0.146376],[0.308153,-0.136391],[0.306771,-0.133063],[0.306771,-0.129734],[0.305389,-0.126406],[0.305389,-0.123078],[0.303547,-0.126406],[0.302626,-0.11975],[0.302626,-0.113093],[0.304007,-0.109765],[0.304468,-0.123078]]},{"kind":"forest","points":[[0.320129,-0.11975],[0.32105,-0.11975],[0.321511,-0.113093],[0.322893,-0.113093],[0.323353,-0.086467],[0.324275,-0.086467],[0.324275,-0.073154],[0.325656,-0.073154]]},{"kind":"forest","points":[[0.32105,0.013379],[0.322893,0.013379],[0.323353,0.010051],[0.339936,0.013379]]},{"kind":"forest","points":[[0.331184,-0.09978],[0.330723,-0.069826],[0.332105,-0.069826],[0.332105,-0.076483],[0.333487,-0.076483],[0.333487,-0.073154],[0.336251,-0.066498],[0.339475,-0.066498],[0.339936,-0.069826],[0.340857,-0.069826],[0.340857,-0.066498],[0.347305,-0.066498],[0.347766,-0.076483]]},{"kind":"forest","points":[[0.333487,-0.129734],[0.331644,-0.133063],[0.330263,-0.129734],[0.330263,-0.123078],[0.32842,-0.103109],[0.328881,-0.066498],[0.326117,-0.066498],[0.325656,-0.073154],[0.327038,-0.083139],[0.327499,-0.093124],[0.32842,-0.093124]]},{"kind":"forest","points":[[0.334869,-0.126406],[0.335329,-0.089796],[0.336251,-0.093124],[0.338554,-0.089796],[0.340396,-0.103109],[0.342239,-0.093124],[0.34362,-0.093124],[0.344542,-0.109765],[0.345463,-0.113093],[0.345924,-0.103109],[0.344542,-0.103109]]},{"kind":"forest","points":[[0.337172,-0.17633],[0.339936,-0.179658],[0.341317,-0.169673],[0.341317,-0.153032],[0.341778,-0.149704],[0.34316,-0.149704],[0.34362,-0.169673],[0.344081,-0.169673],[0.344542,-0.182986],[0.345924,-0.179658],[0.347305,-0.15636],[0.349148,-0.159688],[0.350069,-0.153032],[0.35099,-0.153032],[0.351451,-0.163017],[0.352372,-0.163017],[0.353754,-0.146376],[0.356057,-0.149704],[0.35836,-0.159688],[0.362966,-0.159688],[0.362506,-0.149704],[0.360203,-0.146376],[0.360203,-0.136391],[0.362506,-0.083139],[0.362506,-0.069826],[0.363427,-0.069826]]},{"kind":"forest","points":[[0.347766,-0.133063],[0.347305,-0.126406],[0.347766,-0.113093],[0.35053,-0.113093],[0.35053,-0.109765],[0.351451,-0.109765],[0.352372,-0.103109],[0.352372,-0.079811],[0.351912,-0.079811],[0.351451,-0.066498],[0.35836,-0.06317],[0.359281,-0.066498],[0.358821,-0.089796],[0.360203,-0.089796],[0.361124,-0.069826],[0.362506,-0.069826]]},{"kind":"forest","points":[[0.355596,-0.029888],[0.36573,-0.026559]]},{"kind":"forest","points":[[0.3579,0.023364],[0.363888,0.023364],[0.364348,0.020036],[0.38093,0.023364]]},{"kind":"forest","points":[[0.366191,-0.00659],[0.333487,-0.00659],[0.332105,-0.003262]]},{"kind":"forest","points":[[0.375403,-0.00659],[0.378167,-0.00659],[0.378627,-0.003262],[0.391064,-0.00659],[0.394288,0.000067],[0.417319,0.000067],[0.418701,0.003395]]},{"kind":"forest","points":[[0.386458,-0.06317],[0.386458,-0.066498],[0.387379,-0.066498],[0.387379,-0.059842],[0.386458,-0.059842],[0.386458,-0.06317],[0.380009,-0.059842]]},{"kind":"forest","points":[[0.393367,-0.029888],[0.403961,-0.029888]]},{"kind":"forest","points":[[0.39521,-0.182986],[0.391525,-0.179658],[0.391064,-0.17633],[0.38784,-0.17633],[0.38784,-0.173001],[0.385537,-0.166345],[0.384615,-0.15636],[0.382773,-0.159688],[0.38093,-0.153032],[0.380009,-0.139719],[0.379088,-0.139719],[0.378167,-0.133063],[0.369876,-0.136391],[0.368033,-0.11975],[0.368494,-0.086467],[0.369415,-0.079811],[0.369415,-0.069826],[0.375403,-0.069826],[0.375864,-0.066498],[0.379549,-0.069826],[0.380009,-0.056513],[0.366651,-0.056513],[0.36573,-0.06317],[0.363427,-0.06317],[0.363427,-0.073154],[0.369415,-0.069826]]},{"kind":"forest","points":[[0.397513,-0.153032],[0.39567,-0.149704],[0.394749,-0.133063],[0.39567,-0.11975],[0.39567,-0.09978],[0.397973,-0.086467],[0.398434,-0.069826],[0.405343,-0.073154],[0.405343,-0.076483],[0.407186,-0.076483],[0.407186,-0.079811],[0.408107,-0.073154],[0.409949,-0.076483],[0.419622,-0.076483],[0.420544,-0.073154],[0.421004,-0.076483],[0.422847,-0.076483],[0.422847,-0.079811],[0.435744,-0.076483],[0.436205,-0.079811],[0.436205,-0.093124],[0.434362,-0.103109],[0.43298,-0.103109],[0.431138,-0.11975]]},{"kind":"forest","points":[[0.409949,0.023364],[0.428374,0.023364]]},{"kind":"forest","points":[[0.413174,-0.163017],[0.413634,-0.15636],[0.419622,-0.159688],[0.424228,-0.143047],[0.424228,-0.136391],[0.421925,-0.129734]]},{"kind":"forest","points":[[0.434823,-0.059842],[0.435283,-0.056513],[0.438968,-0.056513],[0.439429,-0.053185],[0.458775,-0.053185],[0.459235,-0.049857],[0.478121,-0.049857],[0.478581,-0.046529],[0.482266,-0.046529],[0.482727,-0.049857],[0.48503,-0.049857],[0.485491,-0.046529],[0.491939,-0.046529],[0.4924,-0.049857],[0.495164,-0.049857],[0.495624,-0.046529],[0.510825,-0.046529]]},{"kind":"forest","points":[[0.444496,-0.113093],[0.444956,-0.096452],[0.443574,-0.089796],[0.443574,-0.079811],[0.444956,-0.079811],[0.445417,-0.069826],[0.443574,-0.069826],[0.443114,-0.066498],[0.435283,-0.066498],[0.434823,-0.059842],[0.432059,-0.059842],[0.431598,-0.056513],[0.390143,-0.056513],[0.389682,-0.059842],[0.390143,-0.069826],[0.393367,-0.069826],[0.393828,-0.073154],[0.398434,-0.069826]]},{"kind":"forest","points":[[0.444496,-0.109765],[0.444035,-0.106437],[0.441732,-0.109765],[0.44035,-0.09978],[0.44035,-0.093124],[0.439889,-0.093124],[0.439889,-0.079811],[0.443574,-0.079811]]},{"kind":"forest","points":[[0.453247,-0.106437],[0.453247,-0.09978],[0.451865,-0.089796],[0.451865,-0.083139],[0.454629,-0.083139],[0.45509,-0.073154],[0.457393,-0.076483]]},{"kind":"forest","points":[[0.454169,0.013379],[0.456011,0.010051],[0.481806,0.013379]]},{"kind":"forest","points":[[0.45555,-0.113093],[0.454629,-0.113093],[0.454169,-0.106437],[0.452787,-0.106437],[0.451865,-0.113093],[0.450944,-0.113093],[0.450023,-0.103109],[0.449562,-0.086467],[0.448181,-0.086467],[0.446338,-0.09978],[0.444956,-0.103109]]},{"kind":"forest","points":[[0.456932,-0.109765],[0.457393,-0.076483],[0.460157,-0.079811],[0.460157,-0.103109]]},{"kind":"forest","points":[[0.470751,-0.106437],[0.470751,-0.113093],[0.472133,-0.11975],[0.472593,-0.129734],[0.474436,-0.143047],[0.476739,-0.146376],[0.479042,-0.129734],[0.478121,-0.113093],[0.479963,-0.103109]]},{"kind":"forest","points":[[0.472133,-0.089796],[0.472593,-0.086467],[0.472593,-0.069826],[0.475818,-0.069826],[0.475818,-0.079811],[0.474436,-0.086467],[0.472593,-0.083139]]},{"kind":"forest","points":[[0.479963,-0.096452],[0.479963,-0.089796],[0.481806,-0.079811],[0.482727,-0.079811],[0.483187,-0.086467],[0.484109,-0.086467],[0.484109,-0.089796],[0.485951,-0.096452],[0.487333,-0.096452]]},{"kind":"forest","points":[[0.497467,-0.09978],[0.497467,-0.079811],[0.498848,-0.073154],[0.498848,-0.066498],[0.495624,-0.06317],[0.495164,-0.066498],[0.490557,-0.066498],[0.490557,-0.069826]]},{"kind":"forest","points":[[0.498848,0.010051],[0.510364,0.010051]]},{"kind":"forest","points":[[0.509903,-0.11975],[0.511746,-0.129734],[0.513128,-0.123078],[0.513128,-0.109765],[0.513588,-0.109765],[0.513588,-0.093124],[0.514049,-0.089796],[0.51497,-0.093124],[0.515431,-0.103109],[0.516813,-0.106437],[0.518194,-0.093124],[0.518194,-0.083139],[0.520037,-0.083139],[0.520037,-0.093124],[0.520958,-0.09978],[0.521419,-0.133063],[0.522801,-0.136391],[0.524182,-0.116421],[0.523722,-0.106437],[0.524182,-0.09978],[0.525104,-0.103109],[0.525104,-0.109765],[0.527407,-0.113093],[0.52971,-0.089796],[0.532013,-0.089796],[0.532474,-0.096452],[0.533855,-0.096452],[0.538001,-0.086467]]},{"kind":"forest","points":[[0.509903,-0.11975],[0.511746,-0.066498],[0.518194,-0.066498],[0.518655,-0.069826],[0.520497,-0.069826],[0.520958,-0.076483],[0.522801,-0.073154],[0.523722,-0.079811],[0.525104,-0.073154],[0.524643,-0.066498],[0.520497,-0.066498],[0.520497,-0.069826]]},{"kind":"forest","points":[[0.509903,-0.11975],[0.508521,-0.11975],[0.5076,-0.113093],[0.506679,-0.113093],[0.505297,-0.123078],[0.503455,-0.11975],[0.49977,-0.123078],[0.498388,-0.109765],[0.498388,-0.09978],[0.497467,-0.09978],[0.497006,-0.109765],[0.495624,-0.116421],[0.494242,-0.116421],[0.493782,-0.126406],[0.4924,-0.126406],[0.4924,-0.116421],[0.491018,-0.09978],[0.488715,-0.103109],[0.487333,-0.096452],[0.486412,-0.083139],[0.486412,-0.069826],[0.490557,-0.069826],[0.490557,-0.079811]]},{"kind":"forest","points":[[0.509903,-0.109765],[0.508982,-0.106437],[0.5076,-0.086467],[0.508061,-0.079811],[0.5076,-0.069826],[0.509443,-0.066498],[0.509443,-0.076483],[0.508061,-0.076483]]},{"kind":"forest","points":[[0.513128,-0.066498],[0.512667,-0.056513],[0.510825,-0.053185],[0.510825,-0.046529],[0.553662,-0.0432],[0.554123,-0.039872],[0.571165,-0.039872],[0.571626,-0.036544],[0.585905,-0.036544],[0.586366,-0.033216],[0.602027,-0.033216],[0.602487,-0.029888],[0.635652,-0.029888],[0.636112,-0.026559],[0.690926,-0.023231],[0.691386,-0.019903],[0.699678,-0.023231],[0.700138,-0.019903],[0.713035,-0.019903],[0.713496,-0.016575],[0.720866,-0.016575],[0.721327,-0.019903],[0.735606,-0.019903],[0.736066,-0.016575],[0.750345,-0.016575],[0.750806,-0.019903],[0.784431,-0.016575]]},{"kind":"forest","points":[[0.549516,-0.136391],[0.54491,-0.133063],[0.543068,-0.11975],[0.541686,-0.11975],[0.540765,-0.129734],[0.539843,-0.129734],[0.538001,-0.103109],[0.538001,-0.076483],[0.539843,-0.076483],[0.540765,-0.069826],[0.542607,-0.069826],[0.543989,-0.086467],[0.545371,-0.089796],[0.545371,-0.06317],[0.547213,-0.06317],[0.549056,-0.093124],[0.548595,-0.096452],[0.546753,-0.096452],[0.546753,-0.103109],[0.545831,-0.106437],[0.54445,-0.103109],[0.542607,-0.106437],[0.542146,-0.11975]]},{"kind":"forest","points":[[0.549977,-0.093124],[0.551359,-0.083139],[0.551359,-0.069826],[0.551819,-0.066498],[0.556426,-0.066498],[0.556886,-0.069826],[0.556886,-0.083139]]},{"kind":"forest","points":[[0.549977,0.003395],[0.536619,0.006723]]},{"kind":"forest","points":[[0.552741,-0.166345],[0.553662,-0.166345],[0.557347,-0.139719],[0.558268,-0.139719],[0.55965,-0.149704]]},{"kind":"forest","points":[[0.554583,-0.09978],[0.554583,-0.089796],[0.555965,-0.089796],[0.556886,-0.083139],[0.557807,-0.083139],[0.557807,-0.086467],[0.560571,-0.083139],[0.561492,-0.093124]]},{"kind":"forest","points":[[0.55965,-0.083139],[0.560111,-0.06317],[0.566559,-0.06317]]},{"kind":"forest","points":[[0.560111,-0.173001],[0.557347,-0.173001],[0.556886,-0.17633],[0.554123,-0.173001],[0.553201,-0.17633],[0.552741,-0.163017],[0.549516,-0.139719],[0.549977,-0.126406],[0.55228,-0.129734],[0.553201,-0.123078],[0.553662,-0.103109],[0.554583,-0.09978],[0.556886,-0.103109]]},{"kind":"forest","points":[[0.561032,-0.123078],[0.560571,-0.113093],[0.563335,-0.109765],[0.563335,-0.106437],[0.565638,-0.096452],[0.566559,-0.096452],[0.567941,-0.109765],[0.569784,-0.106437],[0.571165,-0.093124],[0.571165,-0.073154],[0.570244,-0.069826],[0.570244,-0.06317],[0.573468,-0.06317],[0.573929,-0.059842],[0.57485,-0.06317],[0.57485,-0.076483],[0.576232,-0.079811],[0.575772,-0.106437],[0.573929,-0.109765],[0.573468,-0.09978],[0.573008,-0.09978],[0.573008,-0.086467],[0.571165,-0.086467]]},{"kind":"forest","points":[[0.566559,-0.096452],[0.56748,-0.089796],[0.566559,-0.06317],[0.570244,-0.066498]]},{"kind":"forest","points":[[0.569323,0.006723],[0.570705,0.010051],[0.578996,0.010051]]},{"kind":"forest","points":[[0.578996,-0.09978],[0.578996,-0.079811],[0.580378,-0.079811],[0.580838,-0.06317],[0.58176,-0.056513],[0.583141,-0.056513],[0.583141,-0.059842],[0.588208,-0.059842],[0.588669,-0.056513],[0.58959,-0.059842],[0.597881,-0.059842],[0.598342,-0.056513],[0.60479,-0.053185]]},{"kind":"forest","points":[[0.58222,-0.17633],[0.58222,-0.149704],[0.583141,-0.139719],[0.582681,-0.133063],[0.581299,-0.133063],[0.581299,-0.139719],[0.578996,-0.159688],[0.577153,-0.159688],[0.576693,-0.163017],[0.573929,-0.159688],[0.572547,-0.169673],[0.571626,-0.169673],[0.571626,-0.159688],[0.573008,-0.159688],[0.573008,-0.163017]]},{"kind":"forest","points":[[0.586826,0.010051],[0.609857,0.016708]]},{"kind":"forest","points":[[0.587287,-0.113093],[0.588669,-0.116421],[0.589129,-0.106437],[0.590511,-0.09978],[0.590972,-0.09978],[0.591893,-0.113093],[0.592814,-0.113093],[0.592814,-0.109765],[0.595117,-0.09978],[0.596039,-0.09978],[0.596039,-0.116421],[0.594657,-0.11975],[0.594196,-0.106437]]},{"kind":"forest","points":[[0.587287,-0.113093],[0.586826,-0.089796],[0.587748,-0.083139],[0.58959,-0.086467],[0.590051,-0.093124],[0.590972,-0.093124],[0.592354,-0.079811],[0.593736,-0.079811],[0.594196,-0.086467],[0.596039,-0.083139]]},{"kind":"forest","points":[[0.587287,-0.113093],[0.585905,-0.123078],[0.582681,-0.103109],[0.579917,-0.109765],[0.579456,-0.09978],[0.577614,-0.09978],[0.577153,-0.093124],[0.576232,-0.093124]]},{"kind":"forest","points":[[0.598802,-0.206284],[0.598342,-0.202955],[0.598342,-0.186314],[0.598802,-0.182986],[0.600645,-0.186314],[0.602027,-0.186314],[0.602027,-0.182986],[0.606633,-0.186314],[0.609397,-0.179658],[0.610778,-0.163017],[0.609857,-0.146376],[0.607554,-0.149704],[0.605251,-0.133063],[0.602948,-0.136391],[0.602948,-0.129734],[0.601566,-0.123078],[0.601566,-0.103109],[0.600645,-0.09978],[0.601105,-0.083139],[0.602487,-0.073154],[0.60433,-0.076483],[0.605712,-0.069826],[0.60479,-0.053185],[0.606172,-0.053185],[0.606172,-0.056513],[0.610778,-0.053185],[0.611239,-0.06317],[0.610318,-0.076483],[0.6117,-0.083139]]},{"kind":"forest","points":[[0.600184,-0.003262],[0.633349,0.000067],[0.633809,0.003395],[0.639797,0.003395],[0.640258,0.000067],[0.67941,0.003395]]},{"kind":"forest","points":[[0.601105,-0.013246],[0.614463,-0.013246]]},{"kind":"forest","points":[[0.615385,0.020036],[0.625518,0.020036]]},{"kind":"forest","points":[[0.616306,-0.106437],[0.613082,-0.09978],[0.613082,-0.086467],[0.614003,-0.083139],[0.614003,-0.066498],[0.61216,-0.069826]]},{"kind":"forest","points":[[0.616766,-0.09978],[0.616766,-0.086467],[0.615845,-0.083139],[0.615845,-0.076483],[0.616766,-0.073154],[0.616766,-0.053185],[0.620912,-0.053185],[0.620912,-0.059842],[0.61953,-0.059842],[0.61907,-0.069826],[0.616766,-0.069826]]},{"kind":"forest","points":[[0.618148,-0.159688],[0.614003,-0.159688],[0.613542,-0.153032],[0.616306,-0.139719],[0.617227,-0.123078],[0.61907,-0.126406],[0.619991,-0.116421],[0.621373,-0.116421],[0.621833,-0.123078],[0.623676,-0.123078],[0.624136,-0.11975],[0.624136,-0.06317],[0.623215,-0.06317],[0.622754,-0.076483],[0.624136,-0.076483]]},{"kind":"forest","points":[[0.619991,-0.009918],[0.660525,-0.00659]]},{"kind":"forest","points":[[0.624136,-0.066498],[0.625979,-0.069826],[0.626439,-0.076483],[0.627821,-0.076483],[0.629664,-0.059842],[0.632427,-0.059842]]},{"kind":"forest","points":[[0.626439,-0.153032],[0.626439,-0.136391],[0.629203,-0.139719],[0.631046,-0.129734],[0.632427,-0.129734],[0.633349,-0.136391],[0.634731,-0.133063],[0.636112,-0.11975],[0.636112,-0.109765],[0.635191,-0.103109],[0.635652,-0.086467],[0.637494,-0.076483],[0.639337,-0.076483],[0.639797,-0.079811],[0.639797,-0.09978],[0.640719,-0.113093],[0.64164,-0.116421],[0.64164,-0.123078]]},{"kind":"forest","points":[[0.633809,-0.066498],[0.633809,-0.053185],[0.635652,-0.049857],[0.637034,-0.049857],[0.637494,-0.056513],[0.638415,-0.053185],[0.638415,-0.046529],[0.637034,-0.046529],[0.637034,-0.049857]]},{"kind":"forest","points":[[0.635191,-0.09978],[0.632888,-0.09978],[0.631506,-0.086467],[0.632888,-0.069826],[0.632427,-0.059842],[0.633349,-0.066498],[0.63427,-0.066498],[0.63427,-0.073154],[0.635191,-0.086467],[0.635652,-0.086467]]},{"kind":"forest","points":[[0.64164,-0.153032],[0.6421,-0.136391],[0.643943,-0.136391],[0.644864,-0.143047],[0.646246,-0.133063],[0.647167,-0.133063],[0.648549,-0.146376],[0.649931,-0.146376]]},{"kind":"forest","points":[[0.643482,-0.136391],[0.643482,-0.116421],[0.646707,-0.096452],[0.646707,-0.086467],[0.645785,-0.079811]]},{"kind":"forest","points":[[0.652234,-0.083139],[0.652234,-0.069826],[0.654998,-0.056513],[0.655458,-0.059842],[0.658222,-0.059842],[0.658683,-0.066498],[0.659604,-0.066498],[0.660064,-0.076483],[0.661907,-0.076483]]},{"kind":"forest","points":[[0.653155,-0.163017],[0.653616,-0.149704],[0.657301,-0.153032],[0.658222,-0.146376],[0.659143,-0.146376],[0.659604,-0.133063],[0.660986,-0.126406],[0.660525,-0.103109],[0.661446,-0.096452],[0.661907,-0.073154],[0.662828,-0.066498],[0.662828,-0.046529],[0.662368,-0.0432],[0.65684,-0.046529],[0.65638,-0.049857],[0.646707,-0.046529],[0.646707,-0.053185],[0.648549,-0.059842],[0.648549,-0.086467],[0.649931,-0.096452],[0.649931,-0.103109],[0.651313,-0.103109]]},{"kind":"forest","points":[[0.660064,-0.163017],[0.660064,-0.149704],[0.661446,-0.149704],[0.663749,-0.159688],[0.66421,-0.159688],[0.66421,-0.149704],[0.663289,-0.149704],[0.662828,-0.15636]]},{"kind":"forest","points":[[0.662828,-0.00659],[0.673883,-0.00659]]},{"kind":"forest","points":[[0.666974,-0.166345],[0.667434,-0.159688],[0.668816,-0.15636],[0.668816,-0.149704],[0.670198,-0.149704],[0.670198,-0.146376],[0.67158,-0.143047],[0.673422,-0.143047],[0.674344,-0.136391],[0.676186,-0.133063]]},{"kind":"forest","points":[[0.667434,-0.143047],[0.667434,-0.136391],[0.667895,-0.136391],[0.668816,-0.123078],[0.668816,-0.106437],[0.669277,-0.103109],[0.671119,-0.103109],[0.67158,-0.096452],[0.670659,-0.096452],[0.670659,-0.126406],[0.67158,-0.143047]]},{"kind":"forest","points":[[0.672041,-0.079811],[0.67158,-0.069826],[0.670198,-0.059842],[0.669737,-0.046529],[0.673422,-0.046529],[0.674344,-0.049857]]},{"kind":"forest","points":[[0.673422,0.020036],[0.683556,0.020036]]},{"kind":"forest","points":[[0.674804,-0.169673],[0.673883,-0.149704],[0.675725,-0.149704],[0.676186,-0.146376],[0.676186,-0.126406],[0.681253,-0.126406],[0.681253,-0.123078],[0.684938,-0.126406],[0.68678,-0.123078]]},{"kind":"forest","points":[[0.679871,-0.106437],[0.678489,-0.096452],[0.677568,-0.096452],[0.676647,-0.106437],[0.674804,-0.09978],[0.674804,-0.093124],[0.673883,-0.089796],[0.674344,-0.049857],[0.674804,-0.046529],[0.677107,-0.046529],[0.678489,-0.056513],[0.67941,-0.056513],[0.681713,-0.073154],[0.681253,-0.093124]]},{"kind":"forest","points":[[0.680792,-0.166345],[0.680332,-0.143047],[0.682635,-0.146376],[0.683556,-0.139719],[0.684938,-0.139719],[0.685398,-0.146376],[0.687241,-0.149704]]},{"kind":"forest","points":[[0.681253,-0.003262],[0.691386,-0.003262]]},{"kind":"forest","points":[[0.681713,-0.073154],[0.682174,-0.073154],[0.682174,-0.046529],[0.683556,-0.0432],[0.685398,-0.046529],[0.685398,-0.049857],[0.68678,-0.049857],[0.68678,-0.046529],[0.700138,-0.046529],[0.700599,-0.049857],[0.704284,-0.046529],[0.704284,-0.049857],[0.705666,-0.049857],[0.706587,-0.046529],[0.707047,-0.056513],[0.705666,-0.06317],[0.706587,-0.073154]]},{"kind":"forest","points":[[0.68678,-0.196299],[0.68678,-0.169673],[0.687241,-0.169673],[0.68678,-0.113093],[0.688162,-0.106437],[0.689083,-0.109765]]},{"kind":"forest","points":[[0.68678,-0.113093],[0.683556,-0.096452],[0.684477,-0.069826],[0.68678,-0.066498],[0.68678,-0.076483],[0.688162,-0.089796],[0.688162,-0.106437]]},{"kind":"forest","points":[[0.688162,0.023364],[0.703363,0.023364]]},{"kind":"forest","points":[[0.689083,0.006723],[0.728696,0.010051]]},{"kind":"forest","points":[[0.693229,-0.109765],[0.692768,-0.09978],[0.691847,-0.093124],[0.690926,-0.093124],[0.690926,-0.079811],[0.691847,-0.073154],[0.692768,-0.073154],[0.69369,-0.089796],[0.695071,-0.093124]]},{"kind":"forest","points":[[0.695071,-0.11975],[0.695071,-0.083139],[0.695532,-0.083139],[0.695532,-0.073154],[0.69415,-0.06317],[0.694611,-0.056513],[0.703823,-0.059842],[0.704284,-0.066498],[0.703363,-0.073154]]},{"kind":"forest","points":[[0.695532,-0.179658],[0.695071,-0.179658],[0.694611,-0.169673],[0.695071,-0.163017],[0.695071,-0.143047],[0.69415,-0.136391],[0.694611,-0.11975]]},{"kind":"forest","points":[[0.70889,-0.166345],[0.708429,-0.133063],[0.706126,-0.126406],[0.704744,-0.143047],[0.704744,-0.149704]]},{"kind":"forest","points":[[0.714417,-0.106437],[0.712575,-0.103109],[0.709811,-0.083139],[0.709351,-0.066498],[0.708429,-0.06317],[0.708429,-0.053185],[0.709351,-0.053185],[0.710272,-0.046529],[0.710272,-0.039872],[0.714417,-0.039872],[0.714878,-0.036544],[0.715339,-0.036544],[0.715339,-0.0432],[0.71626,-0.049857]]},{"kind":"skyline","points":[[0.71672,-0.089796],[0.71626,-0.069826],[0.717642,-0.066498],[0.717642,-0.056513],[0.718563,-0.053185],[0.719945,-0.056513],[0.725472,-0.056513],[0.725933,-0.066498],[0.727315,-0.066498]]},{"kind":"skyline","points":[[0.717642,-0.166345],[0.717642,-0.149704],[0.718102,-0.149704],[0.717642,-0.126406],[0.715799,-0.123078],[0.714878,-0.129734],[0.713957,-0.129734],[0.714417,-0.103109],[0.71626,-0.089796],[0.717642,-0.093124],[0.718102,-0.103109],[0.719484,-0.113093],[0.722248,-0.116421],[0.724551,-0.103109],[0.725012,-0.096452],[0.724551,-0.083139],[0.725933,-0.073154],[0.727315,-0.073154],[0.727315,-0.066498],[0.728236,-0.066498],[0.730078,-0.076483],[0.730539,-0.109765],[0.73146,-0.113093],[0.732381,-0.106437],[0.733763,-0.106437],[0.733763,-0.113093],[0.734684,-0.11975]]},{"kind":"skyline","points":[[0.720405,-0.289489],[0.719945,-0.282833],[0.721327,-0.276177],[0.722248,-0.276177],[0.722708,-0.282833],[0.728236,-0.282833]]},{"kind":"skyline","points":[[0.725012,-0.202955],[0.721787,-0.196299],[0.720866,-0.186314],[0.719023,-0.186314]]},{"kind":"skyline","points":[[0.725012,-0.166345],[0.72363,-0.166345],[0.723169,-0.159688],[0.723169,-0.136391],[0.721787,-0.136391],[0.718102,-0.146376]]},{"kind":"skyline","points":[[0.725472,-0.056513],[0.726393,-0.049857],[0.726393,-0.036544],[0.726854,-0.033216],[0.728236,-0.0432],[0.729618,-0.0432],[0.729618,-0.046529],[0.728236,-0.053185],[0.727775,-0.049857],[0.727775,-0.0432],[0.728236,-0.0432]]},{"kind":"skyline","points":[[0.725933,-0.039872],[0.725933,-0.033216],[0.722248,-0.033216],[0.722248,-0.036544],[0.720405,-0.033216]]},{"kind":"skyline","points":[[0.727315,-0.259535],[0.723169,-0.259535],[0.721787,-0.246222],[0.720866,-0.246222],[0.720405,-0.252879]]},{"kind":"skyline","points":[[0.728236,-0.129734],[0.727775,-0.09978],[0.726393,-0.089796],[0.726854,-0.073154]]},{"kind":"skyline","points":[[0.733303,-0.106437],[0.733763,-0.076483],[0.735145,-0.069826],[0.735145,-0.056513],[0.734684,-0.053185],[0.733303,-0.053185],[0.732842,-0.059842],[0.733763,-0.076483]]},{"kind":"skyline","points":[[0.733303,-0.053185],[0.733303,-0.0432],[0.740673,-0.0432]]},{"kind":"skyline","points":[[0.734224,-0.262864],[0.734224,-0.26952],[0.731921,-0.272848],[0.731,-0.282833],[0.729618,-0.282833],[0.728696,-0.26952],[0.727315,-0.26952],[0.727315,-0.259535],[0.729157,-0.256207],[0.730539,-0.259535],[0.731,-0.256207],[0.732381,-0.259535],[0.733763,-0.256207],[0.734224,-0.262864],[0.738369,-0.259535]]},{"kind":"skyline","points":[[0.734684,-0.242894],[0.729618,-0.236238],[0.729618,-0.23291],[0.727775,-0.226253],[0.727315,-0.216268],[0.726393,-0.216268],[0.726393,-0.219597],[0.722708,-0.219597],[0.722248,-0.23291]]},{"kind":"skyline","points":[[0.734684,-0.182986],[0.732381,-0.182986],[0.731,-0.173001],[0.729157,-0.173001],[0.728696,-0.169673],[0.727315,-0.169673],[0.726393,-0.17633],[0.725012,-0.173001],[0.725012,-0.139719],[0.725472,-0.136391],[0.726854,-0.136391],[0.727775,-0.129734],[0.728696,-0.129734],[0.728696,-0.136391],[0.731921,-0.133063],[0.731921,-0.139719]]},{"kind":"skyline","points":[[0.734684,-0.169673],[0.735145,-0.166345],[0.734684,-0.116421],[0.736527,-0.116421],[0.736988,-0.113093]]},{"kind":"skyline","points":[[0.736527,-0.229581],[0.736527,-0.236238],[0.737448,-0.242894],[0.739291,-0.242894],[0.739751,-0.229581],[0.741594,-0.226253]]},{"kind":"skyline","points":[[0.736527,-0.229581],[0.735606,-0.229581],[0.734684,-0.222925],[0.734684,-0.182986],[0.735145,-0.173001],[0.733303,-0.166345],[0.732842,-0.139719],[0.731,-0.143047],[0.730539,-0.15636],[0.727775,-0.159688],[0.728236,-0.143047],[0.729618,-0.139719],[0.730539,-0.146376]]},{"kind":"skyline","points":[[0.737448,-0.289489],[0.740212,-0.289489],[0.741594,-0.296146],[0.743436,-0.292818],[0.745279,-0.299474],[0.747582,-0.296146],[0.747582,-0.286161],[0.7462,-0.276177],[0.73883,-0.272848],[0.738369,-0.259535],[0.739291,-0.259535]]},{"kind":"skyline","points":[[0.737909,-0.222925],[0.737448,-0.222925],[0.737448,-0.146376],[0.736066,-0.146376],[0.736066,-0.169673],[0.736527,-0.173001],[0.736066,-0.186314],[0.737448,-0.186314]]},{"kind":"skyline","points":[[0.738369,-0.222925],[0.738369,-0.129734],[0.740212,-0.129734]]},{"kind":"skyline","points":[[0.740212,-0.226253],[0.740212,-0.073154],[0.740673,-0.069826],[0.742054,-0.073154],[0.741594,-0.083139],[0.740212,-0.083139]]},{"kind":"skyline","points":[[0.740673,-0.069826],[0.740673,-0.0432],[0.741594,-0.0432],[0.741594,-0.049857],[0.740673,-0.049857]]},{"kind":"skyline","points":[[0.741133,-0.266192],[0.744818,-0.262864],[0.748503,-0.236238],[0.749424,-0.236238]]},{"kind":"skyline","points":[[0.741594,-0.046529],[0.744818,-0.046529],[0.745279,-0.0432],[0.747582,-0.0432],[0.747582,-0.039872],[0.756333,-0.039872],[0.756333,-0.046529]]},{"kind":"skyline","points":[[0.742054,-0.236238],[0.742515,-0.246222],[0.743897,-0.246222],[0.744818,-0.236238],[0.744818,-0.089796],[0.746661,-0.089796],[0.746661,-0.163017],[0.750345,-0.179658],[0.751267,-0.179658],[0.751267,-0.169673]]},{"kind":"skyline","points":[[0.742054,-0.236238],[0.743436,-0.23291],[0.743436,-0.079811],[0.743897,-0.076483]]},{"kind":"skyline","points":[[0.742054,-0.226253],[0.742054,-0.143047]]},{"kind":"skyline","points":[[0.743436,-0.372695],[0.744357,-0.366039],[0.7462,-0.369367],[0.749885,-0.359382],[0.752649,-0.359382]]},{"kind":"skyline","points":[[0.743436,-0.229581],[0.746661,-0.229581],[0.746661,-0.169673],[0.747121,-0.166345]]},{"kind":"skyline","points":[[0.746661,-0.329428],[0.741133,-0.346069],[0.740673,-0.342741],[0.735145,-0.346069],[0.735145,-0.339413],[0.731921,-0.339413],[0.731,-0.329428],[0.729157,-0.329428],[0.728236,-0.322772],[0.726393,-0.322772],[0.725933,-0.3261],[0.723169,-0.322772]]},{"kind":"skyline","points":[[0.746661,-0.3261],[0.744818,-0.319444],[0.742976,-0.319444],[0.742976,-0.316115],[0.736988,-0.316115],[0.736988,-0.312787],[0.735606,-0.312787]]},{"kind":"skyline","points":[[0.746661,-0.202955],[0.751267,-0.199627],[0.753109,-0.206284],[0.754491,-0.206284],[0.756333,-0.199627]]},{"kind":"skyline","points":[[0.746661,-0.153032],[0.749424,-0.15636],[0.750806,-0.149704],[0.751727,-0.143047],[0.751727,-0.136391],[0.751267,-0.136391],[0.751727,-0.123078],[0.753109,-0.123078],[0.75357,-0.139719],[0.754952,-0.139719]]},{"kind":"skyline","points":[[0.747582,-0.289489],[0.749424,-0.289489],[0.751727,-0.296146],[0.75357,-0.282833],[0.755873,-0.282833],[0.756333,-0.279505],[0.758176,-0.279505],[0.760018,-0.289489],[0.76094,-0.286161],[0.762782,-0.289489],[0.764625,-0.286161],[0.765546,-0.279505],[0.770152,-0.279505],[0.771073,-0.289489],[0.772916,-0.292818],[0.774298,-0.282833],[0.776601,-0.282833],[0.777061,-0.279505],[0.780286,-0.286161],[0.780286,-0.276177],[0.779364,-0.276177],[0.778904,-0.282833]]},{"kind":"skyline","points":[[0.749424,-0.319444],[0.749885,-0.309459],[0.75403,-0.309459],[0.75403,-0.312787],[0.754952,-0.312787],[0.754952,-0.306131],[0.75403,-0.306131],[0.75403,-0.309459]]},{"kind":"skyline","points":[[0.749885,-0.129734],[0.749885,-0.113093],[0.750806,-0.109765],[0.750806,-0.053185],[0.752188,-0.046529],[0.752649,-0.046529],[0.752649,-0.123078]]},{"kind":"skyline","points":[[0.749885,-0.116421],[0.748964,-0.116421],[0.748042,-0.109765],[0.748042,-0.069826],[0.748964,-0.053185],[0.750806,-0.053185]]},{"kind":"skyline","points":[[0.751267,-0.17633],[0.752188,-0.17633],[0.752649,-0.169673],[0.756333,-0.173001]]},{"kind":"skyline","points":[[0.75357,-0.336085],[0.747121,-0.332756],[0.747121,-0.322772],[0.748042,-0.319444],[0.751267,-0.319444]]},{"kind":"skyline","points":[[0.756794,-0.076483],[0.757255,-0.046529],[0.754952,-0.053185],[0.755412,-0.059842],[0.756794,-0.06317]]},{"kind":"skyline","points":[[0.756794,-0.046529],[0.757255,-0.039872],[0.76094,-0.039872],[0.76094,-0.046529]]},{"kind":"skyline","points":[[0.757255,-0.346069],[0.760018,-0.346069],[0.76094,-0.339413],[0.766006,-0.339413],[0.766467,-0.342741],[0.770613,-0.339413],[0.770613,-0.346069]]},{"kind":"skyline","points":[[0.757715,-0.246222],[0.757715,-0.136391],[0.758637,-0.136391],[0.758637,-0.166345]]},{"kind":"skyline","points":[[0.757715,-0.246222],[0.756333,-0.246222],[0.756333,-0.143047],[0.754952,-0.143047],[0.754952,-0.136391],[0.757715,-0.136391]]},{"kind":"skyline","points":[[0.758637,-0.136391],[0.758637,-0.079811],[0.758176,-0.076483],[0.756794,-0.076483],[0.756794,-0.106437],[0.755412,-0.109765]]},{"kind":"skyline","points":[[0.758637,-0.079811],[0.760479,-0.073154],[0.760479,-0.049857],[0.76094,-0.046529],[0.763243,-0.053185]]},{"kind":"skyline","points":[[0.760018,-0.246222],[0.760018,-0.199627],[0.76094,-0.199627],[0.76094,-0.246222]]},{"kind":"skyline","points":[[0.76094,-0.149704],[0.76094,-0.136391],[0.760018,-0.136391],[0.760018,-0.126406],[0.763243,-0.126406],[0.763703,-0.123078],[0.763703,-0.083139],[0.764625,-0.079811],[0.766467,-0.093124],[0.76831,-0.093124]]},{"kind":"skyline","points":[[0.761861,-0.249551],[0.761861,-0.259535],[0.76094,-0.262864],[0.758176,-0.259535],[0.758176,-0.246222],[0.76094,-0.246222],[0.76094,-0.249551],[0.764164,-0.246222],[0.764164,-0.15636],[0.766006,-0.153032],[0.766467,-0.15636],[0.766467,-0.179658],[0.767388,-0.186314],[0.767849,-0.199627],[0.764164,-0.199627]]},{"kind":"skyline","points":[[0.762322,-0.249551],[0.762322,-0.166345],[0.758637,-0.166345],[0.758637,-0.246222]]},{"kind":"skyline","points":[[0.764164,-0.38268],[0.762782,-0.376023],[0.762322,-0.362711],[0.765085,-0.359382],[0.765085,-0.356054],[0.766467,-0.356054],[0.767388,-0.362711],[0.769231,-0.349398],[0.772455,-0.342741],[0.772916,-0.346069],[0.779364,-0.346069],[0.780286,-0.352726],[0.781207,-0.352726],[0.781207,-0.356054],[0.785352,-0.356054],[0.786274,-0.359382]]},{"kind":"skyline","points":[[0.764164,-0.319444],[0.760479,-0.322772],[0.759097,-0.312787],[0.755873,-0.312787],[0.756333,-0.302802],[0.760479,-0.296146]]},{"kind":"skyline","points":[[0.765085,-0.153032],[0.765085,-0.136391],[0.767849,-0.136391],[0.76831,-0.133063],[0.76831,-0.093124],[0.770613,-0.093124],[0.771994,-0.083139],[0.774758,-0.083139],[0.774758,-0.116421],[0.777982,-0.113093]]},{"kind":"skyline","points":[[0.767388,-0.093124],[0.767849,-0.06317],[0.766467,-0.053185],[0.765546,-0.053185],[0.765546,-0.059842],[0.764625,-0.066498],[0.763703,-0.066498],[0.763243,-0.06317],[0.763243,-0.053185],[0.763703,-0.053185],[0.763243,-0.036544],[0.771073,-0.033216],[0.771073,-0.053185],[0.770152,-0.06317],[0.771994,-0.083139]]},{"kind":"skyline","points":[[0.769231,-0.192971],[0.769231,-0.149704],[0.771994,-0.149704],[0.771073,-0.192971]]},{"kind":"skyline","points":[[0.770613,-0.149704],[0.770613,-0.093124]]},{"kind":"skyline","points":[[0.771073,-0.053185],[0.776601,-0.049857]]},{"kind":"skyline","points":[[0.771994,-0.153032],[0.772916,-0.153032],[0.772916,-0.146376],[0.773376,-0.149704],[0.775679,-0.146376],[0.77614,-0.116421]]},{"kind":"skyline","points":[[0.774298,-0.369367],[0.777522,-0.359382],[0.778443,-0.352726],[0.778443,-0.346069]]},{"kind":"skyline","points":[[0.774298,-0.339413],[0.774298,-0.332756],[0.777061,-0.329428],[0.776601,-0.316115],[0.777982,-0.306131]]},{"kind":"skyline","points":[[0.774298,-0.332756],[0.771994,-0.3261],[0.771994,-0.319444],[0.771073,-0.312787],[0.76877,-0.312787],[0.76831,-0.322772],[0.769231,-0.3261]]},{"kind":"skyline","points":[[0.774298,-0.083139],[0.775679,-0.06317],[0.776601,-0.059842],[0.777522,-0.06317],[0.777982,-0.079811]]},{"kind":"skyline","points":[[0.777522,-0.113093],[0.777522,-0.103109],[0.782128,-0.103109],[0.782589,-0.09978],[0.78351,-0.09978],[0.783971,-0.109765],[0.784892,-0.113093]]},{"kind":"skyline","points":[[0.777522,-0.0432],[0.777522,-0.039872],[0.770152,-0.039872],[0.770152,-0.033216]]},{"kind":"skyline","points":[[0.777982,-0.279505],[0.777522,-0.266192],[0.77614,-0.262864],[0.77614,-0.259535],[0.774758,-0.259535],[0.772455,-0.26952],[0.771073,-0.256207]]},{"kind":"skyline","points":[[0.777982,-0.216268],[0.777061,-0.206284],[0.77614,-0.206284],[0.775219,-0.199627],[0.771534,-0.199627],[0.770613,-0.206284]]},{"kind":"skyline","points":[[0.778443,-0.163017],[0.782128,-0.163017],[0.782589,-0.159688],[0.783049,-0.133063],[0.779825,-0.133063],[0.779825,-0.163017]]},{"kind":"skyline","points":[[0.778443,-0.163017],[0.777982,-0.153032],[0.777982,-0.113093],[0.779364,-0.116421],[0.779825,-0.133063]]},{"kind":"skyline","points":[[0.778904,-0.222925],[0.780746,-0.222925],[0.780746,-0.216268],[0.777982,-0.216268],[0.777522,-0.219597]]},{"kind":"skyline","points":[[0.778904,-0.113093],[0.778904,-0.086467],[0.779364,-0.086467],[0.779364,-0.079811],[0.777982,-0.079811],[0.776601,-0.089796],[0.777061,-0.103109],[0.777522,-0.103109]]},{"kind":"skyline","points":[[0.780286,-0.279505],[0.783049,-0.272848],[0.78351,-0.282833],[0.784892,-0.282833],[0.784431,-0.276177],[0.78351,-0.276177]]},{"kind":"skyline","points":[[0.782128,-0.349398],[0.783049,-0.346069],[0.783049,-0.339413],[0.782128,-0.332756],[0.777982,-0.332756],[0.777982,-0.3261],[0.778443,-0.322772],[0.783049,-0.322772]]},{"kind":"skyline","points":[[0.782128,-0.21294],[0.782128,-0.189643],[0.786734,-0.189643],[0.788116,-0.186314],[0.788116,-0.182986],[0.790419,-0.17633],[0.790419,-0.166345],[0.795025,-0.169673],[0.795025,-0.189643],[0.796407,-0.199627],[0.797789,-0.199627],[0.797789,-0.173001],[0.799632,-0.17633],[0.801013,-0.166345],[0.800553,-0.153032],[0.800553,-0.076483],[0.799171,-0.076483],[0.79825,-0.083139],[0.79825,-0.173001]]},{"kind":"skyline","points":[[0.782589,-0.076483],[0.782128,-0.039872],[0.780286,-0.039872],[0.780286,-0.049857],[0.782589,-0.053185]]},{"kind":"skyline","points":[[0.782589,-0.049857],[0.783049,-0.049857],[0.783049,-0.0432],[0.784892,-0.046529],[0.784892,-0.039872],[0.783971,-0.039872],[0.783971,-0.0432]]},{"kind":"skyline","points":[[0.78351,-0.09978],[0.783971,-0.076483],[0.782589,-0.076483],[0.782589,-0.086467],[0.781207,-0.093124],[0.778904,-0.093124]]},{"kind":"skyline","points":[[0.783971,-0.356054],[0.783971,-0.342741],[0.785352,-0.339413],[0.785352,-0.322772],[0.79134,-0.322772],[0.79134,-0.339413]]},{"kind":"skyline","points":[[0.783971,-0.222925],[0.789037,-0.226253],[0.790419,-0.23291],[0.792722,-0.23291],[0.79871,-0.206284],[0.800553,-0.206284],[0.800553,-0.199627],[0.802395,-0.199627],[0.802395,-0.209612],[0.803777,-0.219597],[0.807001,-0.219597],[0.807923,-0.21294],[0.807923,-0.186314],[0.806541,-0.186314],[0.806541,-0.182986],[0.805159,-0.186314],[0.805159,-0.219597]]},{"kind":"skyline","points":[[0.783971,-0.222925],[0.78351,-0.216268],[0.781667,-0.21294],[0.781667,-0.222925],[0.783049,-0.226253],[0.783971,-0.222925]]},{"kind":"skyline","points":[[0.784892,-0.279505],[0.79088,-0.282833],[0.791801,-0.292818],[0.793183,-0.292818],[0.794565,-0.302802],[0.795025,-0.299474],[0.79871,-0.299474],[0.801013,-0.286161],[0.801935,-0.286161],[0.802395,-0.279505]]},{"kind":"skyline","points":[[0.786274,-0.153032],[0.784892,-0.149704],[0.785352,-0.079811],[0.786734,-0.079811],[0.786734,-0.103109],[0.787195,-0.109765]]},{"kind":"skyline","points":[[0.786734,-0.079811],[0.788116,-0.066498],[0.788116,-0.056513],[0.786274,-0.049857],[0.786274,-0.039872],[0.789959,-0.039872],[0.789959,-0.059842],[0.79088,-0.06317],[0.79088,-0.073154],[0.792262,-0.079811]]},{"kind":"skyline","points":[[0.790419,-0.166345],[0.788116,-0.166345],[0.787655,-0.163017],[0.788116,-0.149704],[0.787655,-0.146376],[0.787655,-0.109765],[0.786734,-0.109765],[0.786274,-0.113093],[0.786274,-0.15636],[0.787655,-0.15636]]},{"kind":"skyline","points":[[0.79134,-0.369367],[0.79088,-0.362711],[0.79134,-0.359382],[0.794104,-0.359382],[0.794104,-0.349398],[0.788577,-0.352726],[0.787655,-0.342741],[0.789498,-0.342741],[0.789959,-0.339413],[0.796868,-0.339413],[0.797328,-0.342741],[0.797789,-0.339413],[0.800553,-0.339413]]},{"kind":"skyline","points":[[0.792262,-0.166345],[0.792262,-0.079811],[0.793643,-0.083139],[0.793643,-0.11975],[0.794104,-0.123078],[0.793643,-0.133063],[0.793643,-0.166345]]},{"kind":"skyline","points":[[0.793643,-0.049857],[0.793183,-0.049857],[0.793183,-0.036544],[0.796407,-0.039872],[0.796407,-0.033216],[0.795486,-0.033216],[0.795486,-0.036544]]},{"kind":"skyline","points":[[0.795025,-0.169673],[0.795025,-0.079811],[0.793643,-0.069826],[0.793643,-0.049857],[0.794565,-0.049857],[0.794565,-0.026559],[0.793183,-0.023231],[0.784892,-0.023231],[0.784431,-0.013246],[0.790419,-0.013246],[0.79088,-0.009918],[0.792722,-0.013246],[0.795025,-0.013246],[0.795486,-0.009918],[0.820359,-0.009918],[0.82082,-0.00659],[0.846154,-0.009918],[0.846154,-0.033216],[0.847075,-0.033216],[0.847536,-0.039872],[0.85076,-0.039872],[0.851221,-0.029888],[0.856287,-0.029888],[0.856748,-0.033216],[0.856748,-0.053185],[0.857209,-0.059842],[0.85813,-0.059842]]},{"kind":"skyline","points":[[0.795486,-0.272848],[0.795947,-0.262864],[0.797328,-0.252879],[0.79871,-0.256207],[0.79871,-0.249551],[0.797789,-0.249551],[0.797789,-0.252879]]},{"kind":"skyline","points":[[0.797328,-0.17633],[0.796868,-0.163017],[0.796868,-0.083139],[0.79825,-0.083139]]},{"kind":"skyline","points":[[0.797789,-0.352726],[0.797328,-0.359382],[0.796407,-0.356054],[0.796407,-0.349398],[0.799171,-0.352726]]},{"kind":"skyline","points":[[0.801474,-0.066498],[0.801474,-0.046529],[0.802856,-0.036544],[0.802395,-0.033216],[0.800092,-0.033216],[0.800553,-0.053185],[0.801474,-0.053185]]},{"kind":"skyline","points":[[0.803316,-0.356054],[0.803316,-0.349398],[0.804238,-0.349398],[0.80562,-0.339413],[0.805159,-0.322772],[0.80608,-0.322772]]},{"kind":"skyline","points":[[0.803777,-0.146376],[0.807923,-0.146376],[0.808844,-0.143047],[0.808383,-0.053185],[0.807001,-0.046529],[0.807001,-0.039872],[0.808383,-0.039872],[0.808383,-0.029888],[0.809304,-0.029888],[0.809304,-0.036544],[0.808383,-0.036544]]},{"kind":"skyline","points":[[0.803777,-0.093124],[0.802856,-0.083139],[0.803316,-0.069826],[0.804698,-0.06317],[0.805159,-0.0432],[0.80608,-0.039872],[0.80608,-0.046529],[0.805159,-0.046529]]},{"kind":"skyline","points":[[0.805159,-0.0432],[0.804238,-0.0432],[0.803777,-0.036544],[0.804238,-0.033216],[0.80608,-0.033216],[0.80608,-0.039872]]},{"kind":"skyline","points":[[0.80562,-0.182986],[0.80562,-0.17633],[0.804698,-0.169673],[0.804698,-0.159688],[0.803316,-0.143047],[0.803316,-0.133063],[0.805159,-0.129734],[0.80562,-0.093124],[0.803777,-0.093124],[0.803316,-0.116421],[0.801935,-0.11975],[0.801935,-0.066498],[0.800553,-0.066498],[0.800092,-0.076483]]},{"kind":"skyline","points":[[0.808844,-0.312787],[0.807923,-0.312787],[0.80608,-0.299474],[0.804698,-0.299474],[0.804698,-0.289489],[0.80608,-0.282833],[0.80608,-0.272848],[0.804698,-0.272848],[0.804238,-0.266192],[0.801474,-0.262864]]},{"kind":"skyline","points":[[0.810226,-0.379352],[0.807462,-0.379352],[0.807001,-0.372695],[0.804698,-0.376023],[0.803777,-0.369367],[0.803777,-0.366039],[0.80562,-0.366039],[0.80562,-0.362711],[0.807462,-0.362711],[0.811608,-0.352726],[0.811608,-0.346069],[0.809765,-0.346069]]},{"kind":"skyline","points":[[0.810686,-0.186314],[0.810686,-0.179658],[0.811608,-0.173001],[0.81345,-0.143047],[0.813911,-0.096452],[0.816214,-0.093124],[0.816214,-0.163017],[0.814832,-0.159688],[0.81345,-0.143047]]},{"kind":"skyline","points":[[0.811147,-0.192971],[0.81345,-0.192971],[0.813911,-0.199627],[0.815753,-0.202955],[0.818056,-0.196299],[0.817135,-0.179658],[0.818517,-0.17633],[0.818977,-0.163017],[0.821281,-0.163017],[0.821281,-0.083139],[0.823584,-0.073154],[0.824044,-0.073154],[0.824044,-0.169673],[0.823123,-0.169673],[0.823123,-0.163017],[0.822662,-0.163017],[0.822662,-0.079811]]},{"kind":"skyline","points":[[0.811608,-0.349398],[0.813911,-0.346069],[0.813911,-0.342741],[0.814832,-0.342741],[0.814832,-0.336085],[0.815753,-0.336085]]},{"kind":"skyline","points":[[0.812068,-0.405978],[0.814832,-0.405978],[0.815292,-0.402649],[0.817135,-0.402649],[0.817135,-0.399321],[0.827269,-0.402649],[0.830953,-0.395993],[0.830953,-0.392665],[0.833257,-0.392665],[0.835099,-0.38268],[0.839245,-0.379352],[0.841087,-0.372695],[0.861815,-0.369367],[0.863657,-0.376023],[0.870567,-0.372695],[0.87287,-0.379352],[0.877936,-0.376023],[0.88024,-0.38268],[0.882082,-0.376023],[0.883924,-0.376023],[0.884385,-0.379352],[0.887609,-0.376023],[0.88807,-0.379352],[0.892676,-0.379352],[0.893137,-0.38268],[0.904652,-0.376023],[0.905113,-0.379352],[0.911101,-0.38268],[0.91801,-0.369367],[0.922156,-0.369367],[0.922616,-0.372695],[0.928604,-0.369367],[0.928604,-0.372695],[0.929986,-0.372695],[0.930907,-0.366039],[0.933211,-0.366039],[0.933671,-0.362711],[0.944265,-0.366039],[0.944726,-0.369367],[0.94749,-0.366039],[0.94795,-0.369367],[0.951175,-0.369367],[0.951635,-0.372695],[0.952556,-0.372695],[0.953017,-0.366039],[0.956702,-0.366039],[0.957163,-0.369367],[0.961308,-0.372695],[0.961769,-0.366039],[0.963611,-0.366039],[0.964072,-0.362711],[0.975127,-0.359382],[0.975587,-0.356054],[0.978351,-0.356054],[0.978351,-0.376023],[0.980193,-0.379352],[0.981115,-0.392665],[0.987103,-0.392665],[0.987563,-0.379352],[0.990788,-0.379352],[0.991709,-0.376023],[0.991709,-0.153032],[0.99217,-0.149704]]},{"kind":"skyline","points":[[0.81345,-0.126406],[0.812068,-0.126406],[0.811147,-0.116421],[0.811147,-0.103109],[0.811608,-0.09978],[0.811608,-0.0432],[0.812529,-0.036544],[0.816214,-0.036544],[0.816674,-0.049857],[0.818977,-0.049857],[0.82082,-0.036544],[0.830953,-0.033216],[0.830493,-0.0432],[0.82865,-0.0432],[0.82819,-0.046529],[0.82865,-0.069826],[0.827729,-0.079811]]},{"kind":"skyline","points":[[0.817135,-0.319444],[0.808844,-0.319444],[0.809765,-0.296146],[0.812068,-0.302802]]},{"kind":"skyline","points":[[0.817596,-0.159688],[0.817596,-0.096452],[0.818056,-0.093124],[0.817596,-0.079811],[0.816214,-0.079811],[0.816214,-0.093124]]},{"kind":"skyline","points":[[0.818056,-0.322772],[0.817135,-0.319444],[0.816674,-0.309459],[0.818517,-0.296146],[0.818056,-0.286161],[0.816674,-0.282833],[0.816214,-0.286161],[0.812529,-0.286161],[0.812068,-0.282833],[0.808383,-0.279505],[0.808383,-0.272848],[0.810686,-0.259535],[0.811608,-0.23291],[0.812989,-0.23291],[0.812989,-0.222925],[0.814371,-0.222925],[0.814832,-0.23291],[0.816674,-0.239566],[0.819899,-0.229581],[0.824505,-0.23291],[0.824505,-0.236238],[0.827729,-0.236238]]},{"kind":"skyline","points":[[0.818517,-0.289489],[0.821281,-0.289489],[0.821741,-0.279505],[0.82082,-0.272848]]},{"kind":"skyline","points":[[0.818977,-0.159688],[0.818977,-0.079811],[0.819899,-0.059842],[0.818056,-0.059842],[0.817135,-0.066498],[0.816214,-0.066498],[0.816214,-0.079811]]},{"kind":"skyline","points":[[0.82082,-0.349398],[0.82082,-0.352726],[0.822202,-0.352726],[0.822202,-0.346069],[0.819899,-0.349398],[0.819438,-0.342741],[0.82082,-0.339413],[0.821281,-0.346069]]},{"kind":"skyline","points":[[0.822202,-0.3261],[0.823123,-0.322772],[0.823123,-0.316115],[0.824505,-0.316115],[0.825887,-0.306131],[0.825887,-0.299474],[0.82082,-0.299474],[0.82082,-0.316115],[0.823123,-0.316115]]},{"kind":"skyline","points":[[0.822202,-0.229581],[0.822662,-0.222925],[0.824044,-0.219597],[0.824044,-0.209612],[0.823123,-0.209612],[0.821741,-0.199627],[0.821741,-0.17633],[0.824044,-0.17633],[0.824965,-0.182986],[0.826808,-0.179658],[0.826808,-0.079811],[0.827729,-0.079811],[0.827729,-0.09978],[0.82819,-0.103109],[0.827729,-0.113093],[0.82819,-0.199627],[0.825887,-0.21294],[0.824044,-0.21294]]},{"kind":"skyline","points":[[0.823584,-0.073154],[0.824965,-0.059842],[0.824965,-0.046529],[0.824505,-0.0432],[0.823123,-0.0432],[0.822662,-0.06317],[0.823584,-0.069826]]},{"kind":"skyline","points":[[0.824505,-0.379352],[0.824965,-0.372695],[0.827729,-0.372695],[0.82819,-0.369367],[0.829572,-0.372695],[0.830953,-0.362711],[0.838784,-0.359382],[0.839245,-0.356054],[0.843851,-0.359382],[0.844772,-0.356054],[0.844772,-0.349398],[0.845693,-0.356054]]},{"kind":"skyline","points":[[0.824965,-0.352726],[0.826347,-0.352726],[0.827269,-0.346069],[0.827269,-0.339413],[0.832335,-0.339413],[0.832796,-0.342741],[0.832335,-0.349398],[0.830032,-0.349398]]},{"kind":"skyline","points":[[0.82819,-0.186314],[0.830493,-0.186314],[0.832335,-0.192971],[0.832796,-0.186314],[0.83556,-0.186314],[0.837402,-0.17633],[0.838323,-0.17633]]},{"kind":"skyline","points":[[0.82865,-0.256207],[0.829111,-0.246222],[0.832796,-0.249551],[0.834178,-0.252879],[0.834178,-0.256207]]},{"kind":"skyline","points":[[0.829111,-0.229581],[0.829572,-0.222925],[0.832796,-0.222925],[0.832796,-0.229581],[0.833717,-0.229581]]},{"kind":"skyline","points":[[0.830032,-0.186314],[0.830493,-0.179658],[0.830032,-0.169673],[0.830493,-0.139719],[0.831414,-0.139719],[0.832335,-0.15636],[0.833717,-0.15636],[0.833257,-0.186314]]},{"kind":"skyline","points":[[0.830032,-0.139719],[0.830493,-0.123078],[0.82819,-0.109765]]},{"kind":"skyline","points":[[0.833257,-0.15636],[0.832796,-0.093124],[0.830032,-0.093124],[0.829572,-0.09978],[0.82819,-0.103109]]},{"kind":"skyline","points":[[0.833717,-0.159688],[0.837863,-0.159688],[0.838784,-0.153032],[0.838784,-0.146376],[0.839705,-0.143047],[0.841087,-0.143047],[0.841087,-0.149704],[0.842469,-0.149704],[0.84293,-0.15636],[0.844311,-0.15636]]},{"kind":"skyline","points":[[0.833717,-0.0432],[0.833257,-0.0432],[0.833257,-0.033216],[0.83602,-0.033216],[0.836481,-0.029888],[0.837402,-0.033216],[0.837402,-0.039872]]},{"kind":"skyline","points":[[0.834638,-0.216268],[0.83556,-0.216268],[0.836942,-0.226253],[0.838323,-0.229581],[0.839705,-0.222925],[0.840166,-0.209612],[0.842469,-0.206284],[0.842008,-0.192971],[0.840166,-0.196299],[0.838784,-0.192971],[0.838323,-0.182986],[0.838784,-0.173001],[0.842008,-0.17633],[0.841548,-0.192971]]},{"kind":"skyline","points":[[0.835099,-0.312787],[0.839705,-0.312787],[0.84339,-0.306131]]},{"kind":"skyline","points":[[0.835099,-0.153032],[0.835099,-0.113093],[0.832796,-0.106437]]},{"kind":"skyline","points":[[0.835099,-0.116421],[0.839705,-0.103109]]},{"kind":"skyline","points":[[0.835099,-0.076483],[0.834638,-0.083139],[0.832796,-0.083139],[0.830032,-0.06317],[0.829572,-0.0432]]},{"kind":"skyline","points":[[0.835099,-0.076483],[0.83602,-0.076483],[0.83602,-0.06317],[0.835099,-0.059842],[0.835099,-0.0432],[0.836942,-0.0432],[0.837402,-0.039872],[0.839245,-0.0432],[0.840166,-0.033216],[0.842008,-0.033216],[0.84339,-0.036544],[0.84339,-0.039872],[0.844772,-0.039872],[0.844772,-0.033216],[0.846154,-0.033216]]},{"kind":"skyline","points":[[0.83602,-0.329428],[0.836481,-0.329428],[0.836481,-0.336085],[0.83556,-0.336085],[0.83602,-0.322772],[0.839705,-0.322772]]},{"kind":"skyline","points":[[0.83602,-0.322772],[0.831414,-0.322772],[0.830953,-0.319444],[0.830953,-0.299474],[0.825887,-0.302802]]},{"kind":"skyline","points":[[0.839705,-0.143047],[0.839705,-0.073154],[0.840626,-0.059842],[0.847996,-0.06317],[0.848918,-0.073154],[0.849839,-0.073154],[0.85076,-0.06317],[0.85076,-0.053185],[0.849839,-0.039872]]},{"kind":"skyline","points":[[0.840166,-0.336085],[0.839705,-0.322772],[0.842469,-0.316115],[0.84339,-0.316115],[0.844311,-0.322772],[0.845233,-0.322772],[0.845233,-0.3261],[0.847075,-0.3261]]},{"kind":"skyline","points":[[0.840626,-0.256207],[0.842469,-0.262864],[0.845693,-0.262864],[0.847536,-0.252879],[0.852602,-0.249551]]},{"kind":"skyline","points":[[0.841087,-0.349398],[0.839705,-0.342741],[0.840166,-0.336085],[0.845693,-0.339413],[0.845233,-0.349398]]},{"kind":"skyline","points":[[0.842469,-0.149704],[0.84293,-0.109765],[0.847536,-0.109765]]},{"kind":"skyline","points":[[0.84339,-0.289489],[0.837863,-0.289489],[0.837402,-0.282833],[0.83556,-0.282833]]},{"kind":"skyline","points":[[0.845233,-0.272848],[0.842008,-0.272848],[0.842008,-0.276177],[0.840626,-0.279505],[0.839705,-0.276177],[0.839245,-0.266192],[0.833717,-0.262864],[0.834178,-0.256207],[0.838323,-0.256207]]},{"kind":"skyline","points":[[0.846614,-0.186314],[0.846614,-0.189643],[0.845233,-0.189643],[0.844311,-0.182986],[0.844311,-0.15636],[0.845233,-0.146376],[0.846614,-0.153032],[0.846614,-0.186314],[0.847536,-0.186314]]},{"kind":"skyline","points":[[0.848918,-0.322772],[0.848918,-0.312787],[0.847075,-0.316115],[0.844772,-0.312787],[0.844311,-0.319444]]},{"kind":"skyline","points":[[0.850299,-0.083139],[0.851681,-0.083139],[0.853063,-0.073154],[0.853524,-0.046529],[0.856748,-0.049857]]},{"kind":"skyline","points":[[0.851681,-0.199627],[0.848457,-0.199627],[0.847536,-0.192971],[0.847536,-0.089796],[0.847996,-0.083139],[0.849378,-0.083139],[0.849378,-0.086467],[0.85076,-0.089796],[0.85076,-0.113093],[0.852602,-0.113093],[0.852602,-0.126406],[0.851221,-0.126406],[0.851221,-0.136391],[0.852602,-0.133063],[0.852602,-0.143047]]},{"kind":"skyline","points":[[0.852142,-0.346069],[0.849378,-0.349398],[0.847996,-0.342741],[0.845693,-0.342741]]},{"kind":"skyline","points":[[0.853063,-0.289489],[0.851221,-0.292818],[0.849839,-0.279505],[0.848918,-0.279505],[0.847996,-0.282833],[0.847536,-0.292818],[0.846154,-0.292818],[0.846154,-0.289489],[0.844772,-0.289489],[0.844772,-0.282833]]},{"kind":"skyline","points":[[0.853524,-0.219597],[0.852602,-0.219597],[0.852602,-0.179658],[0.851681,-0.179658],[0.851681,-0.21294],[0.853524,-0.21294]]},{"kind":"skyline","points":[[0.854445,-0.302802],[0.849378,-0.302802],[0.848918,-0.299474]]},{"kind":"skyline","points":[[0.854906,-0.23291],[0.854906,-0.242894],[0.856748,-0.242894],[0.857209,-0.23291],[0.858591,-0.229581],[0.858591,-0.222925],[0.860433,-0.222925],[0.860894,-0.216268],[0.860894,-0.06317],[0.863197,-0.059842],[0.863197,-0.06317],[0.864579,-0.066498],[0.866421,-0.066498],[0.867803,-0.053185],[0.868263,-0.056513],[0.870567,-0.056513],[0.870567,-0.06317],[0.874251,-0.06317]]},{"kind":"skyline","points":[[0.854906,-0.23291],[0.853984,-0.23291],[0.853524,-0.226253],[0.853524,-0.106437],[0.853984,-0.103109],[0.853984,-0.086467]]},{"kind":"skyline","points":[[0.855366,-0.332756],[0.856287,-0.306131],[0.856748,-0.302802],[0.858591,-0.302802]]},{"kind":"skyline","points":[[0.855366,-0.322772],[0.853984,-0.322772],[0.853984,-0.319444],[0.850299,-0.322772],[0.850299,-0.312787],[0.853063,-0.312787],[0.853063,-0.319444]]},{"kind":"skyline","points":[[0.855366,-0.219597],[0.855366,-0.169673],[0.854906,-0.166345],[0.855366,-0.076483],[0.856748,-0.076483],[0.856748,-0.089796],[0.857209,-0.093124],[0.856748,-0.17633]]},{"kind":"skyline","points":[[0.857209,-0.292818],[0.853984,-0.296146],[0.853063,-0.289489],[0.853063,-0.279505],[0.856287,-0.279505],[0.857209,-0.289489]]},{"kind":"skyline","points":[[0.858591,-0.329428],[0.859972,-0.329428],[0.859972,-0.322772],[0.858591,-0.322772],[0.85813,-0.312787],[0.856287,-0.312787]]},{"kind":"skyline","points":[[0.858591,-0.173001],[0.858591,-0.066498],[0.85813,-0.066498],[0.85813,-0.059842],[0.858591,-0.059842],[0.858591,-0.053185],[0.859972,-0.053185],[0.859972,-0.066498],[0.858591,-0.069826]]},{"kind":"skyline","points":[[0.859051,-0.222925],[0.859051,-0.173001],[0.856748,-0.17633],[0.856748,-0.219597]]},{"kind":"skyline","points":[[0.859051,-0.053185],[0.859051,-0.029888],[0.860894,-0.029888],[0.861815,-0.036544],[0.862736,-0.036544]]},{"kind":"skyline","points":[[0.859512,-0.302802],[0.860433,-0.299474],[0.859972,-0.292818],[0.857209,-0.289489],[0.857669,-0.296146],[0.858591,-0.296146],[0.858591,-0.292818]]},{"kind":"skyline","points":[[0.859972,-0.3261],[0.863657,-0.329428],[0.865039,-0.322772],[0.865039,-0.312787],[0.862736,-0.312787],[0.862275,-0.316115],[0.859972,-0.312787]]},{"kind":"skyline","points":[[0.863657,-0.103109],[0.871027,-0.103109]]},{"kind":"skyline","points":[[0.864118,-0.169673],[0.871027,-0.169673],[0.871027,-0.163017],[0.871948,-0.163017]]},{"kind":"skyline","points":[[0.864118,-0.163017],[0.866421,-0.163017],[0.866882,-0.159688],[0.870106,-0.159688],[0.871027,-0.163017]]},{"kind":"skyline","points":[[0.864118,-0.136391],[0.864118,-0.129734],[0.884385,-0.129734],[0.884385,-0.136391]]},{"kind":"skyline","points":[[0.864118,-0.129734],[0.863657,-0.129734],[0.863657,-0.06317]]},{"kind":"skyline","points":[[0.864118,-0.06317],[0.864118,-0.053185],[0.862736,-0.046529],[0.862736,-0.029888],[0.866421,-0.029888],[0.866882,-0.026559],[0.882082,-0.026559],[0.882543,-0.023231],[0.884385,-0.023231],[0.884846,-0.026559],[0.895901,-0.026559],[0.897282,-0.023231],[0.896822,-0.033216],[0.894979,-0.036544],[0.894979,-0.0432],[0.895901,-0.049857],[0.896822,-0.049857],[0.899125,-0.039872],[0.899125,-0.06317]]},{"kind":"skyline","points":[[0.865039,-0.316115],[0.86596,-0.316115],[0.866882,-0.322772],[0.867342,-0.312787],[0.869645,-0.312787]]},{"kind":"skyline","points":[[0.86596,-0.21294],[0.867803,-0.21294],[0.868724,-0.206284],[0.87287,-0.206284],[0.873791,-0.21294],[0.876094,-0.21294],[0.876555,-0.209612],[0.876555,-0.192971],[0.871488,-0.192971],[0.870567,-0.186314],[0.870567,-0.179658],[0.883924,-0.179658],[0.885306,-0.189643],[0.886688,-0.186314],[0.889452,-0.189643],[0.889912,-0.17633],[0.888991,-0.169673],[0.888531,-0.149704],[0.888991,-0.146376],[0.890834,-0.149704],[0.892216,-0.143047],[0.893137,-0.143047],[0.893137,-0.182986],[0.894519,-0.192971],[0.896822,-0.189643],[0.897282,-0.186314],[0.897282,-0.126406],[0.899125,-0.126406],[0.899585,-0.123078],[0.900967,-0.123078],[0.900967,-0.136391],[0.900507,-0.139719],[0.900967,-0.169673],[0.900507,-0.179658],[0.903731,-0.179658],[0.903731,-0.21294]]},{"kind":"skyline","points":[[0.86596,-0.21294],[0.86596,-0.206284],[0.866882,-0.202955],[0.866882,-0.179658],[0.870567,-0.179658]]},{"kind":"skyline","points":[[0.86596,-0.21294],[0.864118,-0.21294],[0.864118,-0.196299],[0.865039,-0.196299],[0.865039,-0.189643]]},{"kind":"skyline","points":[[0.866882,-0.179658],[0.864118,-0.17633],[0.864118,-0.153032],[0.881621,-0.153032],[0.883003,-0.149704],[0.883003,-0.159688],[0.886228,-0.159688],[0.886228,-0.173001]]},{"kind":"skyline","points":[[0.867803,-0.242894],[0.869185,-0.242894],[0.869645,-0.249551],[0.871027,-0.249551],[0.871488,-0.242894],[0.872409,-0.242894]]},{"kind":"skyline","points":[[0.868263,-0.292818],[0.87333,-0.289489],[0.875633,-0.279505],[0.878858,-0.282833],[0.878858,-0.279505],[0.882543,-0.279505],[0.882543,-0.276177],[0.884385,-0.272848],[0.888991,-0.272848]]},{"kind":"skyline","points":[[0.868263,-0.136391],[0.868263,-0.123078],[0.871027,-0.123078],[0.871027,-0.136391]]},{"kind":"skyline","points":[[0.868263,-0.053185],[0.868724,-0.0432],[0.869645,-0.0432],[0.869645,-0.046529],[0.873791,-0.046529],[0.874251,-0.0432],[0.874712,-0.046529],[0.877015,-0.046529],[0.877476,-0.0432],[0.881621,-0.046529]]},{"kind":"skyline","points":[[0.868724,-0.169673],[0.868724,-0.093124],[0.871027,-0.096452],[0.871488,-0.113093],[0.889912,-0.113093],[0.889912,-0.109765],[0.892216,-0.109765],[0.892676,-0.113093],[0.894519,-0.113093],[0.895901,-0.126406],[0.897282,-0.126406]]},{"kind":"skyline","points":[[0.871488,-0.163017],[0.871948,-0.143047],[0.881621,-0.143047],[0.881621,-0.123078],[0.886228,-0.123078],[0.886228,-0.136391],[0.863657,-0.136391],[0.863657,-0.153032],[0.864118,-0.153032]]},{"kind":"skyline","points":[[0.871488,-0.103109],[0.871488,-0.09978],[0.872409,-0.09978],[0.872409,-0.103109],[0.886228,-0.103109]]},{"kind":"skyline","points":[[0.871948,-0.09978],[0.871948,-0.083139],[0.872409,-0.086467],[0.886228,-0.086467]]},{"kind":"skyline","points":[[0.871948,-0.066498],[0.871948,-0.053185],[0.886228,-0.053185]]},{"kind":"skyline","points":[[0.871948,-0.046529],[0.872409,-0.036544],[0.875173,-0.036544],[0.875173,-0.033216],[0.877015,-0.033216],[0.877476,-0.0432]]},{"kind":"skyline","points":[[0.872409,-0.279505],[0.869645,-0.279505],[0.869185,-0.272848],[0.867342,-0.272848],[0.866882,-0.282833],[0.863657,-0.282833],[0.862736,-0.279505],[0.862736,-0.272848],[0.863657,-0.272848]]},{"kind":"skyline","points":[[0.872409,-0.179658],[0.871948,-0.159688],[0.883003,-0.159688]]},{"kind":"skyline","points":[[0.872409,-0.169673],[0.881621,-0.169673],[0.881621,-0.159688]]},{"kind":"skyline","points":[[0.872409,-0.143047],[0.872409,-0.123078],[0.881621,-0.123078]]},{"kind":"skyline","points":[[0.872409,-0.09978],[0.872409,-0.096452],[0.881621,-0.096452]]},{"kind":"skyline","points":[[0.872409,-0.083139],[0.872409,-0.079811],[0.881621,-0.079811]]},{"kind":"skyline","points":[[0.87333,-0.319444],[0.873791,-0.312787],[0.875173,-0.316115],[0.882082,-0.316115]]},{"kind":"skyline","points":[[0.876555,-0.196299],[0.881621,-0.192971],[0.882082,-0.179658]]},{"kind":"skyline","points":[[0.878397,-0.219597],[0.881161,-0.219597],[0.884846,-0.226253],[0.885767,-0.206284],[0.886688,-0.206284]]},{"kind":"skyline","points":[[0.879318,-0.289489],[0.874712,-0.292818],[0.874251,-0.286161]]},{"kind":"skyline","points":[[0.881621,-0.069826],[0.872409,-0.069826],[0.872409,-0.06317]]},{"kind":"skyline","points":[[0.882082,-0.336085],[0.883003,-0.342741],[0.884846,-0.332756],[0.891755,-0.336085]]},{"kind":"skyline","points":[[0.882082,-0.336085],[0.882082,-0.316115],[0.883003,-0.309459],[0.883924,-0.309459],[0.883924,-0.3261]]},{"kind":"skyline","points":[[0.882082,-0.336085],[0.877936,-0.336085],[0.876555,-0.322772],[0.873791,-0.322772],[0.873791,-0.319444],[0.871027,-0.322772],[0.870106,-0.319444],[0.869645,-0.312787],[0.870106,-0.306131],[0.874251,-0.299474]]},{"kind":"skyline","points":[[0.882082,-0.139719],[0.882082,-0.069826],[0.884846,-0.069826],[0.884846,-0.059842]]},{"kind":"skyline","points":[[0.882082,-0.059842],[0.882082,-0.036544],[0.883003,-0.033216],[0.883003,-0.023231]]},{"kind":"skyline","points":[[0.882543,-0.143047],[0.882543,-0.11975],[0.883003,-0.11975],[0.883003,-0.143047]]},{"kind":"skyline","points":[[0.883003,-0.103109],[0.883003,-0.046529],[0.884846,-0.0432],[0.887609,-0.046529]]},{"kind":"skyline","points":[[0.886228,-0.159688],[0.886228,-0.143047],[0.882543,-0.143047],[0.882543,-0.149704]]},{"kind":"skyline","points":[[0.886228,-0.123078],[0.886228,-0.053185],[0.887609,-0.053185],[0.887609,-0.046529],[0.893137,-0.049857],[0.892676,-0.06317],[0.893137,-0.079811],[0.898204,-0.076483],[0.898204,-0.079811],[0.900507,-0.079811],[0.900507,-0.083139],[0.902349,-0.079811],[0.90327,-0.083139],[0.91018,-0.083139]]},{"kind":"skyline","points":[[0.887609,-0.186314],[0.887609,-0.173001],[0.885767,-0.173001],[0.885767,-0.17633],[0.883924,-0.179658]]},{"kind":"skyline","points":[[0.889452,-0.146376],[0.888991,-0.133063],[0.889452,-0.129734],[0.893137,-0.133063],[0.893597,-0.129734],[0.893597,-0.113093]]},{"kind":"skyline","points":[[0.891755,-0.266192],[0.897282,-0.262864]]},{"kind":"skyline","points":[[0.894058,-0.3261],[0.891755,-0.3261],[0.890373,-0.319444],[0.885306,-0.322772]]},{"kind":"skyline","points":[[0.89544,-0.349398],[0.892676,-0.352726],[0.891755,-0.336085],[0.895901,-0.336085],[0.896361,-0.329428],[0.900967,-0.3261],[0.900967,-0.342741],[0.901889,-0.349398],[0.90281,-0.349398],[0.903731,-0.342741],[0.903731,-0.332756]]},{"kind":"skyline","points":[[0.895901,-0.262864],[0.894979,-0.252879],[0.891294,-0.252879],[0.890834,-0.249551],[0.884846,-0.252879]]},{"kind":"skyline","points":[[0.896822,-0.076483],[0.894058,-0.053185],[0.893137,-0.053185]]},{"kind":"skyline","points":[[0.897282,-0.023231],[0.897743,-0.016575],[0.907416,-0.016575]]},{"kind":"skyline","points":[[0.898664,-0.23291],[0.902349,-0.236238],[0.90327,-0.229581],[0.90327,-0.21294],[0.908337,-0.21294]]},{"kind":"skyline","points":[[0.898664,-0.206284],[0.897282,-0.202955],[0.89544,-0.206284],[0.892216,-0.199627],[0.890834,-0.199627],[0.889912,-0.206284],[0.888531,-0.199627]]},{"kind":"skyline","points":[[0.899585,-0.23291],[0.899585,-0.216268],[0.898664,-0.21294],[0.898664,-0.163017],[0.899125,-0.159688],[0.899585,-0.133063]]},{"kind":"skyline","points":[[0.900967,-0.109765],[0.900967,-0.09978],[0.897743,-0.09978],[0.896361,-0.093124],[0.894058,-0.096452],[0.894058,-0.09978],[0.891755,-0.09978]]},{"kind":"skyline","points":[[0.902349,-0.26952],[0.897282,-0.26952],[0.897282,-0.262864],[0.90281,-0.262864],[0.90327,-0.259535],[0.908337,-0.262864],[0.91018,-0.259535],[0.91018,-0.26952],[0.911561,-0.26952]]},{"kind":"skyline","points":[[0.90327,-0.049857],[0.90327,-0.033216],[0.90281,-0.029888],[0.899585,-0.029888],[0.899585,-0.036544],[0.898204,-0.036544],[0.898204,-0.026559],[0.899585,-0.026559],[0.899585,-0.029888]]},{"kind":"skyline","points":[[0.906034,-0.21294],[0.906034,-0.09978],[0.905113,-0.09978],[0.90327,-0.109765],[0.900967,-0.109765],[0.900507,-0.123078]]},{"kind":"skyline","points":[[0.906495,-0.073154],[0.904652,-0.06317],[0.903731,-0.049857],[0.90281,-0.049857],[0.902349,-0.066498]]},{"kind":"skyline","points":[[0.907877,-0.21294],[0.907877,-0.133063],[0.91018,-0.133063],[0.91018,-0.046529],[0.907877,-0.039872],[0.906955,-0.046529],[0.906955,-0.053185]]},{"kind":"skyline","points":[[0.907877,-0.039872],[0.908337,-0.026559],[0.912022,-0.026559]]},{"kind":"skyline","points":[[0.908337,-0.026559],[0.907416,-0.023231],[0.907416,-0.016575],[0.912943,-0.016575],[0.912943,-0.019903]]},{"kind":"skyline","points":[[0.91018,-0.236238],[0.906495,-0.236238],[0.906495,-0.229581],[0.907416,-0.222925],[0.908337,-0.222925],[0.908337,-0.21294],[0.91018,-0.21294],[0.91018,-0.229581],[0.911561,-0.229581]]},{"kind":"skyline","points":[[0.91064,-0.163017],[0.91018,-0.163017],[0.91018,-0.139719],[0.907877,-0.139719]]},{"kind":"skyline","points":[[0.912483,-0.0432],[0.912022,-0.039872],[0.912022,-0.026559],[0.912943,-0.019903],[0.915246,-0.023231],[0.916628,-0.0432]]},{"kind":"skyline","points":[[0.912943,-0.286161],[0.912943,-0.296146],[0.914786,-0.296146],[0.915246,-0.286161],[0.917089,-0.279505],[0.917089,-0.272848],[0.915707,-0.26952],[0.915707,-0.206284],[0.916168,-0.202955],[0.915707,-0.179658],[0.91755,-0.179658]]},{"kind":"skyline","points":[[0.912943,-0.286161],[0.911561,-0.279505],[0.911561,-0.153032],[0.913404,-0.153032],[0.913404,-0.286161]]},{"kind":"skyline","points":[[0.913404,-0.26952],[0.914786,-0.26952],[0.914786,-0.179658],[0.915707,-0.179658]]},{"kind":"skyline","points":[[0.913404,-0.153032],[0.913404,-0.146376],[0.912943,-0.146376],[0.912943,-0.096452],[0.913865,-0.076483],[0.915246,-0.079811],[0.915246,-0.139719],[0.914325,-0.143047],[0.914325,-0.153032],[0.915707,-0.153032]]},{"kind":"skyline","points":[[0.913404,-0.069826],[0.913865,-0.066498],[0.913404,-0.046529],[0.918471,-0.0432]]},{"kind":"skyline","points":[[0.914786,-0.023231],[0.914786,-0.016575],[0.916168,-0.009918],[0.922616,-0.013246],[0.922616,-0.016575]]},{"kind":"skyline","points":[[0.915246,-0.342741],[0.915246,-0.346069],[0.913865,-0.342741],[0.913865,-0.339413],[0.908337,-0.342741],[0.907877,-0.329428],[0.905573,-0.329428],[0.905113,-0.319444],[0.90327,-0.316115]]},{"kind":"skyline","points":[[0.915246,-0.342741],[0.917089,-0.342741],[0.91801,-0.336085],[0.918471,-0.339413],[0.920313,-0.339413],[0.920774,-0.352726],[0.924459,-0.352726],[0.92538,-0.336085],[0.927222,-0.336085],[0.927222,-0.332756],[0.929065,-0.336085],[0.929526,-0.332756],[0.934132,-0.329428]]},{"kind":"skyline","points":[[0.915246,-0.342741],[0.915246,-0.329428],[0.907877,-0.332756]]},{"kind":"skyline","points":[[0.915246,-0.179658],[0.915707,-0.153032],[0.91755,-0.146376]]},{"kind":"skyline","points":[[0.917089,-0.272848],[0.918931,-0.272848],[0.919392,-0.26952],[0.919392,-0.21294],[0.919853,-0.209612],[0.920774,-0.21294],[0.926762,-0.21294],[0.927222,-0.209612],[0.927222,-0.126406],[0.927683,-0.123078],[0.927683,-0.09978],[0.926762,-0.093124],[0.926762,-0.086467],[0.932289,-0.089796],[0.932289,-0.096452],[0.93275,-0.096452],[0.931368,-0.11975],[0.931368,-0.199627],[0.932289,-0.199627],[0.932289,-0.206284],[0.931368,-0.209612],[0.929526,-0.206284],[0.929526,-0.199627],[0.931368,-0.199627]]},{"kind":"skyline","points":[[0.918931,-0.093124],[0.918931,-0.046529],[0.918471,-0.046529],[0.918471,-0.036544],[0.921695,-0.026559],[0.923538,-0.029888],[0.923538,-0.016575],[0.922616,-0.016575],[0.922156,-0.026559]]},{"kind":"skyline","points":[[0.919392,-0.129734],[0.919392,-0.093124],[0.917089,-0.096452],[0.916628,-0.086467],[0.915246,-0.083139]]},{"kind":"skyline","points":[[0.921234,-0.252879],[0.931368,-0.249551],[0.931368,-0.242894],[0.935053,-0.23291]]},{"kind":"skyline","points":[[0.921695,-0.21294],[0.921695,-0.219597],[0.923077,-0.226253],[0.925841,-0.222925],[0.926301,-0.21294]]},{"kind":"skyline","points":[[0.922616,-0.21294],[0.922616,-0.079811],[0.921695,-0.073154],[0.920774,-0.073154],[0.920313,-0.086467],[0.920313,-0.199627],[0.919392,-0.199627],[0.919392,-0.196299],[0.916168,-0.196299]]},{"kind":"skyline","points":[[0.924919,-0.21294],[0.924919,-0.079811],[0.925841,-0.076483]]},{"kind":"skyline","points":[[0.926301,-0.0432],[0.924919,-0.039872],[0.924919,-0.023231],[0.927683,-0.023231],[0.928144,-0.019903],[0.929986,-0.023231]]},{"kind":"skyline","points":[[0.928144,-0.019903],[0.928144,-0.009918],[0.935974,-0.00659]]},{"kind":"skyline","points":[[0.929065,-0.289489],[0.927683,-0.286161],[0.923998,-0.289489],[0.923998,-0.282833],[0.925841,-0.282833],[0.925841,-0.286161]]},{"kind":"skyline","points":[[0.929065,-0.079811],[0.929065,-0.046529],[0.929986,-0.0432],[0.929986,-0.023231],[0.933211,-0.023231],[0.934132,-0.029888],[0.936895,-0.033216],[0.936895,-0.039872]]},{"kind":"skyline","points":[[0.929526,-0.219597],[0.930907,-0.216268],[0.935514,-0.216268]]},{"kind":"skyline","points":[[0.929526,-0.199627],[0.928604,-0.199627],[0.928604,-0.129734],[0.929065,-0.126406],[0.928604,-0.086467]]},{"kind":"skyline","points":[[0.930447,-0.186314],[0.930447,-0.113093],[0.929986,-0.109765],[0.931368,-0.09978],[0.932289,-0.103109]]},{"kind":"skyline","points":[[0.932289,-0.202955],[0.933671,-0.199627],[0.934132,-0.179658],[0.936435,-0.173001],[0.936435,-0.15636],[0.936895,-0.153032],[0.937817,-0.153032],[0.937817,-0.17633],[0.938277,-0.17633],[0.937817,-0.196299],[0.94012,-0.189643],[0.941041,-0.192971],[0.942423,-0.189643],[0.942423,-0.129734],[0.945647,-0.129734],[0.945187,-0.11975],[0.945187,-0.069826]]},{"kind":"skyline","points":[[0.933211,-0.023231],[0.933211,-0.019903],[0.936435,-0.016575],[0.935974,-0.00659],[0.936895,-0.00659],[0.936895,-0.013246],[0.937356,-0.013246]]},{"kind":"skyline","points":[[0.934592,-0.17633],[0.934132,-0.173001],[0.934132,-0.129734],[0.934592,-0.11975],[0.935514,-0.11975],[0.935514,-0.153032],[0.936435,-0.15636]]},{"kind":"skyline","points":[[0.935514,-0.11975],[0.935974,-0.089796],[0.938277,-0.089796],[0.938277,-0.116421],[0.939659,-0.11975]]},{"kind":"skyline","points":[[0.938277,-0.089796],[0.938277,-0.046529],[0.937817,-0.039872],[0.936895,-0.039872],[0.936435,-0.046529],[0.933671,-0.046529],[0.932289,-0.036544]]},{"kind":"skyline","points":[[0.939659,-0.129734],[0.939659,-0.11975],[0.942423,-0.11975],[0.942423,-0.123078],[0.945187,-0.11975]]},{"kind":"skyline","points":[[0.94012,-0.336085],[0.94012,-0.342741],[0.939199,-0.342741],[0.938277,-0.3261],[0.935514,-0.329428],[0.934592,-0.319444],[0.93275,-0.319444]]},{"kind":"skyline","points":[[0.94012,-0.189643],[0.94012,-0.182986],[0.941041,-0.179658],[0.947029,-0.182986]]},{"kind":"skyline","points":[[0.94012,-0.182986],[0.939199,-0.179658],[0.939199,-0.129734],[0.942423,-0.129734]]},{"kind":"skyline","points":[[0.94058,-0.11975],[0.94058,-0.049857],[0.941962,-0.0432]]},{"kind":"skyline","points":[[0.941041,-0.352726],[0.943344,-0.349398],[0.943344,-0.339413],[0.945187,-0.339413],[0.945647,-0.342741],[0.953478,-0.342741],[0.956241,-0.336085],[0.956241,-0.3261]]},{"kind":"skyline","points":[[0.941041,-0.179658],[0.941041,-0.129734]]},{"kind":"skyline","points":[[0.941041,-0.033216],[0.938738,-0.029888],[0.937356,-0.019903],[0.937356,-0.009918],[0.937817,-0.00659],[0.944726,-0.00659],[0.945187,-0.013246]]},{"kind":"skyline","points":[[0.941962,-0.282833],[0.939199,-0.279505],[0.939199,-0.276177],[0.936435,-0.276177]]},{"kind":"skyline","points":[[0.942883,-0.279505],[0.942883,-0.272848],[0.936895,-0.266192]]},{"kind":"skyline","points":[[0.943344,-0.179658],[0.943344,-0.129734]]},{"kind":"skyline","points":[[0.945647,-0.289489],[0.945187,-0.296146],[0.942423,-0.296146],[0.941962,-0.282833],[0.944726,-0.279505],[0.945647,-0.289489],[0.946568,-0.289489],[0.946108,-0.276177],[0.947029,-0.276177],[0.94795,-0.292818],[0.958544,-0.289489]]},{"kind":"skyline","points":[[0.947029,-0.196299],[0.948871,-0.196299],[0.948411,-0.186314],[0.949332,-0.186314],[0.949332,-0.192971],[0.948871,-0.192971]]},{"kind":"skyline","points":[[0.950253,-0.256207],[0.950253,-0.262864],[0.951175,-0.26952],[0.95532,-0.266192],[0.95532,-0.256207],[0.956702,-0.256207],[0.957163,-0.249551],[0.957163,-0.222925],[0.961769,-0.219597],[0.962229,-0.226253],[0.965914,-0.226253],[0.966375,-0.222925],[0.966375,-0.196299],[0.965914,-0.192971],[0.966375,-0.173001],[0.965914,-0.166345],[0.964532,-0.166345],[0.964072,-0.17633],[0.966375,-0.179658]]},{"kind":"skyline","points":[[0.950253,-0.256207],[0.950253,-0.066498],[0.950714,-0.06317],[0.951635,-0.066498],[0.951635,-0.076483],[0.952556,-0.083139],[0.95486,-0.083139],[0.95486,-0.256207]]},{"kind":"skyline","points":[[0.950253,-0.256207],[0.94749,-0.256207],[0.947029,-0.252879],[0.947029,-0.06317],[0.946108,-0.059842],[0.945647,-0.069826],[0.944265,-0.069826],[0.943344,-0.06317],[0.942883,-0.049857],[0.941962,-0.0432],[0.941962,-0.029888],[0.943344,-0.023231],[0.943344,-0.016575],[0.946568,-0.013246],[0.946568,-0.033216],[0.946108,-0.036544],[0.946568,-0.053185],[0.946108,-0.059842]]},{"kind":"skyline","points":[[0.951175,-0.06317],[0.950714,-0.0432],[0.953017,-0.036544],[0.953478,-0.023231],[0.957163,-0.019903],[0.957623,-0.029888]]},{"kind":"skyline","points":[[0.952096,-0.256207],[0.952096,-0.086467],[0.952556,-0.083139]]},{"kind":"skyline","points":[[0.953017,-0.026559],[0.950253,-0.019903],[0.949332,-0.013246],[0.949332,-0.00659],[0.951175,-0.003262],[0.958544,-0.003262],[0.957163,-0.019903]]},{"kind":"skyline","points":[[0.953478,-0.256207],[0.953478,-0.083139]]},{"kind":"skyline","points":[[0.95486,-0.083139],[0.955781,-0.066498],[0.95486,-0.059842],[0.953938,-0.033216],[0.957163,-0.033216],[0.959005,-0.026559],[0.962229,-0.023231],[0.962229,-0.019903],[0.965914,-0.023231],[0.967757,-0.016575]]},{"kind":"skyline","points":[[0.957163,-0.222925],[0.956702,-0.222925],[0.956702,-0.066498],[0.958084,-0.066498],[0.958084,-0.222925]]},{"kind":"skyline","points":[[0.958544,-0.302802],[0.953938,-0.302802],[0.953938,-0.309459],[0.95486,-0.316115],[0.950714,-0.3261],[0.950253,-0.322772],[0.946108,-0.322772],[0.946108,-0.319444],[0.939199,-0.319444],[0.938738,-0.316115],[0.938738,-0.296146],[0.936895,-0.292818]]},{"kind":"skyline","points":[[0.958544,-0.00659],[0.964532,0.000067],[0.964993,0.003395],[0.966375,0.003395],[0.966836,-0.00659],[0.967757,-0.00659]]},{"kind":"skyline","points":[[0.960848,-0.289489],[0.960848,-0.282833],[0.963151,-0.262864],[0.964532,-0.262864],[0.964532,-0.259535],[0.97006,-0.262864],[0.97052,-0.259535]]},{"kind":"skyline","points":[[0.960848,-0.219597],[0.960848,-0.209612],[0.961769,-0.196299],[0.961769,-0.182986],[0.961308,-0.182986],[0.961308,-0.069826],[0.961769,-0.066498],[0.963611,-0.069826],[0.96269,-0.079811],[0.961308,-0.079811]]},{"kind":"skyline","points":[[0.964532,-0.126406],[0.964072,-0.11975],[0.964072,-0.073154],[0.965454,-0.073154],[0.966836,-0.066498],[0.97006,-0.066498],[0.971442,-0.079811]]},{"kind":"skyline","points":[[0.965454,-0.166345],[0.965454,-0.159688],[0.964072,-0.149704],[0.964072,-0.129734],[0.964532,-0.126406],[0.965454,-0.126406],[0.966836,-0.136391],[0.967296,-0.133063],[0.969139,-0.133063],[0.969139,-0.166345]]},{"kind":"skyline","points":[[0.965914,-0.336085],[0.965914,-0.319444],[0.971902,-0.319444],[0.972363,-0.316115],[0.97743,-0.319444]]},{"kind":"skyline","points":[[0.965914,-0.336085],[0.964993,-0.339413],[0.963151,-0.336085],[0.959926,-0.339413],[0.959466,-0.336085],[0.959926,-0.3261],[0.963151,-0.319444],[0.965914,-0.319444]]},{"kind":"skyline","points":[[0.967296,-0.00659],[0.967757,0.003395],[0.968678,0.006723],[0.970981,0.003395],[0.970981,-0.003262]]},{"kind":"skyline","points":[[0.968217,-0.26952],[0.967296,-0.282833],[0.964993,-0.282833],[0.964072,-0.262864]]},{"kind":"skyline","points":[[0.969139,-0.133063],[0.969139,-0.053185],[0.968678,-0.0432],[0.967757,-0.039872],[0.967757,-0.029888],[0.968217,-0.029888],[0.967757,-0.00659],[0.973284,-0.003262],[0.975127,0.003395],[0.983878,0.003395],[0.984339,0.000067],[0.988485,0.000067],[0.989406,0.006723],[0.99263,0.003395]]},{"kind":"skyline","points":[[0.970981,-0.209612],[0.968678,-0.209612],[0.967757,-0.202955],[0.967757,-0.163017],[0.969139,-0.166345],[0.969139,-0.173001],[0.966375,-0.173001]]},{"kind":"skyline","points":[[0.972363,-0.079811],[0.971902,-0.049857],[0.970981,-0.0432]]},{"kind":"skyline","points":[[0.972824,-0.252879],[0.971442,-0.246222],[0.971442,-0.222925],[0.970981,-0.219597],[0.970981,-0.083139],[0.971442,-0.079811],[0.972363,-0.079811],[0.972363,-0.222925],[0.976969,-0.226253]]},{"kind":"skyline","points":[[0.973745,-0.246222],[0.974205,-0.239566],[0.974205,-0.21294],[0.974666,-0.21294],[0.974666,-0.189643],[0.973745,-0.189643],[0.973745,-0.21294],[0.974205,-0.21294]]},{"kind":"skyline","points":[[0.974205,-0.189643],[0.974666,-0.113093],[0.973745,-0.113093],[0.973745,-0.166345],[0.974205,-0.166345]]},{"kind":"skyline","points":[[0.974205,-0.113093],[0.974666,-0.073154],[0.976048,-0.073154],[0.978351,-0.083139],[0.979272,-0.083139],[0.979272,-0.086467]]},{"kind":"skyline","points":[[0.974666,-0.023231],[0.974205,-0.019903],[0.972824,-0.023231],[0.968217,-0.019903]]},{"kind":"skyline","points":[[0.975587,-0.262864],[0.975127,-0.266192],[0.973284,-0.266192],[0.972824,-0.252879],[0.973745,-0.246222],[0.976048,-0.252879],[0.976969,-0.242894],[0.976969,-0.226253],[0.978351,-0.226253]]},{"kind":"skyline","points":[[0.976509,-0.053185],[0.976969,-0.0432],[0.974666,-0.026559],[0.976048,-0.016575],[0.976048,-0.00659],[0.978351,-0.013246],[0.978812,-0.009918],[0.982497,-0.013246]]},{"kind":"skyline","points":[[0.978351,-0.356054],[0.978351,-0.15636],[0.978812,-0.153032],[0.978351,-0.089796],[0.981115,-0.083139],[0.981115,-0.093124],[0.982497,-0.093124]]},{"kind":"skyline","points":[[0.981575,-0.216268],[0.981575,-0.103109],[0.980193,-0.103109]]},{"kind":"skyline","points":[[0.982036,-0.379352],[0.982036,-0.216268],[0.980193,-0.21294],[0.980193,-0.196299],[0.980654,-0.192971],[0.980193,-0.133063]]},{"kind":"skyline","points":[[0.983418,-0.379352],[0.983418,-0.226253],[0.982957,-0.222925],[0.982497,-0.093124],[0.983878,-0.093124],[0.983878,-0.163017],[0.984339,-0.169673],[0.985721,-0.169673]]},{"kind":"skyline","points":[[0.986642,-0.103109],[0.986642,-0.06317],[0.984339,-0.06317],[0.984339,-0.059842],[0.983418,-0.059842],[0.982036,-0.049857],[0.980193,-0.049857],[0.979733,-0.046529],[0.979733,-0.039872],[0.981575,-0.036544],[0.982957,-0.026559],[0.982497,-0.009918],[0.994933,-0.009918],[0.994933,-0.019903],[0.994012,-0.026559],[0.994473,-0.0432]]},{"kind":"skyline","points":[[0.987103,-0.379352],[0.987103,-0.103109],[0.986181,-0.103109],[0.985721,-0.126406],[0.987103,-0.126406]]},{"kind":"skyline","points":[[0.988485,-0.379352],[0.988485,-0.153032],[0.988945,-0.149704],[0.988945,-0.136391],[0.990788,-0.136391],[0.990788,-0.129734],[0.988485,-0.129734],[0.988485,-0.136391],[0.988945,-0.136391]]},{"kind":"skyline","points":[[0.988485,-0.129734],[0.988024,-0.116421],[0.988024,-0.053185],[0.989406,-0.049857]]},{"kind":"skyline","points":[[0.989406,-0.136391],[0.989406,-0.049857],[0.991248,-0.049857],[0.99217,-0.0432],[0.991709,-0.033216]]},{"kind":"skyline","points":[[0.990327,-0.359382],[0.990327,-0.23291]]},{"kind":"skyline","points":[[0.990327,-0.219597],[0.990327,-0.169673]]},{"kind":"skyline","points":[[0.994473,-0.189643],[0.994933,-0.129734]]},{"kind":"skyline","points":[[0.994933,-0.013246],[0.995854,-0.013246],[0.995854,-0.016575],[0.996776,-0.016575],[0.996776,-0.009918],[0.999539,-0.009918],[0.999539,-0.013246]]},{"kind":"skyline","points":[[0.996315,-0.216268],[0.996776,-0.21294],[0.996776,-0.146376],[0.995854,-0.139719],[0.995854,-0.046529],[0.994473,-0.0432],[0.994473,-0.129734],[0.995854,-0.129734]]},{"kind":"skyline","points":[[0.997236,-0.349398],[0.995394,-0.336085],[0.994473,-0.319444],[0.994933,-0.316115],[0.999539,-0.316115]]},{"kind":"skyline","points":[[0.999539,-0.356054],[0.999539,-0.359382],[0.996776,-0.359382],[0.996315,-0.356054],[0.991709,-0.352726]]},{"kind":"skyline","points":[[0.999539,-0.252879],[0.999539,-0.256207],[0.996315,-0.259535],[0.994933,-0.252879],[0.994933,-0.222925],[0.991709,-0.229581]]},{"kind":"skyline","points":[[0.999539,-0.229581],[0.999539,-0.236238],[0.997697,-0.23291],[0.996315,-0.216268],[0.994473,-0.216268],[0.994473,-0.222925]]}]};

;
/* ---- bay-sketch.js ---- */
/* English Bay from the user's Kitsilano Yacht Club Pier screenshot.
   Generated pen artwork -> centreline vector routes -> sequential drawing.
   SOURCE: kyc-pier-panorama.md and kyc-panorama.js. Artistic interpretation,
   not a surveyed camera, measured coastline, or georeferenced mountain profile.
   Replaces the earlier imagined geography. Existing API and timeline retained. */
(() => {
  'use strict';
  const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
  window.BaySketch ||= {};
  window.BaySketch.layout=({width,height,logoBox})=>{
    const top=Number.isFinite(logoBox?.top)?logoBox.top:height*.38;
    const logoHeight=logoBox?.height||height*.23;
    // DERIVED: artwork aspect read from kyc-panorama.js generated source metadata.
    // The .415 span is the artistic normalization in build_kyc_panorama.cjs.
    const rise=Math.min(width*KycPanorama.sourceHeight/KycPanorama.sourceWidth*.415,height*.27);
    const horizon=clamp(Math.max(top+Math.min(14,logoHeight*.07),rise+20),56,height*.59);
    return {horizon,rise,yScale:rise};
  };
  window.BaySketch.create=({doc,win,reduced,water=true})=>{
    const cache=doc.createElement('canvas'),pen=cache.getContext('2d');
    let strokes=[],finished=0,lastTime=-1,key='',logicalHeight=0,dpr=1;
    function prepare(width,height,logoBox){
      const {horizon,yScale}=BaySketch.layout({width,height,logoBox});
      const groups={ridge:[],faces:[],shore:[],forest:[],skyline:[],water:[]};
      const style={ridge:[.78,.47,'#acc9d1'],faces:[.55,.23,'#91b4bd'],shore:[.82,.48,'#bcd5cf'],forest:[.62,.38,'#9fbdbe'],skyline:[.68,.46,'#afc9cc'],water:[.55,.18,'#91bcc7']};
      for(const source of KycPanorama.strokes){
        const [weight,alpha,color]=style[source.kind];
        groups[source.kind].push({kind:source.kind,width:weight,alpha,color,points:source.points.map(([x,y])=>[x*width,horizon+y*yScale])});
      }
      if(water)for(let row=0;row<4;row++)for(let i=0;i<9;i++){
        const x=((i*.618+row*.127)%1)*width,y=horizon+7+row*row*3.1,length=2+row*3;
        groups.water.push({kind:'water',width:.5,alpha:.17,color:'#91bcc7',points:[[x-length,y],[x,y-.25],[x+length,y]]});
      }
      const timings=[['ridge',0,6],['faces',6,10],['shore',10,11.7],['forest',11.7,17],['skyline',17,22.1],['water',22.1,24.5]];
      strokes=[];
      for(const [kind,start,end] of timings){
        const items=groups[kind];let total=0;
        for(const s of items){
          s.distances=[0];for(let i=1;i<s.points.length;i++)s.distances.push(s.distances[i-1]+Math.hypot(s.points[i][0]-s.points[i-1][0],s.points[i][1]-s.points[i-1][1]));
          s.length=s.distances[s.distances.length-1];s.weight=Math.max(1,Math.sqrt(s.length));total+=s.weight;
        }
        let cursor=start;
        for(const s of items){s.start=cursor;s.end=cursor+(end-start)*s.weight/total;cursor=s.end;strokes.push(s);}
      }
      dpr=Math.min(win.devicePixelRatio||1,2.5);
      logicalHeight=Math.min(height,Math.ceil(horizon+yScale*.2+4));
      cache.width=Math.ceil(width*dpr);cache.height=Math.ceil(logicalHeight*dpr);
      pen.setTransform(dpr,0,0,dpr,0,0);pen.lineCap='round';pen.lineJoin='round';finished=0;lastTime=-1;
    }
    function drawStroke(context,s,progress=1){
      if(progress<=0||s.points.length<2)return;
      const distance=s.length*clamp(progress);
      context.strokeStyle=s.color;context.globalAlpha=s.alpha;context.lineWidth=s.width;context.beginPath();context.moveTo(...s.points[0]);
      for(let i=1;i<s.points.length;i++){
        const point=s.points[i];
        if(s.distances[i]<=distance)context.lineTo(...point);
        else{const prev=s.points[i-1],p=(distance-s.distances[i-1])/Math.max(.001,s.distances[i]-s.distances[i-1]);context.lineTo(prev[0]+(point[0]-prev[0])*p,prev[1]+(point[1]-prev[1])*p);break;}
      }
      context.stroke();
    }
    function ensure(width,height,logoBox){
      const next=[width,height,logoBox?.top,logoBox?.height,win.devicePixelRatio].join(':');
      if(key!==next){key=next;prepare(width,height,logoBox);}
    }
    return {
      geometry({width,height,logoBox}){ensure(width,height,logoBox);return strokes.map(s=>({...s,points:s.points.map(p=>[...p]),distances:[...s.distances]}));},
      draw(g,{width,height,logoBox,time}){
        if(!pen||!width||!height)return;ensure(width,height,logoBox);
        const t=reduced?25:Math.max(0,time||0);
        if(t<lastTime){pen.clearRect(0,0,width,logicalHeight);finished=0;}
        while(finished<strokes.length&&strokes[finished].end<=t)drawStroke(pen,strokes[finished++]);
        lastTime=t;g.save();g.globalAlpha=1;g.drawImage(cache,0,0,cache.width,cache.height,0,0,width,logicalHeight);
        if(finished<strokes.length){const active=strokes[finished];g.lineCap='round';g.lineJoin='round';drawStroke(g,active,(t-active.start)/(active.end-active.start));}
        g.restore();
      },
      dispose(){strokes=[];cache.width=0;cache.height=0;}
    };
  };
})();

;
/* ---- bay-ocean.js ---- */
/* Sparse curved swells entering from the left and rolling toward the lower right.
   All spacing, colour and motion values are artistic composition settings. */
(() => {
  const clamp=v=>Math.max(0,Math.min(1,v));
  const smooth=(a,b,v)=>{const q=clamp((v-a)/(b-a));return q*q*(3-2*q);};
  const noise=n=>{const q=Math.sin(n*127.1+19.7)*43758.5453;return q-Math.floor(q);};
  function drawWaves(g,{time,width,horizon,bottom,color,alpha=.35,quiet=()=>1,reveal=()=>1}){
    const span=bottom-horizon;if(span<=0||alpha<=0)return;
    alpha*=g.globalAlpha;
    const rgb=[1,3,5].map(i=>parseInt(color.slice(i,i+2),16)).join(',');
    g.save();g.beginPath();g.rect(0,horizon+1,width,span);g.clip();
    g.strokeStyle=color;g.lineCap='round';g.lineJoin='round';
    for(let row=0;row<10;row++){
      const q=((row/10+time*.012)%1+1)%1,d=q*q;
      const life=smooth(0,.065,q)*(1-smooth(.86,1,q));
      // Squared depth compresses distant crests and opens the near-water spacing.
      // Each crest keeps travelling right and down; no sideways oscillation.
      for(let col=0;col<5;col++){
        const seed=row*41+col*7+3,length=width*(.009+d*.15)*(.7+noise(seed)*.6);
        const x=width*(1.1-col*.39-noise(seed+1)*.09+d*.88);
        const y=horizon+span*d,slope=-(.035+q*.19);
        const roll=(.3+d*5)*(1+.17*Math.sin(time*.65+seed));
        const points=[];
        for(let j=0;j<=20;j++){
          const u=j/20,offset=(u-.5)*length;
          points.push([x+offset,y+offset*slope-Math.sin(u*Math.PI)*roll]);
        }
        const opacity=alpha*(.3+q*.65)*life*reveal(d);
        g.lineWidth=.5+q*.45;
        // One continuous stroke avoids beads at segment joins. Its ink tapers
        // at the tips and softly clears the existing wordmark and copy.
        const ink=g.createLinearGradient(...points[0],...points[20]);
        for(let j=0;j<=10;j++){
          const [xx,yy]=points[j*2],tip=Math.sin(j/10*Math.PI)**.55;
          ink.addColorStop(j/10,`rgba(${rgb},${tip*quiet(xx,yy)})`);
        }
        g.strokeStyle=ink;g.globalAlpha=opacity;g.beginPath();
        points.forEach((p,j)=>j?g.lineTo(...p):g.moveTo(...p));g.stroke();
        // A short second contour gives occasional near swells a rolling lip.
        if(d>.15&&(row+col)%3===0){
          g.lineWidth=.45+q*.25;
          g.globalAlpha=opacity*.32;g.beginPath();
          for(let j=6;j<=14;j++){
            const [xx,yy]=points[j],lift=(2+d*5)*Math.sin((j-6)/8*Math.PI);
            if(j===6)g.moveTo(xx,yy);else g.lineTo(xx+lift,yy+lift);
          }
          g.stroke();
        }
      }
    }
    g.restore();
  }
  window.BayOcean={drawWaves,create:K=>{
    let version=-1,zones=[];
    function prepare(){
      version=K.version;
      zones=[{...K.box,strength:.78,pad:20},...['.coming-soon','.signup-section'].map(selector=>{
        const r=K.doc.querySelector(selector).getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,strength:.97,pad:25};
      })];
    }
    function quiet(x,y){
      let alpha=1;
      for(const z of zones){
        const dx=Math.max(z.left-x,x-z.right),dy=Math.max(z.top-y,y-z.bottom);
        alpha*=1-z.strength*(1-smooth(-7,z.pad,dx))*(1-smooth(-5,z.pad,dy));
      }
      return alpha;
    }
    return {
      draw(g,{time,stageTime,deck}){
        if(version!==K.version)prepare();
        const {width,height}=K,{horizon}=BaySketch.layout({width,height,logoBox:K.box});
        const span=height-horizon,nearReveal=smooth(7,12,stageTime),farReveal=smooth(20,27,stageTime);
        g.save();g.beginPath();g.rect(0,horizon+2,width,span);g.clip();
        // A barely visible cool-to-deep wash supplies distance without more ink.
        const wash=g.createLinearGradient(0,horizon,0,height);
        wash.addColorStop(0,`rgba(142,193,214,${.047*farReveal})`);
        wash.addColorStop(.17,`rgba(107,162,190,${.015*farReveal})`);
        wash.addColorStop(.62,`rgba(3,17,35,${.02*nearReveal})`);
        wash.addColorStop(1,`rgba(3,13,29,${.13*nearReveal})`);
        g.fillStyle=wash;g.fillRect(0,horizon,width,span);g.lineCap='round';g.lineJoin='round';
        drawWaves(g,{time,width,horizon,bottom:height,color:'#8abed3',alpha:.34,quiet,
          reveal:d=>smooth(7+(1-d)*14,11+(1-d)*15,stageTime)});
        // Two shallow, broken contact ripples put the pontoon on the near water.
        // Their spreading ends imply perspective without a literal perspective grid.
        if(nearReveal>0){
          const b=K.box;
          for(let ring=0;ring<2;ring++){
            const extra=15+ring*24,yy=deck+3+ring*12+Math.sin(time*.8+ring)*1.1;
            for(const side of [-1,1]){
              const edge=side<0?b.left:b.right,start=edge+side*5,end=edge+side*(extra+43);
              const ink=g.createLinearGradient(start,0,end,0);ink.addColorStop(0,`rgba(148,204,222,${nearReveal*(.22-ring*.045)})`);ink.addColorStop(1,'rgba(148,204,222,0)');
              g.strokeStyle=ink;g.lineWidth=.65;g.beginPath();g.moveTo(start,yy);g.quadraticCurveTo(edge+side*extra,yy+2+ring,end,yy+5+ring*3);g.stroke();
            }
          }
        }
        g.restore();
      },
      dispose(){zones=[];}
    };
  }};
})();

;
/* ---- bay-linehouse.js ---- */
/* Original solid wordmark -> floating linehouse -> English Bay drawn live.
   Separate from linehouse.js so the earlier option remains available. */
(() => {
  const smooth=(a,b,v)=>{const x=Math.max(0,Math.min(1,(v-a)/(b-a)));return x*x*(3-2*x);};
  window.BoldEffects ||= {};
  window.BoldEffects.baylinehouse=ctx=>{
    const {doc,win}=ctx,atmosphere=doc.querySelector('.atmosphere');
    const originalBackground=win.getComputedStyle(atmosphere).backgroundImage;
    const originalLogo=win.getComputedStyle(doc.querySelector('.lockup')).color;
    const finalBackground='radial-gradient(ellipse at 50% 34%,#163c62,#081b34 85%)';
    const K=FloatArt.create(ctx,{background:finalBackground,copy:'#bed4e6',water:'#66b6d5',steam:'#d6eef5'}),{c}=K;
    const initialInline=atmosphere.getAttribute('style');
    atmosphere.style.setProperty('background',originalBackground,'important');
    const twilight=doc.createElement('div');twilight.style.cssText=`position:absolute;inset:0;background:${finalBackground};opacity:0`;atmosphere.append(twilight);
    const structure=K.layer(),g=structure.getContext('2d'),solid=K.layer(),s=solid.getContext('2d'),wall=K.layer(),w=wall.getContext('2d');
    const heater=LinehouseHeater.create(K,ctx),sketch=BaySketch.create({...ctx,water:false}),sea=BayOcean.create(K);
    K.canvas.dataset.scene='linehouse-bay';
    function reveal(context,progress,original){
      if(progress<=0||progress>=1)return;
      const b=K.box,soft=Math.max(20,b.width*.14),front=b.left-soft+progress*(b.width+soft*2);
      const mask=context.createLinearGradient(front-soft*.5,0,front+soft*.5,0);
      mask.addColorStop(0,original?'rgba(255,255,255,0)':'#fff');mask.addColorStop(1,original?'#fff':'rgba(255,255,255,0)');
      context.save();context.globalCompositeOperation='destination-in';context.fillStyle=mask;context.fillRect(0,0,K.width,K.height);context.restore();
    }
    K.loop(({time})=>{
      const t=ctx.reduced?42:time,p=smooth(2.5,12,t),ambient=ctx.reduced?0:Math.max(0,t-2.5);
      const ocean=smooth(7,12,t),deckBuilt=smooth(6,11.5,t);twilight.style.opacity=String(p);
      const b=K.box,deck=b.bottom+12,depth=Math.max(6,b.width*.021),left=b.left-12,right=b.right+13;
      c.clearRect(0,0,K.width,K.height);g.clearRect(0,0,K.width,K.height);s.clearRect(0,0,K.width,K.height);
      if(t>12||ctx.reduced)sketch.draw(c,{width:K.width,height:K.height,logoBox:b,time:Math.max(0,t-12)});
      if(ocean>0)sea.draw(c,{time:ambient,stageTime:t,deck:deck+depth+5});
      if(p>0){
        g.save();K.rigid(g,ambient,1.3*p);
        // Earlier Linehouse facade and pontoon, revealed gradually through the fill.
        for(let j=10;j>=1;j-=2)K.text(g,{stroke:FloatArt.rgba('#77c9e8',.10+(10-j)*.013),line:.65,which:'words',dx:j*.65,dy:-j*.4});
        K.text(g,{fill:'#123450',stroke:'#a5d9ea',line:.95,which:'words'});
        w.clearRect(0,0,K.width,K.height);K.text(w,{fill:'#ffffff',which:'words'});w.globalCompositeOperation='source-in';w.strokeStyle='#c6e1ed';w.lineWidth=.45;
        w.beginPath();for(let x=b.left;x<b.right;x+=7){w.moveTo(x,b.top);w.lineTo(x,b.bottom);}w.stroke();w.globalCompositeOperation='source-over';
        g.save();g.globalAlpha=.24;g.drawImage(wall,0,0,K.width,K.height);g.restore();
        g.save();g.globalAlpha=deckBuilt;
        g.fillStyle='#183d58';g.strokeStyle='#91cee3';g.lineWidth=.85;g.beginPath();g.moveTo(left,deck);g.lineTo(right,deck);g.lineTo(right-9,deck+depth);g.lineTo(left+7,deck+depth);g.closePath();g.fill();g.stroke();
        for(let j=0;j<3;j++){const x=left+(right-left)*(j+.1)/3;g.fillStyle='#184765';g.fillRect(x,deck+depth,(right-left)*.21,4);}
        g.strokeStyle='#72aabe';g.lineWidth=.5;for(let x=left+5;x<right;x+=9){g.beginPath();g.moveTo(x,deck);g.lineTo(x+4,deck+depth);g.stroke();}g.restore();
        heater.draw(g,ctx.reduced?0:Math.max(0,t-10));g.restore();reveal(g,p,false);
        if(ocean>0)K.reflection(c,structure,ambient,deck+depth+6,.30*ocean);c.drawImage(structure,0,0,K.width,K.height);
      }
      if(p<1){
        s.save();K.rigid(s,ambient,1.3*p);K.text(s,{fill:originalLogo});s.restore();reveal(s,p,true);c.drawImage(solid,0,0,K.width,K.height);
        const r=doc.querySelector('.accent-line').getBoundingClientRect();c.save();c.globalAlpha=1-p;c.fillStyle=originalLogo;c.fillRect(r.left,r.top,r.width,r.height);c.restore();
      }
      if(ocean>0){c.save();c.strokeStyle='#e0ad72';for(let j=0;j<6;j++){c.globalAlpha=.24*(1-j/6)*ocean;const yy=deck+depth+9+j*j*1.8,xx=K.amp.x+K.amp.width*.5+Math.sin(ambient*.9+j)*4;const len=9+j*2+Math.sin(j+ambient*.6)*3;c.lineWidth=.75;c.beginPath();c.moveTo(xx-len,yy);c.lineTo(xx+len,yy);c.stroke();}c.restore();}
    });
    const cleanup=()=>{heater.dispose();sketch.dispose();sea.dispose();twilight.remove();if(initialInline===null)atmosphere.removeAttribute('style');else atmosphere.setAttribute('style',initialInline);K.cleanup();};
    cleanup.setSteamVariant=id=>heater.setVariant(id);
    cleanup.environment=()=>({K,horizon:BaySketch.layout({width:K.width,height:K.height,logoBox:K.box}).horizon,color:'#bedbdc',fill:'#12334d'});
    return cleanup;
  };
})();

;
/* ---- wordmark-outline.js ---- */
/* Original Playfair Display roman 700 contours. Generated by build_wordmark_outline.py. */
window.WordmarkOutline = {"unitsPerEm":1000,"letters":{"a":[["M",162.000366,-7],["Q",117.400513,-7,87.400513,9.999939],["Q",57.400513,26.999878,43.100464,55.599854],["Q",28.800415,84.199829,28.800415,118.199951],["Q",28.800415,161,48.400452,188.100037],["Q",68.000488,215.200073,99.100525,231.900085],["Q",130.200562,248.600098,164.800598,259.80011],["Q",199.400635,271.000122,230.500671,281.500122],["Q",261.600708,292.000122,281.200745,306.30011],["Q",300.800781,320.600098,300.800781,343.600098],["L",300.800781,421.799438],["Q",300.800781,448.200073,292.50061,468.400146],["Q",284.200439,488.60022,266.800293,500.000061],["Q",249.400146,511.399902,221.000244,511.399902],["Q",201.400024,511.399902,181.299683,505.899841],["Q",161.199341,500.39978,147.799194,486.799438],["Q",176.398804,477.399658,191.598755,456.899841],["Q",206.798706,436.400024,206.798706,409.600098],["Q",206.798706,375.600464,183.598999,356.000671],["Q",160.399292,336.400879,127.599609,336.400879],["Q",91.999878,336.400879,73.400085,358.80072],["Q",54.800293,381.200562,54.800293,412.60022],["Q",54.800293,441.600098,69.300232,460.899963],["Q",83.800171,480.199829,110.399902,496.599731],["Q",137.599731,513.199707,177.399597,522.299805],["Q",217.199463,531.399902,263.199463,531.399902],["Q",308.999268,531.399902,345.79895,521.899902],["Q",382.598633,512.399902,408.198364,486.60022],["Q",431.198486,463.800171,437.998535,430.200134],["Q",444.798584,396.600098,444.798584,346.200195],["L",444.798584,74.199951],["Q",444.798584,49.199951,449.898682,39.399902],["Q",454.998779,29.599854,466.79895,29.599854],["Q",475.999023,29.599854,484.499084,34.599854],["Q",492.999146,39.599854,502.799316,47],["L",513.199341,30],["Q",491.599365,12.200073,464.499695,2.600037],["Q",437.400024,-7,403.000122,-7],["Q",365.600464,-7,343.900574,3.299988],["Q",322.200684,13.599976,312.700684,31.900024],["Q",303.200684,50.200073,302.600708,74.200317],["Q",279.200562,36.400024,245.300415,14.700012],["Q",211.400269,-7,162.000366,-7],["Z"],["M",233.398926,56.999023],["Q",253.199463,56.999023,269.699951,66.699402],["Q",286.200439,76.39978,300.800781,97.600464],["L",300.800781,302.600098],["Q",291.800659,288,275.700378,275.900024],["Q",259.600098,263.800049,241.599731,251.400085],["Q",223.599365,239.000122,207.499023,223.80011],["Q",191.398682,208.600098,181.09845,186.899963],["Q",170.798218,165.199829,170.798218,133.599487],["Q",170.798218,94.799438,188.098389,75.899231],["Q",205.39856,56.999023,233.398926,56.999023],["Z"]],"l":[["M",227.598389,782.800049],["L",227.598389,92.930581],["Q",227.598389,51,242.098511,36],["Q",256.598633,21,291.598877,21],["L",291.598877,0],["Q",272.938479,1,235.068849,2.5],["Q",197.199219,4,157.99939,4],["Q",119.291889,4,79.445932,2.5],["Q",39.599976,1,19.600098,0],["L",19.600098,21],["Q",54.600342,21,69.100464,35.973838],["Q",83.600586,50.947677,83.600586,92.874424],["L",83.600586,662.878534],["Q",83.600586,707.800049,70.126799,729.300049],["Q",56.653012,750.800049,19.600098,750.800049],["L",19.600098,771.800049],["Q",51.600098,768.800049,81.600098,768.800049],["Q",123.199585,768.800049,159.89917,772.300049],["Q",196.598755,775.800049,227.598389,782.800049],["Z"]],"n":[["M",395.598755,531.399902],["Q",438.39856,531.399902,464.498535,520.499939],["Q",490.598511,509.599976,505.798584,492.199951],["Q",522.398682,473.399902,529.798706,443.399902],["Q",537.19873,413.399902,537.19873,362.399902],["L",537.19873,93],["Q",537.19873,51,551.698853,36],["Q",566.198975,21,601.199219,21],["L",601.199219,0],["Q",582.399292,1,544.099426,2.5],["Q",505.799561,4,469.199707,4],["Q",430.799927,4,394.200134,2.5],["Q",357.600342,1,339.200439,0],["L",339.200439,21],["Q",369.200684,21,381.200806,36],["Q",393.200928,51,393.200928,93],["L",393.200928,403.599121],["Q",393.200928,428.599365,388.200928,447.399658],["Q",383.200928,466.199951,369.900757,476.800171],["Q",356.600586,487.400391,331.400146,487.400391],["Q",303.799561,487.400391,281.299194,472.400024],["Q",258.798828,457.399658,245.498657,430.899048],["Q",232.198486,404.398438,232.198486,371.397705],["L",232.198486,93],["Q",232.198486,51,244.498596,36],["Q",256.798706,21,286.198975,21],["L",286.198975,0],["Q",268.399048,1,233.599182,2.5],["Q",198.799316,4,162.199463,4],["Q",123.799683,4,83.999878,2.5],["Q",44.200073,1,24.200195,0],["L",24.200195,21],["Q",59.200439,21,73.700562,36],["Q",88.200684,51,88.200684,93],["L",88.200684,408.399902],["Q",88.200684,453.399902,74.600586,474.899902],["Q",61.000488,496.399902,24.200195,496.399902],["L",24.200195,517.399902],["Q",56.200195,514.399902,86.200195,514.399902],["Q",127.799683,514.399902,164.499268,517.899902],["Q",201.198853,521.399902,232.198486,528.399902],["L",232.198486,437.998779],["Q",256.998535,489.199463,299.898682,510.299683],["Q",342.798828,531.399902,395.598755,531.399902],["Z"]],"s":[["M",221.799438,531.399902],["Q",264.199341,531.399902,295.499207,520.499817],["Q",326.799072,509.599731,340.999023,500.399658],["Q",375.198975,476.999512,382.79895,530.399902],["L",403.999023,530.399902],["Q",401.999023,501.799927,400.999023,461.5],["Q",399.999023,421.200073,399.999023,354.400146],["L",378.79895,354.400146],["Q",373.998901,391.400146,360.098877,427.000122],["Q",346.198853,462.600098,319.698792,486.000061],["Q",293.19873,509.400024,250.598633,509.400024],["Q",221.598389,509.400024,201.99823,492.599915],["Q",182.398071,475.799805,182.398071,444.999512],["Q",182.398071,414.999512,200.398071,392.299561],["Q",218.398071,369.599609,246.798096,349.299683],["Q",275.19812,328.999756,305.598267,305.799805],["Q",339.398438,281.199829,366.198608,256.799805],["Q",392.998779,232.39978,409.098877,203.299744],["Q",425.198975,174.199707,425.198975,134.399658],["Q",425.198975,88.999634,399.09906,55.599731],["Q",372.999146,22.199829,330.299316,4.099915],["Q",287.599487,-14,235.599731,-14],["Q",205.800049,-14,182.400208,-8.100098],["Q",159.000366,-2.200195,142.200317,6.599731],["Q",128.600464,13.399658,117.500488,18.899719],["Q",106.400513,24.39978,95.800537,27.599976],["Q",85.800537,30.800171,78.400513,21.10022],["Q",71.000488,11.400269,67.000488,-7],["L",45.800415,-7],["Q",47.800415,25,48.800415,71],["Q",49.800415,117,49.800415,193],["L",71.000488,193],["Q",77.400513,138.799927,93.100403,97.399902],["Q",108.800293,55.999878,136.500305,32.499878],["Q",164.200317,8.999878,205.800659,8.999878],["Q",223.400757,8.999878,239.40094,16.199951],["Q",255.401123,23.400024,265.80127,39.000244],["Q",276.201416,54.600464,276.201416,80.000854],["Q",276.201416,124.000854,247.501282,153.200806],["Q",218.801147,182.400757,175.200928,216.400635],["Q",142.800781,242.400513,114.300659,267.500427],["Q",85.800537,292.600342,67.800476,323.100281],["Q",49.800415,353.60022,49.800415,393.400269],["Q",49.800415,438.400269,73.900269,469.000183],["Q",98.000122,499.600098,137.399902,515.5],["Q",176.799683,531.399902,221.799438,531.399902],["Z"]],"t":[["M",227.198486,681],["L",227.198486,516.999878],["L",345.199707,516.999878],["L",345.199707,496.999878],["L",227.198486,496.999878],["L",227.198486,93.200562],["Q",227.198486,62.999878,238.19873,50.299622],["Q",249.198975,37.599365,270.799316,37.599365],["Q",289.39978,37.599365,307.199951,51.299805],["Q",325.000122,65.000244,339.200195,97.80127],["L",356.200317,88.60144],["Q",339.600586,43.800903,307.100708,14.900452],["Q",274.60083,-14,219.00061,-14],["Q",185.600586,-14,160.900696,-5.5],["Q",136.200806,3,119.200806,19.599976],["Q",97.200806,42,90.200745,74.299988],["Q",83.200684,106.599976,83.200684,159],["L",83.200684,496.999878],["L",-0.799805,496.999878],["L",-0.799805,516.999878],["L",83.200684,516.999878],["L",83.200684,649.000732],["Q",125,649.400757,160.2995,656.900574],["Q",195.598999,664.400391,227.198486,681],["Z"]],"u":[["M",521.998413,528.399902],["L",521.998413,108.599976],["Q",521.998413,63.599976,536.098511,42.099976],["Q",550.198608,20.599976,585.998901,20.599976],["L",585.998901,-0.400024],["Q",554.998901,2.599976,523.998901,2.599976],["Q",482.399414,2.599976,445.999817,-0.400024],["Q",409.60022,-3.400024,378.00061,-11.400024],["L",378.00061,79.001099],["Q",353.600586,29.000488,311.100464,7.500244],["Q",268.600342,-14,217.000488,-14],["Q",175.400757,-14,149.100769,-3.100037],["Q",122.800781,7.799927,107.600708,25.199951],["Q",91.00061,44,84.00061,74.800049],["Q",77.00061,105.600098,77.00061,155],["L",77.00061,408.399902],["Q",77.00061,453.399902,63.400513,474.899902],["Q",49.800415,496.399902,13.000122,496.399902],["L",13.000122,517.399902],["Q",45.000122,514.399902,75.000122,514.399902],["Q",116.599609,514.399902,153.299194,517.899902],["Q",189.998779,521.399902,220.998413,528.399902],["L",220.998413,113.800781],["Q",220.998413,88.800537,225.598389,70.000244],["Q",230.198364,51.199951,243.198486,40.599731],["Q",256.198608,29.999512,280.799072,29.999512],["Q",307.799561,29.999512,329.599915,44.999878],["Q",351.400269,60.000244,364.700439,86.300842],["Q",378.00061,112.60144,378.00061,145.602173],["L",378.00061,408.399902],["Q",378.00061,453.399902,364.400513,474.899902],["Q",350.800415,496.399902,314.000122,496.399902],["L",314.000122,517.399902],["Q",346.000122,514.399902,376.000122,514.399902],["Q",417.599609,514.399902,454.299194,517.899902],["Q",490.998779,521.399902,521.998413,528.399902],["Z"]]},"source":{"page":"Site/index.html:112-117,131-137","fontUrl":"https://fonts.gstatic.com/s/playfairdisplay/v40/nuFiD-vYSZviVYUb_rj3ij__anPXDTzYgA.woff2","sha256":"e0c764a8e9e1cce92163c55bac4b2ad6cd4cf8c696ce2289ab5c41565e65b7e2","weight":700,"style":"normal"}};

;
/* ---- line-art-core.js ---- */
/* Drawing tools for five imagined English Bay scenes. All spatial values are
   artistic composition settings, not bathymetry or architectural dimensions.
   Letter contours: wordmark-outline.js and ampersand-outline.js, original font. */
(() => {
  'use strict';
  const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
  const mix=(a,b,t)=>a+(b-a)*t;
  const ease=(a,b,t)=>{const p=clamp((t-a)/(b-a));return p*p*(3-2*p);};
  const curve=(points,steps=8)=>{
    const out=[];
    for(let i=0;i<points.length-1;i++){
      const a=points[Math.max(0,i-1)],b=points[i],c=points[i+1],d=points[Math.min(points.length-1,i+2)];
      for(let j=0;j<steps;j++){const t=j/steps;out.push([0,1].map(k=>.5*(2*b[k]+(-a[k]+c[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t*t+(-a[k]+3*b[k]-3*c[k]+d[k])*t*t*t)));}
    }
    out.push(points[points.length-1]);return out;
  };
  const line=points=>{let length=0;const distances=[0];for(let i=1;i<points.length;i++){length+=Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]);distances.push(length);}return {points,distances,length};};
  function trace(g,segment,{color='#a6d6db',width=1,alpha=1,from=0,to=1}={}){
    const {points,distances,length}=segment,lo=clamp(from)*length,hi=clamp(to)*length;
    if(hi<=lo||points.length<2)return points[0];
    g.save();g.strokeStyle=color;g.lineWidth=width;g.globalAlpha*=alpha;g.lineCap='round';g.lineJoin='round';g.beginPath();let begun=false,head=points[0];
    for(let i=1;i<points.length;i++){
      if(distances[i]<lo)continue;if(distances[i-1]>hi)break;
      const a=points[i-1],b=points[i],len=distances[i]-distances[i-1]||1;
      const start=clamp((lo-distances[i-1])/len),end=clamp((hi-distances[i-1])/len);
      if(!begun){g.moveTo(mix(a[0],b[0],start),mix(a[1],b[1],start));begun=true;}
      head=[mix(a[0],b[0],end),mix(a[1],b[1],end)];g.lineTo(...head);
    }
    g.stroke();g.restore();return head;
  }
  function contours(commands,x,y,scale){
    const paths=[];let points=[],last=[0,0],start=[0,0];
    const point=(u,v)=>[x+u*scale,y-v*scale];
    for(const cmd of commands){
      if(cmd[0]==='M'){if(points.length)paths.push(line(points));last=[cmd[1],cmd[2]];start=last;points=[point(...last)];}
      else if(cmd[0]==='L'){last=[cmd[1],cmd[2]];points.push(point(...last));}
      else if(cmd[0]==='Q'||cmd[0]==='C'){
        const cubic=cmd[0]==='C',a=last,b=[cmd[1],cmd[2]],c=[cmd[3],cmd[4]],d=cubic?[cmd[5],cmd[6]]:c;
        for(let j=1;j<=10;j++){const t=j/10,u=1-t;points.push(point(...[0,1].map(k=>cubic?u*u*u*a[k]+3*u*u*t*b[k]+3*u*t*t*c[k]+t*t*t*d[k]:u*u*a[k]+2*u*t*b[k]+t*t*c[k])));}
        last=d;
      }else if(cmd[0]==='Z'){points.push(point(...start));paths.push(line(points));points=[];last=start;}
    }
    if(points.length)paths.push(line(points));return paths;
  }
  function wordPaths(K){
    const paths=[],g=K.c;
    for(const item of K.items){
      if(item.text==='&'){
        // CANON: ampersand-outline.js unitsPerEm and baseline-up commands.
        for(const path of contours(AmpersandOutline.commands,item.x,item.y,item.size/AmpersandOutline.unitsPerEm))paths.push({...path,item,char:'&'});
      }else{
        g.font=item.font;g.letterSpacing=item.spacing;
        for(let index=0;index<item.text.length;index++){
          const char=item.text[index],commands=WordmarkOutline.letters[char];if(!commands)continue;
          const offset=g.measureText(item.text.slice(0,index+1)).width-g.measureText(char).width;
          for(const path of contours(commands,item.x+offset,item.y,item.size/WordmarkOutline.unitsPerEm))paths.push({...path,item,char});
        }
      }
    }
    return paths;
  }
  const palettes={
    chart:{background:'radial-gradient(ellipse at 50% 35%,#163b48,#071e2b 85%)',copy:'#c7dcde',ink:'#b1d8ce',gold:'#e5bd82',dim:'#4b8492'},
    deep:{background:'radial-gradient(ellipse at 50% 20%,#1b405a,#041e2e 90%)',copy:'#c1dbe6',ink:'#99cfdd',gold:'#ffc17f',dim:'#3c7a95'},
    cedar:{background:'radial-gradient(ellipse at 50% 30%,#f0e7d5,#d6cbb5 95%)',copy:'#415b5e',ink:'#4a615e',gold:'#ac653f',dim:'#9caa9a',button:'#536d68',form:'rgba(255,255,255,.14)'},
    weather:{background:'radial-gradient(ellipse at 54% 32%,#173448,#071626 90%)',copy:'#c1d4dc',ink:'#81c7df',gold:'#f3ab63',dim:'#3e6c88'},
    knot:{background:'radial-gradient(ellipse at 50% 33%,#243c48,#0c202e 95%)',copy:'#cad8d8',ink:'#dfc7a1',gold:'#f2b77d',dim:'#638c99'}
  };
  function create(ctx,paletteName,mode,{heater=true,steam=true}={}){
    const palette=palettes[paletteName],K=FloatArt.create(ctx,palette),g=K.c;
    K.canvas.dataset.scene=mode;
    const heat=heater?LinehouseHeater.create(K,steam?ctx:{...ctx,reduced:true}):null;
    const sketch=BaySketch.create({...ctx,water:false});
    const slats=K.layer(),sg=slats.getContext('2d');
    let version=-1,paths=[],land=null,quiet=null,cleanupHandlers=[];
    function prepare(){
      if(version===K.version)return;version=K.version;paths=wordPaths(K);
      // Share the user's KYC pier panorama across all five views.
      const layout=BaySketch.layout({width:K.width,height:K.height,logoBox:K.box});
      const strokes=sketch.geometry({width:K.width,height:K.height,logoBox:K.box});
      land={...layout,paths:strokes.map(s=>({...s,kind:s.kind==='forest'?'tree':s.kind==='faces'?'ridge':s.kind,alpha:Math.min(.8,s.alpha*1.5)}))};
      const rects=[...ctx.doc.querySelectorAll('.coming-soon,.signup-section')].map(el=>el.getBoundingClientRect());
      quiet={left:Math.min(...rects.map(r=>r.left))-26,right:Math.max(...rects.map(r=>r.right))+26,top:Math.min(...rects.map(r=>r.top))-12,bottom:Math.max(...rects.map(r=>r.bottom))+18};
      sg.clearRect(0,0,K.width,K.height);K.text(sg,{fill:'#fff',which:'words'});sg.globalCompositeOperation='source-in';sg.strokeStyle=palette.ink;sg.lineWidth=.5;sg.beginPath();for(let x=K.box.left;x<K.box.right;x+=8){sg.moveTo(x,K.box.top);sg.lineTo(x,K.box.bottom);}sg.stroke();sg.globalCompositeOperation='source-over';
    }
    function clear(){prepare();g.clearRect(0,0,K.width,K.height);}
    function decor(fn){g.save();g.beginPath();g.rect(0,0,K.width,K.height);g.rect(quiet.left,quiet.top,quiet.right-quiet.left,quiet.bottom-quiet.top);g.clip('evenodd');fn(g);g.restore();}
    function drawLand(t=30,alpha=1){
      land.paths.forEach(s=>trace(g,s,{color:palette.ink,width:s.width,alpha:alpha*s.alpha,to:ease(s.start*.45,s.end*.45,t)}));
    }
    function deck(context,t=0,alpha=1){
      const b=K.box,y=b.bottom+13,left=b.left-13,right=b.right+14,depth=9;
      context.save();context.globalAlpha*=alpha;
      trace(context,line([[left,y],[right,y],[right-9,y+depth],[left+8,y+depth],[left,y]]),{color:palette.ink,width:.95,alpha:.8});
      context.strokeStyle=palette.dim;context.lineWidth=.55;context.beginPath();for(let x=left+5;x<right-5;x+=11){context.moveTo(x,y);context.lineTo(x+5,y+depth);}context.stroke();
      for(let j=0;j<3;j++)trace(context,line([[left+(right-left)*(j+.08)/3,y+depth+1],[left+(right-left)*(j+.7)/3,y+depth+1]]),{color:palette.dim,width:3,alpha:.7});
      context.restore();
    }
    function house(t,{alpha=1,bob=true,outline=false}={}){
      g.save();g.globalAlpha*=alpha;if(bob)K.rigid(g,ctx.reduced?0:t,.75);
      K.text(g,{stroke:palette.ink,fill:paletteName==='cedar'?'#e8dfcd':'#133143',line:1,which:'words'});
      g.save();g.globalAlpha*=.28;g.drawImage(slats,0,0,K.width,K.height);g.restore();
      if(heat&&!outline)heat.draw(g,ctx.reduced?0:t);else K.text(g,{stroke:palette.gold,line:1.2,which:'heater'});
      deck(g,t);g.restore();
    }
    function ocean(t,{alpha=.4,horizon=land.horizon+14}={}){
      BayOcean.drawWaves(g,{time:ctx.reduced?0:t,width:K.width,horizon,bottom:K.height*.98,color:palette.ink,alpha:alpha*.85,
        quiet:(x,y)=>1-.97*(1-ease(-7,25,Math.max(quiet.left-x,x-quiet.right)))*(1-ease(-5,20,Math.max(quiet.top-y,y-quiet.bottom)))});
    }
    function bind(type,fn,options){
      const handler=e=>{
        fn(e);
        if(type==='pointerdown'&&interactiveTarget(e)&&e.button===0&&e.target.setPointerCapture)e.target.setPointerCapture(e.pointerId);
      };
      ctx.doc.addEventListener(type,handler,options);cleanupHandlers.push(()=>ctx.doc.removeEventListener(type,handler,options));
    }
    function interactiveTarget(e){return !e.target.closest('input,button,a,textarea,select,.signup-section,.coming-soon');}
    function glow(point,color=palette.gold,size=4){g.save();g.fillStyle=color;g.shadowColor=color;g.shadowBlur=14;g.beginPath();g.arc(...point,size,0,Math.PI*2);g.fill();g.restore();}
    function dispose(){cleanupHandlers.forEach(fn=>fn());sketch.dispose();heat?.dispose();K.cleanup();}
    return {K,g,palette,clear,decor,drawLand,deck,house,ocean,bind,interactiveTarget,glow,dispose,get paths(){prepare();return paths;},get land(){prepare();return land;}};
  }
  window.LineArt={clamp,mix,ease,curve,line,trace,contours,create};
})();

;
/* ---- english-bay-chart.js ---- */
/* OSM coastline, ODbL 1.0. Rebuild: build_english_bay_chart.py. */
window.EnglishBayChart={"source":"OpenStreetMap contributors","license":"https://opendatacommons.org/licenses/odbl/1-0/","chartGuide":"https://jsca.bc.ca/services/chart/","origin":[-123.1602322,49.2749447],"bounds":[-950,-130,450,680],"strokes":[{"kind":"coast","points":[[-950.0,657.933],[-947.841,660.492],[-948.028,663.127],[-946.807,664.833],[-946.621,666.503],[-943.25,666.764],[-942.071,664.817],[-938.802,664.17],[-938.802,665.987],[-937.964,666.744],[-937.207,665.691],[-935.839,665.945],[-936.393,669.799],[-937.788,672.605],[-936.525,674.279],[-936.689,680.0]]},{"kind":"coast","points":[[-735.787,680.0],[-735.775,678.5],[-734.904,677.397],[-733.742,677.784],[-733.393,680.0]]},{"kind":"coast","points":[[-704.451,680.0],[-707.306,673.409],[-711.492,667.468],[-713.517,659.265],[-714.267,658.519],[-714.16,656.548],[-715.856,654.553],[-714.295,650.043],[-711.522,649.974],[-710.11,650.652],[-708.645,648.574],[-708.866,644.536],[-711.503,636.211],[-711.269,633.391],[-709.874,633.141],[-715.088,622.275],[-713.38,622.134],[-714.154,620.522],[-713.055,621.128],[-713.612,619.84],[-713.263,618.175],[-707.646,616.224],[-708.312,614.714],[-709.847,613.857],[-709.141,611.995],[-707.202,610.255],[-707.237,609.35],[-705.42,608.473],[-703.907,608.745],[-703.188,607.847],[-703.766,606.09],[-705.524,604.498],[-705.608,603.045],[-702.964,598.799],[-701.93,599.012],[-701.378,598.35],[-701.534,597.043],[-703.989,593.503],[-703.169,593.118],[-703.101,590.413],[-704.359,589.722],[-707.396,583.954],[-706.809,583.075],[-704.335,583.432],[-703.201,577.741],[-701.006,577.405],[-701.364,575.695],[-700.327,573.494],[-700.722,571.313],[-699.922,569.751],[-700.262,567.702],[-697.111,563.933],[-696.434,563.964],[-695.111,560.75],[-695.273,558.535],[-692.773,558.218],[-689.174,560.283],[-687.63,559.761],[-686.988,558.511],[-688.083,557.746],[-688.225,556.803],[-687.287,555.878],[-687.719,554.236],[-683.692,551.926],[-684.5,549.851],[-683.706,548.377],[-682.162,549.485],[-682.589,550.863],[-681.447,550.163],[-681.435,549.232],[-678.652,550.662],[-677.348,550.059],[-678.518,551.366],[-675.573,552.872],[-675.936,555.014],[-672.765,553.848],[-667.899,557.065],[-667.378,555.099],[-666.002,555.041],[-664.478,557.884],[-662.638,556.418],[-662.494,559.273],[-661.08,559.185],[-660.159,562.748],[-661.512,564.538],[-661.68,571.913],[-661.08,573.931],[-661.555,574.929],[-661.075,577.19],[-659.199,579.841],[-656.856,580.451],[-655.478,580.02],[-655.16,578.893],[-652.741,576.876],[-648.976,576.367],[-647.916,577.137],[-647.115,576.38],[-645.39,577.528],[-645.032,579.917],[-644.751,578.352],[-643.289,577.61],[-642.106,578.308],[-642.577,582.084],[-637.0,583.442],[-636.781,579.339],[-635.686,576.774],[-634.11,576.151],[-631.318,578.727],[-628.994,578.973],[-629.059,581.115],[-628.227,582.793],[-624.331,586.227],[-623.818,587.865],[-621.137,588.584],[-619.299,590.146],[-615.82,596.045],[-615.466,598.03],[-614.264,599.933],[-613.347,599.631],[-612.438,602.161],[-612.647,603.649],[-613.608,603.981],[-613.002,608.865],[-615.566,619.454],[-614.975,620.691],[-615.778,626.233],[-616.95,628.275],[-616.566,629.664],[-619.508,634.547],[-619.193,635.735],[-615.273,637.133],[-612.998,635.77],[-611.86,631.204],[-610.377,631.309],[-609.515,630.17],[-609.292,626.917],[-610.211,625.025],[-608.658,624.593],[-607.984,623.571],[-606.462,623.483],[-603.802,626.044],[-601.833,625.397],[-600.477,625.79],[-597.45,623.553],[-593.967,622.784],[-593.171,623.675],[-591.569,622.216],[-590.371,625.178],[-587.483,624.628],[-585.252,627.258],[-584.674,628.595],[-586.005,630.867],[-585.795,632.536],[-587.439,634.625],[-587.274,636.556],[-584.333,641.065],[-581.872,649.448],[-578.824,653.716],[-575.345,655.346],[-561.51,654.462],[-556.746,655.809],[-553.43,652.792],[-550.77,652.512],[-544.329,644.403],[-547.666,643.244],[-545.45,641.327],[-542.649,642.725],[-541.709,638.004],[-536.91,634.197],[-536.318,632.525],[-533.622,631.986],[-531.173,634.382],[-531.17,636.084],[-528.58,636.783],[-526.784,631.308],[-523.54,631.4],[-519.2,632.868],[-515.91,632.379],[-512.411,633.428],[-505.462,632.943],[-496.661,635.756],[-481.51,645.781],[-477.346,647.503],[-475.981,649.428],[-476.924,652.313],[-467.508,655.395],[-467.782,656.228],[-463.204,660.955],[-458.095,660.685],[-452.236,662.285],[-451.799,661.5],[-450.838,662.46],[-449.169,662.605],[-447.917,661.409],[-446.465,662.388],[-443.805,662.419],[-440.641,661.011],[-439.335,658.982],[-436.927,658.369],[-430.167,653.578],[-429.108,652.734],[-428.341,649.922],[-424.114,648.61],[-421.519,645.121],[-419.358,643.678],[-416.442,642.172],[-411.854,641.703],[-406.226,643.343],[-402.397,640.976],[-399.412,637.76],[-397.385,634.258],[-389.833,631.848],[-376.074,632.435],[-370.911,633.818],[-366.767,637.006],[-362.959,638.124],[-357.751,643.829],[-355.007,644.835],[-352.375,643.717],[-350.416,644.724],[-348.064,643.381],[-342.581,649.771],[-341.467,653.614],[-334.058,657.786],[-329.241,656.427],[-327.205,655.002],[-325.912,652.509],[-323.442,650.166],[-320.13,651.051],[-316.605,648.892],[-314.738,648.628],[-303.854,652.408],[-297.455,649.704],[-296.199,648.664],[-295.728,647.167],[-292.689,647.369],[-288.979,642.196],[-287.999,636.813],[-280.579,629.333],[-277.149,629.543],[-272.81,631.99],[-271.34,633.947],[-268.68,634.087],[-250.647,628.94],[-245.513,623.828],[-234.17,607.451],[-224.93,600.6],[-220.592,601.11],[-198.471,598.782],[-190.524,599.617],[-182.235,598.397],[-179.324,596.837],[-163.702,583.568],[-157.395,582.931],[-155.177,585.729],[-153.08,584.287],[-146.549,576.47],[-145.928,571.362],[-145.214,571.762],[-145.438,578.846],[-140.672,578.651],[-140.994,577.652],[-139.775,579.334],[-138.044,579.907],[-133.556,578.144],[-125.366,572.956],[-115.637,571.878],[-110.278,570.17],[-94.211,560.795],[-87.227,553.465],[-67.652,528.526],[-59.785,523.708],[-54.679,522.595],[-34.091,523.264],[-29.659,521.347],[-22.333,520.098],[-13.687,520.174],[-9.785,519.118],[-7.638,519.388],[-1.24,515.982],[-0.093,517.316],[1.728,517.691],[7.114,517.317],[20.844,518.761],[31.539,517.998],[35.52,516.639],[37.376,512.694],[38.902,517.413],[41.915,517.901],[45.867,516.777],[48.8,515.234],[50.764,513.26],[54.043,508.166],[64.15,485.939],[64.778,482.895],[61.333,478.4],[61.921,478.269],[66.109,481.925],[70.027,480.746],[73.371,477.419],[77.449,470.647],[77.615,467.623],[76.486,467.268],[75.677,467.79],[76.238,466.963],[77.535,466.846],[83.574,469.347],[87.376,472.161],[89.94,475.33],[91.762,476.04],[96.393,474.782],[104.362,468.944],[109.688,466.359],[123.915,465.594],[132.854,470.003],[137.421,467.272],[138.645,466.54],[137.62,464.938],[132.646,459.868],[124.723,455.18],[120.24,454.56],[119.932,453.474],[122.05,452.292],[126.39,452.712],[131.43,455.3],[134.278,455.909],[138.557,454.96],[141.352,455.635],[143.998,459.143],[146.369,457.542],[145.157,449.033],[147.465,443.688],[147.95,430.193],[149.209,424.947],[148.16,422.5],[150.683,419.405],[153.707,418.734],[157.679,420.541],[161.715,415.32],[167.651,409.613],[173.754,406.704],[182.434,405.137],[188.986,402.228],[205.543,388.68],[211.42,385.875],[212.785,383.379],[214.295,383.023],[214.7,381.658],[212.615,379.123],[212.398,377.373],[215.136,381.375],[216.9,380.72],[256.605,358.295],[258.065,360.566],[263.158,361.744],[264.579,359.88],[266.426,354.706],[269.974,351.532],[277.058,347.108],[283.747,344.438],[285.388,341.113],[294.845,336.186],[298.489,336.04],[300.189,339.915],[300.036,348.156],[298.402,357.021],[296.796,361.574],[296.416,377.706],[299.028,381.006],[303.856,384.555],[305.263,378.302],[305.001,366.817],[305.519,362.854],[304.778,362.486],[305.418,359.757],[309.826,358.432],[316.714,357.753],[322.589,357.659],[324.868,358.327],[326.182,357.624],[326.315,350.923],[327.044,350.163],[328.245,352.859],[332.606,356.661],[338.027,357.036],[338.978,376.872],[339.704,374.973],[340.206,367.431],[339.56,359.086],[341.422,357.437],[344.643,357.615],[345.787,378.951],[349.517,379.986],[349.713,388.396],[351.478,388.448],[351.363,380.124],[354.181,380.093],[354.357,389.786],[357.554,389.517],[359.12,391.284],[371.784,391.447],[374.017,389.974],[373.624,379.51],[369.598,379.706],[369.256,357.463],[374.464,357.183],[375.71,384.874],[376.648,388.245],[375.74,391.6],[376.443,414.244],[378.597,417.736],[378.888,420.859],[380.755,418.103],[381.315,415.305],[380.755,382.573],[409.519,381.748],[412.711,382.308],[416.071,381.58],[421.391,382.308],[425.759,381.524],[426.039,382.364],[440.405,383.259],[440.629,383.851],[447.162,383.529],[447.826,387.632],[450.0,391.954]]},{"kind":"coast","points":[[450.0,144.537],[446.862,145.877],[446.439,130.191],[386.229,155.724],[378.743,139.48],[379.261,135.846],[380.671,134.395],[383.609,133.06],[410.958,121.989],[416.905,114.72],[416.514,113.566],[417.951,109.636],[417.723,107.265],[407.23,104.569],[404.599,108.144],[401.495,119.2],[397.41,120.868],[396.054,119.937],[395.902,110.61],[394.477,106.37],[385.915,105.714],[381.977,104.371],[375.986,103.805],[372.48,106.195],[372.259,112.4],[370.373,114.261],[368.791,113.97],[367.353,111.802],[365.515,111.024],[355.724,113.946],[348.313,117.117],[343.741,116.869],[334.152,112.957],[332.094,113.079],[330.935,113.737],[324.868,124.343],[325.605,121.232],[320.846,118.634],[319.655,118.71],[317.039,120.327],[317.448,120.899],[310.942,124.865],[299.077,130.588],[299.532,131.582],[295.423,133.449],[295.285,134.767],[301.825,144.762],[287.038,150.152],[284.874,151.514],[285.364,152.685],[284.241,153.115],[283.595,152.147],[277.779,155.806],[274.548,152.342],[269.409,149.935],[269.409,149.249],[264.218,149.904],[254.566,153.899],[249.502,157.418],[240.744,165.166],[239.78,164.929],[239.751,163.348],[236.317,159.937],[231.403,156.458],[225.137,155.818],[218.913,158.734],[207.91,169.525],[215.34,177.092],[213.981,178.45],[213.079,177.685],[205.725,181.874],[200.812,186.6],[193.479,179.088],[192.828,179.728],[192.424,179.337],[188.904,182.875],[188.199,182.216],[183.836,186.458],[183.032,185.647],[179.483,190.064],[173.12,194.914],[173.339,198.498],[170.64,201.804],[167.42,203.718],[163.471,201.767],[160.584,202.615],[159.402,203.883],[161.11,210.337],[163.522,214.835],[166.527,218.062],[169.179,219.559],[175.708,220.319],[181.94,219.012],[190.372,226.41],[195.008,227.448],[197.86,225.712],[201.553,217.928],[205.084,212.776],[208.522,210.542],[211.471,210.271],[213.951,212.116],[218.527,221.12],[222.935,225.705],[230.318,228.55],[232.786,228.733],[237.523,227.627],[237.708,202.347],[236.418,201.299],[236.911,199.685],[234.044,197.188],[233.039,193.025],[235.85,190.671],[242.244,190.325],[245.197,191.597],[247.542,194.048],[250.182,197.862],[254.568,207.877],[253.827,209.654],[248.888,211.365],[246.919,213.59],[240.89,214.359],[239.018,221.865],[240.078,222.644],[240.156,224.445],[241.781,226.541],[244.332,225.946],[246.201,226.559],[250.681,232.016],[254.686,234.632],[256.602,234.405],[261.598,230.832],[263.65,230.111],[268.957,230.972],[278.725,230.759],[283.262,240.501],[283.782,246.175],[285.935,252.713],[284.722,256.179],[282.366,259.682],[279.457,258.796],[275.774,255.381],[275.047,252.906],[273.108,250.444],[268.9,247.495],[260.387,247.969],[255.229,249.141],[251.278,250.794],[233.271,262.062],[228.377,267.218],[220.62,277.789],[219.635,277.998],[218.567,277.106],[214.805,276.238],[211.174,276.018],[200.618,278.263],[197.633,282.992],[194.545,285.103],[191.931,285.762],[189.263,289.597],[184.533,299.306],[185.552,300.369],[185.338,301.879],[183.323,302.518],[179.977,308.067],[168.553,316.68],[160.798,320.984],[161.225,325.482],[160.119,332.394],[155.468,342.821],[154.02,348.705],[149.597,354.485],[144.345,364.088],[139.063,370.203],[134.696,379.849],[132.36,381.834],[126.091,384.334],[124.643,386.301],[123.037,391.21],[114.69,390.271],[109.777,387.984],[105.104,387.538],[95.773,384.916],[91.569,382.35],[85.684,381.663],[72.726,377.55],[66.681,376.507],[62.996,373.292],[56.046,369.546],[52.598,364.641],[50.617,363.725],[50.55,354.062],[48.815,351.015],[43.903,348.442],[39.913,344.877],[37.342,340.136],[33.724,336.329],[31.58,335.931],[28.043,337.048],[26.954,336.475],[26.597,332.591],[27.972,327.31],[27.884,322.968],[26.414,312.089],[25.624,309.613],[24.712,309.289],[25.436,305.13],[22.408,291.192],[23.118,289.568],[23.019,283.216],[21.622,271.92],[19.795,268.869],[16.42,267.935],[10.119,264.275],[9.147,262.589],[9.355,260.957],[11.316,258.341],[12.675,253.545],[11.642,251.085],[12.852,248.77],[12.514,244.453],[15.061,231.676],[21.821,224.245],[28.107,225.292],[35.216,227.601],[38.024,227.351],[40.127,225.657],[42.884,221.454],[47.056,212.438],[47.794,205.882],[48.753,204.071],[53.142,201.156],[56.046,200.176],[61.393,201.398],[63.722,198.738],[66.013,190.114],[67.413,177.893],[72.398,170.137],[79.506,162.488],[82.615,157.451],[87.678,152.03],[85.926,150.325],[87.921,151.739],[91.835,149.934],[93.592,147.7],[93.068,147.328],[94.596,147.196],[97.361,144.693],[99.934,145.015],[109.339,135.141],[110.105,130.563],[109.576,116.863],[106.846,95.766],[104.911,95.098],[104.827,93.435],[111.045,89.363],[113.126,86.13],[121.439,66.886],[123.772,63.931],[124.067,58.764],[124.848,59.022],[124.748,61.211],[126.414,62.113],[129.741,59.112],[130.63,55.637],[130.145,47.588],[133.354,46.725],[134.731,47.572],[135.774,46.901],[136.389,42.846],[136.0,39.573],[135.265,39.007],[139.136,38.141],[141.33,38.904],[142.524,37.839],[143.069,35.379],[142.298,29.261],[145.29,27.236],[146.424,25.067],[147.131,24.843],[147.238,25.665],[146.116,27.179],[148.079,27.855],[150.949,26.877],[153.587,24.396],[157.821,12.892],[157.628,9.845],[156.055,9.054],[157.313,6.203],[158.813,6.456],[160.724,4.723],[164.25,6.491],[168.479,2.369],[165.861,-0.245],[167.598,-2.205],[166.772,-3.325],[166.977,-4.602],[168.417,-5.288],[169.773,-4.374],[170.85,-5.539],[170.75,-6.535],[173.077,-8.841],[175.93,-6.698],[178.59,-9.02],[177.464,-11.798],[180.493,-15.601],[179.675,-15.751],[179.617,-17.041],[183.819,-20.795],[184.679,-19.961],[187.403,-22.929],[189.275,-23.343],[191.273,-22.497],[193.239,-24.461],[191.548,-26.183],[197.303,-31.841],[196.486,-33.26],[197.09,-34.541],[198.869,-34.655],[202.371,-31.106],[211.732,-40.288],[212.836,-40.328],[215.12,-42.541],[224.445,-42.992],[226.49,-41.469],[224.219,-39.19],[232.204,-30.036],[233.689,-31.346],[239.088,-30.767],[246.714,-38.68],[248.272,-37.162],[251.043,-39.87],[253.617,-38.276],[256.149,-39.759],[256.842,-39.027],[257.583,-39.843],[260.638,-38.718],[262.242,-37.043],[262.552,-34.793],[263.663,-33.776],[264.258,-31.574],[264.279,-22.723],[266.373,-20.96],[266.967,-18.653],[267.97,-17.905],[271.772,-16.369],[276.273,-16.118],[281.618,-18.014],[287.698,-23.328],[292.899,-23.698],[297.62,-23.016],[302.759,-19.353],[305.107,-19.146],[308.252,-17.765],[319.972,-9.297],[320.232,-8.173],[325.473,-8.55],[326.225,-4.839],[330.471,-5.51],[331.845,-7.682],[332.647,-6.725],[334.659,-7.358],[334.998,-4.812],[336.592,-3.288],[336.177,-1.18],[337.636,-0.126],[336.976,0.659],[337.097,3.898],[337.835,9.097],[338.364,9.246],[341.37,9.04],[342.764,7.811],[347.443,8.612],[351.166,6.847],[366.2,6.627],[370.78,5.686],[370.945,-9.02],[374.685,-18.743],[374.667,-25.116],[373.507,-26.939],[353.138,-27.324],[352.354,-28.572],[351.127,-28.536],[349.647,-26.837],[346.487,-26.583],[345.571,-27.42],[346.174,-29.979],[345.296,-31.809],[342.229,-31.989],[341.674,-26.282],[335.368,-25.999],[332.805,-25.201],[329.405,-26.265],[327.333,-29.255],[322.737,-32.052],[318.768,-30.276],[316.851,-30.769],[317.317,-32.581],[304.323,-36.334],[304.148,-37.179],[302.373,-37.301],[300.94,-35.582],[297.278,-36.553],[294.767,-39.094],[293.242,-38.796],[292.433,-40.602],[285.188,-45.808],[282.185,-48.814],[279.256,-50.279],[277.278,-53.612],[275.813,-53.819],[274.689,-55.067],[275.048,-56.739],[270.305,-61.019],[269.923,-69.867],[269.418,-71.116],[267.595,-72.278],[257.199,-71.773],[255.418,-70.372],[253.407,-64.088],[252.499,-63.317],[249.055,-63.088],[242.678,-67.261],[239.058,-66.98],[237.096,-65.808],[235.712,-71.068],[233.006,-73.064],[229.552,-72.575],[224.645,-67.968],[210.777,-67.48],[209.917,-68.144],[203.966,-67.881],[203.167,-67.043],[200.633,-67.009],[197.904,-69.745],[193.205,-69.905],[192.307,-73.098],[189.099,-76.381],[185.892,-76.977],[184.73,-76.272],[181.525,-71.209],[177.762,-70.504],[174.683,-64.983],[172.148,-65.973],[170.357,-64.22],[170.277,-63.314],[171.775,-59.661],[175.075,-60.452],[179.665,-63.524],[188.223,-64.15],[191.394,-65.656],[192.777,-65.493],[192.978,-64.698],[192.166,-64.103],[192.326,-58.79],[193.519,-57.492],[193.613,-53.356],[185.584,-43.369],[186.402,-42.187],[184.611,-39.8],[183.384,-40.802],[174.158,-28.628],[169.992,-24.69],[169.216,-25.317],[166.762,-22.431],[167.272,-21.715],[165.589,-19.361],[164.033,-18.566],[155.638,-19.179],[154.978,-18.375],[152.051,-20.697],[152.9,-21.824],[152.276,-24.359],[150.748,-24.25],[150.435,-25.42],[151.211,-25.755],[151.292,-26.976],[149.692,-30.096],[149.316,-32.93],[151.412,-36.931],[151.027,-38.868],[152.304,-40.416],[153.403,-44.599],[150.264,-48.261],[148.423,-47.096],[148.186,-44.44],[145.6,-42.01],[143.52,-41.648],[141.251,-39.211],[138.285,-39.202],[136.402,-36.85],[134.485,-31.769],[132.498,-21.493],[134.063,-11.934],[135.477,-11.022],[136.182,-8.129],[141.459,-6.864],[141.962,-6.077],[139.201,0.295],[136.685,0.359],[131.113,11.53],[131.92,13.73],[131.34,15.547],[127.763,21.712],[129.149,21.9],[128.692,23.385],[129.7,23.656],[127.082,24.241],[116.165,35.11],[105.148,39.122],[101.631,39.388],[98.543,38.443],[97.232,37.404],[94.709,30.862],[92.455,29.738],[89.821,29.529],[88.89,29.694],[86.681,32.763],[81.258,35.131],[80.588,37.779],[80.929,39.698],[84.386,41.502],[83.689,42.336],[80.529,42.502],[79.013,41.081],[78.286,37.856],[76.86,35.918],[71.179,29.567],[69.501,28.576],[58.909,28.459],[53.638,26.933],[51.792,24.474],[47.841,14.583],[32.969,-7.972],[31.654,-13.299],[26.288,-13.76],[15.658,-11.021],[5.497,-12.116],[2.245,-8.552],[-1.892,-5.782],[-3.025,-6.639],[-5.659,-6.526],[-11.333,-8.556],[-19.44,-7.541],[-27.142,-9.538],[-29.34,-12.527],[-33.486,-15.889],[-44.99,-23.382],[-67.857,-32.412],[-75.114,-32.824],[-97.97,-30.993],[-106.407,-29.413],[-108.408,-28.238],[-124.523,-27.802],[-127.834,-26.16],[-136.443,-24.316],[-148.162,-22.92],[-151.101,-21.384],[-153.735,-17.355],[-159.183,-17.276],[-165.27,-15.807],[-169.538,-15.98],[-178.136,-14.646],[-183.132,-14.976],[-187.176,-17.556],[-200.424,-21.569],[-209.605,-23.183],[-225.343,-23.249],[-231.707,-20.041],[-235.833,-16.858],[-237.386,-14.524],[-238.041,-9.325],[-237.507,-8.487],[-235.318,-8.531],[-235.881,-7.166],[-238.329,-6.958],[-239.812,-7.707],[-241.343,-7.251],[-248.39,-2.944],[-250.604,0.492],[-248.505,2.367],[-247.879,4.429],[-250.884,8.222],[-249.489,5.103],[-251.015,3.957],[-252.245,3.56],[-259.329,5.325],[-259.826,7.435],[-261.309,6.905],[-265.439,8.498],[-270.864,11.945],[-273.061,14.437],[-271.936,16.088],[-272.492,16.928],[-273.743,14.408],[-285.372,9.976],[-297.48,6.867],[-323.066,4.359],[-326.618,5.444],[-328.893,7.299],[-331.693,12.146],[-332.237,15.46],[-336.175,15.0],[-341.676,16.293],[-344.292,18.971],[-344.971,22.003],[-353.13,20.292],[-359.295,19.94],[-363.262,21.683],[-366.563,26.557],[-374.186,23.861],[-381.339,23.153],[-385.687,26.189],[-385.867,27.955],[-389.931,27.283],[-393.151,28.359],[-394.07,29.549],[-393.781,30.459],[-396.121,29.759],[-399.609,30.127],[-401.139,31.841],[-401.148,33.753],[-405.125,30.861],[-408.804,29.811],[-415.144,29.911],[-416.565,30.905],[-416.172,31.784],[-420.328,29.995],[-423.8,29.584],[-428.682,31.014],[-435.999,34.798],[-438.746,37.581],[-438.361,39.0],[-441.275,38.263],[-444.923,38.534],[-464.462,41.777],[-480.669,45.131],[-481.838,45.49],[-482.902,47.184],[-483.164,46.299],[-482.456,45.315],[-487.161,41.514],[-490.616,40.238],[-496.39,42.165],[-497.199,43.158],[-496.372,44.484],[-503.061,43.38],[-510.204,45.096],[-522.105,46.041],[-533.308,49.571],[-548.744,48.464],[-566.234,43.318],[-576.134,38.063],[-581.715,33.791],[-596.907,17.675],[-602.94,8.157],[-626.69,-6.906],[-629.777,-9.738],[-636.67,-19.99],[-652.465,-32.602],[-655.043,-32.959],[-657.166,-34.998],[-659.328,-35.345],[-662.096,-38.073],[-665.227,-39.733],[-664.798,-41.613],[-669.952,-53.925],[-669.814,-56.659],[-673.91,-71.192],[-676.195,-74.802],[-679.221,-84.202],[-678.414,-88.16],[-679.031,-95.428],[-680.069,-99.044],[-679.642,-100.498],[-676.703,-101.487],[-670.646,-106.678],[-669.282,-109.451],[-668.397,-114.191],[-666.324,-116.063],[-666.335,-130.0]]},{"kind":"coast","points":[[450.0,388.855],[448.645,381.451],[448.966,380.287],[450.0,380.261]]},{"kind":"coast","points":[[450.0,381.383],[450.0,384.343]]},{"kind":"coast","points":[[-751.135,657.454],[-749.283,658.409],[-749.329,661.746],[-749.751,662.637],[-751.459,662.973],[-754.429,664.934],[-756.445,661.381],[-754.486,658.064],[-753.152,658.619],[-751.135,657.454]]},{"kind":"coast","points":[[-736.296,663.401],[-734.996,663.896],[-734.564,664.893],[-734.193,667.232],[-735.089,668.44],[-734.48,672.502],[-737.471,677.411],[-738.161,677.256],[-738.406,676.05],[-737.524,672.285],[-739.011,668.716],[-739.144,665.682],[-736.296,663.401]]},{"kind":"coast","points":[[27.987,338.044],[28.114,338.468],[26.973,338.41],[27.197,337.575],[27.987,338.044]]},{"kind":"coast","points":[[28.35,337.725],[28.533,337.922],[28.398,338.254],[27.966,337.824],[28.35,337.725]]},{"kind":"coast","points":[[321.048,-29.011],[325.2,-28.099],[327.137,-25.905],[323.488,-25.001],[319.954,-26.417],[318.846,-27.575],[320.794,-28.25],[321.048,-29.011]]},{"kind":"echo","band":7,"points":[[-722.632,653.389],[-718.225,669.383],[-712.805,678.0]]},{"kind":"echo","band":7,"points":[[448.0,373.267],[441.692,376.479],[427.006,374.636],[382.425,375.549],[380.53,353.689],[376.623,350.524],[368.881,350.473],[364.343,352.477],[362.273,356.986],[362.6,379.877],[364.487,384.352],[362.108,384.322],[359.076,375.089],[352.692,373.109],[351.697,356.792],[349.321,352.399],[344.761,350.331],[335.183,349.744],[332.176,345.18],[327.854,343.21],[322.083,345.051],[319.316,350.849],[306.482,352.115],[307.189,339.949],[306.048,334.95],[300.546,329.349],[292.165,329.719],[266.451,345.483],[259.756,352.179],[252.919,352.344],[217.638,372.297],[214.625,370.519],[208.616,371.482],[205.617,375.634],[205.987,380.841],[185.298,396.206],[170.743,400.385],[162.799,404.567],[155.468,411.956],[147.009,413.447],[141.517,420.292],[140.381,442.436],[138.33,448.138],[134.251,448.745],[122.724,445.325],[118.185,446.293],[113.777,450.14],[112.969,452.753],[114.583,458.706],[105.182,460.63],[93.259,468.466],[87.54,463.579],[80.214,460.379],[76.436,459.782],[71.692,461.64],[69.275,464.647],[69.242,470.44],[67.304,473.775],[60.643,471.284],[55.734,474.199],[54.29,479.546],[57.055,484.651],[50.297,500.247],[44.033,509.832],[37.834,505.709],[32.637,507.542],[30.516,511.028],[20.934,511.671],[-2.74,509.145],[-8.407,512.161],[-24.096,513.324],[-35.325,516.318],[-54.674,515.595],[-61.936,517.047],[-73.159,524.204],[-98.572,555.282],[-113.0,563.705],[-126.657,566.076],[-137.025,572.048],[-141.838,565.473],[-148.785,564.972],[-152.498,568.315],[-153.232,573.895],[-155.192,576.438],[-162.41,576.043],[-167.747,577.855],[-184.72,591.787],[-226.864,593.872],[-240.043,603.642],[-254.305,622.705],[-268.414,626.732],[-276.721,622.556],[-283.213,622.847],[-293.832,632.943],[-296.157,640.193],[-302.069,644.246],[-317.585,641.961],[-326.708,643.941],[-333.552,650.091],[-344.07,637.632],[-354.38,637.139],[-357.789,633.405],[-369.1,627.056],[-389.534,624.854],[-401.773,628.804],[-407.103,635.756],[-417.154,635.208],[-422.57,637.459],[-445.237,654.894],[-460.478,653.67],[-462.948,650.084],[-469.378,647.417],[-472.769,642.207],[-494.171,629.214],[-503.598,626.196],[-523.342,624.403],[-539.927,626.527],[-552.245,637.95],[-554.003,640.27],[-554.272,645.152],[-558.581,648.016],[-574.161,648.171],[-579.532,635.442],[-577.69,628.123],[-580.9,621.136],[-589.713,615.467],[-602.076,618.091],[-607.62,616.297],[-605.506,603.135],[-606.759,597.264],[-613.896,585.696],[-621.922,578.796],[-623.224,575.01],[-633.698,569.163],[-640.147,571.422],[-646.619,569.398],[-654.659,570.364],[-653.226,561.783],[-657.154,552.068],[-663.249,548.605],[-668.649,548.291],[-675.738,543.247],[-686.061,541.785],[-690.17,544.879],[-693.96,551.213],[-700.501,553.88],[-702.261,559.369],[-707.106,566.232],[-707.855,572.751],[-714.308,582.852],[-710.157,596.571],[-712.515,604.853],[-721.697,619.968],[-721.875,624.457],[-718.046,632.191],[-716.716,643.525],[-720.051,645.947],[-722.632,653.389]]},{"kind":"echo","band":7,"points":[[-673.255,-119.165],[-676.165,-111.318],[-684.527,-105.511],[-687.045,-98.465],[-685.885,-82.057],[-670.929,-35.672],[-662.49,-29.1],[-655.36,-25.936],[-641.849,-15.156],[-630.591,-1.094],[-608.142,13.16],[-601.585,22.882],[-580.389,43.621],[-568.272,50.015],[-548.794,55.464],[-531.667,56.376],[-520.399,52.91],[-502.381,50.38],[-496.132,51.48],[-490.257,47.982],[-485.809,53.552],[-480.775,53.853],[-477.728,51.721],[-462.923,48.656],[-444.076,45.49],[-437.279,45.916],[-434.479,44.825],[-431.687,40.386],[-423.268,36.584],[-416.478,38.777],[-410.181,36.69],[-401.118,40.753],[-388.198,34.547],[-383.82,34.649],[-379.331,30.078],[-365.868,33.522],[-362.778,32.594],[-358.411,26.971],[-343.85,28.913],[-338.828,25.651],[-337.629,22.24],[-331.682,22.438],[-327.31,20.432],[-322.238,11.337],[-298.727,13.774],[-287.495,16.658],[-271.676,23.88],[-267.385,21.851],[-265.025,16.335],[-261.283,14.398],[-255.827,13.104],[-249.969,15.162],[-245.726,12.955],[-241.381,7.108],[-241.616,0.848],[-230.634,-2.475],[-228.116,-8.274],[-229.716,-12.736],[-223.679,-16.249],[-202.008,-14.74],[-183.958,-8.025],[-177.913,-7.65],[-153.634,-10.356],[-150.645,-11.074],[-145.885,-16.111],[-122.654,-20.915],[-107.338,-21.32],[-97.029,-24.055],[-75.294,-25.738],[-69.163,-25.392],[-47.728,-16.9],[-29.153,-2.833],[-20.868,-0.688],[-12.018,-1.393],[-1.892,1.218],[1.893,0.192],[7.954,-4.529],[16.414,-4.062],[25.997,-6.437],[41.708,17.977],[48.4,31.577],[56.296,34.953],[67.373,35.687],[74.875,46.948],[79.483,49.423],[83.589,49.48],[88.973,47.132],[91.244,40.741],[95.663,44.823],[101.6,46.388],[116.047,42.91],[121.686,39.774],[135.626,27.382],[138.615,12.172],[141.252,6.886],[145.602,3.129],[148.957,-6.32],[146.335,-12.051],[140.528,-15.496],[139.561,-21.535],[142.334,-32.285],[143.986,-22.44],[147.7,-15.214],[153.027,-11.652],[165.082,-11.676],[160.792,-7.881],[159.177,-1.99],[152.728,0.914],[150.91,3.375],[149.059,8.811],[150.279,12.792],[148.326,17.952],[141.216,20.389],[136.294,25.663],[135.557,31.654],[129.62,34.868],[128.391,40.661],[123.273,46.254],[123.426,51.741],[117.799,55.648],[116.889,61.218],[106.889,82.887],[98.203,91.171],[97.876,96.176],[100.167,100.074],[102.637,117.887],[103.0,131.374],[97.461,137.621],[80.05,146.52],[79.037,150.926],[61.255,174.565],[58.207,193.145],[50.689,194.6],[43.11,199.93],[40.146,210.653],[35.224,220.491],[19.976,217.492],[11.084,225.261],[7.584,231.39],[5.32,254.224],[2.133,261.67],[4.599,268.68],[14.984,274.859],[15.506,292.356],[20.902,323.497],[19.602,332.848],[21.078,342.185],[25.975,345.388],[31.704,344.422],[35.144,350.001],[43.542,356.033],[44.709,367.479],[51.454,374.829],[62.708,382.27],[89.809,389.165],[92.783,391.245],[113.295,397.131],[122.452,398.318],[127.059,396.939],[131.035,389.898],[139.928,384.499],[144.924,374.181],[160.149,352.086],[166.518,335.548],[168.193,325.23],[185.063,312.877],[191.605,304.996],[195.111,293.487],[205.764,283.982],[223.723,284.063],[237.803,267.402],[257.166,255.87],[266.969,254.337],[272.334,262.121],[279.241,266.368],[283.114,266.674],[287.008,264.922],[290.369,260.648],[292.792,254.131],[292.514,250.322],[289.636,237.398],[284.302,226.529],[279.037,223.69],[263.875,223.095],[255.503,226.882],[248.943,220.109],[258.759,214.621],[261.563,208.135],[255.937,193.878],[250.256,186.759],[245.013,183.896],[238.283,183.308],[232.197,184.7],[226.38,190.867],[226.838,198.149],[230.572,204.898],[230.239,221.411],[224.797,217.857],[218.114,206.256],[212.607,203.364],[207.312,203.582],[201.724,206.424],[192.989,219.553],[184.646,212.556],[172.658,213.001],[169.24,210.791],[177.065,205.525],[180.509,198.018],[190.735,189.51],[192.867,188.489],[198.045,193.03],[203.511,193.059],[209.726,187.645],[218.915,183.415],[222.339,177.026],[217.81,169.636],[223.226,164.313],[228.734,162.977],[234.961,170.006],[240.451,172.16],[244.115,171.442],[258.162,159.924],[265.9,156.726],[269.447,157.263],[274.144,161.788],[279.117,162.677],[287.867,159.223],[291.485,155.895],[306.107,150.3],[308.746,143.715],[304.702,136.273],[319.023,128.137],[322.271,130.843],[328.225,130.485],[335.084,120.887],[343.527,123.866],[349.802,123.957],[363.648,118.7],[367.507,120.92],[373.614,120.466],[378.395,115.889],[379.53,111.125],[388.95,112.969],[389.901,123.08],[375.734,129.356],[372.565,133.619],[371.689,139.761],[377.877,155.191],[383.627,162.222],[388.939,162.178],[439.718,140.631],[440.46,148.708],[444.296,152.389],[448.0,152.656]]},{"kind":"echo","band":7,"points":[[189.544,-34.029],[185.699,-29.792],[181.732,-27.397],[186.753,-33.262],[189.68,-35.025],[189.544,-34.029]]},{"kind":"echo","band":7,"points":[[192.905,-40.135],[200.244,-51.112],[199.897,-60.166],[224.901,-60.973],[230.396,-63.286],[235.298,-59.043],[241.218,-60.117],[245.939,-56.82],[251.03,-56.071],[257.029,-57.981],[261.281,-65.098],[262.919,-65.169],[264.05,-57.876],[270.213,-49.62],[288.928,-33.283],[294.032,-30.629],[285.147,-29.846],[278.009,-24.015],[273.494,-23.171],[271.249,-26.029],[270.224,-36.216],[264.459,-44.583],[257.364,-46.84],[248.37,-46.34],[241.724,-43.589],[236.796,-38.333],[234.136,-38.344],[231.373,-46.485],[225.015,-49.969],[213.908,-49.58],[202.204,-40.748],[197.143,-41.82],[192.905,-40.135]]},{"kind":"echo","band":7,"points":[[303.755,-29.208],[311.184,-26.806],[314.287,-22.037],[301.846,-28.639],[303.755,-29.208]]},{"kind":"echo","band":7,"points":[[328.68,-18.863],[367.695,-20.439],[364.199,-10.888],[363.878,-0.454],[344.402,1.2],[342.677,-6.747],[338.916,-12.915],[323.268,-15.541],[316.365,-20.521],[324.103,-18.028],[328.68,-18.863]]},{"kind":"echo","band":7,"points":[[-753.898,651.199],[-758.039,652.033],[-760.503,654.392],[-763.242,663.228],[-759.83,669.387],[-755.814,671.796],[-752.829,671.934],[-746.066,668.54],[-745.153,678.0]]},{"kind":"echo","band":7,"points":[[-726.436,678.0],[-727.834,674.376],[-727.651,663.796],[-731.171,658.033],[-737.899,656.587],[-742.281,658.673],[-743.011,655.301],[-745.987,652.108],[-749.643,650.615],[-753.898,651.199]]},{"kind":"echo","band":7,"points":[[-929.699,678.0],[-928.616,666.836],[-930.548,661.362],[-936.991,657.408],[-941.604,657.554],[-948.0,651.241]]},{"kind":"echo","band":18,"points":[[-755.995,640.329],[-763.623,642.555],[-768.645,646.95],[-774.23,658.61],[-774.112,664.914],[-771.828,671.302],[-766.441,678.0]]},{"kind":"echo","band":18,"points":[[448.0,362.32],[439.536,365.125],[428.965,363.812],[393.085,364.401],[392.247,354.398],[390.061,348.198],[385.795,343.197],[380.017,340.061],[368.29,339.489],[361.984,340.998],[356.895,344.457],[349.863,340.253],[341.246,339.09],[334.623,333.758],[329.359,332.311],[322.388,332.774],[317.642,335.325],[316.064,330.403],[310.503,322.636],[303.779,318.835],[294.597,317.942],[287.954,319.557],[276.643,325.38],[255.258,340.588],[247.127,342.992],[217.312,359.88],[209.327,359.631],[202.674,362.226],[197.806,366.833],[194.873,374.301],[179.503,386.744],[166.01,390.455],[159.907,393.364],[150.468,401.164],[141.236,404.084],[134.209,411.125],[131.079,416.822],[129.795,435.286],[123.784,434.376],[114.137,436.065],[108.599,439.489],[104.105,444.901],[102.586,449.815],[93.683,454.466],[84.423,450.216],[76.362,448.776],[69.909,450.113],[64.549,453.275],[59.232,460.41],[52.345,462.804],[46.936,467.596],[43.759,474.488],[44.702,485.3],[40.463,495.256],[31.39,495.719],[23.149,500.502],[-5.097,498.4],[-16.006,502.216],[-26.866,502.678],[-37.331,505.265],[-54.666,504.595],[-65.315,506.579],[-78.393,514.082],[-103.12,544.425],[-115.289,552.552],[-134.443,557.748],[-142.886,553.621],[-153.274,554.929],[-158.649,558.446],[-162.799,565.121],[-174.103,568.877],[-188.919,581.394],[-199.873,580.837],[-229.902,583.3],[-236.203,586.567],[-249.272,597.657],[-260.055,612.907],[-266.662,614.792],[-276.049,611.577],[-287.35,612.655],[-293.892,617.218],[-302.998,626.863],[-305.242,632.434],[-317.258,630.805],[-332.125,634.631],[-337.796,628.597],[-343.929,625.862],[-350.319,625.58],[-366.254,616.431],[-389.065,613.864],[-402.857,617.11],[-408.669,620.234],[-411.857,623.951],[-424.702,626.179],[-439.71,635.967],[-444.026,641.091],[-448.917,644.042],[-454.685,643.138],[-462.074,638.234],[-465.576,633.885],[-490.257,618.934],[-500.67,615.593],[-526.273,613.315],[-537.152,614.336],[-545.598,617.102],[-559.441,629.63],[-564.166,636.478],[-566.747,636.494],[-566.715,627.38],[-571.86,614.851],[-577.543,609.622],[-586.796,604.86],[-594.619,604.606],[-595.498,596.076],[-600.679,586.133],[-605.405,578.702],[-619.783,563.508],[-633.051,558.182],[-642.71,559.231],[-648.536,545.231],[-653.459,540.934],[-665.042,537.371],[-673.208,532.542],[-682.663,530.407],[-689.761,531.426],[-695.536,534.565],[-700.404,541.259],[-708.716,546.565],[-717.861,563.923],[-719.136,570.488],[-722.363,573.955],[-725.171,581.12],[-724.731,588.802],[-721.807,595.683],[-723.316,601.628],[-732.082,616.342],[-732.795,625.781],[-729.366,633.936],[-728.985,640.024],[-732.252,646.011],[-737.005,645.713],[-746.437,640.056],[-755.995,640.329]]},{"kind":"echo","band":18,"points":[[-697.129,-94.099],[-696.355,-78.686],[-679.889,-29.291],[-649.987,-7.561],[-638.859,6.357],[-616.28,21.044],[-608.937,31.064],[-587.075,52.356],[-571.473,60.539],[-548.873,66.464],[-529.088,67.069],[-517.729,63.704],[-502.316,61.768],[-492.884,61.797],[-483.977,65.152],[-477.432,64.332],[-473.107,62.009],[-460.576,59.472],[-442.745,56.422],[-435.58,56.784],[-428.378,53.978],[-422.639,48.09],[-417.051,49.763],[-410.804,48.865],[-401.071,51.753],[-393.699,50.139],[-375.395,42.287],[-364.777,44.468],[-357.288,42.126],[-353.256,38.487],[-342.088,39.771],[-334.942,36.95],[-331.285,33.358],[-324.732,31.821],[-319.336,28.015],[-315.906,22.85],[-290.832,27.158],[-276.695,34.431],[-270.394,34.805],[-260.203,30.186],[-256.684,25.093],[-248.531,26.067],[-242.576,24.19],[-235.208,17.626],[-230.67,9.497],[-223.247,5.675],[-217.636,-5.249],[-204.499,-4.009],[-185.255,2.898],[-177.561,3.345],[-153.474,0.643],[-145.789,-1.204],[-140.323,-5.611],[-119.717,-10.093],[-105.656,-10.45],[-95.549,-13.153],[-75.467,-14.617],[-71.216,-14.36],[-52.03,-6.714],[-32.313,7.704],[-26.533,9.367],[-1.892,12.218],[5.022,10.837],[11.399,6.942],[20.994,6.398],[40.17,38.874],[48.432,44.164],[61.822,46.77],[64.838,52.193],[70.113,57.182],[81.831,60.608],[88.035,59.804],[95.026,56.258],[106.142,57.181],[97.535,76.69],[92.418,80.396],[87.615,88.139],[86.704,95.483],[89.436,103.96],[92.131,127.343],[75.422,135.708],[70.817,140.541],[65.21,151.449],[51.577,169.336],[48.629,183.616],[40.478,187.7],[34.242,193.422],[31.035,199.257],[29.439,207.159],[17.077,206.881],[11.787,209.217],[1.267,220.005],[-3.148,228.974],[-8.836,263.487],[-5.404,273.691],[4.663,281.664],[4.659,294.186],[9.93,324.327],[9.109,340.71],[11.815,348.117],[16.272,352.884],[25.977,356.276],[32.531,362.395],[35.425,373.379],[44.237,383.131],[56.465,391.327],[111.102,407.91],[127.596,408.623],[133.689,405.725],[139.973,398.082],[148.15,391.807],[169.78,357.4],[178.607,331.608],[193.054,320.437],[201.455,309.894],[203.963,300.482],[211.87,294.154],[219.242,295.997],[228.6,293.923],[235.601,287.925],[244.924,275.795],[260.176,266.454],[261.727,266.067],[268.321,273.067],[274.414,276.304],[285.324,277.45],[294.301,273.156],[300.355,265.261],[303.645,255.934],[299.317,232.007],[293.188,220.042],[286.914,214.73],[279.789,212.716],[271.611,212.843],[271.646,202.192],[268.917,195.348],[262.341,183.802],[254.884,176.848],[260.671,171.576],[265.483,168.547],[274.612,173.525],[281.22,173.474],[291.798,169.496],[298.303,164.991],[312.835,159.002],[317.091,154.299],[319.451,148.411],[319.342,141.244],[325.948,142.311],[333.838,139.954],[340.016,134.044],[352.141,134.705],[362.0,130.785],[360.848,141.623],[364.605,152.569],[373.698,168.646],[379.538,172.434],[386.379,173.723],[393.197,172.321],[432.228,155.766],[440.262,162.623],[448.0,163.688]]},{"kind":"echo","band":18,"points":[[-684.3,-128.0],[-685.712,-117.836],[-692.204,-113.39],[-696.548,-106.678],[-698.008,-97.554],[-697.129,-94.099]]},{"kind":"echo","band":18,"points":[[-918.683,678.0],[-917.627,667.322],[-918.87,659.909],[-922.233,654.161],[-939.132,643.584],[-948.0,640.35]]},{"kind":"echo","band":35,"points":[[-759.235,623.53],[-772.252,627.908],[-782.018,636.454],[-787.134,644.472],[-791.028,655.994],[-790.911,667.519],[-787.163,678.0]]},{"kind":"echo","band":35,"points":[[448.0,345.401],[436.425,347.853],[407.296,346.814],[404.792,339.713],[396.496,329.987],[385.26,323.89],[372.585,322.233],[356.699,325.068],[348.39,322.641],[341.562,318.239],[331.328,315.425],[326.453,315.704],[321.85,309.977],[308.775,302.586],[298.144,300.826],[286.826,302.103],[279.115,304.818],[247.499,325.028],[238.176,328.54],[212.385,343.156],[205.576,343.044],[193.49,347.92],[190.531,350.721],[193.911,341.506],[202.743,334.757],[211.102,325.568],[218.522,312.982],[227.562,312.182],[236.138,309.161],[243.618,304.175],[256.461,288.518],[258.906,287.114],[269.373,292.571],[289.398,293.968],[305.573,285.882],[313.825,275.586],[320.37,258.976],[316.268,228.751],[306.611,209.608],[294.648,199.591],[287.899,197.682],[285.029,189.939],[297.875,185.373],[323.233,172.451],[331.509,163.306],[333.925,157.279],[341.654,155.055],[346.059,151.792],[352.413,166.834],[361.863,180.85],[373.219,188.216],[386.52,190.723],[399.778,187.995],[429.37,175.452],[434.029,178.439],[448.0,180.737]]},{"kind":"echo","band":35,"points":[[-701.301,-128.0],[-712.514,-112.515],[-714.949,-96.148],[-712.538,-73.477],[-706.747,-58.172],[-702.859,-42.001],[-693.736,-19.428],[-682.927,-9.538],[-662.563,4.178],[-650.352,18.884],[-628.626,33.372],[-607.307,57.667],[-597.408,65.855],[-582.644,74.233],[-561.498,81.058],[-536.134,84.457],[-501.488,79.063],[-484.991,82.122],[-472.265,80.528],[-467.52,78.133],[-446.446,74.293],[-432.953,73.58],[-417.615,66.738],[-413.484,66.132],[-400.997,68.753],[-386.663,65.615],[-383.278,63.069],[-374.119,60.588],[-362.801,61.355],[-347.948,56.085],[-339.365,56.551],[-317.643,47.272],[-308.438,40.9],[-295.99,43.385],[-280.664,50.961],[-268.413,51.69],[-256.664,48.145],[-248.821,42.813],[-234.73,39.271],[-225.095,31.885],[-218.373,21.667],[-212.375,18.766],[-208.084,12.651],[-187.259,19.78],[-177.018,20.336],[-153.228,17.641],[-138.284,14.05],[-134.129,10.7],[-117.317,6.817],[-74.917,2.461],[-59.091,8.903],[-37.195,23.987],[-32.914,25.271],[-2.002,29.218],[13.33,25.391],[21.677,42.345],[27.449,50.152],[43.515,60.437],[50.916,61.954],[60.275,71.046],[74.994,76.986],[71.528,82.641],[69.698,95.83],[74.05,117.913],[65.501,121.903],[56.548,131.3],[51.481,141.209],[36.977,160.596],[32.628,172.563],[24.472,178.864],[16.673,190.019],[2.329,195.089],[-13.721,211.761],[-19.855,225.783],[-25.768,259.279],[-24.912,270.65],[-19.843,282.671],[-12.09,291.291],[-7.23,323.555],[-7.704,343.22],[-2.501,357.284],[6.087,366.495],[16.497,370.896],[20.954,382.304],[28.238,390.856],[33.084,395.961],[46.817,405.324],[59.179,410.936],[102.897,423.171],[97.896,426.282],[91.028,434.551],[75.238,431.808],[63.93,434.198],[53.508,440.348],[48.799,446.281],[43.857,448.075],[33.338,457.393],[27.332,470.097],[26.667,479.558],[19.535,483.414],[3.229,481.268],[-8.791,481.806],[-16.813,485.105],[-44.258,487.943],[-44.304,488.992],[-45.147,487.908],[-58.168,487.769],[-70.538,490.401],[-88.537,500.44],[-115.558,532.794],[-123.38,537.591],[-133.133,539.213],[-140.014,536.865],[-150.302,536.636],[-160.556,539.564],[-170.338,546.102],[-173.415,550.203],[-183.926,555.002],[-194.741,563.981],[-234.598,566.962],[-252.164,577.43],[-263.536,588.407],[-268.824,596.436],[-278.441,594.398],[-293.745,596.904],[-306.465,605.775],[-313.723,614.045],[-327.357,615.389],[-340.025,609.317],[-345.684,609.067],[-361.855,600.01],[-374.582,597.467],[-388.341,596.88],[-408.025,600.914],[-419.604,607.313],[-432.504,611.075],[-451.734,624.314],[-454.46,621.023],[-479.436,605.288],[-496.143,599.206],[-522.548,596.414],[-540.486,597.666],[-554.363,602.536],[-557.85,605.556],[-568.155,595.449],[-579.711,589.737],[-592.283,567.895],[-611.083,548.903],[-617.506,545.34],[-631.688,541.315],[-635.218,534.666],[-644.791,526.31],[-669.297,515.998],[-681.678,513.436],[-695.988,515.598],[-706.228,521.348],[-713.862,530.016],[-721.412,535.259],[-736.499,564.512],[-741.959,578.443],[-740.201,595.972],[-748.132,610.74],[-749.486,623.267],[-759.235,623.53]]},{"kind":"echo","band":35,"points":[[-901.673,678.0],[-900.643,668.074],[-903.06,653.66],[-909.382,643.031],[-918.458,635.566],[-928.868,630.032],[-940.382,624.281],[-948.0,623.567]]},{"kind":"pier","points":[[0.1043887794873134,-1.1750000000176897],[-1.8352852290883963,-6.0930000000070095],[-1.9077049449058163,-6.064000000023384],[-2.5451289295464976,-7.680000000007681],[-1.646080566308204,-8.034999999964043],[-1.0190954596440684,-6.444999999999368],[-1.5912764570935896,-6.218999999987318],[0.3699277372681831,-1.2470000000064374],[0.9394990152003888,-1.470999999995115],[1.315298621336174,-0.518999999954417],[0.0,0.0],[-0.38754334377827304,-0.9810000000243235],[0.1043887794873134,-1.1750000000176897]]}],"land":[[[[450.0,-130.0],[-666.335,-130.0],[-666.295,-128.413],[-666.346,-123.569],[-666.25,-119.008],[-666.051,-117.682],[-666.046,-116.945],[-666.324,-116.063],[-668.397,-114.191],[-668.54,-112.117],[-669.282,-109.451],[-670.646,-106.678],[-674.153,-104.123],[-676.703,-101.487],[-679.642,-100.498],[-679.83,-99.984],[-680.069,-99.044],[-679.572,-97.916],[-679.031,-95.428],[-678.414,-88.16],[-679.221,-84.202],[-676.195,-74.802],[-673.91,-71.192],[-673.09,-67.737],[-672.587,-66.053],[-671.684,-61.951],[-669.814,-56.659],[-669.952,-53.925],[-669.265,-52.029],[-668.868,-50.932],[-668.054,-48.687],[-667.034,-45.871],[-665.767,-43.464],[-664.798,-41.613],[-665.227,-39.733],[-663.532,-38.739],[-662.096,-38.073],[-659.328,-35.345],[-657.166,-34.998],[-655.043,-32.959],[-652.465,-32.602],[-644.62,-26.234],[-636.67,-19.99],[-632.125,-13.302],[-629.777,-9.738],[-626.69,-6.906],[-622.499,-4.093],[-620.014,-2.683],[-617.959,-1.238],[-609.476,4.067],[-602.94,8.157],[-601.157,11.271],[-599.35,14.227],[-596.907,17.675],[-594.095,20.201],[-590.967,23.874],[-581.715,33.791],[-576.134,38.063],[-566.234,43.318],[-559.207,45.456],[-556.872,45.925],[-551.706,47.305],[-548.744,48.464],[-545.806,48.485],[-540.554,48.984],[-533.308,49.571],[-528.817,48.488],[-524.487,47.025],[-522.646,46.264],[-522.105,46.041],[-518.087,45.656],[-512.867,45.117],[-510.204,45.096],[-507.588,44.699],[-505.7,43.899],[-503.061,43.38],[-501.561,43.381],[-499.924,43.582],[-499.163,43.954],[-498.621,44.204],[-496.985,44.505],[-496.372,44.484],[-496.219,44.414],[-496.184,44.195],[-497.032,43.769],[-497.199,43.158],[-496.949,42.664],[-496.39,42.165],[-494.292,41.179],[-492.557,40.563],[-490.616,40.238],[-489.066,40.582],[-488.06,41.001],[-487.161,41.514],[-484.019,43.977],[-482.456,45.315],[-482.696,45.805],[-483.164,46.299],[-483.177,46.903],[-482.902,47.184],[-482.805,47.015],[-482.58,46.627],[-482.373,46.268],[-481.838,45.49],[-480.669,45.131],[-477.767,44.62],[-473.747,43.61],[-470.744,43.276],[-467.846,42.822],[-466.115,42.358],[-464.462,41.777],[-462.399,41.565],[-458.085,41.123],[-457.079,40.872],[-455.241,40.415],[-453.622,40.011],[-444.923,38.534],[-441.275,38.263],[-439.901,38.421],[-438.701,38.751],[-438.457,39.015],[-438.361,39.0],[-438.33,38.95],[-438.326,38.836],[-438.368,38.723],[-438.755,38.193],[-438.746,37.581],[-438.291,36.942],[-437.521,36.251],[-435.999,34.798],[-433.68,33.442],[-428.682,31.014],[-425.893,30.048],[-424.633,29.698],[-423.8,29.584],[-421.999,29.584],[-420.328,29.995],[-418.079,30.905],[-417.821,31.207],[-417.554,31.342],[-417.322,31.336],[-417.134,31.331],[-416.706,31.404],[-416.434,31.671],[-416.263,31.78],[-416.172,31.784],[-416.154,31.609],[-416.22,31.548],[-416.491,31.146],[-416.565,30.905],[-416.207,30.336],[-415.144,29.911],[-411.765,29.418],[-408.804,29.811],[-405.813,30.617],[-405.125,30.861],[-402.934,32.467],[-402.321,33.044],[-401.894,33.305],[-401.533,33.582],[-401.148,33.753],[-401.071,33.718],[-401.092,33.613],[-401.359,33.381],[-401.595,33.088],[-401.139,31.841],[-400.571,30.914],[-399.609,30.127],[-398.138,29.934],[-396.121,29.759],[-394.905,29.969],[-394.669,30.231],[-394.351,30.384],[-394.066,30.494],[-393.781,30.459],[-394.004,30.227],[-394.149,29.943],[-394.07,29.549],[-393.772,29.033],[-393.151,28.359],[-392.465,27.891],[-391.235,27.537],[-389.931,27.283],[-387.718,27.204],[-386.728,27.537],[-386.484,27.799],[-386.099,28.026],[-385.867,27.955],[-385.854,27.379],[-386.107,26.863],[-385.687,26.189],[-384.576,25.06],[-382.867,23.832],[-381.339,23.153],[-379.624,23.048],[-377.296,23.188],[-374.186,23.861],[-367.37,25.9],[-367.024,26.25],[-366.563,26.557],[-366.272,26.528],[-366.21,26.443],[-366.241,26.25],[-366.596,26.005],[-366.176,25.778],[-365.843,24.99],[-364.907,23.538],[-363.262,21.683],[-361.389,20.546],[-359.295,19.94],[-354.833,20.08],[-353.13,20.292],[-349.91,20.791],[-345.351,21.683],[-344.971,22.003],[-344.677,21.806],[-345.027,21.587],[-344.441,20.686],[-344.546,19.986],[-344.292,18.971],[-343.592,18.288],[-341.676,16.293],[-340.565,15.804],[-338.973,15.34],[-336.175,15.0],[-334.265,15.016],[-332.563,15.226],[-332.237,15.46],[-332.161,15.385],[-332.087,15.311],[-332.187,15.279],[-332.178,15.147],[-331.675,14.631],[-332.13,13.389],[-331.693,12.146],[-330.424,9.925],[-328.893,7.299],[-326.618,5.444],[-324.637,4.686],[-323.066,4.359],[-320.248,4.272],[-315.675,4.734],[-306.266,5.934],[-297.48,6.867],[-285.372,9.976],[-276.018,13.541],[-273.743,14.408],[-273.458,14.914],[-273.524,15.021],[-273.301,15.48],[-273.249,15.974],[-272.956,16.451],[-272.719,16.565],[-272.597,16.784],[-272.492,16.928],[-272.234,16.797],[-272.063,16.644],[-271.923,16.263],[-271.936,16.088],[-272.352,15.335],[-272.807,14.937],[-272.911,14.719],[-273.061,14.437],[-272.716,13.853],[-271.978,12.93],[-270.864,11.945],[-269.727,11.14],[-269.569,11.149],[-269.237,10.965],[-269.211,10.738],[-268.423,10.011],[-267.57,9.416],[-266.446,9.18],[-266.218,9.346],[-265.457,8.778],[-265.439,8.498],[-261.309,6.905],[-261.091,7.089],[-260.342,6.991],[-260.019,7.325],[-259.826,7.435],[-259.787,7.308],[-259.905,7.08],[-259.826,6.673],[-259.936,5.982],[-259.708,5.58],[-259.329,5.325],[-256.194,4.655],[-253.763,3.846],[-252.245,3.56],[-251.015,3.957],[-249.718,4.742],[-249.489,5.103],[-249.591,5.363],[-249.947,5.648],[-250.132,5.965],[-250.375,6.698],[-250.679,7.159],[-250.985,7.995],[-251.024,8.191],[-250.884,8.222],[-250.683,8.003],[-250.482,7.535],[-250.153,7.124],[-249.62,6.625],[-248.987,5.97],[-248.066,5.029],[-247.879,4.429],[-247.957,3.91],[-248.505,2.367],[-250.063,1.093],[-250.513,0.851],[-250.604,0.492],[-250.005,-0.934],[-248.39,-2.944],[-245.132,-5.238],[-243.306,-6.25],[-241.343,-7.251],[-239.812,-7.707],[-238.791,-7.595],[-238.781,-7.317],[-238.722,-7.052],[-238.329,-6.958],[-237.109,-6.962],[-235.881,-7.166],[-235.335,-7.661],[-235.116,-8.28],[-235.318,-8.531],[-236.325,-8.548],[-236.756,-8.603],[-237.169,-8.604],[-237.507,-8.487],[-238.041,-9.325],[-238.224,-10.501],[-237.892,-12.203],[-237.386,-14.524],[-235.833,-16.858],[-231.707,-20.041],[-225.343,-23.249],[-217.615,-23.249],[-209.605,-23.183],[-200.424,-21.569],[-196.22,-20.351],[-194.405,-19.765],[-193.182,-19.577],[-190.259,-18.59],[-187.176,-17.556],[-185.288,-16.154],[-184.345,-15.687],[-183.132,-14.976],[-180.917,-14.713],[-180.015,-14.606],[-179.075,-14.616],[-178.136,-14.646],[-174.802,-15.161],[-169.538,-15.98],[-165.27,-15.807],[-162.844,-16.247],[-159.183,-17.276],[-153.735,-17.355],[-151.619,-20.022],[-151.101,-21.384],[-148.162,-22.92],[-142.33,-23.496],[-136.443,-24.316],[-132.418,-25.407],[-127.834,-26.16],[-124.523,-27.802],[-119.215,-28.172],[-108.408,-28.238],[-107.323,-28.406],[-106.407,-29.413],[-103.672,-30.102],[-97.97,-30.993],[-89.833,-31.931],[-80.424,-32.114],[-75.114,-32.824],[-72.527,-32.343],[-67.857,-32.412],[-63.135,-30.511],[-62.285,-30.18],[-59.436,-29.072],[-53.506,-26.304],[-49.566,-24.785],[-44.99,-23.382],[-41.731,-21.594],[-38.065,-19.141],[-36.46,-17.929],[-33.486,-15.889],[-29.34,-12.527],[-28.23,-10.739],[-27.548,-9.985],[-27.142,-9.538],[-22.86,-8.254],[-19.44,-7.541],[-16.488,-7.57],[-15.078,-8.061],[-12.829,-8.346],[-11.333,-8.556],[-9.787,-8.213],[-8.433,-7.405],[-6.719,-6.773],[-5.659,-6.526],[-4.526,-6.556],[-3.025,-6.639],[-2.391,-6.377],[-2.002,-5.782],[-1.892,-5.782],[-1.866,-5.944],[-1.382,-5.994],[-1.125,-6.3],[0.046,-7.541],[1.595,-8.157],[1.871,-8.608],[2.019,-8.661],[2.128,-8.538],[2.245,-8.552],[2.385,-9.202],[3.016,-9.972],[3.896,-10.511],[4.896,-11.658],[5.194,-11.992],[5.497,-12.116],[5.889,-12.182],[9.279,-11.397],[10.737,-11.18],[11.915,-11.058],[13.063,-10.991],[14.285,-10.987],[15.658,-11.021],[17.001,-11.167],[18.867,-11.517],[20.559,-11.955],[21.706,-12.333],[23.621,-13.027],[25.43,-13.598],[26.288,-13.76],[27.19,-13.879],[27.984,-13.911],[28.756,-13.9],[29.418,-13.867],[30.159,-13.762],[30.875,-13.576],[31.654,-13.299],[31.819,-11.484],[32.111,-10.255],[32.477,-9.046],[32.969,-7.972],[33.466,-7.117],[36.131,-3.378],[41.97,5.174],[47.841,14.583],[48.825,16.604],[49.738,18.799],[50.839,21.791],[51.792,24.474],[52.338,25.466],[52.391,25.526],[53.638,26.933],[54.456,27.18],[55.791,27.204],[58.909,28.459],[60.822,28.49],[62.663,28.79],[65.647,28.928],[67.656,28.365],[68.358,28.151],[69.501,28.576],[71.179,29.567],[72.439,30.854],[74.74,33.347],[76.86,35.918],[77.796,37.213],[78.286,37.856],[78.4,38.442],[78.251,38.862],[78.333,39.591],[78.527,40.113],[79.013,41.081],[79.39,41.599],[80.098,42.196],[80.529,42.502],[81.283,42.616],[81.874,42.598],[83.014,42.504],[83.689,42.336],[84.041,42.154],[84.276,41.942],[84.386,41.502],[83.685,41.111],[82.958,40.978],[81.785,40.615],[81.163,40.137],[80.929,39.698],[80.746,38.996],[80.588,37.779],[80.775,36.065],[81.258,35.131],[83.206,33.903],[86.681,32.763],[87.55,32.066],[88.209,31.205],[88.528,30.721],[88.421,30.289],[88.89,29.694],[89.821,29.529],[90.761,29.607],[91.61,29.618],[92.455,29.738],[93.179,29.948],[94.201,30.398],[94.709,30.862],[94.749,31.581],[97.232,37.404],[98.543,38.443],[99.978,39.091],[101.631,39.388],[103.417,39.396],[105.148,39.122],[107.685,38.605],[110.527,37.611],[113.386,36.436],[116.165,35.11],[117.629,34.069],[118.749,32.824],[120.495,30.201],[121.905,28.901],[125.781,26.16],[127.082,24.241],[127.596,23.818],[128.055,23.779],[128.606,23.857],[129.092,23.796],[129.321,23.765],[129.573,23.774],[129.652,23.734],[129.7,23.656],[129.709,23.533],[129.636,23.486],[128.692,23.385],[129.149,21.9],[127.763,21.712],[127.841,21.305],[127.998,20.796],[128.232,20.248],[128.617,19.668],[129.188,19.089],[129.995,17.765],[129.697,17.593],[130.549,16.416],[131.34,15.547],[131.92,13.73],[131.127,12.338],[131.113,11.53],[136.685,0.359],[139.091,0.298],[139.201,0.295],[139.652,-0.723],[140.152,-1.861],[141.686,-5.352],[141.845,-5.716],[141.962,-6.077],[141.949,-6.452],[141.781,-6.735],[141.459,-6.864],[138.517,-7.496],[136.909,-7.932],[136.182,-8.129],[136.093,-9.775],[135.477,-11.022],[134.063,-11.934],[133.784,-13.453],[133.093,-17.258],[132.498,-21.493],[132.966,-25.134],[133.013,-25.476],[133.309,-27.126],[133.723,-28.861],[134.485,-31.769],[135.176,-33.407],[135.88,-35.385],[136.402,-36.85],[138.285,-39.202],[138.744,-39.356],[139.765,-39.024],[140.507,-39.053],[141.251,-39.211],[141.948,-39.548],[142.594,-40.037],[142.838,-40.394],[143.299,-41.408],[143.52,-41.648],[143.846,-41.777],[144.641,-41.75],[145.6,-42.01],[147.461,-43.632],[147.846,-43.983],[148.186,-44.44],[148.312,-45.08],[148.338,-46.677],[148.423,-47.096],[148.802,-47.497],[149.532,-48.109],[150.264,-48.261],[151.09,-47.483],[152.222,-46.411],[153.106,-45.573],[153.403,-44.599],[152.861,-42.501],[152.304,-40.416],[152.03,-40.202],[151.535,-40.119],[151.304,-39.874],[151.197,-39.493],[151.027,-38.868],[151.088,-38.56],[151.308,-38.219],[151.516,-37.818],[151.549,-37.323],[151.412,-36.931],[149.428,-33.394],[149.316,-32.93],[149.346,-32.013],[149.511,-30.956],[149.61,-30.39],[149.692,-30.096],[150.0,-29.384],[151.292,-26.976],[151.211,-25.755],[150.435,-25.42],[150.748,-24.25],[152.276,-24.359],[152.9,-21.824],[152.52,-21.73],[152.051,-20.697],[154.978,-18.375],[155.638,-19.179],[157.688,-19.155],[158.023,-19.154],[158.584,-18.867],[162.531,-18.618],[164.033,-18.566],[164.674,-18.695],[165.041,-18.9],[165.589,-19.361],[167.272,-21.715],[167.289,-22.069],[166.762,-22.431],[169.216,-25.317],[169.992,-24.69],[170.195,-24.901],[171.359,-26.096],[171.902,-26.393],[172.338,-26.788],[173.287,-27.63],[174.158,-28.628],[173.891,-29.001],[181.786,-38.224],[181.51,-38.465],[183.384,-40.802],[184.611,-39.8],[185.095,-40.345],[186.402,-42.187],[186.474,-42.696],[185.584,-43.369],[191.085,-50.224],[191.328,-50.504],[193.613,-53.356],[193.519,-57.492],[193.507,-57.527],[192.326,-58.79],[192.166,-64.103],[192.648,-64.19],[192.978,-64.698],[192.977,-65.134],[192.777,-65.493],[192.229,-65.673],[191.394,-65.656],[189.491,-64.611],[188.223,-64.15],[184.045,-63.604],[182.908,-63.511],[179.665,-63.524],[175.768,-60.958],[175.075,-60.452],[171.775,-59.661],[171.07,-60.987],[170.277,-63.314],[170.357,-64.22],[170.882,-64.782],[171.17,-65.263],[172.148,-65.973],[172.893,-66.01],[173.901,-65.078],[174.683,-64.983],[175.068,-65.41],[177.636,-70.134],[177.762,-70.504],[178.147,-70.78],[180.746,-70.833],[181.525,-71.209],[181.775,-71.767],[182.236,-72.632],[183.318,-73.751],[184.73,-76.272],[185.892,-76.977],[187.12,-77.075],[188.055,-76.977],[189.099,-76.381],[191.113,-73.937],[192.307,-73.098],[192.39,-72.153],[192.647,-70.371],[193.205,-69.905],[193.644,-69.668],[197.904,-69.745],[200.633,-67.009],[203.167,-67.043],[203.966,-67.881],[209.917,-68.144],[210.777,-67.48],[212.344,-67.518],[224.645,-67.968],[225.605,-68.421],[226.588,-69.2],[228.538,-71.875],[229.552,-72.575],[231.358,-73.145],[233.006,-73.064],[234.531,-72.376],[235.712,-71.068],[236.435,-69.128],[236.79,-67.138],[236.765,-66.064],[237.096,-65.808],[239.058,-66.98],[240.561,-67.285],[242.678,-67.261],[244.597,-66.457],[247.683,-63.77],[249.055,-63.088],[251.088,-63.071],[252.499,-63.317],[253.407,-64.088],[254.172,-65.246],[254.723,-67.996],[255.145,-69.652],[255.418,-70.372],[256.28,-71.226],[257.199,-71.773],[258.741,-71.995],[266.938,-72.349],[267.595,-72.278],[268.095,-72.104],[268.541,-71.903],[269.02,-71.523],[269.418,-71.116],[269.923,-69.867],[269.878,-66.457],[270.0,-63.002],[270.305,-61.019],[270.755,-60.123],[271.334,-59.579],[272.066,-59.087],[275.048,-56.739],[274.495,-55.553],[274.689,-55.067],[275.301,-54.503],[275.813,-53.819],[276.424,-53.636],[277.278,-53.612],[277.681,-53.159],[278.267,-51.378],[279.256,-50.279],[282.185,-48.814],[282.332,-48.143],[283.089,-47.594],[283.577,-47.52],[285.188,-45.808],[286.36,-45.042],[287.617,-44.493],[288.491,-43.95],[289.57,-42.637],[290.62,-41.465],[291.316,-40.989],[291.842,-40.765],[292.433,-40.602],[292.699,-40.345],[292.952,-39.748],[293.086,-39.022],[293.242,-38.796],[293.458,-38.627],[293.715,-38.529],[293.989,-38.511],[294.316,-38.602],[294.587,-38.806],[294.767,-39.094],[295.91,-37.94],[297.278,-36.553],[300.94,-35.582],[301.257,-35.615],[301.542,-35.772],[302.373,-37.301],[302.582,-37.387],[302.8,-37.372],[303.291,-37.192],[304.148,-37.179],[304.271,-37.006],[304.171,-36.595],[304.203,-36.423],[304.323,-36.334],[308.328,-35.166],[311.59,-34.099],[312.667,-33.642],[313.275,-33.515],[314.005,-33.441],[317.317,-32.581],[316.851,-30.769],[318.768,-30.276],[318.841,-30.579],[319.032,-30.797],[319.374,-30.969],[319.983,-31.09],[320.349,-30.842],[320.586,-31.226],[321.172,-31.766],[321.823,-32.006],[322.737,-32.052],[323.608,-31.67],[324.341,-31.012],[325.21,-30.401],[326.469,-29.729],[327.333,-29.255],[328.358,-27.443],[329.405,-26.265],[330.234,-25.722],[331.151,-25.419],[332.805,-25.201],[333.291,-25.264],[334.161,-25.657],[334.754,-25.885],[335.368,-25.999],[341.674,-26.282],[341.882,-26.454],[341.949,-26.702],[341.972,-31.668],[342.025,-31.866],[342.229,-31.989],[345.046,-31.964],[345.296,-31.809],[345.219,-31.27],[345.347,-30.79],[346.008,-30.227],[346.174,-29.979],[346.099,-29.626],[345.852,-29.333],[345.714,-28.995],[345.618,-28.224],[345.52,-27.776],[345.571,-27.42],[345.698,-27.145],[346.0,-26.813],[346.487,-26.583],[347.243,-26.498],[348.544,-26.565],[349.647,-26.837],[350.627,-27.45],[351.127,-28.536],[352.354,-28.572],[352.899,-27.531],[353.138,-27.324],[353.932,-27.403],[355.417,-27.677],[355.739,-27.583],[356.165,-27.537],[356.637,-27.339],[358.007,-27.421],[360.101,-27.617],[362.458,-27.59],[364.408,-27.526],[371.746,-27.338],[372.457,-27.29],[373.507,-26.939],[374.026,-26.507],[374.466,-25.903],[374.667,-25.116],[374.719,-24.435],[374.685,-18.743],[374.178,-17.129],[373.474,-14.356],[371.832,-12.222],[370.945,-9.02],[370.872,0.326],[371.027,0.877],[371.14,2.814],[371.011,4.49],[370.901,5.259],[370.78,5.686],[370.317,6.072],[369.914,6.241],[369.453,6.368],[366.2,6.627],[363.838,6.55],[361.717,6.462],[360.527,6.511],[359.7,6.626],[358.572,6.84],[357.605,6.971],[355.788,6.991],[354.554,6.997],[353.329,6.865],[352.192,6.812],[351.166,6.847],[350.193,7.082],[349.43,7.507],[348.574,8.111],[347.443,8.612],[345.939,8.784],[344.289,8.507],[343.419,8.076],[342.764,7.811],[342.497,7.848],[342.183,8.152],[341.838,8.765],[341.37,9.04],[340.368,8.996],[339.502,8.953],[338.92,9.132],[338.364,9.246],[337.988,9.211],[337.835,9.097],[337.825,8.895],[338.106,8.668],[338.141,8.345],[337.655,7.225],[337.097,3.898],[337.164,3.326],[337.348,2.994],[336.976,0.659],[337.636,-0.126],[336.936,-0.632],[336.177,-1.18],[336.616,-1.601],[336.683,-2.506],[336.592,-3.288],[336.071,-4.205],[334.998,-4.812],[334.659,-7.358],[332.896,-7.126],[332.946,-6.762],[332.647,-6.725],[332.592,-7.106],[331.845,-7.682],[331.278,-6.883],[331.299,-6.57],[330.471,-5.51],[329.726,-5.402],[329.528,-5.365],[326.225,-4.839],[325.473,-8.55],[324.854,-8.727],[322.505,-8.175],[321.086,-7.981],[320.232,-8.173],[319.631,-8.814],[319.972,-9.297],[317.334,-11.167],[314.447,-13.256],[308.786,-17.385],[308.252,-17.765],[307.566,-18.169],[306.911,-18.534],[306.016,-18.881],[305.107,-19.146],[304.282,-19.287],[303.617,-19.364],[303.079,-19.372],[302.759,-19.353],[297.894,-22.874],[297.62,-23.016],[296.707,-23.31],[295.002,-23.317],[294.421,-23.575],[292.899,-23.698],[291.468,-23.385],[290.046,-23.532],[289.327,-23.529],[287.698,-23.328],[287.062,-23.079],[286.856,-23.015],[285.244,-21.047],[284.746,-20.473],[284.086,-19.834],[283.679,-19.473],[283.184,-19.069],[282.293,-18.443],[281.618,-18.014],[281.086,-17.712],[280.499,-17.396],[279.823,-17.068],[279.22,-16.842],[278.768,-16.679],[278.175,-16.494],[278.132,-16.609],[277.726,-16.631],[277.408,-16.612],[277.094,-16.552],[276.829,-16.482],[276.538,-16.365],[276.255,-16.208],[276.273,-16.118],[275.857,-16.078],[275.387,-16.068],[274.835,-16.053],[274.067,-16.067],[273.422,-16.112],[272.984,-16.155],[272.327,-16.268],[271.772,-16.369],[271.314,-16.476],[271.342,-16.562],[270.18,-16.891],[270.154,-16.81],[269.414,-17.149],[268.711,-17.508],[267.97,-17.905],[267.178,-18.453],[267.055,-18.545],[266.967,-18.653],[266.905,-18.79],[266.874,-18.9],[266.858,-19.024],[266.865,-19.276],[266.854,-19.527],[266.827,-19.78],[266.776,-20.033],[266.717,-20.243],[266.644,-20.444],[266.373,-20.96],[266.107,-21.298],[265.756,-21.644],[265.342,-21.958],[264.779,-22.25],[264.554,-22.334],[264.408,-22.472],[264.335,-22.588],[264.279,-22.723],[264.244,-22.944],[264.258,-31.574],[264.066,-31.777],[264.004,-32.719],[263.857,-33.255],[263.663,-33.776],[263.507,-33.929],[263.259,-34.03],[262.723,-34.608],[262.552,-34.793],[262.616,-35.322],[262.589,-35.94],[262.472,-36.447],[262.242,-37.043],[261.925,-37.571],[261.574,-38.002],[261.191,-38.358],[260.638,-38.718],[260.128,-38.942],[259.576,-39.093],[259.138,-39.161],[258.711,-39.174],[258.307,-39.138],[257.583,-39.843],[256.842,-39.027],[256.149,-39.759],[255.61,-39.188],[254.288,-38.464],[253.617,-38.276],[252.732,-38.66],[251.663,-39.286],[251.043,-39.87],[248.272,-37.162],[246.714,-38.68],[245.829,-37.78],[245.254,-37.232],[245.412,-37.07],[239.253,-30.876],[239.088,-30.767],[238.937,-30.71],[238.802,-30.689],[238.675,-30.702],[238.541,-30.747],[238.411,-30.829],[237.937,-31.328],[233.689,-31.346],[232.352,-30.101],[232.204,-30.036],[232.054,-30.031],[231.894,-30.08],[231.782,-30.19],[231.472,-30.661],[225.635,-37.548],[224.219,-39.19],[226.49,-41.469],[225.24,-42.686],[225.1,-42.553],[224.833,-42.837],[224.445,-42.992],[223.233,-43.091],[221.331,-43.113],[220.41,-42.867],[220.288,-43.029],[216.563,-42.957],[216.056,-42.918],[215.566,-42.76],[215.12,-42.541],[214.643,-42.113],[212.836,-40.328],[211.899,-40.294],[211.732,-40.288],[202.371,-31.106],[202.263,-31.224],[199.353,-34.211],[199.124,-34.446],[198.869,-34.655],[198.581,-34.783],[198.273,-34.86],[197.959,-34.868],[197.661,-34.833],[197.341,-34.714],[197.09,-34.541],[196.875,-34.343],[196.715,-34.132],[196.571,-33.868],[196.49,-33.563],[196.486,-33.26],[196.53,-32.951],[196.617,-32.7],[196.743,-32.458],[196.924,-32.202],[197.303,-31.841],[191.548,-26.183],[193.239,-24.461],[191.273,-22.497],[190.963,-22.777],[190.585,-22.99],[190.192,-23.163],[189.689,-23.295],[189.275,-23.343],[188.703,-23.334],[188.184,-23.243],[187.766,-23.101],[187.403,-22.929],[187.056,-22.697],[186.7,-22.391],[186.872,-22.201],[184.679,-19.961],[183.819,-20.795],[183.313,-20.317],[179.863,-17.054],[179.617,-17.041],[179.675,-15.751],[180.182,-15.748],[180.493,-15.601],[178.288,-13.38],[178.085,-13.144],[177.879,-12.902],[177.736,-12.641],[177.559,-12.21],[177.464,-11.798],[177.419,-11.345],[177.458,-10.86],[177.547,-10.442],[177.725,-9.991],[177.979,-9.593],[178.288,-9.285],[178.59,-9.02],[176.307,-6.772],[175.93,-6.698],[175.508,-6.814],[173.485,-8.831],[173.276,-8.916],[173.077,-8.841],[170.75,-6.535],[170.587,-6.184],[170.834,-5.838],[170.85,-5.539],[170.727,-5.271],[169.773,-4.374],[169.655,-4.492],[169.25,-4.901],[169.038,-5.072],[168.847,-5.166],[168.682,-5.227],[168.417,-5.288],[168.171,-5.298],[167.858,-5.249],[167.572,-5.132],[167.303,-4.954],[167.132,-4.797],[166.977,-4.602],[166.824,-4.314],[166.75,-4.053],[166.717,-3.809],[166.727,-3.524],[166.772,-3.325],[166.837,-3.142],[166.942,-2.938],[167.061,-2.766],[167.246,-2.571],[167.598,-2.205],[165.861,-0.245],[168.479,2.369],[166.552,4.25],[164.837,5.919],[164.25,6.491],[160.724,4.723],[158.813,6.456],[157.313,6.203],[156.182,8.765],[156.055,9.054],[157.628,9.845],[157.906,10.813],[157.913,12.025],[157.821,12.892],[157.499,13.94],[156.672,15.671],[155.97,17.02],[155.635,17.856],[155.113,19.636],[154.781,21.337],[154.505,22.499],[154.174,23.326],[153.587,24.396],[152.832,25.288],[152.056,26.065],[150.949,26.877],[149.977,27.402],[148.899,27.724],[148.079,27.855],[147.555,27.83],[147.079,27.703],[146.613,27.488],[146.116,27.179],[146.919,26.323],[147.109,26.085],[147.238,25.665],[147.298,25.062],[147.25,24.935],[147.131,24.843],[147.002,24.817],[146.848,24.837],[146.632,24.919],[146.424,25.067],[146.114,25.412],[145.632,26.327],[145.29,27.236],[142.57,28.807],[142.298,29.261],[142.3,29.772],[142.66,31.143],[142.978,33.207],[143.069,35.379],[142.887,36.615],[142.686,37.529],[142.524,37.839],[141.863,38.54],[141.33,38.904],[140.8,38.966],[140.483,38.831],[140.042,38.394],[139.136,38.141],[135.519,38.763],[135.336,38.91],[135.265,39.007],[135.223,39.256],[135.317,39.416],[135.62,39.498],[136.0,39.573],[136.156,40.738],[136.389,42.846],[136.388,44.616],[136.043,46.051],[135.774,46.901],[135.279,47.369],[134.731,47.572],[134.285,47.484],[134.15,47.062],[133.354,46.725],[132.154,46.819],[130.509,47.291],[130.145,47.588],[130.072,47.961],[130.577,52.833],[130.63,55.637],[130.558,56.344],[130.468,57.242],[130.19,58.102],[129.741,59.112],[129.135,60.047],[128.401,60.868],[127.399,61.771],[126.414,62.113],[125.456,61.902],[124.748,61.211],[124.805,60.545],[124.826,60.345],[124.87,59.637],[124.946,59.445],[124.848,59.022],[124.642,58.565],[124.33,58.526],[124.067,58.764],[123.881,60.904],[123.841,61.427],[124.113,62.524],[124.0,63.25],[123.772,63.931],[123.26,64.706],[122.819,65.148],[121.728,66.286],[121.439,66.886],[120.717,69.301],[116.535,77.762],[113.126,86.13],[113.015,86.303],[111.045,89.363],[108.711,91.398],[106.98,92.022],[105.283,93.001],[104.827,93.435],[104.648,93.96],[104.678,94.521],[104.768,94.891],[104.911,95.098],[105.69,95.262],[106.748,95.377],[106.846,95.766],[107.015,97.846],[107.522,104.375],[108.436,111.53],[109.576,116.863],[110.002,122.018],[110.134,127.044],[110.105,130.563],[109.902,132.757],[109.85,133.891],[109.339,135.141],[106.966,137.201],[106.206,138.728],[105.397,139.526],[104.461,140.474],[103.982,140.905],[103.66,141.194],[102.869,142.057],[102.169,142.968],[101.486,143.748],[99.934,145.015],[99.438,145.138],[99.002,145.083],[98.402,144.728],[98.276,144.658],[98.109,144.605],[97.842,144.57],[97.615,144.597],[97.361,144.693],[97.123,144.874],[94.87,146.944],[94.596,147.196],[94.003,147.238],[93.497,147.265],[93.068,147.328],[93.461,147.587],[93.592,147.7],[93.015,148.587],[92.285,149.536],[91.835,149.934],[91.323,150.22],[90.294,150.462],[89.167,150.95],[88.205,151.626],[87.921,151.739],[87.761,151.683],[86.658,150.721],[85.926,150.325],[86.728,150.939],[87.656,151.779],[87.678,152.03],[87.114,152.756],[86.08,153.294],[85.762,154.03],[85.47,154.326],[84.561,155.247],[83.452,156.501],[82.615,157.451],[81.975,158.421],[81.464,159.259],[80.77,160.505],[80.132,161.674],[79.506,162.488],[78.755,163.329],[77.069,165.093],[76.216,165.985],[74.969,167.393],[73.926,168.647],[72.977,169.848],[72.706,170.05],[72.398,170.137],[71.993,170.916],[71.343,172.157],[71.136,172.436],[69.626,174.534],[68.233,176.513],[67.769,177.235],[67.413,177.893],[67.224,178.373],[67.015,179.019],[66.946,179.399],[66.871,179.909],[66.836,180.582],[66.868,181.226],[66.757,182.23],[66.616,184.766],[66.399,186.646],[66.013,190.114],[65.841,191.012],[65.266,193.909],[64.239,197.534],[63.722,198.738],[63.016,199.851],[62.154,200.755],[61.393,201.398],[60.863,201.535],[60.724,201.424],[59.885,200.864],[59.191,200.539],[58.496,200.289],[57.777,200.131],[56.911,200.079],[56.046,200.176],[55.148,200.387],[54.238,200.746],[53.142,201.156],[52.068,201.743],[51.019,202.317],[50.289,202.792],[49.409,203.44],[48.753,204.071],[48.354,204.616],[48.05,205.13],[47.937,205.457],[47.794,205.882],[47.723,206.433],[47.8,207.314],[47.958,207.929],[47.822,208.804],[47.469,210.041],[47.058,211.151],[47.056,212.438],[46.826,212.981],[46.377,213.891],[45.833,214.761],[45.405,215.455],[45.172,215.915],[44.96,216.48],[44.385,218.124],[43.805,219.567],[42.884,221.454],[41.945,223.161],[41.05,224.306],[40.702,225.017],[40.127,225.657],[39.726,226.035],[38.357,227.159],[38.024,227.351],[37.565,227.5],[36.839,227.64],[36.1,227.666],[35.216,227.601],[34.428,227.465],[32.814,227.159],[32.088,226.91],[29.703,225.755],[28.107,225.292],[26.54,224.916],[24.913,224.67],[23.743,224.619],[22.725,224.733],[22.558,224.654],[22.432,224.469],[22.255,224.331],[22.045,224.254],[21.821,224.245],[21.605,224.304],[21.419,224.425],[21.278,224.597],[21.196,224.803],[21.18,225.024],[21.233,225.24],[21.019,225.336],[20.415,225.685],[19.886,226.092],[18.898,227.002],[17.804,228.156],[16.666,229.485],[15.62,230.867],[15.061,231.676],[14.658,232.358],[14.413,232.927],[14.291,233.469],[14.264,234.912],[14.186,236.18],[13.888,238.078],[12.97,241.863],[12.886,242.258],[12.681,243.286],[12.514,244.453],[12.418,245.617],[12.444,246.517],[12.496,247.259],[12.769,248.402],[12.852,248.77],[12.784,249.157],[12.621,249.507],[12.291,249.986],[11.829,250.658],[11.691,250.882],[11.642,251.085],[11.647,251.338],[11.744,251.533],[12.566,252.705],[12.658,252.967],[12.688,253.217],[12.675,253.545],[12.556,253.945],[12.197,255.705],[11.604,257.546],[11.316,258.341],[10.939,259.071],[10.801,259.301],[10.665,259.504],[10.475,259.692],[10.081,259.996],[9.743,260.312],[9.489,260.697],[9.355,260.957],[9.249,261.245],[9.145,261.749],[9.116,262.164],[9.147,262.589],[9.268,263.099],[9.443,263.506],[9.658,263.834],[9.845,264.046],[10.119,264.275],[10.445,264.462],[10.841,264.59],[11.914,264.907],[12.437,265.127],[12.931,265.433],[15.941,267.605],[16.42,267.935],[16.832,268.116],[17.291,268.234],[17.725,268.31],[18.709,268.42],[19.191,268.554],[19.795,268.869],[20.281,269.274],[20.805,269.869],[21.19,270.554],[21.622,271.92],[21.882,273.546],[22.581,279.935],[23.019,283.216],[23.183,287.624],[23.118,289.568],[22.772,290.543],[22.408,291.192],[22.889,292.058],[23.171,292.886],[23.479,294.32],[23.957,297.651],[24.45,299.808],[25.02,302.599],[25.436,305.13],[25.432,305.862],[25.353,306.573],[24.885,307.933],[24.724,308.806],[24.712,309.289],[24.961,309.46],[25.154,309.602],[25.388,309.656],[25.624,309.613],[26.116,310.993],[26.414,312.089],[26.58,313.12],[26.943,315.037],[27.529,319.384],[27.884,322.968],[28.003,325.243],[28.039,326.486],[27.972,327.31],[27.862,327.904],[27.713,328.35],[27.464,328.858],[27.289,329.22],[27.179,329.443],[27.148,329.644],[27.109,331.157],[27.074,331.396],[26.926,331.684],[26.724,331.974],[26.65,332.167],[26.597,332.591],[26.606,332.84],[26.665,333.197],[26.829,333.763],[26.884,334.499],[26.754,335.002],[26.723,335.23],[26.763,335.918],[26.849,336.283],[26.954,336.475],[27.087,336.621],[27.332,336.817],[27.685,336.968],[28.043,337.048],[28.427,337.024],[29.022,336.948],[29.462,336.801],[30.386,336.276],[30.968,336.031],[31.58,335.931],[32.171,335.9],[32.625,335.957],[33.264,336.123],[33.724,336.329],[34.195,336.677],[35.383,337.792],[36.421,338.917],[37.342,340.136],[37.868,341.018],[38.658,342.907],[38.786,343.358],[39.113,343.892],[39.37,344.294],[39.913,344.877],[40.272,345.211],[42.901,347.573],[43.455,348.08],[43.903,348.442],[44.42,348.74],[45.499,349.278],[47.341,350.011],[47.881,350.27],[48.427,350.697],[48.815,351.015],[49.232,351.458],[49.673,352.029],[50.058,352.651],[50.311,353.213],[50.55,354.062],[50.631,354.81],[50.675,355.236],[50.676,355.678],[50.462,357.082],[50.393,358.33],[50.398,360.07],[50.517,361.465],[50.721,362.489],[50.726,362.631],[50.678,362.772],[50.512,363.008],[50.447,363.131],[50.429,363.284],[50.495,363.533],[50.617,363.725],[50.722,363.813],[50.845,363.848],[51.552,363.77],[51.639,363.779],[51.731,363.827],[52.598,364.641],[53.441,365.582],[53.876,366.118],[55.074,367.702],[55.942,368.68],[55.806,368.85],[55.776,369.003],[55.771,369.148],[55.824,369.314],[55.915,369.432],[56.046,369.546],[56.296,369.659],[56.581,369.825],[56.918,370.066],[57.173,369.764],[58.225,370.594],[59.228,371.258],[59.856,371.613],[62.996,373.292],[63.608,373.765],[64.287,374.346],[66.201,376.176],[66.681,376.507],[67.331,376.82],[67.865,377.031],[68.548,377.206],[69.199,377.299],[69.978,377.322],[71.624,377.356],[72.144,377.397],[72.726,377.55],[74.096,378.076],[74.676,378.285],[75.531,378.514],[76.34,378.745],[78.868,379.262],[79.509,379.433],[80.039,379.611],[80.623,379.859],[82.073,380.519],[83.326,381.021],[84.424,381.357],[85.684,381.663],[87.069,381.929],[87.645,381.971],[90.912,382.231],[91.569,382.35],[92.19,382.533],[92.96,382.857],[93.441,383.128],[94.176,383.661],[95.047,384.483],[95.383,384.732],[95.773,384.916],[96.267,385.016],[97.142,385.112],[98.384,385.348],[99.859,385.716],[100.975,385.995],[101.998,386.363],[104.579,387.42],[105.104,387.538],[105.63,387.608],[108.009,387.665],[108.709,387.753],[109.777,387.984],[110.468,388.203],[110.971,388.421],[111.719,388.793],[112.095,389.012],[112.988,389.562],[114.015,390.07],[114.69,390.271],[114.965,390.327],[116.773,390.472],[117.844,390.489],[118.833,390.48],[119.183,390.529],[122.235,391.311],[122.617,391.32],[123.037,391.21],[123.348,390.992],[123.623,390.686],[123.772,390.397],[123.941,389.601],[124.643,386.301],[126.091,384.334],[131.721,382.087],[132.36,381.834],[132.92,381.497],[133.432,381.108],[134.07,380.553],[134.696,379.849],[135.523,378.642],[136.048,377.637],[137.543,373.404],[139.063,370.203],[142.269,366.757],[144.345,364.088],[147.081,358.669],[148.017,357.274],[148.849,355.805],[149.597,354.485],[150.174,353.576],[150.695,352.889],[150.879,352.645],[151.312,352.072],[151.711,351.602],[151.972,351.296],[153.178,349.876],[153.515,349.479],[153.679,349.287],[153.863,348.99],[154.02,348.705],[154.164,348.267],[154.453,347.389],[154.685,346.572],[154.842,345.741],[155.043,344.377],[155.254,343.455],[155.468,342.821],[155.879,341.767],[156.453,340.46],[157.371,338.602],[157.966,337.496],[158.469,336.556],[159.366,334.833],[159.76,333.723],[160.119,332.394],[160.416,331.109],[160.665,329.766],[160.866,328.564],[161.046,327.13],[161.225,325.482],[161.146,324.621],[161.133,324.34],[161.046,323.961],[160.868,323.385],[160.732,322.755],[160.669,322.438],[160.63,322.024],[160.633,321.817],[160.643,321.623],[160.684,321.481],[160.693,321.427],[160.707,321.235],[160.727,321.11],[160.798,320.984],[160.881,320.875],[160.975,320.795],[161.094,320.714],[161.138,320.694],[161.275,320.535],[161.501,320.364],[161.897,320.17],[163.793,319.536],[164.358,319.309],[164.97,319.029],[165.544,318.683],[168.553,316.68],[178.898,309.137],[179.458,308.616],[179.977,308.067],[180.347,307.591],[180.57,307.256],[181.486,305.417],[182.241,304.122],[183.228,302.674],[183.323,302.518],[183.761,302.584],[184.141,302.574],[184.476,302.498],[184.822,302.344],[185.1,302.138],[185.338,301.879],[185.49,301.572],[185.594,301.299],[185.648,301.01],[185.629,300.701],[185.552,300.369],[185.389,300.04],[185.154,299.737],[184.844,299.494],[184.533,299.306],[184.599,299.112],[184.885,298.264],[185.451,296.978],[186.084,295.816],[186.628,295.017],[186.884,294.615],[187.196,293.909],[187.439,293.343],[187.962,292.028],[188.602,290.792],[189.263,289.597],[189.727,288.989],[190.603,288.072],[191.527,286.664],[191.931,285.762],[192.386,285.715],[193.117,285.571],[193.839,285.353],[194.545,285.103],[195.441,284.631],[196.321,284.105],[197.014,283.544],[197.633,282.992],[198.4,282.208],[198.895,281.708],[199.352,281.069],[199.718,280.462],[200.159,279.57],[200.227,279.272],[200.224,279.023],[200.149,278.77],[200.487,278.668],[200.782,278.592],[200.618,278.263],[202.354,277.659],[203.298,277.37],[206.636,276.59],[207.958,276.343],[208.938,276.198],[210.413,276.058],[211.174,276.018],[212.596,276.019],[213.532,276.071],[214.805,276.238],[215.459,276.449],[216.747,276.832],[217.337,276.979],[217.942,277.06],[218.567,277.106],[218.734,277.428],[218.98,277.696],[219.287,277.891],[219.635,277.998],[219.977,278.012],[220.313,277.941],[220.62,277.789],[220.881,277.566],[221.078,277.286],[221.2,276.966],[221.238,276.625],[221.192,276.286],[221.979,275.73],[222.627,275.148],[223.093,274.592],[223.768,273.553],[224.549,272.294],[225.912,270.35],[227.096,268.859],[228.377,267.218],[229.863,265.477],[231.932,263.278],[233.271,262.062],[234.728,260.908],[236.351,259.801],[238.333,258.577],[240.035,257.567],[241.242,256.99],[241.837,256.688],[242.966,255.8],[243.906,255.158],[245.446,254.274],[245.787,254.117],[246.151,254.034],[246.487,253.938],[246.781,253.78],[249.008,252.228],[250.206,251.454],[251.278,250.794],[252.441,250.151],[253.57,249.661],[255.229,249.141],[256.493,248.809],[258.317,248.376],[260.387,247.969],[263.712,247.589],[266.876,247.32],[268.121,247.37],[268.9,247.495],[269.342,247.615],[269.806,247.772],[270.149,247.991],[271.374,248.887],[272.203,249.561],[273.108,250.444],[273.907,251.303],[274.513,252.084],[275.047,252.906],[275.417,253.605],[275.718,254.368],[275.774,255.381],[276.358,255.47],[276.833,256.523],[277.828,257.783],[279.457,258.796],[280.656,259.152],[280.758,259.459],[281.708,259.817],[282.366,259.682],[282.886,259.222],[282.966,258.594],[284.014,257.713],[284.722,256.179],[285.138,254.631],[285.563,253.745],[285.905,252.878],[285.935,252.713],[285.878,252.555],[285.749,252.447],[285.559,252.421],[285.206,251.334],[284.774,249.906],[284.335,248.415],[283.989,247.055],[283.782,246.175],[283.63,245.337],[283.499,244.128],[283.389,242.508],[283.303,240.85],[283.262,240.501],[283.188,240.207],[282.978,239.56],[281.681,236.753],[280.042,233.263],[279.724,232.58],[279.503,232.233],[279.207,231.847],[278.871,231.585],[278.927,231.417],[278.941,231.253],[278.916,231.084],[278.846,230.919],[278.725,230.759],[278.558,230.674],[278.354,230.66],[278.162,230.703],[277.963,230.819],[277.839,230.967],[277.424,230.791],[277.044,230.694],[276.626,230.659],[275.489,230.679],[269.423,230.968],[268.957,230.972],[268.239,230.924],[267.552,230.822],[265.054,230.205],[264.53,230.108],[264.171,230.089],[263.65,230.111],[263.182,230.189],[262.635,230.356],[262.027,230.579],[261.598,230.832],[261.1,231.195],[260.22,232.061],[259.441,232.726],[258.938,233.106],[257.363,234.016],[256.602,234.405],[255.929,234.597],[255.338,234.667],[254.686,234.632],[254.021,234.479],[253.453,234.28],[251.989,232.997],[250.681,232.016],[249.498,230.799],[248.308,229.059],[247.305,227.661],[246.201,226.559],[245.436,226.188],[244.332,225.946],[243.587,225.965],[242.977,226.118],[241.781,226.541],[240.156,224.445],[240.078,222.644],[239.407,222.535],[239.018,221.865],[239.08,221.034],[239.673,220.552],[240.33,215.427],[240.89,214.359],[241.531,214.052],[243.34,213.612],[245.598,213.814],[246.919,213.59],[247.96,212.757],[248.888,211.365],[252.526,210.186],[253.827,209.654],[254.568,207.877],[253.477,204.6],[251.818,201.831],[250.182,197.862],[247.542,194.048],[245.197,191.597],[242.244,190.325],[240.558,190.286],[239.16,190.253],[235.85,190.671],[234.258,191.645],[233.039,193.025],[233.268,195.384],[234.044,197.188],[236.911,199.685],[236.856,200.426],[236.418,201.299],[237.708,202.347],[237.438,207.775],[237.873,211.682],[237.195,220.541],[237.233,221.073],[237.791,221.534],[237.796,221.865],[237.802,222.202],[237.387,222.284],[237.137,222.958],[237.523,227.627],[235.446,228.168],[232.786,228.733],[231.552,228.69],[230.318,228.55],[228.795,228.278],[227.448,227.894],[226.127,227.404],[224.688,226.749],[223.722,226.222],[222.935,225.705],[221.849,224.878],[220.741,223.814],[220.028,223.092],[219.219,222.091],[218.527,221.12],[217.885,220.057],[216.526,217.431],[214.929,214.122],[214.748,213.721],[213.951,212.116],[213.422,211.451],[212.779,210.87],[212.123,210.507],[211.471,210.271],[210.723,210.148],[210.062,210.148],[209.432,210.253],[208.522,210.542],[207.402,211.075],[206.309,211.714],[205.084,212.776],[204.257,213.686],[202.791,215.772],[201.553,217.928],[200.258,220.416],[199.508,222.095],[198.602,224.524],[198.309,225.056],[197.86,225.712],[197.331,226.315],[196.684,226.8],[196.246,227.072],[195.674,227.312],[195.008,227.448],[194.159,227.513],[193.426,227.484],[192.583,227.344],[191.934,227.152],[191.472,226.98],[190.958,226.747],[190.372,226.41],[189.943,226.082],[187.413,224.054],[186.081,222.969],[185.183,222.114],[184.748,221.65],[183.494,220.111],[183.146,219.708],[182.789,219.425],[182.343,219.181],[181.94,219.012],[181.533,218.927],[180.918,218.895],[180.361,218.969],[177.272,220.036],[176.673,220.206],[176.163,220.289],[175.708,220.319],[175.412,220.319],[175.106,220.312],[171.803,219.949],[170.767,219.808],[169.879,219.685],[169.179,219.559],[168.601,219.366],[167.97,219.022],[167.287,218.583],[166.527,218.062],[165.854,217.498],[164.825,216.558],[163.522,214.835],[162.122,212.715],[161.11,210.337],[160.474,208.196],[159.98,206.137],[159.813,205.324],[159.597,204.509],[159.402,203.883],[159.709,203.765],[159.886,203.613],[160.029,203.375],[160.295,202.973],[160.584,202.615],[160.991,202.322],[162.21,201.81],[163.123,201.733],[163.471,201.767],[163.793,201.848],[164.218,202.115],[164.931,202.678],[165.277,202.977],[165.585,203.196],[165.889,203.358],[166.283,203.54],[166.505,203.612],[166.74,203.67],[166.984,203.708],[167.228,203.726],[167.42,203.718],[167.639,203.683],[167.922,203.596],[168.26,203.418],[168.906,202.972],[169.958,202.27],[170.64,201.804],[171.397,201.234],[171.92,200.764],[172.193,200.499],[172.48,200.153],[172.756,199.748],[173.142,198.893],[173.339,198.498],[173.447,198.167],[173.514,197.874],[173.532,197.684],[173.522,197.478],[173.499,197.338],[173.434,197.223],[172.787,196.226],[172.764,196.196],[172.949,195.796],[173.12,194.914],[173.518,194.569],[173.828,194.26],[174.128,194.066],[174.833,193.436],[177.342,191.696],[178.84,190.655],[179.483,190.064],[180.083,189.133],[180.359,188.596],[180.853,187.788],[181.972,186.736],[183.032,185.647],[183.836,186.458],[183.912,186.377],[188.199,182.216],[188.904,182.875],[192.424,179.337],[192.828,179.728],[193.479,179.088],[199.302,185.063],[199.359,185.15],[199.489,185.281],[199.611,185.413],[199.815,185.618],[200.387,186.168],[200.699,186.482],[200.812,186.6],[202.723,184.644],[202.925,184.444],[205.1,182.386],[205.418,182.104],[205.725,181.874],[206.092,181.66],[206.585,181.378],[212.029,178.689],[212.229,178.549],[212.762,178.022],[212.97,177.801],[213.079,177.685],[213.981,178.45],[215.12,177.318],[215.34,177.092],[214.443,176.204],[207.91,169.525],[213.996,163.576],[214.433,163.475],[214.987,163.102],[215.651,162.412],[215.906,161.703],[218.913,158.734],[220.932,157.301],[221.45,157.488],[222.496,157.348],[223.117,157.199],[223.701,156.937],[224.54,156.532],[225.015,156.182],[225.137,155.818],[226.664,155.65],[228.246,155.706],[229.804,156.005],[231.403,156.458],[234.033,157.898],[236.317,159.937],[239.035,162.671],[239.751,163.348],[239.498,163.825],[239.503,164.385],[239.78,164.929],[240.267,165.146],[240.744,165.166],[241.107,165.121],[244.24,162.114],[249.502,157.418],[254.566,153.899],[258.816,151.746],[264.218,149.904],[268.526,149.231],[269.409,149.249],[269.409,149.935],[270.167,150.08],[270.215,149.899],[271.009,150.2],[273.176,151.307],[274.548,152.342],[275.796,153.448],[277.056,154.865],[277.779,155.806],[283.595,152.147],[284.135,152.936],[284.241,153.115],[285.364,152.685],[284.874,151.514],[287.038,150.152],[290.014,148.933],[293.623,147.46],[299.424,145.515],[301.825,144.762],[300.868,143.028],[298.374,139.431],[296.631,136.878],[295.285,134.767],[295.423,133.449],[299.532,131.582],[299.077,130.588],[309.718,125.577],[310.942,124.865],[317.448,120.899],[317.039,120.327],[318.052,119.653],[319.655,118.71],[319.801,118.997],[320.846,118.634],[325.605,121.232],[325.669,121.525],[325.607,121.859],[324.601,123.862],[324.631,124.097],[324.716,124.282],[324.868,124.343],[325.205,124.159],[325.966,122.903],[326.68,121.828],[330.935,113.737],[332.094,113.079],[333.109,112.865],[334.152,112.957],[336.083,113.821],[337.683,114.371],[339.822,115.393],[340.638,115.58],[341.646,115.905],[342.608,116.29],[343.741,116.869],[344.692,116.898],[345.978,117.02],[347.192,116.853],[348.313,117.117],[349.42,116.876],[349.849,116.705],[354.14,114.742],[354.989,114.497],[355.724,113.946],[357.036,113.946],[357.911,113.377],[361.639,111.977],[363.118,111.645],[364.369,111.391],[365.515,111.024],[366.556,111.173],[367.353,111.802],[367.739,112.806],[368.078,113.491],[368.791,113.97],[369.717,114.278],[370.373,114.261],[371.074,113.895],[371.916,113.239],[372.259,112.4],[372.55,111.181],[372.517,110.118],[372.453,109.096],[372.562,107.548],[372.47,107.14],[372.383,106.75],[372.48,106.195],[373.284,105.206],[374.204,104.498],[375.986,103.805],[377.546,103.839],[378.963,104.004],[381.977,104.371],[383.899,105.198],[385.915,105.714],[389.109,105.968],[392.609,106.151],[394.113,106.123],[394.477,106.37],[395.372,108.026],[395.902,110.61],[395.926,111.307],[396.054,119.937],[396.626,120.638],[397.41,120.868],[400.396,120.122],[400.91,119.813],[401.495,119.2],[401.918,117.808],[402.29,116.406],[403.417,113.751],[404.599,108.144],[405.681,106.367],[407.23,104.569],[407.705,104.446],[408.195,104.575],[417.723,107.265],[417.951,109.636],[416.599,113.123],[416.514,113.566],[416.636,114.136],[416.938,114.459],[416.905,114.72],[416.402,115.501],[411.6,121.421],[410.958,121.989],[409.209,122.926],[403.332,125.464],[393.458,129.205],[383.609,133.06],[380.671,134.395],[379.972,134.927],[379.261,135.846],[378.876,136.647],[378.662,137.691],[378.588,138.576],[378.743,139.48],[379.1,140.366],[381.306,145.856],[384.243,152.28],[384.518,152.606],[384.893,152.665],[385.12,153.183],[386.229,155.724],[392.69,153.011],[440.136,132.847],[446.439,130.191],[446.862,145.877],[450.0,144.537],[450.0,-130.0]]],[[[450.0,380.261],[449.631,380.066],[449.271,380.055],[448.966,380.287],[448.705,380.699],[448.645,381.451],[448.864,384.509],[449.705,388.078],[450.0,388.855],[450.0,380.261]]],[[[450.0,680.0],[450.0,391.954],[449.87,391.677],[448.833,389.225],[447.826,387.632],[447.608,385.849],[447.162,383.529],[442.248,383.325],[442.069,383.862],[440.629,383.851],[440.405,383.259],[435.521,382.853],[435.057,382.829],[426.039,382.364],[425.759,381.524],[421.391,382.308],[416.071,381.58],[412.711,382.308],[409.519,381.748],[403.583,382.028],[399.943,382.308],[380.755,382.573],[380.769,383.396],[380.82,386.377],[381.315,415.305],[380.755,418.103],[379.82,419.854],[378.888,420.859],[378.597,417.736],[377.513,416.41],[376.443,414.244],[375.74,391.6],[376.256,389.582],[376.648,388.245],[375.911,386.559],[375.71,384.874],[374.949,360.283],[374.464,357.183],[369.256,357.463],[369.106,359.659],[369.598,379.706],[373.624,379.51],[374.017,389.974],[373.201,390.759],[371.784,391.447],[359.12,391.284],[358.354,390.644],[357.554,389.517],[354.357,389.786],[354.264,387.552],[354.181,380.093],[352.728,380.109],[351.363,380.124],[351.444,387.583],[351.478,388.448],[349.713,388.396],[349.517,379.986],[349.317,379.658],[346.28,379.514],[346.062,379.396],[345.92,379.208],[345.787,378.951],[345.68,372.414],[345.552,370.899],[345.345,370.342],[345.208,369.856],[344.941,358.917],[344.778,357.855],[344.643,357.615],[344.44,357.417],[344.057,357.296],[343.305,357.22],[342.151,357.265],[341.422,357.437],[340.741,357.769],[340.245,358.215],[339.814,358.718],[339.56,359.086],[339.465,359.422],[339.5,361.148],[339.778,364.174],[340.148,366.154],[340.206,367.431],[340.024,369.777],[339.836,370.4],[339.704,374.973],[338.978,376.872],[338.491,375.045],[338.463,369.816],[338.433,367.676],[338.018,364.943],[337.918,362.574],[338.102,359.087],[338.06,357.265],[338.027,357.036],[337.873,356.831],[337.668,356.718],[337.199,356.625],[333.878,356.846],[333.221,356.808],[332.606,356.661],[330.577,355.022],[328.245,352.859],[328.058,352.559],[327.96,352.218],[327.76,350.948],[327.686,350.673],[327.535,350.42],[327.275,350.19],[327.044,350.163],[326.798,350.225],[326.481,350.514],[326.315,350.923],[326.212,357.312],[326.182,357.624],[326.113,357.714],[324.868,358.327],[324.418,358.481],[323.912,358.468],[323.036,357.792],[322.589,357.659],[318.225,357.931],[316.714,357.753],[315.215,357.904],[312.373,358.483],[310.474,358.33],[309.826,358.432],[307.899,359.01],[306.788,359.119],[305.997,359.372],[305.418,359.757],[305.116,360.299],[304.891,361.199],[304.778,362.486],[304.896,362.781],[305.254,362.844],[305.519,362.854],[305.538,363.875],[305.248,363.929],[305.076,364.085],[305.001,366.817],[304.98,371.72],[305.314,377.428],[305.263,378.302],[304.168,382.827],[304.304,384.122],[303.856,384.555],[303.159,384.327],[302.226,383.387],[299.028,381.006],[296.85,378.738],[296.54,378.236],[296.416,377.706],[296.515,374.131],[296.796,361.574],[296.913,360.571],[297.291,359.296],[298.078,357.818],[298.402,357.021],[299.107,353.999],[299.57,351.006],[300.036,348.156],[300.191,345.327],[300.176,342.582],[300.189,339.915],[300.13,339.09],[299.939,338.428],[299.673,337.843],[299.015,337.13],[298.718,336.572],[298.489,336.04],[297.835,335.839],[296.841,335.802],[295.799,335.933],[294.845,336.186],[292.514,337.152],[285.388,341.113],[284.883,341.594],[284.408,342.161],[284.088,342.763],[284.035,343.282],[284.137,343.869],[284.005,344.246],[283.747,344.438],[280.474,346.137],[278.386,346.623],[277.058,347.108],[275.558,347.995],[273.787,349.399],[271.61,350.579],[269.974,351.532],[269.57,351.935],[269.209,352.668],[267.637,353.729],[266.426,354.706],[265.979,355.395],[265.548,356.157],[265.088,357.967],[264.579,359.88],[263.571,361.391],[263.158,361.744],[262.587,361.877],[261.102,361.671],[260.094,361.044],[259.095,360.471],[258.065,360.566],[256.605,358.295],[255.554,358.946],[237.008,369.484],[223.494,377.047],[218.215,379.989],[216.9,380.72],[215.136,381.375],[214.479,380.809],[214.777,380.577],[213.496,378.838],[212.911,377.462],[212.836,377.286],[212.398,377.373],[212.615,379.123],[213.885,381.017],[214.216,380.966],[214.7,381.658],[214.295,383.023],[212.785,383.379],[212.219,384.074],[211.766,384.973],[211.42,385.875],[208.452,387.46],[205.543,388.68],[204.605,389.441],[199.962,393.331],[188.986,402.228],[182.434,405.137],[177.899,406.032],[173.754,406.704],[167.651,409.613],[161.715,415.32],[157.679,420.541],[155.891,419.237],[153.707,418.734],[150.683,419.405],[148.16,422.5],[149.209,424.947],[148.592,427.894],[148.149,429.49],[147.95,430.193],[148.05,433.434],[147.243,441.969],[147.486,442.804],[147.465,443.688],[145.157,449.033],[145.138,450.609],[145.812,451.724],[145.738,453.881],[146.369,457.542],[145.255,458.741],[143.998,459.143],[143.165,458.75],[142.597,456.778],[141.352,455.635],[138.557,454.96],[134.278,455.909],[131.43,455.3],[126.39,452.712],[122.05,452.292],[120.762,452.802],[119.932,453.474],[119.864,454.136],[120.24,454.56],[121.064,454.965],[122.417,454.796],[124.723,455.18],[128.048,456.816],[128.902,457.236],[132.646,459.868],[134.531,461.413],[135.816,462.466],[136.674,464.022],[137.62,464.938],[138.645,466.54],[137.421,467.272],[135.834,468.221],[135.339,468.517],[134.459,469.044],[132.854,470.003],[130.722,468.898],[126.34,466.454],[124.66,465.726],[123.915,465.594],[122.966,465.519],[117.068,465.527],[113.518,465.815],[111.251,466.085],[109.688,466.359],[107.806,467.12],[104.362,468.944],[102.621,470.247],[100.486,472.049],[99.008,473.176],[97.701,474.05],[96.393,474.782],[94.437,475.475],[92.946,475.881],[91.762,476.04],[90.972,475.887],[89.94,475.33],[88.939,474.419],[88.105,473.512],[87.376,472.161],[86.815,471.866],[86.01,471.022],[83.574,469.347],[77.535,466.846],[77.133,466.759],[76.736,466.776],[76.238,466.963],[75.708,467.416],[75.611,467.623],[75.617,467.74],[75.677,467.79],[75.778,467.797],[75.919,467.736],[76.486,467.268],[76.899,467.318],[77.516,467.522],[77.615,467.623],[77.771,469.065],[77.449,470.647],[76.739,471.974],[75.311,473.928],[74.561,475.232],[73.371,477.419],[71.885,479.223],[70.027,480.746],[68.81,481.404],[67.036,481.991],[66.109,481.925],[64.018,480.497],[61.921,478.269],[61.664,478.209],[61.333,478.4],[61.246,478.758],[61.448,479.161],[64.255,481.877],[64.778,482.895],[64.15,485.939],[60.515,494.025],[56.632,503.24],[54.043,508.166],[51.739,511.885],[50.764,513.26],[48.8,515.234],[45.867,516.777],[43.639,517.678],[41.915,517.901],[41.277,517.811],[39.961,517.625],[38.902,517.413],[38.356,516.862],[38.16,515.902],[38.141,513.694],[37.726,512.872],[37.376,512.694],[37.167,512.886],[37.093,513.389],[36.852,514.803],[36.229,515.964],[35.52,516.639],[34.678,517.17],[34.33,517.313],[33.278,517.792],[31.539,517.998],[28.831,518.088],[24.152,518.351],[23.435,518.278],[21.905,518.63],[20.844,518.761],[18.617,518.372],[16.831,518.024],[15.306,518.122],[9.475,517.708],[7.114,517.317],[4.621,517.648],[1.728,517.691],[0.587,517.513],[-0.093,517.316],[-0.279,517.119],[-0.53,516.425],[-0.58,516.067],[-0.846,516.033],[-1.119,515.998],[-1.24,515.982],[-2.814,516.975],[-4.838,518.237],[-6.742,519.078],[-7.638,519.388],[-8.805,519.05],[-9.785,519.118],[-11.795,519.78],[-13.003,520.09],[-13.687,520.174],[-19.113,520.28],[-19.114,520.135],[-19.264,519.98],[-19.925,519.967],[-20.06,520.11],[-20.062,520.173],[-22.333,520.098],[-23.754,520.468],[-26.301,521.131],[-26.392,520.997],[-29.073,521.503],[-29.659,521.347],[-29.855,521.424],[-30.036,521.934],[-30.658,522.201],[-34.091,523.264],[-35.787,523.351],[-45.801,522.909],[-46.368,522.721],[-47.021,522.858],[-51.888,522.597],[-54.679,522.595],[-57.084,522.836],[-59.785,523.708],[-63.941,525.766],[-67.652,528.526],[-87.227,553.465],[-89.951,556.74],[-94.211,560.795],[-98.571,563.638],[-106.723,568.394],[-110.278,570.17],[-114.495,571.633],[-115.637,571.878],[-123.245,572.988],[-123.763,572.883],[-124.129,572.724],[-125.366,572.956],[-125.986,573.524],[-126.706,574.035],[-128.512,574.765],[-129.133,575.016],[-129.721,575.387],[-129.761,575.419],[-132.22,577.356],[-133.556,578.144],[-135.597,579.141],[-137.273,579.81],[-137.693,579.889],[-138.044,579.907],[-138.273,579.883],[-138.694,579.806],[-139.04,579.721],[-139.416,579.545],[-139.775,579.334],[-140.108,579.07],[-140.454,578.712],[-140.651,578.467],[-140.994,577.652],[-141.091,577.696],[-140.754,578.464],[-140.672,578.651],[-141.827,578.94],[-142.933,579.019],[-144.269,578.987],[-145.438,578.846],[-145.44,578.788],[-145.515,576.021],[-145.535,575.276],[-145.541,575.031],[-145.613,572.385],[-145.582,572.051],[-145.28,571.862],[-145.214,571.762],[-145.233,571.595],[-145.531,571.43],[-145.928,571.362],[-146.272,571.516],[-146.384,571.733],[-146.395,572.355],[-146.251,573.189],[-146.164,575.595],[-146.549,576.47],[-147.058,577.328],[-148.607,579.397],[-150.453,581.729],[-153.08,584.287],[-155.177,585.729],[-157.395,582.931],[-160.742,582.842],[-163.702,583.568],[-166.766,585.737],[-172.712,591.301],[-179.324,596.837],[-182.235,598.397],[-185.53,599.159],[-186.662,599.263],[-190.524,599.617],[-198.471,598.782],[-209.913,599.676],[-220.592,601.11],[-224.93,600.6],[-231.371,605.773],[-234.17,607.451],[-238.16,613.604],[-240.61,617.18],[-241.8,618.917],[-245.513,623.828],[-249.781,628.078],[-250.647,628.94],[-268.68,634.087],[-271.34,633.947],[-272.093,632.943],[-272.81,631.99],[-276.29,630.027],[-277.149,629.543],[-280.579,629.333],[-286.486,635.823],[-287.999,636.813],[-288.979,642.196],[-291.531,645.754],[-292.689,647.369],[-294.314,647.369],[-294.673,647.015],[-295.187,646.977],[-295.728,647.167],[-296.13,647.637],[-296.297,648.23],[-296.199,648.664],[-296.746,649.23],[-297.455,649.704],[-298.463,650.257],[-300.051,651.097],[-301.297,651.673],[-302.559,652.074],[-303.854,652.408],[-304.798,651.773],[-312.218,649.047],[-314.738,648.628],[-316.605,648.892],[-318.856,650.341],[-319.434,650.889],[-320.13,651.051],[-320.856,650.971],[-321.807,650.321],[-322.852,650.1],[-323.442,650.166],[-324.042,650.413],[-325.288,651.783],[-325.912,652.509],[-326.3,653.248],[-327.205,655.002],[-329.241,656.427],[-330.798,656.58],[-331.99,656.927],[-334.058,657.786],[-336.105,656.629],[-338.674,655.402],[-339.106,655.196],[-341.467,653.614],[-341.578,651.766],[-342.581,649.771],[-346.72,645.395],[-348.064,643.381],[-350.416,644.724],[-352.375,643.717],[-355.007,644.835],[-357.751,643.829],[-362.959,638.124],[-366.767,637.006],[-370.911,633.818],[-376.074,632.435],[-389.833,631.848],[-397.385,634.258],[-399.412,637.76],[-402.397,640.976],[-404.297,642.49],[-406.226,643.343],[-408.424,642.654],[-411.854,641.703],[-416.442,642.172],[-419.358,643.678],[-421.519,645.121],[-422.273,646.792],[-424.114,648.61],[-427.355,649.606],[-428.341,649.922],[-428.903,650.919],[-429.108,652.734],[-430.167,653.578],[-432.668,655.061],[-436.927,658.369],[-437.917,658.621],[-439.335,658.982],[-440.297,659.724],[-440.578,660.775],[-440.641,661.011],[-442.147,661.79],[-443.805,662.419],[-446.465,662.388],[-447.1,661.609],[-447.917,661.409],[-448.842,661.717],[-449.169,662.605],[-450.838,662.46],[-451.164,661.717],[-451.799,661.5],[-452.144,661.844],[-452.236,662.285],[-458.095,660.685],[-460.943,660.667],[-462.915,660.918],[-463.204,660.955],[-464.717,659.743],[-466.549,657.224],[-467.782,656.228],[-467.508,655.395],[-474.989,652.945],[-475.198,652.876],[-476.924,652.313],[-475.981,649.428],[-476.494,648.24],[-477.346,647.503],[-479.619,646.695],[-480.762,646.141],[-481.51,645.781],[-483.706,644.01],[-486.301,642.795],[-487.911,641.607],[-492.198,638.279],[-496.661,635.756],[-500.318,634.364],[-505.462,632.943],[-508.001,632.868],[-512.411,633.428],[-515.91,632.379],[-519.2,632.868],[-523.54,631.4],[-526.784,631.308],[-528.58,636.783],[-529.25,636.602],[-529.72,636.475],[-531.17,636.084],[-531.173,634.382],[-533.622,631.986],[-536.318,632.525],[-536.91,634.197],[-541.709,638.004],[-542.649,642.725],[-545.45,641.327],[-547.666,643.244],[-544.329,644.403],[-547.969,648.318],[-550.77,652.512],[-551.582,652.597],[-553.43,652.792],[-556.746,655.809],[-561.51,654.462],[-567.761,654.5],[-575.091,655.318],[-575.345,655.346],[-578.739,653.756],[-578.824,653.716],[-581.872,649.448],[-582.778,644.832],[-584.333,641.065],[-585.558,639.003],[-586.311,638.487],[-586.661,637.019],[-587.274,636.556],[-587.492,635.752],[-587.439,634.625],[-587.203,634.188],[-586.643,633.987],[-585.795,632.536],[-586.005,631.662],[-586.005,630.867],[-585.681,630.474],[-585.357,629.565],[-584.674,628.595],[-585.252,627.258],[-586.101,626.922],[-586.337,626.529],[-586.202,625.729],[-586.477,625.366],[-587.274,624.977],[-587.483,624.628],[-588.166,624.532],[-588.875,624.942],[-589.802,625.047],[-590.065,625.231],[-590.371,625.178],[-590.581,624.785],[-591.106,624.095],[-591.071,622.592],[-591.569,622.216],[-592.042,622.268],[-592.987,622.933],[-593.057,623.431],[-593.171,623.675],[-593.398,623.474],[-593.967,622.784],[-594.955,622.81],[-597.45,623.553],[-597.896,624.112],[-599.436,624.488],[-599.991,625.111],[-600.477,625.79],[-601.046,625.764],[-601.833,625.397],[-602.638,625.58],[-603.145,625.982],[-603.802,626.044],[-604.432,625.764],[-604.817,625.414],[-605.018,624.794],[-606.462,623.483],[-607.118,623.186],[-607.984,623.571],[-608.211,624.23],[-608.658,624.593],[-609.441,624.484],[-610.027,624.654],[-610.211,625.025],[-609.416,626.662],[-609.292,626.917],[-609.515,630.17],[-610.014,631.094],[-610.377,631.309],[-610.678,631.252],[-611.004,631.191],[-611.523,631.011],[-611.86,631.204],[-612.228,631.89],[-612.315,632.542],[-612.403,633.218],[-612.403,634.617],[-612.998,635.77],[-613.978,636.539],[-615.273,637.133],[-617.514,636.679],[-618.158,636.317],[-619.193,635.735],[-619.508,634.547],[-618.598,633.253],[-618.311,632.183],[-618.136,631.499],[-617.203,630.452],[-616.566,629.664],[-616.95,628.275],[-616.069,627.234],[-615.778,626.233],[-616.099,625.371],[-615.568,624.74],[-615.602,623.193],[-615.029,621.748],[-614.975,620.691],[-615.4,620.214],[-615.566,619.454],[-615.046,617.159],[-614.19,613.71],[-613.383,612.063],[-613.37,611.24],[-613.595,610.417],[-613.002,608.865],[-613.494,607.039],[-613.456,605.723],[-613.608,603.981],[-613.032,604.194],[-612.647,603.649],[-612.98,602.914],[-612.438,602.161],[-613.347,599.631],[-614.264,599.933],[-615.466,598.03],[-615.449,597.591],[-616.079,596.38],[-615.82,596.045],[-616.679,594.379],[-618.678,592.026],[-619.299,590.146],[-619.803,589.863],[-621.137,588.584],[-622.829,588.508],[-623.818,587.865],[-624.331,586.227],[-625.661,584.747],[-628.227,582.793],[-629.059,581.115],[-628.8,580.101],[-628.994,578.973],[-631.318,578.727],[-632.147,577.413],[-632.807,576.919],[-633.399,577.104],[-634.11,576.151],[-635.686,576.774],[-635.909,578.227],[-636.781,579.339],[-636.86,579.97],[-636.701,580.886],[-636.954,581.911],[-637.0,583.442],[-637.593,583.29],[-638.564,583.484],[-641.739,582.444],[-642.577,582.084],[-642.725,580.762],[-642.307,580.283],[-642.56,579.422],[-642.293,579.195],[-642.106,578.308],[-643.289,577.61],[-644.751,578.352],[-645.053,578.858],[-645.032,579.917],[-645.356,579.738],[-645.262,578.49],[-645.39,577.528],[-646.426,577.084],[-647.115,576.38],[-647.503,576.677],[-647.775,576.687],[-647.916,577.137],[-648.282,577.045],[-648.504,576.666],[-648.976,576.367],[-649.416,576.548],[-649.799,576.383],[-650.809,576.486],[-651.804,577.156],[-652.243,576.829],[-652.741,576.876],[-654.138,577.836],[-655.16,578.893],[-655.478,580.02],[-656.635,580.275],[-656.856,580.451],[-658.077,580.264],[-659.199,579.841],[-659.903,579.316],[-660.365,578.537],[-660.7,577.337],[-661.075,577.19],[-661.555,574.929],[-661.08,573.931],[-661.274,572.269],[-661.68,571.913],[-661.654,569.974],[-661.579,568.551],[-661.577,567.433],[-661.373,566.89],[-661.512,564.538],[-661.099,563.835],[-660.159,562.748],[-660.844,561.666],[-660.818,560.389],[-661.08,559.185],[-661.499,558.999],[-662.494,559.273],[-662.41,558.642],[-662.385,557.955],[-663.027,557.475],[-662.381,557.233],[-662.638,556.418],[-664.352,557.493],[-664.478,557.884],[-664.978,557.728],[-665.086,557.1],[-665.484,556.88],[-666.002,555.041],[-667.378,555.099],[-667.542,555.61],[-667.995,555.863],[-667.673,556.852],[-667.899,557.065],[-669.562,555.992],[-670.422,555.064],[-670.743,554.973],[-670.967,555.233],[-672.305,554.382],[-672.765,553.848],[-674.268,554.048],[-674.787,555.003],[-675.936,555.014],[-675.573,552.872],[-677.477,552.262],[-677.556,551.396],[-678.518,551.366],[-678.423,551.034],[-677.289,550.587],[-677.348,550.059],[-678.448,550.256],[-678.652,550.662],[-678.983,550.299],[-680.358,549.589],[-681.062,549.497],[-681.435,549.232],[-681.447,550.163],[-681.712,550.095],[-681.931,550.265],[-682.093,550.666],[-682.589,550.863],[-682.095,549.718],[-682.162,549.485],[-682.468,549.25],[-682.948,548.421],[-683.706,548.377],[-684.216,548.559],[-684.436,549.562],[-684.5,549.851],[-683.692,551.926],[-684.869,552.923],[-685.439,553.19],[-685.616,553.271],[-687.719,554.236],[-687.741,555.436],[-687.287,555.878],[-688.225,556.803],[-688.14,557.369],[-688.083,557.746],[-686.988,558.511],[-687.63,559.761],[-688.092,559.736],[-688.597,559.853],[-688.955,560.016],[-689.174,560.283],[-692.486,558.819],[-692.773,558.218],[-694.036,558.054],[-695.273,558.535],[-695.443,559.188],[-695.111,560.75],[-695.282,561.289],[-696.434,563.964],[-696.895,563.862],[-697.111,563.933],[-697.542,564.907],[-698.095,565.038],[-700.262,567.702],[-700.431,568.489],[-699.922,569.751],[-700.292,570.581],[-700.722,571.313],[-700.576,572.131],[-700.327,573.494],[-701.132,574.446],[-701.071,575.066],[-701.364,575.695],[-701.006,577.405],[-701.792,577.641],[-702.233,577.273],[-703.201,577.741],[-703.382,578.724],[-703.069,578.977],[-703.711,580.313],[-704.051,582.004],[-704.38,582.43],[-704.335,583.432],[-704.938,583.685],[-705.599,583.564],[-706.11,582.965],[-706.809,583.075],[-707.396,583.954],[-706.945,585.566],[-706.691,585.753],[-705.958,587.041],[-705.399,588.041],[-704.359,589.722],[-703.101,590.413],[-703.034,592.024],[-703.169,593.118],[-703.989,593.503],[-702.849,594.982],[-701.934,596.865],[-701.534,597.043],[-701.68,597.809],[-701.378,598.35],[-701.624,598.546],[-701.93,599.012],[-702.294,598.701],[-702.964,598.799],[-703.584,600.469],[-704.037,600.628],[-704.286,600.937],[-704.545,600.788],[-704.808,600.959],[-704.718,601.541],[-705.019,601.89],[-705.299,602.813],[-705.608,603.045],[-705.524,604.498],[-704.832,604.859],[-704.479,605.131],[-704.299,605.691],[-703.766,606.09],[-703.565,607.12],[-703.189,607.383],[-703.188,607.847],[-703.418,608.253],[-703.835,608.413],[-703.907,608.745],[-705.42,608.473],[-705.696,608.633],[-706.649,608.794],[-706.813,609.015],[-706.768,609.171],[-707.237,609.35],[-707.134,609.988],[-707.202,610.255],[-707.674,610.321],[-707.785,610.639],[-708.098,610.784],[-708.023,611.277],[-708.439,611.771],[-709.141,611.995],[-709.285,612.381],[-709.297,612.647],[-709.529,612.833],[-709.688,613.199],[-709.847,613.857],[-709.049,614.451],[-708.312,614.714],[-707.646,616.224],[-708.343,616.221],[-710.047,616.729],[-710.501,617.197],[-711.188,617.043],[-711.451,617.403],[-712.093,617.477],[-712.647,618.231],[-713.263,618.175],[-713.294,619.101],[-713.567,619.55],[-713.612,619.84],[-713.302,620.637],[-713.055,621.128],[-713.251,621.268],[-713.475,620.883],[-714.154,620.522],[-714.041,621.241],[-713.38,622.134],[-714.101,621.946],[-715.088,622.275],[-714.925,623.615],[-714.034,624.5],[-713.782,624.837],[-713.386,624.914],[-713.353,625.413],[-713.148,625.711],[-713.044,626.355],[-712.738,626.969],[-712.531,628.016],[-712.025,628.496],[-711.269,629.565],[-711.122,629.99],[-710.886,630.239],[-710.86,630.821],[-711.059,631.017],[-711.09,631.558],[-710.792,632.089],[-710.629,632.443],[-709.874,633.141],[-709.939,633.246],[-710.031,633.296],[-710.549,633.122],[-710.948,633.006],[-711.269,633.391],[-711.237,633.852],[-711.047,634.294],[-711.419,635.359],[-711.503,636.211],[-710.451,640.291],[-708.866,644.536],[-708.698,645.264],[-708.645,648.574],[-710.11,650.652],[-711.522,649.974],[-713.514,649.778],[-714.295,650.043],[-714.949,650.739],[-714.741,651.818],[-715.216,652.218],[-715.596,653.201],[-715.663,654.062],[-715.856,654.553],[-715.515,655.395],[-715.097,655.521],[-714.489,655.663],[-714.725,656.106],[-714.63,656.403],[-714.16,656.548],[-714.091,657.254],[-714.285,657.665],[-714.267,658.519],[-714.052,659.297],[-713.517,659.265],[-713.232,660.498],[-712.009,665.651],[-711.492,667.468],[-709.686,669.726],[-707.306,673.409],[-706.167,675.587],[-705.057,678.977],[-704.451,680.0],[450.0,680.0]]],[[[-733.393,680.0],[-733.272,679.793],[-733.393,678.78],[-733.742,677.784],[-734.515,677.538],[-734.904,677.397],[-735.3,677.528],[-735.775,678.5],[-735.81,679.758],[-735.787,680.0],[-733.393,680.0]]],[[[-950.0,680.0],[-936.689,680.0],[-936.644,679.889],[-936.671,678.429],[-936.897,677.012],[-936.525,674.279],[-937.274,673.94],[-937.788,672.605],[-936.393,669.799],[-936.372,668.396],[-936.03,667.365],[-935.609,666.526],[-935.839,665.945],[-937.054,665.721],[-937.207,665.691],[-937.526,666.402],[-937.964,666.744],[-938.434,666.404],[-938.802,665.987],[-938.856,665.235],[-938.462,664.838],[-938.802,664.17],[-940.382,664.421],[-941.24,664.964],[-942.071,664.817],[-942.331,665.563],[-942.96,665.772],[-943.25,666.764],[-944.986,666.816],[-946.621,666.503],[-946.807,664.833],[-948.028,663.127],[-947.841,660.492],[-948.182,660.022],[-948.965,658.717],[-950.0,657.933],[-950.0,680.0]]],[[[-751.941,658.067],[-753.152,658.619],[-753.685,658.58],[-753.96,658.284],[-754.288,658.107],[-754.486,658.064],[-754.996,658.714],[-755.589,659.634],[-756.005,660.5],[-756.445,661.381],[-756.325,662.155],[-755.875,662.918],[-755.267,663.918],[-754.429,664.934],[-753.968,665.027],[-753.682,664.675],[-753.442,664.257],[-752.547,663.763],[-751.79,663.41],[-751.459,662.973],[-750.465,663.04],[-749.751,662.637],[-749.329,661.746],[-749.117,660.992],[-749.391,660.241],[-749.489,659.565],[-749.276,659.263],[-749.283,658.409],[-750.273,657.642],[-751.135,657.454],[-751.941,658.067]]],[[[-736.743,663.704],[-736.946,664.109],[-737.313,664.221],[-737.892,664.224],[-738.126,664.306],[-739.144,665.682],[-739.131,667.542],[-739.011,668.716],[-738.502,670.186],[-738.133,671.01],[-737.524,672.285],[-737.744,673.531],[-737.981,673.94],[-738.074,674.533],[-738.406,676.05],[-738.161,677.256],[-737.471,677.411],[-737.023,677.084],[-734.997,673.764],[-734.845,672.897],[-734.48,672.502],[-734.48,671.543],[-734.586,669.718],[-735.089,668.44],[-734.967,667.755],[-734.193,667.232],[-734.564,664.893],[-734.996,663.896],[-735.613,663.493],[-736.296,663.401],[-736.743,663.704]]],[[[320.887,-28.76],[320.869,-28.47],[320.794,-28.25],[320.427,-28.078],[319.894,-28.089],[319.3,-27.929],[318.846,-27.575],[318.818,-27.324],[319.954,-26.417],[320.727,-26.155],[321.425,-25.847],[322.261,-25.649],[322.933,-25.227],[323.488,-25.001],[324.701,-25.108],[326.642,-25.375],[326.969,-25.602],[327.137,-25.905],[327.052,-26.338],[326.497,-26.891],[325.907,-27.191],[325.521,-27.764],[325.2,-28.099],[324.921,-28.079],[324.664,-27.852],[324.045,-27.983],[322.757,-28.842],[321.987,-29.205],[321.675,-29.301],[321.366,-29.246],[321.201,-29.169],[321.048,-29.011],[320.887,-28.76]]],[[[27.921,337.773],[27.76,337.651],[27.624,337.585],[27.485,337.593],[27.367,337.549],[27.197,337.575],[27.135,337.65],[27.113,337.733],[27.026,337.82],[26.934,337.973],[26.912,338.052],[26.951,338.209],[26.947,338.288],[26.973,338.41],[27.056,338.472],[27.223,338.498],[27.389,338.467],[27.494,338.41],[27.595,338.437],[27.717,338.441],[27.921,338.499],[28.114,338.468],[28.131,338.355],[28.127,338.232],[28.017,338.145],[27.987,338.044],[27.921,337.773]]],[[[28.263,337.716],[28.179,337.703],[28.048,337.773],[27.966,337.824],[28.013,337.887],[28.032,338.073],[28.276,338.223],[28.398,338.254],[28.503,338.132],[28.407,338.035],[28.433,337.996],[28.533,337.922],[28.446,337.782],[28.35,337.725],[28.263,337.716]]]],"water":[[[450.0,380.261],[450.0,144.537],[446.862,145.877],[446.439,130.191],[440.136,132.847],[392.69,153.011],[386.229,155.724],[385.12,153.183],[384.893,152.665],[384.518,152.606],[384.243,152.28],[381.306,145.856],[379.1,140.366],[378.743,139.48],[378.588,138.576],[378.662,137.691],[378.876,136.647],[379.261,135.846],[379.972,134.927],[380.671,134.395],[383.609,133.06],[393.458,129.205],[403.332,125.464],[409.209,122.926],[410.958,121.989],[411.6,121.421],[416.402,115.501],[416.905,114.72],[416.938,114.459],[416.636,114.136],[416.514,113.566],[416.599,113.123],[417.951,109.636],[417.723,107.265],[408.195,104.575],[407.705,104.446],[407.23,104.569],[405.681,106.367],[404.599,108.144],[403.417,113.751],[402.29,116.406],[401.918,117.808],[401.495,119.2],[400.91,119.813],[400.396,120.122],[397.41,120.868],[396.626,120.638],[396.054,119.937],[395.926,111.307],[395.902,110.61],[395.372,108.026],[394.477,106.37],[394.113,106.123],[392.609,106.151],[389.109,105.968],[385.915,105.714],[383.899,105.198],[381.977,104.371],[378.963,104.004],[377.546,103.839],[375.986,103.805],[374.204,104.498],[373.284,105.206],[372.48,106.195],[372.383,106.75],[372.47,107.14],[372.562,107.548],[372.453,109.096],[372.517,110.118],[372.55,111.181],[372.259,112.4],[371.916,113.239],[371.074,113.895],[370.373,114.261],[369.717,114.278],[368.791,113.97],[368.078,113.491],[367.739,112.806],[367.353,111.802],[366.556,111.173],[365.515,111.024],[364.369,111.391],[363.118,111.645],[361.639,111.977],[357.911,113.377],[357.036,113.946],[355.724,113.946],[354.989,114.497],[354.14,114.742],[349.849,116.705],[349.42,116.876],[348.313,117.117],[347.192,116.853],[345.978,117.02],[344.692,116.898],[343.741,116.869],[342.608,116.29],[341.646,115.905],[340.638,115.58],[339.822,115.393],[337.683,114.371],[336.083,113.821],[334.152,112.957],[333.109,112.865],[332.094,113.079],[330.935,113.737],[326.68,121.828],[325.966,122.903],[325.205,124.159],[324.868,124.343],[324.716,124.282],[324.631,124.097],[324.601,123.862],[325.607,121.859],[325.669,121.525],[325.605,121.232],[320.846,118.634],[319.801,118.997],[319.655,118.71],[318.052,119.653],[317.039,120.327],[317.448,120.899],[310.942,124.865],[309.718,125.577],[299.077,130.588],[299.532,131.582],[295.423,133.449],[295.285,134.767],[296.631,136.878],[298.374,139.431],[300.868,143.028],[301.825,144.762],[299.424,145.515],[293.623,147.46],[290.014,148.933],[287.038,150.152],[284.874,151.514],[285.364,152.685],[284.241,153.115],[284.135,152.936],[283.595,152.147],[277.779,155.806],[277.056,154.865],[275.796,153.448],[274.548,152.342],[273.176,151.307],[271.009,150.2],[270.215,149.899],[270.167,150.08],[269.409,149.935],[269.409,149.249],[268.526,149.231],[264.218,149.904],[258.816,151.746],[254.566,153.899],[249.502,157.418],[244.24,162.114],[241.107,165.121],[240.744,165.166],[240.267,165.146],[239.78,164.929],[239.503,164.385],[239.498,163.825],[239.751,163.348],[239.035,162.671],[236.317,159.937],[234.033,157.898],[231.403,156.458],[229.804,156.005],[228.246,155.706],[226.664,155.65],[225.137,155.818],[225.015,156.182],[224.54,156.532],[223.701,156.937],[223.117,157.199],[222.496,157.348],[221.45,157.488],[220.932,157.301],[218.913,158.734],[215.906,161.703],[215.651,162.412],[214.987,163.102],[214.433,163.475],[213.996,163.576],[207.91,169.525],[214.443,176.204],[215.34,177.092],[215.12,177.318],[213.981,178.45],[213.079,177.685],[212.97,177.801],[212.762,178.022],[212.229,178.549],[212.029,178.689],[206.585,181.378],[206.092,181.66],[205.725,181.874],[205.418,182.104],[205.1,182.386],[202.925,184.444],[202.723,184.644],[200.812,186.6],[200.699,186.482],[200.387,186.168],[199.815,185.618],[199.611,185.413],[199.489,185.281],[199.359,185.15],[199.302,185.063],[193.479,179.088],[192.828,179.728],[192.424,179.337],[188.904,182.875],[188.199,182.216],[183.912,186.377],[183.836,186.458],[183.032,185.647],[181.972,186.736],[180.853,187.788],[180.359,188.596],[180.083,189.133],[179.483,190.064],[178.84,190.655],[177.342,191.696],[174.833,193.436],[174.128,194.066],[173.828,194.26],[173.518,194.569],[173.12,194.914],[172.949,195.796],[172.764,196.196],[172.787,196.226],[173.434,197.223],[173.499,197.338],[173.522,197.478],[173.532,197.684],[173.514,197.874],[173.447,198.167],[173.339,198.498],[173.142,198.893],[172.756,199.748],[172.48,200.153],[172.193,200.499],[171.92,200.764],[171.397,201.234],[170.64,201.804],[169.958,202.27],[168.906,202.972],[168.26,203.418],[167.922,203.596],[167.639,203.683],[167.42,203.718],[167.228,203.726],[166.984,203.708],[166.74,203.67],[166.505,203.612],[166.283,203.54],[165.889,203.358],[165.585,203.196],[165.277,202.977],[164.931,202.678],[164.218,202.115],[163.793,201.848],[163.471,201.767],[163.123,201.733],[162.21,201.81],[160.991,202.322],[160.584,202.615],[160.295,202.973],[160.029,203.375],[159.886,203.613],[159.709,203.765],[159.402,203.883],[159.597,204.509],[159.813,205.324],[159.98,206.137],[160.474,208.196],[161.11,210.337],[162.122,212.715],[163.522,214.835],[164.825,216.558],[165.854,217.498],[166.527,218.062],[167.287,218.583],[167.97,219.022],[168.601,219.366],[169.179,219.559],[169.879,219.685],[170.767,219.808],[171.803,219.949],[175.106,220.312],[175.412,220.319],[175.708,220.319],[176.163,220.289],[176.673,220.206],[177.272,220.036],[180.361,218.969],[180.918,218.895],[181.533,218.927],[181.94,219.012],[182.343,219.181],[182.789,219.425],[183.146,219.708],[183.494,220.111],[184.748,221.65],[185.183,222.114],[186.081,222.969],[187.413,224.054],[189.943,226.082],[190.372,226.41],[190.958,226.747],[191.472,226.98],[191.934,227.152],[192.583,227.344],[193.426,227.484],[194.159,227.513],[195.008,227.448],[195.674,227.312],[196.246,227.072],[196.684,226.8],[197.331,226.315],[197.86,225.712],[198.309,225.056],[198.602,224.524],[199.508,222.095],[200.258,220.416],[201.553,217.928],[202.791,215.772],[204.257,213.686],[205.084,212.776],[206.309,211.714],[207.402,211.075],[208.522,210.542],[209.432,210.253],[210.062,210.148],[210.723,210.148],[211.471,210.271],[212.123,210.507],[212.779,210.87],[213.422,211.451],[213.951,212.116],[214.748,213.721],[214.929,214.122],[216.526,217.431],[217.885,220.057],[218.527,221.12],[219.219,222.091],[220.028,223.092],[220.741,223.814],[221.849,224.878],[222.935,225.705],[223.722,226.222],[224.688,226.749],[226.127,227.404],[227.448,227.894],[228.795,228.278],[230.318,228.55],[231.552,228.69],[232.786,228.733],[235.446,228.168],[237.523,227.627],[237.137,222.958],[237.387,222.284],[237.802,222.202],[237.796,221.865],[237.791,221.534],[237.233,221.073],[237.195,220.541],[237.873,211.682],[237.438,207.775],[237.708,202.347],[236.418,201.299],[236.856,200.426],[236.911,199.685],[234.044,197.188],[233.268,195.384],[233.039,193.025],[234.258,191.645],[235.85,190.671],[239.16,190.253],[240.558,190.286],[242.244,190.325],[245.197,191.597],[247.542,194.048],[250.182,197.862],[251.818,201.831],[253.477,204.6],[254.568,207.877],[253.827,209.654],[252.526,210.186],[248.888,211.365],[247.96,212.757],[246.919,213.59],[245.598,213.814],[243.34,213.612],[241.531,214.052],[240.89,214.359],[240.33,215.427],[239.673,220.552],[239.08,221.034],[239.018,221.865],[239.407,222.535],[240.078,222.644],[240.156,224.445],[241.781,226.541],[242.977,226.118],[243.587,225.965],[244.332,225.946],[245.436,226.188],[246.201,226.559],[247.305,227.661],[248.308,229.059],[249.498,230.799],[250.681,232.016],[251.989,232.997],[253.453,234.28],[254.021,234.479],[254.686,234.632],[255.338,234.667],[255.929,234.597],[256.602,234.405],[257.363,234.016],[258.938,233.106],[259.441,232.726],[260.22,232.061],[261.1,231.195],[261.598,230.832],[262.027,230.579],[262.635,230.356],[263.182,230.189],[263.65,230.111],[264.171,230.089],[264.53,230.108],[265.054,230.205],[267.552,230.822],[268.239,230.924],[268.957,230.972],[269.423,230.968],[275.489,230.679],[276.626,230.659],[277.044,230.694],[277.424,230.791],[277.839,230.967],[277.963,230.819],[278.162,230.703],[278.354,230.66],[278.558,230.674],[278.725,230.759],[278.846,230.919],[278.916,231.084],[278.941,231.253],[278.927,231.417],[278.871,231.585],[279.207,231.847],[279.503,232.233],[279.724,232.58],[280.042,233.263],[281.681,236.753],[282.978,239.56],[283.188,240.207],[283.262,240.501],[283.303,240.85],[283.389,242.508],[283.499,244.128],[283.63,245.337],[283.782,246.175],[283.989,247.055],[284.335,248.415],[284.774,249.906],[285.206,251.334],[285.559,252.421],[285.749,252.447],[285.878,252.555],[285.935,252.713],[285.905,252.878],[285.563,253.745],[285.138,254.631],[284.722,256.179],[284.014,257.713],[282.966,258.594],[282.886,259.222],[282.366,259.682],[281.708,259.817],[280.758,259.459],[280.656,259.152],[279.457,258.796],[277.828,257.783],[276.833,256.523],[276.358,255.47],[275.774,255.381],[275.718,254.368],[275.417,253.605],[275.047,252.906],[274.513,252.084],[273.907,251.303],[273.108,250.444],[272.203,249.561],[271.374,248.887],[270.149,247.991],[269.806,247.772],[269.342,247.615],[268.9,247.495],[268.121,247.37],[266.876,247.32],[263.712,247.589],[260.387,247.969],[258.317,248.376],[256.493,248.809],[255.229,249.141],[253.57,249.661],[252.441,250.151],[251.278,250.794],[250.206,251.454],[249.008,252.228],[246.781,253.78],[246.487,253.938],[246.151,254.034],[245.787,254.117],[245.446,254.274],[243.906,255.158],[242.966,255.8],[241.837,256.688],[241.242,256.99],[240.035,257.567],[238.333,258.577],[236.351,259.801],[234.728,260.908],[233.271,262.062],[231.932,263.278],[229.863,265.477],[228.377,267.218],[227.096,268.859],[225.912,270.35],[224.549,272.294],[223.768,273.553],[223.093,274.592],[222.627,275.148],[221.979,275.73],[221.192,276.286],[221.238,276.625],[221.2,276.966],[221.078,277.286],[220.881,277.566],[220.62,277.789],[220.313,277.941],[219.977,278.012],[219.635,277.998],[219.287,277.891],[218.98,277.696],[218.734,277.428],[218.567,277.106],[217.942,277.06],[217.337,276.979],[216.747,276.832],[215.459,276.449],[214.805,276.238],[213.532,276.071],[212.596,276.019],[211.174,276.018],[210.413,276.058],[208.938,276.198],[207.958,276.343],[206.636,276.59],[203.298,277.37],[202.354,277.659],[200.618,278.263],[200.782,278.592],[200.487,278.668],[200.149,278.77],[200.224,279.023],[200.227,279.272],[200.159,279.57],[199.718,280.462],[199.352,281.069],[198.895,281.708],[198.4,282.208],[197.633,282.992],[197.014,283.544],[196.321,284.105],[195.441,284.631],[194.545,285.103],[193.839,285.353],[193.117,285.571],[192.386,285.715],[191.931,285.762],[191.527,286.664],[190.603,288.072],[189.727,288.989],[189.263,289.597],[188.602,290.792],[187.962,292.028],[187.439,293.343],[187.196,293.909],[186.884,294.615],[186.628,295.017],[186.084,295.816],[185.451,296.978],[184.885,298.264],[184.599,299.112],[184.533,299.306],[184.844,299.494],[185.154,299.737],[185.389,300.04],[185.552,300.369],[185.629,300.701],[185.648,301.01],[185.594,301.299],[185.49,301.572],[185.338,301.879],[185.1,302.138],[184.822,302.344],[184.476,302.498],[184.141,302.574],[183.761,302.584],[183.323,302.518],[183.228,302.674],[182.241,304.122],[181.486,305.417],[180.57,307.256],[180.347,307.591],[179.977,308.067],[179.458,308.616],[178.898,309.137],[168.553,316.68],[165.544,318.683],[164.97,319.029],[164.358,319.309],[163.793,319.536],[161.897,320.17],[161.501,320.364],[161.275,320.535],[161.138,320.694],[161.094,320.714],[160.975,320.795],[160.881,320.875],[160.798,320.984],[160.727,321.11],[160.707,321.235],[160.693,321.427],[160.684,321.481],[160.643,321.623],[160.633,321.817],[160.63,322.024],[160.669,322.438],[160.732,322.755],[160.868,323.385],[161.046,323.961],[161.133,324.34],[161.146,324.621],[161.225,325.482],[161.046,327.13],[160.866,328.564],[160.665,329.766],[160.416,331.109],[160.119,332.394],[159.76,333.723],[159.366,334.833],[158.469,336.556],[157.966,337.496],[157.371,338.602],[156.453,340.46],[155.879,341.767],[155.468,342.821],[155.254,343.455],[155.043,344.377],[154.842,345.741],[154.685,346.572],[154.453,347.389],[154.164,348.267],[154.02,348.705],[153.863,348.99],[153.679,349.287],[153.515,349.479],[153.178,349.876],[151.972,351.296],[151.711,351.602],[151.312,352.072],[150.879,352.645],[150.695,352.889],[150.174,353.576],[149.597,354.485],[148.849,355.805],[148.017,357.274],[147.081,358.669],[144.345,364.088],[142.269,366.757],[139.063,370.203],[137.543,373.404],[136.048,377.637],[135.523,378.642],[134.696,379.849],[134.07,380.553],[133.432,381.108],[132.92,381.497],[132.36,381.834],[131.721,382.087],[126.091,384.334],[124.643,386.301],[123.941,389.601],[123.772,390.397],[123.623,390.686],[123.348,390.992],[123.037,391.21],[122.617,391.32],[122.235,391.311],[119.183,390.529],[118.833,390.48],[117.844,390.489],[116.773,390.472],[114.965,390.327],[114.69,390.271],[114.015,390.07],[112.988,389.562],[112.095,389.012],[111.719,388.793],[110.971,388.421],[110.468,388.203],[109.777,387.984],[108.709,387.753],[108.009,387.665],[105.63,387.608],[105.104,387.538],[104.579,387.42],[101.998,386.363],[100.975,385.995],[99.859,385.716],[98.384,385.348],[97.142,385.112],[96.267,385.016],[95.773,384.916],[95.383,384.732],[95.047,384.483],[94.176,383.661],[93.441,383.128],[92.96,382.857],[92.19,382.533],[91.569,382.35],[90.912,382.231],[87.645,381.971],[87.069,381.929],[85.684,381.663],[84.424,381.357],[83.326,381.021],[82.073,380.519],[80.623,379.859],[80.039,379.611],[79.509,379.433],[78.868,379.262],[76.34,378.745],[75.531,378.514],[74.676,378.285],[74.096,378.076],[72.726,377.55],[72.144,377.397],[71.624,377.356],[69.978,377.322],[69.199,377.299],[68.548,377.206],[67.865,377.031],[67.331,376.82],[66.681,376.507],[66.201,376.176],[64.287,374.346],[63.608,373.765],[62.996,373.292],[59.856,371.613],[59.228,371.258],[58.225,370.594],[57.173,369.764],[56.918,370.066],[56.581,369.825],[56.296,369.659],[56.046,369.546],[55.915,369.432],[55.824,369.314],[55.771,369.148],[55.776,369.003],[55.806,368.85],[55.942,368.68],[55.074,367.702],[53.876,366.118],[53.441,365.582],[52.598,364.641],[51.731,363.827],[51.639,363.779],[51.552,363.77],[50.845,363.848],[50.722,363.813],[50.617,363.725],[50.495,363.533],[50.429,363.284],[50.447,363.131],[50.512,363.008],[50.678,362.772],[50.726,362.631],[50.721,362.489],[50.517,361.465],[50.398,360.07],[50.393,358.33],[50.462,357.082],[50.676,355.678],[50.675,355.236],[50.631,354.81],[50.55,354.062],[50.311,353.213],[50.058,352.651],[49.673,352.029],[49.232,351.458],[48.815,351.015],[48.427,350.697],[47.881,350.27],[47.341,350.011],[45.499,349.278],[44.42,348.74],[43.903,348.442],[43.455,348.08],[42.901,347.573],[40.272,345.211],[39.913,344.877],[39.37,344.294],[39.113,343.892],[38.786,343.358],[38.658,342.907],[37.868,341.018],[37.342,340.136],[36.421,338.917],[35.383,337.792],[34.195,336.677],[33.724,336.329],[33.264,336.123],[32.625,335.957],[32.171,335.9],[31.58,335.931],[30.968,336.031],[30.386,336.276],[29.462,336.801],[29.022,336.948],[28.427,337.024],[28.043,337.048],[27.685,336.968],[27.332,336.817],[27.087,336.621],[26.954,336.475],[26.849,336.283],[26.763,335.918],[26.723,335.23],[26.754,335.002],[26.884,334.499],[26.829,333.763],[26.665,333.197],[26.606,332.84],[26.597,332.591],[26.65,332.167],[26.724,331.974],[26.926,331.684],[27.074,331.396],[27.109,331.157],[27.148,329.644],[27.179,329.443],[27.289,329.22],[27.464,328.858],[27.713,328.35],[27.862,327.904],[27.972,327.31],[28.039,326.486],[28.003,325.243],[27.884,322.968],[27.529,319.384],[26.943,315.037],[26.58,313.12],[26.414,312.089],[26.116,310.993],[25.624,309.613],[25.388,309.656],[25.154,309.602],[24.961,309.46],[24.712,309.289],[24.724,308.806],[24.885,307.933],[25.353,306.573],[25.432,305.862],[25.436,305.13],[25.02,302.599],[24.45,299.808],[23.957,297.651],[23.479,294.32],[23.171,292.886],[22.889,292.058],[22.408,291.192],[22.772,290.543],[23.118,289.568],[23.183,287.624],[23.019,283.216],[22.581,279.935],[21.882,273.546],[21.622,271.92],[21.19,270.554],[20.805,269.869],[20.281,269.274],[19.795,268.869],[19.191,268.554],[18.709,268.42],[17.725,268.31],[17.291,268.234],[16.832,268.116],[16.42,267.935],[15.941,267.605],[12.931,265.433],[12.437,265.127],[11.914,264.907],[10.841,264.59],[10.445,264.462],[10.119,264.275],[9.845,264.046],[9.658,263.834],[9.443,263.506],[9.268,263.099],[9.147,262.589],[9.116,262.164],[9.145,261.749],[9.249,261.245],[9.355,260.957],[9.489,260.697],[9.743,260.312],[10.081,259.996],[10.475,259.692],[10.665,259.504],[10.801,259.301],[10.939,259.071],[11.316,258.341],[11.604,257.546],[12.197,255.705],[12.556,253.945],[12.675,253.545],[12.688,253.217],[12.658,252.967],[12.566,252.705],[11.744,251.533],[11.647,251.338],[11.642,251.085],[11.691,250.882],[11.829,250.658],[12.291,249.986],[12.621,249.507],[12.784,249.157],[12.852,248.77],[12.769,248.402],[12.496,247.259],[12.444,246.517],[12.418,245.617],[12.514,244.453],[12.681,243.286],[12.886,242.258],[12.97,241.863],[13.888,238.078],[14.186,236.18],[14.264,234.912],[14.291,233.469],[14.413,232.927],[14.658,232.358],[15.061,231.676],[15.62,230.867],[16.666,229.485],[17.804,228.156],[18.898,227.002],[19.886,226.092],[20.415,225.685],[21.019,225.336],[21.233,225.24],[21.18,225.024],[21.196,224.803],[21.278,224.597],[21.419,224.425],[21.605,224.304],[21.821,224.245],[22.045,224.254],[22.255,224.331],[22.432,224.469],[22.558,224.654],[22.725,224.733],[23.743,224.619],[24.913,224.67],[26.54,224.916],[28.107,225.292],[29.703,225.755],[32.088,226.91],[32.814,227.159],[34.428,227.465],[35.216,227.601],[36.1,227.666],[36.839,227.64],[37.565,227.5],[38.024,227.351],[38.357,227.159],[39.726,226.035],[40.127,225.657],[40.702,225.017],[41.05,224.306],[41.945,223.161],[42.884,221.454],[43.805,219.567],[44.385,218.124],[44.96,216.48],[45.172,215.915],[45.405,215.455],[45.833,214.761],[46.377,213.891],[46.826,212.981],[47.056,212.438],[47.058,211.151],[47.469,210.041],[47.822,208.804],[47.958,207.929],[47.8,207.314],[47.723,206.433],[47.794,205.882],[47.937,205.457],[48.05,205.13],[48.354,204.616],[48.753,204.071],[49.409,203.44],[50.289,202.792],[51.019,202.317],[52.068,201.743],[53.142,201.156],[54.238,200.746],[55.148,200.387],[56.046,200.176],[56.911,200.079],[57.777,200.131],[58.496,200.289],[59.191,200.539],[59.885,200.864],[60.724,201.424],[60.863,201.535],[61.393,201.398],[62.154,200.755],[63.016,199.851],[63.722,198.738],[64.239,197.534],[65.266,193.909],[65.841,191.012],[66.013,190.114],[66.399,186.646],[66.616,184.766],[66.757,182.23],[66.868,181.226],[66.836,180.582],[66.871,179.909],[66.946,179.399],[67.015,179.019],[67.224,178.373],[67.413,177.893],[67.769,177.235],[68.233,176.513],[69.626,174.534],[71.136,172.436],[71.343,172.157],[71.993,170.916],[72.398,170.137],[72.706,170.05],[72.977,169.848],[73.926,168.647],[74.969,167.393],[76.216,165.985],[77.069,165.093],[78.755,163.329],[79.506,162.488],[80.132,161.674],[80.77,160.505],[81.464,159.259],[81.975,158.421],[82.615,157.451],[83.452,156.501],[84.561,155.247],[85.47,154.326],[85.762,154.03],[86.08,153.294],[87.114,152.756],[87.678,152.03],[87.656,151.779],[86.728,150.939],[85.926,150.325],[86.658,150.721],[87.761,151.683],[87.921,151.739],[88.205,151.626],[89.167,150.95],[90.294,150.462],[91.323,150.22],[91.835,149.934],[92.285,149.536],[93.015,148.587],[93.592,147.7],[93.461,147.587],[93.068,147.328],[93.497,147.265],[94.003,147.238],[94.596,147.196],[94.87,146.944],[97.123,144.874],[97.361,144.693],[97.615,144.597],[97.842,144.57],[98.109,144.605],[98.276,144.658],[98.402,144.728],[99.002,145.083],[99.438,145.138],[99.934,145.015],[101.486,143.748],[102.169,142.968],[102.869,142.057],[103.66,141.194],[103.982,140.905],[104.461,140.474],[105.397,139.526],[106.206,138.728],[106.966,137.201],[109.339,135.141],[109.85,133.891],[109.902,132.757],[110.105,130.563],[110.134,127.044],[110.002,122.018],[109.576,116.863],[108.436,111.53],[107.522,104.375],[107.015,97.846],[106.846,95.766],[106.748,95.377],[105.69,95.262],[104.911,95.098],[104.768,94.891],[104.678,94.521],[104.648,93.96],[104.827,93.435],[105.283,93.001],[106.98,92.022],[108.711,91.398],[111.045,89.363],[113.015,86.303],[113.126,86.13],[116.535,77.762],[120.717,69.301],[121.439,66.886],[121.728,66.286],[122.819,65.148],[123.26,64.706],[123.772,63.931],[124.0,63.25],[124.113,62.524],[123.841,61.427],[123.881,60.904],[124.067,58.764],[124.33,58.526],[124.642,58.565],[124.848,59.022],[124.946,59.445],[124.87,59.637],[124.826,60.345],[124.805,60.545],[124.748,61.211],[125.456,61.902],[126.414,62.113],[127.399,61.771],[128.401,60.868],[129.135,60.047],[129.741,59.112],[130.19,58.102],[130.468,57.242],[130.558,56.344],[130.63,55.637],[130.577,52.833],[130.072,47.961],[130.145,47.588],[130.509,47.291],[132.154,46.819],[133.354,46.725],[134.15,47.062],[134.285,47.484],[134.731,47.572],[135.279,47.369],[135.774,46.901],[136.043,46.051],[136.388,44.616],[136.389,42.846],[136.156,40.738],[136.0,39.573],[135.62,39.498],[135.317,39.416],[135.223,39.256],[135.265,39.007],[135.336,38.91],[135.519,38.763],[139.136,38.141],[140.042,38.394],[140.483,38.831],[140.8,38.966],[141.33,38.904],[141.863,38.54],[142.524,37.839],[142.686,37.529],[142.887,36.615],[143.069,35.379],[142.978,33.207],[142.66,31.143],[142.3,29.772],[142.298,29.261],[142.57,28.807],[145.29,27.236],[145.632,26.327],[146.114,25.412],[146.424,25.067],[146.632,24.919],[146.848,24.837],[147.002,24.817],[147.131,24.843],[147.25,24.935],[147.298,25.062],[147.238,25.665],[147.109,26.085],[146.919,26.323],[146.116,27.179],[146.613,27.488],[147.079,27.703],[147.555,27.83],[148.079,27.855],[148.899,27.724],[149.977,27.402],[150.949,26.877],[152.056,26.065],[152.832,25.288],[153.587,24.396],[154.174,23.326],[154.505,22.499],[154.781,21.337],[155.113,19.636],[155.635,17.856],[155.97,17.02],[156.672,15.671],[157.499,13.94],[157.821,12.892],[157.913,12.025],[157.906,10.813],[157.628,9.845],[156.055,9.054],[156.182,8.765],[157.313,6.203],[158.813,6.456],[160.724,4.723],[164.25,6.491],[164.837,5.919],[166.552,4.25],[168.479,2.369],[165.861,-0.245],[167.598,-2.205],[167.246,-2.571],[167.061,-2.766],[166.942,-2.938],[166.837,-3.142],[166.772,-3.325],[166.727,-3.524],[166.717,-3.809],[166.75,-4.053],[166.824,-4.314],[166.977,-4.602],[167.132,-4.797],[167.303,-4.954],[167.572,-5.132],[167.858,-5.249],[168.171,-5.298],[168.417,-5.288],[168.682,-5.227],[168.847,-5.166],[169.038,-5.072],[169.25,-4.901],[169.655,-4.492],[169.773,-4.374],[170.727,-5.271],[170.85,-5.539],[170.834,-5.838],[170.587,-6.184],[170.75,-6.535],[173.077,-8.841],[173.276,-8.916],[173.485,-8.831],[175.508,-6.814],[175.93,-6.698],[176.307,-6.772],[178.59,-9.02],[178.288,-9.285],[177.979,-9.593],[177.725,-9.991],[177.547,-10.442],[177.458,-10.86],[177.419,-11.345],[177.464,-11.798],[177.559,-12.21],[177.736,-12.641],[177.879,-12.902],[178.085,-13.144],[178.288,-13.38],[180.493,-15.601],[180.182,-15.748],[179.675,-15.751],[179.617,-17.041],[179.863,-17.054],[183.313,-20.317],[183.819,-20.795],[184.679,-19.961],[186.872,-22.201],[186.7,-22.391],[187.056,-22.697],[187.403,-22.929],[187.766,-23.101],[188.184,-23.243],[188.703,-23.334],[189.275,-23.343],[189.689,-23.295],[190.192,-23.163],[190.585,-22.99],[190.963,-22.777],[191.273,-22.497],[193.239,-24.461],[191.548,-26.183],[197.303,-31.841],[196.924,-32.202],[196.743,-32.458],[196.617,-32.7],[196.53,-32.951],[196.486,-33.26],[196.49,-33.563],[196.571,-33.868],[196.715,-34.132],[196.875,-34.343],[197.09,-34.541],[197.341,-34.714],[197.661,-34.833],[197.959,-34.868],[198.273,-34.86],[198.581,-34.783],[198.869,-34.655],[199.124,-34.446],[199.353,-34.211],[202.263,-31.224],[202.371,-31.106],[211.732,-40.288],[211.899,-40.294],[212.836,-40.328],[214.643,-42.113],[215.12,-42.541],[215.566,-42.76],[216.056,-42.918],[216.563,-42.957],[220.288,-43.029],[220.41,-42.867],[221.331,-43.113],[223.233,-43.091],[224.445,-42.992],[224.833,-42.837],[225.1,-42.553],[225.24,-42.686],[226.49,-41.469],[224.219,-39.19],[225.635,-37.548],[231.472,-30.661],[231.782,-30.19],[231.894,-30.08],[232.054,-30.031],[232.204,-30.036],[232.352,-30.101],[233.689,-31.346],[237.937,-31.328],[238.411,-30.829],[238.541,-30.747],[238.675,-30.702],[238.802,-30.689],[238.937,-30.71],[239.088,-30.767],[239.253,-30.876],[245.412,-37.07],[245.254,-37.232],[245.829,-37.78],[246.714,-38.68],[248.272,-37.162],[251.043,-39.87],[251.663,-39.286],[252.732,-38.66],[253.617,-38.276],[254.288,-38.464],[255.61,-39.188],[256.149,-39.759],[256.842,-39.027],[257.583,-39.843],[258.307,-39.138],[258.711,-39.174],[259.138,-39.161],[259.576,-39.093],[260.128,-38.942],[260.638,-38.718],[261.191,-38.358],[261.574,-38.002],[261.925,-37.571],[262.242,-37.043],[262.472,-36.447],[262.589,-35.94],[262.616,-35.322],[262.552,-34.793],[262.723,-34.608],[263.259,-34.03],[263.507,-33.929],[263.663,-33.776],[263.857,-33.255],[264.004,-32.719],[264.066,-31.777],[264.258,-31.574],[264.244,-22.944],[264.279,-22.723],[264.335,-22.588],[264.408,-22.472],[264.554,-22.334],[264.779,-22.25],[265.342,-21.958],[265.756,-21.644],[266.107,-21.298],[266.373,-20.96],[266.644,-20.444],[266.717,-20.243],[266.776,-20.033],[266.827,-19.78],[266.854,-19.527],[266.865,-19.276],[266.858,-19.024],[266.874,-18.9],[266.905,-18.79],[266.967,-18.653],[267.055,-18.545],[267.178,-18.453],[267.97,-17.905],[268.711,-17.508],[269.414,-17.149],[270.154,-16.81],[270.18,-16.891],[271.342,-16.562],[271.314,-16.476],[271.772,-16.369],[272.327,-16.268],[272.984,-16.155],[273.422,-16.112],[274.067,-16.067],[274.835,-16.053],[275.387,-16.068],[275.857,-16.078],[276.273,-16.118],[276.255,-16.208],[276.538,-16.365],[276.829,-16.482],[277.094,-16.552],[277.408,-16.612],[277.726,-16.631],[278.132,-16.609],[278.175,-16.494],[278.768,-16.679],[279.22,-16.842],[279.823,-17.068],[280.499,-17.396],[281.086,-17.712],[281.618,-18.014],[282.293,-18.443],[283.184,-19.069],[283.679,-19.473],[284.086,-19.834],[284.746,-20.473],[285.244,-21.047],[286.856,-23.015],[287.062,-23.079],[287.698,-23.328],[289.327,-23.529],[290.046,-23.532],[291.468,-23.385],[292.899,-23.698],[294.421,-23.575],[295.002,-23.317],[296.707,-23.31],[297.62,-23.016],[297.894,-22.874],[302.759,-19.353],[303.079,-19.372],[303.617,-19.364],[304.282,-19.287],[305.107,-19.146],[306.016,-18.881],[306.911,-18.534],[307.566,-18.169],[308.252,-17.765],[308.786,-17.385],[314.447,-13.256],[317.334,-11.167],[319.972,-9.297],[319.631,-8.814],[320.232,-8.173],[321.086,-7.981],[322.505,-8.175],[324.854,-8.727],[325.473,-8.55],[326.225,-4.839],[329.528,-5.365],[329.726,-5.402],[330.471,-5.51],[331.299,-6.57],[331.278,-6.883],[331.845,-7.682],[332.592,-7.106],[332.647,-6.725],[332.946,-6.762],[332.896,-7.126],[334.659,-7.358],[334.998,-4.812],[336.071,-4.205],[336.592,-3.288],[336.683,-2.506],[336.616,-1.601],[336.177,-1.18],[336.936,-0.632],[337.636,-0.126],[336.976,0.659],[337.348,2.994],[337.164,3.326],[337.097,3.898],[337.655,7.225],[338.141,8.345],[338.106,8.668],[337.825,8.895],[337.835,9.097],[337.988,9.211],[338.364,9.246],[338.92,9.132],[339.502,8.953],[340.368,8.996],[341.37,9.04],[341.838,8.765],[342.183,8.152],[342.497,7.848],[342.764,7.811],[343.419,8.076],[344.289,8.507],[345.939,8.784],[347.443,8.612],[348.574,8.111],[349.43,7.507],[350.193,7.082],[351.166,6.847],[352.192,6.812],[353.329,6.865],[354.554,6.997],[355.788,6.991],[357.605,6.971],[358.572,6.84],[359.7,6.626],[360.527,6.511],[361.717,6.462],[363.838,6.55],[366.2,6.627],[369.453,6.368],[369.914,6.241],[370.317,6.072],[370.78,5.686],[370.901,5.259],[371.011,4.49],[371.14,2.814],[371.027,0.877],[370.872,0.326],[370.945,-9.02],[371.832,-12.222],[373.474,-14.356],[374.178,-17.129],[374.685,-18.743],[374.719,-24.435],[374.667,-25.116],[374.466,-25.903],[374.026,-26.507],[373.507,-26.939],[372.457,-27.29],[371.746,-27.338],[364.408,-27.526],[362.458,-27.59],[360.101,-27.617],[358.007,-27.421],[356.637,-27.339],[356.165,-27.537],[355.739,-27.583],[355.417,-27.677],[353.932,-27.403],[353.138,-27.324],[352.899,-27.531],[352.354,-28.572],[351.127,-28.536],[350.627,-27.45],[349.647,-26.837],[348.544,-26.565],[347.243,-26.498],[346.487,-26.583],[346.0,-26.813],[345.698,-27.145],[345.571,-27.42],[345.52,-27.776],[345.618,-28.224],[345.714,-28.995],[345.852,-29.333],[346.099,-29.626],[346.174,-29.979],[346.008,-30.227],[345.347,-30.79],[345.219,-31.27],[345.296,-31.809],[345.046,-31.964],[342.229,-31.989],[342.025,-31.866],[341.972,-31.668],[341.949,-26.702],[341.882,-26.454],[341.674,-26.282],[335.368,-25.999],[334.754,-25.885],[334.161,-25.657],[333.291,-25.264],[332.805,-25.201],[331.151,-25.419],[330.234,-25.722],[329.405,-26.265],[328.358,-27.443],[327.333,-29.255],[326.469,-29.729],[325.21,-30.401],[324.341,-31.012],[323.608,-31.67],[322.737,-32.052],[321.823,-32.006],[321.172,-31.766],[320.586,-31.226],[320.349,-30.842],[319.983,-31.09],[319.374,-30.969],[319.032,-30.797],[318.841,-30.579],[318.768,-30.276],[316.851,-30.769],[317.317,-32.581],[314.005,-33.441],[313.275,-33.515],[312.667,-33.642],[311.59,-34.099],[308.328,-35.166],[304.323,-36.334],[304.203,-36.423],[304.171,-36.595],[304.271,-37.006],[304.148,-37.179],[303.291,-37.192],[302.8,-37.372],[302.582,-37.387],[302.373,-37.301],[301.542,-35.772],[301.257,-35.615],[300.94,-35.582],[297.278,-36.553],[295.91,-37.94],[294.767,-39.094],[294.587,-38.806],[294.316,-38.602],[293.989,-38.511],[293.715,-38.529],[293.458,-38.627],[293.242,-38.796],[293.086,-39.022],[292.952,-39.748],[292.699,-40.345],[292.433,-40.602],[291.842,-40.765],[291.316,-40.989],[290.62,-41.465],[289.57,-42.637],[288.491,-43.95],[287.617,-44.493],[286.36,-45.042],[285.188,-45.808],[283.577,-47.52],[283.089,-47.594],[282.332,-48.143],[282.185,-48.814],[279.256,-50.279],[278.267,-51.378],[277.681,-53.159],[277.278,-53.612],[276.424,-53.636],[275.813,-53.819],[275.301,-54.503],[274.689,-55.067],[274.495,-55.553],[275.048,-56.739],[272.066,-59.087],[271.334,-59.579],[270.755,-60.123],[270.305,-61.019],[270.0,-63.002],[269.878,-66.457],[269.923,-69.867],[269.418,-71.116],[269.02,-71.523],[268.541,-71.903],[268.095,-72.104],[267.595,-72.278],[266.938,-72.349],[258.741,-71.995],[257.199,-71.773],[256.28,-71.226],[255.418,-70.372],[255.145,-69.652],[254.723,-67.996],[254.172,-65.246],[253.407,-64.088],[252.499,-63.317],[251.088,-63.071],[249.055,-63.088],[247.683,-63.77],[244.597,-66.457],[242.678,-67.261],[240.561,-67.285],[239.058,-66.98],[237.096,-65.808],[236.765,-66.064],[236.79,-67.138],[236.435,-69.128],[235.712,-71.068],[234.531,-72.376],[233.006,-73.064],[231.358,-73.145],[229.552,-72.575],[228.538,-71.875],[226.588,-69.2],[225.605,-68.421],[224.645,-67.968],[212.344,-67.518],[210.777,-67.48],[209.917,-68.144],[203.966,-67.881],[203.167,-67.043],[200.633,-67.009],[197.904,-69.745],[193.644,-69.668],[193.205,-69.905],[192.647,-70.371],[192.39,-72.153],[192.307,-73.098],[191.113,-73.937],[189.099,-76.381],[188.055,-76.977],[187.12,-77.075],[185.892,-76.977],[184.73,-76.272],[183.318,-73.751],[182.236,-72.632],[181.775,-71.767],[181.525,-71.209],[180.746,-70.833],[178.147,-70.78],[177.762,-70.504],[177.636,-70.134],[175.068,-65.41],[174.683,-64.983],[173.901,-65.078],[172.893,-66.01],[172.148,-65.973],[171.17,-65.263],[170.882,-64.782],[170.357,-64.22],[170.277,-63.314],[171.07,-60.987],[171.775,-59.661],[175.075,-60.452],[175.768,-60.958],[179.665,-63.524],[182.908,-63.511],[184.045,-63.604],[188.223,-64.15],[189.491,-64.611],[191.394,-65.656],[192.229,-65.673],[192.777,-65.493],[192.977,-65.134],[192.978,-64.698],[192.648,-64.19],[192.166,-64.103],[192.326,-58.79],[193.507,-57.527],[193.519,-57.492],[193.613,-53.356],[191.328,-50.504],[191.085,-50.224],[185.584,-43.369],[186.474,-42.696],[186.402,-42.187],[185.095,-40.345],[184.611,-39.8],[183.384,-40.802],[181.51,-38.465],[181.786,-38.224],[173.891,-29.001],[174.158,-28.628],[173.287,-27.63],[172.338,-26.788],[171.902,-26.393],[171.359,-26.096],[170.195,-24.901],[169.992,-24.69],[169.216,-25.317],[166.762,-22.431],[167.289,-22.069],[167.272,-21.715],[165.589,-19.361],[165.041,-18.9],[164.674,-18.695],[164.033,-18.566],[162.531,-18.618],[158.584,-18.867],[158.023,-19.154],[157.688,-19.155],[155.638,-19.179],[154.978,-18.375],[152.051,-20.697],[152.52,-21.73],[152.9,-21.824],[152.276,-24.359],[150.748,-24.25],[150.435,-25.42],[151.211,-25.755],[151.292,-26.976],[150.0,-29.384],[149.692,-30.096],[149.61,-30.39],[149.511,-30.956],[149.346,-32.013],[149.316,-32.93],[149.428,-33.394],[151.412,-36.931],[151.549,-37.323],[151.516,-37.818],[151.308,-38.219],[151.088,-38.56],[151.027,-38.868],[151.197,-39.493],[151.304,-39.874],[151.535,-40.119],[152.03,-40.202],[152.304,-40.416],[152.861,-42.501],[153.403,-44.599],[153.106,-45.573],[152.222,-46.411],[151.09,-47.483],[150.264,-48.261],[149.532,-48.109],[148.802,-47.497],[148.423,-47.096],[148.338,-46.677],[148.312,-45.08],[148.186,-44.44],[147.846,-43.983],[147.461,-43.632],[145.6,-42.01],[144.641,-41.75],[143.846,-41.777],[143.52,-41.648],[143.299,-41.408],[142.838,-40.394],[142.594,-40.037],[141.948,-39.548],[141.251,-39.211],[140.507,-39.053],[139.765,-39.024],[138.744,-39.356],[138.285,-39.202],[136.402,-36.85],[135.88,-35.385],[135.176,-33.407],[134.485,-31.769],[133.723,-28.861],[133.309,-27.126],[133.013,-25.476],[132.966,-25.134],[132.498,-21.493],[133.093,-17.258],[133.784,-13.453],[134.063,-11.934],[135.477,-11.022],[136.093,-9.775],[136.182,-8.129],[136.909,-7.932],[138.517,-7.496],[141.459,-6.864],[141.781,-6.735],[141.949,-6.452],[141.962,-6.077],[141.845,-5.716],[141.686,-5.352],[140.152,-1.861],[139.652,-0.723],[139.201,0.295],[139.091,0.298],[136.685,0.359],[131.113,11.53],[131.127,12.338],[131.92,13.73],[131.34,15.547],[130.549,16.416],[129.697,17.593],[129.995,17.765],[129.188,19.089],[128.617,19.668],[128.232,20.248],[127.998,20.796],[127.841,21.305],[127.763,21.712],[129.149,21.9],[128.692,23.385],[129.636,23.486],[129.709,23.533],[129.7,23.656],[129.652,23.734],[129.573,23.774],[129.321,23.765],[129.092,23.796],[128.606,23.857],[128.055,23.779],[127.596,23.818],[127.082,24.241],[125.781,26.16],[121.905,28.901],[120.495,30.201],[118.749,32.824],[117.629,34.069],[116.165,35.11],[113.386,36.436],[110.527,37.611],[107.685,38.605],[105.148,39.122],[103.417,39.396],[101.631,39.388],[99.978,39.091],[98.543,38.443],[97.232,37.404],[94.749,31.581],[94.709,30.862],[94.201,30.398],[93.179,29.948],[92.455,29.738],[91.61,29.618],[90.761,29.607],[89.821,29.529],[88.89,29.694],[88.421,30.289],[88.528,30.721],[88.209,31.205],[87.55,32.066],[86.681,32.763],[83.206,33.903],[81.258,35.131],[80.775,36.065],[80.588,37.779],[80.746,38.996],[80.929,39.698],[81.163,40.137],[81.785,40.615],[82.958,40.978],[83.685,41.111],[84.386,41.502],[84.276,41.942],[84.041,42.154],[83.689,42.336],[83.014,42.504],[81.874,42.598],[81.283,42.616],[80.529,42.502],[80.098,42.196],[79.39,41.599],[79.013,41.081],[78.527,40.113],[78.333,39.591],[78.251,38.862],[78.4,38.442],[78.286,37.856],[77.796,37.213],[76.86,35.918],[74.74,33.347],[72.439,30.854],[71.179,29.567],[69.501,28.576],[68.358,28.151],[67.656,28.365],[65.647,28.928],[62.663,28.79],[60.822,28.49],[58.909,28.459],[55.791,27.204],[54.456,27.18],[53.638,26.933],[52.391,25.526],[52.338,25.466],[51.792,24.474],[50.839,21.791],[49.738,18.799],[48.825,16.604],[47.841,14.583],[41.97,5.174],[36.131,-3.378],[33.466,-7.117],[32.969,-7.972],[32.477,-9.046],[32.111,-10.255],[31.819,-11.484],[31.654,-13.299],[30.875,-13.576],[30.159,-13.762],[29.418,-13.867],[28.756,-13.9],[27.984,-13.911],[27.19,-13.879],[26.288,-13.76],[25.43,-13.598],[23.621,-13.027],[21.706,-12.333],[20.559,-11.955],[18.867,-11.517],[17.001,-11.167],[15.658,-11.021],[14.285,-10.987],[13.063,-10.991],[11.915,-11.058],[10.737,-11.18],[9.279,-11.397],[5.889,-12.182],[5.497,-12.116],[5.194,-11.992],[4.896,-11.658],[3.896,-10.511],[3.016,-9.972],[2.385,-9.202],[2.245,-8.552],[2.128,-8.538],[2.019,-8.661],[1.871,-8.608],[1.595,-8.157],[0.046,-7.541],[-1.125,-6.3],[-1.382,-5.994],[-1.866,-5.944],[-1.892,-5.782],[-2.002,-5.782],[-2.391,-6.377],[-3.025,-6.639],[-4.526,-6.556],[-5.659,-6.526],[-6.719,-6.773],[-8.433,-7.405],[-9.787,-8.213],[-11.333,-8.556],[-12.829,-8.346],[-15.078,-8.061],[-16.488,-7.57],[-19.44,-7.541],[-22.86,-8.254],[-27.142,-9.538],[-27.548,-9.985],[-28.23,-10.739],[-29.34,-12.527],[-33.486,-15.889],[-36.46,-17.929],[-38.065,-19.141],[-41.731,-21.594],[-44.99,-23.382],[-49.566,-24.785],[-53.506,-26.304],[-59.436,-29.072],[-62.285,-30.18],[-63.135,-30.511],[-67.857,-32.412],[-72.527,-32.343],[-75.114,-32.824],[-80.424,-32.114],[-89.833,-31.931],[-97.97,-30.993],[-103.672,-30.102],[-106.407,-29.413],[-107.323,-28.406],[-108.408,-28.238],[-119.215,-28.172],[-124.523,-27.802],[-127.834,-26.16],[-132.418,-25.407],[-136.443,-24.316],[-142.33,-23.496],[-148.162,-22.92],[-151.101,-21.384],[-151.619,-20.022],[-153.735,-17.355],[-159.183,-17.276],[-162.844,-16.247],[-165.27,-15.807],[-169.538,-15.98],[-174.802,-15.161],[-178.136,-14.646],[-179.075,-14.616],[-180.015,-14.606],[-180.917,-14.713],[-183.132,-14.976],[-184.345,-15.687],[-185.288,-16.154],[-187.176,-17.556],[-190.259,-18.59],[-193.182,-19.577],[-194.405,-19.765],[-196.22,-20.351],[-200.424,-21.569],[-209.605,-23.183],[-217.615,-23.249],[-225.343,-23.249],[-231.707,-20.041],[-235.833,-16.858],[-237.386,-14.524],[-237.892,-12.203],[-238.224,-10.501],[-238.041,-9.325],[-237.507,-8.487],[-237.169,-8.604],[-236.756,-8.603],[-236.325,-8.548],[-235.318,-8.531],[-235.116,-8.28],[-235.335,-7.661],[-235.881,-7.166],[-237.109,-6.962],[-238.329,-6.958],[-238.722,-7.052],[-238.781,-7.317],[-238.791,-7.595],[-239.812,-7.707],[-241.343,-7.251],[-243.306,-6.25],[-245.132,-5.238],[-248.39,-2.944],[-250.005,-0.934],[-250.604,0.492],[-250.513,0.851],[-250.063,1.093],[-248.505,2.367],[-247.957,3.91],[-247.879,4.429],[-248.066,5.029],[-248.987,5.97],[-249.62,6.625],[-250.153,7.124],[-250.482,7.535],[-250.683,8.003],[-250.884,8.222],[-251.024,8.191],[-250.985,7.995],[-250.679,7.159],[-250.375,6.698],[-250.132,5.965],[-249.947,5.648],[-249.591,5.363],[-249.489,5.103],[-249.718,4.742],[-251.015,3.957],[-252.245,3.56],[-253.763,3.846],[-256.194,4.655],[-259.329,5.325],[-259.708,5.58],[-259.936,5.982],[-259.826,6.673],[-259.905,7.08],[-259.787,7.308],[-259.826,7.435],[-260.019,7.325],[-260.342,6.991],[-261.091,7.089],[-261.309,6.905],[-265.439,8.498],[-265.457,8.778],[-266.218,9.346],[-266.446,9.18],[-267.57,9.416],[-268.423,10.011],[-269.211,10.738],[-269.237,10.965],[-269.569,11.149],[-269.727,11.14],[-270.864,11.945],[-271.978,12.93],[-272.716,13.853],[-273.061,14.437],[-272.911,14.719],[-272.807,14.937],[-272.352,15.335],[-271.936,16.088],[-271.923,16.263],[-272.063,16.644],[-272.234,16.797],[-272.492,16.928],[-272.597,16.784],[-272.719,16.565],[-272.956,16.451],[-273.249,15.974],[-273.301,15.48],[-273.524,15.021],[-273.458,14.914],[-273.743,14.408],[-276.018,13.541],[-285.372,9.976],[-297.48,6.867],[-306.266,5.934],[-315.675,4.734],[-320.248,4.272],[-323.066,4.359],[-324.637,4.686],[-326.618,5.444],[-328.893,7.299],[-330.424,9.925],[-331.693,12.146],[-332.13,13.389],[-331.675,14.631],[-332.178,15.147],[-332.187,15.279],[-332.087,15.311],[-332.161,15.385],[-332.237,15.46],[-332.563,15.226],[-334.265,15.016],[-336.175,15.0],[-338.973,15.34],[-340.565,15.804],[-341.676,16.293],[-343.592,18.288],[-344.292,18.971],[-344.546,19.986],[-344.441,20.686],[-345.027,21.587],[-344.677,21.806],[-344.971,22.003],[-345.351,21.683],[-349.91,20.791],[-353.13,20.292],[-354.833,20.08],[-359.295,19.94],[-361.389,20.546],[-363.262,21.683],[-364.907,23.538],[-365.843,24.99],[-366.176,25.778],[-366.596,26.005],[-366.241,26.25],[-366.21,26.443],[-366.272,26.528],[-366.563,26.557],[-367.024,26.25],[-367.37,25.9],[-374.186,23.861],[-377.296,23.188],[-379.624,23.048],[-381.339,23.153],[-382.867,23.832],[-384.576,25.06],[-385.687,26.189],[-386.107,26.863],[-385.854,27.379],[-385.867,27.955],[-386.099,28.026],[-386.484,27.799],[-386.728,27.537],[-387.718,27.204],[-389.931,27.283],[-391.235,27.537],[-392.465,27.891],[-393.151,28.359],[-393.772,29.033],[-394.07,29.549],[-394.149,29.943],[-394.004,30.227],[-393.781,30.459],[-394.066,30.494],[-394.351,30.384],[-394.669,30.231],[-394.905,29.969],[-396.121,29.759],[-398.138,29.934],[-399.609,30.127],[-400.571,30.914],[-401.139,31.841],[-401.595,33.088],[-401.359,33.381],[-401.092,33.613],[-401.071,33.718],[-401.148,33.753],[-401.533,33.582],[-401.894,33.305],[-402.321,33.044],[-402.934,32.467],[-405.125,30.861],[-405.813,30.617],[-408.804,29.811],[-411.765,29.418],[-415.144,29.911],[-416.207,30.336],[-416.565,30.905],[-416.491,31.146],[-416.22,31.548],[-416.154,31.609],[-416.172,31.784],[-416.263,31.78],[-416.434,31.671],[-416.706,31.404],[-417.134,31.331],[-417.322,31.336],[-417.554,31.342],[-417.821,31.207],[-418.079,30.905],[-420.328,29.995],[-421.999,29.584],[-423.8,29.584],[-424.633,29.698],[-425.893,30.048],[-428.682,31.014],[-433.68,33.442],[-435.999,34.798],[-437.521,36.251],[-438.291,36.942],[-438.746,37.581],[-438.755,38.193],[-438.368,38.723],[-438.326,38.836],[-438.33,38.95],[-438.361,39.0],[-438.457,39.015],[-438.701,38.751],[-439.901,38.421],[-441.275,38.263],[-444.923,38.534],[-453.622,40.011],[-455.241,40.415],[-457.079,40.872],[-458.085,41.123],[-462.399,41.565],[-464.462,41.777],[-466.115,42.358],[-467.846,42.822],[-470.744,43.276],[-473.747,43.61],[-477.767,44.62],[-480.669,45.131],[-481.838,45.49],[-482.373,46.268],[-482.58,46.627],[-482.805,47.015],[-482.902,47.184],[-483.177,46.903],[-483.164,46.299],[-482.696,45.805],[-482.456,45.315],[-484.019,43.977],[-487.161,41.514],[-488.06,41.001],[-489.066,40.582],[-490.616,40.238],[-492.557,40.563],[-494.292,41.179],[-496.39,42.165],[-496.949,42.664],[-497.199,43.158],[-497.032,43.769],[-496.184,44.195],[-496.219,44.414],[-496.372,44.484],[-496.985,44.505],[-498.621,44.204],[-499.163,43.954],[-499.924,43.582],[-501.561,43.381],[-503.061,43.38],[-505.7,43.899],[-507.588,44.699],[-510.204,45.096],[-512.867,45.117],[-518.087,45.656],[-522.105,46.041],[-522.646,46.264],[-524.487,47.025],[-528.817,48.488],[-533.308,49.571],[-540.554,48.984],[-545.806,48.485],[-548.744,48.464],[-551.706,47.305],[-556.872,45.925],[-559.207,45.456],[-566.234,43.318],[-576.134,38.063],[-581.715,33.791],[-590.967,23.874],[-594.095,20.201],[-596.907,17.675],[-599.35,14.227],[-601.157,11.271],[-602.94,8.157],[-609.476,4.067],[-617.959,-1.238],[-620.014,-2.683],[-622.499,-4.093],[-626.69,-6.906],[-629.777,-9.738],[-632.125,-13.302],[-636.67,-19.99],[-644.62,-26.234],[-652.465,-32.602],[-655.043,-32.959],[-657.166,-34.998],[-659.328,-35.345],[-662.096,-38.073],[-663.532,-38.739],[-665.227,-39.733],[-664.798,-41.613],[-665.767,-43.464],[-667.034,-45.871],[-668.054,-48.687],[-668.868,-50.932],[-669.265,-52.029],[-669.952,-53.925],[-669.814,-56.659],[-671.684,-61.951],[-672.587,-66.053],[-673.09,-67.737],[-673.91,-71.192],[-676.195,-74.802],[-679.221,-84.202],[-678.414,-88.16],[-679.031,-95.428],[-679.572,-97.916],[-680.069,-99.044],[-679.83,-99.984],[-679.642,-100.498],[-676.703,-101.487],[-674.153,-104.123],[-670.646,-106.678],[-669.282,-109.451],[-668.54,-112.117],[-668.397,-114.191],[-666.324,-116.063],[-666.046,-116.945],[-666.051,-117.682],[-666.25,-119.008],[-666.346,-123.569],[-666.295,-128.413],[-666.335,-130.0],[-950.0,-130.0],[-950.0,657.933],[-948.965,658.717],[-948.182,660.022],[-947.841,660.492],[-948.028,663.127],[-946.807,664.833],[-946.621,666.503],[-944.986,666.816],[-943.25,666.764],[-942.96,665.772],[-942.331,665.563],[-942.071,664.817],[-941.24,664.964],[-940.382,664.421],[-938.802,664.17],[-938.462,664.838],[-938.856,665.235],[-938.802,665.987],[-938.434,666.404],[-937.964,666.744],[-937.526,666.402],[-937.207,665.691],[-937.054,665.721],[-935.839,665.945],[-935.609,666.526],[-936.03,667.365],[-936.372,668.396],[-936.393,669.799],[-937.788,672.605],[-937.274,673.94],[-936.525,674.279],[-936.897,677.012],[-936.671,678.429],[-936.644,679.889],[-936.689,680.0],[-735.787,680.0],[-735.81,679.758],[-735.775,678.5],[-735.3,677.528],[-734.904,677.397],[-734.515,677.538],[-733.742,677.784],[-733.393,678.78],[-733.272,679.793],[-733.393,680.0],[-704.451,680.0],[-705.057,678.977],[-706.167,675.587],[-707.306,673.409],[-709.686,669.726],[-711.492,667.468],[-712.009,665.651],[-713.232,660.498],[-713.517,659.265],[-714.052,659.297],[-714.267,658.519],[-714.285,657.665],[-714.091,657.254],[-714.16,656.548],[-714.63,656.403],[-714.725,656.106],[-714.489,655.663],[-715.097,655.521],[-715.515,655.395],[-715.856,654.553],[-715.663,654.062],[-715.596,653.201],[-715.216,652.218],[-714.741,651.818],[-714.949,650.739],[-714.295,650.043],[-713.514,649.778],[-711.522,649.974],[-710.11,650.652],[-708.645,648.574],[-708.698,645.264],[-708.866,644.536],[-710.451,640.291],[-711.503,636.211],[-711.419,635.359],[-711.047,634.294],[-711.237,633.852],[-711.269,633.391],[-710.948,633.006],[-710.549,633.122],[-710.031,633.296],[-709.939,633.246],[-709.874,633.141],[-710.629,632.443],[-710.792,632.089],[-711.09,631.558],[-711.059,631.017],[-710.86,630.821],[-710.886,630.239],[-711.122,629.99],[-711.269,629.565],[-712.025,628.496],[-712.531,628.016],[-712.738,626.969],[-713.044,626.355],[-713.148,625.711],[-713.353,625.413],[-713.386,624.914],[-713.782,624.837],[-714.034,624.5],[-714.925,623.615],[-715.088,622.275],[-714.101,621.946],[-713.38,622.134],[-714.041,621.241],[-714.154,620.522],[-713.475,620.883],[-713.251,621.268],[-713.055,621.128],[-713.302,620.637],[-713.612,619.84],[-713.567,619.55],[-713.294,619.101],[-713.263,618.175],[-712.647,618.231],[-712.093,617.477],[-711.451,617.403],[-711.188,617.043],[-710.501,617.197],[-710.047,616.729],[-708.343,616.221],[-707.646,616.224],[-708.312,614.714],[-709.049,614.451],[-709.847,613.857],[-709.688,613.199],[-709.529,612.833],[-709.297,612.647],[-709.285,612.381],[-709.141,611.995],[-708.439,611.771],[-708.023,611.277],[-708.098,610.784],[-707.785,610.639],[-707.674,610.321],[-707.202,610.255],[-707.134,609.988],[-707.237,609.35],[-706.768,609.171],[-706.813,609.015],[-706.649,608.794],[-705.696,608.633],[-705.42,608.473],[-703.907,608.745],[-703.835,608.413],[-703.418,608.253],[-703.188,607.847],[-703.189,607.383],[-703.565,607.12],[-703.766,606.09],[-704.299,605.691],[-704.479,605.131],[-704.832,604.859],[-705.524,604.498],[-705.608,603.045],[-705.299,602.813],[-705.019,601.89],[-704.718,601.541],[-704.808,600.959],[-704.545,600.788],[-704.286,600.937],[-704.037,600.628],[-703.584,600.469],[-702.964,598.799],[-702.294,598.701],[-701.93,599.012],[-701.624,598.546],[-701.378,598.35],[-701.68,597.809],[-701.534,597.043],[-701.934,596.865],[-702.849,594.982],[-703.989,593.503],[-703.169,593.118],[-703.034,592.024],[-703.101,590.413],[-704.359,589.722],[-705.399,588.041],[-705.958,587.041],[-706.691,585.753],[-706.945,585.566],[-707.396,583.954],[-706.809,583.075],[-706.11,582.965],[-705.599,583.564],[-704.938,583.685],[-704.335,583.432],[-704.38,582.43],[-704.051,582.004],[-703.711,580.313],[-703.069,578.977],[-703.382,578.724],[-703.201,577.741],[-702.233,577.273],[-701.792,577.641],[-701.006,577.405],[-701.364,575.695],[-701.071,575.066],[-701.132,574.446],[-700.327,573.494],[-700.576,572.131],[-700.722,571.313],[-700.292,570.581],[-699.922,569.751],[-700.431,568.489],[-700.262,567.702],[-698.095,565.038],[-697.542,564.907],[-697.111,563.933],[-696.895,563.862],[-696.434,563.964],[-695.282,561.289],[-695.111,560.75],[-695.443,559.188],[-695.273,558.535],[-694.036,558.054],[-692.773,558.218],[-692.486,558.819],[-689.174,560.283],[-688.955,560.016],[-688.597,559.853],[-688.092,559.736],[-687.63,559.761],[-686.988,558.511],[-688.083,557.746],[-688.14,557.369],[-688.225,556.803],[-687.287,555.878],[-687.741,555.436],[-687.719,554.236],[-685.616,553.271],[-685.439,553.19],[-684.869,552.923],[-683.692,551.926],[-684.5,549.851],[-684.436,549.562],[-684.216,548.559],[-683.706,548.377],[-682.948,548.421],[-682.468,549.25],[-682.162,549.485],[-682.095,549.718],[-682.589,550.863],[-682.093,550.666],[-681.931,550.265],[-681.712,550.095],[-681.447,550.163],[-681.435,549.232],[-681.062,549.497],[-680.358,549.589],[-678.983,550.299],[-678.652,550.662],[-678.448,550.256],[-677.348,550.059],[-677.289,550.587],[-678.423,551.034],[-678.518,551.366],[-677.556,551.396],[-677.477,552.262],[-675.573,552.872],[-675.936,555.014],[-674.787,555.003],[-674.268,554.048],[-672.765,553.848],[-672.305,554.382],[-670.967,555.233],[-670.743,554.973],[-670.422,555.064],[-669.562,555.992],[-667.899,557.065],[-667.673,556.852],[-667.995,555.863],[-667.542,555.61],[-667.378,555.099],[-666.002,555.041],[-665.484,556.88],[-665.086,557.1],[-664.978,557.728],[-664.478,557.884],[-664.352,557.493],[-662.638,556.418],[-662.381,557.233],[-663.027,557.475],[-662.385,557.955],[-662.41,558.642],[-662.494,559.273],[-661.499,558.999],[-661.08,559.185],[-660.818,560.389],[-660.844,561.666],[-660.159,562.748],[-661.099,563.835],[-661.512,564.538],[-661.373,566.89],[-661.577,567.433],[-661.579,568.551],[-661.654,569.974],[-661.68,571.913],[-661.274,572.269],[-661.08,573.931],[-661.555,574.929],[-661.075,577.19],[-660.7,577.337],[-660.365,578.537],[-659.903,579.316],[-659.199,579.841],[-658.077,580.264],[-656.856,580.451],[-656.635,580.275],[-655.478,580.02],[-655.16,578.893],[-654.138,577.836],[-652.741,576.876],[-652.243,576.829],[-651.804,577.156],[-650.809,576.486],[-649.799,576.383],[-649.416,576.548],[-648.976,576.367],[-648.504,576.666],[-648.282,577.045],[-647.916,577.137],[-647.775,576.687],[-647.503,576.677],[-647.115,576.38],[-646.426,577.084],[-645.39,577.528],[-645.262,578.49],[-645.356,579.738],[-645.032,579.917],[-645.053,578.858],[-644.751,578.352],[-643.289,577.61],[-642.106,578.308],[-642.293,579.195],[-642.56,579.422],[-642.307,580.283],[-642.725,580.762],[-642.577,582.084],[-641.739,582.444],[-638.564,583.484],[-637.593,583.29],[-637.0,583.442],[-636.954,581.911],[-636.701,580.886],[-636.86,579.97],[-636.781,579.339],[-635.909,578.227],[-635.686,576.774],[-634.11,576.151],[-633.399,577.104],[-632.807,576.919],[-632.147,577.413],[-631.318,578.727],[-628.994,578.973],[-628.8,580.101],[-629.059,581.115],[-628.227,582.793],[-625.661,584.747],[-624.331,586.227],[-623.818,587.865],[-622.829,588.508],[-621.137,588.584],[-619.803,589.863],[-619.299,590.146],[-618.678,592.026],[-616.679,594.379],[-615.82,596.045],[-616.079,596.38],[-615.449,597.591],[-615.466,598.03],[-614.264,599.933],[-613.347,599.631],[-612.438,602.161],[-612.98,602.914],[-612.647,603.649],[-613.032,604.194],[-613.608,603.981],[-613.456,605.723],[-613.494,607.039],[-613.002,608.865],[-613.595,610.417],[-613.37,611.24],[-613.383,612.063],[-614.19,613.71],[-615.046,617.159],[-615.566,619.454],[-615.4,620.214],[-614.975,620.691],[-615.029,621.748],[-615.602,623.193],[-615.568,624.74],[-616.099,625.371],[-615.778,626.233],[-616.069,627.234],[-616.95,628.275],[-616.566,629.664],[-617.203,630.452],[-618.136,631.499],[-618.311,632.183],[-618.598,633.253],[-619.508,634.547],[-619.193,635.735],[-618.158,636.317],[-617.514,636.679],[-615.273,637.133],[-613.978,636.539],[-612.998,635.77],[-612.403,634.617],[-612.403,633.218],[-612.315,632.542],[-612.228,631.89],[-611.86,631.204],[-611.523,631.011],[-611.004,631.191],[-610.678,631.252],[-610.377,631.309],[-610.014,631.094],[-609.515,630.17],[-609.292,626.917],[-609.416,626.662],[-610.211,625.025],[-610.027,624.654],[-609.441,624.484],[-608.658,624.593],[-608.211,624.23],[-607.984,623.571],[-607.118,623.186],[-606.462,623.483],[-605.018,624.794],[-604.817,625.414],[-604.432,625.764],[-603.802,626.044],[-603.145,625.982],[-602.638,625.58],[-601.833,625.397],[-601.046,625.764],[-600.477,625.79],[-599.991,625.111],[-599.436,624.488],[-597.896,624.112],[-597.45,623.553],[-594.955,622.81],[-593.967,622.784],[-593.398,623.474],[-593.171,623.675],[-593.057,623.431],[-592.987,622.933],[-592.042,622.268],[-591.569,622.216],[-591.071,622.592],[-591.106,624.095],[-590.581,624.785],[-590.371,625.178],[-590.065,625.231],[-589.802,625.047],[-588.875,624.942],[-588.166,624.532],[-587.483,624.628],[-587.274,624.977],[-586.477,625.366],[-586.202,625.729],[-586.337,626.529],[-586.101,626.922],[-585.252,627.258],[-584.674,628.595],[-585.357,629.565],[-585.681,630.474],[-586.005,630.867],[-586.005,631.662],[-585.795,632.536],[-586.643,633.987],[-587.203,634.188],[-587.439,634.625],[-587.492,635.752],[-587.274,636.556],[-586.661,637.019],[-586.311,638.487],[-585.558,639.003],[-584.333,641.065],[-582.778,644.832],[-581.872,649.448],[-578.824,653.716],[-578.739,653.756],[-575.345,655.346],[-575.091,655.318],[-567.761,654.5],[-561.51,654.462],[-556.746,655.809],[-553.43,652.792],[-551.582,652.597],[-550.77,652.512],[-547.969,648.318],[-544.329,644.403],[-547.666,643.244],[-545.45,641.327],[-542.649,642.725],[-541.709,638.004],[-536.91,634.197],[-536.318,632.525],[-533.622,631.986],[-531.173,634.382],[-531.17,636.084],[-529.72,636.475],[-529.25,636.602],[-528.58,636.783],[-526.784,631.308],[-523.54,631.4],[-519.2,632.868],[-515.91,632.379],[-512.411,633.428],[-508.001,632.868],[-505.462,632.943],[-500.318,634.364],[-496.661,635.756],[-492.198,638.279],[-487.911,641.607],[-486.301,642.795],[-483.706,644.01],[-481.51,645.781],[-480.762,646.141],[-479.619,646.695],[-477.346,647.503],[-476.494,648.24],[-475.981,649.428],[-476.924,652.313],[-475.198,652.876],[-474.989,652.945],[-467.508,655.395],[-467.782,656.228],[-466.549,657.224],[-464.717,659.743],[-463.204,660.955],[-462.915,660.918],[-460.943,660.667],[-458.095,660.685],[-452.236,662.285],[-452.144,661.844],[-451.799,661.5],[-451.164,661.717],[-450.838,662.46],[-449.169,662.605],[-448.842,661.717],[-447.917,661.409],[-447.1,661.609],[-446.465,662.388],[-443.805,662.419],[-442.147,661.79],[-440.641,661.011],[-440.578,660.775],[-440.297,659.724],[-439.335,658.982],[-437.917,658.621],[-436.927,658.369],[-432.668,655.061],[-430.167,653.578],[-429.108,652.734],[-428.903,650.919],[-428.341,649.922],[-427.355,649.606],[-424.114,648.61],[-422.273,646.792],[-421.519,645.121],[-419.358,643.678],[-416.442,642.172],[-411.854,641.703],[-408.424,642.654],[-406.226,643.343],[-404.297,642.49],[-402.397,640.976],[-399.412,637.76],[-397.385,634.258],[-389.833,631.848],[-376.074,632.435],[-370.911,633.818],[-366.767,637.006],[-362.959,638.124],[-357.751,643.829],[-355.007,644.835],[-352.375,643.717],[-350.416,644.724],[-348.064,643.381],[-346.72,645.395],[-342.581,649.771],[-341.578,651.766],[-341.467,653.614],[-339.106,655.196],[-338.674,655.402],[-336.105,656.629],[-334.058,657.786],[-331.99,656.927],[-330.798,656.58],[-329.241,656.427],[-327.205,655.002],[-326.3,653.248],[-325.912,652.509],[-325.288,651.783],[-324.042,650.413],[-323.442,650.166],[-322.852,650.1],[-321.807,650.321],[-320.856,650.971],[-320.13,651.051],[-319.434,650.889],[-318.856,650.341],[-316.605,648.892],[-314.738,648.628],[-312.218,649.047],[-304.798,651.773],[-303.854,652.408],[-302.559,652.074],[-301.297,651.673],[-300.051,651.097],[-298.463,650.257],[-297.455,649.704],[-296.746,649.23],[-296.199,648.664],[-296.297,648.23],[-296.13,647.637],[-295.728,647.167],[-295.187,646.977],[-294.673,647.015],[-294.314,647.369],[-292.689,647.369],[-291.531,645.754],[-288.979,642.196],[-287.999,636.813],[-286.486,635.823],[-280.579,629.333],[-277.149,629.543],[-276.29,630.027],[-272.81,631.99],[-272.093,632.943],[-271.34,633.947],[-268.68,634.087],[-250.647,628.94],[-249.781,628.078],[-245.513,623.828],[-241.8,618.917],[-240.61,617.18],[-238.16,613.604],[-234.17,607.451],[-231.371,605.773],[-224.93,600.6],[-220.592,601.11],[-209.913,599.676],[-198.471,598.782],[-190.524,599.617],[-186.662,599.263],[-185.53,599.159],[-182.235,598.397],[-179.324,596.837],[-172.712,591.301],[-166.766,585.737],[-163.702,583.568],[-160.742,582.842],[-157.395,582.931],[-155.177,585.729],[-153.08,584.287],[-150.453,581.729],[-148.607,579.397],[-147.058,577.328],[-146.549,576.47],[-146.164,575.595],[-146.251,573.189],[-146.395,572.355],[-146.384,571.733],[-146.272,571.516],[-145.928,571.362],[-145.531,571.43],[-145.233,571.595],[-145.214,571.762],[-145.28,571.862],[-145.582,572.051],[-145.613,572.385],[-145.541,575.031],[-145.535,575.276],[-145.515,576.021],[-145.44,578.788],[-145.438,578.846],[-144.269,578.987],[-142.933,579.019],[-141.827,578.94],[-140.672,578.651],[-140.754,578.464],[-141.091,577.696],[-140.994,577.652],[-140.651,578.467],[-140.454,578.712],[-140.108,579.07],[-139.775,579.334],[-139.416,579.545],[-139.04,579.721],[-138.694,579.806],[-138.273,579.883],[-138.044,579.907],[-137.693,579.889],[-137.273,579.81],[-135.597,579.141],[-133.556,578.144],[-132.22,577.356],[-129.761,575.419],[-129.721,575.387],[-129.133,575.016],[-128.512,574.765],[-126.706,574.035],[-125.986,573.524],[-125.366,572.956],[-124.129,572.724],[-123.763,572.883],[-123.245,572.988],[-115.637,571.878],[-114.495,571.633],[-110.278,570.17],[-106.723,568.394],[-98.571,563.638],[-94.211,560.795],[-89.951,556.74],[-87.227,553.465],[-67.652,528.526],[-63.941,525.766],[-59.785,523.708],[-57.084,522.836],[-54.679,522.595],[-51.888,522.597],[-47.021,522.858],[-46.368,522.721],[-45.801,522.909],[-35.787,523.351],[-34.091,523.264],[-30.658,522.201],[-30.036,521.934],[-29.855,521.424],[-29.659,521.347],[-29.073,521.503],[-26.392,520.997],[-26.301,521.131],[-23.754,520.468],[-22.333,520.098],[-20.062,520.173],[-20.06,520.11],[-19.925,519.967],[-19.264,519.98],[-19.114,520.135],[-19.113,520.28],[-13.687,520.174],[-13.003,520.09],[-11.795,519.78],[-9.785,519.118],[-8.805,519.05],[-7.638,519.388],[-6.742,519.078],[-4.838,518.237],[-2.814,516.975],[-1.24,515.982],[-1.119,515.998],[-0.846,516.033],[-0.58,516.067],[-0.53,516.425],[-0.279,517.119],[-0.093,517.316],[0.587,517.513],[1.728,517.691],[4.621,517.648],[7.114,517.317],[9.475,517.708],[15.306,518.122],[16.831,518.024],[18.617,518.372],[20.844,518.761],[21.905,518.63],[23.435,518.278],[24.152,518.351],[28.831,518.088],[31.539,517.998],[33.278,517.792],[34.33,517.313],[34.678,517.17],[35.52,516.639],[36.229,515.964],[36.852,514.803],[37.093,513.389],[37.167,512.886],[37.376,512.694],[37.726,512.872],[38.141,513.694],[38.16,515.902],[38.356,516.862],[38.902,517.413],[39.961,517.625],[41.277,517.811],[41.915,517.901],[43.639,517.678],[45.867,516.777],[48.8,515.234],[50.764,513.26],[51.739,511.885],[54.043,508.166],[56.632,503.24],[60.515,494.025],[64.15,485.939],[64.778,482.895],[64.255,481.877],[61.448,479.161],[61.246,478.758],[61.333,478.4],[61.664,478.209],[61.921,478.269],[64.018,480.497],[66.109,481.925],[67.036,481.991],[68.81,481.404],[70.027,480.746],[71.885,479.223],[73.371,477.419],[74.561,475.232],[75.311,473.928],[76.739,471.974],[77.449,470.647],[77.771,469.065],[77.615,467.623],[77.516,467.522],[76.899,467.318],[76.486,467.268],[75.919,467.736],[75.778,467.797],[75.677,467.79],[75.617,467.74],[75.611,467.623],[75.708,467.416],[76.238,466.963],[76.736,466.776],[77.133,466.759],[77.535,466.846],[83.574,469.347],[86.01,471.022],[86.815,471.866],[87.376,472.161],[88.105,473.512],[88.939,474.419],[89.94,475.33],[90.972,475.887],[91.762,476.04],[92.946,475.881],[94.437,475.475],[96.393,474.782],[97.701,474.05],[99.008,473.176],[100.486,472.049],[102.621,470.247],[104.362,468.944],[107.806,467.12],[109.688,466.359],[111.251,466.085],[113.518,465.815],[117.068,465.527],[122.966,465.519],[123.915,465.594],[124.66,465.726],[126.34,466.454],[130.722,468.898],[132.854,470.003],[134.459,469.044],[135.339,468.517],[135.834,468.221],[137.421,467.272],[138.645,466.54],[137.62,464.938],[136.674,464.022],[135.816,462.466],[134.531,461.413],[132.646,459.868],[128.902,457.236],[128.048,456.816],[124.723,455.18],[122.417,454.796],[121.064,454.965],[120.24,454.56],[119.864,454.136],[119.932,453.474],[120.762,452.802],[122.05,452.292],[126.39,452.712],[131.43,455.3],[134.278,455.909],[138.557,454.96],[141.352,455.635],[142.597,456.778],[143.165,458.75],[143.998,459.143],[145.255,458.741],[146.369,457.542],[145.738,453.881],[145.812,451.724],[145.138,450.609],[145.157,449.033],[147.465,443.688],[147.486,442.804],[147.243,441.969],[148.05,433.434],[147.95,430.193],[148.149,429.49],[148.592,427.894],[149.209,424.947],[148.16,422.5],[150.683,419.405],[153.707,418.734],[155.891,419.237],[157.679,420.541],[161.715,415.32],[167.651,409.613],[173.754,406.704],[177.899,406.032],[182.434,405.137],[188.986,402.228],[199.962,393.331],[204.605,389.441],[205.543,388.68],[208.452,387.46],[211.42,385.875],[211.766,384.973],[212.219,384.074],[212.785,383.379],[214.295,383.023],[214.7,381.658],[214.216,380.966],[213.885,381.017],[212.615,379.123],[212.398,377.373],[212.836,377.286],[212.911,377.462],[213.496,378.838],[214.777,380.577],[214.479,380.809],[215.136,381.375],[216.9,380.72],[218.215,379.989],[223.494,377.047],[237.008,369.484],[255.554,358.946],[256.605,358.295],[258.065,360.566],[259.095,360.471],[260.094,361.044],[261.102,361.671],[262.587,361.877],[263.158,361.744],[263.571,361.391],[264.579,359.88],[265.088,357.967],[265.548,356.157],[265.979,355.395],[266.426,354.706],[267.637,353.729],[269.209,352.668],[269.57,351.935],[269.974,351.532],[271.61,350.579],[273.787,349.399],[275.558,347.995],[277.058,347.108],[278.386,346.623],[280.474,346.137],[283.747,344.438],[284.005,344.246],[284.137,343.869],[284.035,343.282],[284.088,342.763],[284.408,342.161],[284.883,341.594],[285.388,341.113],[292.514,337.152],[294.845,336.186],[295.799,335.933],[296.841,335.802],[297.835,335.839],[298.489,336.04],[298.718,336.572],[299.015,337.13],[299.673,337.843],[299.939,338.428],[300.13,339.09],[300.189,339.915],[300.176,342.582],[300.191,345.327],[300.036,348.156],[299.57,351.006],[299.107,353.999],[298.402,357.021],[298.078,357.818],[297.291,359.296],[296.913,360.571],[296.796,361.574],[296.515,374.131],[296.416,377.706],[296.54,378.236],[296.85,378.738],[299.028,381.006],[302.226,383.387],[303.159,384.327],[303.856,384.555],[304.304,384.122],[304.168,382.827],[305.263,378.302],[305.314,377.428],[304.98,371.72],[305.001,366.817],[305.076,364.085],[305.248,363.929],[305.538,363.875],[305.519,362.854],[305.254,362.844],[304.896,362.781],[304.778,362.486],[304.891,361.199],[305.116,360.299],[305.418,359.757],[305.997,359.372],[306.788,359.119],[307.899,359.01],[309.826,358.432],[310.474,358.33],[312.373,358.483],[315.215,357.904],[316.714,357.753],[318.225,357.931],[322.589,357.659],[323.036,357.792],[323.912,358.468],[324.418,358.481],[324.868,358.327],[326.113,357.714],[326.182,357.624],[326.212,357.312],[326.315,350.923],[326.481,350.514],[326.798,350.225],[327.044,350.163],[327.275,350.19],[327.535,350.42],[327.686,350.673],[327.76,350.948],[327.96,352.218],[328.058,352.559],[328.245,352.859],[330.577,355.022],[332.606,356.661],[333.221,356.808],[333.878,356.846],[337.199,356.625],[337.668,356.718],[337.873,356.831],[338.027,357.036],[338.06,357.265],[338.102,359.087],[337.918,362.574],[338.018,364.943],[338.433,367.676],[338.463,369.816],[338.491,375.045],[338.978,376.872],[339.704,374.973],[339.836,370.4],[340.024,369.777],[340.206,367.431],[340.148,366.154],[339.778,364.174],[339.5,361.148],[339.465,359.422],[339.56,359.086],[339.814,358.718],[340.245,358.215],[340.741,357.769],[341.422,357.437],[342.151,357.265],[343.305,357.22],[344.057,357.296],[344.44,357.417],[344.643,357.615],[344.778,357.855],[344.941,358.917],[345.208,369.856],[345.345,370.342],[345.552,370.899],[345.68,372.414],[345.787,378.951],[345.92,379.208],[346.062,379.396],[346.28,379.514],[349.317,379.658],[349.517,379.986],[349.713,388.396],[351.478,388.448],[351.444,387.583],[351.363,380.124],[352.728,380.109],[354.181,380.093],[354.264,387.552],[354.357,389.786],[357.554,389.517],[358.354,390.644],[359.12,391.284],[371.784,391.447],[373.201,390.759],[374.017,389.974],[373.624,379.51],[369.598,379.706],[369.106,359.659],[369.256,357.463],[374.464,357.183],[374.949,360.283],[375.71,384.874],[375.911,386.559],[376.648,388.245],[376.256,389.582],[375.74,391.6],[376.443,414.244],[377.513,416.41],[378.597,417.736],[378.888,420.859],[379.82,419.854],[380.755,418.103],[381.315,415.305],[380.82,386.377],[380.769,383.396],[380.755,382.573],[399.943,382.308],[403.583,382.028],[409.519,381.748],[412.711,382.308],[416.071,381.58],[421.391,382.308],[425.759,381.524],[426.039,382.364],[435.057,382.829],[435.521,382.853],[440.405,383.259],[440.629,383.851],[442.069,383.862],[442.248,383.325],[447.162,383.529],[447.608,385.849],[447.826,387.632],[448.833,389.225],[449.87,391.677],[450.0,391.954],[450.0,388.855],[449.705,388.078],[448.864,384.509],[448.645,381.451],[448.705,380.699],[448.966,380.287],[449.271,380.055],[449.631,380.066],[450.0,380.261]],[[-751.135,657.454],[-750.273,657.642],[-749.283,658.409],[-749.276,659.263],[-749.489,659.565],[-749.391,660.241],[-749.117,660.992],[-749.329,661.746],[-749.751,662.637],[-750.465,663.04],[-751.459,662.973],[-751.79,663.41],[-752.547,663.763],[-753.442,664.257],[-753.682,664.675],[-753.968,665.027],[-754.429,664.934],[-755.267,663.918],[-755.875,662.918],[-756.325,662.155],[-756.445,661.381],[-756.005,660.5],[-755.589,659.634],[-754.996,658.714],[-754.486,658.064],[-754.288,658.107],[-753.96,658.284],[-753.685,658.58],[-753.152,658.619],[-751.941,658.067],[-751.135,657.454]],[[-736.296,663.401],[-735.613,663.493],[-734.996,663.896],[-734.564,664.893],[-734.193,667.232],[-734.967,667.755],[-735.089,668.44],[-734.586,669.718],[-734.48,671.543],[-734.48,672.502],[-734.845,672.897],[-734.997,673.764],[-737.023,677.084],[-737.471,677.411],[-738.161,677.256],[-738.406,676.05],[-738.074,674.533],[-737.981,673.94],[-737.744,673.531],[-737.524,672.285],[-738.133,671.01],[-738.502,670.186],[-739.011,668.716],[-739.131,667.542],[-739.144,665.682],[-738.126,664.306],[-737.892,664.224],[-737.313,664.221],[-736.946,664.109],[-736.743,663.704],[-736.296,663.401]],[[321.048,-29.011],[321.201,-29.169],[321.366,-29.246],[321.675,-29.301],[321.987,-29.205],[322.757,-28.842],[324.045,-27.983],[324.664,-27.852],[324.921,-28.079],[325.2,-28.099],[325.521,-27.764],[325.907,-27.191],[326.497,-26.891],[327.052,-26.338],[327.137,-25.905],[326.969,-25.602],[326.642,-25.375],[324.701,-25.108],[323.488,-25.001],[322.933,-25.227],[322.261,-25.649],[321.425,-25.847],[320.727,-26.155],[319.954,-26.417],[318.818,-27.324],[318.846,-27.575],[319.3,-27.929],[319.894,-28.089],[320.427,-28.078],[320.794,-28.25],[320.869,-28.47],[320.887,-28.76],[321.048,-29.011]],[[27.987,338.044],[28.017,338.145],[28.127,338.232],[28.131,338.355],[28.114,338.468],[27.921,338.499],[27.717,338.441],[27.595,338.437],[27.494,338.41],[27.389,338.467],[27.223,338.498],[27.056,338.472],[26.973,338.41],[26.947,338.288],[26.951,338.209],[26.912,338.052],[26.934,337.973],[27.026,337.82],[27.113,337.733],[27.135,337.65],[27.197,337.575],[27.367,337.549],[27.485,337.593],[27.624,337.585],[27.76,337.651],[27.921,337.773],[27.987,338.044]],[[28.35,337.725],[28.446,337.782],[28.533,337.922],[28.433,337.996],[28.407,338.035],[28.503,338.132],[28.398,338.254],[28.276,338.223],[28.032,338.073],[28.013,337.887],[27.966,337.824],[28.048,337.773],[28.179,337.703],[28.263,337.716],[28.35,337.725]]]};

;
/* ---- chart-horizon.js ---- */
/* English Bay chart -> north-facing view from the mapped KYC pier.
   Coastline and pier: english-bay-chart.js, OSM contributors, ODbL 1.0.
   Chart reference: https://jsca.bc.ca/services/chart/
   Camera easing and coast echo bands are artistic, not navigation data. */
(() => {
  'use strict';
  const {clamp,mix,ease,line,trace}=LineArt;
  window.BoldEffects ||= {};
  window.BoldEffects.charthorizon=ctx=>{
    const L=LineArt.create(ctx,'chart','chart-horizon'),{K,g,palette:P}=L;
    const chart=EnglishBayChart;
    const drawEnd=6.5,turnEnd=26;
    let dragging=false,manual=null,downY=0,downTilt=0,tilt=0,version=-1,prepared=[],copyArea=null;
    const setTilt=value=>{manual=clamp(value);K.canvas.dataset.interaction=manual.toFixed(3);};
    L.bind('pointerdown',e=>{if(!L.interactiveTarget(e))return;dragging=true;downY=e.clientY;downTilt=tilt;});
    L.bind('pointermove',e=>{if(dragging)setTilt(downTilt+(downY-e.clientY)/330);});
    L.bind('pointerup',()=>dragging=false);L.bind('pointercancel',()=>dragging=false);
    const controls={label:'English Bay chart → pier view',min:0,max:100,value:0,get:()=>tilt*100,set:v=>setTilt(v/100)};
    function prepare(){
      if(version===K.version)return;version=K.version;
      const rects=[...ctx.doc.querySelectorAll('.coming-soon,.signup-section')].map(el=>el.getBoundingClientRect());
      const x1=Math.min(...rects.map(r=>r.left)),x2=Math.max(...rects.map(r=>r.right)),y1=Math.min(...rects.map(r=>r.top)),y2=Math.max(...rects.map(r=>r.bottom));
      copyArea={x:(x1+x2)/2,y:(y1+y2)/2,rx:(x2-x1)*.72,ry:(y2-y1)*.82};
      prepared=chart.strokes.map(s=>({...s,...line(s.points)}));
      const coast=prepared.filter(s=>s.kind==='coast'),total=coast.reduce((n,s)=>n+Math.sqrt(s.length),0);
      let cursor=.3;for(const s of coast){s.start=cursor;s.end=cursor+5.5*Math.sqrt(s.length)/total;cursor=s.end;}
      for(const s of prepared.filter(s=>s.kind!=='coast')){s.start=s.kind==='pier'?3.8:2.4;s.end=s.kind==='pier'?4.5:drawEnd;}
    }
    K.loop(({time})=>{
      const t=ctx.reduced?32:time,motion=ctx.reduced?0:t;L.clear();prepare();
      const b=K.box,land=L.land;
      // The final chart stroke hands straight into motion, with no hold or
      // second easing dead zone. Only the arrival at the horizon eases to rest.
      const turn=clamp((t-drawEnd)/(turnEnd-drawEnd));
      tilt=manual??(1-(1-turn)**2);const p=tilt,fold=p,ink=1-ease(.5,.97,p),draw=ease(.2,5.8,t);
      K.canvas.dataset.phase=p===0?'chart':p<1?'folding':'horizon';
      K.canvas.dataset.chartSource='english-bay-osm';
      K.canvas.dataset.pov='kyc-pier';
      const [west,south,east,north]=chart.bounds;
      const scale=Math.min((K.width-40)/(east-west),(K.height-38)/(north-south));
      const left=(K.width-(east-west)*scale)/2,top=(K.height-(north-south)*scale)/2;
      const plan=([x,y])=>[left+(x-west)*scale,top+(north-y)*scale];
      const project=([x,y])=>{
        // Camera approaches the mapped pier and looks along its north axis.
        // Projective depth is in drawing units, not an asserted viewing height.
        const depth=Math.max(42,y+190),focal=K.width*.59;
        const horizon=[b.cx+x*focal/depth,land.horizon+(b.bottom+26-land.horizon)*190/depth];
        const flat=plan([x,y]);return [mix(flat[0],horizon[0],fold),mix(flat[1],horizon[1],fold)];
      };
      const path=(points,close=false)=>{points.forEach((point,i)=>{const xy=project(point);i?g.lineTo(...xy):g.moveTo(...xy);});if(close)g.closePath();};
      (()=>{
        // The same geographic sheet supplies the filled land and its ink coast.
        if(ink>.001){
          g.save();g.fillStyle=P.dim;g.globalAlpha=.19*ink*draw;
          for(const rings of chart.land){g.beginPath();rings.forEach(r=>path(r,true));g.fill('evenodd');}g.restore();
          // Sparse north-up graticule: it rotates and compresses with the map.
          for(let x=Math.ceil(west/200)*200;x<east;x+=200){
            const points=Array.from({length:32},(_,i)=>project([x,mix(south,north,i/31)]));
            trace(g,line(points),{color:P.dim,width:.5,alpha:.22*ink*draw});
          }
          for(let y=Math.ceil(south/150)*150;y<north;y+=150)trace(g,line([project([west,y]),project([east,y])]),{color:P.dim,width:.5,alpha:.22*ink*draw});
          for(const s of prepared){
            const coast=s.kind==='coast',pier=s.kind==='pier';
            const points=s.points.map(project);
            trace(g,line(points),{color:pier?P.gold:coast?P.ink:P.dim,width:pier?1.1:coast?1.05:.6,alpha:ink*(coast?.72:pier?.9:.38),to:ease(s.start,s.end,t)});
          }
          // A warm north-facing sight fan pins the transition to this pier.
          const fan=ease(4.5,drawEnd,t)*(1-ease(.38,.8,p)),origin=project([0,0]);
          g.save();g.fillStyle=P.gold;g.globalAlpha=.035*fan;
          g.beginPath();path([[0,0],[-245,520],[245,520]],true);g.fill();g.restore();
          for(const end of [[-245,520],[245,520]])trace(g,line([origin,project(end)]),{color:P.gold,width:.7,alpha:.42*fan});
          g.save();g.setLineDash([3,7]);trace(g,line([origin,project([0,540])]),{color:P.gold,width:.75,alpha:.55*fan});g.restore();
          g.save();g.strokeStyle=P.gold;g.lineWidth=.8;g.globalAlpha=.65*ink*draw;
          g.beginPath();g.arc(...origin,7+(ctx.reduced?0:Math.sin(motion*1.1)*1.3),0,Math.PI*2);g.stroke();
          g.beginPath();g.moveTo(origin[0]-13,origin[1]);g.lineTo(origin[0]+13,origin[1]);g.moveTo(origin[0],origin[1]-13);g.lineTo(origin[0],origin[1]+13);g.stroke();
          g.fillStyle=P.gold;g.beginPath();g.arc(...origin,2.3,0,Math.PI*2);g.fill();g.restore();
          // Cartographic identifiers only; landing-page copy is unchanged.
          const label=(text,point,size,tracking)=>{
            const xy=project(point);g.save();g.globalAlpha=ink*draw*(1-ease(.15,.6,p))*.62;g.fillStyle=P.ink;g.font=size+'px Arial';g.letterSpacing=tracking+'px';g.textAlign='center';g.fillText(text,...xy);g.restore();
          };
          label('KYC PIER',[0,-30],9,1.7);
          // The north rose remains on the geographic chart plane.
          const cc=[-810,560],center=project(cc);
          for(let j=0;j<16;j++){
            const a=j*Math.PI/8,r=j%4===0?43:23;
            trace(g,line([project([cc[0]+Math.cos(a)*6,cc[1]+Math.sin(a)*6]),project([cc[0]+Math.cos(a)*r,cc[1]+Math.sin(a)*r])]),{color:P.gold,width:j%4===0?.8:.45,alpha:ink*draw*.65});
          }
          label('N',[cc[0],cc[1]+60],11,0);
        }
        // Relief grows out of the distant shore only after the real chart tilts.
        const relief=ease(.27,.84,p),coastReveal=ease(.56,.98,p);
        for(const s of land.paths){
          const ridge=s.kind==='ridge',amount=ridge?relief:coastReveal;
          if(amount<.001)continue;
          const base=land.horizon+(ridge?9:14)*(1-p);
          const points=s.points.map(([x,y])=>[mix(b.cx+(x-b.cx)*.89,x,relief),mix(base,y,amount)]);
          trace(g,line(points),{color:P.ink,width:s.width,alpha:s.alpha*amount,to:draw});
        }
        L.ocean(motion,{alpha:.4*ease(.35,.96,p)});
      })();
      // Softly quiet the chart behind the copy, retaining the coastline and pier.
      // A feathered ellipse avoids cutting a rectangular hole out of the map.
      if(ink>.001){
        g.save();g.globalCompositeOperation='destination-out';g.globalAlpha=ink;g.translate(copyArea.x,copyArea.y);g.scale(copyArea.rx,copyArea.ry);
        const mask=g.createRadialGradient(0,0,0,0,0,1.3);mask.addColorStop(0,'rgba(0,0,0,.88)');mask.addColorStop(.5,'rgba(0,0,0,.76)');mask.addColorStop(1,'rgba(0,0,0,0)');
        g.fillStyle=mask;g.fillRect(-1.4,-1.4,2.8,2.8);g.restore();
      }
      // The original wordmark remains the foreground anchor as the sheet falls away.
      g.save();K.rigid(g,motion,.75*p);
      g.save();g.globalAlpha=1-p;K.text(g,{stroke:P.ink,line:.85,fill:'#10303c'});L.deck(g,0,.65);g.restore();
      L.house(motion,{alpha:p,bob:false});g.restore();
    });
    const cleanup=()=>L.dispose();cleanup.controls=controls;
    cleanup.environment=()=>({K,horizon:L.land.horizon,color:P.ink,fill:'#10303c',visibility:ease(.72,.98,tilt)});return cleanup;
  };
})();

;
/* ---- above-below.js ---- */
/* Move the water surface through an imagined floating typographic structure. */
(() => {
  const {clamp,mix,ease,curve,line,trace}=LineArt;
  window.BoldEffects ||= {};
  window.BoldEffects.abovebelow=ctx=>{
    const L=LineArt.create(ctx,'deep','above-below'),{K,g,palette:P}=L;
    let surface=.62,dragging=false,manual=false,currentSurface=.91;
    const setSurface=v=>{surface=clamp(v,.08,.95);manual=true;K.canvas.dataset.interaction=String(surface.toFixed(3));};
    const usePointer=e=>setSurface((e.clientY-(K.box.top-55))/(K.box.height+150));
    L.bind('pointerdown',e=>{if(!L.interactiveTarget(e))return;dragging=true;usePointer(e);});
    L.bind('pointermove',e=>{if(dragging)usePointer(e);});
    L.bind('pointerup',()=>dragging=false);L.bind('pointercancel',()=>dragging=false);
    const controls={label:'Raise / lower the water',min:8,max:95,value:91,get:()=>currentSurface*100,set:v=>setSurface(v/100)};
    K.loop(({time})=>{
      const t=ctx.reduced?22:time;L.clear();const b=K.box;
      currentSurface=manual?surface:mix(.91,.62,ease(2,10,t));
      const y=b.top-55+(b.height+150)*currentSurface,motion=ctx.reduced?0:t;
      K.canvas.dataset.waterline=y.toFixed(2);
      // A clear surface separates two colour temperatures and two spatial worlds.
      const deep=g.createLinearGradient(0,y,0,K.height);deep.addColorStop(0,'rgba(9,62,75,.25)');deep.addColorStop(.45,'rgba(2,35,49,.76)');deep.addColorStop(1,'rgba(0,16,27,.96)');
      g.fillStyle=deep;g.fillRect(0,y,K.width,K.height-y);
      g.save();g.beginPath();g.rect(0,0,K.width,y);g.clip();L.drawLand(t-2,.8);L.house(motion);g.restore();
      L.decor(()=>{
        g.save();g.beginPath();g.rect(0,y,K.width,K.height-y);g.clip();
        // Submerged contours shear independently, like refraction through water.
        for(const s of L.paths){
          const pts=s.points.map(([x,yy])=>[x+Math.sin(yy*.043+motion*.65)*3.3,yy+Math.sin(x*.026+motion*.8)*1.5]);
          trace(g,line(pts),{color:s.char==='&'?'#bfab87':'#6dbcca',width:.85,alpha:.56*ease(.5,3,t)});
        }
        const deck=b.bottom+18,ends=[b.left+20,b.right-20];
        for(const x of ends){
          trace(g,line([[x-32,deck],[x+32,deck],[x+26,deck+24],[x-23,deck+24],[x-32,deck]]),{color:P.ink,width:1,alpha:.65});
          for(let j=0;j<7;j++)trace(g,line([[x-26+j*8,deck+3],[x-22+j*7,deck+21]]),{color:P.dim,width:.5,alpha:.5});
        }
        // Catenary moorings lead out around the copy into the deeper edges.
        for(const side of [-1,1]){
          const start=side<0?b.left+12:b.right-12,anchor=K.width*(side<0?.11:.89),bottom=K.height*.89;
          const chain=curve([[start,deck+17],[mix(start,anchor,.35),deck+100],[mix(start,anchor,.72),bottom-45],[anchor,bottom]],18);
          trace(g,line(chain),{color:P.ink,width:.75,alpha:.45,to:ease(3,8,t)});
          for(let j=3;j<chain.length;j+=4){const [x,yy]=chain[j];g.save();g.translate(x,yy);g.rotate(side*.5);g.strokeStyle=P.ink;g.globalAlpha=.35;g.lineWidth=.6;g.beginPath();g.ellipse(0,0,2,3.7,0,0,Math.PI*2);g.stroke();g.restore();}
          trace(g,line([[anchor-10,bottom],[anchor+10,bottom],[anchor+6,bottom+7],[anchor-8,bottom+7],[anchor-10,bottom]]),{color:P.dim,alpha:.65});
        }
        for(let j=0;j<16;j++){
          const baseX=(j<8?.01+j*.031:.77+(j-8)*.032)*K.width,baseY=K.height*(.91+.02*Math.sin(j)),height=43+(j%5)*23;
          const stem=Array.from({length:35},(_,n)=>{const u=n/34;return [baseX+Math.sin(u*5+motion*.45+j)*u*17,baseY-u*height];});
          trace(g,line(stem),{color:'#5e9e99',width:.7,alpha:.55*ease(4,10,t)});
          for(let k=8;k<32;k+=7){const [x,yy]=stem[k],direction=k%2?1:-1;trace(g,line(curve([[x,yy],[x+direction*15,yy-7],[x+direction*10,yy-17],[x,yy-5]])),{color:'#5e9e99',width:.5,alpha:.4});}
        }
        for(let j=0;j<9;j++){
          const pts=Array.from({length:90},(_,n)=>{const x=n/89*K.width;return [x,K.height*.87+j*12+Math.sin(x*.007+j*.34)*23+Math.sin(x*.019)*5];});
          trace(g,line(pts),{color:P.dim,width:.55,alpha:.30*ease(5,11,t)});
        }
        for(let j=0;j<16;j++){
          const x=((j*.618)%1)*K.width,depth=(j*.137)%1,yy=y+30+depth*(K.height-y-70),radius=1+(j%3)*.7;
          g.strokeStyle=P.ink;g.lineWidth=.5;g.globalAlpha=.20;g.beginPath();g.arc(x+Math.sin(motion*.45+j)*5,yy-Math.sin(motion*.6+j)*4,radius,0,Math.PI*2);g.stroke();g.globalAlpha=1;
        }
        g.restore();
        // Thin double meniscus makes the draggable water plane tangible.
        for(let j=0;j<3;j++){
          const pts=Array.from({length:140},(_,n)=>{const x=n/139*K.width;return [x,y+j*3+Math.sin(x*.012+motion*.65)*2+Math.sin(x*.028-motion*.4)*.7];});
          trace(g,line(pts),{color:j===0?'#c3edef':P.dim,width:j===0?1.1:.6,alpha:j===0?.8:.4});
        }
        for(let side of [-1,1]){const x=K.width*(side<0?.06:.94);trace(g,line([[x-12,y-7],[x,y-12],[x+12,y-7]]),{color:P.gold,width:1,alpha:.65});trace(g,line([[x-12,y+8],[x,y+13],[x+12,y+8]]),{color:P.gold,width:1,alpha:.65});}
      });
    });
    const cleanup=()=>L.dispose();cleanup.controls=controls;
    cleanup.environment=()=>({K,horizon:L.land.horizon,waterBottom:K.box.top-55+(K.box.height+150)*currentSurface,color:P.ink,fill:'#123346'});return cleanup;
  };
})();

;
/* ---- cedar-line.js ---- */
/* A single connected pen route through the original lettering and an imagined bay. */
(() => {
  const {clamp,mix,ease,curve,line,trace}=LineArt;
  window.BoldEffects ||= {};
  window.BoldEffects.cedarline=ctx=>{
    const L=LineArt.create(ctx,'cedar','cedar-line',{heater:false}),{K,g,palette:P}=L;
    let version=-1,route=null,pieces=[],holding=false,elapsed=0,lastTime=0,speed=1;
    const controls={label:'Pen speed',min:50,max:250,value:100,get:()=>speed*100,set:v=>speed=v/100};
    L.bind('pointerdown',e=>{if(L.interactiveTarget(e))holding=true;});
    L.bind('pointerup',()=>holding=false);L.bind('pointercancel',()=>holding=false);
    function prepare(){
      if(version===K.version)return;version=K.version;
      pieces=[];let distance=0;
      const b=K.box,points=[],append=(part,travel=false)=>{
        const segment=line(part);pieces.push({...segment,start:distance,travel});distance+=segment.length;points.push(...part);
      },join=input=>{
        let next=input;
        if(!next.length)return;
        if(points.length){
          const a=points[points.length-1],dist=p=>Math.hypot(p[0]-a[0],p[1]-a[1]);
          if(Math.hypot(next[0][0]-next[next.length-1][0],next[0][1]-next[next.length-1][1])<.01){
            let nearest=0;for(let j=1;j<next.length-1;j++)if(dist(next[j])<dist(next[nearest]))nearest=j;
            next=[...next.slice(nearest,-1),...next.slice(0,nearest+1)];
          }else if(dist(next[next.length-1])<dist(next[0]))next=[...next].reverse();
          const z=next[0],distance=dist(z);
          append(curve([a,[mix(a[0],z[0],.4),a[1]+Math.min(14,distance*.08)],[mix(a[0],z[0],.75),z[1]+Math.min(10,distance*.05)],z],6),true);}
        append(next);
      };
      const amp=L.paths.filter(s=>s.char==='&');
      join(amp[1].points);
      for(const s of [...L.paths.filter(s=>s.item.text==='salt')].reverse())join(s.points);
      for(const s of L.paths.filter(s=>s.item.text==='sauna'))join(s.points);
      // One weaving stroke supplies the deck and a few cedar board edges.
      join([[b.left-12,b.bottom+14],[b.right+14,b.bottom+14],[b.right+4,b.bottom+23],[b.left-3,b.bottom+23],[b.left-12,b.bottom+14]]);
      const zig=[];for(let x=b.left;x<b.right;x+=15)zig.push([x,b.bottom+15],[x+6,b.bottom+22],[x+15,b.bottom+15]);join(zig);
      const shore=L.land.paths.filter(s=>s.kind==='shore').sort((a,b)=>b.length-a.length)[0];
      join(curve([[b.right+10,b.bottom+18],[b.right+90,b.bottom-35],[K.width*.84,L.land.horizon+34],shore.points[shore.points.length-1]],16));
      join([...shore.points].reverse());
      for(const s of L.land.paths.filter(s=>['tree','skyline'].includes(s.kind)))join(s.points);
      // Follow each ridge in the nearest direction; long return strokes stay off the lettering.
      const remaining=L.land.paths.filter(s=>s.kind==='ridge');
      while(remaining.length){const a=points[points.length-1],distance=s=>Math.min(...[s.points[0],s.points[s.points.length-1]].map(p=>Math.hypot(p[0]-a[0],p[1]-a[1])));remaining.sort((a,b)=>distance(a)-distance(b));join(remaining.shift().points);}
      // The last ridge becomes a broad suspended arc returning to the heater.
      const root=amp[0].points[0],end=points[points.length-1];
      join(curve([end,[K.width*.91,L.land.horizon-23],[K.width*.80,b.top+35],[b.right+28,b.top-18],root],24));
      join(amp[0].points);route=line(points);
    }
    K.loop(({time,dt})=>{
      L.clear();prepare();
      if(ctx.reduced)elapsed=32;
      else if(Math.abs(time-lastTime)>.2||time<lastTime)elapsed=time;
      else elapsed+=dt*speed*(holding?2.4:1);
      lastTime=time;const p=ease(.6,30,elapsed),motion=ctx.reduced?0:time;
      K.canvas.dataset.progress=p.toFixed(4);K.canvas.dataset.interaction=holding?'drawing-faster':speed.toFixed(2);
      // Pale original contours hold the brand together before the pen arrives.
      g.save();g.globalAlpha=.18;K.text(g,{stroke:'#718980',line:.65});g.restore();
      g.save();g.globalAlpha=.65*(1-ease(0,3,elapsed));K.text(g,{fill:'#39585d'});g.restore();
      let head;
      L.decor(()=>{
        const travelled=p*route.length;
        for(const segment of pieces){
          const done=clamp((travelled-segment.start)/Math.max(1,segment.length));if(!done)break;
          trace(g,segment,{color:segment.travel?'#a39c86':P.ink,width:segment.travel?.45:.95,alpha:segment.travel?.09:.86,to:done});
        }
        if(p<1)head=trace(g,route,{color:P.gold,width:1.4,alpha:.9,from:Math.max(0,p-130/route.length),to:p});
        if(p===1)L.ocean(motion,{alpha:.2});
      });
      if(head&&p<1){
        L.glow(head,P.gold,2.3);g.save();g.translate(...head);g.rotate(-.62);trace(g,line([[1,-2],[14,-22],[17,-20],[3,0]]),{color:P.gold,width:1,alpha:.8});g.restore();
      }
      if(p>.94){
        const heat=ease(.94,1,p),amp=L.paths.filter(s=>s.char==='&');
        for(const s of amp)trace(g,s,{color:P.gold,width:1.2,alpha:heat*.9});
        const a=K.amp;for(let j=0;j<5;j++)trace(g,line([[a.left+a.width*.2,a.bottom-5-j*3],[a.left+a.width*.62,a.bottom-5-j*3]]),{color:P.gold,width:.5,alpha:heat*(.4-j*.06)});
      }
    });
    const cleanup=()=>L.dispose();cleanup.controls=controls;
    cleanup.environment=()=>({K,horizon:L.land.horizon,color:P.ink,fill:'#e7dfcc'});return cleanup;
  };
})();

;
/* ---- thermal-weather.js ---- */
/* Cold marine flow curls around the hot, rooted ampersand. Stylized flow, not CFD. */
(() => {
  const {clamp,mix,ease,curve,line,trace}=LineArt;
  window.BoldEffects ||= {};
  window.BoldEffects.thermalweather=ctx=>{
    const L=LineArt.create(ctx,'weather','thermal-weather',{steam:false}),{K,g,palette:P}=L;
    let wind=.2,heat=0,pressed=false;
    const controls={label:'Sea breeze',min:-100,max:100,value:20,get:()=>wind*100,set:v=>wind=v/100};
    L.bind('pointermove',e=>{if(!L.interactiveTarget(e))return;wind=clamp((e.clientX-K.width*.5)/(K.width*.45),-1,1);K.canvas.dataset.interaction=wind.toFixed(3);});
    L.bind('pointerdown',e=>{if(L.interactiveTarget(e)){pressed=true;heat=1;}});
    L.bind('pointerup',()=>pressed=false);L.bind('pointercancel',()=>pressed=false);
    K.loop(({time,dt})=>{
      const t=ctx.reduced?24:time,motion=ctx.reduced?0:t;L.clear();const b=K.box,a=K.amp,source=[a.x+a.width*.45,a.bottom-9],strength=1+heat*.45;
      if(dt)heat=Math.max(pressed?.8:0,heat-dt*.18);
      const reveal=ease(.8,5,t),collision=ease(3,9,t),scene=ease(8,17,t);
      K.canvas.dataset.wind=wind.toFixed(3);K.canvas.dataset.heat=heat.toFixed(3);
      L.decor(()=>{
        // A field of cold streamlines bows around the heater's thermal column.
        for(let j=0;j<31;j++){
          const yy=28+j*(K.height-45)/31;
          const points=Array.from({length:160},(_,n)=>{
            const x=n/159*K.width,dx=(x-source[0])/(100+yy*.08),influence=Math.exp(-dx*dx)*Math.exp(-(((yy-b.cy)/(b.height*1.25))**2));
            return [x,yy+Math.sin(x*.006+motion*.21+j*.35)*7-influence*(70+heat*35)*collision+wind*Math.sin(x*.003+j)*8];
          });
          const s=line(points);trace(g,s,{color:P.ink,width:j%4===0?.95:.55,alpha:reveal*(j%4===0?.24:.12)});
          const head=(motion*(.016+Math.abs(wind)*.009)+j*.071)%1;
          trace(g,s,{color:'#b4e5ef',width:1,alpha:.42*reveal,from:Math.max(0,head-.03),to:head});
        }
        // Warm convection sheets grow out of the actual ampersand's hot bowl.
        for(let j=0;j<15;j++){
          const offset=(j-7)/7;
          const steamRoot=[a.x+a.size*.71,a.y-a.size*.55];
          const pts=Array.from({length:95},(_,n)=>{
            const u=n/94,lift=u*(a.size*.9+Math.min(125,b.top)),spread=(4+u*55+u*u*45)*offset;
            const wave=Math.sin(u*12-motion*.58+j*.14)*u*38+Math.sin(u*7-motion*.31)*u*18;
            return [steamRoot[0]+spread+wind*u*u*200+wave,steamRoot[1]-lift+Math.sin(u*7+j*.4-motion*.3)*u*12];
          });
          const s=line(pts),alpha=(1-Math.abs(offset)*.55)*.66*reveal*collision*strength;
          trace(g,s,{color:j%3===0?'#f5c18b':P.gold,width:j%3===0?1:.55,alpha,to:ease(2+j*.09,7+j*.09,t)});
          const p=(motion*.035+j*.07)%1;
          trace(g,s,{color:'#ffdbad',width:1.2,alpha:alpha*.85,from:Math.max(0,p-.035),to:p});
        }
        // Atmospheric boundary loops peel away and relax into the distant ridges.
        for(let j=0;j<7;j++){
          const r=27+j*15,pts=Array.from({length:100},(_,n)=>{
            const u=n/99,angle=u*Math.PI*2,x=source[0]+Math.cos(angle)*r*1.42+wind*(j+1)*6;
            return [x,source[1]-35-j*14+Math.sin(angle)*r*.55+Math.sin(angle*3+motion*.24)*4];
          });
          trace(g,line(pts),{color:mix(0,1,j/7)>.6?P.ink:P.gold,width:.7,alpha:.2*collision,to:ease(2.8,8,t)});
        }
        L.drawLand(t-10,scene*.55);L.ocean(motion,{alpha:scene*.3});
      });
      g.save();g.globalAlpha=1-ease(1,6,t);K.text(g,{fill:'#a0b9c5'});g.restore();
      L.house(motion,{alpha:ease(1,6,t),bob:false});
      // A fine warm contour around the bowl emphasizes the source of the flow.
      const body=L.paths.filter(s=>s.char==='&')[1];
      trace(g,body,{color:'#ffcf96',width:1.1+heat*.65,alpha:.45*collision});
      if(!ctx.reduced){const yy=source[1]+35;for(let j=0;j<4;j++)trace(g,line([[source[0]-10-j*3,yy+j*5],[source[0]+9+j*5,yy+j*5]]),{color:P.gold,width:.65,alpha:(.22-j*.04)*scene});}
    });
    const cleanup=()=>L.dispose();cleanup.controls=controls;
    cleanup.environment=()=>({K,horizon:L.land.horizon,color:P.ink,fill:'#143044'});return cleanup;
  };
})();

;
/* ---- tidal-knot.js ---- */
/* Original glyph contours woven as cord, pulled against two imagined moorings. */
(() => {
  const {clamp,mix,ease,curve,line,trace}=LineArt;
  window.BoldEffects ||= {};
  window.BoldEffects.tidalknot=ctx=>{
    const L=LineArt.create(ctx,'knot','tidal-knot',{heater:false}),{K,g,palette:P}=L;
    let pull=0,lift=0,dragging=false,down=null,version=-1,strands=[],total=0;
    const controls={label:'Mooring tension',min:-100,max:100,value:0,get:()=>pull*100,set:v=>{pull=v/100;K.canvas.dataset.interaction=pull.toFixed(3);}};
    L.bind('pointerdown',e=>{if(!L.interactiveTarget(e))return;dragging=true;down={x:e.clientX,y:e.clientY,pull,lift};});
    L.bind('pointermove',e=>{if(dragging){pull=clamp(down.pull+(e.clientX-down.x)/220,-1,1);lift=clamp(down.lift+(e.clientY-down.y)/160,-1,1);K.canvas.dataset.interaction=pull.toFixed(3);}});
    L.bind('pointerup',()=>dragging=false);L.bind('pointercancel',()=>dragging=false);
    function prepare(){
      if(K.version===version)return;version=K.version;strands=[];total=0;
      const b=K.box;
      for(const s of L.paths){strands.push({...s,start:total});total+=s.length;}
      const amp=L.paths.find(s=>s.char==='&'),root=amp.points[0];
      const tail=line(curve([root,[b.right+36,b.cy-12],[b.right+58,b.bottom+22],[K.width*.88,b.bottom+36],[K.width*.95,b.bottom+8]],24));
      strands.push({...tail,char:'tail',start:total});total+=tail.length;
    }
    const displaced=(x,y,t,settle)=>{
      const b=K.box,relative=clamp((x-b.left)/b.width),upper=clamp((b.cy-y)/b.height+.5);
      return [x+pull*35*settle+Math.sin(t*.6+upper*1.9)*2.5*settle,y+lift*14*settle+Math.sin(t*.8+relative*1.8)*3.5*settle+pull*(relative-.5)*12*settle];
    };
    K.loop(({time,dt})=>{
      const t=ctx.reduced?26:time,motion=ctx.reduced?0:t;L.clear();prepare();const b=K.box;
      if(dt&&!dragging){pull*=Math.exp(-dt*.26);lift*=Math.exp(-dt*.7);}
      const draw=ease(.7,15,t),cinch=ease(8,19,t),distance=draw*total;
      K.canvas.dataset.tension=pull.toFixed(3);K.canvas.dataset.progress=draw.toFixed(4);
      L.decor(()=>{
        L.drawLand(t-13,.38*ease(12,23,t));L.ocean(motion,{alpha:.4});
        for(const side of [-1,1]){
          const anchor=[K.width*(side<0?.09:.91),b.bottom+46],end=displaced(side<0?b.left:b.right,b.bottom+17,motion,cinch),sag=15+35*(1-cinch)+Math.max(0,-pull*side)*17;
          const rope=line(curve([anchor,[mix(anchor[0],end[0],.35),mix(anchor[1],end[1],.35)+sag],[mix(anchor[0],end[0],.75),mix(anchor[1],end[1],.75)+sag*.7],end],28));
          trace(g,rope,{color:P.ink,width:1.5,alpha:.65,to:ease(7,16,t)});
          g.strokeStyle=P.gold;g.lineWidth=1;g.globalAlpha=.65;g.beginPath();g.ellipse(...anchor,5,3,0,0,Math.PI*2);g.stroke();g.globalAlpha=1;
        }
      });
      // A quiet hairline registration of the original gives the unspooling a reference.
      g.save();g.globalAlpha=.13*(1-cinch);K.text(g,{stroke:P.ink,line:.65});g.restore();
      for(let index=0;index<strands.length;index++){
        const s=strands[index],p=clamp((distance-s.start)/s.length);if(!p)continue;
        const slack=(1-cinch)*9,pts=s.points.map(([x,y],j)=>{
          const q=j/(s.points.length-1),d=displaced(x,y,motion,cinch);
          return [d[0]+Math.sin(q*7+index)*slack,d[1]+Math.sin(q*5+index*.7)*slack*.7];
        });
        const rope=line(pts);
        trace(g,rope,{color:'#152c37',width:4.2,alpha:.94,to:p});
        trace(g,rope,{color:s.char==='&'?P.gold:P.ink,width:1.8,alpha:.92,to:p});
        // A fine second filament reads as twisted cord, not a neon stroke.
        const filament=pts.map((point,j)=>[point[0]+Math.sin(j*1.7)*.75,point[1]+Math.cos(j*1.7)*.75]);
        trace(g,line(filament),{color:'#f2e4c9',width:.42,alpha:.57,to:p});
        if(p<1){const head=trace(g,rope,{color:'#fff0ce',width:2,alpha:.85,from:Math.max(0,p-15/s.length),to:p});L.glow(head,P.gold,2.1);}
      }
      // The two rows become one buoyant assembly as the cord tightens.
      if(cinch){g.save();g.translate(pull*35,lift*14);L.deck(g,motion,cinch*.75);g.restore();}
      // Layered wraps make the ampersand crossing visibly over-and-under.
      if(cinch>.2){const a=K.amp,point=displaced(a.x+a.size*.56,a.y-a.size*.39,motion,cinch);
        g.save();g.translate(...point);g.rotate(-.42);for(let j=-2;j<=2;j++)trace(g,line([[j*2.4,-5],[j*2.4+2,5]]),{color:P.gold,width:.8,alpha:cinch*.85});g.restore();}
    });
    const cleanup=()=>L.dispose();cleanup.controls=controls;
    cleanup.environment=()=>({K,horizon:L.land.horizon,color:P.ink,fill:'#182f3a'});return cleanup;
  };
})();

;
/* ---- bay-wildlife.js ---- */
/* Quiet wildlife encounters for the English Bay desktop studies.
   Original resolution-independent pen paths; all sizes are artistic settings.
   Encounter time advances only while enabled, visible and playing. */
(() => {
  'use strict';
  const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
  const mix=(a,b,t)=>a+(b-a)*t;
  const smooth=(a,b,t)=>{const p=clamp((t-a)/(b-a));return p*p*(3-2*p);};
  const random=(seed,index)=>{
    let n=(seed+Math.imul(index+1,374761393))|0;
    n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967296;
  };
  const kinds=['seal','gulls','orcas'];
  // 75% of the former travel speed; allow the trailing animals to finish crossing.
  const orcaCrossing=40/.75;
  function makeSchedule(seed){
    const value=(kind,index,offset=0)=>random(seed+kinds.indexOf(kind)*7949,index*7+offset);
    const first=kind=>kind==='seal'?3+value(kind,0)*2:kind==='gulls'?9+value(kind,0)*3:180+value(kind,0)*60;
    const interval=(kind,index)=>kind==='orcas'?180+value(kind,index)*60:kind==='seal'?52+value(kind,index)*32:66+value(kind,index)*28;
    const duration=(kind,index)=>kind==='seal'?3.8+value(kind,index,1)*.8:kind==='gulls'?43+value(kind,index,1)*8:orcaCrossing+8;
    let last=-1,tracks;
    const reset=()=>tracks=kinds.map(kind=>({kind,start:first(kind),index:0}));reset();
    return {
      at(time){
        if(time<last)reset();last=time;
        const encounters=[];
        for(const track of tracks){
          while(track.start+duration(track.kind,track.index)<=time){track.index++;track.start+=interval(track.kind,track.index);}
          if(time<track.start)continue;
          encounters.push({...track,age:time-track.start,duration:duration(track.kind,track.index),side:value(track.kind,track.index,2)<.5?-1:1,variation:value(track.kind,track.index,3),count:track.kind==='gulls'?2+Math.floor(value(track.kind,track.index,4)*4):5});
        }
        return encounters;
      }
    };
  }
  function bindSummonGestures({doc,win,locate,onSummon}){
    const gap=450;
    let clicks=0,last=null,press=null,timer=null,disposed=false;
    const clearTimer=()=>{if(timer!==null)win.clearTimeout(timer);timer=null;};
    const reset=()=>{clearTimer();clicks=0;last=null;press=null;};
    const consume=e=>{e.preventDefault();e.stopImmediatePropagation();};
    const down=e=>{
      if(e.button!==1){reset();return;}
      if(!locate(e)){reset();return;}
      consume(e);press={x:e.clientX,y:e.clientY,id:e.pointerId,time:win.performance.now()};
      if(clicks===2&&last&&press.time-last.time<=gap&&Math.hypot(press.x-last.x,press.y-last.y)<=24)clearTimer();
    };
    const up=e=>{
      if(e.button!==1||!press)return;
      consume(e);const now=win.performance.now(),point=locate(e),start=press;press=null;
      if(!point||start.id!==e.pointerId||now-start.time>600||Math.hypot(e.clientX-start.x,e.clientY-start.y)>8){reset();return;}
      const nearby=last&&start.time-last.time<=gap&&Math.hypot(e.clientX-last.x,e.clientY-last.y)<=24;
      clicks=nearby?clicks+1:1;last={x:e.clientX,y:e.clientY,time:now};clearTimer();
      if(clicks===3){reset();onSummon('orcas',point);}
      else if(clicks===2){
        // Wait for a possible third click before committing the seal sighting.
        timer=win.setTimeout(()=>{reset();if(!disposed)onSummon('seal',point);},gap);
      }
    };
    const suppress=e=>{if(e.button===1&&locate(e))consume(e);};
    const bindings=[['pointerdown',down],['pointerup',up],['pointercancel',reset],['mousedown',suppress],['auxclick',suppress],['visibilitychange',reset]];
    for(const [type,fn] of bindings)doc.addEventListener(type,fn,true);
    win.addEventListener('blur',reset);
    return ()=>{disposed=true;reset();for(const [type,fn] of bindings)doc.removeEventListener(type,fn,true);win.removeEventListener('blur',reset);};
  }
  const paths=new Map();
  const vector=d=>{if(!paths.has(d))paths.set(d,new Path2D(d));return paths.get(d);};
  function stroke(g,d,alpha=1,width=1,fill=false){
    g.save();g.globalAlpha*=alpha;g.lineWidth=width;const p=vector(d);if(fill)g.fill(p);g.stroke(p);g.restore();
  }
  function ellipse(g,x,y,rx,ry,alpha=.5,width=.7,fill=false){
    g.save();g.globalAlpha*=alpha;g.lineWidth=width;g.beginPath();g.ellipse(x,y,Math.max(.01,rx),Math.max(.01,ry),0,0,Math.PI*2);if(fill)g.fill();g.stroke();g.restore();
  }
  function ripple(g,x,y,size,t,alpha=.5){
    for(let j=0;j<3;j++){
      const p=((t*.25+j/3)%1+1)%1;
      g.save();g.globalAlpha*=alpha*(1-p);g.lineWidth=.65;g.beginPath();g.ellipse(x,y,size*(.7+p*.9),2+p*3,0,.10,Math.PI-.1);g.stroke();g.beginPath();g.ellipse(x,y+1,size*(.5+p*.8),2+p*2,0,Math.PI+.18,Math.PI*2-.18);g.stroke();g.restore();
    }
  }
  function seal(g,event,env){
    const {width,horizon,bottom,ink,fill}=env,t=event.age;
    const dive=smooth(event.duration-1,event.duration-.35,t),emerge=smooth(0,.6,t)*(1-dive);
    const direction=event.variation<.5?-1:1,gaze=direction*.9*smooth(.9,1.55,t);
    const anchorX=event.point?event.point.x*width:width*(event.side<0?.18:.82);
    const anchorY=event.point?mix(horizon,env.surfaceBottom,event.point.depth):mix(horizon,bottom,.16);
    const x=anchorX+Math.sin(t*.29)*.3+direction*8*smooth(event.duration-1.2,event.duration-.2,t);
    const y=anchorY+Math.sin(t*.82)*.25;
    const size=clamp(width/1400,.8,1.25)*.27;
    g.save();g.globalAlpha*=.83;g.strokeStyle=ink;g.fillStyle=fill;
    g.save();g.translate(x,y);g.scale(size,size*.65);ripple(g,0,0,34,t,.55*(1-smooth(event.duration-.7,event.duration,t)));g.restore();
    if(emerge<.005){g.restore();return;}
    // A brief distant head-up, one glance, then a quick submergence.
    g.save();g.beginPath();g.rect(x-100,y-110,200,111);g.clip();g.translate(x,y+51*size*(1-emerge));g.scale(size,size);g.rotate(gaze*.035+direction*dive*.16);
    stroke(g,'M -23 8 C -22 1 -26 -5 -29 -15 C -33 -28 -28 -39 -18 -45 C -7 -51 8 -50 19 -44 C 30 -38 34 -25 30 -14 C 27 -4 23 1 25 8',.92,.95,true);
    // Tapered crown, small cheek folds and sparse mottling keep a harbour-seal face.
    stroke(g,'M -26 -29 Q -27 -39 -17 -42 M 12 -44 Q 25 -40 27 -30 M -28 -16 Q -24 -8 -18 -4 M 29 -17 Q 26 -9 20 -3 M -9 -46 Q -3 -44 3 -46 M -17 -40 L -14 -37 M 18 -39 L 16 -35',.38,.55);
    g.save();g.translate(gaze*8,-dive*4);g.scale(1-Math.abs(gaze)*.18,1);
    // Eyes are small and dark, with a restrained catchlight rather than cartoon circles.
    for(const side of [-1,1]){
      const ex=side*13,ey=-30+side*gaze*.8;
      const blink=Math.max(0,1-Math.abs(t-1.75)/.12);
      g.save();g.globalAlpha*=side===-direction?1-Math.abs(gaze)*.65:1;ellipse(g,ex,ey,3.4-Math.abs(gaze)*.4,2.4*(1-blink),.78,.65,true);
      if(blink<.6){g.fillStyle=ink;g.beginPath();g.arc(ex-.9,ey-.65,.72,0,Math.PI*2);g.fill();}g.restore();
      stroke(g,side<0?'M -18 -32 Q -14 -37 -9 -33 M -18 -27 Q -14 -25 -10 -27':'M 9 -33 Q 15 -37 19 -32 M 10 -27 Q 14 -25 18 -27',.38,.55);
    }
    stroke(g,'M -17 -19 C -17 -24 -9 -27 -3 -22 C 0 -23 2 -23 5 -22 C 12 -26 18 -23 18 -18 C 18 -12 8 -12 2 -15 C -4 -11 -16 -12 -17 -19',.64,.65);
    stroke(g,'M -5 -25 Q 0 -28 6 -24 L 3 -20 Q 0 -18 -3 -21 Z',.92,.7,true);
    stroke(g,'M -2 -24 L -1 -22 M 3 -24 L 2 -22 M 1 -20 L 1 -15 M -6 -12 Q 1 -14 8 -11 M -7 -8 Q 0 -5 7 -8',.63,.6);
    for(const side of [-1,1])for(let j=0;j<5;j++){
      const sx=side*(8+j%2*3),sy=-21+j*1.7;
      g.save();g.lineWidth=.44;g.globalAlpha*=.58;g.beginPath();g.moveTo(sx,sy);g.quadraticCurveTo(side*23,sy-2+j,side*(36+j%2*4),sy-5+j*3.2);g.stroke();g.restore();
    }
    g.restore();
    for(const [sx,sy] of [[-18,-8],[16,-5],[-11,-3],[23,-23],[-23,-25],[7,0],[-21,-18],[21,-13],[-8,-40],[6,-37]])ellipse(g,sx,sy,1.3,.6,.24,.5);
    g.restore();
    // The front lip of water overlaps the neck, grounding the animal in the bay.
    strokeAt(g,x,y,'M -29 0 Q -14 3 -4 2 M 5 2 Q 19 4 31 0',.68,.7,size);
    g.restore();
  }
  function strokeAt(g,x,y,d,alpha,width,scale=1){g.save();g.translate(x,y);g.scale(scale,scale);stroke(g,d,alpha,width);g.restore();}
  function gullBody(g,head=0,dip=0){
    stroke(g,'M -20 0 L -29 -4 L -23 3 Q -8 11 8 6 Q 17 3 18 -2 Q 9 -7 -1 -6 Q -13 -6 -20 0 Z',.94,.95,true);
    stroke(g,'M -19 0 C -10 -10 5 -8 12 -1 Q -2 4 -19 0 M -15 1 L -5 -3 M -8 2 L 1 -2',.66,.7);
    // Keep the neck seated on the breast; the bill dips forward, never skyward.
    g.save();g.translate(15+head*.7,-2+dip*.8);g.rotate(.025+head*.025+dip*.24);
    stroke(g,'M 0 3 C -1 -2 0 -9 3 -13 C 7 -18 15 -17 16 -11 Q 16 -7 12 -5 L 9 2',.94,.85,true);
    stroke(g,'M 15 -12 L 25 -9 L 15 -8 M 15 -10 L 21 -9',.85,.65);
    g.fillStyle=g.strokeStyle;g.beginPath();g.arc(11,-12,.9,0,Math.PI*2);g.fill();g.restore();
  }
  function flyingGull(g,phase,flare=0,feet=0){
    const beat=Math.sin(phase),lift=-12-24*beat;
    // Broad elbow and tapered primary feathers articulate around the body.
    g.save();g.globalAlpha*=.52;g.beginPath();g.moveTo(-2,-6);g.quadraticCurveTo(-17,lift-6,-30,lift-12);g.lineTo(-37,lift-10);g.quadraticCurveTo(-20,lift+9,-7,0);g.closePath();g.fill();g.stroke();g.restore();
    stroke(g,'M -18 0 L -26 -3 L -23 3 Q -10 8 7 3 Q 15 2 18 -5 C 22 -12 30 -10 30 -5 L 36 -3 L 29 -2 Q 22 6 10 6',.95,.85,true);
    g.save();g.beginPath();g.moveTo(-6,-2);g.quadraticCurveTo(5,lift-12,18,lift-7);g.lineTo(38+flare*8,lift+7);g.lineTo(29,lift+5);g.lineTo(33,lift+11);g.quadraticCurveTo(12,lift+5,3,4);g.closePath();g.fill();g.stroke();
    g.globalAlpha*=.6;g.lineWidth=.55;g.beginPath();g.moveTo(15,lift-4);g.lineTo(31,lift+6);g.moveTo(12,lift);g.lineTo(25,lift+6);g.stroke();g.restore();
    if(feet){g.save();g.globalAlpha*=feet;stroke(g,'M 4 5 L 8 14 L 16 15 L 11 12 M -2 5 L 0 14 L 7 15',1,.7);g.restore();}
  }
  function gulls(g,event,env){
    const {width,horizon,bottom,ink,fill}=env,records=[];
    for(let i=0;i<event.count;i++){
      const t=event.age-i*1.7;if(t<0)continue;
      // Larger groups begin leaving earlier so the last gull completes its flight.
      const side=event.side,landing=6.5,departure=event.duration-14-(event.count-1)*1.25-i*.45,flight=11;
      if(t>departure+flight)continue;
      const anchorX=width*(side<0?.24:.76)+side*(i-(event.count-1)/2)*43;
      const waterY=mix(horizon,bottom,.23+i*.027),baseScale=clamp(width/1400,.75,1.2)*(.57+i*.035);
      let x=anchorX,y=waterY,scale=baseScale,alpha=1,state='floating',flap=t*5.7,flare=0,feet=0;
      const drift=-side*Math.min(Math.max(0,t-landing),departure-landing)*1.25+Math.sin(t*.27+i)*3;
      if(t<landing){
        state='landing';const p=clamp(t/landing),approach=smooth(0,1,p);
        x=mix(side<0?-55:width+55,anchorX,approach);y=mix(horizon-85-i*20,waterY,approach)-Math.sin(p*Math.PI)*26;
        scale=baseScale*mix(.75,1,p);alpha=smooth(0,.8,t);flare=smooth(3.5,6.4,t);feet=flare;
        flap=mix(t*6.5,Math.PI*.5,smooth(4.3,6.3,t));
      }else if(t<landing+.9){
        state='settling';flare=1-smooth(landing,landing+.9,t);flap=Math.PI*.5;
      }else if(t>=departure){
        const p=clamp((t-departure)/flight),lift=smooth(.16,1,p);
        state=p<.19?'running':'departing';
        x=anchorX+drift-side*(p*width*.13);y=waterY-lift*(waterY-horizon+60+i*11);scale=baseScale*mix(1,.095,lift);alpha=1-smooth(.72,1,p);feet=1-smooth(.14,.3,p);flap=(t-departure)*9;
      }else{y+=Math.sin(t*.9+i*.7)*.8;x+=drift;}
      g.save();g.strokeStyle=ink;g.fillStyle=fill;g.globalAlpha*=alpha;
      if(state==='floating'||state==='settling'||state==='running'||(t>landing-.4&&t<landing+.7)){
        ripple(g,x,waterY+2,17*baseScale,t+i,.5);
        if(state==='running')for(let j=0;j<3;j++)ellipse(g,x-side*(j*10+4),waterY+2,3+j,1,.3,.6);
      }
      g.save();g.translate(x,y);g.scale(-side*scale,scale);g.lineWidth=.9;
      if(state==='floating'||state==='settling'){
        // An almost level gaze and one gentle forward bill dip during the drift.
        const dip=smooth(13+i,14.2+i,t)*(1-smooth(14.8+i,16.2+i,t));
        g.save();if(state==='settling')g.globalAlpha*=1-flare;gullBody(g,Math.sin(t*.3+i),dip);g.restore();
        if(state==='settling'){g.save();g.globalAlpha*=flare;g.scale(1,mix(.25,1,flare));flyingGull(g,flap,flare,0);g.restore();}
      }else flyingGull(g,flap,flare,feet);
      g.restore();g.restore();records.push(state);
    }
    return records;
  }
  function orcas(g,event,env){
    const {width,horizon,bottom,ink,fill}=env,t=event.age,direction=event.side;
    // Travelling pod: independent breathing cycles, shared heading and loose spacing.
    for(let i=0;i<event.count;i++){
      const age=t-i*1.9;if(age<0)continue;
      const origin=event.entryX===undefined?(direction<0?width+100:-100):event.entryX*width;
      const x=origin+direction*(width+230)*age/orcaCrossing;
      if(x<-100||x>width+100)continue;
      const y=horizon+Math.min(18,(bottom-horizon)*.065)+i%3*2;
      // A short breathing arc, then 14–18 seconds underwater before resurfacing.
      // Nearby pod members breathe in loose groups, leaving quiet water between.
      const period=18+i*.9,cycle=(age+i*.8)%period;
      const breath=smooth(0,.8,cycle)*(1-smooth(2.4,3.8,cycle));
      const scale=(i===4?.45:i===0?.78:.62)*clamp(width/1400,.85,1.3)*.75;
      g.save();g.strokeStyle=ink;g.fillStyle=fill;g.globalAlpha*=.74;
      if(breath>.04){
        ripple(g,x,y,31*scale,age,.36);
        g.save();g.beginPath();g.rect(x-90,y-55,180,56);g.clip();g.translate(x,y+(1-breath)*21*scale);g.scale(direction*scale,scale);
        // Low back arc followed by a tall, swept dorsal; the calf has a rounder fin.
        stroke(g,i===0?'M -43 4 C -32 -1 -23 -5 -13 -5 C -9 -7 -8 -28 -3 -33 C 0 -30 0 -12 8 -7 C 18 -5 27 -4 36 0 Q 42 1 46 4':'M -40 4 C -27 -2 -19 -4 -12 -4 C -7 -8 -7 -19 -1 -23 Q 0 -13 8 -6 C 19 -5 29 -2 40 4',.98,1.1,true);
        stroke(g,'M 5 -4 Q 12 -7 18 -3 M 24 -1 Q 29 -3 33 0',.5,.7);
        const blow=smooth(.55,.9,cycle)*(1-smooth(1.1,1.8,cycle));
        if(blow>0){g.save();g.globalAlpha*=blow*.5;stroke(g,'M 26 -3 Q 21 -11 25 -16 M 27 -3 Q 29 -12 27 -20 M 28 -3 Q 35 -10 32 -15',.6,.7);g.restore();}
        g.restore();
      }
      g.restore();
    }
  }
  function create({doc,win,reduced,onFrame,environment,state,mode}){
    const canvas=doc.createElement('canvas');canvas.dataset.wildlife='true';canvas.setAttribute('aria-hidden','true');
    canvas.style.cssText='position:fixed;inset:0;width:100%;height:100%;z-index:3;pointer-events:none';doc.body.append(canvas);
    const g=canvas.getContext('2d'),schedule=makeSchedule(state.seed);
    let version=-1,quiet=[],disposed=false,summoned=[],summonTime=0,summonIndex=0;
    let lastFrame={time:reduced?42:0,dt:0,paused:true};
    const readiness={charthorizon:[0,1],baylinehouse:[26,37],abovebelow:[5,10],cedarline:[23,31],thermalweather:[7,16],tidalknot:[17,24]};
    function render(frame){
      if(disposed)return;
      lastFrame=frame;
      const source=environment(),{K}=source,{width,height}=K;
      if(version!==K.version){
        version=K.version;canvas.width=Math.round(width*K.dpr);canvas.height=Math.round(height*K.dpr);g.setTransform(K.dpr,0,0,K.dpr,0,0);
        quiet=[...doc.querySelectorAll('.lockup,.coming-soon,.signup-section')].map(el=>el.getBoundingClientRect());
      }
      g.clearRect(0,0,width,height);
      canvas.dataset.active='';canvas.dataset.gullStates='';canvas.dataset.summoned='';canvas.dataset.elapsed=state.elapsed.toFixed(2);
      if(!state.enabled&&!summoned.length)return;
      const bottom=source.waterBottom??height*.87,space=bottom-source.horizon;
      const [start,end]=readiness[mode],visible=(source.visibility??1)*(reduced?1:smooth(start,end,frame.time))*smooth(15,65,space);
      if(visible<.02)return;
      // A separate clock keeps scrubbing the short reveal from summoning rare pods.
      if(!reduced&&!frame.paused){
        const dt=frame.ambientDt??frame.dt;
        if(state.enabled)state.elapsed+=dt;
        if(summoned.length)summonTime+=dt;
      }
      const elapsed=state.elapsed;
      // A fixed mid-sighting pose remains visible for every seed in reduced motion.
      summoned=summoned.filter(e=>summonTime-e.start+e.pose<e.duration);
      const manual=summoned.map(e=>({...e,age:summonTime-e.start+e.pose}));
      const ambient=state.enabled?(reduced?[{kind:'seal',age:1.6,duration:4.2,side:1,variation:.7}]:schedule.at(elapsed)):[];
      const events=[...ambient.filter(e=>!manual.some(m=>m.kind===e.kind)),...manual];
      g.lineCap='round';g.lineJoin='round';g.globalAlpha=visible;
      const env={width,height,horizon:source.horizon,bottom,surfaceBottom:source.waterBottom??height,ink:source.color,fill:source.fill};
      let gullStates=[];
      for(const event of events){
        if(event.kind==='seal')seal(g,event,env);
        else if(event.kind==='gulls')gullStates=gulls(g,event,env);
        else orcas(g,event,env);
      }
      // Wildlife passes behind the foreground wordmark and the existing copy.
      g.save();g.globalCompositeOperation='destination-out';g.globalAlpha=1;
      for(const r of quiet)g.fillRect(r.left-8,r.top-4,r.width+16,r.height+8);g.restore();
      canvas.dataset.active=events.map(e=>e.kind).join(' ');canvas.dataset.gullStates=gullStates.join(' ');canvas.dataset.elapsed=elapsed.toFixed(2);canvas.dataset.summoned=manual.map(e=>e.kind).join(' ');
    }
    function locate(e){
      if(disposed||doc.hidden||e.target.closest('a,button,input,textarea,select,[contenteditable],.lockup,.coming-soon,.signup-section'))return null;
      const source=environment(),{K}=source,waterBottom=source.waterBottom??K.height;
      if((source.visibility??1)<.05||(!reduced&&lastFrame.time<readiness[mode][0]))return null;
      if(e.clientX<0||e.clientX>K.width||e.clientY<source.horizon+8||e.clientY>waterBottom-2)return null;
      return {x:e.clientX/K.width,depth:(e.clientY-source.horizon)/(waterBottom-source.horizon)};
    }
    function summon(kind,point){
      if(disposed)return;
      const variation=random(state.seed,++summonIndex),side=point.x<.5?1:-1;
      const pose=reduced||lastFrame.paused?(kind==='seal'?1.6:1.1):0;
      const {width}=environment().K;
      const remaining=side>0?width+130-point.x*width:point.x*width+130;
      const event={kind,start:summonTime,pose,side,variation,count:5,
        duration:kind==='seal'?4.2:remaining/(width+230)*orcaCrossing+8,
        ...(kind==='seal'?{point}:{entryX:point.x})};
      summoned=[...summoned.filter(e=>e.kind!==kind),event];
      render({...lastFrame,dt:0,ambientDt:0});
    }
    const unbind=bindSummonGestures({doc,win,locate,onSummon:summon});
    const off=onFrame(render);render({time:reduced?42:0,dt:0,paused:true});
    return ()=>{disposed=true;unbind();summoned=[];off();canvas.remove();canvas.width=0;canvas.height=0;};
  }
  window.BayWildlife={makeSchedule,bindSummonGestures,create};
})();

;
/* ---- studio.js ---- */
(() => {
  const frame = document.querySelector('#preview');
  const descriptions = {
    charthorizon: 'The real outline of English Bay draws into a nautical chart. A warm marker finds the KYC pier, then the view turns north across the same water as Stanley Park and the mountains rise into your panorama. Drag upward or downward, or use the control below, to move between chart and pier view.',
    abovebelow: 'Two worlds at the waterline. Above: the warm floating sauna and the distant shoreline. Below: refracted letters, pontoons, suspended moorings, kelp and seabed contours. Drag the water up and down, or use the water control to explore the cutaway.',
    cedarline: 'One connected cedar-coloured line travels through the original letter contours, weaves the pontoon, crosses the bay and draws the forest and mountain ridges before returning to the ampersand. Hold on the drawing to guide the pen faster, or change its speed below.',
    thermalweather: 'The ampersand becomes the centre of a small weather system. Cool marine streamlines bend around rising amber convection sheets while the distant landscape appears through their meeting point. Move left and right to steer the breeze; press and hold to warm the heater.',
    tidalknot: 'The original wordmark draws itself in fine twisted cord, settles into its exact letter shapes and pulls against two moorings. The ampersand is the warm knot holding it together. Drag the drawing to tug the structure and watch the tension ease when you let go.',
    baylinehouse: 'Your original solid blue logo slowly becomes the floating linehouse, with a hot ampersand and its rooted cold-air mist. Then the view north across English Bay draws itself, stroke by stroke: Second Beach, Stanley Park and the mountains beyond. Watch the full sequence, or use the slider.',
    mist: '01 / Cold-air mist. The curl stays planted while its upper stroke softens into a translucent, continuously folding plume. Cool, quiet and atmospheric, like warm breath meeting cold air.',
    mistquiet: '02 / Quiet breath. The same rooted cold-air mist, with a narrower, lighter plume and slower folds. The curl remains distinct as a delicate stream of vapour rises from it.',
    mistwinter: '03 / Deep winter. The same cold-air mist becomes broader and denser, with overlapping folds that spread into the cold air. More visible steam, with the original curl still anchored below.',
    mistbreeze: '04 / Across the bay. A cross-breeze carries the cold-air mist sideways as it rises. The lower curl stays planted while the upper plume bends and unwinds in the air.',
    filaments: '02 / Silk convection. The curl unravels into fine, translucent streams that stretch, curl around one another and disappear. A flowing, almost calligraphic interpretation of steam, connected to the original stroke.',
    billows: '03 / Rolling boil. Slow clouds swell out of the rooted curl, roll over themselves and spread into the air. Fuller, wetter and more dramatic, inspired by water hitting hot sauna stones.',
    sublimation: '04 / Slow sublimation. The curl evaporates from within. Its edges become porous and translucent, then soften into drifting mist while its lower return stays solidly in place.',
    curlstudy: 'The actual S-shaped contour from your ampersand loosens, thins and wafts upward. Its lower body stays in place. Watch the full twelve-second cycle, or scrub the slider to inspect the transformation.',
    salt: 'Refined: smooth crystalline letterforms built from a continuous salt surface and thousands of fine, rounded grains. Drag through the logo to dissolve it into a fluid salt storm; release to re-form it.',
    glass: 'Refined: your original blue logo behind cool condensation. Wipe to restore its original blue colour; the clear tracks gradually fog over again. The logo itself is never recoloured.',
    linehouse: 'The floating linehouse, now with the actual ampersand curl turning into steam. The lower ampersand body remains the heater while its S-shaped ribbon wafts free.',
    isometric: 'The letter pavilion, with the ampersand’s own S-shaped contour releasing upward from its body. The same original glyph supplies both the heater and the steam.',
    atlas: 'The sea fills the hollow letters while the original ampersand curl changes from warm metal into cool, wafting steam. Move up and down to change the tide.',
    ember: 'After dark, the ampersand’s own sweeping curl glows, loosens and wafts out of its ribbed body. Its original shape reforms as the emitted curl fades.',
    tide: 'The letters become glass vessels filling with a luminous, sloshing tide. Move up and down to flood or drain the logo; move sideways to tip the water.',
    portal: 'The ampersand becomes a vast, twisting tunnel. Move across the page to look into it. Press the logo to send a hot-to-cold pulse through the entire space.',
    original: 'The previous landing page, saved for reference. The other scenes use the new landing-page headline with the same original logo letterforms.'
  };
  const steamIds = ['mist','mistquiet','mistwinter','mistbreeze'];
  const steamNames = {mist:'01 Original mist',mistquiet:'02 Quiet breath',mistwinter:'03 Deep winter',mistbreeze:'04 Across the bay'};
  const steamButtons = [...document.querySelectorAll('[data-steam]')];
  const sequences = {
    baylinehouse:{duration:42,label:'Logo → linehouse → English Bay',stages:[[2.5,'Original logo'],[12,'Becoming Linehouse'],[36.5,'Sketching English Bay'],[Infinity,'On English Bay']]},
    charthorizon:{duration:32,label:'English Bay → KYC pier → mountains',stages:[[6.5,'Drawing English Bay'],[26,'Turning toward the mountains'],[Infinity,'Across the same water']]},
    abovebelow:{duration:24,label:'Surface → the world below',stages:[[3,'On the surface'],[10,'Beneath the water'],[Infinity,'Explore the waterline']]},
    cedarline:{duration:32,label:'One continuous drawing',stages:[[8,'Letter by letter'],[21,'Across the water'],[30,'Returning to the heater'],[Infinity,'A line comes home']]},
    thermalweather:{duration:24,label:'Cold air → heat → a meeting of currents',stages:[[3,'The marine air'],[9,'Convection rises'],[17,'Where warm meets cold'],[Infinity,'Steer the sea breeze']]},
    tidalknot:{duration:26,label:'Unspool → weave → moor',stages:[[8,'Drawing with cord'],[19,'Taking up the slack'],[Infinity,'Tug the moorings']]}
  };
  function readSelection(hash, remembered = 'mist') {
    const [view, query = ''] = hash.replace(/^#/, '').split('?');
    if (!view) return {steam:'mist',linehouse:false,earlier:'charthorizon'};
    if (view === 'baylinehouse') {
      const requested = new URLSearchParams(query).get('steam');
      return {steam:steamIds.includes(requested)?requested:'mist',linehouse:true,earlier:null};
    }
    if (steamIds.includes(view)) return {steam:view,linehouse:false,earlier:null};
    if (Object.hasOwn(descriptions,view)) return {steam:remembered,linehouse:false,earlier:view};
    return {steam:'mist',linehouse:false,earlier:null};
  }
  const viewOf = selection => selection.earlier || (selection.linehouse?'baylinehouse':selection.steam);
  let selection = readSelection(location.hash), mode = viewOf(selection);
  let cleanup = () => {}, generation = 0, paused = false, time = 0;
  let wildlifeCleanup = () => {};
  const wildlifeModes=new Set(['charthorizon','abovebelow','cedarline','thermalweather','tidalknot','baylinehouse']);
  const wildlife={enabled:new URL(location.href).searchParams.get('wildlife')==='1',elapsed:0,seed:crypto.getRandomValues(new Uint32Array(1))[0]};
  const wildlifeButton=document.querySelector('#wildlife-toggle');
  let callbacks = new Set(), previous = performance.now(), heroVisible = true;
  // Only count wildlife viewing time while the animated hero is on screen.
  const heroObserver = new IntersectionObserver(entries => {
    heroVisible = entries[0].isIntersecting;
    previous = performance.now();
  });
  heroObserver.observe(frame);
  const media = matchMedia('(prefers-reduced-motion: reduce)');
  function tick(now) {
    requestAnimationFrame(tick);
    const ambientDt=Math.min(1,Math.max(0,(now-previous)/1000));
    const dt = Math.min(.045, ambientDt); previous = now;
    if (!document.hidden && heroVisible) {
      if (!paused) time += dt;
      for (const callback of callbacks) callback({time,dt:paused?0:dt,ambientDt:paused?0:ambientDt,paused});
      if(cleanup.controls?.get)document.querySelector('#scene-control').value=cleanup.controls.get();
      const sequence=sequences[mode];
      if(!paused)document.querySelector('#curl-phase').value=sequence?Math.min(1,time/sequence.duration)*100:(time%12)/12*100;
      document.querySelector('#sequence-status').textContent=sequence?(media.matches?'Finished scene':sequence.stages.find(([end])=>time<end)[1]):'';
    }
  }
  requestAnimationFrame(tick);
  document.addEventListener('visibilitychange',()=>{previous=performance.now();});
  function mountWildlife(){
    wildlifeCleanup();wildlifeCleanup=()=>{};
    if(cleanup.environment){
      wildlifeCleanup=BayWildlife.create({doc:frame.contentDocument,win:frame.contentWindow,reduced:media.matches,environment:cleanup.environment,state:wildlife,mode,onFrame(fn){callbacks.add(fn);return()=>callbacks.delete(fn);}});
    }
  }
  function syncControls() {
    const hash = selection.earlier || (selection.linehouse?'baylinehouse?steam='+selection.steam:selection.steam);
    history.replaceState(null,'','#'+hash);
    wildlifeButton.disabled=!wildlifeModes.has(mode);
    const wildlifeActive=wildlife.enabled&&wildlifeModes.has(mode);
    wildlifeButton.setAttribute('aria-pressed',String(wildlifeActive));
    wildlifeButton.textContent=wildlifeActive?'Wildlife on':'Wildlife';
    wildlifeButton.title=wildlifeModes.has(mode)?'Automatic wildlife. Middle-click the water twice for a seal, three times for orcas; shortcuts also work with Wildlife off.':'Wildlife is available in the five line-art scenes and Linehouse / English Bay';
    steamButtons.forEach(button => {
      button.setAttribute('aria-checked',String(!selection.earlier && button.dataset.steam === selection.steam));
      button.tabIndex = button.dataset.steam === selection.steam?0:-1;
    });
    document.querySelector('#linehouse-toggle').setAttribute('aria-pressed',String(selection.linehouse && !selection.earlier));
    document.querySelectorAll('[data-mode]').forEach(button => button.setAttribute('aria-pressed',String(button.dataset.mode === selection.earlier)));
    document.querySelector('#description').textContent = mode === 'baylinehouse'
      ? steamNames[selection.steam] + ' + Linehouse / English Bay. ' + descriptions.baylinehouse + ' Switch steam styles at any point to compare them within the scene.'
      : descriptions[mode];
    frame.dataset.selectedSteam = selection.earlier?'':selection.steam;
    if(!selection.earlier)document.querySelector('#steam-studies').open=true;
    document.querySelector('#phase-control').style.display=[...Object.keys(sequences),...steamIds,'filaments','billows','sublimation','curlstudy','linehouse','isometric','atlas','ember'].includes(mode)?'flex':'none';
    document.querySelector('#curl-phase').disabled=media.matches;
    document.querySelector('#curl-phase').max=sequences[mode]?'100':'99';
    document.querySelector('#curl-phase').setAttribute('aria-label',sequences[mode]?'Scrub the full sequence':'Scrub the curl transformation');
    document.querySelector('label[for="curl-phase"]').textContent=sequences[mode]?.label||'Explore the motion';
  }
  function select(next) {
    const previousMode = mode;
    selection = next;
    mode = viewOf(selection);
    syncControls();
    if (mode === 'baylinehouse' && previousMode === mode && frame.dataset.ready === mode && cleanup.setSteamVariant) {
      cleanup.setSteamVariant(selection.steam);
    } else if (mode !== previousMode || frame.dataset.ready !== mode) {
      mount();
    }
  }
  async function mount() {
    const own = ++generation, mountedMode = mode;
    wildlifeCleanup();wildlifeCleanup=()=>{};
    cleanup(); cleanup = () => {}; callbacks.clear(); time = 0; paused = false;
    document.querySelector('#pause').textContent = 'Freeze';
    document.querySelector('#pause').setAttribute('aria-pressed','false');
    document.querySelector('#curl-phase').value = 0;
    document.querySelector('#interaction-control').hidden=true;
    syncControls();
    const parsed = new DOMParser().parseFromString(mountedMode === 'original' ? referenceBaseline : baseline,'text/html');
    parsed.body.dataset.bold = mountedMode;
    frame.onload = async () => {
      const doc = frame.contentDocument;
      doc.querySelector('.hero-follow')?.addEventListener('click',event=>{
        event.preventDefault();
        const signup=document.querySelector('#keep-posted');
        signup.scrollIntoView({behavior:media.matches?'instant':'smooth',block:'center'});
        document.querySelector('#landing-email').focus({preventScroll:true});
      });
      await doc.fonts.ready;
      await new Promise(resolve=>requestAnimationFrame(resolve));
      if (own !== generation || doc !== frame.contentDocument) return;
      time = 0;
      if (mountedMode !== 'original') {
        const effect = window.BoldEffects?.[mountedMode];
        if (!effect) throw new Error('Missing effect: '+mountedMode);
        cleanup = effect({doc,win:frame.contentWindow,reduced:media.matches,steamVariant:selection.steam,onFrame(fn){callbacks.add(fn);return()=>callbacks.delete(fn);}}) || (()=>{});
      } else cleanup = () => {};
      if(cleanup.controls){
        const control=cleanup.controls,input=document.querySelector('#scene-control');
        document.querySelector('#interaction-control').hidden=false;
        document.querySelector('label[for="scene-control"]').textContent=control.label;
        input.min=control.min;input.max=control.max;input.value=control.value;
        input.setAttribute('aria-label',control.label);input.disabled=media.matches;
      }
      mountWildlife();frame.dataset.ready = mountedMode;
    };
    delete frame.dataset.ready;
    frame.srcdoc = '<!doctype html>'+parsed.documentElement.outerHTML;
  }
  const selectSteam = steam => select({steam,linehouse:selection.earlier?false:selection.linehouse,earlier:null});
  steamButtons.forEach(button => {
    button.addEventListener('click',()=>selectSteam(button.dataset.steam));
    button.addEventListener('keydown',event=>{
      const index = steamIds.indexOf(button.dataset.steam);
      let next;
      if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = (index+1)%steamIds.length;
      if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = (index+steamIds.length-1)%steamIds.length;
      if (event.key === 'Home') next = 0;
      if (event.key === 'End') next = steamIds.length-1;
      if (next === undefined) return;
      event.preventDefault();
      steamButtons[next].focus();
      selectSteam(steamIds[next]);
    });
  });
  document.querySelector('#linehouse-toggle').addEventListener('click',()=>select({steam:selection.steam,linehouse:selection.earlier?true:!selection.linehouse,earlier:null}));
  document.querySelectorAll('[data-mode]').forEach(button=>button.addEventListener('click',()=>select({steam:selection.steam,linehouse:false,earlier:button.dataset.mode})));
  wildlifeButton.addEventListener('click',()=>{
    wildlife.enabled=!wildlife.enabled;
    const url=new URL(location.href);
    if(wildlife.enabled)url.searchParams.set('wildlife','1');else url.searchParams.delete('wildlife');
    history.replaceState(null,'',url);syncControls();mountWildlife();
  });
  document.querySelector('#replay').addEventListener('click',()=>{wildlife.elapsed=0;mount();});
  document.querySelector('#scene-control').addEventListener('input',event=>cleanup.controls?.set(Number(event.currentTarget.value)));
  document.querySelector('#curl-phase').addEventListener('input',event=>{
    time=Number(event.currentTarget.value)/100*(sequences[mode]?.duration||12);paused=true;
    document.querySelector('#pause').textContent='Play';document.querySelector('#pause').setAttribute('aria-pressed','true');
  });
  document.querySelector('#pause').addEventListener('click',e=>{
    paused=!paused;e.currentTarget.textContent=paused?'Play':'Freeze';e.currentTarget.setAttribute('aria-pressed',String(paused));
    frame.contentDocument?.getAnimations().forEach(a=>paused?a.pause():a.play());
  });
  document.querySelector('#phone').addEventListener('click',e=>{
    const on=document.querySelector('#stage').classList.toggle('phone');e.currentTarget.textContent=on?'Desktop':'Phone';e.currentTarget.setAttribute('aria-pressed',String(on));
  });
  document.querySelector('#fullscreen').addEventListener('click',()=>document.querySelector('#stage').requestFullscreen());
  media.addEventListener('change',mount);
  window.addEventListener('hashchange',()=>{
    select(readSelection(location.hash,selection.steam));
  });
  mount();
})();

;
/* ---- landing.js ---- */
/* Page-only interactions. The motion studio owns the existing hero renderers. */
(() => {
  'use strict';
  const form=document.querySelector('#keep-posted');
  // Section links must not replace the scene hash used for sharing studies.
  document.querySelectorAll('a[href^="#"]').forEach(link=>link.addEventListener('click',event=>{
    const target=document.querySelector(link.getAttribute('href'));
    if(!target)return;
    event.preventDefault();
    const behavior=matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth';
    if(target.id==='top')window.scrollTo({top:0,behavior});
    else target.scrollIntoView({behavior,block:'start'});
    if(target.id==='keep-posted')document.querySelector('#landing-email').focus({preventScroll:true});
    else {target.tabIndex=-1;target.focus({preventScroll:true});}
  }));
  form.addEventListener('submit',event=>{
    event.preventDefault();
    const feedback=document.querySelector('#signup-feedback');
    feedback.textContent='Signup is not active in this preview. No email was sent or saved.';
    feedback.hidden=false;
  });
  document.addEventListener('keydown',event=>{
    const panel=document.querySelector('#motion-panel');
    if(event.key==='Escape'&&panel.open){panel.open=false;panel.querySelector('summary').focus();}
  });
})();

;
