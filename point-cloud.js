(() => {
  const cloud = document.querySelector('.cloud');
  const canvas = cloud.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const { sin, cos, PI } = Math;
  const tau = 2 * PI;
  let width, height, samples;
  let pitch = 0, yaw = 0, time = 0, last = 0, frame;
  let drag, pointer, visible = false;
  cloud.hidden = false;

  const palette = ['#72dfff', '#80c7ff', '#969eff', '#b098ff', '#d9aeff', '#ffb6cf', '#ffdfb8'];

  function build() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    const ratio = Math.min(devicePixelRatio, 2);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.globalCompositeOperation = 'lighter';
    const count = Math.round(Math.max(width, height) * 0.47);
    const rows = width < 550 ? 34 : 56;

    // A broad ribbon winds twice around the center and passes over itself
    // three times. Cache the lattice, then bend it as a single surface.
    samples = Array.from({ length: count }, (_, i) => {
      const t = tau * i / count;
      const points = Array.from({ length: rows }, (_, j) => {
        const across = 2*j/(rows-1) - 1;
        const noise = sin(137*t + 93*j);
        const dust = j % 9 === 4;
        const w = across*0.205 + (dust ? 0.095*noise : 0);
        const arch = 0.06*(1-across*across);
        const color = Math.round(3 + 2.3*sin(2*t + 0.8) + 0.65*across);
        return { w, arch, color: palette[color], noise, dust, rim: j === 0 || j === rows-1 };
      });
      return { t, points };
    });
    draw();
  }

  function draw() {
    ctx.clearRect(0, 0, width, height);
    const tilt = pitch + 0.24*sin(time*0.54);
    const turn = yaw + 0.31*sin(time*0.39);
    const ca = cos(tilt), sa = sin(tilt), cb = cos(turn), sb = sin(turn);
    const vertical = height > width * 1.25;
    const sx = (vertical ? height : width) * 0.355;
    const sy = (vertical ? width : height) * 0.355;
    const size = Math.min(1.5, Math.max(width, height) / 930 + 0.18);

    for (const { t, points } of samples) {
      const glow = (0.5 + 0.5*cos(2*t - time*0.85)) ** 9;
      // A wave travels along the spine while the ribbon edges roll around it.
      const wave = 4*t - time*1.28;
      const angle = 2*t - 0.38 + 0.16*sin(time*0.48) + 0.04*sin(wave);
      const twist = 3*t + 0.45 + 0.88*sin(2*t - time*0.91);
      const radius = 0.71 + 0.30*cos(3*t) + 0.065*cos(wave);
      const elevation = 0.46*sin(3*t) + 0.105*sin(wave);
      const ux = cos(angle), uy = sin(angle);
      const radial = cos(twist), axial = sin(twist);
      for (const { w, arch, color, noise, dust, rim } of points) {
        const r = radius + w*radial;
        const px = r*ux - 0.05;
        const py = r*uy - 0.10;
        const pz = elevation + w*axial + arch;
        const depth = (pz*ca + py*sa)*cb - px*sb;
        const perspective = 1 / (1 - 0.14*depth);
        const dx3 = sx * (px*cb + (pz*ca + py*sa)*sb) * perspective;
        const dy3 = sy * (py*ca - pz*sa) * perspective;
        let X = width/2 + (vertical ? -dy3 : dx3);
        let Y = height/2 + (vertical ? dx3 : dy3);
        let light = 0;
        if (pointer) {
          const dx = X-pointer.x, dy = Y-pointer.y;
          const distance = Math.hypot(dx, dy);
          light = Math.max(0, 1 - distance/155);
          const ripple = light*light*(0.85 + 0.45*cos(distance*0.09 - time*4));
          X += dx*ripple;
          Y += dy*ripple;
        }
        ctx.fillStyle = rim ? '#ffefe5' : color;
        const alpha = (dust ? 0.16 : 0.50) + depth*0.42 + light*0.65 + glow*0.32 + 0.08*noise;
        const edge = Math.min(X, width-X, Y, height-Y);
        ctx.globalAlpha = Math.max(0, Math.min(1, alpha, edge/14));
        const d = size * (1.34 + depth*0.65 + light + 0.25*noise + (rim ? 0.45 : 0));
        ctx.fillRect(X, Y, d, d);
      }
    }
  }

  function tick(now) {
    if (now - last >= 1000/32) {
      time += Math.min(60, now-last)/1000;
      last = now;
      draw();
    }
    frame = requestAnimationFrame(tick);
  }

  function sync() {
    cancelAnimationFrame(frame);
    if (!reduced.matches && visible && !document.hidden) frame = requestAnimationFrame(tick);
  }

  reduced.addEventListener('change', sync);
  document.addEventListener('visibilitychange', sync);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(canvas);

  canvas.addEventListener('pointerdown', e => {
    canvas.setPointerCapture(e.pointerId);
    drag = e;
    pointer = { x: e.offsetX, y: e.offsetY };
    draw();
  });
  canvas.addEventListener('pointermove', e => {
    if (drag) {
      yaw += (e.clientX - drag.clientX)*5/width;
      pitch -= (e.clientY - drag.clientY)*4/height;
      drag = e;
    }
    pointer = { x: e.offsetX, y: e.offsetY };
    if (reduced.matches) draw();
  });
  canvas.addEventListener('lostpointercapture', () => { drag = null; });
  canvas.addEventListener('pointerleave', () => { pointer = null; draw(); });
  canvas.addEventListener('keydown', e => {
    if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) return;
    e.preventDefault();
    yaw += (e.key === 'ArrowRight')*0.15 - (e.key === 'ArrowLeft')*0.15;
    pitch += (e.key === 'ArrowUp')*0.15 - (e.key === 'ArrowDown')*0.15;
    draw();
  });
  new ResizeObserver(build).observe(canvas);
  build();
})();
