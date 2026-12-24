// Admin dashboard. Phone-first and simple. Every write is also enforced by the database
// (Row Level Security + is_admin()), so hiding this page is not what protects your data.
(function () {
  const { $, toast } = window.UI;
  const { client, esc, safeUrl, fileUrl, configured } = window.DB;

  const CERT_CATS = ["National", "International", "Academic", "Leadership", "Other"];
  const EXP_CATS = ["Leadership", "Campus Ambassador", "Volunteering", "Organizational Involvement", "Projects", "Professional Experience", "Activities & Recognitions"];
  const SECTIONS = { stats: "Statistics on Home", about: "About page (intro, goals, skills)", education: "Education", achievements: "Awards list", certificates: "Achievement Wall page", experience: "Experience page", contact: "Contact page" };
  const TYPES = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "application/pdf": "pdf" };
  const BY_EXT = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", pdf: "application/pdf" };
  const MB = 1048576;
  const DEFAULT_STATS = [{ value: 4, suffix: "", label: "Event Wins" }, { value: 8, suffix: "", label: "Special Recognitions" }, { value: 70, suffix: "+", label: "Certificates" }];
  const TABS = [["overview", "Overview"], ["certs", "Certificates"], ["exp", "Experience"], ["ach", "Achievements"], ["content", "Content"], ["display", "Stats & sections"], ["publish", "Publish"], ["visitors", "Visitors"]];

  const view = () => $("#view");
  const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now() + "-" + Math.random().toString(16).slice(2));
  const opts = (list, sel) => list.map((o) => `<option${o === sel ? " selected" : ""}>${esc(o)}</option>`).join("");
  const say = (el, text, ok) => { if (typeof el === "string") el = $(el); if (!el) return; el.textContent = text; el.className = "form-status " + (ok ? "ok" : "err"); };
  const blank = (v) => { v = (v || "").trim(); return v === "" ? null : v; };
  const fail = (msg, err) => { console.error(err); return msg + (err?.message ? " (" + err.message + ")" : ""); };

  /* ---------- files ---------- */
  const typeOf = (f) => f.type || BY_EXT[f.name.split(".").pop().toLowerCase()] || "";
  function checkFile(f, allowPdf, max) {
    const t = typeOf(f);
    if (!TYPES[t] || (!allowPdf && t === "application/pdf")) return `"${f.name}": please use ${allowPdf ? "JPG, PNG, WebP or PDF" : "JPG, PNG or WebP"}.`;
    if (f.size > max) return `"${f.name}" is too big (maximum ${max / MB} MB).`;
    return null;
  }
  async function upload(bucket, f, prefix) {
    const t = typeOf(f), path = `${prefix || ""}${uid()}.${TYPES[t]}`;
    const { error } = await client.storage.from(bucket).upload(path, f, { contentType: t });
    if (error) throw error;
    return { path, type: t === "application/pdf" ? "pdf" : "image" };
  }
  const removeFile = (bucket, path) => (path ? client.storage.from(bucket).remove([path]).catch(() => {}) : null);

  /* ---------- settings row ---------- */
  async function getSettings() {
    const { data, error } = await client.from("site_settings").select("*").eq("id", 1).single();
    if (error) throw error; return data;
  }
  async function saveSettings(values, msgEl) {
    const { data, error } = await client.from("site_settings").update(values).eq("id", 1).select("id");
    if (error || !data?.length) { say(msgEl, fail("Could not save. Check that you are signed in as admin.", error), false); return false; }
    say(msgEl, "Saved.", true); toast("Saved"); return true;
  }

  /* ---------- modal ---------- */
  function openModal(html) {
    const m = $("#modal"); m.innerHTML = html;
    m.querySelector("[data-close]")?.addEventListener("click", () => m.close());
    m.showModal(); return m;
  }

  /* ---------- sign in / out ---------- */
  const showLogin = () => { $("#loginView").hidden = false; $("#appView").hidden = true; };
  async function gate() {
    if (!configured) { showLogin(); say("#lm", "Not connected yet: paste your Supabase values into config.js.", false); return; }
    const { data: { session } } = await client.auth.getSession();
    if (!session) return showLogin();
    const { data, error } = await client.from("admins").select("user_id").eq("user_id", session.user.id).maybeSingle();
    if (error || !data) { await client.auth.signOut(); showLogin(); say("#lm", "This account is not an administrator.", false); return; }
    $("#loginView").hidden = true; $("#appView").hidden = false;
    $("#tabs").innerHTML = TABS.map(([k, l]) => `<button type="button" data-tab="${k}">${l}</button>`).join("");
    go("overview");
  }
  $("#loginForm").addEventListener("submit", async (e) => {
    e.preventDefault(); say("#lm", "", true);
    if (!configured) return gate();
    const btn = e.target.querySelector("button"); btn.disabled = true;
    const { error } = await client.auth.signInWithPassword({ email: $("#em").value.trim(), password: $("#pw").value });
    btn.disabled = false;
    if (error) return say("#lm", "Wrong email or password.", false);
    gate();
  });
  client.auth.onAuthStateChange((event) => {
    if (event === "PASSWORD_RECOVERY") {
      $("#loginView").hidden = false; $("#appView").hidden = true;
      const form = $("#loginForm");
      form.innerHTML = `<p class="eyebrow">Admin</p>
        <h1 class="h-display" style="font-size:2rem;margin:0 0 18px">Set new password</h1>
        <div class="field"><label for="newPw">New password</label><input class="input" id="newPw" type="password" minlength="8" autocomplete="new-password" required></div>
        <button class="btn btn-primary" type="submit" style="width:100%">Update password</button>
        <p class="form-status" id="lm" role="status" aria-live="polite"></p>`;
      form.onsubmit = async (e) => {
        e.preventDefault();
        const password = $("#newPw").value;
        if (password.length < 8) return say("#lm", "Use at least 8 characters.", false);
        const { error } = await client.auth.updateUser({ password });
        if (error) return say("#lm", "Could not update password. " + error.message, false);
        say("#lm", "Password updated. Signing you in…", true);
        await gate();
      };
    }
  });
  $("#forgotPassword").addEventListener("click", async () => {
    const email = $("#em").value.trim();
    if (!email) return say("#lm", "Enter your admin email first.", false);
    const btn = $("#forgotPassword"); btn.disabled = true;
    const { error } = await client.auth.resetPasswordForEmail(email, {
      redirectTo: window.location.origin + "/admin/"
    });
    btn.disabled = false;
    if (error) return say("#lm", "Could not send reset email. " + error.message, false);
    say("#lm", "Password reset email sent. Check your inbox and spam folder.", true);
  });
  $("#signOut").addEventListener("click", async () => { await client.auth.signOut(); location.reload(); });
  $("#tabs").addEventListener("click", (e) => { const b = e.target.closest("[data-tab]"); if (b) go(b.dataset.tab); });
  view().addEventListener("click", (e) => { const b = e.target.closest("[data-go]"); if (b) go(b.dataset.go); });

  const PAGES = { overview, certs: certsPage, exp, ach, content, display, publish, visitors: visitorsPage };
  async function go(name) {
    document.querySelectorAll("#tabs button").forEach((b) => b.classList.toggle("on", b.dataset.tab === name));
    view().innerHTML = '<div class="skeleton" style="height:120px"></div>';
    try { await PAGES[name](); } catch (err) { console.error(err); view().innerHTML = `<div class="card"><p class="form-status err">Could not load this page. ${esc(err?.message || "")}</p><button class="btn" data-go="${name}">Try again</button></div>`; }
    scrollTo(0, 0);
  }

  /* =============== VISITOR ANALYTICS =============== */
  async function visitorsPage() {
    const { data, error, count } = await client
      .from("visitor_events")
      .select("visitor_id,page,device,browser,referrer,created_at", { count: "exact" })
      .order("created_at", { ascending: false })
      .limit(250);
    if (error) {
      view().innerHTML = `<h1>Visitors</h1><div class="card"><p>Visitor analytics could not load.</p><p class="muted">The database table or its permissions may need attention.</p><p class="form-status err">${esc(error.message)}</p></div>`;
      return;
    }
    const rows = data || [];
    const unique = new Set(rows.map((r) => r.visitor_id)).size;
    const countBy = (field) => Object.entries(rows.reduce((acc, row) => {
      const key = row[field] || "Unknown";
      acc[key] = (acc[key] || 0) + 1;
      return acc;
    }, {})).sort((a, b) => b[1] - a[1]);
    const cards = (field) => countBy(field).map(([key, value]) =>
      `<div class="card"><h3>${esc(key)}</h3><div class="num">${value}</div></div>`
    ).join("");
    view().innerHTML = `<h1>Visitors</h1>
      <p class="muted">Privacy-friendly analytics. This dashboard stores a random browser ID, page, device type, browser and referrer domain—not names or exact location.</p>
      <div class="stat-boxes">
        <div class="card"><h3>Total page views</h3><div class="num">${count ?? rows.length}</div></div>
        <div class="card"><h3>Unique browser IDs (latest 250)</h3><div class="num">${unique}</div></div>
      </div>
      <h2>Devices</h2><div class="stat-boxes">${cards("device") || '<p class="muted">No data yet.</p>'}</div>
      <h2>Browsers</h2><div class="stat-boxes">${cards("browser") || '<p class="muted">No data yet.</p>'}</div>
      <h2>Recent activity</h2>
      <div class="card" style="overflow:auto"><table class="data-table">
        <thead><tr><th>Time</th><th>Page</th><th>Device</th><th>Browser</th><th>Referrer</th></tr></thead>
        <tbody>${rows.map((r) => `<tr><td>${esc(new Date(r.created_at).toLocaleString())}</td><td>${esc(r.page)}</td><td>${esc(r.device)}</td><td>${esc(r.browser)}</td><td>${esc(r.referrer || "Direct")}</td></tr>`).join("") || '<tr><td colspan="5">No visits recorded yet.</td></tr>'}</tbody>
      </table></div>`;
  }

  /* =============== OVERVIEW =============== */
  async function overview() {
    const count = (t) => client.from(t).select("id", { count: "exact", head: true });
    const [c, a, x, s] = await Promise.all([count("certificates"), count("achievements"), count("experiences"), getSettings()]);
    view().innerHTML = `<h1>Overview</h1>
      <div class="stat-boxes"><div class="card"><h3>Certificates</h3><div class="num">${c.count ?? 0}</div></div>
        <div class="card"><h3>Achievements</h3><div class="num">${a.count ?? 0}</div></div>
        <div class="card"><h3>Experience</h3><div class="num">${x.count ?? 0}</div></div>
        <div class="card"><h3>Website</h3><div class="num" style="font-size:1.4rem">${s.published ? "Published" : "Not published"}</div></div></div>
      <div class="card"><h3>What would you like to do?</h3><div class="row-actions">
        <button class="btn btn-primary" data-go="certs">Add certificates</button><button class="btn" data-go="exp">Add experience</button>
        <button class="btn" data-go="content">Edit my profile</button><button class="btn" data-go="publish">Publish / unpublish</button></div></div>`;
  }

  /* =============== CERTIFICATES =============== */
  let certList = [];
  async function certsPage() {
    view().innerHTML = `<h1>Certificates</h1>
      <form class="card" id="upForm"><h3>Upload certificates</h3>
        <div class="field"><label for="upFiles">Choose files from your phone (JPG, PNG, WebP or PDF, up to 10 MB each)</label>
          <input class="input" id="upFiles" type="file" multiple required accept="image/jpeg,image/png,image/webp,application/pdf"></div>
        <p class="hint" id="upNames"></p>
        <div class="field"><label for="upTitle">Title (used only when you pick one file; otherwise the file name is used)</label><input class="input" id="upTitle" maxlength="200"></div>
        <div class="two"><div class="field"><label for="upOrg">Organization / event</label><input class="input" id="upOrg" maxlength="200"></div>
          <div class="field"><label for="upCat">Category</label><select class="select input" id="upCat">${opts(CERT_CATS)}</select></div></div>
        <div class="field"><label for="upDate">Date</label><input class="input" id="upDate" type="date"></div>
        <label class="check"><input type="checkbox" id="upFeat"> Show as featured</label>
        <button class="btn btn-primary" id="upBtn" type="submit" style="margin-top:10px">Upload</button>
        <p class="form-status" id="upMsg" role="status" aria-live="polite"></p></form>
      <input class="input" id="cSearch" type="search" placeholder="Search certificates" aria-label="Search certificates">
      <div class="list" id="cList"></div>`;
    $("#upFiles").addEventListener("change", (e) => { $("#upNames").textContent = [...e.target.files].map((f) => f.name).join(", "); });
    $("#cSearch").addEventListener("input", drawCerts);
    $("#upForm").addEventListener("submit", uploadCerts);
    $("#cList").addEventListener("click", certClick);
    await loadCerts();
  }

  async function loadCerts() {
    const { data, error } = await client.from("certificates").select("*").order("created_at", { ascending: false });
    if (error) { $("#cList").innerHTML = `<p class="form-status err">${esc(fail("Could not load certificates.", error))}</p>`; return; }
    certList = data; drawCerts();
  }
  function drawCerts() {
    const q = ($("#cSearch")?.value || "").toLowerCase();
    const list = certList.filter((c) => `${c.title} ${c.organization || ""}`.toLowerCase().includes(q));
    $("#cList").innerHTML = list.map((c) => {
      const url = esc(fileUrl("certificates", c.file_path));
      return `<div class="item"><a class="thumb" href="${url}" target="_blank" rel="noopener" aria-label="Preview ${esc(c.title)}">${c.file_type === "pdf" ? "PDF" : `<img loading="lazy" src="${url}" alt="">`}</a>
        <div class="info"><b>${c.featured ? "★ " : ""}${esc(c.title)}</b><small>${esc(c.category)}${c.organization ? " · " + esc(c.organization) : ""}${c.issue_date ? " · " + esc(c.issue_date) : ""}</small></div>
        <div class="row-actions"><button class="btn btn-sm" data-edit="${c.id}">Edit</button><button class="btn btn-sm btn-danger" data-del="${c.id}">Delete</button></div></div>`;
    }).join("") || `<p class="hint">${certList.length ? "No match." : "No certificates yet. Upload your first one above."}</p>`;
  }

  async function uploadCerts(e) {
    e.preventDefault();
    const files = [...$("#upFiles").files], msg = $("#upMsg"), btn = $("#upBtn");
    if (!files.length) return say(msg, "Please choose at least one file.", false);
    btn.disabled = true; let ok = 0; const problems = [];
    for (let i = 0; i < files.length; i++) {
      const f = files[i]; say(msg, `Uploading ${i + 1} of ${files.length}…`, true);
      const bad = checkFile(f, true, 10 * MB); if (bad) { problems.push(bad); continue; }
      let up;
      try { up = await upload("certificates", f); } catch (err) { problems.push(fail(`Upload failed for "${f.name}".`, err)); continue; }
      const title = (files.length === 1 && blank($("#upTitle").value)) || f.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").trim() || "Certificate";
      const { error } = await client.from("certificates").insert({ title, organization: blank($("#upOrg").value), category: $("#upCat").value, issue_date: $("#upDate").value || null, featured: $("#upFeat").checked, file_path: up.path, file_type: up.type });
      if (error) { await removeFile("certificates", up.path); problems.push(fail(`Could not save "${f.name}".`, error)); } else ok++;
    }
    btn.disabled = false;
    say(msg, `${ok} uploaded.${problems.length ? " " + problems.join(" ") : ""}`, !problems.length);
    if (ok) { $("#upFiles").value = ""; $("#upTitle").value = ""; $("#upNames").textContent = ""; toast(ok + " uploaded"); await loadCerts(); }
  }

  function certClick(e) {
    const ed = e.target.closest("[data-edit]"), del = e.target.closest("[data-del]");
    if (ed) editCert(certList.find((c) => c.id === ed.dataset.edit));
    if (del) deleteCert(certList.find((c) => c.id === del.dataset.del));
  }
  async function deleteCert(c) {
    if (!c || !confirm(`Delete "${c.title}" permanently? This cannot be undone.`)) return;
    const { error } = await client.from("certificates").delete().eq("id", c.id);
    if (error) return toast(fail("Could not delete.", error));
    await removeFile("certificates", c.file_path); toast("Deleted"); loadCerts();
  }
  function editCert(c) {
    if (!c) return;
    const m = openModal(`<h2>Edit certificate</h2><form id="ecForm">
      <div class="field"><label>Title</label><input class="input" name="title" required maxlength="200" value="${esc(c.title)}"></div>
      <div class="field"><label>Organization / event</label><input class="input" name="org" maxlength="200" value="${esc(c.organization || "")}"></div>
      <div class="two"><div class="field"><label>Category</label><select class="select input" name="cat">${opts(CERT_CATS, c.category)}</select></div>
        <div class="field"><label>Date</label><input class="input" type="date" name="date" value="${esc(c.issue_date || "")}"></div></div>
      <div class="field"><label>Description</label><textarea class="textarea" name="desc" maxlength="2000">${esc(c.description || "")}</textarea></div>
      <label class="check"><input type="checkbox" name="feat" ${c.featured ? "checked" : ""}> Show as featured</label>
      <div class="field" style="margin-top:10px"><label>Replace the file (optional)</label><input class="input" type="file" name="file" accept="image/jpeg,image/png,image/webp,application/pdf"></div>
      <div class="row-actions"><button class="btn btn-primary" type="submit">Save</button><button class="btn" type="button" data-close>Cancel</button></div>
      <p class="form-status" id="ecMsg" role="status"></p></form>`);
    m.querySelector("#ecForm").onsubmit = async (e) => {
      e.preventDefault(); const f = e.target, btn = f.querySelector("[type=submit]"); btn.disabled = true;
      let up = null;
      try {
        const file = f.file.files[0];
        if (file) { const bad = checkFile(file, true, 10 * MB); if (bad) throw new Error(bad); up = await upload("certificates", file); }
        const row = { title: f.title.value.trim(), organization: blank(f.org.value), category: f.cat.value, issue_date: f.date.value || null, description: blank(f.desc.value), featured: f.feat.checked };
        if (!row.title) throw new Error("Title is required.");
        if (up) { row.file_path = up.path; row.file_type = up.type; }
        const { error } = await client.from("certificates").update(row).eq("id", c.id);
        if (error) throw error;
        if (up) await removeFile("certificates", c.file_path);
        m.close(); toast("Saved"); loadCerts();
      } catch (err) { if (up) await removeFile("certificates", up.path); btn.disabled = false; say("#ecMsg", fail("Could not save.", err), false); }
    };
  }

  /* =============== EXPERIENCE =============== */
  let exps = [];
  async function exp() {
    view().innerHTML = `<h1>Experience</h1><button class="btn btn-primary" id="addExp" type="button">Add experience</button><div class="list" id="eList"></div>`;
    $("#addExp").addEventListener("click", () => editExp());
    $("#eList").addEventListener("click", (e) => {
      const ed = e.target.closest("[data-edit]"), del = e.target.closest("[data-del]");
      if (ed) editExp(exps.find((x) => x.id === ed.dataset.edit));
      if (del) deleteExp(exps.find((x) => x.id === del.dataset.del));
    });
    await loadExp();
  }
  async function loadExp() {
    const { data, error } = await client.from("experiences").select("*").order("sort_order").order("created_at", { ascending: false });
    if (error) { $("#eList").innerHTML = `<p class="form-status err">${esc(fail("Could not load.", error))}</p>`; return; }
    exps = data;
    $("#eList").innerHTML = exps.map((x) => `<div class="item">${x.image_path ? `<div class="thumb"><img loading="lazy" src="${esc(fileUrl("site", x.image_path))}" alt=""></div>` : ""}
      <div class="info"><b>${x.featured ? "★ " : ""}${esc(x.title)}</b><small>${esc(x.category)}${x.organization ? " · " + esc(x.organization) : ""}${x.period ? " · " + esc(x.period) : ""}</small></div>
      <div class="row-actions"><button class="btn btn-sm" data-edit="${x.id}">Edit</button><button class="btn btn-sm btn-danger" data-del="${x.id}">Delete</button></div></div>`).join("")
      || '<p class="hint">Nothing here yet. Tap "Add experience".</p>';
  }
  async function deleteExp(x) {
    if (!x || !confirm(`Delete "${x.title}"?`)) return;
    const { error } = await client.from("experiences").delete().eq("id", x.id);
    if (error) return toast(fail("Could not delete.", error));
    await removeFile("site", x.image_path); toast("Deleted"); loadExp();
  }
  function editExp(x) {
    const isNew = !x; x = x || { category: EXP_CATS[0], sort_order: 0 };
    const m = openModal(`<h2>${isNew ? "Add" : "Edit"} experience</h2><form id="eeForm">
      <div class="field"><label>Category</label><select class="select input" name="cat">${opts(EXP_CATS, x.category)}</select></div>
      <div class="field"><label>Title *</label><input class="input" name="title" required maxlength="200" value="${esc(x.title || "")}"></div>
      <div class="two"><div class="field"><label>Organization</label><input class="input" name="org" maxlength="200" value="${esc(x.organization || "")}"></div>
        <div class="field"><label>Role</label><input class="input" name="role" maxlength="200" value="${esc(x.role || "")}"></div></div>
      <div class="field"><label>Date or duration (e.g. 2024 – Present)</label><input class="input" name="period" maxlength="100" value="${esc(x.period || "")}"></div>
      <div class="field"><label>Description</label><textarea class="textarea" name="desc" maxlength="2000">${esc(x.description || "")}</textarea></div>
      <div class="field"><label>Organisation logo (optional, JPG/PNG/WebP, up to 5 MB)</label>
        <div class="exp-logo-edit-preview">${x.image_path ? `<img src="${esc(fileUrl("site", x.image_path))}" alt="Current organisation logo">` : `<span>LOGO</span>`}</div>
        ${x.image_path ? `<label class="check"><input type="checkbox" name="rmimg"> Remove current logo</label>` : ""}
        <input class="input" type="file" name="img" accept="image/jpeg,image/png,image/webp">
        <small class="hint">One uploaded logo will also appear on other entries for the same organisation.</small></div>
      <div class="two"><label class="check"><input type="checkbox" name="feat" ${x.featured ? "checked" : ""}> Featured</label>
        <div class="field"><label>Order (1 shows first)</label><input class="input" type="number" name="order" value="${x.sort_order}"></div></div>
      <div class="row-actions"><button class="btn btn-primary" type="submit">Save</button><button class="btn" type="button" data-close>Cancel</button></div>
      <p class="form-status" id="eeMsg" role="status"></p></form>`);
    m.querySelector("#eeForm").onsubmit = async (e) => {
      e.preventDefault(); const f = e.target, btn = f.querySelector("[type=submit]"); btn.disabled = true;
      let up = null;
      try {
        const file = f.img.files[0];
        if (file) { const bad = checkFile(file, false, 5 * MB); if (bad) throw new Error(bad); up = await upload("site", file, "exp-"); }
        const row = { category: f.cat.value, title: f.title.value.trim(), organization: blank(f.org.value), role: blank(f.role.value), period: blank(f.period.value), description: blank(f.desc.value), featured: f.feat.checked, sort_order: parseInt(f.order.value, 10) || 0 };
        if (!row.title) throw new Error("Title is required.");
        const dropOld = up || f.rmimg?.checked;
        if (up) row.image_path = up.path; else if (f.rmimg?.checked) row.image_path = null;
        const res = isNew ? await client.from("experiences").insert(row) : await client.from("experiences").update(row).eq("id", x.id);
        if (res.error) throw res.error;
        if (dropOld && x.image_path) await removeFile("site", x.image_path);
        m.close(); toast("Saved"); loadExp();
      } catch (err) { if (up) await removeFile("site", up.path); btn.disabled = false; say("#eeMsg", fail("Could not save.", err), false); }
    };
  }

  /* =============== ACHIEVEMENTS =============== */
  let achs = [];
  async function ach() {
    view().innerHTML = `<h1>Achievements</h1>
      <p class="hint" style="margin:0">Awards and recognitions. Tick "featured" to show one on the Home page.</p>
      <button class="btn btn-primary" id="addAch" type="button">Add achievement</button><div class="list" id="aList"></div>`;
    $("#addAch").addEventListener("click", () => editAch());
    $("#aList").addEventListener("click", (e) => {
      const ed = e.target.closest("[data-edit]"), del = e.target.closest("[data-del]");
      if (ed) editAch(achs.find((x) => x.id === ed.dataset.edit));
      if (del) deleteAch(achs.find((x) => x.id === del.dataset.del));
    });
    await loadAch();
  }
  async function loadAch() {
    const { data, error } = await client.from("achievements").select("*").order("created_at", { ascending: false });
    if (error) { $("#aList").innerHTML = `<p class="form-status err">${esc(fail("Could not load.", error))}</p>`; return; }
    achs = data;
    $("#aList").innerHTML = achs.map((x) => `<div class="item"><div class="info"><b>${x.featured ? "★ " : ""}${esc(x.title)}</b><small>${esc(x.description || "")}</small></div>
      <div class="row-actions"><button class="btn btn-sm" data-edit="${x.id}">Edit</button><button class="btn btn-sm btn-danger" data-del="${x.id}">Delete</button></div></div>`).join("")
      || '<p class="hint">No achievements yet.</p>';
  }
  async function deleteAch(x) {
    if (!x || !confirm(`Delete "${x.title}"?`)) return;
    const { error } = await client.from("achievements").delete().eq("id", x.id);
    if (error) return toast(fail("Could not delete.", error)); toast("Deleted"); loadAch();
  }
  function editAch(x) {
    const isNew = !x; x = x || {};
    const m = openModal(`<h2>${isNew ? "Add" : "Edit"} achievement</h2><form id="eaForm">
      <div class="field"><label>Title *</label><input class="input" name="title" required maxlength="200" value="${esc(x.title || "")}"></div>
      <div class="field"><label>Description</label><textarea class="textarea" name="desc" maxlength="2000">${esc(x.description || "")}</textarea></div>
      <label class="check"><input type="checkbox" name="feat" ${x.featured ? "checked" : ""}> Featured on Home</label>
      <div class="row-actions" style="margin-top:12px"><button class="btn btn-primary" type="submit">Save</button><button class="btn" type="button" data-close>Cancel</button></div>
      <p class="form-status" id="eaMsg" role="status"></p></form>`);
    m.querySelector("#eaForm").onsubmit = async (e) => {
      e.preventDefault(); const f = e.target;
      const row = { title: f.title.value.trim(), description: blank(f.desc.value), featured: f.feat.checked };
      if (!row.title) return say("#eaMsg", "Title is required.", false);
      const res = isNew ? await client.from("achievements").insert(row) : await client.from("achievements").update(row).eq("id", x.id);
      if (res.error) return say("#eaMsg", fail("Could not save.", res.error), false);
      m.close(); toast("Saved"); loadAch();
    };
  }

  /* =============== CONTENT (profile text, contact, photo) =============== */
  const TEXT_FIELDS = [["name", "Name"], ["tagline", "Tagline (short line under your name)"], ["intro", "Introduction (shown on Home)", 1], ["about", "About me", 1], ["education", "Education", 1],
    ["skills", "Skills (separate with commas)"], ["interests", "Interests (separate with commas)"], ["goals", "Personal goals", 1], ["aspirations", "Professional aspirations", 1]];
  let linkRows = [];
  const linkRow = (l) => `<div class="edit-row link"><input class="input lbl" placeholder="Name (e.g. Instagram)" aria-label="Link name" value="${esc(l.label || "")}"><input class="input url" type="url" placeholder="https://…" aria-label="Link address" value="${esc(l.url || "")}"><button type="button" class="btn btn-sm" data-rm>Remove</button></div>`;

  async function content() {
    const s = await getSettings(); linkRows = Array.isArray(s.social_links) ? s.social_links : [];
    view().innerHTML = `<h1>Content</h1>
      <form class="card" id="txtForm"><h3>About you</h3>${TEXT_FIELDS.map(([k, l, t]) => `<div class="field"><label for="f_${k}">${l}</label>${t ? `<textarea class="textarea" id="f_${k}" name="${k}" maxlength="4000">${esc(s[k] || "")}</textarea>` : `<input class="input" id="f_${k}" name="${k}" maxlength="300" value="${esc(s[k] || "")}">`}</div>`).join("")}
        <button class="btn btn-primary" type="submit">Save</button><p class="form-status" id="txtMsg" role="status"></p></form>
      <form class="card" id="ctForm"><h3>Contact &amp; links</h3>
        <div class="field"><label for="c_email">Email</label><input class="input" id="c_email" name="email" type="email" maxlength="200" value="${esc(s.email || "")}"></div>
        <div class="two"><div class="field"><label for="c_phone">Phone</label><input class="input" id="c_phone" name="phone" maxlength="40" value="${esc(s.phone || "")}"></div>
          <div class="field"><label for="c_loc">Location</label><input class="input" id="c_loc" name="location" maxlength="120" value="${esc(s.location || "")}"></div></div>
        <div class="field"><label for="c_li">LinkedIn address</label><input class="input" id="c_li" name="linkedin_url" type="url" placeholder="https://…" value="${esc(s.linkedin_url || "")}"></div>
        <div class="field"><label for="c_fb">Facebook address</label><input class="input" id="c_fb" name="facebook_url" type="url" placeholder="https://…" value="${esc(s.facebook_url || "")}"></div>
        <label>Other links</label><div id="linkRows"></div>
        <button class="btn btn-sm" type="button" id="addLink">Add a link</button>
        <div style="margin-top:14px"><button class="btn btn-primary" type="submit">Save</button></div><p class="form-status" id="ctMsg" role="status"></p></form>
      <form class="card" id="phForm"><h3>Profile photo</h3><img class="preview" id="phPrev" src="${esc(window.DB.photoUrl(s.profile_image_url))}" alt="Current photo">
        <div class="field"><label for="phFile">Choose a new photo from your gallery (JPG, PNG or WebP, up to 5 MB). It replaces the old one.</label><input class="input" id="phFile" type="file" accept="image/jpeg,image/png,image/webp" required></div>
        <button class="btn btn-primary" type="submit">Update photo</button><p class="form-status" id="phMsg" role="status"></p></form>`;

    const drawLinks = () => { $("#linkRows").innerHTML = linkRows.map(linkRow).join(""); };
    drawLinks();
    $("#addLink").addEventListener("click", () => { linkRows = readLinks(); linkRows.push({ label: "", url: "" }); drawLinks(); });
    $("#linkRows").addEventListener("click", (e) => { if (e.target.closest("[data-rm]")) { const i = [...$("#linkRows").children].indexOf(e.target.closest(".edit-row")); linkRows = readLinks(); linkRows.splice(i, 1); drawLinks(); } });
    const readLinks = () => [...document.querySelectorAll("#linkRows .edit-row")].map((r) => ({ label: r.querySelector(".lbl").value.trim(), url: r.querySelector(".url").value.trim() }));

    $("#txtForm").addEventListener("submit", (e) => {
      e.preventDefault(); const v = {};
      TEXT_FIELDS.forEach(([k]) => (v[k] = e.target[k].value.trim()));
      if (!v.name) return say("#txtMsg", "Name cannot be empty.", false);
      saveSettings(v, "#txtMsg");
    });
    $("#ctForm").addEventListener("submit", (e) => {
      e.preventDefault(); const f = e.target;
      if (f.email.value && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.email.value.trim())) return say("#ctMsg", "That email address does not look right.", false);
      for (const u of [f.linkedin_url.value, f.facebook_url.value, ...readLinks().map((l) => l.url)]) if (u.trim() && !safeUrl(u.trim())) return say("#ctMsg", "Links must start with https://", false);
      const links = readLinks().filter((l) => l.url);
      saveSettings({ email: f.email.value.trim(), phone: f.phone.value.trim(), location: f.location.value.trim(), linkedin_url: blank(f.linkedin_url.value), facebook_url: blank(f.facebook_url.value), social_links: links.map((l) => ({ label: l.label || "Link", url: l.url })) }, "#ctMsg");
    });
    $("#phFile").addEventListener("change", (e) => { const f = e.target.files[0]; if (f && !checkFile(f, false, 5 * MB)) $("#phPrev").src = URL.createObjectURL(f); });
    $("#phForm").addEventListener("submit", async (e) => {
      e.preventDefault(); const f = $("#phFile").files[0], btn = e.target.querySelector("[type=submit]");
      const bad = f ? checkFile(f, false, 5 * MB) : "Please choose a photo."; if (bad) return say("#phMsg", bad, false);
      btn.disabled = true; let up;
      try { up = await upload("site", f, "profile-"); } catch (err) { btn.disabled = false; return say("#phMsg", fail("Upload failed.", err), false); }
      const old = s.profile_image_url, url = fileUrl("site", up.path);
      if (await saveSettings({ profile_image_url: url }, "#phMsg")) { const m = /\/object\/public\/site\/(.+)$/.exec(old || ""); if (m) await removeFile("site", decodeURIComponent(m[1])); s.profile_image_url = url; }
      else await removeFile("site", up.path);
      btn.disabled = false;
    });
  }

  /* =============== STATS & SECTIONS =============== */
  const statRow = (x) => `<div class="edit-row"><input class="input sv" type="number" min="0" placeholder="Number" aria-label="Number" value="${x.value ?? ""}"><input class="input ss" placeholder="+" aria-label="Suffix" value="${esc(x.suffix || "")}"><input class="input sl grow" placeholder="Label" aria-label="Label" value="${esc(x.label || "")}"><button type="button" class="btn btn-sm" data-rm>Remove</button>
    <label class="check"><input type="checkbox" class="sa" ${x.auto ? "checked" : ""}> Count my uploaded certificates automatically</label></div>`;
  async function display() {
    const s = await getSettings(), sec = s.sections || {};
    const stats = Array.isArray(s.stats) && s.stats.length ? s.stats : DEFAULT_STATS;
    view().innerHTML = `<h1>Stats &amp; sections</h1>
      <form class="card" id="stForm"><h3>Statistics on the Home page</h3><p class="hint">Edit the numbers freely. Tick "count automatically" on a row to use the real number of uploaded certificates instead.</p>
        <div id="stRows">${stats.map(statRow).join("")}</div><button class="btn btn-sm" type="button" id="addStat">Add a statistic</button>
        <div style="margin-top:14px"><button class="btn btn-primary" type="submit">Save statistics</button></div><p class="form-status" id="stMsg" role="status"></p></form>
      <form class="card" id="secForm"><h3>Visible sections</h3><p class="hint">Untick to hide a section from visitors.</p>
        ${Object.entries(SECTIONS).map(([k, l]) => `<label class="check"><input type="checkbox" name="${k}" ${sec[k] !== false ? "checked" : ""}> ${esc(l)}</label>`).join("")}
        <div style="margin-top:14px"><button class="btn btn-primary" type="submit">Save sections</button></div><p class="form-status" id="secMsg" role="status"></p></form>`;
    $("#addStat").addEventListener("click", () => $("#stRows").insertAdjacentHTML("beforeend", statRow({})));
    $("#stRows").addEventListener("click", (e) => { if (e.target.closest("[data-rm]")) e.target.closest(".edit-row").remove(); });
    $("#stForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const list = [...document.querySelectorAll("#stRows .edit-row")].map((r) => ({ value: r.querySelector(".sv").value === "" ? null : Number(r.querySelector(".sv").value), suffix: r.querySelector(".ss").value.trim(), label: r.querySelector(".sl").value.trim(), auto: r.querySelector(".sa").checked })).filter((x) => x.label);
      saveSettings({ stats: list }, "#stMsg");
    });
    $("#secForm").addEventListener("submit", (e) => {
      e.preventDefault(); const next = { ...sec };
      Object.keys(SECTIONS).forEach((k) => (next[k] = e.target[k].checked));
      saveSettings({ sections: next }, "#secMsg");
    });
  }

  /* =============== PUBLISH & ACCOUNT =============== */
  async function publish() {
    const s = await getSettings();
    view().innerHTML = `<h1>Publish</h1>
      <div class="card"><h3>Website status</h3><p style="font-size:1.2rem;margin:0 0 6px"><b>${s.published ? "Published: visible to everyone" : "Not published: visitors see \"Coming soon\""}</b></p>
        <p class="hint">While not published you can still preview the website by opening it while signed in here.</p>
        <div class="row-actions"><button class="btn btn-primary" id="pubBtn" type="button">${s.published ? "Unpublish website" : "Publish website"}</button><a class="btn" href="/" target="_blank" rel="noopener">Preview website ↗</a></div>
        <p class="form-status" id="pubMsg" role="status"></p></div>
      <form class="card" id="pwForm"><h3>Change password</h3>
        <div class="field"><label for="p1">New password (at least 10 characters)</label><input class="input" id="p1" type="password" minlength="10" autocomplete="new-password" required></div>
        <div class="field"><label for="p2">Repeat new password</label><input class="input" id="p2" type="password" minlength="10" autocomplete="new-password" required></div>
        <button class="btn btn-primary" type="submit">Change password</button><p class="form-status" id="pwMsg" role="status"></p></form>`;
    $("#pubBtn").addEventListener("click", async () => {
      const go = !s.published;
      if (!confirm(go ? "Publish the website so anyone with the link can see it?" : "Unpublish the website? Visitors will see \"Coming soon\".")) return;
      if (await saveSettings({ published: go }, "#pubMsg")) publish();
    });
    $("#pwForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      if ($("#p1").value.length < 10) return say("#pwMsg", "Use at least 10 characters.", false);
      if ($("#p1").value !== $("#p2").value) return say("#pwMsg", "The two passwords do not match.", false);
      const { error } = await client.auth.updateUser({ password: $("#p1").value });
      if (error) return say("#pwMsg", fail("Could not change password.", error), false);
      e.target.reset(); say("#pwMsg", "Password changed.", true);
    });
  }

  gate();
})();
