// Generates sitemap.xml from the page registry in tools/pages.mjs.
// Usage: node tools/build_sitemap.mjs          (writes sitemap.xml)
//        node tools/build_sitemap.mjs --check  (exit 1 if stale; used by CI)
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { renderSitemap } from "./pages.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "sitemap.xml");
const data = JSON.parse(readFileSync(join(ROOT, "development.json"), "utf8"));
const xml = renderSitemap(data.updated);

if (process.argv.includes("--check")) {
  const current = existsSync(OUT) ? readFileSync(OUT, "utf8") : "";
  if (current !== xml) {
    console.error("FAIL sitemap.xml stale: run `node tools/build_sitemap.mjs`");
    process.exit(1);
  }
  console.log("OK sitemap.xml matches tools/pages.mjs registry");
} else {
  writeFileSync(OUT, xml);
  console.log("wrote sitemap.xml");
}
