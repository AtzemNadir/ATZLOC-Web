// Fingerprints static assets in dist/ at deploy time: copies style.css, app.js and
// assets/* images to assets/hashed/<name>.<content-hash>.<ext> and rewrites the
// root-relative references in the copied HTML (and in app.js) to the hashed names.
// Hashed files are served immutable for a year (see _headers / worker.js); the
// originals stay in place so absolute URLs (og:image, JSON-LD logo) and the
// favicon keep resolving at their stable paths.
// Usage: node tools/fingerprint_dist.mjs [dist-dir]
import { createHash } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const IMAGE_EXTS = new Set([".webp", ".png", ".jpg", ".jpeg", ".gif", ".svg", ".avif", ".ico", ".woff", ".woff2"]);
const KEEP_STABLE = new Set(["favicon.png"]); // referenced by browsers and JSON-LD at a fixed path

function hashedName(file, content) {
  const hash = createHash("sha256").update(content).digest("hex").slice(0, 10);
  const ext = extname(file);
  return `${basename(file, ext)}.${hash}${ext}`;
}

function htmlFiles(dir) {
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...htmlFiles(path));
    else if (entry.name.endsWith(".html")) out.push(path);
  }
  return out;
}

// Returns a map of original root-relative path -> hashed root-relative path.
export function fingerprintDist(distDir) {
  const dist = resolve(distDir);
  const hashedDir = join(dist, "assets", "hashed");
  mkdirSync(hashedDir, { recursive: true });
  const map = {};

  const fingerprint = (relPath, content) => {
    const name = hashedName(relPath, content);
    writeFileSync(join(hashedDir, name), content);
    map[relPath] = `/assets/hashed/${name}`;
  };

  // Images first: app.js references them, so its hash must cover the rewritten refs.
  const assetsDir = join(dist, "assets");
  if (existsSync(assetsDir)) {
    for (const entry of readdirSync(assetsDir, { withFileTypes: true })) {
      if (!entry.isFile() || KEEP_STABLE.has(entry.name) || !IMAGE_EXTS.has(extname(entry.name))) continue;
      fingerprint(`/assets/${entry.name}`, readFileSync(join(assetsDir, entry.name)));
    }
  }
  const rewrite = (text) => {
    let out = text;
    for (const [from, to] of Object.entries(map)) out = out.split(`"${from}"`).join(`"${to}"`).split(`'${from}'`).join(`'${to}'`);
    return out;
  };

  if (existsSync(join(dist, "style.css"))) fingerprint("/style.css", readFileSync(join(dist, "style.css")));
  if (existsSync(join(dist, "app.js"))) {
    fingerprint("/app.js", rewrite(readFileSync(join(dist, "app.js"), "utf8")));
  }

  for (const file of htmlFiles(dist)) {
    const before = readFileSync(file, "utf8");
    const after = rewrite(before);
    if (after !== before) writeFileSync(file, after);
  }
  return map;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const map = fingerprintDist(process.argv[2] || "dist");
  for (const [from, to] of Object.entries(map)) console.log(`fingerprint ${from} -> ${to}`);
}
