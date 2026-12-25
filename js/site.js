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
        <source src="/api/logo-video?v=5" type="video/mp4">
      </video>
      <div class="isn-opening-caption"><span>ISHRAQ SHARAF NAFI</span><i>PERSONAL PORTFOLIO</i></div>
    </div>`;
    document.body.appendChild(splash);
    const video = splash.querySelector("video");
    let finished = false;
    let started = false;
    let retries = 0;
    let objectUrl = null;
    const close = () => {
      if (finished) return;
      finished = true;
      splash.classList.add("isn-splash-out");
      window.setTimeout(() => {
        splash.remove();
        if (objectUrl) URL.revokeObjectURL(objectUrl);
      }, 850);
    };
    video.addEventListener("playing", () => video.classList.add("ready"), { once: true });
    video.addEventListener("ended", close, { once: true });
    video.addEventListener("error", close, { once: true });

    // Download and buffer the complete original video before playback. This
    // prevents mid-animation stalls on slower mobile and desktop connections.
    const playBuffered = async () => {
      try {
        const controller = new AbortController();
        const timeout = window.setTimeout(() => controller.abort(), 20000);
        const response = await fetch("/api/logo-video?v=5", {
          cache: "force-cache",
          signal: controller.signal
        });
        window.clearTimeout(timeout);
        if (!response.ok) throw new Error("Logo video request failed: " + response.status);
        const blob = await response.blob();
        if (finished) return;
        if (!blob.size) throw new Error("Logo video is empty");
        objectUrl = URL.createObjectURL(blob);
        video.src = objectUrl;
        video.load();
        await new Promise((resolve, reject) => {
          if (video.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA) return resolve();
          const onReady = () => { cleanup(); resolve(); };
          const onError = () => { cleanup(); reject(new Error("Logo video could not be decoded")); };
          const cleanup = () => {
            video.removeEventListener("canplaythrough", onReady);
            video.removeEventListener("error", onError);
          };
          video.addEventListener("canplaythrough", onReady, { once: true });
          video.addEventListener("error", onError, { once: true });
          window.setTimeout(() => { cleanup(); reject(new Error("Logo video decode timed out")); }, 10000);
        });
        if (finished) return;
        started = true;
        await video.play();
      } catch (error) {
        console.warn("Buffered logo playback unavailable:", error);
        if (finished || started) return;
        // Fallback to the browser's native streaming player if blob buffering
        // is blocked by a browser or an interrupted connection.
        retries += 1;
        video.src = "/api/logo-video?v=5&stream=" + retries;
        video.load();
        const fallbackTimer = window.setTimeout(() => {
          if (finished) return;
          if (video.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA && !started) {
            started = true;
            video.play().catch(close);
          } else if (!started) close();
        }, 9000);
        video.addEventListener("canplay", () => {
          if (finished || started) return;
          started = true;
          window.clearTimeout(fallbackTimer);
          video.play().catch(close);
        }, { once: true });
        video.addEventListener("error", close, { once: true });
      }
    };

    // Absolute failsafe: close even if playback starts but never emits "ended".
    // The full video is allowed to finish normally; this only prevents an infinite overlay.
    window.setTimeout(close, 30000);
    playBuffered();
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
    // Make navigation and the static page usable before waiting for Supabase.
    ready();
    if (!configured || !client) {
      connectionNotice("Live content is temporarily unavailable. Showing the saved public page instead.");
      ready();
      return FALLBACK_SETTINGS;
    }
    let result;
    try {
      result = await Promise.race([
        client.from("site_settings").select("*").eq("id", 1).maybeSingle(),
        new Promise((_, reject) => window.setTimeout(() => reject(new Error("Site settings request timed out")), 12000))
      ]);
    } catch (err) {
      console.error("Portfolio startup failed:", err);
      connectionNotice("Live content is taking longer than expected. Showing the public page shell; you can retry.");
      ready();
      return FALLBACK_SETTINGS;
    }
    const { data: s, error } = result;
    if (error) { console.error(error); connectionNotice("Live content is temporarily unavailable. Showing the public page shell."); ready(); return FALLBACK_SETTINGS; }
    if (!s) {
      connectionNotice("Live settings could not be found. Showing the public page shell.");
      ready();
      return FALLBACK_SETTINGS;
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