// Experience page: entries grouped by category, filterable. Refreshes itself like the Achievement Wall.
(async function () {
  const { $ } = window.UI;
  const { client, esc, fileUrl } = window.DB;
  const s = await Site.boot("experience", "experience");
  if (!s) return;

  const ORDER = ["Leadership", "Campus Ambassador", "Volunteering", "Organizational Involvement", "Projects", "Professional Experience", "Activities & Recognitions"];
  let items = [], cat = "", signature = "";

  async function load(first) {
    try {
      if (!client) throw new Error("Database connection is unavailable");
      const { data, error } = await Promise.race([
        client.from("experiences").select("*").order("sort_order").order("created_at", { ascending: false }),
        new Promise((_, reject) => window.setTimeout(() => reject(new Error("Experience request timed out")), 9000))
      ]);
      if (error) throw error;
      const sig = JSON.stringify(data || []);
      if (sig === signature) return;
      signature = sig;
      items = data || [];
      draw();
    } catch (err) {
      console.warn("Experience data unavailable:", err);
      if (first) {
        $("#expList").innerHTML = '<p class="empty">Experience details are temporarily unavailable. Please check your connection and retry.</p>';
        const retry = document.createElement("button");
        retry.type = "button";
        retry.className = "btn btn-sm";
        retry.textContent = "Retry";
        retry.addEventListener("click", () => load(true));
        $("#expList").append(" ", retry);
      }
    }
  }

  function organizationKey(value) {
    return String(value || "").trim().toLocaleLowerCase().replace(/\s+/g, " ");
  }

  function organizationLogos() {
    // Only use logos verified from an organisation's own site or its official Wikimedia Commons file.
    const logos = new Map([
      ["ingenious community", "https://ingeniouscommunity.net/logo-gold-sm.webp"],
      ["wikimedia bangladesh", "https://upload.wikimedia.org/wikipedia/commons/thumb/7/7c/Wikimedia_Bangladesh_logo_-_vertical.svg/1280px-Wikimedia_Bangladesh_logo_-_vertical.svg.png"]
    ]);
    // Admin-uploaded files take priority and are reused for every matching organisation entry.
    items.forEach((item) => {
      const key = organizationKey(item.organization);
      if (key && item.image_path) logos.set(key, fileUrl("site", item.image_path));
    });
    return logos;
  }

  function card(x, logos) {
    const key = organizationKey(x.organization);
    const logoUrl = (key && logos.get(key)) || (x.image_path ? fileUrl("site", x.image_path) : "");
    const logo = logoUrl
      ? `<div class="exp-logo-slot"><img loading="lazy" decoding="async" src="${esc(logoUrl)}" alt="${esc(x.organization || x.title)} logo"></div>`
      : `<div class="exp-logo-slot exp-logo-empty" role="img" aria-label="Organisation logo placeholder"><span>LOGO</span></div>`;
    const sub = [x.organization, x.role].filter(Boolean).map(esc).join(" · ");
    return `<article class="card exp-card">${logo}<div class="exp-copy">
      <h4>${esc(x.title)}${x.featured ? ' <span class="star" title="Featured">★</span>' : ""}</h4>
      ${sub ? `<div class="sub">${sub}</div>` : ""}
      ${x.description ? `<p class="prose">${esc(x.description)}</p>` : ""}</div></article>`;
  }

  function renderTimeline() {
    const sorted = [...items].sort((a, b) => (Number(a.sort_order) || 0) - (Number(b.sort_order) || 0));
    $("#journeyCount").textContent = sorted.length + (sorted.length === 1 ? " entry" : " entries");
    $("#expTimeline").innerHTML = sorted.map((x) => `<li class="journey-item"><span class="journey-dot" aria-hidden="true"></span><div class="journey-entry"><h3>${esc(x.title)}</h3><p class="journey-meta">${esc(x.organization || x.category)}${x.role ? " · " + esc(x.role) : ""}</p>${x.description ? `<p class="journey-description">${esc(x.description)}</p>` : ""}</div></li>`).join("");
  }

  function draw() {
    renderTimeline();
    const present = ORDER.filter((c) => items.some((x) => x.category === c));
    $("#ecats").innerHTML = [["", "All"], ...present.map((c) => [c, c])].map(([v, l]) => `<button type="button" class="chip${cat === v ? " on" : ""}" data-cat="${esc(v)}" aria-pressed="${cat === v}">${esc(l)}</button>`).join("");
    const groups = present.filter((c) => !cat || c === cat);
    const logos = organizationLogos();
    $("#expList").innerHTML = groups.map((g) => `<h2 class="h-display group-title">${esc(g)}</h2><div class="exp-list">${items.filter((x) => x.category === g).map((x) => card(x, logos)).join("")}</div>`).join("")
      || '<p class="empty">Experience entries will appear here.</p>';
    $("#expList").querySelectorAll(".exp-logo-slot img").forEach((img) => {
      img.addEventListener("error", () => {
        const slot = img.parentElement;
        slot.classList.add("exp-logo-empty");
        slot.setAttribute("aria-label", "Organisation logo placeholder");
        slot.innerHTML = "<span>LOGO</span>";
      }, { once: true });
    });
  }

  $("#ecats").addEventListener("click", (e) => { const b = e.target.closest("[data-cat]"); if (b) { cat = b.dataset.cat; draw(); } });
  $("#expList").innerHTML = '<p class="empty">Loading experience...</p>';
  await load(true);
  Site.ready();
  document.addEventListener("visibilitychange", () => { if (!document.hidden) load(); });
  setInterval(() => { if (!document.hidden) load(); }, 60000);
})();
