/**
 * Build step: read the content in /content (edited through /admin/) and bake it into static HTML.
 *
 *   node tools/prerender.mjs [outDir]      (default outDir: dist)
 *
 * Why: the site renders in the browser, so crawlers and link previews (Facebook,
 * LinkedIn, WhatsApp) see an empty page. This writes the real content, titles,
 * descriptions and OG tags into every page, creates one real URL per project, post,
 * paper and certificate, and writes the aggregated /content/*.json files the browser
 * reads. No network and no credentials are needed.
 */
import { cp, mkdir, readFile, writeFile, readdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const OUT = resolve(ROOT, process.argv[2] || "dist");
const SITE = "https://dm-mamun.github.io";

const { defaults } = await import(pathToFileURL(join(ROOT, "data.js")));
const lib = await import(pathToFileURL(join(ROOT, "lib.js")));
const ui = await import(pathToFileURL(join(ROOT, "ui.js")));
const { META, hash, itemSlug, e } = lib;

// ---------- content ----------
// content/main.json             profile, stats, skills, ... (one file)
// content/<collection>/<id>.json  one file per project / post / ... ; the file name is the id
const COLLECTIONS = ["projects", "posts", "research", "certificates", "press", "gallery"];
const readJSON = async f => JSON.parse(await readFile(f, "utf8"));
let main = defaults, lists = {};
if (existsSync(join(ROOT, "content/main.json"))) main = { ...defaults, ...(await readJSON(join(ROOT, "content/main.json"))) };
for (const c of COLLECTIONS) {
  const dir = join(ROOT, "content", c);
  const files = existsSync(dir) ? (await readdir(dir)).filter(f => f.endsWith(".json")) : [];
  const items = [];
  for (const f of files) {
    const x = await readJSON(join(dir, f));
    items.push({ ...x, id: f.slice(0, -5), ts: x.ts || Date.parse(x.published) || 0 });
  }
  lists[c] = items.sort((a, b) => (b.ts - a.ts) || String(a.title).localeCompare(String(b.title)));
  if (!lists[c].length) lists[c] = (defaults[c] || []).map(x => ({ ...x }));
}
console.log("· content:", Object.entries(lists).map(([c, a]) => `${c}=${a.length}`).join(" "));
const live = true;
const profile = main.profile || {};
const NAME = profile.name || ui.NAME;

// ---------- copy the source tree ----------
const SKIP = new Set(["dist", "node_modules", "tools", ".git", ".github", ".gitignore", "content", "README.md", "package.json"]);
await mkdir(OUT, { recursive: true });
for (const entry of await readdir(ROOT, { withFileTypes: true })) {
  if (SKIP.has(entry.name)) continue;
  await cp(join(ROOT, entry.name), join(OUT, entry.name), { recursive: true });
}

// ---------- aggregated content for the browser ----------
await mkdir(join(OUT, "content"), { recursive: true });
await writeFile(join(OUT, "content/main.json"), JSON.stringify(main));
for (const c of COLLECTIONS) await writeFile(join(OUT, `content/${c}.json`), JSON.stringify(lists[c]));

// ---------- inject ----------
const esc = s => String(s).replace(/</g, "&lt;").replace(/"/g, "&quot;");
const clean = s => String(s || "").replace(/\s+/g, " ").replace(/[#*`>]/g, "").trim();
const reveal = h => h.replace(/class="([^"]*)\brv\b([^"]*)"/g, 'class="$1rv in$2"');

function inject(html, { active, body, hashes, title, desc, url, image, jsonld }) {
  html = html
    .replace('<header id="hdr"></header>', `<header id="hdr">${ui.navHTML(active, NAME)}</header>`)
    .replace('<footer id="ft"></footer>', `<footer id="ft">${ui.footHTML(profile, NAME)}</footer>`)
    .replace(/<main id="app">[\s\S]*?<\/main>/, `<main id="app">${reveal(body)}</main>`);
  if (hashes) html = html.replace("</body>", `<script type="application/json" id="seedhash">${JSON.stringify(hashes).replace(/</g, "\\u003c")}</script>\n</body>`);
  if (title) html = html.replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(title)}</title>`)
    .replace(/(<meta property="og:title" content=")[^"]*/, `$1${esc(title)}`)
    .replace(/(<meta name="twitter:title" content=")[^"]*/, `$1${esc(title)}`);
  if (desc) html = html.replace(/(<meta name="description" content=")[^"]*/, `$1${esc(desc)}`)
    .replace(/(<meta property="og:description" content=")[^"]*/, `$1${esc(desc)}`)
    .replace(/(<meta name="twitter:description" content=")[^"]*/, `$1${esc(desc)}`);
  if (url) html = html.replace(/(<link rel="canonical" href=")[^"]*/, `$1${url}`)
    .replace(/(<meta property="og:url" content=")[^"]*/, `$1${url}`);
  if (image && /^https?:\/\//.test(image)) html = html
    .replace(/(<meta property="og:image" content=")[^"]*/, `$1${esc(image)}`)
    .replace(/(<meta name="twitter:image" content=")[^"]*/, `$1${esc(image)}`);
  if (jsonld) html = html.replace("</head>", `<script type="application/ld+json">${JSON.stringify(jsonld).replace(/</g, "\\u003c")}</script>\n</head>`);
  return html;
}
const H = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, hash(JSON.stringify(v))]));

const written = [];
async function write(rel, html) {
  const file = join(OUT, rel);
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, html);
  written.push(rel);
}
const shellFor = async rel => readFile(join(OUT, rel), "utf8");

// ---- home ----
{
  const prev = ui.PREVIEWS.map(([c, n]) => lists[c].slice(0, n));
  const hashes = { main: hash(JSON.stringify(main)) };
  ui.PREVIEWS.forEach(([c], i) => hashes[`home:${c}`] = hash(JSON.stringify(prev[i])));
  await write("index.html", inject(await shellFor("index.html"), {
    active: "/", body: ui.HERO_HTML(main) + ui.PREVIEW_HTML(prev), hashes,
    title: `${NAME} – ${profile.title || "Electrical & Electronic Engineer"}`,
    desc: clean(profile.bio).slice(0, 300) || undefined,
  }));
}

// ---- single-document pages ----
for (const [path, kind] of [["/about/", "about"], ["/services/", "services"], ["/skills/", "skills"], ["/experience/", "experience"], ["/achievements/", "achievements"], ["/testimonials/", "testimonials"], ["/contact/", "contact"]])
  await write(path.slice(1) + "index.html", inject(await shellFor(path.slice(1) + "index.html"), {
    active: path, body: ui.SECTION[kind](main), hashes: { main: hash(JSON.stringify(main)) },
  }));

// ---- list pages ----
const PATHS = { projects: "/projects/", research: "/research/", certificates: "/certificates/", press: "/press/", posts: "/blog/", gallery: "/gallery/" };
for (const c of COLLECTIONS)
  await write(PATHS[c].slice(1) + "index.html", inject(await shellFor(PATHS[c].slice(1) + "index.html"), {
    active: PATHS[c], body: ui.LIST_HTML(c, lists[c], (main.filters || {})[c] || ""),
    hashes: { ["list:" + c]: hash(JSON.stringify(lists[c])), main: hash(JSON.stringify(main)) },
  }));

// ---- one real page per item ----
const TYPE = { posts: "BlogPosting", research: "ScholarlyArticle", projects: "CreativeWork", certificates: "CreativeWork" };
const itemURLs = [];
for (const c of ["projects", "research", "certificates", "posts"]) {
  const shell = await shellFor(PATHS[c].slice(1) + "item.html");
  for (const x of lists[c]) {
    if (!x.id) continue;
    const slug = itemSlug(x), url = SITE + PATHS[c] + slug + "/";
    const desc = clean(x.desc || x.content).slice(0, 155);
    await write(PATHS[c].slice(1) + slug + "/index.html", inject(shell, {
      active: PATHS[c], body: ui.ITEM_HTML(c, x),
      hashes: { ["item:" + c + ":" + slug]: hash(JSON.stringify(x)), main: hash(JSON.stringify(main)) },
      title: `${x.title} · ${NAME}`, desc, url,
      image: /^https?:\/\//.test(x.image || "") ? x.image : "",
      jsonld: {
        "@context": "https://schema.org", "@type": TYPE[c] || "CreativeWork",
        headline: x.title, name: x.title, description: desc, url,
        author: { "@type": "Person", name: NAME, url: SITE + "/" },
        ...(x.date ? { datePublished: String(x.date) } : {}),
      },
    }));
    itemURLs.push(PATHS[c] + slug + "/");
  }
}

// ---- sitemap ----
const pages = ["/", "/about/", "/services/", "/projects/", "/research/", "/certificates/", "/blog/", "/press/", "/gallery/", "/experience/", "/skills/", "/achievements/", "/testimonials/", "/contact/"];
const today = new Date().toISOString().slice(0, 10);
await writeFile(join(OUT, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${[...pages, ...itemURLs].map(u => `<url><loc>${SITE}${u}</loc><lastmod>${today}</lastmod><priority>${u === "/" ? "1.0" : itemURLs.includes(u) ? "0.6" : "0.8"}</priority></url>`).join("\n")}
</urlset>
`);

// ---- RSS for the blog ----
const rss = lists.posts.slice(0, 20).map(x => `  <item>
    <title>${e(x.title)}</title>
    <link>${SITE}${PATHS.posts}${itemSlug(x)}/</link>
    <guid isPermaLink="true">${SITE}${PATHS.posts}${itemSlug(x)}/</guid>
    <description>${e(clean(x.desc || x.content).slice(0, 400))}</description>
  </item>`).join("\n");
await writeFile(join(OUT, "feed.xml"), `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel>
  <title>${e(NAME)} – Blog</title>
  <link>${SITE}/blog/</link>
  <description>Notes, write-ups and lessons learned.</description>
  <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
${rss}
</channel></rss>
`);

console.log(`· wrote ${written.length} pages (${itemURLs.length} item pages)${live ? "" : " from defaults"} -> ${OUT}`);
