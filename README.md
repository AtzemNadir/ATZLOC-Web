# ATZLOC — AI-assisted PC game translation and localization

**Games speak your language.**

ATZLOC is an AI-assisted desktop tool for localizing PC games, currently in
active development (pre-alpha). The goal is a guided workflow that does not
require programming knowledge: choose a supported game, connect your own AI
account, and let ATZLOC handle the technical side of translation.

🌐 **Website:** [atzloc.com](https://atzloc.com/) ·
**Magyarul:** [atzloc.com/hu](https://atzloc.com/hu/)

- [Roadmap](https://atzloc.com/#roadmap) — milestones and current status
- [Devlog](https://atzloc.com/#devlog) — development updates
- [FAQ](https://atzloc.com/#faq) — common questions

> ATZLOC is not publicly downloadable yet. Release dates and compatibility
> will be announced on the website after testing.

## Magyarul

Az ATZLOC AI-támogatott PC-játékfordítás és játékmagyarítás: egy asztali
eszköz, amellyel a saját AI-fiókoddal fordíthatod le a játékaidat, programozási
tudás nélkül. A projekt aktív fejlesztés alatt áll, nyilvános letöltés még
nincs. Részletek, roadmap és devlog magyarul: [atzloc.com/hu](https://atzloc.com/hu/)

## About this repository

This repository contains the source of [atzloc.com](https://atzloc.com): a
static, bilingual site (EN `/`, HU `/hu/`) without a framework or build step.

```sh
python3 -m http.server 8000                    # local preview
python3 tools/check_data.py development.json   # roadmap/devlog data rules
node tools/build_hu.mjs                        # pre-render development.json, regenerate hu/index.html (CI runs --check)
node tests/site_test.mjs .preview              # headless Chrome regression tests
sh tools/build_dist.sh                         # public files -> dist/ (what gets deployed)
```

Pushes to `main` are checked by GitHub Actions and deployed to Cloudflare
only when all checks pass.
