// Builds the Hungarian pages from their English sources and the `hu` dictionary in app.js,
// pre-renders the roadmap/devlog from development.json into both homepages
// (tools/render_dev.mjs), and keeps sitemap.xml in sync with tools/pages.mjs.
// Purpose: real, crawlable bilingual pages without a framework or deploy-time build step.
// Usage: node tools/build_hu.mjs          (updates EN home if needed, writes HU pages + sitemap)
//        node tools/build_hu.mjs --check  (exit 1 if any generated file is stale; used by CI)
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import { renderDevelopment } from "./render_dev.mjs";
import { renderDevlogPages } from "./render_devlog.mjs";
import { PAGES, SITE, renderSitemap } from "./pages.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const check = process.argv.includes("--check");

// --- Hungarian dictionary from app.js (single source of truth for the translation) ---
const appJs = readFileSync(join(ROOT, "app.js"), "utf8");
const m = appJs.match(/const hu = (\{[\s\S]*?\n\});/);
if (!m) throw new Error("app.js: `const hu = {...};` not found");
const hu = vm.runInNewContext("(" + m[1] + ")");

// --- Page definitions: English source, Hungarian output, Hungarian head metadata ---
const PAGE_DEFS = [
  {
    id: "home", src: "index.html", out: "hu/index.html", home: true,
    meta: {
      title: "ATZLOC — AI-támogatott játékfordítás és játékmagyarítás",
      description: "Az ATZLOC független, AI-támogatott PC-játékfordító és honosító projekt. Kövesd a fejlesztést, ismerd meg a tervezett munkafolyamatot, és támogasd a projektet.",
      ogTitle: "ATZLOC — AI-támogatott PC-játékfordítás",
      ogDescription: "Független játékhonosítási projekt aktív fejlesztés alatt. Kövesd a mérföldköveket, és támogasd a projektet.",
      ogImageAlt: "Az ATZLOC játékhonosítási munkaterületének koncepciója",
    },
  },
  {
    id: "how-it-works", src: "how-it-works/index.html", out: "hu/hogyan-mukodik/index.html",
    meta: {
      title: "Hogyan működik az ATZLOC? — AI-támogatott játékfordítás",
      description: "Így működik az ATZLOC: csatlakoztasd a saját AI-fiókodat, válassz egy támogatott PC-játékot, és futtasd a vezérelt AI-fordítási folyamatot szerkezeti és minőségi ellenőrzésekkel.",
      ogTitle: "Hogyan működik az ATZLOC? — AI-támogatott PC-játékfordítás",
      ogDescription: "AI-csatlakoztatás, játékválasztás, fordítás és ellenőrzés: az ATZLOC munkafolyamata PC-játékok honosításához.",
      ogImageAlt: "Az ATZLOC játékhonosítási munkaterületének koncepciója",
    },
    jsonLdNames: [
      ["How ATZLOC works — AI-assisted PC game translation", "Hogyan működik az ATZLOC? — AI-támogatott játékfordítás"],
      ["How ATZLOC works: connect your own AI account, select a supported PC game, and run a managed AI-assisted translation workflow with structure and quality checks.",
       "Így működik az ATZLOC: csatlakoztasd a saját AI-fiókodat, válassz egy támogatott PC-játékot, és futtasd a vezérelt AI-fordítási folyamatot szerkezeti és minőségi ellenőrzésekkel."],
      ["Home", "Főoldal"],
      ["How it works", "Hogyan működik?"],
    ],
  },
  {
    id: "faq", src: "faq/index.html", out: "hu/gyik/index.html",
    meta: {
      title: "ATZLOC GYIK — AI-támogatott játékfordítás kérdések",
      description: "ATZLOC GYIK: játékkompatibilitás, AI-fiókok, letöltés, támogatás és kapcsolat — gyakori kérdések az AI-támogatott PC-játékfordításról.",
      ogTitle: "ATZLOC GYIK — AI-támogatott PC-játékfordítás",
      ogDescription: "Kompatibilitás, AI-fiókok, letöltés, támogatás és kapcsolat: gyakori kérdések az ATZLOC-ról.",
      ogImageAlt: "Az ATZLOC játékhonosítási munkaterületének koncepciója",
    },
    jsonLdNames: [
      ["ATZLOC FAQ — AI-assisted PC game translation questions", "ATZLOC GYIK — AI-támogatott játékfordítás kérdések"],
      ["Home", "Főoldal"],
      ["FAQ", "GYIK"],
    ],
    faqKeys: ["q1", "a1", "q2", "a2", "q3", "a3", "q4", "a4", "q5", "a5", "q6", "a6"],
  },
];
for (const def of PAGE_DEFS) {
  const reg = PAGES.find(p => p.id === def.id);
  if (!reg) throw new Error("page missing from tools/pages.mjs registry: " + def.id);
  def.enPath = reg.en; def.huPath = reg.hu;
}

// --- Pre-rendered development content (homepages only) ---
const data = JSON.parse(readFileSync(join(ROOT, "development.json"), "utf8"));
const homeSrcBefore = readFileSync(join(ROOT, "index.html"), "utf8");
const statusLabels = dict => Object.fromEntries(["planned", "in_progress", "implemented", "verified", "available"].map(s => {
  if (!dict[s]) throw new Error("missing status label: st_" + s);
  return [s, dict[s]];
}));
const enLabels = statusLabels(Object.fromEntries([...homeSrcBefore.matchAll(/data-t="st_([a-z_]+)">([^<]*)</g)].map(x => [x[1], x[2]])));
const huLabels = statusLabels(Object.fromEntries(Object.entries(hu).filter(([k]) => /^st_[a-z_]+$/.test(k) && !k.endsWith("_d")).map(([k, v]) => [k.slice(3), v])));

// Replace the inner HTML of every element carrying data-t="key" (tag-balanced, so nested markup is safe).
function replaceInner(src, attr, dict) {
  const re = new RegExp(`<([a-z0-9]+)\\b[^>]*\\s${attr}="([^"]+)"[^>]*>`, "g");
  let out = "", last = 0, count = 0, missing = [], original = {};
  for (let mm; (mm = re.exec(src)); ) {
    const [open, tag, key] = mm;
    const start = mm.index + open.length;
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

const esc = s => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

// Localize internal hrefs for the Hungarian page (language-switcher anchors are
// protected by placeholders: their EN href must stay English).
function localizeHrefs(html) {
  const held = [];
  html = html.replace(/<a data-lang="(?:en|hu)"[^>]*>/g, tag => {
    held.push(tag);
    return `\u0000LANG${held.length - 1}\u0000`;
  });
  for (const page of PAGES) {
    if (page.en !== "/") html = html.replaceAll(`href="${page.en}"`, `href="${page.hu}"`);
    html = html.replaceAll(`href="${page.en}#`, `href="${page.hu}#`);
  }
  html = html.replaceAll('href="/"', 'href="/hu/"');
  html = html.replace(/\u0000LANG(\d+)\u0000/g, (_, i) => held[Number(i)]);
  return html;
}

function buildHungarian(def, srcHtml) {
  let html = srcHtml;
  const r = replaceInner(html, "data-t", hu);
  if (r.missing.length) throw new Error(`${def.src}: hu dictionary is missing keys: ` + r.missing.join(", "));
  html = r.html;

  // Attribute translations (alt / aria-label)
  html = html.replace(/(<[^>]*\sdata-alt="([^"]+)"[^>]*>)/g, (tag, _t, key) =>
    hu[key] ? tag.replace(/\salt="[^"]*"/, ` alt="${hu[key]}"`) : tag);
  html = html.replace(/(<[^>]*\sdata-aria="([^"]+)"[^>]*>)/g, (tag, _t, key) =>
    hu[key] ? tag.replace(/\saria-label="[^"]*"/, ` aria-label="${hu[key]}"`) : tag);

  // Language links: HU is the current page
  html = html.replace(/(<a data-lang="en"[^>]*?) aria-current="true">/, "$1>")
             .replace(/(<a data-lang="hu"[^>]*?)>/, '$1 aria-current="true">');
  // Nav current-page marker stays on the same nav item; only hrefs localize.
  html = localizeHrefs(html);

  // Head
  const sub = (re, val, what) => { if (!re.test(html)) throw new Error(`${def.src}: head element not found: ` + what); html = html.replace(re, val); };
  sub(/<html lang="en">/, '<html lang="hu">', "html lang");
  sub(/<title>[^<]*<\/title>/, `<title>${esc(def.meta.title)}</title>`, "title");
  sub(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${esc(def.meta.description)}">`, "description");
  sub(/<link rel="canonical" href="[^"]*">/, `<link rel="canonical" href="${SITE}${def.huPath}">`, "canonical");
  sub(/<meta property="og:url" content="[^"]*">/, `<meta property="og:url" content="${SITE}${def.huPath}">`, "og:url");
  sub(/<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${esc(def.meta.ogTitle)}">`, "og:title");
  sub(/<meta property="og:description" content="[^"]*">/, `<meta property="og:description" content="${esc(def.meta.ogDescription)}">`, "og:description");
  sub(/<meta property="og:image:alt" content="[^"]*">/, `<meta property="og:image:alt" content="${esc(def.meta.ogImageAlt)}">`, "og:image:alt");
  sub(/<meta property="og:locale" content="en_US">\n<meta property="og:locale:alternate" content="hu_HU">/,
      '<meta property="og:locale" content="hu_HU">\n<meta property="og:locale:alternate" content="en_US">', "og:locale");

  // JSON-LD: Hungarian URLs/language/descriptions inside the structured-data block only.
  html = html.replace(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/, (_, block) => {
    let b = block;
    b = b.replace('"inLanguage": ["en", "hu"]', '"inLanguage": ["hu", "en"]');
    if (def.home) {
      b = b.replace(/"@id": "https:\/\/atzloc\.com\/#software",\n      "name": "ATZLOC",\n      "url": "https:\/\/atzloc\.com\/",/,
        '"@id": "https://atzloc.com/hu/#software",\n      "name": "ATZLOC",\n      "url": "https://atzloc.com/hu/",');
      b = b.replace(/"description": "AI-assisted desktop tool[^"]*"/,
        '"description": "AI-támogatott asztali alkalmazás PC-játékok honosításához: csatlakoztasd a saját AI-fiókodat, válassz egy támogatott játékot, és futtasd a vezérelt fordítási folyamatot szerkezeti és minőségi ellenőrzésekkel."');
      b = b.replaceAll('"https://atzloc.com/#faq"', '"https://atzloc.com/hu/#faq"');
      for (const key of ["q1", "a1", "q2", "a2", "q3", "a3", "q4", "a4"]) {
        const enJson = JSON.stringify(r.original[key]);
        if (!b.includes(enJson)) throw new Error("json-ld FAQ string not found: " + key);
        b = b.replace(enJson, JSON.stringify(hu[key]));
      }
    } else {
      // Page-specific URLs (WebPage/FAQPage @id, url, breadcrumb item) move to the HU pair;
      // Organization/WebSite/SoftwareApplication keep their canonical homepage ids.
      b = b.replaceAll(`${SITE}${def.enPath}`, `${SITE}${def.huPath}`);
      // Breadcrumb home item points at the Hungarian homepage.
      b = b.replaceAll(`"item": "${SITE}/"`, `"item": "${SITE}/hu/"`);
      for (const [en, huText] of def.jsonLdNames || []) {
        const enJson = JSON.stringify(en);
        if (!b.includes(enJson)) throw new Error(`${def.src}: json-ld name not found: ` + en);
        b = b.replaceAll(enJson, JSON.stringify(huText));
      }
      for (const key of def.faqKeys || []) {
        const enJson = JSON.stringify(r.original[key]);
        if (!b.includes(enJson)) throw new Error(`${def.src}: json-ld FAQ string not found: ` + key);
        b = b.replace(enJson, JSON.stringify(hu[key]));
      }
    }
    b = b.replaceAll('"inLanguage": "en"', '"inLanguage": "hu"');
    return `<script type="application/ld+json">${b}</script>`;
  });

  if (def.home) {
    // English strings for the in-page EN switch (app.js reads #i18n-en instead of the now Hungarian DOM).
    const enJson = JSON.stringify(r.original).replace(/</g, "\\u003c");
    sub(/<script src="\/app.js" defer><\/script>/, `<script type="application/json" id="i18n-en">${enJson}</script>\n<script src="/app.js" defer></script>`, "app.js script");
    html = renderDevelopment(html, data, "hu", huLabels);
  }
  html = html.replace("<!doctype html>", `<!doctype html>\n<!-- GENERATED by tools/build_hu.mjs from ${def.src} + app.js (hu). Do not edit by hand. -->`);
  return { html, count: r.count };
}

// Home switches in place. Generate both destinations from the same registry as the sitemap.
function pairHomeLinks(html) {
  return html.replace(/<a [^>]*href="([^"]+)"[^>]*>/g, (tag, href) => {
    const page = PAGES.find(p => p.en !== "/" && p.en === href);
    if (!page || tag.includes("data-lang=")) return tag;
    return tag.replace(/ data-path-(en|hu)="[^"]*"/g, "").slice(0, -1)
      + ` data-path-en="${page.en}" data-path-hu="${page.hu}">`;
  });
}

const outputs = []; // {path, content, label}
let totalStrings = 0;
for (const def of PAGE_DEFS) {
  const srcBefore = readFileSync(join(ROOT, def.src), "utf8");
  const srcHtml = def.home ? pairHomeLinks(renderDevelopment(srcBefore, data, "en", enLabels)) : srcBefore;
  if (def.home && srcBefore !== srcHtml) outputs.push({ path: join(ROOT, def.src), content: srcHtml, label: def.src });
  const { html, count } = buildHungarian(def, srcHtml);
  totalStrings += count;
  outputs.push({ path: join(ROOT, def.out), content: html, label: def.out });
}
// Devlog index + entry pages (EN/HU) generated from development.json.
for (const page of renderDevlogPages(data)) {
  outputs.push({ path: join(ROOT, page.path), content: page.content, label: page.path });
}
// Sitemap from the registry (home lastmod follows development.json).
outputs.push({ path: join(ROOT, "sitemap.xml"), content: renderSitemap(data.updated), label: "sitemap.xml" });

if (check) {
  const stale = outputs.filter(o => !existsSync(o.path) || readFileSync(o.path, "utf8") !== o.content).map(o => o.label);
  if (stale.length) { console.error(`FAIL ${stale.join(", ")} stale: run \`node tools/build_hu.mjs\``); process.exit(1); }
  console.log(`OK EN/HU pages and sitemap.xml are up to date (${totalStrings} strings, development data pre-rendered)`);
} else {
  for (const o of outputs) {
    mkdirSync(dirname(o.path), { recursive: true });
    if (!existsSync(o.path) || readFileSync(o.path, "utf8") !== o.content) {
      writeFileSync(o.path, o.content);
      console.log(`wrote ${o.label}`);
    }
  }
  console.log(`OK generated ${PAGE_DEFS.length} Hungarian pages (${totalStrings} strings translated) + devlog pages + sitemap.xml`);
}
