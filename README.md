# Event Invitations

Animated, mobile-first digital invitations with a staff admin panel. Each invitation gets its own link that
opens beautifully on phones and shows its own preview when shared on WhatsApp.

The first design is a Telugu wedding invitation: guests tap open carved wooden doors, then scroll through
the muhurtham, a live countdown, the functions, the venue map, a photo gallery, music and WhatsApp RSVP.

## Features

- **Guest invitation:** entrance animation, background music with mute, countdown, add-to-calendar, Google
  Maps, photo gallery, WhatsApp RSVP. Mobile-first, accessible, and respects reduced motion.
- **Admin panel** (`/admin`): create and edit every section, draft → client review → published, private
  preview links for clients, copy or WhatsApp share, duplicate.
- **Uploads (optional):** photos and music to Cloudinary, music from a video's sound, play only part of a
  song, automatic WhatsApp preview images.
- **YouTube song links:** a YouTube video link plays as the background music.

## Tech stack

Vue 3, Vite, Vue Router, Tailwind CSS 4, GSAP, Swiper · Node.js, Express 5, Postgres (Supabase) · Cloudinary
(optional).
JavaScript throughout; tests use Node's built-in test runner.

## Quick start

Requires Node 20.19+ (or 22.12+) and Postgres 14+ (a Supabase project, or any Postgres).

```bash
npm install
cp .env.example .env    # set DATABASE_URL (see Database below)
npm run db:seed         # creates the tables and loads the sample invitation
npm run staff -- create --email you@example.com --name "Your Name"   # first admin; asks for a password
npm run dev             # http://localhost:3000
```

Open `/` for the sample invitation and `/admin` for the admin panel.

## Database

1. In Supabase, open your project → **Connect** → **Session pooler** and copy the URI.
2. Put it in `.env` as `DATABASE_URL=…`, with your database password in place of `[YOUR-PASSWORD]`.
   Percent-encode special characters in the password (`@` → `%40`, `#` → `%23`, `/` → `%2F`).
3. Start the server or run `npm run db:seed`: the tables are created automatically.

The tables live in their own schema, `event_invitations` (change it with `DATABASE_SCHEMA`), so they never
mix with other apps in the same Supabase project. That schema is not exposed through Supabase's Data API, and
row level security is on as a second lock. Use the Session pooler rather than the direct connection, which
needs IPv6.

**Coming from the MongoDB version?** With MongoDB still running, run `npm run db:import-mongo -- --dry-run`
to see what would be copied, then `npm run db:import-mongo`. It only reads MongoDB (`MONGODB_URI` and
`MONGODB_DB`, default local `andhra_wedding`). Invitations keep their ids, so uploaded photos stay linked, and
staff keep their passwords. Anything already in Postgres is skipped, so it is safe to run twice.

## Commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Development server with hot reload (restart after changing `server/`) |
| `npm run build` | Build the frontend into `dist/` |
| `npm run build:vercel` | Build for Vercel (used by Vercel itself; moves the page template out of `dist/`) |
| `npm start` | Production server |
| `npm run db:seed` | Load the sample invitations (`-- --overwrite` replaces existing ones) |
| `npm run db:import-mongo` | One-time copy from the earlier MongoDB version (`-- --dry-run` to preview) |
| `npm run staff -- <command>` | Staff accounts: `create`, `set-password`, `disable`, `enable`, `list` |
| `npm run media:check` | Check the Cloudinary settings without uploading |
| `npm test` | Run the tests (set `TEST_DATABASE_URL` to include database tests) |

## Configuration

Set these in `.env` (see `.env.example`) or in your host's environment. Never commit `.env`: it holds secrets.

| Variable | Default | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | none (required) | Postgres connection string (Supabase Session pooler) |
| `DATABASE_SCHEMA` | `event_invitations` | Schema for this app's tables |
| `PORT`, `HOST` | `3000`, `0.0.0.0` | Where the server listens |
| `PUBLIC_SITE_URL` | request address | Public https address for link previews; set it in production |
| `TRUST_PROXY` | `0` | `1` behind a proxy (Render, Railway, Nginx) |
| `CLOUDINARY_URL` | empty (uploads off) | `cloudinary://<key>:<secret>@<cloud>`, or set `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` and `CLOUDINARY_API_SECRET` |
| `CLOUDINARY_FOLDER` | `wedding-invitations` | Upload folder |
| `CLOUDINARY_FOLDER_MODE` | detected | `dynamic` or `fixed`; only if `media:check` asks for it |

## Admin workflow

1. **New invitation:** enter the names, muhurtham and time zone; a link is suggested.
2. **Edit:** each section has its own card. Upload photos and music, or paste web addresses.
3. **Client review:** send the private preview link by copy or WhatsApp.
4. **Publish:** the invitation link goes live. Unpublish or archive at any time.

Only the team has accounts; clients review through the preview link. Editors can do everything except
delete; admins can also delete. Accounts are created with `npm run staff`.

## Uploads (optional)

1. In Cloudinary, open **Settings → API Keys** and copy the **API environment variable**.
2. Add it to `.env` as `CLOUDINARY_URL=…`.
3. Run `npm run media:check`, then restart the server.

Limits: photos 10 MB (resized in the browser first), music 15 MB, videos 40 MB. Use only music you have the
rights to.

**YouTube song links:** paste a YouTube video link as the music address and it plays behind the usual music
button, with nothing of YouTube shown. Keep in mind:

- YouTube's rules for websites ask for a visible player, so YouTube could stop this. An uploaded file is the
  dependable choice.
- Some browsers may refuse to start it (iPhones are untested); the music button then hides.
- Videos whose owner blocks other websites do not play. Some also refuse on IP addresses such as
  `http://192.168…`; use `localhost` or a domain name.
- YouTube may play an ad first.

## Project structure

```
api/            Vercel entry point (see vercel.json)
server/         Express server
  routes/       Guest API, admin API and HTML pages
  lib/          Content rules, security, media and YouTube helpers
  repositories/ Database queries
  seed/         Sample invitation
  test/         Tests
src/            Vue app
  admin/        Admin panel (loaded only on /admin)
  components/   Entrance, invitation sections, gallery, music
  composables/  Music players, countdown, scroll effects
public/         Placeholder images and music
scripts/        Placeholder generators
```

## Deployment

### Vercel

`vercel.json` is ready: Vercel's CDN serves the built files, and one serverless function (`api/index.js`)
runs the server for pages and the API.

1. In Vercel, **Add New → Project** and import the GitHub repository. Keep the settings from `vercel.json`
   (no framework preset; build `npm run build:vercel`; output `dist`).
2. Under **Environment Variables**, add:
   - `DATABASE_URL`: the Supabase **Transaction pooler** URI (same as the Session pooler one, but port
     `6543`), the pooler meant for serverless.
   - `CLOUDINARY_URL` (or the three `CLOUDINARY_*` values) for uploads.
   - `PUBLIC_SITE_URL` only for a custom domain; otherwise the production address is used automatically.
3. Deploy. Functions run in London (`lhr1` in `vercel.json`), next to a Supabase project in `eu-west-2`;
   change it if your database is elsewhere.
4. Create staff accounts from your computer with `npm run staff -- create …` while `.env` points at the
   same database.

Vercel's Hobby plan is for non-commercial use only; invitations made for paying clients need the Pro plan.

### Other hosts

Any host that runs a long-lived Node process works too (Render, Railway, Fly.io, a VPS):

1. Build with `npm ci && npm run build`, start with `npm start`.
2. Set `DATABASE_URL` (Session pooler), `PUBLIC_SITE_URL`, `TRUST_PROXY=1` behind a proxy, and
   `CLOUDINARY_URL` for uploads.
3. Point the health check at `GET /api/health`.

Serve the site over https. Supabase's free plan pauses a project after about a week without activity, and
invitations stop opening until it is restored from the dashboard; use a paid plan for live invitations.

## Known limitations

- Only wedding invitations so far; other events (housewarming, birthday and more) are planned.
- Cloudinary uploads were tested against a simulation; upload one real photo to confirm.
- The Vercel set-up was tested with a local stand-in for Vercel, not on Vercel itself.
- On Vercel, the limit on repeated wrong passwords is kept per server instance, so it is looser.
- A replaced photo stays in Cloudinary until its invitation is deleted.
- There is no staff-management screen yet; use `npm run staff`.
- The sample photos, music and WhatsApp numbers are placeholders. The bundled music is an original
  synthesised tune.

## Roadmap

Staff management, automatic archiving, saving RSVPs, theme variants and more event types.
