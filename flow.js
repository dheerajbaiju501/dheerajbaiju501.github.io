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
    canvas.style.setProperty('--photo-x', cx + 'px');
    canvas.style.setProperty('--photo-y', cy + 'px');
    const scale = Math.min(devicePixelRatio, 2);
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    particles = Array.from({ length: Math.ceil(width * height / 4600) }, () => ({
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

  // Fine contours use the same flow field as the brighter moving points.
  function drawContours() {
    const reach = radius * 2.7;
    const fade = ctx.createLinearGradient(cx - reach, 0, cx + reach, 0);
    fade.addColorStop(0, 'transparent');
    fade.addColorStop(0.31, '#a598ff');
    fade.addColorStop(0.68, '#88caff');
    fade.addColorStop(1, 'transparent');
    ctx.strokeStyle = fade;
    for (const side of [-1, 1]) {
      for (let n = 0; n < 12; n++) {
        const lane = cy + side * (14 + n * 13 + 7 * Math.sin(time * 0.46 + n * 0.3));
        ctx.globalAlpha = 0.17 - n * 0.011;
        ctx.beginPath();
        for (let x = cx - reach; x <= cx + reach; x += 5) {
          ctx.lineTo(...position(x, lane));
        }
        ctx.stroke();
      }
    }
  }

  function draw() {
    ctx.clearRect(0, 0, width, height);
    ctx.lineWidth = 1;
    drawContours();
    for (const { start, speed, lane, color } of particles) {
      const x = (start + time * speed) % (width + 100) - 25;
      const [px, py] = position(x, lane);
      const proximity = Math.max(0, 1 - (Math.hypot(px-cx, py-cy) - radius) / 155);
      const margin = Math.max(0, Math.min(1, (Math.abs(px-width/2) - 465) / 60));
      const top = Math.max(0, 1 - py / 95);
      const focus = pointer ? Math.max(0, 1 - Math.hypot(px-pointer.x, py-pointer.y)/150) : 0;
      const opacity = Math.min(1, 0.13 + 0.65*Math.max(proximity, margin, top) + focus*0.28);
      ctx.strokeStyle = ctx.fillStyle = color;
      ctx.globalAlpha = opacity;
      ctx.beginPath();
      ctx.arc(px, py, 1.1 + focus + 0.5*proximity, 0, Math.PI * 2);
      ctx.fill();
      let previous = [px, py];
      for (let i = 1; i <= 10; i++) {
        const next = position(x - i * speed / 7, lane);
        ctx.globalAlpha = opacity * (11-i) / 20;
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
