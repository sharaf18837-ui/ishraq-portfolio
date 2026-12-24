// Resilient public-page loader: never let a third-party SDK keep the site blank.
(function () {
  // Reveal the static HTML shell even if a mobile browser stalls during script startup.
  window.setTimeout(() => document.querySelector('#loader')?.classList.add('done'), 9000);
  const page = document.currentScript?.dataset.page || "home";
  const pages = {
    home: ["/js/home.js?v=20261224-universal1", "/js/home-interactions.js?v=20261223-scroll1"],
    achievements: ["/js/wall.js?v=20261224-universal1"],
    experience: ["/js/experience.js?v=20261224-universal1"],
    about: ["/js/about.js"],
    contact: ["/js/contact.js"],
    vault: ["/js/treasure-vault.js?v=20261224-universal1"]
  };
  function load(src, timeout) {
    return new Promise(resolve => {
      const s = document.createElement("script");
      let done = false;
      const finish = () => { if (done) return; done = true; clearTimeout(timer); resolve(); };
      const timer = setTimeout(finish, timeout || 7000);
      s.src = src; s.async = false; s.onload = finish; s.onerror = finish;
      document.body.appendChild(s);
    });
  }
  (async () => {
    await load("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js", 2200);
    if (!window.supabase) await load("https://unpkg.com/@supabase/supabase-js@2.45.4/dist/umd/supabase.js", 2200);
    await load("/config.js");
    await load("/js/supabase.js");
    await load("/js/ui.js");
    await load("/js/site.js?v=20261224-universal1");
    for (const src of (pages[page] || [])) await load(src);
    await load("/js/pwa.js?v=20261224-cache-reset");
  })().catch(error => {
    console.error("Portfolio loader:", error);
    document.querySelector("#loader")?.classList.add("done");
    document.querySelector(".isn-splash")?.remove();
  });
})();
