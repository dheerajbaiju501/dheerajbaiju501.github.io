(() => {
  const canvas = document.querySelector('.research-network');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let nodes, width, height, selected;
  let frame, start;
  canvas.hidden = false;

  // Keep the same branching pattern across redraws and resizes.
  function buildNetwork() {
    let seed = 501;
    function random() {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      return seed / 4294967296;
    }

    const columns = Math.round(width / 46) + 3;
    const root = { x: 10, y: height * 0.56, parents: [], landmark: true };
    nodes = [root];
    let previous = [root];
    for (let i = 1; i <= columns; i++) {
      const t = i / columns;
      const spread = Math.pow(t, 0.72);
      const count = Math.ceil(2 + height / 7 * spread);
      const layer = [];
      for (let j = 0; j < count; j++) {
        const u = (j + random()) / count - 0.5;
        const x = 10 + (width - 20) * (i - random() * 0.72) / columns;
        const y = height * (0.5 + 0.06 * Math.cos(4 * t) + u * spread * 0.88);
        // Most connections follow nearby strands, with occasional crossovers.
        function parent() {
          const offset = (random() - 0.5) * (random() < 0.15 ? 0.9 : 0.26);
          const k = Math.floor((u + 0.5 + offset) * previous.length);
          return previous[Math.max(0, Math.min(previous.length - 1, k))];
        }
        const parents = [parent()];
        if (random() < 0.22) {
          const other = parent();
          if (other !== parents[0]) parents.push(other);
        }
        layer.push({ x, y, parents, landmark: random() < 0.055, pink: random() < 0.23 });
      }
      nodes.push(...layer);
      previous = layer;
    }
  }

  function draw(limit = width) {
    ctx.clearRect(0, 0, width, height);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, limit, height);
    ctx.clip();

    const path = new Set();
    function trace(node) {
      if (path.has(node)) return;
      path.add(node);
      node.parents.forEach(trace);
    }
    if (selected) trace(selected);

    for (const node of nodes) {
      if (node.x > limit + 100) continue;
      ctx.strokeStyle = path.has(node) ? '#e4deff' : selected ? '#a29bff0d' : '#a29bff32';
      ctx.lineWidth = path.has(node) ? 1.1 : 0.75;
      for (const parent of node.parents) {
        const mid = (parent.x + node.x) / 2;
        ctx.beginPath();
        ctx.moveTo(parent.x, parent.y);
        ctx.bezierCurveTo(mid, parent.y, mid, node.y, node.x, node.y);
        ctx.stroke();
      }
    }

    for (const node of nodes) {
      const active = path.has(node);
      const ring = node.landmark || node === selected;
      ctx.globalAlpha = selected && !active ? 0.14 : 1;
      ctx.fillStyle = active || ring ? '#fff2dd' : node.pink ? '#c27ba0' : '#918be5';
      ctx.beginPath();
      ctx.arc(node.x, node.y, ring ? 2.9 : 1.7, 0, Math.PI * 2);
      ctx.fill();
      if (ring) {
        ctx.beginPath();
        ctx.arc(node.x, node.y, 7, 0, Math.PI * 2);
        ctx.fillStyle = '#fff2dd16';
        ctx.fill();
        ctx.strokeStyle = '#fff2dd80';
        ctx.lineWidth = 0.8;
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function resize() {
    cancelAnimationFrame(frame);
    const scale = Math.min(devicePixelRatio, 2);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    selected = null;
    buildNetwork();
    draw();
  }

  function reveal(time) {
    start ??= time;
    const progress = Math.min(1, (time - start) / 1900);
    draw(width * (1 - (1 - progress) ** 2));
    if (progress < 1) frame = requestAnimationFrame(reveal);
  }

  function select(node) {
    if (selected === node) return;
    cancelAnimationFrame(frame);
    selected = node;
    draw();
  }

  function explore(event) {
    const rect = canvas.getBoundingClientRect();
    let nearest = null;
    let distance = 40 ** 2;
    for (const node of nodes) {
      const d = (node.x - event.clientX + rect.left) ** 2 +
                (node.y - event.clientY + rect.top) ** 2;
      if (d < distance) {
        distance = d;
        nearest = node;
      }
    }
    select(nearest);
  }

  canvas.addEventListener('pointerdown', explore);
  canvas.addEventListener('pointermove', explore);
  canvas.addEventListener('pointerleave', event => {
    if (event.pointerType !== 'touch') select(null);
  });
  document.addEventListener('pointerdown', event => {
    if (event.target !== canvas) select(null);
  });
  window.addEventListener('resize', resize);
  motion.addEventListener('change', resize);
  resize();
  if (!motion.matches) frame = requestAnimationFrame(reveal);
})();
