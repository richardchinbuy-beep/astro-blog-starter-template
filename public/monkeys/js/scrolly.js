/* Layer C: scrollytelling engine. Watches text steps and tells the sticky visual which state to show. */
window.MX = window.MX || {};
(function (MX) {
  'use strict';
  const CHEV = (dir) => `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${dir < 0 ? '<path d="M10 3L5 8l5 5"/>' : '<path d="M6 3l5 5-5 5"/>'}</svg>`;

  MX.stepNav = (n) => `<div class="vnav" aria-label="Visual steps">
    <button class="vnav__btn" type="button" data-dir="-1" aria-label="${MX.ui.prevStep}">${CHEV(-1)}</button>
    <span class="vnav__label">Step 1 of ${n}</span>
    <button class="vnav__btn" type="button" data-dir="1" aria-label="${MX.ui.nextStep}">${CHEV(1)}</button>
  </div>`;

  // Visual panel shell: title bar, body and footer with step navigation.
  MX.shell = (o) => `<div class="visual${o.className ? ' ' + o.className : ''}" data-visual="${o.name || ''}">
    <div class="visual__header"><div><h3 class="visual__title">${o.title}</h3>${o.sub ? `<p class="visual__sub">${o.sub}</p>` : ''}</div>${o.tools || ''}</div>
    <div class="visual__body">${o.body}</div>
    <div class="visual__foot">${o.footLeft || '<span></span>'}${o.steps ? MX.stepNav(o.steps) : ''}</div>
  </div>`;

  MX.initScrolly = function (section, api) {
    const steps = MX.$$('.step', section);
    const visualWrap = MX.$('.scrolly__visual', section);
    if (!steps.length || !visualWrap) return null;
    let current = -1;
    const nav = MX.$('.vnav', visualWrap);
    const label = nav && MX.$('.vnav__label', nav);
    const prev = nav && MX.$('[data-dir="-1"]', nav);
    const next = nav && MX.$('[data-dir="1"]', nav);
    const activate = (i, viaScroll) => {
      i = MX.clamp(i, 0, steps.length - 1);
      if (i === current) return;
      current = i;
      steps.forEach((s, j) => s.classList.toggle('is-active', j === i));
      let hint = {};
      try { hint = JSON.parse(steps[i].dataset.visual || '{}'); } catch (e) { hint = {}; }
      if (api && api.onStep) api.onStep(hint, i, steps.length);
      const body = visualWrap.querySelector('.visual__body');
      if (body && body.scrollHeight <= body.clientHeight + 2) body.scrollTop = 0;
      if (label) label.textContent = MX.ui.stepOf.replace('{i}', i + 1).replace('{n}', steps.length);
      if (prev) prev.disabled = i === 0;
      if (next) next.disabled = i === steps.length - 1;
      void viaScroll;
    };
    if (prev) prev.addEventListener('click', () => activate(current - 1));
    if (next) next.addEventListener('click', () => activate(current + 1));

    // The observer watches a band of the viewport; which step sits nearest its middle is the active one.
    // A new band needs a new observer, so the window is watched for size changes.
    let mid = () => window.innerHeight / 2, io = null, timer = 0;
    const watch = () => {
      if (io) io.disconnect();
      const band = MX.activeBand(visualWrap), h = window.innerHeight;
      mid = () => (band.top + band.bottom) / 2;
      // The observer only reports the steps whose overlap with the band just changed, so the ones inside it are
      // tracked here and the nearest to its middle is chosen from all of them, measured where they are now.
      const inside = new Set();
      io = new IntersectionObserver((entries) => {
        for (const e of entries) { const i = +e.target.dataset.step; if (e.isIntersecting) inside.add(i); else inside.delete(i); }
        if (!inside.size) return;
        let best = -1, bestD = Infinity;
        for (const i of inside) {
          const r = steps[i].getBoundingClientRect();
          const d = Math.abs((Math.max(r.top, band.top) + Math.min(r.bottom, band.bottom)) / 2 - mid());
          if (d < bestD) { bestD = d; best = i; }
        }
        activate(best, true);
      // a root margin shrinks the viewport when negative, so both edges of the band go in as negative values
      }, { rootMargin: `-${Math.round(band.top)}px 0px -${Math.round(h - band.bottom)}px 0px`, threshold: [0, 0.25, 0.5, 1] });
      steps.forEach((s) => io.observe(s));
    };
    window.addEventListener('resize', () => { clearTimeout(timer); timer = setTimeout(watch, 150); }, { passive: true });
    watch();
    activate(0, false);
    return { activate, get current() { return current; } };
  };

  // The band of the viewport in which a step counts as the one being read. Side by side (wide screens) that is the
  // middle of the viewport. Stacked (narrow screens) the sticky panel covers the top, so it is the part left below it.
  MX.activeBand = function (visualWrap) {
    const h = window.innerHeight;
    if (!(window.matchMedia && window.matchMedia('(max-width: 1024px)').matches)) return { top: h * 0.38, bottom: h * 0.62 };
    const header = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-h')) || 0;
    return { top: Math.min(header + visualWrap.offsetHeight, h * 0.7), bottom: h * 0.88 };
  };

  // Section observer for the navigation rail and progress bar.
  MX.initNav = function (ids, onActive) {
    const secs = ids.map((id) => document.getElementById(id)).filter(Boolean);
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) onActive(e.target.id); });
    }, { rootMargin: '-45% 0px -50% 0px', threshold: 0 });
    secs.forEach((s) => io.observe(s));
    const bar = MX.$('.progress__bar');
    const tick = () => {
      const h = document.documentElement;
      const max = h.scrollHeight - h.clientHeight;
      if (bar) bar.style.width = (max > 0 ? (h.scrollTop / max) * 100 : 0) + '%';
    };
    window.addEventListener('scroll', tick, { passive: true });
    tick();
  };
})(window.MX);
