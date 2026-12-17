/* Layer C: application shell. Renders sections from the Editorial Copy Dictionary and wires visuals to steps. */
(function (MX) {
  'use strict';
  const D = MX.data, C = D.copy;
  const esc = MX.esc;

  const callouts = (list) => (list && list.length ? `<div class="callouts">${list.map((c) => `<aside class="callout callout--${c.kind}"><h4 class="callout__title">${esc(c.title)}</h4><p>${MX.md(c.body)}</p></aside>`).join('')}</div>` : '');

  const CHEV = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6l5 5 5-5"/></svg>';

  // Figures live behind a link, not inline: the section reads as an article and the figure opens in a dialog.
  // The quiz stays in the flow — it is the closing call to action, not a supporting figure.
  const INLINE_FIGURES = new Set(['actions']);
  const figureDialog = (sec) => `<dialog class="figuremodal" id="${sec.id}-figure" aria-labelledby="h-${sec.id}">
        <div class="figuremodal__bar"><p class="figuremodal__step" aria-live="polite"></p><button class="figuremodal__close" type="button" aria-label="${esc(MX.ui.close)}">${esc('×')}</button></div>
        <div class="figuremodal__panel"><div class="visual-slot" data-visual="${esc(sec.visual)}" data-steps="${sec.steps.length}"></div></div>
      </dialog>`;

  const section = (sec, idx) => {
    const dark = sec.theme === 'dark';
    const head = `<div class="shell"><div class="section__head"><div class="section__headrow"><div class="section__headtext"><p class="kicker">${esc(sec.kicker)}</p><h2 class="section__title" id="h-${sec.id}">${esc(sec.title)}</h2><p class="lede">${esc(sec.lede)}</p></div><button class="sec-toggle" type="button" aria-expanded="true" aria-controls="body-${sec.id}" aria-label="${esc(MX.ui.collapseSection)}" title="${esc(MX.ui.collapseSection)}">${CHEV}</button></div></div>`;
    let inner;
    if (sec.layout === 'scrolly') {
      inner = `<a class="figlink" href="#${sec.id}-figure" data-figure="${esc(sec.visual)}"><span>${esc(MX.ui.openFigure)}</span><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4"/></svg></a>
        <div class="steps">${sec.steps.map((st, i) => `<article class="step" data-step="${i}" data-num="${String(i + 1).padStart(2, '0')}" data-visual='${esc(JSON.stringify(st.visual || {}))}'><h3 class="step__title">${esc(st.title)}</h3>${MX.paras(st.body)}</article>`).join('')}${callouts(sec.callouts)}</div>
        ${figureDialog(sec)}</div>`;
    } else if (INLINE_FIGURES.has(sec.visual)) {
      inner = `<div class="shell">
        <div class="prose">${sec.steps.map((st) => `<div><h3>${esc(st.title)}</h3>${MX.paras(st.body)}</div>`).join('')}</div>
        <div class="visual visual--full" data-visual="${esc(sec.visual)}"></div>
        ${callouts(sec.callouts)}
      </div></div>`;
    } else {
      inner = `<a class="figlink" href="#${sec.id}-figure" data-figure="${esc(sec.visual)}"><span>${esc(MX.ui.openFigure)}</span><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4"/></svg></a>
      <div class="shell">
        <div class="prose">${sec.steps.map((st) => `<div><h3>${esc(st.title)}</h3>${MX.paras(st.body)}</div>`).join('')}</div>
        ${callouts(sec.callouts)}
      </div></div>${figureDialog(sec)}`;
    }
    return `<section class="section${dark ? ' section--dark' : ''}" id="${sec.id}" data-theme="${sec.theme}" aria-labelledby="h-${sec.id}">${head}<div class="section__body" id="body-${sec.id}">${inner}</div></section>`;
  };

  const render = () => {
    const app = document.getElementById('app');
    const rail = `<nav class="rail" aria-label="${esc(MX.ui.menu)}"><ol class="rail__list">${C.nav.map((n, i) => `<li><a class="rail__link" href="#${n.id}" data-nav="${n.id}"><span>${String(i).padStart(2, '0')}</span>${esc(n.label)}</a></li>`).join('')}</ol></nav>`;
    app.innerHTML = `${MX.buildHero()}${C.sections.map(section).join('')}
      <footer class="footer"><div class="shell"><p>${esc(C.site.footerNote)}</p><p>${esc(C.site.footerCredits)}</p><p><button class="btn btn--sm" type="button" data-drawer>${esc(MX.ui.dataCitations)}</button></p></div></footer>${rail}`;
    // One failing visual must not take the hero, header, drawer and rail down with it: catch it, say so in its slot, log it.
    const attempt = (label, fn) => { try { return { ok: true, value: fn() }; } catch (e) { console.error(`[explainer] ${label} failed to load`, e); return { ok: false }; } };
    const build = (el, name) => {
      const vis = MX.visuals[name];
      if (!vis) { el.innerHTML = `<p class="hint">Visual "${esc(name)}" not found.</p>`; return { ok: false }; }
      const r = attempt(`visual "${name}"`, () => vis.init(el, el.closest('section')));
      if (!r.ok) el.innerHTML = `<p class="hint">${esc(MX.ui.visualFailed)}</p>`;
      return r;
    };
    // the sticky visual must wrap the generated panel: build the visual inside the slot, then move it
    MX.$$('.visual-slot').forEach((slot) => {
      const r = build(slot, slot.dataset.visual);
      if (!r.ok) return;
      slot.__api = r.value;
      const vb = slot.querySelector('.visual__body'); if (vb) vb.scrollTop = 0;
    });
    // figure wiring: the controller drives the panel's steps, the links name themselves and open the dialog
    MX.$$('.section--scrolly, section[data-theme]').forEach((secEl) => {
      const slot = MX.$('.visual-slot', secEl);
      if (slot && slot.__api) MX.initFigure(secEl, slot.__api);
    });
    MX.$$('.figlink').forEach((a) => {
      const sec = a.closest('section');
      const dlg = sec.querySelector('.figuremodal');
      const title = dlg && dlg.querySelector('.visual__title');
      if (title && MX.ui.openFigureNamed) a.querySelector('span').textContent = MX.ui.openFigureNamed.replace('{name}', title.textContent);
      a.addEventListener('click', (e) => { e.preventDefault(); if (dlg && !dlg.open) { dlg.showModal(); document.body.classList.add('has-modal'); } });
    });
    MX.$$('.figuremodal').forEach((d) => {
      d.querySelector('.figuremodal__close').addEventListener('click', () => d.close());
      d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
      d.addEventListener('close', () => { if (!MX.$$('.figuremodal').some((x) => x.open)) document.body.classList.remove('has-modal'); });
    });
    // full-layout visuals
    MX.$$('.visual--full').forEach((el) => build(el, el.dataset.visual));
    // collapsible sections: the reader can fold a section away so nothing slides behind the pinned figure
    MX.$$('.sec-toggle').forEach((btn) => {
      btn.addEventListener('click', () => {
        const sec = btn.closest('section');
        const collapsed = sec.classList.toggle('is-collapsed');
        const label = collapsed ? MX.ui.expandSection : MX.ui.collapseSection;
        btn.setAttribute('aria-expanded', String(!collapsed));
        btn.setAttribute('aria-label', label);
        btn.title = label;
      });
    });
    attempt('hero', MX.initHero);
    attempt('citations drawer', MX.initDrawer);
    // header + progress
    const header = document.createElement('div');
    header.innerHTML = `<div class="progress" aria-hidden="true"><div class="progress__bar"></div></div>
      <div class="header"><a class="brand" href="#hero"><span class="brand__mark" aria-hidden="true"></span><span class="brand__text">${esc(C.site.title)}</span></a><button class="btn btn--sm" type="button" data-drawer>${esc(MX.ui.dataCitations)}</button></div>`;
    document.body.prepend(header);
    MX.$$('.btn[data-drawer]').forEach((b) => { if (!b.dataset.bound) { b.dataset.bound = '1'; b.addEventListener('click', () => { if (MX.openDrawer) MX.openDrawer(); }); } });
    MX.initNav(['hero'].concat(C.sections.map((s) => s.id)), (id) => {
      MX.$$('.rail__link').forEach((a) => a.classList.toggle('is-active', a.dataset.nav === id));
    });
    document.title = C.site.title;
    document.documentElement.lang = C.site.lang || 'en';
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', render); else render();
})(window.MX);
