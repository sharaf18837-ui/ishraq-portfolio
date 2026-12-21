# PROGRESS

Status: **complete and consistent.** Nothing half-written. Last updated 20 Dec 2026.

## Approach
The supplied `portfolio.zip` was a small single-page version. I kept its **database design** (so existing data is safe) and its photo, Facebook link, stats idea, PDF support and publish flag, and built the multi-page site and new admin on top. `supabase/schema.sql` is additive and safe to re-run.

## Completed (and tested in a real browser against a simulated Supabase)
- Home: hero, natural-proportion photo, live **Asia/Dhaka** clock + date, interactive calendar (today highlight, prev/next, Today button, tap a date, dots on certificate dates), animated stats, featured achievements/certificates, page links.
- Achievement Wall: images + PDFs, search, category and Featured filters, sort, viewer, auto-refresh, awards list.
- Experience page (7 categories, filters, logos, featured).
- About & Education, Contact (email copy, phone, location, LinkedIn, Facebook, extra links).
- Admin (phone-first): login, certificates (multi-upload, edit, replace file, feature, delete+confirm, preview, search), experience, achievements, content, photo, stats (+auto certificate count), sections, publish/unpublish, password change.
- Security: RLS on all tables (visitors read only while published, only `admins` write), storage limits and types, input checks, escaped output, https-only links, CSP headers, no secrets in code.
- Deployment: Vercel config, optional env-var build, robots.txt, sitemap.xml, 404 page, SEO tags, README.
- Test result: 100+ checks pass at desktop and 360 px phone widths, no horizontal overflow, no unexpected console errors.

## NOT verified (needs your real Supabase project)
- Real sign-in, real uploads, and the real database rules (the test used a simulation).
- Please do one pass after setup: sign in, upload a certificate and a PDF, publish, open the public site.

## Remaining / optional ideas
- Replace placeholder text in `robots.txt` / `sitemap.xml` (the optional build step does this if you set `SITE_URL`).
- Bengali language toggle, drag-to-reorder for experience (currently an "Order" number), image compression before upload.

## Files
New/rewritten: all of `*.html`, `css/*`, `js/*`, `js/admin/admin.js`, `supabase/schema.sql`, `config.js`, `vercel.json`, `scripts/build-config.js`, `README.md`.
Removed (no longer needed): service worker, global search, contact form + visitor counter, old dashboard files.
Kept from your zip: `assets/profile.png`, database tables and policies, Facebook link.

## Next exact steps
1. Run `supabase/schema.sql` in Supabase. 2. Put your two keys in `config.js`. 3. Upload to GitHub. 4. Vercel deploys. 5. `/admin` > Publish.
