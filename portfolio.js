(() => {
  const root = document.documentElement,
    one = (q) => document.querySelector(q),
    all = (q) => [...document.querySelectorAll(q)];
  const modal = one("dialog"),
    box = one(".modal");
  function theme(value) {
    root.dataset.theme = value;
    one(".theme").innerHTML =
      '<svg width="17" height="17" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.7" stroke-linecap="round">' +
      (value === "dark"
        ? '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1"/>'
        : '<path d="M20 15A9 9 0 0 1 9 3a9 9 0 1 0 11 12Z"/>') +
      "</svg>";
    window.dispatchEvent(new Event("palette"));
  }
  one(".theme").onclick = () =>
    theme(root.dataset.theme === "dark" ? "light" : "dark");
  theme(root.dataset.theme);
  all("article").forEach((article) => {
    const expand = article.querySelector(".expand"),
      text = article.querySelector(".abstract");
    expand.onclick = () => {
      text.hidden = !text.hidden;
      expand.setAttribute("aria-expanded", String(!text.hidden));
      expand.textContent = text.hidden ? "Abstract +" : "Abstract −";
    };
    article.querySelector(".figure").onclick = () => {
      const img = article.querySelector("img").cloneNode();
      img.loading = "eager";
      box.replaceChildren(img);
      modal.setAttribute("aria-label", img.alt);
      modal.showModal();
    };
    const cite = article.querySelector(".cite");
    if (!cite) return;
    cite.onclick = () => {
      const pre = document.createElement("pre"),
        copy = document.createElement("button");
      pre.textContent = article.querySelector("template").content.textContent;
      copy.textContent = "Copy BibTeX";
      copy.onclick = async () => {
        try {
          await navigator.clipboard.writeText(pre.textContent);
          copy.textContent = "Copied";
        } catch {
          const range = document.createRange();
          range.selectNodeContents(pre);
          getSelection().removeAllRanges();
          getSelection().addRange(range);
          copy.textContent = "Selected · use ⌘C or Ctrl+C";
        }
      };
      box.replaceChildren(pre, copy);
      modal.setAttribute("aria-label", "BibTeX citation");
      modal.showModal();
    };
  });
  one(".close").onclick = () => modal.close();
  modal.onclick = (e) => {
    if (e.target === modal) modal.close();
  };
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  function art(el, t) {
    const c = el.getContext("2d"),
      n = el.dataset.art;
    const W = 420,
      H = 180;
    if (el.width !== 840) {
      el.width = 840;
      el.height = 360;
    }
    c.setTransform(2, 0, 0, 2, 0, 0);
    const { sin, cos, PI } = Math;
    let seed = 901;
    const rand = () =>
      (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    const sky = c.createLinearGradient(0, 0, W, H);
    sky.addColorStop(
      0,
      { saga: "#1b1640", dyneval: "#24203c", realpc: "#102d39" }[n],
    );
    sky.addColorStop(
      1,
      { saga: "#302057", dyneval: "#924463", realpc: "#112031" }[n],
    );
    c.fillStyle = sky;
    c.fillRect(0, 0, W, H);
    function dot(x, y, r, col) {
      c.fillStyle = col;
      c.beginPath();
      c.arc(x, y, r, 0, PI * 2);
      c.fill();
    }
    function line(x, y, u, v, col, l = 0.7) {
      c.lineWidth = l;
      c.strokeStyle = col;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(u, v);
      c.stroke();
    }
    if (n === "saga") {
      for (let i = 0; i < 5; i++) {
        const a = (2 * PI * i) / 5 + t * 0.12;
        const x = 210 + 111 * cos(a),
          y = 92 + 48 * sin(a);
        for (let j = 0; j < 240; j++) {
          const theta = j * 2.4 + t * 0.15,
            r = Math.sqrt(-Math.log(rand())) * 29;
          const u = x + r * cos(theta),
            v = y + 0.6 * r * sin(theta);
          if (j < 16) line(u, v, 210, 91, "#c4adff29");
          dot(
            u,
            v,
            0.45 + rand() * 1.15,
            ["#ffaacb", "#a8acff", "#81e5fb", "#d5a0ff", "#f1d1ff"][i],
          );
        }
        dot(x, y, 3, "white");
      }
      dot(210, 91, 4, "white");
    } else if (n === "dyneval") {
      dot(257, 75, 44, "#ffceac");
      const cut = 211 + 86 * sin(t * 0.72);
      for (let j = 0; j < 4; j++) {
        const height = (x) =>
          100 +
          j * 23 +
          16 * cos(x * 0.021 + j * 3) +
          9 * sin(x * 0.053 + j) +
          3 * cos(x * 0.13 + j);
        c.fillStyle = ["#aa637a", "#724065", "#432c53", "#241d3b"][j];
        c.beginPath();
        c.moveTo(0, H);
        for (let x = 0; x <= W; x++) c.lineTo(x, height(x));
        c.lineTo(W, H);
        c.fill();
        for (let x = 0; x < cut; x += 6)
          for (let y = height(x); y < H; y += 6) dot(x, y, 1, "#ffe2e677");
      }
      line(cut, 0, cut, H, "#fff4dfcc", 1.4);
      dot(cut, 88, 5, "#fff2de");
    } else {
      const a = t * 0.16 + 0.65;
      for (let j = 0; j < 4600; j++) {
        const q = rand() * PI * 2,
          v = rand() * PI * 2;
        const r = 72 + 26 * cos(v);
        const x = r * cos(q),
          y = r * sin(q),
          z = 24 * sin(v) + 26 * sin(q * 3 + a);
        const px = 210 + 1.36 * (x * cos(a) - y * sin(a)),
          py = 90 + 0.38 * (x * sin(a) + y * cos(a)) + z;
        const sample = rand();
        if (px < 188 + 28 * sin(t * 0.7) && sample > 0.34) continue;
        dot(px, py, 0.45 + rand() * 0.68, px < 188 ? "#929eff" : "#80ebe3");
      }
    }
  }
  const illustrations = all(".feature canvas");
  let last = 0,
    frame;
  function animate(now) {
    if (now - last > 50) {
      for (const canvas of illustrations) art(canvas, now / 1000);
      last = now;
    }
    frame = requestAnimationFrame(animate);
  }
  let visible = false;
  function sync() {
    cancelAnimationFrame(frame);
    if (visible && !reduced.matches && !document.hidden)
      frame = requestAnimationFrame(animate);
  }
  illustrations.forEach((el) => art(el, 1));
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(one(".features"));
  document.addEventListener("visibilitychange", sync);
  reduced.addEventListener("change", sync);
})();
