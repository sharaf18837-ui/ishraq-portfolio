// Small UI helpers: theme, menu, reveal, counters, toast, back-to-top.
(function () {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  let toastTimer;
  function toast(msg) {
    const el = $("#toast"); if (!el) return;
    el.textContent = msg; el.classList.add("show");
    clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove("show"), 2800);
  }

  function initTheme() {
    let saved = null;
    try { saved = localStorage.getItem("theme"); } catch {}
    document.documentElement.dataset.theme = saved || "dark";
    $("#themeToggle")?.addEventListener("click", () => {
      const next = document.documentElement.dataset.theme === "light" ? "dark" : "light";
      document.documentElement.dataset.theme = next;
      try { localStorage.setItem("theme", next); } catch {}
    });
  }

  function initMenu() {
    const btn = $("#menuBtn"), links = $("#navLinks"); if (!btn || !links) return;
    const close = () => { links.classList.remove("open"); btn.setAttribute("aria-expanded", "false"); };
    btn.addEventListener("click", () => btn.setAttribute("aria-expanded", String(links.classList.toggle("open"))));
    links.addEventListener("click", (e) => { if (e.target.closest("a")) close(); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });
  }

  function initReveal(root = document) {
    const items = $$(".reveal:not(.in)", root);
    if (reduced || !("IntersectionObserver" in window)) return items.forEach((i) => i.classList.add("in"));
    const io = new IntersectionObserver((es) => es.forEach((en) => { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } }), { threshold: 0.1 });
    items.forEach((i) => io.observe(i));
  }

  /** Count up when scrolled into view. el.dataset.n = number, el.dataset.s = suffix. */
  function initCounters(root = document) {
    const run = (el) => {
      const n = Number(el.dataset.n) || 0, s = el.dataset.s || "";
      if (reduced) { el.textContent = n + s; return; }
      const t0 = performance.now();
      const tick = (t) => {
        const p = Math.min((t - t0) / 1400, 1);
        el.textContent = Math.round(n * (1 - Math.pow(1 - p, 3))) + s;
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver((es) => es.forEach((en) => { if (en.isIntersecting) { io.unobserve(en.target); run(en.target); } }), { threshold: 0.4 });
    $$("[data-n]", root).forEach((el) => io.observe(el));
  }

  function initToTop() {
    const b = $("#toTop"); if (!b) return;
    addEventListener("scroll", () => b.classList.toggle("show", scrollY > 700), { passive: true });
    b.addEventListener("click", () => scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" }));
  }

  window.UI = { $, $$, toast, initTheme, initMenu, initReveal, initCounters, initToTop, reduced };
})();
