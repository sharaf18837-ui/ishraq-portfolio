// Supabase client + same-origin proxy for networks that cannot reach Supabase directly.
(function () {
  const c = window.CFG || {};
  const configured = !!(c.SUPABASE_URL && c.SUPABASE_ANON_KEY && !/^YOUR_/.test(c.SUPABASE_URL) && !/^YOUR_/.test(c.SUPABASE_ANON_KEY));
  const upstream = configured ? new URL(c.SUPABASE_URL) : null;

  // Keep browser requests on the portfolio's own domain; the server forwards them to Supabase.
  // This avoids local DNS/firewall issues on some Wi-Fi networks.
  const proxyFetch = async (input, init) => {
    let url;
    try { url = new URL(input instanceof Request ? input.url : input, location.href); } catch (_) { return fetch(input, init); }
    if (!upstream || url.origin !== upstream.origin) return fetch(input, init);
    const proxied = new URL("/api/supabase", location.origin);
    proxied.searchParams.set("path", url.pathname.replace(/^\/+/, ""));
    url.searchParams.forEach((value, key) => proxied.searchParams.append(key, value));
    const request = input instanceof Request ? new Request(proxied, input) : proxied;
    const method = (init?.method || request.method || "GET").toUpperCase();
    const retryable = method === "GET" || method === "HEAD";
    let response;
    const attempts = retryable ? 2 : 1;
    for (let attempt = 0; attempt < attempts; attempt++) {
      try {
        const requestInit = retryable
          ? { ...(init || {}), signal: AbortSignal.timeout(7000) }
          : init;
        response = await fetch(request, requestInit);
        if (!retryable || ![502, 503, 504].includes(response.status) || attempt === attempts - 1) return response;
      } catch (error) {
        if (!retryable || attempt === attempts - 1) throw error;
      }
      await new Promise(resolve => setTimeout(resolve, 250));
    }
    return response;
  };

  const client = configured && window.supabase
    ? window.supabase.createClient(c.SUPABASE_URL, c.SUPABASE_ANON_KEY, { global: { fetch: proxyFetch } })
    : null;

  /** Escape text before putting it into innerHTML. Use for ALL database content. */
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));

  /** Only allow http(s) links that come from the database. */
  function safeUrl(u) {
    try { const x = new URL(u); return x.protocol === "https:" || x.protocol === "http:" ? x.href : ""; } catch { return ""; }
  }

  /** Route public Supabase storage assets through the same-origin proxy too. */
  function sameOriginSupabaseUrl(value) {
    if (!value) return "";
    try {
      const u = new URL(value, location.href);
      if (upstream && u.origin === upstream.origin) {
        const proxy = new URL("/api/supabase", location.origin);
        proxy.searchParams.set("path", u.pathname.replace(/^\/+/, ""));
        u.searchParams.forEach((value, key) => proxy.searchParams.append(key, value));
        return proxy.href;
      }
      return u.href;
    } catch { return ""; }
  }
  const fileUrl = (bucket, path) => (client && path ? sameOriginSupabaseUrl(client.storage.from(bucket).getPublicUrl(path).data.publicUrl) : "");

  /** Profile photo URL: uploaded (full URL) or the bundled default (relative path). */
  function photoUrl(v) {
    if (!v) return "/assets/profile.png";
    if (/^https?:\/\//.test(v)) return sameOriginSupabaseUrl(v);
    return v.startsWith("/") ? v : "/" + v;
  }

  window.DB = { client, configured, esc, safeUrl, fileUrl, photoUrl };
})();
