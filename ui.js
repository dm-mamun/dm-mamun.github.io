// ===== Shared page shell + renderers =====
// Every HTML-producing function here is pure, so tools/prerender.mjs can import this
// file in Node and generate exactly the markup the browser would generate.
import {
  defaults, ready, config, SEED, META, e, U, CVU, md, chips, card, detail, itemURL,
  swr, fetchMain, fetchList, getOne, send, initTheme, reveal, img
} from "./lib.js";

// Menu: [path, label] = plain link; [label, [[path, label], ...]] = dropdown group.
export const MENU = [
  ["/", "Home"],
  ["/projects/", "Projects"],
  ["/research/", "Research"],
  ["About", [["/about/", "About me"], ["/experience/", "Experience & Education"], ["/skills/", "Skills"], ["/services/", "Services"], ["/certificates/", "Certificates"]]],
  ["More", [["/achievements/", "Achievements"], ["/press/", "Media"], ["/gallery/", "Gallery"], ["/testimonials/", "Testimonials"]]],
  ["/blog/", "Blog"],
  ["/contact/", "Contact"]
];
/** Paths of sections with no content yet. The prerenderer fills this so empty pages stay out of the menu,
 *  footer and sitemap (they still exist, so old links keep working). */
export const HIDE = new Set();
const vis = items => items.filter(([p]) => !HIDE.has(p));
// A group left with a single visible entry becomes a plain link.
const menu = () => MENU.map(([a, b]) => Array.isArray(b) ? [a, vis(b)] : [a, b]).filter(([a, b]) => Array.isArray(b) ? b.length : !HIDE.has(a)).map(([a, b]) => Array.isArray(b) && b.length === 1 ? b[0] : [a, b]);
const GROUPS = MENU.filter(x => Array.isArray(x[1]));
export const NAV = MENU.filter(x => !Array.isArray(x[1]));
export const MORE = GROUPS.flatMap(g => g[1]);
export const NAME = "Md. Mamun Ahmed";
const $ = id => document.getElementById(id);
const arr = (d, k) => (d[k] || []).filter(Boolean);
const SOCIAL = [["github", "GitHub"], ["linkedin", "LinkedIn"], ["facebook", "Facebook"], ["instagram", "Instagram"], ["youtube", "YouTube"], ["x", "X"]];
export const socHTML = p => SOCIAL.filter(([k]) => p[k]).map(([k, l]) => `<a class="pill" href="${U(p[k])}" target="_blank" rel="noopener">${l}</a>`).join("");


/** Wrap the last word of a heading in <em> (the italic copper accent). Input is plain text. */
export const ital = t => { const w = String(t || "").trim().split(/\s+/); const l = w.pop(); return (w.length ? e(w.join(" ")) + " " : "") + `<em>${e(l)}</em>`; };
/** Animated copper traces for the dark bands. Pure + seeded, so the prerenderer emits identical markup. */
export function traces(seed = 7, W = 1440, H = 620, n = 11) {
  let a = seed >>> 0; const r = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  let paths = "", sig = "", pads = "";
  for (let i = 0; i < n; i++) {
    let x = -20, y = Math.round(30 + (H - 60) * (i + r() * .7) / n), d = `M${x} ${y}`;
    while (x < W + 20) {
      x += 60 + Math.round(r() * 140); d += ` H${x}`;
      if (r() > .4) { const dy = [-40, -28, 28, 40][Math.floor(r() * 4)]; if (y + dy > 20 && y + dy < H - 20) { x += Math.abs(dy); y += dy; d += ` L${x} ${y}`; } }
      if (r() > .72) pads += `<circle cx="${x}" cy="${y}" r="4"/>`;
    }
    paths += `<path d="${d}"/>`;
    if (r() > .35) sig += `<path class="sg" d="${d}" style="--d:${(7 + r() * 9).toFixed(1)}s;--o:-${(r() * 9).toFixed(1)}s"/>`;
  }
  return `<svg class="trc" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false"><g class="tr">${paths}</g><g class="pd">${pads}</g><g>${sig}</g></svg>`;
}

// ---------- shell (pure markup + wiring) ----------
export function navHTML(active, name = NAME) {
  const on = p => p === active ? ' class="on" aria-current="page"' : "";
  return `<div class="w">
    <b class="brand"><a href="/" id="nm">${e(name)}</a></b>
    <nav class="nl" id="nl" aria-label="Main">
      ${menu().map(([a, b], i) => Array.isArray(b)
        ? `<span class="dd${b.some(([p]) => p === active) ? " on" : ""}"><button class="ddb" aria-expanded="false" aria-controls="ddm${i}">${a} <i>▾</i></button>
          <div class="ddm" id="ddm${i}">${b.map(([p, l]) => `<a href="${p}"${on(p)}>${l}</a>`).join("")}</div></span>`
        : `<a href="${a}"${on(a)}>${b}</a>`).join("")}
    </nav>
    <button id="mb" aria-label="Menu" aria-expanded="false">☰</button>
    <button id="th" aria-label="Toggle dark mode" title="Toggle dark mode"><svg class="moon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg><svg class="sun" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg></button></div>`;
}
export function footHTML(p = {}, name = NAME) {
  return `<div class="w fg">
    <div><b>${e(name)}</b><p class="fb" id="fbio">${e(p.title || "Embedded Systems & Robotics Engineer")}</p>${p.email ? `<p class="fb"><a class="fm" href="mailto:${e(p.email)}">${e(p.email)}</a></p>` : ""}<div class="soc" id="fsoc">${socHTML(p)}</div></div>
    ${[["Work", [["/projects/", "Projects"], ["/research/", "Research"], ["/blog/", "Blog"]]], ...GROUPS.map(([g, it]) => [g === "More" ? "Highlights" : g, it])]
      .map(([g, it]) => [g, vis(it)]).filter(([, it]) => it.length)
      .map(([g, it]) => `<div><h2 class="fh">${g}</h2>${it.map(([q, l]) => `<a href="${q}">${l}</a>`).join("")}</div>`).join("")}</div>
    <div class="fc">© ${new Date().getFullYear()} ${e(name)}${p.cv ? ` <span aria-hidden="true">/</span> <a href="${CVU(p.cv)}" target="_blank" rel="noopener">Curriculum vitae (PDF)</a>` : ""} <span aria-hidden="true">/</span> <a href="/contact/">Contact</a></div>`;
}

export function shell(active) {
  initTheme();
  // Enhancements: mark what is already on screen as revealed, then enable entrance effects.
  const vh = innerHeight; document.querySelectorAll(".rv").forEach(el => { if (el.getBoundingClientRect().top < vh) el.classList.add("in"); });
  document.documentElement.classList.add("fx");
  import("/fx.js").then(m => m.init()).catch(() => { });
  const hdr = $("hdr"), ft = $("ft");
  if (!hdr.firstChild) hdr.innerHTML = navHTML(active);   // empty unless prerendered
  if (!ft.firstChild) ft.innerHTML = footHTML();
  initTheme($("th"));
  const mb = $("mb"), dds = [...hdr.querySelectorAll(".dd")];
  const close = (except) => dds.forEach(d => { if (d !== except) { d.classList.remove("open"); d.querySelector(".ddb").setAttribute("aria-expanded", false); } });
  mb.onclick = () => { const o = hdr.classList.toggle("open"); mb.setAttribute("aria-expanded", o); };
  dds.forEach(d => { const b = d.querySelector(".ddb"); b.onclick = ev => { ev.stopPropagation(); close(d); const o = d.classList.toggle("open"); b.setAttribute("aria-expanded", o); }; });
  document.addEventListener("click", ev => { if (!ev.target.closest(".dd")) close(); });
  document.addEventListener("keydown", ev => { if (ev.key === "Escape") close(); });
  addEventListener("scroll", () => hdr.classList.toggle("sticky", scrollY > 8), { passive: true });
  const t = document.createElement("button"); t.id = "top"; t.setAttribute("aria-label", "Back to top"); t.textContent = "↑";
  t.onclick = () => scrollTo({ top: 0, behavior: "smooth" }); document.body.appendChild(t);
  addEventListener("scroll", () => t.classList.toggle("show", scrollY > 600), { passive: true });
}

function hydrate(d) {
  const p = d.profile || {};
  if (p.name) { $("nm").textContent = p.name; document.querySelectorAll(".fg b").forEach(b => b.textContent = p.name); }
  if (p.title) $("fbio").textContent = p.title;
  $("fsoc").innerHTML = socHTML(p);
}
export function header(t, s, extra = "", path = "") {
  return `<div class="bd bd-ph">${traces(t.length * 97 + 3, 1440, 420, 8)}<div class="w ph">${path ? `<p class="eyebrow rv">${e(path)}</p>` : ""}<h1 class="rv">${ital(t)}</h1><p class="sub rv">${e(s)}</p>${extra}</div></div>`;
}
const empty = t => `<div class="w"><p class="none">${e(t)}</p></div>`;
const skeleton = n => `<div class="pg">${Array.from({ length: n }, () => `<div class="card sk-c"><div class="sk-i"></div><div class="pb"><span class="sk-l"></span><span class="sk-l w60"></span></div></div>`).join("")}</div>`;

// ================= pure page markup (shared with the prerenderer) =================
// Achievement categories, in page order: [id (stored in content), heading, one-line description].
export const ACAT = [
  ["competitions", "Competitions & Awards", "International and national robotics contests"],
  ["leadership", "Leadership", "Teams and societies I founded or led"],
  ["teaching", "Teaching & Mentoring", "Workshops I ran and teams I coached"],
  ["cocurricular", "Co-curricular & Training", "Workshops and programmes I took part in"],
  ["volunteering", "Volunteering & Community", "Service outside engineering"]
];
const tl = (a, f) =>`<div class="tl">${a.map(f).join("")}</div>`;
export const SECTION = {
  about: d => {
    const p = d.profile || {};
    return header("About me", "A little more about who I am.", "", "/about") +
      `<div class="w"><div class="two ab2">
        <div class="rv"><div class="md">${p.about ? md(p.about) : `<p>${e(p.bio || "")}</p>`}</div></div>
        <aside class="rv">
          ${(p.address || p.location) ? `<div class="card ic"><span>Location</span><b>${e(p.address || p.location)}</b></div>` : ""}
          ${p.email ? `<div class="card ic"><span>Email</span><a href="mailto:${e(p.email)}">${e(p.email)}</a></div>` : ""}
          ${p.availability ? `<div class="card ic"><span>Availability</span><b>${e(p.availability)}</b></div>` : ""}
          ${p.cv ? `<p><a class="btn p" href="${CVU(p.cv)}" target="_blank" rel="noopener">Download CV</a></p>` : ""}
          <div class="soc">${socHTML(p)}</div>
        </aside></div></div>`;
  },
  services: d => {
    const s = d.services ?? SEED.services;
    return header("What I do", "Areas where I can help.", "", "/services") +
      (s.length ? `<div class="w"><div class="sk">${s.map(x => `<div class="card sv rv"><h2>${e(x.title)}</h2><p>${e(x.desc)}</p></div>`).join("")}</div>
       <p class="mid rv"><a class="btn p" href="/contact/">Discuss a project</a></p></div>` : empty("Nothing here yet."));
  },
  skills: d => {
    const s = arr(d, "skills");
    return header("Skills", "Tools and technologies I work with.", "", "/skills") +
      (s.length ? `<div class="w"><div class="sk">${s.map(x => `<div class="card rv pad"><h2>${e(x.group)}</h2>${chips(x.items)}</div>`).join("")}</div></div>` : empty("Nothing here yet."));
  },
  experience: d => {
    const ex = arr(d, "experience"), ed = d.education ?? SEED.education;
    return header("Experience & Education", "Where I’ve worked, trained and studied.", "", "/experience") +
      `<div class="w"><div class="two">
        <div><h2 class="sh2">Experience</h2>${ex.length ? tl(ex, x => `<div class="ti rv"><span class="d">${e(x.date)}</span><h3>${e(x.role)}</h3><div class="o">${e(x.org)}</div><p>${e(x.desc)}</p></div>`) : `<p class="none">Nothing here yet.</p>`}</div>
        <div><h2 class="sh2">Education</h2>${ed.length ? tl(ed, x => `<div class="ti rv"><span class="d">${e(x.date)}</span><h3>${e(x.degree)}</h3><div class="o">${e(x.school)}</div><p>${e(x.detail)}</p></div>`) : ""}</div>
      </div></div>`;
  },
  achievements: d => {
    const a = arr(d, "achievements");
    if (!a.length) return header("Achievements & Activities", "Competitions, leadership and community work.", "", "/achievements") + empty("Nothing here yet.");
    // Group by category, in the fixed order of ACAT; items without a known category go to "Other activities".
    const known = new Set(ACAT.map(c => c[0]));
    const groups = [...ACAT, ["other", "Other activities", ""]]
      .map(([id, label, blurb]) => [id, label, blurb, a.filter(x => (known.has(x.category) ? x.category : "other") === id)])
      .filter(g => g[3].length);
    const hl = a.filter(x => x.metric);
    const row = x => `<li class="ar rv">
        <span class="d">${e(x.date || "")}</span>
        <div>
          <h3>${e(x.text)}</h3>
          ${x.org ? `<div class="o">${e(x.org)}</div>` : ""}
          ${x.detail ? `<p>${e(x.detail)}</p>` : ""}
          ${(x.points || []).filter(Boolean).length ? `<ul class="apt">${x.points.filter(Boolean).map(p => `<li>${e(p)}</li>`).join("")}</ul>` : ""}
          ${x.link ? `<a class="alk" href="${U(x.link)}" target="_blank" rel="noopener">${e(x.linkLabel || "Evidence")} ↗</a>` : ""}
        </div></li>`;
    const more = [["/certificates/", "Certificates"], ["/gallery/", "Photo gallery"], ["/press/", "Media coverage"]].filter(([p]) => !HIDE.has(p));
    return header("Achievements & Activities", "Competitions, leadership, teaching and community work, grouped by kind.", "", "/achievements") +
      `<div class="w">
        ${hl.length ? `<dl class="stats ahl">${hl.map(x => `<div class="st rv"><dt>${e(x.metricLabel || x.text)}</dt><dd>${e(x.metric)}</dd></div>`).join("")}</dl>` : ""}
        ${groups.length > 1 ? `<nav class="aix rv" aria-label="Sections">${groups.map(([id, label, , it]) => `<a class="pill" href="#${id}">${e(label)} <span class="mono">${it.length}</span></a>`).join("")}</nav>` : ""}
        ${groups.map(([id, label, blurb, it]) => `<section class="asec" id="${id}" aria-labelledby="${id}-h">
          <h2 class="sh2" id="${id}-h">${e(label)}${blurb ? `<small>${e(blurb)}</small>` : ""}</h2>
          <ol class="al">${it.map(row).join("")}</ol></section>`).join("")}
        ${more.length ? `<p class="amore rv">${more.map(([p, l]) => `<a class="btn" href="${p}">${l}</a>`).join("")}</p>` : ""}
      </div>`;
  },
  testimonials: d => {
    const t = arr(d, "testimonials");
    return header("What people say", "Words from supervisors, teammates and collaborators.", "", "/testimonials") +
      (t.length ? `<div class="w"><div class="tg">${t.map(x => `<div class="card tc rv"><p>“${e(x.text)}”</p><div class="who">${x.photo ? `<img src="${U(img(x.photo, 160))}" alt="" loading="lazy">` : `<div class="av">${e((x.name || "?")[0])}</div>`}<div><b>${e(x.name)}</b><small>${e(x.role)}</small></div></div></div>`).join("")}</div></div>` : empty("Nothing here yet."));
  },
  contact: d => {
    const p = d.profile || {};
    const info = [["Email", p.email, p.email && "mailto:" + p.email], ["Phone", p.phone, p.phone && "tel:" + String(p.phone).replace(/\s/g, "")], ["Address", p.address || p.location, ""]].filter(x => x[1]);
    return header("Get in touch", "Have a project, a question or an opportunity? Send me a message.", "", "/contact") +
      `<div class="w"><div class="cg">
        <div class="rv">${info.map(([l, v, h]) => `<div class="card ic"><span>${l}</span>${h ? `<a href="${U(h)}">${e(v)}</a>` : `<b>${e(v)}</b>`}</div>`).join("")}<div class="soc">${socHTML(p)}</div></div>
        <form id="cf" class="card cf rv"><h2>Send a message</h2>
          <label for="cf-n">Name</label><input id="cf-n" name="name" required maxlength="100" autocomplete="name">
          <label for="cf-e">Email</label><input id="cf-e" name="email" type="email" required maxlength="150" autocomplete="email">
          <label for="cf-m">Message</label><textarea id="cf-m" name="message" required maxlength="1900" placeholder="Project, role or question"></textarea>
          <div class="hp2" aria-hidden="true"><label for="cf-w">Leave this empty</label><input id="cf-w" name="website" tabindex="-1" autocomplete="off"></div>
          <button class="btn p" type="submit">Send message</button><div id="cs" role="status"></div></form>
      </div></div>`;
  }
};

export const tagsOf = items => [...new Set(items.flatMap(x => String(x.tags || "").split(",").map(t => t.trim()).filter(Boolean)))].sort();
export const galleryHTML = items => `<div class="w"><div class="gal">${items.map(x => `<figure class="rv" tabindex="0" role="button" aria-label="Open image${x.title ? ": " + e(x.title) : ""}" data-s="${U(img(x.image, 1600))}" data-c="${e(x.title)}"><img loading="lazy" decoding="async" src="${U(img(x.image, 640))}" alt="${e(x.title)}">${x.title ? `<figcaption>${e(x.title)}</figcaption>` : ""}</figure>`).join("")}</div></div>`;

const splitTags = t => String(t || "").split(",").map(x => x.trim()).filter(Boolean);
/** Tags for a list page's filter bar. sel = comma-separated tags chosen in the CMS (Site pages → Filter tags),
 *  shown in that order and only if at least one item uses them. With nothing chosen: tags used by 2+ items. */
export function filterTags(items, sel) {
  const count = {};
  items.forEach(x => new Set(splitTags(x.tags).map(t => t.toLowerCase())).forEach(t => count[t] = (count[t] || 0) + 1));
  const name = {}; items.forEach(x => splitTags(x.tags).forEach(t => name[t.toLowerCase()] ??= t));
  const chosen = splitTags(sel);
  if (chosen.length) return [...new Set(chosen.map(t => t.toLowerCase()))].filter(k => count[k]).map(k => name[k]);
  return Object.keys(count).filter(k => count[k] >= 2).sort().map(k => name[k]);
}
export const hasTag = (x, t) => !t || splitTags(x.tags).some(s => s.toLowerCase() === t.toLowerCase());
export const filterBarHTML = (items, sel) => {
  const tags = filterTags(items, sel);
  return tags.length ? `<div class="fl" id="fl"><button class="on" data-t="">All (${items.length})</button>${tags.map(t => `<button data-t="${e(t)}">${e(t)} (${items.filter(x => hasTag(x, t)).length})</button>`).join("")}</div>` : "";
};

export function LIST_HTML(c, items, sel = "") {
  const m = META[c];
  const path = m.path.replace(/\/$/, "");
  if (c === "gallery") return header(m.title, m.sub, "", path) + (items.length ? galleryHTML(items) : empty("Nothing here yet."));
  return header(m.title, m.sub, `<div id="flw">${filterBarHTML(items, sel)}</div>`, path)
    + `<div class="w"><div class="pg" id="pg">${items.map(x => card(c, x, 2)).join("")}</div>${items.length ? "" : c === "posts" ? `<p class="none">No articles published yet. In the meantime, see the <a href="/projects/">project write-ups</a> and <a href="/research/">research</a>.</p>` : `<p class="none">Nothing here yet.</p>`}</div>`;
}

export const PREVIEWS = [["projects", 0], ["research", 3], ["posts", 3]];
const initials = n => (n || "?").split(/\s+/).filter(w => /\w/.test(w) && !/\.$/.test(w)).slice(0, 2).map(w => w[0]).join("");
export function HERO_HTML(d) {
  const p = d.profile || {}, stats = d.stats ?? SEED.stats, focus = (p.focus || []).filter(Boolean);
  const first = String(p.name || "").trim().split(/\s+/)[1] || "me";
  return `<div class="bd bd-hero">${traces(20260)}<div class="hi-tr" aria-hidden="true">${traces(20260)}</div>
    <header class="hero w"><div class="hi">
    <p class="hand hello">hey, welcome to my lab!</p>
    <h1>${ital(p.name)}</h1><p class="t">${e(p.title)}</p>
    <p class="bio">${e(p.bio)}</p>
    ${focus.length ? `<ul class="focus" aria-label="Areas of expertise">${focus.map(f => `<li>${e(f)}</li>`).join("")}</ul>` : ""}
    <div class="cta"><a class="btn p" href="/projects/">See what I’ve built <span aria-hidden="true">→</span></a>${p.cv ? `<a class="tlink" href="${CVU(p.cv)}" target="_blank" rel="noopener">Download CV <span aria-hidden="true">↓</span></a>` : ""}</div>
    <p class="loc">${[p.location, p.availability].filter(Boolean).map(x => `<span>${e(x)}</span>`).join("")}</p></div>
    <figure class="hp"><div class="tilt"><div class="chipf">${p.photo ? `<img src="${U(img(p.photo, 600))}" alt="Portrait of ${e(p.name)}" width="300" height="300" fetchpriority="high" decoding="async">` : `<div class="ini">${e(initials(p.name))}</div>`}</div></div>
    <figcaption><span>U1</span><span>${e(p.name)}</span><span>${e(p.title || "")}</span></figcaption>
    <span class="hand note" aria-hidden="true">that’s ${e(first.toLowerCase() === "me" ? "me" : "me, " + first)}!</span></figure></header></div>
    ${stats.length ? `<div class="w sw"><dl class="stats">${stats.map(s => `<div class="st rv"><dd>${e(s.value)}</dd><dt>${e(s.label)}</dt></div>`).join("")}</dl></div>` : ""}
    ${p.now ? `<div class="w"><div class="now rv"><b><i aria-hidden="true"></i>Right now</b><span>${e(p.now)}</span></div></div>` : ""}`;
}
/** Projects flagged "featured" in the CMS come first; otherwise the newest. */
export const featured = (items, n = 3) => { const f = items.filter(x => x.featured); return (f.length ? f : items).slice(0, n); };
const HOME_HEAD = { projects: ["Selected work", "Things I’ve built", "Rovers, drones and boards that left the bench: the problem, what I built and how it turned out."], research: ["Research", "Questions I’m chasing", "Every entry shows its status: published, in preparation or ongoing."], posts: ["Notes", "Notes from the bench", "Write-ups on firmware, boards and the bugs in between."] };
const head = (ey, t, s, link = "") => `<div class="sh rv"><div><p class="eyebrow">${e(ey)}</p><h2>${ital(t)}</h2>${s ? `<p class="sub">${e(s)}</p>` : ""}</div>${link}</div>`;
export function PREVIEW_HTML(lists) {
  return PREVIEWS.map(([c], i) => {
    let items = lists[i] || []; if (c === "projects") items = featured(items, 3);
    if (!items.length) return "";
    const m = META[c], [ey, t, s] = HOME_HEAD[c];
    return `<section class="w">${head(ey, t, s, `<a class="btn" href="${m.path}">All ${m.label.toLowerCase()} <span aria-hidden="true">→</span></a>`)}
      <div class="pg${c === "projects" ? " pg3" : ""}">${items.map(x => card(c, x)).join("")}</div></section>`;
  }).join("");
}
/** Experience snapshot, skills and contact band (home page, from main.json). */
export function TAIL_HTML(d) {
  const p = d.profile || {}, ex = arr(d, "experience").slice(0, 4), sk = arr(d, "skills").filter(x => !/^professional$/i.test(x.group)).slice(0, 6);
  return `${ex.length || sk.length ? `<section class="w"><div class="two hx">
      ${ex.length ? `<div>${head("Experience", "Where I’ve worked", "", `<a class="btn" href="/experience/">Full history <span aria-hidden="true">→</span></a>`)}${tl(ex, x => `<div class="ti rv"><span class="d">${e(x.date)}</span><h3>${e(x.role)}</h3><div class="o">${e(x.org)}</div></div>`)}</div>` : ""}
      ${sk.length ? `<div>${head("Toolbox", "What I work with", "", `<a class="btn" href="/skills/">All skills <span aria-hidden="true">→</span></a>`)}<dl class="skl">${sk.map(x => `<div class="rv"><dt>${e(x.group)}</dt><dd>${chips(x.items)}</dd></div>`).join("")}</dl></div>` : ""}
    </div></section>` : ""}
    <section class="w"><div class="band rv">${traces(404, 1200, 360, 6)}<div><p class="hand">got a board on the bench?</p><h2>Let’s build something <em>that moves.</em></h2><p class="sub">I’m ${e((p.availability || "open to opportunities").toLowerCase())}: embedded and robotics roles, research collaboration and technical training.</p></div>
      <div class="cta"><a class="btn p" href="/contact/">Contact me</a>${p.email ? `<a class="btn" href="mailto:${e(p.email)}">${e(p.email)}</a><button class="btn cpy" type="button" data-copy="${e(p.email)}">Copy</button>` : ""}</div></div></section>`;
}
/** Previous / next / related items for internal linking on a detail page. */
export function ctxFor(c, list, x) {
  const i = list.findIndex(y => y.id === x.id);
  const tags = new Set(String(x.tags || "").toLowerCase().split(",").map(t => t.trim()).filter(Boolean));
  const score = y => String(y.tags || "").toLowerCase().split(",").map(t => t.trim()).filter(t => tags.has(t)).length;
  const related = c === "projects" || c === "posts" ? list.filter(y => y.id !== x.id).map(y => [score(y), y]).filter(([s]) => s > 0).sort((a, b) => b[0] - a[0]).map(([, y]) => y).slice(0, 3) : [];
  return { prev: i > 0 ? list[i - 1] : null, next: i >= 0 && i < list.length - 1 ? list[i + 1] : null, related };
}
export const ITEM_HTML = (c, x, ctx) => detail(c, x, ctx);

// ================= client page runners =================
export function mainPage(active, kind) {
  shell(active);
  const app = $("app");
  swr("main", fetchMain, (data, o = {}) => {
    const d = data || defaults;
    if (!o.pre) { hydrate(d); app.innerHTML = SECTION[kind](d); reveal(); }
    if (kind === "contact") wireForm(d.profile || {});
  });
}

export function listPage(active, c) {
  shell(active);
  const app = $("app");
  let items = [], sel = "", mainSeen = false;
  const fsel = d => ((d && d.filters) || {})[c] || "";
  const bar = () => { const w = $("flw"); if (w) w.innerHTML = filterBarHTML(items, sel); };
  app.addEventListener("click", ev => {
    const b = ev.target.closest("#fl button"); if (!b) return;
    $("fl").querySelectorAll("button").forEach(x => x.classList.toggle("on", x === b));
    $("pg").innerHTML = items.filter(x => hasTag(x, b.dataset.t)).map(x => card(c, x, 2)).join("");
    reveal();
  });
  swr("list:" + c, () => fetchList(c), (data, o = {}) => {
    items = data || (defaults[c] || []);
    if (!o.pre) { app.innerHTML = LIST_HTML(c, items, sel); reveal(); }
    if (c === "gallery") lightbox();
  });
  swr("main", fetchMain, (d, o = {}) => {
    if (!d) return;
    if (!o.pre) hydrate(d);
    const ns = fsel(d);
    if (ns !== sel || (!o.pre && !mainSeen)) { sel = ns; if (items.length) bar(); }
    mainSeen = true;
  });
}

export function itemPage(active, c) {
  shell(active);
  const app = $("app");
  // /projects/<slug>-<id>/ when prerendered, ?id=<id> as a fallback
  const q = new URLSearchParams(location.search).get("id");
  const seg = location.pathname.replace(/\/+$/, "").split("/").pop();
  const id = q || (seg && seg !== "item.html" ? seg : "");
  if (!id) { location.replace(META[c].path); return; }
  swr("main", fetchMain, (d, o = {}) => { if (d && !o.pre) hydrate(d); });
  swr("item:" + c + ":" + id, () => getOne(c, id), (x, o = {}) => {
    if (o.pre) return;
    if (!x) { app.innerHTML = `<div class="w ph"><p class="none">Item not found. <a href="${META[c].path}">Back to ${META[c].label.toLowerCase()}</a></p></div>`; return; }
    document.title = x.title + " · " + NAME;
    const dsc = document.querySelector("meta[name=description]");
    if (dsc) dsc.content = (x.desc || String(x.content || "").replace(/[#*`>\-]/g, "")).slice(0, 155);
    app.innerHTML = ITEM_HTML(c, x);
    reveal();
    fetchList(c).then(list => { app.innerHTML = ITEM_HTML(c, x, ctxFor(c, list, x)); reveal(); }).catch(() => { });
  });
}

export function homePage() {
  shell("/");
  const app = $("app");
  let pre = false;
  swr("main", fetchMain, (data, o = {}) => {
    pre = pre || !!o.pre;
    if (o.pre) return;
    const d = data || defaults;
    hydrate(d);
    let h = $("top-h");
    if (!h) { app.innerHTML = `<div id="top-h"></div><div id="prev">${skeleton(3)}</div><div id="tail"></div>`; h = $("top-h"); }
    h.innerHTML = HERO_HTML(d); $("tail").innerHTML = TAIL_HTML(d); reveal();
  });
  Promise.all(PREVIEWS.map(([c, n]) => {
    let failed = false;
    return swr(`home:${c}`, () => fetchList(c, n), (d, o = {}) => { if (o.pre) pre = true; if (d == null) failed = true; })
      .then(d => d || (failed ? (defaults[c] || []).slice(0, n) : []));
  })).then(lists => {
    if (pre && $("prev") && !$("prev").querySelector(".sk-c")) return;   // prerendered and unchanged
    const box = $("prev"); if (!box) return;
    box.innerHTML = PREVIEW_HTML(lists); reveal();
  });
}

// ---------- wiring ----------
function wireForm(p) {
  const cf = $("cf"), cs = $("cs"); if (!cf) return;
  cf.onsubmit = async ev => {
    ev.preventDefault();
    const f = new FormData(cf); if (f.get("website")) return;
    const m = { name: f.get("name").trim(), email: f.get("email").trim(), message: f.get("message").trim() };
    if (!config.formKey) { location.href = `mailto:${p.email}?subject=${encodeURIComponent("Message from " + m.name)}&body=${encodeURIComponent(m.message + "\n\n" + m.email)}`; return; }
    try { if (Date.now() - (+localStorage.getItem("ls") || 0) < 30000) { cs.textContent = "Please wait a moment before sending again."; return; } } catch { }
    const b = cf.querySelector("button"); b.disabled = true; cs.textContent = "Sending…";
    try { await send(m); cf.reset(); cs.textContent = "Thank you! Your message has been sent."; try { localStorage.setItem("ls", Date.now()); } catch { } }
    catch { cs.textContent = "Sorry, something went wrong. Please email me directly."; }
    b.disabled = false;
  };
}
function lightbox() {
  let lb = $("lb");
  if (!lb) { lb = document.createElement("div"); lb.id = "lb"; lb.setAttribute("role", "dialog"); lb.setAttribute("aria-label", "Image viewer"); document.body.appendChild(lb); lb.onclick = () => lb.classList.remove("on"); addEventListener("keydown", ev => ev.key === "Escape" && lb.classList.remove("on")); }
  document.querySelectorAll(".gal figure").forEach(f => {
    const open = () => { lb.innerHTML = `<img src="${f.dataset.s}" alt="${e(f.dataset.c)}"><span>${e(f.dataset.c)}</span>`; lb.classList.add("on"); };
    f.onclick = open; f.onkeydown = ev => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); open(); } };
  });
}
