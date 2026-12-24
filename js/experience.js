// Experience page: entries grouped by category, filterable. Refreshes itself like the Achievement Wall.
(async function () {
  const { $ } = window.UI;
  const { client, esc, fileUrl } = window.DB;
  const s = await Site.boot("experience", "experience");
  if (!s) return;

  const ORDER = ["Leadership", "Campus Ambassador", "Volunteering", "Organizational Involvement", "Projects", "Professional Experience", "Activities & Recognitions"];
  let items = [], cat = "", signature = "";

  async function load(first) {
    const { data, error } = await client.from("experiences").select("*").order("sort_order").order("created_at", { ascending: false });
    if (error) { if (first) $("#expList").innerHTML = '<p class="empty">Could not load this page. Please refresh.</p>'; return; }
    const sig = JSON.stringify(data); if (sig === signature) return;
    signature = sig; items = data; draw();
  }

  function organizationKey(value) {
    return String(value || "").trim().toLocaleLowerCase().replace(/\\s+/g, " ");
  }

  function organizationLogos() {
    const logos = new Map();
    items.forEach((item) => {
      const key = organizationKey(item.organization);
      if (key && item.image_path && !logos.has(key)) {
        logos.set(key, fileUrl("site", item.image_path));
      }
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
      ${sub ? `<div class="sub">${sub}</div>` : ""}${x.period ? `<div class="period">${esc(x.period)}</div>` : ""}
      ${x.description ? `<p class="prose">${esc(x.description)}</p>` : ""}</div></article>`;
  }

  function draw() {
    const present = ORDER.filter((c) => items.some((x) => x.category === c));
    $("#ecats").innerHTML = [["", "All"], ...present.map((c) => [c, c])].map(([v, l]) => `<button type="button" class="chip${cat === v ? " on" : ""}" data-cat="${esc(v)}" aria-pressed="${cat === v}">${esc(l)}</button>`).join("");
    const groups = present.filter((c) => !cat || c === cat);
    const logos = organizationLogos();
    $("#expList").innerHTML = groups.map((g) => `<h2 class="h-display group-title">${esc(g)}</h2><div class="exp-list">${items.filter((x) => x.category === g).map((x) => card(x, logos)).join("")}</div>`).join("")
      || '<p class="empty">Experience entries will appear here.</p>';
  }

  $("#ecats").addEventListener("click", (e) => { const b = e.target.closest("[data-cat]"); if (b) { cat = b.dataset.cat; draw(); } });
  await load(true);
  Site.ready();
  document.addEventListener("visibilitychange", () => { if (!document.hidden) load(); });
  setInterval(() => { if (!document.hidden) load(); }, 60000);
})();
