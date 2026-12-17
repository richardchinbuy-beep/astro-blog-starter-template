// Syncs the monkey explainer build into the blog:
//   node tools/sync-monkeys.mjs <path-to-monkey-explainer>/site
// Copies js/ and css/ into public/monkeys/, then writes a redirect stub as
// public/monkeys/index.html (the canonical page is the blog entry, which loads
// these assets), and finally regenerates the scoped stylesheet for the entry.
import { cp, readFile, writeFile, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const src = path.resolve(process.argv[2] || '');
if (!src) throw new Error('usage: node tools/sync-monkeys.mjs <path-to-monkey-explainer>/site');
const here = path.dirname(fileURLToPath(import.meta.url));
const dest = path.join(here, '..', 'public', 'monkeys');

for (const dir of ['js', 'css']) {
	await rm(path.join(dest, dir), { recursive: true, force: true });
	await cp(path.join(src, dir), path.join(dest, dir), { recursive: true });
}

// The standalone page is gone: /monkeys/ redirects to the blog entry, which hosts the app.
const entry = '/blog/why-humans-are-drawn-to-monkeys/';
const stub = `<!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Why Humans Are Drawn to Monkeys</title>
<meta name="description" content="An interactive explainer on the evolutionary psychology, neurobiology and conservation consequences of human attraction to monkeys.">
<link rel="canonical" href="https://richardchin.co.uk${entry}">
<meta http-equiv="refresh" content="0; url=${entry}">
<script>location.replace(${JSON.stringify(entry)});</script>
<style>body{font-family:system-ui,sans-serif;background:#f7f3ea;color:#1d2b25;display:grid;place-items:center;min-height:90vh;margin:0}a{color:#1d4a3a}</style>
</head>
<body>
<p>This explainer has moved. <a href="${entry}">Read it here</a>.</p>
</body>
</html>
`;
await writeFile(path.join(dest, 'index.html'), stub);

await import('./scope-monkeys-css.mjs');
console.log(`synced explainer assets from ${src} into ${dest} (index.html is the redirect stub)`);
