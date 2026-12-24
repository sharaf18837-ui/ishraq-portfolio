module.exports = async function handler(req, res) {
  try {
    const headers = {};
    if (req.headers.range) headers.Range = req.headers.range;
    const upstream = await fetch("https://github.com/user-attachments/assets/ccd020ab-aae8-4ed5-975e-b01350586518", { headers });
    if (!upstream.ok && upstream.status !== 206) {
      res.statusCode = 502;
      res.end("Logo video is temporarily unavailable");
      return;
    }
    res.statusCode = upstream.status;
    res.setHeader("Content-Type", "video/mp4");
    res.setHeader("Cache-Control", "public, max-age=31536000, s-maxage=31536000, immutable");
    for (const key of ["content-length", "content-range", "accept-ranges"]) {
      const value = upstream.headers.get(key);
      if (value) res.setHeader(key, value);
    }
    if (!upstream.body) { res.end(); return; }
    const reader = upstream.body.getReader();
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!res.write(Buffer.from(value))) {
        await new Promise(resolve => res.once("drain", resolve));
      }
    }
    res.end();
  } catch (error) {
    res.statusCode = 502;
    res.end("Logo video is temporarily unavailable");
  }
};