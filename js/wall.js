// Achievement Wall: all certificates (images + PDFs) and awards, with search, filters and viewer.
// It re-checks the database when the tab becomes visible and every minute, so new uploads appear by themselves.
(async function () {
  const { $ } = window.UI;
  const { client, esc, fileUrl } = window.DB;
  const s = await Site.boot("wall", "certificates");
  if (!s) return;

  const PAGE = 24;
  const state = { q: "", cat: "", sort: "new", org: "", year: "" };
  let certs = [], awards = [], shown = PAGE, signature = "", visibleCerts = [], activeIndex = -1;

  const isPdf = (c) => c.file_type === "pdf" || /\.pdf$/i.test(c.file_path || "");
  const urlOf = (c) => fileUrl("certificates", c.file_path);
  const when = (c) => c.issue_date || c.created_at || "";

  async function load(first) {
    try {
      if (!client) throw new Error("Database connection is unavailable");
      const [c, a] = await Promise.race([
        Promise.all([
          client.from("certificates").select("*").order("created_at", { ascending: false }),
          client.from("achievements").select("*").order("featured", { ascending: false }).order("created_at", { ascending: false })
        ]),
        new Promise((_, reject) => window.setTimeout(() => reject(new Error("Certificate request timed out")), 9000))
      ]);
      if (c.error || a.error) throw c.error || a.error;
      const sig = JSON.stringify([c.data, a.data]);
      if (sig === signature) return;
      signature = sig;
      certs = c.data || [];
      awards = a.data || [];
      draw();
    } catch (error) {
      console.warn("Achievement Wall data unavailable:", error);
      if (first) {
        $("#wskel").hidden = true;
        $("#wempty").hidden = false;
        $("#wempty").textContent = "Certificates are temporarily unavailable. Check your connection and retry.";
        if (!$("#wemptyRetry")) {
          const retry = document.createElement("button");
          retry.type = "button";
          retry.id = "wemptyRetry";
          retry.className = "btn btn-sm";
          retry.textContent = "Retry";
          retry.addEventListener("click", () => {
            $("#wempty").hidden = true;
            $("#wskel").hidden = false;
            load(true);
          });
          $("#wempty").append(" ", retry);
        }
      }
    }
  }

  function drawChips() {
    const cats = [...new Set(certs.map((c) => c.category).filter(Boolean))];
    const chips = [["", "All"], ["__featured", "★ Featured"], ...cats.map((x) => [x, x])];
    $("#wcats").innerHTML = chips.map(([v, l]) => `<button type="button" class="chip${state.cat === v ? " on" : ""}" data-cat="${esc(v)}" aria-pressed="${state.cat === v}">${esc(l)}</button>`).join("");
    const orgs = [...new Set(certs.map((c) => (c.organization || "").trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b));
    const years = [...new Set(certs.map((c) => (c.issue_date || "").slice(0, 4)).filter((y) => /^\d{4}$/.test(y)))].sort((a, b) => b.localeCompare(a));
    $("#worg").innerHTML = '<option value="">All organisations</option>' + orgs.map((o) => `<option value="${esc(o)}">${esc(o)}</option>`).join("");
    $("#wyear").innerHTML = '<option value="">All years</option>' + years.map((y) => `<option value="${esc(y)}">${esc(y)}</option>`).join("");
    $("#worg").value = state.org; $("#wyear").value = state.year;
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
      if (state.org && (c.organization || "").trim() !== state.org) return false;
      if (state.year && !(c.issue_date || "").startsWith(state.year)) return false;
      return !q || `${c.title} ${c.organization || ""} ${c.description || ""} ${c.category}`.toLowerCase().includes(q);
    }).sort((x, y) => (state.sort === "old" ? 1 : -1) * (when(x) < when(y) ? -1 : 1));

    visibleCerts = list;
    $("#wcount").textContent = `${list.length} certificate${list.length === 1 ? "" : "s"}`;
    $("#wempty").hidden = list.length > 0; $("#wempty").textContent = "No certificates found.";
    $("#gallery").innerHTML = list.slice(0, shown).map((c) => `<button type="button" class="card cert" data-id="${esc(c.id)}">
      <div class="thumb protected-cert" style="position:relative;overflow:hidden">${isPdf(c) ? '<div class="pdf-badge">PDF</div>' : `<img loading="lazy" decoding="async" draggable="false" src="${esc(urlOf(c))}" alt="${esc(c.title)}">`}<span class="cert-watermark" style="position:absolute;right:10px;bottom:10px;display:inline-block;padding:5px 8px;border-radius:5px;background:rgba(0,0,0,.48);font-size:10px;font-weight:600;letter-spacing:.06em;color:rgba(255,255,255,.78);text-shadow:0 1px 2px rgba(0,0,0,.6);pointer-events:none;z-index:4" aria-hidden="true">ISHRAQ SHARAF NAFI · PREVIEW</span></div>
      <div class="info"><b>${esc(c.title)}</b><small>${esc(c.organization || "")}${c.issue_date ? " · " + esc(c.issue_date) : ""}</small>
      <span class="tag">${esc(c.category)}</span>${c.featured ? ' <span class="star" title="Featured">★</span>' : ""}</div></button>`).join("");
    $("#wmore").hidden = list.length <= shown;
  }

  /* ---- Controls ---- */
  $("#wq").addEventListener("input", (e) => { state.q = e.target.value.trim(); shown = PAGE; draw(); });
  $("#wsort").addEventListener("change", (e) => { state.sort = e.target.value; draw(); });
  $("#worg").addEventListener("change", (e) => { state.org = e.target.value; shown = PAGE; draw(); });
  $("#wyear").addEventListener("change", (e) => { state.year = e.target.value; shown = PAGE; draw(); });
  $("#wcats").addEventListener("click", (e) => { const b = e.target.closest("[data-cat]"); if (b) { state.cat = b.dataset.cat; shown = PAGE; draw(); } });
  $("#wmore").addEventListener("click", () => { shown += PAGE; draw(); });

  /* ---- Immersive viewer: preserve each source file's natural orientation and ratio ---- */
  const viewer = $("#viewer");
  const renderViewer = () => {
    const c = visibleCerts[activeIndex];
    if (!c) return;
    const url = esc(urlOf(c));
    $("#vCounter").textContent = `${activeIndex + 1} / ${visibleCerts.length}`;
    $("#vPrev").disabled = activeIndex <= 0;
    $("#vNext").disabled = activeIndex >= visibleCerts.length - 1;
    $("#vBody").innerHTML = `${isPdf(c)
      ? `<div class="protected-cert immersive-document pdf-preview"><iframe src="${url}#toolbar=0&navpanes=0" title="Certificate preview"></iframe><span class="cert-watermark" aria-hidden="true">ISHRAQ SHARAF NAFI · PREVIEW</span></div>`
      : `<div class="protected-cert immersive-document image-preview"><img draggable="false" decoding="async" fetchpriority="high" src="${url}" alt="${esc(c.title)}"><span class="cert-watermark" aria-hidden="true">ISHRAQ SHARAF NAFI · PREVIEW</span></div>`}
      <div class="viewer-caption">
        <h2 class="h-display">${esc(c.title)}</h2>
        <p>${esc(c.organization || "")}${c.issue_date ? " · " + esc(c.issue_date) : ""} · ${esc(c.category)}</p>
        ${c.description ? `<div class="prose">${esc(c.description)}</div>` : ""}
        <small>Preview only · Please do not copy or redistribute.</small>
      </div>`;
  };
  const openViewer = (id) => {
    activeIndex = visibleCerts.findIndex((c) => String(c.id) === String(id));
    if (activeIndex < 0) return;
    renderViewer();
    viewer.showModal();
  };
  $("#gallery").addEventListener("click", (e) => {
    const card = e.target.closest("[data-id]");
    if (card) openViewer(card.dataset.id);
  });
  const moveViewer = (step) => {
    const next = activeIndex + step;
    if (next < 0 || next >= visibleCerts.length) return;
    activeIndex = next;
    renderViewer();
  };
  $("#vPrev").addEventListener("click", () => moveViewer(-1));
  $("#vNext").addEventListener("click", () => moveViewer(1));
  viewer.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") { e.preventDefault(); moveViewer(-1); }
    if (e.key === "ArrowRight") { e.preventDefault(); moveViewer(1); }
  });
  // Discourage casual saving; browser/device screenshots cannot be reliably blocked.
  document.addEventListener("contextmenu", (e) => { if (e.target.closest(".protected-cert")) e.preventDefault(); });
  document.addEventListener("dragstart", (e) => { if (e.target.closest(".protected-cert")) e.preventDefault(); });
  $("#vClose").addEventListener("click", () => viewer.close());
  viewer.addEventListener("click", (e) => { if (e.target === viewer) viewer.close(); });

  await load(true);
  Site.ready();
  document.addEventListener("visibilitychange", () => { if (!document.hidden) load(); });
  setInterval(() => { if (!document.hidden) load(); }, 60000);
})();
