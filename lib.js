// ===== Shared data layer + rendering helpers =====
import { defaults, ready, config } from "./data.js";
export { defaults, ready, config };

// ---------- escaping ----------
export const e = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const U = s => { s = String(s || "").trim().replace(/ /g, "%20"); if (/^[\w-]+(\.[\w-]+)+\//.test(s)) s = "https://" + s; return /^(https?:\/\/|data:image\/|mailto:|tel:|\/)/i.test(s) || !/^[a-z]+:/i.test(s) ? e(s) : "#"; };

export const CVU = s => { s = String(s || "").trim(); if (!s) return "#"; if (!/^([a-z][a-z0-9+.-]*:|\/\/|\/)/i.test(s) && !/^[\w-]+(\.[\w-]+)+\//.test(s)) s = "/" + s; return U(encodeURI(decodeURI(s))); };

// ---------- static seed ----------
export const SEED = {
  stats: [{ value: "15+", label: "National competitions" }, { value: "12+", label: "Teams mentored" }, { value: "92.6%", label: "BCI model accuracy" }, { value: "6th", label: "World rank, ARC 2026" }],
  education: [
    { degree: "B.Sc. in Electrical & Electronic Engineering", school: "Green University of Bangladesh, Narayanganj", date: "Jun 2022 – May 2026", detail: "CGPA 3.61 / 4.00" },
    { degree: "Higher Secondary Certificate", school: "Jalalpur College, Sylhet", date: "Jun 2019 – Feb 2022", detail: "GPA 4.75 / 5.00" },
    { degree: "Secondary School Certificate", school: "Jalalpur High School, Sylhet", date: "Jan 2017 – May 2019", detail: "GPA 4.50 / 5.00" }
  ]
};
SEED.services = [
  { title: "Embedded & IoT development", desc: "Firmware, sensors and connected devices on ESP32, Arduino and more." },
  { title: "PCB design & fabrication", desc: "Schematics and custom boards in Altium and EasyEDA, from prototype to fabrication." },
  { title: "Robotics & automation", desc: "Autonomous robots, rovers and PLC-based industrial automation." },
  { title: "Training & workshops", desc: "Hands-on sessions on electronics, microcontrollers and robotics." }
];

// collection -> page metadata (single source of truth for URLs)
export const META = {
  projects:     { label: "Projects",     title: "Projects",      sub: "Robots, rovers, drones and embedded hardware I have designed, built and tested.", path: "/projects/" },
  research:     { label: "Research",     title: "Research",      sub: "Published papers, manuscripts in preparation and ongoing studies, each labelled by status.",   path: "/research/" },
  certificates: { label: "Certificates", title: "Certificates",  sub: "Courses, trainings and skill certifications.", path: "/certificates/" },
  press:        { label: "Media",        title: "In the media",  sub: "Where our work has been featured.",           path: "/press/" },
  posts:        { label: "Blog",         title: "Blog",          sub: "Technical notes on robotics, embedded systems, PCB design, UAVs and automation.",       path: "/blog/" },
  gallery:      { label: "Gallery",      title: "Gallery",       sub: "Moments from competitions, workshops and the lab.", path: "/gallery/" }
};

// ---------- stale-while-revalidate cache ----------
const CV = "pf3:";
export function cacheGet(k) { try { const r = sessionStorage.getItem(CV + k); return r ? JSON.parse(r) : null; } catch { return null; } }
export function cacheSet(k, v) {
  try { const s = JSON.stringify(v); if (s.length > 2_000_000) return; sessionStorage.setItem(CV + k, s); }
  catch { try { Object.keys(sessionStorage).filter(x => x.startsWith(CV)).forEach(x => sessionStorage.removeItem(x)); } catch { } }
}
// Hashes of the data this page was prerendered from (injected by tools/prerender.mjs).
export const PRE = (() => {
  if (typeof document === "undefined") return null;
  try { return JSON.parse(document.getElementById("seedhash").textContent); } catch { return null; }
})();
export const hash = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36) + "." + s.length; };

/**
 * Render instantly from cache, then refresh from the network.
 * render(data, opts) - opts.pre === true means the DOM is already correct (prerendered
 * HTML matches the fresh data), so only event wiring is needed.
 */
export function swr(key, fetcher, render) {
  const pre = PRE ? PRE[key] : null;
  const c = pre ? null : cacheGet(key);
  let shown = null;
  if (c != null) { shown = JSON.stringify(c); try { render(c, {}); } catch (err) { console.error(err); } }
  return fetcher().then(d => {
    const s = JSON.stringify(d);
    cacheSet(key, d);
    if (pre && hash(s) === pre) render(d, { pre: true });
    else if (s !== shown) render(d, {});
    return d;
  }).catch(err => {
    console.warn("load failed", key, err && err.message);
    if (pre) render(null, { pre: true });       // keep prerendered HTML, just wire it
    else if (c == null) render(null, {});
  });
}

// ---------- data ----------
// Content lives in /content/*.json (built from the repo by tools/prerender.mjs, edited through /admin/).
// These throw on a network failure on purpose: swr() then keeps whatever is already
// on screen (prerendered HTML), and the page renderers fall back to data.js defaults.
const j = async p => { const r = await fetch(p, { cache: "no-cache" }); if (!r.ok) throw new Error(p + ": HTTP " + r.status); return r.json(); };
export async function fetchMain() {
  try { return await j("/content/main.json"); } catch { return defaults; }
}
export async function fetchList(c, n) {
  let a;
  try { a = await j(`/content/${c}.json`); } catch { a = (defaults[c] || []).map(x => ({ ...x })); }
  a = a.slice().sort((x, y) => (y.ts || 0) - (x.ts || 0));
  return n ? a.slice(0, n) : a;
}
/** key may be an id or a full slug ("title-id"). */
export async function getOne(c, key) {
  const a = await fetchList(c);
  return a.find(x => x.id === key) || a.find(x => key.endsWith("-" + x.id)) || a.find(x => key.startsWith(x.id + "-")) || null;
}
/** Contact form -> Web3Forms (free; emails you). Throws if no key is configured or the request fails. */
export async function send(m) {
  if (!config.formKey) throw new Error("no form key");
  const r = await fetch("https://api.web3forms.com/submit", {
    method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ access_key: config.formKey, subject: "Portfolio message from " + m.name, name: m.name, email: m.email, message: m.message })
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok || d.success === false) throw new Error(d.message || "HTTP " + r.status);
}

// ---------- images (Cloudinary) ----------
/** Insert delivery transformations into a Cloudinary URL: auto format + quality + max width. Other URLs pass through. */
export const img = (u, w) => {
  u = String(u || "");
  const m = u.match(/^(https?:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(.*)$/);
  if (!m || /^(?:[a-z]{1,3}_[^/,]+,?)+\//.test(m[2]) ) return u;
  return m[1] + `f_auto,q_auto${w ? ",w_" + w + ",c_limit" : ""}/` + m[2];
};

// ---------- rendering ----------
export const chips = t => t ? `<div class="chips">${String(t).split(",").filter(x => x.trim()).map(x => `<span class="chip">${e(x.trim())}</span>`).join("")}</div>` : "";
/** Research status -> badge class. Published work is visually distinct from ongoing work. */
export const statusClass = st => /publish/i.test(st || "") && !/un/i.test(st || "") ? "ok" : /review|accept/i.test(st || "") ? "rev" : "wip";
export const statusBadge = st => st ? `<span class="stb ${statusClass(st)}">${e(st)}</span>` : "";
const sub = (c, x) => (c === "research" ? [x.venue] : c === "certificates" ? [x.kind, x.issuer] : c === "press" ? [x.outlet] : []).filter(Boolean);
export const slugify = t => String(t || "").toLowerCase().normalize("NFKD")
  .replace(/[^a-z0-9\s-]/g, "").trim().replace(/\s+/g, "-").replace(/-+/g, "-").slice(0, 60).replace(/-+$/, "");
/** Readable, stable URL for one item. The id is kept as the last segment so /404.html can recover it. */
export const itemSlug = x => { const s = slugify(x.title); return !s || s === x.id ? String(x.id) : s + "-" + x.id; };
export const itemURL = (c, x) => META[c].path + itemSlug(x) + "/";

// ---------- generated cover art ----------
// A deterministic circuit-trace plate derived from the title, used when an item
// has no image. Inline SVG so it follows the theme colours.
const mulberry = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const seedOf = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
export function coverSVG(title) {
  const W = 320, H = 200, sd = seedOf(String(title || "?")), r = mulberry(sd), gid = "gp" + sd.toString(36);
  const pick = a => a[Math.floor(r() * a.length)];
  let traces = "", pads = "";
  const lanes = 3 + Math.floor(r() * 2);
  for (let i = 0; i < lanes; i++) {
    let x = -10, y = 26 + Math.round((H - 52) * (i + r() * .6) / lanes), d = `M${x} ${y}`;
    while (x < W + 10) {
      const run = 26 + Math.round(r() * 52); x += run; d += ` H${x}`;
      if (r() > .35 && x < W - 30) { const dy = pick([-24, -16, 16, 24]); x += Math.abs(dy); y += dy; d += ` L${x} ${y}`; }
    }
    traces += `<path d="${d}" fill="none" stroke="var(--cu)" stroke-width="1.6" stroke-opacity="${(.35 + r() * .5).toFixed(2)}" stroke-linejoin="round"/>`;
    if (r() > .3) { const px = 40 + Math.round(r() * (W - 80)); pads += `<circle cx="${px}" cy="${y}" r="5" fill="var(--pcb)" stroke="var(--cu)" stroke-width="1.6"/><circle cx="${px}" cy="${y}" r="1.8" fill="var(--cu)"/>`; }
  }
  const ini = e(String(title || "?").trim()[0] || "?").toUpperCase();
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" role="img" aria-hidden="true" style="background:var(--pcb)">
    <defs><pattern id="${gid}" width="16" height="16" patternUnits="userSpaceOnUse">
      <circle cx="8" cy="8" r=".9" fill="rgba(255,255,255,.09)"/></pattern></defs>
    <rect width="${W}" height="${H}" fill="url(#${gid})"/>${traces}${pads}
    <text x="${W - 16}" y="${H - 14}" text-anchor="end" font-family="'Instrument Serif',Georgia,serif" font-style="italic" font-size="84" fill="var(--cu)" fill-opacity=".28">${ini}</text>
  </svg>`;
}

export function card(c, x, lvl = 3) {
  const href = c === "press" ? (x.link ? U(x.link) : "") : (c === "gallery" ? "" : (x.id ? itemURL(c, x) : ""));
  const pic = x.image
    ? `<div class="im"><img loading="lazy" decoding="async" src="${U(img(x.image, 640))}" alt="" onerror="this.remove()"></div>`
    : (c === "press" ? "" : `<div class="im">${coverSVG(x.title)}</div>`);
  const meta = [x.date, ...sub(c, x)].filter(Boolean).join(" · ");
  const open = href ? `a href="${href}"${c === "press" ? ' target="_blank" rel="noopener"' : ""}` : "div";
  const top = (c === "research" ? statusBadge(x.status) : "") + (meta ? `<span class="d">${e(meta)}</span>` : "");
  return `<${open} class="card pc rv">${pic}<div class="pb">${top ? `<div class="mt">${top}</div>` : ""}<h${lvl}>${e(x.title)}</h${lvl}><p>${e(x.desc)}</p>${chips(x.tags)}${href ? `<span class="go" aria-hidden="true">${c === "press" ? "Read article ↗" : "View details →"}</span>` : ""}</div></${href ? "a" : "div"}>`;
}

const LBL = { projects: ["Project / demo", "Source code"], research: ["Read paper", "Download PDF"], certificates: ["Verify credential"], press: ["Read article"] };
const FACT = { projects: [["date", "Timeline"], ["role", "My role"], ["status", "Status"], ["team", "Team"]], research: [["status", "Publication status"], ["venue", "Venue"], ["date", "Year"], ["authors", "Authors"]], certificates: [["issuer", "Issued by"], ["kind", "Type"], ["date", "Date"]], posts: [["date", "Date"]] };
/** Detail page. ctx (optional) = { related: [...items], prev, next } for internal links. */
export function detail(c, x, ctx = {}) {
  const rt = c === "posts" ? `${Math.max(1, Math.round(String(x.content || "").split(/\s+/).length / 200))} min read` : "";
  const L = LBL[c] || [];
  const btn = [x.link, x.link2].map((l, i) => l && L[i] ? `<a class="btn ${i ? "" : "p"}" href="${U(l)}" target="_blank" rel="noopener">${L[i]}</a>` : "").join("");
  const facts = (FACT[c] || []).filter(([k]) => x[k]).map(([k, l]) => `<div><dt>${l}</dt><dd>${k === "status" && c === "research" ? statusBadge(x[k]) : e(x[k])}</dd></div>`).join("") + (rt ? `<div><dt>Reading time</dt><dd>${rt}</dd></div>` : "");
  const gal = (x.gallery || []).filter(g => g && (g.image || typeof g === "string"));
  const galHTML = gal.length ? `<h2 class="gh">Images</h2><div class="dg">${gal.map(g => { const u = typeof g === "string" ? g : g.image, cap = typeof g === "string" ? "" : (g.caption || ""); return `<figure><img loading="lazy" decoding="async" src="${U(img(u, 900))}" alt="${e(cap || x.title)}">${cap ? `<figcaption>${e(cap)}</figcaption>` : ""}</figure>`; }).join("")}</div>` : "";
  const rel = (ctx.related || []).filter(r => r.id !== x.id).slice(0, 3);
  const nav = (ctx.prev || ctx.next) ? `<nav class="pn" aria-label="More ${META[c].label.toLowerCase()}">${ctx.prev ? `<a href="${itemURL(c, ctx.prev)}"><small>Previous</small>${e(ctx.prev.title)}</a>` : "<span></span>"}${ctx.next ? `<a class="nx" href="${itemURL(c, ctx.next)}"><small>Next</small>${e(ctx.next.title)}</a>` : ""}</nav>` : "";
  return `<article class="w art"><a class="back" href="${META[c].path}">← All ${META[c].label.toLowerCase()}</a>
   <h1>${e(x.title)}</h1>
   ${x.desc ? `<p class="lead">${e(x.desc)}</p>` : ""}
   ${facts ? `<dl class="facts">${facts}</dl>` : ""}${chips(x.tags)}
   ${x.image ? `<img class="cov" src="${U(img(x.image, 1200))}" alt="${e(x.title)}" decoding="async">` : ""}
   <div class="md">${md(x.content)}</div>${galHTML}${btn ? `<div class="cta">${btn}</div>` : ""}${nav}</article>
   ${rel.length ? `<section class="w"><div class="sh"><div><h2>Related <em>${META[c].label.toLowerCase()}</em></h2></div></div><div class="pg">${rel.map(r => card(c, r)).join("")}</div></section>` : ""}`;
}

// Small Markdown: headings, bold/italic, lists, quotes, code, links, images, YouTube
export function md(s) {
  const inl = t => t
    .replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (m, a, b) => `<img loading="lazy" decoding="async" src="${U(img(b.replace(/&amp;/g, "&"), 1200))}" alt="${a}">`)
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, a, b) => `<a href="${U(b.replace(/&amp;/g, "&"))}" target="_blank" rel="noopener">${a}</a>`)
    .replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>").replace(/\*([^*]+)\*/g, "<i>$1</i>").replace(/`([^`]+)`/g, "<code>$1</code>");
  let o = "", ul = false, code = false, para = [];
  const fp = () => { if (para.length) { o += `<p>${inl(para.join(" "))}</p>`; para = []; } };
  const fu = () => { if (ul) { o += "</ul>"; ul = false; } };
  for (const l of e(s).split("\n")) {
    if (l.trim().startsWith("```")) { fp(); fu(); o += code ? "</code></pre>" : "<pre><code>"; code = !code; continue; }
    if (code) { o += l + "\n"; continue; }
    let m;
    if ((m = l.trim().match(/^https:\/\/(?:www\.)?(?:youtube\.com\/watch\?v=|youtu\.be\/)([\w-]{11})/))) { fp(); fu(); o += `<div class="vid"><iframe src="https://www.youtube-nocookie.com/embed/${m[1]}" loading="lazy" allowfullscreen title="Video"></iframe></div>`; continue; }
    if (!l.trim()) { fp(); fu(); }
    else if ((m = l.match(/^(#{1,3})\s+(.*)/))) { fp(); fu(); const n = Math.max(2, m[1].length); o += `<h${n}>${inl(m[2])}</h${n}>`; }
    else if ((m = l.match(/^[-*]\s+(.*)/))) { fp(); if (!ul) { o += "<ul>"; ul = true; } o += `<li>${inl(m[1])}</li>`; }
    else if ((m = l.match(/^&gt;\s?(.*)/))) { fp(); fu(); o += `<blockquote>${inl(m[1])}</blockquote>`; }
    else para.push(l.trim());
  }
  fp(); fu(); o += code ? "</code></pre>" : "";
  // Drop template headings that were left without content (CMS section templates).
  let prev; do { prev = o; o = o.replace(/<h([234])>[^<]*<\/h\1>(?=<h[234]>|$)/g, ""); } while (o !== prev);
  return o;
}

// ---------- chrome ----------
export function initTheme(btn) {
  const r = document.documentElement;
  try { const t = localStorage.getItem("theme"); if (t) r.dataset.theme = t; } catch { }
  if (!btn) return;
  btn.onclick = () => {
    const dark = r.dataset.theme ? r.dataset.theme === "dark" : matchMedia("(prefers-color-scheme:dark)").matches;
    r.dataset.theme = dark ? "light" : "dark"; try { localStorage.setItem("theme", r.dataset.theme); } catch { }
  };
}
export function reveal() {
  const io = "IntersectionObserver" in window ? new IntersectionObserver(es => es.forEach(x => x.isIntersecting && (x.target.classList.add("in"), io.unobserve(x.target))), { threshold: .05 }) : null;
  document.querySelectorAll(".rv:not(.in)").forEach(el => io ? io.observe(el) : el.classList.add("in"));
}
