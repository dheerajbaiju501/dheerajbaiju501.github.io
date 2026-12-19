(() => {
  const canvas = document.querySelector('.site-waves');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const light = canvas.dataset.theme === 'light';
  const photo = document.querySelector('.intro__photo');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const { sin, cos, exp, abs, PI } = Math;
  const colors = Array.from({ length: 29 }, (_, i) =>
    `hsl(${196 + 2.7*i}, ${light ? '70%, 40%' : '90%, 77%'})`);
  let width, height, cx, cy, radius, pointer, frame, last = 0, time = 0;

  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    const rect = photo?.getBoundingClientRect();
    radius = rect ? rect.width/2 : 125;
    cx = rect ? rect.left + radius : width*0.72;
    cy = rect ? rect.top + scrollY + radius : 240;
    const scale = Math.min(devicePixelRatio, 2);
    canvas.width = Math.round(width*scale);
    canvas.height = Math.round(height*scale);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    draw();
  }

  // Each band follows the document, but only visible bands are painted.
  function draw() {
    const top = scrollY;
    ctx.clearRect(0, 0, width, height);
    const gap = width < 700 ? 405 : 460;
    const first = Math.max(0, Math.ceil((top - cy - 300)/gap));
    const lastBand = Math.floor((top + height - cy + 300)/gap);
    for (let band = first; band <= lastBand; band++) {
      const y = cy + band*gap - top;
      const portrait = band === 0 && photo;
      const x = portrait ? cx : width*(band%2 ? 0.15 : 0.85);
      if (!light) {
        const glow = ctx.createRadialGradient(x, y, 0, x, y, 2.65*radius);
        glow.addColorStop(0, portrait ? '#4364c952' : '#4364c924');
        glow.addColorStop(1, 'transparent');
        ctx.globalAlpha = 1;
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, width, height);
      }
      for (let row = -14; row <= 14; row++) {
        ctx.fillStyle = colors[row+14];
        for (let col = 0; col <= width+8; col += 8) {
          const a = col + 4*sin(time + col*0.01 + row*0.4);
          const z = (a-x)/radius;
          const wave = sin(z*1.55 + time*0.74 + row*0.072 + band)*radius*0.48;
          let b = y + wave + sin(row*0.19 - z*2 + time*0.4)*22 + row*9;
          if (portrait) {
            const push = exp(-z*z*0.65);
            b += push*(Math.sign(row+0.5)*(radius+28-abs(row)*6) - wave);
          }
          if (b < -30 || b > height+30) continue;
          let focus = 0;
          if (pointer) {
            const d2 = (a-pointer.x)**2 + (b-pointer.y)**2;
            if (d2 < 90000) {
              focus = exp(-d2/12800);
              b += focus*27*sin(time*3 + Math.sqrt(d2)*0.055);
            }
          }
          // Leave the text quiet and brighten the margins and portrait.
          const margin = Math.min(a, width-a);
          const edge = Math.max(0, Math.min(1, (abs(a-width/2)-414)/110));
          const narrowEdge = Math.max(0, 1-margin/60);
          let strength = 0.2 + 0.64*edge + 0.15*narrowEdge;
          if (portrait) {
            const fade = width <= 700 ? (cy+radius+72-top-b)/77 : (a-cx+radius+88)/96;
            strength = Math.max(strength, Math.min(1, fade));
          }
          const lum = 0.5 + 0.5*cos(z*1.8 + row*0.23 + time);
          ctx.globalAlpha = (light ? 0.62 : 1) * (strength*(0.22 + 0.45*lum) + 0.29*focus);
          ctx.beginPath();
          ctx.arc(a, b, 0.72 + lum*0.68 + focus, 0, PI*2);
          ctx.fill();
        }
      }
    }
  }

  function tick(now) {
    if (now-last >= 32) {
      time += Math.min(60, now-last)/1000;
      last = now;
      draw();
    }
    frame = requestAnimationFrame(tick);
  }

  function sync() {
    cancelAnimationFrame(frame);
    pointer = null;
    if (document.hidden) return;
    if (reduced.matches) draw();
    else frame = requestAnimationFrame(tick);
  }

  function point(event) {
    if (!reduced.matches) pointer = { x: event.clientX, y: event.clientY };
  }
  window.addEventListener('pointermove', point, { passive: true });
  window.addEventListener('pointerdown', point, { passive: true });
  document.addEventListener('pointerleave', () => { pointer = null; });
  window.addEventListener('pointercancel', () => { pointer = null; });
  window.addEventListener('scroll', () => { if (reduced.matches) draw(); }, { passive: true });
  document.addEventListener('visibilitychange', sync);
  reduced.addEventListener('change', sync);
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  if (photo) observer.observe(photo.closest(".intro"));
  resize();
  sync();
})();
