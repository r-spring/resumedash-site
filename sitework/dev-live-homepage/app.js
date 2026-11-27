/* ==== salt.js ==== */
;/* Salt Constellation: decorative typography experiment, driven by the studio clock. */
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

/* ==== glass.js ==== */
;/* Steam Glass. Numeric values are proposed visual settings, except source-pinned brand colours. */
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

/* ==== tide.js ==== */
;(() => {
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

/* ==== portal.js ==== */
;(() => {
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

/* ==== ampersand-outline.js ==== */
;/* Exact Playfair Display italic 400 ampersand; regenerate with build_ampersand_outline.py. */
window.AmpersandOutline = {"unitsPerEm":1000,"advance":817,"commands":[["M",540,214],["Q",531,199,516,184],["Q",501,169,478,158.5],["Q",455,148,421,148],["Q",394,148,369.5,157],["Q",345,166,329,187.5],["Q",313,209,313,246],["Q",313,308,358,345.5],["Q",403,383,479,411],["Q",497,418,529,429],["Q",561,440,598.5,453.5],["Q",636,467,673,482],["Q",710,497,738,510],["Q",768,524,791,540],["Q",814,556,827.5,576],["Q",841,596,841,621],["Q",841,658,812.5,682.5],["Q",784,707,742,707],["Q",716,707,710,698],["Q",721,692,726,681.5],["Q",731,671,731,660],["Q",731,645,721.5,632],["Q",712,619,697,611],["Q",682,603,665,603],["Q",646,603,633,614],["Q",620,625,620,645],["Q",620,667,635,683],["Q",650,699,670,708],["Q",687,716,705.5,719],["Q",724,722,743,722],["Q",780,722,808,710],["Q",836,698,852,673],["Q",868,648,868,608],["Q",868,575,855.5,546.5],["Q",843,518,816,493.5],["Q",789,469,746,447],["Q",719,434,680,418.5],["Q",641,403,598,387],["Q",555,371,515,356.5],["Q",475,342,445,330],["Q",425,322,400,309.5],["Q",375,297,357.5,278],["Q",340,259,340,231],["Q",340,199,365.5,181.5],["Q",391,164,425,164],["Q",456,164,477,176],["Q",498,188,510.5,202],["Q",523,216,527,223],["Z"],["M",421,558],["Q",448,558,465.5,572.5],["Q",483,587,483,613],["Q",483,647,455,666.5],["Q",427,686,386,686],["Q",345,686,313,666.5],["Q",281,647,263,613.5],["Q",245,580,245,537],["Q",245,517,250,495.5],["Q",255,474,267,454],["Q",285,457,303,458.5],["Q",321,460,330,460],["Q",366,460,366,439],["Q",366,428,356,423],["Q",346,418,335,418],["Q",316,418,296.5,426.5],["Q",277,435,266,440],["Q",221,427,186.5,397.5],["Q",152,368,132.5,328.5],["Q",113,289,113,243],["Q",113,183,145.5,142.5],["Q",178,102,235,81],["Q",292,60,364,60],["Q",422,60,472,73],["Q",522,86,559.5,110.5],["Q",597,135,618,169.5],["Q",639,204,639,246],["Q",639,283,620.5,321.5],["Q",602,360,560,385],["L",574,392],["Q",615,362,637,322.5],["Q",659,283,659,233],["Q",659,184,637,139.5],["Q",615,95,572,60.5],["Q",529,26,467.5,6],["Q",406,-14,326,-14],["Q",238,-14,173.5,11.5],["Q",109,37,73.5,84],["Q",38,131,38,197],["Q",38,257,66.5,307.5],["Q",95,358,143.5,394.5],["Q",192,431,253,448],["Q",219,467,201,497],["Q",183,527,183,560],["Q",183,606,214,637.5],["Q",245,669,290.5,685.5],["Q",336,702,381,702],["Q",437,702,470.5,678],["Q",504,654,504,615],["Q",504,577,476.5,558.5],["Q",449,540,419,540],["Z"]],"bounds":{"xMin":38,"yMin":-14,"xMax":868,"yMax":722},"source":{"css":"https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,500;0,600;0,700;0,800;0,900;1,400;1,500;1,600;1,700;1,800;1,900&family=Montserrat:wght@300;400;500;600;700&family=DM+Sans:ital,opsz,wght@0,9..40,300;0,9..40,400;0,9..40,500;1,9..40,300;1,9..40,400&display=swap","fontUrl":"https://fonts.gstatic.com/s/playfairdisplay/v40/nuFkD-vYSZviVYUb_rj3ij__anPXDTnogkk7.woff2","family":"Playfair Display","style":"italic","weight":400,"glyph":"ampersand","fontSha256":"54af24bd0f911f0fd7399d5445ea2023ff501d6a69f2d728f1213072f977ab14","page":"Site/index.html:12,95-100,120-129","coordinateSystem":"font units; origin at text baseline; positive Y up"}};

/* ==== glyph-steam.js ==== */
;/* Animate the actual font outline: the upper curl becomes the steam. */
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

/* ==== float-core.js ==== */
;/* Shared tools for abstract typographic structures. No real-world dimensions. */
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

/* ==== curl-study.js ==== */
;(() => {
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

/* ==== linehouse.js ==== */
;(() => {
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

/* ==== isometric.js ==== */
;(() => {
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

/* ==== atlas.js ==== */
;(() => {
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

/* ==== ember.js ==== */
;/* Ember Pavilion: abstract typographic sculpture; geometry is proposed artwork,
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

/* ==== steam-mist.js ==== */
;/* Cold-air mist: the exact curl becomes an advected, translucent density field. */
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

/* ==== steam-filaments.js ==== */
;/* Steam made of tapered vapor ribbons, rooted in the original ampersand curl. */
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

/* ==== steam-billows.js ==== */
;/* Wet, rolling vapor volumes following the actual curl, with an attached source. */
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

/* ==== steam-sublimation.js ==== */
;/* Slow sublimation. The exact curl stays rooted; only its material evaporates. */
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

/* ==== steam-forms.js ==== */
;/* Four material studies. Source outline: ampersand-outline.js, font units / 1000.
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

/* ==== linehouse-heater.js ==== */
;/* The selected Cold-air Mist, mounted as the Linehouse's rooted heater.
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

/* ==== waterfront-panorama.js ==== */
;/* Generated from waterfront-park-panorama.png; see README.md. */
window.WaterfrontPanorama={"source":"waterfront-park-panorama.png","sourceWidth":2172,"sourceHeight":724,"strokes":[{"kind":"skyline","points":[[0.005985,-0.123145],[0.002302,-0.123145],[0.002302,-0.11316],[0.004144,-0.11316],[0.004604,-0.099847]]},{"kind":"skyline","points":[[0.006906,-0.116488],[0.006446,-0.079878],[0.006906,-0.076549],[0.006906,-0.043267],[0.007827,-0.039939],[0.01151,-0.046595],[0.015193,-0.036611],[0.015193,-0.039939],[0.017035,-0.043267],[0.017956,-0.049923],[0.019797,-0.046595],[0.021179,-0.046595],[0.022099,-0.053252],[0.02302,-0.049923],[0.024862,-0.049923],[0.025322,-0.053252],[0.027624,-0.049923]]},{"kind":"skyline","points":[[0.008287,-0.272915],[0.006906,-0.266258],[0.006906,-0.20635],[0.011971,-0.209678],[0.012431,-0.246289],[0.016575,-0.246289]]},{"kind":"skyline","points":[[0.008287,-0.20635],[0.008287,-0.143114],[0.010589,-0.143114],[0.010589,-0.189709]]},{"kind":"skyline","points":[[0.008287,-0.189709],[0.006906,-0.186381],[0.002302,-0.189709],[0.001842,-0.176396]]},{"kind":"skyline","points":[[0.011971,-0.286228],[0.008748,-0.286228],[0.008287,-0.2829],[0.008287,-0.272915],[0.009208,-0.26293],[0.009208,-0.246289],[0.010589,-0.249617]]},{"kind":"skyline","points":[[0.011971,-0.209678],[0.011971,-0.126473],[0.015193,-0.126473],[0.015193,-0.116488],[0.006906,-0.116488],[0.005985,-0.123145],[0.005985,-0.133129],[0.009208,-0.133129],[0.009208,-0.136457],[0.014273,-0.133129],[0.014273,-0.126473]]},{"kind":"skyline","points":[[0.013352,-0.406044],[0.012431,-0.402716],[0.011971,-0.286228],[0.015193,-0.286228],[0.015193,-0.406044]]},{"kind":"skyline","points":[[0.014733,-0.43267],[0.014733,-0.439326],[0.015654,-0.439326],[0.015654,-0.43267],[0.017495,-0.43267],[0.017956,-0.429342],[0.018416,-0.402716],[0.018877,-0.406044],[0.019797,-0.402716],[0.027164,-0.406044],[0.027624,-0.399388],[0.027624,-0.299541],[0.029006,-0.292884]]},{"kind":"skyline","points":[[0.014733,-0.43267],[0.013352,-0.429342],[0.013352,-0.406044],[0.018416,-0.402716]]},{"kind":"skyline","points":[[0.015193,-0.119816],[0.027624,-0.119816],[0.027624,-0.046595],[0.030847,-0.043267]]},{"kind":"skyline","points":[[0.017956,-0.426013],[0.021639,-0.429342],[0.023481,-0.419357],[0.026243,-0.416029],[0.026243,-0.43267],[0.025783,-0.435998],[0.02302,-0.43267],[0.02256,-0.426013]]},{"kind":"skyline","points":[[0.018416,-0.379418],[0.018416,-0.366105],[0.018877,-0.366105],[0.018877,-0.342808],[0.018416,-0.339479],[0.011971,-0.339479]]},{"kind":"skyline","points":[[0.018877,-0.352792],[0.027624,-0.352792]]},{"kind":"skyline","points":[[0.018877,-0.352792],[0.016575,-0.352792],[0.016575,-0.14977],[0.013812,-0.146442],[0.013812,-0.166412],[0.015193,-0.166412],[0.015193,-0.176396]]},{"kind":"skyline","points":[[0.018877,-0.296212],[0.018877,-0.269587],[0.019337,-0.26293],[0.024862,-0.259602]]},{"kind":"skyline","points":[[0.021179,-0.402716],[0.021179,-0.289556],[0.027624,-0.289556],[0.028085,-0.296212]]},{"kind":"skyline","points":[[0.02256,-0.16974],[0.019797,-0.176396],[0.019337,-0.16974],[0.017035,-0.163083],[0.015193,-0.163083],[0.015193,-0.166412]]},{"kind":"skyline","points":[[0.025322,-0.402716],[0.024862,-0.392731],[0.024862,-0.259602],[0.027624,-0.259602],[0.027624,-0.289556]]},{"kind":"skyline","points":[[0.027624,-0.249617],[0.032228,-0.249617],[0.032689,-0.246289],[0.032228,-0.179724],[0.029466,-0.179724],[0.029466,-0.166412]]},{"kind":"skyline","points":[[0.027624,-0.232976],[0.027624,-0.143114],[0.029006,-0.136457],[0.029006,-0.129801],[0.029926,-0.126473],[0.035451,-0.129801],[0.035451,-0.146442],[0.036372,-0.153099],[0.040055,-0.153099],[0.040055,-0.156427]]},{"kind":"skyline","points":[[0.030847,-0.312854],[0.040976,-0.312854]]},{"kind":"skyline","points":[[0.033149,-0.329495],[0.033149,-0.346136],[0.03361,-0.349464],[0.037753,-0.352792],[0.039595,-0.346136],[0.039595,-0.329495],[0.040976,-0.326167],[0.041436,-0.289556],[0.039595,-0.286228],[0.039134,-0.276243],[0.03453,-0.276243],[0.03361,-0.269587],[0.03361,-0.249617],[0.036372,-0.249617],[0.036832,-0.242961],[0.038214,-0.249617],[0.040516,-0.249617]]},{"kind":"skyline","points":[[0.033149,-0.329495],[0.031308,-0.329495],[0.030847,-0.326167],[0.030847,-0.309525],[0.029926,-0.309525],[0.028545,-0.296212]]},{"kind":"skyline","points":[[0.03453,-0.222991],[0.03453,-0.129801]]},{"kind":"skyline","points":[[0.035451,-0.133129],[0.038674,-0.129801],[0.038674,-0.09319],[0.040516,-0.089862],[0.041897,-0.079878],[0.041897,-0.073221],[0.043738,-0.073221],[0.044199,-0.079878],[0.044199,-0.106503],[0.043738,-0.11316],[0.042357,-0.119816],[0.038674,-0.119816]]},{"kind":"skyline","points":[[0.035451,-0.129801],[0.035451,-0.106503],[0.032689,-0.099847],[0.030847,-0.086534],[0.030847,-0.039939],[0.031308,-0.036611],[0.03407,-0.036611],[0.035912,-0.043267],[0.038674,-0.043267],[0.039595,-0.036611],[0.041436,-0.036611],[0.042818,-0.046595],[0.042357,-0.073221]]},{"kind":"skyline","points":[[0.036832,-0.242961],[0.036832,-0.236304],[0.037753,-0.232976],[0.037293,-0.222991],[0.037753,-0.219663],[0.037753,-0.183053],[0.037293,-0.179724],[0.037753,-0.163083]]},{"kind":"skyline","points":[[0.040055,-0.153099],[0.040055,-0.143114],[0.059392,-0.143114]]},{"kind":"skyline","points":[[0.042818,-0.046595],[0.047882,-0.043267],[0.048803,-0.036611],[0.050184,-0.036611],[0.052026,-0.049923],[0.053407,-0.053252],[0.054328,-0.043267],[0.05663,-0.043267],[0.059853,-0.033282],[0.059853,-0.026626],[0.04512,-0.026626],[0.044659,-0.023298],[0.028085,-0.023298],[0.027624,-0.026626],[0.019337,-0.026626],[0.018877,-0.023298],[0.017956,-0.026626],[0.012891,-0.026626],[0.012431,-0.023298],[0.009208,-0.023298],[0.008748,-0.026626],[0,-0.026626],[0,-0.023298]]},{"kind":"skyline","points":[[0.04558,-0.475937],[0.044659,-0.475937],[0.043738,-0.46928],[0.043738,-0.156427],[0.040055,-0.156427],[0.040055,-0.16974],[0.040516,-0.16974],[0.040516,-0.249617],[0.043738,-0.249617]]},{"kind":"skyline","points":[[0.048803,-0.159755],[0.051105,-0.153099],[0.059392,-0.156427]]},{"kind":"skyline","points":[[0.048803,-0.129801],[0.056169,-0.129801],[0.05663,-0.126473],[0.05709,-0.129801],[0.059392,-0.129801]]},{"kind":"skyline","points":[[0.052026,-0.505891],[0.046041,-0.502563],[0.04558,-0.499235],[0.04558,-0.475937],[0.046501,-0.472609],[0.047422,-0.475937],[0.055249,-0.475937],[0.055709,-0.472609],[0.055709,-0.309525],[0.055249,-0.306197],[0.055709,-0.166412],[0.059392,-0.166412],[0.059392,-0.176396]]},{"kind":"skyline","points":[[0.052947,-0.485922],[0.052026,-0.48925],[0.051105,-0.482593],[0.048343,-0.482593],[0.048343,-0.485922],[0.049724,-0.48925],[0.049724,-0.482593]]},{"kind":"skyline","points":[[0.054788,-0.512547],[0.05709,-0.512547],[0.057551,-0.502563],[0.058011,-0.502563],[0.058011,-0.306197],[0.057551,-0.306197],[0.058011,-0.292884],[0.058011,-0.222991],[0.057551,-0.209678],[0.058011,-0.199694],[0.057551,-0.196366],[0.057551,-0.176396],[0.059392,-0.176396],[0.059853,-0.209678],[0.061234,-0.213007],[0.066759,-0.213007],[0.067219,-0.209678],[0.075046,-0.213007],[0.075046,-0.189709],[0.07919,-0.189709],[0.08011,-0.193037],[0.080571,-0.183053],[0.083794,-0.183053],[0.084254,-0.179724],[0.085635,-0.183053],[0.093002,-0.179724],[0.093462,-0.183053],[0.093462,-0.203022],[0.099448,-0.203022],[0.099448,-0.20635],[0.100368,-0.20635],[0.100368,-0.216335],[0.101289,-0.216335],[0.100368,-0.209678]]},{"kind":"skyline","points":[[0.055709,-0.166412],[0.053407,-0.16974],[0.053407,-0.173068],[0.051105,-0.173068],[0.051105,-0.16974],[0.049724,-0.16974],[0.048803,-0.159755],[0.043738,-0.159755]]},{"kind":"skyline","points":[[0.05663,-0.126473],[0.056169,-0.123145],[0.056169,-0.069893],[0.059392,-0.066565]]},{"kind":"skyline","points":[[0.059392,-0.189709],[0.06768,-0.189709]]},{"kind":"skyline","points":[[0.059392,-0.166412],[0.059392,-0.05658],[0.060773,-0.05658],[0.062155,-0.066565],[0.062155,-0.166412],[0.061234,-0.166412]]},{"kind":"skyline","points":[[0.060313,-0.309525],[0.059853,-0.306197],[0.059853,-0.22632]]},{"kind":"skyline","points":[[0.060773,-0.039939],[0.060773,-0.026626],[0.066298,-0.026626],[0.066298,-0.029954],[0.067219,-0.029954],[0.067219,-0.023298],[0.066298,-0.023298],[0.066298,-0.026626]]},{"kind":"skyline","points":[[0.061234,-0.495906],[0.061234,-0.475937],[0.066298,-0.475937],[0.066759,-0.472609],[0.0686,-0.472609],[0.069061,-0.475937]]},{"kind":"skyline","points":[[0.061234,-0.475937],[0.059853,-0.472609],[0.059853,-0.339479],[0.060773,-0.339479]]},{"kind":"skyline","points":[[0.064457,-0.063236],[0.064457,-0.053252],[0.061694,-0.043267],[0.061694,-0.039939],[0.060773,-0.039939],[0.059853,-0.05658]]},{"kind":"skyline","points":[[0.066298,-0.249617],[0.066298,-0.232976],[0.063996,-0.22632],[0.062155,-0.22632],[0.062155,-0.213007]]},{"kind":"skyline","points":[[0.066298,-0.232976],[0.075506,-0.232976],[0.075967,-0.236304],[0.081952,-0.236304],[0.081952,-0.232976],[0.086096,-0.236304],[0.087937,-0.232976]]},{"kind":"skyline","points":[[0.067219,-0.505891],[0.070902,-0.502563],[0.071363,-0.499235],[0.071363,-0.472609],[0.072744,-0.46928],[0.072744,-0.422685],[0.073204,-0.419357],[0.075046,-0.422685],[0.075046,-0.442655]]},{"kind":"skyline","points":[[0.067219,-0.026626],[0.089779,-0.026626],[0.090239,-0.023298],[0.093002,-0.023298],[0.093462,-0.026626],[0.098987,-0.026626],[0.099448,-0.023298],[0.100829,-0.026626],[0.103591,-0.026626],[0.104052,-0.023298],[0.107274,-0.026626],[0.107735,-0.023298],[0.110497,-0.023298],[0.111878,-0.026626]]},{"kind":"skyline","points":[[0.06768,-0.166412],[0.06768,-0.066565],[0.067219,-0.063236],[0.063996,-0.063236],[0.063536,-0.069893],[0.066298,-0.076549],[0.066298,-0.086534]]},{"kind":"skyline","points":[[0.069521,-0.139786],[0.069521,-0.163083],[0.070902,-0.163083],[0.071363,-0.143114],[0.069521,-0.139786],[0.069521,-0.126473],[0.071363,-0.126473]]},{"kind":"skyline","points":[[0.073204,-0.419357],[0.072744,-0.409372],[0.072744,-0.2829],[0.073665,-0.279571],[0.073665,-0.2829],[0.075506,-0.286228],[0.077808,-0.286228]]},{"kind":"skyline","points":[[0.073204,-0.279571],[0.073204,-0.272915],[0.078729,-0.272915],[0.078729,-0.252945],[0.078269,-0.249617],[0.066298,-0.249617],[0.066298,-0.276243]]},{"kind":"skyline","points":[[0.073665,-0.146442],[0.074586,-0.146442],[0.074586,-0.163083],[0.073204,-0.163083],[0.073665,-0.129801],[0.074586,-0.129801],[0.074586,-0.146442]]},{"kind":"skyline","points":[[0.073665,-0.09319],[0.073204,-0.066565],[0.073665,-0.053252],[0.075046,-0.043267],[0.075967,-0.043267],[0.076888,-0.049923],[0.07965,-0.046595],[0.081031,-0.063236],[0.083333,-0.063236],[0.085635,-0.05658],[0.087937,-0.063236],[0.087937,-0.083206],[0.086556,-0.086534]]},{"kind":"skyline","points":[[0.074125,-0.129801],[0.074125,-0.123145],[0.074586,-0.123145],[0.074586,-0.096519],[0.073665,-0.09319],[0.073204,-0.096519],[0.073204,-0.123145],[0.074125,-0.123145]]},{"kind":"skyline","points":[[0.075046,-0.426013],[0.083794,-0.426013],[0.084254,-0.422685],[0.084254,-0.386075],[0.083794,-0.382746],[0.084254,-0.379418],[0.086556,-0.379418],[0.086556,-0.402716],[0.086096,-0.406044],[0.084254,-0.406044]]},{"kind":"skyline","points":[[0.076427,-0.426013],[0.076427,-0.455968],[0.076888,-0.459296],[0.082413,-0.459296],[0.082413,-0.426013]]},{"kind":"skyline","points":[[0.076427,-0.409372],[0.076427,-0.286228]]},{"kind":"skyline","points":[[0.076888,-0.153099],[0.076888,-0.163083],[0.078269,-0.166412],[0.078729,-0.159755],[0.078729,-0.143114],[0.078269,-0.143114],[0.078729,-0.136457],[0.078729,-0.116488],[0.078269,-0.11316],[0.078729,-0.106503],[0.078729,-0.083206],[0.078269,-0.079878],[0.078729,-0.05658]]},{"kind":"skyline","points":[[0.077808,-0.426013],[0.077808,-0.286228],[0.080571,-0.286228],[0.081031,-0.279571],[0.082413,-0.279571],[0.082413,-0.412701],[0.084254,-0.412701]]},{"kind":"skyline","points":[[0.078729,-0.126473],[0.076888,-0.126473],[0.076888,-0.079878],[0.078269,-0.076549]]},{"kind":"skyline","points":[[0.07919,-0.046595],[0.07965,-0.036611],[0.083794,-0.036611],[0.084715,-0.043267],[0.087017,-0.043267]]},{"kind":"skyline","points":[[0.081492,-0.279571],[0.081492,-0.249617],[0.085175,-0.249617],[0.085175,-0.252945]]},{"kind":"skyline","points":[[0.081952,-0.163083],[0.083333,-0.163083],[0.083333,-0.139786],[0.081492,-0.143114],[0.081952,-0.153099],[0.083333,-0.14977]]},{"kind":"skyline","points":[[0.083794,-0.232976],[0.083794,-0.222991],[0.083333,-0.222991],[0.083794,-0.199694],[0.088398,-0.199694]]},{"kind":"skyline","points":[[0.084254,-0.379418],[0.083794,-0.369434],[0.083794,-0.2829],[0.085175,-0.279571],[0.084715,-0.256274],[0.085175,-0.252945],[0.088858,-0.259602],[0.093923,-0.256274],[0.093923,-0.26293],[0.093002,-0.269587],[0.085175,-0.269587]]},{"kind":"skyline","points":[[0.085175,-0.312854],[0.0907,-0.312854],[0.092081,-0.309525],[0.092081,-0.2829]]},{"kind":"skyline","points":[[0.086096,-0.252945],[0.086556,-0.246289],[0.087937,-0.242961],[0.087937,-0.232976],[0.088398,-0.232976],[0.088398,-0.199694],[0.0907,-0.199694]]},{"kind":"skyline","points":[[0.086556,-0.379418],[0.086556,-0.2829],[0.087937,-0.279571],[0.089319,-0.2829],[0.097145,-0.2829],[0.097606,-0.279571],[0.097606,-0.266258],[0.098527,-0.269587],[0.103591,-0.269587],[0.104052,-0.272915],[0.103591,-0.279571],[0.104052,-0.312854],[0.107274,-0.312854],[0.107274,-0.316182],[0.109116,-0.316182],[0.109576,-0.322838]]},{"kind":"skyline","points":[[0.087017,-0.059908],[0.087017,-0.043267],[0.087937,-0.039939],[0.089319,-0.039939],[0.09116,-0.046595],[0.093462,-0.039939],[0.095304,-0.039939],[0.095764,-0.043267],[0.10175,-0.039939],[0.101289,-0.046595]]},{"kind":"skyline","points":[[0.0907,-0.14977],[0.092541,-0.153099],[0.092541,-0.159755],[0.091621,-0.166412],[0.090239,-0.159755],[0.0907,-0.139786],[0.092081,-0.139786],[0.092081,-0.14977]]},{"kind":"skyline","points":[[0.093462,-0.083206],[0.093462,-0.073221],[0.095304,-0.059908],[0.10175,-0.059908],[0.10221,-0.073221]]},{"kind":"skyline","points":[[0.095304,-0.163083],[0.095304,-0.089862],[0.093923,-0.083206],[0.091621,-0.089862],[0.091621,-0.106503],[0.095304,-0.106503]]},{"kind":"skyline","points":[[0.097606,-0.359449],[0.095764,-0.356121],[0.095764,-0.2829]]},{"kind":"skyline","points":[[0.098066,-0.266258],[0.098066,-0.239633],[0.09116,-0.239633],[0.0907,-0.236304],[0.0907,-0.199694],[0.093462,-0.203022]]},{"kind":"skyline","points":[[0.099448,-0.37609],[0.099908,-0.386075],[0.10175,-0.386075],[0.10221,-0.382746],[0.10175,-0.279571]]},{"kind":"skyline","points":[[0.099448,-0.37609],[0.097606,-0.372762],[0.097606,-0.359449],[0.103591,-0.359449],[0.103591,-0.372762]]},{"kind":"skyline","points":[[0.100368,-0.359449],[0.100368,-0.2829],[0.099908,-0.269587]]},{"kind":"skyline","points":[[0.103131,-0.269587],[0.103131,-0.109832],[0.10267,-0.106503],[0.100829,-0.106503]]},{"kind":"skyline","points":[[0.103591,-0.499235],[0.103591,-0.465952],[0.117403,-0.465952],[0.118785,-0.46928]]},{"kind":"skyline","points":[[0.103591,-0.482593],[0.123389,-0.482593]]},{"kind":"skyline","points":[[0.104052,-0.465952],[0.104052,-0.449311],[0.105893,-0.452639],[0.106354,-0.449311],[0.119245,-0.449311]]},{"kind":"skyline","points":[[0.105433,-0.535845],[0.118785,-0.535845]]},{"kind":"skyline","points":[[0.106814,-0.312854],[0.106814,-0.296212],[0.106354,-0.292884],[0.106814,-0.269587],[0.105433,-0.272915],[0.105433,-0.279571],[0.106354,-0.279571]]},{"kind":"skyline","points":[[0.107274,-0.083206],[0.107274,-0.076549],[0.109576,-0.076549],[0.110037,-0.066565],[0.111878,-0.066565],[0.111878,-0.053252],[0.112339,-0.049923]]},{"kind":"skyline","points":[[0.107735,-0.465952],[0.107735,-0.43267],[0.106814,-0.43267],[0.106814,-0.442655],[0.104052,-0.442655],[0.104052,-0.372762],[0.107735,-0.372762],[0.107735,-0.416029],[0.105433,-0.416029]]},{"kind":"skyline","points":[[0.108195,-0.54583],[0.105433,-0.54583],[0.105433,-0.515876],[0.110497,-0.515876],[0.110958,-0.519204],[0.123389,-0.515876]]},{"kind":"skyline","points":[[0.109116,-0.449311],[0.109116,-0.392731],[0.109576,-0.389403],[0.118785,-0.389403],[0.119245,-0.386075],[0.123389,-0.389403]]},{"kind":"skyline","points":[[0.109116,-0.43267],[0.12523,-0.43267]]},{"kind":"skyline","points":[[0.109116,-0.419357],[0.120626,-0.419357]]},{"kind":"skyline","points":[[0.109116,-0.402716],[0.119245,-0.402716]]},{"kind":"skyline","points":[[0.109116,-0.372762],[0.123389,-0.372762]]},{"kind":"skyline","points":[[0.109116,-0.339479],[0.117403,-0.339479]]},{"kind":"skyline","points":[[0.109576,-0.389403],[0.109116,-0.386075],[0.109116,-0.326167],[0.109576,-0.322838],[0.110037,-0.326167],[0.116943,-0.326167],[0.116943,-0.31951],[0.119245,-0.31951]]},{"kind":"skyline","points":[[0.110037,-0.232976],[0.112339,-0.232976],[0.112339,-0.103175],[0.115562,-0.099847],[0.116022,-0.109832],[0.115562,-0.136457]]},{"kind":"skyline","points":[[0.111878,-0.053252],[0.110497,-0.053252],[0.108195,-0.043267],[0.106354,-0.046595],[0.106354,-0.049923],[0.103591,-0.049923],[0.103591,-0.046595],[0.10175,-0.043267]]},{"kind":"skyline","points":[[0.112339,-0.562471],[0.112339,-0.569127],[0.11326,-0.572456],[0.116943,-0.572456],[0.117403,-0.562471],[0.121547,-0.562471],[0.121547,-0.54583],[0.123389,-0.539173],[0.123389,-0.356121],[0.138582,-0.356121]]},{"kind":"skyline","points":[[0.112339,-0.562471],[0.109116,-0.562471],[0.108195,-0.555814],[0.108195,-0.54583],[0.121547,-0.54583]]},{"kind":"skyline","points":[[0.112339,-0.119816],[0.110037,-0.119816],[0.110497,-0.096519],[0.108656,-0.086534],[0.108195,-0.086534],[0.107274,-0.099847],[0.104972,-0.096519],[0.104972,-0.086534],[0.106814,-0.086534],[0.107274,-0.083206],[0.108195,-0.083206],[0.108195,-0.086534]]},{"kind":"skyline","points":[[0.117403,-0.449311],[0.117403,-0.362777],[0.116943,-0.349464],[0.117403,-0.336151],[0.119245,-0.336151]]},{"kind":"skyline","points":[[0.118324,-0.086534],[0.119245,-0.066565],[0.127072,-0.066565],[0.126611,-0.053252],[0.127993,-0.043267],[0.132597,-0.043267],[0.133978,-0.046595],[0.133978,-0.049923],[0.135359,-0.049923],[0.13628,-0.05658],[0.141344,-0.05658],[0.142265,-0.049923],[0.144107,-0.053252]]},{"kind":"skyline","points":[[0.118785,-0.053252],[0.117403,-0.046595],[0.11418,-0.043267],[0.11326,-0.036611],[0.111878,-0.036611],[0.111878,-0.026626],[0.115562,-0.026626],[0.116022,-0.023298],[0.131676,-0.026626],[0.133057,-0.019969],[0.135359,-0.019969],[0.135359,-0.023298],[0.143186,-0.023298],[0.143646,-0.019969],[0.145028,-0.023298],[0.151473,-0.023298],[0.151934,-0.019969],[0.174494,-0.019969],[0.174033,-0.029954],[0.167127,-0.036611],[0.166667,-0.039939],[0.165285,-0.036611],[0.162063,-0.039939],[0.160681,-0.029954],[0.159761,-0.029954],[0.157919,-0.046595],[0.156077,-0.046595],[0.155157,-0.033282]]},{"kind":"skyline","points":[[0.119245,-0.232976],[0.115562,-0.232976],[0.115562,-0.156427],[0.119245,-0.156427]]},{"kind":"skyline","points":[[0.119705,-0.2829],[0.119705,-0.272915],[0.121547,-0.272915],[0.122007,-0.2829],[0.12523,-0.2829],[0.12523,-0.272915],[0.129374,-0.272915]]},{"kind":"skyline","points":[[0.120626,-0.54583],[0.120626,-0.356121],[0.119245,-0.352792],[0.119245,-0.316182],[0.123389,-0.312854],[0.123849,-0.302869],[0.108656,-0.302869]]},{"kind":"skyline","points":[[0.120626,-0.465952],[0.128913,-0.465952]]},{"kind":"skyline","points":[[0.120626,-0.449311],[0.128913,-0.449311]]},{"kind":"skyline","points":[[0.121547,-0.339479],[0.138582,-0.339479]]},{"kind":"skyline","points":[[0.121547,-0.246289],[0.121547,-0.256274],[0.123389,-0.256274],[0.123849,-0.216335],[0.121087,-0.216335]]},{"kind":"skyline","points":[[0.123389,-0.539173],[0.123849,-0.542501],[0.126151,-0.542501],[0.126611,-0.535845],[0.126611,-0.512547],[0.128453,-0.512547],[0.128913,-0.509219],[0.128913,-0.37609],[0.126611,-0.37609],[0.126611,-0.495906],[0.122468,-0.495906],[0.122007,-0.499235],[0.103591,-0.499235],[0.103591,-0.509219],[0.104512,-0.515876],[0.105433,-0.515876]]},{"kind":"skyline","points":[[0.123389,-0.216335],[0.123389,-0.193037],[0.123849,-0.189709],[0.123389,-0.179724],[0.123389,-0.119816],[0.123849,-0.116488]]},{"kind":"skyline","points":[[0.123389,-0.193037],[0.120626,-0.193037],[0.120626,-0.106503],[0.122928,-0.106503]]},{"kind":"skyline","points":[[0.129374,-0.299541],[0.129374,-0.272915],[0.129834,-0.269587],[0.132136,-0.269587],[0.133057,-0.276243],[0.138582,-0.276243],[0.138582,-0.266258],[0.137201,-0.266258]]},{"kind":"skyline","points":[[0.129834,-0.269587],[0.129374,-0.266258],[0.129374,-0.119816],[0.128913,-0.116488],[0.127532,-0.116488],[0.127072,-0.123145],[0.124309,-0.119816],[0.122928,-0.106503],[0.122928,-0.09319],[0.122007,-0.09319],[0.121547,-0.086534],[0.122468,-0.086534],[0.122468,-0.09319]]},{"kind":"skyline","points":[[0.132597,-0.133129],[0.140884,-0.133129]]},{"kind":"skyline","points":[[0.132597,-0.003328],[0,-0.003328],[0,0]]},{"kind":"skyline","points":[[0.133057,-0.189709],[0.148711,-0.189709]]},{"kind":"skyline","points":[[0.133978,-0.435998],[0.133978,-0.445983],[0.135359,-0.445983],[0.135359,-0.435998],[0.13628,-0.426013],[0.13674,-0.422685],[0.138582,-0.422685]]},{"kind":"skyline","points":[[0.133978,-0.435998],[0.133057,-0.435998],[0.131676,-0.422685],[0.130755,-0.422685],[0.130755,-0.356121]]},{"kind":"skyline","points":[[0.134438,-0.203022],[0.133057,-0.196366],[0.132597,-0.186381],[0.132597,-0.066565],[0.134438,-0.063236]]},{"kind":"skyline","points":[[0.134438,-0.036611],[0.145488,-0.033282]]},{"kind":"skyline","points":[[0.134899,-0.252945],[0.134438,-0.203022],[0.138582,-0.199694]]},{"kind":"skyline","points":[[0.137201,-0.412701],[0.133978,-0.412701],[0.133517,-0.409372],[0.133517,-0.356121]]},{"kind":"skyline","points":[[0.138122,-0.266258],[0.138582,-0.239633],[0.13674,-0.239633],[0.13674,-0.222991],[0.138582,-0.222991],[0.138582,-0.199694],[0.140424,-0.199694]]},{"kind":"skyline","points":[[0.138582,-0.63902],[0.163904,-0.63902],[0.163904,-0.619051],[0.164365,-0.615723],[0.164365,-0.569127],[0.163904,-0.569127],[0.164365,-0.562471],[0.164365,-0.495906],[0.163904,-0.495906],[0.164365,-0.48925],[0.164365,-0.43267],[0.161602,-0.43267]]},{"kind":"skyline","points":[[0.138582,-0.322838],[0.13674,-0.326167],[0.121547,-0.326167],[0.121087,-0.316182]]},{"kind":"skyline","points":[[0.140884,-0.166412],[0.140884,-0.069893],[0.141344,-0.066565],[0.142265,-0.066565],[0.143186,-0.073221],[0.144567,-0.073221],[0.145028,-0.086534],[0.146869,-0.099847],[0.148711,-0.099847],[0.149632,-0.089862],[0.150552,-0.089862],[0.151013,-0.099847],[0.150552,-0.116488],[0.14733,-0.116488]]},{"kind":"skyline","points":[[0.142726,-0.299541],[0.140424,-0.299541],[0.140424,-0.199694],[0.14733,-0.199694],[0.14779,-0.196366],[0.151013,-0.199694]]},{"kind":"skyline","points":[[0.143186,-0.382746],[0.142726,-0.392731],[0.140884,-0.392731],[0.140424,-0.379418],[0.140884,-0.37609],[0.142726,-0.37609],[0.143186,-0.362777],[0.140884,-0.362777],[0.140424,-0.366105]]},{"kind":"skyline","points":[[0.144107,-0.768821],[0.144107,-0.755508],[0.145028,-0.75218],[0.145948,-0.75218],[0.145948,-0.755508],[0.156077,-0.755508],[0.156538,-0.75218],[0.156538,-0.745524],[0.145948,-0.745524],[0.145488,-0.742195],[0.145948,-0.732211],[0.14825,-0.725554],[0.148711,-0.728882],[0.151934,-0.728882],[0.152394,-0.732211],[0.154696,-0.732211],[0.155157,-0.728882],[0.156077,-0.732211],[0.1593,-0.732211],[0.159761,-0.728882],[0.164825,-0.728882],[0.165746,-0.725554],[0.167587,-0.732211],[0.168048,-0.75218],[0.167587,-0.755508],[0.162523,-0.755508],[0.162063,-0.75218],[0.162523,-0.745524],[0.167587,-0.745524]]},{"kind":"skyline","points":[[0.144567,-0.63902],[0.144567,-0.532517],[0.146869,-0.532517],[0.14733,-0.529189]]},{"kind":"skyline","points":[[0.145488,-0.16974],[0.141805,-0.173068],[0.141344,-0.166412],[0.137661,-0.166412],[0.137201,-0.16974],[0.13628,-0.166412],[0.132597,-0.166412]]},{"kind":"skyline","points":[[0.14733,-0.509219],[0.146869,-0.512547],[0.144567,-0.512547],[0.144567,-0.309525]]},{"kind":"skyline","points":[[0.14733,-0.139786],[0.149632,-0.139786],[0.150092,-0.136457],[0.151473,-0.139786],[0.1593,-0.139786],[0.159761,-0.136457]]},{"kind":"skyline","points":[[0.148711,-0.63902],[0.148711,-0.189709],[0.151013,-0.189709],[0.151013,-0.199694],[0.151934,-0.199694],[0.152855,-0.20635],[0.152855,-0.63902]]},{"kind":"skyline","points":[[0.151013,-0.812088],[0.14825,-0.798775],[0.146409,-0.798775],[0.146409,-0.795447],[0.142726,-0.788791],[0.142726,-0.778806],[0.144107,-0.775478]]},{"kind":"skyline","points":[[0.151934,-0.712241],[0.152394,-0.712241],[0.152394,-0.65899],[0.139042,-0.65899],[0.138582,-0.655661],[0.138582,-0.299541],[0.13674,-0.299541],[0.13628,-0.302869],[0.129374,-0.299541],[0.129374,-0.309525],[0.130755,-0.312854],[0.138582,-0.312854]]},{"kind":"skyline","points":[[0.153315,-0.698928],[0.153315,-0.65899],[0.165285,-0.65899],[0.165285,-0.189709],[0.163444,-0.193037],[0.163904,-0.196366],[0.163904,-0.259602],[0.164365,-0.26293],[0.164365,-0.276243],[0.163904,-0.279571],[0.161602,-0.279571]]},{"kind":"skyline","points":[[0.154236,-0.106503],[0.154696,-0.106503],[0.154696,-0.079878],[0.155617,-0.073221],[0.172652,-0.076549],[0.172652,-0.083206],[0.174494,-0.083206],[0.174494,-0.076549],[0.173573,-0.076549],[0.173573,-0.083206]]},{"kind":"skyline","points":[[0.154696,-0.063236],[0.152394,-0.063236],[0.151013,-0.069893],[0.148711,-0.069893],[0.145948,-0.049923]]},{"kind":"skyline","points":[[0.155157,-0.16974],[0.155157,-0.173068],[0.152855,-0.173068],[0.151473,-0.163083],[0.151934,-0.156427],[0.155157,-0.156427],[0.155157,-0.16974],[0.160681,-0.166412]]},{"kind":"skyline","points":[[0.156998,-0.971843],[0.156998,-0.838714],[0.157459,-0.842042],[0.159761,-0.842042],[0.159761,-0.835386],[0.162983,-0.835386],[0.162983,-0.812088],[0.164825,-0.802103],[0.17035,-0.788791],[0.17081,-0.778806],[0.169429,-0.768821],[0.144107,-0.768821],[0.144107,-0.778806],[0.169429,-0.778806],[0.16989,-0.775478]]},{"kind":"skyline","points":[[0.156998,-0.838714],[0.156077,-0.835386],[0.151013,-0.835386],[0.150552,-0.832058],[0.150552,-0.815416],[0.151013,-0.812088],[0.157919,-0.812088],[0.158379,-0.815416],[0.162983,-0.812088]]},{"kind":"skyline","points":[[0.156998,-0.63902],[0.156998,-0.372762],[0.160221,-0.372762],[0.160221,-0.452639],[0.156998,-0.452639]]},{"kind":"skyline","points":[[0.156998,-0.512547],[0.160221,-0.512547],[0.160221,-0.495906],[0.159761,-0.492578],[0.156998,-0.492578]]},{"kind":"skyline","points":[[0.156998,-0.322838],[0.156998,-0.199694],[0.159761,-0.199694],[0.159761,-0.20635]]},{"kind":"skyline","points":[[0.156998,-0.299541],[0.159761,-0.299541],[0.160221,-0.296212],[0.160221,-0.279571],[0.156998,-0.279571]]},{"kind":"skyline","points":[[0.156998,-0.259602],[0.160221,-0.259602],[0.160221,-0.219663],[0.156998,-0.219663]]},{"kind":"skyline","points":[[0.159761,-0.708913],[0.160221,-0.678959],[0.161142,-0.672302],[0.162523,-0.672302],[0.162063,-0.702257]]},{"kind":"skyline","points":[[0.159761,-0.622379],[0.160221,-0.615723],[0.160221,-0.585768],[0.156998,-0.585768]]},{"kind":"skyline","points":[[0.159761,-0.372762],[0.160221,-0.322838],[0.156998,-0.322838],[0.156998,-0.362777],[0.157459,-0.362777]]},{"kind":"skyline","points":[[0.160681,-0.073221],[0.161142,-0.059908],[0.179558,-0.059908]]},{"kind":"skyline","points":[[0.162063,-0.116488],[0.160681,-0.119816],[0.155157,-0.119816],[0.153775,-0.103175],[0.151013,-0.106503]]},{"kind":"skyline","points":[[0.163904,-0.43267],[0.163904,-0.312854],[0.164365,-0.302869],[0.162063,-0.302869],[0.161602,-0.299541]]},{"kind":"skyline","points":[[0.163904,-0.126473],[0.162063,-0.123145],[0.162523,-0.106503],[0.165746,-0.109832],[0.166206,-0.106503],[0.184622,-0.106503],[0.185083,-0.103175],[0.186004,-0.103175],[0.186004,-0.106503],[0.188306,-0.106503],[0.188766,-0.103175],[0.194291,-0.103175],[0.195212,-0.106503],[0.195672,-0.103175],[0.212707,-0.103175],[0.213168,-0.099847],[0.252302,-0.099847],[0.252762,-0.096519],[0.256446,-0.099847],[0.256906,-0.096519],[0.256906,-0.073221],[0.256446,-0.069893],[0.254604,-0.073221],[0.23895,-0.073221]]},{"kind":"skyline","points":[[0.163904,-0.106503],[0.163904,-0.099847],[0.164825,-0.096519],[0.164825,-0.086534],[0.160221,-0.086534],[0.1593,-0.09319],[0.158379,-0.09319],[0.154696,-0.083206]]},{"kind":"skyline","points":[[0.165285,-0.725554],[0.164825,-0.718898],[0.163904,-0.718898],[0.162983,-0.712241],[0.162523,-0.702257],[0.15884,-0.702257],[0.15884,-0.708913],[0.159761,-0.712241]]},{"kind":"skyline","points":[[0.165285,-0.655661],[0.167127,-0.655661],[0.169429,-0.649005],[0.169429,-0.386075],[0.17081,-0.389403]]},{"kind":"skyline","points":[[0.169429,-0.356121],[0.171271,-0.352792],[0.177716,-0.352792]]},{"kind":"skyline","points":[[0.169429,-0.229648],[0.168048,-0.222991],[0.168048,-0.199694],[0.167587,-0.196366],[0.168969,-0.186381],[0.17035,-0.186381],[0.171271,-0.193037],[0.172652,-0.189709],[0.174033,-0.193037],[0.184622,-0.193037]]},{"kind":"skyline","points":[[0.16989,-0.379418],[0.169429,-0.379418],[0.169429,-0.229648],[0.179098,-0.229648],[0.180018,-0.22632],[0.180479,-0.236304],[0.178637,-0.239633],[0.178177,-0.229648]]},{"kind":"skyline","points":[[0.16989,-0.186381],[0.16989,-0.179724],[0.171271,-0.179724],[0.17081,-0.163083],[0.171731,-0.163083],[0.173112,-0.14977],[0.173112,-0.126473],[0.177256,-0.126473],[0.177716,-0.123145],[0.180018,-0.123145],[0.180479,-0.126473],[0.184622,-0.126473],[0.185083,-0.123145],[0.191068,-0.126473],[0.19291,-0.123145],[0.19337,-0.126473],[0.19291,-0.143114],[0.20442,-0.143114],[0.20442,-0.123145],[0.21593,-0.123145],[0.21593,-0.129801],[0.21547,-0.133129],[0.210405,-0.133129],[0.210405,-0.129801],[0.207182,-0.133129],[0.207182,-0.123145]]},{"kind":"skyline","points":[[0.173112,-0.189709],[0.173112,-0.173068],[0.175414,-0.173068],[0.177716,-0.166412],[0.180018,-0.166412],[0.180018,-0.16974],[0.185083,-0.16974],[0.185543,-0.166412],[0.188306,-0.166412],[0.188306,-0.16974],[0.206262,-0.16974],[0.206722,-0.166412],[0.208103,-0.16974],[0.224217,-0.16974],[0.224678,-0.166412],[0.237569,-0.166412],[0.23849,-0.159755],[0.239411,-0.159755],[0.240331,-0.166412],[0.240331,-0.173068],[0.241713,-0.173068]]},{"kind":"skyline","points":[[0.173112,-0.146442],[0.17035,-0.146442],[0.169429,-0.143114],[0.168969,-0.133129],[0.168969,-0.126473],[0.173112,-0.126473]]},{"kind":"skyline","points":[[0.173573,-0.475937],[0.18186,-0.475937],[0.18232,-0.472609],[0.18232,-0.372762],[0.183702,-0.372762],[0.184622,-0.37609],[0.185083,-0.402716],[0.178637,-0.406044],[0.178637,-0.445983],[0.180939,-0.445983]]},{"kind":"skyline","points":[[0.173573,-0.386075],[0.184622,-0.386075]]},{"kind":"skyline","points":[[0.173573,-0.26293],[0.172652,-0.256274],[0.172652,-0.239633],[0.174033,-0.242961],[0.176796,-0.239633],[0.176796,-0.229648]]},{"kind":"skyline","points":[[0.174954,-0.059908],[0.174954,-0.049923],[0.175875,-0.043267],[0.185543,-0.043267],[0.185543,-0.019969],[0.201657,-0.019969],[0.201657,-0.043267],[0.205801,-0.043267],[0.206262,-0.039939],[0.208564,-0.043267],[0.210405,-0.036611],[0.214088,-0.039939],[0.214549,-0.036611],[0.214549,-0.019969],[0.216851,-0.019969]]},{"kind":"skyline","points":[[0.178637,-0.419357],[0.189687,-0.419357]]},{"kind":"skyline","points":[[0.179098,-0.492578],[0.174033,-0.492578],[0.173573,-0.48925],[0.173573,-0.369434],[0.173112,-0.366105],[0.173573,-0.286228],[0.173112,-0.272915],[0.173573,-0.26293],[0.174494,-0.259602],[0.177716,-0.259602]]},{"kind":"skyline","points":[[0.179098,-0.406044],[0.179098,-0.276243],[0.179558,-0.276243],[0.179558,-0.269587],[0.178637,-0.269587],[0.178637,-0.276243],[0.179098,-0.276243]]},{"kind":"skyline","points":[[0.179558,-0.106503],[0.179558,-0.059908],[0.185543,-0.059908],[0.186004,-0.063236],[0.186004,-0.103175]]},{"kind":"skyline","points":[[0.179558,-0.043267],[0.179558,-0.019969],[0.18186,-0.019969],[0.18232,-0.023298],[0.18232,-0.043267]]},{"kind":"skyline","points":[[0.18186,-0.372762],[0.18186,-0.359449],[0.18232,-0.356121],[0.18186,-0.242961],[0.18232,-0.239633],[0.18232,-0.216335],[0.182781,-0.213007],[0.184622,-0.213007]]},{"kind":"skyline","points":[[0.184622,-0.535845],[0.185543,-0.535845],[0.185543,-0.529189],[0.184622,-0.529189],[0.184622,-0.535845],[0.177256,-0.532517],[0.176335,-0.52586],[0.176335,-0.505891],[0.178177,-0.505891],[0.178637,-0.509219],[0.179558,-0.505891],[0.186464,-0.505891],[0.186924,-0.512547],[0.19337,-0.512547],[0.19337,-0.509219],[0.195212,-0.509219]]},{"kind":"skyline","points":[[0.184622,-0.37609],[0.184622,-0.183053],[0.209024,-0.183053]]},{"kind":"skyline","points":[[0.185543,-0.532517],[0.191068,-0.532517],[0.192449,-0.529189],[0.192449,-0.512547]]},{"kind":"skyline","points":[[0.185543,-0.166412],[0.184162,-0.156427],[0.183702,-0.14977],[0.184162,-0.146442],[0.189687,-0.146442],[0.189687,-0.153099],[0.188306,-0.159755],[0.188306,-0.166412]]},{"kind":"skyline","points":[[0.186464,-0.336151],[0.200276,-0.336151]]},{"kind":"skyline","points":[[0.186464,-0.213007],[0.186464,-0.196366],[0.186924,-0.193037],[0.191989,-0.193037],[0.19291,-0.196366],[0.19291,-0.183053]]},{"kind":"skyline","points":[[0.186924,-0.296212],[0.186464,-0.292884],[0.186464,-0.279571],[0.186924,-0.276243],[0.19337,-0.276243]]},{"kind":"skyline","points":[[0.186924,-0.276243],[0.186464,-0.272915],[0.186464,-0.236304],[0.186924,-0.232976],[0.187385,-0.236304],[0.19291,-0.236304],[0.19337,-0.256274],[0.200276,-0.256274]]},{"kind":"skyline","points":[[0.188766,-0.103175],[0.188306,-0.099847],[0.188306,-0.063236],[0.190147,-0.059908],[0.192449,-0.059908],[0.19291,-0.063236],[0.19291,-0.079878],[0.188306,-0.079878]]},{"kind":"skyline","points":[[0.189227,-0.419357],[0.188766,-0.409372],[0.186924,-0.406044],[0.186464,-0.392731],[0.186464,-0.366105],[0.186924,-0.362777],[0.186464,-0.349464],[0.186464,-0.299541],[0.186924,-0.296212],[0.187385,-0.299541],[0.19291,-0.299541],[0.19337,-0.306197],[0.19337,-0.316182],[0.186464,-0.316182]]},{"kind":"skyline","points":[[0.189687,-0.48925],[0.189687,-0.419357],[0.191068,-0.419357],[0.191068,-0.48925]]},{"kind":"skyline","points":[[0.190608,-0.512547],[0.190608,-0.48925],[0.193831,-0.492578],[0.194291,-0.48925],[0.198435,-0.48925],[0.199355,-0.485922],[0.199355,-0.492578],[0.197514,-0.495906],[0.196593,-0.48925]]},{"kind":"skyline","points":[[0.19291,-0.439326],[0.19291,-0.455968],[0.193831,-0.455968],[0.194291,-0.445983],[0.192449,-0.435998],[0.19291,-0.422685],[0.191068,-0.422685]]},{"kind":"skyline","points":[[0.19291,-0.386075],[0.19291,-0.316182]]},{"kind":"skyline","points":[[0.19291,-0.236304],[0.19291,-0.213007],[0.186464,-0.213007],[0.186464,-0.229648],[0.186924,-0.232976]]},{"kind":"skyline","points":[[0.19337,-0.126473],[0.20442,-0.126473]]},{"kind":"skyline","points":[[0.195212,-0.399388],[0.199816,-0.399388],[0.200276,-0.396059],[0.200276,-0.379418],[0.186464,-0.379418]]},{"kind":"skyline","points":[[0.195212,-0.399388],[0.195212,-0.359449],[0.195672,-0.359449],[0.195212,-0.349464],[0.195212,-0.236304],[0.195672,-0.232976],[0.200276,-0.236304],[0.199816,-0.379418]]},{"kind":"skyline","points":[[0.195212,-0.399388],[0.186924,-0.396059]]},{"kind":"skyline","points":[[0.198435,-0.079878],[0.195672,-0.079878],[0.195212,-0.076549],[0.195672,-0.063236],[0.197974,-0.063236],[0.198435,-0.066565]]},{"kind":"skyline","points":[[0.200276,-0.236304],[0.200276,-0.216335],[0.199816,-0.213007],[0.195212,-0.213007],[0.195212,-0.229648],[0.195672,-0.232976]]},{"kind":"skyline","points":[[0.201657,-0.336151],[0.207643,-0.336151],[0.207643,-0.309525],[0.208103,-0.299541],[0.209024,-0.299541]]},{"kind":"skyline","points":[[0.202118,-0.399388],[0.201657,-0.396059],[0.201657,-0.359449],[0.202118,-0.356121],[0.208103,-0.356121],[0.208103,-0.346136]]},{"kind":"skyline","points":[[0.202118,-0.356121],[0.201657,-0.352792],[0.201657,-0.289556]]},{"kind":"skyline","points":[[0.202578,-0.632364],[0.202578,-0.605738],[0.202118,-0.60241],[0.202578,-0.589097],[0.213168,-0.589097]]},{"kind":"skyline","points":[[0.202578,-0.552486],[0.202578,-0.522532],[0.195672,-0.522532],[0.195212,-0.519204],[0.195672,-0.442655],[0.200737,-0.445983],[0.200737,-0.452639],[0.195672,-0.452639]]},{"kind":"skyline","points":[[0.203959,-0.079878],[0.206722,-0.079878],[0.206722,-0.063236],[0.208103,-0.059908],[0.209945,-0.063236],[0.211326,-0.059908],[0.211786,-0.069893]]},{"kind":"skyline","points":[[0.203959,-0.079878],[0.200276,-0.079878],[0.200276,-0.063236],[0.199816,-0.059908],[0.197974,-0.063236]]},{"kind":"skyline","points":[[0.203959,-0.043267],[0.203959,-0.023298],[0.214549,-0.019969]]},{"kind":"skyline","points":[[0.20442,-0.435998],[0.20442,-0.429342],[0.205801,-0.429342],[0.207643,-0.422685],[0.208564,-0.422685],[0.209024,-0.429342],[0.213168,-0.426013]]},{"kind":"skyline","points":[[0.205341,-0.605738],[0.205341,-0.552486],[0.205801,-0.555814],[0.215009,-0.555814]]},{"kind":"skyline","points":[[0.205341,-0.532517],[0.20442,-0.532517],[0.20442,-0.522532],[0.217772,-0.522532]]},{"kind":"skyline","points":[[0.205801,-0.632364],[0.205801,-0.605738],[0.215009,-0.605738]]},{"kind":"skyline","points":[[0.205801,-0.552486],[0.205341,-0.532517],[0.21639,-0.532517]]},{"kind":"skyline","points":[[0.206262,-0.509219],[0.206262,-0.485922],[0.206722,-0.482593],[0.207643,-0.482593],[0.208564,-0.492578],[0.210866,-0.492578],[0.210866,-0.495906],[0.21593,-0.492578]]},{"kind":"skyline","points":[[0.206722,-0.166412],[0.206262,-0.146442],[0.21593,-0.146442],[0.21639,-0.143114],[0.218232,-0.143114],[0.218692,-0.146442],[0.221455,-0.146442],[0.221455,-0.14977],[0.244475,-0.14977]]},{"kind":"skyline","points":[[0.207182,-0.682287],[0.21639,-0.682287]]},{"kind":"skyline","points":[[0.208103,-0.715569],[0.208103,-0.649005],[0.213168,-0.649005]]},{"kind":"skyline","points":[[0.208103,-0.715569],[0.205801,-0.715569],[0.205341,-0.712241],[0.205341,-0.688944],[0.205801,-0.685615],[0.205341,-0.662318],[0.205801,-0.662318]]},{"kind":"skyline","points":[[0.208564,-0.649005],[0.208103,-0.572456],[0.213168,-0.572456]]},{"kind":"skyline","points":[[0.208564,-0.572456],[0.208103,-0.542501],[0.21639,-0.54583]]},{"kind":"skyline","points":[[0.209024,-0.399388],[0.209024,-0.183053],[0.212707,-0.183053],[0.212247,-0.316182],[0.212707,-0.316182],[0.212707,-0.326167],[0.213628,-0.326167],[0.213628,-0.259602],[0.212707,-0.256274]]},{"kind":"skyline","points":[[0.209024,-0.213007],[0.202118,-0.213007],[0.201657,-0.209678],[0.201657,-0.196366],[0.208103,-0.196366],[0.209024,-0.193037]]},{"kind":"skyline","points":[[0.209945,-0.079878],[0.214549,-0.079878],[0.214549,-0.063236],[0.213168,-0.059908],[0.211786,-0.063236]]},{"kind":"skyline","points":[[0.210405,-0.492578],[0.210405,-0.449311],[0.21593,-0.449311]]},{"kind":"skyline","points":[[0.210405,-0.472609],[0.202578,-0.472609],[0.202118,-0.439326],[0.202578,-0.435998],[0.20442,-0.435998],[0.20442,-0.439326],[0.212707,-0.439326],[0.213168,-0.435998],[0.213168,-0.389403],[0.213628,-0.389403],[0.213628,-0.379418],[0.212707,-0.37609],[0.212247,-0.379418],[0.212247,-0.396059],[0.213168,-0.402716]]},{"kind":"skyline","points":[[0.210405,-0.412701],[0.210405,-0.399388],[0.202118,-0.399388],[0.202118,-0.406044],[0.205801,-0.406044]]},{"kind":"skyline","points":[[0.211786,-0.758836],[0.202578,-0.758836],[0.202118,-0.755508],[0.202118,-0.725554],[0.202578,-0.722226],[0.202118,-0.635692],[0.202578,-0.632364],[0.205801,-0.632364],[0.205801,-0.662318],[0.217772,-0.662318],[0.217772,-0.712241],[0.218232,-0.715569],[0.221455,-0.715569],[0.221455,-0.316182],[0.224217,-0.316182],[0.225138,-0.322838],[0.226059,-0.322838],[0.226059,-0.512547],[0.222836,-0.512547],[0.222836,-0.482593],[0.223297,-0.485922],[0.226059,-0.485922]]},{"kind":"skyline","points":[[0.211786,-0.392731],[0.210866,-0.389403],[0.210866,-0.183053]]},{"kind":"skyline","points":[[0.213168,-0.725554],[0.213168,-0.572456],[0.221455,-0.572456]]},{"kind":"skyline","points":[[0.213628,-0.762165],[0.213628,-0.765493],[0.226059,-0.762165],[0.226059,-0.519204],[0.222836,-0.522532],[0.222836,-0.552486],[0.226059,-0.552486]]},{"kind":"skyline","points":[[0.213628,-0.762165],[0.211786,-0.762165],[0.211786,-0.725554],[0.226059,-0.725554]]},{"kind":"skyline","points":[[0.213628,-0.386075],[0.214549,-0.386075],[0.215009,-0.183053],[0.22744,-0.183053],[0.227901,-0.189709],[0.227901,-0.299541]]},{"kind":"skyline","points":[[0.215009,-0.712241],[0.215009,-0.555814],[0.21547,-0.552486],[0.221455,-0.552486]]},{"kind":"skyline","points":[[0.21639,-0.535845],[0.226059,-0.535845]]},{"kind":"skyline","points":[[0.216851,-0.762165],[0.21639,-0.758836],[0.21639,-0.505891],[0.21593,-0.502563],[0.21639,-0.306197],[0.216851,-0.299541],[0.227901,-0.299541],[0.227901,-0.429342],[0.229282,-0.43267],[0.229282,-0.462624],[0.236188,-0.462624],[0.237109,-0.465952]]},{"kind":"skyline","points":[[0.216851,-0.099847],[0.216851,-0.019969],[0.219153,-0.019969],[0.220074,-0.026626],[0.222376,-0.019969],[0.235727,-0.019969],[0.236188,-0.023298],[0.23895,-0.019969],[0.239871,-0.026626],[0.242634,-0.029954],[0.242634,-0.023298],[0.241252,-0.023298],[0.241252,-0.026626]]},{"kind":"skyline","points":[[0.217311,-0.143114],[0.217311,-0.129801],[0.216851,-0.129801],[0.217311,-0.123145],[0.30709,-0.123145],[0.308011,-0.109832],[0.308011,-0.09319],[0.340239,-0.09319]]},{"kind":"skyline","points":[[0.217772,-0.662318],[0.217772,-0.619051],[0.218232,-0.615723],[0.221455,-0.615723]]},{"kind":"skyline","points":[[0.217772,-0.649005],[0.224217,-0.649005],[0.226059,-0.645677]]},{"kind":"skyline","points":[[0.218232,-0.60241],[0.217772,-0.60241],[0.217772,-0.522532],[0.219613,-0.522532],[0.220074,-0.519204],[0.223297,-0.519204],[0.223297,-0.522532]]},{"kind":"skyline","points":[[0.220074,-0.076549],[0.223757,-0.076549],[0.224217,-0.073221],[0.223757,-0.019969]]},{"kind":"skyline","points":[[0.222836,-0.299541],[0.222836,-0.183053]]},{"kind":"skyline","points":[[0.223297,-0.678959],[0.222836,-0.589097],[0.226059,-0.589097]]},{"kind":"skyline","points":[[0.223297,-0.482593],[0.223297,-0.459296],[0.222836,-0.455968],[0.222836,-0.316182]]},{"kind":"skyline","points":[[0.226059,-0.299541],[0.226059,-0.183053]]},{"kind":"skyline","points":[[0.231123,-0.066565],[0.230663,-0.076549],[0.227901,-0.076549],[0.22698,-0.069893],[0.22698,-0.059908],[0.22744,-0.05658],[0.273481,-0.05658],[0.273941,-0.053252],[0.278545,-0.05658],[0.280387,-0.053252]]},{"kind":"skyline","points":[[0.232505,-0.452639],[0.232505,-0.236304],[0.234346,-0.232976]]},{"kind":"skyline","points":[[0.234346,-0.485922],[0.234807,-0.499235],[0.238029,-0.499235],[0.23849,-0.495906],[0.23849,-0.479265],[0.242173,-0.479265],[0.242173,-0.452639],[0.244015,-0.452639],[0.244475,-0.419357],[0.24954,-0.419357],[0.25,-0.416029],[0.250921,-0.419357],[0.254144,-0.419357],[0.254144,-0.435998],[0.253683,-0.439326],[0.244936,-0.439326],[0.244475,-0.435998]]},{"kind":"skyline","points":[[0.235267,-0.276243],[0.235727,-0.183053],[0.237569,-0.183053]]},{"kind":"skyline","points":[[0.235727,-0.462624],[0.235727,-0.422685],[0.236188,-0.422685],[0.236188,-0.402716],[0.235727,-0.399388],[0.235727,-0.276243],[0.234346,-0.276243]]},{"kind":"skyline","points":[[0.235727,-0.396059],[0.246777,-0.396059]]},{"kind":"skyline","points":[[0.239411,-0.452639],[0.23895,-0.409372],[0.241713,-0.406044],[0.241713,-0.439326],[0.242634,-0.439326],[0.242634,-0.409372],[0.243554,-0.409372]]},{"kind":"skyline","points":[[0.241713,-0.396059],[0.241713,-0.332823],[0.241252,-0.329495],[0.241713,-0.31951],[0.241252,-0.309525],[0.241713,-0.306197],[0.241713,-0.279571],[0.241252,-0.276243],[0.241252,-0.252945],[0.241713,-0.249617],[0.241252,-0.236304],[0.241713,-0.229648],[0.241252,-0.193037],[0.241713,-0.189709],[0.241713,-0.173068],[0.243094,-0.173068],[0.243094,-0.213007],[0.243554,-0.216335],[0.243094,-0.229648],[0.243554,-0.232976],[0.243554,-0.396059]]},{"kind":"skyline","points":[[0.242634,-0.026626],[0.244015,-0.023298],[0.247698,-0.026626],[0.248158,-0.023298],[0.252302,-0.019969]]},{"kind":"skyline","points":[[0.243094,-0.173068],[0.243094,-0.166412],[0.244475,-0.14977],[0.245856,-0.146442],[0.269797,-0.146442],[0.269797,-0.143114],[0.271639,-0.143114],[0.272099,-0.139786],[0.27302,-0.143114],[0.285912,-0.143114]]},{"kind":"skyline","points":[[0.246317,-0.419357],[0.246777,-0.396059],[0.247698,-0.396059],[0.247698,-0.189709],[0.248158,-0.176396]]},{"kind":"skyline","points":[[0.25046,-0.416029],[0.25046,-0.392731],[0.250921,-0.389403],[0.250921,-0.193037],[0.25046,-0.193037],[0.25046,-0.159755],[0.251381,-0.156427],[0.253683,-0.159755],[0.254604,-0.166412],[0.254144,-0.176396],[0.254144,-0.296212],[0.254604,-0.299541],[0.254604,-0.312854]]},{"kind":"skyline","points":[[0.252762,-0.05658],[0.252302,-0.019969],[0.260129,-0.019969],[0.260589,-0.023298],[0.280387,-0.019969]]},{"kind":"skyline","points":[[0.254144,-0.419357],[0.254144,-0.312854],[0.256906,-0.316182]]},{"kind":"skyline","points":[[0.256906,-0.096519],[0.257366,-0.099847],[0.260129,-0.099847],[0.260589,-0.096519],[0.275322,-0.096519]]},{"kind":"skyline","points":[[0.258748,-0.359449],[0.258748,-0.346136],[0.258287,-0.342808],[0.258748,-0.339479],[0.258748,-0.326167],[0.258287,-0.322838],[0.258287,-0.222991],[0.258748,-0.209678]]},{"kind":"skyline","points":[[0.259208,-0.702257],[0.259208,-0.392731]]},{"kind":"skyline","points":[[0.260129,-0.712241],[0.258287,-0.712241],[0.258287,-0.359449],[0.259208,-0.359449],[0.259208,-0.366105],[0.258287,-0.369434]]},{"kind":"skyline","points":[[0.260589,-0.086534],[0.260589,-0.073221],[0.26105,-0.069893],[0.262431,-0.073221],[0.264273,-0.069893],[0.264733,-0.073221],[0.264733,-0.086534]]},{"kind":"skyline","points":[[0.26105,-0.735539],[0.256906,-0.725554],[0.256906,-0.156427],[0.260129,-0.156427],[0.260589,-0.159755],[0.260129,-0.166412],[0.260129,-0.712241],[0.26105,-0.712241]]},{"kind":"skyline","points":[[0.262891,-0.735539],[0.262891,-0.718898],[0.263352,-0.715569],[0.263812,-0.718898],[0.279926,-0.718898],[0.280387,-0.715569],[0.280387,-0.565799],[0.283149,-0.569127],[0.283149,-0.735539]]},{"kind":"skyline","points":[[0.262891,-0.675631],[0.271639,-0.675631]]},{"kind":"skyline","points":[[0.262891,-0.585768],[0.283149,-0.585768]]},{"kind":"skyline","points":[[0.262891,-0.522532],[0.283149,-0.522532]]},{"kind":"skyline","points":[[0.262891,-0.479265],[0.272099,-0.479265]]},{"kind":"skyline","points":[[0.262891,-0.389403],[0.272099,-0.389403]]},{"kind":"skyline","points":[[0.262891,-0.369434],[0.283149,-0.369434]]},{"kind":"skyline","points":[[0.262891,-0.302869],[0.262891,-0.163083]]},{"kind":"skyline","points":[[0.263352,-0.715569],[0.262891,-0.712241],[0.262891,-0.629035],[0.263352,-0.625707],[0.283149,-0.625707]]},{"kind":"skyline","points":[[0.263352,-0.625707],[0.262891,-0.622379],[0.262891,-0.569127],[0.266114,-0.569127]]},{"kind":"skyline","points":[[0.263352,-0.569127],[0.262891,-0.555814],[0.262891,-0.459296],[0.263352,-0.455968],[0.274862,-0.455968]]},{"kind":"skyline","points":[[0.264273,-0.193037],[0.266114,-0.193037],[0.266575,-0.196366],[0.269337,-0.196366],[0.269797,-0.193037],[0.288214,-0.193037],[0.289595,-0.189709],[0.290976,-0.179724]]},{"kind":"skyline","points":[[0.266114,-0.718898],[0.266114,-0.322838],[0.265193,-0.322838],[0.265193,-0.329495],[0.268877,-0.329495],[0.269337,-0.326167],[0.271179,-0.329495],[0.283149,-0.329495],[0.283149,-0.569127]]},{"kind":"skyline","points":[[0.266114,-0.645677],[0.283149,-0.645677]]},{"kind":"skyline","points":[[0.267495,-0.765493],[0.267495,-0.735539],[0.283149,-0.735539],[0.28407,-0.738867],[0.285451,-0.732211],[0.287293,-0.732211]]},{"kind":"skyline","points":[[0.267495,-0.765493],[0.261971,-0.765493],[0.26105,-0.758836],[0.26105,-0.163083],[0.264273,-0.163083],[0.264273,-0.196366],[0.265654,-0.209678],[0.265654,-0.302869],[0.262891,-0.302869],[0.262891,-0.406044],[0.265193,-0.406044],[0.265654,-0.409372],[0.280387,-0.409372],[0.280387,-0.559143],[0.282228,-0.559143]]},{"kind":"skyline","points":[[0.267495,-0.266258],[0.267495,-0.216335],[0.265654,-0.216335]]},{"kind":"skyline","points":[[0.267495,-0.096519],[0.267495,-0.069893],[0.273941,-0.069893],[0.274401,-0.073221],[0.274401,-0.096519]]},{"kind":"skyline","points":[[0.268877,-0.718898],[0.268877,-0.698928],[0.269337,-0.6956],[0.271179,-0.698928],[0.274862,-0.6956],[0.274401,-0.718898]]},{"kind":"skyline","points":[[0.268877,-0.542501],[0.269337,-0.532517],[0.269337,-0.499235],[0.272099,-0.499235]]},{"kind":"skyline","points":[[0.268877,-0.499235],[0.268877,-0.435998],[0.269337,-0.429342],[0.280387,-0.429342]]},{"kind":"skyline","points":[[0.268877,-0.429342],[0.268877,-0.349464],[0.283149,-0.349464]]},{"kind":"skyline","points":[[0.269337,-0.788791],[0.269337,-0.765493],[0.275322,-0.765493]]},{"kind":"skyline","points":[[0.269337,-0.6956],[0.268877,-0.682287],[0.268877,-0.65899],[0.269337,-0.65899],[0.268877,-0.649005],[0.268877,-0.565799],[0.280387,-0.565799]]},{"kind":"skyline","points":[[0.269337,-0.565799],[0.269337,-0.542501],[0.283149,-0.542501]]},{"kind":"skyline","points":[[0.271639,-0.718898],[0.271639,-0.675631],[0.283149,-0.675631]]},{"kind":"skyline","points":[[0.271639,-0.499235],[0.272099,-0.479265],[0.283149,-0.479265]]},{"kind":"skyline","points":[[0.272099,-0.625707],[0.272099,-0.572456],[0.271639,-0.565799]]},{"kind":"skyline","points":[[0.272099,-0.565799],[0.272099,-0.499235],[0.283149,-0.499235]]},{"kind":"skyline","points":[[0.272099,-0.409372],[0.272099,-0.389403],[0.283149,-0.389403]]},{"kind":"skyline","points":[[0.272099,-0.349464],[0.272099,-0.302869],[0.274862,-0.302869]]},{"kind":"skyline","points":[[0.27302,-0.80876],[0.27302,-0.788791],[0.275322,-0.788791],[0.275322,-0.765493],[0.283149,-0.762165],[0.28361,-0.748852],[0.286832,-0.75218],[0.287293,-0.728882],[0.288214,-0.725554],[0.288214,-0.635692],[0.287293,-0.635692],[0.287293,-0.645677],[0.286372,-0.649005],[0.285451,-0.645677],[0.285451,-0.629035],[0.286832,-0.619051],[0.288214,-0.619051],[0.288214,-0.622379],[0.290055,-0.625707],[0.302026,-0.625707],[0.302026,-0.539173],[0.303867,-0.535845],[0.305249,-0.539173],[0.305249,-0.615723],[0.304328,-0.625707],[0.303867,-0.622379],[0.302026,-0.622379]]},{"kind":"skyline","points":[[0.274401,-0.6956],[0.274862,-0.685615],[0.274862,-0.449311],[0.274401,-0.445983],[0.274862,-0.43267],[0.274862,-0.302869],[0.275783,-0.302869],[0.275783,-0.312854],[0.277164,-0.312854]]},{"kind":"skyline","points":[[0.274401,-0.302869],[0.274862,-0.2829],[0.276243,-0.279571],[0.275783,-0.266258],[0.277624,-0.26293],[0.277624,-0.276243]]},{"kind":"skyline","points":[[0.274862,-0.698928],[0.276243,-0.6956],[0.281768,-0.6956],[0.283149,-0.698928]]},{"kind":"skyline","points":[[0.275322,-0.123145],[0.275322,-0.096519],[0.308011,-0.09319]]},{"kind":"skyline","points":[[0.277624,-0.718898],[0.277624,-0.31951],[0.277164,-0.31951],[0.277164,-0.312854],[0.278545,-0.299541],[0.283149,-0.299541],[0.283149,-0.329495]]},{"kind":"skyline","points":[[0.277624,-0.609066],[0.276243,-0.605738],[0.262891,-0.605738]]},{"kind":"skyline","points":[[0.277624,-0.26293],[0.277624,-0.259602],[0.280847,-0.249617],[0.285451,-0.242961]]},{"kind":"skyline","points":[[0.280387,-0.409372],[0.280387,-0.299541]]},{"kind":"skyline","points":[[0.280387,-0.096519],[0.280387,-0.019969],[0.294659,-0.019969],[0.29512,-0.023298],[0.296961,-0.019969],[0.343923,-0.019969],[0.344383,-0.023298],[0.344383,-0.053252],[0.443831,-0.053252],[0.445212,-0.049923],[0.445672,-0.053252],[0.445672,-0.089862]]},{"kind":"skyline","points":[[0.280387,-0.05658],[0.284991,-0.05658],[0.285451,-0.053252],[0.288674,-0.053252],[0.289134,-0.05658],[0.290976,-0.053252],[0.296501,-0.053252],[0.296961,-0.05658],[0.298803,-0.05658],[0.299263,-0.053252],[0.311694,-0.053252],[0.312155,-0.05658],[0.313996,-0.05658],[0.314457,-0.053252],[0.314457,-0.019969]]},{"kind":"skyline","points":[[0.285451,-0.732211],[0.284991,-0.728882],[0.284991,-0.715569],[0.285912,-0.705585],[0.287293,-0.708913],[0.287293,-0.702257],[0.285912,-0.702257],[0.285912,-0.705585]]},{"kind":"skyline","points":[[0.285451,-0.465952],[0.285451,-0.356121],[0.284991,-0.352792],[0.284991,-0.252945],[0.285451,-0.239633],[0.286832,-0.239633],[0.293738,-0.222991],[0.29558,-0.222991]]},{"kind":"skyline","points":[[0.285451,-0.193037],[0.285451,-0.156427],[0.286372,-0.14977],[0.285912,-0.139786],[0.290516,-0.139786]]},{"kind":"skyline","points":[[0.286372,-0.615723],[0.286372,-0.54583],[0.287293,-0.542501],[0.294659,-0.542501],[0.294659,-0.54583],[0.296041,-0.549158],[0.302026,-0.549158]]},{"kind":"skyline","points":[[0.286372,-0.615723],[0.284991,-0.612394],[0.284991,-0.499235],[0.285912,-0.492578],[0.286372,-0.492578],[0.286372,-0.535845],[0.287293,-0.542501]]},{"kind":"skyline","points":[[0.287293,-0.442655],[0.287293,-0.356121],[0.285451,-0.356121]]},{"kind":"skyline","points":[[0.287753,-0.635692],[0.287293,-0.60241],[0.289595,-0.60241],[0.289595,-0.605738],[0.300184,-0.605738],[0.300645,-0.60241],[0.305249,-0.599081]]},{"kind":"skyline","points":[[0.287753,-0.569127],[0.287293,-0.569127],[0.287293,-0.559143],[0.288214,-0.555814],[0.300645,-0.555814],[0.300645,-0.549158]]},{"kind":"skyline","points":[[0.288214,-0.585768],[0.287753,-0.585768],[0.287753,-0.569127],[0.302026,-0.569127]]},{"kind":"skyline","points":[[0.288214,-0.555814],[0.288214,-0.529189],[0.293278,-0.529189]]},{"kind":"skyline","points":[[0.288214,-0.529189],[0.287293,-0.52586],[0.287293,-0.505891],[0.288674,-0.505891],[0.288674,-0.529189]]},{"kind":"skyline","points":[[0.288214,-0.485922],[0.288214,-0.322838],[0.288674,-0.31951],[0.288214,-0.296212],[0.289134,-0.289556],[0.290516,-0.289556],[0.290516,-0.336151],[0.290976,-0.339479],[0.290516,-0.392731],[0.290976,-0.396059],[0.293278,-0.396059],[0.293278,-0.399388],[0.302947,-0.396059],[0.302947,-0.452639],[0.303407,-0.455968],[0.307551,-0.455968],[0.308011,-0.459296],[0.309853,-0.459296],[0.310313,-0.455968],[0.312155,-0.455968],[0.312615,-0.459296],[0.319521,-0.455968]]},{"kind":"skyline","points":[[0.288674,-0.60241],[0.288674,-0.595753],[0.290055,-0.592425],[0.302026,-0.592425]]},{"kind":"skyline","points":[[0.288674,-0.595753],[0.288214,-0.595753],[0.288214,-0.585768],[0.289595,-0.58244],[0.305249,-0.58244]]},{"kind":"skyline","points":[[0.290516,-0.43267],[0.302947,-0.43267]]},{"kind":"skyline","points":[[0.290516,-0.322838],[0.29512,-0.322838],[0.29558,-0.31951],[0.297422,-0.31951],[0.297882,-0.322838],[0.301105,-0.322838],[0.301565,-0.31951],[0.302947,-0.322838],[0.31768,-0.322838]]},{"kind":"skyline","points":[[0.290976,-0.339479],[0.302947,-0.339479],[0.302947,-0.336151],[0.304788,-0.339479],[0.316298,-0.336151],[0.31768,-0.339479]]},{"kind":"skyline","points":[[0.291436,-0.459296],[0.302947,-0.459296],[0.303407,-0.455968]]},{"kind":"skyline","points":[[0.291436,-0.442655],[0.290516,-0.435998],[0.290516,-0.419357],[0.290976,-0.416029],[0.291436,-0.419357],[0.302947,-0.416029]]},{"kind":"skyline","points":[[0.292357,-0.396059],[0.292357,-0.386075],[0.305249,-0.386075]]},{"kind":"skyline","points":[[0.29558,-0.479265],[0.292357,-0.479265],[0.291436,-0.472609],[0.291436,-0.442655],[0.302947,-0.445983]]},{"kind":"skyline","points":[[0.296041,-0.309525],[0.296501,-0.252945],[0.296961,-0.249617],[0.297882,-0.249617],[0.297882,-0.276243]]},{"kind":"skyline","points":[[0.296961,-0.31951],[0.296961,-0.309525],[0.298343,-0.299541],[0.300184,-0.302869],[0.30709,-0.302869],[0.308011,-0.309525],[0.31814,-0.309525],[0.31814,-0.312854]]},{"kind":"skyline","points":[[0.299263,-0.299541],[0.299263,-0.292884],[0.300645,-0.286228],[0.301105,-0.289556],[0.30663,-0.289556]]},{"kind":"skyline","points":[[0.299724,-0.539173],[0.299724,-0.479265],[0.304788,-0.479265],[0.305249,-0.475937],[0.323665,-0.475937],[0.323204,-0.48925],[0.328729,-0.492578]]},{"kind":"skyline","points":[[0.299724,-0.539173],[0.296501,-0.539173],[0.29558,-0.532517],[0.29558,-0.479265],[0.299724,-0.479265]]},{"kind":"skyline","points":[[0.301105,-0.286228],[0.301105,-0.279571],[0.302486,-0.272915],[0.304788,-0.276243],[0.304328,-0.26293],[0.305709,-0.259602],[0.305709,-0.272915],[0.304788,-0.272915]]},{"kind":"skyline","points":[[0.301565,-0.406044],[0.301565,-0.409372],[0.293738,-0.409372],[0.293738,-0.399388]]},{"kind":"skyline","points":[[0.302947,-0.396059],[0.302947,-0.37609],[0.321823,-0.37609]]},{"kind":"skyline","points":[[0.302947,-0.37609],[0.291897,-0.37609],[0.291897,-0.366105],[0.290976,-0.366105]]},{"kind":"skyline","points":[[0.302947,-0.362777],[0.302947,-0.352792],[0.304788,-0.356121],[0.305249,-0.352792],[0.321823,-0.352792]]},{"kind":"skyline","points":[[0.302947,-0.356121],[0.301105,-0.356121],[0.300645,-0.352792],[0.299263,-0.356121],[0.292818,-0.356121],[0.290976,-0.352792]]},{"kind":"skyline","points":[[0.305249,-0.539173],[0.305249,-0.485922],[0.304788,-0.479265]]},{"kind":"skyline","points":[[0.305249,-0.532517],[0.30709,-0.532517],[0.30709,-0.512547],[0.308011,-0.505891],[0.310773,-0.502563]]},{"kind":"skyline","points":[[0.305249,-0.43267],[0.3186,-0.43267],[0.319061,-0.429342],[0.321363,-0.429342]]},{"kind":"skyline","points":[[0.305249,-0.419357],[0.305249,-0.386075],[0.308471,-0.386075],[0.308471,-0.389403],[0.309392,-0.389403],[0.309392,-0.382746],[0.308471,-0.382746],[0.308471,-0.386075]]},{"kind":"skyline","points":[[0.306169,-0.019969],[0.306169,-0.039939],[0.30663,-0.043267],[0.310773,-0.039939],[0.310773,-0.019969]]},{"kind":"skyline","points":[[0.30663,-0.302869],[0.30709,-0.249617],[0.308011,-0.242961],[0.311234,-0.232976],[0.311694,-0.222991],[0.310313,-0.219663],[0.305709,-0.219663],[0.305709,-0.222991],[0.302026,-0.229648],[0.298343,-0.242961],[0.297882,-0.249617]]},{"kind":"skyline","points":[[0.308011,-0.502563],[0.30709,-0.499235],[0.30709,-0.48925],[0.313996,-0.48925]]},{"kind":"skyline","points":[[0.308011,-0.306197],[0.308932,-0.289556],[0.309853,-0.286228],[0.311234,-0.289556],[0.31768,-0.286228]]},{"kind":"skyline","points":[[0.310773,-0.286228],[0.310773,-0.279571],[0.313076,-0.269587],[0.313536,-0.272915],[0.31814,-0.269587]]},{"kind":"skyline","points":[[0.310773,-0.133129],[0.310773,-0.123145],[0.328269,-0.123145]]},{"kind":"skyline","points":[[0.311694,-0.386075],[0.314457,-0.386075],[0.314457,-0.389403],[0.321823,-0.386075]]},{"kind":"skyline","points":[[0.312155,-0.409372],[0.321823,-0.409372],[0.321823,-0.256274],[0.320442,-0.246289],[0.31814,-0.242961],[0.31814,-0.269587],[0.3186,-0.272915],[0.321823,-0.269587]]},{"kind":"skyline","points":[[0.312155,-0.409372],[0.312155,-0.399388],[0.321823,-0.399388]]},{"kind":"skyline","points":[[0.312155,-0.409372],[0.308932,-0.409372],[0.308471,-0.402716],[0.308471,-0.399388],[0.309853,-0.396059],[0.311694,-0.396059],[0.312155,-0.399388]]},{"kind":"skyline","points":[[0.313996,-0.565799],[0.322284,-0.565799]]},{"kind":"skyline","points":[[0.313996,-0.549158],[0.336096,-0.549158],[0.337937,-0.54583]]},{"kind":"skyline","points":[[0.313996,-0.532517],[0.324586,-0.532517],[0.325046,-0.529189],[0.325967,-0.532517],[0.337937,-0.532517]]},{"kind":"skyline","points":[[0.314457,-0.053252],[0.314917,-0.05658],[0.31768,-0.05658],[0.31814,-0.053252],[0.319061,-0.05658],[0.320902,-0.05658],[0.321363,-0.053252],[0.344383,-0.053252]]},{"kind":"skyline","points":[[0.31768,-0.386075],[0.31768,-0.31951],[0.319982,-0.31951],[0.319982,-0.316182],[0.31814,-0.312854],[0.31814,-0.31951]]},{"kind":"skyline","points":[[0.31768,-0.309525],[0.31768,-0.256274],[0.317219,-0.249617],[0.31814,-0.249617]]},{"kind":"skyline","points":[[0.31768,-0.302869],[0.308932,-0.302869],[0.308471,-0.299541]]},{"kind":"skyline","points":[[0.321363,-0.475937],[0.321823,-0.465952],[0.321363,-0.455968],[0.321363,-0.419357],[0.304788,-0.419357],[0.305249,-0.442655],[0.321363,-0.442655]]},{"kind":"skyline","points":[[0.322284,-0.58244],[0.322284,-0.565799],[0.328729,-0.565799]]},{"kind":"skyline","points":[[0.323204,-0.475937],[0.323204,-0.455968],[0.325046,-0.455968],[0.325506,-0.459296],[0.337937,-0.459296]]},{"kind":"skyline","points":[[0.323665,-0.455968],[0.323665,-0.402716],[0.323204,-0.399388],[0.323204,-0.386075],[0.325506,-0.379418],[0.327808,-0.382746],[0.327808,-0.386075],[0.32919,-0.386075],[0.32919,-0.382746],[0.331031,-0.382746],[0.331031,-0.386075],[0.337937,-0.382746],[0.337937,-0.406044],[0.338398,-0.409372],[0.337017,-0.416029],[0.335635,-0.416029],[0.335635,-0.412701],[0.333794,-0.412701],[0.333333,-0.416029],[0.332873,-0.412701],[0.332413,-0.386075]]},{"kind":"skyline","points":[[0.323665,-0.43267],[0.327348,-0.43267],[0.327808,-0.429342],[0.331031,-0.43267],[0.332413,-0.429342]]},{"kind":"skyline","points":[[0.323665,-0.382746],[0.323665,-0.272915],[0.324125,-0.272915],[0.324125,-0.266258],[0.323204,-0.266258],[0.323204,-0.272915],[0.323665,-0.272915]]},{"kind":"skyline","points":[[0.323665,-0.369434],[0.331952,-0.369434]]},{"kind":"skyline","points":[[0.326427,-0.259602],[0.322744,-0.222991],[0.322284,-0.222991],[0.3186,-0.179724],[0.315838,-0.159755],[0.314917,-0.159755],[0.314917,-0.156427],[0.299263,-0.159755],[0.290976,-0.179724],[0.290516,-0.176396],[0.290516,-0.139786],[0.296961,-0.139786],[0.296961,-0.14977],[0.293738,-0.156427]]},{"kind":"skyline","points":[[0.326888,-0.369434],[0.326427,-0.296212]]},{"kind":"skyline","points":[[0.328729,-0.585768],[0.337937,-0.58244],[0.337937,-0.445983],[0.340239,-0.445983],[0.339779,-0.452639],[0.339779,-0.479265],[0.339319,-0.482593],[0.335175,-0.482593],[0.334715,-0.485922],[0.32919,-0.482593],[0.328729,-0.499235],[0.327348,-0.505891],[0.327348,-0.515876],[0.337937,-0.515876]]},{"kind":"skyline","points":[[0.328729,-0.585768],[0.328729,-0.565799],[0.337937,-0.565799]]},{"kind":"skyline","points":[[0.328729,-0.585768],[0.326888,-0.58244],[0.314917,-0.585768],[0.313996,-0.579112],[0.313996,-0.48925],[0.320902,-0.48925],[0.321363,-0.515876],[0.313996,-0.515876]]},{"kind":"skyline","points":[[0.32919,-0.369434],[0.32919,-0.299541],[0.326427,-0.279571],[0.325046,-0.2829],[0.325506,-0.276243],[0.325967,-0.279571]]},{"kind":"skyline","points":[[0.32965,-0.143114],[0.328269,-0.139786],[0.328269,-0.09319]]},{"kind":"skyline","points":[[0.33011,-0.2829],[0.32965,-0.252945],[0.328729,-0.242961],[0.328269,-0.209678],[0.327808,-0.20635],[0.328269,-0.163083],[0.32965,-0.143114],[0.331952,-0.143114],[0.331952,-0.139786],[0.333794,-0.139786],[0.334254,-0.136457]]},{"kind":"skyline","points":[[0.330571,-0.339479],[0.331031,-0.309525],[0.332413,-0.316182],[0.332413,-0.332823]]},{"kind":"skyline","points":[[0.331031,-0.459296],[0.331031,-0.445983],[0.331952,-0.442655],[0.337937,-0.445983]]},{"kind":"skyline","points":[[0.331492,-0.309525],[0.331492,-0.246289],[0.331031,-0.242961]]},{"kind":"skyline","points":[[0.332413,-0.565799],[0.332413,-0.505891],[0.331952,-0.499235],[0.337937,-0.499235]]},{"kind":"skyline","points":[[0.334715,-0.382746],[0.334715,-0.26293],[0.334254,-0.259602],[0.332873,-0.26293],[0.332873,-0.279571],[0.333333,-0.2829],[0.333333,-0.369434],[0.332873,-0.372762],[0.331952,-0.369434],[0.331952,-0.352792]]},{"kind":"skyline","points":[[0.335635,-0.123145],[0.350368,-0.123145],[0.350368,-0.09319]]},{"kind":"skyline","points":[[0.337477,-0.249617],[0.336556,-0.222991],[0.336096,-0.222991],[0.335635,-0.213007],[0.335635,-0.193037],[0.338398,-0.153099],[0.338858,-0.153099],[0.339319,-0.143114],[0.340239,-0.143114]]},{"kind":"skyline","points":[[0.337937,-0.382746],[0.337937,-0.292884],[0.338398,-0.289556],[0.339319,-0.292884],[0.339779,-0.302869]]},{"kind":"skyline","points":[[0.339319,-0.409372],[0.339319,-0.316182],[0.3407,-0.316182],[0.34116,-0.306197],[0.339779,-0.302869],[0.339779,-0.316182]]},{"kind":"skyline","points":[[0.3407,-0.409372],[0.3407,-0.316182]]},{"kind":"skyline","points":[[0.34116,-0.309525],[0.342541,-0.309525],[0.342541,-0.256274],[0.343002,-0.252945],[0.345304,-0.26293],[0.344843,-0.269587],[0.343923,-0.269587]]},{"kind":"skyline","points":[[0.341621,-0.276243],[0.3407,-0.266258],[0.3407,-0.246289],[0.340239,-0.242961],[0.340239,-0.229648],[0.339779,-0.229648],[0.340239,-0.09319],[0.419429,-0.089862]]},{"kind":"skyline","points":[[0.343923,-0.399388],[0.350829,-0.402716],[0.350829,-0.399388],[0.367864,-0.399388],[0.369705,-0.396059]]},{"kind":"skyline","points":[[0.345764,-0.342808],[0.356354,-0.342808],[0.356814,-0.346136],[0.358656,-0.342808],[0.379374,-0.342808]]},{"kind":"skyline","points":[[0.347606,-0.485922],[0.387201,-0.482593]]},{"kind":"skyline","points":[[0.347606,-0.416029],[0.348066,-0.419357],[0.357274,-0.419357],[0.357735,-0.416029],[0.367864,-0.416029],[0.369705,-0.412701]]},{"kind":"skyline","points":[[0.348066,-0.246289],[0.346225,-0.213007],[0.346685,-0.189709]]},{"kind":"skyline","points":[[0.348066,-0.053252],[0.348066,-0.019969],[0.365562,-0.019969],[0.366022,-0.023298],[0.369705,-0.023298],[0.370166,-0.019969],[0.372007,-0.023298],[0.374309,-0.023298],[0.37477,-0.019969],[0.476519,-0.019969],[0.47698,-0.023298],[0.478361,-0.019969],[0.482505,-0.019969],[0.482965,-0.023298],[0.501842,-0.019969]]},{"kind":"skyline","points":[[0.348527,-0.519204],[0.343923,-0.519204],[0.342541,-0.512547],[0.342541,-0.386075],[0.354052,-0.386075],[0.354512,-0.382746],[0.36418,-0.382746],[0.364641,-0.379418],[0.369705,-0.379418],[0.369705,-0.386075],[0.371087,-0.386075]]},{"kind":"skyline","points":[[0.350829,-0.502563],[0.371547,-0.499235]]},{"kind":"skyline","points":[[0.350829,-0.502563],[0.350829,-0.429342]]},{"kind":"skyline","points":[[0.350829,-0.502563],[0.344383,-0.502563],[0.342541,-0.499235]]},{"kind":"skyline","points":[[0.350829,-0.386075],[0.350829,-0.306197],[0.351289,-0.302869],[0.353131,-0.302869],[0.353591,-0.326167],[0.379374,-0.326167],[0.379374,-0.309525],[0.387201,-0.309525],[0.387661,-0.306197]]},{"kind":"skyline","points":[[0.350829,-0.366105],[0.369705,-0.362777]]},{"kind":"skyline","points":[[0.35175,-0.625707],[0.378453,-0.625707]]},{"kind":"skyline","points":[[0.35175,-0.605738],[0.381676,-0.605738]]},{"kind":"skyline","points":[[0.35221,-0.585768],[0.35175,-0.54583],[0.350368,-0.529189],[0.348527,-0.52586],[0.348527,-0.519204],[0.365101,-0.519204],[0.365562,-0.515876],[0.392265,-0.512547],[0.392726,-0.535845],[0.401013,-0.535845],[0.401013,-0.569127]]},{"kind":"skyline","points":[[0.35221,-0.572456],[0.353591,-0.569127],[0.367403,-0.572456],[0.369245,-0.565799]]},{"kind":"skyline","points":[[0.35267,-0.302869],[0.35221,-0.26293],[0.350829,-0.252945],[0.350829,-0.232976],[0.350368,-0.229648],[0.350368,-0.179724],[0.350829,-0.176396],[0.350829,-0.14977],[0.35175,-0.136457],[0.351289,-0.133129],[0.351289,-0.119816],[0.35175,-0.123145],[0.358656,-0.123145],[0.359116,-0.119816],[0.362799,-0.123145],[0.362799,-0.129801],[0.360497,-0.143114],[0.359116,-0.159755]]},{"kind":"skyline","points":[[0.353131,-0.459296],[0.353131,-0.452639],[0.359576,-0.452639],[0.360037,-0.449311],[0.379834,-0.449311]]},{"kind":"skyline","points":[[0.353131,-0.435998],[0.367864,-0.43267],[0.369705,-0.429342]]},{"kind":"skyline","points":[[0.354052,-0.678959],[0.35221,-0.678959],[0.35175,-0.675631],[0.35175,-0.662318],[0.35221,-0.65899],[0.353591,-0.662318],[0.362799,-0.662318],[0.36326,-0.65899],[0.380295,-0.65899],[0.381676,-0.655661]]},{"kind":"skyline","points":[[0.355893,-0.698928],[0.377993,-0.6956],[0.377993,-0.678959],[0.381215,-0.678959],[0.381676,-0.675631],[0.381676,-0.562471],[0.382597,-0.552486],[0.383517,-0.552486],[0.383978,-0.565799],[0.383978,-0.609066],[0.385359,-0.609066],[0.385359,-0.65899],[0.38674,-0.665646],[0.392726,-0.665646]]},{"kind":"skyline","points":[[0.355893,-0.698928],[0.355893,-0.678959],[0.377993,-0.678959]]},{"kind":"skyline","points":[[0.358656,-0.266258],[0.358195,-0.236304],[0.357735,-0.236304],[0.357735,-0.183053],[0.358195,-0.173068]]},{"kind":"skyline","points":[[0.359576,-0.306197],[0.360037,-0.299541],[0.360037,-0.252945],[0.361418,-0.252945],[0.362339,-0.259602],[0.361878,-0.266258]]},{"kind":"skyline","points":[[0.364641,-0.232976],[0.36418,-0.216335],[0.36372,-0.216335],[0.362799,-0.193037],[0.362339,-0.193037],[0.361418,-0.176396],[0.361418,-0.159755]]},{"kind":"skyline","points":[[0.366943,-0.552486],[0.366943,-0.539173],[0.366483,-0.535845],[0.357274,-0.535845],[0.357735,-0.519204]]},{"kind":"skyline","points":[[0.368324,-0.266258],[0.367864,-0.213007],[0.367403,-0.209678],[0.367403,-0.173068],[0.368324,-0.14977]]},{"kind":"skyline","points":[[0.368785,-0.302869],[0.365562,-0.276243],[0.36326,-0.26293],[0.362339,-0.26293]]},{"kind":"skyline","points":[[0.369245,-0.302869],[0.370166,-0.299541],[0.369705,-0.232976],[0.419429,-0.229648],[0.419429,-0.203022],[0.41989,-0.199694],[0.419429,-0.189709],[0.419429,-0.089862],[0.445672,-0.089862],[0.446133,-0.179724],[0.439227,-0.179724],[0.438766,-0.176396],[0.438766,-0.139786],[0.445672,-0.139786]]},{"kind":"skyline","points":[[0.369705,-0.462624],[0.369705,-0.392731],[0.379374,-0.396059]]},{"kind":"skyline","points":[[0.369705,-0.43267],[0.382136,-0.43267],[0.382136,-0.429342],[0.389963,-0.426013],[0.389963,-0.422685],[0.394107,-0.422685]]},{"kind":"skyline","points":[[0.369705,-0.419357],[0.371087,-0.419357],[0.371087,-0.416029],[0.378913,-0.416029],[0.381215,-0.409372],[0.387201,-0.409372],[0.387661,-0.406044],[0.391805,-0.406044],[0.392265,-0.402716],[0.396409,-0.402716]]},{"kind":"skyline","points":[[0.369705,-0.379418],[0.369705,-0.306197],[0.369245,-0.302869],[0.366943,-0.309525],[0.360497,-0.309525],[0.360037,-0.306197],[0.358656,-0.309525],[0.354052,-0.309525],[0.353131,-0.306197]]},{"kind":"skyline","points":[[0.369705,-0.37609],[0.38582,-0.37609],[0.38628,-0.372762],[0.391805,-0.372762],[0.392265,-0.369434],[0.395948,-0.366105]]},{"kind":"skyline","points":[[0.370166,-0.292884],[0.379374,-0.292884],[0.379374,-0.269587],[0.38582,-0.269587],[0.38674,-0.266258],[0.387201,-0.279571]]},{"kind":"skyline","points":[[0.370166,-0.276243],[0.379374,-0.276243]]},{"kind":"skyline","points":[[0.370166,-0.269587],[0.379374,-0.269587]]},{"kind":"skyline","points":[[0.370166,-0.252945],[0.402394,-0.252945],[0.402855,-0.249617],[0.412523,-0.249617]]},{"kind":"skyline","points":[[0.370166,-0.209678],[0.370626,-0.213007],[0.37477,-0.213007],[0.37523,-0.209678],[0.379374,-0.209678],[0.379834,-0.20635],[0.384899,-0.20635],[0.384438,-0.216335],[0.379834,-0.216335],[0.379374,-0.209678]]},{"kind":"skyline","points":[[0.370166,-0.156427],[0.369705,-0.119816],[0.402855,-0.119816]]},{"kind":"skyline","points":[[0.371087,-0.309525],[0.379374,-0.309525]]},{"kind":"skyline","points":[[0.371547,-0.515876],[0.371547,-0.465952],[0.371087,-0.462624],[0.369705,-0.462624],[0.369705,-0.465952],[0.36418,-0.465952],[0.36372,-0.46928],[0.347606,-0.46928]]},{"kind":"skyline","points":[[0.371547,-0.502563],[0.392265,-0.495906]]},{"kind":"skyline","points":[[0.371547,-0.465952],[0.387201,-0.462624]]},{"kind":"skyline","points":[[0.371547,-0.362777],[0.38582,-0.359449],[0.388582,-0.352792]]},{"kind":"skyline","points":[[0.372468,-0.575784],[0.369705,-0.569127],[0.367864,-0.552486],[0.355433,-0.552486],[0.355433,-0.539173],[0.354512,-0.535845],[0.355433,-0.542501]]},{"kind":"skyline","points":[[0.372928,-0.565799],[0.370166,-0.555814],[0.368785,-0.535845],[0.368785,-0.52586],[0.377993,-0.52586],[0.378453,-0.522532],[0.381215,-0.52586]]},{"kind":"skyline","points":[[0.37477,-0.585768],[0.37477,-0.572456],[0.379834,-0.575784],[0.379374,-0.562471],[0.381215,-0.549158],[0.381215,-0.542501],[0.379834,-0.532517]]},{"kind":"skyline","points":[[0.377993,-0.562471],[0.377072,-0.549158],[0.378453,-0.539173],[0.379374,-0.549158],[0.378913,-0.555814],[0.377993,-0.552486],[0.378913,-0.54583]]},{"kind":"skyline","points":[[0.377993,-0.179724],[0.377993,-0.16974],[0.369705,-0.16974]]},{"kind":"skyline","points":[[0.378453,-0.678959],[0.378453,-0.589097],[0.377993,-0.58244],[0.374309,-0.589097],[0.35267,-0.589097],[0.35267,-0.585768],[0.35175,-0.589097],[0.35175,-0.63902],[0.35221,-0.642348],[0.379834,-0.642348],[0.381676,-0.63902]]},{"kind":"skyline","points":[[0.381676,-0.462624],[0.381215,-0.459296],[0.381676,-0.445983],[0.383057,-0.449311],[0.383517,-0.445983],[0.393186,-0.442655],[0.393646,-0.439326]]},{"kind":"skyline","points":[[0.383057,-0.189709],[0.383057,-0.193037],[0.38628,-0.193037],[0.38674,-0.189709],[0.387201,-0.193037],[0.400092,-0.193037],[0.400552,-0.183053],[0.383517,-0.183053],[0.383057,-0.189709],[0.370626,-0.193037],[0.369705,-0.179724],[0.369705,-0.156427],[0.383057,-0.156427],[0.383517,-0.153099],[0.38674,-0.153099],[0.38674,-0.16974],[0.400552,-0.16974],[0.401013,-0.166412],[0.401013,-0.153099],[0.402855,-0.14977],[0.402855,-0.119816],[0.419429,-0.119816]]},{"kind":"skyline","points":[[0.383517,-0.552486],[0.383517,-0.549158],[0.384438,-0.552486],[0.390884,-0.552486],[0.392726,-0.549158]]},{"kind":"skyline","points":[[0.383517,-0.183053],[0.383517,-0.179724],[0.37523,-0.179724]]},{"kind":"skyline","points":[[0.384899,-0.209678],[0.388122,-0.209678],[0.388582,-0.20635],[0.393646,-0.20635],[0.394107,-0.209678],[0.419429,-0.20635]]},{"kind":"skyline","points":[[0.385359,-0.632364],[0.396409,-0.632364]]},{"kind":"skyline","points":[[0.385359,-0.615723],[0.396869,-0.615723]]},{"kind":"skyline","points":[[0.38674,-0.156427],[0.401013,-0.153099]]},{"kind":"skyline","points":[[0.38674,-0.153099],[0.38674,-0.146442],[0.388582,-0.143114],[0.388582,-0.133129],[0.370166,-0.146442]]},{"kind":"skyline","points":[[0.387201,-0.522532],[0.387201,-0.462624],[0.392265,-0.462624],[0.392265,-0.512547]]},{"kind":"skyline","points":[[0.389963,-0.356121],[0.394107,-0.352792],[0.394107,-0.339479],[0.393646,-0.336151],[0.389963,-0.339479]]},{"kind":"skyline","points":[[0.390884,-0.605738],[0.391344,-0.565799],[0.395028,-0.569127]]},{"kind":"skyline","points":[[0.391344,-0.615723],[0.391344,-0.605738],[0.388122,-0.605738],[0.38674,-0.595753],[0.383978,-0.595753]]},{"kind":"skyline","points":[[0.392726,-0.795447],[0.392265,-0.792119],[0.392726,-0.782134],[0.392726,-0.745524],[0.392265,-0.742195],[0.392726,-0.735539],[0.392265,-0.722226],[0.392726,-0.715569],[0.392726,-0.665646],[0.401013,-0.668974],[0.401473,-0.589097],[0.396409,-0.589097],[0.395488,-0.58244],[0.395028,-0.569127],[0.402855,-0.569127],[0.402855,-0.26293],[0.419429,-0.259602],[0.419429,-0.246289],[0.414825,-0.246289]]},{"kind":"skyline","points":[[0.392726,-0.778806],[0.395948,-0.778806],[0.396409,-0.782134],[0.396869,-0.778806],[0.398711,-0.778806],[0.399171,-0.782134],[0.406077,-0.778806]]},{"kind":"skyline","points":[[0.392726,-0.565799],[0.392726,-0.549158],[0.394567,-0.549158],[0.395028,-0.552486],[0.395948,-0.549158],[0.401013,-0.549158]]},{"kind":"skyline","points":[[0.393646,-0.31951],[0.394107,-0.316182],[0.394107,-0.266258],[0.395948,-0.266258]]},{"kind":"skyline","points":[[0.394567,-0.549158],[0.394567,-0.519204],[0.395028,-0.515876],[0.396869,-0.515876],[0.39733,-0.519204],[0.401013,-0.515876],[0.401013,-0.535845]]},{"kind":"skyline","points":[[0.396409,-0.665646],[0.396409,-0.625707],[0.396869,-0.612394],[0.39733,-0.612394],[0.39733,-0.60241],[0.396869,-0.599081],[0.392726,-0.60241],[0.392726,-0.589097],[0.395488,-0.589097],[0.395948,-0.585768]]},{"kind":"skyline","points":[[0.396409,-0.652333],[0.395488,-0.649005],[0.385359,-0.645677]]},{"kind":"skyline","points":[[0.396409,-0.515876],[0.396409,-0.459296],[0.396869,-0.459296],[0.396869,-0.452639],[0.395948,-0.452639],[0.395948,-0.459296],[0.396409,-0.459296]]},{"kind":"skyline","points":[[0.396409,-0.452639],[0.395948,-0.266258],[0.401013,-0.26293]]},{"kind":"skyline","points":[[0.398711,-0.812088],[0.398711,-0.832058],[0.399171,-0.835386],[0.407919,-0.835386],[0.408379,-0.832058],[0.408379,-0.812088],[0.412523,-0.80876]]},{"kind":"skyline","points":[[0.398711,-0.812088],[0.405157,-0.812088],[0.405617,-0.80876],[0.408379,-0.812088]]},{"kind":"skyline","points":[[0.398711,-0.812088],[0.393186,-0.812088],[0.392265,-0.805432],[0.392265,-0.798775],[0.392726,-0.795447],[0.401934,-0.795447]]},{"kind":"skyline","points":[[0.399171,-0.668974],[0.399171,-0.589097]]},{"kind":"skyline","points":[[0.401013,-0.515876],[0.401013,-0.26293],[0.402855,-0.26293]]},{"kind":"skyline","points":[[0.401473,-0.715569],[0.392726,-0.712241]]},{"kind":"skyline","points":[[0.403315,-0.812088],[0.403315,-0.668974],[0.406998,-0.668974],[0.406998,-0.698928],[0.411142,-0.698928],[0.411142,-0.708913],[0.415746,-0.708913]]},{"kind":"skyline","points":[[0.403315,-0.732211],[0.392726,-0.728882]]},{"kind":"skyline","points":[[0.403315,-0.698928],[0.392726,-0.6956]]},{"kind":"skyline","points":[[0.403315,-0.682287],[0.394567,-0.682287],[0.392726,-0.678959]]},{"kind":"skyline","points":[[0.403315,-0.668974],[0.402394,-0.665646],[0.402394,-0.569127]]},{"kind":"skyline","points":[[0.404236,-0.668974],[0.404236,-0.565799],[0.406077,-0.565799]]},{"kind":"skyline","points":[[0.404696,-0.535845],[0.405157,-0.532517],[0.411142,-0.529189],[0.411142,-0.522532],[0.412523,-0.522532]]},{"kind":"skyline","points":[[0.404696,-0.186381],[0.405157,-0.189709],[0.406538,-0.186381],[0.419429,-0.186381]]},{"kind":"skyline","points":[[0.406077,-0.80876],[0.406077,-0.742195],[0.406998,-0.742195],[0.407459,-0.798775],[0.406077,-0.798775]]},{"kind":"skyline","points":[[0.406077,-0.678959],[0.406077,-0.565799],[0.406538,-0.562471],[0.409761,-0.562471],[0.409761,-0.579112],[0.411142,-0.579112]]},{"kind":"skyline","points":[[0.408379,-0.775478],[0.408379,-0.732211],[0.4093,-0.732211],[0.4093,-0.775478]]},{"kind":"skyline","points":[[0.40884,-0.812088],[0.40884,-0.775478],[0.412523,-0.775478]]},{"kind":"skyline","points":[[0.40884,-0.708913],[0.40884,-0.665646],[0.409761,-0.65899],[0.412523,-0.65899]]},{"kind":"skyline","points":[[0.410221,-0.645677],[0.409761,-0.645677],[0.409761,-0.635692],[0.4093,-0.635692],[0.4093,-0.579112],[0.409761,-0.579112]]},{"kind":"skyline","points":[[0.410221,-0.502563],[0.409761,-0.502563],[0.409761,-0.46928],[0.410681,-0.465952],[0.410681,-0.46928],[0.412523,-0.472609]]},{"kind":"skyline","points":[[0.410221,-0.462624],[0.409761,-0.462624],[0.409761,-0.416029],[0.410221,-0.412701],[0.411142,-0.412701],[0.411142,-0.43267],[0.412523,-0.43267],[0.412523,-0.445983]]},{"kind":"skyline","points":[[0.410221,-0.392731],[0.409761,-0.306197],[0.4093,-0.302869],[0.4093,-0.292884],[0.409761,-0.292884]]},{"kind":"skyline","points":[[0.410681,-0.80876],[0.410681,-0.795447],[0.411142,-0.795447],[0.411142,-0.785462],[0.411602,-0.785462],[0.411602,-0.75218],[0.412523,-0.75218]]},{"kind":"skyline","points":[[0.410681,-0.788791],[0.410681,-0.738867],[0.412523,-0.738867]]},{"kind":"skyline","points":[[0.410681,-0.698928],[0.411142,-0.579112],[0.412523,-0.579112]]},{"kind":"skyline","points":[[0.411142,-0.569127],[0.411142,-0.535845],[0.410221,-0.535845],[0.410221,-0.552486],[0.412523,-0.552486]]},{"kind":"skyline","points":[[0.412523,-0.832058],[0.412523,-0.472609],[0.415746,-0.472609],[0.415746,-0.812088],[0.412523,-0.812088]]},{"kind":"skyline","points":[[0.412523,-0.43267],[0.412523,-0.359449],[0.412063,-0.356121],[0.412063,-0.342808],[0.412523,-0.339479],[0.412523,-0.269587],[0.411602,-0.269587],[0.410681,-0.2829],[0.409761,-0.2829],[0.409761,-0.292884],[0.413904,-0.289556]]},{"kind":"skyline","points":[[0.415746,-0.472609],[0.415746,-0.445983],[0.416206,-0.445983],[0.416206,-0.286228],[0.413904,-0.286228],[0.414365,-0.299541],[0.416206,-0.299541]]},{"kind":"skyline","points":[[0.416206,-0.289556],[0.425414,-0.2829]]},{"kind":"skyline","points":[[0.419429,-0.256274],[0.423112,-0.256274],[0.423112,-0.123145],[0.423573,-0.109832],[0.425875,-0.109832],[0.425875,-0.123145],[0.427256,-0.133129],[0.426796,-0.143114],[0.426796,-0.199694],[0.425875,-0.199694],[0.425875,-0.133129],[0.426335,-0.129801]]},{"kind":"skyline","points":[[0.419429,-0.136457],[0.417127,-0.136457],[0.416667,-0.133129],[0.404696,-0.133129]]},{"kind":"skyline","points":[[0.421271,-0.322838],[0.436004,-0.322838]]},{"kind":"skyline","points":[[0.421271,-0.256274],[0.421271,-0.109832],[0.423573,-0.109832]]},{"kind":"skyline","points":[[0.421731,-0.339479],[0.421271,-0.339479],[0.421271,-0.316182],[0.42035,-0.309525],[0.42035,-0.299541],[0.429558,-0.299541],[0.429558,-0.302869]]},{"kind":"skyline","points":[[0.423112,-0.252945],[0.425875,-0.252945],[0.426335,-0.249617],[0.426335,-0.199694]]},{"kind":"skyline","points":[[0.424494,-0.252945],[0.424494,-0.109832]]},{"kind":"skyline","points":[[0.425414,-0.356121],[0.422652,-0.356121],[0.421731,-0.349464],[0.421731,-0.339479],[0.425414,-0.339479]]},{"kind":"skyline","points":[[0.425875,-0.379418],[0.425414,-0.37609],[0.425414,-0.2829],[0.436004,-0.286228],[0.435543,-0.309525],[0.434622,-0.309525],[0.434622,-0.342808],[0.437385,-0.346136],[0.437845,-0.342808],[0.444291,-0.342808],[0.446133,-0.339479]]},{"kind":"skyline","points":[[0.426335,-0.249617],[0.428177,-0.252945],[0.428177,-0.159755],[0.428637,-0.156427],[0.428637,-0.143114],[0.427256,-0.139786]]},{"kind":"skyline","points":[[0.427716,-0.512547],[0.425875,-0.512547],[0.425414,-0.509219],[0.425414,-0.382746],[0.425875,-0.379418],[0.426796,-0.382746],[0.43186,-0.382746],[0.43186,-0.419357],[0.433241,-0.419357],[0.433241,-0.512547]]},{"kind":"skyline","points":[[0.428177,-0.495906],[0.434622,-0.495906],[0.435083,-0.499235],[0.438766,-0.495906]]},{"kind":"skyline","points":[[0.428177,-0.495906],[0.428177,-0.472609],[0.433241,-0.475937]]},{"kind":"skyline","points":[[0.428177,-0.236304],[0.4314,-0.236304],[0.43186,-0.229648],[0.43186,-0.186381],[0.428177,-0.186381]]},{"kind":"skyline","points":[[0.428637,-0.529189],[0.427716,-0.52586],[0.427716,-0.512547],[0.428637,-0.515876],[0.432781,-0.515876]]},{"kind":"skyline","points":[[0.428637,-0.455968],[0.428177,-0.442655],[0.428637,-0.43267],[0.43232,-0.435998],[0.43232,-0.442655],[0.4314,-0.442655]]},{"kind":"skyline","points":[[0.43232,-0.089862],[0.43232,-0.123145],[0.44337,-0.123145],[0.443831,-0.116488],[0.443831,-0.089862]]},{"kind":"skyline","points":[[0.432781,-0.555814],[0.440608,-0.555814],[0.440608,-0.579112],[0.437845,-0.599081],[0.436004,-0.599081],[0.433241,-0.58244],[0.43232,-0.569127],[0.432781,-0.555814],[0.432781,-0.512547],[0.434162,-0.512547]]},{"kind":"skyline","points":[[0.433241,-0.419357],[0.433241,-0.366105],[0.437845,-0.366105]]},{"kind":"skyline","points":[[0.433241,-0.402716],[0.441529,-0.402716],[0.441989,-0.399388],[0.443831,-0.399388]]},{"kind":"skyline","points":[[0.433241,-0.382746],[0.444751,-0.382746],[0.446133,-0.379418]]},{"kind":"skyline","points":[[0.433241,-0.366105],[0.429558,-0.366105],[0.429098,-0.362777],[0.429098,-0.306197],[0.429558,-0.302869],[0.437845,-0.302869],[0.439227,-0.299541]]},{"kind":"skyline","points":[[0.433241,-0.246289],[0.433241,-0.139786],[0.432781,-0.136457],[0.4314,-0.136457],[0.4314,-0.153099],[0.430939,-0.156427],[0.4314,-0.159755]]},{"kind":"skyline","points":[[0.434162,-0.232976],[0.434162,-0.139786],[0.438766,-0.139786]]},{"kind":"skyline","points":[[0.434622,-0.109832],[0.439687,-0.106503],[0.439687,-0.076549],[0.440147,-0.073221]]},{"kind":"skyline","points":[[0.435083,-0.302869],[0.435083,-0.296212],[0.434622,-0.296212],[0.435083,-0.259602],[0.434622,-0.256274],[0.432781,-0.256274],[0.427716,-0.266258],[0.424494,-0.266258],[0.424033,-0.269587],[0.414825,-0.269587],[0.414365,-0.272915],[0.412523,-0.272915]]},{"kind":"skyline","points":[[0.436004,-0.342808],[0.436004,-0.322838],[0.446133,-0.322838]]},{"kind":"skyline","points":[[0.436004,-0.199694],[0.436004,-0.139786]]},{"kind":"skyline","points":[[0.436004,-0.159755],[0.447053,-0.159755]]},{"kind":"skyline","points":[[0.437845,-0.495906],[0.437845,-0.459296],[0.438766,-0.455968],[0.438766,-0.442655],[0.444751,-0.439326],[0.445212,-0.435998],[0.447514,-0.435998],[0.447974,-0.439326],[0.484346,-0.439326]]},{"kind":"skyline","points":[[0.437845,-0.442655],[0.437845,-0.366105],[0.438306,-0.362777],[0.44291,-0.362777],[0.444291,-0.359449],[0.444291,-0.352792],[0.44337,-0.352792],[0.44337,-0.359449]]},{"kind":"skyline","points":[[0.438306,-0.555814],[0.438766,-0.495906],[0.447514,-0.495906],[0.447974,-0.499235],[0.483425,-0.499235],[0.483425,-0.512547],[0.479282,-0.515876],[0.478361,-0.52586]]},{"kind":"skyline","points":[[0.439227,-0.442655],[0.439227,-0.259602],[0.446133,-0.259602],[0.446133,-0.342808],[0.446593,-0.356121],[0.450276,-0.359449]]},{"kind":"skyline","points":[[0.440608,-0.555814],[0.440608,-0.552486],[0.44337,-0.549158],[0.443831,-0.529189],[0.445212,-0.52586],[0.445672,-0.512547],[0.446593,-0.512547],[0.446593,-0.495906]]},{"kind":"skyline","points":[[0.440608,-0.242961],[0.438306,-0.246289],[0.436924,-0.236304],[0.436924,-0.199694],[0.484807,-0.199694],[0.484807,-0.186381],[0.485267,-0.183053],[0.485267,-0.119816],[0.486188,-0.119816],[0.486188,-0.09319],[0.485727,-0.089862],[0.484807,-0.09319],[0.484807,-0.119816],[0.485267,-0.119816]]},{"kind":"skyline","points":[[0.441989,-0.549158],[0.441529,-0.54583],[0.441529,-0.515876],[0.445672,-0.512547]]},{"kind":"skyline","points":[[0.44291,-0.342808],[0.44291,-0.302869],[0.44337,-0.299541],[0.446133,-0.299541]]},{"kind":"skyline","points":[[0.44337,-0.512547],[0.44337,-0.482593],[0.443831,-0.485922],[0.446133,-0.482593],[0.446133,-0.495906]]},{"kind":"skyline","points":[[0.44337,-0.482593],[0.44291,-0.482593],[0.44291,-0.475937],[0.450276,-0.475937]]},{"kind":"skyline","points":[[0.44337,-0.475937],[0.44337,-0.459296],[0.450276,-0.455968]]},{"kind":"skyline","points":[[0.44337,-0.439326],[0.44337,-0.396059],[0.443831,-0.399388],[0.446133,-0.396059]]},{"kind":"skyline","points":[[0.44337,-0.299541],[0.44337,-0.242961],[0.445212,-0.239633]]},{"kind":"skyline","points":[[0.445672,-0.05658],[0.452118,-0.05658],[0.452578,-0.053252],[0.452118,-0.039939],[0.470534,-0.039939],[0.471915,-0.033282],[0.473757,-0.039939],[0.476519,-0.043267],[0.476519,-0.053252]]},{"kind":"skyline","points":[[0.446133,-0.482593],[0.446133,-0.379418],[0.446593,-0.37609],[0.448435,-0.379418],[0.483886,-0.379418]]},{"kind":"skyline","points":[[0.446133,-0.419357],[0.483886,-0.419357]]},{"kind":"skyline","points":[[0.446133,-0.399388],[0.483425,-0.399388]]},{"kind":"skyline","points":[[0.446133,-0.26293],[0.467772,-0.26293],[0.468232,-0.266258],[0.484346,-0.26293]]},{"kind":"skyline","points":[[0.446133,-0.259602],[0.446133,-0.22632],[0.441068,-0.222991],[0.440608,-0.242961],[0.44337,-0.242961]]},{"kind":"skyline","points":[[0.449355,-0.159755],[0.451657,-0.159755],[0.451657,-0.176396],[0.450276,-0.179724],[0.448895,-0.173068],[0.449355,-0.159755],[0.448895,-0.156427],[0.448895,-0.143114],[0.449355,-0.139786],[0.451657,-0.139786],[0.451657,-0.159755]]},{"kind":"skyline","points":[[0.449355,-0.139786],[0.448895,-0.136457],[0.449355,-0.123145],[0.448895,-0.083206]]},{"kind":"skyline","points":[[0.450276,-0.479265],[0.483425,-0.479265]]},{"kind":"skyline","points":[[0.450276,-0.459296],[0.483886,-0.459296]]},{"kind":"skyline","points":[[0.450276,-0.332823],[0.482965,-0.332823]]},{"kind":"skyline","points":[[0.450737,-0.356121],[0.450276,-0.349464],[0.450276,-0.22632],[0.450737,-0.222991],[0.484346,-0.222991],[0.484346,-0.302869],[0.483425,-0.309525],[0.446133,-0.309525]]},{"kind":"skyline","points":[[0.451657,-0.139786],[0.451657,-0.079878],[0.453499,-0.066565],[0.455341,-0.069893],[0.459945,-0.066565],[0.459484,-0.076549],[0.459945,-0.09319],[0.458564,-0.099847],[0.453959,-0.099847],[0.453959,-0.11316]]},{"kind":"skyline","points":[[0.453499,-0.143114],[0.464088,-0.143114]]},{"kind":"skyline","points":[[0.453959,-0.066565],[0.453959,-0.05658],[0.468692,-0.05658],[0.468692,-0.066565]]},{"kind":"skyline","points":[[0.458564,-0.512547],[0.451197,-0.512547],[0.450276,-0.505891],[0.450276,-0.359449],[0.450737,-0.356121],[0.468692,-0.356121],[0.469153,-0.352792],[0.47744,-0.356121],[0.477901,-0.352792],[0.480663,-0.352792],[0.481584,-0.359449],[0.484346,-0.359449],[0.483886,-0.369434],[0.484346,-0.392731],[0.483425,-0.392731],[0.483425,-0.412701],[0.483886,-0.419357],[0.485267,-0.419357],[0.485267,-0.426013],[0.484346,-0.426013],[0.484346,-0.445983],[0.483886,-0.449311],[0.483886,-0.465952],[0.485267,-0.465952],[0.485727,-0.452639],[0.484346,-0.445983]]},{"kind":"skyline","points":[[0.459484,-0.179724],[0.480663,-0.179724],[0.481584,-0.173068],[0.481584,-0.163083],[0.481123,-0.163083],[0.481584,-0.156427],[0.481584,-0.11316],[0.453959,-0.11316],[0.453959,-0.126473],[0.459484,-0.123145],[0.459484,-0.179724],[0.45442,-0.179724],[0.453499,-0.173068],[0.453959,-0.159755],[0.459484,-0.159755]]},{"kind":"skyline","points":[[0.459945,-0.073221],[0.461786,-0.073221],[0.463628,-0.059908],[0.465009,-0.066565],[0.46547,-0.076549],[0.466851,-0.076549],[0.467311,-0.066565],[0.468692,-0.066565],[0.469153,-0.076549],[0.473297,-0.073221]]},{"kind":"skyline","points":[[0.461786,-0.179724],[0.461786,-0.11316]]},{"kind":"skyline","points":[[0.463628,-0.682287],[0.471915,-0.682287]]},{"kind":"skyline","points":[[0.463628,-0.522532],[0.458564,-0.522532],[0.458564,-0.512547],[0.473757,-0.512547],[0.474217,-0.509219],[0.47698,-0.509219]]},{"kind":"skyline","points":[[0.464088,-0.179724],[0.464088,-0.143114],[0.481584,-0.143114]]},{"kind":"skyline","points":[[0.46639,-0.159755],[0.466851,-0.126473],[0.481584,-0.126473]]},{"kind":"skyline","points":[[0.466851,-0.715569],[0.467311,-0.708913],[0.467311,-0.522532]]},{"kind":"skyline","points":[[0.466851,-0.103175],[0.477901,-0.103175],[0.478361,-0.099847],[0.481123,-0.103175],[0.481584,-0.09319],[0.480203,-0.09319],[0.480203,-0.099847]]},{"kind":"skyline","points":[[0.468692,-0.738867],[0.468692,-0.579112],[0.469153,-0.579112],[0.469153,-0.569127],[0.485267,-0.575784]]},{"kind":"skyline","points":[[0.469153,-0.782134],[0.469153,-0.75218],[0.471915,-0.75218],[0.471915,-0.755508],[0.473297,-0.758836]]},{"kind":"skyline","points":[[0.469153,-0.75218],[0.464088,-0.75218],[0.463628,-0.748852],[0.463628,-0.522532],[0.473297,-0.522532],[0.473757,-0.52586],[0.478361,-0.52586],[0.478361,-0.529189],[0.485267,-0.532517]]},{"kind":"skyline","points":[[0.469153,-0.179724],[0.469153,-0.11316]]},{"kind":"skyline","points":[[0.471455,-0.652333],[0.471455,-0.615723],[0.471915,-0.612394],[0.485267,-0.619051]]},{"kind":"skyline","points":[[0.471915,-0.75218],[0.471915,-0.652333],[0.478361,-0.655661],[0.478821,-0.65899],[0.485267,-0.65899]]},{"kind":"skyline","points":[[0.471915,-0.735539],[0.470074,-0.732211],[0.463628,-0.732211]]},{"kind":"skyline","points":[[0.474217,-0.785462],[0.474217,-0.772149],[0.473297,-0.765493],[0.473297,-0.758836],[0.480663,-0.758836],[0.480663,-0.768821],[0.482044,-0.772149],[0.490331,-0.772149],[0.497698,-0.758836],[0.504604,-0.755508],[0.505064,-0.75218],[0.505064,-0.189709],[0.505525,-0.186381],[0.505985,-0.189709],[0.510129,-0.189709],[0.510589,-0.186381],[0.510589,-0.143114],[0.51105,-0.139786],[0.51151,-0.143114],[0.514273,-0.139786],[0.516114,-0.123145],[0.516575,-0.109832],[0.518877,-0.106503],[0.519337,-0.109832],[0.521179,-0.109832],[0.521639,-0.136457],[0.52256,-0.139786],[0.52256,-0.176396],[0.540055,-0.179724],[0.540516,-0.176396],[0.552026,-0.173068],[0.552486,-0.16974],[0.559392,-0.16974],[0.559392,-0.109832]]},{"kind":"skyline","points":[[0.476059,-0.079878],[0.478361,-0.079878],[0.478821,-0.053252],[0.483886,-0.053252],[0.483886,-0.059908]]},{"kind":"skyline","points":[[0.476519,-0.179724],[0.476519,-0.11316]]},{"kind":"skyline","points":[[0.476519,-0.043267],[0.476519,-0.036611],[0.478361,-0.036611],[0.479742,-0.043267],[0.481123,-0.043267],[0.482965,-0.036611],[0.483886,-0.029954],[0.483886,-0.023298]]},{"kind":"skyline","points":[[0.478821,-0.179724],[0.478821,-0.11316]]},{"kind":"skyline","points":[[0.484346,-0.296212],[0.483425,-0.296212],[0.483425,-0.286228],[0.446133,-0.286228]]},{"kind":"skyline","points":[[0.484346,-0.252945],[0.483425,-0.252945],[0.483425,-0.242961],[0.446133,-0.242961]]},{"kind":"skyline","points":[[0.484807,-0.186381],[0.483425,-0.179724],[0.483425,-0.086534],[0.484807,-0.083206],[0.485267,-0.089862]]},{"kind":"skyline","points":[[0.485267,-0.772149],[0.485267,-0.509219],[0.486648,-0.509219],[0.486648,-0.745524],[0.487109,-0.758836]]},{"kind":"skyline","points":[[0.485267,-0.718898],[0.478821,-0.718898],[0.478361,-0.715569],[0.471915,-0.712241]]},{"kind":"skyline","points":[[0.485267,-0.698928],[0.474678,-0.6956],[0.473297,-0.692272]]},{"kind":"skyline","points":[[0.485267,-0.678959],[0.480203,-0.678959],[0.479742,-0.675631],[0.471915,-0.672302]]},{"kind":"skyline","points":[[0.485267,-0.63902],[0.471455,-0.632364]]},{"kind":"skyline","points":[[0.485267,-0.599081],[0.484346,-0.595753],[0.473757,-0.592425],[0.473297,-0.589097],[0.463628,-0.589097]]},{"kind":"skyline","points":[[0.485267,-0.552486],[0.483425,-0.555814],[0.482965,-0.552486],[0.471455,-0.549158]]},{"kind":"skyline","points":[[0.485267,-0.419357],[0.485727,-0.412701],[0.485727,-0.396059],[0.485267,-0.392731],[0.485727,-0.372762],[0.484807,-0.369434],[0.485267,-0.356121],[0.484346,-0.356121],[0.484346,-0.359449]]},{"kind":"skyline","points":[[0.485267,-0.086534],[0.486188,-0.083206],[0.486188,-0.073221],[0.485267,-0.069893],[0.484807,-0.059908],[0.483425,-0.063236],[0.483886,-0.083206]]},{"kind":"skyline","points":[[0.488029,-0.772149],[0.488029,-0.728882],[0.48849,-0.725554],[0.488029,-0.702257],[0.48849,-0.698928],[0.494936,-0.698928],[0.495396,-0.6956],[0.505064,-0.692272]]},{"kind":"skyline","points":[[0.488029,-0.619051],[0.494475,-0.619051],[0.494936,-0.615723],[0.505064,-0.612394]]},{"kind":"skyline","points":[[0.488029,-0.532517],[0.505064,-0.52586]]},{"kind":"skyline","points":[[0.488029,-0.509219],[0.505064,-0.505891]]},{"kind":"skyline","points":[[0.488029,-0.426013],[0.505064,-0.426013]]},{"kind":"skyline","points":[[0.488029,-0.409372],[0.489871,-0.409372],[0.490331,-0.412701],[0.490792,-0.409372],[0.503223,-0.409372],[0.505064,-0.406044]]},{"kind":"skyline","points":[[0.488029,-0.396059],[0.505064,-0.392731]]},{"kind":"skyline","points":[[0.488029,-0.37609],[0.505064,-0.372762]]},{"kind":"skyline","points":[[0.488029,-0.356121],[0.489871,-0.352792],[0.505064,-0.352792]]},{"kind":"skyline","points":[[0.488029,-0.332823],[0.505064,-0.332823]]},{"kind":"skyline","points":[[0.488029,-0.312854],[0.489411,-0.309525],[0.505064,-0.309525]]},{"kind":"skyline","points":[[0.488029,-0.266258],[0.505064,-0.26293]]},{"kind":"skyline","points":[[0.488029,-0.219663],[0.505064,-0.216335]]},{"kind":"skyline","points":[[0.488029,-0.196366],[0.505064,-0.196366]]},{"kind":"skyline","points":[[0.488029,-0.16974],[0.498158,-0.166412]]},{"kind":"skyline","points":[[0.48849,-0.722226],[0.505064,-0.712241]]},{"kind":"skyline","points":[[0.48849,-0.698928],[0.48849,-0.629035],[0.488029,-0.625707],[0.48849,-0.592425],[0.488029,-0.58244],[0.489411,-0.575784],[0.505064,-0.572456]]},{"kind":"skyline","points":[[0.48849,-0.678959],[0.505064,-0.672302]]},{"kind":"skyline","points":[[0.48849,-0.65899],[0.505064,-0.652333]]},{"kind":"skyline","points":[[0.48849,-0.63902],[0.505064,-0.635692]]},{"kind":"skyline","points":[[0.48849,-0.599081],[0.489871,-0.595753],[0.505064,-0.592425]]},{"kind":"skyline","points":[[0.48849,-0.579112],[0.488029,-0.569127],[0.48849,-0.559143],[0.488029,-0.54583],[0.488029,-0.48925],[0.48849,-0.485922],[0.48849,-0.449311],[0.488029,-0.445983],[0.488029,-0.289556],[0.48849,-0.286228],[0.490331,-0.289556],[0.490792,-0.286228],[0.503223,-0.286228],[0.505064,-0.2829]]},{"kind":"skyline","points":[[0.48849,-0.552486],[0.496777,-0.552486],[0.497238,-0.549158],[0.503223,-0.549158],[0.505064,-0.54583]]},{"kind":"skyline","points":[[0.48849,-0.485922],[0.48895,-0.48925],[0.494475,-0.48925],[0.494936,-0.485922],[0.502762,-0.485922],[0.503223,-0.482593],[0.505064,-0.482593]]},{"kind":"skyline","points":[[0.48849,-0.46928],[0.490792,-0.46928],[0.491252,-0.465952],[0.503683,-0.465952],[0.505064,-0.462624]]},{"kind":"skyline","points":[[0.48849,-0.449311],[0.490331,-0.445983],[0.503683,-0.445983],[0.505064,-0.442655]]},{"kind":"skyline","points":[[0.48849,-0.286228],[0.488029,-0.2829],[0.488029,-0.242961],[0.48849,-0.239633],[0.48895,-0.242961],[0.501381,-0.242961],[0.501842,-0.239633],[0.505064,-0.239633]]},{"kind":"skyline","points":[[0.48849,-0.239633],[0.488029,-0.236304],[0.488029,-0.076549],[0.48849,-0.073221],[0.491713,-0.073221],[0.491713,-0.123145],[0.492173,-0.126473],[0.495396,-0.126473],[0.495856,-0.136457],[0.497698,-0.136457],[0.498158,-0.139786],[0.498158,-0.166412],[0.508748,-0.166412],[0.508748,-0.106503],[0.509208,-0.103175],[0.51151,-0.109832],[0.513352,-0.106503],[0.514733,-0.096519],[0.515193,-0.083206],[0.514733,-0.069893]]},{"kind":"skyline","points":[[0.491713,-0.073221],[0.491713,-0.046595],[0.50046,-0.043267],[0.501842,-0.033282],[0.501842,-0.019969],[0.521179,-0.019969]]},{"kind":"skyline","points":[[0.49954,-0.153099],[0.508748,-0.153099]]},{"kind":"skyline","points":[[0.509208,-0.662318],[0.507366,-0.65899],[0.507366,-0.222991],[0.507827,-0.219663],[0.510589,-0.219663],[0.510589,-0.22632],[0.51151,-0.232976],[0.514273,-0.232976],[0.514273,-0.306197],[0.515654,-0.306197],[0.515654,-0.362777],[0.514273,-0.362777],[0.514273,-0.352792],[0.515654,-0.349464]]},{"kind":"skyline","points":[[0.510589,-0.482593],[0.51151,-0.482593],[0.511971,-0.472609],[0.511971,-0.452639],[0.51151,-0.452639],[0.511971,-0.439326],[0.510589,-0.439326]]},{"kind":"skyline","points":[[0.510589,-0.166412],[0.52256,-0.166412]]},{"kind":"skyline","points":[[0.51105,-0.139786],[0.510589,-0.129801],[0.509208,-0.123145],[0.506446,-0.123145],[0.505985,-0.11316],[0.503223,-0.11316],[0.502302,-0.099847],[0.500921,-0.096519],[0.50046,-0.086534],[0.497238,-0.083206],[0.496777,-0.11316],[0.495396,-0.116488],[0.494936,-0.11316],[0.494936,-0.066565],[0.495396,-0.063236],[0.496777,-0.069893],[0.497238,-0.083206]]},{"kind":"skyline","points":[[0.51151,-0.662318],[0.51151,-0.649005],[0.511971,-0.649005],[0.511971,-0.505891],[0.51151,-0.505891],[0.51151,-0.495906],[0.511971,-0.492578]]},{"kind":"skyline","points":[[0.511971,-0.629035],[0.510589,-0.629035],[0.510589,-0.549158],[0.511971,-0.549158]]},{"kind":"skyline","points":[[0.511971,-0.539173],[0.510589,-0.535845],[0.510589,-0.399388],[0.511971,-0.399388],[0.511971,-0.426013],[0.510589,-0.426013]]},{"kind":"skyline","points":[[0.511971,-0.399388],[0.511971,-0.389403],[0.510589,-0.386075],[0.510589,-0.356121],[0.511971,-0.352792],[0.511971,-0.346136],[0.510589,-0.346136],[0.510589,-0.279571],[0.511971,-0.279571],[0.511971,-0.286228],[0.510589,-0.289556]]},{"kind":"skyline","points":[[0.512431,-0.698928],[0.513352,-0.698928],[0.513812,-0.688944],[0.515654,-0.685615],[0.515654,-0.632364],[0.514273,-0.632364],[0.514273,-0.662318],[0.517035,-0.662318],[0.517495,-0.65899],[0.517035,-0.645677],[0.517495,-0.642348],[0.517495,-0.236304],[0.516575,-0.22632],[0.517495,-0.219663]]},{"kind":"skyline","points":[[0.513812,-0.688944],[0.509669,-0.688944],[0.509208,-0.685615],[0.509208,-0.189709]]},{"kind":"skyline","points":[[0.514273,-0.632364],[0.514273,-0.445983],[0.515654,-0.445983],[0.515654,-0.429342],[0.514273,-0.429342],[0.514273,-0.439326],[0.515654,-0.439326]]},{"kind":"skyline","points":[[0.514273,-0.429342],[0.514273,-0.37609],[0.515193,-0.372762],[0.515654,-0.37609],[0.515654,-0.422685],[0.514273,-0.422685]]},{"kind":"skyline","points":[[0.515193,-0.632364],[0.515193,-0.575784],[0.515654,-0.572456],[0.515193,-0.549158],[0.515654,-0.54583],[0.515654,-0.529189],[0.514273,-0.529189]]},{"kind":"skyline","points":[[0.515654,-0.306197],[0.515654,-0.236304]]},{"kind":"skyline","points":[[0.519337,-0.426013],[0.519337,-0.402716],[0.519797,-0.399388],[0.519337,-0.26293]]},{"kind":"skyline","points":[[0.521179,-0.359449],[0.530387,-0.359449]]},{"kind":"skyline","points":[[0.521179,-0.219663],[0.530387,-0.219663]]},{"kind":"skyline","points":[[0.521179,-0.109832],[0.521179,-0.019969],[0.59116,-0.019969]]},{"kind":"skyline","points":[[0.521639,-0.449311],[0.530387,-0.449311]]},{"kind":"skyline","points":[[0.521639,-0.439326],[0.530387,-0.439326]]},{"kind":"skyline","points":[[0.521639,-0.416029],[0.530387,-0.416029]]},{"kind":"skyline","points":[[0.521639,-0.406044],[0.530387,-0.406044]]},{"kind":"skyline","points":[[0.523481,-0.479265],[0.521639,-0.475937],[0.521179,-0.189709],[0.53407,-0.196366]]},{"kind":"skyline","points":[[0.523941,-0.465952],[0.525783,-0.465952],[0.525783,-0.459296],[0.52302,-0.459296],[0.52302,-0.465952],[0.523941,-0.465952],[0.523941,-0.459296]]},{"kind":"skyline","points":[[0.523941,-0.096519],[0.523941,-0.053252],[0.654696,-0.053252]]},{"kind":"skyline","points":[[0.525322,-0.176396],[0.525322,-0.139786],[0.529006,-0.139786]]},{"kind":"skyline","points":[[0.526243,-0.396059],[0.524401,-0.392731],[0.523941,-0.379418],[0.530387,-0.379418]]},{"kind":"skyline","points":[[0.529006,-0.179724],[0.529006,-0.139786],[0.575967,-0.139786],[0.575967,-0.163083]]},{"kind":"skyline","points":[[0.530387,-0.502563],[0.523941,-0.502563],[0.523481,-0.499235],[0.523481,-0.479265],[0.530387,-0.479265]]},{"kind":"skyline","points":[[0.530387,-0.429342],[0.521639,-0.426013]]},{"kind":"skyline","points":[[0.532228,-0.346136],[0.531768,-0.342808],[0.521179,-0.342808]]},{"kind":"skyline","points":[[0.532228,-0.129801],[0.532228,-0.123145],[0.575967,-0.123145]]},{"kind":"skyline","points":[[0.532228,-0.123145],[0.531768,-0.119816],[0.523481,-0.116488],[0.52302,-0.11316],[0.52302,-0.096519],[0.534991,-0.096519],[0.535451,-0.099847],[0.563996,-0.096519]]},{"kind":"skyline","points":[[0.53407,-0.725554],[0.531308,-0.725554],[0.530387,-0.718898],[0.530387,-0.465952],[0.526703,-0.465952],[0.526703,-0.459296],[0.530387,-0.459296],[0.530387,-0.203022],[0.526703,-0.203022]]},{"kind":"skyline","points":[[0.53407,-0.715569],[0.53407,-0.196366],[0.537293,-0.196366],[0.536832,-0.203022],[0.536832,-0.382746],[0.537293,-0.386075],[0.537293,-0.399388],[0.536832,-0.402716],[0.536832,-0.43267],[0.537293,-0.435998],[0.537293,-0.459296],[0.536832,-0.462624],[0.536832,-0.625707],[0.537293,-0.629035],[0.547882,-0.629035]]},{"kind":"skyline","points":[[0.53407,-0.139786],[0.53407,-0.129801],[0.521639,-0.126473]]},{"kind":"skyline","points":[[0.53407,-0.096519],[0.53361,-0.086534],[0.53361,-0.073221],[0.53407,-0.069893],[0.549263,-0.073221],[0.549263,-0.096519]]},{"kind":"skyline","points":[[0.534991,-0.718898],[0.535451,-0.718898],[0.535451,-0.519204]]},{"kind":"skyline","points":[[0.535451,-0.502563],[0.535451,-0.196366]]},{"kind":"skyline","points":[[0.536832,-0.649005],[0.538674,-0.649005],[0.539134,-0.652333],[0.547882,-0.649005]]},{"kind":"skyline","points":[[0.536832,-0.609066],[0.542818,-0.609066],[0.543278,-0.605738],[0.547882,-0.609066]]},{"kind":"skyline","points":[[0.536832,-0.589097],[0.547882,-0.589097]]},{"kind":"skyline","points":[[0.536832,-0.569127],[0.547882,-0.569127]]},{"kind":"skyline","points":[[0.536832,-0.52586],[0.547882,-0.52586]]},{"kind":"skyline","points":[[0.536832,-0.502563],[0.546041,-0.505891],[0.546041,-0.482593],[0.547882,-0.482593]]},{"kind":"skyline","points":[[0.536832,-0.482593],[0.546041,-0.482593]]},{"kind":"skyline","points":[[0.537293,-0.715569],[0.547882,-0.715569]]},{"kind":"skyline","points":[[0.537293,-0.692272],[0.537293,-0.665646],[0.536832,-0.662318],[0.536832,-0.632364],[0.537293,-0.629035]]},{"kind":"skyline","points":[[0.537293,-0.672302],[0.546041,-0.672302],[0.547882,-0.668974]]},{"kind":"skyline","points":[[0.537293,-0.459296],[0.539134,-0.462624],[0.542357,-0.462624],[0.542818,-0.459296],[0.546041,-0.462624],[0.547882,-0.459296]]},{"kind":"skyline","points":[[0.537293,-0.435998],[0.546041,-0.435998],[0.547882,-0.43267]]},{"kind":"skyline","points":[[0.537293,-0.196366],[0.537293,-0.193037],[0.542357,-0.193037],[0.542357,-0.189709],[0.547882,-0.189709]]},{"kind":"skyline","points":[[0.537753,-0.748852],[0.537753,-0.735539],[0.538214,-0.732211],[0.547422,-0.728882],[0.547882,-0.722226],[0.547882,-0.186381],[0.566759,-0.179724],[0.567219,-0.176396],[0.576427,-0.176396],[0.576888,-0.16974],[0.576427,-0.163083],[0.559392,-0.166412]]},{"kind":"skyline","points":[[0.537753,-0.735539],[0.534991,-0.732211],[0.53453,-0.728882],[0.534991,-0.718898],[0.53407,-0.715569],[0.53407,-0.725554],[0.53453,-0.725554]]},{"kind":"skyline","points":[[0.538214,-0.732211],[0.537293,-0.725554],[0.537293,-0.712241],[0.536832,-0.708913],[0.536832,-0.6956],[0.537293,-0.692272],[0.542357,-0.692272],[0.542818,-0.6956],[0.547882,-0.692272]]},{"kind":"skyline","points":[[0.538674,-0.329495],[0.547882,-0.329495]]},{"kind":"skyline","points":[[0.538674,-0.309525],[0.547882,-0.309525]]},{"kind":"skyline","points":[[0.538674,-0.289556],[0.547882,-0.289556]]},{"kind":"skyline","points":[[0.538674,-0.252945],[0.547882,-0.252945]]},{"kind":"skyline","points":[[0.538674,-0.232976],[0.547882,-0.232976]]},{"kind":"skyline","points":[[0.539134,-0.366105],[0.547882,-0.366105]]},{"kind":"skyline","points":[[0.539134,-0.272915],[0.547882,-0.272915]]},{"kind":"skyline","points":[[0.543738,-0.785462],[0.543278,-0.75218],[0.550645,-0.75218]]},{"kind":"skyline","points":[[0.547882,-0.549158],[0.539134,-0.549158],[0.538674,-0.54583],[0.536832,-0.54583]]},{"kind":"skyline","points":[[0.548343,-0.788791],[0.541436,-0.785462],[0.542357,-0.772149],[0.542357,-0.75218],[0.537753,-0.748852],[0.537753,-0.775478],[0.541436,-0.782134]]},{"kind":"skyline","points":[[0.550645,-0.738867],[0.558011,-0.732211]]},{"kind":"skyline","points":[[0.550645,-0.738867],[0.550645,-0.186381]]},{"kind":"skyline","points":[[0.550645,-0.738867],[0.543278,-0.738867],[0.542818,-0.732211]]},{"kind":"skyline","points":[[0.550645,-0.565799],[0.559392,-0.565799]]},{"kind":"skyline","points":[[0.552026,-0.715569],[0.55663,-0.712241],[0.55663,-0.6956],[0.550645,-0.6956]]},{"kind":"skyline","points":[[0.552486,-0.782134],[0.552026,-0.748852],[0.552947,-0.745524],[0.555709,-0.745524],[0.559392,-0.738867],[0.559392,-0.765493],[0.560313,-0.765493],[0.561694,-0.758836],[0.563536,-0.758836],[0.567219,-0.748852],[0.572284,-0.742195],[0.573665,-0.738867],[0.574586,-0.728882],[0.575506,-0.728882],[0.575506,-0.475937]]},{"kind":"skyline","points":[[0.554328,-0.798775],[0.554328,-0.758836],[0.557551,-0.755508],[0.557551,-0.762165],[0.558011,-0.762165],[0.557551,-0.768821],[0.554328,-0.772149]]},{"kind":"skyline","points":[[0.554328,-0.798775],[0.548803,-0.795447],[0.548343,-0.792119],[0.548803,-0.785462],[0.554328,-0.782134]]},{"kind":"skyline","points":[[0.55663,-0.512547],[0.55663,-0.449311],[0.55709,-0.445983],[0.55709,-0.43267],[0.557551,-0.435998],[0.559392,-0.435998]]},{"kind":"skyline","points":[[0.55663,-0.435998],[0.55663,-0.369434],[0.559392,-0.369434]]},{"kind":"skyline","points":[[0.55663,-0.37609],[0.557551,-0.37609],[0.557551,-0.346136],[0.55709,-0.342808],[0.556169,-0.346136],[0.556169,-0.369434],[0.55663,-0.369434]]},{"kind":"skyline","points":[[0.55663,-0.342808],[0.55663,-0.272915],[0.557551,-0.272915],[0.557551,-0.246289],[0.55709,-0.242961],[0.556169,-0.246289],[0.556169,-0.272915],[0.55663,-0.272915]]},{"kind":"skyline","points":[[0.55663,-0.242961],[0.55663,-0.203022],[0.557551,-0.203022],[0.557551,-0.193037],[0.556169,-0.196366],[0.556169,-0.203022],[0.55663,-0.203022]]},{"kind":"skyline","points":[[0.55709,-0.585768],[0.55709,-0.512547],[0.558932,-0.512547],[0.559392,-0.509219]]},{"kind":"skyline","points":[[0.557551,-0.708913],[0.557551,-0.612394],[0.55709,-0.609066],[0.556169,-0.612394],[0.556169,-0.6956]]},{"kind":"skyline","points":[[0.561234,-0.725554],[0.561234,-0.515876],[0.562155,-0.512547],[0.564457,-0.519204],[0.565378,-0.515876],[0.569061,-0.515876],[0.569982,-0.519204],[0.569982,-0.465952],[0.569061,-0.445983],[0.578729,-0.445983],[0.578729,-0.495906],[0.578269,-0.505891],[0.575506,-0.505891]]},{"kind":"skyline","points":[[0.561234,-0.705585],[0.575506,-0.705585]]},{"kind":"skyline","points":[[0.561234,-0.688944],[0.569521,-0.688944],[0.569982,-0.682287],[0.569982,-0.652333],[0.570902,-0.649005],[0.570902,-0.642348],[0.561234,-0.642348]]},{"kind":"skyline","points":[[0.561234,-0.672302],[0.569982,-0.668974]]},{"kind":"skyline","points":[[0.561234,-0.652333],[0.569982,-0.652333]]},{"kind":"skyline","points":[[0.561234,-0.625707],[0.569521,-0.625707],[0.570902,-0.622379]]},{"kind":"skyline","points":[[0.561234,-0.589097],[0.575506,-0.589097]]},{"kind":"skyline","points":[[0.561234,-0.572456],[0.570902,-0.572456]]},{"kind":"skyline","points":[[0.561234,-0.532517],[0.563076,-0.535845],[0.575506,-0.532517]]},{"kind":"skyline","points":[[0.561234,-0.386075],[0.570902,-0.386075],[0.571363,-0.389403],[0.578729,-0.386075]]},{"kind":"skyline","points":[[0.561234,-0.329495],[0.5686,-0.329495],[0.569061,-0.332823],[0.578269,-0.329495]]},{"kind":"skyline","points":[[0.561234,-0.292884],[0.578729,-0.292884]]},{"kind":"skyline","points":[[0.561234,-0.256274],[0.578729,-0.256274]]},{"kind":"skyline","points":[[0.561234,-0.236304],[0.5686,-0.236304],[0.569061,-0.239633],[0.578269,-0.236304]]},{"kind":"skyline","points":[[0.561234,-0.219663],[0.569982,-0.219663]]},{"kind":"skyline","points":[[0.561694,-0.512547],[0.561694,-0.499235],[0.563536,-0.499235],[0.566298,-0.482593],[0.566759,-0.472609],[0.566759,-0.465952],[0.563536,-0.465952],[0.563536,-0.472609],[0.565838,-0.472609],[0.566298,-0.475937]]},{"kind":"skyline","points":[[0.561694,-0.46928],[0.561234,-0.462624],[0.561234,-0.179724]]},{"kind":"skyline","points":[[0.562615,-0.605738],[0.575506,-0.605738]]},{"kind":"skyline","points":[[0.567219,-0.445983],[0.567219,-0.20635],[0.570442,-0.209678],[0.569982,-0.219663],[0.572284,-0.219663],[0.572284,-0.213007],[0.570442,-0.213007]]},{"kind":"skyline","points":[[0.567219,-0.429342],[0.578729,-0.429342]]},{"kind":"skyline","points":[[0.567219,-0.409372],[0.578729,-0.409372]]},{"kind":"skyline","points":[[0.567219,-0.349464],[0.57919,-0.349464]]},{"kind":"skyline","points":[[0.567219,-0.312854],[0.580571,-0.312854],[0.580571,-0.272915],[0.581031,-0.269587],[0.583333,-0.269587]]},{"kind":"skyline","points":[[0.567219,-0.276243],[0.576888,-0.276243],[0.578729,-0.272915]]},{"kind":"skyline","points":[[0.56814,-0.163083],[0.56814,-0.09319],[0.56768,-0.089862],[0.563996,-0.089862],[0.563996,-0.099847],[0.56814,-0.099847]]},{"kind":"skyline","points":[[0.5686,-0.515876],[0.5686,-0.509219],[0.570902,-0.509219],[0.570902,-0.515876],[0.577348,-0.515876],[0.577348,-0.505891]]},{"kind":"skyline","points":[[0.5686,-0.509219],[0.56768,-0.502563],[0.56768,-0.465952],[0.569521,-0.462624]]},{"kind":"skyline","points":[[0.569061,-0.745524],[0.5686,-0.735539],[0.569521,-0.735539],[0.569521,-0.725554],[0.564917,-0.725554],[0.564457,-0.728882],[0.560773,-0.725554],[0.560773,-0.728882],[0.558011,-0.728882],[0.558471,-0.738867]]},{"kind":"skyline","points":[[0.569982,-0.642348],[0.570902,-0.629035],[0.571363,-0.552486],[0.575506,-0.552486]]},{"kind":"skyline","points":[[0.571363,-0.555814],[0.561234,-0.552486]]},{"kind":"skyline","points":[[0.575967,-0.139786],[0.575967,-0.096519],[0.596225,-0.096519]]},{"kind":"skyline","points":[[0.578269,-0.349464],[0.578729,-0.249617],[0.583333,-0.249617],[0.583333,-0.309525],[0.583794,-0.309525],[0.583794,-0.326167]]},{"kind":"skyline","points":[[0.578269,-0.219663],[0.573204,-0.219663],[0.573665,-0.209678],[0.578269,-0.20635]]},{"kind":"skyline","points":[[0.578729,-0.445983],[0.578729,-0.359449],[0.57965,-0.359449],[0.580571,-0.366105]]},{"kind":"skyline","points":[[0.578729,-0.369434],[0.561234,-0.366105]]},{"kind":"skyline","points":[[0.57965,-0.196366],[0.57919,-0.196366],[0.57919,-0.153099],[0.57965,-0.14977],[0.581031,-0.14977],[0.581492,-0.156427],[0.593923,-0.159755],[0.593002,-0.173068]]},{"kind":"skyline","points":[[0.58011,-0.259602],[0.57965,-0.196366],[0.580571,-0.196366],[0.580571,-0.193037],[0.582873,-0.193037],[0.583333,-0.196366],[0.583333,-0.22632]]},{"kind":"skyline","points":[[0.580571,-0.569127],[0.598987,-0.569127]]},{"kind":"skyline","points":[[0.581952,-0.605738],[0.593462,-0.605738],[0.593923,-0.609066],[0.594843,-0.605738],[0.598987,-0.605738]]},{"kind":"skyline","points":[[0.581952,-0.58244],[0.598987,-0.58244]]},{"kind":"skyline","points":[[0.581952,-0.552486],[0.581952,-0.472609]]},{"kind":"skyline","points":[[0.583333,-0.445983],[0.583333,-0.389403],[0.584254,-0.386075]]},{"kind":"skyline","points":[[0.583794,-0.552486],[0.583794,-0.48925],[0.586096,-0.492578],[0.586096,-0.499235]]},{"kind":"skyline","points":[[0.583794,-0.31951],[0.584715,-0.31951],[0.584715,-0.22632],[0.583333,-0.22632],[0.583333,-0.249617]]},{"kind":"skyline","points":[[0.584254,-0.462624],[0.584254,-0.445983],[0.584715,-0.445983],[0.584715,-0.389403],[0.584254,-0.389403],[0.584254,-0.382746]]},{"kind":"skyline","points":[[0.585175,-0.748852],[0.607735,-0.748852]]},{"kind":"skyline","points":[[0.585175,-0.728882],[0.595764,-0.728882],[0.596225,-0.725554],[0.60175,-0.728882]]},{"kind":"skyline","points":[[0.585175,-0.712241],[0.60175,-0.712241]]},{"kind":"skyline","points":[[0.585175,-0.692272],[0.60221,-0.692272],[0.60267,-0.688944],[0.607735,-0.688944]]},{"kind":"skyline","points":[[0.585175,-0.672302],[0.60267,-0.672302],[0.603131,-0.668974],[0.607735,-0.672302]]},{"kind":"skyline","points":[[0.585635,-0.649005],[0.585635,-0.63902],[0.593923,-0.63902],[0.594383,-0.635692],[0.596225,-0.635692],[0.596685,-0.63902],[0.600829,-0.642348],[0.601289,-0.63902],[0.601289,-0.632364],[0.600829,-0.632364],[0.600829,-0.58244],[0.607735,-0.58244]]},{"kind":"skyline","points":[[0.585635,-0.63902],[0.581952,-0.63902],[0.580571,-0.632364],[0.580571,-0.366105],[0.583333,-0.366105],[0.583333,-0.382746],[0.584715,-0.382746],[0.584715,-0.329495],[0.584254,-0.326167],[0.583333,-0.329495],[0.583333,-0.366105]]},{"kind":"skyline","points":[[0.586096,-0.492578],[0.586096,-0.22632],[0.586556,-0.222991],[0.586556,-0.203022],[0.587937,-0.203022]]},{"kind":"skyline","points":[[0.587477,-0.499235],[0.587937,-0.495906],[0.587937,-0.199694],[0.589319,-0.196366]]},{"kind":"skyline","points":[[0.587937,-0.559143],[0.587937,-0.502563],[0.587477,-0.499235],[0.586096,-0.499235],[0.586096,-0.555814]]},{"kind":"skyline","points":[[0.589319,-0.559143],[0.589319,-0.193037],[0.5907,-0.186381]]},{"kind":"skyline","points":[[0.591621,-0.129801],[0.591621,-0.109832],[0.59116,-0.106503],[0.59116,-0.019969],[0.692449,-0.019969],[0.691989,-0.039939],[0.694291,-0.05658],[0.696133,-0.059908],[0.696593,-0.086534],[0.698435,-0.089862]]},{"kind":"skyline","points":[[0.593002,-0.129801],[0.593002,-0.019969]]},{"kind":"skyline","points":[[0.593923,-0.542501],[0.604972,-0.542501],[0.605433,-0.539173],[0.607735,-0.539173]]},{"kind":"skyline","points":[[0.595304,-0.542501],[0.595304,-0.46928],[0.594843,-0.465952],[0.594843,-0.396059],[0.595304,-0.392731],[0.595304,-0.256274],[0.594843,-0.252945],[0.594843,-0.216335],[0.595304,-0.213007],[0.595304,-0.183053],[0.594843,-0.179724],[0.594843,-0.159755],[0.597606,-0.159755]]},{"kind":"skyline","points":[[0.598987,-0.63902],[0.598987,-0.555814],[0.598066,-0.552486],[0.59116,-0.552486],[0.5907,-0.549158],[0.5907,-0.179724],[0.593002,-0.173068],[0.593002,-0.522532],[0.597606,-0.522532],[0.597606,-0.159755],[0.621087,-0.159755],[0.621547,-0.156427],[0.623849,-0.156427]]},{"kind":"skyline","points":[[0.598987,-0.196366],[0.628453,-0.196366]]},{"kind":"skyline","points":[[0.598987,-0.176396],[0.605893,-0.176396],[0.606354,-0.179724],[0.606814,-0.176396],[0.622468,-0.176396]]},{"kind":"skyline","points":[[0.599908,-0.542501],[0.599448,-0.532517],[0.599908,-0.529189],[0.599908,-0.382746],[0.598987,-0.37609],[0.598987,-0.159755]]},{"kind":"skyline","points":[[0.60175,-0.768821],[0.60175,-0.712241],[0.60267,-0.708913],[0.607735,-0.708913]]},{"kind":"skyline","points":[[0.60175,-0.768821],[0.597606,-0.768821],[0.597145,-0.772149],[0.595304,-0.768821],[0.587937,-0.768821],[0.586096,-0.772149],[0.585175,-0.765493],[0.585175,-0.652333],[0.585635,-0.649005],[0.5907,-0.652333]]},{"kind":"skyline","points":[[0.60175,-0.542501],[0.60221,-0.519204],[0.606814,-0.519204],[0.607735,-0.522532]]},{"kind":"skyline","points":[[0.60267,-0.519204],[0.60267,-0.392731],[0.60221,-0.382746],[0.599908,-0.382746]]},{"kind":"skyline","points":[[0.604972,-0.519204],[0.604972,-0.386075],[0.607735,-0.389403]]},{"kind":"skyline","points":[[0.607735,-0.569127],[0.601289,-0.569127],[0.600829,-0.565799],[0.600829,-0.555814],[0.607735,-0.555814]]},{"kind":"skyline","points":[[0.608195,-0.389403],[0.608195,-0.159755]]},{"kind":"skyline","points":[[0.608195,-0.359449],[0.628913,-0.359449]]},{"kind":"skyline","points":[[0.608195,-0.339479],[0.630295,-0.339479]]},{"kind":"skyline","points":[[0.608195,-0.339479],[0.598987,-0.332823]]},{"kind":"skyline","points":[[0.608195,-0.31951],[0.632597,-0.31951]]},{"kind":"skyline","points":[[0.608195,-0.31951],[0.603591,-0.316182],[0.603131,-0.312854],[0.598987,-0.312854]]},{"kind":"skyline","points":[[0.608195,-0.299541],[0.630295,-0.296212]]},{"kind":"skyline","points":[[0.608195,-0.299541],[0.603131,-0.296212],[0.60267,-0.292884],[0.598987,-0.292884]]},{"kind":"skyline","points":[[0.608195,-0.276243],[0.610037,-0.279571],[0.611878,-0.276243],[0.617403,-0.276243],[0.617864,-0.279571],[0.620166,-0.279571],[0.620626,-0.276243],[0.630295,-0.276243]]},{"kind":"skyline","points":[[0.608195,-0.276243],[0.598987,-0.272915]]},{"kind":"skyline","points":[[0.608195,-0.259602],[0.607274,-0.256274],[0.598987,-0.252945]]},{"kind":"skyline","points":[[0.608195,-0.256274],[0.610037,-0.259602],[0.612339,-0.259602],[0.612799,-0.256274],[0.630295,-0.256274]]},{"kind":"skyline","points":[[0.608195,-0.236304],[0.630295,-0.236304]]},{"kind":"skyline","points":[[0.608195,-0.236304],[0.598987,-0.232976]]},{"kind":"skyline","points":[[0.608195,-0.216335],[0.629374,-0.216335]]},{"kind":"skyline","points":[[0.608195,-0.216335],[0.598987,-0.213007]]},{"kind":"skyline","points":[[0.610497,-0.80876],[0.608195,-0.805432],[0.607735,-0.792119],[0.607735,-0.725554],[0.608195,-0.722226],[0.607735,-0.712241],[0.608195,-0.698928],[0.607735,-0.688944],[0.607735,-0.63902],[0.607274,-0.63902],[0.608195,-0.632364],[0.608195,-0.615723],[0.607735,-0.612394],[0.607735,-0.389403],[0.63628,-0.389403],[0.63674,-0.386075],[0.63674,-0.296212],[0.63628,-0.286228],[0.63674,-0.2829],[0.63674,-0.252945],[0.637201,-0.249617],[0.639042,-0.249617],[0.639503,-0.252945],[0.639503,-0.332823]]},{"kind":"skyline","points":[[0.610497,-0.768821],[0.610958,-0.765493],[0.61326,-0.768821],[0.61326,-0.389403]]},{"kind":"skyline","points":[[0.610958,-0.748852],[0.610497,-0.748852],[0.610497,-0.712241],[0.610958,-0.708913],[0.610958,-0.595753],[0.610497,-0.592425],[0.610958,-0.589097],[0.610958,-0.565799],[0.611878,-0.565799],[0.611878,-0.572456],[0.61326,-0.572456]]},{"kind":"skyline","points":[[0.610958,-0.555814],[0.610958,-0.462624],[0.610497,-0.459296],[0.610497,-0.442655],[0.61326,-0.442655]]},{"kind":"skyline","points":[[0.614641,-0.852027],[0.614641,-0.828729],[0.619245,-0.828729],[0.619705,-0.832058],[0.62523,-0.828729]]},{"kind":"skyline","points":[[0.616022,-0.595753],[0.627072,-0.595753]]},{"kind":"skyline","points":[[0.616022,-0.575784],[0.627072,-0.575784]]},{"kind":"skyline","points":[[0.616022,-0.482593],[0.627072,-0.482593]]},{"kind":"skyline","points":[[0.616483,-0.732211],[0.627072,-0.732211]]},{"kind":"skyline","points":[[0.616483,-0.539173],[0.627072,-0.539173]]},{"kind":"skyline","points":[[0.616483,-0.502563],[0.627072,-0.502563]]},{"kind":"skyline","points":[[0.616483,-0.445983],[0.627072,-0.445983]]},{"kind":"skyline","points":[[0.616483,-0.426013],[0.627072,-0.426013]]},{"kind":"skyline","points":[[0.616943,-0.129801],[0.615101,-0.129801],[0.614641,-0.126473],[0.599448,-0.129801],[0.598987,-0.126473],[0.598987,-0.096519]]},{"kind":"skyline","points":[[0.618785,-0.86534],[0.610958,-0.868668],[0.610497,-0.86534],[0.610497,-0.80876],[0.627993,-0.812088],[0.627993,-0.785462],[0.627072,-0.778806],[0.627532,-0.675631],[0.623849,-0.675631],[0.623849,-0.792119],[0.627993,-0.792119]]},{"kind":"skyline","points":[[0.623849,-0.75218],[0.616943,-0.75218],[0.615562,-0.748852]]},{"kind":"skyline","points":[[0.623849,-0.675631],[0.623849,-0.156427],[0.630295,-0.156427]]},{"kind":"skyline","points":[[0.623849,-0.522532],[0.615562,-0.519204]]},{"kind":"skyline","points":[[0.627072,-0.675631],[0.627072,-0.629035],[0.627532,-0.625707],[0.627072,-0.612394],[0.627072,-0.156427]]},{"kind":"skyline","points":[[0.629834,-0.90195],[0.632136,-0.90195],[0.632136,-0.875325],[0.632597,-0.871996],[0.632136,-0.862012],[0.632136,-0.84537],[0.632597,-0.842042],[0.632597,-0.339479],[0.639503,-0.332823],[0.639963,-0.336151],[0.639503,-0.346136],[0.639503,-0.499235],[0.639963,-0.502563],[0.639963,-0.529189],[0.639503,-0.535845],[0.640884,-0.535845],[0.640884,-0.559143],[0.63582,-0.559143],[0.63582,-0.802103],[0.634438,-0.805432],[0.634438,-0.86534],[0.632597,-0.86534]]},{"kind":"skyline","points":[[0.629834,-0.90195],[0.629374,-0.888637],[0.628453,-0.888637],[0.627993,-0.881981],[0.62523,-0.871996],[0.62523,-0.828729],[0.626611,-0.828729],[0.626611,-0.825401],[0.634438,-0.825401]]},{"kind":"skyline","points":[[0.629834,-0.90195],[0.620626,-0.895294],[0.618785,-0.888637],[0.618785,-0.86534],[0.62523,-0.868668]]},{"kind":"skyline","points":[[0.630295,-0.788791],[0.630295,-0.156427],[0.631676,-0.153099],[0.637661,-0.153099],[0.638122,-0.143114],[0.588398,-0.143114],[0.587937,-0.136457],[0.59116,-0.129801],[0.596225,-0.133129],[0.596685,-0.129801],[0.596225,-0.096519],[0.654696,-0.096519],[0.654696,-0.053252],[0.66989,-0.053252],[0.66989,-0.059908],[0.668969,-0.066565],[0.661142,-0.066565],[0.660681,-0.053252]]},{"kind":"skyline","points":[[0.633057,-0.339479],[0.633057,-0.322838],[0.632597,-0.31951],[0.632597,-0.153099]]},{"kind":"skyline","points":[[0.63582,-0.559143],[0.63582,-0.499235],[0.639503,-0.499235]]},{"kind":"skyline","points":[[0.63628,-0.499235],[0.63628,-0.419357],[0.637661,-0.419357]]},{"kind":"skyline","points":[[0.63628,-0.256274],[0.63582,-0.153099]]},{"kind":"skyline","points":[[0.640424,-0.16974],[0.640424,-0.146442],[0.646869,-0.143114]]},{"kind":"skyline","points":[[0.640884,-0.535845],[0.640884,-0.2829],[0.645028,-0.289556],[0.645028,-0.296212],[0.645488,-0.296212],[0.645028,-0.322838]]},{"kind":"skyline","points":[[0.641344,-0.2829],[0.641344,-0.259602],[0.644567,-0.256274],[0.644567,-0.272915],[0.645488,-0.272915],[0.645488,-0.189709],[0.643186,-0.189709],[0.642726,-0.193037],[0.641344,-0.189709],[0.640884,-0.193037],[0.640884,-0.259602],[0.641344,-0.259602]]},{"kind":"skyline","points":[[0.643186,-0.133129],[0.62477,-0.133129],[0.62477,-0.123145],[0.643186,-0.123145]]},{"kind":"skyline","points":[[0.645028,-0.685615],[0.645488,-0.642348],[0.644107,-0.645677],[0.644107,-0.662318],[0.645028,-0.665646]]},{"kind":"skyline","points":[[0.645028,-0.642348],[0.645028,-0.609066],[0.645488,-0.605738],[0.645488,-0.322838],[0.644107,-0.326167],[0.644107,-0.585768],[0.644567,-0.585768],[0.644107,-0.605738],[0.645028,-0.609066]]},{"kind":"skyline","points":[[0.645948,-0.129801],[0.651473,-0.133129],[0.651013,-0.096519]]},{"kind":"skyline","points":[[0.646869,-0.635692],[0.646869,-0.649005],[0.64779,-0.655661],[0.673112,-0.655661],[0.673573,-0.652333],[0.673573,-0.605738],[0.673112,-0.60241],[0.673573,-0.555814],[0.646869,-0.555814],[0.646869,-0.635692],[0.673573,-0.635692]]},{"kind":"skyline","points":[[0.646869,-0.615723],[0.673573,-0.615723]]},{"kind":"skyline","points":[[0.646869,-0.595753],[0.673112,-0.595753]]},{"kind":"skyline","points":[[0.646869,-0.575784],[0.673112,-0.575784]]},{"kind":"skyline","points":[[0.646869,-0.555814],[0.646869,-0.435998],[0.64733,-0.43267],[0.646869,-0.422685],[0.646869,-0.143114],[0.655157,-0.143114],[0.655157,-0.126473],[0.656538,-0.116488],[0.657459,-0.116488],[0.657459,-0.465952],[0.674494,-0.465952]]},{"kind":"skyline","points":[[0.646869,-0.535845],[0.673112,-0.535845]]},{"kind":"skyline","points":[[0.646869,-0.499235],[0.655617,-0.499235],[0.656077,-0.495906],[0.661142,-0.492578],[0.660681,-0.502563],[0.65884,-0.502563],[0.658379,-0.495906]]},{"kind":"skyline","points":[[0.650092,-0.692272],[0.657919,-0.692272],[0.657919,-0.6956],[0.6593,-0.6956],[0.6593,-0.672302],[0.662983,-0.672302],[0.662983,-0.6956],[0.664365,-0.6956],[0.664365,-0.672302],[0.663904,-0.668974],[0.662983,-0.668974],[0.662983,-0.672302]]},{"kind":"skyline","points":[[0.650092,-0.692272],[0.650092,-0.672302],[0.6593,-0.672302]]},{"kind":"skyline","points":[[0.650092,-0.692272],[0.64733,-0.692272],[0.646869,-0.688944],[0.646869,-0.672302],[0.650092,-0.672302]]},{"kind":"skyline","points":[[0.651473,-0.482593],[0.651473,-0.459296],[0.651013,-0.455968],[0.651473,-0.399388],[0.654696,-0.399388],[0.654696,-0.439326],[0.655157,-0.442655],[0.673573,-0.442655]]},{"kind":"skyline","points":[[0.651934,-0.735539],[0.650092,-0.732211],[0.646869,-0.735539],[0.645948,-0.732211],[0.645488,-0.728882],[0.645488,-0.685615],[0.644567,-0.685615],[0.644107,-0.688944],[0.644107,-0.722226],[0.645488,-0.725554]]},{"kind":"skyline","points":[[0.651934,-0.399388],[0.651473,-0.392731],[0.651473,-0.189709],[0.654236,-0.186381],[0.654236,-0.246289],[0.656077,-0.246289]]},{"kind":"skyline","points":[[0.653775,-0.159755],[0.672192,-0.159755],[0.673573,-0.156427]]},{"kind":"skyline","points":[[0.654236,-0.209678],[0.663444,-0.209678]]},{"kind":"skyline","points":[[0.654696,-0.439326],[0.652855,-0.439326],[0.652855,-0.416029],[0.657459,-0.419357]]},{"kind":"skyline","points":[[0.654696,-0.402716],[0.665746,-0.402716]]},{"kind":"skyline","points":[[0.654696,-0.399388],[0.654696,-0.246289]]},{"kind":"skyline","points":[[0.654696,-0.31951],[0.673573,-0.31951]]},{"kind":"skyline","points":[[0.656077,-0.495906],[0.655157,-0.482593],[0.646869,-0.482593]]},{"kind":"skyline","points":[[0.657459,-0.465952],[0.646869,-0.459296]]},{"kind":"skyline","points":[[0.657459,-0.422685],[0.673573,-0.422685]]},{"kind":"skyline","points":[[0.657459,-0.382746],[0.673573,-0.382746]]},{"kind":"skyline","points":[[0.657459,-0.362777],[0.673573,-0.362777]]},{"kind":"skyline","points":[[0.657459,-0.342808],[0.660681,-0.342808],[0.661142,-0.339479],[0.662523,-0.342808],[0.673573,-0.342808]]},{"kind":"skyline","points":[[0.657459,-0.299541],[0.673573,-0.299541]]},{"kind":"skyline","points":[[0.657459,-0.276243],[0.673573,-0.276243]]},{"kind":"skyline","points":[[0.657459,-0.229648],[0.673573,-0.229648]]},{"kind":"skyline","points":[[0.657459,-0.179724],[0.673573,-0.179724]]},{"kind":"skyline","points":[[0.657459,-0.136457],[0.673573,-0.136457]]},{"kind":"skyline","points":[[0.657459,-0.119816],[0.660681,-0.119816],[0.660681,-0.076549],[0.662523,-0.076549],[0.665285,-0.099847],[0.664825,-0.106503],[0.660681,-0.106503]]},{"kind":"skyline","points":[[0.657459,-0.116488],[0.657919,-0.106503],[0.657919,-0.053252]]},{"kind":"skyline","points":[[0.664365,-0.692272],[0.668508,-0.6956],[0.668508,-0.668974],[0.669429,-0.668974],[0.669429,-0.692272],[0.673112,-0.692272],[0.673112,-0.672302],[0.669429,-0.672302]]},{"kind":"skyline","points":[[0.665746,-0.442655],[0.665746,-0.402716],[0.667127,-0.406044],[0.673573,-0.406044]]},{"kind":"skyline","points":[[0.667127,-0.053252],[0.667127,-0.039939],[0.668969,-0.043267],[0.67081,-0.043267],[0.671271,-0.039939],[0.680018,-0.039939],[0.680939,-0.033282],[0.682781,-0.033282],[0.683241,-0.019969]]},{"kind":"skyline","points":[[0.668048,-0.742195],[0.668969,-0.742195],[0.669429,-0.732211],[0.652394,-0.732211],[0.651934,-0.738867],[0.654696,-0.748852],[0.656077,-0.748852],[0.656077,-0.75218],[0.662063,-0.755508],[0.667587,-0.745524],[0.668048,-0.742195],[0.667587,-0.732211]]},{"kind":"skyline","points":[[0.669429,-0.735539],[0.674494,-0.732211],[0.674954,-0.728882],[0.674954,-0.698928],[0.674494,-0.6956],[0.674494,-0.645677],[0.674954,-0.642348],[0.674954,-0.625707],[0.674494,-0.622379],[0.674494,-0.532517],[0.674954,-0.529189],[0.674954,-0.505891],[0.674494,-0.502563],[0.674494,-0.465952],[0.674954,-0.462624],[0.674954,-0.119816],[0.675875,-0.123145],[0.679098,-0.119816],[0.679098,-0.372762],[0.678637,-0.382746],[0.679098,-0.386075],[0.679098,-0.406044],[0.679558,-0.406044],[0.679558,-0.559143],[0.680018,-0.562471],[0.684162,-0.562471],[0.684162,-0.186381],[0.684622,-0.183053],[0.686464,-0.183053]]},{"kind":"skyline","points":[[0.673112,-0.555814],[0.673573,-0.519204],[0.646869,-0.519204]]},{"kind":"skyline","points":[[0.673112,-0.519204],[0.673112,-0.475937],[0.673573,-0.472609],[0.673573,-0.119816],[0.674954,-0.119816]]},{"kind":"skyline","points":[[0.673112,-0.499235],[0.671731,-0.502563],[0.671271,-0.499235],[0.667127,-0.499235],[0.667587,-0.465952]]},{"kind":"skyline","points":[[0.673573,-0.252945],[0.6593,-0.252945],[0.657459,-0.249617]]},{"kind":"skyline","points":[[0.674033,-0.069893],[0.684162,-0.066565]]},{"kind":"skyline","points":[[0.677256,-0.552486],[0.676796,-0.549158],[0.676796,-0.422685],[0.679558,-0.426013]]},{"kind":"skyline","points":[[0.683702,-0.079878],[0.684162,-0.063236],[0.685083,-0.059908],[0.686004,-0.059908],[0.688306,-0.073221],[0.691989,-0.076549],[0.694751,-0.05658]]},{"kind":"skyline","points":[[0.684162,-0.316182],[0.686464,-0.316182],[0.687385,-0.309525],[0.687385,-0.302869],[0.688766,-0.299541],[0.688766,-0.256274],[0.689227,-0.252945],[0.691989,-0.259602],[0.691989,-0.269587],[0.694291,-0.279571],[0.694751,-0.292884],[0.698435,-0.292884]]},{"kind":"skyline","points":[[0.684622,-0.183053],[0.684162,-0.179724],[0.684162,-0.133129],[0.68232,-0.126473],[0.68232,-0.11316],[0.68186,-0.109832],[0.68186,-0.103175],[0.682781,-0.099847],[0.682781,-0.079878],[0.684622,-0.083206]]},{"kind":"skyline","points":[[0.687385,-0.286228],[0.686924,-0.276243],[0.686924,-0.199694]]},{"kind":"skyline","points":[[0.689227,-0.252945],[0.688766,-0.249617],[0.688766,-0.179724],[0.689227,-0.166412],[0.691529,-0.166412],[0.691529,-0.159755],[0.690608,-0.166412]]},{"kind":"skyline","points":[[0.691068,-0.159755],[0.691068,-0.156427],[0.689687,-0.156427],[0.688306,-0.143114],[0.686464,-0.146442],[0.685083,-0.143114],[0.685543,-0.136457]]},{"kind":"skyline","points":[[0.692449,-0.023298],[0.696593,-0.023298],[0.697053,-0.019969],[0.707182,-0.023298]]},{"kind":"skyline","points":[[0.696593,-0.069893],[0.698435,-0.073221],[0.699355,-0.069893],[0.701197,-0.073221],[0.707182,-0.069893]]},{"kind":"skyline","points":[[0.698435,-0.193037],[0.698435,-0.089862],[0.703039,-0.089862],[0.703499,-0.096519],[0.705801,-0.099847],[0.705801,-0.109832],[0.706262,-0.109832]]},{"kind":"skyline","points":[[0.701197,-0.193037],[0.701197,-0.089862]]},{"kind":"skyline","points":[[0.70488,-0.096519],[0.707182,-0.079878],[0.707182,-0.066565],[0.707643,-0.063236],[0.708564,-0.063236],[0.709024,-0.069893]]},{"kind":"skyline","points":[[0.706262,-0.961858],[0.705801,-0.948546],[0.708103,-0.941889],[0.708103,-0.925248],[0.707182,-0.928576],[0.705801,-0.925248],[0.706262,-0.888637],[0.725599,-0.888637],[0.726059,-0.885309],[0.730203,-0.885309]]},{"kind":"skyline","points":[[0.706262,-0.848699],[0.705801,-0.84537],[0.706262,-0.832058],[0.705801,-0.795447],[0.706262,-0.792119],[0.709484,-0.792119],[0.709945,-0.795447],[0.728361,-0.795447],[0.728361,-0.792119],[0.732965,-0.792119]]},{"kind":"skyline","points":[[0.706262,-0.792119],[0.705801,-0.788791],[0.705801,-0.775478],[0.706262,-0.772149],[0.709024,-0.772149],[0.709484,-0.775478],[0.732965,-0.775478]]},{"kind":"skyline","points":[[0.706262,-0.772149],[0.705801,-0.768821],[0.706262,-0.755508],[0.706722,-0.758836],[0.728821,-0.758836],[0.729282,-0.755508],[0.732965,-0.755508]]},{"kind":"skyline","points":[[0.706262,-0.738867],[0.705801,-0.735539],[0.706262,-0.722226],[0.723757,-0.722226]]},{"kind":"skyline","points":[[0.706262,-0.722226],[0.706262,-0.708913],[0.705801,-0.705585],[0.706262,-0.629035],[0.714549,-0.629035],[0.715009,-0.625707],[0.714549,-0.619051],[0.714549,-0.196366],[0.71639,-0.196366]]},{"kind":"skyline","points":[[0.706262,-0.708913],[0.708103,-0.708913],[0.708564,-0.705585],[0.717772,-0.705585],[0.718232,-0.702257],[0.720074,-0.705585],[0.722836,-0.702257],[0.723757,-0.705585]]},{"kind":"skyline","points":[[0.706262,-0.629035],[0.70488,-0.625707],[0.70442,-0.619051],[0.701657,-0.619051],[0.701197,-0.615723],[0.701197,-0.465952],[0.701657,-0.462624],[0.701657,-0.302869],[0.701197,-0.299541],[0.701657,-0.266258],[0.701197,-0.26293],[0.701197,-0.232976],[0.701657,-0.229648],[0.701657,-0.193037],[0.698435,-0.193037],[0.698435,-0.445983],[0.698895,-0.449311],[0.698435,-0.475937],[0.698895,-0.475937],[0.699355,-0.485922],[0.701197,-0.48925]]},{"kind":"skyline","points":[[0.706262,-0.232976],[0.706262,-0.109832],[0.708103,-0.109832]]},{"kind":"skyline","points":[[0.706722,-0.881981],[0.706262,-0.881981],[0.706262,-0.868668],[0.705801,-0.86534],[0.705801,-0.852027],[0.706262,-0.848699],[0.732965,-0.848699],[0.732965,-0.881981]]},{"kind":"skyline","points":[[0.706722,-0.599081],[0.706722,-0.54583],[0.706262,-0.542501],[0.706262,-0.505891],[0.706722,-0.502563],[0.706262,-0.492578],[0.706262,-0.239633]]},{"kind":"skyline","points":[[0.707643,-0.881981],[0.707643,-0.86534],[0.709945,-0.86534],[0.710405,-0.868668],[0.731584,-0.868668],[0.731584,-0.862012],[0.730203,-0.862012],[0.730203,-0.748852],[0.730663,-0.738867],[0.732965,-0.738867],[0.732965,-0.822073],[0.731584,-0.822073],[0.731584,-0.828729],[0.732965,-0.828729],[0.732965,-0.848699]]},{"kind":"skyline","points":[[0.708103,-0.965187],[0.728821,-0.965187]]},{"kind":"skyline","points":[[0.708103,-0.828729],[0.707643,-0.828729],[0.708103,-0.80876],[0.709484,-0.812088],[0.732965,-0.812088]]},{"kind":"skyline","points":[[0.708103,-0.758836],[0.708103,-0.748852],[0.707182,-0.735539],[0.709484,-0.735539],[0.709945,-0.758836]]},{"kind":"skyline","points":[[0.708103,-0.449311],[0.708103,-0.109832],[0.709945,-0.106503]]},{"kind":"skyline","points":[[0.709024,-0.668974],[0.709024,-0.655661],[0.723757,-0.65899]]},{"kind":"skyline","points":[[0.709484,-1.021767],[0.706262,-1.021767],[0.705801,-1.018438],[0.705801,-1.005125],[0.706262,-1.001797],[0.705801,-0.965187],[0.706262,-0.961858],[0.708103,-0.961858],[0.708103,-0.981828],[0.732965,-0.981828]]},{"kind":"skyline","points":[[0.709484,-0.832058],[0.723757,-0.832058]]},{"kind":"skyline","points":[[0.709484,-0.738867],[0.728821,-0.738867]]},{"kind":"skyline","points":[[0.709945,-0.692272],[0.730203,-0.692272]]},{"kind":"skyline","points":[[0.709945,-0.612394],[0.709945,-0.60241],[0.708103,-0.60241],[0.708103,-0.599081],[0.703499,-0.595753],[0.702578,-0.60241]]},{"kind":"skyline","points":[[0.711326,-0.579112],[0.711326,-0.585768],[0.712707,-0.589097],[0.712707,-0.575784],[0.713168,-0.572456],[0.712707,-0.562471],[0.711326,-0.562471],[0.711326,-0.579112],[0.712707,-0.579112]]},{"kind":"skyline","points":[[0.711326,-0.562471],[0.711326,-0.502563],[0.712707,-0.502563],[0.712707,-0.52586],[0.713168,-0.529189],[0.713168,-0.54583],[0.712707,-0.549158],[0.713168,-0.559143],[0.712707,-0.562471]]},{"kind":"skyline","points":[[0.711326,-0.479265],[0.711326,-0.073221]]},{"kind":"skyline","points":[[0.711786,-0.502563],[0.711786,-0.495906],[0.713168,-0.492578],[0.712707,-0.479265],[0.711326,-0.479265],[0.711326,-0.495906],[0.711786,-0.495906]]},{"kind":"skyline","points":[[0.712707,-0.911935],[0.732965,-0.911935]]},{"kind":"skyline","points":[[0.712707,-0.692272],[0.712707,-0.675631],[0.732965,-0.675631]]},{"kind":"skyline","points":[[0.712707,-0.442655],[0.713168,-0.439326],[0.712707,-0.426013],[0.712707,-0.389403],[0.713168,-0.386075],[0.712707,-0.37609],[0.713168,-0.372762],[0.712707,-0.359449],[0.713168,-0.342808],[0.712707,-0.339479],[0.713168,-0.326167],[0.712707,-0.322838]]},{"kind":"skyline","points":[[0.712707,-0.229648],[0.713168,-0.22632],[0.712707,-0.213007],[0.713168,-0.20635],[0.712707,-0.196366],[0.712707,-0.096519],[0.713168,-0.09319],[0.713168,-0.073221]]},{"kind":"skyline","points":[[0.713168,-0.309525],[0.712707,-0.306197],[0.713168,-0.296212],[0.712707,-0.286228],[0.713168,-0.232976],[0.711326,-0.229648]]},{"kind":"skyline","points":[[0.714088,-1.041736],[0.714088,-1.051721],[0.71547,-1.051721],[0.71593,-1.041736],[0.722836,-1.041736],[0.723297,-1.038408],[0.723297,-1.021767],[0.728821,-1.021767],[0.728821,-1.038408],[0.729742,-1.038408],[0.729742,-1.021767],[0.730203,-1.021767],[0.730203,-0.881981],[0.732965,-0.881981],[0.732965,-1.021767],[0.731584,-1.021767],[0.731584,-1.001797],[0.732965,-1.001797]]},{"kind":"skyline","points":[[0.714088,-1.041736],[0.709945,-1.038408],[0.709484,-1.03508],[0.709484,-1.021767],[0.723297,-1.021767]]},{"kind":"skyline","points":[[0.715009,-0.166412],[0.714549,-0.163083],[0.714549,-0.109832],[0.71593,-0.109832],[0.71593,-0.106503],[0.715009,-0.103175],[0.715009,-0.109832]]},{"kind":"skyline","points":[[0.715009,-0.103175],[0.714549,-0.099847],[0.715009,-0.073221],[0.716851,-0.073221],[0.717311,-0.076549],[0.717311,-0.103175]]},{"kind":"skyline","points":[[0.71639,-1.008454],[0.71639,-1.001797],[0.723757,-1.001797]]},{"kind":"skyline","points":[[0.719153,-0.655661],[0.719153,-0.63902],[0.728821,-0.63902]]},{"kind":"skyline","points":[[0.719613,-0.63902],[0.718692,-0.612394],[0.719153,-0.106503],[0.717311,-0.103175],[0.717311,-0.406044],[0.717772,-0.409372],[0.717311,-0.419357],[0.717311,-0.426013],[0.717772,-0.426013],[0.717772,-0.439326],[0.717311,-0.442655],[0.717311,-0.622379],[0.719153,-0.625707]]},{"kind":"skyline","points":[[0.719613,-0.629035],[0.722376,-0.629035],[0.722376,-0.625707],[0.723757,-0.625707],[0.723757,-0.622379],[0.732965,-0.622379]]},{"kind":"skyline","points":[[0.720074,-0.948546],[0.720534,-0.928576],[0.716851,-0.928576],[0.71639,-0.931904],[0.71547,-0.928576],[0.707643,-0.931904],[0.707182,-0.928576]]},{"kind":"skyline","points":[[0.720074,-0.948546],[0.708564,-0.945217]]},{"kind":"skyline","points":[[0.723297,-1.001797],[0.723757,-0.991813],[0.723757,-0.918591]]},{"kind":"skyline","points":[[0.723757,-1.021767],[0.723757,-1.001797],[0.731584,-1.001797]]},{"kind":"skyline","points":[[0.723757,-0.848699],[0.723757,-0.832058],[0.731584,-0.828729]]},{"kind":"skyline","points":[[0.723757,-0.758836],[0.723757,-0.722226],[0.732965,-0.722226],[0.732965,-0.738867]]},{"kind":"skyline","points":[[0.723757,-0.692272],[0.723757,-0.655661],[0.725599,-0.65899],[0.732965,-0.65899]]},{"kind":"skyline","points":[[0.724217,-0.622379],[0.724217,-0.535845],[0.724678,-0.532517],[0.724678,-0.479265],[0.724217,-0.475937],[0.724217,-0.232976],[0.725599,-0.229648],[0.725599,-0.222991],[0.724217,-0.219663],[0.724217,-0.116488],[0.724678,-0.11316],[0.727901,-0.11316],[0.730203,-0.106503],[0.730663,-0.119816],[0.730663,-0.31951],[0.731123,-0.332823],[0.731584,-0.336151],[0.735727,-0.336151],[0.735727,-0.339479],[0.736648,-0.339479],[0.736648,-0.37609],[0.737109,-0.379418],[0.742634,-0.379418]]},{"kind":"skyline","points":[[0.724217,-0.589097],[0.72698,-0.589097],[0.72744,-0.585768],[0.732965,-0.589097]]},{"kind":"skyline","points":[[0.724217,-0.569127],[0.732965,-0.569127]]},{"kind":"skyline","points":[[0.724217,-0.43267],[0.725599,-0.43267],[0.725599,-0.416029],[0.726059,-0.412701],[0.725599,-0.399388],[0.725599,-0.366105],[0.726059,-0.356121],[0.724217,-0.352792]]},{"kind":"skyline","points":[[0.724678,-0.515876],[0.732965,-0.515876]]},{"kind":"skyline","points":[[0.724678,-0.499235],[0.732965,-0.499235]]},{"kind":"skyline","points":[[0.724678,-0.11316],[0.724217,-0.109832],[0.724217,-0.09319],[0.725599,-0.089862],[0.72744,-0.076549],[0.728361,-0.076549],[0.729742,-0.09319],[0.731584,-0.09319]]},{"kind":"skyline","points":[[0.726059,-0.039939],[0.722836,-0.036611],[0.721915,-0.043267],[0.720074,-0.046595],[0.719153,-0.05658],[0.718232,-0.05658],[0.713628,-0.043267],[0.712247,-0.046595],[0.710866,-0.043267],[0.709484,-0.033282],[0.707643,-0.033282],[0.707182,-0.023298],[0.736188,-0.023298],[0.736648,-0.019969],[0.737109,-0.029954],[0.736188,-0.033282],[0.734807,-0.029954],[0.732965,-0.033282],[0.731584,-0.023298]]},{"kind":"skyline","points":[[0.727901,-0.479265],[0.727901,-0.462624],[0.72744,-0.459296],[0.72744,-0.236304],[0.730663,-0.236304]]},{"kind":"skyline","points":[[0.727901,-0.236304],[0.727901,-0.11316]]},{"kind":"skyline","points":[[0.728361,-0.535845],[0.728361,-0.529189],[0.727901,-0.529189],[0.728361,-0.475937],[0.729282,-0.475937]]},{"kind":"skyline","points":[[0.728821,-0.692272],[0.728821,-0.63902],[0.732965,-0.63902]]},{"kind":"skyline","points":[[0.728821,-0.629035],[0.728821,-0.552486],[0.732965,-0.552486]]},{"kind":"skyline","points":[[0.729742,-0.472609],[0.729742,-0.356121],[0.730663,-0.356121],[0.730663,-0.362777],[0.729742,-0.362777]]},{"kind":"skyline","points":[[0.730203,-0.738867],[0.730203,-0.472609],[0.729282,-0.472609],[0.729282,-0.479265],[0.730203,-0.479265]]},{"kind":"skyline","points":[[0.731123,-0.322838],[0.737569,-0.322838],[0.737569,-0.123145],[0.737109,-0.119816],[0.737109,-0.086534],[0.738029,-0.076549],[0.738029,-0.063236],[0.73895,-0.05658],[0.741713,-0.05658],[0.741713,-0.059908],[0.743554,-0.066565],[0.746317,-0.063236]]},{"kind":"skyline","points":[[0.732965,-0.722226],[0.732965,-0.416029],[0.742634,-0.416029],[0.742634,-0.379418],[0.744475,-0.379418],[0.744475,-0.392731],[0.742634,-0.392731]]},{"kind":"skyline","points":[[0.732965,-0.322838],[0.732965,-0.146442],[0.732505,-0.143114],[0.732505,-0.129801],[0.730663,-0.126473]]},{"kind":"skyline","points":[[0.735267,-0.322838],[0.735267,-0.096519],[0.736188,-0.089862],[0.737109,-0.089862]]},{"kind":"skyline","points":[[0.736648,-0.342808],[0.739871,-0.342808],[0.740331,-0.339479],[0.741252,-0.339479],[0.741252,-0.342808],[0.744936,-0.342808]]},{"kind":"skyline","points":[[0.737109,-0.023298],[0.750921,-0.019969]]},{"kind":"skyline","points":[[0.73895,-0.31951],[0.73895,-0.086534]]},{"kind":"skyline","points":[[0.740792,-0.339479],[0.741252,-0.332823],[0.742634,-0.329495],[0.742634,-0.322838],[0.743554,-0.322838],[0.743554,-0.089862],[0.740331,-0.089862],[0.740331,-0.322838],[0.742634,-0.322838]]},{"kind":"skyline","points":[[0.744475,-0.379418],[0.744936,-0.342808],[0.748158,-0.339479]]},{"kind":"skyline","points":[[0.744936,-0.362777],[0.760129,-0.362777]]},{"kind":"skyline","points":[[0.745396,-0.316182],[0.745396,-0.296212],[0.744936,-0.296212],[0.744936,-0.239633],[0.745396,-0.236304],[0.744936,-0.193037],[0.748158,-0.193037]]},{"kind":"skyline","points":[[0.745396,-0.193037],[0.745396,-0.163083],[0.744936,-0.159755],[0.745396,-0.139786],[0.744936,-0.126473],[0.746777,-0.129801]]},{"kind":"skyline","points":[[0.748158,-0.326167],[0.76151,-0.326167]]},{"kind":"skyline","points":[[0.748158,-0.289556],[0.773481,-0.289556],[0.773941,-0.286228],[0.779006,-0.286228]]},{"kind":"skyline","points":[[0.748158,-0.272915],[0.76151,-0.272915]]},{"kind":"skyline","points":[[0.748158,-0.236304],[0.760129,-0.236304]]},{"kind":"skyline","points":[[0.748158,-0.216335],[0.774862,-0.216335]]},{"kind":"skyline","points":[[0.748158,-0.199694],[0.760129,-0.199694]]},{"kind":"skyline","points":[[0.748158,-0.166412],[0.762431,-0.166412]]},{"kind":"skyline","points":[[0.748158,-0.14977],[0.756906,-0.14977]]},{"kind":"skyline","points":[[0.748158,-0.133129],[0.774862,-0.133129]]},{"kind":"skyline","points":[[0.748158,-0.116488],[0.76151,-0.116488]]},{"kind":"skyline","points":[[0.748158,-0.099847],[0.762431,-0.099847]]},{"kind":"skyline","points":[[0.750921,-0.485922],[0.757827,-0.485922],[0.758287,-0.48925],[0.762431,-0.485922]]},{"kind":"skyline","points":[[0.760129,-0.485922],[0.760129,-0.066565],[0.757827,-0.069893],[0.756906,-0.079878],[0.755525,-0.079878],[0.755525,-0.076549],[0.74954,-0.079878],[0.748158,-0.076549]]},{"kind":"skyline","points":[[0.760129,-0.455968],[0.748158,-0.452639]]},{"kind":"skyline","points":[[0.760129,-0.435998],[0.750921,-0.435998],[0.75046,-0.43267],[0.748158,-0.43267]]},{"kind":"skyline","points":[[0.760129,-0.419357],[0.748158,-0.416029]]},{"kind":"skyline","points":[[0.760129,-0.402716],[0.758287,-0.402716],[0.757827,-0.399388],[0.748158,-0.399388]]},{"kind":"skyline","points":[[0.760129,-0.382746],[0.774862,-0.382746]]},{"kind":"skyline","points":[[0.760129,-0.382746],[0.748158,-0.379418]]},{"kind":"skyline","points":[[0.760129,-0.346136],[0.748158,-0.342808]]},{"kind":"skyline","points":[[0.760129,-0.309525],[0.748158,-0.306197]]},{"kind":"skyline","points":[[0.760129,-0.256274],[0.748158,-0.252945]]},{"kind":"skyline","points":[[0.76105,-0.399388],[0.76151,-0.392731],[0.76151,-0.342808],[0.760129,-0.342808]]},{"kind":"skyline","points":[[0.76151,-0.532517],[0.76105,-0.542501],[0.756446,-0.542501],[0.755525,-0.535845],[0.755525,-0.515876],[0.751381,-0.512547],[0.750921,-0.509219],[0.750921,-0.482593],[0.748619,-0.482593],[0.748158,-0.479265],[0.748158,-0.073221],[0.747238,-0.073221],[0.746317,-0.066565],[0.746317,-0.05658],[0.746777,-0.05658],[0.747238,-0.046595],[0.748158,-0.046595],[0.748158,-0.039939],[0.749079,-0.033282],[0.750921,-0.029954],[0.750921,-0.019969],[0.766575,-0.019969],[0.766575,-0.026626],[0.765654,-0.033282],[0.764273,-0.039939],[0.76151,-0.043267],[0.760589,-0.049923],[0.760589,-0.05658],[0.76151,-0.059908],[0.76151,-0.069893],[0.762431,-0.069893],[0.762431,-0.063236],[0.765654,-0.066565],[0.767035,-0.05658],[0.767956,-0.05658],[0.767956,-0.063236],[0.770718,-0.063236],[0.771639,-0.069893],[0.771639,-0.083206],[0.773481,-0.079878],[0.773481,-0.073221],[0.771639,-0.073221]]},{"kind":"skyline","points":[[0.76151,-0.532517],[0.765193,-0.532517],[0.765654,-0.529189],[0.765654,-0.502563],[0.758748,-0.505891],[0.758287,-0.502563],[0.750921,-0.499235]]},{"kind":"skyline","points":[[0.76151,-0.505891],[0.76151,-0.445983],[0.762431,-0.445983],[0.762431,-0.485922],[0.763812,-0.48925],[0.765193,-0.485922],[0.774401,-0.485922],[0.774401,-0.482593],[0.788214,-0.482593]]},{"kind":"skyline","points":[[0.76151,-0.419357],[0.76151,-0.399388],[0.774862,-0.399388]]},{"kind":"skyline","points":[[0.76151,-0.346136],[0.773481,-0.346136],[0.774862,-0.342808]]},{"kind":"skyline","points":[[0.76151,-0.309525],[0.76151,-0.272915],[0.77302,-0.272915],[0.774862,-0.269587]]},{"kind":"skyline","points":[[0.76151,-0.236304],[0.77302,-0.236304],[0.774862,-0.232976]]},{"kind":"skyline","points":[[0.76151,-0.166412],[0.76151,-0.116488],[0.774862,-0.116488]]},{"kind":"skyline","points":[[0.76151,-0.099847],[0.76151,-0.079878],[0.770258,-0.079878]]},{"kind":"skyline","points":[[0.761971,-0.445983],[0.761971,-0.419357],[0.77302,-0.419357],[0.774862,-0.416029]]},{"kind":"skyline","points":[[0.761971,-0.435998],[0.774862,-0.435998]]},{"kind":"skyline","points":[[0.761971,-0.329495],[0.761971,-0.309525],[0.77302,-0.309525],[0.774862,-0.306197]]},{"kind":"skyline","points":[[0.761971,-0.179724],[0.761971,-0.163083],[0.762431,-0.166412],[0.77302,-0.166412],[0.773481,-0.163083],[0.782689,-0.166412],[0.783149,-0.163083],[0.785451,-0.163083]]},{"kind":"skyline","points":[[0.761971,-0.116488],[0.761971,-0.096519],[0.762431,-0.099847],[0.774862,-0.099847]]},{"kind":"skyline","points":[[0.762431,-0.419357],[0.762431,-0.326167],[0.785912,-0.326167]]},{"kind":"skyline","points":[[0.762431,-0.366105],[0.764273,-0.366105],[0.764733,-0.362777],[0.775322,-0.362777]]},{"kind":"skyline","points":[[0.762431,-0.249617],[0.762431,-0.179724],[0.747238,-0.179724]]},{"kind":"skyline","points":[[0.762431,-0.199694],[0.774862,-0.199694]]},{"kind":"skyline","points":[[0.762431,-0.183053],[0.774862,-0.183053]]},{"kind":"skyline","points":[[0.762431,-0.14977],[0.778545,-0.14977],[0.779006,-0.146442],[0.779926,-0.14977]]},{"kind":"skyline","points":[[0.765654,-0.485922],[0.765654,-0.066565]]},{"kind":"skyline","points":[[0.765654,-0.472609],[0.779466,-0.46928],[0.779926,-0.465952],[0.78361,-0.46928]]},{"kind":"skyline","points":[[0.765654,-0.455968],[0.767495,-0.452639],[0.774862,-0.452639]]},{"kind":"skyline","points":[[0.765654,-0.252945],[0.774862,-0.252945]]},{"kind":"skyline","points":[[0.770258,-0.033282],[0.770258,-0.019969],[0.781768,-0.019969],[0.782228,-0.026626],[0.781308,-0.033282],[0.778085,-0.033282],[0.777624,-0.019969]]},{"kind":"skyline","points":[[0.771179,-0.485922],[0.771179,-0.083206],[0.771639,-0.083206]]},{"kind":"skyline","points":[[0.772099,-0.878653],[0.788214,-0.878653]]},{"kind":"skyline","points":[[0.772099,-0.84537],[0.771639,-0.842042],[0.772099,-0.828729],[0.772099,-0.815416],[0.771639,-0.815416],[0.771639,-0.792119],[0.772099,-0.788791],[0.771639,-0.75218],[0.772099,-0.738867],[0.77302,-0.738867],[0.773481,-0.818745],[0.780847,-0.818745]]},{"kind":"skyline","points":[[0.772099,-0.778806],[0.779006,-0.778806],[0.780847,-0.775478]]},{"kind":"skyline","points":[[0.772099,-0.535845],[0.772099,-0.522532],[0.77256,-0.519204],[0.77302,-0.522532],[0.779466,-0.522532]]},{"kind":"skyline","points":[[0.77256,-0.945217],[0.77302,-0.931904],[0.788214,-0.931904]]},{"kind":"skyline","points":[[0.77256,-0.938561],[0.772099,-0.938561],[0.772099,-0.928576],[0.771639,-0.928576],[0.772099,-0.90195],[0.78361,-0.90195]]},{"kind":"skyline","points":[[0.77256,-0.90195],[0.77256,-0.885309],[0.775783,-0.891966],[0.78361,-0.891966]]},{"kind":"skyline","points":[[0.77256,-0.885309],[0.772099,-0.885309],[0.772099,-0.871996],[0.771639,-0.871996],[0.771639,-0.848699],[0.772099,-0.84537],[0.77302,-0.84537],[0.77302,-0.862012],[0.788214,-0.862012]]},{"kind":"skyline","points":[[0.77256,-0.728882],[0.771639,-0.725554],[0.771639,-0.65899],[0.77256,-0.652333],[0.77302,-0.652333],[0.77302,-0.728882]]},{"kind":"skyline","points":[[0.77256,-0.652333],[0.77302,-0.63902],[0.780847,-0.63902]]},{"kind":"skyline","points":[[0.77256,-0.645677],[0.772099,-0.645677],[0.772099,-0.632364],[0.771639,-0.632364],[0.771639,-0.609066],[0.77256,-0.60241],[0.77302,-0.605738],[0.788214,-0.605738]]},{"kind":"skyline","points":[[0.77256,-0.63902],[0.77302,-0.619051],[0.773481,-0.622379],[0.788214,-0.622379]]},{"kind":"skyline","points":[[0.77256,-0.60241],[0.77256,-0.575784],[0.77302,-0.575784],[0.77302,-0.569127],[0.780847,-0.569127]]},{"kind":"skyline","points":[[0.77256,-0.592425],[0.780847,-0.592425]]},{"kind":"skyline","points":[[0.77256,-0.58244],[0.782228,-0.58244]]},{"kind":"skyline","points":[[0.77256,-0.575784],[0.772099,-0.575784],[0.772099,-0.562471],[0.771639,-0.562471],[0.771639,-0.539173],[0.772099,-0.535845],[0.773481,-0.535845],[0.773481,-0.552486],[0.78361,-0.552486]]},{"kind":"skyline","points":[[0.77256,-0.519204],[0.77256,-0.499235],[0.779006,-0.499235],[0.780847,-0.495906],[0.780847,-0.512547],[0.781308,-0.512547]]},{"kind":"skyline","points":[[0.77302,-0.965187],[0.788214,-0.965187]]},{"kind":"skyline","points":[[0.77302,-0.951874],[0.775322,-0.951874],[0.775783,-0.948546],[0.788214,-0.948546]]},{"kind":"skyline","points":[[0.77302,-0.848699],[0.788214,-0.848699]]},{"kind":"skyline","points":[[0.77302,-0.715569],[0.788214,-0.715569]]},{"kind":"skyline","points":[[0.77302,-0.702257],[0.78361,-0.702257]]},{"kind":"skyline","points":[[0.77302,-0.685615],[0.788214,-0.685615]]},{"kind":"skyline","points":[[0.773481,-0.931904],[0.773481,-0.915263],[0.788214,-0.915263]]},{"kind":"skyline","points":[[0.773481,-0.805432],[0.78361,-0.805432]]},{"kind":"skyline","points":[[0.773481,-0.792119],[0.78361,-0.792119]]},{"kind":"skyline","points":[[0.774862,-0.482593],[0.774862,-0.372762],[0.776703,-0.37609],[0.779466,-0.372762],[0.779466,-0.416029],[0.780847,-0.419357]]},{"kind":"skyline","points":[[0.774862,-0.449311],[0.78407,-0.449311]]},{"kind":"skyline","points":[[0.774862,-0.312854],[0.785451,-0.312854],[0.785912,-0.309525],[0.785451,-0.296212],[0.785912,-0.286228],[0.786832,-0.286228],[0.786832,-0.289556],[0.790516,-0.289556]]},{"kind":"skyline","points":[[0.774862,-0.26293],[0.786832,-0.26293]]},{"kind":"skyline","points":[[0.775322,-0.372762],[0.775322,-0.356121],[0.774862,-0.352792],[0.774862,-0.076549],[0.775322,-0.073221],[0.776703,-0.073221],[0.777624,-0.066565],[0.779466,-0.063236],[0.779926,-0.073221],[0.780847,-0.079878],[0.781768,-0.079878],[0.781768,-0.083206],[0.783149,-0.086534],[0.787293,-0.083206],[0.786832,-0.089862],[0.786832,-0.209678],[0.788214,-0.209678],[0.788214,-0.213007],[0.792818,-0.213007]]},{"kind":"skyline","points":[[0.778085,-0.998469],[0.778085,-1.018438],[0.778545,-1.021767],[0.78361,-1.021767],[0.78361,-0.735539],[0.784991,-0.735539],[0.784991,-0.668974],[0.78361,-0.668974],[0.78361,-0.728882],[0.788214,-0.728882],[0.788214,-0.998469],[0.77302,-0.998469],[0.77302,-0.945217],[0.77256,-0.945217],[0.771639,-0.951874],[0.771639,-0.975171],[0.772099,-0.975171],[0.771639,-0.991813],[0.77302,-0.995141]]},{"kind":"skyline","points":[[0.779466,-0.296212],[0.779006,-0.286228],[0.779926,-0.279571],[0.780847,-0.286228],[0.785912,-0.286228]]},{"kind":"skyline","points":[[0.779926,-0.279571],[0.780387,-0.242961],[0.78453,-0.242961]]},{"kind":"skyline","points":[[0.779926,-0.242961],[0.779926,-0.22632],[0.789134,-0.22632]]},{"kind":"skyline","points":[[0.779926,-0.189709],[0.779926,-0.14977],[0.782228,-0.143114],[0.782228,-0.119816],[0.782689,-0.11316],[0.785451,-0.11316]]},{"kind":"skyline","points":[[0.780387,-0.22632],[0.780387,-0.189709],[0.774862,-0.189709]]},{"kind":"skyline","points":[[0.780847,-0.998469],[0.780847,-0.522532],[0.781308,-0.522532],[0.781308,-0.512547],[0.788214,-0.512547],[0.788214,-0.728882]]},{"kind":"skyline","points":[[0.780847,-0.495906],[0.780847,-0.419357],[0.782228,-0.409372],[0.786372,-0.409372]]},{"kind":"skyline","points":[[0.782228,-0.023298],[0.783149,-0.019969],[0.793278,-0.019969]]},{"kind":"skyline","points":[[0.78361,-0.668974],[0.78361,-0.46928],[0.784991,-0.465952],[0.784991,-0.555814],[0.78361,-0.555814]]},{"kind":"skyline","points":[[0.78361,-0.449311],[0.78361,-0.379418],[0.784991,-0.369434],[0.784991,-0.356121],[0.785912,-0.349464],[0.785912,-0.326167],[0.791436,-0.326167]]},{"kind":"skyline","points":[[0.78361,-0.435998],[0.782228,-0.43267],[0.774862,-0.43267]]},{"kind":"skyline","points":[[0.784991,-0.605738],[0.784991,-0.569127],[0.785451,-0.565799],[0.788214,-0.565799]]},{"kind":"skyline","points":[[0.785912,-0.209678],[0.785451,-0.209678],[0.785451,-0.11316],[0.786832,-0.11316]]},{"kind":"skyline","points":[[0.786372,-0.286228],[0.786832,-0.236304],[0.785451,-0.236304],[0.785912,-0.269587],[0.786372,-0.269587]]},{"kind":"skyline","points":[[0.786832,-0.90195],[0.784991,-0.90195],[0.784991,-0.762165],[0.780847,-0.762165]]},{"kind":"skyline","points":[[0.788214,-0.512547],[0.788214,-0.366105],[0.790976,-0.362777],[0.791436,-0.326167],[0.792357,-0.326167],[0.792357,-0.306197],[0.792818,-0.302869],[0.792818,-0.209678],[0.794659,-0.209678],[0.79512,-0.236304],[0.797882,-0.236304],[0.797882,-0.269587],[0.805249,-0.272915],[0.805249,-0.389403],[0.805709,-0.392731],[0.828729,-0.392731],[0.828729,-0.509219]]},{"kind":"skyline","points":[[0.790055,-0.043267],[0.793278,-0.029954],[0.793278,-0.019969],[0.819521,-0.019969]]},{"kind":"skyline","points":[[0.794659,-0.209678],[0.794659,-0.166412],[0.79512,-0.163083],[0.794659,-0.129801],[0.79512,-0.119816],[0.794659,-0.116488],[0.794659,-0.096519],[0.793278,-0.096519]]},{"kind":"skyline","points":[[0.79558,-0.492578],[0.79558,-0.422685],[0.796501,-0.422685],[0.796501,-0.429342],[0.79558,-0.429342]]},{"kind":"skyline","points":[[0.79558,-0.406044],[0.79558,-0.379418],[0.796501,-0.379418],[0.796501,-0.386075],[0.797422,-0.386075],[0.797422,-0.399388]]},{"kind":"skyline","points":[[0.79558,-0.379418],[0.79512,-0.379418],[0.79512,-0.352792],[0.796501,-0.352792],[0.796501,-0.346136],[0.803407,-0.346136],[0.803407,-0.342808],[0.805249,-0.342808]]},{"kind":"skyline","points":[[0.79558,-0.336151],[0.79512,-0.336151],[0.79512,-0.2829],[0.794659,-0.279571],[0.794659,-0.256274],[0.79512,-0.252945],[0.805249,-0.252945],[0.805249,-0.272915]]},{"kind":"skyline","points":[[0.796501,-0.509219],[0.79512,-0.505891],[0.79558,-0.492578],[0.812155,-0.492578],[0.812155,-0.509219]]},{"kind":"skyline","points":[[0.796501,-0.492578],[0.796501,-0.472609],[0.812155,-0.472609],[0.812155,-0.492578]]},{"kind":"skyline","points":[[0.796501,-0.426013],[0.809392,-0.426013]]},{"kind":"skyline","points":[[0.796961,-0.472609],[0.797882,-0.442655],[0.802486,-0.442655]]},{"kind":"skyline","points":[[0.797422,-0.386075],[0.797422,-0.306197],[0.805249,-0.309525]]},{"kind":"skyline","points":[[0.797422,-0.139786],[0.797422,-0.119816],[0.805249,-0.119816]]},{"kind":"skyline","points":[[0.797882,-0.442655],[0.797422,-0.442655],[0.797882,-0.406044],[0.800645,-0.406044],[0.801105,-0.409372],[0.801565,-0.406044],[0.803407,-0.406044],[0.804788,-0.409372]]},{"kind":"skyline","points":[[0.797882,-0.306197],[0.797882,-0.289556],[0.805249,-0.289556]]},{"kind":"skyline","points":[[0.797882,-0.236304],[0.797422,-0.176396],[0.797882,-0.173068],[0.798343,-0.176396],[0.801105,-0.176396]]},{"kind":"skyline","points":[[0.797882,-0.193037],[0.812615,-0.193037]]},{"kind":"skyline","points":[[0.797882,-0.173068],[0.797422,-0.16974],[0.797422,-0.156427],[0.805249,-0.156427]]},{"kind":"skyline","points":[[0.797882,-0.156427],[0.797882,-0.139786],[0.805249,-0.139786]]},{"kind":"skyline","points":[[0.797882,-0.09319],[0.797422,-0.086534],[0.79558,-0.086534],[0.794659,-0.079878],[0.792357,-0.079878],[0.791897,-0.089862],[0.789134,-0.086534],[0.788214,-0.079878],[0.787293,-0.079878],[0.787293,-0.083206]]},{"kind":"skyline","points":[[0.803867,-0.529189],[0.796961,-0.52586],[0.796501,-0.522532],[0.796501,-0.499235],[0.797422,-0.499235],[0.797422,-0.509219],[0.799263,-0.512547],[0.799724,-0.509219],[0.822744,-0.509219],[0.823204,-0.512547],[0.828729,-0.509219],[0.828729,-0.512547],[0.830571,-0.512547]]},{"kind":"skyline","points":[[0.805249,-0.372762],[0.833333,-0.372762],[0.833794,-0.369434]]},{"kind":"skyline","points":[[0.805249,-0.359449],[0.813996,-0.359449]]},{"kind":"skyline","points":[[0.805249,-0.252945],[0.805249,-0.076549],[0.805709,-0.069893],[0.806169,-0.066565],[0.809392,-0.066565],[0.812615,-0.073221],[0.814457,-0.063236],[0.815838,-0.063236],[0.817219,-0.05658],[0.817219,-0.049923],[0.8186,-0.046595],[0.819982,-0.036611],[0.819521,-0.019969],[0.831952,-0.019969],[0.831952,-0.033282],[0.82919,-0.033282],[0.828269,-0.029954],[0.828269,-0.019969]]},{"kind":"skyline","points":[[0.805249,-0.22632],[0.821363,-0.22632]]},{"kind":"skyline","points":[[0.805249,-0.103175],[0.801105,-0.103175],[0.800645,-0.099847],[0.800645,-0.09319],[0.802026,-0.09319],[0.803407,-0.083206],[0.805249,-0.083206]]},{"kind":"skyline","points":[[0.80663,-0.342808],[0.821823,-0.342808]]},{"kind":"skyline","points":[[0.80663,-0.326167],[0.821823,-0.326167]]},{"kind":"skyline","points":[[0.80663,-0.292884],[0.821363,-0.292884]]},{"kind":"skyline","points":[[0.80663,-0.209678],[0.828729,-0.209678]]},{"kind":"skyline","points":[[0.80663,-0.156427],[0.825506,-0.156427]]},{"kind":"skyline","points":[[0.80663,-0.119816],[0.819061,-0.119816],[0.819521,-0.123145],[0.821363,-0.119816]]},{"kind":"skyline","points":[[0.80663,-0.083206],[0.808471,-0.083206],[0.808932,-0.086534],[0.809392,-0.083206],[0.812615,-0.083206],[0.812615,-0.086534],[0.816298,-0.083206]]},{"kind":"skyline","points":[[0.80709,-0.276243],[0.821363,-0.276243]]},{"kind":"skyline","points":[[0.80709,-0.176396],[0.821363,-0.176396]]},{"kind":"skyline","points":[[0.80709,-0.139786],[0.812615,-0.139786],[0.813076,-0.136457],[0.814457,-0.139786],[0.814917,-0.136457],[0.816298,-0.139786],[0.819982,-0.136457],[0.821363,-0.139786],[0.821363,-0.136457],[0.822744,-0.136457]]},{"kind":"skyline","points":[[0.808011,-0.555814],[0.815838,-0.555814],[0.81768,-0.552486],[0.81814,-0.549158],[0.81814,-0.52586],[0.824125,-0.52586]]},{"kind":"skyline","points":[[0.808011,-0.555814],[0.808011,-0.529189],[0.808471,-0.52586],[0.81814,-0.529189]]},{"kind":"skyline","points":[[0.808011,-0.555814],[0.804328,-0.555814],[0.803867,-0.552486],[0.803867,-0.529189],[0.808011,-0.529189]]},{"kind":"skyline","points":[[0.808011,-0.242961],[0.821363,-0.242961]]},{"kind":"skyline","points":[[0.809392,-0.509219],[0.809392,-0.392731]]},{"kind":"skyline","points":[[0.812155,-0.472609],[0.812155,-0.429342],[0.814457,-0.429342]]},{"kind":"skyline","points":[[0.812615,-0.199694],[0.812615,-0.193037],[0.821363,-0.193037]]},{"kind":"skyline","points":[[0.813076,-0.326167],[0.813076,-0.309525],[0.821823,-0.309525]]},{"kind":"skyline","points":[[0.815838,-0.359449],[0.82919,-0.359449]]},{"kind":"skyline","points":[[0.815838,-0.063236],[0.816298,-0.069893],[0.819982,-0.069893],[0.820442,-0.063236],[0.822744,-0.059908]]},{"kind":"skyline","points":[[0.816298,-0.09319],[0.816298,-0.083206],[0.828729,-0.083206]]},{"kind":"skyline","points":[[0.816759,-0.509219],[0.816759,-0.429342],[0.821823,-0.429342],[0.822284,-0.426013],[0.822284,-0.399388],[0.822744,-0.396059],[0.822744,-0.05658],[0.824125,-0.059908],[0.825506,-0.069893],[0.82919,-0.069893],[0.828729,-0.079878],[0.828729,-0.103175],[0.82919,-0.106503],[0.82919,-0.14977],[0.828729,-0.153099],[0.828729,-0.329495],[0.82919,-0.332823],[0.828729,-0.336151],[0.828729,-0.349464],[0.82919,-0.352792],[0.82919,-0.389403],[0.832413,-0.389403],[0.832873,-0.392731],[0.835175,-0.392731],[0.835635,-0.389403],[0.835635,-0.279571],[0.836096,-0.276243],[0.837937,-0.276243],[0.838398,-0.272915],[0.840239,-0.272915],[0.840239,-0.276243],[0.850368,-0.272915]]},{"kind":"skyline","points":[[0.816759,-0.492578],[0.828729,-0.492578]]},{"kind":"skyline","points":[[0.819982,-0.509219],[0.819982,-0.435998],[0.822284,-0.435998]]},{"kind":"skyline","points":[[0.819982,-0.452639],[0.828729,-0.452639]]},{"kind":"skyline","points":[[0.821363,-0.259602],[0.807551,-0.259602],[0.80709,-0.256274]]},{"kind":"skyline","points":[[0.822744,-0.103175],[0.80709,-0.103175],[0.805249,-0.099847]]},{"kind":"skyline","points":[[0.824125,-0.549158],[0.834254,-0.549158]]},{"kind":"skyline","points":[[0.827348,-0.662318],[0.825046,-0.662318],[0.824125,-0.655661],[0.824125,-0.52586],[0.828729,-0.529189],[0.828729,-0.532517],[0.834254,-0.532517],[0.834254,-0.549158],[0.834715,-0.549158],[0.834715,-0.629035],[0.842081,-0.629035],[0.842081,-0.302869],[0.845304,-0.302869]]},{"kind":"skyline","points":[[0.828729,-0.475937],[0.814457,-0.472609],[0.814457,-0.429342],[0.816759,-0.429342]]},{"kind":"skyline","points":[[0.831952,-0.029954],[0.832873,-0.029954],[0.833333,-0.019969],[0.844843,-0.019969]]},{"kind":"skyline","points":[[0.832413,-0.619051],[0.831952,-0.619051],[0.831952,-0.532517]]},{"kind":"skyline","points":[[0.833333,-0.619051],[0.833333,-0.532517]]},{"kind":"skyline","points":[[0.833333,-0.569127],[0.842081,-0.569127]]},{"kind":"skyline","points":[[0.833794,-0.512547],[0.833794,-0.406044],[0.835175,-0.406044],[0.835635,-0.409372],[0.835635,-0.422685],[0.833794,-0.422685]]},{"kind":"skyline","points":[[0.833794,-0.492578],[0.837017,-0.492578],[0.837937,-0.48925],[0.837937,-0.316182],[0.837477,-0.312854],[0.838398,-0.296212],[0.837937,-0.276243]]},{"kind":"skyline","points":[[0.833794,-0.339479],[0.832413,-0.332823],[0.832873,-0.329495],[0.832413,-0.296212],[0.833333,-0.292884],[0.833794,-0.299541]]},{"kind":"skyline","points":[[0.835635,-0.58244],[0.835635,-0.529189],[0.834254,-0.529189],[0.834254,-0.532517]]},{"kind":"skyline","points":[[0.835635,-0.549158],[0.845304,-0.549158]]},{"kind":"skyline","points":[[0.836096,-0.745524],[0.836096,-0.715569],[0.837937,-0.712241],[0.837937,-0.775478],[0.839319,-0.775478],[0.843462,-0.725554],[0.843462,-0.715569],[0.837937,-0.715569]]},{"kind":"skyline","points":[[0.836096,-0.732211],[0.83011,-0.732211],[0.82919,-0.725554],[0.827808,-0.692272],[0.827348,-0.662318],[0.832873,-0.662318],[0.832873,-0.718898],[0.834254,-0.718898],[0.834254,-0.708913],[0.832873,-0.708913]]},{"kind":"skyline","points":[[0.836096,-0.715569],[0.835635,-0.715569],[0.835635,-0.65899],[0.837937,-0.65899],[0.838398,-0.645677],[0.840239,-0.645677],[0.8407,-0.649005],[0.84116,-0.645677],[0.845304,-0.645677]]},{"kind":"skyline","points":[[0.836096,-0.589097],[0.836096,-0.58244],[0.837937,-0.58244],[0.837937,-0.512547],[0.845304,-0.509219]]},{"kind":"skyline","points":[[0.836096,-0.276243],[0.836096,-0.259602],[0.835635,-0.256274],[0.835635,-0.242961],[0.836096,-0.239633],[0.836096,-0.153099],[0.837477,-0.153099]]},{"kind":"skyline","points":[[0.837937,-0.645677],[0.837937,-0.612394],[0.837477,-0.609066],[0.837937,-0.589097],[0.836096,-0.589097],[0.836096,-0.629035]]},{"kind":"skyline","points":[[0.839319,-0.119816],[0.839779,-0.116488],[0.839319,-0.106503],[0.839319,-0.086534],[0.839779,-0.083206],[0.846685,-0.083206]]},{"kind":"skyline","points":[[0.839319,-0.076549],[0.839319,-0.069893],[0.840239,-0.063236],[0.840239,-0.053252],[0.84116,-0.053252],[0.842541,-0.043267],[0.843462,-0.043267],[0.844843,-0.033282],[0.844843,-0.019969],[0.885359,-0.019969],[0.885359,-0.033282],[0.883057,-0.043267],[0.883057,-0.053252]]},{"kind":"skyline","points":[[0.839779,-0.272915],[0.839779,-0.186381],[0.839319,-0.186381],[0.839779,-0.179724],[0.839779,-0.123145],[0.839319,-0.119816],[0.835635,-0.116488],[0.835635,-0.153099],[0.836096,-0.153099]]},{"kind":"skyline","points":[[0.843462,-0.718898],[0.844843,-0.708913],[0.844843,-0.65899],[0.845304,-0.655661],[0.845304,-0.302869],[0.846685,-0.299541],[0.846685,-0.289556],[0.850368,-0.286228],[0.850368,-0.272915],[0.853591,-0.272915],[0.854052,-0.20635],[0.851289,-0.20635]]},{"kind":"skyline","points":[[0.848066,-0.239633],[0.848066,-0.222991],[0.846225,-0.22632],[0.837477,-0.222991],[0.836096,-0.22632]]},{"kind":"skyline","points":[[0.848066,-0.156427],[0.847606,-0.153099],[0.847606,-0.139786],[0.848066,-0.136457],[0.849908,-0.136457],[0.849908,-0.066565],[0.850368,-0.063236],[0.853591,-0.063236],[0.854052,-0.083206]]},{"kind":"skyline","points":[[0.848066,-0.136457],[0.848066,-0.116488],[0.847606,-0.116488],[0.848066,-0.109832],[0.848066,-0.069893],[0.849908,-0.066565]]},{"kind":"skyline","points":[[0.849908,-0.272915],[0.849908,-0.156427],[0.848066,-0.156427],[0.847606,-0.166412],[0.848066,-0.20635],[0.849908,-0.20635]]},{"kind":"skyline","points":[[0.853591,-0.20635],[0.853591,-0.183053],[0.854052,-0.179724],[0.861418,-0.193037]]},{"kind":"skyline","points":[[0.854052,-0.179724],[0.853591,-0.176396],[0.853591,-0.163083],[0.854052,-0.159755],[0.855433,-0.163083],[0.857735,-0.156427],[0.859116,-0.166412],[0.86326,-0.166412]]},{"kind":"skyline","points":[[0.854052,-0.159755],[0.853591,-0.156427],[0.853591,-0.086534],[0.854512,-0.083206],[0.856354,-0.09319],[0.861418,-0.089862]]},{"kind":"skyline","points":[[0.860958,-0.299541],[0.859116,-0.296212],[0.858656,-0.22632],[0.858195,-0.222991],[0.858656,-0.213007]]},{"kind":"skyline","points":[[0.860958,-0.166412],[0.860958,-0.143114],[0.861418,-0.139786],[0.860958,-0.136457],[0.860958,-0.106503],[0.861418,-0.103175],[0.861418,-0.089862],[0.862799,-0.083206],[0.864641,-0.083206]]},{"kind":"skyline","points":[[0.862799,-0.279571],[0.862799,-0.186381],[0.864641,-0.179724],[0.864641,-0.083206],[0.867403,-0.083206],[0.868785,-0.089862]]},{"kind":"skyline","points":[[0.862799,-0.153099],[0.862799,-0.096519],[0.86326,-0.083206]]},{"kind":"skyline","points":[[0.866943,-0.512547],[0.865562,-0.512547],[0.864641,-0.505891],[0.864641,-0.189709],[0.861878,-0.189709],[0.861418,-0.193037],[0.861418,-0.299541],[0.864641,-0.299541]]},{"kind":"skyline","points":[[0.866943,-0.189709],[0.866483,-0.186381],[0.866483,-0.083206]]},{"kind":"skyline","points":[[0.866943,-0.083206],[0.867403,-0.076549],[0.869245,-0.069893],[0.869245,-0.059908],[0.871547,-0.059908],[0.871087,-0.079878]]},{"kind":"skyline","points":[[0.867864,-0.416029],[0.867864,-0.352792],[0.864641,-0.352792]]},{"kind":"skyline","points":[[0.867864,-0.409372],[0.866022,-0.402716],[0.866022,-0.366105],[0.867864,-0.366105]]},{"kind":"skyline","points":[[0.870626,-0.542501],[0.866943,-0.532517],[0.866943,-0.512547],[0.875691,-0.512547],[0.877072,-0.509219]]},{"kind":"skyline","points":[[0.870626,-0.512547],[0.870166,-0.422685],[0.868785,-0.416029],[0.867403,-0.416029],[0.867403,-0.499235]]},{"kind":"skyline","points":[[0.872468,-0.31951],[0.882136,-0.31951]]},{"kind":"skyline","points":[[0.872928,-0.43267],[0.883978,-0.43267]]},{"kind":"skyline","points":[[0.872928,-0.402716],[0.872928,-0.382746],[0.872468,-0.379418],[0.872468,-0.073221],[0.87477,-0.066565],[0.87523,-0.069893],[0.879834,-0.069893],[0.881215,-0.073221]]},{"kind":"skyline","points":[[0.872928,-0.402716],[0.872007,-0.406044],[0.871087,-0.399388],[0.871087,-0.352792],[0.867864,-0.356121]]},{"kind":"skyline","points":[[0.874309,-0.572456],[0.874309,-0.592425],[0.87523,-0.599081],[0.884899,-0.599081],[0.884899,-0.572456],[0.885359,-0.565799],[0.88628,-0.565799],[0.88674,-0.529189],[0.883978,-0.532517]]},{"kind":"skyline","points":[[0.874309,-0.572456],[0.884899,-0.572456]]},{"kind":"skyline","points":[[0.874309,-0.572456],[0.871087,-0.572456],[0.870626,-0.569127],[0.870626,-0.542501],[0.872468,-0.542501],[0.872928,-0.552486],[0.88628,-0.552486]]},{"kind":"skyline","points":[[0.875691,-0.449311],[0.874309,-0.445983],[0.874309,-0.442655],[0.872928,-0.442655],[0.872928,-0.419357],[0.881676,-0.419357],[0.882136,-0.416029],[0.882136,-0.053252],[0.883057,-0.053252],[0.883057,-0.05658],[0.890424,-0.053252],[0.890424,-0.189709]]},{"kind":"skyline","points":[[0.877072,-0.552486],[0.877532,-0.462624],[0.876151,-0.459296],[0.875691,-0.449311],[0.883978,-0.449311],[0.883978,-0.43267],[0.884899,-0.43267],[0.885359,-0.426013],[0.885359,-0.193037],[0.88582,-0.189709],[0.890424,-0.189709],[0.890424,-0.339479],[0.890884,-0.339479],[0.890424,-0.386075],[0.890884,-0.389403],[0.895948,-0.389403],[0.895948,-0.053252],[0.89733,-0.05658],[0.89733,-0.389403],[0.899632,-0.389403],[0.900092,-0.392731],[0.900092,-0.419357]]},{"kind":"skyline","points":[[0.878913,-0.419357],[0.878913,-0.336151],[0.880755,-0.336151]]},{"kind":"skyline","points":[[0.878913,-0.31951],[0.878913,-0.209678],[0.878453,-0.20635],[0.878913,-0.166412],[0.878453,-0.153099],[0.882136,-0.146442]]},{"kind":"skyline","points":[[0.878913,-0.14977],[0.878453,-0.146442],[0.878453,-0.069893]]},{"kind":"skyline","points":[[0.879834,-0.572456],[0.879834,-0.459296],[0.880295,-0.455968]]},{"kind":"skyline","points":[[0.882136,-0.552486],[0.882136,-0.449311]]},{"kind":"skyline","points":[[0.88582,-0.189709],[0.885359,-0.186381],[0.885359,-0.139786],[0.88582,-0.136457],[0.890424,-0.139786]]},{"kind":"skyline","points":[[0.88582,-0.136457],[0.885359,-0.133129],[0.88582,-0.05658]]},{"kind":"skyline","points":[[0.888582,-0.52586],[0.888582,-0.502563],[0.888122,-0.499235],[0.888122,-0.472609],[0.888582,-0.46928],[0.888582,-0.449311],[0.888122,-0.445983],[0.888122,-0.312854],[0.888582,-0.309525],[0.890424,-0.309525]]},{"kind":"skyline","points":[[0.888582,-0.309525],[0.888122,-0.306197],[0.888122,-0.229648],[0.888582,-0.22632],[0.889042,-0.189709]]},{"kind":"skyline","points":[[0.890884,-0.54583],[0.889963,-0.539173],[0.889963,-0.529189],[0.890424,-0.519204],[0.891344,-0.519204],[0.891344,-0.502563],[0.890424,-0.502563]]},{"kind":"skyline","points":[[0.892726,-0.389403],[0.893186,-0.299541]]},{"kind":"skyline","points":[[0.893186,-0.286228],[0.893186,-0.272915],[0.892726,-0.269587],[0.893186,-0.259602],[0.893186,-0.209678],[0.892726,-0.20635],[0.893186,-0.203022],[0.892726,-0.193037],[0.893186,-0.189709],[0.893186,-0.166412],[0.892726,-0.163083],[0.893186,-0.14977],[0.892726,-0.143114],[0.893186,-0.139786]]},{"kind":"skyline","points":[[0.893186,-0.109832],[0.892726,-0.096519],[0.893186,-0.05658],[0.890424,-0.05658]]},{"kind":"skyline","points":[[0.893646,-0.485922],[0.893186,-0.485922],[0.893186,-0.472609],[0.893646,-0.472609],[0.893646,-0.419357],[0.894107,-0.416029],[0.895028,-0.422685],[0.898711,-0.429342]]},{"kind":"skyline","points":[[0.894567,-0.555814],[0.894567,-0.569127],[0.895488,-0.575784],[0.902394,-0.575784],[0.902394,-0.555814],[0.904696,-0.549158],[0.904696,-0.529189],[0.905157,-0.52586],[0.905157,-0.512547],[0.905617,-0.512547],[0.905617,-0.422685],[0.907919,-0.422685],[0.908379,-0.419357],[0.908379,-0.399388],[0.910221,-0.399388],[0.910681,-0.396059],[0.910681,-0.362777],[0.911142,-0.359449],[0.913904,-0.359449],[0.913904,-0.136457],[0.912523,-0.136457],[0.912523,-0.146442],[0.913904,-0.14977]]},{"kind":"skyline","points":[[0.894567,-0.555814],[0.890884,-0.555814],[0.890884,-0.54583],[0.895948,-0.542501],[0.896409,-0.54583],[0.903775,-0.54583],[0.903775,-0.549158]]},{"kind":"skyline","points":[[0.894567,-0.389403],[0.894567,-0.346136],[0.894107,-0.342808],[0.894107,-0.069893],[0.894567,-0.066565],[0.894567,-0.049923],[0.890884,-0.029954],[0.890884,-0.019969],[0.967772,-0.019969],[0.967772,-0.029954],[0.96547,-0.039939],[0.963628,-0.033282]]},{"kind":"skyline","points":[[0.896409,-0.52586],[0.896409,-0.515876],[0.893646,-0.515876],[0.893646,-0.485922],[0.895028,-0.485922]]},{"kind":"skyline","points":[[0.899632,-0.389403],[0.899632,-0.063236],[0.899171,-0.059908],[0.89733,-0.059908]]},{"kind":"skyline","points":[[0.901013,-0.54583],[0.901013,-0.435998],[0.901473,-0.426013],[0.899171,-0.426013],[0.898711,-0.429342],[0.899171,-0.435998],[0.901013,-0.435998]]},{"kind":"skyline","points":[[0.903315,-0.485922],[0.902855,-0.485922],[0.902855,-0.479265],[0.903775,-0.46928],[0.902855,-0.452639],[0.904236,-0.449311],[0.904236,-0.426013],[0.905617,-0.422685]]},{"kind":"skyline","points":[[0.905157,-0.309525],[0.905617,-0.299541],[0.905157,-0.286228],[0.905157,-0.116488],[0.905617,-0.116488],[0.905617,-0.069893]]},{"kind":"skyline","points":[[0.905617,-0.389403],[0.905157,-0.37609],[0.905157,-0.349464],[0.905617,-0.346136],[0.905157,-0.31951],[0.905617,-0.31951],[0.905617,-0.309525],[0.904696,-0.309525],[0.904696,-0.31951],[0.905157,-0.31951]]},{"kind":"skyline","points":[[0.905617,-0.389403],[0.903775,-0.389403],[0.903315,-0.386075],[0.903315,-0.216335],[0.903775,-0.213007],[0.903315,-0.203022],[0.903315,-0.073221],[0.904236,-0.073221],[0.904236,-0.066565],[0.905157,-0.059908],[0.906998,-0.063236],[0.907919,-0.05658],[0.908379,-0.059908],[0.911142,-0.05658],[0.911602,-0.073221],[0.912523,-0.073221],[0.913904,-0.086534],[0.914825,-0.086534],[0.915285,-0.066565],[0.917127,-0.063236]]},{"kind":"skyline","points":[[0.906998,-0.389403],[0.906998,-0.063236]]},{"kind":"skyline","points":[[0.90884,-0.209678],[0.90884,-0.146442]]},{"kind":"skyline","points":[[0.911142,-0.359449],[0.910681,-0.356121],[0.910681,-0.14977],[0.911142,-0.146442],[0.910681,-0.136457],[0.910681,-0.076549],[0.911602,-0.073221]]},{"kind":"skyline","points":[[0.919429,-0.342808],[0.919429,-0.063236]]},{"kind":"skyline","points":[[0.92035,-0.475937],[0.918048,-0.475937],[0.917587,-0.449311],[0.917127,-0.449311],[0.917127,-0.063236],[0.917587,-0.059908],[0.918048,-0.063236],[0.923112,-0.063236],[0.923112,-0.09319],[0.923573,-0.096519],[0.923112,-0.106503],[0.923112,-0.129801],[0.923573,-0.133129],[0.923573,-0.156427],[0.923112,-0.159755],[0.923112,-0.22632],[0.923573,-0.229648],[0.923112,-0.239633],[0.923112,-0.455968],[0.924033,-0.465952]]},{"kind":"skyline","points":[[0.92035,-0.445983],[0.92035,-0.146442],[0.92081,-0.143114],[0.92035,-0.089862],[0.92081,-0.086534],[0.92081,-0.063236]]},{"kind":"skyline","points":[[0.921271,-0.499235],[0.92035,-0.492578],[0.92081,-0.445983],[0.919429,-0.445983],[0.919429,-0.396059]]},{"kind":"skyline","points":[[0.922192,-0.133129],[0.922192,-0.063236]]},{"kind":"skyline","points":[[0.924033,-0.512547],[0.924033,-0.515876],[0.923112,-0.515876],[0.923112,-0.509219],[0.924033,-0.509219],[0.924033,-0.512547],[0.927256,-0.512547],[0.927256,-0.499235],[0.933241,-0.499235],[0.932781,-0.529189],[0.93232,-0.532517],[0.930479,-0.532517],[0.930479,-0.539173],[0.929558,-0.539173],[0.930018,-0.552486],[0.929558,-0.562471],[0.924954,-0.562471],[0.924494,-0.559143],[0.924494,-0.535845],[0.924033,-0.532517],[0.921731,-0.532517],[0.92081,-0.52586],[0.921271,-0.499235],[0.927256,-0.502563]]},{"kind":"skyline","points":[[0.926796,-0.502563],[0.926796,-0.46928],[0.930479,-0.46928]]},{"kind":"skyline","points":[[0.927256,-0.46928],[0.927716,-0.43267],[0.929558,-0.435998],[0.929558,-0.449311],[0.927716,-0.452639]]},{"kind":"skyline","points":[[0.927256,-0.066565],[0.925414,-0.063236],[0.923112,-0.046595],[0.921731,-0.043267],[0.92035,-0.026626],[0.92035,-0.019969]]},{"kind":"skyline","points":[[0.927716,-0.292884],[0.928177,-0.252945],[0.929558,-0.252945],[0.930018,-0.26293]]},{"kind":"skyline","points":[[0.927716,-0.256274],[0.927716,-0.242961],[0.927256,-0.242961],[0.927716,-0.232976],[0.927256,-0.173068],[0.928637,-0.163083],[0.930018,-0.163083],[0.930018,-0.249617],[0.929558,-0.252945]]},{"kind":"skyline","points":[[0.927716,-0.159755],[0.927256,-0.159755],[0.927256,-0.066565],[0.928177,-0.066565],[0.928177,-0.159755]]},{"kind":"skyline","points":[[0.928177,-0.412701],[0.928177,-0.289556],[0.930018,-0.292884]]},{"kind":"skyline","points":[[0.928637,-0.252945],[0.928637,-0.189709],[0.930018,-0.189709]]},{"kind":"skyline","points":[[0.93186,-0.465952],[0.93186,-0.419357],[0.9314,-0.416029],[0.9314,-0.076549],[0.930939,-0.073221],[0.929558,-0.073221],[0.930018,-0.083206],[0.929558,-0.09319]]},{"kind":"skyline","points":[[0.93186,-0.419357],[0.938766,-0.419357],[0.939227,-0.406044]]},{"kind":"skyline","points":[[0.932781,-0.512547],[0.930939,-0.512547],[0.930479,-0.509219],[0.930479,-0.46928],[0.934162,-0.462624],[0.934162,-0.406044],[0.940147,-0.406044],[0.940608,-0.392731],[0.940608,-0.379418],[0.940147,-0.37609],[0.940147,-0.352792],[0.940608,-0.349464],[0.940608,-0.139786],[0.940147,-0.136457],[0.940608,-0.083206],[0.940147,-0.079878],[0.940147,-0.05658],[0.941989,-0.053252],[0.941989,-0.066565],[0.943831,-0.066565],[0.94337,-0.076549],[0.942449,-0.076549],[0.942449,-0.066565]]},{"kind":"skyline","points":[[0.934162,-0.406044],[0.932781,-0.406044],[0.932781,-0.362777],[0.933241,-0.359449],[0.932781,-0.083206],[0.935083,-0.079878],[0.936464,-0.063236]]},{"kind":"skyline","points":[[0.937385,-0.369434],[0.937385,-0.166412]]},{"kind":"skyline","points":[[0.937385,-0.153099],[0.937385,-0.109832],[0.937845,-0.109832],[0.937385,-0.083206],[0.938766,-0.083206]]},{"kind":"skyline","points":[[0.943831,-0.26293],[0.94337,-0.203022],[0.94291,-0.199694],[0.94337,-0.193037],[0.94337,-0.14977],[0.94291,-0.146442]]},{"kind":"skyline","points":[[0.943831,-0.066565],[0.943831,-0.05658],[0.946133,-0.046595],[0.947514,-0.046595],[0.949816,-0.029954],[0.949816,-0.019969]]},{"kind":"skyline","points":[[0.946133,-0.362777],[0.944291,-0.362777],[0.943831,-0.359449],[0.94337,-0.332823],[0.94291,-0.329495],[0.94337,-0.326167],[0.94337,-0.296212],[0.946133,-0.296212],[0.946593,-0.2829],[0.947974,-0.2829]]},{"kind":"skyline","points":[[0.946593,-0.249617],[0.946593,-0.16974],[0.947053,-0.166412],[0.949355,-0.16974]]},{"kind":"skyline","points":[[0.947053,-0.153099],[0.945672,-0.14977],[0.945672,-0.086534],[0.945212,-0.079878],[0.945672,-0.073221],[0.952578,-0.073221]]},{"kind":"skyline","points":[[0.948435,-0.279571],[0.948435,-0.266258],[0.949355,-0.26293],[0.949355,-0.16974],[0.952578,-0.166412]]},{"kind":"skyline","points":[[0.948435,-0.143114],[0.948435,-0.109832],[0.952578,-0.11316]]},{"kind":"skyline","points":[[0.950737,-0.372762],[0.950276,-0.382746],[0.946593,-0.382746],[0.946133,-0.379418],[0.946133,-0.362777],[0.952578,-0.362777]]},{"kind":"skyline","points":[[0.950737,-0.372762],[0.949355,-0.366105],[0.949355,-0.2829],[0.948895,-0.279571],[0.947974,-0.2829],[0.947974,-0.352792]]},{"kind":"skyline","points":[[0.951197,-0.362777],[0.951197,-0.259602]]},{"kind":"skyline","points":[[0.953959,-0.465952],[0.952578,-0.462624],[0.952578,-0.153099],[0.952118,-0.14977],[0.952118,-0.143114],[0.952578,-0.143114],[0.952578,-0.073221],[0.956722,-0.073221],[0.957182,-0.076549],[0.957182,-0.465952]]},{"kind":"skyline","points":[[0.95488,-0.48925],[0.953959,-0.485922],[0.953959,-0.465952],[0.973757,-0.465952]]},{"kind":"skyline","points":[[0.958564,-0.465952],[0.958564,-0.073221],[0.958103,-0.069893],[0.956722,-0.069893],[0.956722,-0.073221]]},{"kind":"skyline","points":[[0.959945,-0.512547],[0.961326,-0.515876],[0.972836,-0.512547],[0.972836,-0.48925],[0.973757,-0.48925],[0.974217,-0.482593],[0.973757,-0.465952],[0.975599,-0.465952],[0.975599,-0.193037],[0.976059,-0.189709],[0.978821,-0.189709],[0.978821,-0.339479],[0.979282,-0.342808],[0.981584,-0.342808],[0.982965,-0.349464],[0.985267,-0.346136],[0.985727,-0.362777],[0.987109,-0.362777],[0.987109,-0.356121],[0.98849,-0.346136],[0.98849,-0.049923],[0.989871,-0.046595],[0.990331,-0.033282],[0.993094,-0.033282],[0.994475,-0.029954],[0.994475,-0.023298],[0.996317,-0.023298],[0.996777,-0.019969],[0.99954,-0.023298],[0.99954,-0.019969]]},{"kind":"skyline","points":[[0.959945,-0.512547],[0.959945,-0.48925],[0.972836,-0.48925]]},{"kind":"skyline","points":[[0.959945,-0.512547],[0.956722,-0.515876],[0.95488,-0.509219],[0.95488,-0.48925],[0.959945,-0.48925]]},{"kind":"skyline","points":[[0.960866,-0.475937],[0.960866,-0.053252],[0.961786,-0.049923]]},{"kind":"skyline","points":[[0.966851,-0.48925],[0.967311,-0.475937],[0.967311,-0.199694]]},{"kind":"skyline","points":[[0.967311,-0.186381],[0.967311,-0.109832]]},{"kind":"skyline","points":[[0.967772,-0.023298],[0.970534,-0.023298],[0.970994,-0.019969],[0.991713,-0.019969]]},{"kind":"skyline","points":[[0.968692,-0.465952],[0.968692,-0.053252],[0.970074,-0.053252],[0.970534,-0.059908],[0.972376,-0.059908],[0.972376,-0.465952]]},{"kind":"skyline","points":[[0.976059,-0.189709],[0.975599,-0.186381],[0.975599,-0.159755],[0.976059,-0.156427],[0.978361,-0.156427],[0.978821,-0.159755],[0.978821,-0.189709]]},{"kind":"skyline","points":[[0.976059,-0.156427],[0.975599,-0.153099],[0.975599,-0.069893],[0.980663,-0.069893],[0.980203,-0.083206]]},{"kind":"skyline","points":[[0.978361,-0.156427],[0.978821,-0.14977],[0.978821,-0.069893]]},{"kind":"skyline","points":[[0.980203,-0.069893],[0.980203,-0.063236],[0.981123,-0.05658],[0.982044,-0.05658],[0.982505,-0.049923],[0.984346,-0.059908],[0.986648,-0.059908],[0.987569,-0.049923],[0.98849,-0.049923]]},{"kind":"skyline","points":[[0.981584,-0.219663],[0.981584,-0.20635],[0.982044,-0.20635],[0.982044,-0.069893]]},{"kind":"skyline","points":[[0.983886,-0.372762],[0.983886,-0.396059],[0.984346,-0.399388],[0.98849,-0.399388],[0.98895,-0.396059],[0.98895,-0.372762],[0.990792,-0.372762],[0.990792,-0.346136],[0.992634,-0.342808],[0.992634,-0.266258],[0.994475,-0.266258],[0.994936,-0.272915],[0.99954,-0.269587],[0.99954,-0.252945]]},{"kind":"skyline","points":[[0.983886,-0.372762],[0.981584,-0.372762],[0.981584,-0.359449],[0.981123,-0.359449],[0.982044,-0.219663],[0.980663,-0.219663],[0.980203,-0.246289],[0.982044,-0.249617]]},{"kind":"skyline","points":[[0.984807,-0.346136],[0.984807,-0.289556],[0.984346,-0.286228],[0.984346,-0.279571],[0.984807,-0.279571],[0.984807,-0.239633],[0.985267,-0.239633],[0.985267,-0.066565],[0.984807,-0.066565],[0.983886,-0.073221],[0.983886,-0.083206],[0.984346,-0.096519],[0.985267,-0.096519]]},{"kind":"skyline","points":[[0.985267,-0.216335],[0.984346,-0.216335],[0.984346,-0.173068],[0.983886,-0.173068],[0.984346,-0.133129],[0.985267,-0.133129]]},{"kind":"skyline","points":[[0.993094,-0.266258],[0.993094,-0.252945],[0.992634,-0.249617],[0.992634,-0.209678],[0.993094,-0.20635],[0.992634,-0.193037],[0.992634,-0.066565],[0.993094,-0.059908],[0.994015,-0.059908],[0.994015,-0.05658],[0.996777,-0.046595],[0.998158,-0.043267],[0.99954,-0.043267],[0.99954,-0.046595]]},{"kind":"skyline","points":[[0.993094,-0.196366],[0.994015,-0.196366],[0.994936,-0.20635],[0.996777,-0.203022],[0.996777,-0.183053],[0.996317,-0.179724],[0.996777,-0.083206],[0.997238,-0.079878],[0.99954,-0.079878],[0.99954,-0.076549]]},{"kind":"shore","points":[[0.133057,-0.019969],[0.132597,-0.003328],[0.99954,-0.003328],[0.99954,0]]}]};

/* ==== waterfront-sketch.js ==== */
;/* Waterfront Park artwork adapter. Retains the shared BaySketch API. See README.md. */
(() => {
  'use strict';
  const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
  window.BaySketch ||= {};
  window.BaySketch.layout=({width,height,logoBox})=>{
    const top=Number.isFinite(logoBox?.top)?logoBox.top:height*.38;
    const logoHeight=logoBox?.height||height*.23;
    // DERIVED: artwork aspect read from waterfront-panorama.js generated source metadata.
    // The .415 span is the artistic normalization in build_panorama.cjs.
    const rise=Math.min(width*WaterfrontPanorama.sourceHeight/WaterfrontPanorama.sourceWidth*.415,height*.27);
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
      for(const source of WaterfrontPanorama.strokes){
        const [weight,alpha,color]=style[source.kind];
        groups[source.kind].push({kind:source.kind,width:weight,alpha,color,points:source.points.map(([x,y])=>[x*width,horizon+y*yScale])});
      }
      if(water)for(let row=0;row<4;row++)for(let i=0;i<9;i++){
        const x=((i*.618+row*.127)%1)*width,y=horizon+7+row*row*3.1,length=2+row*3;
        groups.water.push({kind:'water',width:.5,alpha:.17,color:'#91bcc7',points:[[x-length,y],[x,y-.25],[x+length,y]]});
      }
      const timings=[['skyline',0,18],['shore',18,20],['ridge',20,20],['faces',20,20],['forest',20,20],['water',20,24.5]];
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

/* ==== bay-ocean.js ==== */
;/* Sparse curved swells entering from the left and rolling toward the lower right.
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

/* ==== bay-linehouse.js ==== */
;/* Original solid wordmark -> floating linehouse -> English Bay drawn live.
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

/* ==== wordmark-outline.js ==== */
;/* Original Playfair Display roman 700 contours. Generated by build_wordmark_outline.py. */
window.WordmarkOutline = {"unitsPerEm":1000,"letters":{"a":[["M",162.000366,-7],["Q",117.400513,-7,87.400513,9.999939],["Q",57.400513,26.999878,43.100464,55.599854],["Q",28.800415,84.199829,28.800415,118.199951],["Q",28.800415,161,48.400452,188.100037],["Q",68.000488,215.200073,99.100525,231.900085],["Q",130.200562,248.600098,164.800598,259.80011],["Q",199.400635,271.000122,230.500671,281.500122],["Q",261.600708,292.000122,281.200745,306.30011],["Q",300.800781,320.600098,300.800781,343.600098],["L",300.800781,421.799438],["Q",300.800781,448.200073,292.50061,468.400146],["Q",284.200439,488.60022,266.800293,500.000061],["Q",249.400146,511.399902,221.000244,511.399902],["Q",201.400024,511.399902,181.299683,505.899841],["Q",161.199341,500.39978,147.799194,486.799438],["Q",176.398804,477.399658,191.598755,456.899841],["Q",206.798706,436.400024,206.798706,409.600098],["Q",206.798706,375.600464,183.598999,356.000671],["Q",160.399292,336.400879,127.599609,336.400879],["Q",91.999878,336.400879,73.400085,358.80072],["Q",54.800293,381.200562,54.800293,412.60022],["Q",54.800293,441.600098,69.300232,460.899963],["Q",83.800171,480.199829,110.399902,496.599731],["Q",137.599731,513.199707,177.399597,522.299805],["Q",217.199463,531.399902,263.199463,531.399902],["Q",308.999268,531.399902,345.79895,521.899902],["Q",382.598633,512.399902,408.198364,486.60022],["Q",431.198486,463.800171,437.998535,430.200134],["Q",444.798584,396.600098,444.798584,346.200195],["L",444.798584,74.199951],["Q",444.798584,49.199951,449.898682,39.399902],["Q",454.998779,29.599854,466.79895,29.599854],["Q",475.999023,29.599854,484.499084,34.599854],["Q",492.999146,39.599854,502.799316,47],["L",513.199341,30],["Q",491.599365,12.200073,464.499695,2.600037],["Q",437.400024,-7,403.000122,-7],["Q",365.600464,-7,343.900574,3.299988],["Q",322.200684,13.599976,312.700684,31.900024],["Q",303.200684,50.200073,302.600708,74.200317],["Q",279.200562,36.400024,245.300415,14.700012],["Q",211.400269,-7,162.000366,-7],["Z"],["M",233.398926,56.999023],["Q",253.199463,56.999023,269.699951,66.699402],["Q",286.200439,76.39978,300.800781,97.600464],["L",300.800781,302.600098],["Q",291.800659,288,275.700378,275.900024],["Q",259.600098,263.800049,241.599731,251.400085],["Q",223.599365,239.000122,207.499023,223.80011],["Q",191.398682,208.600098,181.09845,186.899963],["Q",170.798218,165.199829,170.798218,133.599487],["Q",170.798218,94.799438,188.098389,75.899231],["Q",205.39856,56.999023,233.398926,56.999023],["Z"]],"l":[["M",227.598389,782.800049],["L",227.598389,92.930581],["Q",227.598389,51,242.098511,36],["Q",256.598633,21,291.598877,21],["L",291.598877,0],["Q",272.938479,1,235.068849,2.5],["Q",197.199219,4,157.99939,4],["Q",119.291889,4,79.445932,2.5],["Q",39.599976,1,19.600098,0],["L",19.600098,21],["Q",54.600342,21,69.100464,35.973838],["Q",83.600586,50.947677,83.600586,92.874424],["L",83.600586,662.878534],["Q",83.600586,707.800049,70.126799,729.300049],["Q",56.653012,750.800049,19.600098,750.800049],["L",19.600098,771.800049],["Q",51.600098,768.800049,81.600098,768.800049],["Q",123.199585,768.800049,159.89917,772.300049],["Q",196.598755,775.800049,227.598389,782.800049],["Z"]],"n":[["M",395.598755,531.399902],["Q",438.39856,531.399902,464.498535,520.499939],["Q",490.598511,509.599976,505.798584,492.199951],["Q",522.398682,473.399902,529.798706,443.399902],["Q",537.19873,413.399902,537.19873,362.399902],["L",537.19873,93],["Q",537.19873,51,551.698853,36],["Q",566.198975,21,601.199219,21],["L",601.199219,0],["Q",582.399292,1,544.099426,2.5],["Q",505.799561,4,469.199707,4],["Q",430.799927,4,394.200134,2.5],["Q",357.600342,1,339.200439,0],["L",339.200439,21],["Q",369.200684,21,381.200806,36],["Q",393.200928,51,393.200928,93],["L",393.200928,403.599121],["Q",393.200928,428.599365,388.200928,447.399658],["Q",383.200928,466.199951,369.900757,476.800171],["Q",356.600586,487.400391,331.400146,487.400391],["Q",303.799561,487.400391,281.299194,472.400024],["Q",258.798828,457.399658,245.498657,430.899048],["Q",232.198486,404.398438,232.198486,371.397705],["L",232.198486,93],["Q",232.198486,51,244.498596,36],["Q",256.798706,21,286.198975,21],["L",286.198975,0],["Q",268.399048,1,233.599182,2.5],["Q",198.799316,4,162.199463,4],["Q",123.799683,4,83.999878,2.5],["Q",44.200073,1,24.200195,0],["L",24.200195,21],["Q",59.200439,21,73.700562,36],["Q",88.200684,51,88.200684,93],["L",88.200684,408.399902],["Q",88.200684,453.399902,74.600586,474.899902],["Q",61.000488,496.399902,24.200195,496.399902],["L",24.200195,517.399902],["Q",56.200195,514.399902,86.200195,514.399902],["Q",127.799683,514.399902,164.499268,517.899902],["Q",201.198853,521.399902,232.198486,528.399902],["L",232.198486,437.998779],["Q",256.998535,489.199463,299.898682,510.299683],["Q",342.798828,531.399902,395.598755,531.399902],["Z"]],"s":[["M",221.799438,531.399902],["Q",264.199341,531.399902,295.499207,520.499817],["Q",326.799072,509.599731,340.999023,500.399658],["Q",375.198975,476.999512,382.79895,530.399902],["L",403.999023,530.399902],["Q",401.999023,501.799927,400.999023,461.5],["Q",399.999023,421.200073,399.999023,354.400146],["L",378.79895,354.400146],["Q",373.998901,391.400146,360.098877,427.000122],["Q",346.198853,462.600098,319.698792,486.000061],["Q",293.19873,509.400024,250.598633,509.400024],["Q",221.598389,509.400024,201.99823,492.599915],["Q",182.398071,475.799805,182.398071,444.999512],["Q",182.398071,414.999512,200.398071,392.299561],["Q",218.398071,369.599609,246.798096,349.299683],["Q",275.19812,328.999756,305.598267,305.799805],["Q",339.398438,281.199829,366.198608,256.799805],["Q",392.998779,232.39978,409.098877,203.299744],["Q",425.198975,174.199707,425.198975,134.399658],["Q",425.198975,88.999634,399.09906,55.599731],["Q",372.999146,22.199829,330.299316,4.099915],["Q",287.599487,-14,235.599731,-14],["Q",205.800049,-14,182.400208,-8.100098],["Q",159.000366,-2.200195,142.200317,6.599731],["Q",128.600464,13.399658,117.500488,18.899719],["Q",106.400513,24.39978,95.800537,27.599976],["Q",85.800537,30.800171,78.400513,21.10022],["Q",71.000488,11.400269,67.000488,-7],["L",45.800415,-7],["Q",47.800415,25,48.800415,71],["Q",49.800415,117,49.800415,193],["L",71.000488,193],["Q",77.400513,138.799927,93.100403,97.399902],["Q",108.800293,55.999878,136.500305,32.499878],["Q",164.200317,8.999878,205.800659,8.999878],["Q",223.400757,8.999878,239.40094,16.199951],["Q",255.401123,23.400024,265.80127,39.000244],["Q",276.201416,54.600464,276.201416,80.000854],["Q",276.201416,124.000854,247.501282,153.200806],["Q",218.801147,182.400757,175.200928,216.400635],["Q",142.800781,242.400513,114.300659,267.500427],["Q",85.800537,292.600342,67.800476,323.100281],["Q",49.800415,353.60022,49.800415,393.400269],["Q",49.800415,438.400269,73.900269,469.000183],["Q",98.000122,499.600098,137.399902,515.5],["Q",176.799683,531.399902,221.799438,531.399902],["Z"]],"t":[["M",227.198486,681],["L",227.198486,516.999878],["L",345.199707,516.999878],["L",345.199707,496.999878],["L",227.198486,496.999878],["L",227.198486,93.200562],["Q",227.198486,62.999878,238.19873,50.299622],["Q",249.198975,37.599365,270.799316,37.599365],["Q",289.39978,37.599365,307.199951,51.299805],["Q",325.000122,65.000244,339.200195,97.80127],["L",356.200317,88.60144],["Q",339.600586,43.800903,307.100708,14.900452],["Q",274.60083,-14,219.00061,-14],["Q",185.600586,-14,160.900696,-5.5],["Q",136.200806,3,119.200806,19.599976],["Q",97.200806,42,90.200745,74.299988],["Q",83.200684,106.599976,83.200684,159],["L",83.200684,496.999878],["L",-0.799805,496.999878],["L",-0.799805,516.999878],["L",83.200684,516.999878],["L",83.200684,649.000732],["Q",125,649.400757,160.2995,656.900574],["Q",195.598999,664.400391,227.198486,681],["Z"]],"u":[["M",521.998413,528.399902],["L",521.998413,108.599976],["Q",521.998413,63.599976,536.098511,42.099976],["Q",550.198608,20.599976,585.998901,20.599976],["L",585.998901,-0.400024],["Q",554.998901,2.599976,523.998901,2.599976],["Q",482.399414,2.599976,445.999817,-0.400024],["Q",409.60022,-3.400024,378.00061,-11.400024],["L",378.00061,79.001099],["Q",353.600586,29.000488,311.100464,7.500244],["Q",268.600342,-14,217.000488,-14],["Q",175.400757,-14,149.100769,-3.100037],["Q",122.800781,7.799927,107.600708,25.199951],["Q",91.00061,44,84.00061,74.800049],["Q",77.00061,105.600098,77.00061,155],["L",77.00061,408.399902],["Q",77.00061,453.399902,63.400513,474.899902],["Q",49.800415,496.399902,13.000122,496.399902],["L",13.000122,517.399902],["Q",45.000122,514.399902,75.000122,514.399902],["Q",116.599609,514.399902,153.299194,517.899902],["Q",189.998779,521.399902,220.998413,528.399902],["L",220.998413,113.800781],["Q",220.998413,88.800537,225.598389,70.000244],["Q",230.198364,51.199951,243.198486,40.599731],["Q",256.198608,29.999512,280.799072,29.999512],["Q",307.799561,29.999512,329.599915,44.999878],["Q",351.400269,60.000244,364.700439,86.300842],["Q",378.00061,112.60144,378.00061,145.602173],["L",378.00061,408.399902],["Q",378.00061,453.399902,364.400513,474.899902],["Q",350.800415,496.399902,314.000122,496.399902],["L",314.000122,517.399902],["Q",346.000122,514.399902,376.000122,514.399902],["Q",417.599609,514.399902,454.299194,517.899902],["Q",490.998779,521.399902,521.998413,528.399902],["Z"]]},"source":{"page":"Site/index.html:112-117,131-137","fontUrl":"https://fonts.gstatic.com/s/playfairdisplay/v40/nuFiD-vYSZviVYUb_rj3ij__anPXDTzYgA.woff2","sha256":"e0c764a8e9e1cce92163c55bac4b2ad6cd4cf8c696ce2289ab5c41565e65b7e2","weight":700,"style":"normal"}};

/* ==== line-art-core.js ==== */
;/* Drawing tools for five imagined English Bay scenes. All spatial values are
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
      // Share the panorama across all five views.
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

/* ==== burrard-chart.js ==== */
;/* Generated by build_chart.py; source attribution: README.md. */
window.BurrardChart={"source":"OpenStreetMap contributors","license":"https://opendatacommons.org/licenses/odbl/1-0/","chartGuide":"https://www.charts.gc.ca/charts-cartes/charts-cartes-eng.asp?num=3493","origin":[-123.0858468,49.3108767],"originFeature":821162575,"targetFeature":223635729,"direction":[-0.5985418125911312,-0.8010915669136228],"target":[-166.28252240230418,-222.55341835676666],"bounds":[-540,-360,400,150],"land":[[[[400.0,-360.0],[-318.833,-360.0],[-319.218,-359.565],[-316.603,-356.951],[-318.528,-355.07],[-320.242,-353.401],[-320.829,-352.829],[-324.352,-354.597],[-326.262,-352.864],[-327.76,-353.117],[-328.891,-350.555],[-329.018,-350.266],[-327.445,-349.475],[-327.168,-348.507],[-327.161,-347.295],[-327.253,-346.428],[-327.575,-345.38],[-328.401,-343.649],[-329.103,-342.3],[-329.437,-341.464],[-329.959,-339.684],[-330.291,-337.983],[-330.567,-336.821],[-330.897,-335.994],[-331.484,-334.924],[-332.239,-334.032],[-333.014,-333.255],[-334.12,-332.443],[-335.091,-331.918],[-336.169,-331.596],[-336.988,-331.465],[-337.511,-331.49],[-337.988,-331.617],[-338.452,-331.832],[-338.949,-332.141],[-338.147,-332.997],[-337.957,-333.235],[-337.828,-333.655],[-337.768,-334.258],[-337.817,-334.385],[-337.935,-334.477],[-338.064,-334.503],[-338.218,-334.483],[-338.434,-334.401],[-338.642,-334.253],[-338.952,-333.908],[-339.433,-332.993],[-339.775,-332.084],[-342.493,-330.513],[-342.764,-330.059],[-342.762,-329.548],[-342.403,-328.177],[-342.085,-326.113],[-341.994,-323.941],[-342.176,-322.705],[-342.376,-321.791],[-342.539,-321.481],[-343.199,-320.78],[-343.732,-320.416],[-344.261,-320.354],[-344.579,-320.489],[-345.019,-320.926],[-345.924,-321.179],[-349.539,-320.557],[-349.721,-320.41],[-349.792,-320.313],[-349.835,-320.064],[-349.741,-319.904],[-349.438,-319.822],[-349.058,-319.747],[-348.903,-318.582],[-348.669,-316.474],[-348.67,-314.704],[-349.015,-313.269],[-349.284,-312.419],[-349.779,-311.951],[-350.326,-311.748],[-350.772,-311.836],[-350.907,-312.258],[-351.702,-312.595],[-352.901,-312.501],[-354.545,-312.029],[-354.909,-311.732],[-354.981,-311.359],[-354.477,-306.487],[-354.424,-303.683],[-354.496,-302.976],[-354.586,-302.078],[-354.864,-301.218],[-355.313,-300.208],[-355.918,-299.273],[-356.651,-298.452],[-357.653,-297.549],[-358.638,-297.207],[-359.594,-297.418],[-360.302,-298.109],[-360.245,-298.775],[-360.224,-298.975],[-360.18,-299.683],[-360.104,-299.875],[-360.202,-300.298],[-360.408,-300.755],[-360.719,-300.794],[-360.983,-300.556],[-361.168,-298.416],[-361.208,-297.893],[-360.936,-296.796],[-361.05,-296.07],[-361.277,-295.389],[-361.788,-294.614],[-362.23,-294.172],[-363.32,-293.034],[-363.608,-292.434],[-364.33,-290.019],[-368.509,-281.558],[-371.915,-273.19],[-372.027,-273.017],[-373.995,-269.957],[-376.327,-267.922],[-378.057,-267.298],[-379.752,-266.319],[-380.208,-265.885],[-380.387,-265.36],[-380.357,-264.799],[-380.267,-264.429],[-380.125,-264.222],[-379.346,-264.058],[-378.289,-263.943],[-378.19,-263.554],[-378.022,-261.474],[-377.515,-254.945],[-376.602,-247.79],[-375.463,-242.457],[-375.037,-237.302],[-374.905,-232.276],[-374.934,-228.757],[-375.137,-226.563],[-375.189,-225.429],[-375.7,-224.179],[-378.071,-222.119],[-378.83,-220.592],[-379.638,-219.794],[-380.574,-218.846],[-381.053,-218.415],[-381.374,-218.126],[-382.165,-217.263],[-382.864,-216.352],[-383.547,-215.572],[-385.098,-214.305],[-385.593,-214.182],[-386.029,-214.237],[-386.629,-214.592],[-386.755,-214.662],[-386.921,-214.715],[-387.188,-214.75],[-387.415,-214.723],[-387.669,-214.627],[-387.907,-214.446],[-390.158,-212.376],[-390.431,-212.124],[-391.025,-212.082],[-391.53,-212.055],[-391.959,-211.992],[-391.566,-211.733],[-391.435,-211.62],[-392.012,-210.733],[-392.741,-209.784],[-393.19,-209.386],[-393.702,-209.1],[-394.731,-208.858],[-395.857,-208.37],[-396.819,-207.694],[-397.102,-207.581],[-397.262,-207.637],[-398.364,-208.599],[-399.096,-208.995],[-398.295,-208.381],[-397.367,-207.541],[-397.345,-207.29],[-397.908,-206.564],[-398.941,-206.026],[-399.26,-205.29],[-399.552,-204.994],[-400.46,-204.073],[-401.568,-202.819],[-402.404,-201.869],[-403.044,-200.899],[-403.554,-200.061],[-404.248,-198.815],[-404.885,-197.646],[-405.51,-196.832],[-406.261,-195.991],[-407.946,-194.227],[-408.799,-193.335],[-410.044,-191.927],[-411.087,-190.673],[-412.035,-189.472],[-412.306,-189.27],[-412.614,-189.183],[-413.018,-188.404],[-413.668,-187.163],[-413.875,-186.884],[-415.384,-184.786],[-416.776,-182.807],[-417.24,-182.085],[-417.595,-181.427],[-417.784,-180.947],[-417.993,-180.301],[-418.062,-179.921],[-418.136,-179.411],[-418.172,-178.738],[-418.14,-178.094],[-418.25,-177.09],[-418.392,-174.554],[-418.608,-172.674],[-418.994,-169.206],[-419.166,-168.308],[-419.741,-165.411],[-420.767,-161.786],[-421.284,-160.582],[-421.989,-159.469],[-422.85,-158.565],[-423.611,-157.922],[-424.141,-157.785],[-424.28,-157.896],[-425.118,-158.456],[-425.811,-158.781],[-426.505,-159.031],[-427.224,-159.189],[-428.089,-159.241],[-428.953,-159.144],[-429.851,-158.933],[-430.761,-158.574],[-431.856,-158.164],[-432.929,-157.577],[-433.977,-157.003],[-434.707,-156.528],[-435.586,-155.88],[-436.241,-155.249],[-436.641,-154.704],[-436.944,-154.19],[-437.057,-153.863],[-437.199,-153.438],[-437.27,-152.887],[-437.194,-152.006],[-437.036,-151.391],[-437.172,-150.516],[-437.525,-149.279],[-437.935,-148.169],[-437.937,-146.882],[-438.168,-146.339],[-438.616,-145.429],[-439.16,-144.559],[-439.587,-143.865],[-439.82,-143.405],[-440.031,-142.84],[-440.606,-141.196],[-441.185,-139.753],[-442.107,-137.866],[-443.045,-136.159],[-443.939,-135.014],[-444.287,-134.303],[-444.861,-133.663],[-445.261,-133.285],[-446.63,-132.161],[-446.962,-131.969],[-447.421,-131.82],[-448.147,-131.68],[-448.886,-131.654],[-449.769,-131.719],[-450.556,-131.855],[-452.169,-132.161],[-452.895,-132.41],[-455.277,-133.565],[-456.873,-134.028],[-458.438,-134.404],[-460.064,-134.65],[-461.233,-134.701],[-462.251,-134.587],[-462.417,-134.666],[-462.543,-134.851],[-462.72,-134.989],[-462.93,-135.066],[-463.154,-135.075],[-463.37,-135.016],[-463.556,-134.895],[-463.696,-134.723],[-463.778,-134.517],[-463.794,-134.296],[-463.742,-134.08],[-463.955,-133.984],[-464.559,-133.635],[-465.087,-133.228],[-466.075,-132.318],[-467.168,-131.164],[-468.305,-129.835],[-469.35,-128.453],[-469.909,-127.644],[-470.311,-126.962],[-470.557,-126.393],[-470.679,-125.851],[-470.705,-124.408],[-470.783,-123.14],[-471.081,-121.242],[-471.999,-117.457],[-472.082,-117.062],[-472.288,-116.034],[-472.454,-114.867],[-472.55,-113.703],[-472.524,-112.803],[-472.472,-112.061],[-472.2,-110.918],[-472.116,-110.55],[-472.185,-110.163],[-472.348,-109.813],[-472.677,-109.334],[-473.138,-108.662],[-473.277,-108.438],[-473.325,-108.235],[-473.32,-107.982],[-473.224,-107.787],[-472.402,-106.615],[-472.31,-106.353],[-472.28,-106.103],[-472.293,-105.775],[-472.412,-105.375],[-472.771,-103.615],[-473.363,-101.774],[-473.651,-100.979],[-474.028,-100.249],[-474.166,-100.019],[-474.302,-99.816],[-474.491,-99.628],[-474.885,-99.324],[-475.223,-99.008],[-475.477,-98.623],[-475.611,-98.363],[-475.716,-98.075],[-475.82,-97.571],[-475.85,-97.156],[-475.819,-96.731],[-475.698,-96.221],[-475.523,-95.814],[-475.308,-95.486],[-475.121,-95.274],[-474.848,-95.045],[-474.521,-94.858],[-474.126,-94.73],[-473.054,-94.413],[-472.531,-94.193],[-472.038,-93.887],[-469.029,-91.715],[-468.551,-91.385],[-468.139,-91.204],[-467.681,-91.086],[-467.247,-91.01],[-466.263,-90.9],[-465.782,-90.766],[-465.178,-90.451],[-464.693,-90.046],[-464.169,-89.451],[-463.784,-88.766],[-463.353,-87.4],[-463.093,-85.774],[-462.394,-79.385],[-461.957,-76.104],[-461.793,-71.696],[-461.858,-69.752],[-462.203,-68.777],[-462.567,-68.128],[-462.087,-67.262],[-461.805,-66.434],[-461.497,-65.0],[-461.019,-61.669],[-460.526,-59.512],[-459.957,-56.721],[-459.542,-54.19],[-459.546,-53.458],[-459.624,-52.747],[-460.092,-51.387],[-460.253,-50.514],[-460.265,-50.031],[-460.016,-49.86],[-459.823,-49.718],[-459.589,-49.664],[-459.354,-49.707],[-458.862,-48.327],[-458.564,-47.231],[-458.398,-46.2],[-458.036,-44.283],[-457.45,-39.936],[-457.096,-36.352],[-456.976,-34.077],[-456.941,-32.834],[-457.008,-32.01],[-457.117,-31.416],[-457.266,-30.97],[-457.515,-30.462],[-457.69,-30.1],[-457.8,-29.877],[-457.83,-29.676],[-457.87,-28.163],[-457.905,-27.924],[-458.053,-27.636],[-458.254,-27.346],[-458.329,-27.153],[-458.381,-26.729],[-458.372,-26.48],[-458.314,-26.123],[-458.149,-25.557],[-458.095,-24.821],[-458.224,-24.318],[-458.256,-24.09],[-458.215,-23.402],[-458.13,-23.037],[-458.024,-22.845],[-457.892,-22.699],[-457.647,-22.503],[-457.294,-22.352],[-456.936,-22.272],[-456.553,-22.296],[-455.958,-22.372],[-455.518,-22.519],[-454.595,-23.044],[-454.014,-23.289],[-453.402,-23.389],[-452.812,-23.42],[-452.357,-23.363],[-451.719,-23.197],[-451.259,-22.991],[-450.789,-22.643],[-449.602,-21.528],[-448.564,-20.403],[-447.644,-19.184],[-447.118,-18.302],[-446.329,-16.413],[-446.202,-15.962],[-445.874,-15.428],[-445.617,-15.026],[-445.075,-14.443],[-444.716,-14.109],[-442.09,-11.747],[-441.536,-11.24],[-441.088,-10.878],[-440.571,-10.58],[-439.493,-10.042],[-437.652,-9.309],[-437.113,-9.05],[-436.568,-8.623],[-436.18,-8.305],[-435.762,-7.862],[-435.322,-7.291],[-434.938,-6.669],[-434.684,-6.107],[-434.446,-5.258],[-434.365,-4.51],[-434.321,-4.084],[-434.32,-3.642],[-434.534,-2.238],[-434.603,-0.99],[-434.597,0.75],[-434.479,2.145],[-434.275,3.169],[-434.269,3.311],[-434.318,3.452],[-434.484,3.688],[-434.549,3.811],[-434.567,3.964],[-434.501,4.213],[-434.379,4.405],[-434.274,4.493],[-434.151,4.528],[-433.445,4.45],[-433.357,4.459],[-433.265,4.507],[-432.399,5.321],[-431.557,6.262],[-431.122,6.798],[-429.926,8.382],[-429.058,9.36],[-429.193,9.53],[-429.224,9.683],[-429.229,9.828],[-429.176,9.994],[-429.084,10.112],[-428.953,10.226],[-428.704,10.339],[-428.419,10.505],[-428.082,10.746],[-427.828,10.444],[-426.777,11.274],[-425.775,11.938],[-425.147,12.293],[-422.009,13.972],[-421.397,14.445],[-420.719,15.026],[-418.806,16.856],[-418.327,17.187],[-417.677,17.5],[-417.143,17.711],[-416.461,17.886],[-415.81,17.979],[-415.032,18.002],[-413.387,18.036],[-412.867,18.077],[-412.286,18.23],[-410.916,18.756],[-410.338,18.965],[-409.483,19.194],[-408.675,19.425],[-406.148,19.942],[-405.508,20.113],[-404.978,20.291],[-404.394,20.539],[-402.946,21.199],[-401.693,21.701],[-400.596,22.037],[-399.337,22.343],[-397.954,22.609],[-397.377,22.651],[-394.113,22.911],[-393.457,23.03],[-392.836,23.213],[-392.067,23.537],[-391.586,23.808],[-390.852,24.341],[-389.982,25.163],[-389.645,25.412],[-389.256,25.596],[-388.762,25.696],[-387.887,25.792],[-386.646,26.028],[-385.173,26.396],[-384.058,26.675],[-383.035,27.043],[-380.456,28.1],[-379.931,28.218],[-379.406,28.288],[-377.029,28.345],[-376.329,28.433],[-375.262,28.664],[-374.571,28.883],[-374.069,29.101],[-373.321,29.473],[-372.945,29.692],[-372.053,30.242],[-371.027,30.75],[-370.353,30.951],[-370.077,31.007],[-368.271,31.152],[-367.201,31.169],[-366.213,31.16],[-365.863,31.209],[-362.813,31.991],[-362.431,32.0],[-362.011,31.89],[-361.701,31.672],[-361.426,31.366],[-361.277,31.077],[-361.108,30.281],[-360.407,26.981],[-358.96,25.014],[-353.334,22.767],[-352.696,22.514],[-352.136,22.177],[-351.624,21.788],[-350.986,21.233],[-350.361,20.529],[-349.535,19.322],[-349.01,18.317],[-347.516,14.084],[-345.997,10.883],[-342.794,7.437],[-340.719,4.768],[-337.985,-0.651],[-337.049,-2.046],[-336.219,-3.515],[-335.471,-4.835],[-334.894,-5.744],[-334.374,-6.431],[-334.19,-6.675],[-333.757,-7.248],[-333.358,-7.718],[-333.098,-8.024],[-331.892,-9.444],[-331.555,-9.841],[-331.392,-10.033],[-331.209,-10.33],[-331.051,-10.615],[-330.907,-11.053],[-330.619,-11.931],[-330.386,-12.748],[-330.229,-13.579],[-330.028,-14.943],[-329.819,-15.865],[-329.604,-16.499],[-329.193,-17.553],[-328.62,-18.86],[-327.702,-20.718],[-327.108,-21.824],[-326.605,-22.764],[-325.709,-24.487],[-325.316,-25.597],[-324.957,-26.926],[-324.66,-28.211],[-324.411,-29.554],[-324.21,-30.756],[-324.031,-32.19],[-323.851,-33.838],[-323.93,-34.699],[-323.944,-34.98],[-324.03,-35.359],[-324.208,-35.935],[-324.344,-36.565],[-324.407,-36.882],[-324.446,-37.296],[-324.443,-37.503],[-324.433,-37.697],[-324.392,-37.839],[-324.383,-37.893],[-324.369,-38.085],[-324.349,-38.21],[-324.278,-38.336],[-324.195,-38.445],[-324.101,-38.525],[-323.982,-38.606],[-323.939,-38.626],[-323.801,-38.785],[-323.575,-38.956],[-323.18,-39.15],[-321.285,-39.784],[-320.721,-40.011],[-320.109,-40.291],[-319.536,-40.637],[-316.528,-42.64],[-306.191,-50.183],[-305.632,-50.704],[-305.113,-51.253],[-304.743,-51.729],[-304.52,-52.064],[-303.605,-53.903],[-302.851,-55.198],[-301.865,-56.646],[-301.77,-56.802],[-301.331,-56.736],[-300.953,-56.746],[-300.618,-56.822],[-300.272,-56.976],[-299.994,-57.182],[-299.756,-57.441],[-299.604,-57.748],[-299.5,-58.021],[-299.446,-58.31],[-299.466,-58.619],[-299.542,-58.951],[-299.705,-59.28],[-299.94,-59.583],[-300.25,-59.826],[-300.56,-60.014],[-300.495,-60.208],[-300.209,-61.056],[-299.643,-62.342],[-299.01,-63.504],[-298.467,-64.303],[-298.211,-64.705],[-297.899,-65.411],[-297.656,-65.977],[-297.133,-67.292],[-296.495,-68.528],[-295.833,-69.723],[-295.371,-70.331],[-294.494,-71.248],[-293.571,-72.656],[-293.168,-73.558],[-292.713,-73.605],[-291.983,-73.749],[-291.261,-73.967],[-290.555,-74.217],[-289.66,-74.689],[-288.781,-75.215],[-288.088,-75.776],[-287.47,-76.328],[-286.703,-77.112],[-286.209,-77.612],[-285.752,-78.251],[-285.387,-78.858],[-284.946,-79.75],[-284.877,-80.048],[-284.881,-80.297],[-284.956,-80.55],[-284.618,-80.652],[-284.323,-80.728],[-284.488,-81.057],[-282.753,-81.661],[-281.809,-81.95],[-278.473,-82.73],[-277.152,-82.977],[-276.173,-83.122],[-274.7,-83.262],[-273.939,-83.302],[-272.518,-83.301],[-271.583,-83.249],[-270.311,-83.082],[-269.657,-82.871],[-268.37,-82.488],[-267.78,-82.341],[-267.176,-82.26],[-266.551,-82.214],[-266.385,-81.892],[-266.139,-81.624],[-265.832,-81.429],[-265.484,-81.322],[-265.142,-81.308],[-264.807,-81.379],[-264.5,-81.531],[-264.239,-81.754],[-264.042,-82.034],[-263.92,-82.354],[-263.882,-82.695],[-263.928,-83.034],[-263.141,-83.59],[-262.494,-84.172],[-262.029,-84.728],[-261.354,-85.767],[-260.573,-87.026],[-259.212,-88.97],[-258.028,-90.461],[-256.748,-92.102],[-255.264,-93.843],[-253.196,-96.042],[-251.858,-97.258],[-250.402,-98.412],[-248.78,-99.519],[-246.8,-100.743],[-245.099,-101.753],[-243.893,-102.33],[-243.298,-102.632],[-242.17,-103.52],[-241.23,-104.162],[-239.692,-105.046],[-239.351,-105.203],[-238.988,-105.286],[-238.651,-105.382],[-238.358,-105.54],[-236.133,-107.092],[-234.935,-107.866],[-233.864,-108.526],[-232.701,-109.169],[-231.574,-109.659],[-229.916,-110.179],[-228.653,-110.511],[-226.83,-110.944],[-224.762,-111.351],[-221.44,-111.731],[-218.277,-112.0],[-217.033,-111.95],[-216.255,-111.825],[-215.813,-111.705],[-215.35,-111.548],[-215.007,-111.329],[-213.782,-110.433],[-212.954,-109.759],[-212.049,-108.876],[-211.252,-108.017],[-210.646,-107.236],[-210.113,-106.414],[-209.743,-105.715],[-209.442,-104.952],[-209.386,-103.939],[-208.803,-103.85],[-208.327,-102.797],[-207.333,-101.537],[-205.706,-100.524],[-204.508,-100.168],[-204.406,-99.861],[-203.456,-99.503],[-202.798,-99.638],[-202.279,-100.098],[-202.199,-100.726],[-201.152,-101.607],[-200.444,-103.141],[-200.029,-104.689],[-199.604,-105.575],[-199.262,-106.442],[-199.232,-106.607],[-199.289,-106.765],[-199.419,-106.873],[-199.608,-106.899],[-199.96,-107.986],[-200.393,-109.414],[-200.831,-110.905],[-201.177,-112.265],[-201.384,-113.145],[-201.535,-113.983],[-201.666,-115.192],[-201.776,-116.812],[-201.862,-118.47],[-201.903,-118.819],[-201.977,-119.113],[-202.187,-119.76],[-203.483,-122.567],[-205.121,-126.057],[-205.439,-126.74],[-205.66,-127.087],[-205.955,-127.473],[-206.291,-127.735],[-206.235,-127.903],[-206.221,-128.067],[-206.246,-128.236],[-206.316,-128.401],[-206.437,-128.561],[-206.604,-128.646],[-206.808,-128.66],[-206.999,-128.617],[-207.199,-128.501],[-207.323,-128.353],[-207.737,-128.529],[-208.117,-128.626],[-208.534,-128.661],[-209.671,-128.641],[-215.732,-128.352],[-216.198,-128.348],[-216.915,-128.396],[-217.602,-128.498],[-220.098,-129.115],[-220.621,-129.212],[-220.981,-129.231],[-221.501,-129.209],[-221.968,-129.131],[-222.515,-128.964],[-223.123,-128.741],[-223.551,-128.488],[-224.049,-128.125],[-224.928,-127.259],[-225.707,-126.594],[-226.209,-126.214],[-227.783,-125.304],[-228.544,-124.915],[-229.217,-124.723],[-229.807,-124.653],[-230.459,-124.688],[-231.123,-124.841],[-231.691,-125.04],[-233.154,-126.323],[-234.46,-127.304],[-235.643,-128.521],[-236.832,-130.261],[-237.834,-131.659],[-238.937,-132.761],[-239.701,-133.132],[-240.805,-133.374],[-241.549,-133.355],[-242.159,-133.202],[-243.354,-132.779],[-244.978,-134.875],[-245.056,-136.676],[-245.726,-136.785],[-246.115,-137.455],[-246.053,-138.286],[-245.46,-138.768],[-244.804,-143.893],[-244.245,-144.961],[-243.604,-145.268],[-241.796,-145.708],[-239.54,-145.506],[-238.22,-145.73],[-237.18,-146.563],[-236.252,-147.955],[-232.617,-149.134],[-231.317,-149.666],[-230.577,-151.443],[-231.667,-154.72],[-233.325,-157.489],[-234.959,-161.458],[-237.598,-165.272],[-239.94,-167.723],[-242.892,-168.995],[-244.576,-169.034],[-245.973,-169.067],[-249.281,-168.649],[-250.871,-167.675],[-252.089,-166.295],[-251.86,-163.936],[-251.085,-162.132],[-248.221,-159.635],[-248.275,-158.894],[-248.713,-158.021],[-247.425,-156.973],[-247.694,-151.545],[-247.26,-147.638],[-247.936,-138.779],[-247.899,-138.247],[-247.341,-137.786],[-247.336,-137.455],[-247.33,-137.118],[-247.745,-137.036],[-247.995,-136.362],[-247.609,-131.693],[-249.684,-131.152],[-252.343,-130.587],[-253.576,-130.63],[-254.809,-130.77],[-256.33,-131.042],[-257.677,-131.426],[-258.997,-131.916],[-260.434,-132.571],[-261.4,-133.098],[-262.187,-133.615],[-263.272,-134.442],[-264.379,-135.506],[-265.091,-136.228],[-265.9,-137.229],[-266.591,-138.2],[-267.233,-139.263],[-268.59,-141.889],[-270.186,-145.198],[-270.367,-145.599],[-271.164,-147.204],[-271.692,-147.869],[-272.335,-148.45],[-272.991,-148.813],[-273.642,-149.049],[-274.389,-149.172],[-275.05,-149.172],[-275.68,-149.067],[-276.588,-148.778],[-277.708,-148.245],[-278.801,-147.606],[-280.025,-146.544],[-280.851,-145.634],[-282.316,-143.548],[-283.553,-141.392],[-284.847,-138.904],[-285.596,-137.225],[-286.501,-134.796],[-286.794,-134.264],[-287.243,-133.608],[-287.771,-133.005],[-288.418,-132.52],[-288.856,-132.248],[-289.428,-132.008],[-290.093,-131.872],[-290.941,-131.807],[-291.674,-131.836],[-292.516,-131.976],[-293.164,-132.168],[-293.627,-132.34],[-294.14,-132.573],[-294.726,-132.91],[-295.155,-133.238],[-297.682,-135.266],[-299.013,-136.351],[-299.911,-137.206],[-300.346,-137.67],[-301.599,-139.209],[-301.946,-139.612],[-302.303,-139.895],[-302.749,-140.139],[-303.152,-140.308],[-303.558,-140.393],[-304.173,-140.425],[-304.729,-140.351],[-307.816,-139.284],[-308.414,-139.114],[-308.925,-139.031],[-309.379,-139.001],[-309.674,-139.001],[-309.981,-139.008],[-313.281,-139.371],[-314.316,-139.512],[-315.204,-139.635],[-315.903,-139.761],[-316.481,-139.954],[-317.111,-140.298],[-317.794,-140.737],[-318.553,-141.258],[-319.226,-141.822],[-320.254,-142.762],[-321.556,-144.485],[-322.955,-146.605],[-323.966,-148.983],[-324.602,-151.124],[-325.095,-153.183],[-325.263,-153.996],[-325.478,-154.811],[-325.673,-155.437],[-325.366,-155.555],[-325.19,-155.707],[-325.046,-155.945],[-324.781,-156.347],[-324.492,-156.705],[-324.085,-156.998],[-322.867,-157.51],[-321.955,-157.587],[-321.607,-157.553],[-321.286,-157.472],[-320.861,-157.205],[-320.148,-156.642],[-319.803,-156.343],[-319.495,-156.124],[-319.19,-155.962],[-318.797,-155.78],[-318.576,-155.708],[-318.341,-155.65],[-318.097,-155.612],[-317.853,-155.594],[-317.661,-155.602],[-317.443,-155.637],[-317.16,-155.724],[-316.821,-155.902],[-316.176,-156.348],[-315.125,-157.05],[-314.443,-157.516],[-313.687,-158.086],[-313.164,-158.556],[-312.891,-158.821],[-312.605,-159.167],[-312.329,-159.572],[-311.943,-160.427],[-311.746,-160.822],[-311.639,-161.153],[-311.571,-161.446],[-311.553,-161.636],[-311.563,-161.842],[-311.586,-161.982],[-311.651,-162.097],[-312.298,-163.094],[-312.321,-163.124],[-312.136,-163.524],[-311.965,-164.406],[-311.567,-164.751],[-311.258,-165.06],[-310.958,-165.254],[-310.253,-165.884],[-307.747,-167.624],[-306.249,-168.665],[-305.606,-169.256],[-305.007,-170.187],[-304.731,-170.724],[-304.238,-171.532],[-303.119,-172.584],[-302.06,-173.673],[-301.257,-172.862],[-301.181,-172.943],[-296.897,-177.104],[-296.193,-176.445],[-292.675,-179.983],[-292.272,-179.592],[-291.621,-180.232],[-285.802,-174.257],[-285.745,-174.17],[-285.615,-174.039],[-285.493,-173.907],[-285.289,-173.702],[-284.718,-173.152],[-284.406,-172.838],[-284.293,-172.72],[-282.384,-174.676],[-282.182,-174.876],[-280.009,-176.934],[-279.691,-177.216],[-279.384,-177.446],[-279.018,-177.66],[-278.524,-177.942],[-273.085,-180.631],[-272.885,-180.771],[-272.352,-181.298],[-272.144,-181.519],[-272.035,-181.635],[-271.134,-180.87],[-269.996,-182.002],[-269.776,-182.228],[-270.673,-183.116],[-277.201,-189.795],[-271.119,-195.744],[-270.682,-195.845],[-270.128,-196.218],[-269.465,-196.908],[-269.21,-197.617],[-266.205,-200.586],[-264.188,-202.019],[-263.671,-201.832],[-262.625,-201.972],[-262.005,-202.121],[-261.421,-202.383],[-260.582,-202.788],[-260.108,-203.138],[-259.986,-203.502],[-258.46,-203.67],[-256.879,-203.614],[-255.322,-203.315],[-253.725,-202.862],[-251.096,-201.422],[-248.815,-199.383],[-246.098,-196.649],[-245.383,-195.972],[-245.636,-195.495],[-245.63,-194.935],[-245.353,-194.391],[-244.867,-194.174],[-244.39,-194.154],[-244.027,-194.199],[-240.897,-197.206],[-235.639,-201.902],[-230.578,-205.421],[-226.331,-207.574],[-220.934,-209.416],[-216.628,-210.089],[-215.747,-210.071],[-215.747,-209.385],[-214.989,-209.24],[-214.941,-209.421],[-214.147,-209.12],[-211.982,-208.013],[-210.611,-206.978],[-209.363,-205.872],[-208.105,-204.455],[-207.382,-203.514],[-201.571,-207.173],[-201.031,-206.384],[-200.925,-206.205],[-199.803,-206.635],[-200.292,-207.806],[-198.13,-209.168],[-195.157,-210.387],[-191.55,-211.86],[-185.753,-213.805],[-183.354,-214.558],[-184.31,-216.292],[-186.803,-219.889],[-188.544,-222.442],[-189.89,-224.553],[-189.751,-225.871],[-185.645,-227.738],[-186.1,-228.732],[-175.466,-233.743],[-174.244,-234.455],[-167.743,-238.421],[-168.151,-238.993],[-167.139,-239.667],[-165.537,-240.61],[-165.391,-240.323],[-164.347,-240.686],[-159.591,-238.088],[-159.527,-237.795],[-159.589,-237.461],[-160.594,-235.458],[-160.564,-235.223],[-160.48,-235.038],[-160.327,-234.977],[-159.991,-235.161],[-159.231,-236.417],[-158.517,-237.492],[-154.265,-245.583],[-153.107,-246.241],[-152.093,-246.455],[-151.05,-246.363],[-149.121,-245.499],[-147.522,-244.949],[-145.385,-243.927],[-144.569,-243.74],[-143.562,-243.415],[-142.601,-243.03],[-141.469,-242.451],[-140.518,-242.422],[-139.233,-242.3],[-138.02,-242.467],[-136.9,-242.203],[-135.794,-242.444],[-135.365,-242.615],[-131.077,-244.578],[-130.229,-244.823],[-129.494,-245.374],[-128.183,-245.374],[-127.308,-245.943],[-123.584,-247.343],[-122.106,-247.675],[-120.855,-247.929],[-119.711,-248.296],[-118.67,-248.147],[-117.874,-247.518],[-117.488,-246.514],[-117.149,-245.829],[-116.436,-245.35],[-115.511,-245.042],[-114.855,-245.059],[-114.155,-245.425],[-113.314,-246.081],[-112.971,-246.92],[-112.681,-248.139],[-112.713,-249.202],[-112.777,-250.224],[-112.668,-251.772],[-112.76,-252.18],[-112.847,-252.57],[-112.75,-253.125],[-111.946,-254.114],[-111.028,-254.822],[-109.247,-255.515],[-107.689,-255.481],[-106.272,-255.316],[-103.26,-254.949],[-101.34,-254.122],[-99.325,-253.606],[-96.134,-253.352],[-92.636,-253.169],[-91.133,-253.197],[-90.77,-252.95],[-89.875,-251.294],[-89.346,-248.71],[-89.321,-248.013],[-89.193,-239.383],[-88.622,-238.682],[-87.838,-238.452],[-84.855,-239.198],[-84.341,-239.507],[-83.757,-240.12],[-83.334,-241.512],[-82.962,-242.914],[-81.836,-245.569],[-80.655,-251.176],[-79.574,-252.953],[-78.025,-254.751],[-77.551,-254.874],[-77.062,-254.745],[-67.54,-252.055],[-67.312,-249.684],[-68.663,-246.197],[-68.748,-245.754],[-68.627,-245.184],[-68.325,-244.861],[-68.358,-244.6],[-68.86,-243.819],[-73.659,-237.899],[-74.301,-237.331],[-76.048,-236.394],[-81.921,-233.856],[-91.787,-230.115],[-101.63,-226.26],[-104.565,-224.925],[-105.264,-224.393],[-105.975,-223.474],[-106.359,-222.673],[-106.572,-221.629],[-106.647,-220.744],[-106.492,-219.84],[-106.136,-218.954],[-103.931,-213.464],[-100.996,-207.04],[-100.721,-206.714],[-100.346,-206.655],[-100.12,-206.137],[-99.012,-203.596],[-92.555,-206.309],[-45.143,-226.473],[-38.845,-229.129],[-38.422,-213.443],[-13.495,-224.094],[-12.381,-223.816],[-5.158,-227.063],[-5.025,-227.207],[-4.969,-227.37],[-4.948,-241.406],[-4.888,-242.091],[-4.743,-242.444],[4.145,-246.284],[5.028,-246.482],[5.361,-246.485],[7.06,-246.176],[7.136,-246.033],[8.365,-246.04],[8.419,-246.183],[10.038,-246.642],[10.372,-246.807],[10.057,-259.264],[10.753,-259.282],[11.027,-259.289],[11.309,-259.586],[11.164,-260.469],[11.169,-261.22],[11.335,-261.473],[11.23,-265.273],[11.304,-268.673],[11.414,-270.174],[11.618,-270.548],[12.806,-270.911],[16.786,-271.127],[18.527,-271.047],[20.028,-271.114],[20.732,-270.73],[21.552,-269.837],[21.694,-269.176],[22.087,-263.745],[22.608,-262.31],[22.896,-261.267],[23.019,-260.289],[23.202,-260.009],[23.549,-259.764],[24.736,-259.491],[25.079,-258.192],[25.346,-254.592],[24.064,-251.15],[23.383,-247.718],[23.703,-246.558],[24.536,-245.432],[27.097,-245.067],[28.139,-243.349],[29.477,-239.975],[30.129,-239.241],[30.621,-239.077],[31.916,-238.243],[35.678,-238.562],[36.123,-241.363],[36.075,-244.077],[36.358,-246.752],[36.468,-250.839],[36.361,-252.479],[36.62,-253.827],[36.921,-254.608],[37.268,-257.109],[38.29,-257.331],[38.931,-257.206],[39.273,-257.038],[39.297,-255.404],[39.661,-253.31],[39.533,-238.644],[39.647,-237.75],[39.938,-237.158],[40.863,-236.951],[41.984,-236.885],[42.815,-237.107],[43.133,-237.36],[43.778,-238.108],[45.385,-238.619],[47.207,-239.199],[47.851,-239.016],[48.704,-238.412],[49.248,-237.937],[50.058,-237.457],[51.366,-236.714],[52.327,-236.071],[53.341,-235.977],[55.131,-234.868],[55.7,-234.489],[56.011,-234.283],[56.329,-234.211],[56.423,-220.3],[52.308,-219.011],[52.036,-218.893],[51.906,-218.727],[51.815,-218.56],[51.753,-218.337],[51.755,-212.369],[51.878,-212.055],[52.076,-211.894],[52.315,-211.831],[57.65,-213.527],[104.559,-228.65],[104.689,-212.276],[110.881,-212.307],[112.924,-212.317],[112.685,-230.531],[112.517,-242.868],[120.623,-242.97],[122.322,-242.539],[122.192,-235.396],[122.649,-234.629],[122.961,-234.274],[123.401,-234.186],[127.239,-234.158],[130.787,-234.277],[132.111,-234.34],[132.323,-234.737],[132.167,-235.621],[132.337,-235.912],[132.853,-235.811],[133.313,-235.652],[136.481,-235.608],[136.494,-236.295],[136.56,-237.38],[136.383,-241.41],[136.827,-242.691],[138.124,-242.955],[139.777,-243.042],[140.502,-242.105],[140.537,-241.579],[140.645,-239.922],[141.469,-237.124],[142.057,-236.276],[142.642,-233.997],[143.305,-233.166],[145.554,-233.405],[145.9,-231.286],[146.147,-230.449],[145.157,-229.7],[145.078,-229.297],[145.365,-228.663],[145.289,-227.785],[146.46,-226.782],[147.479,-226.748],[149.783,-227.885],[150.853,-228.053],[151.559,-227.845],[152.158,-227.404],[152.089,-226.978],[151.982,-226.692],[151.583,-225.277],[151.489,-224.584],[151.536,-224.363],[151.718,-223.611],[152.688,-221.67],[153.325,-220.222],[155.229,-218.901],[155.949,-218.245],[156.797,-217.356],[158.321,-214.773],[159.277,-212.962],[159.437,-212.106],[160.456,-210.471],[161.677,-209.246],[162.35,-209.272],[163.974,-209.94],[165.17,-209.497],[165.355,-209.142],[165.671,-208.505],[167.23,-207.289],[168.773,-205.897],[169.273,-205.656],[171.396,-203.913],[173.368,-202.444],[177.558,-199.272],[182.76,-194.243],[184.717,-192.188],[186.953,-190.632],[189.111,-189.294],[191.231,-189.811],[191.931,-189.609],[192.716,-189.05],[193.92,-187.432],[194.396,-187.075],[195.98,-186.209],[198.439,-184.972],[204.641,-181.777],[210.754,-178.952],[214.513,-176.69],[221.003,-173.568],[226.683,-171.241],[227.397,-170.704],[229.71,-169.894],[230.463,-169.933],[232.914,-169.28],[233.678,-169.189],[234.382,-169.259],[234.956,-169.587],[235.391,-170.009],[235.545,-170.511],[235.661,-173.653],[235.944,-174.671],[236.51,-175.221],[237.058,-175.513],[242.628,-175.519],[243.082,-175.197],[243.418,-174.584],[243.688,-174.335],[245.637,-174.175],[246.523,-174.057],[246.917,-173.529],[247.19,-172.791],[247.468,-172.337],[249.88,-171.521],[252.25,-171.248],[254.463,-171.447],[256.321,-171.841],[257.351,-172.666],[258.068,-176.971],[259.028,-178.386],[259.486,-179.299],[259.806,-180.722],[260.144,-181.663],[260.498,-182.116],[262.411,-183.234],[267.62,-185.779],[268.623,-185.825],[269.652,-186.311],[271.725,-188.252],[273.118,-188.981],[273.902,-188.821],[274.345,-188.059],[275.295,-187.006],[276.373,-186.053],[277.51,-185.267],[278.926,-185.161],[281.263,-185.344],[283.232,-185.203],[287.459,-186.364],[291.298,-186.829],[294.076,-187.273],[295.792,-187.412],[297.493,-187.984],[299.167,-188.945],[300.021,-189.746],[300.706,-191.286],[301.236,-192.822],[301.243,-194.55],[301.851,-196.213],[303.268,-197.472],[304.754,-198.312],[305.858,-198.718],[307.739,-199.135],[310.45,-199.029],[313.462,-199.16],[315.145,-199.567],[316.556,-200.257],[317.442,-201.83],[317.451,-202.893],[317.875,-202.867],[318.753,-203.565],[319.533,-204.012],[320.525,-204.22],[321.502,-204.236],[322.296,-204.126],[322.647,-203.987],[322.762,-203.795],[322.922,-203.108],[323.301,-202.677],[323.523,-202.659],[323.797,-202.753],[323.944,-203.022],[324.192,-204.108],[324.496,-204.923],[325.744,-205.461],[326.752,-205.31],[328.031,-204.83],[328.976,-204.486],[329.276,-204.404],[330.448,-204.401],[330.777,-204.548],[331.554,-205.079],[334.345,-206.587],[336.446,-207.784],[336.707,-207.854],[338.024,-207.405],[339.264,-206.6],[339.66,-206.2],[339.809,-205.771],[339.813,-205.38],[339.22,-204.107],[338.44,-203.116],[337.727,-202.026],[337.152,-200.276],[337.127,-200.013],[337.205,-199.689],[337.346,-199.52],[338.454,-199.228],[340.359,-198.833],[342.004,-198.533],[343.73,-198.265],[345.578,-197.85],[346.012,-197.851],[346.858,-198.049],[347.998,-198.571],[350.327,-200.021],[351.189,-200.916],[351.589,-201.431],[352.719,-202.092],[352.966,-202.185],[353.294,-202.194],[353.56,-202.045],[353.916,-201.678],[354.288,-201.087],[357.321,-197.996],[357.916,-197.615],[360.657,-195.009],[360.775,-194.944],[361.504,-194.901],[362.978,-193.652],[365.54,-191.481],[366.76,-189.962],[370.269,-187.124],[371.448,-185.916],[375.235,-183.753],[375.512,-183.804],[377.186,-182.885],[379.56,-181.343],[380.861,-181.189],[382.104,-181.55],[383.145,-182.512],[384.39,-184.264],[387.769,-181.995],[390.687,-179.425],[392.239,-176.829],[393.226,-175.535],[393.599,-175.425],[394.214,-175.698],[395.675,-177.87],[400.0,-176.954],[400.0,-360.0]]],[[[400.0,150.0],[400.0,-125.129],[399.128,-126.27],[398.32,-127.146],[397.954,-128.565],[397.114,-132.595],[396.578,-132.605],[396.219,-132.091],[395.862,-130.917],[395.914,-129.794],[396.032,-128.731],[395.907,-126.475],[396.022,-124.241],[396.474,-122.802],[396.648,-116.511],[396.615,-115.359],[396.005,-113.893],[395.256,-112.144],[393.99,-112.287],[394.118,-113.171],[393.876,-113.953],[392.434,-114.075],[391.445,-114.162],[391.574,-115.635],[389.616,-115.971],[385.382,-115.778],[384.293,-115.431],[384.049,-115.21],[384.092,-113.829],[384.175,-113.436],[384.324,-106.414],[384.277,-103.304],[384.246,-102.591],[383.742,-102.13],[383.611,-101.759],[383.637,-101.341],[383.765,-101.009],[384.029,-100.753],[384.02,-97.333],[383.938,-94.15],[383.768,-93.689],[383.462,-93.237],[382.971,-92.838],[380.827,-92.506],[378.335,-92.525],[376.64,-92.446],[375.515,-92.597],[375.195,-92.753],[374.695,-93.482],[374.557,-94.22],[374.61,-100.565],[374.174,-113.854],[373.932,-114.373],[373.606,-114.891],[372.97,-114.919],[372.43,-114.769],[369.252,-114.568],[366.257,-113.945],[365.157,-113.914],[364.718,-114.076],[364.539,-114.623],[364.559,-126.254],[364.744,-127.986],[364.58,-129.577],[364.589,-134.407],[364.525,-136.405],[364.603,-137.486],[364.701,-137.509],[365.936,-137.791],[365.731,-138.627],[365.615,-139.099],[294.761,-124.562],[294.981,-123.263],[299.748,-121.342],[301.509,-121.717],[303.024,-122.003],[302.153,-121.088],[302.018,-120.189],[302.316,-119.344],[302.852,-118.912],[303.646,-118.358],[309.171,-94.331],[309.459,-92.951],[310.096,-90.53],[310.006,-88.382],[309.952,-84.826],[310.401,-81.408],[309.537,-76.094],[310.184,-72.803],[311.229,-64.8],[311.387,-60.43],[310.637,-58.076],[310.105,-56.948],[308.781,-56.898],[306.87,-57.362],[305.662,-66.81],[305.109,-75.464],[305.132,-79.125],[305.565,-82.789],[305.649,-85.373],[305.66,-86.423],[305.13,-88.442],[304.853,-90.182],[304.131,-92.531],[303.149,-96.88],[300.84,-107.413],[300.368,-108.545],[299.821,-109.42],[299.801,-110.592],[299.563,-110.987],[299.307,-110.468],[299.376,-108.954],[299.861,-108.116],[300.965,-103.857],[303.566,-93.153],[304.473,-90.434],[304.557,-88.358],[304.609,-86.472],[304.231,-84.783],[301.427,-84.013],[299.282,-83.9],[299.21,-84.215],[298.325,-83.938],[295.227,-96.64],[292.05,-108.545],[291.605,-108.386],[290.469,-111.307],[289.826,-113.497],[289.395,-113.785],[288.601,-113.591],[287.207,-113.084],[286.707,-114.079],[285.291,-113.368],[285.782,-112.39],[284.078,-111.537],[283.676,-111.163],[283.57,-110.665],[283.66,-110.188],[285.008,-107.525],[285.145,-106.722],[285.85,-105.351],[284.629,-104.723],[283.174,-104.081],[281.695,-103.341],[273.211,-99.361],[271.764,-98.614],[271.227,-97.996],[267.439,-97.174],[263.661,-95.706],[261.143,-93.607],[260.794,-93.436],[259.826,-92.972],[258.516,-92.349],[244.686,-85.813],[254.369,-75.712],[256.872,-73.138],[257.619,-72.366],[257.881,-70.995],[258.238,-69.518],[257.774,-69.287],[252.989,-67.031],[251.553,-66.355],[249.825,-65.541],[238.081,-74.356],[236.97,-75.17],[231.052,-79.622],[222.233,-75.331],[221.297,-77.306],[219.268,-76.31],[220.213,-74.439],[203.719,-66.615],[202.281,-65.939],[193.85,-61.955],[195.011,-49.798],[195.027,-49.454],[194.565,-49.203],[192.3,-48.409],[191.901,-48.362],[189.849,-48.427],[187.716,-48.88],[183.824,-49.999],[176.872,-51.096],[175.215,-51.221],[174.943,-51.323],[174.295,-51.96],[173.913,-52.218],[167.121,-53.794],[161.338,-54.968],[160.985,-54.853],[160.447,-54.466],[159.785,-54.285],[157.754,-54.895],[157.183,-55.177],[156.563,-55.97],[155.369,-56.97],[154.771,-57.279],[149.738,-58.082],[146.9,-58.293],[142.515,-58.242],[138.729,-58.503],[137.501,-59.825],[137.456,-60.567],[121.767,-62.113],[121.434,-61.692],[121.376,-59.755],[120.342,-59.142],[117.017,-59.562],[110.933,-59.814],[109.139,-60.302],[106.811,-60.377],[105.367,-60.646],[99.755,-60.116],[95.95,-60.451],[76.197,-47.076],[75.637,-45.733],[75.43,-44.356],[75.869,-42.682],[73.183,-40.889],[73.037,-40.417],[71.877,-40.159],[66.777,-47.952],[65.666,-49.628],[65.374,-50.017],[64.534,-49.513],[62.646,-52.474],[61.755,-51.821],[70.616,-38.62],[67.842,-39.734],[66.076,-38.642],[65.59,-39.333],[63.812,-38.144],[64.359,-37.376],[63.708,-36.952],[64.844,-35.228],[63.798,-34.251],[62.431,-33.757],[60.835,-33.757],[59.634,-33.365],[57.637,-31.248],[56.41,-30.519],[50.712,-27.177],[50.915,-25.188],[51.684,-24.072],[51.436,-23.898],[51.03,-24.29],[50.604,-24.404],[50.105,-24.297],[49.952,-24.031],[49.912,-23.805],[49.353,-23.505],[49.24,-23.126],[48.599,-22.817],[48.742,-22.599],[49.679,-21.136],[49.878,-21.275],[50.279,-20.651],[50.168,-20.532],[50.514,-19.968],[48.172,-18.644],[47.481,-19.621],[47.033,-19.674],[45.029,-18.256],[43.345,-17.052],[42.972,-16.758],[42.528,-16.332],[42.429,-16.379],[42.215,-16.287],[42.024,-16.507],[41.196,-16.082],[40.983,-16.39],[40.123,-15.796],[39.645,-15.7],[38.175,-14.761],[37.811,-14.856],[37.19,-15.717],[36.753,-15.975],[36.399,-15.869],[34.606,-14.34],[34.302,-13.848],[34.331,-13.284],[34.547,-12.687],[35.77,-10.943],[36.434,-9.985],[35.577,-9.443],[34.938,-10.376],[30.669,-7.492],[29.897,-8.683],[28.434,-7.716],[29.193,-6.612],[29.426,-6.242],[29.29,-6.077],[29.054,-5.911],[28.462,-5.512],[24.63,-11.338],[23.844,-10.823],[22.076,-13.49],[19.44,-11.71],[20.17,-10.585],[19.883,-10.355],[19.613,-10.22],[19.442,-10.433],[19.627,-10.642],[19.509,-10.819],[19.314,-11.078],[19.03,-11.407],[18.514,-11.066],[18.34,-11.192],[17.877,-11.894],[18.355,-12.243],[17.882,-12.924],[17.098,-12.443],[15.38,-14.953],[15.053,-14.72],[14.961,-14.839],[14.632,-14.515],[14.514,-13.829],[15.873,-11.743],[15.351,-11.388],[13.965,-13.508],[13.468,-13.816],[12.428,-15.481],[12.006,-15.798],[11.581,-15.464],[11.62,-15.345],[11.085,-14.983],[10.931,-15.114],[10.652,-14.864],[10.652,-14.696],[10.759,-14.25],[11.608,-13.08],[11.822,-12.061],[13.201,-9.98],[12.67,-9.608],[11.284,-11.702],[10.944,-11.778],[10.748,-11.918],[10.247,-11.629],[10.285,-11.518],[9.989,-11.292],[11.813,-8.536],[11.231,-8.224],[11.527,-7.708],[12.138,-8.091],[12.23,-7.983],[11.961,-7.781],[12.374,-7.185],[12.019,-6.925],[11.544,-6.476],[8.317,-4.35],[10.774,-0.487],[7.181,1.956],[6.801,3.716],[7.08,4.251],[4.082,6.224],[3.587,5.862],[2.668,4.506],[3.03,4.278],[2.17,2.958],[1.113,3.7],[0.831,3.642],[0.597,3.645],[0.342,3.686],[0.171,3.731],[0.04,3.784],[-0.198,3.957],[-0.389,4.148],[-0.512,4.379],[-0.562,4.544],[-0.591,4.723],[-1.913,5.48],[-2.069,5.469],[-2.336,5.489],[-2.65,5.597],[-2.902,5.758],[-3.104,5.963],[-3.258,6.23],[-4.978,7.311],[-5.194,7.344],[-5.424,7.453],[-5.667,7.623],[-5.879,7.826],[-6.027,8.068],[-6.08,8.202],[-7.164,9.052],[-7.356,9.416],[-7.461,9.827],[-7.348,10.998],[-7.328,11.554],[-7.565,12.023],[-8.344,13.196],[-8.968,14.169],[-7.107,17.582],[-8.227,20.46],[-8.488,21.052],[-8.647,21.659],[-9.26,23.761],[-9.818,24.871],[-10.364,26.721],[-10.445,27.78],[-10.913,28.614],[-11.69,29.079],[-12.138,29.382],[-12.926,29.674],[-13.767,30.269],[-14.726,30.991],[-15.743,31.584],[-17.407,33.008],[-19.778,34.49],[-23.921,37.096],[-25.731,38.044],[-27.325,39.061],[-28.696,39.769],[-28.947,39.729],[-29.162,39.459],[-30.62,36.61],[-31.906,34.333],[-33.12,31.967],[-33.745,30.72],[-34.545,28.813],[-35.097,26.636],[-35.351,24.479],[-35.458,23.057],[-35.183,21.458],[-35.246,20.963],[-35.655,20.746],[-36.015,20.735],[-36.32,20.967],[-36.581,21.379],[-36.64,22.131],[-36.422,25.189],[-35.582,28.758],[-33.16,35.142],[-31.966,36.608],[-29.206,41.707],[-29.032,42.321],[-29.629,42.74],[-33.826,35.745],[-35.417,32.357],[-36.453,29.905],[-37.459,28.312],[-37.677,26.529],[-38.123,24.209],[-43.033,24.005],[-43.212,24.542],[-44.651,24.531],[-44.875,23.939],[-49.755,23.533],[-50.219,23.509],[-59.231,23.044],[-59.51,22.204],[-63.875,22.988],[-69.191,22.26],[-72.548,22.988],[-75.738,22.428],[-81.67,22.708],[-85.307,22.988],[-104.482,23.253],[-104.467,24.076],[-104.416,27.057],[-103.922,55.985],[-104.482,58.783],[-105.416,60.534],[-106.347,61.539],[-106.638,58.416],[-107.721,57.09],[-108.79,54.924],[-109.493,32.28],[-108.977,30.262],[-108.586,28.925],[-109.322,27.239],[-109.523,25.554],[-110.283,0.963],[-110.768,-2.137],[-115.972,-1.857],[-116.122,0.339],[-115.631,20.386],[-111.607,20.19],[-111.215,30.654],[-112.03,31.439],[-113.446,32.127],[-126.1,31.964],[-126.866,31.324],[-127.666,30.197],[-130.86,30.466],[-130.953,28.232],[-131.036,20.773],[-132.488,20.789],[-133.852,20.804],[-133.771,28.263],[-133.737,29.128],[-135.501,29.076],[-135.696,20.666],[-135.897,20.338],[-138.931,20.194],[-139.149,20.076],[-139.291,19.888],[-139.424,19.631],[-139.531,13.094],[-139.658,11.579],[-139.866,11.022],[-140.002,10.536],[-140.269,-0.403],[-140.432,-1.465],[-140.567,-1.705],[-140.77,-1.903],[-141.153,-2.024],[-141.904,-2.1],[-143.057,-2.055],[-143.786,-1.883],[-144.467,-1.551],[-144.961,-1.105],[-145.392,-0.602],[-145.646,-0.234],[-145.741,0.102],[-145.706,1.828],[-145.428,4.854],[-145.059,6.834],[-145.001,8.111],[-145.183,10.457],[-145.371,11.08],[-145.503,15.653],[-146.228,17.552],[-146.715,15.725],[-146.743,10.496],[-146.773,8.356],[-147.187,5.623],[-147.287,3.254],[-147.104,-0.233],[-147.145,-2.055],[-147.179,-2.284],[-147.332,-2.489],[-147.537,-2.602],[-148.006,-2.695],[-151.325,-2.474],[-151.981,-2.512],[-152.595,-2.659],[-154.623,-4.298],[-156.953,-6.461],[-157.14,-6.761],[-157.238,-7.102],[-157.438,-8.372],[-157.512,-8.647],[-157.663,-8.9],[-157.922,-9.13],[-158.154,-9.157],[-158.399,-9.095],[-158.716,-8.806],[-158.881,-8.397],[-158.985,-2.008],[-159.014,-1.696],[-159.083,-1.606],[-160.327,-0.993],[-160.777,-0.839],[-161.283,-0.852],[-162.159,-1.528],[-162.605,-1.661],[-166.966,-1.389],[-168.475,-1.567],[-169.974,-1.416],[-172.814,-0.837],[-174.711,-0.99],[-175.359,-0.888],[-177.285,-0.31],[-178.394,-0.201],[-179.184,0.052],[-179.763,0.437],[-180.065,0.979],[-180.29,1.879],[-180.403,3.166],[-180.285,3.461],[-179.927,3.524],[-179.662,3.534],[-179.643,4.555],[-179.934,4.609],[-180.106,4.765],[-180.18,7.497],[-180.202,12.4],[-179.868,18.108],[-179.919,18.982],[-181.013,23.507],[-180.877,24.802],[-181.324,25.235],[-182.021,25.007],[-182.953,24.067],[-186.149,21.686],[-188.326,19.418],[-188.635,18.916],[-188.759,18.386],[-188.66,14.811],[-188.379,2.254],[-188.262,1.251],[-187.884,-0.024],[-187.098,-1.502],[-186.775,-2.299],[-186.07,-5.321],[-185.607,-8.314],[-185.142,-11.164],[-184.986,-13.993],[-185.002,-16.738],[-184.989,-19.405],[-185.047,-20.23],[-185.239,-20.892],[-185.504,-21.477],[-186.162,-22.19],[-186.458,-22.748],[-186.688,-23.28],[-187.341,-23.481],[-188.334,-23.518],[-189.376,-23.387],[-190.329,-23.134],[-192.658,-22.168],[-199.779,-18.207],[-200.284,-17.726],[-200.758,-17.159],[-201.078,-16.557],[-201.131,-16.038],[-201.029,-15.451],[-201.161,-15.074],[-201.419,-14.882],[-204.689,-13.183],[-206.776,-12.697],[-208.103,-12.212],[-209.602,-11.325],[-211.371,-9.921],[-213.546,-8.741],[-215.181,-7.788],[-215.585,-7.385],[-215.946,-6.652],[-217.517,-5.591],[-218.727,-4.614],[-219.174,-3.925],[-219.604,-3.163],[-220.064,-1.353],[-220.572,0.56],[-221.58,2.071],[-221.993,2.424],[-222.563,2.557],[-224.047,2.351],[-225.055,1.724],[-226.053,1.151],[-227.082,1.246],[-228.541,-1.025],[-229.591,-0.374],[-248.123,10.164],[-261.627,17.727],[-266.903,20.669],[-268.217,21.4],[-269.98,22.055],[-270.636,21.489],[-270.339,21.257],[-271.619,19.518],[-272.203,18.142],[-272.278,17.966],[-272.716,18.053],[-272.499,19.803],[-271.23,21.697],[-270.899,21.646],[-270.415,22.338],[-270.82,23.703],[-272.329,24.059],[-272.894,24.754],[-273.348,25.653],[-273.693,26.555],[-276.659,28.14],[-279.566,29.36],[-280.503,30.121],[-285.143,34.011],[-296.111,42.908],[-302.657,45.817],[-307.19,46.712],[-311.331,47.384],[-317.43,50.293],[-323.362,56.0],[-327.395,61.221],[-329.182,59.917],[-331.364,59.414],[-334.385,60.085],[-336.907,63.18],[-335.858,65.627],[-336.475,68.574],[-336.918,70.17],[-337.117,70.873],[-337.017,74.114],[-337.823,82.649],[-337.581,83.484],[-337.602,84.368],[-339.908,89.713],[-339.927,91.289],[-339.254,92.404],[-339.327,94.561],[-338.696,98.222],[-339.81,99.421],[-341.065,99.823],[-341.898,99.43],[-342.466,97.458],[-343.71,96.315],[-346.503,95.64],[-350.779,96.589],[-353.625,95.98],[-358.661,93.392],[-362.998,92.972],[-364.285,93.482],[-365.114,94.154],[-365.183,94.816],[-364.807,95.24],[-363.983,95.645],[-362.631,95.476],[-360.327,95.86],[-357.004,97.496],[-356.151,97.916],[-352.41,100.548],[-350.526,102.093],[-349.242,103.146],[-348.385,104.702],[-347.44,105.618],[-346.415,107.22],[-347.638,107.952],[-349.224,108.901],[-349.719,109.197],[-350.598,109.724],[-352.201,110.683],[-354.333,109.578],[-358.711,107.134],[-360.389,106.406],[-361.135,106.274],[-362.082,106.199],[-367.976,106.207],[-371.524,106.495],[-373.789,106.765],[-375.351,107.039],[-377.232,107.8],[-380.673,109.624],[-382.413,110.927],[-384.546,112.729],[-386.023,113.856],[-387.329,114.73],[-388.637,115.462],[-390.591,116.155],[-392.081,116.561],[-393.264,116.72],[-394.053,116.567],[-395.084,116.01],[-396.085,115.099],[-396.918,114.192],[-397.647,112.841],[-398.207,112.546],[-399.011,111.702],[-401.446,110.027],[-407.48,107.526],[-407.882,107.439],[-408.279,107.456],[-408.776,107.643],[-409.306,108.096],[-409.403,108.303],[-409.397,108.42],[-409.337,108.47],[-409.236,108.477],[-409.096,108.416],[-408.529,107.948],[-408.116,107.998],[-407.499,108.202],[-407.4,108.303],[-407.245,109.745],[-407.567,111.327],[-408.276,112.654],[-409.703,114.608],[-410.452,115.912],[-411.641,118.099],[-413.126,119.903],[-414.983,121.426],[-416.199,122.084],[-417.972,122.671],[-418.898,122.605],[-420.988,121.177],[-423.083,118.949],[-423.339,118.889],[-423.671,119.08],[-423.758,119.438],[-423.556,119.841],[-420.751,122.557],[-420.228,123.575],[-420.856,126.619],[-424.488,134.705],[-428.369,143.92],[-430.955,148.846],[-431.669,150.0],[400.0,150.0]]],[[[-447.014,-360.0],[-443.019,-354.146],[-437.153,-344.737],[-436.17,-342.716],[-435.257,-340.521],[-434.157,-337.529],[-433.205,-334.846],[-432.659,-333.854],[-432.606,-333.794],[-431.36,-332.387],[-430.543,-332.14],[-429.209,-332.116],[-426.093,-330.861],[-424.181,-330.83],[-422.342,-330.53],[-419.359,-330.392],[-417.352,-330.955],[-416.65,-331.169],[-415.509,-330.744],[-413.832,-329.753],[-412.573,-328.466],[-410.274,-325.973],[-408.155,-323.402],[-407.219,-322.107],[-406.73,-321.464],[-406.616,-320.878],[-406.765,-320.458],[-406.683,-319.729],[-406.489,-319.207],[-406.003,-318.239],[-405.627,-317.721],[-404.92,-317.124],[-404.489,-316.818],[-403.735,-316.704],[-403.145,-316.722],[-402.006,-316.816],[-401.331,-316.984],[-400.979,-317.166],[-400.745,-317.378],[-400.634,-317.818],[-401.335,-318.209],[-402.062,-318.342],[-403.234,-318.705],[-403.855,-319.183],[-404.089,-319.622],[-404.272,-320.324],[-404.43,-321.541],[-404.243,-323.255],[-403.76,-324.189],[-401.814,-325.417],[-398.341,-326.557],[-397.473,-327.254],[-396.815,-328.115],[-396.495,-328.599],[-396.602,-329.031],[-396.134,-329.626],[-395.203,-329.791],[-394.264,-329.713],[-393.415,-329.702],[-392.571,-329.582],[-391.848,-329.372],[-390.826,-328.922],[-390.319,-328.458],[-390.279,-327.739],[-387.798,-321.916],[-386.488,-320.877],[-385.053,-320.229],[-383.402,-319.932],[-381.618,-319.924],[-379.888,-320.198],[-377.353,-320.715],[-374.512,-321.709],[-371.656,-322.884],[-368.878,-324.21],[-367.415,-325.251],[-366.296,-326.496],[-364.551,-329.119],[-363.143,-330.419],[-359.269,-333.16],[-357.97,-335.079],[-357.456,-335.502],[-356.997,-335.541],[-356.446,-335.463],[-355.961,-335.524],[-355.732,-335.555],[-355.48,-335.546],[-355.401,-335.586],[-355.354,-335.664],[-355.345,-335.787],[-355.418,-335.834],[-356.361,-335.935],[-355.904,-337.42],[-357.289,-337.608],[-357.211,-338.015],[-357.055,-338.524],[-356.82,-339.072],[-356.436,-339.652],[-355.865,-340.231],[-355.059,-341.555],[-355.356,-341.727],[-354.505,-342.904],[-353.715,-343.773],[-353.135,-345.59],[-353.928,-346.982],[-353.942,-347.79],[-348.373,-358.961],[-345.969,-359.022],[-345.859,-359.025],[-345.428,-360.0],[-447.014,-360.0]]],[[[-457.058,-21.547],[-457.22,-21.669],[-457.355,-21.735],[-457.494,-21.727],[-457.612,-21.771],[-457.782,-21.745],[-457.844,-21.67],[-457.866,-21.587],[-457.953,-21.5],[-458.045,-21.347],[-458.066,-21.268],[-458.027,-21.111],[-458.031,-21.032],[-458.005,-20.91],[-457.922,-20.848],[-457.756,-20.822],[-457.59,-20.853],[-457.485,-20.91],[-457.385,-20.883],[-457.262,-20.879],[-457.058,-20.821],[-456.866,-20.852],[-456.848,-20.965],[-456.853,-21.088],[-456.962,-21.175],[-456.993,-21.276],[-457.058,-21.547]]],[[[-456.717,-21.604],[-456.8,-21.617],[-456.931,-21.547],[-457.013,-21.496],[-456.967,-21.433],[-456.948,-21.247],[-456.704,-21.097],[-456.581,-21.066],[-456.476,-21.188],[-456.573,-21.285],[-456.547,-21.324],[-456.446,-21.398],[-456.534,-21.538],[-456.63,-21.595],[-456.717,-21.604]]]],"strokes":[{"kind":"coast","points":[[-345.428,-360.0],[-345.859,-359.025],[-348.373,-358.961],[-353.942,-347.79],[-353.928,-346.982],[-353.135,-345.59],[-353.715,-343.773],[-355.356,-341.727],[-355.059,-341.555],[-356.82,-339.072],[-357.289,-337.608],[-355.904,-337.42],[-356.361,-335.935],[-355.401,-335.586],[-357.456,-335.502],[-357.97,-335.079],[-359.269,-333.16],[-364.551,-329.119],[-367.415,-325.251],[-371.656,-322.884],[-377.353,-320.715],[-383.402,-319.932],[-385.053,-320.229],[-387.798,-321.916],[-390.319,-328.458],[-390.826,-328.922],[-393.415,-329.702],[-396.134,-329.626],[-396.815,-328.115],[-398.341,-326.557],[-401.814,-325.417],[-403.76,-324.189],[-404.43,-321.541],[-404.089,-319.622],[-403.234,-318.705],[-400.634,-317.818],[-401.331,-316.984],[-403.735,-316.704],[-404.489,-316.818],[-406.003,-318.239],[-406.683,-319.729],[-406.73,-321.464],[-410.274,-325.973],[-413.832,-329.753],[-415.509,-330.744],[-416.65,-331.169],[-419.359,-330.392],[-426.093,-330.861],[-429.209,-332.116],[-431.36,-332.387],[-433.205,-334.846],[-437.153,-344.737],[-447.014,-360.0]]},{"kind":"coast","points":[[-431.669,150.0],[-428.369,143.92],[-420.856,126.619],[-420.228,123.575],[-420.751,122.557],[-423.556,119.841],[-423.671,119.08],[-423.083,118.949],[-420.988,121.177],[-418.898,122.605],[-417.972,122.671],[-414.983,121.426],[-411.641,118.099],[-407.567,111.327],[-407.4,108.303],[-408.529,107.948],[-409.337,108.47],[-408.776,107.643],[-407.48,107.526],[-401.446,110.027],[-397.647,112.841],[-396.918,114.192],[-395.084,116.01],[-393.264,116.72],[-388.637,115.462],[-386.023,113.856],[-380.673,109.624],[-375.351,107.039],[-367.976,106.207],[-361.135,106.274],[-358.711,107.134],[-352.201,110.683],[-347.638,107.952],[-346.415,107.22],[-347.44,105.618],[-349.242,103.146],[-352.41,100.548],[-356.151,97.916],[-360.327,95.86],[-362.631,95.476],[-363.983,95.645],[-364.807,95.24],[-365.183,94.816],[-365.114,94.154],[-362.998,92.972],[-358.661,93.392],[-353.625,95.98],[-350.779,96.589],[-346.503,95.64],[-343.71,96.315],[-342.466,97.458],[-341.898,99.43],[-341.065,99.823],[-339.81,99.421],[-338.696,98.222],[-339.327,94.561],[-339.254,92.404],[-339.927,91.289],[-339.908,89.713],[-337.602,84.368],[-337.823,82.649],[-337.017,74.114],[-337.117,70.873],[-335.858,65.627],[-336.907,63.18],[-334.385,60.085],[-331.364,59.414],[-329.182,59.917],[-327.395,61.221],[-323.362,56.0],[-317.43,50.293],[-311.331,47.384],[-302.657,45.817],[-296.111,42.908],[-279.566,29.36],[-273.693,26.555],[-272.329,24.059],[-270.82,23.703],[-270.415,22.338],[-272.499,19.803],[-272.716,18.053],[-272.278,17.966],[-270.339,21.257],[-270.636,21.489],[-269.98,22.055],[-268.217,21.4],[-228.541,-1.025],[-227.082,1.246],[-226.053,1.151],[-224.047,2.351],[-221.993,2.424],[-220.572,0.56],[-219.604,-3.163],[-218.727,-4.614],[-215.946,-6.652],[-215.181,-7.788],[-208.103,-12.212],[-204.689,-13.183],[-201.419,-14.882],[-201.029,-15.451],[-201.078,-16.557],[-199.779,-18.207],[-190.329,-23.134],[-188.334,-23.518],[-186.688,-23.28],[-185.239,-20.892],[-184.989,-19.405],[-185.142,-11.164],[-186.775,-2.299],[-187.884,-0.024],[-188.379,2.254],[-188.759,18.386],[-188.326,19.418],[-186.149,21.686],[-181.324,25.235],[-180.877,24.802],[-181.013,23.507],[-179.919,18.982],[-180.18,7.497],[-180.106,4.765],[-179.643,4.555],[-179.662,3.534],[-180.403,3.166],[-179.763,0.437],[-175.359,-0.888],[-172.814,-0.837],[-168.475,-1.567],[-162.605,-1.661],[-161.283,-0.852],[-160.327,-0.993],[-159.014,-1.696],[-158.881,-8.397],[-158.154,-9.157],[-157.512,-8.647],[-156.953,-6.461],[-152.595,-2.659],[-148.006,-2.695],[-147.179,-2.284],[-147.287,3.254],[-146.773,8.356],[-146.715,15.725],[-146.228,17.552],[-145.503,15.653],[-145.001,8.111],[-145.646,-0.234],[-143.786,-1.883],[-141.904,-2.1],[-140.567,-1.705],[-140.002,10.536],[-139.531,13.094],[-139.424,19.631],[-138.931,20.194],[-135.897,20.338],[-135.696,20.666],[-135.501,29.076],[-133.737,29.128],[-133.852,20.804],[-131.036,20.773],[-130.86,30.466],[-127.666,30.197],[-126.1,31.964],[-113.446,32.127],[-111.215,30.654],[-111.607,20.19],[-115.631,20.386],[-115.972,-1.857],[-110.768,-2.137],[-110.283,0.963],[-109.523,25.554],[-109.322,27.239],[-108.586,28.925],[-109.493,32.28],[-108.79,54.924],[-106.638,58.416],[-106.347,61.539],[-104.482,58.783],[-103.922,55.985],[-104.482,23.253],[-85.307,22.988],[-75.738,22.428],[-72.548,22.988],[-69.191,22.26],[-63.875,22.988],[-59.51,22.204],[-59.231,23.044],[-44.875,23.939],[-44.651,24.531],[-43.212,24.542],[-43.033,24.005],[-38.123,24.209],[-37.459,28.312],[-33.826,35.745],[-29.629,42.74],[-29.032,42.321],[-29.206,41.707],[-31.966,36.608],[-33.16,35.142],[-35.582,28.758],[-36.422,25.189],[-36.64,22.131],[-36.32,20.967],[-35.246,20.963],[-35.351,24.479],[-34.545,28.813],[-28.947,39.729],[-23.921,37.096],[-10.913,28.614],[-7.107,17.582],[-8.968,14.169],[-7.328,11.554],[-7.461,9.827],[-7.164,9.052],[-2.902,5.758],[-0.591,4.723],[0.04,3.784],[1.113,3.7],[2.17,2.958],[3.03,4.278],[2.668,4.506],[4.082,6.224],[7.08,4.251],[6.801,3.716],[7.181,1.956],[10.774,-0.487],[8.317,-4.35],[12.374,-7.185],[11.961,-7.781],[12.138,-8.091],[11.527,-7.708],[11.231,-8.224],[11.813,-8.536],[9.989,-11.292],[10.247,-11.629],[10.748,-11.918],[11.284,-11.702],[12.67,-9.608],[13.201,-9.98],[10.759,-14.25],[10.931,-15.114],[12.006,-15.798],[12.428,-15.481],[15.351,-11.388],[15.873,-11.743],[14.514,-13.829],[14.632,-14.515],[15.38,-14.953],[17.098,-12.443],[17.882,-12.924],[18.355,-12.243],[17.877,-11.894],[18.514,-11.066],[19.03,-11.407],[19.613,-10.22],[20.17,-10.585],[19.44,-11.71],[22.076,-13.49],[23.844,-10.823],[24.63,-11.338],[28.462,-5.512],[29.426,-6.242],[28.434,-7.716],[29.897,-8.683],[30.669,-7.492],[34.938,-10.376],[35.577,-9.443],[36.434,-9.985],[34.547,-12.687],[34.302,-13.848],[36.399,-15.869],[37.19,-15.717],[38.175,-14.761],[40.983,-16.39],[41.196,-16.082],[42.024,-16.507],[42.528,-16.332],[47.033,-19.674],[47.481,-19.621],[48.172,-18.644],[50.514,-19.968],[48.599,-22.817],[50.105,-24.297],[51.684,-24.072],[50.915,-25.188],[50.712,-27.177],[57.637,-31.248],[59.634,-33.365],[63.798,-34.251],[64.844,-35.228],[63.708,-36.952],[64.359,-37.376],[63.812,-38.144],[65.59,-39.333],[66.076,-38.642],[67.842,-39.734],[70.616,-38.62],[61.755,-51.821],[62.646,-52.474],[64.534,-49.513],[65.374,-50.017],[71.877,-40.159],[73.037,-40.417],[73.183,-40.889],[75.869,-42.682],[75.43,-44.356],[76.197,-47.076],[95.95,-60.451],[99.755,-60.116],[105.367,-60.646],[110.933,-59.814],[120.342,-59.142],[121.376,-59.755],[121.434,-61.692],[121.767,-62.113],[137.456,-60.567],[137.501,-59.825],[138.729,-58.503],[149.738,-58.082],[154.771,-57.279],[157.183,-55.177],[159.785,-54.285],[161.338,-54.968],[173.913,-52.218],[175.215,-51.221],[183.824,-49.999],[189.849,-48.427],[192.3,-48.409],[195.027,-49.454],[193.85,-61.955],[220.213,-74.439],[219.268,-76.31],[221.297,-77.306],[222.233,-75.331],[231.052,-79.622],[249.825,-65.541],[258.238,-69.518],[257.619,-72.366],[244.686,-85.813],[261.143,-93.607],[263.661,-95.706],[267.439,-97.174],[271.227,-97.996],[273.211,-99.361],[285.85,-105.351],[283.57,-110.665],[284.078,-111.537],[285.782,-112.39],[285.291,-113.368],[286.707,-114.079],[287.207,-113.084],[289.395,-113.785],[289.826,-113.497],[291.605,-108.386],[292.05,-108.545],[298.325,-83.938],[299.21,-84.215],[299.282,-83.9],[301.427,-84.013],[304.231,-84.783],[304.609,-86.472],[304.473,-90.434],[299.861,-108.116],[299.376,-108.954],[299.563,-110.987],[299.801,-110.592],[299.821,-109.42],[300.84,-107.413],[305.66,-86.423],[305.109,-75.464],[305.662,-66.81],[306.87,-57.362],[310.105,-56.948],[311.387,-60.43],[311.229,-64.8],[309.537,-76.094],[310.401,-81.408],[309.952,-84.826],[310.096,-90.53],[303.646,-118.358],[302.316,-119.344],[302.018,-120.189],[302.153,-121.088],[303.024,-122.003],[299.748,-121.342],[294.981,-123.263],[294.761,-124.562],[365.615,-139.099],[365.936,-137.791],[364.603,-137.486],[364.525,-136.405],[364.539,-114.623],[365.157,-113.914],[372.97,-114.919],[373.606,-114.891],[373.932,-114.373],[374.61,-100.565],[374.557,-94.22],[375.195,-92.753],[376.64,-92.446],[382.971,-92.838],[383.938,-94.15],[384.029,-100.753],[383.611,-101.759],[384.246,-102.591],[384.277,-103.304],[384.049,-115.21],[385.382,-115.778],[389.616,-115.971],[391.574,-115.635],[391.445,-114.162],[393.876,-113.953],[393.99,-112.287],[395.256,-112.144],[396.615,-115.359],[395.862,-130.917],[396.578,-132.605],[397.114,-132.595],[398.32,-127.146],[400.0,-125.129]]},{"kind":"coast","points":[[400.0,-176.954],[395.675,-177.87],[394.214,-175.698],[393.226,-175.535],[390.687,-179.425],[387.769,-181.995],[384.39,-184.264],[382.104,-181.55],[380.861,-181.189],[379.56,-181.343],[371.448,-185.916],[366.76,-189.962],[365.54,-191.481],[361.504,-194.901],[360.657,-195.009],[357.321,-197.996],[353.294,-202.194],[351.589,-201.431],[350.327,-200.021],[347.998,-198.571],[346.012,-197.851],[337.346,-199.52],[337.152,-200.276],[337.727,-202.026],[339.22,-204.107],[339.809,-205.771],[339.264,-206.6],[336.707,-207.854],[330.448,-204.401],[329.276,-204.404],[325.744,-205.461],[324.496,-204.923],[323.944,-203.022],[323.523,-202.659],[322.296,-204.126],[319.533,-204.012],[317.451,-202.893],[317.442,-201.83],[316.556,-200.257],[315.145,-199.567],[313.462,-199.16],[307.739,-199.135],[304.754,-198.312],[301.851,-196.213],[301.243,-194.55],[301.236,-192.822],[300.021,-189.746],[297.493,-187.984],[295.792,-187.412],[287.459,-186.364],[283.232,-185.203],[278.926,-185.161],[277.51,-185.267],[275.295,-187.006],[273.902,-188.821],[273.118,-188.981],[271.725,-188.252],[269.652,-186.311],[267.62,-185.779],[260.498,-182.116],[259.486,-179.299],[258.068,-176.971],[257.351,-172.666],[256.321,-171.841],[252.25,-171.248],[249.88,-171.521],[247.468,-172.337],[246.523,-174.057],[243.688,-174.335],[242.628,-175.519],[237.058,-175.513],[235.944,-174.671],[235.545,-170.511],[234.956,-169.587],[233.678,-169.189],[229.71,-169.894],[214.513,-176.69],[210.754,-178.952],[195.98,-186.209],[193.92,-187.432],[191.931,-189.609],[191.231,-189.811],[189.111,-189.294],[184.717,-192.188],[177.558,-199.272],[168.773,-205.897],[165.671,-208.505],[165.17,-209.497],[163.974,-209.94],[161.677,-209.246],[159.437,-212.106],[159.277,-212.962],[156.797,-217.356],[153.325,-220.222],[151.489,-224.584],[152.158,-227.404],[150.853,-228.053],[147.479,-226.748],[146.46,-226.782],[145.289,-227.785],[145.157,-229.7],[146.147,-230.449],[145.554,-233.405],[143.305,-233.166],[142.642,-233.997],[140.645,-239.922],[140.502,-242.105],[139.777,-243.042],[136.827,-242.691],[136.383,-241.41],[136.481,-235.608],[132.337,-235.912],[132.111,-234.34],[127.239,-234.158],[122.961,-234.274],[122.192,-235.396],[122.322,-242.539],[120.623,-242.97],[112.517,-242.868],[112.924,-212.317],[104.689,-212.276],[104.559,-228.65],[52.315,-211.831],[51.755,-212.369],[51.815,-218.56],[52.308,-219.011],[56.423,-220.3],[56.329,-234.211],[53.341,-235.977],[52.327,-236.071],[47.207,-239.199],[43.778,-238.108],[42.815,-237.107],[39.938,-237.158],[39.533,-238.644],[39.661,-253.31],[39.273,-257.038],[38.29,-257.331],[37.268,-257.109],[36.361,-252.479],[36.123,-241.363],[35.678,-238.562],[31.916,-238.243],[30.129,-239.241],[29.477,-239.975],[27.097,-245.067],[24.536,-245.432],[23.703,-246.558],[23.383,-247.718],[24.064,-251.15],[25.346,-254.592],[25.079,-258.192],[24.736,-259.491],[23.549,-259.764],[23.019,-260.289],[22.087,-263.745],[21.552,-269.837],[20.028,-271.114],[12.806,-270.911],[11.414,-270.174],[11.309,-259.586],[10.057,-259.264],[10.372,-246.807],[8.365,-246.04],[5.361,-246.485],[4.145,-246.284],[-4.743,-242.444],[-5.158,-227.063],[-12.381,-223.816],[-13.495,-224.094],[-38.422,-213.443],[-38.845,-229.129],[-99.012,-203.596],[-100.346,-206.655],[-100.996,-207.04],[-106.492,-219.84],[-106.572,-221.629],[-105.975,-223.474],[-104.565,-224.925],[-101.63,-226.26],[-81.921,-233.856],[-74.301,-237.331],[-68.358,-244.6],[-68.748,-245.754],[-67.312,-249.684],[-67.54,-252.055],[-78.025,-254.751],[-80.655,-251.176],[-81.836,-245.569],[-83.757,-240.12],[-84.855,-239.198],[-87.838,-238.452],[-88.622,-238.682],[-89.193,-239.383],[-89.346,-248.71],[-89.875,-251.294],[-90.77,-252.95],[-99.325,-253.606],[-103.26,-254.949],[-106.272,-255.316],[-109.247,-255.515],[-111.946,-254.114],[-112.847,-252.57],[-112.681,-248.139],[-112.971,-246.92],[-113.314,-246.081],[-114.855,-245.059],[-116.436,-245.35],[-117.149,-245.829],[-117.874,-247.518],[-118.67,-248.147],[-119.711,-248.296],[-123.584,-247.343],[-128.183,-245.374],[-129.494,-245.374],[-136.9,-242.203],[-141.469,-242.451],[-151.05,-246.363],[-153.107,-246.241],[-154.265,-245.583],[-159.991,-235.161],[-160.48,-235.038],[-160.594,-235.458],[-159.591,-238.088],[-164.347,-240.686],[-165.391,-240.323],[-165.537,-240.61],[-168.151,-238.993],[-167.743,-238.421],[-174.244,-234.455],[-186.1,-228.732],[-185.645,-227.738],[-189.751,-225.871],[-189.89,-224.553],[-183.354,-214.558],[-191.55,-211.86],[-198.13,-209.168],[-200.292,-207.806],[-199.803,-206.635],[-200.925,-206.205],[-201.571,-207.173],[-207.382,-203.514],[-210.611,-206.978],[-214.147,-209.12],[-215.747,-209.385],[-215.747,-210.071],[-220.934,-209.416],[-226.331,-207.574],[-230.578,-205.421],[-235.639,-201.902],[-244.027,-194.199],[-245.353,-194.391],[-245.63,-194.935],[-245.383,-195.972],[-251.096,-201.422],[-253.725,-202.862],[-258.46,-203.67],[-259.986,-203.502],[-260.582,-202.788],[-262.005,-202.121],[-264.188,-202.019],[-266.205,-200.586],[-269.21,-197.617],[-270.128,-196.218],[-271.119,-195.744],[-277.201,-189.795],[-269.776,-182.228],[-271.134,-180.87],[-272.035,-181.635],[-273.085,-180.631],[-279.384,-177.446],[-284.293,-172.72],[-291.621,-180.232],[-292.272,-179.592],[-292.675,-179.983],[-296.193,-176.445],[-296.897,-177.104],[-301.257,-172.862],[-302.06,-173.673],[-304.238,-171.532],[-305.606,-169.256],[-311.965,-164.406],[-312.321,-163.124],[-311.586,-161.982],[-311.746,-160.822],[-312.605,-159.167],[-314.443,-157.516],[-317.853,-155.594],[-319.495,-156.124],[-321.286,-157.472],[-322.867,-157.51],[-324.492,-156.705],[-325.673,-155.437],[-323.966,-148.983],[-322.955,-146.605],[-320.254,-142.762],[-316.481,-139.954],[-309.379,-139.001],[-304.729,-140.351],[-303.152,-140.308],[-301.946,-139.612],[-299.013,-136.351],[-294.726,-132.91],[-292.516,-131.976],[-289.428,-132.008],[-287.771,-133.005],[-286.794,-134.264],[-283.553,-141.392],[-280.851,-145.634],[-277.708,-148.245],[-275.68,-149.067],[-274.389,-149.172],[-272.335,-148.45],[-271.164,-147.204],[-266.591,-138.2],[-263.272,-134.442],[-260.434,-132.571],[-257.677,-131.426],[-252.343,-130.587],[-247.609,-131.693],[-247.995,-136.362],[-247.745,-137.036],[-247.33,-137.118],[-247.936,-138.779],[-247.26,-147.638],[-247.694,-151.545],[-247.425,-156.973],[-248.713,-158.021],[-248.221,-159.635],[-251.085,-162.132],[-251.86,-163.936],[-252.089,-166.295],[-250.871,-167.675],[-249.281,-168.649],[-242.892,-168.995],[-239.94,-167.723],[-237.598,-165.272],[-234.959,-161.458],[-233.325,-157.489],[-231.667,-154.72],[-230.577,-151.443],[-231.317,-149.666],[-236.252,-147.955],[-238.22,-145.73],[-241.796,-145.708],[-244.245,-144.961],[-244.804,-143.893],[-245.46,-138.768],[-246.053,-138.286],[-246.115,-137.455],[-245.726,-136.785],[-245.056,-136.676],[-244.978,-134.875],[-243.354,-132.779],[-240.805,-133.374],[-238.937,-132.761],[-234.46,-127.304],[-231.691,-125.04],[-230.459,-124.688],[-228.544,-124.915],[-226.209,-126.214],[-223.551,-128.488],[-221.501,-129.209],[-216.198,-128.348],[-206.437,-128.561],[-201.977,-119.113],[-201.384,-113.145],[-199.262,-106.442],[-201.152,-101.607],[-202.199,-100.726],[-202.279,-100.098],[-203.456,-99.503],[-207.333,-101.537],[-208.803,-103.85],[-209.386,-103.939],[-209.743,-105.715],[-211.252,-108.017],[-215.35,-111.548],[-218.277,-112.0],[-221.44,-111.731],[-229.916,-110.179],[-233.864,-108.526],[-248.78,-99.519],[-251.858,-97.258],[-256.748,-92.102],[-262.029,-84.728],[-263.928,-83.034],[-263.92,-82.354],[-264.5,-81.531],[-265.484,-81.322],[-266.551,-82.214],[-270.311,-83.082],[-273.939,-83.302],[-278.473,-82.73],[-284.488,-81.057],[-284.323,-80.728],[-284.956,-80.55],[-284.946,-79.75],[-285.752,-78.251],[-287.47,-76.328],[-290.555,-74.217],[-293.168,-73.558],[-295.833,-69.723],[-300.56,-60.014],[-299.542,-58.951],[-299.756,-57.441],[-300.618,-56.822],[-301.77,-56.802],[-305.113,-51.253],[-316.528,-42.64],[-320.109,-40.291],[-323.18,-39.15],[-324.278,-38.336],[-324.407,-36.882],[-323.851,-33.838],[-324.957,-26.926],[-325.709,-24.487],[-329.604,-16.499],[-331.051,-10.615],[-335.471,-4.835],[-340.719,4.768],[-345.997,10.883],[-349.01,18.317],[-350.361,20.529],[-352.696,22.514],[-358.96,25.014],[-360.407,26.981],[-361.277,31.077],[-362.011,31.89],[-366.213,31.16],[-370.353,30.951],[-375.262,28.664],[-379.931,28.218],[-384.058,26.675],[-389.256,25.596],[-391.586,23.808],[-393.457,23.03],[-399.337,22.343],[-405.508,20.113],[-412.286,18.23],[-416.461,17.886],[-418.327,17.187],[-422.009,13.972],[-427.828,10.444],[-428.082,10.746],[-428.953,10.226],[-429.058,9.36],[-432.399,5.321],[-433.357,4.459],[-434.379,4.405],[-434.446,-5.258],[-434.938,-6.669],[-436.18,-8.305],[-441.088,-10.878],[-445.075,-14.443],[-446.202,-15.962],[-447.644,-19.184],[-451.259,-22.991],[-453.402,-23.389],[-456.936,-22.272],[-458.024,-22.845],[-458.381,-26.729],[-457.008,-32.01],[-457.096,-36.352],[-458.564,-47.231],[-459.354,-49.707],[-460.265,-50.031],[-459.542,-54.19],[-461.805,-66.434],[-462.567,-68.128],[-461.858,-69.752],[-461.957,-76.104],[-463.353,-87.4],[-464.169,-89.451],[-465.178,-90.451],[-468.551,-91.385],[-472.531,-94.193],[-474.848,-95.045],[-475.698,-96.221],[-475.82,-97.571],[-475.477,-98.623],[-473.651,-100.979],[-472.771,-103.615],[-472.28,-106.103],[-473.325,-108.235],[-472.116,-110.55],[-472.454,-114.867],[-471.081,-121.242],[-470.679,-125.851],[-469.909,-127.644],[-468.305,-129.835],[-466.075,-132.318],[-463.742,-134.08],[-463.696,-134.723],[-463.154,-135.075],[-462.251,-134.587],[-460.064,-134.65],[-456.873,-134.028],[-452.169,-132.161],[-449.769,-131.719],[-446.962,-131.969],[-444.861,-133.663],[-442.107,-137.866],[-439.82,-143.405],[-437.937,-146.882],[-437.935,-148.169],[-437.036,-151.391],[-437.199,-153.438],[-436.241,-155.249],[-431.856,-158.164],[-428.953,-159.144],[-426.505,-159.031],[-424.141,-157.785],[-423.611,-157.922],[-421.284,-160.582],[-419.741,-165.411],[-418.994,-169.206],[-418.136,-179.411],[-417.595,-181.427],[-412.614,-189.183],[-405.51,-196.832],[-402.404,-201.869],[-398.941,-206.026],[-397.345,-207.29],[-399.096,-208.995],[-397.102,-207.581],[-393.19,-209.386],[-391.435,-211.62],[-391.959,-211.992],[-390.431,-212.124],[-387.669,-214.627],[-385.098,-214.305],[-378.83,-220.592],[-378.071,-222.119],[-375.7,-224.179],[-375.189,-225.429],[-374.934,-228.757],[-375.463,-242.457],[-376.602,-247.79],[-378.19,-263.554],[-378.289,-263.943],[-380.125,-264.222],[-380.208,-265.885],[-378.057,-267.298],[-376.327,-267.922],[-373.995,-269.957],[-371.915,-273.19],[-368.509,-281.558],[-364.33,-290.019],[-363.608,-292.434],[-361.277,-295.389],[-360.936,-296.796],[-361.208,-297.893],[-360.983,-300.556],[-360.408,-300.755],[-360.202,-300.298],[-360.302,-298.109],[-359.594,-297.418],[-358.638,-297.207],[-356.651,-298.452],[-355.313,-300.208],[-354.586,-302.078],[-354.424,-303.683],[-354.909,-311.732],[-351.702,-312.595],[-350.326,-311.748],[-349.284,-312.419],[-348.67,-314.704],[-348.669,-316.474],[-349.058,-319.747],[-349.741,-319.904],[-349.792,-320.313],[-345.924,-321.179],[-343.732,-320.416],[-342.539,-321.481],[-341.994,-323.941],[-342.764,-330.059],[-339.775,-332.084],[-338.642,-334.253],[-337.935,-334.477],[-337.828,-333.655],[-338.949,-332.141],[-336.988,-331.465],[-334.12,-332.443],[-331.484,-334.924],[-330.567,-336.821],[-329.437,-341.464],[-327.253,-346.428],[-327.445,-349.475],[-329.018,-350.266],[-327.76,-353.117],[-326.262,-352.864],[-324.352,-354.597],[-320.829,-352.829],[-316.603,-356.951],[-319.218,-359.565],[-318.833,-360.0]]},{"kind":"coast","points":[[-148.335,-360.0],[-147.569,-359.446],[-148.228,-358.661],[-147.857,-356.326],[-148.107,-355.422],[-147.064,-350.975],[-147.37,-350.223],[-146.841,-350.074],[-143.837,-350.28],[-142.445,-351.509],[-140.921,-350.813],[-137.769,-350.708],[-134.049,-352.473],[-127.614,-352.349],[-124.695,-352.809],[-119.026,-352.693],[-115.314,-353.079],[-114.449,-353.634],[-114.219,-354.83],[-114.35,-360.0]]},{"kind":"coast","points":[[400.0,-98.508],[392.162,-86.421],[400.0,-87.358]]},{"kind":"coast","points":[[400.0,-83.805],[399.759,-81.185],[400.0,-79.826]]},{"kind":"coast","points":[[-456.993,-21.276],[-456.866,-20.852],[-458.005,-20.91],[-457.782,-21.745],[-456.993,-21.276]]},{"kind":"coast","points":[[-456.63,-21.595],[-456.446,-21.398],[-456.581,-21.066],[-457.013,-21.496],[-456.63,-21.595]]},{"kind":"echo","points":[[-478.222,-103.043],[-480.717,-98.584],[-479.707,-93.077],[-477.332,-90.706],[-468.209,-86.102],[-466.944,-75.68],[-467.497,-67.297],[-464.546,-53.809],[-465.031,-48.521],[-463.459,-46.176],[-462.083,-35.975],[-463.378,-26.546],[-462.217,-18.215],[-458.529,-15.882],[-456.07,-15.916],[-452.894,-17.722],[-448.483,-10.784],[-444.234,-6.992],[-439.385,-4.355],[-439.534,3.393],[-438.6,7.085],[-435.516,9.337],[-432.235,13.998],[-424.737,18.183],[-420.496,21.692],[-400.518,27.202],[-394.614,27.902],[-391.393,30.116],[-381.553,32.978],[-376.55,33.501],[-371.781,35.743],[-362.549,36.999],[-357.708,34.709],[-355.749,29.115],[-350.118,26.798],[-346.622,23.849],[-341.81,13.723],[-336.771,7.836],[-331.182,-2.261],[-326.957,-7.698],[-324.572,-15.641],[-320.488,-24.295],[-318.964,-35.328],[-301.479,-47.818],[-298.826,-52.174],[-295.279,-55.216],[-294.874,-60.645],[-291.635,-66.984],[-289.885,-69.16],[-284.14,-72.599],[-280.697,-77.061],[-273.809,-78.302],[-265.689,-76.326],[-262.282,-77.05],[-248.62,-93.445],[-229.824,-104.968],[-217.506,-106.962],[-209.976,-97.292],[-205.219,-94.824],[-202.451,-94.605],[-199.482,-95.896],[-197.859,-97.761],[-194.343,-105.548],[-197.431,-121.303],[-201.711,-130.348],[-204.161,-133.013],[-222.324,-134.141],[-225.666,-133.046],[-229.719,-129.961],[-235.404,-136.298],[-240.459,-138.327],[-240.192,-140.544],[-235.094,-141.828],[-233.075,-143.729],[-227.793,-146.119],[-225.58,-151.259],[-226.922,-156.298],[-230.847,-164.303],[-236.325,-171.178],[-240.913,-173.587],[-246.6,-174.028],[-251.892,-172.913],[-254.62,-170.983],[-256.846,-167.835],[-256.454,-161.962],[-252.529,-154.989],[-252.95,-135.611],[-260.013,-138.245],[-262.408,-140.946],[-267.779,-150.981],[-272.83,-153.983],[-278.104,-153.543],[-283.301,-150.321],[-286.653,-146.036],[-291.105,-136.817],[-301.218,-144.919],[-304.831,-145.381],[-309.544,-144.001],[-314.554,-144.598],[-316.542,-146.143],[-319.273,-150.742],[-315.69,-150.945],[-310.342,-154.37],[-307.772,-157.515],[-306.596,-162.336],[-302.222,-165.575],[-300.503,-168.012],[-292.057,-173.513],[-287.908,-169.265],[-284.32,-167.72],[-280.715,-169.227],[-276.516,-173.331],[-267.608,-177.325],[-265.135,-180.369],[-264.776,-182.275],[-266.257,-185.78],[-270.131,-189.716],[-262.744,-196.911],[-257.814,-198.644],[-255.632,-198.206],[-250.379,-193.863],[-248.797,-190.766],[-244.6,-189.158],[-240.564,-190.593],[-228.008,-201.118],[-219.731,-204.543],[-215.76,-204.329],[-209.98,-199.242],[-206.426,-198.606],[-201.498,-201.31],[-198.014,-201.966],[-195.139,-204.99],[-180.295,-210.603],[-178.458,-213.544],[-178.41,-215.305],[-183.189,-223.464],[-181.278,-225.477],[-165.361,-234.017],[-162.336,-230.395],[-157.928,-230.59],[-155.713,-232.572],[-151.077,-240.901],[-141.621,-237.453],[-135.836,-237.318],[-120.93,-242.812],[-117.091,-240.298],[-112.539,-240.628],[-108.686,-244.189],[-107.749,-250.454],[-94.356,-248.252],[-94.193,-239.309],[-92.241,-235.29],[-107.593,-228.904],[-110.483,-225.635],[-111.555,-222.047],[-111.131,-217.976],[-105.543,-204.962],[-102.493,-200.007],[-98.969,-198.596],[-43.646,-221.676],[-42.995,-211.42],[-40.255,-208.791],[-38.351,-208.444],[-3.108,-222.503],[-0.24,-225.744],[0.049,-239.068],[5.362,-241.363],[8.394,-241.04],[12.254,-242.16],[15.062,-245.075],[15.129,-256.475],[16.088,-258.117],[16.249,-266.09],[16.902,-266.116],[18.058,-259.664],[20.227,-256.019],[18.479,-248.691],[18.883,-245.228],[20.515,-242.459],[23.901,-240.472],[26.393,-235.919],[30.709,-233.391],[36.468,-233.696],[41.69,-231.894],[46.552,-233.742],[51.349,-231.276],[51.398,-223.966],[48.096,-221.972],[46.753,-218.336],[47.1,-210.543],[48.719,-208.179],[51.042,-206.996],[53.83,-207.066],[99.613,-221.802],[99.689,-212.236],[101.176,-208.718],[104.714,-207.276],[114.87,-207.711],[116.492,-208.813],[117.924,-212.383],[117.641,-233.799],[119.207,-230.972],[122.421,-229.283],[132.348,-229.346],[138.603,-231.14],[140.137,-229.384],[140.66,-225.893],[142.037,-223.987],[144.649,-222.122],[147.106,-221.758],[148.749,-218.207],[152.783,-214.32],[158.136,-205.716],[159.849,-204.592],[162.871,-204.347],[174.3,-195.467],[181.861,-188.084],[212.345,-172.184],[228.057,-165.175],[233.087,-164.224],[236.861,-164.917],[238.871,-166.418],[240.547,-170.496],[249.308,-166.554],[257.358,-166.95],[261.665,-170.137],[264.463,-178.642],[268.911,-180.845],[272.838,-182.504],[277.137,-180.281],[282.875,-180.216],[297.385,-182.673],[303.441,-186.099],[306.86,-193.759],[316.32,-194.707],[319.987,-196.62],[321.129,-198.188],[325.143,-197.929],[327.627,-199.673],[332.199,-199.775],[334.666,-195.299],[344.482,-192.972],[347.998,-193.181],[352.674,-195.593],[368.968,-181.574],[376.836,-177.15],[380.273,-176.224],[385.121,-177.665],[389.252,-172.501],[392.182,-170.63],[399.0,-172.062]]},{"kind":"echo","points":[[-326.535,-359.0],[-331.036,-356.894],[-333.595,-352.279],[-333.723,-348.574],[-332.472,-346.728],[-335.28,-338.613],[-338.712,-339.461],[-341.541,-338.327],[-347.054,-332.628],[-347.764,-330.04],[-347.133,-326.044],[-350.387,-325.485],[-353.826,-323.268],[-354.764,-320.903],[-354.034,-317.352],[-357.707,-315.902],[-359.817,-312.684],[-359.462,-305.617],[-362.221,-305.563],[-365.46,-302.781],[-366.116,-297.343],[-368.115,-294.599],[-376.371,-275.506],[-377.817,-273.258],[-383.201,-269.94],[-384.94,-267.501],[-385.216,-263.618],[-382.93,-260.094],[-380.419,-241.726],[-380.12,-226.963],[-386.592,-219.708],[-389.439,-219.303],[-394.564,-216.26],[-396.667,-213.463],[-400.332,-213.84],[-403.292,-211.714],[-403.87,-207.735],[-417.05,-191.489],[-422.249,-183.254],[-425.366,-163.895],[-431.687,-163.584],[-436.703,-161.194],[-440.273,-158.206],[-441.941,-155.024],[-442.936,-147.975],[-448.468,-137.134],[-450.885,-137.007],[-457.69,-139.348],[-464.473,-139.898],[-467.432,-138.054],[-472.293,-132.851],[-475.557,-126.948],[-478.186,-109.406],[-477.534,-105.281],[-478.222,-103.043]]},{"kind":"echo","points":[[-78.336,-240.852],[-75.954,-249.236],[-73.154,-248.445],[-73.65,-245.85],[-78.336,-240.852]]},{"kind":"echo","points":[[-425.592,124.83],[-436.501,149.0]]},{"kind":"echo","points":[[399.0,-137.149],[394.309,-137.06],[391.435,-133.547],[391.53,-120.716],[382.775,-120.195],[379.447,-117.165],[379.07,-114.441],[376.121,-119.213],[369.548,-119.597],[369.587,-134.519],[370.792,-138.98],[369.676,-142.017],[366.515,-144.017],[293.756,-129.46],[290.636,-127.387],[289.878,-125.636],[290.611,-120.833],[293.112,-118.625],[298.897,-115.849],[296.404,-114.862],[295.112,-113.241],[293.855,-116.458],[292.17,-117.944],[286.344,-119.066],[284.464,-118.547],[281.509,-116.638],[279.325,-113.627],[278.656,-109.745],[279.296,-107.738],[268.898,-102.607],[261.85,-100.367],[258.409,-97.838],[241.03,-89.223],[240.028,-87.63],[240.053,-83.933],[251.255,-71.742],[250.419,-71.347],[232.429,-84.429],[228.864,-84.118],[223.677,-81.594],[219.093,-81.794],[215.505,-79.603],[214.443,-77.236],[190.095,-65.256],[188.873,-61.48],[189.626,-53.586],[168.115,-58.694],[159.849,-59.725],[155.559,-62.217],[141.536,-63.321],[137.946,-65.543],[122.258,-67.089],[119.077,-66.327],[117.374,-64.545],[104.897,-65.624],[94.695,-65.291],[73.393,-51.216],[71.851,-49.329],[65.446,-56.617],[61.538,-57.35],[58.8,-55.854],[56.83,-52.685],[57.604,-49.034],[61.786,-42.804],[59.633,-40.889],[58.906,-38.387],[46.76,-30.241],[43.742,-23.47],[40.675,-21.29],[35.321,-20.766],[33.153,-19.673],[30.355,-16.971],[29.309,-13.591],[24.861,-17.643],[23.049,-18.394],[19.532,-17.74],[18.092,-19.154],[13.034,-20.691],[10.869,-20.667],[7.315,-18.588],[6.086,-16.903],[5.059,-12.126],[5.767,-8.657],[3.428,-5.397],[4.031,-1.839],[-1.834,-0.851],[-10.25,5.118],[-13.855,13.109],[-12.61,17.935],[-15.139,25.236],[-26.908,33.016],[-29.79,27.222],[-31.134,18.118],[-35.503,15.748],[-39.046,16.758],[-40.933,19.088],[-56.651,18.17],[-58.62,17.284],[-104.745,18.295],[-105.828,-2.91],[-107.62,-6.022],[-111.036,-7.13],[-117.992,-6.431],[-120.516,-3.943],[-120.629,20.508],[-119.035,24.048],[-116.422,25.223],[-116.352,27.089],[-123.903,26.992],[-125.982,25.548],[-126.036,20.718],[-127.539,17.199],[-129.173,16.133],[-134.487,15.695],[-135.327,-1.161],[-137.282,-5.486],[-140.65,-6.999],[-150.666,-7.529],[-154.346,-12.642],[-157.574,-14.123],[-162.085,-12.5],[-163.516,-10.273],[-163.911,-6.589],[-175.488,-5.929],[-181.139,-4.503],[-179.986,-14.022],[-180.685,-22.957],[-183.35,-27.002],[-185.217,-28.059],[-191.612,-27.967],[-202.21,-22.576],[-205.675,-18.305],[-210.648,-16.515],[-217.699,-12.108],[-222.923,-7.334],[-224.56,-3.963],[-227.437,-5.902],[-231.175,-5.275],[-268.005,15.559],[-271.0,13.132],[-275.417,13.846],[-277.559,16.811],[-276.93,21.842],[-277.595,22.971],[-282.718,25.479],[-298.746,38.608],[-304.176,41.02],[-313.484,42.871],[-319.583,45.78],[-328.808,54.872],[-332.448,54.533],[-337.011,55.83],[-341.652,61.603],[-341.075,66.147],[-342.676,83.507],[-344.923,90.878],[-350.798,91.472],[-356.376,88.945],[-362.516,87.995],[-366.127,88.833],[-369.511,91.773],[-369.943,96.346],[-368.55,98.555],[-366.188,100.132],[-360.576,101.311],[-377.226,102.404],[-392.587,111.516],[-394.129,109.288],[-399.531,105.408],[-406.423,102.639],[-410.038,102.776],[-413.833,105.972],[-414.391,108.67],[-413.421,111.222],[-417.783,117.256],[-422.199,114.021],[-425.837,114.558],[-427.671,116.08],[-428.726,120.001],[-425.592,124.83]]},{"kind":"echo","points":[[-451.883,-359.0],[-441.535,-342.314],[-437.586,-332.436],[-435.102,-329.071],[-432.807,-327.601],[-426.174,-325.862],[-417.05,-325.847],[-411.723,-319.803],[-408.853,-313.901],[-403.583,-311.706],[-399.035,-312.542],[-396.456,-314.807],[-395.725,-318.764],[-397.506,-321.569],[-393.997,-323.709],[-390.905,-317.999],[-387.112,-315.672],[-383.424,-314.932],[-375.701,-315.996],[-364.517,-321.177],[-359.99,-326.525],[-351.133,-332.982],[-350.358,-335.417],[-351.086,-338.465],[-348.372,-344.071],[-348.566,-347.367],[-345.188,-354.144],[-342.348,-355.465],[-340.629,-359.0]]},{"kind":"echo","points":[[-484.898,-106.02],[-487.791,-98.417],[-486.718,-91.472],[-482.83,-86.078],[-474.655,-81.111],[-473.806,-71.824],[-474.4,-66.133],[-471.712,-54.251],[-471.704,-46.406],[-470.031,-43.131],[-469.065,-35.446],[-470.194,-22.698],[-469.74,-18.402],[-468.112,-14.441],[-465.115,-11.243],[-459.777,-8.992],[-456.019,-9.019],[-446.6,-0.204],[-446.168,7.032],[-444.509,10.838],[-440.268,14.599],[-436.83,19.28],[-423.533,27.999],[-397.251,34.699],[-391.636,37.358],[-378.587,40.311],[-373.781,42.451],[-362.714,43.997],[-358.97,43.498],[-354.803,41.491],[-352.502,39.389],[-349.789,34.273],[-344.868,31.726],[-340.458,27.306],[-335.948,17.698],[-331.245,12.132],[-325.178,1.342],[-320.543,-4.821],[-318.103,-12.963],[-314.006,-21.585],[-312.068,-31.193],[-298.012,-41.402],[-290.92,-49.322],[-288.385,-53.488],[-287.49,-59.379],[-285.492,-63.368],[-280.534,-66.452],[-276.235,-70.93],[-272.849,-71.301],[-265.632,-69.318],[-259.176,-70.776],[-254.423,-74.852],[-244.086,-88.106],[-227.375,-98.4],[-220.352,-99.777],[-216.754,-94.104],[-213.675,-91.35],[-207.688,-88.274],[-201.044,-87.748],[-194.319,-91.118],[-189.549,-98.112],[-187.426,-104.461],[-187.953,-110.703],[-190.773,-123.464],[-196.874,-135.809],[-200.975,-139.245],[-205.782,-140.618],[-222.938,-141.101],[-219.5,-146.827],[-218.585,-151.001],[-219.19,-155.231],[-223.863,-166.027],[-227.729,-172.099],[-235.191,-178.743],[-242.614,-180.992],[-250.785,-180.554],[-255.547,-178.883],[-260.494,-174.906],[-258.636,-177.767],[-257.777,-182.341],[-260.089,-189.76],[-257.486,-191.039],[-253.618,-185.69],[-249.756,-183.215],[-244.893,-182.165],[-238.87,-183.364],[-224.41,-195.094],[-218.2,-197.669],[-213.616,-193.26],[-209.494,-191.701],[-205.086,-191.736],[-195.51,-195.429],[-190.58,-199.294],[-176.013,-205.065],[-173.176,-208.2],[-171.603,-212.124],[-171.488,-216.35],[-173.441,-221.432],[-166.676,-225.015],[-164.783,-223.835],[-159.607,-222.999],[-154.569,-224.449],[-149.725,-228.948],[-147.762,-232.161],[-141.835,-230.457],[-134.346,-230.478],[-122.327,-234.996],[-119.302,-233.656],[-113.018,-233.459],[-116.795,-228.662],[-118.114,-225.081],[-118.474,-218.714],[-117.626,-215.366],[-111.91,-202.053],[-107.367,-194.983],[-103.472,-192.456],[-98.91,-191.596],[-94.363,-192.533],[-50.021,-211.358],[-49.397,-208.589],[-46.731,-204.785],[-42.821,-202.278],[-38.251,-201.444],[-33.707,-202.408],[-0.238,-216.118],[3.791,-219.065],[6.323,-223.304],[7.041,-234.062],[13.113,-235.019],[16.604,-236.743],[21.161,-231.268],[25.418,-228.155],[29.019,-226.598],[35.155,-226.475],[41.684,-224.947],[39.753,-218.334],[40.584,-207.985],[44.297,-202.753],[49.259,-200.227],[55.95,-200.395],[92.689,-212.215],[93.636,-207.604],[96.259,-203.736],[100.16,-201.163],[112.983,-200.317],[117.594,-201.263],[121.486,-203.909],[124.061,-207.848],[124.923,-212.475],[124.796,-222.176],[134.527,-222.765],[137.485,-218.669],[142.264,-215.566],[147.34,-209.769],[150.27,-204.127],[153.178,-200.774],[157.291,-198.076],[160.044,-197.61],[180.099,-180.782],[215.802,-162.754],[225.743,-158.569],[231.495,-157.364],[235.57,-157.318],[240.332,-158.838],[243.421,-161.08],[250.876,-159.327],[258.81,-160.102],[264.853,-163.3],[267.703,-166.597],[270.06,-173.616],[271.904,-174.516],[276.614,-173.301],[282.375,-173.234],[299.615,-176.037],[307.376,-180.192],[311.936,-187.082],[317.966,-187.903],[323.821,-190.857],[328.253,-191.722],[330.913,-189.39],[337.922,-187.083],[345.605,-185.85],[351.608,-187.054],[365.496,-175.496],[373.023,-171.28],[378.149,-169.426],[382.705,-169.541],[386.42,-165.652],[390.198,-163.917],[394.379,-163.45],[399.0,-164.693]]},{"kind":"echo","points":[[-458.78,-359.0],[-456.926,-353.237],[-447.669,-338.922],[-443.719,-329.062],[-440.342,-324.429],[-434.016,-320.654],[-419.646,-318.435],[-415.707,-311.18],[-411.436,-307.034],[-406.284,-304.953],[-401.019,-304.857],[-395.468,-306.506],[-391.471,-309.967],[-387.178,-308.418],[-381.671,-307.924],[-374.955,-308.957],[-366.839,-311.898],[-366.889,-310.771],[-371.729,-305.896],[-373.099,-299.727],[-382.61,-278.746],[-388.484,-274.575],[-391.743,-269.238],[-392.34,-264.158],[-389.721,-257.131],[-387.358,-240.702],[-386.925,-229.905],[-390.134,-226.32],[-399.79,-220.767],[-406.096,-218.742],[-409.166,-215.521],[-410.867,-210.416],[-414.918,-204.313],[-423.261,-194.717],[-428.154,-187.129],[-429.868,-182.068],[-430.874,-170.968],[-439.743,-167.527],[-445.918,-162.345],[-448.289,-158.103],[-449.489,-150.671],[-451.969,-145.1],[-462.449,-147.056],[-466.535,-146.591],[-470.104,-144.951],[-477.876,-137.073],[-482.264,-129.026],[-484.992,-111.045],[-484.898,-106.02]]},{"kind":"echo","points":[[-105.026,-237.817],[-102.044,-241.938],[-101.23,-241.803],[-101.194,-239.318],[-105.026,-237.817]]},{"kind":"echo","points":[[-261.476,-173.552],[-263.506,-169.992],[-264.033,-165.136],[-262.886,-159.198],[-259.886,-154.343],[-259.644,-150.985],[-262.299,-155.337],[-266.524,-158.949],[-274.389,-161.172],[-279.316,-160.503],[-284.858,-157.965],[-289.736,-153.699],[-293.538,-148.101],[-298.107,-151.205],[-302.733,-152.351],[-299.954,-158.427],[-292.822,-164.327],[-289.039,-161.698],[-284.357,-160.72],[-279.664,-161.649],[-272.465,-167.551],[-266.34,-169.869],[-261.476,-173.552]]},{"kind":"echo","points":[[-433.724,125.981],[-443.524,149.0]]},{"kind":"echo","points":[[399.0,-144.181],[396.802,-144.603],[391.132,-143.298],[386.742,-139.479],[384.381,-134.411],[383.951,-127.607],[378.467,-125.608],[376.617,-126.151],[376.586,-132.672],[377.789,-135.923],[377.272,-141.949],[375.36,-146.102],[372.034,-149.238],[367.775,-150.903],[363.204,-150.854],[292.349,-136.317],[288.121,-134.558],[284.86,-131.342],[282.995,-125.264],[276.213,-121.215],[273.235,-117.077],[271.817,-111.962],[259.315,-106.891],[239.559,-96.662],[235.911,-93.998],[234.139,-91.179],[230.011,-91.577],[213.98,-87.082],[209.272,-82.531],[188.723,-72.805],[184.838,-69.878],[182.433,-65.65],[182.08,-62.423],[162.353,-66.649],[156.662,-69.129],[144.21,-70.263],[138.633,-72.509],[122.944,-74.055],[118.974,-73.783],[114.692,-71.669],[104.239,-72.593],[92.938,-72.067],[72.768,-59.247],[69.365,-62.417],[64.858,-64.268],[59.987,-64.176],[54.663,-61.501],[51.563,-58.155],[49.936,-53.894],[50.016,-49.334],[53.079,-42.978],[41.229,-34.531],[37.82,-27.854],[32.962,-27.366],[27.443,-24.003],[14.474,-27.541],[9.277,-27.484],[2.644,-23.802],[-0.305,-19.758],[-3.0,-7.835],[-12.531,-2.221],[-17.774,3.446],[-20.695,11.624],[-20.474,19.351],[-23.331,22.314],[-23.343,19.442],[-25.378,14.135],[-29.626,10.36],[-35.289,8.752],[-39.679,9.308],[-44.089,11.963],[-57.373,10.396],[-97.962,11.162],[-98.427,-0.892],[-100.369,-8.126],[-103.214,-11.461],[-107.066,-13.552],[-111.412,-14.12],[-120.821,-12.834],[-124.395,-10.403],[-126.877,-6.864],[-127.944,-2.674],[-127.969,9.373],[-128.571,-3.285],[-129.96,-7.325],[-132.4,-10.502],[-137.535,-13.466],[-147.105,-14.559],[-149.962,-18.11],[-156.763,-21.076],[-161.341,-20.729],[-166.486,-17.961],[-169.703,-13.504],[-173.02,-13.042],[-173.709,-24.219],[-178.676,-32.214],[-183.812,-34.95],[-187.887,-35.51],[-193.408,-34.732],[-205.612,-28.694],[-210.478,-24.092],[-221.224,-18.156],[-227.33,-12.77],[-230.526,-12.86],[-234.863,-11.225],[-267.506,7.265],[-269.211,6.365],[-274.619,6.196],[-279.199,7.955],[-282.444,11.027],[-284.34,15.072],[-284.559,18.504],[-302.436,32.587],[-306.301,34.305],[-316.497,36.553],[-325.75,41.646],[-332.0,47.707],[-340.686,49.872],[-346.21,55.6],[-348.295,59.396],[-349.711,82.143],[-350.543,84.072],[-357.504,81.448],[-361.841,81.028],[-368.704,82.325],[-372.673,84.834],[-375.667,88.441],[-376.957,95.137],[-382.852,97.197],[-391.221,102.659],[-396.851,98.941],[-405.346,95.71],[-412.501,96.223],[-416.573,98.521],[-420.169,102.998],[-421.05,107.186],[-425.092,107.018],[-429.334,108.494],[-433.271,111.88],[-435.329,116.235],[-435.682,120.788],[-433.724,125.981]]},{"kind":"echo","points":[[-496.243,-108.474],[-498.763,-99.193],[-498.201,-91.438],[-496.645,-86.712],[-492.552,-80.266],[-484.94,-74.451],[-485.247,-64.304],[-482.92,-54.218],[-482.191,-43.084],[-480.685,-40.138],[-480.061,-34.862],[-481.205,-29.572],[-480.815,-17.875],[-477.377,-8.512],[-471.708,-2.437],[-461.237,1.902],[-457.18,5.621],[-456.737,10.093],[-453.917,16.542],[-447.277,24.184],[-441.797,29.215],[-428.305,37.91],[-374.94,53.489],[-363.355,54.985],[-357.895,54.4],[-359.887,64.148],[-359.931,70.161],[-371.468,71.588],[-378.773,75.618],[-385.34,83.204],[-386.435,86.748],[-391.552,89.37],[-403.02,84.959],[-409.264,84.477],[-416.372,85.927],[-424.249,90.612],[-429.094,96.969],[-435.161,99.156],[-442.07,105.28],[-446.102,113.985],[-446.612,122.026],[-445.573,125.522],[-451.224,137.892],[-454.477,147.033],[-454.313,149.0]]},{"kind":"echo","points":[[-469.618,-359.0],[-469.37,-354.596],[-466.013,-347.037],[-457.308,-333.591],[-452.811,-322.769],[-448.575,-317.135],[-438.017,-310.371],[-426.532,-307.878],[-424.226,-304.191],[-418.236,-298.371],[-407.929,-294.077],[-400.114,-293.894],[-395.774,-294.665],[-389.163,-297.604],[-386.435,-297.2],[-391.517,-286.039],[-396.07,-282.54],[-402.153,-272.793],[-403.325,-263.571],[-402.616,-258.995],[-400.538,-254.357],[-397.983,-234.934],[-412.512,-227.677],[-418.397,-221.504],[-423.868,-210.857],[-430.084,-203.728],[-437.833,-192.355],[-440.622,-184.416],[-441.151,-179.14],[-449.229,-174.397],[-454.789,-168.85],[-458.687,-161.69],[-459.718,-157.657],[-469.22,-157.261],[-475.921,-154.29],[-486.65,-143.708],[-490.122,-138.647],[-492.996,-131.44],[-496.243,-108.474]]},{"kind":"echo","points":[[364.872,-163.407],[368.001,-161.705],[360.993,-161.63],[290.138,-147.093],[282.034,-143.72],[275.784,-137.557],[273.825,-133.03],[267.891,-128.409],[262.635,-119.786],[255.331,-117.145],[234.858,-106.608],[229.257,-102.516],[209.132,-96.956],[201.787,-91.155],[184.024,-82.75],[176.577,-77.141],[175.607,-75.436],[158.395,-79.992],[147.486,-81.265],[139.712,-83.456],[124.023,-85.002],[116.413,-84.481],[112.635,-82.877],[103.204,-83.544],[90.178,-82.715],[83.055,-79.496],[72.89,-72.613],[66.886,-75.08],[57.549,-74.902],[49.053,-71.027],[42.22,-63.961],[39.101,-55.795],[39.253,-47.121],[32.536,-41.271],[30.916,-38.075],[26.402,-36.05],[23.355,-36.045],[16.736,-38.306],[6.775,-38.195],[-2.204,-33.883],[-4.696,-31.994],[-10.348,-24.245],[-12.391,-15.426],[-21.791,-8.782],[-28.045,-0.413],[-35.313,-2.254],[-43.038,-1.167],[-46.641,0.713],[-55.414,-0.428],[-87.316,0.014],[-88.044,-5.693],[-90.837,-13.616],[-96.289,-20.008],[-103.673,-24.015],[-117.207,-24.824],[-125.265,-22.896],[-128.544,-20.667],[-133.836,-23.833],[-141.522,-25.043],[-148.529,-30.125],[-155.489,-32.002],[-164.624,-31.078],[-171.332,-40.403],[-180.577,-45.464],[-191.203,-46.338],[-196.23,-45.364],[-203.839,-42.268],[-210.96,-38.307],[-231.804,-23.693],[-240.658,-20.574],[-269.262,-4.359],[-276.765,-4.592],[-285.143,-1.301],[-291.361,4.586],[-294.936,12.213],[-308.234,23.127],[-321.233,26.624],[-329.992,31.375],[-326.526,23.718],[-310.91,0.489],[-307.6,-9.48],[-304.033,-16.797],[-301.891,-24.849],[-290.515,-33.352],[-282.82,-41.88],[-279.007,-47.513],[-276.744,-55.638],[-272.017,-59.3],[-266.424,-58.341],[-260.375,-58.807],[-254.297,-60.918],[-249.291,-64.274],[-236.962,-79.716],[-224.92,-86.87],[-219.488,-82.011],[-212.517,-78.339],[-198.832,-76.973],[-187.542,-82.426],[-181.945,-89.349],[-179.561,-93.502],[-176.603,-102.494],[-177.613,-114.457],[-181.307,-129.406],[-187.986,-142.293],[-191.823,-145.619],[-196.133,-149.125],[-207.739,-151.618],[-208.753,-158.703],[-211.934,-166.535],[-216.044,-174.543],[-222.518,-182.783],[-220.189,-184.631],[-211.429,-180.873],[-202.982,-180.939],[-191.576,-185.157],[-183.763,-190.196],[-176.466,-192.613],[-169.284,-196.364],[-163.847,-202.372],[-160.832,-209.893],[-160.766,-212.312],[-158.947,-212.018],[-149.29,-214.798],[-143.828,-219.888],[-136.095,-219.515],[-129.469,-220.409],[-129.16,-215.949],[-124.851,-203.906],[-121.915,-197.482],[-115.026,-187.087],[-107.561,-182.244],[-98.817,-180.597],[-90.102,-182.392],[-54.734,-197.4],[-46.852,-192.044],[-38.094,-190.445],[-29.385,-192.293],[4.272,-206.085],[11.871,-211.602],[17.013,-221.273],[19.461,-218.907],[28.754,-215.733],[30.467,-203.653],[37.347,-194.226],[46.458,-189.589],[59.283,-189.912],[86.634,-198.705],[88.531,-195.907],[96.009,-190.977],[104.804,-189.276],[113.037,-189.317],[121.874,-191.129],[129.334,-196.201],[134.27,-203.751],[134.924,-207.262],[145.388,-193.008],[153.27,-187.837],[155.109,-187.526],[174.833,-171.084],[211.034,-152.841],[222.106,-148.187],[230.194,-146.441],[236.659,-146.372],[245.259,-149.118],[254.309,-148.34],[261.092,-149.341],[270.699,-153.889],[277.625,-162.226],[289.323,-163.024],[304.822,-166.183],[314.901,-172.169],[318.438,-176.744],[326.434,-179.485],[336.234,-176.206],[345.63,-174.85],[349.093,-175.204],[360.041,-165.944],[364.872,-163.407]]},{"kind":"echo","points":[[378.323,-158.362],[380.181,-156.592],[387.231,-153.351],[384.631,-151.787],[378.323,-158.362]]},{"kind":"park","points":[[-2.9018493559704397,5.758000000000152],[-2.649542975185082,5.596999999966101],[-2.3359528740345654,5.48899999998298],[-2.0686515404441694,5.468999999962421],[-1.913486375999062,5.480000000019913],[-0.5906707518924093,4.722999999984268],[-0.561984755056746,4.54399999995303],[-0.511784260710146,4.379000000014344],[-0.3885648654536511,4.1480000000149175],[-0.19754220512609919,3.9569999999855554],[0.04042117728775163,3.78399999995338],[0.17146402620985496,3.7309999999735055],[0.3422760978935311,3.6860000000160653],[0.5971902965983082,3.644999999963261],[0.8305899976068518,3.641999999999257],[1.1128862840949343,3.699999999966508],[2.170356438097079,2.957999999964045],[3.0296324324469457,4.277999999970916],[2.668449654869248,4.506000000006338],[3.5870535061910327,5.862000000007583],[4.081886950702901,6.223999999974694],[7.079573613961234,4.251000000010663],[7.556804287655996,3.932999999989306],[8.616230305051381,5.631000000008157],[6.040358185302374,7.355999999987262],[5.585293963644726,8.54599999996708],[5.508363335948351,8.8050000000095],[7.500084248603497,12.265000000013515],[8.18137667203761,12.964000000010856],[5.344722763404104,14.958000000007132],[2.26814960887086,17.68800000000681],[1.2178509541007934,16.636000000005424],[0.8690553115013634,16.98900000000947],[0.676728742214102,16.795999999956734],[0.5020049436512976,16.20199999997851],[0.04628876756012003,15.953999999993584],[-0.5300389859607818,16.078999999962207],[-1.0613818807886248,16.268999999979883],[-5.884541066423735,11.77099999999598],[-7.347526902077809,10.997999999986519],[-7.4609669802754555,9.827000000015573],[-7.356002310269596,9.415999999973224],[-7.163675740982335,9.05199999998274],[-6.080127408063946,8.201999999997156],[-6.026667141364396,8.067999999994413],[-5.879325430677546,7.826000000008548],[-5.667440227179939,7.622999999981062],[-5.423609254493719,7.452999999983945],[-5.194121280271656,7.343999999989137],[-4.97832434998757,7.310999999958767],[-3.257816497801948,6.2299999999737565],[-3.10395524231655,5.9629999999799566],[-2.9018493559704397,5.758000000000152]]},{"kind":"pier","points":[[1.5184019658395116,3.436000000007766],[1.9578192800732936,3.1609999999915317],[0.4602798574038364,0.7300000000043383],[0.4094274085310575,0.6359999999716592],[0.0,0.0],[-0.6428271096322494,0.4049999999722331],[-0.1818952977948823,1.1359999999882575],[-0.08475408136198333,1.0739999999742622],[1.5184019658395116,3.436000000007766]]},{"kind":"landmark","points":[[-186.09975214527233,-228.73199999999372],[-184.8558230122553,-228.06600000002675],[-160.5418329247054,-214.86299999999403],[-157.79254091526067,-214.4619999999975],[-154.77138389091286,-214.0200000000192],[-152.76401607092652,-213.72700000000577],[-148.71472684384574,-213.13599999999155],[-146.60565412620647,-212.828000000016],[-143.59558032787723,-212.38900000000172],[-143.38565098777286,-212.38300000000265],[-143.1920205095259,-212.4350000000419],[-142.9879587596939,-212.53800000003764],[-142.84844050267264,-212.69000000003757],[-142.74217192370708,-212.86600000003375],[-142.6704569317569,-213.0780000000243],[-142.67502061306956,-213.2999999999896],[-142.7232652440229,-213.49000000000729],[-142.8132349611311,-213.6459999999829],[-143.005561530511,-213.84199999999964],[-148.11427677489448,-216.62300000002688],[-152.92830859790428,-219.24300000002006],[-157.32052587740475,-221.56000000002507],[-171.63092654298586,-229.33999999999344],[-172.34286082664886,-229.73399999997923],[-172.87094394912376,-230.02599999998097],[-174.50017817524147,-230.92599999998242],[-175.95729642071583,-234.40399999998363],[-176.86220922819228,-233.95300000004227],[-177.48808552153363,-233.64999999998304],[-178.26195548008798,-233.2900000000393],[-183.4978018466071,-230.87099999997918],[-184.00632633496429,-230.68500000000824],[-187.16243793502068,-229.32199999999625],[-186.43355283506673,-228.9180000000357],[-186.09975214527233,-228.73199999999372]]}],"labels":[{"text":"NORTH VANCOUVER","point":[60.84721998208124,82.25261214279102],"kind":"region"},{"text":"DOWNTOWN VANCOUVER","point":[-151.28252240230418,-286.55341835676666],"kind":"region"},{"text":"WATERFRONT PARK","point":[58.84721998208124,22.252612142791023],"kind":"park"},{"text":"CANADA PLACE","point":[-118.28252240230418,-227.55341835676666],"kind":"landmark"}]};

/* ==== burrard-horizon.js ==== */
;/* CHS 3493 reference; geometry: BurrardChart / OSM, ODbL 1.0.
   Coordinates and named landmarks come from build_chart.py. All camera, time,
   line weight and framing settings are artistic, not a navigation projection. */
(() => {
  'use strict';
  const {clamp,mix,ease,line,trace}=LineArt;
  window.BoldEffects ||= {};
  window.BoldEffects.burrardchart=ctx=>{
    const L=LineArt.create(ctx,'chart','burrard-chart-horizon'),{K,g,palette:P}=L;
    const chart=BurrardChart;
    let manual=null,tilt=0,dragging=false,downY=0,downTilt=0,version=-1,prepared=[],copyArea=null;
    const setTilt=v=>{manual=clamp(v);K.canvas.dataset.interaction=manual.toFixed(3);};
    L.bind('pointerdown',e=>{if(e.button!==0||!L.interactiveTarget(e))return;dragging=true;downY=e.clientY;downTilt=tilt;});
    L.bind('pointermove',e=>{if(dragging)setTilt(downTilt+(downY-e.clientY)/330);});
    L.bind('pointerup',()=>dragging=false);L.bind('pointercancel',()=>dragging=false);
    const controls={label:'Burrard Inlet chart → Waterfront Park view',min:0,max:100,value:0,get:()=>tilt*100,set:v=>setTilt(v/100)};
    function prepare(){
      if(version===K.version)return;version=K.version;
      prepared=chart.strokes.map(s=>({...s,...line(s.points)}));
      const coast=prepared.filter(s=>s.kind==='coast'),total=coast.reduce((n,s)=>n+Math.sqrt(s.length),0);
      let cursor=.2;for(const s of coast){s.start=cursor;s.end=cursor+6.8*Math.sqrt(s.length)/total;cursor=s.end;}
      for(const s of prepared.filter(s=>s.kind!=='coast')){s.start=s.kind==='echo'?2:6;s.end=s.kind==='echo'?8:9;}
      const rects=[...ctx.doc.querySelectorAll('.coming-soon,.signup-section')].map(el=>el.getBoundingClientRect());
      const x1=Math.min(...rects.map(r=>r.left)),x2=Math.max(...rects.map(r=>r.right)),y1=Math.min(...rects.map(r=>r.top)),y2=Math.max(...rects.map(r=>r.bottom));
      copyArea={x:(x1+x2)/2,y:(y1+y2)/2,rx:(x2-x1)*.73,ry:(y2-y1)*.82};
    }
    K.loop(({time})=>{
      const t=ctx.reduced?34:Math.max(0,time),motion=ctx.reduced?0:t;
      L.clear();prepare();
      const b=K.box,land=L.land;
      tilt=manual??ease(6,24,t);const p=tilt;
      const draw=manual===null?ease(.2,8,t):1;
      const ink=1-ease(.48,.94,p),relief=ease(.38,.97,p);
      K.canvas.dataset.phase=p===0?'chart':p<1?'tilting':'horizon';
      K.canvas.dataset.chartSource='burrard-inlet-osm-chs3493-reference';
      K.canvas.dataset.pov='waterfront-park-looking-south';
      K.canvas.dataset.viewBias='waterfront-park';
      const [west,south,east,north]=chart.bounds;
      // The phone's opening chart uses the empty sky above the wordmark.
      // Desktop keeps the broad chart sheet behind the original lettering.
      const mobile=K.width<600,safeTop=mobile?65:28;
      const plotHeight=mobile?Math.max(120,b.top-safeTop-22):K.height-safeTop-70;
      const scale=Math.min((K.width-36)/(east-west),plotHeight/(north-south));
      const centerX=mix((west+east)/2,0,.4),centerY=(south+north)/2;
      // Keep the opening chart's orientation and framing fixed. Only pitch the
      // sheet toward the horizon, matching the original main-site transition.
      const fold=p;
      function project([x,y]){
        const flat=[K.width/2+(x-centerX)*scale,safeTop+plotHeight/2-(y-centerY)*scale];
        const depth=Math.max(90,y+200),focal=K.width*.47;
        const horizon=[b.cx+x*focal/depth,land.horizon+(b.bottom+20-land.horizon)*200/depth];
        return [mix(flat[0],horizon[0],fold),mix(flat[1],horizon[1],fold)];
      }
      function path(points,close=false){points.forEach((point,i)=>{const xy=project(point);i?g.lineTo(...xy):g.moveTo(...xy);});if(close)g.closePath();}
      if(ink>.001){
        g.save();g.fillStyle=P.dim;g.globalAlpha=.22*ink*draw;
        for(const rings of chart.land){g.beginPath();rings.forEach(r=>path(r,true));g.fill('evenodd');}g.restore();
        for(let x=Math.ceil(west/100)*100;x<east;x+=100){
          trace(g,line(Array.from({length:24},(_,i)=>project([x,mix(south,north,i/23)]))),{color:P.dim,width:.45,alpha:.22*ink*draw});
        }
        for(let y=Math.ceil(south/100)*100;y<north;y+=100){
          trace(g,line(Array.from({length:24},(_,i)=>project([mix(west,east,i/23),y]))),{color:P.dim,width:.45,alpha:.22*ink*draw});
        }
        for(const s of prepared){
          const coast=s.kind==='coast',accent=['pier','park','landmark'].includes(s.kind);
          trace(g,line(s.points.map(project)),{color:accent?P.gold:coast?P.ink:P.dim,width:coast?1.1:accent?.95:.65,
            alpha:ink*(coast?.82:accent?.8:.48),to:manual===null?ease(s.start,s.end,t):1});
        }
        // Source-derived viewing direction from the mapped pier toward Canada Place.
        const pin=project([0,0]),target=project(chart.target),locate=manual===null?ease(6,9,t):1;
        const fan=locate*ink;
        g.save();g.setLineDash([3,7]);trace(g,line([pin,target]),{color:P.gold,width:.85,alpha:.65*fan});g.restore();
        g.save();g.strokeStyle=P.gold;g.lineWidth=1;g.globalAlpha=fan;
        g.beginPath();g.arc(...pin,7+(ctx.reduced?0:Math.sin(motion*1.1)*1.2),0,Math.PI*2);g.stroke();
        g.fillStyle=P.gold;g.beginPath();g.arc(...pin,2.5,0,Math.PI*2);g.fill();g.restore();
        // Keep regional labels on the map plane, then fade them as the sheet tilts.
        const labelFade=ink*draw*(1-ease(.08,.46,p));
        for(const label of chart.labels){
          const xy=project(label.point),region=label.kind==='region';
          g.save();g.globalAlpha=labelFade*(region?.85:.9);g.fillStyle=region?P.ink:P.gold;
          g.font=(region?(K.width<600?9:12):(K.width<600?7:9))+'px Arial';g.letterSpacing=(region?2:1)+'px';g.textAlign='center';g.fillText(label.text,...xy);g.restore();
        }
        // Decorative compass; north stays on the chart's fixed axis as it tilts.
        const compass=[west+70,north-60],center=project(compass);
        for(let i=0;i<16;i++){
          const a=i*Math.PI/8,r=i%4===0?24:12;
          trace(g,line([project([compass[0]+Math.cos(a)*4,compass[1]+Math.sin(a)*4]),project([compass[0]+Math.cos(a)*r,compass[1]+Math.sin(a)*r])]),{color:P.gold,width:i%4===0?.85:.5,alpha:labelFade*.7});
        }
        const nn=project([compass[0],compass[1]+33]);g.save();g.fillStyle=P.gold;g.globalAlpha=labelFade;g.font='10px Arial';g.textAlign='center';g.fillText('N',...nn);g.restore();
      }
      if(relief>.001){
        for(const s of land.paths){
          const points=s.points.map(([x,y])=>[mix(b.cx+(x-b.cx)*.93,x,relief),mix(land.horizon+10,y,relief)]);
          trace(g,line(points),{color:P.ink,width:s.width,alpha:s.alpha*relief,to:1});
        }
      }
      L.ocean(motion,{alpha:.4*ease(.42,.98,p)});
      if(ink>.001){
        g.save();g.globalCompositeOperation='destination-out';g.globalAlpha=ink;g.translate(copyArea.x,copyArea.y);g.scale(copyArea.rx,copyArea.ry);
        const mask=g.createRadialGradient(0,0,0,0,0,1.3);mask.addColorStop(0,'rgba(0,0,0,.9)');mask.addColorStop(.5,'rgba(0,0,0,.76)');mask.addColorStop(1,'rgba(0,0,0,0)');
        g.fillStyle=mask;g.fillRect(-1.4,-1.4,2.8,2.8);g.restore();
      }
      g.save();K.rigid(g,motion,.75*p);
      g.save();g.globalAlpha=(1-p)*.85;K.text(g,{stroke:P.ink,line:.85,fill:'#10303c'});L.deck(g,0,.65);g.restore();
      L.house(motion,{alpha:p,bob:false});g.restore();
    });
    const cleanup=()=>L.dispose();cleanup.controls=controls;
    cleanup.environment=()=>({K,horizon:L.land.horizon,color:P.ink,fill:'#10303c',visibility:ease(.78,.98,tilt)});
    return cleanup;
  };
})();

/* ==== above-below.js ==== */
;/* Move the water surface through an imagined floating typographic structure. */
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

/* ==== cedar-line.js ==== */
;/* A single connected pen route through the original lettering and an imagined bay. */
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

/* ==== thermal-weather.js ==== */
;/* Cold marine flow curls around the hot, rooted ampersand. Stylized flow, not CFD. */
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

/* ==== tidal-knot.js ==== */
;/* Original glyph contours woven as cord, pulled against two imagined moorings. */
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

/* ==== bay-wildlife.js ==== */
;/* Quiet wildlife encounters for the English Bay desktop studies.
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
    const readiness={burrardchart:[0,1],charthorizon:[0,1],baylinehouse:[26,37],abovebelow:[5,10],cedarline:[23,31],thermalweather:[7,16],tidalknot:[17,24]};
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

/* ==== studio.js ==== */
;(() => {
  const frame = document.querySelector('#preview');
  // The live page omits the review controls; absent ones resolve to detached stand-ins.
  const standIns = new Map();
  const ui = selector => document.querySelector(selector) || standIns.get(selector) || standIns.set(selector, document.createElement('input')).get(selector);
  const descriptions = {
    burrardchart: 'Burrard Inlet chart tilting south from Waterfront Park into the downtown Vancouver skyline.',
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
    burrardchart:{duration:34,label:'Burrard Inlet → downtown',stages:[[6,'Drawing both waterfronts'],[9,'Locating Waterfront Park'],[24,'Tilting down to the skyline'],[Infinity,'Downtown on the horizon']]},
    abovebelow:{duration:24,label:'Surface → the world below',stages:[[3,'On the surface'],[10,'Beneath the water'],[Infinity,'Explore the waterline']]},
    cedarline:{duration:32,label:'One continuous drawing',stages:[[8,'Letter by letter'],[21,'Across the water'],[30,'Returning to the heater'],[Infinity,'A line comes home']]},
    thermalweather:{duration:24,label:'Cold air → heat → a meeting of currents',stages:[[3,'The marine air'],[9,'Convection rises'],[17,'Where warm meets cold'],[Infinity,'Steer the sea breeze']]},
    tidalknot:{duration:26,label:'Unspool → weave → moor',stages:[[8,'Drawing with cord'],[19,'Taking up the slack'],[Infinity,'Tug the moorings']]}
  };
  // The live page hides its scenes behind the masthead ampersand, which lists them in order.
  const cycler = document.querySelector('[data-scene-cycle]');
  const cycleScenes = (cycler?.dataset.sceneCycle || '').split(' ').filter(Boolean);
  // A page offers only the scenes it has buttons or a cycle for; other links open the default scene.
  const modeButtons = new Set([...document.querySelectorAll('[data-mode]')].map(button => button.dataset.mode).concat(cycleScenes));
  const offered = view => modeButtons.has(view) || (steamButtons.length > 0 && (steamIds.includes(view) || view === 'baylinehouse'));
  function readSelection(hash, remembered = 'mist') {
    const selection = parseSelection(hash, remembered);
    return offered(viewOf(selection)) ? selection : {steam:remembered,linehouse:false,earlier:'burrardchart'};
  }
  function parseSelection(hash, remembered) {
    const [view, query = ''] = hash.replace(/^#/, '').split('?');
    if (!view) return {steam:'mist',linehouse:false,earlier:'burrardchart'};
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
  const wildlifeModes=new Set(['burrardchart','abovebelow','cedarline','thermalweather','tidalknot','baylinehouse']);
  const wildlife={enabled:new URL(location.href).searchParams.get('wildlife')!=='0',elapsed:0,seed:crypto.getRandomValues(new Uint32Array(1))[0]};
  const wildlifeButton=ui('#wildlife-toggle');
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
      if(cleanup.controls?.get)ui('#scene-control').value=cleanup.controls.get();
      const sequence=sequences[mode];
      if(!paused)ui('#curl-phase').value=sequence?Math.min(1,time/sequence.duration)*100:(time%12)/12*100;
      ui('#sequence-status').textContent=sequence?(media.matches?'Finished scene':sequence.stages.find(([end])=>time<end)[1]):'';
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
    ui('#linehouse-toggle').setAttribute('aria-pressed',String(selection.linehouse && !selection.earlier));
    document.querySelectorAll('[data-mode]').forEach(button => button.setAttribute('aria-pressed',String(button.dataset.mode === selection.earlier)));
    ui('#description').textContent = mode === 'baylinehouse'
      ? steamNames[selection.steam] + ' + Linehouse / English Bay. ' + descriptions.baylinehouse + ' Switch steam styles at any point to compare them within the scene.'
      : descriptions[mode];
    frame.dataset.selectedSteam = selection.earlier?'':selection.steam;
    if(!selection.earlier)ui('#steam-studies').open=true;
    ui('#phase-control').style.display=[...Object.keys(sequences),...steamIds,'filaments','billows','sublimation','curlstudy','linehouse','isometric','atlas','ember'].includes(mode)?'flex':'none';
    ui('#curl-phase').disabled=media.matches;
    ui('#curl-phase').max=sequences[mode]?'100':'99';
    ui('#curl-phase').setAttribute('aria-label',sequences[mode]?'Scrub the full sequence':'Scrub the curl transformation');
    ui('label[for="curl-phase"]').textContent=sequences[mode]?.label||'Explore the motion';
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
    ui('#pause').textContent = 'Freeze';
    ui('#pause').setAttribute('aria-pressed','false');
    ui('#curl-phase').value = 0;
    ui('#interaction-control').hidden=true;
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
        const control=cleanup.controls,input=ui('#scene-control');
        ui('#interaction-control').hidden=false;
        ui('label[for="scene-control"]').textContent=control.label;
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
  ui('#linehouse-toggle').addEventListener('click',()=>select({steam:selection.steam,linehouse:selection.earlier?true:!selection.linehouse,earlier:null}));
  document.querySelectorAll('[data-mode]').forEach(button=>button.addEventListener('click',()=>select({steam:selection.steam,linehouse:false,earlier:button.dataset.mode})));
  // Easter egg: each click on the ampersand moves to the next scene instead of following the brand link.
  if(cycleScenes.length)cycler.addEventListener('click',event=>{
    event.preventDefault();event.stopPropagation();
    select({steam:selection.steam,linehouse:false,earlier:cycleScenes[(cycleScenes.indexOf(mode)+1)%cycleScenes.length]});
  });
  wildlifeButton.addEventListener('click',()=>{
    wildlife.enabled=!wildlife.enabled;
    const url=new URL(location.href);
    if(wildlife.enabled)url.searchParams.delete('wildlife');else url.searchParams.set('wildlife','0');
    history.replaceState(null,'',url);syncControls();mountWildlife();
  });
  ui('#replay').addEventListener('click',()=>{wildlife.elapsed=0;mount();});
  ui('#scene-control').addEventListener('input',event=>cleanup.controls?.set(Number(event.currentTarget.value)));
  ui('#curl-phase').addEventListener('input',event=>{
    time=Number(event.currentTarget.value)/100*(sequences[mode]?.duration||12);paused=true;
    ui('#pause').textContent='Play';ui('#pause').setAttribute('aria-pressed','true');
  });
  ui('#pause').addEventListener('click',e=>{
    paused=!paused;e.currentTarget.textContent=paused?'Play':'Freeze';e.currentTarget.setAttribute('aria-pressed',String(paused));
    frame.contentDocument?.getAnimations().forEach(a=>paused?a.pause():a.play());
  });
  ui('#phone').addEventListener('click',e=>{
    const on=document.querySelector('#stage').classList.toggle('phone');e.currentTarget.textContent=on?'Desktop':'Phone';e.currentTarget.setAttribute('aria-pressed',String(on));
  });
  ui('#fullscreen').addEventListener('click',()=>document.querySelector('#stage').requestFullscreen());
  media.addEventListener('change',mount);
  window.addEventListener('hashchange',()=>{
    select(readSelection(location.hash,selection.steam));
  });
  mount();
})();

/* ==== landing.js ==== */
;/* Page-only interactions. The motion studio owns the existing hero renderers. */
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
  let submitting=false;
  form.addEventListener('submit',async event=>{
    event.preventDefault();
    const feedback=document.querySelector('#signup-feedback');
    if(!form.dataset.signupEndpoint){
      feedback.textContent='Signup is not active in this preview. No email was sent or saved.';
      feedback.hidden=false;
      return;
    }
    if(submitting||!form.reportValidity())return;
    const emailInput=document.querySelector('#landing-email');
    const button=form.querySelector('button[type="submit"]');
    const label=button.textContent;
    submitting=true;button.disabled=true;button.textContent='Sending…';
    form.setAttribute('aria-busy','true');
    feedback.hidden=true;
    try {
      const response=await fetch(form.dataset.signupEndpoint,{
        method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({email:emailInput.value.trim()}),
        signal:AbortSignal.timeout(25000)
      });
      const data=await response.json();
      if(response.ok&&data.success){
        feedback.textContent=data.message||"You're on the list. We'll keep you posted.";
        emailInput.value='';
      } else {
        feedback.textContent=data.message||'Unable to sign up right now. Please try again.';
        if(data.signup_url==='https://eepurl.com/jztKSs'){
          const link=document.createElement('a');
          link.href=data.signup_url;link.textContent='Open signup form';
          link.target='_blank';link.rel='noopener noreferrer';
          feedback.append(' ',link);
        }
      }
    } catch {
      feedback.textContent='Unable to connect right now. Please try again in a moment.';
    } finally {
      submitting=false;button.disabled=false;button.textContent=label;
      form.removeAttribute('aria-busy');
    }
    feedback.hidden=false;
  });
  document.addEventListener('keydown',event=>{
    const panel=document.querySelector('#motion-panel');
    if(event.key==='Escape'&&panel?.open){panel.open=false;panel.querySelector('summary').focus();}
  });
})();

/* ==== world-inspiration.js ==== */
;/* One calm location change at a time; links and captions commit with the photo. */
(() => {
  'use strict';

  const section = document.querySelector('#inspiration');
  if (!section) return;
  const catalogNode = section.querySelector('#world-catalog');
  const featuredSlots = [...section.querySelectorAll('.world-featured > .world-card')];
  const rowViewport = section.querySelector('.world-more');
  const controls = section.querySelector('.world-controls');
  const pause = section.querySelector('.world-pause');
  const next = section.querySelector('.world-next');
  const thumbPrev = section.querySelector('.world-thumb-prev');
  const thumbNext = section.querySelector('.world-thumb-next');
  const status = section.querySelector('.world-status');
  if (!catalogNode || featuredSlots.length !== 2 || !rowViewport || !controls || !pause || !next || !thumbPrev || !thumbNext) return;

  const catalog = [...catalogNode.content.querySelectorAll('.world-card')];
  const templates = new Map(catalog.map(card => [card.dataset.sauna, card]));
  const rowCards = new Map([...rowViewport.querySelectorAll('.world-card')].map(card => [card.dataset.sauna, card]));
  const VISIBLE_COUNT = 5;
  const INTERVAL = 12000;
  const FADE = 2000;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = matchMedia('(hover: hover)');

  let queue = [...rowCards.keys()];
  let rowOffset = 0;
  let featuredTurn = 0;
  let candidateCursor = 0;
  let timer = 0;
  let animation = null;
  let rowFrame = 0;
  let generation = 0;
  let busy = false;
  let manualChange = false;
  let pending = false;
  let pendingToken = 0;
  let visible = false;
  let userPaused = reduced.matches;
  const failed = new Set();
  const visibleFeatured = new Set();

  function attachFallback(img) {
    if (!img || img.dataset.fallbackBound) return;
    img.dataset.fallbackBound = 'true';
    const useFallback = () => {
      if (!img.dataset.fallback) return;
      const source = img.dataset.fallback;
      delete img.dataset.fallback;
      img.dataset.usedFallback = 'true';
      img.src = source;
    };
    img.addEventListener('error', useFallback, {once: true});
    if (img.complete && !img.naturalWidth) useFallback();
  }

  function wireCard(card) {
    if (!card) return;
    attachFallback(card.querySelector('img'));
  }

  featuredSlots.forEach(wireCard);
  rowCards.forEach(wireCard);
  if (catalog.length <= featuredSlots.length) return;
  controls.hidden = false;

  function maxRowOffset() {
    return Math.max(0, queue.length - VISIBLE_COUNT);
  }

  function cardStep() {
    const first = rowViewport.querySelector('.world-card');
    if (!first) return 0;
    const style = getComputedStyle(rowViewport);
    const gap = parseFloat(style.columnGap || style.gap || '0') || 0;
    return first.getBoundingClientRect().width + gap;
  }

  function visibleRowIds() {
    return queue.slice(rowOffset, rowOffset + VISIBLE_COUNT);
  }

  function syncRowAccessibility() {
    const visibleIds = new Set(visibleRowIds());
    rowCards.forEach((card, id) => {
      const isVisible = visibleIds.has(id);
      card.setAttribute('aria-hidden', String(!isVisible));
      card.querySelectorAll('a').forEach(link => {
        if (!isVisible) {
          if (!link.hasAttribute('data-world-tabindex')) {
            link.setAttribute('data-world-tabindex', link.getAttribute('tabindex') || '');
          }
          link.tabIndex = -1;
        } else if (link.hasAttribute('data-world-tabindex')) {
          const old = link.getAttribute('data-world-tabindex');
          if (old) link.setAttribute('tabindex', old);
          else link.removeAttribute('tabindex');
          link.removeAttribute('data-world-tabindex');
        }
      });
    });
  }

  function setRowShift(shift, animate, direction = 'right') {
    if (rowFrame) cancelAnimationFrame(rowFrame);
    const cards = [...rowViewport.querySelectorAll('.world-card')];
    const target = `${shift}px`;
    if (!animate || reduced.matches || !cards.length) {
      cards.forEach(card => {
        card.style.transition = '';
        card.style.setProperty('--world-shift', target);
      });
      return;
    }
    const step = cardStep();
    const start = direction === 'left' ? `${shift + step}px` : `${shift - step}px`;
    cards.forEach(card => {
      card.style.transition = 'none';
      card.style.setProperty('--world-shift', start);
    });
    void rowViewport.offsetWidth;
    rowFrame = requestAnimationFrame(() => {
      rowFrame = 0;
      cards.forEach(card => {
        card.style.transition = '';
        card.style.setProperty('--world-shift', target);
      });
    });
  }

  function syncThumbButtons() {
    const max = maxRowOffset();
    const disabled = max === 0 || busy || pending;
    thumbPrev.disabled = disabled;
    thumbNext.disabled = disabled;
    thumbPrev.setAttribute('aria-disabled', String(disabled));
    thumbNext.setAttribute('aria-disabled', String(disabled));
  }

  function renderRow(animate = false, direction = 'right') {
    const max = maxRowOffset();
    rowOffset = Math.max(0, Math.min(rowOffset, max));
    const nodes = queue.map(id => rowCards.get(id)).filter(Boolean);
    rowViewport.replaceChildren(...nodes);
    nodes.forEach(wireCard);
    setRowShift(-rowOffset * cardStep(), animate, direction);
    syncRowAccessibility();
    syncThumbButtons();
  }

  function moveRow(delta) {
    const max = maxRowOffset();
    if (!max || busy || pending) return;
    rowOffset = (rowOffset + delta + max + 1) % (max + 1);
    renderRow(true, delta > 0 ? 'left' : 'right');
  }

  function interacting() {
    const active = document.activeElement;
    if (active && active !== section && section.contains(active)) return true;
    return finePointer.matches && [...section.querySelectorAll('.world-card')].some(card => card.matches(':hover'));
  }

  function canRun() {
    return visible && !document.hidden && !userPaused && !reduced.matches && !interacting();
  }

  function syncButton() {
    pause.textContent = userPaused ? 'Resume changing photos' : 'Pause changing photos';
    pause.setAttribute('aria-pressed', String(userPaused));
    pause.hidden = reduced.matches;
  }

  function stop() {
    clearTimeout(timer);
    // Scrolling the button into view or moving focus must not cancel a click
    // that is already loading its photograph. These checks govern autoplay.
    if (busy && manualChange) return;
    generation++;
    if (animation) animation.cancel();
    animation = null;
    if (!pending) {
      busy = false;
      next.disabled = false;
      syncThumbButtons();
    }
  }

  function schedule(delay = INTERVAL) {
    clearTimeout(timer);
    if (canRun() && !busy) timer = setTimeout(() => change(false), delay);
  }

  function reconcile() {
    if (!canRun()) stop();
    else schedule();
  }

  // Preload before hiding anything. If the host and local copy both fail,
  // retain the current photo and destination.
  function loadImage(img) {
    img.loading = 'eager';
    attachFallback(img);
    return new Promise(resolve => {
      let timeout;
      const done = ok => {
        clearTimeout(timeout);
        img.removeEventListener('load', loaded);
        img.removeEventListener('error', errored);
        resolve(ok);
      };
      const loaded = () => done(true);
      const errored = () => {
        if (!img.dataset.fallback && img.dataset.usedFallback && img.complete && !img.naturalWidth) done(false);
      };
      img.addEventListener('load', loaded);
      img.addEventListener('error', errored);
      timeout = setTimeout(() => done(false), 9000);
      if (img.complete && img.naturalWidth) done(true);
      else if (img.complete && !img.dataset.fallback && img.dataset.usedFallback && !img.naturalWidth) done(false);
    });
  }

  function chooseCandidate() {
    const visibleIds = new Set(visibleRowIds());
    // Walk the full catalog fairly. Prepending displaced photos to the thumbnail
    // row must not repeatedly select the same small group at the queue front.
    for (let offset = 0; offset < catalog.length; offset++) {
      const index = (candidateCursor + offset) % catalog.length;
      const id = catalog[index].dataset.sauna;
      if (rowCards.has(id) && !visibleIds.has(id) && !failed.has(id)) {
        candidateCursor = (index + 1) % catalog.length;
        return id;
      }
    }
    return null;
  }

  async function change(manual) {
    if (busy || (!manual && !canRun())) return;
    const candidateId = chooseCandidate();
    const template = candidateId && templates.get(candidateId);
    if (!template) {
      schedule();
      return;
    }

    const targetIndex = featuredTurn % featuredSlots.length;
    const targetSlot = featuredSlots[targetIndex];
    const displacedId = targetSlot.dataset.sauna;
    const displaced = document.importNode(targetSlot, true);
    const replacement = document.importNode(template, true);
    const token = ++generation;
    busy = true;
    manualChange = manual;
    pending = true;
    pendingToken = token;
    next.disabled = true;
    syncThumbButtons();
    clearTimeout(timer);
    const changeStartedAt = performance.now();

    try {
      const ready = await loadImage(replacement.querySelector('img'));
      if (token !== generation) return;
      pending = false;
      if (!ready) {
        failed.add(candidateId);
        return;
      }

      if (!reduced.matches) {
        animation = targetSlot.animate([{opacity: 1}, {opacity: 0}], {duration: FADE, easing: 'ease-in-out', fill: 'forwards'});
        await animation.finished;
      }
      if (token !== generation) return;

      // Keep the slot element stable while updating all links, captions, and image metadata together.
      targetSlot.replaceChildren(...replacement.childNodes);
      targetSlot.dataset.sauna = candidateId;
      wireCard(targetSlot);

      // Rotate from the currently visible thumbnail, then prepend the displaced large photo.
      const normalized = queue.slice(rowOffset).concat(queue.slice(0, rowOffset)).filter(id => id !== candidateId);
      rowCards.delete(candidateId);
      rowCards.set(displacedId, displaced);
      const displacedImage = displaced.querySelector('img');
      if (displacedImage) delete displacedImage.dataset.fallbackBound;
      queue = [displacedId, ...normalized];
      rowOffset = 0;
      wireCard(displaced);
      renderRow(!reduced.matches);

      featuredTurn++;
      section.dataset.lastChange = candidateId;
      if (manual) status.textContent = `Now showing ${targetSlot.querySelector('.world-place').textContent}, ${targetSlot.querySelector('.world-detail').textContent}.`;
      if (animation) animation.cancel();
      animation = null;
      if (!reduced.matches) {
        animation = targetSlot.animate([{opacity: 0}, {opacity: 1}], {duration: FADE, easing: 'ease-in-out'});
        await animation.finished;
      }
    } catch (error) {
      if (error.name !== 'AbortError') throw error;
    } finally {
      if (token === generation) {
        animation = null;
        busy = false;
        manualChange = false;
        next.disabled = false;
        syncThumbButtons();
        // Keep the twelve-second cycle inclusive of image loading and both fades.
        schedule(Math.max(0, INTERVAL - (performance.now() - changeStartedAt)));
      } else if (pendingToken === token) {
        pending = false;
        busy = false;
        manualChange = false;
        next.disabled = false;
        syncThumbButtons();
      }
    }
  }

  renderRow();
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting && entry.intersectionRatio >= 0.3) visibleFeatured.add(entry.target);
      else visibleFeatured.delete(entry.target);
    }
    visible = visibleFeatured.size > 0;
    reconcile();
  }, {threshold: 0.3});
  featuredSlots.forEach(card => observer.observe(card));

  section.addEventListener('focusin', () => { stop(); });
  section.addEventListener('focusout', () => setTimeout(reconcile, 0));
  section.addEventListener('pointerover', event => {
    if (finePointer.matches && event.target.closest && event.target.closest('.world-card')) stop();
  });
  section.addEventListener('pointerout', event => {
    const fromCard = event.target.closest && event.target.closest('.world-card');
    const toCard = event.relatedTarget && event.relatedTarget.closest && event.relatedTarget.closest('.world-card');
    if (fromCard && fromCard !== toCard) setTimeout(reconcile, 0);
    else if (!event.relatedTarget || !section.contains(event.relatedTarget)) reconcile();
  });
  document.addEventListener('visibilitychange', reconcile);
  window.addEventListener('resize', () => setRowShift(-rowOffset * cardStep(), false));
  reduced.addEventListener('change', () => {
    if (reduced.matches) userPaused = true;
    stop();
    syncButton();
    renderRow();
    schedule();
  });
  pause.addEventListener('click', () => {
    userPaused = !userPaused;
    stop();
    syncButton();
    schedule();
  });
  next.addEventListener('click', () => change(true));
  thumbPrev.addEventListener('click', () => moveRow(-1));
  thumbNext.addEventListener('click', () => moveRow(1));
  syncButton();
})();

/* ==== waterfront.js ==== */
;(() => {
  const form = document.querySelector('#waterfront-form');
  if (!form) return;
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const feedback = form.querySelector('[role=status]');
    const button = form.querySelector('button');
    feedback.hidden = false;
    if (!form.dataset.endpoint) { feedback.textContent = 'Preview only. Your message has not been sent.'; return; }
    button.disabled = true;
    feedback.textContent = 'Sending…';
    try {
      const response = await fetch(form.dataset.endpoint, {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(Object.fromEntries(new FormData(form))), signal:AbortSignal.timeout(20000)});
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.message || 'Your message could not be sent. Please email hello@saltandsauna.ca.');
      feedback.textContent = 'Thank you. Your enquiry is on its way to Cassidy and Rob—we’ll reply personally.';
      form.reset();
    } catch (error) {
      feedback.textContent = error.name === 'TimeoutError' ? 'We couldn’t confirm sending. Please email hello@saltandsauna.ca before trying again.' : (error.message === 'Failed to fetch' ? 'We couldn’t confirm sending. Please email hello@saltandsauna.ca.' : error.message);
    } finally { button.disabled = false; }
  });
})();

