// Contact page: email, phone, location, LinkedIn, Facebook and any other links set in the admin.
(async function () {
  const { $, toast } = window.UI;
  const { esc, safeUrl } = window.DB;
  const s = await Site.boot("contact", "contact");
  if (!s) return;

  const cards = [];
  const link = (label, url, text) => { const u = safeUrl(url); if (u) cards.push(`<a class="card link-card reveal" href="${esc(u)}" target="_blank" rel="noopener noreferrer"><h3>${esc(label)}</h3><b>${esc(text || "Open profile")} ↗</b></a>`); };

  if (s.email) cards.push(`<div class="card reveal"><h3>Email</h3><a href="mailto:${esc(s.email)}"><b>${esc(s.email)}</b></a><div style="margin-top:14px"><button class="btn btn-sm" type="button" id="copyEmail">Copy email</button></div></div>`);
  if (s.phone) cards.push(`<div class="card reveal"><h3>Phone</h3><a href="tel:${esc(String(s.phone).replace(/[^\d+]/g, ""))}"><b>${esc(s.phone)}</b></a></div>`);
  if (s.location) cards.push(`<div class="card reveal"><h3>Location</h3><b>${esc(s.location)}</b></div>`);
  link("LinkedIn", s.linkedin_url);
  link("Facebook", s.facebook_url);
  (Array.isArray(s.social_links) ? s.social_links : []).forEach((x) => link(x.label || "Link", x.url));

  $("#contactCards").innerHTML = cards.join("") || '<p class="empty">Contact details will appear here soon.</p>';
  $("#copyEmail")?.addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(s.email); toast("Email copied"); } catch { toast("Could not copy. Email: " + s.email); }
  });
  Site.ready();
})();
