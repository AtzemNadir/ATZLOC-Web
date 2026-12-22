// Single registry of indexable bilingual pages. Used by tools/build_hu.mjs
// (Hungarian page generation) and tools/build_sitemap.mjs (sitemap.xml), so a
// new page cannot silently drift out of the sitemap or the hreflang pairs.
// lastmod: update when the page content changes (home also follows
// development.json's `updated` date, whichever is newer).
export const SITE = "https://atzloc.com";
export const PAGES = [
  { id: "home", en: "/", hu: "/hu/", lastmod: "2026-12-22" },
  { id: "how-it-works", en: "/how-it-works/", hu: "/hu/hogyan-mukodik/", lastmod: "2026-12-22" },
  { id: "faq", en: "/faq/", hu: "/hu/gyik/", lastmod: "2026-12-22" },
  { id: "devlog", en: "/devlog/", hu: "/hu/devlog/", lastmod: "2026-12-22" },
  // Devlog entries: entryId matches development.json; lastmod is the entry date.
  { id: "devlog-restoring-original-game-files", entryId: "2026-12-22-package-safety", en: "/devlog/restoring-original-game-files/", hu: "/hu/devlog/eredeti-jatekfajlok-visszaallitasa/", lastmod: "2026-12-22" },
  { id: "devlog-offline-pre-translation", entryId: "2026-12-16-offline-pretranslation", en: "/devlog/offline-pre-translation-desktop-app/", hu: "/hu/devlog/offline-eloforditas-asztali-alkalmazas/", lastmod: "2026-12-16" },
  { id: "devlog-efficient-extraction", entryId: "2026-12-14-efficient-localization", en: "/devlog/efficient-text-extraction-ai-translation/", hu: "/hu/devlog/hatekonyabb-szovegkinyeres-ai-forditas/", lastmod: "2026-12-14" },
  { id: "devlog-automated-validation", entryId: "2026-12-13-automated-validation", en: "/devlog/automated-desktop-app-validation/", hu: "/hu/devlog/asztali-alkalmazas-automatizalt-ellenorzese/", lastmod: "2026-12-13" },
  { id: "devlog-website-live", entryId: "2026-12-13-website-live", en: "/devlog/atzloc-com-website-live/", hu: "/hu/devlog/atzloc-com-weboldal-elerheto/", lastmod: "2026-12-13" },
];

export function renderSitemap(homeLastmod) {
  const urls = PAGES.flatMap(page => {
    const lastmod = page.id === "home" && homeLastmod > page.lastmod ? homeLastmod : page.lastmod;
    return [page.en, page.hu].map(path => [
      "  <url>",
      `    <loc>${SITE}${path}</loc>`,
      `    <lastmod>${lastmod}</lastmod>`,
      `    <xhtml:link rel="alternate" hreflang="en" href="${SITE}${page.en}"/>`,
      `    <xhtml:link rel="alternate" hreflang="hu" href="${SITE}${page.hu}"/>`,
      `    <xhtml:link rel="alternate" hreflang="x-default" href="${SITE}${page.en}"/>`,
      "  </url>",
    ].join("\n"));
  });
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    ...urls,
    "</urlset>",
    "",
  ].join("\n");
}
