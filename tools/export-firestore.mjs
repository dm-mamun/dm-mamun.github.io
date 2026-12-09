/**
 * One-off migration: copy your live Firestore content into /content and move every embedded or
 * Firebase-hosted image to Cloudinary.
 *
 *   CLOUD=<cloud name> PRESET=<unsigned upload preset> node tools/export-firestore.mjs
 *
 * CLOUD / PRESET are optional; without them images are left as they are (data: URLs are kept inline,
 * which makes the JSON big - set them). Overwrites files in /content. Reads through the public
 * Firestore REST API, the same way the old site did. Run once, then delete Firebase.
 */
import { mkdir, writeFile, rm } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const PROJECT = process.env.PROJECT || "mamungithubio";
const KEY = process.env.KEY || "AIzaSyB-GA2Zt05HeAFoYRq9M6xOc7QAqHqu5Ak";
const API = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents`;
const { CLOUD, PRESET } = process.env;
const { slugify } = await import(pathToFileURL(join(ROOT, "lib.js")));

const val = v => v == null ? null : "stringValue" in v ? v.stringValue : "integerValue" in v ? Number(v.integerValue) : "doubleValue" in v ? v.doubleValue
  : "booleanValue" in v ? v.booleanValue : "timestampValue" in v ? v.timestampValue : "arrayValue" in v ? (v.arrayValue.values || []).map(val)
  : "mapValue" in v ? fields(v.mapValue.fields) : null;
const fields = f => Object.fromEntries(Object.entries(f || {}).map(([k, x]) => [k, val(x)]));
const get = async p => { const r = await fetch(`${API}/${p}${p.includes("?") ? "&" : "?"}key=${KEY}`); if (!r.ok) throw new Error(`${p}: HTTP ${r.status}`); return r.json(); };
async function collection(c) {
  let out = [], tok = "";
  do { const j = await get(`${c}?pageSize=300${tok ? "&pageToken=" + tok : ""}`); out = out.concat((j.documents || []).map(d => ({ ...fields(d.fields), id: d.name.split("/").pop() }))); tok = j.nextPageToken || ""; } while (tok);
  return out;
}

// ---- images -> Cloudinary ----
const cache = new Map(); let moved = 0;
async function upload(src) {
  if (cache.has(src)) return cache.get(src);
  const body = new FormData(); body.set("file", src); body.set("upload_preset", PRESET);
  const r = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD}/image/upload`, { method: "POST", body });
  const j = await r.json();
  if (!r.ok) throw new Error("Cloudinary: " + (j.error?.message || r.status));
  moved++; cache.set(src, j.secure_url); return j.secure_url;
}
const IMG = /data:image\/[a-z+.-]+;base64,[A-Za-z0-9+/=]+|https:\/\/firebasestorage\.googleapis\.com\/[^\s)"'<>]+|https:\/\/storage\.googleapis\.com\/[^\s)"'<>]+/g;
async function fix(v) {
  if (typeof v === "string") { if (!CLOUD || !PRESET) return v; let out = v; for (const m of new Set(v.match(IMG) || [])) out = out.split(m).join(await upload(m)); return out; }
  if (Array.isArray(v)) return Promise.all(v.map(fix));
  if (v && typeof v === "object") { const o = {}; for (const [k, x] of Object.entries(v)) o[k] = await fix(x); return o; }
  return v;
}

const w = async (rel, o) => { const f = join(ROOT, "content", rel); await mkdir(dirname(f), { recursive: true }); await writeFile(f, JSON.stringify(o, null, 2) + "\n"); };
const main = await fix(fields((await get("portfolio/main")).fields));
delete main.profile?.storageBucket;
await w("main.json", main);
console.log("main.json");
for (const c of ["projects", "posts", "research", "certificates", "press", "gallery"]) {
  await rm(join(ROOT, "content", c), { recursive: true, force: true });
  const used = new Set();
  for (const x of await collection(c)) {
    const { id, ts, ...rest } = await fix(x);
    let name = slugify(rest.title) || id; if (used.has(name)) name += "-" + id; used.add(name);
    await w(`${c}/${name}.json`, { ...rest, published: new Date(ts || Date.now()).toISOString() });
  }
  console.log(c, used.size);
}
console.log(`done. ${moved} image(s) moved to Cloudinary.`);
console.log("Old item URLs (title-id) redirect through 404.html only for ids that still exist; items now use their slug as the id.");
