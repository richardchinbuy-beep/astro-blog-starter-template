/* Layer C: core helpers. Reads the data bundle, renders citations/glossary markers, formats values. */
window.MX = window.MX || {};
(function (MX) {
  'use strict';
  const BUNDLE = window.__DATA__;
  if (!BUNDLE) throw new Error('Data bundle missing — run "npm run build" first.');
  MX.data = BUNDLE.data;
  MX.built = BUNDLE.built;
  const D = MX.data;

  // ---------- DOM ----------
  MX.$ = (sel, root) => (root || document).querySelector(sel);
  MX.$$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  MX.el = (html) => { const t = document.createElement('template'); t.innerHTML = String(html).trim(); return t.content.firstElementChild; };
  MX.esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // ---------- Math ----------
  MX.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  MX.lerp = (a, b, t) => a + (b - a) * t;
  MX.easeOut = (t) => 1 - Math.pow(1 - t, 3);
  MX.reducedMotion = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  MX.pointer = (svg, evt) => {
    const pt = svg.createSVGPoint(); pt.x = evt.clientX; pt.y = evt.clientY;
    const ctm = svg.getScreenCTM(); if (!ctm) return { x: 0, y: 0 };
    const p = pt.matrixTransform(ctm.inverse()); return { x: p.x, y: p.y };
  };
  // Smooth path through points (Catmull-Rom → cubic Bézier)
  MX.smoothPath = (pts, tension) => {
    const k = tension == null ? 0.5 : tension;
    if (!pts.length) return '';
    if (pts.length === 1) return `M${pts[0][0]} ${pts[0][1]}`;
    let d = `M${pts[0][0]} ${pts[0][1]}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      const c1x = p1[0] + (p2[0] - p0[0]) * k / 3, c1y = p1[1] + (p2[1] - p0[1]) * k / 3;
      const c2x = p2[0] - (p3[0] - p1[0]) * k / 3, c2y = p2[1] - (p3[1] - p1[1]) * k / 3;
      d += `C${c1x.toFixed(2)} ${c1y.toFixed(2)} ${c2x.toFixed(2)} ${c2y.toFixed(2)} ${p2[0]} ${p2[1]}`;
    }
    return d;
  };

  // ---------- Citations & glossary ----------
  const all = D.citations.core.concat(D.citations.supplementary);
  MX.cites = new Map(all.map((e) => [e.key, e]));
  MX.citeList = all.slice().sort((a, b) => a.n - b.n);
  MX.renderCites = (str) => String(str).replace(/\{\{cite:([a-z0-9-]+)\}\}/g, (_, k) => {
    const e = MX.cites.get(k);
    if (!e) return '<sup class="cite cite--missing">[?]</sup>';
    return `<sup class="cite"><a href="#ref-${k}" data-cite="${k}" aria-label="Reference ${e.n}: ${MX.esc(e.title)}">[${e.n}]</a></sup>`;
  });
  MX.renderGloss = (str) => String(str).replace(/\[\[([^\]|]+)\|([a-z0-9-]+)\]\]/g, (_, term, key) => {
    const def = D.copy.glossary[key];
    return def ? `<dfn class="gloss" tabindex="0" data-def="${MX.esc(def)}">${term}</dfn>` : term;
  });
  MX.md = (str) => MX.renderGloss(MX.renderCites(str));
  MX.paras = (arr) => arr.map((p) => `<p>${MX.md(p)}</p>`).join('');
  MX.citeLinks = (keys) => keys.map((k) => MX.renderCites(`{{cite:${k}}}`)).join('');

  // ---------- Conservation badges ----------
  MX.IUCN = { EX: 'Extinct', EW: 'Extinct in the Wild', CR: 'Critically Endangered', EN: 'Endangered', VU: 'Vulnerable', NT: 'Near Threatened', LC: 'Least Concern', DD: 'Data Deficient' };
  MX.iucnBadge = (code, extra) => `<span class="badge badge--${String(code).toLowerCase()}" title="${MX.IUCN[code] || code}">${code}${extra ? ' · ' + MX.esc(extra) : ''}</span>`;
  MX.citesBadge = (c) => c && c.appendix
    ? `<span class="badge badge--cites" title="Convention on International Trade in Endangered Species">CITES App. ${c.appendix}</span>`
    : `<span class="badge badge--none" title="${MX.esc((c && c.note) || '')}">CITES not stated</span>`;

  // ---------- Formatting ----------
  const num = (v, digits) => Number(v).toLocaleString('en-GB', { minimumFractionDigits: digits || 0, maximumFractionDigits: digits || 0 });
  MX.num = num;
  MX.fmtRange = (min, max, opts) => {
    opts = opts || {};
    const digits = opts.digits != null ? opts.digits : (Array.isArray(min) ? 0 : 0);
    const d = (v) => num(v, (opts.decimals != null ? opts.decimals : (v % 1 ? 1 : 0)));
    let core;
    if (min == null && max == null) return opts.unknown || 'unknown';
    if (min == null) core = `${opts.upTo || 'up to'} ${d(max)}`;
    else if (max == null) core = `${d(min)}+`;
    else if (min === max) core = `${opts.approx ? '~' : ''}${d(min)}`;
    else core = `${d(min)}–${d(max)}${opts.plus ? '+' : ''}`;
    return core;
  };
  MX.fmtMass = (kg) => {
    if (kg == null) return 'unknown';
    const r = MX.fmtRange(kg[0], kg[1], { approx: true });
    if (kg[1] < 1) return MX.fmtRange(Math.round(kg[0] * 1000), Math.round(kg[1] * 1000)) + ' g';
    return r + ' kg';
  };

  // ---------- Media & illustrations ----------
  MX.asset = (key) => D.media.assets[key];
  MX.art = MX.art || {};
  MX.illustrate = (key, variant, extra) => {
    const a = D.asset ? D.asset(key) : D.media.assets[key];
    if (!a) return '';
    const gen = MX.art[a.generator];
    if (!gen) return '';
    const v = variant && a.variants && a.variants[variant] ? a.variants[variant] : null;
    const params = v ? Object.assign({}, a.params, v.params) : a.params;
    const uid = key.replace(/\//g, '-') + (v ? '-' + variant : '');
    return gen(params, Object.assign({ alt: v ? v.alt : a.alt, uid }, extra || {}));
  };

  // ---------- SVG helpers ----------
  MX.svg = (w, h, inner, opts) => {
    opts = opts || {};
    return `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="${opts.par || 'xMidYMid meet'}" ${opts.label ? `role="img" aria-label="${MX.esc(opts.label)}"` : 'aria-hidden="true" focusable="false"'}>${inner}</svg>`;
  };

  // ---------- Events ----------
  MX.on = (el, ev, fn, opts) => { el.addEventListener(ev, fn, opts); return () => el.removeEventListener(ev, fn, opts); };
  MX.rangeFill = (input) => { const min = +input.min || 0, max = +input.max || 100, v = +input.value; input.style.setProperty('--p', ((v - min) / (max - min) * 100) + '%'); };

  MX.ui = D.copy.ui;
})(window.MX);
