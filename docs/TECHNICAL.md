# Technical Documentation

Architecture, design rationale, audit notes, troubleshooting and extension
guide for **richardchin.co.uk** — a fully static Astro 5 blog with embedded
browser simulations, Pagefind search and build-time recommendations.

Audience: developers and technical staff maintaining or auditing the site.
For end-user behavior see [USER_GUIDE.md](USER_GUIDE.md); for setup see
[QUICKSTART.md](QUICKSTART.md).

---

## 1. Architecture overview

```
src/                          Astro source (prerendered at build)
  ├─ pages/                   routes → static HTML in dist/
  │   ├─ index.astro          home: HeroSim island, latest posts, category dir
  │   ├─ blog/index.astro     post grid + CategoryFilter island + tag strip
  │   ├─ blog/[...slug].astro post pages (also computes siblings + related)
  │   ├─ blog/category/[category].astro   5 static category pages
  │   ├─ blog/tag/[tag].astro 24 static tag pages (one per unique tag)
  │   ├─ about.astro          /about (uses BlogPost layout, no category)
  │   └─ rss.xml.js           RSS feed (sorted by pubDate)
  ├─ layouts/BlogPost.astro   post shell: meta bar, JSON-LD, breadcrumbs,
  │                           MORE_IN:// and YOU_MAY_ALSO_LIKE:// sections
  ├─ components/              Header (+search overlay), Footer, PostCard,
  │   │                       CategoryChip, EmbedFrame, BaseHead, FormattedDate
  │   └─ sim/                 Svelte islands: HeroSim.svelte, CategoryFilter.svelte
  ├─ content/blog/*.md|mdx    8 posts (content collections, zod schema)
  ├─ lib/related.ts           build-time related-post scorer
  ├─ data/categories.ts       category slugs, labels, colors, descriptions
  ├─ styles/global.css        design tokens + base styles (single file)
  └─ consts.ts                site title/description/URL

public/                       copied verbatim into dist/
  ├─ simulations/             the three standalone sim apps (see §5)
  ├─ fonts/                   JetBrains Mono woff2 (regular/italic/bold)
  ├─ robots.txt, favicon.svg, blog-placeholder-*.jpg

tools/                        narration clip generators (see §6)
dist/                         build output — the deployable artifact
```

**Pipeline:** `npm run build` = `astro build && pagefind --site dist`.
Astro prerenders every route to static HTML (no adapter, no server), then
Pagefind indexes the HTML into `dist/pagefind/`. Deploy = upload `dist/`.

**Runtime components (client-side):**

| Component | Tech | Ships as |
|---|---|---|
| Hero flow-field sim | Svelte 5 island (`client:load`) | 2.3 KB gzip |
| Blog grid filter | Svelte 5 island (`client:visible`) | 4.4 KB gzip |
| Search overlay | vanilla `<script>` in Header.astro | bundled with page JS |
| Pagefind client | Pagefind 1.6 | loaded on first search |
| Simulations | plain HTML/CSS/JS in iframes | self-contained |

**Hosting:** Cloudflare Pages, Git integration on `main` of
`richardchinbuy-beep/astro-blog-starter-template`. Build command
`npm run build`, output `dist/`, Node 22 (`.node-version`).
Domains: `richardchin.co.uk` (proxied apex CNAME → pages.dev) and
`www.richardchin.co.uk` (CNAME). Project name:
`astro-blog-starter-template` (real subdomain
`astro-blog-starter-template-3gd.pages.dev`).

---

## 2. Design decisions & rationale

| Decision | Rationale |
|---|---|
| **Fully static output** (`output: "static"`, adapter removed) | The starter shipped an SSR Workers adapter and `dist/_worker.js`. Nothing here needs a server: no DB, no auth, no per-request logic. Static = cheaper, faster, smaller attack surface, trivially cacheable. `wrangler.json` is assets-only so it also deploys cleanly to Workers static-assets hosting if desired. |
| **Svelte 5 only for interactive islands** | The user brief: interactivity via components, everything else static. Only two islands exist (hero sim, grid filter). Search is deliberately *not* an island — it's header chrome needed on every page, and vanilla JS in a `<dialog>` is smaller than a hydrated framework tree. |
| **Simulations as iframes, not rewrites** | The three apps are dependency-free single/multi-file HTML apps with their own state and styling. Porting them into Astro components would be a high-risk rewrite for zero user benefit. Iframes give style isolation, true standalone operation (`open_standalone »`), and let the apps keep their own theming. `EmbedFrame.astro` wraps the iframe with a HUD bar + lazy loading. |
| **Vanilla CSS + custom properties** (no Tailwind) | The mood-board aesthetic (obsidian palette, grid lines, glow, mono type) is token-driven and small; one `global.css` with `:root` variables keeps it audit-friendly and adds zero build steps. |
| **Self-hosted JetBrains Mono (woff2)** | No Google Fonts runtime dependency, no third-party request, preloaded in `BaseHead.astro`. |
| **Pagefind for search** | Designed for static sites: post-build indexer over `dist/` HTML, chunked index fetched on demand (~10 KB visitor cost), built-in result excerpts with `<mark>`, supports filters. Algolia-style SaaS was rejected (external dependency, data egress). Custom HUD UI sits on Pagefind's JS API instead of the default widget to keep the visual language. |
| **Pre-rendered TTS clips** | The C. elegans explorer originally narrated via a *local* TTS daemon (`voxd`, Kokoro ONNX) over `http://127.0.0.1:8690` — unusable in production and a CORS hazard. All narration is now synthesized at authoring time into 46 MP3s shipped in the app folder. Client-side `speechSynthesis` remains only as a fallback for runtime-assembled text (card summaries). Rationale for dropping the "strength remaining: N %" clause from spoken verdicts: the value varies continuously, so it would need hundreds of clips; the exact number is displayed on screen anyway. |
| **Build-time recommendations** | "If you like this post…" computed deterministically at build (§8): no runtime scoring, no tracking, fully auditable. Chosen over collaborative filtering because there's no behavioral data to train on and none should be collected. |
| **Astro content collections + zod** | Frontmatter is schema-validated at build (`category` is an enum, dates coerced) — a typo fails the build instead of shipping a broken page. |

---

## 3. Content pipeline (authoring)

### Adding a post

Create `src/content/blog/<slug>.md` (or `.mdx` for components):

```markdown
---
title: "Post Title"
description: "One-line summary used in cards, RSS, OG tags."
pubDate: "Dec 16 2026"
heroImage: "/blog-placeholder-1.jpg"   # optional
standalone: "/simulations/body-sim/"   # optional: interactive piece this post announces;
                                       # listing cards link straight here, label becomes `open »`
appEntry: true                         # optional: the entry hosts the app itself full-page
                                       # (src/layouts/AppEntry.astro + /monkeys assets); body = about section
category: history                      # required enum, see below
tags: ["ethics", "wwi"]                # lowercase, hyphens ok
draft: false                           # optional
---

Body in Markdown. Headings get `»` prefixes, quotes get accent borders.
```

- `category` ∈ `history | science | simulations | current-affairs | tech`
  (enum defined in `src/content.config.ts`)
- The slug is the filename: `<slug>.md` → `/blog/<slug>/` — **filenames are
  permanent**; renaming breaks existing URLs
- `.mdx` posts can import Astro components (e.g. `EmbedFrame`); the import
  goes **after** the frontmatter closing `---`
- Category page, tag pages, sitemap, RSS and related-post scoring update on
  the next build automatically

### Schema (src/content.config.ts)

```ts
title: string; description: string;
pubDate: z.coerce.date(); updatedDate: z.coerce.date().optional();
heroImage: string.optional(); standalone: string.optional();
category: z.enum(["history","science","simulations","current-affairs","tech"]);
tags: z.array(z.string()).default([]);
draft: z.boolean().default(false);
```

### Adding a category

1. Add the slug to the `CATEGORIES` tuple in `src/content.config.ts`
2. Add a metadata entry (label, colorVar, glyph, description) to
   `src/data/categories.ts`
3. Add `--cat-<slug>: <color>;` to `:root` in `src/styles/global.css`
4. Build — `/blog/category/<slug>/` is generated automatically

---

## 4. Simulation apps

Three self-contained apps under `public/simulations/`. Contract for each:
**no build step, no external requests, everything same-origin**, entry point
`index.html`. They are indexed by Pagefind as standalone pages.

| App | Path | Notes |
|---|---|---|
| C. elegans explorer | `public/simulations/c-elegans/` | `index.html` + `content.js` (all data, self-validating) + `anatomy-explorer.js` (canvas UI) + `voice.js` (narration, §6) + `audio/*.mp3` |
| Corpus (body systems) | `public/simulations/body-sim/` | `js/` engine split: core/data/engine/render/ui/main + per-organ `systems/*.js` (2 implemented, 9 stubs), `js/sound.js` = Web Audio |
| Orrery (planetary) | `public/simulations/planetary-sim/` | `js/` core/data/engine/render/ui/main; Keplerian propagation |

Posts embed them via `<EmbedFrame src="/simulations/<name>/" title="…" />`
(defined in `src/components/EmbedFrame.astro`; props: `src`, `title`,
`height` px, `label`). The iframe is same-origin and lazy-loaded.

---

## 5. Narration pipeline (C. elegans)

**Data flow:** `content.js` (`WORM_CONTENT.voice.sections` + `anatomy.parts`)
→ generator scripts → `audio/*.mp3` → `voice.js` manifest lookup.

- `tools/generate-narration.py` — the 23 dynamic-set clips:
  `mem-{good|mid|bad}-{1|30|360|1440}` (12) and `quiz-{0..10}` (11, rank
  text baked in per score)
- `tools/generate-narration-sections.js` — `sec-{11 section ids}` (11) and
  `part-{12 anatomy part ids}` (12), assembling dossier text **exactly** as
  `voice.js`'s `speakPart()` does (`name + tagline + overview + facts + genes`,
  tag-stripped)
- Both POST to the local `voxd` daemon (`127.0.0.1:8690/synthesize`,
  preset `narrator`, returns WAV) and convert to MP3 (64 kbps) with ffmpeg
- **Total: 46 clips ≈ 6.1 MB**, committed in `public/simulations/c-elegans/audio/`

**voice.js (rewritten for static):** builds a `MANIFEST` of key → file from
`WORM_CONTENT` at runtime; `speak(text, {key})` plays the matching clip via a
single reused `Audio` element (instant stop = `pause()`); rules preserved
from the original integration brief: explicit reads replace, automatic events
skip while speaking and skip exact repeats within 30 s, preference persisted
in `localStorage` (`voxVoiceEnabled`), all failures silent. Text without a
manifest key (per-card DOM summaries) falls back to browser
`speechSynthesis`; if unavailable, silent.

**Regeneration:** run both tools scripts, then `npm run build`. The
`window.Voice._manifest` diagnostic hook should report 46 entries. If you add
a section/part to `content.js`, its clip is missing until regenerated — the
app degrades to silence (or system voice) for that item, never an error.

---

## 6. Search (Pagefind)

- Build step: `pagefind --site dist` indexes all HTML (43 pages, incl. the
  three sim apps). Excerpts are Pagefind-generated and sanitized (only
  `<mark>` survives) — the overlay sets them via `innerHTML`, everything else
  uses `textContent`, so search input is never injected raw.
- **Facets** come from `data-pagefind-filter` attributes: the category
  wrapper span in the post layout (`data-pagefind-filter="category"
  data-pagefind-meta="category"`) and each tag anchor
  (`data-pagefind-filter="tag"`). Counts are read via `pagefind.filters()`;
  the search response itself has no filter field (v1.6 API — do not "fix"
  this back to `search().filters`).
- The overlay imports `/pagefind/pagefind.js` with a runtime-constructed
  specifier (`['/','pagefind','/pagefind.js'].join('')` + `@vite-ignore`) —
  a literal import path gets statically resolved by Rollup and fails the
  build. Don't simplify it back to a literal.
- In `astro dev` the index doesn't exist → overlay shows "index unavailable";
  test search with `npm run build && npm run preview`.

---

## 7. Recommendations (src/lib/related.ts)

Pure function, runs at build inside `blog/[...slug].astro#getStaticPaths`:

```
score(a,b) = 2.0 × |shared tags| + 0.25 × min(|shared content tokens|, 6)
```

- Content tokens: lowercased title+description+body, stopwords stripped,
  markdown links collapsed to link text (see `tokenize`)
- Each post: top 3 scoring posts with `score ≥ 1.0`, excluding itself and
  its `MORE_IN` siblings (same category, newest 3) — so the section is
  strictly cross-category discovery
- Rendered by `BlogPost.astro` only when ≥ 2 matches exist
- To tune: weights live in `scorePosts`; sanity-test against real content
  with a scratch script before changing (scores had a flat-cap bug once —
  see git history)

---

## 8. Deployment

1. `git push origin main`
2. Cloudflare Pages builds: installs deps, runs `npm run build` (Node 22 via
   `.node-version`), publishes `dist/`
3. Domains `richardchin.co.uk` + `www.richardchin.co.uk` serve the new build

Infrastructure facts:

- Project: `astro-blog-starter-template` (Pages; real subdomain
  `astro-blog-starter-template-3gd.pages.dev`)
- DNS (Cloudflare zone `richardchin.co.uk`, zone id
  `995916508c1ad206f55d07cfa7df95ca`): apex = proxied CNAME
  `richardchin.co.uk → astro-blog-starter-template-3gd.pages.dev`
  (flattened), www = CNAME to the same target. MX/TXT records are Cloudflare
  Email Routing — do not delete.
- Pages custom-domain status may lag ("pending") after DNS changes while
  serving correctly; re-check after a few minutes.

---

## 9. Audit notes

### Privacy

- No analytics, trackers, ads or cookies. Only client-side storage:
  `localStorage` key `voxVoiceEnabled` (narration preference)
- **Zero third-party network requests at runtime.** Fonts, audio, search
  index and sim assets are all same-origin. Verifiable in the browser
  network tab.

### Supply chain

- Runtime dependencies: `astro`, `@astrojs/mdx`, `@astrojs/rss`,
  `@astrojs/sitemap`, `@astrojs/svelte`, `svelte`, `typescript`; dev:
  `pagefind` (includes a platform binary — note npm's install-scripts
  approval warning on strict setups), `wrangler` only if deploying manually
- All shipped JS is bundled from these packages at build; nothing loads from
  CDNs at runtime
- Lockfile (`package-lock.json`) is committed; updates should be deliberate
  (see §12)

### Security posture

- Pure static hosting: no server code, no database, no secrets, no admin
  endpoints. The entire attack surface is "serve files".
- Repo secrets: none (`.env*` and `.wrangler/` are gitignored; `wrangler.json`
  contains only public config)
- XSS surface is small and reviewed: search excerpts are Pagefind-sanitized;
  titles/urls render via `textContent`; MDX content is author-controlled
  (single trusted author)
- Simulations run in same-origin iframes; they are first-party code with no
  network access. A `sandbox` attribute is unnecessary today; add one only
  if third-party sims are ever embedded
- HTTP: enforced by Cloudflare edge (HTTPS-only, HTTP→HTTPS upgrade at the
  zone), valid certificates on both hostnames
- **No CSP header is configured.** Adding one via a `_headers` file in
  `public/` is a reasonable hardening step; test carefully — the search
  overlay uses dynamic `import()`, and inline `<script>`s from Astro require
  `script-src` allowances

### Known limitations (by design, not bugs)

- Search overlay unavailable in `astro dev` (no index)
- Narration for per-card summaries requires a browser/system voice
- `YOU_MAY_ALSO_LIKE://` is quiet on sparse tag graphs
- Apex Pages-domain status can read "pending" while serving correctly
- Full-page screenshots of the home page ghost on the animating canvas — a
  capture artifact, not a layout bug

---

## 10. Troubleshooting runbook

| Symptom | Likely cause | Fix |
|---|---|---|
| Search overlay shows "index unavailable" | `dist/pagefind/` missing — site served without the Pagefind step, or `astro dev` | Run full `npm run build`, then `npm run preview` |
| Build fails at `pagefind --site dist` | Pagefind binary download blocked, or dist missing | `npm i -D pagefind` fresh; ensure `astro build` succeeded first |
| Narration silent on c-elegans | 1) toggle off (`localStorage voxVoiceEnabled=0`); 2) autoplay policy before first interaction; 3) clip 404 (manifest key mismatch after content edit); 4) card summaries need a system voice | Toggle `🔊`; click page first; check Network tab for `audio/*.mp3` 404 and regenerate clips (§5); install speech-dispatcher or accept silence |
| `Voice` manifest size ≠ 46 | `content.js` sections/parts changed without regenerating clips | Re-run both `tools/generate-narration*` scripts |
| Cloudflare build fails | Node mismatch, peer-dep conflict, OOM | Check build log; `.node-version` pins 22; verify `npm ci && npm run build` locally reproduces |
| New post 404s or build errors | Frontmatter invalid (category typo, bad YAML) or duplicate slug | Build output names the file; schema is in `src/content.config.ts` |
| `richardchin.co.uk` NXDOMAIN / unreachable | Apex DNS record deleted (CNAME `@ → astro-blog-starter-template-3gd.pages.dev`, proxied) | Re-add record in Cloudflare dashboard → DNS; confirm Pages project still lists the custom domain |
| `www.` unreachable | www CNAME deleted | Re-add `CNAME www → astro-blog-starter-template-3gd.pages.dev` |
| Pages domain status "pending" but site serves | Validator lag | Wait; verify actual serving with curl before debugging |
| Stale content after deploy | Edge/browser cache | Hard refresh; Cloudflare dashboard → purge cache if persistent |
| Rollup error resolving `/pagefind/pagefind.js` | Someone replaced the runtime-constructed `PF_URL` with a literal import | Restore `['/','pagefind','/pagefind.js'].join('')` + `@vite-ignore` (§6) |
| Search facets empty | `search.filters` used instead of `pagefind.filters()` | Run() must call `pf.filters()` for counts (v1.6 API) |
| Full-page home screenshot is ghosted | Animating canvas breaks capture stitching | Pause the sim or screenshot viewport-by-viewport |

---

## 11. Implementing updates

### Common changes

| Task | Steps |
|---|---|
| New post | §3 → `npm run build` → check route in `dist/blog/` → commit → push |
| New category | §3 four-step list; category page + filter island pick it up from `categories.ts` |
| New simulation | Copy app into `public/simulations/<name>/` (must be build-free, dependency-free, same-origin-only) → write `<name>.mdx` post with `<EmbedFrame>` (import after frontmatter fence) → build → the app is searchable automatically |
| Monkey explainer update | `node tools/sync-monkeys.mjs <explainer>/site` (copies js/css into `public/monkeys/`, writes the `/monkeys/` redirect stub, regenerates the scoped stylesheet) → `npm run build` → commit → push. The entry page (`appEntry: true` in its frontmatter, rendered by `src/layouts/AppEntry.astro`) hosts the app itself; the scoper (`tools/scope-monkeys-css.mjs`, runs via the prebuild hook) rewrites its css under `.mx-root` so the blog's global styles cannot clash |
| Edit narration text | Change `WORM_CONTENT` in `content.js` → regenerate clips (§5) → build |
| Dependency updates | `npm outdated`; bump one at a time; `npm run build && npx tsc`; browser-check search + one sim + one post; major Astro bumps: follow the Astro upgrade guide |
| Add a page | New file in `src/pages/` — it's static-routed automatically and enters the sitemap |

### Verification checklist before pushing

1. `npm run build` — succeeds; `npx tsc` — silent
2. `npm run preview` — home sim animates; `/` search returns results with
   facet chips; one tag page; one category page; one post (breadcrumb +
   MORE_IN + YOU_MAY_ALSO_LIKE); one sim iframe boots
3. `find dist -name "_worker.js"` → empty (still fully static)
4. `dist/blog/tag/` contains a folder for every new tag
5. Push → Cloudflare build green → curl the live URL for the changed route

### Escalation / who owns what

- Site code: this repo (`main` is production)
- Cloudflare account: richardchinbuy@googlemail.com (Pages project + zone
  `richardchin.co.uk`)
- Narration voice: local `voxd` daemon, Kokoro ONNX — authoring-machine-only
  dependency; production only needs the committed MP3s
