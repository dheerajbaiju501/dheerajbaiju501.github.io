(() => {
  const canvas = document.querySelector('.site-waves');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const light = canvas.dataset.theme === 'light';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const { sin, cos, exp, PI } = Math;
  const cyan = light ? '#00799e' : '#67dfff';
  const violet = light ? '#6735c9' : '#c292ff';
  const aligned = light ? '#24337e' : '#f5f6ff';
  let width, height, mask, pointer, frame, last = 0, time = 2;

  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    const scale = Math.min(devicePixelRatio, 2);
    canvas.width = Math.round(width*scale);
    canvas.height = Math.round(height*scale);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);

    // Soften the waves under the reading column on every page.
    const margin = Math.min(0.43, Math.max(0.025, (width-980)/(2*width)));
    mask = ctx.createLinearGradient(0, 0, width, 0);
    mask.addColorStop(0, '#0002');
    mask.addColorStop(Math.max(0.001, margin-0.06), '#0003');
    mask.addColorStop(margin+0.065, '#000b');
    mask.addColorStop(0.935-margin, '#000b');
    mask.addColorStop(Math.min(0.999, 1.06-margin), '#0003');
    mask.addColorStop(1, '#0002');
    draw();
  }

  function dot(x, y, radius, color, opacity) {
    ctx.fillStyle = color;
    ctx.globalAlpha = opacity;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, 2*PI);
    ctx.fill();
  }

  function draw() {
    ctx.clearRect(0, 0, width, height);
    ctx.save();
    ctx.globalCompositeOperation = light ? 'source-over' : 'lighter';
    const scale = Math.min(1, Math.max(0.72, width/1050));
    const offset = scrollY*0.52;
    const step = 328*scale;
    const dx = width < 600 ? 7 : 8;
    const first = Math.floor(offset/step)-1;
    const end = Math.ceil((offset+height)/step);
    for (let band = first; band <= end; band++) {
      const base = (band+0.56)*step-offset;
      const phase = band*2.27;
      for (let col = -dx; col < width+dx*2; col += dx) {
        const z = col/(158*scale)+phase;
        const mid = base+scale*(78*sin(z+time*0.39)+32*cos(0.63*z-time*0.5+phase));
        const fold = 0.66+0.37*cos(z*1.41-time*0.42);
        for (let row = -11; row <= 11; row++) {
          const x = col+3*sin(z+row*0.16+time*0.55);
          const y = mid+scale*(row*8*fold+22*sin(z*1.7+time*0.65+row*0.18));
          if (y < -48 || y > height+48) continue;

          // Paired points move toward a shared position near the pointer.
          const focus = pointer ? exp(-((x-pointer.x)**2+(y-pointer.y)**2)/13500) : 0;
          const split = (1-focus)*(0.5+0.5*cos(z*1.9-time*0.91+row*0.045));
          const shift = split*(30+15*sin(row*0.12+z))*scale;
          const bright = 0.5+0.5*cos(time*0.82-z*1.42+row*0.22);
          if (col%(dx*8) === 0 && row%6 === 0) {
            ctx.strokeStyle = aligned;
            ctx.globalAlpha = 0.13;
            ctx.lineWidth = 0.8;
            ctx.beginPath();
            ctx.moveTo(x-9*split, y-shift);
            ctx.lineTo(x+9*split, y+shift);
            ctx.stroke();
          }
          if (shift < 1.9) {
            dot(x, y, 1.02+focus*0.7, aligned, 0.4+0.35*bright);
          } else {
            const radius = 0.78+0.6*bright;
            const opacity = 0.26+0.43*bright;
            dot(x-9*split, y-shift, radius, cyan, opacity);
            dot(x+9*split, y+shift, radius, violet, opacity);
          }
        }
      }
    }
    ctx.globalCompositeOperation = 'destination-out';
    ctx.globalAlpha = 1;
    ctx.fillStyle = mask;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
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
  resize();
  sync();
})();
