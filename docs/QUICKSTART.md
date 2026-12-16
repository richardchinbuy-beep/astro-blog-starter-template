# Quick Start Guide

Two paths: **I just want to read the site** (30 seconds), or **I want to run /
work on it on Linux** (about 5 minutes).

---

## For readers

1. Open <https://richardchin.co.uk>
2. Press **`/`** (or the `⌕` button, top right) to search everything — filter
   results by category or tag with the chips
3. Browse by category from the **Blog** page, or by tag from the `TAGS://`
   strip
4. Subscribe via **RSS**: <https://richardchin.co.uk/rss.xml>
5. In simulation posts, the app runs right on the page; use
   `open_standalone »` for full screen

That's it. No account, no cookies, no tracking. Full details:
[USER_GUIDE.md](USER_GUIDE.md).

---

## For developers / operators (Linux)

### Prerequisites

| Tool | Version | Check |
|---|---|---|
| Node.js | 22 (`.node-version` pins it) | `node --version` |
| npm | 10+ (ships with Node) | `npm --version` |
| git | any recent | `git --version` |

Install Node 22 with your manager of choice, e.g.:

```bash
# nvm
nvm install 22 && nvm use 22
# or apt (Ubuntu, nodesource) / your distro's equivalent
```

### Run locally

```bash
git clone https://github.com/richardchinbuy-beep/astro-blog-starter-template.git
cd astro-blog-starter-template
npm install

npm run dev       # dev server → http://localhost:4321
```

> **Note:** in `dev` mode the search overlay reports "index unavailable" —
> Pagefind's index only exists after a full build. Use `preview` to test
> search, tags and everything else end-to-end.

### Build and verify

```bash
npm run build     # = astro build && pagefind --site dist  →  ./dist/
npm run preview   # serves dist/ → http://localhost:4321 (search works here)
```

Sanity checks after a build:

- `dist/` contains `index.html`, `blog/`, `blog/tag/`, `blog/category/`,
  `simulations/`, `pagefind/`, `rss.xml`, `sitemap-index.xml`
- No `_worker.js` in `dist/` — the site is fully static
- `npx tsc` passes (type check)

### Deploy

Deploys are **push-based** — Cloudflare Pages watches `main`:

```bash
git push origin main
```

Cloudflare runs `npm run build` (Node 22 via `.node-version`) and serves
`dist/`. First-time setup lives in the Cloudflare dashboard (Workers & Pages
→ project `astro-blog-starter-template` → build config + custom domains);
see [TECHNICAL.md § Deployment](TECHNICAL.md#deployment).

Manual fallback (rarely needed):

```bash
npx wrangler pages deploy dist --project-name astro-blog-starter-template
```

### Optional: regenerate C. elegans narration clips

Only needed if you change narration text in
`public/simulations/c-elegans/content.js` or the spoken templates. Requires:

- the local `voxd` TTS daemon running on `127.0.0.1:8690` (Kokoro ONNX engine)
- `ffmpeg` on PATH

```bash
python3 tools/generate-narration.py            # sim verdicts + quiz clips
node tools/generate-narration-sections.js      # section + anatomy-dossier clips
npm run build                                  # index picks up new files
```

Without the daemon, the site still works — narration just fails silently
(see [USER_GUIDE.md § Narration](USER_GUIDE.md#narration)).
