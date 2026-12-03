# Supabase content setup

All site text lives in Supabase so it can be edited without touching code.
If Supabase is unconfigured, paused, or unreachable, the site falls back to
`src/lib/content-defaults.ts` and renders exactly as it does today.

## Tables

| Table | What it holds |
| --- | --- |
| `site_content` | All one-off text, as `key` → `value` rows. The `label` column explains what each key is. |
| `projects` | The Featured Projects list. Uncheck `published` to hide one. |
| `skills` | About-section pills. `category` is `core` or `working`. |
| `marquee_items` | The scrolling strip under the hero. |
| `nav_links` | Header navigation links. |
| `social_links` | The GitHub / LinkedIn buttons in the Contact card. |

Every table has `sort_order` — lower numbers appear first.

## First-time setup

1. Create a project at [supabase.com](https://supabase.com).
2. Dashboard → Settings → API. Copy the **Project URL** and the **anon public** key.
3. Copy `.env.local.example` to `.env.local` and paste both values in.
4. Dashboard → SQL Editor → New query. Paste `schema.sql`, run it.
5. Same place: paste `seed.sql`, run it. This loads the current site content.
6. `npm run dev` and confirm the site looks unchanged — it is now reading from Supabase.
7. Add the same two env vars in Vercel, then redeploy.

## Editing content

Run [`migrate-site-editor.sql`](./migrate-site-editor.sql) after the blog admin
setup migration. Then open **Content** in the admin menu to edit site copy,
images, search metadata, and the lists used for skills and navigation. To upload
images from the editor, apply the project media migration as well.

Dashboard → Table Editor → pick a table → edit a cell → save.

Changes appear on the live site within an hour. To see them immediately, call
the revalidate endpoint:

```
curl -X POST "https://bauworks.space/api/revalidate?secret=YOUR_SECRET"
```

`YOUR_SECRET` is the `REVALIDATE_SECRET` env var. You can also wire this to a
Supabase **Database Webhook** (Dashboard → Database → Webhooks) so saving a row
refreshes the site on its own.

## Keeping the free tier awake

Free Supabase projects pause after 7 days with no database activity.
`.github/workflows/supabase-keepalive.yml` runs a tiny read every 3 days.

Add these GitHub repo secrets (Settings → Secrets and variables → Actions):

- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`

Note: GitHub disables scheduled workflows in repos with no commits for 60 days.
If the repo goes quiet that long, re-enable it from the Actions tab.

## Changing the fallback content

`src/lib/content-defaults.ts` is the in-repo copy. After editing it, run:

```
npm run seed:generate
```

which rewrites `seed.sql` so the two stay in sync.

## Blog admin setup

1. Run [`migrate-blog.sql`](./migrate-blog.sql) once in the Supabase SQL Editor,
   then run [`migrate-admin-setup.sql`](./migrate-admin-setup.sql).
2. In **Authentication → Users**, create or select your email/password user.
   If you create the user manually, select **Auto Confirm User**. Copy the
   user's UUID and generate a private setup code and its hash on your machine.

   ```sh
   node -e 'const {randomBytes, createHash} = require("node:crypto"); const code = randomBytes(16).toString("hex"); console.log("Setup code:", code); console.log("SHA-256 hash:", createHash("sha256").update(code).digest("hex"));'
   ```

   Save the setup code for your first sign-in. Put its SHA-256 hash and the user
   UUID into the SQL Editor to grant and configure the account.

   ```sql
   insert into public.blog_admins (user_id, setup_code_hash)
   values ('REPLACE-WITH-THE-AUTH-USER-UUID', decode('REPLACE-WITH-THE-SHA256-HASH', 'hex'))
   on conflict (user_id) do update set setup_code_hash = excluded.setup_code_hash
   where blog_admins.activated_at is null;
   ```

3. Enable **Cron** under **Integrations** and run [`blog-cron.sql`](./blog-cron.sql)
   in the SQL Editor. The job checks for due posts every minute. The dashboard
   displays publishing times in Philippine time (PHT).
4. Set `OPENAI_API_KEY` locally and in the deployment environment to generate
   drafts. `OPENAI_BLOG_MODEL` can override the defaults of `gpt-5-mini` for
   topic drafts and `gpt-5.4-mini` for website research.
   Drafts can also be written manually.

Sign in at `/admin/login` with your Supabase email and password, then enter the
setup code. The app consumes the code when it activates the account. Later
sign-ins use your password. To sign in with a username, set `ADMIN_LOGIN_USERNAME`
and `ADMIN_LOGIN_EMAIL` on the app, with the email set to the same Supabase user.
Google is optional.

Open `/blog` to verify the public listing. Drafts and scheduled posts stay
private until published. For a scheduling check, schedule a test post a few
minutes ahead and check the public blog after the next Cron run. Use **Unpublish**
in the editor to move it back to draft.

Run [`migrate-blog-menu.sql`](./migrate-blog-menu.sql) after the blog migration.
Re-run it if you applied an earlier version without the redirect setting. Both
switches on `/admin` start off. **Show Blog in menu** adds the public link.
Turn on **Redirect hidden blog to home** to send visitors from `/blog` and post
URLs to `/` while the menu link is hidden.

## Page analytics

Run [`migrate-page-analytics.sql`](./migrate-page-analytics.sql) in Supabase
after the blog admin setup. Open **Analytics** in the admin menu for daily
totals and views per public page over the last 7 or 30 days. Counts start
after setup. The database stores daily counts by URL path in Philippine time.
Tracking uses the existing Supabase connection and does not set cookies or
store visitor identifiers.

## Google sign-in for the admin dashboard

1. Create a **Web application** OAuth client in Google Cloud. Set the authorized
   JavaScript origin to `https://bauworks.space` and copy the **callback URL**
   from the Google provider settings in Supabase into Google's authorized
   redirect URIs. This is typically `https://YOUR-PROJECT-REF.supabase.co/auth/v1/callback`.
2. Enable Google in **Supabase → Authentication → Sign In / Providers** and
   enter the Google Client ID and Client Secret there.
3. In **Supabase → Authentication → URL Configuration**, set the Site URL to
   `https://bauworks.space` and add `https://bauworks.space/admin/auth/callback`
   to **Redirect URLs**. To test on your machine, also add
   `http://localhost:3000/admin/auth/callback` and authorize the corresponding
   localhost origin in your development OAuth client.
4. Set `ADMIN_GOOGLE_AUTH_ENABLED=true` for the app and restart or redeploy it.
   Open `/admin/login` and select **Continue with Google**.

Use the Google account whose email matches your current Supabase admin user.
Supabase can link identities with the same verified email. If the Google
account has its own Supabase user, grant that user's UUID access and configure
its setup code using [Blog admin setup](#blog-admin-setup). Google sign-in uses
the same activation as password sign-in.

See the [Supabase Google provider guide](https://supabase.com/docs/guides/auth/social-sign-in/auth-google)
for Google's consent screen and test-user settings.

## Project editing and image uploads

Run [`migrate-project-media.sql`](./migrate-project-media.sql) after the blog
migration. It adds a thumbnail field to the existing projects table and creates
the `portfolio-media` Storage bucket. Your existing admin account can manage
both projects and blog posts.

Run [`migrate-media-library.sql`](./migrate-media-library.sql) after the project
media and admin setup migrations. It gives active admins access to list images
in the existing bucket. Open **Media** in the admin menu to browse and upload
images, or choose **Choose from media** in an editor to reuse a saved image.

Run [`migrate-media-delete.sql`](./migrate-media-delete.sql) to enable **Delete**
in the media library. The confirmation lists saved posts, projects, and site
content that reference the selected file, including drafts and hidden projects.
Replace a shared image in those locations before deleting it if you want to
preserve the image or link on the site.

Run [`migrate-blog-banners.sql`](./migrate-blog-banners.sql) before deploying the
banner editor. Set a **Post banner** and **Teaser** before publishing or
scheduling. The post displays its banner at the top, and the blog list shows a
thumbnail alongside the teaser.

Open **Projects** from the admin menu to create or edit a project. The optional
logo appears in the project tile. The thumbnail appears in the expanded project
and acts as the tile image when a logo is empty. Select **Show on the portfolio**
to publish the project. In the blog editor, use **Visual** to format the article,
**Markdown** to edit its source, and **Preview** to see how it reads. **Add image**
inserts an uploaded image. With the OpenAI API key set, choose **Post banner** or
**Article content** and generate up to three options at a time. The editor shows
the estimated batch cost. **Save as banner** sets the post's banner, **Save and
insert** adds an article image, and **Save to media** keeps the image for later.
Manual uploads accept JPEG, PNG, and WebP up to 4 MB each.

The bucket serves public portfolio assets. An uploaded image's direct URL is
accessible even if the project or post is still a draft. Removing an image
from an entry leaves the file in Storage so other entries can still use it.

Enter a topic to generate a draft. You can add notes to guide the draft and up
to five public reference URLs, one per line, to enable research. OpenAI searches
the selected websites and adds clickable citations beside relevant sections.
Site-restricted drafts require an OpenAI model that supports both web search
and Structured Outputs.
