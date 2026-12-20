(() => {
  const canvas = document.querySelector('.ambient-dots');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  let width, height, dots, frame, elapsed = 0, last = 0;

  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    const scale = Math.min(devicePixelRatio, 2);
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);


    // One dot per loose grid cell keeps the spacing even without visible rows.
    dots = [];
    const gap = width < 600 ? 64 : 80;
    for (let x = 0; x < width; x += gap) {
      for (let y = 0; y < height; y += gap) {
        dots.push({
          x: x + gap * (0.12 + Math.random() * 0.76),
          y: y + gap * (0.12 + Math.random() * 0.76),
          speed: 16 + Math.random() * 14,
          phase: Math.random() * 2 * Math.PI,
          size: 0.8 + Math.random() * 0.55
        });
      }
    }
    draw();
  }

  function draw() {
    ctx.clearRect(0, 0, width, height);
    const light = (canvas.dataset.theme || document.documentElement.dataset.theme) === 'light';
    ctx.fillStyle = light ? '#434870' : '#b5b9ec';
    ctx.globalAlpha = light ? .13 : .22;
    for (const dot of dots) {
      // Drift up and right, wrapping just outside the visible edges.
      const travel = elapsed * dot.speed;
      const sway = 14 * Math.sin(elapsed * 0.45 + dot.phase);
      const x = (dot.x + travel * 0.65 + sway + 16) % (width + 32) - 16;
      const y = height + 16 - (dot.y + travel + 16) % (height + 32);
      ctx.beginPath();
      ctx.arc(x, y, dot.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function tick(now) {
    if (now - last >= 16) {
      elapsed += Math.min(80, now - last) / 1000;
      last = now;
      draw();
    }
    frame = requestAnimationFrame(tick);
  }

  function sync() {
    cancelAnimationFrame(frame);
    if (document.hidden) return;
    if (!reduced.matches) frame = requestAnimationFrame(tick);
    else draw();
  }

  document.addEventListener('visibilitychange', sync);
  reduced.addEventListener('change', sync);
  new ResizeObserver(resize).observe(canvas);
  window.addEventListener('palette', draw);
  resize();
  sync();
})();
