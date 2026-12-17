/* Layer C: visuals — hero, phylogenetic curve, Kindchenschema (morph + brain), AU12 face decoder. */
window.MX = window.MX || {};
(function (MX) {
  'use strict';
  const D = MX.data;
  const VC = D.copy.visualCopy;
  MX.visuals = MX.visuals || {};
  const esc = MX.esc;

  // ================================================================ HERO
  MX.buildHero = function () {
    const H = D.copy.hero;
    const fig = 'figure/hero-portrait';
    return `<header class="hero" id="hero">
      <div class="shell hero__grid">
        <div class="hero__copy">
          <p class="kicker hero__kicker">${esc(H.kicker)}</p>
          <h1 class="hero__title">${esc(H.title)}</h1>
          <p class="hero__lede">${esc(H.lede)}</p>
          <p class="hero__body">${MX.md(H.body)}</p>
        </div>
        <div class="hero__side">
          <figure class="hero__figure" aria-label="${esc(MX.asset(fig).alt)}">
            <div class="hero__portrait">${MX.illustrate(fig)}</div>
            <svg class="hero__telemetry" viewBox="0 0 200 200" aria-hidden="true">
              <circle cx="79" cy="97" r="17"/><circle cx="121" cy="97" r="17"/>
              <path class="dash" d="M96 97h8"/>
              <path class="thin" d="M138 97h30"/>
              <path class="leader" d="M62 92L4 34"/>
              <path d="M42 92C42 50 68 20 100 20C132 20 158 50 158 92"/>
            </svg>
            <svg class="hero__pulse" viewBox="0 0 200 200" aria-hidden="true">
              <path class="pulse" d="M79 97C56 70 66 40 100 34C134 40 144 70 121 97"/>
              <path class="pulse" d="M100 34C100 62 96 92 100 130C102 150 104 164 104 180"/>
              <path class="pulse" d="M79 97C70 122 62 148 62 174"/>
              <path class="pulse" d="M121 97C134 122 142 148 142 174"/>
              <g class="node"><circle cx="79" cy="97" r="2.6"/><circle cx="121" cy="97" r="2.6"/><circle cx="100" cy="34" r="2.6"/><circle cx="100" cy="130" r="2.6"/><circle cx="62" cy="174" r="2.6"/><circle cx="142" cy="174" r="2.6"/></g>
            </svg>
            ${H.labels.map((l) => `<div class="tel tel--${l.id}"><b>${esc(l.title)}</b><span>${esc(l.text)}</span></div>`).join('')}
            <div class="hero__hand">${MX.illustrate('figure/hand')}</div>
          </figure>
          <div class="hero__callout"><strong>${esc(H.calloutTitle)}</strong><p>${esc(H.callout)}</p><p>${MX.md(H.calloutDetail)}</p></div>
        </div>
      </div>
      <a class="hero__scroll" href="#${D.copy.sections[0].id}">${esc(MX.ui.scrollCue)}</a>
    </header>`;
  };
  MX.initHero = function () {
    const hero = document.getElementById('hero');
    if (!hero) return;
    let ticking = false;
    const update = () => { ticking = false; const h = hero.offsetHeight; const p = MX.clamp(window.scrollY / (h * 0.55), 0, 1); hero.style.setProperty('--hero-progress', p.toFixed(3)); };
    window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    update();
  };

  // ================================================================ EMPATHY CURVE
  MX.visuals.empathyCurve = {
    init(wrap) {
      const E = D.empathy, T = VC.empathy;
      const W = 720, H = 430, m = { l: 50, r: 20, t: 48, b: 40 }, iw = W - m.l - m.r, ih = H - m.t - m.b;
      const x = (t) => m.l + (t / E.domainMya[1]) * iw;
      const y = (v) => m.t + ih - ((v + 0.06) / 1.06) * ih;
      const f = (c, t) => c.model === 'quadratic' ? c.floor + (c.peak - c.floor) * Math.max(0, 1 - Math.pow(t / c.kneeMya, 2)) : c.floor + (c.peak - c.floor) * Math.max(0, 1 - t / c.kneeMya);
      const pathFor = (c) => { const pts = []; for (let t = 0; t <= E.domainMya[1]; t += 3) pts.push([x(t), y(f(c, t))]); return 'M' + pts.map((p) => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L'); };
      let s = '';
      E.bands.forEach((b) => { s += `<rect class="band band--${b.group}" x="${x(b.from).toFixed(1)}" y="${m.t}" width="${(x(b.to) - x(b.from)).toFixed(1)}" height="${ih}"/>`; });
      s += `<g class="grid">`; for (let v = 0; v <= 1.001; v += 0.25) s += `<line x1="${m.l}" x2="${W - m.r}" y1="${y(v)}" y2="${y(v)}"/>`; s += `</g>`;
      s += `<g class="axis"><line x1="${m.l}" x2="${W - m.r}" y1="${m.t + ih}" y2="${m.t + ih}"/><line x1="${m.l}" x2="${m.l}" y1="${m.t}" y2="${m.t + ih}"/>`;
      for (let t = 0; t <= E.domainMya[1]; t += 100) s += `<line x1="${x(t)}" x2="${x(t)}" y1="${m.t + ih}" y2="${m.t + ih + 5}"/><text class="mono" x="${x(t)}" y="${m.t + ih + 18}" text-anchor="middle">${t}</text>`;
      for (let v = 0; v <= 1.001; v += 0.25) s += `<text class="mono" x="${m.l - 8}" y="${y(v) + 4}" text-anchor="end">${v.toFixed(2).replace(/\.00$/, '')}</text>`;
      s += `</g>`;
      s += `<text class="axis-title" x="${m.l + iw / 2}" y="${H - 6}" text-anchor="middle">${esc(T.xLabel)}</text>`;
      s += `<text class="axis-title" transform="translate(14 ${m.t + ih / 2}) rotate(-90)" text-anchor="middle">${esc(T.yLabel)}</text>`;
      E.bands.forEach((b) => { s += `<text class="band-label" x="${(x(b.from) + 4).toFixed(1)}" y="${m.t + 13 * (b.row || 1)}">${esc(b.label)}</text>`; });
      const curves = [['adults', E.adults.curves], ['children', E.children.curves]];
      curves.forEach(([g, list]) => list.forEach((c) => { s += `<path class="curve curve--${c.metric}" data-group="${g}" data-metric="${c.metric}" d="${pathFor(c)}"/>`; }));
      E.adults.curves.forEach((c) => {
        s += `<line class="floor" data-floor="${c.metric}" x1="${x(c.kneeMya)}" x2="${W - m.r}" y1="${y(c.floor)}" y2="${y(c.floor)}"/>`;
        s += `<text class="floor-label" data-floor="${c.metric}" x="${W - m.r}" y="${y(c.floor) + 13}" text-anchor="end"></text>`;
      });
      E.markers.forEach((mk, i) => { s += `<g class="marker" data-m="${i}" data-group="${mk.group}"><line class="lead"/><circle r="3.8"/><text class="t-lab"></text></g>`; });
      s += `<text class="focus-label" x="${x(E.bands[0].to) + 8}" y="${m.t + ih - 10}">${esc(T.focusPrimates)}</text>`;
      s += `<g class="guide" data-guide><line y1="${m.t}" y2="${m.t + ih}"/><circle r="4" cy="0"/></g>`;
      wrap.innerHTML = MX.shell({
        name: 'empathy', title: T.title, sub: T.sub, steps: wrap.dataset.steps ? +wrap.dataset.steps : 0,
        tools: `<div class="seg" role="group" aria-label="Raters"><button class="seg__btn is-active" data-mode="adults" aria-pressed="true">${esc(T.adultsShort)}</button><button class="seg__btn" data-mode="children" aria-pressed="false">${esc(T.childrenShort)}</button></div>`,
        body: `<div class="chart"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(T.title)}">${s}</svg><div class="tooltip" data-tip></div></div>
          <div class="legend" data-legend><button class="legend__item seg-link is-on" data-series="empathy"><i class="swatch"></i>${esc(T.empathy)}</button><button class="legend__item seg-link is-on" data-series="compassion"><i class="swatch swatch--dash"></i>${esc(T.compassion)}</button><span class="legend__item"><i class="swatch swatch--hollow"></i>${esc(T.markerNote)}</span></div>
          <div class="stats" data-stats></div>`,
        footLeft: `<span class="tag tag--warn">${esc(T.reconstructed)}</span>`
      });
      const svg = MX.$('svg', wrap), tip = MX.$('[data-tip]', wrap);
      const state = { mode: 'adults', series: ['empathy'], floors: false, markers: false, focus: null };
      const place = (curve) => {
        // fan marker labels out with leader lines so crowded groups stay legible
        const activeSeries = E[state.mode].curves.filter((c) => state.series.includes(c.metric));
        const at = (px, fn) => { const t = ((px - m.l) / iw) * E.domainMya[1]; return fn(...activeSeries.map((c) => y(f(c, t)))); };
        const pts = E.markers.map((mk, i) => ({ i, mk, px: x(mk.mya), py: y(f(curve, mk.mya)) })).sort((p, q) => p.px - q.px);
        const groups = [];
        pts.forEach((p) => { const g = groups[groups.length - 1]; if (g && p.px - g[g.length - 1].px < 46) g.push(p); else groups.push([p]); });
        const setLabel = (p, lx, ly, anchor, lead) => {
          const g = MX.$('.marker[data-m="' + p.i + '"]', svg);
          const c = MX.$('circle', g); c.setAttribute('cx', p.px.toFixed(1)); c.setAttribute('cy', p.py.toFixed(1));
          const t = MX.$('text', g); t.setAttribute('x', lx.toFixed(1)); t.setAttribute('y', ly.toFixed(1)); t.setAttribute('text-anchor', anchor); t.textContent = p.mk.label;
          const l = MX.$('.lead', g);
          if (lead) { l.setAttribute('x1', lead[0].toFixed(1)); l.setAttribute('y1', lead[1].toFixed(1)); l.setAttribute('x2', p.px.toFixed(1)); l.setAttribute('y2', p.py.toFixed(1)); l.setAttribute('opacity', '0.55'); } else l.setAttribute('opacity', '0');
        };
        groups.forEach((g) => {
          if (g.length === 1) { const p = g[0]; setLabel(p, p.px + 7, p.py - 9, 'start', null); return; }
          const left = g[0].px, right = g[g.length - 1].px;
          const nearEdge = right > W - m.r - 130;
          const lx = nearEdge ? left - 10 : right + 10, anchor = nearEdge ? 'end' : 'start';
          const top = nearEdge ? at(lx, Math.min) - 12 - (g.length - 1) * 13 : at(lx, Math.max) + 17;
          g.forEach((p, j) => { const ly = top + j * 13; setLabel(p, lx, ly, anchor, [lx + (nearEdge ? 4 : -4), ly - 4, p.px, p.py]); });
        });
      };
      const render = () => {
        const active = E[state.mode];
        MX.$$('.curve', svg).forEach((p) => {
          const on = p.dataset.group === state.mode && state.series.includes(p.dataset.metric);
          p.classList.toggle('is-on', on);
          p.style.opacity = on ? 1 : 0;
        });
        MX.$$('.floor', svg).forEach((el) => { el.classList.toggle('is-on', state.mode === 'adults' && state.floors && state.series.includes(el.dataset.floor)); });
        const visFloors = state.mode === 'adults' && state.floors ? E.adults.curves.filter((cc) => state.series.includes(cc.metric)) : [];
        visFloors.forEach((cc, j) => {
          const el = MX.$('.floor-label[data-floor="' + cc.metric + '"]', svg), mya = cc.kneeMya % 1 ? cc.kneeMya.toFixed(1) : String(cc.kneeMya);
          el.textContent = (visFloors.length > 1 ? T.floorBoth : T.floorOne).replace('{metric}', cc.metric).replace('{mya}', mya);
          el.setAttribute('y', (visFloors.length > 1 ? y(Math.min(...visFloors.map((z) => z.floor))) + 8 + j * 13 : y(cc.floor) + 13).toFixed(1));
          el.classList.toggle('is-on', true);
        });
        const mkOn = state.markers;
        MX.$$('.marker', svg).forEach((g) => { g.classList.toggle('is-dim', !mkOn || (state.focus === 'primates' && g.dataset.group !== 'primate')); });
        place(active.curves[0]);
        MX.$('.focus-label', svg).classList.toggle('is-on', state.focus === 'primates');
        MX.$$('.seg__btn', wrap).forEach((b) => { const on = b.dataset.mode === state.mode; b.classList.toggle('is-active', on); b.setAttribute('aria-pressed', on); });
        MX.$$('[data-series]', wrap).forEach((b) => {
          const metric = b.dataset.series, allowed = state.mode === 'adults' || metric === 'empathy';
          b.classList.toggle('is-hidden', !allowed); b.classList.toggle('is-on', state.series.includes(metric)); b.disabled = !allowed;
        });
        const st = MX.$('[data-stats]', wrap);
        if (state.mode === 'adults') {
          st.innerHTML = `<div class="stat"><div class="stat__num">${MX.num(active.n)}</div><div class="stat__label">${esc(T.raters)}</div></div>
            <div class="stat"><div class="stat__num">${active.speciesCount}</div><div class="stat__label">${esc(T.species)}</div></div>
            <div class="stat"><div class="stat__num">r = ${active.correlation}</div><div class="stat__label">${esc(T.r)}</div></div>
            <div class="stat"><div class="stat__num">~611 / ~565</div><div class="stat__label">${esc(T.empathyFloor)} · ${esc(T.compassionFloor)}</div></div>`;
        } else {
          st.innerHTML = `<div class="stat"><div class="stat__num">${active.curves[0].floor}–${active.curves[0].peak}</div><div class="stat__label">${esc(T.childRange)}</div></div>
            <div class="stat"><div class="stat__num">${esc(T.linear)}</div><div class="stat__label">Scientific Reports, 2025</div></div>
            <div class="stat"><div class="stat__num">↑ age</div><div class="stat__label">${esc(T.ageNote)}</div></div>`;
        }
      };
      MX.$$('.seg__btn', wrap).forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.mode; if (state.mode === 'children') state.series = ['empathy']; else if (!state.series.includes('empathy')) state.series = ['empathy']; render(); }));
      MX.$$('[data-series]', wrap).forEach((b) => b.addEventListener('click', () => { const mtr = b.dataset.series; state.series = state.series.includes(mtr) ? state.series.filter((k) => k !== mtr) : state.series.concat(mtr); if (!state.series.length) state.series = [mtr]; render(); }));
      // scrub
      const guide = MX.$('[data-guide]', svg), gline = MX.$('line', guide), gdot = MX.$('circle', guide);
      const move = (ev) => {
        const p = MX.pointer(svg, ev);
        const t = MX.clamp((p.x - m.l) / iw, 0, 1) * E.domainMya[1];
        const px = x(t);
        guide.classList.add('is-on'); gline.setAttribute('x1', px); gline.setAttribute('x2', px); gdot.setAttribute('cx', px);
        const active = E[state.mode];
        const parts = active.curves.filter((c) => state.series.includes(c.metric)).map((c) => `<b>${esc(c.metric)}</b> ${f(c, t).toFixed(2)}`);
        let near = null, best = 34;
        if (state.markers) E.markers.forEach((mk) => { const d = Math.abs(x(mk.mya) - px); if (d < best) { best = d; near = mk; } });
        tip.innerHTML = `${near ? `<b>${esc(near.label)}</b> · ` : ''}${Math.round(t)} Mya<br>${parts.join(' · ')}`;
        const box = svg.getBoundingClientRect(); tip.style.left = ((p.x / W) * box.width) + 'px'; tip.style.top = ((p.y / H) * box.height) + 'px'; tip.classList.add('is-on');
        gdot.setAttribute('cy', y(f(active.curves[0], t)));
      };
      const leave = () => { guide.classList.remove('is-on'); tip.classList.remove('is-on'); };
      svg.addEventListener('pointermove', move); svg.addEventListener('pointerleave', leave);
      render();
      return { onStep(h) { Object.assign(state, h); render(); } };
    }
  };

  // ================================================================ KINDCHENSCHEMA
  MX.visuals.kindchen = {
    init(wrap) {
      const T = VC.kindchen, N = D.neuro;
      const order = ['figure/morph-infant-human', 'figure/morph-juvenile-monkey', 'figure/morph-adult-monkey', 'figure/morph-mandrill'];
      const heads = order.map((k) => { const a = MX.asset(k); const r = MX.art.schematicHead(a.params, { uid: k.replace(/\//g, '-'), label: a.alt }); return { key: k, label: a.params.label, svg: r.svg, metrics: r.metrics, extra: k.indexOf('mandrill') > -1 }; });
      const items = heads.map((h) => `<figure class="morph__item${h.extra ? ' is-extra' : ''}" data-head="${h.key}"><div class="morph__head">${h.svg}</div><figcaption class="morph__label">${esc(h.label)}</figcaption></figure>`).join('');
      const metrics = heads.map((h) => `<div class="metric${h.extra ? ' is-extra' : ''}" data-metric="${h.key}"><div class="metric__name">${esc(h.label)}</div>
        <div class="metric__row"><span><i class="swatch swatch--sky"></i>${esc(T.mEye)}</span><b>${h.metrics.eyeRatio.toFixed(3)}</b></div>
        <div class="metric__row"><span><i class="swatch"></i>${esc(T.mForehead)}</span><b>${h.metrics.forehead.toFixed(2)}</b></div>
        <div class="metric__row"><span><i class="swatch swatch--clay"></i>${esc(T.mMuzzle)}</span><b>${h.metrics.muzzle.toFixed(2)}</b></div></div>`).join('');
      const events = N.events.map((e) => `<button class="tl__event" type="button" data-ev="${e.id}" data-layer="${e.layer}" aria-expanded="false"><span class="tl__time">${esc(e.label)}</span><span class="tl__what"><b>${esc(e.region)}</b><span>${esc(e.stimulus)}</span><span class="tl__more">${MX.md(e.finding.replace(/\{\{cite:([a-z0-9-]+)\}\}/g, ''))} ${MX.citeLinks([e.cite])}</span></span></button>`).join('');
      wrap.innerHTML = MX.shell({
        name: 'kindchen', title: T.titleMorph, sub: T.subMorph, steps: +wrap.dataset.steps || 0,
        tools: `<div class="seg" role="group" aria-label="Kindchenschema panels"><button class="seg__btn is-active" data-panel="morph" aria-pressed="true">${esc(T.titleMorph)}</button><button class="seg__btn" data-panel="brain" aria-pressed="false">${esc(T.titleBrain)}</button></div>`,
        body: `<div class="panel is-current" data-panel="morph">
            <div class="morph__grid" data-grid>${items}</div>
            <div class="morph__metrics" data-metrics>${metrics}</div>
            <div class="morph__callout" data-callout><b>${esc(T.calloutDogs)}</b> ${esc(T.calloutMonkeys)}</div>
          </div>
          <div class="panel" data-panel="brain">
            <div class="brain"><div class="brain__svg">${MX.art.brainLateral({}, { label: MX.asset('figure/brain-lateral').alt })}</div>
            <div class="tl">
              <div class="tl__axis"><div class="tl__seg tl__seg--fast"><i class="tl__playhead" data-playhead></i><span class="tl__seg-label"><b>${esc(T.fast)}</b><span>${esc(T.fastSub)}</span></span></div><div class="tl__seg tl__seg--slow"><span class="tl__seg-label"><b>${esc(T.slow)}</b><span>${esc(T.slowSub)}</span></span></div></div>
              <div class="tl__events">${events}</div>
            </div></div>
          </div>`,
        footLeft: `<div class="morph__controls"><label class="slider slider--inline"><span class="slider__top"><b>${esc(T.guidesLabel)}</b><span class="slider__value" data-guides-val>0%</span></span><input type="range" min="0" max="100" value="0" data-guides aria-label="${esc(T.guidesLabel)}"></label><label class="switch"><input type="checkbox" data-mandrill><span class="switch__track"></span>${esc(T.mandrillLabel)}</label></div>`
      });
      const state = { panel: 'morph', guides: 0, mandrill: false, focus: null, play: false };
      const $ = (s) => MX.$(s, wrap), $$ = (s) => MX.$$(s, wrap);
      const title = $('.visual__title'), sub = $('.visual__sub');
      const guidesInput = $('[data-guides]'), guidesVal = $('[data-guides-val]');
      const morphFoot = $('.visual__foot'), playBtn = MX.el(`<button class="btn btn--sm" type="button" data-play><svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M4 2l9 6-9 6z"/></svg><span>${esc(T.play)}</span></button>`);
      morphFoot.firstElementChild.appendChild(playBtn);

      // brain regions
      const regions = $('[data-part="regions"]', wrap);
      const LABELS = { brainstem: [0, 14, 'middle'], visual: [-6, 14, 'end'], auditory: [6, 14, 'start'], reward: [0, -11, 'middle'], oxytocin: [4, 16, 'start'], sustained: [0, -10, 'middle'] };
      regions.innerHTML = N.events.filter((e) => e.id !== 'auditory').map((e) => {
        const b = e.brain, [dx, dy, anchor] = LABELS[e.id] || [0, 12, 'middle'];
        const name = { brainstem: 'Brainstem', visual: 'FFA · OFC', reward: 'Nucleus accumbens', oxytocin: 'VTA', sustained: 'dACC · rACC · PAG' }[e.id] || e.region;
        return `<g class="region-g" data-region="${e.id}"><circle class="region${b.deep ? ' region--deep' : ''}" cx="${b.x}" cy="${b.y}" r="${b.deep ? 9 : 7}"/><text class="region-label" x="${b.x + dx}" y="${b.y + dy}" text-anchor="${anchor}">${esc(name)}</text></g>`;
      }).join('');
      const lit = (ids) => {
        $$('.tl__event').forEach((b) => b.classList.toggle('is-lit', ids.includes(b.dataset.ev)));
        $$('.region-g').forEach((g) => g.querySelector('.region').classList.toggle('is-lit', ids.includes(g.dataset.region)) || g.querySelector('.region-label').classList.toggle('is-lit', ids.includes(g.dataset.region)));
      };
      const ORDER = ['brainstem', 'visual', 'auditory', 'reward', 'oxytocin', 'sustained'];
      const FOCUS = { brainstem: ['brainstem'], visual: ['brainstem', 'visual', 'auditory'], reward: ['brainstem', 'visual', 'auditory', 'reward', 'sustained'], oxytocin: ORDER };
      let raf = 0;
      const play = () => {
        cancelAnimationFrame(raf);
        const head = $('[data-playhead]'); const t0 = performance.now(), DUR = MX.reducedMotion() ? 10 : 5200;
        lit([]);
        const step = (now) => {
          const p = MX.clamp((now - t0) / DUR, 0, 1);
          const ms = p < 0.5 ? (p / 0.5) * 200 : 200; head.style.left = (p < 0.5 ? p / 0.5 * 100 : 100) + '%'; head.style.opacity = p < 0.6 ? 1 : 0;
          const ids = []; if (ms >= 50) ids.push('brainstem'); if (ms >= 130) ids.push('visual'); if (ms >= 140) ids.push('auditory');
          if (p >= 0.65) ids.push('reward', 'oxytocin'); if (p >= 0.85) ids.push('sustained');
          lit(ids);
          if (p < 1) raf = requestAnimationFrame(step); else playBtn.querySelector('span').textContent = T.replay;
        };
        raf = requestAnimationFrame(step);
      };
      playBtn.addEventListener('click', () => { play(); playBtn.querySelector('span').textContent = T.play; });
      $$('.tl__event').forEach((b) => b.addEventListener('click', () => { const open = b.classList.toggle('is-open'); b.setAttribute('aria-expanded', open); }));
      const setPanel = (p) => {
        state.panel = p;
        $$('.panel').forEach((el) => el.classList.toggle('is-current', el.dataset.panel === p));
        $$('.seg__btn', wrap).forEach((b) => { const on = b.dataset.panel === p; b.classList.toggle('is-active', on); b.setAttribute('aria-pressed', on); });
        title.textContent = p === 'morph' ? T.titleMorph : T.titleBrain; sub.textContent = p === 'morph' ? T.subMorph : T.subBrain;
        guidesInput.closest('.slider').classList.toggle('is-hidden', p !== 'morph'); $('[data-mandrill]').closest('.switch').classList.toggle('is-hidden', p !== 'morph'); playBtn.classList.toggle('is-hidden', p !== 'brain');
      };
      const setGuides = (v) => {
        state.guides = v; guidesInput.value = v; MX.rangeFill(guidesInput); guidesVal.textContent = v + '%';
        $$('.morph__guides').forEach((g) => { g.style.opacity = v / 100; g.classList.toggle('is-on', v >= 50); });
      };
      const setMandrill = (on) => {
        state.mandrill = on; $('[data-mandrill]').checked = on;
        $('[data-grid]').classList.toggle('is-four', on);
        $$('.is-extra').forEach((el) => { el.style.display = on ? '' : 'none'; });
        $('.morph__callout').classList.toggle('is-on', on);
      };
      $$('.seg__btn', wrap).forEach((b) => b.addEventListener('click', () => setPanel(b.dataset.panel)));
      guidesInput.addEventListener('input', () => setGuides(+guidesInput.value));
      $('[data-mandrill]').addEventListener('change', (e) => setMandrill(e.target.checked));
      setGuides(0); setMandrill(false); setPanel('morph');
      return {
        onStep(h) {
          if (h.panel && h.panel !== state.panel) setPanel(h.panel);
          if (h.panel === 'morph') { if (h.guides != null) setGuides(h.guides ? 100 : 0); if (h.mandrill != null && h.mandrill !== state.mandrill) setMandrill(h.mandrill); }
          if (h.panel === 'brain') {
            const ids = FOCUS[h.focus] || ORDER; lit(ids);
            $$('.tl__event').forEach((b) => b.classList.toggle('is-focus', b.dataset.ev === h.focus));
            if (h.play) { const f = $$('.tl__event').find((b) => b.dataset.ev === h.focus); if (f) f.scrollIntoView({ block: 'nearest' }); play(); }
          }
        }
      };
    }
  };

  // ================================================================ AU12 FACE DECODER
  MX.visuals.faces = {
    init(wrap) {
      const T = VC.faces, F = D.facs;
      const mac = MX.illustrate('figure/macaque-face', null, { uid: 'mac' });
      const hum = MX.illustrate('figure/human-face', null, { uid: 'hum' });
      wrap.innerHTML = MX.shell({
        name: 'faces', title: T.title, sub: T.sub, steps: +wrap.dataset.steps || 0,
        tools: `<div class="seg" role="group" aria-label="Faces panels"><button class="seg__btn is-active" data-panel="decoder" aria-pressed="true">${esc(T.decoderBtn)}</button><button class="seg__btn" data-panel="parallels" aria-pressed="false">${esc(T.parallelsBtn)}</button></div>`,
        body: `<div class="panel is-current" data-panel="decoder">
            <div class="faces__grid">
              <div class="face-card face-card--human"><div class="face-card__title"><b>${esc(T.human)}</b><span>AU12 · AU6</span></div><div class="face-card__face" data-face="human">${hum}</div><div class="face-card__verdict" data-verdict="human"></div></div>
              <div class="face-card face-card--macaque"><div class="face-card__title"><b>${esc(T.macaque)}</b><span>AU12</span></div><div class="face-card__face" data-face="macaque">${mac}</div><div class="face-card__verdict" data-verdict="macaque"></div></div>
            </div>
            <div class="faces__controls">
              <label class="slider"><span class="slider__top"><b>${esc(T.sliderLabel)}</b><span class="slider__value" data-t-val>0%</span></span><input type="range" min="0" max="100" value="0" data-t aria-label="${esc(T.sliderLabel)}"></label>
              <label class="switch"><input type="checkbox" data-au6 checked><span class="switch__track"></span>${esc(T.au6Label)}</label>
            </div>
          </div>
          <div class="panel" data-panel="parallels">
            <p class="hint">${esc(T.parallelsSub)}</p>
            <div class="chips">${F.behaviors.map((b) => `<div class="chip"><div class="chip__title">${esc(b.title)}</div><div class="chip__species">${esc(b.species)}</div><div class="chip__text">${esc(b.text)} ${MX.citeLinks([b.cite])}</div></div>`).join('')}</div>
          </div>`,
        footLeft: `<span class="tag tag--scope">${esc(F.au.code)} · ${esc(F.au.muscle)}</span>`
      });
      const $ = (s) => MX.$(s, wrap), $$ = (s) => MX.$$(s, wrap);
      const state = { t: 0, au6: true, panel: 'decoder' };
      const mSvg = MX.$('svg', $('[data-face="macaque"]')), hSvg = MX.$('svg', $('[data-face="human"]'));
      const tInput = $('[data-t]'), tVal = $('[data-t-val]'), au6 = $('[data-au6]');
      const title = $('.visual__title'), sub = $('.visual__sub');

      const render = () => {
        const t = state.t;
        // --- macaque: bared-teeth display (lips retracted horizontally, teeth clenched)
        const mg = MX.$('[data-part="mouth"]', mSvg), cx = +mg.dataset.cx, cy = +mg.dataset.cy, w = +mg.dataset.w;
        const W = w + 22 * t, hu = 1.4 + 5.5 * t, hl = 1.4 + 4.2 * t, y0 = cy - 3.5 * t;
        const mp = MX.$('[data-role="mouth"]', mSvg);
        mp.setAttribute('d', `M${(cx - W).toFixed(2)} ${y0.toFixed(2)}Q${cx} ${(y0 - 2 * hu).toFixed(2)} ${(cx + W).toFixed(2)} ${y0.toFixed(2)}Q${cx} ${(y0 + 2 * hl).toFixed(2)} ${(cx - W).toFixed(2)} ${y0.toFixed(2)}Z`);
        mp.setAttribute('fill', t > 0.12 ? '#f4efe5' : 'none');
        mp.setAttribute('stroke-width', (1.8 + 1.4 * t).toFixed(2));
        const tl = MX.$('[data-role="teethline"]', mSvg);
        tl.setAttribute('d', `M${(cx - W * 0.93).toFixed(2)} ${y0.toFixed(2)}Q${cx} ${(y0 + 1.2).toFixed(2)} ${(cx + W * 0.93).toFixed(2)} ${y0.toFixed(2)}`);
        tl.setAttribute('opacity', t > 0.12 ? '0.9' : '0');
        MX.$('[data-part="ears"]', mSvg).setAttribute('transform', `translate(100 100) scale(${(1 - 0.11 * t).toFixed(3)} ${(1 - 0.06 * t).toFixed(3)}) translate(-100 -100)`);
        $$('[data-eye]', mSvg).forEach((g) => { const ex = +g.dataset.cx, ey = +g.dataset.cy, k = 1 + 0.12 * t; g.setAttribute('transform', `translate(${ex} ${ey}) scale(${k.toFixed(3)}) translate(${-ex} ${-ey})`); });
        // --- human: smile (corners rise, mouth opens, upper teeth show)
        const hcx = 100, hcy = 132, hw = 13;
        const HW = hw + 10 * t, cY = hcy - 4.5 * t, depth = 2 + 8 * t, open = 9 * t;
        const hp = MX.$('[data-role="mouth"]', hSvg);
        hp.setAttribute('d', `M${(hcx - HW).toFixed(2)} ${cY.toFixed(2)}Q${hcx} ${(cY + 2 * depth).toFixed(2)} ${(hcx + HW).toFixed(2)} ${cY.toFixed(2)}Q${hcx} ${(cY + 2 * depth + 2 * open).toFixed(2)} ${(hcx - HW).toFixed(2)} ${cY.toFixed(2)}Z`);
        hp.setAttribute('fill', t > 0.12 ? '#5c2024' : 'none');
        const teeth = MX.$('[data-role="teeth"]', hSvg);
        teeth.setAttribute('d', `M${(hcx - HW * 0.86).toFixed(2)} ${(cY + depth * 0.5).toFixed(2)}Q${hcx} ${(cY + 2 * depth * 0.92).toFixed(2)} ${(hcx + HW * 0.86).toFixed(2)} ${(cY + depth * 0.5).toFixed(2)}Q${hcx} ${(cY + 2 * depth * 0.62).toFixed(2)} ${(hcx - HW * 0.86).toFixed(2)} ${(cY + depth * 0.5).toFixed(2)}Z`);
        teeth.setAttribute('opacity', t > 0.3 ? '1' : '0');
        const lidK = state.au6 ? 1 - 0.38 * t : 1 - 0.06 * t;
        $$('[data-eye]', hSvg).forEach((g) => { g.querySelector('ellipse').setAttribute('ry', (5.6 * lidK).toFixed(2)); });
        MX.$('[data-part="cheeks"]', hSvg).setAttribute('opacity', state.au6 ? (t * 0.9).toFixed(2) : '0');
        // --- verdicts
        const on = t >= F.au.threshold;
        const hv = $('[data-verdict="human"]');
        hv.innerHTML = !on ? `<b>${esc(T.neutral)}</b>` : state.au6
          ? `<b>${esc(F.au.human.label)}</b>${MX.md(F.au.human.withRelaxedFace)}`
          : `<b>${esc(F.au.human.withoutLabel)}</b>${esc(F.au.human.withoutRelaxedFace)}`;
        const mv = $('[data-verdict="macaque"]');
        mv.innerHTML = !on ? `<b>${esc(T.neutral)}</b>` : `<b>${esc(F.au.macaque.label)}</b>${esc(T.whatItMeans.replace('{m}', F.au.macaque.meaning))}<br><span class="as-read">${esc(T.whatViewersSee)}</span>`;
        tVal.textContent = T.threshold.replace('{p}', Math.round(t * 100));
        tInput.value = Math.round(t * 100); MX.rangeFill(tInput);
        au6.checked = state.au6;
      };
      const setPanel = (p) => {
        state.panel = p;
        $$('.panel').forEach((el) => el.classList.toggle('is-current', el.dataset.panel === p));
        $$('.seg__btn', wrap).forEach((b) => { const on = b.dataset.panel === p; b.classList.toggle('is-active', on); b.setAttribute('aria-pressed', on); });
        title.textContent = p === 'decoder' ? T.title : T.parallelsTitle; sub.textContent = p === 'decoder' ? T.sub : T.parallelsSub;
      };
      tInput.addEventListener('input', () => { state.t = +tInput.value / 100; render(); });
      au6.addEventListener('change', () => { state.au6 = au6.checked; render(); });
      $$('.seg__btn', wrap).forEach((b) => b.addEventListener('click', () => setPanel(b.dataset.panel)));
      render();
      return {
        onStep(h) {
          if (h.t != null && Math.abs(h.t - state.t) > 0.001) { state.t = h.t; render(); }
          if (h.au6 != null && h.au6 !== state.au6) { state.au6 = h.au6; render(); }
          setPanel(h.chips || h.panel === 'parallels' ? 'parallels' : 'decoder');
        }
      };
    }
  };
})(window.MX);
