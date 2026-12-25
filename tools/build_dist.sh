#!/bin/sh
# Copies only the public site files into dist/ (the directory wrangler deploys).
set -eu
cd "$(dirname "$0")/.."
rm -rf dist
mkdir dist
cp -R index.html 404.html app.js style.css development.json robots.txt sitemap.xml _headers assets hu how-it-works faq devlog dist/
node tools/fingerprint_dist.mjs dist
echo "OK dist/: $(find dist -type f | wc -l) files"
