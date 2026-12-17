/* Layer C: Data & citations drawer. Reads the Citations Registry, methodology notes and store list. */
window.MX = window.MX || {};
(function (MX) {
  'use strict';
  const D = MX.data;
  const esc = MX.esc;

  // How each reference was verified is stated per source; keys match `verified` in citations.json.
  const notes = D.copy.drawer.verifiedNotes || {};
  const refHtml = (e, compact) => {
    const meta = [(e.authors || '') + (e.year ? ' (' + e.year + ')' : ''), e.journal ? `<i>${esc(e.journal)}</i>` : ''].filter(Boolean).join(' · ');
    const links = [
      e.doi ? `<a href="https://doi.org/${esc(e.doi)}" target="_blank" rel="noopener noreferrer">DOI</a>` : '',
      e.url ? `<a href="${esc(e.url)}" target="_blank" rel="noopener noreferrer">${e.url.includes('doi.org') ? 'Publisher' : 'Link'}</a>` : ''
    ].filter(Boolean).join('');
    return `<article class="ref" id="ref-${esc(e.key)}" data-ref="${esc(e.key)}" data-search="${esc((e.title + ' ' + (e.authors || '') + ' ' + (e.journal || '') + ' ' + (e.year || '')).toLowerCase())}">
      <div class="ref__n">[${e.n}]</div>
      <div><div class="ref__title">${esc(e.title)}</div>
        ${meta ? `<div class="ref__meta">${meta}</div>` : ''}
        ${notes[e.verified] ? `<span class="ok">${esc(notes[e.verified])}</span>` : ''}
        ${!compact && e.usedFor ? `<div class="ref__meta">${esc(e.usedFor)}</div>` : ''}
        ${!compact && e.caveats && e.caveats.length ? `<ul class="ref__caveats">${e.caveats.map((c) => `<li>${esc(c)}</li>`).join('')}</ul>` : ''}
        ${links ? `<div class="ref__links">${links}</div>` : ''}
        ${e.review ? `<div class="ref__meta">⚠ ${esc(e.review)}</div>` : ''}
      </div></article>`;
  };

  MX.initDrawer = function () {
    const C = D.copy.drawer, T = D.copy.visualCopy.drawer;
    let dlg = document.getElementById('drawer');
    if (!dlg) { dlg = document.createElement('dialog'); dlg.id = 'drawer'; dlg.className = 'drawer'; document.body.appendChild(dlg); }
    const stores = Object.keys(D).map((k) => {
      const v = D[k];
      const n = Array.isArray(v) ? v.length + ' records' : v.species ? v.species.length + ' species' : Object.keys(v).filter((x) => !x.startsWith('_')).length + ' fields';
      return `<div class="store"><code>data/${k}.json</code> — ${n}</div>`;
    }).join('');
    const withheld = (D.trade.withheld || []).map((w) => `<div class="store withheld"><code>${esc(w.id)}</code><span>${esc(w.value)}</span><span>${esc(w.review)}</span></div>`).join('');
    dlg.innerHTML = `
      <div class="drawer__header"><div class="drawer__top"><h2 class="drawer__title">${esc(C.title)}</h2><button class="btn btn--sm" type="button" data-close aria-label="${esc(C.close)}">${esc(C.close)}</button></div>
        <div class="drawer__tabs" role="tablist">${Object.entries(C.tabs).map(([k, l], i) => `<button class="drawer__tab${i === 0 ? ' is-active' : ''}" role="tab" aria-selected="${i === 0}" data-tab="${k}">${esc(l)}</button>`).join('')}</div></div>
      <div class="drawer__body">
        <section data-pane="refs"><input class="search" type="search" placeholder="${esc(C.searchPlaceholder)}" data-search aria-label="${esc(C.searchPlaceholder)}">
          <h3 class="drawer__h3">${esc(T.coreTitle)}</h3><div data-list="core">${MX.citeList.filter((e) => D.citations.core.includes(e)).map((e) => refHtml(e, false)).join('')}</div>
          <h3 class="drawer__h3">${esc(T.suppTitle)}</h3><div data-list="supp">${MX.citeList.filter((e) => D.citations.supplementary.includes(e)).map((e) => refHtml(e, true)).join('')}</div></section>
        <section data-pane="methods" hidden><p class="small">${esc(C.methodsIntro)}</p>${C.methods.map((m) => `<article class="method"><b>${esc(m.title)}</b><p>${esc(m.body)}</p></article>`).join('')}</section>
        <section data-pane="data" hidden><h3 class="drawer__h3">${esc(T.storesTitle)}</h3><div class="stores">${stores}<div class="store"><code>${esc(T.built)} ${esc(MX.built)}</code></div>${withheld ? `<h3 class="drawer__h3">${esc(T.withheldTitle)}</h3>${withheld}` : ''}</div></section>
      </div>`;
    const showTab = (k) => {
      MX.$$('.drawer__tab', dlg).forEach((b) => { const on = b.dataset.tab === k; b.classList.toggle('is-active', on); b.setAttribute('aria-selected', on); });
      MX.$$('[data-pane]', dlg).forEach((p) => { p.hidden = p.dataset.pane !== k; });
    };
    MX.$$('.drawer__tab', dlg).forEach((b) => b.addEventListener('click', () => showTab(b.dataset.tab)));
    MX.$('[data-close]', dlg).addEventListener('click', () => dlg.close());
    dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
    const search = MX.$('[data-search]', dlg);
    search.addEventListener('input', () => {
      const q = search.value.trim().toLowerCase();
      MX.$$('.ref', dlg).forEach((r) => { r.hidden = q.length > 1 && !r.dataset.search.includes(q); });
    });
    MX.openDrawer = (refKey) => {
      if (!dlg.open) dlg.showModal();
      showTab('refs');
      search.value = ''; search.dispatchEvent(new Event('input'));
      MX.$$('.ref', dlg).forEach((r) => r.classList.remove('is-target'));
      if (refKey) {
        const r = document.getElementById('ref-' + refKey);
        if (r) { r.classList.add('is-target'); r.scrollIntoView({ block: 'center', behavior: MX.reducedMotion() ? 'auto' : 'smooth' }); }
      } else { MX.$('.drawer__body', dlg).scrollTop = 0; }
    };
    // citation clicks anywhere on the page open the drawer at that reference
    document.addEventListener('click', (e) => {
      const a = e.target.closest('a[data-cite]');
      if (a) { e.preventDefault(); MX.openDrawer(a.dataset.cite); }
    });
    // glossary tooltips on touch devices
    document.addEventListener('click', (e) => {
      const g = e.target.closest('.gloss');
      if (!g) return;
      MX.$$('.gloss.is-open').forEach((x) => { if (x !== g) x.classList.remove('is-open'); });
      g.classList.toggle('is-open');
    });
    MX.$$('.btn[data-drawer]').forEach((b) => b.addEventListener('click', () => MX.openDrawer()));
  };
})(window.MX);
