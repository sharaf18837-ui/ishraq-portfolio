// Home page: hero, statistics, live Dhaka clock, interactive calendar, featured items.
(async function () {
  const { $, initCounters } = window.UI;
  const { client, esc, photoUrl, fileUrl } = window.DB;
  let s;
  try { s = await Site.boot("home"); } catch (err) { console.error("Home startup failed:", err); document.querySelector("#loader")?.classList.add("done"); return; }
  if (!s) return;
  const sec = s.sections || {};

  /* ---- Hero ---- */
  $("#hName").textContent = s.name || "";
  $("#hTagline").textContent = s.tagline || "";
  $("#hIntro").textContent = s.intro || "";
  const profilePhoto = $("#hPhoto");
  const profileSrc = photoUrl(s.profile_image_url);
  profilePhoto.loading = "eager";
  profilePhoto.decoding = "async";
  profilePhoto.fetchPriority = "high";
  profilePhoto.src = profileSrc + (profileSrc.includes("?") ? "&" : "?") + "v=20261222-photo2";
  profilePhoto.alt = "Portrait of " + (s.name || "");
  profilePhoto.addEventListener("error", () => {
    if (profilePhoto.dataset.fallback) return;
    profilePhoto.dataset.fallback = "1";
    profilePhoto.src = "/assets/profile.png?v=20261222-photo-fallback";
  });

  /* ---- Data (one round trip each, in parallel) ---- */
  let countRes = { count: 0 }, datesRes = { data: [] }, achRes = { data: [] }, certRes = { data: [] };
  try {
    const results = await Promise.race([
      Promise.all([
        client.from("certificates").select("id", { count: "exact", head: true }),
        client.from("certificates").select("id,title,issue_date").not("issue_date", "is", null),
        client.from("achievements").select("id,title,description,created_at").eq("featured", true).order("created_at", { ascending: false }).limit(6),
        client.from("certificates").select("id,title,organization,file_type,file_path,created_at").eq("featured", true).order("created_at", { ascending: false }).limit(6)
      ]),
      new Promise((_, reject) => window.setTimeout(() => reject(new Error("Portfolio content request timed out")), 9000))
    ]);
    [countRes, datesRes, achRes, certRes] = results;
  } catch (err) {
    console.warn("Optional portfolio content unavailable:", err);
  }
  const certCount = countRes.count ?? 0;

  /* ---- Statistics: stored list; a row marked "auto" shows the real certificate count ---- */
  const DEFAULT_STATS = [{ value: 4, suffix: "", label: "Event Wins" }, { value: 8, suffix: "", label: "Special Recognitions" }, { value: 70, suffix: "+", label: "Certificates" }];
  const stats = Array.isArray(s.stats) && s.stats.length ? s.stats : DEFAULT_STATS;
  if (sec.stats === false) $("#statsSec").hidden = true;
  else {
    $("#stats").innerHTML = stats.map((x) => {
      const v = x.auto ? certCount : x.value;
      return v === null || v === undefined || v === ""
        ? `<div class="card stat reveal"><div class="stat-label">${esc(x.label)}</div></div>`
        : `<div class="card stat reveal"><div class="stat-num" data-n="${Number(v) || 0}" data-s="${esc(x.suffix || "")}">0${esc(x.suffix || "")}</div><div class="stat-label">${esc(x.label)}</div></div>`;
    }).join("");
    initCounters();
  }

  /* ---- Live clock + date, always Asia/Dhaka (no external API) ---- */
  const TZ = "Asia/Dhaka";
  const timeFmt = new Intl.DateTimeFormat("en-US", { timeZone: TZ, hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true });
  const dateFmt = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const isoFmt = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" });
  let todayIso = "", view = null, selected = "";

  /* ---- Calendar ---- */
  const byDate = {};
  (datesRes.data || []).forEach((c) => { (byDate[c.issue_date] = byDate[c.issue_date] || []).push(c.title); });
  const pad = (n) => String(n).padStart(2, "0");
  const longDate = (iso) => new Date(iso + "T00:00:00Z").toLocaleDateString("en-GB", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long", year: "numeric" });

  function renderCal() {
    if (!todayIso) return;
    const [ty, tm] = todayIso.split("-").map(Number);
    if (!view) view = { y: ty, m: tm - 1 };
    const start = new Date(Date.UTC(view.y, view.m, 1)).getUTCDay();
    const days = new Date(Date.UTC(view.y, view.m + 1, 0)).getUTCDate();
    $("#calTitle").textContent = new Date(Date.UTC(view.y, view.m, 1)).toLocaleDateString("en-US", { timeZone: "UTC", month: "long", year: "numeric" });
    let html = "<span></span>".repeat(start);
    for (let d = 1; d <= days; d++) {
      const iso = `${view.y}-${pad(view.m + 1)}-${pad(d)}`;
      const cls = ["cal-day", iso === todayIso ? "today" : "", iso === selected ? "sel" : "", byDate[iso] ? "has" : ""].join(" ").trim();
      html += `<button type="button" class="${cls}" data-d="${iso}" aria-label="${longDate(iso)}"${iso === todayIso ? ' aria-current="date"' : ""}>${d}</button>`;
    }
    $("#calDays").innerHTML = html;
  }
  function shift(by) {
    let m = view.m + by, y = view.y;
    if (m < 0) { m = 11; y--; } else if (m > 11) { m = 0; y++; }
    view = { y, m }; renderCal();
  }
  $("#calPrev").addEventListener("click", () => shift(-1));
  $("#calNext").addEventListener("click", () => shift(1));
  $("#calToday").addEventListener("click", () => { const [y, m] = todayIso.split("-").map(Number); view = { y, m: m - 1 }; selected = todayIso; showInfo(todayIso); renderCal(); });
  $("#calDays").addEventListener("click", (e) => {
    const b = e.target.closest("[data-d]"); if (!b) return;
    selected = b.dataset.d; showInfo(selected); renderCal();
  });
  function showInfo(iso) {
    const list = byDate[iso];
    $("#calInfo").textContent = longDate(iso) + (list ? " · Certificates: " + list.join(", ") : "");
  }

  function tick() {
    const now = new Date();
    $("#clock").textContent = timeFmt.format(now);
    $("#today").textContent = dateFmt.format(now);
    const iso = isoFmt.format(now);
    if (iso !== todayIso) { todayIso = iso; renderCal(); }
  }
  tick(); setInterval(tick, 1000);

  /* ---- Featured achievements and certificates ---- */
  const featAch = sec.achievements === false ? [] : achRes.data || [];
  const featCert = sec.certificates === false ? [] : certRes.data || [];
  $("#featAch").innerHTML = featAch.map((a) => `<article class="card ach-card reveal"><h4>${esc(a.title)}</h4>${a.description ? `<p>${esc(a.description)}</p>` : ""}</article>`).join("");
  $("#featCert").innerHTML = featCert.map((c) => {
    const pdf = c.file_type === "pdf";
    return `<a class="card cert-mini reveal" href="/achievements"><div class="thumb certificate-protected">${pdf ? '<div class="pdf-badge">PDF</div>' : `<img loading="lazy" src="${esc(fileUrl("certificates", c.file_path))}" alt="${esc(c.title)}">`}<span class="cert-watermark" aria-hidden="true">© - Ishraq Sharaf Nafi</span></div><div class="info"><b>${esc(c.title)}</b><small>${esc(c.organization || "")}</small></div></a>`;
  }).join("");
  const positionFeaturedMarks = () => {
    document.querySelectorAll("#featCert .cert-watermark").forEach((mark) => {
      const host = mark.parentElement, img = host.querySelector(":scope > img"), box = host.getBoundingClientRect();
      if (img && !img.complete) img.addEventListener("load", positionFeaturedMarks, { once: true });
      if (!box.width || !box.height) return;
      let left = 0, top = 0, width = box.width, height = box.height;
      if (img && img.naturalWidth && img.naturalHeight) {
        const scale = Math.min(box.width / img.naturalWidth, box.height / img.naturalHeight);
        width = img.naturalWidth * scale; height = img.naturalHeight * scale;
        left = (box.width - width) / 2; top = (box.height - height) / 2;
      }
      Object.assign(mark.style, { left: `${left}px`, top: `${top}px`, width: `${width}px`, height: `${height}px` });
    });
  };
  requestAnimationFrame(positionFeaturedMarks);
  window.addEventListener("resize", positionFeaturedMarks);
  $("#featSec").hidden = !(featAch.length || featCert.length);

  Site.ready();
})().catch((err) => { console.error("Home page failed:", err); document.querySelector("#loader")?.classList.add("done"); document.querySelector(".isn-splash")?.remove(); });
