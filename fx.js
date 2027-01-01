// ===== Interaction layer (client only, progressive: the site works without it) =====
const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
const FINE = matchMedia("(hover: hover) and (pointer: fine)").matches;

// Stats count up once when they scroll into view ("92.6%", "15+", "6th" keep their prefix/suffix and decimals).
function counters(root) {
  const els = [...root.querySelectorAll(".st dd:not([data-c])")];
  if (!els.length) return;
  const io = new IntersectionObserver(es => es.forEach(({ isIntersecting, target: el }) => {
    if (!isIntersecting) return; io.unobserve(el);
    const m = el.textContent.trim().match(/^(\D*)(\d+(?:\.\d+)?)(.*)$/); if (!m || RM) return;
    const [, pre, num, suf] = m, to = parseFloat(num), dec = (num.split(".")[1] || "").length, t0 = performance.now(), D = 1400;
    el.style.minWidth = el.offsetWidth + "px";
    const step = now => { const k = Math.min(1, (now - t0) / D), v = to * (1 - Math.pow(1 - k, 3));
      el.textContent = pre + v.toFixed(dec) + suf; if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }), { threshold: .6 });
  els.forEach(el => { el.dataset.c = 1; io.observe(el); });
}

// Hero: traces light up around the cursor, the portrait chip tilts, a click "zaps" the board.
function hero(root) {
  const band = root.querySelector(".bd-hero:not([data-fx])"); if (!band) return;
  band.dataset.fx = 1;
  const tilt = band.querySelector(".tilt");
  if (FINE && !RM) {
    let raf = 0, x = 0, y = 0;
    band.addEventListener("pointermove", ev => {
      const r = band.getBoundingClientRect(); x = ev.clientX - r.left; y = ev.clientY - r.top;
      if (raf) return; raf = requestAnimationFrame(() => {
        raf = 0; band.style.setProperty("--mx", x + "px"); band.style.setProperty("--my", y + "px");
        if (tilt) { const t = tilt.getBoundingClientRect(), dx = (x + r.left - t.left - t.width / 2) / t.width, dy = (y + r.top - t.top - t.height / 2) / t.height;
          tilt.style.setProperty("--ry", Math.max(-1, Math.min(1, dx)) * 10 + "deg"); tilt.style.setProperty("--rx", Math.max(-1, Math.min(1, dy)) * -10 + "deg"); }
      });
    });
    band.addEventListener("pointerleave", () => { band.style.setProperty("--mx", "-999px"); tilt && (tilt.style.setProperty("--rx", "0deg"), tilt.style.setProperty("--ry", "0deg")); });
  }
  if (tilt && !RM) tilt.addEventListener("click", () => { band.classList.remove("zap"); void band.offsetWidth; band.classList.add("zap"); clearTimeout(band._z); band._z = setTimeout(() => band.classList.remove("zap"), 1000); });
}

// Copy-email buttons.
function copy(root) {
  root.querySelectorAll(".cpy:not([data-fx])").forEach(b => {
    b.dataset.fx = 1;
    b.onclick = async () => {
      try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = "Copied ✓"; b.classList.add("ok"); }
      catch { location.href = "mailto:" + b.dataset.copy; return; }
      setTimeout(() => { b.textContent = "Copy"; b.classList.remove("ok"); }, 1800);
    };
  });
}

// Reading progress on article pages.
function progress() {
  if (document.getElementById("prog")) return;
  const bar = document.createElement("div"); bar.id = "prog"; bar.setAttribute("aria-hidden", "true"); document.body.appendChild(bar);
  const upd = () => { const a = document.querySelector(".art"); if (!a) { bar.style.opacity = 0; return; }
    const r = a.getBoundingClientRect(), k = Math.max(0, Math.min(1, -r.top / Math.max(1, r.height - innerHeight)));
    bar.style.opacity = 1; bar.style.transform = `scaleX(${k})`; };
  addEventListener("scroll", upd, { passive: true }); addEventListener("resize", upd); upd();
}

function run() { const app = document.getElementById("app"); if (!app) return; counters(app); hero(app); copy(app); }

export function init() {
  run(); progress();
  const app = document.getElementById("app");
  if (app) new MutationObserver(run).observe(app, { childList: true, subtree: true });
}
