/* Layer C: figure panels. Each figure opens in a dialog from its section; the arrows walk its steps. */
window.MX = window.MX || {};
(function (MX) {
  'use strict';
  const CHEV = (dir) => `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${dir < 0 ? '<path d="M10 3L5 8l5 5"/>' : '<path d="M6 3l5 5-5 5"/>'}</svg>`;

  MX.stepNav = (n) => `<div class="vnav" aria-label="Visual steps">
    <button class="vnav__btn" type="button" data-dir="-1" aria-label="${MX.ui.prevStep}">${CHEV(-1)}</button>
    <span class="vnav__label">Step 1 of ${n}</span>
    <button class="vnav__btn" type="button" data-dir="1" aria-label="${MX.ui.nextStep}">${CHEV(1)}</button>
  </div>`;

  MX.shell = (o) => `<div class="visual${o.className ? ' ' + o.className : ''}" data-visual="${o.name || ''}">
    <div class="visual__header"><div><h3 class="visual__title">${o.title}</h3>${o.sub ? `<p class="visual__sub">${o.sub}</p>` : ''}</div>${o.tools || ''}</div>
    <div class="visual__body">${o.body}</div>
    <div class="visual__foot">${o.footLeft || '<span></span>'}${o.steps ? MX.stepNav(o.steps) : ''}</div>
  </div>`;

  // Wires a section's figure dialog: activate(i) shows the i-th step's state in the panel, the arrows walk
  // through them and the bar under the dialog's edge names the step being shown.
  MX.initFigure = function (section, api) {
    const steps = MX.$$('.step', section);
    const dialog = MX.$('.figuremodal', section);
    if (!dialog || !steps.length) return null;
    const stepLine = MX.$('.figuremodal__step', dialog);
    const nav = MX.$('.vnav', dialog);
    const label = nav && MX.$('.vnav__label', nav);
    const prev = nav && MX.$('[data-dir="-1"]', nav);
    const next = nav && MX.$('[data-dir="1"]', nav);
    let current = -1;
    const activate = (i) => {
      i = MX.clamp(i, 0, steps.length - 1);
      if (i === current) return;
      current = i;
      let hint = {};
      try { hint = JSON.parse(steps[i].dataset.visual || '{}'); } catch (e) { hint = {}; }
      if (api && api.onStep) api.onStep(hint, i, steps.length);
      const title = steps[i].querySelector('.step__title');
      if (stepLine) stepLine.textContent = `${String(i + 1).padStart(2, '0')} · ${title ? title.textContent : ''}`;
      const body = dialog.querySelector('.visual__body');
      if (body && body.scrollHeight <= body.clientHeight + 2) body.scrollTop = 0;
      if (label) label.textContent = MX.ui.stepOf.replace('{i}', i + 1).replace('{n}', steps.length);
      if (prev) prev.disabled = i === 0;
      if (next) next.disabled = i === steps.length - 1;
    };
    if (prev) prev.addEventListener('click', () => activate(current - 1));
    if (next) next.addEventListener('click', () => activate(current + 1));
    activate(0);
    return { activate, get current() { return current; } };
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
