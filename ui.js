// ===== Shared page shell + per-page renderers =====
import {
  defaults, ready, SEED, META, e, U, md, chips, card, detail, itemURL,
  swr, fetchMain, fetchList, getOne, send, initTheme, reveal
} from "./lib.js";

export const NAV = [["/", "Home"], ["/about/", "About"], ["/projects/", "Projects"], ["/research/", "Research"], ["/experience/", "Experience"], ["/blog/", "Blog"], ["/contact/", "Contact"]];
export const MORE = [["/services/", "Services"], ["/certificates/", "Certificates"], ["/press/", "Media"], ["/gallery/", "Gallery"], ["/skills/", "Skills"], ["/achievements/", "Achievements"], ["/testimonials/", "Testimonials"]];
const $ = id => document.getElementById(id);
const arr = (d, k) => (d[k] || []).filter(Boolean);
const NAME = "Md. Mamun Ahmed";

// ---------- shell ----------
export function shell(active) {
  initTheme();
  const on = p => p === active ? ' class="on" aria-current="page"' : "";
  $("hdr").innerHTML = `<div class="w">
    <b class="brand"><a href="/" id="nm">${NAME}</a></b>
    <nav class="nl" id="nl" aria-label="Main">
      ${NAV.map(([p, l]) => `<a href="${p}"${on(p)}>${l}</a>`).join("")}
      <span class="dd"><button class="ddb" id="ddb" aria-expanded="false">More <i>▾</i></button>
        <div class="ddm">${MORE.map(([p, l]) => `<a href="${p}"${on(p)}>${l}</a>`).join("")}</div></span>
    </nav>
    <button id="mb" aria-label="Menu" aria-expanded="false">☰</button>
    <button id="th" aria-label="Toggle theme">◐</button></div>`;
  $("ft").innerHTML = `<div class="w fg">
    <div><b>${NAME}</b><p class="fb" id="fbio">Electrical &amp; Electronic Engineer · Robotics, embedded systems and automation.</p><div class="soc" id="fsoc"></div></div>
    <div><h4>Explore</h4>${NAV.slice(1).map(([p, l]) => `<a href="${p}">${l}</a>`).join("")}</div>
    <div><h4>More</h4>${MORE.map(([p, l]) => `<a href="${p}">${l}</a>`).join("")}</div></div>
    <div class="fc">© ${new Date().getFullYear()} ${NAME} · <a href="/contact/">Get in touch</a></div>`;
  initTheme($("th"));
  const hdr = $("hdr"), mb = $("mb"), ddb = $("ddb");
  mb.onclick = () => { const o = hdr.classList.toggle("open"); mb.setAttribute("aria-expanded", o); };
  ddb.onclick = ev => { ev.stopPropagation(); const d = ddb.parentElement, o = d.classList.toggle("open"); ddb.setAttribute("aria-expanded", o); };
  document.addEventListener("click", ev => { if (!ev.target.closest(".dd")) { document.querySelectorAll(".dd.open").forEach(d => { d.classList.remove("open"); ddb.setAttribute("aria-expanded", false); }); } });
  addEventListener("scroll", () => hdr.classList.toggle("sticky", scrollY > 8), { passive: true });
  const t = document.createElement("button"); t.id = "top"; t.setAttribute("aria-label", "Back to top"); t.textContent = "↑";
  t.onclick = () => scrollTo({ top: 0, behavior: "smooth" }); document.body.appendChild(t);
  addEventListener("scroll", () => t.classList.toggle("show", scrollY > 600), { passive: true });
}

const SOCIAL = [["github", "GitHub"], ["linkedin", "LinkedIn"], ["facebook", "Facebook"], ["instagram", "Instagram"], ["youtube", "YouTube"], ["x", "X"]];
const socHTML = p => SOCIAL.filter(([k]) => p[k]).map(([k, l]) => `<a class="pill" href="${U(p[k])}" target="_blank" rel="noopener">${l}</a>`).join("");

function hydrate(d) {
  const p = d.profile || {};
  if (p.name) { $("nm").textContent = p.name; document.querySelectorAll(".fg b").forEach(b => b.textContent = p.name); }
  if (p.title) $("fbio").textContent = p.title;
  $("fsoc").innerHTML = socHTML(p);
}
const title = t => { document.title = t + " · " + NAME; };
export function header(t, s, extra = "") {
  return `<div class="w ph"><h1 class="rv">${e(t)}</h1><p class="sub rv">${e(s)}</p>${extra}</div>`;
}
const empty = t => `<div class="w"><p class="none">${e(t)}</p></div>`;
const skeleton = n => `<div class="pg">${Array.from({ length: n }, () => `<div class="card sk-c"><div class="sk-i"></div><div class="pb"><span class="sk-l"></span><span class="sk-l w60"></span></div></div>`).join("")}</div>`;

// ---------- generic page runners ----------
function run(active, key, fetcher, render) {
  shell(active);
  const app = $("app");
  return swr(key, fetcher, (data, cached) => {
    render(app, data);
    reveal();
    if (!cached) document.dispatchEvent(new Event("page:ready"));
  });
}

/** Pages whose content lives in the single portfolio/main document. */
export function mainPage(active, kind) {
  run(active, "main", fetchMain, (app, data) => {
    const d = data || defaults;
    hydrate(d);
    app.innerHTML = SECTION[kind](d);
    if (kind === "contact") wireForm(d.profile || {});
  });
}

/** Collection list pages with tag filtering. */
export function listPage(active, c) {
  const m = META[c];
  run(active, "list:" + c, () => fetchList(c), (app, items) => {
    items = items || [];
    if (c === "gallery") { app.innerHTML = header(m.title, m.sub) + (items.length ? galleryHTML(items) : empty("Nothing here yet.")); lightbox(); return; }
    const tags = [...new Set(items.flatMap(x => String(x.tags || "").split(",").map(t => t.trim()).filter(Boolean)))].sort();
    app.innerHTML = header(m.title, m.sub,
      tags.length ? `<div class="fl rv" id="fl"><button class="on" data-t="">All (${items.length})</button>${tags.map(t => `<button data-t="${e(t)}">${e(t)}</button>`).join("")}</div>` : "")
      + `<div class="w"><div class="pg" id="pg"></div>${items.length ? "" : `<p class="none">Nothing here yet.</p>`}</div>`;
    const draw = t => { $("pg").innerHTML = items.filter(x => !t || String(x.tags || "").split(",").map(s => s.trim()).includes(t)).map(x => card(c, x)).join(""); reveal(); };
    draw("");
    const fl = $("fl");
    if (fl) fl.onclick = ev => { const b = ev.target.closest("button"); if (!b) return; fl.querySelectorAll("button").forEach(x => x.classList.toggle("on", x === b)); draw(b.dataset.t); };
  });
  swr("main", fetchMain, d => d && hydrate(d));
}

/** Single-item detail pages. */
export function itemPage(active, c) {
  shell(active);
  const app = $("app"), id = new URLSearchParams(location.search).get("id");
  if (!id) { location.replace(META[c].path); return; }
  swr("main", fetchMain, d => d && hydrate(d));
  swr(`item:${c}:${id}`, () => getOne(c, id), (x) => {
    if (!x) { app.innerHTML = `<div class="w ph"><p class="none">Item not found. <a href="${META[c].path}">Back to ${META[c].label.toLowerCase()}</a></p></div>`; return; }
    title(x.title);
    const dsc = document.querySelector("meta[name=description]");
    if (dsc) dsc.content = (x.desc || String(x.content || "").replace(/[#*`>\-]/g, "")).slice(0, 155);
    app.innerHTML = detail(c, x);
    reveal();
  });
}

// ---------- home ----------
export function homePage() {
  shell("/");
  const app = $("app");
  app.innerHTML = `<div id="top-h"></div><div id="prev">${skeleton(3)}</div>`;
  swr("main", fetchMain, data => {
    const d = data || defaults, p = d.profile || {};
    hydrate(d);
    const stats = d.stats ?? SEED.stats;
    const ini = (p.name || "?").split(/\s+/).filter(w => /\w/.test(w) && !/\.$/.test(w)).slice(0, 2).map(w => w[0]).join("");
    $("top-h").innerHTML = `<header class="hero w"><div class="rv in">
      ${p.location ? `<span class="badge">${e(p.location)}</span>` : ""}${p.availability ? `<span class="badge av"><i></i>${e(p.availability)}</span>` : ""}
      <h1>Hi, I’m <span class="g">${e(p.name)}</span></h1><p class="t">${e(p.title)}</p><p class="bio">${e(p.bio)}</p>
      <div class="cta"><a class="btn p" href="/contact/">Get in touch</a><a class="btn" href="/projects/">View projects</a>${p.cv ? `<a class="btn" href="${U(p.cv)}" target="_blank" rel="noopener">Download CV</a>` : ""}</div>
      <div class="soc">${socHTML(p)}</div></div>
      <div class="hp rv in">${p.photo ? `<img src="${U(p.photo)}" alt="${e(p.name)}" fetchpriority="high">` : `<div class="ini">${e(ini)}</div>`}</div></header>
      ${stats.length ? `<div class="stats w">${stats.map(s => `<div class="st rv"><b class="g">${e(s.value)}</b><span>${e(s.label)}</span></div>`).join("")}</div>` : ""}
      ${p.now ? `<div class="w"><div class="card now rv"><b>Currently</b>${e(p.now)}</div></div>` : ""}
      ${p.about ? `<section class="w"><h2 class="rv">About me</h2><div class="card rv ab"><div class="md">${md(String(p.about).split("\n").slice(0, 6).join("\n"))}</div><p><a class="btn" href="/about/">Read more →</a></p></div></section>` : ""}`;
    reveal();
  });

  // Previews: three small, limited queries instead of loading every collection.
  const P = [["projects", 6], ["posts", 3], ["research", 3]];
  Promise.all(P.map(([c, n]) => swr(`home:${c}`, () => fetchList(c, n), () => { }))).then(res => {
    const box = $("prev");
    box.innerHTML = P.map(([c], i) => {
      const items = res[i] || [];
      if (!items.length) return "";
      const m = META[c];
      return `<section class="w"><div class="sh rv"><div><h2>${m.title}</h2><p class="sub">${m.sub}</p></div><a class="btn" href="${m.path}">View all →</a></div>
        <div class="pg">${items.map(x => card(c, x)).join("")}</div></section>`;
    }).join("") + exploreHTML();
    reveal();
  });
}
const EXPLORE = [["/services/", "Services", "What I can help with"], ["/certificates/", "Certificates", "Courses and trainings"], ["/press/", "Media", "Coverage of our work"], ["/gallery/", "Gallery", "Photos from the field"], ["/achievements/", "Achievements", "Competitions and leadership"], ["/testimonials/", "Testimonials", "What people say"]];
const exploreHTML = () => `<section class="w"><h2 class="rv">Explore more</h2><p class="sub rv">Every part of my work has its own page.</p>
  <div class="sk">${EXPLORE.map(([p, t, s]) => `<a class="card sv rv ex" href="${p}"><h3>${t} <span>→</span></h3><p>${s}</p></a>`).join("")}</div></section>`;

// ---------- single-document sections ----------
const tl = (a, f) => `<div class="tl">${a.map(f).join("")}</div>`;
const SECTION = {
  about: d => {
    const p = d.profile || {};
    return header("About me", "A little more about who I am.") +
      `<div class="w"><div class="two ab2">
        <div class="card rv pad">${p.about ? `<div class="md">${md(p.about)}</div>` : `<p>${e(p.bio || "")}</p>`}</div>
        <aside class="rv">
          <div class="card ic"><span>Location</span><b>${e(p.address || p.location || "")}</b></div>
          ${p.email ? `<div class="card ic"><span>Email</span><a href="mailto:${e(p.email)}">${e(p.email)}</a></div>` : ""}
          ${p.availability ? `<div class="card ic"><span>Availability</span><b>${e(p.availability)}</b></div>` : ""}
          ${p.cv ? `<p><a class="btn p" href="${U(p.cv)}" target="_blank" rel="noopener">Download CV</a></p>` : ""}
          <div class="soc">${socHTML(p)}</div>
        </aside></div></div>`;
  },
  services: d => {
    const s = d.services ?? SEED.services;
    return header("What I do", "Areas where I can help.") +
      (s.length ? `<div class="w"><div class="sk">${s.map(x => `<div class="card sv rv"><h3>${e(x.title)}</h3><p>${e(x.desc)}</p></div>`).join("")}</div>
       <p class="mid rv"><a class="btn p" href="/contact/">Discuss a project</a></p></div>` : empty("Nothing here yet."));
  },
  skills: d => {
    const s = arr(d, "skills");
    return header("Skills", "Tools and technologies I work with.") +
      (s.length ? `<div class="w"><div class="sk">${s.map(x => `<div class="card rv pad"><h3>${e(x.group)}</h3>${chips(x.items)}</div>`).join("")}</div></div>` : empty("Nothing here yet."));
  },
  experience: d => {
    const ex = arr(d, "experience"), ed = d.education ?? SEED.education;
    return header("Experience & Education", "Where I’ve worked, trained and studied.") +
      `<div class="w"><div class="two">
        <div><h3 class="sh2">Experience</h3>${ex.length ? tl(ex, x => `<div class="ti rv"><span class="d">${e(x.date)}</span><h3>${e(x.role)}</h3><div class="o">${e(x.org)}</div><p>${e(x.desc)}</p></div>`) : `<p class="none">Nothing here yet.</p>`}</div>
        <div><h3 class="sh2">Education</h3>${ed.length ? tl(ed, x => `<div class="ti rv"><span class="d">${e(x.date)}</span><h3>${e(x.degree)}</h3><div class="o">${e(x.school)}</div><p>${e(x.detail)}</p></div>`) : ""}</div>
      </div></div>`;
  },
  achievements: d => {
    const a = arr(d, "achievements");
    return header("Achievements & Activities", "Competitions, leadership and community work.") +
      (a.length ? `<div class="w"><div class="ac">${a.map(x => `<div class="card rv"><span>${e(x.text)}</span><span class="d">${e(x.date)}</span></div>`).join("")}</div></div>` : empty("Nothing here yet."));
  },
  testimonials: d => {
    const t = arr(d, "testimonials");
    return header("What people say", "Words from supervisors, teammates and collaborators.") +
      (t.length ? `<div class="w"><div class="tg">${t.map(x => `<div class="card tc rv"><p>“${e(x.text)}”</p><div class="who">${x.photo ? `<img src="${U(x.photo)}" alt="" loading="lazy">` : `<div class="av">${e((x.name || "?")[0])}</div>`}<div><b>${e(x.name)}</b><small>${e(x.role)}</small></div></div></div>`).join("")}</div></div>` : empty("Nothing here yet."));
  },
  contact: d => {
    const p = d.profile || {};
    const info = [["Email", p.email, p.email && "mailto:" + p.email], ["Phone", p.phone, p.phone && "tel:" + String(p.phone).replace(/\s/g, "")], ["Address", p.address || p.location, ""]].filter(x => x[1]);
    return header("Get in touch", "Have a project, a question or an opportunity? Send me a message.") +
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

function wireForm(p) {
  const cf = $("cf"), cs = $("cs"); if (!cf) return;
  cf.onsubmit = async ev => {
    ev.preventDefault();
    const f = new FormData(cf); if (f.get("website")) return;
    const m = { name: f.get("name").trim(), email: f.get("email").trim(), message: f.get("message").trim() };
    if (!ready) { location.href = `mailto:${p.email}?subject=${encodeURIComponent("Message from " + m.name)}&body=${encodeURIComponent(m.message + "\n\n" + m.email)}`; return; }
    try { if (Date.now() - (+localStorage.getItem("ls") || 0) < 30000) { cs.textContent = "Please wait a moment before sending again."; return; } } catch { }
    const b = cf.querySelector("button"); b.disabled = true; cs.textContent = "Sending…";
    try { await send(m); cf.reset(); cs.textContent = "Thank you! Your message has been sent."; try { localStorage.setItem("ls", Date.now()); } catch { } }
    catch { cs.textContent = "Sorry, something went wrong. Please email me directly."; }
    b.disabled = false;
  };
}

// ---------- gallery ----------
const galleryHTML = items => `<div class="w"><div class="gal">${items.map(x => `<figure class="rv" data-s="${U(x.image)}" data-c="${e(x.title)}"><img loading="lazy" decoding="async" src="${U(x.image)}" alt="${e(x.title)}">${x.title ? `<figcaption>${e(x.title)}</figcaption>` : ""}</figure>`).join("")}</div></div>`;
function lightbox() {
  let lb = $("lb");
  if (!lb) { lb = document.createElement("div"); lb.id = "lb"; document.body.appendChild(lb); lb.onclick = () => lb.classList.remove("on"); addEventListener("keydown", ev => ev.key === "Escape" && lb.classList.remove("on")); }
  document.querySelectorAll(".gal figure").forEach(f => f.onclick = () => { lb.innerHTML = `<img src="${f.dataset.s}" alt=""><span>${e(f.dataset.c)}</span>`; lb.classList.add("on"); });
}
