// Shared page bootstrap for every public page.
(function () {
  const { $, toast, initTheme, initMenu, initReveal, initToTop } = window.UI;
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
  brandStyles.href = "/css/brand.css?v=20261223-performance3";
  document.head.appendChild(brandStyles);

  const FALLBACK_SETTINGS = {
    name: "Ishraq Sharaf Nafi",
    tagline: "Personal Portfolio",
    intro: "Achievements, experiences, education and projects.",
    profile_image_url: "/assets/profile.png",
    stats: [{ value: 4, suffix: "", label: "Event Wins" }, { value: 8, suffix: "", label: "Special Recognitions" }, { value: 70, suffix: "+", label: "Certificates" }],
    sections: {}, published: true
  };

  const PAGES = [
    ["/", "Home", "home", null],
    ["/achievements", "Achievements", "wall", "certificates"],
    ["/experience", "Experience", "experience", "experience"],
    ["/about", "About", "about", "about"],
    ["/contact", "Contact", "contact", "contact"]
  ];

  function connectionNotice(message) {
    const main = document.querySelector("main");
    if (!main || document.querySelector(".connection-notice")) return;
    const notice = document.createElement("div");
    notice.className = "connection-notice";
    notice.setAttribute("role", "status");
    notice.innerHTML = `<span>${esc(message)}</span><a href="${esc(location.href)}">Retry</a>`;
    main.prepend(notice);
  }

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
      <a href="/" class="brand brand-logo" aria-label="Ishraq Sharaf Nafi home"><img src="/assets/isn-logo-transparent.webp?v=20261222-transparent2" alt="Ishraq Sharaf Nafi"></a>
      <ul class="nav-links" id="navLinks">${links}</ul>
      <div class="nav-actions">
        <button class="icon-btn" id="shareSite" type="button" aria-label="Share this portfolio" title="Share this portfolio">↗</button>
        <button class="icon-btn" id="themeToggle" type="button" aria-label="Switch light or dark theme">◐</button>
        <button class="icon-btn menu-btn" id="menuBtn" type="button" aria-label="Menu" aria-expanded="false" aria-controls="navLinks"><span class="bars"><i></i><i></i><i></i></span></button>
      </div></div></header>`;
    $("#siteFooter").innerHTML = `<footer class="footer"><div class="container"><a class="footer-brand brand-logo" href="/" aria-label="Back to home"><img src="/assets/isn-logo-transparent.webp?v=20261222-transparent2" alt="Ishraq Sharaf Nafi"></a><span>© ${new Date().getFullYear()} ${esc(name)}</span><a href="/admin">Admin</a></div></footer>`;
    initTheme(); initMenu();
    $("#shareSite")?.addEventListener("click", async () => {
      const payload = { title: document.title || name + " | Portfolio", text: "Explore " + name + "'s portfolio.", url: location.href };
      try {
        if (navigator.share) { await navigator.share(payload); return; }
        if (navigator.clipboard?.writeText) { await navigator.clipboard.writeText(payload.url); toast("Portfolio link copied"); return; }
        const field = document.createElement("textarea");
        field.value = payload.url; field.setAttribute("readonly", ""); field.style.position = "fixed"; field.style.opacity = "0";
        document.body.appendChild(field); field.select();
        const copied = document.execCommand("copy"); field.remove();
        toast(copied ? "Portfolio link copied" : "Copy the page link from your browser.");
      } catch (err) { if (err?.name !== "AbortError") toast("Share unavailable. Copy the page link from your browser."); }
    });
  }

  function brandedOpening() {
    const splash = document.createElement("div");
    splash.className = "isn-splash";
    splash.setAttribute("role", "presentation");
    splash.innerHTML = `<div class="isn-opening-frame">
      <video class="isn-opening-video" muted playsinline preload="auto">
        <source src="/api/logo-video?v=4" type="video/mp4">
      </video>
      <div class="isn-opening-caption"><span>ISHRAQ SHARAF NAFI</span><i>PERSONAL PORTFOLIO</i></div>
    </div>`;
    document.body.appendChild(splash);
    const video = splash.querySelector("video");
    let finished = false;
    const close = () => {
      if (finished) return;
      finished = true;
      splash.classList.add("isn-splash-out");
      window.setTimeout(() => splash.remove(), 850);
    };
    video.addEventListener("playing", () => video.classList.add("ready"), { once: true });
    video.addEventListener("ended", close, { once: true });
    let fallbackShown = false;
    const showFallback = () => {
      if (finished || fallbackShown) return;
      fallbackShown = true;
      video.remove();
      const logo = document.createElement("img");
      logo.className = "isn-opening-fallback";
      logo.src = "/assets/isn-logo-transparent.webp";
      logo.alt = "Ishraq Sharaf Nafi";
      splash.querySelector(".isn-opening-frame").prepend(logo);
      window.setTimeout(close, 2600);
    };
    video.addEventListener("error", showFallback, { once: true });
    // Use the animated logo artwork if video delivery or autoplay fails.
    window.setTimeout(() => { if (!started) showFallback(); }, 4200);
    let started = false;
    const startWhenBuffered = () => {
      if (started || finished) return;
      const ahead = video.buffered.length ? video.buffered.end(video.buffered.length - 1) - video.currentTime : 0;
      if (video.readyState < HTMLMediaElement.HAVE_ENOUGH_DATA && ahead < 1.5) return;
      started = true;
      const play = video.play();
      if (play && typeof play.catch === "function") play.catch(showFallback);
    };
    video.addEventListener("canplay", startWhenBuffered);
    video.addEventListener("progress", startWhenBuffered);
    video.addEventListener("canplaythrough", startWhenBuffered, { once: true });
    window.setTimeout(() => {
      if (!started && video.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA) {
        started = true;
        const play = video.play();
        if (play && typeof play.catch === "function") play.catch(showFallback);
      }
    }, 4500);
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
    // Show the real opening immediately, without waiting for remote settings.
    if (pageKey === "home") brandedOpening();
    // Render the portfolio identity and navigation immediately, before the
    // remote settings request. This prevents a blank header on slower networks.
    buildChrome({ name: "Ishraq Sharaf Nafi", sections: {} }, pageKey);
    if (!configured || !client) {
      connectionNotice("Live content is temporarily unavailable. Showing the saved public page instead.");
      ready();
      return ["home", "about", "contact"].includes(pageKey) ? FALLBACK_SETTINGS : null;
    }
    let result;
    try {
      result = await Promise.race([
        client.from("site_settings").select("*").eq("id", 1).maybeSingle(),
        new Promise((_, reject) => window.setTimeout(() => reject(new Error("Site settings request timed out")), 12000))
      ]);
    } catch (err) {
      console.error("Portfolio startup failed:", err);
      connectionNotice("Live content is taking longer than expected. You can still browse this page and retry.");
      ready();
      return null;
    }
    const { data: s, error } = result;
    if (error) { console.error(error); connectionNotice("Live content is temporarily unavailable. Please retry in a moment."); ready(); return null; }
    if (!s) {
      connectionNotice("Live settings could not be found. Showing the public page shell.");
      ready();
      return ["home", "about", "contact"].includes(pageKey) ? FALLBACK_SETTINGS : null;
    }
    buildChrome(s, pageKey);
    if (s.published) void trackVisit(pageKey);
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