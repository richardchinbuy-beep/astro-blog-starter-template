/* Layer C: visuals — species explorer & field cards, uncanny valley, trafficking pipeline, actions & quiz. */
window.MX = window.MX || {};
(function (MX) {
  'use strict';
  const D = MX.data;
  const VC = D.copy.visualCopy;
  MX.visuals = MX.visuals || {};
  const esc = MX.esc;
  const num = MX.num;

  // ================================================================ SPECIES EXPLORER
  // A mass note qualifies a known mass (for example an exceptional maximum); with no mass the label says so instead.
  const massText = (sp) => {
    const note = sp.massNote ? ` (${sp.massNote})` : '';
    if (sp.massBySex) return Object.entries(sp.massBySex).map(([sex, r]) => `${sex === 'male' ? '♂' : '♀'} ${MX.fmtMass(r)}`).join(' · ') + note;
    if (sp.massKg) return MX.fmtMass(sp.massKg) + note;
    return VC.species.massUnknown;
  };
  const dietRing = (comp) => {
    const R = 24, C = 2 * Math.PI * R; let off = 0, segs = '';
    comp.forEach((c, i) => {
      const lo = (c.min || 0) / 100 * C, hi = ((c.max != null ? c.max : c.min) / 100) * C;
      segs += `<circle r="${R}" cx="32" cy="32" stroke-dasharray="${lo.toFixed(1)} ${C.toFixed(1)}" stroke-dashoffset="${(-off).toFixed(1)}" stroke="${i ? '#6f9a84' : '#2d6b52'}" stroke-width="11" fill="none"/>`;
      if (hi > lo) segs += `<circle r="${R}" cx="32" cy="32" stroke-dasharray="${(hi - lo).toFixed(1)} ${C.toFixed(1)}" stroke-dashoffset="${(-(off + lo)).toFixed(1)}" stroke="#b9d3c3" stroke-width="11" fill="none"/>`;
      off += hi;
    });
    return `<svg viewBox="0 0 64 64" aria-hidden="true"><circle r="${R}" cx="32" cy="32" stroke="#e1dbcc" stroke-width="11" fill="none"/>${segs}</svg>`;
  };
  MX.openSpeciesCard = function (id, stage) {
    const sp = D.species.species.find((s) => s.id === id);
    if (!sp) return;
    const T = VC.species;
    let dlg = document.getElementById('fieldcard');
    if (!dlg) {
      dlg = document.createElement('dialog'); dlg.id = 'fieldcard'; dlg.className = 'fieldcard'; document.body.appendChild(dlg);
      dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
    }
    const asset = MX.asset(sp.mediaKey);
    const stages = sp.lifeStage && asset.variants ? ['infant', 'adult'] : null;
    const cur = stages ? (stage || 'adult') : null;
    const tailText = !sp.tailLengthCm ? '' : sp.tailLengthCm[1] < 5 ? `${MX.fmtRange(sp.tailLengthCm[0] * 10, sp.tailLengthCm[1] * 10)} mm${sp.tailNote ? ' · ' + sp.tailNote : ''}` : `${MX.fmtRange(sp.tailLengthCm[0], sp.tailLengthCm[1])} cm`;
    const life = sp.lifespan.map((l) => `<div class="fc-list__row"><span class="ctx">${esc(l.context === 'wild' ? MX.ui.wild : MX.ui.captivity)}</span> ${esc(MX.fmtRange(l.min, l.max, { qualifier: l.qualifier, approx: true }))} ${MX.ui.yrs}${l.note ? ` <span class="small">· ${esc(l.note)}</span>` : ''}</div>`).join('');
    const iucn = sp.iucn;
    const cites = sp.citations.map((k) => MX.cites.get(k)).filter(Boolean).sort((a, b) => a.n - b.n);
    // Category first, then the details in reading order: criteria, account year (where it differs from the assessment), notes.
    const status = [iucn.criteria, iucn.published ? `${MX.ui.redListAccount} ${iucn.published}` : '', iucn.note, iucn.population, sp.cites.note].filter(Boolean);
    dlg.innerHTML = `
      <button class="fieldcard__close" type="button" aria-label="${MX.ui.close}" data-close><svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 3l10 10M13 3L3 13"/></svg></button>
      <div class="fieldcard__grid">
        <div class="fieldcard__media">
          ${stages ? `<div class="stage-switch" role="group" aria-label="${esc(T.stageSwitch)}">${stages.map((s) => `<button type="button" data-stage="${s}" class="${s === cur ? 'is-active' : ''}" aria-pressed="${s === cur}">${esc(sp.lifeStage[s].label)}</button>`).join('')}</div><p class="small stage-note" data-stage-note>${esc(sp.lifeStage[cur].coat)}</p>` : ''}
          <div class="fieldcard__portrait" data-portrait>${MX.illustrate(sp.mediaKey, cur, { label: cur && asset.variants[cur] ? asset.variants[cur].alt : asset.alt })}</div>
          <p class="small">${esc(MX.ui.illustrationCredit)} · ${esc(asset.creator)} · ${esc(asset.license)}</p>
        </div>
        <div class="fieldcard__body">
          <h3 class="fieldcard__title" id="fieldcard-title">${esc(sp.commonName)}</h3>
          <p class="fieldcard__sci">${esc(sp.scientificName)}</p>
          ${sp.synonyms.length ? `<p class="small">${esc(sp.synonyms.join(' · '))}</p>` : ''}
          <div class="badge-group" style="margin:10px 0 4px">${MX.iucnBadge(iucn.code, iucn.year)}${sp.iucnSecondary ? MX.iucnBadge(sp.iucnSecondary.code, sp.iucnSecondary.taxon) : ''}${MX.citesBadge(sp.cites)}</div>
          <p class="small">${esc(MX.IUCN[iucn.code])}${status.length ? ' · ' + status.map(esc).join(' · ') : ''}</p>
          <div class="fieldcard__grid2">
            <section class="fc-section"><h4 class="fc-section__title">${esc(MX.ui.size)}</h4>
              <dl class="kv"><dt>${esc(MX.ui.bodyLength)}</dt><dd>${esc(MX.fmtRange(sp.bodyLengthCm[0], sp.bodyLengthCm[1], { approx: sp.approxSize }))} cm</dd>
              ${tailText ? `<dt>${esc(MX.ui.tail)}</dt><dd>${esc(tailText)}</dd>` : ''}
              <dt>${esc(MX.ui.mass)}</dt><dd>${esc(massText(sp))}</dd></dl></section>
            <section class="fc-section"><h4 class="fc-section__title">${esc(MX.ui.lifespan)}</h4>${life}</section>
            <section class="fc-section"><h4 class="fc-section__title">${esc(MX.ui.traits)}</h4><ul>${sp.traits.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></section>
            <section class="fc-section"><h4 class="fc-section__title">${esc(MX.ui.diet)}</h4>
              ${sp.dietComposition ? `<div class="diet">${dietRing(sp.dietComposition)}<div class="diet__text"><b>${esc(sp.diet)}</b><br>${sp.dietComposition.map((c) => esc(`${c.qualifier ? c.qualifier + ' ' : ''}${c.min != null ? c.min : ''}${c.max != null ? '–' + c.max : ''}%`)).join(' · ')}</div></div>` : `<p>${esc(sp.diet || '—')}</p>`}
              ${sp.reproduction ? `<p><b>${esc(VC.species.reproduction)}.</b> ${esc(sp.reproduction)}</p>` : ''}</section>
            ${sp.social ? `<section class="fc-section"><h4 class="fc-section__title">${esc(MX.ui.social)}</h4><p>${esc(sp.social)}</p></section>` : ''}
            <section class="fc-section"><h4 class="fc-section__title">${esc(MX.ui.appeal)}</h4><p>${esc(sp.appeal)}</p></section>
            <section class="fc-section"><h4 class="fc-section__title">${esc(MX.ui.exploitation)}</h4><p>${esc(sp.exploitation)}</p></section>
            ${sp.taxonomyNote ? `<section class="fc-section fc-section--wide"><h4 class="fc-section__title">${esc(MX.ui.taxonomy)}</h4><p>${esc(sp.taxonomyNote)}</p></section>` : ''}
          </div>
          <p class="small fc-sources"><b>${esc(MX.ui.sources)}</b> ${cites.map((c) => `<a href="#ref-${c.key}" data-cite="${c.key}">[${c.n}]</a>`).join(' ')}</p>
        </div>
      </div>`;
    dlg.setAttribute('aria-labelledby', 'fieldcard-title');
    MX.$('[data-close]', dlg).addEventListener('click', () => dlg.close());
    if (stages) MX.$$('.stage-switch button', dlg).forEach((b) => b.addEventListener('click', () => {
      const s = b.dataset.stage;
      MX.$$('.stage-switch button', dlg).forEach((x) => { const on = x === b; x.classList.toggle('is-active', on); x.setAttribute('aria-pressed', on); });
      const box = MX.$('[data-portrait]', dlg); box.classList.add('is-swapping');
      setTimeout(() => { box.innerHTML = MX.illustrate(sp.mediaKey, s, { label: asset.variants[s].alt }); MX.$('[data-stage-note]', dlg).textContent = sp.lifeStage[s].coat; box.classList.remove('is-swapping'); }, MX.reducedMotion() ? 0 : 160);
    }));
    if (!dlg.open) dlg.showModal();
  };

  MX.visuals.speciesExplorer = {
    init(wrap) {
      const T = VC.species, PX = 1.25;
      const list = D.species.species.slice().sort((a, b) => (a.bodyLengthCm[0] + a.bodyLengthCm[1]) - (b.bodyLengthCm[0] + b.bodyLengthCm[1]));
      const rows = list.map((sp) => {
        const len = sp.bodyLengthCm[1] * PX;
        const ratio = sp.tailLengthCm ? sp.tailLengthCm[1] / sp.bodyLengthCm[1] : 0;
        const top = ratio > 0.15 ? ratio * 42 + 6 : 6;
        const vbW = 106 + ratio * 85, vbH = 70 + top;
        const hpx = len * vbH / 100, wpx = len * vbW / 100;
        const sci = sp.scientificName.split('·')[0].trim();
        return `<div class="scale__row" role="button" tabindex="0" data-sp="${sp.id}" aria-label="${esc(sp.commonName)} — ${esc(MX.ui.openCard)}">
          <div class="scale__name"><b>${esc(sp.commonName)}</b><i>${esc(sci)}</i>${MX.iucnBadge(sp.iucn.code)}</div>
          <div class="scale__sil" style="--row-h:${Math.round(hpx) + 6}px"><span class="scale__fig"><svg viewBox="-6 ${(-top).toFixed(1)} ${vbW.toFixed(1)} ${vbH.toFixed(1)}" width="${wpx.toFixed(0)}" height="${hpx.toFixed(0)}" aria-hidden="true"><path d="${MX.art.MONKEY_BODY}"/><path class="tail" d="${MX.art.tailPath(ratio)}"/></svg><span class="scale__metric">${esc(MX.fmtRange(sp.bodyLengthCm[0], sp.bodyLengthCm[1], { approx: sp.approxSize }))} cm · ${esc(massText(sp))}</span></span></div>
        </div>`;
      }).join('');
      wrap.innerHTML = `<div class="explorer">
        <div class="explorer__head"><div><h3 class="visual__title">${esc(T.title)}</h3><p class="visual__sub">${esc(T.sub)}</p></div></div>
        <div class="scale" data-scale>${rows}
          <div class="scale__bar" aria-hidden="true"><i></i><span>${esc(T.scaleBar)}</span></div>
          <div class="scale__human" aria-hidden="true"><svg viewBox="0 0 60 170" width="${60 * PX}" height="${170 * PX}"><path d="${MX.art.HUMAN}"/></svg><span>${esc(T.humanRef)}</span></div>
        </div></div>`;
      const open = (row) => MX.openSpeciesCard(row.dataset.sp);
      MX.$$('.scale__row', wrap).forEach((row) => {
        row.addEventListener('click', () => open(row));
        row.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(row); } });
      });
      return {};
    }
  };

  // ================================================================ UNCANNY VALLEY
  MX.visuals.uncanny = {
    init(wrap) {
      const U = D.uncanny, T = VC.uncanny;
      const W = 720, H = 420, m = { l: 46, r: 26, t: 30, b: 46 }, iw = W - m.l - m.r, ih = H - m.t - m.b;
      const x = (v) => m.l + v * iw, y = (v) => m.t + ih - v * ih;
      const pts = U.humanCurve.points.map((p) => [x(p[0]), y(p[1])]);
      const curve = MX.smoothPath(pts, 0.8);
      let s = `<path class="uv-area" d="${curve}L${x(1)} ${y(0)}L${x(0)} ${y(0)}Z"/><path class="uv-curve" d="${curve}"/>`;
      s += `<g class="axis"><line x1="${m.l}" x2="${W - m.r}" y1="${m.t + ih}" y2="${m.t + ih}"/>`;
      U.xTicks.forEach((t) => { s += `<line x1="${x(t.at)}" x2="${x(t.at)}" y1="${m.t + ih}" y2="${m.t + ih + 5}"/><text class="mono" x="${x(t.at)}" y="${m.t + ih + 18}" text-anchor="${t.at === 1 ? 'end' : t.at < 0.1 ? 'start' : 'middle'}">${esc(t.label)}</text>`; });
      s += `<text class="mono" x="${m.l - 8}" y="${y(U.yScale.high) + 4}" text-anchor="end">${esc(T.high)}</text><text class="mono" x="${m.l - 8}" y="${y(U.yScale.low) + 4}" text-anchor="end">${esc(T.low)}</text></g>`;
      s += `<text class="axis-title" x="${m.l + iw / 2}" y="${H - 6}" text-anchor="middle">${esc(T.xLabel)}</text><text class="axis-title" transform="translate(12 ${m.t + ih / 2}) rotate(-90)" text-anchor="middle">${esc(T.yLabel)}</text>`;
      const min = pts.reduce((a, b) => (b[1] > a[1] ? b : a), pts[0]);
      s += `<g class="uv-valley"><line x1="${min[0]}" x2="${min[0]}" y1="${min[1]}" y2="${m.t + ih}"/><text class="t-lab" x="${min[0]}" y="${min[1] - 10}" text-anchor="middle">${esc(T.valley)}</text></g>`;
      const placed = [];
      U.studies.forEach((st) => {
        if (st.band) s += `<g class="study-g study--${st.outcome}" data-study="${st.id}"><rect class="band-study" x="${x(st.band.from).toFixed(1)}" y="${m.t}" width="${(x(st.band.to) - x(st.band.from)).toFixed(1)}" height="${ih}" rx="6"/><text class="t-lab" x="${x((st.band.from + st.band.to) / 2).toFixed(1)}" y="${m.t + 16}" text-anchor="middle">${esc(st.band.label)}</text></g>`;
        (st.points || []).forEach((p) => {
          const px = x(p.x), py = y(U.yScale[p.y]);
          let side = 'above'; placed.forEach((q) => { if (Math.abs(q.px - px) < 0.14 * iw && q.side === side && Math.abs(q.py - py) < 30) side = 'below'; });
          placed.push({ px, py, side });
          const anchor = p.x > 0.9 ? 'end' : p.x < 0.15 ? 'start' : 'middle';
          s += `<g class="study-g study--${st.outcome}" data-study="${st.id}"><circle class="s-dot" cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="7"/><text class="t-lab" x="${px.toFixed(1)}" y="${(py + (side === 'above' ? -13 : 21)).toFixed(1)}" text-anchor="${anchor}">${esc(p.label)}</text></g>`;
        });
      });
      wrap.innerHTML = MX.shell({
        name: 'uncanny', title: T.title, sub: T.sub, steps: +wrap.dataset.steps || 0,
        tools: `<div class="seg" role="group" aria-label="Series"><button class="seg__btn is-active" data-series="human" aria-pressed="true">${esc(T.humanSeries)}</button><button class="seg__btn" data-series="macaque" aria-pressed="false">${esc(T.macaqueSeries)}</button></div>`,
        body: `<div class="chart chart--uv"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(T.title)}">${s}</svg></div>
          <div class="legend"><span class="legend__item"><i class="swatch swatch--hollow"></i>${esc(T.ordinal)}</span></div>
          <div class="study-list" data-studies>${U.studies.map((st) => `<button class="study study--${st.outcome}" type="button" data-study="${st.id}" aria-expanded="false"><i class="study__dot"></i><span><b>${esc(st.short)} · ${esc(st.title)}</b><span>${esc(st.subjects)} · ${esc(st.stimuli)}</span><span class="study__more"><span>${MX.md(st.finding)} ${st.stat ? ` <span class="mono">${esc(st.stat)}</span>` : ''} ${MX.citeLinks([st.cite])}</span><span class="study__verdict">${esc(T.outcome[st.outcome])}</span></span></span></button>`).join('')}</div>
          <div class="scope-badge" data-scope><b>${esc(U.scopeBadge.label)} · ${esc(U.scopeBadge.title)}</b><p>${MX.md(U.scopeBadge.text)} ${MX.citeLinks([U.scopeBadge.cite])}</p></div>`,
        footLeft: `<span class="tag tag--warn">${esc(T.conceptual)}</span>`
      });
      const $ = (s) => MX.$(s, wrap), $$ = (s) => MX.$$(s, wrap);
      const state = { series: 'human', studies: [], scope: false };
      const render = () => {
        const human = state.series === 'human';
        $('.uv-curve').classList.toggle('is-ghost', !human); $('.uv-area').classList.toggle('is-ghost', !human); $('.uv-valley').classList.toggle('is-ghost', !human);
        $$('.study-g').forEach((g) => g.classList.toggle('is-dim', !state.studies.includes(g.dataset.study)));
        $$('.study').forEach((b) => b.classList.toggle('is-lit', state.studies.includes(b.dataset.study)));
        $('[data-scope]').classList.toggle('is-on', state.scope);
        $('.chart--uv').classList.toggle('is-scope', state.scope);
        $$('.seg__btn', wrap).forEach((b) => { const on = b.dataset.series === state.series; b.classList.toggle('is-active', on); b.setAttribute('aria-pressed', on); });
      };
      $$('.seg__btn', wrap).forEach((b) => b.addEventListener('click', () => { state.series = b.dataset.series; render(); }));
      $$('.study', wrap).forEach((b) => b.addEventListener('click', () => { const o = b.classList.toggle('is-open'); b.setAttribute('aria-expanded', o); }));
      render();
      return { onStep(h) { if (h.series) state.series = h.series; if (h.studies) state.studies = h.studies; state.scope = !!h.scope; render(); } };
    }
  };

  // ================================================================ PIPELINE
  MX.visuals.pipeline = {
    init(wrap) {
      const TR = D.trade, T = VC.pipeline;
      const bar = (label, pct, val) => `<div class="bar"><span>${esc(label)}</span><div class="bar__track"><div class="bar__fill" style="--w:${pct}%"></div></div><span class="bar__val">${val != null ? val : esc(pct + '%')}</span></div>`;
      const big = (v, l) => `<div class="big-row"><span class="big">${v}</span><span>${esc(l)}</span></div>`;
      // --- distortion
      const dExp = TR.distortion.experiment;
      const arrow = (dir) => `<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${dir === 'up' ? '<path d="M12 20V4M5 11l7-7 7 7"/>' : dir === 'down' ? '<path d="M12 4v16M5 13l7 7 7-7"/>' : '<path d="M4 12h16"/>'}</svg>`;
      const distortion = `<p class="claim"><b>${esc(TR.distortion.hypothesis.name)}</b> — ${esc(TR.distortion.hypothesis.claim)} ${MX.citeLinks([TR.distortion.hypothesis.cite])}</p>
        <div class="distortion__cols">${dExp.conditions.map((c) => `<div class="dcol dcol--${c.direction}" data-cond="${c.id}"><div class="dcol__effect">${arrow(c.direction)}<span>${esc(c.effect)}</span></div><div class="dcol__label">${esc(c.label)}</div></div>`).join('')}</div>
        <div class="distortion__stat"><span>${esc(dExp.statLabel)}</span><b>${esc(dExp.stat)}</b><span>${esc(dExp.outcomeLabel)}</span> ${MX.citeLinks([dExp.cite])}</div>
        <div class="masks" data-masks><div class="hint">${esc(dExp.masksTitle)}</div><ul>${dExp.masks.map((mk) => `<li><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M2 8s2.5-4.5 6-4.5S14 8 14 8s-2.5 4.5-6 4.5S2 8 2 8z"/><circle cx="8" cy="8" r="2"/></svg>${esc(mk)}</li>`).join('')}</ul><p class="hint">${esc(T.followUp)}: ${esc(dExp.followUp.join(' · '))}</p></div>`;
      // --- funnel stages
      const A = TR.audience, Dm = TR.demand, S = TR.smacc, M = TR.market, Ef = TR.enforcement;
      const stages = [
        { id: 'audience', detail: `<div class="fstage__detail">${big(`<span class="big">${A.age1824}%</span>`, T.aged)}<div class="hint">${esc(A.users)} ${esc(T.users)} · ${A.facebookAge1824}% ${esc(T.vsFacebook)}</div><div class="pill-row">${A.engagementCorrelates.map((c) => `<span class="tag">${esc(c)}</span>`).join('')}</div><div class="hint">${esc(A.engagementTitle)} · ${esc(A.method)}, ${esc(A.study)} ${MX.citeLinks([A.cite])}</div></div>` },
        { id: 'demand', detail: `<div class="fstage__detail">${big(`<span class="big">${Dm.galagoComments}%</span>`, Dm.galagoLabel)}<div class="hint">${esc(Dm.galagoSearch)} ${MX.citeLinks([Dm.cite])}</div></div>` },
        { id: 'scale', detail: `<div class="fstage__detail">${big(`<span class="big">${num(S.views)}</span>`, T.viewsLabel)}<div class="pill-row"><span class="tag tag--sample">${esc(S.sampleTag)}</span></div><div class="stat-inline"><span><b>${num(S.links)}</b> ${esc(T.linksLabel)}</span><span><b>${S.incidentsQualifier} ${num(S.incidents)}</b> ${esc(T.incidentsLabel)}</span><span><b>${S.species}</b> ${esc(T.speciesLabel)}</span></div><div class="bars">${S.platforms.map((p) => bar(p.name, p.pct, p.approx ? '~' + p.pct + '%' : p.pct + '%')).join('')}</div><div class="bars">${S.leadingSpecies.map((p) => bar(p.name, p.pct)).join('')}</div><div class="abuse" data-abuse><div class="big-row"><span class="big">${S.abuse.overtQualifier} ${S.abuse.overt}%</span><span>${esc(S.abuse.overtLabel)}</span></div><div class="bars">${S.abuse.types.map((t) => bar(t.name, t.pct != null ? t.pct : (t.records / S.links) * 100, t.pct != null ? t.pct + '%' : t.records + ' records')).join('')}</div><p class="hint">${esc(S.abuse.infantNote)}</p><p class="hint">${esc(S.endangered.note)}</p></div><p class="hint">${esc(S.source)} · ${esc(S.window)} ${MX.citeLinks([S.cite])}</p></div>` },
        { id: 'market', detail: `<div class="fstage__detail"><div class="stat-inline"><span><b>${M.ads}</b> ${esc(T.adsLabel)}</span><span><b>${M.genera}</b> ${esc(T.generaLabel)}</span><span><b>${M.countries}</b> ${esc(T.countriesLabel)}</span></div><div class="bars">${bar(T.endangeredLabel, M.endangered, M.endangered + '%')}${bar(T.illegalLabel, M.illegal, (M.illegalQualifier ? '~' : '') + M.illegal + '%')}${bar(T.undeterminedLabel, M.undetermined, M.undetermined + '%')}</div><div class="hint">${esc(M.endangeredLabel)} · ${esc(M.illegalCompareTitle)}</div><div class="bars">${bar(T.endangeredListings, M.endangeredIllegal, M.endangeredIllegal + '%')}${bar(T.otherListings, M.nonEndangeredIllegal, M.nonEndangeredIllegal + '%')}</div><ul class="plain">${M.species.map((sp) => `<li>${esc(sp.name)}${sp.where ? ` <span class="hint">— ${esc(sp.where)}</span>` : ''}</li>`).join('')}</ul><p class="hint">${esc(M.source)} · ${esc(M.window)} ${MX.citeLinks([M.cite])}</p></div>` },
        { id: 'enforcement', detail: `<div class="fstage__detail">${big(`<span class="big">${Ef.blockedTerms}</span>`, Ef.blockedLabel)}<div class="pill-row"><span class="tag">${esc(T.blocked)}: “${esc(Ef.exampleBlocked)}”</span><span class="tag tag--warn">${esc(T.evasion)}: “${esc(Ef.exampleEvasion)}”</span></div><p class="hint">${esc(Ef.other)}</p><div class="hint">${esc(Ef.mostTradedTitle)}</div><div class="pill-row">${Ef.mostTraded.map((t) => `<span class="tag">${esc(t)}</span>`).join('')}</div><p class="hint">${MX.citeLinks([Ef.cite])}</p></div>` }
      ];
      const funnel = stages.map((st, i) => { const c = T.stages[st.id]; return `<button class="fstage" type="button" data-stage="${st.id}" aria-expanded="false"><span class="fstage__n">${c.n}</span><span class="fstage__body"><b>${esc(c.title)}</b><span>${esc(c.text)}</span>${st.detail}</span></button>`; }).join('');
      // --- reality
      const Mt = TR.maturity, Z = TR.zoonotic;
      const y0 = Mt.captiveLifespanYears[0], y1 = Mt.captiveLifespanYears[1];
      const maturity = `<div class="lifebar" aria-hidden="true"><div class="lifebar__infant"></div><div class="lifebar__adult"></div><span class="lifebar__label lifebar__label--start" style="left:2.5%">${esc(Mt.infantWindow)}<br><b>${esc(T.infant)}</b></span><span class="lifebar__label" style="left:58%">${y0}–${y1} ${esc(MX.ui.yrs)}<br><b>${esc(T.adult)}</b></span></div>
        <div class="milestones">${Mt.milestones.map((ms) => `<div class="milestone"><i>${esc(ms.at)}</i><b>${esc(ms.title)}</b><span>${esc(ms.text)}</span></div>`).join('')}</div>
        <p class="hint">${MX.citeLinks(Mt.cites)}</p>`;
      const zoonotic = `<div class="biohazard"><div class="biohazard__head">${MX.art.biohazard()}<b>${esc(T.bioTitle)}</b></div>
        ${Z.pathogens.map((p) => `<div class="pathogen"><b>${esc(p.name)}</b>${p.latin ? `<i>${esc(p.latin)}</i>` : ''}
          ${p.fatality ? `<div class="big">${p.fatalityQualifier} ${p.fatality[0]}–${p.fatality[1]}%</div><div class="hint">${esc(p.fatalityLabel)} · ${esc(p.disease)}</div><div class="level" aria-label="${esc(T.bsl.replace('{n}', p.level))}">${Array.from({ length: 4 }, (_, i) => `<i style="${i < p.level ? '' : 'opacity:.25'}"></i>`).join('')}</div><div class="hint">${esc(T.bsl.replace('{n}', p.level))}</div>` : ''}
          ${p.prevalence ? `<div class="big">${p.prevalence[0]}–${p.prevalence[1]}%</div><div class="hint">${esc(p.prevalenceLabel)}</div>` : ''}
          <p><b>${esc(T.reservoir)}.</b> ${esc(p.reservoir)} ${MX.citeLinks([p.cite])}</p></div>`).join('')}</div>
        <p class="hint">${esc(Z.note)} ${MX.citeLinks([Z.cite])}</p>`;
      wrap.innerHTML = MX.shell({
        name: 'pipeline', title: T.distortionTitle, sub: T.distortionSub, steps: +wrap.dataset.steps || 0,
        body: `<div class="panel is-current" data-panel="distortion">${distortion}</div>
          <div class="panel" data-panel="funnel"><div class="funnel">${funnel}</div></div>
          <div class="panel" data-panel="reality"><div class="reality"><div class="reality__stage" data-rstage="maturity">${maturity}</div><div class="reality__stage" data-rstage="zoonotic">${zoonotic}</div></div></div>`,
        footLeft: `<span class="tag tag--sample is-hidden" data-foot-tag>${esc(TR.smacc.sampleTag)}</span>`
      });
      const $ = (s) => MX.$(s, wrap), $$ = (s) => MX.$$(s, wrap);
      const state = { panel: 'distortion', stage: 'hypothesis' };
      const title = $('.visual__title'), sub = $('.visual__sub'), tag = $('[data-foot-tag]');
      const setPanel = (p) => {
        state.panel = p;
        $$('.panel').forEach((el) => el.classList.toggle('is-current', el.dataset.panel === p));
        title.textContent = p === 'distortion' ? T.distortionTitle : p === 'funnel' ? T.funnelTitle : T.realityTitle;
        sub.textContent = p === 'distortion' ? T.distortionSub : p === 'funnel' ? T.funnelSub : T.realitySub;
      };
      const openStage = (id) => {
        $$('.fstage').forEach((b) => { const o = b.dataset.stage === id; b.classList.toggle('is-open', o); b.setAttribute('aria-expanded', o); });
        const b = $(`.fstage[data-stage="${id}"]`); if (b) b.scrollIntoView({ block: 'nearest', behavior: MX.reducedMotion() ? 'auto' : 'smooth' });
      };
      $$('.fstage').forEach((b) => b.addEventListener('click', () => { const o = !b.classList.contains('is-open'); $$('.fstage').forEach((x) => { x.classList.toggle('is-open', o && x === b); x.setAttribute('aria-expanded', o && x === b); }); }));
      const render = () => {
        $$('.dcol').forEach((c) => c.classList.toggle('is-lit', state.stage === 'experiment'));
        $('.claim').classList.toggle('is-lit', state.stage === 'hypothesis');
        $('[data-masks]').classList.toggle('is-lit', state.stage === 'experiment');
        $$('.fstage').forEach((b) => b.classList.toggle('is-lit', state.panel === 'funnel' && b.dataset.stage === state.stage));
        const abuse = $('[data-abuse]'); if (abuse) abuse.classList.toggle('is-lit', state.detail === 'abuse');
        $$('.reality__stage').forEach((el) => el.classList.toggle('is-current', state.panel === 'reality' && el.dataset.rstage === state.stage));
        tag.classList.toggle('is-hidden', !(state.panel === 'funnel' && state.stage === 'scale'));
      };
      render();
      return {
        onStep(h) {
          if (h.panel !== state.panel) setPanel(h.panel);
          state.stage = h.stage; state.detail = h.detail;
          if (h.panel === 'funnel') openStage(h.stage);
          render();
        }
      };
    }
  };

  // ================================================================ ACTIONS & QUIZ
  MX.visuals.actions = {
    init(wrap) {
      const C = D.copy, T = VC.actions;
      const cards = C.actions.map((a, i) => `<article class="action-card" data-action="${a.id}"><div class="action-card__num">0${i + 1}</div><h3 class="action-card__title">${esc(a.title)}</h3><p class="action-card__lead">${esc(a.lead)}</p><div class="action-card__body"><p>${MX.md(a.body)}</p></div>${a.steps && a.steps.length ? `<ol>${a.steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ol>` : ''}${a.links ? `<div class="link-list">${a.links.map((l) => `<div class="link-row"><a href="${esc(l.url)}" target="_blank" rel="noopener noreferrer"><span>${esc(l.label)}</span><span class="link-arrow" aria-hidden="true">↗</span></a>${MX.citeLinks([l.key])}</div>`).join('')}</div>` : ''}</article>`).join('');
      const quiz = C.quiz;
      wrap.innerHTML = `<div class="actions">${cards}</div>
        <section class="quiz" id="quiz" aria-labelledby="quiz-title">
          <div class="quiz__intro"><h3 id="quiz-title">${esc(quiz.title)}</h3><p>${esc(quiz.intro)}</p><div class="quiz__progress" data-progress aria-hidden="true">${quiz.questions.map(() => '<i></i>').join('')}</div></div>
          <div class="quiz__stage" data-stage></div>
        </section>`;
      const $ = (s) => MX.$(s, wrap);
      const stage = $('[data-stage]'), prog = MX.$$('.quiz__progress i', wrap);
      let qi = 0, score = 0, answered = false;
      const show = () => {
        answered = false;
        if (qi >= quiz.questions.length) {
          const hi = score === quiz.questions.length, mid = score === quiz.questions.length - 1;
          stage.innerHTML = `<div class="quiz__score"><div class="n">${score}/3</div><p><b>${esc(T.scoreLead)} ${esc(hi ? T.scoreHigh : mid ? T.scoreMid : T.scoreLow)}</b></p><button class="btn btn--primary" type="button" data-retry>${esc(quiz.retake)}</button></div>`;
          $('[data-retry]').addEventListener('click', () => { qi = 0; score = 0; show(); });
          prog.forEach((p) => p.className = '');
          return;
        }
        const q = quiz.questions[qi];
        prog.forEach((p, i) => { p.className = i < qi ? 'is-done' : i === qi ? 'is-now' : ''; });
        stage.innerHTML = `<p class="quiz__prompt">${esc(q.prompt)}</p><div class="quiz__options">${q.options.map((o, j) => `<button class="opt" type="button" data-opt="${o.id}"><span class="opt__key">${'ABCD'[j]}</span><span>${esc(o.text)}</span></button>`).join('')}</div><div class="quiz__feedback" data-fb></div><div class="quiz__nav"><button class="btn btn--primary" type="button" data-next hidden>${esc(quiz.next)}</button></div>`;
        MX.$$('.opt', stage).forEach((b) => b.addEventListener('click', () => {
          if (answered) return; answered = true;
          const opt = q.options.find((o) => o.id === b.dataset.opt), ok = opt.correct === true;
          if (ok) score++;
          MX.$$('.opt', stage).forEach((x) => { const o = q.options.find((z) => z.id === x.dataset.opt); x.classList.toggle('is-correct', o.correct === true); x.classList.toggle('is-wrong', x === b && !ok); x.classList.toggle('is-dim', !(o.correct || x === b)); x.disabled = true; });
          const fb = $('[data-fb]'); fb.innerHTML = `<b>${ok ? T.correct : T.wrong}</b>${MX.md(q.explain)}`; fb.classList.add('is-on');
          const next = $('[data-next]'); next.hidden = false; next.textContent = esc(quiz.next);
          next.focus();
          next.addEventListener('click', () => { qi++; show(); });
        }));
      };
      show();
      return {};
    }
  };
})(window.MX);
