# dm-mamun.github.io

Personal portfolio of **Md. Mamun Ahmed** — Electrical & Electronic Engineer (robotics, embedded systems, automation).
Plain HTML, CSS and ES modules. Content is loaded live from Firebase Firestore and edited from `/admin.html`.

## Structure

```
/                      Home  (hero, stats, previews of projects / blog / research)
/about/                About me
/services/             What I do
/projects/             Projects list      → /projects/item.html?id=…
/research/             Research list      → /research/item.html?id=…
/certificates/         Certificates list  → /certificates/item.html?id=…
/blog/                 Blog list          → /blog/item.html?id=…
/press/                Media coverage (cards link straight to the article)
/gallery/              Photo gallery with lightbox
/experience/           Experience & education timeline
/skills/               Skills
/achievements/         Achievements & activities
/testimonials/         Testimonials
/contact/              Contact details + message form
/admin.html            Control panel (Firebase email/password login)
/404.html              Not found
/page.html             Legacy redirect for old ?c=…&id=… links
```

## Design

A technical/engineering system rather than a generic template: one accent colour, monospace for all data
(dates, tags, stats, labels), 1px rules instead of shadows, 6px corners, and a faint graph-paper grid behind
the page. Section headings on the home page are numbered through a CSS counter. **No web fonts are loaded** —
Inter and a monospace face are used if present locally, with system fallbacks, so the design costs nothing in
network time.

Items with no cover image get a generated circuit-trace plate (`coverSVG` in `lib.js`), derived deterministically
from the title, drawn in the theme's own colours. Add a real image in the admin panel and it replaces the plate.

Shared files: `lib.js` (Firebase + data + cache + rendering helpers), `ui.js` (shared header/footer and page renderers),
`style.css`, `data.js` (Firebase config + default content — generated nav/footer read from it).

Every page is a thin HTML shell that calls one function from `ui.js`, so the nav, footer and card styling live in one place.

## Speed

* **Per-page loading** — a page only reads what it shows. The old single page pulled six collections on every visit; the new home page reads the main document plus three small `orderBy(ts) + limit()` queries.
* **Stale-while-revalidate cache** — every fetch is cached in `sessionStorage`. Going back to a page you already visited renders instantly from cache, then quietly refreshes if the data changed.
* **Firebase Auth is no longer loaded on public pages** — only `firebase-app` + `firebase-firestore`. Auth loads on `admin.html` only.
* `preconnect` to Firebase hosts, `modulepreload` for the three modules, `content-visibility` on card grids, lazy + async image decoding.
* Network failures fall back to the defaults in `data.js` instead of a blank page.

### Images
By default an uploaded image is resized in the browser and stored as a data URL **inside** the Firestore document,
which makes documents heavy. To avoid that:

1. Firebase console → **Storage** → Get started (the free Spark plan is enough).
2. Copy the bucket name it shows (e.g. `mamungithubio.firebasestorage.app`).
3. Paste it into **Admin → Profile → Image storage bucket** and save.
4. Publish `storage.rules` (console → Storage → Rules), with your UID filled in.

From then on every upload goes to Storage and only the URL is saved — documents stay small, images are cached by the
browser, and the admin panel shows the upload size. Existing data-URL images keep working; re-upload them to move
them across. If the upload fails for any reason the panel falls back to the old behaviour and tells you.

## Adding a new section
1. Add the collection to `COLS` in `admin.html` and to `META` in `lib.js` (label, title, sub, path).
2. Copy an existing folder (e.g. `research/`) and change the title, description and the `listPage(...)` arguments.
3. Add the path to `NAV` or `MORE` in `ui.js` and to `sitemap.xml`.

## Security rules

`firestore.rules` and `storage.rules` hold the rules this site expects: content readable by anyone, writable only by you,
and the contact form able to *create* a message (max 2 000 characters, four fields) and nothing else.

Before deploying them, open **Firebase console → Authentication → Users**, copy your admin account's
**User UID**, and replace `PASTE_YOUR_UID_HERE` in the file. Then **Firestore Database → Rules → paste → Publish**.

Do not simplify the owner check to `request.auth != null`: with Email/Password sign-in enabled, anyone who
reads the public config in `data.js` can register an account, and would then pass that check.

## Prerendering and deployment

The site renders in the browser, which means crawlers and link previews (Facebook, LinkedIn, WhatsApp)
would otherwise see an empty page. `tools/prerender.mjs` reads the live content through the public
Firestore REST API and writes it into static HTML:

* real content, titles, descriptions, canonical URLs and OG tags baked into every page;
* **one real URL per item** — `/projects/project-lotus-mars-rover-a1/`, `/blog/<slug>-<id>/` and so on;
* `sitemap.xml` with every item, and `feed.xml` (RSS) for the blog;
* a hash of the data in each page, so when the browser's fetch returns the same content it skips
  re-rendering entirely — no flash, no wasted work.

The browser still reads Firestore on every visit, so anything saved in `/admin.html` is live immediately;
the build only affects the first paint and what non-JavaScript crawlers see.

```bash
node tools/prerender.mjs dist    # build locally into dist/
npx serve dist                   # (or: python3 -m http.server --directory dist)
```

If Firestore is unreachable the build still succeeds, using the defaults in `data.js`.

### Deployment
`.github/workflows/deploy.yml` builds and publishes on every push, four times a day (so admin edits get
baked in), and on demand from the **Actions** tab.

**One-time setup:** repository → **Settings → Pages → Build and deployment → Source: "GitHub Actions"**
(not "Deploy from a branch"). Until that is switched, Pages keeps serving the raw files from the branch —
the site works, but without prerendering.

### Item URLs
An item's URL is `slug-of-the-title` + `-` + its Firestore id. Renaming an item changes its URL; the old
one then falls through to `404.html`, which reads the id from the last segment and redirects to the
client-rendered `item.html?id=…`, so shared links keep working either way.
