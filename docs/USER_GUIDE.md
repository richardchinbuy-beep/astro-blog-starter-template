# User Guide

Everything you need to read, search, listen to and play with
[richardchin.co.uk](https://richardchin.co.uk).

---

## What this site is

Long-form essays in five categories — **history**, **science**,
**simulations**, **current affairs**, **tech** — plus interactive simulations
that run entirely in your browser. There is no account, no newsletter wall,
no tracking: every page is pre-built HTML and every interactive element runs
locally on your machine.

---

## Reading and browsing

**Home page** — the flow-field hero is a live simulation (yes, you can turn
the speed up). Below it: the latest entries and a directory of categories.

**Blog index** (`Blog` in the header) lists every entry with quick-filter
buttons and a `TAGS://` strip linking every tag.

**Inside a post** you'll find:

- A breadcrumb at the top (`blog_index // simulations`) — click the category
  name to go back up a level
- A meta bar with the category, publish date and estimated reading time
- `#tags` at the end — each one links to a page of related entries
- `MORE_IN://{category}` — other posts in the same category
- `YOU_MAY_ALSO_LIKE://` — cross-category recommendations (shown when the
  matcher finds real overlap; quiet on a small site, smarter as it grows)

**Categories and tags** each have their own listing pages, e.g.
`/blog/category/simulations/`, `/blog/tag/kepler/`.

---

## Search

- Click the **`⌕`** button (top right) or press **`/`** anywhere
- Type — results appear with highlighted excerpts
- **Facet chips** above the results narrow by category or tag; counts update
  live
- **`Esc`** closes the dialog; click a result to jump straight there
- The search covers posts *and* the simulations — searching "orrery" finds
  the planetary simulator itself

---

## The simulations

Each simulation lives inside its post and can also be opened standalone via
`open_standalone »` for full-screen use. All of them run 100% locally.

### An Elegant Mind — the C. elegans explorer

An interactive guide to the roundworm *C. elegans*, section by section:

- **Tap simulator** — tap the plate, watch response probability decay, run a
  50-tap training protocol, then "skip time" and test memory. Different
  inter-stimulus intervals build different memory strength — spaced training
  wins. The exponentials driving the chart are the real ones.
- **3D anatomy** — drag to rotate, hover to identify; click a part for its
  dossier (which also narrates aloud, see below)
- **Quiz** — ten exam-level questions at the end, with ranks from
  "single cell" to "Nobel-worthy"

### Corpus — human body systems

- Hover organs and vessels for quick cards; click for detail windows
- Drag to pan, scroll to zoom, double-click to recenter
- Scenario presets and sliders drive a live physiology model — heart rate,
  blood pressure, oxygen saturation and immune response react as you push
  them. Watch lymph particles slow down at node clusters.

### Orrery — planetary systems

- Hover any body for a card (type, live orbital speed, radius, temperature)
- Click for the tabbed dossier: physical data, orbital elements, moons, facts
- `◎ Focus` centers and follows a body; the time control lets you watch
  Halley's comet accelerate through perihelion
- The glossary panel lists every object, searchable and sortable

---

## Narration

The C. elegans explorer speaks. What to expect:

- The **`🔊` button** in the app's header toggles narration on/off (your
  preference is remembered)
- Every section heading has a **Listen** button; anatomy dossiers speak when
  opened; the memory-test and quiz announce their results
- Each content card also has a small per-card `🔊`
- **`⏹` stops instantly** — no fade-outs, no server delays

How it works (short version): the voice lines were pre-rendered as ~46 audio
clips that ship with the site. Nothing is synthesized at runtime, and no
audio or text ever leaves your browser. Where text is assembled on the fly
(card summaries), your browser's built-in voice is used if it has one; if
not, that particular button stays silent and everything else keeps working.

---

## Privacy & data

- **No trackers, no analytics, no ads, no cookies**
- The only thing stored on your machine is your narration on/off preference
  (`localStorage`)
- The site makes **no external requests**: fonts, audio, search index and
  simulations are all served from the same domain
- If the browser is offline after first load… it still won't phone home —
  though pages beyond the one you're on aren't pre-cached, so treat it as an
  online site

---

## Accessibility

- Full keyboard operation: `Tab` navigation, visible focus rings, `Esc` to
  close search
- Narration controls have ARIA labels and pressed-state
- Simulations respect **`prefers-reduced-motion`** — the home hero renders a
  static frame instead of animating
- Semantic HTML (`<time>`, headings, landmarks) throughout

---

## FAQ

**Why is everything in a monospace font?**
Deliberate design — the "computational sandbox" identity. If it strains your
eyes, your browser's font-size controls work fine (`Ctrl` + `+`).

**Do you track me?**
No. See [Privacy & data](#privacy--data) above. You can verify from the
network tab: zero third-party requests.

**Why don't I hear narration?**
Three common causes, in order: (1) narration is toggled off — check the `🔊`
button; (2) your browser blocks audio until you've clicked something — click
anywhere then retry; (3) for the per-card summaries, your browser has no
system voice installed (rare on Windows/macOS, some Linux installs need
`speech-dispatcher`). Sections, dossiers and quiz results use shipped audio
clips and don't need a system voice.

**Why does search say "index unavailable"?**
You're on a dev-mode server rather than a built site. The search index is
generated at build time. On the live site this never happens.

**Why does one post have recommendations and another doesn't?**
`YOU_MAY_ALSO_LIKE://` only appears when another post genuinely shares tags
or vocabulary beyond what the same-category section already shows. Silence
means "no honest match yet", not a bug.

**Can I use the content?**
The essays and simulations are copyright Richard Chin; quote with attribution
and link back. Subscribe via [RSS](https://richardchin.co.uk/rss.xml) instead
of scraping — it's easier for both of us.

**Something broke / a fact looks wrong.**
The C. elegans content cites primary literature (Sulston, White et al.,
Rankin, Bargmann — full list at the bottom of the explorer). If something's
off, it's a bug in my understanding, not the literature — open an issue on
[GitHub](https://github.com/richardchinbuy-beep/astro-blog-starter-template).
