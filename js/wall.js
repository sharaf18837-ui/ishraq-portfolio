// Achievement Wall: all certificates (images + PDFs) and awards, with search, filters and viewer.
// It re-checks the database when the tab becomes visible and every minute, so new uploads appear by themselves.
(async function () {
  const { $ } = window.UI;
  const { client, esc, fileUrl } = window.DB;
  const s = await Site.boot("wall", "certificates");
  if (!s) return;

  const PAGE = 24;
  const state = { q: "", cat: "", sort: "new" };
  let certs = [], awards = [], shown = PAGE, signature = "";

  const isPdf = (c) => c.file_type === "pdf" || /\.pdf$/i.test(c.file_path || "");
  const urlOf = (c) => fileUrl("certificates", c.file_path);
  const when = (c) => c.issue_date || c.created_at || "";

  async function load(first) {
    const [c, a] = await Promise.all([
      client.from("certificates").select("*").order("created_at", { ascending: false }),
      client.from("achievements").select("*").order("featured", { ascending: false }).order("created_at", { ascending: false })
    ]);
    if (c.error || a.error) {
      if (first) { $("#wskel").hidden = true; $("#wempty").hidden = false; $("#wempty").textContent = "Could not load certificates. Please refresh the page."; }
      return;
    }
    const sig = JSON.stringify([c.data, a.data]);
    if (sig === signature) return;           // nothing changed: do not redraw
    signature = sig; certs = c.data; awards = a.data;
    draw();
  }

  function drawChips() {
    const cats = [...new Set(certs.map((c) => c.category).filter(Boolean))];
    const chips = [["", "All"], ["__featured", "★ Featured"], ...cats.map((x) => [x, x])];
    $("#wcats").innerHTML = chips.map(([v, l]) => `<button type="button" class="chip${state.cat === v ? " on" : ""}" data-cat="${esc(v)}" aria-pressed="${state.cat === v}">${esc(l)}</button>`).join("");
  }

  function draw() {
    $("#wskel").hidden = true;
    // awards
    const showAwards = (s.sections || {}).achievements !== false && awards.length;
    $("#awardsSec").hidden = !showAwards;
    $("#awards").innerHTML = awards.map((a) => `<article class="card ach-card">${a.featured ? '<span class="star">★</span>' : ""}<h4>${esc(a.title)}</h4>${a.description ? `<p>${esc(a.description)}</p>` : ""}</article>`).join("");

    drawChips();
    const q = state.q.toLowerCase();
    const list = certs.filter((c) => {
      if (state.cat === "__featured" ? !c.featured : state.cat && c.category !== state.cat) return false;
      return !q || `${c.title} ${c.organization || ""} ${c.description || ""} ${c.category}`.toLowerCase().includes(q);
    }).sort((x, y) => (state.sort === "old" ? 1 : -1) * (when(x) < when(y) ? -1 : 1));

    $("#wcount").textContent = `${list.length} certificate${list.length === 1 ? "" : "s"}`;
    $("#wempty").hidden = list.length > 0; $("#wempty").textContent = "No certificates found.";
    $("#gallery").innerHTML = list.slice(0, shown).map((c) => `<button type="button" class="card cert" data-id="${esc(c.id)}">
      <div class="thumb">${isPdf(c) ? '<div class="pdf-badge">PDF</div>' : `<img loading="lazy" decoding="async" src="${esc(urlOf(c))}" alt="${esc(c.title)}">`}</div>
      <div class="info"><b>${esc(c.title)}</b><small>${esc(c.organization || "")}${c.issue_date ? " · " + esc(c.issue_date) : ""}</small>
      <span class="tag">${esc(c.category)}</span>${c.featured ? ' <span class="star" title="Featured">★</span>' : ""}</div></button>`).join("");
    $("#wmore").hidden = list.length <= shown;
  }

  /* ---- Controls ---- */
  $("#wq").addEventListener("input", (e) => { state.q = e.target.value.trim(); shown = PAGE; draw(); });
  $("#wsort").addEventListener("change", (e) => { state.sort = e.target.value; draw(); });
  $("#wcats").addEventListener("click", (e) => { const b = e.target.closest("[data-cat]"); if (b) { state.cat = b.dataset.cat; shown = PAGE; draw(); } });
  $("#wmore").addEventListener("click", () => { shown += PAGE; draw(); });

  /* ---- Viewer (image preview or PDF link) ---- */
  const viewer = $("#viewer");
  $("#gallery").addEventListener("click", (e) => {
    const card = e.target.closest("[data-id]"); if (!card) return;
    const c = certs.find((x) => x.id === card.dataset.id); if (!c) return;
    const url = esc(urlOf(c));
    $("#vBody").innerHTML = `${isPdf(c) ? '<div class="pdf-badge big">PDF</div>' : `<img src="${url}" alt="${esc(c.title)}">`}
      <h3 class="h-display" style="margin:14px 0 4px;font-size:1.5rem">${esc(c.title)}</h3>
      <p class="muted" style="margin:0 0 8px">${esc(c.organization || "")}${c.issue_date ? " · " + esc(c.issue_date) : ""} · ${esc(c.category)}</p>
      ${c.description ? `<p class="prose">${esc(c.description)}</p>` : ""}
      <a class="btn btn-primary btn-sm" href="${url}" target="_blank" rel="noopener">${isPdf(c) ? "Open PDF" : "Open full size"}</a>`;
    viewer.showModal();
  });
  $("#vClose").addEventListener("click", () => viewer.close());
  viewer.addEventListener("click", (e) => { if (e.target === viewer) viewer.close(); });

  await load(true);
  Site.ready();
  document.addEventListener("visibilitychange", () => { if (!document.hidden) load(); });
  setInterval(() => { if (!document.hidden) load(); }, 60000);
})();
