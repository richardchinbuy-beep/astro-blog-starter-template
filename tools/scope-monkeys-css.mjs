// Rewrites the monkey explainer's stylesheets so they apply inside a wrapper (.mx-root)
// on the blog entry page, where the blog's own global styles are also in play:
//   :root / html / body rules  ->  .mx-root
//   every other selector       ->  .mx-root <selector>
// @keyframes blocks are left alone. Output: public/monkeys/css/inline.css
// Run automatically by the prebuild hook (`npm run build`).
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const DIR = path.resolve('public/monkeys/css');
const OUT = path.join(DIR, 'inline.css');

// These components are created at document.body level (app.js prepends the header, drawer.js
// appends the dialog), outside the .mx-root wrapper — their rules must stay unscoped.
const BODY_LEVEL = /^(\.header|\.progress|\.brand|\.drawer|\.ref|body\.has-modal)\b/;

const scopeSelectorList = (sel) =>
	sel
		.split(',')
		.map((s) => s.trim())
		.filter(Boolean)
		.map((s) => {
			if (BODY_LEVEL.test(s)) return s;
			if (/^(:root|html|body)$/i.test(s)) return '.mx-root';
			if (/^(:root|html|body)\s/i.test(s)) return s.replace(/^(:root|html|body)/i, '.mx-root');
			if (/^(@font-face|\.mx-root)/i.test(s)) return s;
			return '.mx-root ' + s;
		})
		.join(', ');

function scopeCss(css) {
	const out = [];
	let depth = 0; // brace depth
	let inKeyframes = false;
	let keyframesDepth = 0;
	for (const raw of css.split('\n')) {
		const t = raw.trim();
		if (inKeyframes) {
			out.push(raw);
			keyframesDepth += (raw.match(/{/g) || []).length - (raw.match(/}/g) || []).length;
			if (keyframesDepth <= 0) inKeyframes = false;
			continue;
		}
		if (depth === 0 && /^@keyframes/i.test(t)) {
			inKeyframes = true;
			keyframesDepth = (raw.match(/{/g) || []).length - (raw.match(/}/g) || []).length;
			out.push(raw);
			continue;
		}
		const open = t.indexOf('{');
		const isSelectorLine =
			open !== -1 &&
			!t.startsWith('@') && // @media/@supports headers pass through; their inner rules are scoped below
			!t.startsWith('/*');
		if (isSelectorLine) {
			const selector = t.slice(0, open).trim();
			const rest = t.slice(open);
			const indent = raw.slice(0, raw.length - raw.trimStart().length);
			out.push(indent + scopeSelectorList(selector) + ' ' + rest);
		} else {
			out.push(raw);
		}
		depth += (raw.match(/{/g) || []).length - (raw.match(/}/g) || []).length;
		if (depth < 0) depth = 0;
	}
	return out.join('\n');
}

const tokens = await readFile(path.join(DIR, 'tokens.css'), 'utf8');
const main = await readFile(path.join(DIR, 'main.css'), 'utf8');
const epilogue = `
/* inline epilogue (added by tools/scope-monkeys-css.mjs) */
.mx-root { min-height: 100vh; }
`;
await writeFile(OUT, scopeCss(tokens) + '\n\n' + scopeCss(main) + '\n' + epilogue);
const bad = (await readFile(OUT, 'utf8')).match(/^:root|^\s*^body \{/m);
console.log(`scoped css written: ${OUT} (${(await readFile(OUT, 'utf8')).split('\n').length} lines)${bad ? ' WARNING: unscoped root selector remains' : ''}`);
