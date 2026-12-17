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

console.log("PASS worker_test (5/5)");
