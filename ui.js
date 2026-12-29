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
  ["About", [["/about/", "About me"], ["/experience/", "Experience & Education"], ["/skills/", "Skills"], ["/services/", "Services"]]],
  ["Work", [["/projects/", "Projects"], ["/research/", "Research"], ["/certificates/", "Certificates"]]],
  ["Highlights", [["/achievements/", "Achievements"], ["/press/", "Media"], ["/gallery/", "Gallery"], ["/testimonials/", "Testimonials"]]],
  ["/blog/", "Blog"],
  ["/contact/", "Contact"]
];
const GROUPS = MENU.filter(x => Array.isArray(x[1]));
export const NAV = MENU.filter(x => !Array.isArray(x[1]));
export const MORE = GROUPS.flatMap(g => g[1]);
export const NAME = "Md. Mamun Ahmed";
const $ = id => document.getElementById(id);
const arr = (d, k) => (d[k] || []).filter(Boolean);
const SOCIAL = [["github", "GitHub"], ["linkedin", "LinkedIn"], ["facebook", "Facebook"], ["instagram", "Instagram"], ["youtube", "YouTube"], ["x", "X"]];
export const socHTML = p => SOCIAL.filter(([k]) => p[k]).map(([k, l]) => `<a class="pill" href="${U(p[k])}" target="_blank" rel="noopener">${l}</a>`).join("");

// ---------- shell (pure markup + wiring) ----------
export function navHTML(active, name = NAME) {
  const on = p => p === active ? ' class="on" aria-current="page"' : "";
  return `<div class="w">
    <b class="brand"><a href="/" id="nm">${e(name)}</a></b>
    <nav class="nl" id="nl" aria-label="Main">
      ${MENU.map(([a, b], i) => Array.isArray(b)
        ? `<span class="dd${b.some(([p]) => p === active) ? " on" : ""}"><button class="ddb" aria-expanded="false" aria-controls="ddm${i}">${a} <i>▾</i></button>
          <div class="ddm" id="ddm${i}">${b.map(([p, l]) => `<a href="${p}"${on(p)}>${l}</a>`).join("")}</div></span>`
        : `<a href="${a}"${on(a)}>${b}</a>`).join("")}
    </nav>
    <button id="mb" aria-label="Menu" aria-expanded="false">☰</button>
    <button id="th" aria-label="Toggle dark mode" title="Toggle dark mode"><svg class="moon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg><svg class="sun" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg></button></div>`;
}
export function footHTML(p = {}, name = NAME) {
  return `<div class="w fg">
    <div><b>${e(name)}</b><p class="fb" id="fbio">${e(p.title || "Electrical & Electronic Engineer · Robotics, embedded systems and automation.")}</p><div class="soc" id="fsoc">${socHTML(p)}</div></div>
    ${GROUPS.map(([g, items]) => `<div><h4>${g}</h4>${items.map(([q, l]) => `<a href="${q}">${l}</a>`).join("")}</div>`).join("")}</div>
    <div class="fc">© ${new Date().getFullYear()} ${e(name)}. All rights reserved. · <a href="/contact/">Get in touch</a></div>`;
}

export function shell(active) {
  initTheme();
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
  return `<div class="w ph">${path ? `<p class="eyebrow rv">${e(path)}</p>` : ""}<h1 class="rv">${e(t)}</h1><p class="sub rv">${e(s)}</p>${extra}</div>`;
}
const empty = t => `<div class="w"><p class="none">${e(t)}</p></div>`;
const skeleton = n => `<div class="pg">${Array.from({ length: n }, () => `<div class="card sk-c"><div class="sk-i"></div><div class="pb"><span class="sk-l"></span><span class="sk-l w60"></span></div></div>`).join("")}</div>`;

// ================= pure page markup (shared with the prerenderer) =================
const tl = (a, f) => `<div class="tl">${a.map(f).join("")}</div>`;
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
      (s.length ? `<div class="w"><div class="sk">${s.map(x => `<div class="card sv rv"><h3>${e(x.title)}</h3><p>${e(x.desc)}</p></div>`).join("")}</div>
       <p class="mid rv"><a class="btn p" href="/contact/">Discuss a project</a></p></div>` : empty("Nothing here yet."));
  },
  skills: d => {
    const s = arr(d, "skills");
    return header("Skills", "Tools and technologies I work with.", "", "/skills") +
      (s.length ? `<div class="w"><div class="sk">${s.map(x => `<div class="card rv pad"><h3>${e(x.group)}</h3>${chips(x.items)}</div>`).join("")}</div></div>` : empty("Nothing here yet."));
  },
  experience: d => {
    const ex = arr(d, "experience"), ed = d.education ?? SEED.education;
    return header("Experience & Education", "Where I’ve worked, trained and studied.", "", "/experience") +
      `<div class="w"><div class="two">
        <div><h3 class="sh2">Experience</h3>${ex.length ? tl(ex, x => `<div class="ti rv"><span class="d">${e(x.date)}</span><h3>${e(x.role)}</h3><div class="o">${e(x.org)}</div><p>${e(x.desc)}</p></div>`) : `<p class="none">Nothing here yet.</p>`}</div>
        <div><h3 class="sh2">Education</h3>${ed.length ? tl(ed, x => `<div class="ti rv"><span class="d">${e(x.date)}</span><h3>${e(x.degree)}</h3><div class="o">${e(x.school)}</div><p>${e(x.detail)}</p></div>`) : ""}</div>
      </div></div>`;
  },
  achievements: d => {
    const a = arr(d, "achievements");
    return header("Achievements & Activities", "Competitions, leadership and community work.", "", "/achievements") +
      (a.length ? `<div class="w"><div class="ac">${a.map(x => `<div class="card rv"><span>${e(x.text)}</span><span class="d">${e(x.date)}</span></div>`).join("")}</div></div>` : empty("Nothing here yet."));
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
        <form id="cf" class="card cf rv"><h3>Send a message</h3>
          <input name="name" placeholder="Your name" required maxlength="100" autocomplete="name">
          <input name="email" type="email" placeholder="Your email" required maxlength="150" autocomplete="email">
          <textarea name="message" placeholder="How can I help?" required maxlength="1900"></textarea>
          <input name="website" class="hp2" tabindex="-1" autocomplete="off" aria-hidden="true">
          <button class="btn p" type="submit">Send message</button><div id="cs" role="status"></div></form>
      </div></div>`;
  }
};

export const tagsOf = items => [...new Set(items.flatMap(x => String(x.tags || "").split(",").map(t => t.trim()).filter(Boolean)))].sort();
export const galleryHTML = items => `<div class="w"><div class="gal">${items.map(x => `<figure class="rv" data-s="${U(img(x.image, 1600))}" data-c="${e(x.title)}"><img loading="lazy" decoding="async" src="${U(img(x.image, 640))}" alt="${e(x.title)}">${x.title ? `<figcaption>${e(x.title)}</figcaption>` : ""}</figure>`).join("")}</div></div>`;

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
    + `<div class="w"><div class="pg" id="pg">${items.map(x => card(c, x)).join("")}</div>${items.length ? "" : `<p class="none">Nothing here yet.</p>`}</div>`;
}

const EXPLORE = [["/services/", "Services", "What I can help with"], ["/certificates/", "Certificates", "Courses and trainings"], ["/press/", "Media", "Coverage of our work"], ["/gallery/", "Gallery", "Photos from the field"], ["/achievements/", "Achievements", "Competitions and leadership"], ["/testimonials/", "Testimonials", "What people say"]];
const exploreHTML = () => `<section class="w"><div class="sh rv"><div><p class="eyebrow">Index</p><h2>Explore more</h2><p class="sub">Every part of my work has its own page.</p></div></div>
  <div class="sk">${EXPLORE.map(([p, t, s]) => `<a class="card sv rv ex" href="${p}"><h3>${t}</h3><p>${s}</p></a>`).join("")}</div></section>`;

export const PREVIEWS = [["projects", 6], ["posts", 3], ["research", 3]];
export function HERO_HTML(d) {
  const p = d.profile || {}, stats = d.stats ?? SEED.stats;
  const ini = (p.name || "?").split(/\s+/).filter(w => /\w/.test(w) && !/\.$/.test(w)).slice(0, 2).map(w => w[0]).join("");
  return `<header class="hero w"><div class="rv in">
    ${p.location ? `<span class="badge">${e(p.location)}</span>` : ""}${p.availability ? `<span class="badge av"><i></i>${e(p.availability)}</span>` : ""}
    <h1>${e(p.name)}</h1><p class="t">${e(p.title)}</p><p class="bio">${e(p.bio)}</p>
    <div class="cta"><a class="btn p" href="/contact/">Get in touch</a><a class="btn" href="/projects/">View projects</a>${p.cv ? `<a class="btn" href="${CVU(p.cv)}" target="_blank" rel="noopener">Download CV</a>` : ""}</div>
    <div class="soc">${socHTML(p)}</div></div>
    <div class="hp rv in">${p.photo ? `<img src="${U(img(p.photo, 480))}" alt="${e(p.name)}" fetchpriority="high">` : `<div class="ini">${e(ini)}</div>`}</div></header>
    ${stats.length ? `<div class="w"><div class="stats">${stats.map(s => `<div class="st rv"><b>${e(s.value)}</b><span>${e(s.label)}</span></div>`).join("")}</div></div>` : ""}
    ${p.now ? `<div class="w"><div class="now rv"><b>Currently</b><span>${e(p.now)}</span></div></div>` : ""}`;
}
export function PREVIEW_HTML(lists) {
  return PREVIEWS.map(([c], i) => {
    const items = lists[i] || []; if (!items.length) return "";
    const m = META[c];
    return `<section class="w"><div class="sh rv"><div><p class="eyebrow">${m.label}</p><h2>${m.title}</h2><p class="sub">${m.sub}</p></div><a class="btn" href="${m.path}">All ${m.label.toLowerCase()}</a></div>
      <div class="pg">${items.map(x => card(c, x)).join("")}</div></section>`;
  }).join("") + exploreHTML();
}
export const ITEM_HTML = (c, x) => detail(c, x);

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
    $("pg").innerHTML = items.filter(x => hasTag(x, b.dataset.t)).map(x => card(c, x)).join("");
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
    if (!h) { app.innerHTML = `<div id="top-h"></div><div id="prev">${skeleton(3)}</div>`; h = $("top-h"); }
    h.innerHTML = HERO_HTML(d); reveal();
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
  if (!lb) { lb = document.createElement("div"); lb.id = "lb"; document.body.appendChild(lb); lb.onclick = () => lb.classList.remove("on"); addEventListener("keydown", ev => ev.key === "Escape" && lb.classList.remove("on")); }
  document.querySelectorAll(".gal figure").forEach(f => f.onclick = () => { lb.innerHTML = `<img src="${f.dataset.s}" alt=""><span>${e(f.dataset.c)}</span>`; lb.classList.add("on"); });
}
