(() => {
  const root = document.documentElement,
    one = (q) => document.querySelector(q),
    all = (q) => [...document.querySelectorAll(q)];
  const modal = one("dialog"),
    box = one(".modal");
  const theme = one(".theme");
  function updateTheme() {
    const dark = root.dataset.theme === "dark";
    const label = dark ? "Switch to light mode" : "Switch to dark mode";
    theme.setAttribute("aria-label", label);
    theme.title = label;
    one('meta[name="theme-color"]').content = getComputedStyle(root).getPropertyValue("--bg").trim();
  }
  theme.onclick = () => {
    root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
    updateTheme();
    try {
      localStorage.setItem("theme", root.dataset.theme);
    } catch {
      // The toggle still works when storage is disabled.
    }
  };
  updateTheme();

  const sections = all("main > section");
  const links = all('.bar nav a[href^="#"]');
  function highlightSection() {
    const current = sections.filter(section => section.getBoundingClientRect().top <= 110).pop();
    for (const link of links) {
      if (link.hash === "#" + current?.id) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    }
  }
  window.addEventListener("scroll", highlightSection, { passive: true });
  window.addEventListener("resize", highlightSection);
  highlightSection();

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
      img.src = img.dataset.full;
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
})();
