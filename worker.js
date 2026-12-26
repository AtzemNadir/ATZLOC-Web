// Cloudflare Worker for atzloc.com: geo/locale detection (/api/locale) and root language redirect (CF-IPCountry + Accept-Language + cookie override).

const COOKIE_NAME = "atzloc_lang";
const BOT_UA = /bot|crawl|spider|slurp|mediapartners|facebookexternalhit|twitterbot|whatsapp|linkedinbot|embedly|quora|pinterest|curl|wget/i;

const COUNTRY_TO_LANG = new Map([
  ["HU", "hu"],
  ["DE", "de"], ["AT", "de"], ["CH", "de"],
  ["FR", "fr"],
  ["ES", "es"], ["MX", "es"], ["AR", "es"], ["CO", "es"], ["CL", "es"],
  ["IT", "it"],
  ["BR", "pt-br"], ["PT", "pt"],
  ["PL", "pl"], ["CZ", "cs"], ["SK", "sk"], ["RO", "ro"], ["MD", "ro"],
  ["RU", "ru"], ["UA", "uk"], ["NL", "nl"], ["BE", "nl"],
  ["SE", "sv"], ["NO", "no"], ["DK", "da"], ["FI", "fi"],
  ["TR", "tr"], ["GR", "el"], ["JP", "ja"], ["KR", "ko"],
  ["CN", "zh"], ["TW", "zh"], ["HK", "zh"],
  ["VN", "vi"], ["TH", "th"], ["ID", "id"],
]);

function readCookie(header, name) {
  if (!header) return null;
  for (const part of header.split(";")) {
    const idx = part.indexOf("=");
    if (idx < 0) continue;
    const k = part.slice(0, idx).trim();
    if (k === name) return decodeURIComponent(part.slice(idx + 1).trim());
  }
  return null;
}

function parseAcceptLanguage(header) {
  if (!header) return [];
  return header
    .split(",")
    .map((item) => {
      const [rawTag, ...params] = item.trim().split(";");
      let q = 1.0;
      for (const p of params) {
        const m = p.trim().match(/^q=([0-9.]+)$/);
        if (m) q = Number.parseFloat(m[1]);
      }
      const tag = rawTag.toLowerCase();
      return { tag, base: tag.split("-")[0], q: Number.isFinite(q) ? q : 0 };
    })
    .filter((x) => x.tag && x.q > 0)
    .sort((a, b) => b.q - a.q);
}

export function detectLocale(request) {
  const cookieLang = readCookie(request.headers.get("Cookie"), COOKIE_NAME);
  const country = (request.headers.get("CF-IPCountry") || "").trim().toUpperCase() || null;

  if (cookieLang === "hu" || cookieLang === "en") {
    return { lang: cookieLang, siteLang: cookieLang, country, source: "cookie" };
  }

  const countryLang = country ? (COUNTRY_TO_LANG.get(country) || null) : null;
  if (countryLang) {
    return {
      lang: countryLang,
      siteLang: countryLang === "hu" ? "hu" : "en",
      country,
      source: "cf-ipcountry",
    };
  }

  const accepted = parseAcceptLanguage(request.headers.get("Accept-Language"));
  if (accepted.length) {
    const hu = accepted.find((x) => x.base === "hu");
    const en = accepted.find((x) => x.base === "en");
    if (hu && (!en || hu.q > en.q)) {
      return { lang: "hu", siteLang: "hu", country, source: "accept-language" };
    }
    const top = accepted[0].tag === "pt-br" ? "pt-br" : accepted[0].base;
    return { lang: top, siteLang: "en", country, source: "accept-language" };
  }

  return { lang: "en", siteLang: "en", country, source: "default" };
}


// Cache policy. Fingerprinted assets (tools/fingerprint_dist.mjs) are immutable;
// HTML and data always revalidate so deploys are visible immediately.
// Direct asset hits get the same policy from _headers; this covers Worker-first paths.
export function cacheControlFor(pathname) {
  if (pathname.startsWith("/assets/hashed/")) return "public, max-age=31536000, immutable";
  if (pathname.startsWith("/releases/")) return "public, max-age=31536000, immutable";
  if (pathname === "/latest.json" || pathname === "/resources.json" || pathname.startsWith("/api/releases/")) {
    return "public, max-age=60, must-revalidate";
  }
  if (pathname.startsWith("/assets/")) return "public, max-age=604800, stale-while-revalidate=86400";
  if (pathname === "/style.css" || pathname === "/app.js") return "public, max-age=86400, stale-while-revalidate=604800";
  if (pathname === "/sitemap.xml" || pathname === "/robots.txt") return "public, max-age=3600";
  return "public, max-age=0, must-revalidate";
}

const RELEASE_KEY_RE = /^[A-Za-z0-9][A-Za-z0-9._+/~-]{0,180}$/;

export function resolveReleaseKey(pathname) {
  if (pathname === "/latest.json" || pathname === "/api/releases/latest.json") return { key: "latest.json", kind: "manifest" };
  if (pathname === "/resources.json" || pathname === "/api/releases/resources.json") return { key: "resources.json", kind: "manifest" };
  if (!pathname.startsWith("/releases/")) return null;
  let rel = "";
  try {
    rel = decodeURIComponent(pathname.slice("/releases/".length));
  } catch {
    return { error: "bad_path" };
  }
  if (!rel || rel.includes("..") || rel.includes("\\") || rel.includes("//") || !RELEASE_KEY_RE.test(rel)) {
    return { error: "bad_path" };
  }
  return { key: `releases/${rel}`, kind: "binary" };
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/locale") {
      const info = detectLocale(request);
      return new Response(JSON.stringify(info), {
        status: 200,
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Cache-Control": "no-store",
          ...(info.country ? { "X-Country": info.country } : {}),
        },
      });
    }

    const releaseTarget = resolveReleaseKey(url.pathname);
    if (releaseTarget) {
      if (releaseTarget.error) {
        return new Response(JSON.stringify({ error: releaseTarget.error }), {
          status: 400,
          headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
        });
      }
      if (request.method !== "GET" && request.method !== "HEAD") {
        return new Response(JSON.stringify({ error: "method_not_allowed" }), {
          status: 405,
          headers: { "Content-Type": "application/json; charset=utf-8", Allow: "GET, HEAD" },
        });
      }
      if (env && env.RELEASES_BUCKET && typeof env.RELEASES_BUCKET.get === "function") {
        const obj = await env.RELEASES_BUCKET.get(releaseTarget.key);
        if (!obj) {
          return new Response(JSON.stringify({ error: "not_found", key: releaseTarget.key }), {
            status: 404,
            headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
          });
        }
        const headers = new Headers({
          "Cache-Control": cacheControlFor(url.pathname),
          "X-Content-Type-Options": "nosniff",
          "Content-Type":
            releaseTarget.kind === "manifest"
              ? "application/json; charset=utf-8"
              : (obj.httpMetadata?.contentType || "application/octet-stream"),
        });
        if (obj.httpEtag) headers.set("ETag", obj.httpEtag);
        if (obj.customMetadata?.sha256) headers.set("X-Checksum-Sha256", obj.customMetadata.sha256);
        return new Response(request.method === "HEAD" ? null : obj.body, { status: 200, headers });
      }
      if (releaseTarget.kind === "manifest" && env && env.ASSETS) {
        const assetUrl = new URL("/" + releaseTarget.key, url.origin);
        const assetRes = await env.ASSETS.fetch(new Request(assetUrl, request));
        if (assetRes.status === 200) {
          const headers = new Headers(assetRes.headers);
          headers.set("Cache-Control", cacheControlFor(url.pathname));
          headers.set("X-Content-Type-Options", "nosniff");
          return new Response(assetRes.body, { status: 200, headers });
        }
      }
      return new Response(JSON.stringify({ error: "release_bucket_unavailable", key: releaseTarget.key }), {
        status: 404,
        headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
      });
    }

    // Canonical URL redirects: one indexable URL per language (301, query preserved).
    const canonicalPath = {
      "/hu": "/hu/", "/hu/index.html": "/hu/", "/index.html": "/",
      "/how-it-works": "/how-it-works/", "/how-it-works/index.html": "/how-it-works/",
      "/faq": "/faq/", "/faq/index.html": "/faq/",
      "/hu/hogyan-mukodik": "/hu/hogyan-mukodik/", "/hu/hogyan-mukodik/index.html": "/hu/hogyan-mukodik/",
      "/hu/gyik": "/hu/gyik/", "/hu/gyik/index.html": "/hu/gyik/",
      "/devlog": "/devlog/", "/devlog/index.html": "/devlog/",
      "/hu/devlog": "/hu/devlog/", "/hu/devlog/index.html": "/hu/devlog/",
      "/devlog/restoring-original-game-files": "/devlog/restoring-original-game-files/", "/devlog/restoring-original-game-files/index.html": "/devlog/restoring-original-game-files/",
      "/hu/devlog/eredeti-jatekfajlok-visszaallitasa": "/hu/devlog/eredeti-jatekfajlok-visszaallitasa/", "/hu/devlog/eredeti-jatekfajlok-visszaallitasa/index.html": "/hu/devlog/eredeti-jatekfajlok-visszaallitasa/",
      "/devlog/offline-pre-translation-desktop-app": "/devlog/offline-pre-translation-desktop-app/", "/devlog/offline-pre-translation-desktop-app/index.html": "/devlog/offline-pre-translation-desktop-app/",
      "/hu/devlog/offline-eloforditas-asztali-alkalmazas": "/hu/devlog/offline-eloforditas-asztali-alkalmazas/", "/hu/devlog/offline-eloforditas-asztali-alkalmazas/index.html": "/hu/devlog/offline-eloforditas-asztali-alkalmazas/",
      "/devlog/efficient-text-extraction-ai-translation": "/devlog/efficient-text-extraction-ai-translation/", "/devlog/efficient-text-extraction-ai-translation/index.html": "/devlog/efficient-text-extraction-ai-translation/",
      "/hu/devlog/hatekonyabb-szovegkinyeres-ai-forditas": "/hu/devlog/hatekonyabb-szovegkinyeres-ai-forditas/", "/hu/devlog/hatekonyabb-szovegkinyeres-ai-forditas/index.html": "/hu/devlog/hatekonyabb-szovegkinyeres-ai-forditas/",
      "/devlog/automated-desktop-app-validation": "/devlog/automated-desktop-app-validation/", "/devlog/automated-desktop-app-validation/index.html": "/devlog/automated-desktop-app-validation/",
      "/hu/devlog/asztali-alkalmazas-automatizalt-ellenorzese": "/hu/devlog/asztali-alkalmazas-automatizalt-ellenorzese/", "/hu/devlog/asztali-alkalmazas-automatizalt-ellenorzese/index.html": "/hu/devlog/asztali-alkalmazas-automatizalt-ellenorzese/",
      "/devlog/atzloc-com-website-live": "/devlog/atzloc-com-website-live/", "/devlog/atzloc-com-website-live/index.html": "/devlog/atzloc-com-website-live/",
      "/hu/devlog/atzloc-com-weboldal-elerheto": "/hu/devlog/atzloc-com-weboldal-elerheto/", "/hu/devlog/atzloc-com-weboldal-elerheto/index.html": "/hu/devlog/atzloc-com-weboldal-elerheto/",
    }[url.pathname];
    if (canonicalPath) {
      const target = new URL(canonicalPath + url.search, url.origin);
      return new Response(null, { status: 301, headers: { Location: target.toString() } });
    }

    if (url.pathname === "/") {
      const queryLang = url.searchParams.get("lang");
      const ua = request.headers.get("User-Agent") || "";
      if (queryLang !== "en" && queryLang !== "hu" && !BOT_UA.test(ua)) {
        const info = detectLocale(request);
        if (info.siteLang === "hu") {
          const target = new URL("/hu/", url.origin);
          target.search = url.search;
          return new Response(null, {
            status: 302,
            headers: {
              Location: target.toString(),
              "Cache-Control": "no-store",
              Vary: "Cookie, Accept-Language, CF-IPCountry",
            },
          });
        }
      }
    }

    const response = await env.ASSETS.fetch(request);
    const headers = new Headers(response.headers);
    headers.set("Cache-Control", cacheControlFor(url.pathname));
    return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
  },
};
