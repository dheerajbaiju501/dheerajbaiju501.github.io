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

  // Each curve is the spine of a tube. The third coordinate separates
  // overlapping strands at the crossings.
  const curves = [
    t => [sin(t), 0.55 * sin(2*t), 0.48 * cos(t)],
    t => [(sin(t) + 2*sin(2*t))/3, (cos(t) - 2*cos(2*t))/3, -0.42*sin(3*t)],
    t => [0.92*sin(t), -0.64*cos(t), 0.38*cos(3*t)]
  ];
  const palette = ['#77dfff', '#89b9ff', '#9f99ff', '#c395ff', '#efa6dc', '#ffd6be'];

  function build() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    const ratio = Math.min(devicePixelRatio, 2);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.globalCompositeOperation = 'lighter';
    const count = Math.round(Math.max(width, height) * 0.32);
    // Match each particle to the same position along all three curves.
    samples = Array.from({ length: count }, (_, i) => {
      const t = tau * i / count;
      const shapes = curves.map(curve => {
        const [x, y, z] = curve(t);
        const [nx, ny] = curve(t + 0.001);
        const angle = Math.atan2(ny-y, nx-x);
        return { x, y, z, u: -sin(angle), v: cos(angle) };
      });
      return { t, shapes };
    });
    draw();
  }

  function draw() {
    ctx.clearRect(0, 0, width, height);
    // Hold each shape for four seconds, then ease into the next over three.
    const phase = time % (7 * curves.length);
    const from = Math.floor(phase / 7);
    const to = (from + 1) % curves.length;
    const progress = Math.max(0, (phase % 7 - 4) / 3);
    const blend = (1 - cos(PI * progress)) / 2;
    const mix = (a, b) => a + (b - a) * blend;
    const knot = mix(Number(from === 1), Number(to === 1));
    const a = pitch + 0.17*sin(time*0.49);
    const b = yaw + 0.12*sin(time*0.34);
    const ca = cos(a), sa = sin(a), cb = cos(b), sb = sin(b);
    const vertical = height > width * 1.25;
    const sx = (vertical ? height : width) * 0.36;
    const sy = (vertical ? width : height) * (0.48 - 0.11*knot);
    const rows = width < 550 ? 34 : 52;
    const size = Math.min(1.55, Math.max(width, height) / 890 + 0.16);

    for (const { t, shapes } of samples) {
      const start = shapes[from], end = shapes[to];
      const x = mix(start.x, end.x);
      const y = mix(start.y, end.y) + 0.13*knot;
      const z = mix(start.z, end.z);
      const u = mix(start.u, end.u);
      const v = mix(start.v, end.v);
      const wave = sin(3*t - time*0.8);
      const radius = 0.19 - 0.05*knot + 0.045*wave;
      for (let j = 0; j < rows; j++) {
        // Twist a regular lattice around the curve, with sparse outer particles.
        const theta = tau*j/rows + 2*t + time*0.36;
        const dust = j % 5 === 0;
        const noise = sin(137*t + 93*j);
        const r = radius * (dust ? 1.2 + 0.62*noise : 1 + 0.12*cos(3*theta + 4*t));
        const offset = r*cos(theta);
        const px = x + u*offset;
        const py = y + v*offset;
        const pz = z + r*sin(theta);
        const depth = (pz*ca + py*sa)*cb - px*sb;
        const perspective = 1 / (1 - 0.14*depth);
        const dx3 = sx * (px*cb + (pz*ca + py*sa)*sb) * perspective;
        const dy3 = sy * (py*ca - pz*sa) * perspective;
        let X = width/2 + (vertical ? -dy3 : dx3);
        let Y = height/2 + (vertical ? dx3 : dy3);
        let light = 0;
        if (pointer) {
          const dx = X-pointer.x, dy = Y-pointer.y;
          light = Math.max(0, 1 - (dx*dx + dy*dy)/6400);
          X += dx*light*light;
          Y += dy*light*light;
        }
        const color = 2.5 + 1.8*sin(t + 0.55) + 0.65*cos(theta);
        ctx.fillStyle = palette[Math.round(color)];
        const alpha = (dust ? 0.24 : 0.58) + depth*0.31 + light*0.6 + 0.07*noise;
        const edge = Math.min(X, width-X, Y, height-Y);
        ctx.globalAlpha = Math.max(0, Math.min(1, alpha, edge/14));
        const d = size * (1.55 + depth*0.75 + light + 0.36*noise);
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
    pointer = null;
  });
  canvas.addEventListener('pointermove', e => {
    if (drag) {
      yaw += (e.clientX - drag.clientX)*5/width;
      pitch -= (e.clientY - drag.clientY)*4/height;
      drag = e;
    } else {
      pointer = { x: e.offsetX, y: e.offsetY };
    }
    draw();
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
