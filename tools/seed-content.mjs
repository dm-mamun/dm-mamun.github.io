/**
 * One-off: write the default content from data.js into /content (only for files that don't exist yet).
 *   node tools/seed-content.mjs
 * If you have live Firestore content, use tools/export-firestore.mjs instead.
 */
import { mkdir, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const { defaults } = await import(pathToFileURL(join(ROOT, "data.js")));
const { SEED, slugify } = await import(pathToFileURL(join(ROOT, "lib.js")));
const put = async (rel, o) => { const f = join(ROOT, "content", rel); if (existsSync(f)) return; await mkdir(dirname(f), { recursive: true }); await writeFile(f, JSON.stringify(o, null, 2) + "\n"); console.log("+", "content/" + rel); };

const { projects = [], posts = [], research = [], certificates = [], press = [], gallery = [], ...main } = { ...SEED, ...defaults };
await put("main.json", main);
const now = Date.now();
for (const [c, list] of Object.entries({ projects, posts, research, certificates, press, gallery }))
  for (const [i, x] of list.entries()) await put(`${c}/${slugify(x.title) || c + "-" + i}.json`, { ...x, published: new Date(now - i * 60000).toISOString() });
