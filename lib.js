// ===== Shared data layer + rendering helpers =====
import { defaults, ready, firebaseConfig } from "./data.js";
export { defaults, ready };

const B = "https://www.gstatic.com/firebasejs/10.12.2/";
let _core, _auth;

// Public pages only need app + firestore. Auth is loaded on demand (admin only).
export const core = () => (_core ||= (async () => {
  const [a, f] = await Promise.all([import(B + "firebase-app.js"), import(B + "firebase-firestore.js")]);
  const app = a.initializeApp(firebaseConfig);
  return { app, db: f.getFirestore(app), f };
})());
export const F = () => (_auth ||= (async () => {
  const c = await core(), u = await import(B + "firebase-auth.js");
  return { ...c, auth: u.getAuth(c.app), u };
})());
export const fb = F; // backwards compatible

/** Firebase Storage, loaded on demand (admin only). `bucket` may be empty to use the configured one. */
let _st;
export function storage(bucket) {
  return _st ||= (async () => {
    const c = await core(), g = await import(B + "firebase-storage.js");
    const b = String(bucket || firebaseConfig.storageBucket || "").trim().replace(/^gs:\/\//, "");
    return { ...c, g, st: b ? g.getStorage(c.app, "gs://" + b) : g.getStorage(c.app) };
  })();
}

// ---------- escaping ----------
export const e = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const U = s => { s = String(s || "").trim(); if (/^[\w-]+(\.[\w-]+)+\//.test(s)) s = "https://" + s; return /^(https?:\/\/|data:image\/|mailto:|tel:|\/)/i.test(s) || !/^[a-z]+:/i.test(s) ? e(s) : "#"; };

// ---------- static seed ----------
export const SEED = {
  stats: [{ value: "12+", label: "National competitions" }, { value: "92.6%", label: "BCI model accuracy" }, { value: "7+", label: "Teams mentored" }, { value: "6th", label: "World rank, ARC 2026" }],
  education: [
    { degree: "B.Sc. in Electrical & Electronic Engineering", school: "Green University of Bangladesh", date: "2022 – 2026", detail: "CGPA 3.61 / 4.00" },
    { degree: "Higher Secondary Certificate", school: "Jalalpur College, Sylhet", date: "2019 – 2022", detail: "GPA 4.75 / 5.00" },
    { degree: "Secondary School Certificate", school: "Jalalpur High School, Sylhet", date: "2017 – 2019", detail: "GPA 4.50 / 5.00" }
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
  projects:     { label: "Projects",     title: "Projects",      sub: "Things I’ve designed, built and researched.", path: "/projects/" },
  research:     { label: "Research",     title: "Research",      sub: "Published, under-review and ongoing work.",   path: "/research/" },
  certificates: { label: "Certificates", title: "Certificates",  sub: "Courses, trainings and skill certifications.", path: "/certificates/" },
  press:        { label: "Media",        title: "In the media",  sub: "Where our work has been featured.",           path: "/press/" },
  posts:        { label: "Blog",         title: "Blog",          sub: "Notes, write-ups and lessons learned.",       path: "/blog/" },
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
// These throw on a network failure on purpose: swr() then keeps whatever is already
// on screen (prerendered HTML), and the page renderers fall back to data.js defaults.
export async function fetchMain() {
  if (!ready) return defaults;
  const { db, f } = await core();
  const s = await f.getDoc(f.doc(db, "portfolio", "main"));
  return s.exists() ? s.data() : defaults;
}
const sortTs = a => a.sort((x, y) => (y.ts || 0) - (x.ts || 0));
export async function fetchList(c, n) {
  const fallback = () => (defaults[c] || []).map(x => ({ ...x })).slice(0, n || 99);
  if (!ready) return fallback();
  const { db, f } = await core();
  if (n) { // small, fast query for home-page previews
    try {
      const s = await f.getDocs(f.query(f.collection(db, c), f.orderBy("ts", "desc"), f.limit(n)));
      if (s.size) return s.docs.map(x => ({ ...x.data(), id: x.id }));
    } catch { }
  }
  const s = await f.getDocs(f.collection(db, c));
  const a = sortTs(s.docs.map(x => ({ ...x.data(), id: x.id })));
  return a.length ? (n ? a.slice(0, n) : a) : fallback();
}
export async function getOne(c, id) {
  if (!ready) return null;
  const { db, f } = await core();
  const s = await f.getDoc(f.doc(db, c, id));
  return s.exists() ? { ...s.data(), id } : null;
}
export async function send(m) { const { db, f } = await core(); await f.addDoc(f.collection(db, "messages"), { ...m, ts: Date.now() }); }

// ---------- rendering ----------
export const chips = t => t ? `<div class="chips">${String(t).split(",").filter(x => x.trim()).map(x => `<span class="chip">${e(x.trim())}</span>`).join("")}</div>` : "";
const sub = (c, x) => (c === "research" ? [x.status, x.venue] : c === "certificates" ? [x.kind, x.issuer] : c === "press" ? [x.outlet] : []).filter(Boolean);
export const slugify = t => String(t || "").toLowerCase().normalize("NFKD")
  .replace(/[^a-z0-9\s-]/g, "").trim().replace(/\s+/g, "-").replace(/-+/g, "-").slice(0, 60);
/** Readable, stable URL for one item. The id is kept as the last segment so /404.html can recover it. */
export const itemSlug = x => { const s = slugify(x.title); return s ? s + "-" + x.id : String(x.id); };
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
    traces += `<path d="${d}" fill="none" stroke="var(--ac)" stroke-width="1.25" stroke-opacity="${(.3 + r() * .45).toFixed(2)}" stroke-linejoin="round"/>`;
    if (r() > .3) { const px = 40 + Math.round(r() * (W - 80)); pads += `<circle cx="${px}" cy="${y}" r="4.5" fill="none" stroke="var(--ac)" stroke-width="1.25"/><circle cx="${px}" cy="${y}" r="1.6" fill="var(--ac)"/>`; }
  }
  const ini = e(String(title || "?").trim()[0] || "?").toUpperCase();
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" role="img" aria-hidden="true" style="background:var(--s2)">
    <defs><pattern id="${gid}" width="16" height="16" patternUnits="userSpaceOnUse">
      <path d="M16 0H0V16" fill="none" stroke="var(--bd)" stroke-width="1"/></pattern></defs>
    <rect width="${W}" height="${H}" fill="url(#${gid})"/>${traces}${pads}
    <text x="${W - 16}" y="${H - 14}" text-anchor="end" font-family="ui-monospace,monospace" font-size="54" font-weight="700" fill="var(--ac)" fill-opacity=".16">${ini}</text>
  </svg>`;
}

export function card(c, x) {
  const href = c === "press" ? (x.link ? U(x.link) : "") : (c === "gallery" ? "" : (x.id ? itemURL(c, x) : ""));
  const img = x.image
    ? `<div class="im"><img loading="lazy" decoding="async" src="${U(x.image)}" alt="" onerror="this.remove()"></div>`
    : (c === "press" ? "" : `<div class="im">${coverSVG(x.title)}</div>`);
  const meta = [x.date, ...sub(c, x)].filter(Boolean).join(" · ");
  const open = href ? `a href="${href}"${c === "press" ? ' target="_blank" rel="noopener"' : ""}` : "div";
  return `<${open} class="card pc rv">${img}<div class="pb">${meta ? `<span class="d">${e(meta)}</span>` : ""}<h3>${e(x.title)}</h3><p>${e(x.desc)}</p>${chips(x.tags)}</div></${href ? "a" : "div"}>`;
}

const LBL = { projects: ["View project", "Source code"], research: ["Read paper", "Download PDF"], certificates: ["Verify credential"], press: ["Read article"] };
export function detail(c, x) {
  const meta = [x.date, ...sub(c, x)].filter(Boolean).join(" · ");
  const rt = c === "posts" ? ` · ${Math.max(1, Math.round(String(x.content || "").split(/\s+/).length / 200))} min read` : "";
  const L = LBL[c] || [];
  const btn = [x.link, x.link2].map((l, i) => l && L[i] ? `<a class="btn ${i ? "" : "p"}" href="${U(l)}" target="_blank" rel="noopener">${L[i]}</a>` : "").join("");
  return `<article class="w art"><a class="back" href="${META[c].path}">← All ${META[c].label.toLowerCase()}</a>
   <div class="d">${e(meta + rt)}</div><h1>${e(x.title)}</h1>${x.authors ? `<p class="auth">${e(x.authors)}</p>` : ""}${chips(x.tags)}
   ${x.image ? `<img class="cov" src="${U(x.image)}" alt="${e(x.title)}" decoding="async">` : ""}
   ${x.desc ? `<p class="lead">${e(x.desc)}</p>` : ""}<div class="md">${md(x.content)}</div>${btn ? `<div class="cta">${btn}</div>` : ""}</article>`;
}

// Small Markdown: headings, bold/italic, lists, quotes, code, links, images, YouTube
export function md(s) {
  const inl = t => t
    .replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (m, a, b) => `<img loading="lazy" decoding="async" src="${U(b.replace(/&amp;/g, "&"))}" alt="${a}">`)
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
    else if ((m = l.match(/^(#{1,3})\s+(.*)/))) { fp(); fu(); const n = m[1].length + 1; o += `<h${n}>${inl(m[2])}</h${n}>`; }
    else if ((m = l.match(/^[-*]\s+(.*)/))) { fp(); if (!ul) { o += "<ul>"; ul = true; } o += `<li>${inl(m[1])}</li>`; }
    else if ((m = l.match(/^&gt;\s?(.*)/))) { fp(); fu(); o += `<blockquote>${inl(m[1])}</blockquote>`; }
    else para.push(l.trim());
  }
  fp(); fu(); return o + (code ? "</code></pre>" : "");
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
