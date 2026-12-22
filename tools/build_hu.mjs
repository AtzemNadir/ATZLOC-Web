// Builds hu/index.html from index.html (English source) and the `hu` dictionary in app.js, and
// pre-renders the roadmap/devlog from development.json into both pages (tools/render_dev.mjs).
// Purpose: real, crawlable pages (https://atzloc.com/ and /hu/) without a framework or build step at deploy time.
// Usage: node tools/build_hu.mjs          (updates index.html, writes hu/index.html)
//        node tools/build_hu.mjs --check  (exit 1 if either page is stale; used by CI)
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import { renderDevelopment } from "./render_dev.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SRC = join(ROOT, "index.html");
const OUT = join(ROOT, "hu", "index.html");
const check = process.argv.includes("--check");

// --- Hungarian dictionary from app.js (single source of truth for the translation) ---
const appJs = readFileSync(join(ROOT, "app.js"), "utf8");
const m = appJs.match(/const hu = (\{[\s\S]*?\n\});/);
if (!m) throw new Error("app.js: `const hu = {...};` not found");
const hu = vm.runInNewContext("(" + m[1] + ")");

// --- Page-level metadata for the Hungarian URL ---
const META = {
  title: "ATZLOC — AI-támogatott játékfordítás és játékmagyarítás",
  description: "Az ATZLOC független, AI-támogatott PC-játékfordító és honosító projekt. Kövesd a fejlesztést, ismerd meg a tervezett munkafolyamatot, és támogasd a projektet.",
  ogTitle: "ATZLOC — AI-támogatott PC-játékfordítás",
  ogDescription: "Független játékhonosítási projekt aktív fejlesztés alatt. Kövesd a mérföldköveket, és támogasd a projektet.",
  ogImageAlt: "Az ATZLOC játékhonosítási munkaterületének koncepciója",
};

// --- Pre-rendered development content (roadmap, devlog) ---
const data = JSON.parse(readFileSync(join(ROOT, "development.json"), "utf8"));
const srcBefore = readFileSync(SRC, "utf8");
const statusLabels = dict => Object.fromEntries(["planned", "in_progress", "implemented", "verified", "available"].map(s => {
  if (!dict[s]) throw new Error("missing status label: st_" + s);
  return [s, dict[s]];
}));
const enLabels = statusLabels(Object.fromEntries([...srcBefore.matchAll(/data-t="st_([a-z_]+)">([^<]*)</g)].map(x => [x[1], x[2]])));
const huLabels = statusLabels(Object.fromEntries(Object.entries(hu).filter(([k]) => /^st_[a-z_]+$/.test(k) && !k.endsWith("_d")).map(([k, v]) => [k.slice(3), v])));
const srcHtml = renderDevelopment(srcBefore, data, "en", enLabels);

let html = srcHtml;

// Replace the inner HTML of every element carrying data-t="key" (tag-balanced, so nested markup is safe).
function replaceInner(src, attr, dict) {
  const re = new RegExp(`<([a-z0-9]+)\\b[^>]*\\s${attr}="([^"]+)"[^>]*>`, "g");
  let out = "", last = 0, count = 0, missing = [], original = {};
  for (let mm; (mm = re.exec(src)); ) {
    const [open, tag, key] = mm;
    const start = mm.index + open.length;
    // find the matching close tag
    const tagRe = new RegExp(`<(/?)${tag}\\b[^>]*>`, "g");
    tagRe.lastIndex = start;
    let depth = 1, end = -1;
    for (let t; (t = tagRe.exec(src)); ) {
      if (t[1]) { if (--depth === 0) { end = t.index; break; } } else depth++;
    }
    if (end < 0) throw new Error(`unclosed <${tag} ${attr}="${key}">`);
    original[key] = src.slice(start, end);
    if (dict[key] == null) { missing.push(key); continue; }
    out += src.slice(last, start) + dict[key];
    last = end; re.lastIndex = end; count++;
  }
  return { html: out + src.slice(last), count, missing, original };
}

const r = replaceInner(html, "data-t", hu);
if (r.missing.length) throw new Error("hu dictionary is missing keys: " + r.missing.join(", "));
html = r.html;

// Attribute translations (alt / aria-label)
html = html.replace(/(<[^>]*\sdata-alt="([^"]+)"[^>]*>)/g, (tag, _t, key) =>
  hu[key] ? tag.replace(/\salt="[^"]*"/, ` alt="${hu[key]}"`) : tag);
html = html.replace(/(<[^>]*\sdata-aria="([^"]+)"[^>]*>)/g, (tag, _t, key) =>
  hu[key] ? tag.replace(/\saria-label="[^"]*"/, ` aria-label="${hu[key]}"`) : tag);

// Language links: HU is the current page
html = html.replace('<a data-lang="en" href="/?lang=en" hreflang="en" aria-current="true">', '<a data-lang="en" href="/?lang=en" hreflang="en">')
           .replace('<a data-lang="hu" href="/hu/" hreflang="hu">', '<a data-lang="hu" href="/hu/" hreflang="hu" aria-current="true">');

// Head
const esc = s => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
const sub = (re, val, what) => { if (!re.test(html)) throw new Error("head element not found: " + what); html = html.replace(re, val); };
sub(/<html lang="en">/, '<html lang="hu">', "html lang");
sub(/<title>[^<]*<\/title>/, `<title>${esc(META.title)}</title>`, "title");
sub(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${esc(META.description)}">`, "description");
sub(/<link rel="canonical" href="[^"]*">/, '<link rel="canonical" href="https://atzloc.com/hu/">', "canonical");
sub(/<meta property="og:url" content="[^"]*">/, '<meta property="og:url" content="https://atzloc.com/hu/">', "og:url");
sub(/<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${esc(META.ogTitle)}">`, "og:title");
sub(/<meta property="og:description" content="[^"]*">/, `<meta property="og:description" content="${esc(META.ogDescription)}">`, "og:description");
sub(/<meta property="og:image:alt" content="[^"]*">/, `<meta property="og:image:alt" content="${esc(META.ogImageAlt)}">`, "og:image:alt");
sub(/<meta property="og:locale" content="en_US">\n<meta property="og:locale:alternate" content="hu_HU">/,
    '<meta property="og:locale" content="hu_HU">\n<meta property="og:locale:alternate" content="en_US">', "og:locale");
sub(/"inLanguage": \["en", "hu"\]/, '"inLanguage": ["hu", "en"]', "json-ld inLanguage");
// JSON-LD SoftwareApplication + FAQPage: Hungarian URL, language, description and Q&A
// (Q&A text comes from the same hu dictionary as the visible FAQ, so schema and page cannot drift).
sub(/"@id": "https:\/\/atzloc\.com\/#software",\n      "name": "ATZLOC",\n      "url": "https:\/\/atzloc\.com\/",/,
    '"@id": "https://atzloc.com/hu/#software",\n      "name": "ATZLOC",\n      "url": "https://atzloc.com/hu/",', "json-ld software url");
sub(/"description": "AI-assisted desktop tool[^"]*"/,
    '"description": "AI-támogatott asztali alkalmazás PC-játékok honosításához: csatlakoztasd a saját AI-fiókodat, válassz egy támogatott játékot, és futtasd a vezérelt fordítási folyamatot szerkezeti és minőségi ellenőrzésekkel."',
    "json-ld software description");
html = html.replaceAll('"https://atzloc.com/#faq"', '"https://atzloc.com/hu/#faq"');
html = html.replaceAll('"inLanguage": "en"', '"inLanguage": "hu"');
for (const key of ["q1", "a1", "q2", "a2", "q3", "a3", "q4", "a4"]) {
  const enJson = JSON.stringify(r.original[key]);
  if (!html.includes(enJson)) throw new Error("json-ld FAQ string not found: " + key);
  html = html.replace(enJson, JSON.stringify(hu[key]));
}
// English strings for the in-page EN switch (app.js reads #i18n-en instead of the now Hungarian DOM).
const enJson = JSON.stringify(r.original).replace(/</g, "\\u003c");
sub(/<script src="\/app.js" defer><\/script>/, `<script type="application/json" id="i18n-en">${enJson}</script>\n<script src="/app.js" defer></script>`, "app.js script");
html = renderDevelopment(html, data, "hu", huLabels);
html = html.replace("<!doctype html>", "<!doctype html>\n<!-- GENERATED by tools/build_hu.mjs from index.html + app.js (hu). Do not edit by hand. -->");

// Both homepages embed the development data. Keep newer editorial dates intact.
const sitemapPath = join(ROOT, "sitemap.xml");
const sitemap = readFileSync(sitemapPath, "utf8");
const updatedMap = sitemap.replace(/(<loc>https:\/\/atzloc\.com\/(?:hu\/)?<\/loc>\s*<lastmod>)(\d{4}-\d{2}-\d{2})(<\/lastmod>)/g,
  (_, start, date, end) => start + (date < data.updated ? data.updated : date) + end);
if (check) {
  const cur = existsSync(OUT) ? readFileSync(OUT, "utf8") : "";
  const stale = [srcBefore !== srcHtml && "index.html", cur !== html && "hu/index.html", sitemap !== updatedMap && "sitemap.xml"].filter(Boolean);
  if (stale.length) { console.error(`FAIL ${stale.join(", ")} stale: run \`node tools/build_hu.mjs\``); process.exit(1); }
  console.log(`OK index.html and hu/index.html are up to date (${r.count} strings, development data pre-rendered)`);
} else {
  if (srcBefore !== srcHtml) { writeFileSync(SRC, srcHtml); console.log("updated index.html (development data pre-rendered)"); }
  mkdirSync(dirname(OUT), { recursive: true });
  if (sitemap !== updatedMap) writeFileSync(sitemapPath, updatedMap);
  writeFileSync(OUT, html);
  console.log(`wrote hu/index.html (${r.count} strings translated)`);
}
