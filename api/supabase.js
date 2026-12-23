// Same-origin Supabase gateway. Fixed upstream prevents this endpoint becoming an open proxy.
module.exports = async function handler(req, res) {
  const prefix = "/api/supabase";
  const requestPath = req.url || "/";
  if (!requestPath.startsWith(prefix + "/") && requestPath !== prefix) {
    res.statusCode = 400;
    res.end("Invalid Supabase path");
    return;
  }

  const upstreamUrl = "https://dkpanlsgevykyjlgukps.supabase.co" + requestPath.slice(prefix.length);
  const headers = new Headers();
  const allowed = [
    "accept", "accept-encoding", "accept-profile", "apikey", "authorization",
    "cache-control", "content-type", "if-match", "if-none-match", "prefer",
    "range", "x-client-info", "content-profile", "x-upsert", "x-signature"
  ];
  for (const name of allowed) {
    const value = req.headers[name];
    if (value) headers.set(name, Array.isArray(value) ? value.join(",") : value);
  }

  try {
    const method = (req.method || "GET").toUpperCase();
    const hasBody = method !== "GET" && method !== "HEAD";
    const upstream = await fetch(upstreamUrl, {
      method,
      headers,
      body: hasBody ? req : undefined,
      ...(hasBody ? { duplex: "half" } : {})
    });

    res.statusCode = upstream.status;
    for (const name of [
      "content-type", "content-length", "content-range", "accept-ranges",
      "cache-control", "etag", "last-modified", "content-disposition",
      " tus-resumable", "upload-offset", "upload-length", "location"
    ]) {
      const value = upstream.headers.get(name.trim());
      if (value) res.setHeader(name.trim(), value);
    }
    res.setHeader("Cache-Control", upstream.headers.get("cache-control") || "no-store");

    if (method === "HEAD" || !upstream.body) {
      res.end();
      return;
    }
    const reader = upstream.body.getReader();
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!res.write(Buffer.from(value))) {
        await new Promise((resolve) => res.once("drain", resolve));
      }
    }
    res.end();
  } catch (error) {
    console.error("Supabase proxy failed:", error);
    if (!res.headersSent) res.statusCode = 502;
    res.end("Data service temporarily unavailable");
  }
};
