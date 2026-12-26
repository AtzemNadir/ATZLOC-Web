import assert from "node:assert/strict";
import worker, { detectLocale, cacheControlFor, resolveReleaseKey } from "../worker.js";
import { fingerprintDist } from "../tools/fingerprint_dist.mjs";
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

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


// Cache policy: fingerprinted assets immutable, HTML/data revalidate, sitemap/robots short.
assert.equal(cacheControlFor("/assets/hashed/style.0123456789.css"), "public, max-age=31536000, immutable");
assert.equal(cacheControlFor("/assets/logo.webp"), "public, max-age=604800, stale-while-revalidate=86400");
assert.equal(cacheControlFor("/style.css"), "public, max-age=86400, stale-while-revalidate=604800");
assert.equal(cacheControlFor("/app.js"), "public, max-age=86400, stale-while-revalidate=604800");
assert.equal(cacheControlFor("/sitemap.xml"), "public, max-age=3600");
assert.equal(cacheControlFor("/robots.txt"), "public, max-age=3600");
assert.equal(cacheControlFor("/"), "public, max-age=0, must-revalidate");
assert.equal(cacheControlFor("/hu/"), "public, max-age=0, must-revalidate");
assert.equal(cacheControlFor("/development.json"), "public, max-age=0, must-revalidate");
{
  const res = await worker.fetch(makeReq("/?lang=en", headers), assets);
  assert.equal(res.headers.get("Cache-Control"), "public, max-age=0, must-revalidate");
}

// Fingerprinting: hashed copies, root-relative refs rewritten, absolute OG/favicon refs untouched.
{
  const dir = mkdtempSync(join(tmpdir(), "atzloc-fingerprint-"));
  try {
    mkdirSync(join(dir, "assets"), { recursive: true });
    mkdirSync(join(dir, "hu"), { recursive: true });
    writeFileSync(join(dir, "style.css"), "body{}");
    writeFileSync(join(dir, "app.js"), "const img = '/assets/logo.webp';");
    writeFileSync(join(dir, "assets/logo.webp"), "logo-bytes");
    writeFileSync(join(dir, "assets/favicon.png"), "icon-bytes");
    const html = '<link rel="stylesheet" href="/style.css"><link rel="icon" href="/assets/favicon.png">'
      + '<meta property="og:image" content="https://atzloc.com/assets/logo.webp">'
      + '<img src="/assets/logo.webp"><script src="/app.js" defer></script>';
    writeFileSync(join(dir, "index.html"), html);
    writeFileSync(join(dir, "hu/index.html"), html);
    const map = fingerprintDist(dir);
    for (const [from, to] of Object.entries(map)) {
      assert.match(to, /^\/assets\/hashed\/[a-z-]+\.[0-9a-f]{10}\.[a-z]+$/, from + " -> " + to);
      assert.ok(existsSync(join(dir, to)), to);
      assert.ok(existsSync(join(dir, from)), "original kept: " + from);
    }
    const out = readFileSync(join(dir, "index.html"), "utf8");
    assert.ok(out.includes(`href="${map["/style.css"]}"`), out);
    assert.ok(out.includes(`src="${map["/app.js"]}"`), out);
    assert.ok(out.includes(`src="${map["/assets/logo.webp"]}"`), out);
    assert.ok(out.includes('content="https://atzloc.com/assets/logo.webp"'), "OG image stays stable");
    assert.ok(out.includes('href="/assets/favicon.png"'), "favicon stays stable");
    const hashedApp = readFileSync(join(dir, map["/app.js"]), "utf8");
    assert.ok(hashedApp.includes(map["/assets/logo.webp"]), "app.js image ref rewritten before hashing");
    assert.equal(readFileSync(join(dir, "hu/index.html"), "utf8"), out);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

// Releases and R2 bucket serving: latest.json, resources.json, /releases/*, and path traversal guard.
{
  const fakeObjects = new Map([
    ["latest.json", { body: '{"verzio":"0.2.0"}', httpEtag: '"etag-latest"', customMetadata: { sha256: "a".repeat(64) } }],
    ["resources.json", { body: '{"index_verzio":"2026.12"}', httpEtag: '"etag-res"' }],
    ["releases/0.2.0/atzloc.AppImage", { body: "ELF-BIN", httpEtag: '"etag-bin"', httpMetadata: { contentType: "application/octet-stream" }, customMetadata: { sha256: "b".repeat(64) } }],
  ]);
  const env = {
    RELEASES_BUCKET: {
      async get(key) {
        return fakeObjects.get(key) || null;
      },
    },
    ASSETS: { fetch: () => new Response("NOT_EXPECTED", { status: 404 }) },
  };
  const rLatest = await worker.fetch(makeReq("/latest.json"), env);
  assert.equal(rLatest.status, 200);
  assert.equal(rLatest.headers.get("Cache-Control"), "public, max-age=60, must-revalidate");
  assert.equal(rLatest.headers.get("X-Checksum-Sha256"), "a".repeat(64));
  assert.equal((await rLatest.json()).verzio, "0.2.0");

  const rRes = await worker.fetch(makeReq("/api/releases/resources.json"), env);
  assert.equal(rRes.status, 200);
  assert.equal((await rRes.json()).index_verzio, "2026.12");

  const rBin = await worker.fetch(makeReq("/releases/0.2.0/atzloc.AppImage"), env);
  assert.equal(rBin.status, 200);
  assert.equal(rBin.headers.get("Cache-Control"), "public, max-age=31536000, immutable");
  assert.equal(rBin.headers.get("X-Content-Type-Options"), "nosniff");
  assert.equal(await rBin.text(), "ELF-BIN");

  assert.equal(resolveReleaseKey("/releases/atzloc-0.2.0+1~rc1.deb").key, "releases/atzloc-0.2.0+1~rc1.deb");

  // ASSETS fallback rewrites /api/releases/latest.json -> /latest.json when R2 bucket is unset
  const fallbackRes = await worker.fetch(makeReq("/api/releases/latest.json"), {
    ASSETS: {
      async fetch(req) {
        return new URL(req.url).pathname === "/latest.json" ? new Response('{"ok":true}') : new Response("MISS", { status: 404 });
      },
    },
  });
  assert.equal(fallbackRes.status, 200);
  assert.equal((await fallbackRes.json()).ok, true);

  const rMissing = await worker.fetch(makeReq("/releases/0.2.0/missing.exe"), env);
  assert.equal(rMissing.status, 404);

  const rTrav = await worker.fetch(makeReq("/releases/..%2Fsecret.txt"), env);
  assert.equal(rTrav.status, 400);
  assert.equal(resolveReleaseKey("/releases/foo/../bar").error, "bad_path");
}

console.log("PASS worker_test: locale detection, canonical redirects, releases R2 endpoints and manual override");
