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

Shared files: `lib.js` (Firebase + data + cache + rendering helpers), `ui.js` (shared header/footer and page renderers),
`style.css`, `data.js` (Firebase config + default content — generated nav/footer read from it).

Every page is a thin HTML shell that calls one function from `ui.js`, so the nav, footer and card styling live in one place.

## Speed

* **Per-page loading** — a page only reads what it shows. The old single page pulled six collections on every visit; the new home page reads the main document plus three small `orderBy(ts) + limit()` queries.
* **Stale-while-revalidate cache** — every fetch is cached in `sessionStorage`. Going back to a page you already visited renders instantly from cache, then quietly refreshes if the data changed.
* **Firebase Auth is no longer loaded on public pages** — only `firebase-app` + `firebase-firestore`. Auth loads on `admin.html` only.
* `preconnect` to Firebase hosts, `modulepreload` for the three modules, `content-visibility` on card grids, lazy + async image decoding.
* Network failures fall back to the defaults in `data.js` instead of a blank page.

### Keeping it fast as content grows
Images are stored as data URLs inside Firestore documents, so they are the main weight. Keep cover images at the
sizes the admin panel suggests (800 px for cards, 900 px for certificates), or paste an image **URL** instead of
uploading when you have one. If a collection grows past ~50 items with images, move the images to an external host
(or Firebase Storage) and store links.

## Adding a new section
1. Add the collection to `COLS` in `admin.html` and to `META` in `lib.js` (label, title, sub, path).
2. Copy an existing folder (e.g. `research/`) and change the title, description and the `listPage(...)` arguments.
3. Add the path to `NAV` or `MORE` in `ui.js` and to `sitemap.xml`.

## Deploy
Push to the `main` branch of the `dm-mamun.github.io` repository; GitHub Pages serves it from the repository root.
