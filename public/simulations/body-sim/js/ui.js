'use strict';
/* ui.js — DOM: system chips, scenario presets, parameter sliders, live
   vitals, anatomy atlas, tooltip, detail modal, help. All content is
   generated from the registry — no per-system code. */

function esc(s) {
  return String(s == null ? '' : s)
    .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;').replaceAll("'", '&#39;');
}

const KIND_LABEL = {
  organ: 'organ', nodegroup: 'lymph nodes', artery: 'artery', vein: 'vein',
  lymph: 'lymph vessel', air: 'airway', urine: 'urine flow', chyme: 'digestive tract',
  nerve: 'nerve', skin: 'body surface',
};

class UI {
  constructor(app) {
    this.app = app;
    this.dom = {};
    this.statEls = new Map();   /* vitals: key → {v, card} */
    this.modalEls = new Map();  /* modal live grid */
    this.modalTab = 'overview';
    this.modalId = null;
    this.lastHoverId = null;
    this.tipFor = null;
    this.warnKeys = '';
    for (const id of ['sim', 'topbar', 'sysbar', 'sc-group', 'btn-pause', 'btn-reset', 'speed', 'speed-label',
      'time-label', 'hr-chip', 'btn-zoom-out', 'btn-zoom-in', 'btn-fit', 'tg-labels', 'tg-particles',
      'btn-atlas', 'btn-sound', 'btn-shot', 'btn-help', 'vitals', 'v-head', 'v-warnings', 'v-toggle', 'v-body',
      'v-sliders', 'v-stats', 'atlas', 'a-close', 'a-search', 'a-list', 'tooltip', 'modal-overlay',
      'help-overlay', 'help-close', 'sound-panel', 'sp-close', 'snd-mute', 'snd-mute-label',
      'snd-master', 'snd-master-v', 'snd-heart-on', 'snd-heart-on-label', 'snd-heart', 'snd-heart-v',
      'snd-amb-on', 'snd-amb-on-label', 'snd-amb', 'snd-amb-v', 'snd-ui-on', 'snd-ui-on-label',
      'snd-ui', 'snd-ui-v']) {
      this.dom[id] = document.getElementById(id);
    }
  }

  /* ── one-time setup ── */
  init() {
    const app = this.app;
    this.buildChips();
    this.buildScenarios();
    this.buildSliders();
    this.bindControls();
    this.buildAtlas();
    this.refreshStats();

    /* global error toast */
    window.addEventListener('error', (e) => {
      if (!this._errShown) { this._errShown = true; this.toast('⚠ ' + (e.message || 'Something went wrong')); }
    });
  }

  bindControls() {
    const app = this.app, d = this.dom;
    const bindToggle = (btnId, key) => {
      d[btnId].addEventListener('click', () => {
        app.opts[key] = !app.opts[key];
        d[btnId].classList.toggle('active', app.opts[key]);
        app.saveSettings();
      });
    };
    bindToggle('tg-labels', 'labels');
    bindToggle('tg-particles', 'particles');

    d['btn-pause'].addEventListener('click', () => app.togglePause());
    d['btn-reset'].addEventListener('click', () => app.resetSim());
    d['btn-fit'].addEventListener('click', () => app.fit());
    d['btn-zoom-in'].addEventListener('click', () => app.zoomAt(W() / 2, H() / 2, 1.3));
    d['btn-zoom-out'].addEventListener('click', () => app.zoomAt(W() / 2, H() / 2, 1 / 1.3));
    d.speed.addEventListener('input', () => app.setSpeed(+d.speed.value));
    d['btn-atlas'].addEventListener('click', () => app.toggleAtlas());
    d['a-close'].addEventListener('click', () => app.toggleAtlas(false));
    d['a-search'].addEventListener('input', () => this.buildAtlas());
    d['btn-sound'].addEventListener('click', () => this.toggleSoundPanel());
    d['sp-close'].addEventListener('click', () => this.toggleSoundPanel(false));
    d['btn-help'].addEventListener('click', () => this.toggleHelp(true));
    d['help-close'].addEventListener('click', () => this.toggleHelp(false));
    d['help-overlay'].addEventListener('click', (e) => { if (e.target === d['help-overlay']) this.toggleHelp(false); });
    d['btn-shot'].addEventListener('click', () => this.screenshot());
    d['modal-overlay'].addEventListener('click', (e) => { if (e.target === d['modal-overlay']) this.closeModal(); });
    d['v-toggle'].addEventListener('click', () => {
      const c = d.vitals.classList.toggle('collapsed');
      d['v-toggle'].textContent = c ? '▸' : '▾';
      app.settings.vitalsCollapsed = c;
      app.saveSettings();
    });
  }

  /* ── system chips (the 11 major systems) ── */
  buildChips() {
    const app = this.app;
    this.dom.sysbar.innerHTML = window.BodyData.CATALOG.map(c => {
      const def = window.BodyData.SYSTEMS[c.id];
      if (!def) return '';
      const on = app.activeSystems.has(c.id);
      const avail = !!def.available;
      return `<button class="chip ${avail ? (on ? 'active' : '') : 'locked'}" id="chip-${c.id}"
        data-sys="${c.id}" title="${esc(def.name)} — ${esc(def.blurb || '')}${avail ? '' : ' (coming soon)'}"
        ${avail ? '' : 'disabled'}>
        <span class="chip-ic">${c.icon}</span><span class="chip-nm">${esc(c.name)}</span>
        <span class="chip-dot" style="background:${c.color}"></span>${avail ? '' : '<span class="chip-lock">🔒</span>'}
      </button>`;
    }).join('');
    this.dom.sysbar.querySelectorAll('.chip[data-sys]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.sys;
        const def = window.BodyData.SYSTEMS[id];
        if (!def.available) { this.toast('🔒 ' + def.name + ' — coming soon. See README for the extension contract.'); return; }
        app.toggleSystem(id);
      });
    });
  }

  /* ── scenario preset buttons ── */
  buildScenarios() {
    const app = this.app;
    this.dom['sc-group'].innerHTML = Object.entries(SCENARIOS).map(([id, sc]) =>
      `<button class="btn sc" id="sc-${id}" data-sc="${id}" title="${esc(sc.desc)}">${sc.icon} ${esc(sc.name)}</button>`
    ).join('');
    this.dom['sc-group'].querySelectorAll('.sc').forEach(btn => {
      btn.addEventListener('click', () => app.setScenario(btn.dataset.sc));
    });
    this.scenarioActive(app.engine.scenario);
  }

  scenarioActive(id) {
    this.dom['sc-group'].querySelectorAll('.sc').forEach(b =>
      b.classList.toggle('active', b.dataset.sc === id));
  }

  /* ── parameter sliders (body + active systems) ── */
  buildSliders() {
    const app = this.app, engine = app.engine;
    this.dom['v-sliders'].innerHTML = engine.paramDefs().map(g =>
      `<div class="pgroup">
        <div class="pg-head"><span>${g.icon} ${esc(g.group)}</span></div>
        ${g.defs.map(p => {
          const isPct = p.unit === '%';
          const v = engine.getParam(p.key);
          return `<div class="prow" title="${esc(p.desc || '')}">
            <label>${esc(p.label)}</label>
            <input type="range" data-pkey="${p.key}" min="${p.min}" max="${p.max}" step="${p.step}" value="${v}">
            <span class="pval" data-pv="${p.key}">${this.fmtParam(p, v)}</span>
          </div>`;
        }).join('')}
      </div>`).join('');

    this.dom['v-sliders'].querySelectorAll('input[data-pkey]').forEach(inp => {
      inp.addEventListener('input', () => {
        const key = inp.dataset.pkey;
        const p = this.findParam(key);
        const v = +inp.value;
        this.app.setParam(key, v);
        this.dom['v-sliders'].querySelector(`[data-pv="${key}"]`).textContent = this.fmtParam(p, v);
        if (p.unit === '%') this.app.customizeScenario(); /* manual body tweak leaves the preset */
      });
    });
  }

  /* reflect engine params back onto slider positions (scenario changed) */
  syncSliders() {
    this.dom['v-sliders'].querySelectorAll('input[data-pkey]').forEach(inp => {
      const v = this.app.engine.getParam(inp.dataset.pkey);
      inp.value = v;
      const p = this.findParam(inp.dataset.pkey);
      this.dom['v-sliders'].querySelector(`[data-pv="${inp.dataset.pkey}"]`).textContent = this.fmtParam(p, v);
    });
  }

  findParam(key) {
    for (const g of this.app.engine.paramDefs()) {
      const p = g.defs.find(p => p.key === key);
      if (p) return p;
    }
    return { unit: '' };
  }

  fmtParam(p, v) {
    return p.unit === '%' ? Math.round(v * 100) + '%' : (+v).toFixed(2) + (p.unit || '');
  }

  /* ── live vitals cards ── */
  refreshStats() {
    const groups = this.app.engine.statsAll();
    this.statEls.clear();
    if (!groups.length) {
      this.dom['v-stats'].innerHTML = '<div class="v-empty">No systems active — enable one from the chips above.</div>';
      return;
    }
    this.dom['v-stats'].innerHTML = groups.map(g =>
      `<div class="v-group">
        <div class="v-ghead"><span class="dot" style="background:${g.def.color}"></span>${g.def.icon} ${esc(g.def.short)}</div>
        <div class="stat-grid">
          ${g.rows.map(r => `
            <div class="stat" data-st="${g.sysId}.${r.k}">
              <div class="stat-k">${esc(r.label)}</div>
              <div class="stat-v" data-sk="${g.sysId}.${r.k}">${esc(r.text)}</div>
              <div class="stat-n">${esc(r.sub || '')}</div>
            </div>`).join('')}
        </div>
      </div>`).join('');
    for (const g of groups) for (const r of g.rows) {
      const v = this.dom['v-stats'].querySelector(`[data-sk="${g.sysId}.${r.k}"]`);
      const card = this.dom['v-stats'].querySelector(`[data-st="${g.sysId}.${r.k}"]`);
      if (v) this.statEls.set(g.sysId + '.' + r.k, { v, card });
    }
  }

  /* ── anatomy atlas (right slide-in) ── */
  buildAtlas() {
    const app = this.app;
    const q = (this.dom['a-search'].value || '').trim().toLowerCase();
    let html = '';
    for (const c of window.BodyData.CATALOG) {
      const def = window.BodyData.SYSTEMS[c.id];
      if (!def) continue;
      const avail = !!def.available;
      const on = app.activeSystems.has(c.id);
      const anat = def.anatomy || {};
      const structs = [
        ...(anat.organs || []).map(o => ({ id: c.id + ':' + o.id, name: o.name, kind: o.draw, desc: o.desc, color: o.color })),
        ...(anat.flows || []).map(f => ({ id: c.id + ':' + f.id, name: f.name, kind: f.kind, desc: f.desc, color: KIND_STYLE[f.kind] ? KIND_STYLE[f.kind].core : c.color })),
      ].filter(s => !q || s.name.toLowerCase().includes(q) || (s.desc || '').toLowerCase().includes(q) || c.name.toLowerCase().includes(q));
      if (q && !structs.length) continue;
      html += `<div class="a-sys ${avail ? '' : 'na'}">
        <div class="a-sys-head">
          <span class="a-sys-ic">${c.icon}</span>
          <span class="a-sys-nm">${esc(c.name)}${avail ? '' : ' <span class="chip-lock">🔒</span>'}</span>
          ${avail ? `<button class="btn mini ${on ? 'active' : ''}" data-tsys="${c.id}">${on ? 'ON' : 'OFF'}</button>` : ''}
        </div>
        ${structs.map(s => `
          <div class="a-row ${avail ? '' : 'na'}" data-sel="${avail ? s.id : ''}" title="${esc(s.desc || s.name)}">
            <span class="a-dot" style="background:${s.color}"></span>
            <span class="a-nm">${esc(s.name)}</span>
            <span class="a-kind">${KIND_LABEL[s.kind] || s.kind}</span>
          </div>`).join('')}
      </div>`;
    }
    this.dom['a-list'].innerHTML = html || '<div class="v-empty">No matches.</div>';

    this.dom['a-list'].querySelectorAll('[data-sel]').forEach(row => {
      row.addEventListener('click', () => {
        if (!row.dataset.sel) { this.toast('🔒 This system is not simulated yet.'); return; }
        this.app.select(row.dataset.sel);
        this.openModal(row.dataset.sel);
      });
    });
    this.dom['a-list'].querySelectorAll('[data-tsys]').forEach(btn => {
      btn.addEventListener('click', () => this.app.toggleSystem(btn.dataset.tsys));
    });
  }

  /* ── tooltip ── */
  showTip(mx, my, html) {
    const t = this.dom.tooltip;
    t.innerHTML = html;
    t.classList.remove('hidden');
    const r = t.getBoundingClientRect();
    let x = mx + 16, y = my + 20;
    if (x + r.width + 10 > window.innerWidth) x = mx - r.width - 14;
    if (y + r.height + 10 > window.innerHeight) y = my - r.height - 12;
    t.style.left = x + 'px';
    t.style.top = y + 'px';
  }
  hideTip() {
    this.dom.tooltip.classList.add('hidden');
    this.tipFor = null;
  }

  tipHtml(id) {
    const [sysId, structId] = id.split(':');
    const def = window.BodyData.SYSTEMS[sysId];
    if (!def) return '';
    const o = (def.anatomy.organs || []).find(x => x.id === structId);
    const f = (def.anatomy.flows || []).find(x => x.id === structId);
    const s = o || f;
    if (!s) return '';
    const kind = o ? (KIND_LABEL[o.draw] || 'organ') : KIND_LABEL[f.kind];
    return `<div class="tip">
      <div class="tip-t"><span class="dot" style="background:${def.color}"></span><b>${esc(s.name)}</b>
        <span class="badge">${esc(def.short)}</span><span class="badge dim">${kind}</span></div>
      <div class="tip-d">${esc(Fmt.firstSentence(s.desc || def.blurb))}</div>
    </div>`;
  }

  /* ── detail modal (structure or whole system) ── */
  openModal(id) {
    const app = this.app;
    this.modalId = id;
    app.selectedId = id;
    this.modalEls.clear();
    const [sysId, structId] = id.split(':');
    const def = window.BodyData.SYSTEMS[sysId];
    if (!def) return;
    const o = (def.anatomy.organs || []).find(x => x.id === structId);
    const f = (def.anatomy.flows || []).find(x => x.id === structId);
    if (o || f) this._openStructModal(def, o, f);
    else this._openSystemModal(def);
    this.dom['modal-overlay'].classList.remove('hidden');
  }

  closeModal() {
    this.dom['modal-overlay'].classList.add('hidden');
    this.modalId = null;
    this.modalEls.clear();
    this.app.saveSettings();
  }

  _head(icon, title, sub, color) {
    return `<div class="modal-head">
      <span class="logo" style="filter:none">${icon}</span>
      <div class="modal-title"><h2>${esc(title)}</h2><div class="modal-sub">
        <span class="dot" style="background:${color}"></span> ${esc(sub)}</div></div>
      <div class="modal-nav"><button class="btn icon" id="m-close" title="Close (Esc)">✕</button></div>
    </div>`;
  }

  _openStructModal(def, o, f) {
    const s = o || f;
    const kind = o ? (KIND_LABEL[o.draw] || 'organ') : KIND_LABEL[f.kind];
    const tab = this.modalTab;
    const flowNote = f && f.kind
      ? (f.kind === 'artery' ? 'Carries oxygen-rich blood from the heart.'
        : f.kind === 'vein' ? 'Returns oxygen-poor blood to the heart.'
        : f.kind === 'air' ? 'Conducts air between the outside world and the alveoli.'
        : f.kind === 'nerve' ? 'Carries signals to and from the central nervous system.'
        : f.kind === 'urine' ? 'Ferrying urine toward the bladder.'
        : f.kind === 'chyme' ? 'Food in transit — moved along by peristaltic waves.'
        : 'Carries lymph slowly toward the subclavian veins.')
      : '';
    let body = '';
    if (tab === 'live') {
      body = `${this._statGridHtml(def.id, 'mv')}
        <p class="muted small">Simplified educational model — first-order dynamics, not clinical values.</p>`;
    } else if (tab === 'facts') {
      const sf = s.facts || null;
      const src = sf ? 'About this structure' : `About the ${def.short} system`;
      body = `<h3 class="sect">${src}</h3>
        <table class="help-table">${Object.entries(sf || (def.info || {}).facts || {}).map(([k, v]) =>
          `<tr><td>${esc(k)}</td><td>${esc(v)}</td></tr>`).join('')}</table>
        <h3 class="sect">Fun facts</h3>
        <ul class="facts">${((s.funFacts || (def.info || {}).funFacts || [])).map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;
    } else {
      body = `<p>${esc(s.desc || '')}</p>
        ${s.details ? `<p>${esc(s.details)}</p>` : ''}
        ${flowNote ? `<p class="muted small">${flowNote}</p>` : ''}
        <h3 class="sect">Live readings — ${esc(def.short)}</h3>
        ${this._statGridHtml(def.id, 'mv')}`;
    }

    const tabs = `
      <div class="tabs">
        ${['overview', 'live', 'facts'].map(t =>
          `<button class="tab ${t === tab ? 'active' : ''}" data-tab="${t}">${t[0].toUpperCase() + t.slice(1)}</button>`).join('')}
      </div>`;

    this.dom['modal-overlay'].innerHTML =
      `<div class="modal">
        ${this._head(def.icon, s.name, `${def.name} · ${kind}`, def.color)}
        ${tabs}
        <div class="modal-body">${body}</div>
      </div>`;
    this.dom['modal-overlay'].querySelector('#m-close').addEventListener('click', () => this.closeModal());
    this.dom['modal-overlay'].querySelectorAll('.tab').forEach(b => {
      b.addEventListener('click', () => { this.modalTab = b.dataset.tab; this.openModal(this.modalId); });
    });
    this._collectModalStats(def.id, 'mv');
  }

  _openSystemModal(def) {
    const avail = !!def.available;
    const anat = def.anatomy || {};
    const tab = this.modalTab;
    let body = '';
    if (!avail) {
      body = `<p>${esc(def.blurb)}</p>
        <div class="badge dim">Not simulated yet — stub registered in js/systems/stubs.js</div>
        <h3 class="sect">Planned scope</h3>
        <ul class="facts">${(def.planned || []).map(p => `<li>${esc(p)}</li>`).join('')}</ul>`;
    } else if (tab === 'overview') {
      body = `<p class="lead">${esc(def.blurb)}</p>
        <p>${esc((def.info || {}).description || '')}</p>
        <h3 class="sect">Structures</h3>
        <div class="struct-list">
          ${(anat.organs || []).map(x => `<div class="a-row" data-sel2="${def.id + ':' + x.id}">
            <span class="a-dot" style="background:${x.color}"></span><span class="a-nm">${esc(x.name)}</span>
            <span class="a-kind">${KIND_LABEL[x.draw] || 'organ'}</span></div>`).join('')}
          ${(anat.flows || []).map(x => `<div class="a-row" data-sel2="${def.id + ':' + x.id}">
            <span class="a-dot" style="background:${KIND_STYLE[x.kind].core}"></span><span class="a-nm">${esc(x.name)}</span>
            <span class="a-kind">${KIND_LABEL[x.kind]}</span></div>`).join('')}
        </div>`;
    } else if (tab === 'live') {
      body = `${this._statGridHtml(def.id, 'mv')}
        <p class="muted small">Simplified educational model — first-order dynamics, not clinical values.</p>`;
    } else {
      body = `<h3 class="sect">Facts</h3>
        <table class="help-table">${Object.entries((def.info || {}).facts || {}).map(([k, v]) =>
          `<tr><td>${esc(k)}</td><td>${esc(v)}</td></tr>`).join('')}</table>
        <h3 class="sect">Fun facts</h3>
        <ul class="facts">${((def.info || {}).funFacts || []).map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;
    }

    const tabs = avail ? `
      <div class="tabs">
        ${['overview', 'live', 'facts'].map(t =>
          `<button class="tab ${t === tab ? 'active' : ''}" data-tab="${t}">${t[0].toUpperCase() + t.slice(1)}</button>`).join('')}
      </div>` : '';

    this.dom['modal-overlay'].innerHTML =
      `<div class="modal">
        ${this._head(def.icon, def.name, def.available ? def.blurb : 'Coming soon', def.color)}
        ${tabs}
        <div class="modal-body">${body}</div>
      </div>`;
    this.dom['modal-overlay'].querySelector('#m-close').addEventListener('click', () => this.closeModal());
    this.dom['modal-overlay'].querySelectorAll('.tab').forEach(b => {
      b.addEventListener('click', () => { this.modalTab = b.dataset.tab; this.openModal(def.id); });
    });
    this.dom['modal-overlay'].querySelectorAll('[data-sel2]').forEach(row => {
      row.addEventListener('click', () => this.openModal(row.dataset.sel2));
    });
    if (tab === 'live') this._collectModalStats(def.id, 'mv');
  }

  _statGridHtml(sysId, prefix) {
    const g = this.app.engine.statsAll().find(g => g.sysId === sysId);
    if (!g) return `<div class="v-empty">This system is not currently enabled.</div>`;
    return `<div class="stat-grid">
      ${g.rows.map(r => `
        <div class="stat" data-${prefix}st="${g.sysId}.${r.k}">
          <div class="stat-k">${esc(r.label)}</div>
          <div class="stat-v" data-${prefix}k="${g.sysId}.${r.k}">${esc(r.text)}</div>
          <div class="stat-n">${esc(r.sub || '')}</div>
        </div>`).join('')}
    </div>`;
  }

  _collectModalStats(sysId, prefix) {
    this.modalEls.clear();
    const g = this.app.engine.statsAll().find(g => g.sysId === sysId);
    if (!g) return;
    for (const r of g.rows) {
      const v = this.dom['modal-overlay'].querySelector(`[data-${prefix}k="${g.sysId}.${r.k}"]`);
      const card = this.dom['modal-overlay'].querySelector(`[data-${prefix}st="${g.sysId}.${r.k}"]`);
      if (v) this.modalEls.set(g.sysId + '.' + r.k, { v, card });
    }
  }

  /* ── help overlay ── */
  toggleHelp(show) {
    this.dom['help-overlay'].classList.toggle('hidden', !show);
  }

  /* ── sound panel ── */
  toggleSoundPanel(show) {
    const want = show !== undefined ? show : this.dom['sound-panel'].classList.contains('hidden');
    this.dom['sound-panel'].classList.toggle('hidden', !want);
    if (want) this.syncSoundPanel();
  }

  syncSoundPanel() {
    const d = this.dom;
    d['snd-mute'].checked = Sound.muted;
    d['snd-mute-label'].textContent = Sound.muted ? 'muted' : 'on';
    d['btn-sound'].textContent = Sound.muted ? '🔇' : (Sound.flags.heartbeat || Sound.flags.ambient || Sound.flags.ui ? '🔊' : '🔇');
    for (const [key, sliderId, labelId] of [
      ['master', 'snd-master', 'snd-master-v'],
      ['heart', 'snd-heart', 'snd-heart-v'],
      ['ambient', 'snd-amb', 'snd-amb-v'],
      ['ui', 'snd-ui', 'snd-ui-v']]) {
      d[sliderId].value = Math.round(Sound.volumes[key] * 100);
      d[labelId].textContent = Math.round(Sound.volumes[key] * 100) + '%';
    }
    const flagMap = [['heartbeat', 'snd-heart-on', 'snd-heart-on-label'],
      ['ambient', 'snd-amb-on', 'snd-amb-on-label'], ['ui', 'snd-ui-on', 'snd-ui-on-label']];
    for (const [flag, cbId, labelId] of flagMap) {
      d[cbId].checked = Sound.flags[flag];
      d[labelId].textContent = Sound.flags[flag] ? 'on' : 'off';
    }
  }

  bindSoundPanel() {
    const app = this.app, d = this.dom;
    const commit = () => { app.settings.sound = { muted: Sound.muted, volumes: { ...Sound.volumes }, flags: { ...Sound.flags } }; app.saveSettings(); };
    d['snd-mute'].addEventListener('change', () => { Sound.setMuted(d['snd-mute'].checked); this.syncSoundPanel(); commit(); });
    for (const [key, sliderId, labelId] of [
      ['master', 'snd-master', 'snd-master-v'],
      ['heart', 'snd-heart', 'snd-heart-v'],
      ['ambient', 'snd-amb', 'snd-amb-v'],
      ['ui', 'snd-ui', 'snd-ui-v']]) {
      d[sliderId].addEventListener('input', () => {
        Sound.setVolume(key, +d[sliderId].value / 100);
        d[labelId].textContent = d[sliderId].value + '%';
        commit();
      });
    }
    const flagMap = [['heartbeat', 'snd-heart-on', 'snd-heart-on-label'],
      ['ambient', 'snd-amb-on', 'snd-amb-on-label'], ['ui', 'snd-ui-on', 'snd-ui-on-label']];
    for (const [flag, cbId, labelId] of flagMap) {
      d[cbId].addEventListener('change', () => {
        Sound.setFlag(flag, d[cbId].checked);
        this.syncSoundPanel();
        commit();
      });
    }
  }

  /* ── screenshot ── */
  screenshot() {
    const c = this.dom.sim;
    c.toBlob(b => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(b);
      a.download = 'corpus-' + Date.now() + '.png';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    });
  }

  /* ── transient toast ── */
  toast(msg) {
    let t = document.getElementById('toast');
    if (!t) {
      t = document.createElement('div');
      t.id = 'toast';
      document.body.appendChild(t);
    }
    t.textContent = msg;
    t.classList.remove('hidden');
    t.classList.add('show');
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => {
      t.classList.remove('show');
      setTimeout(() => t.classList.add('hidden'), 300);
    }, 2600);
  }

  /* ══ per-frame updates ══ */
  tick(mx, my) {
    const app = this.app, engine = app.engine, env = engine.env;

    /* topbar live labels */
    this.dom['time-label'].textContent = Fmt.clock(engine.t);
    this.dom['hr-chip'].textContent = '♥ ' + Math.round(env.hr) + ' bpm';
    this.dom['hr-chip'].classList.toggle('fast', env.hr > 100);
    this.dom['speed-label'].textContent = '×' + app.speed.toFixed(1);

    /* tooltip */
    if (app.hoverId && app.mouse.over) {
      if (app.hoverId !== this.tipFor) {
        this.tipFor = app.hoverId;
        this._tipHtml = this.tipHtml(app.hoverId);
      }
      if (this._tipHtml) this.showTip(mx, my, this._tipHtml);
    } else if (this.tipFor !== null) {
      this.hideTip();
    }

    /* vitals cards */
    for (const [key, els] of this.statEls) {
      const row = this.findRow(key);
      if (!row) continue;
      els.v.textContent = row.text;
      els.card.classList.toggle('warn', row.level === 1);
      els.card.classList.toggle('alarm', row.level >= 2);
    }
    if (this.modalId) {
      for (const [key, els] of this.modalEls) {
        const row = this.findRow(key);
        if (!row) continue;
        els.v.textContent = row.text;
        els.card.classList.toggle('warn', row.level === 1);
        els.card.classList.toggle('alarm', row.level >= 2);
      }
    }

    /* warning chips */
    this.updateWarnings();
  }

  findRow(key) {
    const [sysId, k] = key.split('.');
    const g = this.app.engine.statsAll().find(g => g.sysId === sysId);
    return g ? g.rows.find(r => r.k === k) : null;
  }

  updateWarnings() {
    const env = this.app.engine.env;
    const flags = [];
    if (env.hr > 140) flags.push(['Tachycardia', 2]);
    else if (env.hr > 105) flags.push(['Tachycardia', 1]);
    if (env.hr < 50) flags.push(['Bradycardia', 1]);
    if (env.sysBP > 145) flags.push(['Hypertension', 1]);
    if (env.sysBP < 85) flags.push(['Hypotension', env.sysBP < 70 ? 2 : 1]);
    if (env.o2 < 92) flags.push(['Hypoxia', env.o2 < 85 ? 2 : 1]);
    if (env.bloodVol < 4.5) flags.push(['Hypovolemia', env.bloodVol < 3.8 ? 2 : 1]);
    if (env.coreTemp > 38) flags.push(['Fever', env.coreTemp > 38.8 ? 2 : 1]);
    if (env.coreTemp < 36) flags.push(['Hypothermia', 1]);
    if (env.infection > 15) flags.push(['Infection', env.infection > 45 ? 2 : 1]);
    if (env.interstitial > 0.12) flags.push([this.app.engine.isActive('lymphatic') ? 'Edema risk' : 'Edema — lymphatic off', env.interstitial > 0.3 ? 2 : 1]);

    const sig = flags.map(f => f[0] + f[1]).join(',');
    if (sig !== this.warnKeys) {
      this.warnKeys = sig;
      this.dom['v-warnings'].innerHTML = flags.slice(0, 4).map(([t, lvl]) =>
        `<span class="warnchip ${lvl >= 2 ? 'l2' : 'l1'}">${esc(t)}</span>`).join('');
    }
  }
}

/* small helpers shared by ui bindings */
function W() { return window.innerWidth; }
function H() { return window.innerHeight; }
