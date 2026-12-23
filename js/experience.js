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

  function card(x) {
    const initials = (x.organization || x.title || "ORG").split(/\\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join("").toUpperCase();
    const logoSrc = x.image_path ? (/^https?:\\/\\//i.test(x.image_path) ? x.image_path : fileUrl("site", x.image_path)) : "";
    const img = logoSrc ? '<img class="logo" loading="lazy" src="' + esc(logoSrc) + '" alt="' + esc(x.organization || x.title) + ' logo">' : '<span class="logo logo-fallback" aria-hidden="true">' + esc(initials) + '</span>';
    const sub = [x.organization, x.role].filter(Boolean).map(esc).join(" · ");
    return `<article class="card exp-card">${img}<div>
      <h4>${esc(x.title)}${x.featured ? ' <span class="star" title="Featured">★</span>' : ""}</h4>
      ${sub ? `<div class="sub">${sub}</div>` : ""}${x.period ? `<div class="period">${esc(x.period)}</div>` : ""}
      ${x.description ? `<p class="prose">${esc(x.description)}</p>` : ""}</div></article>`;
  }

  function draw() {
    const present = ORDER.filter((c) => items.some((x) => x.category === c));
    $("#ecats").innerHTML = [["", "All"], ...present.map((c) => [c, c])].map(([v, l]) => `<button type="button" class="chip${cat === v ? " on" : ""}" data-cat="${esc(v)}" aria-pressed="${cat === v}">${esc(l)}</button>`).join("");
    const groups = present.filter((c) => !cat || c === cat);
    $("#expList").innerHTML = groups.map((g) => `<h2 class="h-display group-title">${esc(g)}</h2><div class="exp-list">${items.filter((x) => x.category === g).map(card).join("")}</div>`).join("")
      || '<p class="empty">Experience entries will appear here.</p>';
  }

  $("#ecats").addEventListener("click", (e) => { const b = e.target.closest("[data-cat]"); if (b) { cat = b.dataset.cat; draw(); } });
  await load(true);
  Site.ready();
  document.addEventListener("visibilitychange", () => { if (!document.hidden) load(); });
  setInterval(() => { if (!document.hidden) load(); }, 60000);
})();
