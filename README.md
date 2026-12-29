# dm-mamun.github.io

Personal portfolio of **Md. Mamun Ahmed** — Embedded Systems & Robotics Engineer.
Plain HTML, CSS and ES modules. Content is JSON files in `/content`, edited from `/admin/` (Sveltia CMS, commits to GitHub);
images live on Cloudinary. No database, no server.

## Structure

```
/                      Home  (hero + expertise, stats, featured projects, research, experience, skills, contact)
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
/admin/                Content manager (Sveltia CMS, GitHub sign-in)
/404.html              Not found
/page.html             Legacy redirect for old ?c=…&id=… links
```

## Design

A technical/engineering system rather than a generic template: one accent colour, monospace for all data
(dates, tags, stats, labels), 1px rules instead of shadows, 6px corners, and a faint graph-paper grid behind
the page. Type is IBM Plex Sans + Plex Mono, self-hosted in `/fonts` (five small woff2 files, two preloaded, `font-display:swap`).
Stats and project facts use an engineering-drawing title-block style (ruled cells, label above value).

Items with no cover image get a generated circuit-trace plate (`coverSVG` in `lib.js`), derived deterministically
from the title, drawn in the theme's own colours. Add a real image in the admin panel and it replaces the plate.

Shared files: `lib.js` (Firebase + data + cache + rendering helpers), `ui.js` (shared header/footer and page renderers),
`style.css`, `data.js` (Firebase config + default content — generated nav/footer read from it).

Every page is a thin HTML shell that calls one function from `ui.js`, so the nav, footer and card styling live in one place.

## Content and editing

```
content/main.json                 profile, stats, services, skills, experience, education, achievements, testimonials
content/<collection>/<slug>.json  one file per project / post / research / certificate / press / gallery item
```
`<collection>` is one of `projects posts research certificates press gallery`. The file name is the item's id and its URL
(`/projects/<slug>/`). Order is set by the `published` field (newest first).

Edit in `/admin/` (it commits to GitHub; the Actions workflow rebuilds and publishes in about a minute) or edit the JSON by hand.
`node tools/prerender.mjs dist` builds locally into `dist/`; it also writes the aggregated `dist/content/*.json` the browser reads.

### One-time setup
1. **Cloudinary** (free, no card): create an account, then
   * Settings → Upload → *Add upload preset*: signing mode **Unsigned**, folder `portfolio` (only needed for the migration script below).
   * Settings → API Keys: copy the **API key** (public; never use the API secret anywhere on this site).
   * Put the **cloud name** in `data.js` (`config.cloudName`, optional) and cloud name + API key in `admin/config.yml`.
2. **CMS login**: `admin/config.yml` → check `backend.repo`. Open `/admin/` and choose *Sign in with token* using a GitHub
   fine-grained personal access token (repo access: this repository only, permission *Contents: read and write*).
   Or deploy [sveltia-cms-auth](https://github.com/sveltia/sveltia-cms-auth) and set `base_url` under `backend` for OAuth sign-in.
3. **Contact form**: get a free access key at web3forms.com (messages are emailed to you) and put it in `data.js` → `config.formKey`.
   Until then the form opens the visitor's mail app instead.
4. **Pages**: repository → Settings → Pages → Source: **GitHub Actions**.

### Migrating from Firestore (once)
```bash
CLOUD=<cloud name> PRESET=<upload preset> node tools/export-firestore.mjs
```
Copies every document into `content/`, uploads embedded / Firebase-hosted images to Cloudinary and rewrites their URLs. Without
network access to Firestore, `node tools/seed-content.mjs` seeds `content/` from the defaults in `data.js`.
After checking the result you can delete the Firebase project.

### Images
Pick images through the CMS image field (it opens the Cloudinary library). The site adds `f_auto,q_auto,w_…` to Cloudinary URLs
at render time (`img()` in `lib.js`), so you can upload originals: visitors get WebP/AVIF at the right size.

## Publishing rules (handled by the build)

* **Featured** (projects): ticked items appear on the home page; with none ticked, the newest three do.
* **Draft** (projects, posts, research): the file stays in the repo but is not built or listed.
* **Empty sections** (no blog posts, press, gallery items or testimonials) are left out of the menu, footer and sitemap and
  marked `noindex`; the pages still exist. Add one item and the section appears on the next build.
* **Research status** (Published / Accepted / Under review / In preparation / Ongoing) is shown as a badge; published work is
  styled differently from ongoing work.
* **Removed or renamed items**: add `"/old/url/": "/new/url/"` to `content/redirects.json` and the build writes a redirect page.
* **Templates**: new projects and research entries start with section headings (Problem, Architecture, Hardware, Results…).
  Headings left empty are dropped automatically, so nothing half-filled is published.
* `dist/data.js` fallback content is regenerated from `/content` on every build, so `/content` is the single source of truth.
* Structured data: `Person` + `WebSite` (home), `ProfilePage` (about), `CreativeWork` / `ScholarlyArticle` / `BlogPosting` with
  `BreadcrumbList` (item pages). `feed.xml` is written once the blog has a post.

## Claude Code skills

`.claude/skills/` holds two official skills from [anthropics/skills](https://github.com/anthropics/skills) (Apache-2.0):
`frontend-design` (visual design guidance) and `webapp-testing` (Playwright testing). They are not copied into the site build.

## Speed

* Static JSON from the same origin (cached by the CDN) instead of database queries; stale-while-revalidate cache in `sessionStorage`.
* Every page is prerendered, so first paint needs no JavaScript; the browser skips re-rendering when the fetched data matches the build.
* Two preloaded self-hosted fonts, `content-visibility` on card grids, lazy images, Cloudinary-optimised sizes.

## Adding a new section
1. Add the collection to `COLLECTIONS` in `tools/prerender.mjs` and to `META` in `lib.js` (label, title, sub, path), plus a collection in `admin/config.yml`.
2. Copy an existing folder (e.g. `research/`) and change the title, description and the `listPage(...)` arguments.
3. Add the path to `NAV` or `MORE` in `ui.js` and to `sitemap.xml`.

## Prerendering
`tools/prerender.mjs` bakes real content, titles, descriptions, canonical URLs and OG tags into every page (crawlers and link
previews see it), creates one URL per item, `sitemap.xml` and `feed.xml`, and embeds a hash so the browser skips re-rendering
identical data. An item renamed in the CMS gets a new file name and URL; old links fall through to `404.html`, which redirects to
`item.html?id=…` where the id is matched by prefix/suffix.
