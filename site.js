// Shared page bootstrap for every public page:
// builds the header/footer, loads site settings, handles "not published" / errors,
// hides pages the owner switched off, and returns the settings to the page script.
(function () {
  const { $, initTheme, initMenu, initReveal, initToTop } = window.UI;
  const { client, configured, esc } = window.DB;

  // [path, label, page key, section key that can switch it off]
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
      <a href="/" class="brand">${esc(name.split(" ")[0])}<span>.</span></a>
      <ul class="nav-links" id="navLinks">${links}</ul>
      <div class="nav-actions">
        <button class="icon-btn" id="themeToggle" type="button" aria-label="Switch light or dark theme">◐</button>
        <button class="icon-btn menu-btn" id="menuBtn" type="button" aria-label="Menu" aria-expanded="false" aria-controls="navLinks"><span class="bars"><i></i><i></i><i></i></span></button>
      </div></div></header>`;
    $("#siteFooter").innerHTML = `<footer class="footer"><div class="container"><span>© ${new Date().getFullYear()} ${esc(name)}</span><a href="/admin">Admin</a></div></footer>`;
    initTheme(); initMenu();
  }

  /** @returns settings object, or null when the page should not render. */
  async function boot(pageKey, sectionKey) {
    initTheme(); initToTop();
    if (!configured) { fullPage("Setup needed", "Open config.js and paste your Supabase URL and anon key. See README.md."); return null; }

    const { data: s, error } = await client.from("site_settings").select("*").eq("id", 1).maybeSingle();
    if (error) { console.error(error); fullPage("Something went wrong", "The site could not load. Please refresh in a moment."); return null; }
    if (!s) { fullPage("Coming soon", "This website is being prepared. Please check back soon."); return null; }

    buildChrome(s, pageKey);
    document.title = `${pageKey === "home" ? "" : (PAGES.find((p) => p[2] === pageKey)?.[1] + " | ")}${s.name || "Portfolio"}`;
    if (!s.published) $("#previewBanner").hidden = false;

    if (sectionKey && (s.sections || {})[sectionKey] === false) {
      $("main").innerHTML = '<section class="section"><div class="container"><p class="empty">This page is not available right now.</p></div></section>';
      $("#loader")?.classList.add("done");
      return null;
    }
    return s;
  }

  function ready() { initReveal(); $("#loader")?.classList.add("done"); }

  window.Site = { boot, ready };
})();
