(() => {
  const canvas = document.querySelector('.intro__flow');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const photo = document.querySelector('.intro__photo');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let width, height, cx, cy, radius, particles;
  let pointer, visible, frame, last = 0, time = 0;

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const portrait = photo.getBoundingClientRect();
    width = rect.width;
    height = rect.height;
    cx = portrait.left - rect.left + portrait.width / 2;
    cy = portrait.top - rect.top + portrait.height / 2;
    radius = portrait.width / 2;
    const scale = Math.min(devicePixelRatio, 2);
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    particles = Array.from({ length: Math.ceil(width * height / 3300) }, () => ({
      start: Math.random() * (width + 100),
      lane: Math.random() * height,
      speed: 12 + Math.random() * 26,
      color: ['#a5aaff', '#c39aff', '#83d6fc'][Math.floor(Math.random() * 3)]
    }));
    draw();
  }

  // Spread the streamlines around the portrait and rejoin them downstream.
  function position(x, lane) {
    let y = lane + 23 * Math.sin(x / 145 + lane / 115 + time * 0.32);
    const distance = lane - cy;
    const falloff = Math.exp(-(((x - cx) / (radius * 1.38)) ** 2));
    y += Math.sign(distance) * falloff * Math.max(0, radius + 18 - Math.abs(distance) * 0.68);
    if (pointer) {
      const dx = x - pointer.x, dy = y - pointer.y;
      const force = Math.max(0, 1 - Math.hypot(dx, dy) / 135) ** 2;
      x += (dx - dy) * force;
      y += (dy + dx) * force;
    }
    return [x, y];
  }

  function draw() {
    ctx.clearRect(0, 0, width, height);
    ctx.lineWidth = 1;
    for (const { start, speed, lane, color } of particles) {
      const x = (start + time * speed) % (width + 100) - 25;
      const [px, py] = position(x, lane);
      const nearPhoto = Math.hypot(px - cx, py - cy) < radius + 125;
      const focus = pointer ? Math.max(0, 1 - Math.hypot(px-pointer.x, py-pointer.y)/150) : 0;
      const opacity = (nearPhoto || py < 75 || px < (width-980)/2 ? 0.62 : 0.22) + focus*0.25;
      ctx.strokeStyle = ctx.fillStyle = color;
      ctx.globalAlpha = opacity;
      ctx.beginPath();
      ctx.arc(px, py, 1.15 + focus, 0, Math.PI * 2);
      ctx.fill();
      let previous = [px, py];
      for (let i = 1; i <= 6; i++) {
        const next = position(x - i * speed / 9, lane);
        ctx.globalAlpha = opacity * (7-i) / 12;
        ctx.beginPath();
        ctx.moveTo(...previous);
        ctx.lineTo(...next);
        ctx.stroke();
        previous = next;
      }
    }
  }

  function tick(now) {
    if (now - last >= 32) {
      time += Math.min(60, now-last) / 1000;
      last = now;
      draw();
    }
    frame = requestAnimationFrame(tick);
  }

  function sync() {
    cancelAnimationFrame(frame);
    if (visible && !document.hidden && !reduced.matches) frame = requestAnimationFrame(tick);
  }

  const intro = canvas.parentElement;
  intro.addEventListener('pointermove', event => {
    if (reduced.matches) return;
    const rect = canvas.getBoundingClientRect();
    pointer = { x: event.clientX - rect.left, y: event.clientY - rect.top };
  });
  intro.addEventListener('pointerleave', () => { pointer = null; });
  reduced.addEventListener('change', sync);
  document.addEventListener('visibilitychange', sync);
  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(canvas);
  resize();
})();
