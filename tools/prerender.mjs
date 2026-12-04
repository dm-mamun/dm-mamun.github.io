/**
 * Build step: read the live content from Firestore and bake it into static HTML.
 *
 *   node tools/prerender.mjs [outDir]      (default outDir: dist)
 *
 * Why: the site renders in the browser, so crawlers and link previews (Facebook,
 * LinkedIn, WhatsApp) see an empty page. This writes the real content, titles,
 * descriptions and OG tags into every page, and creates one real URL per project,
 * post, paper and certificate. The browser still refreshes from Firestore on load,
 * so edits made in the admin panel appear immediately; this build just makes the
 * first paint instant and the pages readable without JavaScript.
 *
 * Needs no credentials: it reads through the public Firestore REST API, exactly
 * what the site itself reads.
 */
import { cp, mkdir, readFile, writeFile, readdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const OUT = join(ROOT, process.argv[2] || "dist");
const SITE = "https://dm-mamun.github.io";

const { firebaseConfig, defaults } = await import(pathToFileURL(join(ROOT, "data.js")));
const lib = await import(pathToFileURL(join(ROOT, "lib.js")));
const ui = await import(pathToFileURL(join(ROOT, "ui.js")));
const { META, hash, itemSlug, e } = lib;

// ---------- Firestore REST ----------
const PROJECT = firebaseConfig.projectId;
const API = process.env.FIRESTORE_API || `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents`;
const KEY = firebaseConfig.apiKey;

const val = v => {
  if (v == null) return null;
  if ("stringValue" in v) return v.stringValue;
  if ("integerValue" in v) return Number(v.integerValue);
  if ("doubleValue" in v) return v.doubleValue;
  if ("booleanValue" in v) return v.booleanValue;
  if ("nullValue" in v) return null;
  if ("timestampValue" in v) return v.timestampValue;
  if ("arrayValue" in v) return (v.arrayValue.values || []).map(val);
  if ("mapValue" in v) return fields(v.mapValue.fields);
  return null;
};
const fields = f => Object.fromEntries(Object.entries(f || {}).map(([k, v]) => [k, val(v)]));

async function get(path) {
  const r = await fetch(`${API}/${path}?key=${KEY}`, { headers: { accept: "application/json" } });
  if (!r.ok) throw new Error(`${path}: HTTP ${r.status}`);
  return r.json();
}
async function getDoc(path) { return fields((await get(path)).fields); }
async function getCollection(c) {
  let out = [], token = "";
  do {
    const r = await fetch(`${API}/${c}?key=${KEY}&pageSize=300${token ? "&pageToken=" + token : ""}`, { headers: { accept: "application/json" } });
    if (!r.ok) throw new Error(`${c}: HTTP ${r.status}`);
    const j = await r.json();
    out = out.concat((j.documents || []).map(d => ({ ...fields(d.fields), id: d.name.split("/").pop() })));
    token = j.nextPageToken || "";
  } while (token);
  return out.sort((a, b) => (b.ts || 0) - (a.ts || 0));
}

const COLLECTIONS = ["projects", "posts", "research", "certificates", "press", "gallery"];
let main, lists = {}, live = true;
try {
  main = await getDoc("portfolio/main");
  for (const c of COLLECTIONS) lists[c] = await getCollection(c);
  console.log("· read from Firestore:", Object.entries(lists).map(([c, a]) => `${c}=${a.length}`).join(" "));
} catch (err) {
  live = false;
  console.warn("! Firestore unreachable (" + err.message + ") - prerendering the defaults from data.js");
  main = defaults;
  for (const c of COLLECTIONS) lists[c] = (defaults[c] || []).map(x => ({ ...x }));
}
for (const c of COLLECTIONS) if (!lists[c].length) lists[c] = (defaults[c] || []).map(x => ({ ...x }));
const profile = main.profile || {};
const NAME = profile.name || ui.NAME;

// ---------- copy the source tree ----------
const SKIP = new Set(["dist", "node_modules", "tools", ".git", ".github", ".gitignore", "firestore.rules", "README.md"]);
await mkdir(OUT, { recursive: true });
for (const entry of await readdir(ROOT, { withFileTypes: true })) {
  if (SKIP.has(entry.name)) continue;
  await cp(join(ROOT, entry.name), join(OUT, entry.name), { recursive: true });
}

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
    active: PATHS[c], body: ui.LIST_HTML(c, lists[c]),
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
      hashes: { ["item:" + c + ":" + x.id]: hash(JSON.stringify(x)), main: hash(JSON.stringify(main)) },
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
