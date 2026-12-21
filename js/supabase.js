// Supabase client + small helpers shared by the public site and the admin.
(function () {
  const c = window.CFG || {};
  const configured = !!(c.SUPABASE_URL && c.SUPABASE_ANON_KEY && !/^YOUR_/.test(c.SUPABASE_URL) && !/^YOUR_/.test(c.SUPABASE_ANON_KEY));
  const client = configured && window.supabase ? window.supabase.createClient(c.SUPABASE_URL, c.SUPABASE_ANON_KEY) : null;

  /** Escape text before putting it into innerHTML. Use for ALL database content. */
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));

  /** Only allow http(s) links that come from the database. */
  function safeUrl(u) {
    try { const x = new URL(u); return x.protocol === "https:" || x.protocol === "http:" ? x.href : ""; } catch { return ""; }
  }

  /** Public URL of an uploaded file. */
  const fileUrl = (bucket, path) => (client && path ? client.storage.from(bucket).getPublicUrl(path).data.publicUrl : "");

  /** Profile photo URL: uploaded (full URL) or the bundled default (relative path). */
  function photoUrl(v) {
    if (!v) return "/assets/profile.png";
    return /^https?:\/\//.test(v) || v.startsWith("/") ? v : "/" + v;
  }

  window.DB = { client, configured, esc, safeUrl, fileUrl, photoUrl };
})();
