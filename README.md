# richardchin.co.uk — the Computational Sandbox

Personal blog of **Richard Chin**: essays and interactive simulations on
history, science, geopolitics and technology.

**Live site:** <https://richardchin.co.uk> (also <https://www.richardchin.co.uk>)
**Stack:** Astro 5 (fully static output) · Svelte 5 islands · Pagefind search ·
self-hosted JetBrains Mono · Cloudflare Pages

## Documentation

| Document | Audience |
|---|---|
| [docs/QUICKSTART.md](docs/QUICKSTART.md) | Everyone — run it on Linux in 5 commands; readers' starter steps |
| [docs/USER_GUIDE.md](docs/USER_GUIDE.md) | Readers — features, simulations, narration, FAQ |
| [docs/TECHNICAL.md](docs/TECHNICAL.md) | Developers & operators — architecture, audit, troubleshooting, how to extend |

## What's inside

- **Essays** in five categories: history, science, simulations, current
  affairs, tech — Markdown/MDX in `src/content/blog/`
- **Three embedded simulations** (plain HTML/CSS/JS, hosted under
  `public/simulations/`): an interactive *C. elegans* explorer with
  pre-rendered voice narration, a human body systems simulator, and a
  Keplerian planetary orrery
- **Search** — Pagefind full-text index built at deploy time, HUD-styled
  overlay (press `/`), filterable by category and tag
- **Discovery** — category and tag pages, "more in category" sibling cards,
  build-time related-post recommendations
- **RSS** (`/rss.xml`), sitemap, robots.txt, JSON-LD article metadata

## Quick commands

```bash
npm install          # dependencies (Node 22 — see .node-version)
npm run dev          # dev server at localhost:4321 (no search overlay — dev only)
npm run build        # astro build + pagefind index → dist/
npm run preview      # serve dist/ locally (search works here)
```

Deploying is push-based: `git push origin main` triggers the Cloudflare Pages
build (same `npm run build`, output `dist/`). See
[docs/TECHNICAL.md § Deployment](docs/TECHNICAL.md#deployment) for details.

## Credit

Original template: [Astro's blog starter](https://github.com/withastro/astro) /
Cloudflare Workers variant, based on [Bear Blog](https://github.com/HermanMartinus/bearblog/).
The three simulations are original works; see each app's in-page notes.
