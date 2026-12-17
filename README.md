# atzloc.com

Source of [atzloc.com](https://atzloc.com): a static, bilingual site (EN `/`, HU `/hu/`) without a framework or build step.

```sh
python3 -m http.server 8000                    # local preview
python3 tools/check_data.py development.json   # roadmap/devlog data rules
node tools/build_hu.mjs                        # pre-render development.json, regenerate hu/index.html (CI runs --check)
node tests/site_test.mjs .preview              # headless Chrome regression tests
sh tools/build_dist.sh                         # public files -> dist/ (what gets deployed)
```

Pushes to `main` are checked by GitHub Actions and deployed to Cloudflare only when all checks pass.
