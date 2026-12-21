// OPTIONAL Vercel build step. If you set environment variables in Vercel, this writes config.js
// and fills in your real web address for search engines and link previews.
// If no variables are set, config.js (edited by hand) is used as it is.
// Only PUBLIC values are used. Never provide the service_role key.
const fs = require("fs");
const path = require("path");
const root = path.join(__dirname, "..");
const { SUPABASE_URL, SUPABASE_ANON_KEY, SITE_URL } = process.env;

if (SUPABASE_URL && SUPABASE_ANON_KEY) {
  if (/service_role/i.test(SUPABASE_ANON_KEY)) throw new Error("Do not use a service_role key.");
  fs.writeFileSync(path.join(root, "config.js"),
    "// Generated from environment variables during the Vercel build.\nwindow.CFG=" + JSON.stringify({ SUPABASE_URL, SUPABASE_ANON_KEY }) + ";\n");
  console.log("Wrote config.js from environment variables");
} else {
  console.log("No SUPABASE_URL/SUPABASE_ANON_KEY variables: using config.js as it is");
}

if (SITE_URL) {
  const site = SITE_URL.replace(/\/$/, "");
  const pages = fs.readdirSync(root).filter((f) => f.endsWith(".html") && f !== "404.html");
  for (const f of pages) {
    const route = f === "index.html" ? "/" : "/" + f.replace(/\.html$/, "");
    let html = fs.readFileSync(path.join(root, f), "utf8");
    html = html.replace(/<link rel="canonical" href="[^"]*">/, `<link rel="canonical" href="${site}${route}">`)
      .replace(/<meta property="og:image" content="[^"]*">/, `<meta property="og:image" content="${site}/assets/profile.png">\n  <meta property="og:url" content="${site}${route}">`);
    fs.writeFileSync(path.join(root, f), html);
  }
  fs.writeFileSync(path.join(root, "robots.txt"), `User-agent: *\nAllow: /\nDisallow: /admin\n\nSitemap: ${site}/sitemap.xml\n`);
  const urls = pages.map((f) => `  <url><loc>${site}${f === "index.html" ? "/" : "/" + f.replace(/\.html$/, "")}</loc></url>`).join("\n");
  fs.writeFileSync(path.join(root, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`);
  console.log("Updated canonical links, robots.txt and sitemap.xml for", site);
}
