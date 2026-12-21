# Ishraq Sharaf Nafi: Portfolio website

Pages: **Home** (clock, calendar, stats), **Achievement Wall**, **Experience**, **About & Education**, **Contact**, and a private **Admin** at `/admin`.
Made with plain HTML/CSS/JavaScript. Supabase stores the data and files. Vercel shows the website. GitHub keeps the code.

You can do everything below from an Android phone (use Chrome, tap the menu and choose "Desktop site" if a page looks cramped).

---

## A. Already have the earlier version running? (shortest path)

1. **Supabase** > SQL Editor > New query > paste all of `supabase/schema.sql` > **Run**.
   This only *adds* things. Your certificates, achievements, photo, admin account and files are kept.
2. **GitHub**: replace the old files with the new ones from this folder (see "Updating GitHub" below).
   Keep your own `config.js` values (or paste them again, step B4).
3. Wait about a minute for Vercel to redeploy. Open your site, then `/admin`, sign in as before.

## B. First-time setup

1. **Supabase**: create a free project at supabase.com.
2. **SQL Editor** > New query > paste all of `supabase/schema.sql` > **Run**.
3. **Authentication > Users > Add user**: your email and a strong password (tick "Auto confirm").
   Then **Authentication > Sign In / Providers**: turn **OFF** "Allow new users to sign up".
   Back in the SQL Editor run this (use your own email):
   `insert into admins(user_id) select id from auth.users where email='YOUR_EMAIL' on conflict do nothing;`
4. **Project Settings > API**: copy the **Project URL** and the **anon public** key. Open `config.js`, paste them between the quotes. Never use the `service_role` key.
5. **GitHub**: create a repository and upload all files from this folder.
6. **Vercel**: Add New > Project > pick your repository > **Deploy**. No settings needed.
7. Open `https://your-name.vercel.app/admin`, sign in, and go to **Publish > Publish website**.
   (Until you publish, visitors see "Coming soon". You can still preview while signed in.)

### Updating GitHub from your phone
Open the repository on github.com > **Add file > Upload files** > choose files (folders keep their paths if you upload the whole folder from a file manager, or edit one file at a time with the pencil icon) > **Commit changes**. Vercel redeploys by itself.

### Optional: use Vercel settings instead of editing config.js
In Vercel > Settings > Environment Variables add `SUPABASE_URL`, `SUPABASE_ANON_KEY` and `SITE_URL` (your site address). The build then fills in config.js, the sitemap and the link-preview addresses for you. See `.env.example`.

---

## Using the admin (`/admin`)

| Tab | What it does |
|---|---|
| Overview | Counts and shortcuts |
| Certificates | Pick several photos/PDFs from your phone gallery at once, set organization, category, date. Edit, replace the file, mark as featured, delete (asks first). The public Achievement Wall updates by itself (when someone opens it, and every minute). |
| Experience | Leadership, Campus Ambassador, Volunteering, Organizational Involvement, Projects, Professional Experience, Activities & Recognitions. Optional logo and "featured" star. |
| Achievements | Awards shown on the wall. "Featured" ones also appear on Home. |
| Content | Name, tagline, introduction, about, education, skills, interests, goals, aspirations, email, phone, location, LinkedIn, Facebook, other links, profile photo. |
| Stats & sections | Edit the Home numbers (4 / 8 / 70+). Tick "count automatically" on a row to use the real number of certificates. Hide any section. |
| Publish | Publish / unpublish the website, change password. |

Limits: certificates JPG, PNG, WebP or PDF up to 10 MB each. Profile photo and logos JPG, PNG or WebP up to 5 MB.

## Good to know
- The clock and calendar use your phone's browser with the **Asia/Dhaka** time zone. No outside service is used.
- Unpublishing hides all database content from visitors. A file's direct link still works if someone already saved it.
- Your photo shows in its natural proportions (never cropped).
- If a page says "Setup needed", `config.js` still has the placeholder text.
- Forgot your password? Supabase > Authentication > Users > your user > Send password recovery.
