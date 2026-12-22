import assert from "node:assert/strict";
import worker, { detectLocale } from "../worker.js";

function makeReq(path, headers = {}) {
  return new Request(`https://atzloc.com${path}`, { headers });
}

// 1. CF-IPCountry=HU redirects / -> /hu/ (unless bot or cookie=en)
{
  const info = detectLocale(makeReq("/", { "CF-IPCountry": "HU" }));
  assert.equal(info.lang, "hu");
  assert.equal(info.siteLang, "hu");
  assert.equal(info.source, "cf-ipcountry");

  const res = await worker.fetch(makeReq("/", { "CF-IPCountry": "HU", "User-Agent": "Mozilla/5.0" }), {
    ASSETS: { fetch: () => new Response("EN") },
  });
  assert.equal(res.status, 302);
  assert.equal(res.headers.get("Location"), "https://atzloc.com/hu/");
}

// 2. Cookie override wins over CF-IPCountry
{
  const res = await worker.fetch(
    makeReq("/", { "CF-IPCountry": "HU", Cookie: "atzloc_lang=en", "User-Agent": "Mozilla/5.0" }),
    { ASSETS: { fetch: () => new Response("EN") } },
  );
  assert.equal(res.status, 200);
  assert.equal(await res.text(), "EN");
}

// 3. Accept-Language fallback when CF-IPCountry is missing
{
  const info = detectLocale(makeReq("/", { "Accept-Language": "hu-HU,hu;q=0.9,en;q=0.5" }));
  assert.equal(info.lang, "hu");
  assert.equal(info.source, "accept-language");
}

// 4. Search bots are never geo-redirected
{
  const res = await worker.fetch(
    makeReq("/", { "CF-IPCountry": "HU", "User-Agent": "Googlebot/2.1" }),
    { ASSETS: { fetch: () => new Response("EN") } },
  );
  assert.equal(res.status, 200);
}

// 5. /api/locale returns JSON with country & detected language
{
  const res = await worker.fetch(makeReq("/api/locale", { "CF-IPCountry": "DE" }), {
    ASSETS: { fetch: () => new Response("MISS") },
  });
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.country, "DE");
  assert.equal(body.lang, "de");
  assert.equal(body.siteLang, "en");
  assert.equal(res.headers.get("X-Country"), "DE");
}

// Canonical and geographic redirects must preserve repeated and encoded query values.
const query = "?utm_source=demo&tag=a%2Bb&tag=test";
const headers = { "CF-IPCountry": "HU", "User-Agent": "Mozilla/5.0" };
const assets = { ASSETS: { fetch: () => new Response("EN") } };
for (const [path, destination] of [["/hu", "/hu/"], ["/hu/index.html", "/hu/"], ["/index.html", "/"],
  ["/how-it-works", "/how-it-works/"], ["/how-it-works/index.html", "/how-it-works/"],
  ["/faq", "/faq/"], ["/faq/index.html", "/faq/"],
  ["/hu/hogyan-mukodik", "/hu/hogyan-mukodik/"], ["/hu/hogyan-mukodik/index.html", "/hu/hogyan-mukodik/"],
  ["/hu/gyik", "/hu/gyik/"], ["/hu/gyik/index.html", "/hu/gyik/"],
  ["/devlog", "/devlog/"], ["/devlog/index.html", "/devlog/"],
  ["/hu/devlog", "/hu/devlog/"], ["/hu/devlog/index.html", "/hu/devlog/"],
  ["/devlog/restoring-original-game-files", "/devlog/restoring-original-game-files/"], ["/devlog/restoring-original-game-files/index.html", "/devlog/restoring-original-game-files/"],
  ["/hu/devlog/eredeti-jatekfajlok-visszaallitasa", "/hu/devlog/eredeti-jatekfajlok-visszaallitasa/"], ["/hu/devlog/eredeti-jatekfajlok-visszaallitasa/index.html", "/hu/devlog/eredeti-jatekfajlok-visszaallitasa/"],
  ["/devlog/offline-pre-translation-desktop-app", "/devlog/offline-pre-translation-desktop-app/"], ["/devlog/offline-pre-translation-desktop-app/index.html", "/devlog/offline-pre-translation-desktop-app/"],
  ["/hu/devlog/offline-eloforditas-asztali-alkalmazas", "/hu/devlog/offline-eloforditas-asztali-alkalmazas/"], ["/hu/devlog/offline-eloforditas-asztali-alkalmazas/index.html", "/hu/devlog/offline-eloforditas-asztali-alkalmazas/"],
  ["/devlog/efficient-text-extraction-ai-translation", "/devlog/efficient-text-extraction-ai-translation/"], ["/devlog/efficient-text-extraction-ai-translation/index.html", "/devlog/efficient-text-extraction-ai-translation/"],
  ["/hu/devlog/hatekonyabb-szovegkinyeres-ai-forditas", "/hu/devlog/hatekonyabb-szovegkinyeres-ai-forditas/"], ["/hu/devlog/hatekonyabb-szovegkinyeres-ai-forditas/index.html", "/hu/devlog/hatekonyabb-szovegkinyeres-ai-forditas/"],
  ["/devlog/automated-desktop-app-validation", "/devlog/automated-desktop-app-validation/"], ["/devlog/automated-desktop-app-validation/index.html", "/devlog/automated-desktop-app-validation/"],
  ["/hu/devlog/asztali-alkalmazas-automatizalt-ellenorzese", "/hu/devlog/asztali-alkalmazas-automatizalt-ellenorzese/"], ["/hu/devlog/asztali-alkalmazas-automatizalt-ellenorzese/index.html", "/hu/devlog/asztali-alkalmazas-automatizalt-ellenorzese/"],
  ["/devlog/atzloc-com-website-live", "/devlog/atzloc-com-website-live/"], ["/devlog/atzloc-com-website-live/index.html", "/devlog/atzloc-com-website-live/"],
  ["/hu/devlog/atzloc-com-weboldal-elerheto", "/hu/devlog/atzloc-com-weboldal-elerheto/"], ["/hu/devlog/atzloc-com-weboldal-elerheto/index.html", "/hu/devlog/atzloc-com-weboldal-elerheto/"]]) {
  const res = await worker.fetch(makeReq(path + query, headers), assets);
  assert.equal(res.status, 301);
  assert.equal(res.headers.get("Location"), "https://atzloc.com" + destination + query);
}
const geo = await worker.fetch(makeReq("/" + query, headers), assets);
assert.equal(geo.status, 302);
assert.equal(geo.headers.get("Location"), "https://atzloc.com/hu/" + query);
const manual = await worker.fetch(makeReq("/" + query + "&lang=en", headers), assets);
assert.equal(manual.status, 200);
assert.equal(await manual.text(), "EN");

console.log("PASS worker_test: locale detection, canonical redirects, query preservation and manual override");
