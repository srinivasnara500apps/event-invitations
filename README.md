# Event Invitations

An interactive, mobile-first Telugu wedding invitation. Guests tap open a pair of carved wooden doors,
decorated with a mango-leaf thoranam, marigold strings and lit diyas, and enter a scrolling subhalekha with
music, a live countdown, the wedding functions, the venue map, a photo gallery and WhatsApp RSVP.

Each couple gets their own link, such as `/sai-krishna-weds-sri-lakshmi`. A Node.js server serves the
invitation pages, a small read-only guest API and a staff-only admin panel at `/admin`. It stores each wedding
as one record in MongoDB, and when a link is shared on WhatsApp the preview shows that couple's names and image.
The team creates and edits invitations in the admin panel, sends the client a private preview link, and
publishes when the client approves.

| Phase | Status | Scope |
| --- | --- | --- |
| 1 | Done | The guest-facing invitation (frontend) |
| 2 | Done | Node server, MongoDB, guest API, per-couple link previews |
| 3a | Done | Staff admin panel: sign-in, wedding list, create and edit every section, draft → client review → published, private preview links, copy / WhatsApp share, duplicate |
| 3b | Done | Photo and music uploads to Cloudinary (resized for guests, cleaned up on delete), automatic link-preview cards, Content-Security-Policy |
| 4 | Planned | Staff management, automatic archiving, saving RSVPs, theme variants |

## Quick start

Requires Node `^20.19.0` or `>=22.12.0`, and MongoDB 7 or newer. The database can be local, or the free tier
of MongoDB Atlas.

```bash
npm install
cp .env.example .env     # then set MONGODB_URI if your database is not on localhost
npm run db:seed          # loads the sample wedding into the database
npm run staff -- create --email you@example.com --name "Your Name"   # first admin account; asks for a password
npm run dev              # http://localhost:3000 (also on your LAN, to try it on a phone)
```

The site root redirects to the sample invitation: `/sai-krishna-weds-sri-lakshmi`. The admin panel is at
`/admin`.

To run MongoDB locally, install MongoDB Community Server, or use Docker:
`docker run -d -p 27017:27017 --name wedding-mongo mongo:8`.

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server: API, pages and Vite hot reload on one port. Restart it after changing files in `server/`. |
| `npm run build` | Builds the frontend into `dist/` |
| `npm start` | Production server: serves `dist/` and the API. Requires `MONGODB_URI`. |
| `npm run db:seed` | Adds the weddings in `server/seed/weddings/` that are not in the database yet |
| `npm run db:seed -- --overwrite` | Same, but also replaces existing weddings with the seed files |
| `npm run staff -- <command>` | Staff accounts: `create`, `set-password`, `disable`, `enable`, `list` (see [Staff accounts](#staff-accounts)) |
| `npm run media:check` | Checks the Cloudinary settings in `.env` without uploading anything (see [Photo and music uploads](#photo-and-music-uploads-cloudinary)) |
| `npm test` | Server tests and the admin panel's date and form helpers. Add `TEST_MONGODB_URI=mongodb://127.0.0.1:27017` to also test the real database queries and the admin API (in a temporary database that is dropped afterwards). |
| `npm run generate:images` / `generate:audio` | Regenerate the placeholder artwork and music |

## Configuration

Set these in `.env` locally, or in your hosting platform's environment. Real environment variables take
precedence over `.env`.

| Variable | Default | Purpose |
| --- | --- | --- |
| `MONGODB_URI` | `mongodb://127.0.0.1:27017` in development; **required** in production | Database connection string |
| `MONGODB_DB` | `andhra_wedding` | Database name |
| `PORT`, `HOST` | `3000`, `0.0.0.0` | Where the server listens |
| `PUBLIC_SITE_URL` | (request address) | Public address, e.g. `https://invites.example.com`. Used for absolute links in link previews and for the links staff copy in the admin panel. With `https`, the admin cookie is marked `Secure`. Set it in production. |
| `TRUST_PROXY` | `0` | Set to `1` behind a proxy or load balancer (Render, Railway, Nginx), so the server sees the original `https` address |
| `CLOUDINARY_URL` | (empty: uploads off) | Turns on photo and music uploads. Copy the "API environment variable" from the Cloudinary dashboard: `cloudinary://<api key>:<api secret>@<cloud name>`. `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` and `CLOUDINARY_API_SECRET` work instead. |
| `CLOUDINARY_FOLDER` | `wedding-invitations` | Cloudinary folder for uploads; each wedding gets a sub-folder |
| `CLOUDINARY_FOLDER_MODE` | (asked from Cloudinary) | `dynamic` or `fixed`. Only needed if `npm run media:check` says Cloudinary did not report it |

## Tech stack

- **Frontend:** Vue 3 (Composition API, `<script setup>`), Vite 8, Vue Router 5, Tailwind CSS 4, GSAP 3 +
  ScrollTrigger, Swiper 14.
- **Server:** Node.js with Express 5 and the official MongoDB driver. `compression` gzips responses in
  production.
- **Tests:** Node's built-in test runner.

Everything is written in JavaScript.

## Project structure

```
server/
  index.js                     Entry point: dev mode (Vite inside Express) or production (serves dist/)
  app.js                       Express app: security headers, API, static files, pages, error handling
  config.js                    Reads and validates environment variables
  db.js                        MongoDB connection, indexes, error classification
  routes/api.js                Guest API: GET /api/weddings/:slug, GET /api/preview/:token, GET /api/health
  routes/admin.js              Staff API under /api/admin: sign-in, weddings, status, preview links, upload signatures
  routes/pages.js              Serves the app's HTML, with each couple's link preview and data in it
  repositories/                weddingRepository and staffRepository: the only code that queries the database
  lib/                         Content rules (schema.js, weddingContent.js), slugs, passwords, rate limits, link-preview tags
  lib/cloudinary.js            Cloudinary without its SDK: upload signatures, listing and deleting files
  lib/mediaUrl.js              Cloudinary addresses: resized copies and link-preview cards (shared with the frontend)
  lib/musicUrl.js              Music addresses: a video's sound as MP3, cutting to start/end times, song-site warnings (admin panel)
  lib/youTube.js               YouTube song links: the video and its start time, and the player address for the editor (shared with the frontend)
  lib/weddingMedia.js          Removes a deleted wedding's uploaded files, keeping those another wedding shows
  lib/contentSecurityPolicy.js The Content-Security-Policy sent with every page
  seed/weddings/               Sample wedding(s) for npm run db:seed
  scripts/                     The seed, staff-account and media:check commands
  test/                        Server tests
src/
  admin/                       The admin panel, loaded only on /admin (guests never download it)
    views/                     Sign-in, wedding list, new wedding, wedding editor
    editor/                    Editor sections (status and links, couple, functions, venue, photos…)
    fields/                    Form fields addressed by path (text, lines, date-time in the venue's zone, lists,
                               photo and music fields with uploads)
    components/, utils/        Dialog, toasts, link cards, upload controls; time-zone, slug, clipboard and upload helpers
    api.js, session.js         Staff API client and the signed-in state
    uploads.js                 The editor's uploads: queue (3 at a time), progress, cancel, retry
  config/app.config.js         App-level settings (API base, default slug, petal count, RSVP limits, music fade)
  services/weddingService.js   getWeddingBySlug() and getWeddingPreview(): embedded data or API, plus normalisation
  composables/                 useWedding, useAudioPlayer, useYouTubePlayer, useCountdown, useScrollReveal, useScrollLock, useDocumentMeta
  utils/                       Dates (IST-aware), Maps/WhatsApp/Calendar links, RSVP message, GSAP registration
  router/                      / → default slug, /admin/*, /preview/:token, /:slug → invitation, else not found
  views/                       InvitationView, PreviewView (client review link), NotFoundView
  components/
    entrance/                  EntranceScreen, WoodenDoor, MangoLeafToran, MarigoldGarland, BrassDiya
    invitation/                WeddingInvitation (orchestrator) and one component per section
    gallery/                   PhotoGallery (Swiper carousel) and ImageLightbox (full-screen viewer)
    music/                     BackgroundMusic (floating play/pause + mute)
    ui/                        Shared pieces: GaneshaArt, SectionHeading, SafeImage, PetalShower, icons, ornaments
  styles/main.css              Tailwind theme tokens (ivory, maroon, antique gold) and shared component classes
public/
  images/sample/               Placeholder artwork, including the sample link-preview card
  audio/                       Placeholder music (generated)
scripts/                       Generators for the placeholder images and music
```

## How a guest's request is handled

1. The guest opens `/sai-krishna-weds-sri-lakshmi` from WhatsApp.
2. The server looks up the **published** wedding with that slug. It returns the app's HTML with:
   - that couple's title, description and share image, for link previews;
   - the invitation data itself, embedded as JSON (safely escaped).

   Unknown, draft and archived weddings get a 404 with generic tags.
3. The app reads the embedded data, so the first load needs no second request. In-app navigation, or a page
   that arrived without data, uses `GET /api/weddings/:slug` instead.
4. `normalizeWedding()` fills defaults, and the invitation renders behind the closed doors.
5. When the guest taps, the entrance emits `open-start` **inside the tap**. Music starts then, because iOS
   only allows audio from a user gesture. Petals fall, `reveal` fires at the golden-light peak, and `opened`
   removes the entrance.

Sections render only when their data exists, so an invitation without a gallery or RSVP contacts simply
omits those sections.

## Admin panel

Staff sign in at `/admin`. Only the team has accounts; clients never sign in. They review through a private
preview link.

### Workflow

| Status | Who can see it | Typical next step |
| --- | --- | --- |
| Draft | The team, and anyone with the preview link | Fill in the details, then **Send for client review** |
| Client review | Same as draft; the client checks it through the preview link | **Publish** when the client approves, or **Back to draft** |
| Published | Everyone with the invitation link | **Unpublish** (back to draft) to take it offline |
| Archived | Nobody; both links stop working | **Restore as draft** |

1. **New wedding:** enter the names, the muhurtham and the venue's time zone. A link is suggested from the
   names and checked while you type. You can add a short private code so the link is hard to guess. The
   wedding starts as a draft with the traditional texts (slokam, blessings, closing) already filled in.
2. **Edit:** every section of the invitation has its own card, reachable from the section list. Photos and
   music can be uploaded (see below) or entered as web addresses. Times are entered as the venue's clock reads,
   whatever the time zone of the computer used. Changing the time zone keeps them as typed.
3. **Share for review:** copy the **client preview link** or send it on WhatsApp. It shows exactly what guests
   will see, with a small "Preview" notice. **Replace link** issues a new one and stops the old one at once.
4. **Publish:** the invitation link goes live. The link name is locked while published, because it may already
   be shared; unpublish first to change it.

**Duplicate** starts a new draft from a copy of the content, without the client's details. **Delete** is for
admins only and needs the link name typed to confirm; archiving is the safer choice.

**Safety nets:**
- Unsaved changes are flagged in the toolbar and tab title, and leaving the page asks first. `Ctrl+S` / `⌘S`
  saves.
- If two people edit the same wedding, the second save is stopped. They choose to load the other version or
  save theirs over it.
- If the session ends while editing, the page stays open with its changes. Sign in again in another tab, then
  save.
- Problems found when saving are listed at the top, each linking to its field.

### Staff accounts

Accounts are managed from the command line on the server, so the first admin never needs a sign-up page:

```bash
npm run staff -- create --email you@example.com --name "Your Name"            # first account: admin
npm run staff -- create --email teammate@example.com --name "Teammate"        # later accounts: editor
npm run staff -- create --email lead@example.com --name "Lead" --role admin
npm run staff -- set-password --email you@example.com                          # also signs out everywhere
npm run staff -- disable --email teammate@example.com                          # signs out immediately
npm run staff -- enable --email teammate@example.com
npm run staff -- list
```

The command asks for the password without showing it (at least 10 characters). It uses the same
`MONGODB_URI` / `MONGODB_DB` as the server. **Editors** can do everything except delete weddings;
**admins** can also delete.

### How the admin panel is protected

- Passwords are hashed with scrypt; sign-in answers are the same for unknown emails and wrong passwords.
- Repeated failures are slowed down: 20 attempts per address and 8 per account in 15 minutes.
- The session is a random token in an `HttpOnly`, `SameSite=Strict` cookie, limited to `/api/admin`. Only its
  hash is stored. It lasts 7 days from the last use, and signing out ends it on the server.
- Changes are only accepted from the site's own pages (`Origin` check).
- Every save is checked against the same content rules on the server. Unknown fields are dropped, so nothing
  unexpected can be stored.
- Admin and preview pages are not indexed and cannot be shown inside other sites' frames.
- The admin code and styles are separate files that only `/admin` loads.
- Uploads need a signature from the server for each wedding. It fixes the folder and the accepted file types,
  and expires after an hour. The Cloudinary secret never leaves the server.

## Photo and music uploads (Cloudinary)

Uploads are optional. Without Cloudinary settings the panel works as before: photos and music are entered as
web addresses, and the editor says uploads are not set up.

### Turning them on

1. Create a Cloudinary account (the free plan is enough to start).
2. In the Cloudinary dashboard, open **Settings → API Keys** and copy the **API environment variable**. It looks
   like `cloudinary://<api key>:<api secret>@<cloud name>`; reveal the secret before copying.
3. Add it to `.env` as `CLOUDINARY_URL=…`. Keep `.env` private: it holds the secret.
4. Run `npm run media:check`. It confirms the keys work and shows the account's folder mode, without
   uploading anything.
5. Restart the server. It logs `Uploads: on (Cloudinary cloud "…")`.

### What staff can do

- **Photos:** every photo field (groom, bride, link-preview image, each gallery photo) has **Upload** and
  accepts a dropped file. The gallery also takes many photos at once, as one new row per photo.
- **Music:** upload an MP3 or M4A file and listen to it in the editor. The file name becomes the track name if
  none is set (not a phone's own name such as `IMG_2041.MOV`). Use only music you have the rights to use.
- **Music from a video:** **Use a video's sound** uploads a video (MP4, MOV, M4V or WebM, up to 40 MB), and
  the invitation plays only its sound. The video stays in Cloudinary; the music address asks for it as MP3,
  which Cloudinary makes the first time it is played. Use the couple's own videos or music you have the
  rights to.
- **A YouTube song link:** paste a YouTube video link (`youtu.be/…`, `youtube.com/watch?v=…`, Shorts; a `t=`
  start time is kept) as the music address. Guests hear it like an uploaded song: it starts when they open
  the invitation, repeats, and the usual music button pauses and mutes it. Nothing of YouTube is shown on
  the invitation; the song plays through YouTube's privacy-enhanced player (`youtube-nocookie.com`) kept
  out of sight, driven by YouTube's IFrame Player API. The editor shows the player so staff can check the
  video plays on other websites. Things to know:
  - **YouTube's rules:** YouTube's rules for websites ask for a visible player of at least 200 × 200 pixels
    and forbid background players, so YouTube could stop such videos playing on this site. The team chose
    this knowingly; an uploaded file is the dependable choice.
  - **Some browsers refuse:** if a browser will not let the hidden player start (tested: Chrome's strictest
    autoplay setting; iPhones could not be tested), the guest is asked to tap the music button, and if that
    does not start it either, the button disappears: no music, but no dead button.
  - **Unavailable videos:** if the video's owner does not allow it on other websites, or it was removed, the
    music button disappears. Some videos also refuse when the invitation is opened by an IP number (such as
    `http://192.168…:3000` on a phone) and play at a web address (`localhost`, a `.local` computer name, or
    the real domain).
  - **Ads:** YouTube may play an ad before the song.
  Links to JioSaavn, Spotify, Instagram, Gaana and similar sites are saved too, but they have no player
  other websites can use, so the editor warns that guests will not hear them.
- **Playing only part of it:** for uploaded music (or a video's sound), **Play from** and **Stop at**
  (minutes and seconds, such as `0:45`) cut it to the part that should play; the invitation repeats that
  part. The times are kept in the music address (`…/video/upload/so_45,eo_120/…`), so nothing else changes.
- Large photos are made smaller in the browser before uploading (at most 2560 pixels on the longer side, as
  JPEG). Redrawing them also leaves out hidden details phones store in photos, such as where a photo was
  taken. HEIC photos that the browser cannot redraw are uploaded as they are and converted by Cloudinary.
- Limits: photos up to 10 MB after resizing, music up to 15 MB, videos up to 40 MB (the largest Cloudinary's
  free plan converts on request). Files are checked before uploading.
- Three files upload at a time, each with progress and **Cancel**. A failed upload says why and offers
  **Try again**. Saving, status changes and copies wait until uploads finish; leaving the page asks first.

### How the files are used

- Files are stored in Cloudinary under `wedding-invitations/<wedding id>/`, keeping their own names.
- Guests get resized copies in modern formats from Cloudinary: about 720 pixels wide for portraits, 900 for
  gallery slides and 2000 in the full-screen viewer. The stored originals are untouched.
- **Link previews:** an uploaded link-preview image is cropped to the 1200 × 630 card WhatsApp shows, centred
  on faces. Without one, the first uploaded couple photo from the gallery is used (then any gallery photo,
  then a portrait).
- **Deleting a wedding** also deletes its uploaded files, including uploads that were never saved. Files
  another wedding still shows (a duplicated wedding shares the original's photos) are kept, and nothing
  outside the app's folder is touched. If Cloudinary cannot be reached, the wedding is still deleted and the
  admin is told which files remain.
- The server works with both kinds of Cloudinary account: "dynamic folders" (accounts created since June 2024)
  and the older "fixed folders". It asks Cloudinary which one the account uses the first time someone uploads.

## Wedding records

Each wedding is one document in the `weddings` collection:

```js
{
  slug: 'sai-krishna-weds-sri-lakshmi',   // the link; unique (enforced by an index), lower-case words and hyphens
  status: 'published',                     // draft | review | published | archived; only published ones are public
  content: { ... },                        // everything the invitation shows
  client: { name, phone, email },          // internal, never sent to guests
  notes: '...',                            // internal
  previewToken: '...',                     // the private preview link (/preview/<token>)
  revision: 7,                             // increases on every change; stops two people overwriting each other
  createdAt, updatedAt, publishedAt, createdBy, updatedBy
}
```

Guests receive only `content` plus the slug. Anything else on the record never leaves the server. Some slugs
are reserved for the site itself, such as `admin`, `api` and `preview` (see `server/lib/slug.js`). Staff
accounts live in `staff` and sign-in sessions in `sessions`; expired sessions are removed by MongoDB itself.

The main `content` fields:

| Field | Purpose |
| --- | --- |
| `locale`, `timeZone`, `timeZoneLabel` | Formatting, and the zone every time is shown in (e.g. `Asia/Kolkata`, `IST`) |
| `meta` | Tab and link-preview `title` and `description`, plus `image` (`src`, `width`, `height`, `alt`): a JPEG or PNG of about 1200×630 and under 300 KB. WhatsApp does not show SVG previews. |
| `entrance` | Telugu welcome, heading and call to action on the doors |
| `blessings`, `slokam` | Ganesha invocation and the Telugu slokam (one line per pada), transliteration and meaning |
| `invitation` | శుభలేఖ heading and introduction |
| `groom`, `bride` | Prefix, `displayName` (required), English/Telugu names, qualification, profession, parents, grandparents, hometown, `photo` |
| `muhurtham` | `datetime` (required, ISO 8601 **with offset**, e.g. `2027-02-26T10:42:00+05:30`), duration, lagnam, samvatsaram, ritual, note, Mangalyam mantra |
| `functions[]` | `name`, `nameTelugu`, `icon` (`turmeric`, `henna`, `umbrella`, `kalash`, `diya`), `start`, `end`, `venue`, `description`, `dressCode`, `highlight` |
| `venue` | Name, address lines, landmark, `coordinates` and optional `mapsUrl` / `directionsUrl` / `mapEmbedUrl` overrides |
| `gallery[]` | `src` (optional `thumb`), `alt`, `caption`, `category` (`couple`, `bride`, `groom`, `prewedding`, `family`), `width`, `height` |
| `familyMessage` | Message, host families and compliments line |
| `rsvp` | Message, deadline and `contacts[]` with WhatsApp numbers (country code, digits only) |
| `closing` | Telugu closing blessing, translation, sign-off and hashtag |
| `music` | `src`, `title`, `volume` |

### Adding a wedding

Use the admin panel (`/admin` → **New wedding**). Seed files still work for sample data: copy
`server/seed/weddings/sai-krishna-weds-sri-lakshmi.js`, change the `slug` and `content`, and run
`npm run db:seed`. The command checks every file against the same rules as the admin panel, and writes nothing
if any file is invalid.

### Replacing the sample photos and music

- **Photos:** upload them in the admin panel, or change the `src` values. Local files under `public/` and
  absolute URLs both work. Keep `width` and `height` accurate so the layout doesn't shift while images load. Portraits
  display at 4:5 and gallery slides crop to 4:5.
- **Link-preview image:** set `meta.image` (uploaded images are cropped automatically). The sample card `public/images/sample/share-card.jpg` was rendered
  from HTML in a headless browser.
- **Music:** upload a track you are licensed to use (MP3 or AAC), or set `music.src` to its address. An
  address from another website must be an `https://` link to the audio file itself, or a YouTube video link
  (played through YouTube's hidden player; see above). Pages of JioSaavn, Spotify and similar sites do not play.
  Uploading is more reliable: the other site may block
  outside use, move the file or go offline. Photos and music must use `https://` addresses. The bundled file is an original
  placeholder (a melody in Raga Mohanam over a tanpura drone) synthesised by
  `scripts/generate-placeholder-audio.mjs`. It contains no third-party recordings.

## Server behaviour

- **Status codes:** an invitation link gets 200, or 404 when the wedding is unknown or unpublished. A preview
  link works while the wedding is a draft, in review or published, and gets 404 once archived or replaced. A
  missing file gets a plain-text 404, never the HTML page. If the database is unreachable, pages and the API
  answer 503 with `Retry-After`, the app shows its "Try again" screen, and the server reconnects by itself
  once the database is back.
- **Caching:** built JS/CSS (content-hashed) are cached for a year. Pages and API responses use
  `no-cache`, so edits reach guests on their next visit.
- **Privacy:** invitation pages and the API send `noindex, nofollow`, so search engines don't index family
  details. `Referrer-Policy` keeps the invitation link out of requests to Maps and WhatsApp.
- **Security:** values from the database are HTML-escaped in the page head, and the embedded JSON cannot close
  its `<script>` element. Connection strings are never logged with their password.
- **Content-Security-Policy:** every page tells the browser to run only the site's own scripts. It may also
  load Google Fonts, Google Maps frames, YouTube's player (`www.youtube-nocookie.com`) and its script (`www.youtube.com`), images and music from any https address (staff can paste addresses),
  and send uploads only to Cloudinary. Admin and preview pages also refuse to be framed. Development mode
  additionally allows Vite's hot-reload connection.
- **Start-up and shutdown:** the server checks the database connection and indexes before accepting traffic,
  and exits with a clear message if it cannot connect. On `SIGTERM` or `SIGINT` it finishes open requests,
  then closes the database connection.

## Frontend behaviour

- **Music:** one `HTMLAudioElement` per invitation, looping. It never restarts on scroll, pauses while the tab
  or app is in the background and resumes on return, and is released on unmount. If the file is missing,
  the control hides itself instead of showing dead buttons. A YouTube song link uses the same control with
  `useYouTubePlayer` instead: YouTube's script and player load (out of sight) only for such invitations,
  before the guest taps, so the tap that opens the invitation can start the song. A start counts once the
  song has kept playing for a second; if the browser refuses, the guest is asked to tap, and after a second
  refusal the control hides itself and YouTube is paused.
- **Loading:** if the API is slow, a loading screen shows. Errors, and requests that take longer than 20
  seconds, show "Try again". Leaving the page cancels any request in flight.
- **Animations:** every GSAP tween and ScrollTrigger is created inside a `gsap.context()` or
  `gsap.matchMedia()` scoped to its component and reverted on unmount.
- **Reduced motion:** with `prefers-reduced-motion: reduce`, the doors simply fade, no petals fall, and all
  content is visible without scroll animations.
- **Performance:** the gallery (and Swiper) loads as a separate chunk, images lazy-load, idle entrance
  decorations pause while the doors open, and uploaded photos are served resized by Cloudinary.
- **Accessibility:** semantic sections and headings, a real `<button>` for the entrance, `inert` content behind
  the doors, focus management in the lightbox, labelled controls, and 16px+ form inputs (prevents iOS zoom).

## Deployment

Deploy as a single Node service, on any host that runs a long-lived Node process (Render, Railway, Fly.io, a VPS):

1. Build: `npm ci && npm run build`
2. Start: `npm start`
3. Set the environment:
   - `MONGODB_URI` (e.g. MongoDB Atlas);
   - `PUBLIC_SITE_URL` (your https address);
   - `TRUST_PROXY=1` if the host puts a proxy in front;
   - `PORT` if the host assigns one;
   - `CLOUDINARY_URL` for uploads (check it with `npm run media:check`).
4. Point the host's health check at `GET /api/health`.
5. Create the first admin account against the production database:
   `npm run staff -- create --email you@example.com --name "Your Name"` (from a shell with the same
   `MONGODB_URI`).
6. Run `npm run db:seed` once against the production database only if you want the sample wedding there.

Serve the site over https in production: the admin cookie is then marked `Secure`, and browsers only allow the
clipboard on secure pages. On plain http (e.g. a LAN address) the panel falls back to an older copy method.

The pages are generated per request, so static-only hosts (Netlify or Vercel static) are not suitable.

## Known limitations

- Uploads were tested against a simulated Cloudinary (signatures, responses and delivery), not the real
  service. After adding real keys, upload one photo and check it appears under `wedding-invitations/` in the
  Cloudinary Media Library.
- A photo that is replaced or removed stays in Cloudinary until its wedding is deleted.
- Music from a video was also tested only against the simulation, which cannot check real sound. After the
  first real video, press play in the editor. Cloudinary makes each new cut (new **Play from** / **Stop at**
  times) from the video again, which counts toward the plan's monthly transformation allowance. Videos over
  40 MB need a paid Cloudinary plan for this, so the panel refuses them. A video without sound gives music
  that does not play; the editor then shows a warning.
- Files moved or renamed by hand in Cloudinary's Media Library may not be found when their wedding is deleted.
- Staff accounts are managed with `npm run staff`; there is no staff-management screen yet (Phase 4).
- Sign-in rate limits are kept in memory, so they reset when the server restarts and are per server process.
- Only the latest version of a wedding is kept, with who changed it last; there is no change history.
- Link previews were checked in the HTML, not in the WhatsApp app. WhatsApp can only fetch a public https
  address, and it caches previews per link, so later edits may take time to appear in a preview there.
- If the database goes down, guests wait about 10 seconds before the "Try again" screen: 5 seconds for the
  page and 5 for the app's own attempt.
- Photos and music are placeholders. The sample WhatsApp numbers are intentionally invalid.
- The Telugu calendar details (samvatsaram, lagnam) in the sample are illustrative; confirm real values
  with the family's purohit.
- The map preview uses Google's keyless embed URL; production use may prefer the Maps Embed API with a key.
- The Content-Security-Policy allows images and music from any https address, because staff may paste
  addresses from other sites. Scripts are limited to the site itself.
