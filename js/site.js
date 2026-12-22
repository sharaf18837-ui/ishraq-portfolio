// Shared page bootstrap for every public page.
(function () {
  const { $, initTheme, initMenu, initReveal, initToTop } = window.UI;
  const { client, configured, esc } = window.DB;

  // Never leave visitors behind an infinite loading screen on slow mobile networks.
  const startupFailsafe = window.setTimeout(() => {
    document.querySelector("#loader")?.classList.add("done");
    document.querySelector(".isn-splash")?.remove();
    const name = document.querySelector("#hName");
    if (name && !name.textContent.trim()) {
      name.textContent = "Portfolio temporarily unavailable";
      const intro = document.querySelector("#hIntro");
      if (intro) intro.textContent = "The page is taking longer than expected to load. Please refresh or try again shortly.";
    }
  }, 12000);
  window.addEventListener("error", () => {
    document.querySelector("#loader")?.classList.add("done");
    document.querySelector(".isn-splash")?.remove();
  });
  window.addEventListener("unhandledrejection", () => {
    document.querySelector("#loader")?.classList.add("done");
    document.querySelector(".isn-splash")?.remove();
  });
  const brandStyles = document.createElement("link");
  brandStyles.rel = "stylesheet";
  brandStyles.href = "/css/brand.css?v=20261222-approved-logo";
  document.head.appendChild(brandStyles);

  const PAGES = [
    ["/", "Home", "home", null],
    ["/achievements", "Achievements", "wall", "certificates"],
    ["/experience", "Experience", "experience", "experience"],
    ["/about", "About", "about", "about"],
    ["/contact", "Contact", "contact", "contact"]
  ];

  function fullPage(title, text) {
    document.body.innerHTML = `<main class="maintenance"><div><p class="eyebrow">Ishraq Sharaf Nafi</p>
      <h1 class="h-display h-lg">${esc(title)}</h1><p class="lead" style="margin:16px auto 0">${esc(text)}</p></div></main>`;
  }

  function buildChrome(s, pageKey) {
    const sec = s.sections || {};
    const name = s.name || "Ishraq Sharaf Nafi";
    const off = (sk) => (sk === "about" ? sec.about === false && sec.education === false : sec[sk] === false);
    const links = PAGES.filter(([, , , sk]) => !sk || !off(sk))
      .map(([href, label, key]) => `<li><a href="${href}"${key === pageKey ? ' class="active" aria-current="page"' : ""}>${label}</a></li>`).join("");
    $("#siteHeader").innerHTML = `<header class="nav"><div class="container">
      <a href="/" class="brand brand-logo" aria-label="Ishraq Sharaf Nafi home"><img src="/assets/isn-logo-transparent.webp?v=20261222-transparent2" alt="Ishraq Sharaf Nafi"><svg class="brand-wave" viewBox="0 0 640 640" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><path d="M238 168 C258 190 290 202 327 216 C377 235 423 263 465 292 C486 307 502 320 519 326"><animate attributeName="d" dur="3.8s" repeatCount="indefinite" values="M238 168 C258 190 290 202 327 216 C377 235 423 263 465 292 C486 307 502 320 519 326;M238 168 C258 184 290 210 327 222 C377 242 423 255 465 284 C486 300 502 316 519 326;M238 168 C258 190 290 202 327 216 C377 235 423 263 465 292 C486 307 502 320 519 326" keyTimes="0;0.5;1" calcMode="spline" keySplines=".42 0 .58 1;.42 0 .58 1"/></path></svg></a>
      <ul class="nav-links" id="navLinks">${links}</ul>
      <div class="nav-actions">
        <button class="icon-btn" id="themeToggle" type="button" aria-label="Switch light or dark theme">◐</button>
        <button class="icon-btn menu-btn" id="menuBtn" type="button" aria-label="Menu" aria-expanded="false" aria-controls="navLinks"><span class="bars"><i></i><i></i><i></i></span></button>
      </div></div></header>`;
    $("#siteFooter").innerHTML = `<footer class="footer"><div class="container"><a class="footer-brand brand-logo" href="/" aria-label="Back to home"><img src="/assets/isn-logo-transparent.webp?v=20261222-transparent2" alt="Ishraq Sharaf Nafi"><svg class="brand-wave" viewBox="0 0 640 640" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><path d="M238 168 C258 190 290 202 327 216 C377 235 423 263 465 292 C486 307 502 320 519 326"><animate attributeName="d" dur="3.8s" repeatCount="indefinite" values="M238 168 C258 190 290 202 327 216 C377 235 423 263 465 292 C486 307 502 320 519 326;M238 168 C258 184 290 210 327 222 C377 242 423 255 465 284 C486 300 502 316 519 326;M238 168 C258 190 290 202 327 216 C377 235 423 263 465 292 C486 307 502 320 519 326" keyTimes="0;0.5;1" calcMode="spline" keySplines=".42 0 .58 1;.42 0 .58 1"/></path></svg></a><span>© ${new Date().getFullYear()} ${esc(name)}</span><a href="/admin">Admin</a></div></footer>`;
    initTheme(); initMenu();
  }

  function brandedOpening() {
    // Show the branded opening on every fresh page load; do not suppress it after the first visit.
    const splash = document.createElement("div");
    splash.className = "isn-splash";
    splash.setAttribute("role", "presentation");
    splash.innerHTML = `<div class="isn-splash-art" aria-hidden="true">
      <img class="isn-master-logo" src="/assets/isn-logo-final.webp?v=20261222-approved-logo" alt="" />
      <svg class="isn-wave" viewBox="0 0 640 640" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><path d="M238 168 C258 190 290 202 327 216 C377 235 423 263 465 292 C486 307 502 320 519 326"><animate attributeName="d" dur="3.8s" repeatCount="indefinite" values="M238 168 C258 190 290 202 327 216 C377 235 423 263 465 292 C486 307 502 320 519 326;M238 168 C258 184 290 210 327 222 C377 242 423 255 465 284 C486 300 502 316 519 326;M238 168 C258 190 290 202 327 216 C377 235 423 263 465 292 C486 307 502 320 519 326" keyTimes="0;0.5;1" calcMode="spline" keySplines=".42 0 .58 1;.42 0 .58 1"/></path></svg>
    </div>`;
    document.body.appendChild(splash);
    window.setTimeout(() => {
      splash.classList.add("isn-splash-out");
      window.setTimeout(() => splash.remove(), 950);
    }, 4600);
  }

  async function trackVisit(pageKey) {
    if (!client) return;
    let visitor = "";
    try { visitor = localStorage.getItem("isn-visitor-id") || ""; } catch (_) {}
    if (!visitor) {
      visitor = window.crypto?.randomUUID?.() || "v-" + Date.now().toString(36) + Math.random().toString(36).slice(2);
      try { localStorage.setItem("isn-visitor-id", visitor); } catch (_) {}
    }
    const ua = navigator.userAgent || "";
    const device = /iPad|Tablet/i.test(ua) ? "Tablet" : /Mobi|Android/i.test(ua) ? "Mobile" : "Desktop";
    const browser = /Edg\//.test(ua) ? "Edge" : /Firefox\//.test(ua) ? "Firefox" : /Chrome\//.test(ua) ? "Chrome" : /Safari\//.test(ua) ? "Safari" : "Other";
    let referrer = null;
    try { referrer = document.referrer ? new URL(document.referrer).hostname : null; } catch (_) {}
    try {
      const { error } = await client.from("visitor_events").insert({ visitor_id: visitor, page: pageKey, device, browser, referrer });
      if (error) console.debug("Visitor analytics insert failed:", error.message);
    } catch (_) { console.debug("Visitor analytics unavailable."); }
  }

  async function boot(pageKey, sectionKey) {
    initTheme(); initToTop();
    if (!configured || !client) { fullPage("Connection unavailable", "The website could not connect to its data service. Please refresh in a moment."); ready(); return null; }
    let result;
    try {
      result = await Promise.race([
        client.from("site_settings").select("*").eq("id", 1).maybeSingle(),
        new Promise((_, reject) => window.setTimeout(() => reject(new Error("Site settings request timed out")), 8000))
      ]);
    } catch (err) {
      console.error("Portfolio startup failed:", err);
      fullPage("Connection taking too long", "Please check your internet connection and refresh this page.");
      ready();
      return null;
    }
    const { data: s, error } = result;
    if (error) { console.error(error); fullPage("Something went wrong", "The site could not load. Please refresh in a moment."); ready(); return null; }
    if (!s) { fullPage("Coming soon", "This website is being prepared. Please check back soon."); ready(); return null; }
    buildChrome(s, pageKey);
    if (s.published) void trackVisit(pageKey);
    if (pageKey === "home") brandedOpening();
    document.title = `${pageKey === "home" ? "" : (PAGES.find((p) => p[2] === pageKey)?.[1] + " | ")}${s.name || "Portfolio"}`;
    if (!s.published) $("#previewBanner").hidden = false;
    if (sectionKey && (s.sections || {})[sectionKey] === false) {
      $("main").innerHTML = '<section class="section"><div class="container"><p class="empty">This page is not available right now.</p></div></section>';
      $("#loader")?.classList.add("done");
      return null;
    }
    return s;
  }

  function ready() { window.clearTimeout(startupFailsafe); initReveal(); $("#loader")?.classList.add("done"); }
  window.Site = { boot, ready };
})();