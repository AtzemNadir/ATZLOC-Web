// atzloc.com: browser regression tests in an isolated headless Chrome (own temp profile, CDP, no deps).
// Usage: node tests/site_test.mjs <out-dir>   (serves the repo and fault copies on 127.0.0.1, never the live site)
import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, cpSync, writeFileSync, rmSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = resolve(process.argv[2] || join(ROOT, ".preview"));
mkdirSync(OUT, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const results = [];
// Expected values come from the data itself, so content updates do not break the suite.
const DATA = JSON.parse(readFileSync(join(ROOT, "development.json"), "utf8"));
const DEVLOG_SORTED = [...DATA.devlog].sort((a, b) => b.date.localeCompare(a.date));
const CURRENT = DATA.roadmap.find(r => r.id === DATA.current);
const SUPPORT_URL = (readFileSync(join(ROOT, "index.html"), "utf8").match(/<div[^>]*id="support-action"[\s\S]*?<a[^>]*href="([^"]+)"/) || [])[1];
const check = (name, ok, detail = "") => { results.push({ name, ok: !!ok, detail }); console.log(`${ok ? "PASS" : "FAIL"} ${name}${detail ? " :: " + detail : ""}`); };

// Fault copies: missing file, invalid JSON, partly broken data.
const tmp = mkdtempSync(join(tmpdir(), "atzloc-web-test-"));
const variants = { ok: ROOT };
for (const [name, mutate] of Object.entries({
  missing: dir => rmSync(join(dir, "development.json")),
  invalid: dir => writeFileSync(join(dir, "development.json"), "{ not json"),
  partial: dir => {
    const d = JSON.parse(readFileSync(join(dir, "development.json"), "utf8"));
    d.roadmap[1].status = "bogus"; // current milestone becomes invalid
    d.roadmap.push({ id: "x", status: "planned" }); // no title
    d.devlog.push({ id: "bad-date", date: "2026-13-45", title: { en: "bad", hu: "rossz" } });
    d.updated = "nope";
    writeFileSync(join(dir, "development.json"), JSON.stringify(d));
  },
})) {
  const dir = join(tmp, name);
  cpSync(ROOT, dir, { recursive: true, filter: src => !/\/(\.git|\.preview|tests|tools)(\/|$)/.test(src) });
  mutate(dir);
  variants[name] = dir;
}

const servers = [];
async function serve(dir, port) {
  const p = spawn("python3", ["-I", "-m", "http.server", String(port), "--bind", "127.0.0.1", "--directory", dir], { stdio: "ignore" });
  servers.push(p);
  for (let i = 0; i < 50; i++) { try { await fetch(`http://127.0.0.1:${port}/`); return `http://127.0.0.1:${port}/`; } catch {} await sleep(100); }
  throw new Error("server did not start");
}

const port = 9400 + Math.floor(Math.random() * 400);
const chrome = spawn("google-chrome-stable", ["--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${join(tmp, "profile")}`,
  "--no-first-run", "--no-default-browser-check", "--disable-extensions", "--window-size=1440,900", "about:blank"], { stdio: "ignore" });
let tabs;
for (let i = 0; i < 60; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); if (tabs.length) break; } catch {} await sleep(200); }
const ws = new WebSocket(tabs.find(t => t.type === "page").webSocketDebuggerUrl);
await new Promise(r => (ws.onopen = r));
let id = 0; const pend = new Map(); const requests = []; const consoleErrors = [];
ws.onmessage = m => {
  const d = JSON.parse(m.data);
  if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); return; }
  if (d.method === "Network.requestWillBeSent") requests.push(d.params.request.url);
  if (d.method === "Runtime.exceptionThrown") consoleErrors.push(d.params.exceptionDetails.text);
  if (d.method === "Log.entryAdded" && d.params.entry.level === "error" && !/development\.json/.test(d.params.entry.url || "")) consoleErrors.push(d.params.entry.text);
};
const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
await send("Page.enable"); await send("Runtime.enable"); await send("Network.enable"); await send("Log.enable");
const evaluate = async expr => { const r = await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true }); if (r.result?.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 300)); return r.result?.result?.value; };
const size = (w, h, mobile = false) => send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile });
const key = async (k, code, mods = 0) => { await send("Input.dispatchKeyEvent", { type: "keyDown", key: k, code: code || k, modifiers: mods, windowsVirtualKeyCode: k === "Tab" ? 9 : k === "Enter" ? 13 : 0 }); await send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code: code || k, modifiers: mods }); };
async function goto(url, lang) {
  await send("Page.navigate", { url: "about:blank" });
  await send("Page.navigate", { url });
  await sleep(600);
  if (lang) { await evaluate(`localStorage.setItem('atzloc-language','${lang}')`); await send("Page.reload", {}); await sleep(700); }
}
async function shot(file, full = true) {
  if (/^(desktop|mobile)-(en|hu)-\d+/.test(file)) {
    const fits = await evaluate(`(() => {
      const subtitle = document.querySelector('.hero-subtitle');
      const box = subtitle.getBoundingClientRect();
      return subtitle.textContent.trim().length > 0 && box.height > 0 &&
        subtitle.scrollWidth <= subtitle.clientWidth + 1 && box.left >= 0 && box.right <= innerWidth + 1 &&
        box.top >= subtitle.previousElementSibling.getBoundingClientRect().bottom - 1 &&
        box.bottom <= subtitle.nextElementSibling.getBoundingClientRect().top + 1;
    })()`);
    check("Hero subtitle fits without overlap: " + file, fits);
  }
  const r = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: full });
  writeFileSync(join(OUT, file), Buffer.from(r.result.data, "base64"));
}

try {
  const base = await serve(variants.ok, port + 1);
  await size(1440, 900);
  await goto(base, "en");

  // Data rendering (EN)
  const en = await evaluate(`(() => ({
    roadmap: [...document.querySelectorAll('#roadmap-list li')].map(li => [li.querySelector('strong').textContent, li.querySelector('.status').textContent, li.classList.contains('current')]),
    devlog: [...document.querySelectorAll('#devlog-list li time')].map(t => t.dateTime),
    archive: [...document.querySelectorAll('#devlog-archive-list li time')].map(t => t.dateTime),
    current: document.querySelector('#current-title').textContent,
    updated: document.querySelector('#current-updated').textContent,
    fallbackShown: [...document.querySelectorAll('[data-fallback]')].some(f => !f.hidden),
  }))()`);
  check(`EN roadmap renders ${DATA.roadmap.length} milestones`, en.roadmap.length === DATA.roadmap.length, JSON.stringify(en.roadmap));
  check("exactly one current milestone, status In progress", en.roadmap.filter(r => r[2]).length === 1 && en.roadmap.find(r => r[2])[1] === "In progress");
  const foldersOK = await evaluate(`(() => {
    const rows = [...document.querySelectorAll('#roadmap-list > li')];
    return rows.every(row => {
      const folder = row.querySelector('details'), head = folder?.querySelector('summary');
      if (!head || folder.open !== row.classList.contains('current')) return false;
      const before = folder.open;
      head.click();
      const changed = folder.open !== before;
      head.click();
      return changed && folder.open === before;
    });
  })()`);
  check("roadmap folders toggle independently; only current starts open", foldersOK);
  const allLog = [...en.devlog, ...en.archive];
  check("devlog: newest entry shown, rest archived, newest first", en.devlog.length === 1 && en.devlog[0] === DEVLOG_SORTED[0].date && allLog.length === DATA.devlog.length && JSON.stringify(allLog) === JSON.stringify([...allLog].sort().reverse()), allLog.join(","));
  check("current milestone + last updated shown (EN)", en.current.length > 10 && /2026/.test(en.updated), `${en.current} | ${en.updated}`);
  check("no fallback with valid data", !en.fallbackShown);
  await shot("desktop-en-1440.png");

  // Language switch to HU via the real button
  const huBtn = await evaluate(`(() => { const r = document.querySelector('[data-lang=hu]').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()`);
  for (const type of ["mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type, x: huBtn[0], y: huBtn[1], button: "left", clickCount: 1 });
  await sleep(300);
  const hu = await evaluate(`(() => {
    const missing = [...new Set([...document.querySelectorAll('[data-t]')].map(e => e.dataset.t))].filter(k => !(k in hu));
    return { lang: document.documentElement.lang, missing,
      statuses: [...document.querySelectorAll('#roadmap-list .status')].map(s => s.textContent),
      current: document.querySelector('#current-title').textContent, updated: document.querySelector('#current-updated').textContent,
      nav: [...document.querySelectorAll('nav a')].map(a => a.textContent), english: document.querySelector('#devlog-list h3').textContent };
  })()`);
  check("HU switch sets lang=hu", hu.lang === "hu");
  check("every data-t key has a HU translation", hu.missing.length === 0, hu.missing.join(","));
  check("HU statuses translated", hu.statuses.includes("Folyamatban") && hu.statuses.includes("Tervezett") && hu.statuses.includes("Megvalósítva"), hu.statuses.join(","));
  check("HU current milestone + date", hu.current === CURRENT.title.hu && /\d{4}\. [a-zé]+ \d{1,2}\./.test(hu.updated), `${hu.current} | ${hu.updated}`);
  check("HU nav contains Ütemterv and Fejlesztési napló", hu.nav.includes("Ütemterv") && hu.nav.includes("Fejlesztési napló"), hu.nav.join(" | "));
  check("HU devlog text from data", hu.english === DEVLOG_SORTED[0].title.hu, hu.english);
  await shot("desktop-hu-1440.png");

  // Navigation links resolve to existing targets
  const nav = await evaluate(`[...document.querySelectorAll('a[href^="#"]')].map(a => a.getAttribute('href')).filter(h => h.length > 1 && !document.querySelector(h))`);
  check("all in-page links have targets", nav.length === 0, nav.join(","));

  // Existing features: PayPal link unchanged (never clicked), FAQ toggles, workflow tabs keyboard
  const paypal = await evaluate(`(() => { const a = document.querySelector('#support-action a'); return [a.href, a.target, a.rel]; })()`);
  check("PayPal link unchanged (not clicked)", SUPPORT_URL && paypal[0] === SUPPORT_URL && paypal[1] === "_blank" && /noopener/.test(paypal[2]), paypal.join(" "));
  const faq = await evaluate(`(() => { const d = document.querySelector('#faq details'); d.querySelector('summary').click(); const o = d.open; d.querySelector('summary').click(); return [o, d.open, document.querySelectorAll('#faq details').length]; })()`);
  check("FAQ opens/closes, 4 questions", faq[0] === true && faq[1] === false && faq[2] === 4);
  await evaluate(`document.querySelector('#tab-0').focus()`);
  await key("ArrowDown", "ArrowDown");
  const tabSel = await evaluate(`[document.activeElement.id, document.querySelector('#workflow-image').getAttribute('src')]`);
  check("interactive workflow demo: ArrowDown moves to step 2", tabSel[0] === "tab-1" && /choose-game/.test(tabSel[1]), tabSel.join(" "));

  // Keyboard: skip link first, focus ring visible, roadmap/devlog reachable from nav
  await goto(base); // fresh load: sequential focus starts at the top of the document
  await key("Tab", "Tab");
  const firstFocus = await evaluate(`[document.activeElement.className, getComputedStyle(document.activeElement).top]`);
  check("first Tab focuses skip link", firstFocus[0] === "skip", firstFocus.join(" "));
  const order = [];
  for (let i = 0; i < 6; i++) { await key("Tab", "Tab"); order.push(await evaluate(`document.activeElement.getAttribute('href') || document.activeElement.dataset.lang || document.activeElement.tagName`)); }
  check("Tab reaches Roadmap and Devlog nav links", order.includes("#roadmap") && order.includes("#devlog"), order.join(" > "));
  const ring = await evaluate(`(() => { const a = document.querySelector('nav a[href="#roadmap"]'); a.focus(); const s = getComputedStyle(a); return [s.outlineStyle, s.outlineWidth]; })()`);
  check("focus ring visible on nav link", ring[0] !== "none" && ring[1] !== "0px", ring.join(" "));

  // Contrast of new text against its effective background (WCAG AA 4.5:1)
  const contrast = await evaluate(`(() => {
    const parse = c => { const m = c.match(/[\\d.]+/g).map(Number); return m.length > 3 ? m : [...m, 1]; };
    const lum = ([r, g, b]) => [r, g, b].map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }).reduce((a, v, i) => a + v * [.2126, .7152, .0722][i], 0);
    const bg = el => { for (let e = el; e; e = e.parentElement) { const c = parse(getComputedStyle(e).backgroundColor); if (c[3] > 0.5) return c; } return [11, 13, 19, 1]; };
    const sel = '#roadmap .status, #roadmap-list p, #roadmap-list strong, .status-legend dd, .philosophy blockquote, .philosophy-goals span, .philosophy-note, #devlog-list time, #devlog-list p, .current-desc, .current-meta, .text-link, .section-head p';
    return [...document.querySelectorAll(sel)].map(e => { const a = lum(parse(getComputedStyle(e).color)), b = lum(bg(e)); return [e.className || e.tagName, +(((Math.max(a, b) + .05) / (Math.min(a, b) + .05)).toFixed(2))]; }).filter(x => x[1] < 4.5);
  })()`);
  check("new text contrast >= 4.5:1", contrast.length === 0, JSON.stringify(contrast));

  // Responsive: no horizontal overflow; mobile menu has Roadmap/Devlog
  for (const [w, h, m] of [[1920, 1080, false], [1280, 800, false], [1024, 768, false], [768, 1024, true], [390, 844, true], [360, 740, true]]) {
    await size(w, h, m); await sleep(250);
    const ov = await evaluate(`[document.documentElement.scrollWidth, innerWidth, [...document.querySelectorAll('body *')].filter(e => { const r = e.getBoundingClientRect(); return r.width && r.right > innerWidth + 1; }).slice(0, 3).map(e => e.className || e.tagName)]`);
    check(`no horizontal overflow at ${w}x${h}`, ov[0] <= ov[1] && ov[2].length === 0, JSON.stringify(ov));
  }
  await size(390, 844, true); await sleep(250);
  await evaluate(`document.querySelector('.menu-toggle').click()`);
  const mob = await evaluate(`[getComputedStyle(document.querySelector('nav')).display, [...document.querySelectorAll('nav a')].filter(a => a.offsetParent).length]`);
  check("mobile menu opens with 5 links", mob[0] === "flex" && mob[1] === 5, mob.join(" "));
  await shot("mobile-hu-menu-390.png", false);
  await evaluate(`document.querySelector('.menu-toggle').click()`);
  await shot("mobile-hu-390.png");
  await goto(base, "en"); await size(390, 844, true); await sleep(300);
  await shot("mobile-en-390.png");

  // Generated Hungarian URL (/hu/): crawlable HU content without JS state, EN switch still works
  await size(1440, 900);
  await send("Page.navigate", { url: "about:blank" });
  await evaluate(`localStorage.removeItem('atzloc-language')`).catch(() => {});
  await send("Page.navigate", { url: base + "hu/" }); await sleep(900);
  const huPage = await evaluate(`(() => ({ lang: document.documentElement.lang, h1: document.querySelector('h1').textContent,
    canonical: document.querySelector('link[rel=canonical]').href, alt: [...document.querySelectorAll('link[rel=alternate][hreflang]')].map(l => l.hreflang + '=' + l.href),
    roadmap: document.querySelectorAll('#roadmap-list li').length, status: [...document.querySelectorAll('#roadmap-list .status')].map(s => s.textContent),
    imgs: [...document.images].filter(i => !i.complete || !i.naturalWidth).map(i => i.src), css: getComputedStyle(document.body).backgroundColor }))()`);
  check("/hu/ serves Hungarian HTML (lang, h1, canonical, hreflang)", huPage.lang === "hu" && /nyelveden/.test(huPage.h1) && huPage.canonical === "https://atzloc.com/hu/" && huPage.alt.length === 3, JSON.stringify([huPage.lang, huPage.h1, huPage.canonical, huPage.alt]));
  check("/hu/ assets, CSS and data load from root", huPage.imgs.length === 0 && huPage.roadmap === DATA.roadmap.length && huPage.status.includes("Folyamatban") && huPage.css !== "rgba(0, 0, 0, 0)", JSON.stringify(huPage.imgs) + " " + huPage.css);
  await evaluate(`document.querySelector('[data-lang=en]').click()`); await sleep(300);
  const huToEn = await evaluate(`[document.documentElement.lang, document.querySelector('h1').innerHTML, document.querySelector('#roadmap-list .status').textContent, location.pathname]`);
  const enH1 = (readFileSync(join(ROOT, "index.html"), "utf8").match(/<h1[^>]*>([\s\S]*?)<\/h1>/) || [])[1];
  check("/hu/ EN switch restores English text", huToEn[0] === "en" && huToEn[1] === enH1 && /^[A-Z][a-z]/.test(huToEn[2]), JSON.stringify(huToEn));
  check("/hu/ EN switch moves URL to /", huToEn[3] === "/", huToEn[3]);
  await evaluate(`document.querySelector('[data-lang=hu]').click()`); await sleep(300);
  const enToHu = await evaluate(`[document.documentElement.lang, location.pathname]`);
  check("EN -> HU switch moves URL to /hu/", enToHu[0] === "hu" && enToHu[1] === "/hu/", JSON.stringify(enToHu));
  await evaluate(`localStorage.removeItem('atzloc-language')`);

  // Pre-rendered development content: present in the raw HTML (crawlable without JS) and identical to the JS render
  for (const [path, lng] of [["", "en"], ["hu/", "hu"]]) {
    // store the language without letting the page re-save it (a stored "hu" moves / to /hu/), then load the page
    await send("Page.navigate", { url: base + "404.html" }); await sleep(300);
    await evaluate(`localStorage.setItem('atzloc-language','${lng}')`);
    await send("Page.navigate", { url: base + path }); await sleep(900);
    const pre = await evaluate(`fetch(location.pathname, { cache: "no-store" }).then(r => r.text()).then(t => {
      const doc = new DOMParser().parseFromString(t, "text/html");
      const ids = ["roadmap-list", "devlog-list", "devlog-archive-list", "devlog-archive-count", "current-title", "current-desc", "current-updated"];
      return { lang: document.documentElement.lang, items: doc.querySelectorAll("#roadmap-list li").length, logs: doc.querySelectorAll("#devlog-list li, #devlog-archive-list li").length,
        updatedHidden: doc.querySelector(".current-meta").hidden, diff: ids.filter(id => doc.getElementById(id).innerHTML !== document.getElementById(id).innerHTML) };
    })`);
    check(`${lng}: roadmap/devlog pre-rendered in raw HTML`, pre.lang === lng && pre.items === DATA.roadmap.length && pre.logs === DATA.devlog.length && !pre.updatedHidden, JSON.stringify(pre));
    check(`${lng}: pre-rendered markup matches the JS render`, pre.diff.length === 0, pre.diff.join(","));
  }

  for (const [lng, how, faq, label] of [["en", "/how-it-works/", "/faq/", "FAQ"], ["hu", "/hu/hogyan-mukodik/", "/hu/gyik/", "GYIK"]]) {
    const links = await evaluate(`(() => {
      document.querySelector('[data-lang=${lng}]').click();
      const anchors = [...document.querySelectorAll('a[data-t=howPageLink],a[data-t=faqPageLink],footer a[data-t=navWorkflow],footer a[data-t=navFaq]')];
      return anchors.map(a => [a.getAttribute('href'), a.textContent.trim()]);
    })()`);
    check("localized homepage links " + lng, links.length === 4 && links.every(([href], i) => href === (i % 2 ? faq : how)) && links[3][1] === label, JSON.stringify(links));
  }

  // Content pages: crawlable EN/HU pairs with paired language links
  for (const [path, lng, pair] of [["how-it-works/", "en", "/hu/hogyan-mukodik/"], ["hu/hogyan-mukodik/", "hu", "/how-it-works/"], ["faq/", "en", "/hu/gyik/"], ["hu/gyik/", "hu", "/faq/"], ["devlog/", "en", "/hu/devlog/"], ["hu/devlog/", "hu", "/devlog/"], ["devlog/restoring-original-game-files/", "en", "/hu/devlog/eredeti-jatekfajlok-visszaallitasa/"], ["hu/devlog/eredeti-jatekfajlok-visszaallitasa/", "hu", "/devlog/restoring-original-game-files/"]]) {
    await send("Page.navigate", { url: base + path }); await sleep(700);
    for (const width of [1440, 390, 360]) {
      await size(width, 900, width < 768); await sleep(180);
      const page = await evaluate(`(() => ({ faqLabel: document.querySelector('nav [data-t=navFaq]')?.textContent.trim(), lang: document.documentElement.lang, h1: document.querySelector('h1')?.textContent.trim().length || 0,
        pair: document.querySelector('[data-lang=${lng === "en" ? "hu" : "en"}]')?.getAttribute('href'),
        canonical: document.querySelector('link[rel=canonical]')?.href,
        overflow: document.documentElement.scrollWidth <= innerWidth }))()`);
      check(`content page /${path} (${lng}, ${width}px)`, page.faqLabel === (lng === "hu" ? "GYIK" : "FAQ") && page.lang === lng && page.h1 > 5 && page.pair === pair && page.canonical === "https://atzloc.com/" + path && page.overflow, JSON.stringify(page));
    }
  }
  await size(1440, 900);

  // Check raw HTML as delivered to crawlers on all eighteen paths.
  const schemaIssues = await evaluate(`(async () => {
    const xml = new DOMParser().parseFromString(await (await fetch('/sitemap.xml')).text(), 'application/xml');
    const urls = [...xml.querySelectorAll('loc')].map(e => e.textContent);
    const issues = new Set(urls).size === 18 ? [] : ['sitemap count'];
    for (const url of urls) {
      const doc = new DOMParser().parseFromString(await (await fetch(new URL(url).pathname)).text(), 'text/html');
      const graph = JSON.parse(doc.querySelector('script[type="application/ld+json"]').textContent)['@graph'];
      const qa = graph.find(e => e['@type'] === 'FAQPage')?.mainEntity || [];
      const visible = [...doc.querySelectorAll('summary[data-t^="q"]')];
      if (!graph.length || doc.querySelector('link[rel=canonical]')?.href !== url ||
          qa.length !== visible.length || qa.some((q,i) => q.name !== visible[i].textContent.trim() ||
          q.acceptedAnswer.text !== visible[i].nextElementSibling.textContent.trim())) issues.push(url);
    }
    return issues;
  })()`);
  check("sitemap, canonical and JSON-LD match all pages", schemaIssues.length === 0, JSON.stringify(schemaIssues));

  // Network: only same-origin requests, no third-party/analytics
  const foreign = [...new Set(requests.filter(u => !u.startsWith(base) && !u.startsWith("data:") && u !== "about:blank"))];
  check("no third-party network requests", foreign.length === 0, foreign.join(","));
  check("no console errors/exceptions (valid data)", consoleErrors.length === 0, consoleErrors.join(" | "));

  // Fault data: page must not break
  let p = port + 2;
  for (const name of ["missing", "invalid", "partial"]) {
    const url = await serve(variants[name], p++);
    consoleErrors.length = 0;
    await size(1440, 900);
    await goto(url, "hu");
    const r = await evaluate(`(() => ({
      fallback: [...document.querySelectorAll('[data-fallback]')].filter(f => !f.hidden).length,
      faq: document.querySelectorAll('#faq details').length,
      paypal: document.querySelector('#support-action a')?.getAttribute('href') === ${JSON.stringify(SUPPORT_URL)},
      roadmap: [...document.querySelectorAll('#roadmap-list li')].map(li => li.id),
      devlog: [...document.querySelectorAll('#devlog-list li')].map(li => li.id),
      updatedHidden: document.querySelector('#current-updated').parentElement.hidden,
      hero: document.querySelector('h1').textContent.length > 5, lang: document.documentElement.lang }))()`);
    const base_ok = r.faq === 4 && r.paypal && r.hero && r.lang === "hu" && consoleErrors.length === 0;
    if (name === "partial") {
      check("partial data: invalid items skipped, rest rendered, fallback for missing current", base_ok && r.fallback === 3 && r.roadmap.length === DATA.roadmap.length - 1 && !r.roadmap.includes("m-x") && r.devlog.length === 1 && r.updatedHidden, JSON.stringify(r));
    } else {
      check(`${name} development.json: fallback shown, page intact`, base_ok && r.fallback === 3 && r.roadmap.length === 0, JSON.stringify(r) + " " + consoleErrors.join("|"));
    }
    if (name === "missing") await shot("fault-missing-data-hu.png", false);
  }
} catch (error) {
  check("harness", false, String(error && error.stack || error));
} finally {
  try { await send("Browser.close"); } catch {}
  ws.close(); chrome.kill(); servers.forEach(s => s.kill());
  await sleep(300);
  rmSync(tmp, { recursive: true, force: true });
}
const failed = results.filter(r => !r.ok);
writeFileSync(join(OUT, "site-test.json"), JSON.stringify({ when: new Date().toISOString(), passed: results.length - failed.length, failed: failed.length, results }, null, 1));
console.log(`\n${failed.length ? "FAIL" : "PASS"}: ${results.length - failed.length}/${results.length}`);
process.exit(failed.length ? 1 : 0);
