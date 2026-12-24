// Same-origin Supabase gateway. Fixed upstream prevents this endpoint becoming an open proxy.
module.exports = async function handler(req, res) {
  const incoming = new URL(req.url || "/", "https://portfolio.invalid");
  const path = incoming.searchParams.get("path") || "";
  if (!/^(rest|auth|storage)\//.test(path)) {
    res.statusCode = 400;
    res.end("Invalid Supabase path");
    return;
  }
  incoming.searchParams.delete("path");
  const queryApiKey = incoming.searchParams.get("apikey");
  incoming.searchParams.delete("apikey");
  const query = incoming.searchParams.toString();
  const upstreamUrl = "https://dkpanlsgevykyjlgukps.supabase.co/" + path + (query ? "?" + query : "");
  const headers = new Headers();
  if (queryApiKey) headers.set("apikey", queryApiKey);
  const allowed = [
    "accept", "accept-profile", "apikey", "authorization", "cache-control",
    "content-type", "if-match", "if-none-match", "prefer", "range",
    "x-client-info", "content-profile", "x-upsert", "x-signature"
  ];
  for (const name of allowed) {
    const value = req.headers[name];
    if (value) headers.set(name, Array.isArray(value) ? value.join(",") : value);
  }
  try {
    const method = (req.method || "GET").toUpperCase();
    const hasBody = method !== "GET" && method !== "HEAD";
    const upstream = await fetch(upstreamUrl, {
      method, headers, body: hasBody ? req : undefined,
      signal: AbortSignal.timeout(10000),
      ...(hasBody ? { duplex: "half" } : {})
    });
    res.statusCode = upstream.status;
    for (const name of ["content-type", "content-range", "accept-ranges", "cache-control", "etag", "last-modified", "content-disposition", "location"]) {
      const value = upstream.headers.get(name);
      if (value) res.setHeader(name, value);
    }
    res.setHeader("Cache-Control", upstream.headers.get("cache-control") || "no-store");
    if (method === "HEAD" || !upstream.body) { res.end(); return; }
    const reader = upstream.body.getReader();
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!res.write(Buffer.from(value))) await new Promise(resolve => res.once("drain", resolve));
    }
    res.end();
  } catch (error) {
    console.error("Supabase proxy failed:", error);
    if (!res.headersSent) res.statusCode = error?.name === "TimeoutError" ? 504 : 502;
    res.end(error?.name === "TimeoutError" ? "Data service timed out. Please retry." : "Data service temporarily unavailable");
  }
};
