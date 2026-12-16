'use strict';
/* ============================================================================
   ui.js — hover cards (tooltips), tabbed detail modal, glossary panel,
   top-bar controls, help overlay.
   ========================================================================== */

const TYPE_LABELS = {
  'star': 'Star', 'planet': 'Planet', 'dwarf-planet': 'Dwarf planet',
  'moon': 'Moon', 'comet': 'Comet',
};

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

class UI {
  constructor(app) {
    this.app = app;
    this.modal = { open: false, bodyId: null, tab: 'overview', timer: null };
    this._tipFor = null;
    this._lastDateStr = '';
    this.gScope = 'system';         // 'system' | 'all'
    this.gTypes = null;             // null = all, or Set of types
    this.gSearch = '';
    this.gSortKey = 'distance';
    this.gSortDir = 1;
  }

  $(id) { return document.getElementById(id); }

  init() {
    const ids = ['system-select', 'btn-today', 'btn-reverse', 'btn-pause', 'speed', 'speed-label',
      'date-label', 'tilt', 'btn-zoom-in', 'btn-zoom-out', 'btn-fit', 'tg-orbits', 'tg-labels',
      'tg-belts', 'tg-grid', 'tg-real', 'btn-glossary', 'g-close', 'g-search', 'g-sort', 'g-dir',
      'g-count', 'g-list', 'g-types', 'btn-shot', 'btn-help', 'help-overlay', 'help-close',
      'modal-overlay', 'tooltip', 'follow-chip', 'hud-hint', 'glossary', 'topbar'];
    this.dom = {};
    ids.forEach(i => { this.dom[i] = this.$(i); });

    // System selector
    for (const def of Object.values(window.SimData.SYSTEMS)) {
      const opt = document.createElement('option');
      opt.value = def.id;
      opt.textContent = def.name;
      this.dom['system-select'].appendChild(opt);
    }
    this.dom['system-select'].addEventListener('change', e => this.app.setSystem(e.target.value));

    // Time controls
    this.dom['btn-pause'].addEventListener('click', () => this.app.togglePause());
    this.dom['btn-reverse'].addEventListener('click', () => this.app.toggleReverse());
    this.dom['btn-today'].addEventListener('click', () => this.app.jumpToday());
    this.dom['speed'].addEventListener('input', e => {
      this.app.speed = 0.01 * Math.pow(10, e.target.value / 20);
      this.updateSpeedLabel();
    });

    // View controls
    this.dom['tilt'].addEventListener('input', e => {
      this.app.view.elev = +e.target.value * DEG;
    });
    this.dom['btn-zoom-in'].addEventListener('click', () => this.app.zoomAt(1.6));
    this.dom['btn-zoom-out'].addEventListener('click', () => this.app.zoomAt(1 / 1.6));
    this.dom['btn-fit'].addEventListener('click', () => this.app.fit(null));

    // Toggle buttons
    const bindToggle = (btnId, key, onChange) => {
      this.dom[btnId].addEventListener('click', () => {
        this.app.opts[key] = !this.app.opts[key];
        this.dom[btnId].classList.toggle('active', this.app.opts[key]);
        if (onChange) onChange(this.app.opts[key]);
      });
    };
    bindToggle('tg-orbits', 'orbits');
    bindToggle('tg-labels', 'labels');
    bindToggle('tg-belts', 'belts');
    bindToggle('tg-grid', 'grid');
    bindToggle('tg-real', 'realScale', v => this.app.setMode(v ? 'realistic' : 'compact'));

    // Panels
    this.dom['btn-glossary'].addEventListener('click', () => this.toggleGlossary());
    this.dom['g-close'].addEventListener('click', () => this.toggleGlossary(false));
    this.dom['g-search'].addEventListener('input', e => { this.gSearch = e.target.value.trim().toLowerCase(); this.refreshGlossary(); });
    this.dom['g-sort'].addEventListener('change', e => { this.gSortKey = e.target.value; this.refreshGlossary(); });
    this.dom['g-dir'].addEventListener('click', () => {
      this.gSortDir *= -1;
      this.dom['g-dir'].textContent = this.gSortDir > 0 ? '↓' : '↑';
      this.refreshGlossary();
    });
    document.querySelectorAll('#glossary .seg button').forEach(b => {
      b.addEventListener('click', () => {
        this.gScope = b.dataset.scope;
        this.gTypes = null;
        document.querySelectorAll('#glossary .seg button').forEach(x => x.classList.toggle('active', x === b));
        this.refreshGlossary();
      });
    });

    this.dom['btn-shot'].addEventListener('click', () => this.screenshot());
    this.dom['btn-help'].addEventListener('click', () => this.showHelp(true));
    this.dom['help-close'].addEventListener('click', () => this.showHelp(false));
    this.dom['help-overlay'].addEventListener('click', e => { if (e.target === this.dom['help-overlay']) this.showHelp(false); });

    this.dom['follow-chip'].addEventListener('click', () => this.app.releaseFollow());
    this._hideTipInstant();
    this.refreshGlossary();
  }

  /* ── per-system updates ─────────────────────────────────────────────── */
  setSystem(def) {
    this.dom['system-select'].value = def.id;
    const v = clamp(20 * Math.log10((def.settings.defaultSpeed * 100)), 0, 100);
    this.dom['speed'].value = v;
    this.updateSpeedLabel();
    this.dom['btn-today'].disabled = !def.calendar;
    this.modal.open = false;
    this._renderModalRoot();
    this.refreshGlossary();
  }

  updateSpeedLabel() {
    this.dom['speed-label'].textContent = Fmt.speed(this.app.speed * this.app.dir);
  }

  /* ── hover card (tooltip) ───────────────────────────────────────────── */
  showTooltip(item, mx, my) {
    if (this._tipFor !== item.id) {
      this._tipFor = item.id;
      this._buildTooltip(item);
    }
    const tip = this.dom['tooltip'];
    tip.classList.remove('hidden');
    const pad = 18;
    let x = mx + 16, y = my + 20;
    const r = tip.getBoundingClientRect();
    if (x + r.width + pad > window.innerWidth) x = mx - r.width - 14;
    if (y + r.height + pad > window.innerHeight) y = my - r.height - 12;
    tip.style.left = Math.max(6, x) + 'px';
    tip.style.top = Math.max(6, y) + 'px';
  }
  hideTooltip() {
    this._tipFor = null;
    this.dom['tooltip'].classList.add('hidden');
  }
  _hideTipInstant() { this.hideTooltip(); }

  _buildTooltip(item) {
    const b = item.d.def;
    const parent = item.parentName;
    const desc = Fmt.firstSentence(b.description || '');
    const rows = [];
    if (b.type !== 'star') rows.push(['Distance', item.level0 ? '—' : Fmt.dist(item.distParentAu)]);
    if (b.type !== 'star') rows.push(['Orbital speed', item.speedKms ? `${Fmt.num(item.speedKms, 1)} km/s` : '—']);
    rows.push(['Radius', b.type === 'star' ? Fmt.starRadius(b.radiusKm) : Fmt.radius(b.radiusKm)]);
    if (b.meanTempC != null) rows.push(['Mean temp', Fmt.temp(b.meanTempC)]);
    const html = `
      <div class="tip-head">
        <span class="dot" style="background:${b.color}"></span>
        <strong>${esc(b.name)}</strong>
        <span class="badge">${TYPE_LABELS[b.type] || b.type}</span>
      </div>
      ${parent ? `<div class="tip-sub">Orbits ${esc(parent)}</div>` : ''}
      <div class="tip-desc">${esc(desc)}</div>
      <div class="tip-rows">
        ${rows.map(([k, v]) => `<div class="tip-row"><span>${k}</span><b>${v}</b></div>`).join('')}
      </div>
      <div class="tip-foot">Click for full details</div>`;
    this.dom['tooltip'].innerHTML = html;
  }

  /* ── glossary ───────────────────────────────────────────────────────── */
  toggleGlossary(force) {
    const el = this.$('glossary');
    const open = force != null ? force : !el.classList.contains('open');
    el.classList.toggle('open', open);
    this.dom['btn-glossary'].classList.toggle('active', open);
    this.app.glossaryOpen = open;
    this.app.saveSettings();
  }

  glossaryEntries() {
    const out = [];
    const engDefId = this.app.engine.def ? this.app.engine.def.id : null;
    for (const def of Object.values(window.SimData.SYSTEMS)) {
      if (this.gScope === 'system' && def.id !== engDefId) continue;
      for (const d of [def.star, ...def.bodies]) out.push({ sys: def, d });
    }
    return out;
  }

  refreshGlossary() {
    const list = this.dom['g-list'];
    let entries = this.glossaryEntries();

    // Type filter
    const typesInScope = [...new Set(entries.map(e => e.d.type))];
    if (this.gTypes) entries = entries.filter(e => this.gTypes.has(e.d.type));

    // Search
    if (this.gSearch) {
      entries = entries.filter(({ sys, d }) => {
        const hay = [d.name, d.type, TYPE_LABELS[d.type], sys.name,
          (d.tags || []).join(' '), d.description || '', (d.parent ? this.app.engine.byId.get(d.parent)?.def.name : '')]
          .join(' ').toLowerCase();
        return hay.includes(this.gSearch);
      });
    }

    // Sort
    const keyOf = e => {
      const d = e.d;
      switch (this.gSortKey) {
        case 'name': return d.name.toLowerCase();
        case 'type': return `${TYPE_LABELS[d.type]}|${d.name.toLowerCase()}`;
        case 'radius': return d.radiusKm;
        case 'mass': return d.massKg;
        case 'period': return d.orbit ? d.orbit.periodDays : 0;
        default:     return d.aU != null ? d.aU : 0;   // distance
      }
    };
    const isName = this.gSortKey === 'name' || this.gSortKey === 'type';
    entries.sort((a, b) => {
      const ka = keyOf(a), kb = keyOf(b);
      const c = isName ? String(ka).localeCompare(String(kb)) : ka - kb;
      return c * this.gSortDir;
    });

    // Type chips
    const chips = ['star', 'planet', 'dwarf-planet', 'moon', 'comet'].filter(t => typesInScope.includes(t));
    this.dom['g-types'].innerHTML = chips.map(t =>
      `<button class="chip ${this.gTypes && this.gTypes.has(t) ? 'active' : ''}" data-type="${t}">${TYPE_LABELS[t]}</button>`
    ).join('');
    this.dom['g-types'].querySelectorAll('.chip').forEach(ch => {
      ch.addEventListener('click', () => {
        const t = ch.dataset.type;
        if (!this.gTypes) {
          this.gTypes = new Set([t]);        // first click: show only this type
        } else {
          if (this.gTypes.has(t)) this.gTypes.delete(t); else this.gTypes.add(t);
          if (this.gTypes.size === 0 || this.gTypes.size === chips.length) this.gTypes = null;
        }
        this.refreshGlossary();
      });
    });

    // Rows
    this.dom['g-count'].textContent = `${entries.length} object${entries.length === 1 ? '' : 's'}`;
    if (!entries.length) {
      list.innerHTML = `<div class="g-empty">No objects match.</div>`;
      return;
    }
    list.innerHTML = entries.map(({ sys, d }) => {
      const parentName = d.parent ? this.app.engine.byId.get(d.parent)?.def.name || d.parent : null;
      let sub;
      if (d.type === 'star') sub = `${d.spectralType || ''} · ${Fmt.num(d.radiusKm, 0)} km`;
      else if (d.type === 'moon') sub = `${esc(parentName || '')} · ${Fmt.num(d.orbit.aKm, 0)} km · ${Fmt.period(d.orbit.periodDays)}`;
      else if (d.type === 'comet') sub = `e ${d.orbit.e} · ${Fmt.period(d.orbit.periodDays)}`;
      else sub = `${esc(parentName || sys.name)} · ${Fmt.num(d.orbit.aAu, 2)} AU · ${Fmt.num(d.radiusKm, 0)} km`;
      const sysBadge = this.gScope === 'all' ? `<span class="g-sys">${esc(sys.name)}</span>` : '';
      return `
        <div class="g-row" data-id="${d.id}">
          <span class="g-dot" style="background:${d.color}"></span>
          <div class="g-main">
            <div class="g-name">${esc(d.name)} <span class="g-type">${TYPE_LABELS[d.type] || d.type}</span> ${sysBadge}</div>
            <div class="g-sub">${sub}</div>
          </div>
        </div>`;
    }).join('');

    list.querySelectorAll('.g-row').forEach(row => {
      row.addEventListener('click', () => {
        this.app.select(row.dataset.id, { openModal: true, center: true });
      });
      row.addEventListener('mouseenter', () => { this.app.glossaryHover = row.dataset.id; });
      row.addEventListener('mouseleave', () => { this.app.glossaryHover = null; });
    });
    this._markGlossSelection();
  }

  _markGlossSelection() {
    this.dom['g-list'].querySelectorAll('.g-row').forEach(r =>
      r.classList.toggle('selected', r.dataset.id === this.app.selectedId));
  }

  /* ── detail modal ───────────────────────────────────────────────────── */
  openModal(bodyId) {
    this.modal.bodyId = bodyId;
    this.modal.tab = 'overview';
    this.modal.open = true;
    this._renderModalRoot();
    const body = this.app.engine.byId.get(bodyId);
    if (body && body.orbit) {
      this.modal.timer = setInterval(() => this._updateLive(), 500);
    }
  }
  closeModal() {
    this.modal.open = false;
    if (this.modal.timer) { clearInterval(this.modal.timer); this.modal.timer = null; }
    this._renderModalRoot();
  }

  _renderModalRoot() {
    const root = this.dom['modal-overlay'];
    if (!this.modal.open) { root.classList.add('hidden'); root.innerHTML = ''; return; }
    const d = this.app.engine.byId.get(this.modal.bodyId);
    if (!d) { this.closeModal(); return; }
    root.classList.remove('hidden');

    const tabs = this._tabsFor(d);
    if (!tabs.find(t => t.key === this.modal.tab)) this.modal.tab = tabs[0].key;

    root.innerHTML = `
      <div class="modal">
        <div class="modal-head">
          <span class="dot big" style="background:${d.def.color}"></span>
          <div class="modal-title">
            <h2>${esc(d.def.name)}</h2>
            <div class="modal-sub">
              <span class="badge">${TYPE_LABELS[d.def.type] || d.def.type}</span>
              ${this.app.engine.def.name}
              ${d.parentRef ? ` · orbits ${esc(d.parentRef.def.name)}` : ''}
            </div>
          </div>
          <div class="modal-nav">
            <button class="btn icon" id="m-prev" title="Previous object">◀</button>
            <button class="btn icon" id="m-next" title="Next object">▶</button>
            <button class="btn" id="m-focus" title="Center camera and follow">◎ Focus</button>
            <button class="btn icon" id="m-close" title="Close (Esc)">✕</button>
          </div>
        </div>
        <div class="tabs">
          ${tabs.map(t => `<button class="tab ${t.key === this.modal.tab ? 'active' : ''}" data-tab="${t.key}">${t.label}</button>`).join('')}
        </div>
        <div class="modal-body" id="m-body">${this._tabContent(d, this.modal.tab)}</div>
      </div>`;

    root.querySelector('#m-close').addEventListener('click', () => this.closeModal());
    root.querySelector('#m-focus').addEventListener('click', () => {
      this.app.select(d.id, { center: true, follow: true });
      this.closeModal();
    });
    root.querySelector('#m-prev').addEventListener('click', () => this._cycle(-1));
    root.querySelector('#m-next').addEventListener('click', () => this._cycle(1));
    root.querySelectorAll('.tab').forEach(t => t.addEventListener('click', () => {
      this.modal.tab = t.dataset.tab;
      this._renderModalRoot();
      if (this.modal.tab === 'orbit' && this.app.engine.byId.get(d.id)?.orbit && !this.modal.timer) {
        this.modal.timer = setInterval(() => this._updateLive(), 500);
      }
    }));
    root.querySelectorAll('[data-open]').forEach(el =>
      el.addEventListener('click', () => this.openModal(el.dataset.open)));
    root.addEventListener('click', e => { if (e.target === root) this.closeModal(); });
  }

  _cycle(dir) {
    const ids = this.app.engine.bodies.map(d => d.id);
    const i = ids.indexOf(this.modal.bodyId);
    this.openModal(ids[(i + dir + ids.length) % ids.length]);
  }

  _tabsFor(d) {
    if (d.def.type === 'star') {
      return [{ key: 'overview', label: 'Overview' }, { key: 'physical', label: 'Physical' },
              { key: 'system', label: 'System' }, { key: 'facts', label: 'Facts' }];
    }
    const t = [{ key: 'overview', label: 'Overview' }, { key: 'physical', label: 'Physical' },
               { key: 'orbit', label: 'Orbit & motion' }];
    if (d.children.length) t.push({ key: 'moons', label: `Moons (${d.children.length})` });
    t.push({ key: 'facts', label: 'Facts' });
    return t;
  }

  _kv(k, v) { return `<div class="stat"><span class="stat-k">${k}</span><span class="stat-v">${v}</span></div>`; }

  _tabContent(d, tab) {
    const b = d.def;
    if (tab === 'overview') {
      const live = b.type !== 'star'
        ? this._kv('Distance from ' + esc(d.parentRef.def.name), `<span data-live="dist">${Fmt.dist(this._live(d).dist)}</span>`)
        : this._kv('Luminosity', `${b.luminositySolar} L☉`);
      const rows = [
        this._kv('Type', TYPE_LABELS[b.type] || b.type),
        b.type !== 'star' ? this._kv('Orbital period', Fmt.period(d.periodDays)) : this._kv('Spectral type', `${b.spectralType} · ${Fmt.num(b.tempK, 0)} K`),
        b.type !== 'star' ? live : this._kv('Rotation', Fmt.hours(b.rotationHours || 0)),
        this._kv('Radius', b.type === 'star' ? Fmt.starRadius(b.radiusKm) : Fmt.radius(b.radiusKm)),
        this._kv('Mass', b.type === 'star' ? Fmt.starMass(b.massKg) : Fmt.mass(b.massKg)),
        this._kv('Day length', b.type === 'star' ? '—' : Fmt.hours(b.rotationHours || 0)),
        this._kv('Axial tilt', b.axialTiltDeg != null ? `${b.axialTiltDeg}°` : '—'),
        b.meanTempC != null ? this._kv('Mean temp', Fmt.temp(b.meanTempC)) : '',
        b.type === 'star' ? '' : this._kv('Moons', d.children.length ? String(d.children.length) : '0'),
        b.type !== 'star' ? this._kv('Orbital speed (now)', `<span data-live="speed">${Fmt.num(this._live(d).speed, 1)} km/s</span>`) : '',
      ].join('');
      const tags = (b.tags || []).map(t => `<span class="chip static">${esc(t)}</span>`).join('');
      return `
        <p class="desc">${esc(b.description || '')}</p>
        <div class="stat-grid">${rows}</div>
        ${tags ? `<div class="tags">${tags}</div>` : ''}`;
    }

    if (tab === 'physical') {
      const atm = b.atmosphere || {};
      const comp = (atm.composition || []).map(c => `
        <div class="comp-row">
          <span class="comp-name">${esc(c.name)}</span>
          <div class="comp-bar"><i style="width:${clamp(c.pct, 0.5, 100)}%"></i></div>
          <span class="comp-pct">${c.pct}%</span>
        </div>`).join('');
      const rows = [
        this._kv('Radius', b.type === 'star' ? Fmt.starRadius(b.radiusKm) : Fmt.radius(b.radiusKm)),
        this._kv('Mass', b.type === 'star' ? Fmt.starMass(b.massKg) : Fmt.mass(b.massKg)),
        this._kv('Density', `${Fmt.num(densityGcc(b.massKg, b.radiusKm), 2)} g/cm³`),
        this._kv('Surface gravity', `${Fmt.num(surfaceGravityG(b.massKg, b.radiusKm), 2)} g`),
        this._kv('Escape velocity', `${Fmt.num(escapeVelocityKms(b.massKg, b.radiusKm), 1)} km/s`),
        this._kv('Rotation', Fmt.hours(b.rotationHours || 0)),
        this._kv('Axial tilt', b.axialTiltDeg != null ? `${b.axialTiltDeg}°` : '—'),
        b.tempK != null ? this._kv('Surface temp', `${Fmt.num(b.tempK, 0)} K`) : (b.meanTempC != null ? this._kv('Mean temp', Fmt.temp(b.meanTempC)) : ''),
        b.luminositySolar != null ? this._kv('Luminosity', `${b.luminositySolar} L☉`) : '',
      ].join('');
      return `
        <div class="stat-grid">${rows}</div>
        <h3 class="sect">Atmosphere &amp; composition</h3>
        <p class="muted">${esc(atm.summary || 'No data.')}</p>
        ${comp || ''}`;
    }

    if (tab === 'orbit') {
      const o = d.el || {};
      const star = this.app.engine.def.star;
      const rows = [
        this._kv('Primary', esc(d.parentRef ? d.parentRef.def.name : '')),
        this._kv('Semi-major axis', Fmt.dist(d.aU)),
        this._kv('Eccentricity', Fmt.num(o.e, 4)),
        this._kv('Inclination', `${Fmt.num(o.incDeg, 2)}°${o.incDeg > 90 ? ' (retrograde)' : ''}`),
        this._kv('Orbital period', Fmt.period(d.periodDays)),
        this._kv('Periapsis', Fmt.dist(d.periU)),
        this._kv('Apoapsis', Fmt.dist(d.apU)),
        this._kv('Mean orbital speed', `${Fmt.num(meanOrbitalSpeedKms(d.level === 2 ? d.parentRef.def.massKg : star.massKg, d.aU), 1)} km/s`),
      ].join('');
      const lv = this._live(d);
      const live = `
        <h3 class="sect">Right now <span class="muted small">(simulation time)</span></h3>
        <div class="stat-grid">
          ${this._kv('Distance from ' + esc(d.parentRef.def.name), `<span data-live="dist">${Fmt.dist(lv.dist)}</span>`)}
          ${this._kv('Current speed', `<span data-live="speed">${Fmt.num(lv.speed, 1)} km/s</span>`)}
          ${this._kv('True anomaly', `<span data-live="anom">${Fmt.num(lv.anom, 1)}°</span>`)}
          ${d.level === 2 ? this._kv('Distance from ' + esc(star.name), `<span data-live="diststar">${Fmt.dist(lv.distStar)}</span>`) : ''}
        </div>`;
      return `<div class="stat-grid">${rows}</div>${live}
        <p class="muted small">Positions are propagated from Keplerian elements — speed from the vis-viva equation.</p>`;
    }

    if (tab === 'system') {
      const eng = this.app.engine;
      const planets = eng.bodies.filter(x => x.level === 1 && x.def.type !== 'star');
      const hz = habitableZone(this.app.engine.def.star.luminositySolar || 0);
      const cards = planets.map(p => `
        <button class="moon-card" data-open="${p.id}">
          <span class="g-dot" style="background:${p.def.color}"></span>
          <div><b>${esc(p.def.name)}</b>
          <span>${TYPE_LABELS[p.def.type]} · ${Fmt.num(p.aU, p.aU < 0.1 ? 4 : 2)} AU · ${Fmt.period(p.periodDays)}</span></div>
        </button>`).join('');
      const belts = eng.belts.length
        ? eng.belts.map(bt => `<div class="belt-row"><span class="g-dot" style="background:${bt.color}"></span>${esc(bt.name)} — ${bt.innerAu} to ${bt.outerAu} AU</div>`).join('')
        : '<p class="muted">No belts catalogued.</p>';
      return `
        <div class="stat-grid">
          ${this._kv('Bodies modelled', String(eng.bodies.length))}
          ${this._kv('Planets / dwarfs', String(planets.filter(p => p.def.type !== 'moon').length))}
          ${this._kv('Moons shown', String(eng.bodies.filter(x => x.def.type === 'moon').length))}
          ${this._kv('Habitable zone (approx.)', `${Fmt.num(hz.inner, 4)} – ${Fmt.num(hz.outer, 4)} AU`)}
        </div>
        <h3 class="sect">Worlds</h3>
        <div class="card-list">${cards}</div>
        <h3 class="sect">Belts</h3>
        ${belts}
        <p class="muted small">${esc(this.app.engine.def.info.source || '')}</p>`;
    }

    if (tab === 'moons') {
      const cards = d.children.map(m => `
        <button class="moon-card" data-open="${m.id}">
          <span class="g-dot" style="background:${m.def.color}"></span>
          <div><b>${esc(m.def.name)}</b>
          <span>R ${Fmt.num(m.def.radiusKm, 0)} km · ${m.def.orbit.aKm ? Fmt.num(m.def.orbit.aKm, 0) + ' km' : Fmt.dist(m.aU)} · ${Fmt.period(m.periodDays)}</span></div>
        </button>`).join('');
      return `<div class="card-list">${cards}</div>
        <p class="muted small">Click a moon for its own detail pages.</p>`;
    }

    if (tab === 'facts') {
      const facts = Object.entries(b.facts || {})
        .map(([k, v]) => `<div class="fact-row"><span>${esc(k)}</span><b>${esc(v)}</b></div>`).join('');
      const fun = (b.funFacts || []).map(f => `<li>${esc(f)}</li>`).join('');
      return `
        <div class="stat-grid">
          ${this._kv('Discovered', esc(b.discovery || '—'))}
          ${this._kv('Named for', esc(b.namedFor || '—'))}
        </div>
        ${fun ? `<h3 class="sect">Notable</h3><ul class="fun">${fun}</ul>` : ''}
        ${facts ? `<h3 class="sect">Data notes</h3><div class="facts">${facts}</div>` : ''}`;
    }
    return '';
  }

  /* Live position stats for a body (recomputed on demand). */
  _live(d) {
    const eng = this.app.engine;
    const pos = eng.positions(eng.t);
    const p = pos.get(d.id), pp = pos.get(d.def.parent), star = pos.get(eng.def.star.id);
    const dist = Math.hypot(p.x - pp.x, p.y - pp.y, p.z - pp.z);
    const distStar = Math.hypot(p.x - star.x, p.y - star.y, p.z - star.z);
    const parentMass = d.level === 2 ? d.parentRef.def.massKg : eng.def.star.massKg;
    return {
      dist, distStar,
      speed: visVivaKms(parentMass, dist, d.aU),
      anom: orbitPosition(d.el, eng.t).trueAnom,
    };
  }

  _updateLive() {
    if (!this.modal.open || this.modal.tab !== 'orbit') return;
    const d = this.app.engine.byId.get(this.modal.bodyId);
    if (!d) return;
    const lv = this._live(d);
    const body = this.dom['modal-overlay'].querySelector('.modal-body');
    if (!body) return;
    const set = (key, text) => {
      const el = body.querySelector(`[data-live="${key}"]`);
      if (el) el.textContent = text;
    };
    set('dist', Fmt.dist(lv.dist));
    set('speed', `${Fmt.num(lv.speed, 1)} km/s`);
    set('anom', `${Fmt.num(lv.anom, 1)}°`);
    set('diststar', Fmt.dist(lv.distStar));
  }

  /* ── help ───────────────────────────────────────────────────────────── */
  showHelp(on) {
    this.dom['help-overlay'].classList.toggle('hidden', !on);
  }

  /* ── per-frame tick ─────────────────────────────────────────────────── */
  tick() {
    const app = this.app;
    // Date / elapsed label
    const eng = app.engine;
    let s;
    if (eng.def.calendar) {
      const ms = J2000_MS + eng.t * 86400000;
      const date = new Date(ms);
      if (isFinite(date.getTime()) && Math.abs(eng.t) < 3.4e6) {
        s = date.toLocaleString('en-GB', { timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric' }) +
            ' ' + date.toLocaleTimeString('en-GB', { timeZone: 'UTC', hour: '2-digit', minute: '2-digit' }) + ' UTC';
      } else {
        s = `${eng.t >= 0 ? '+' : ''}${Fmt.num(eng.t / 365.25, 0)} years from J2000`;
      }
    } else {
      s = `T${eng.t >= 0 ? '+' : ''}${Fmt.num(eng.t, 0)} d (${Fmt.num(eng.t / 365.25, 2)} yr)`;
    }
    if (s !== this._lastDateStr) {
      this._lastDateStr = s;
      this.dom['date-label'].textContent = s;
    }
    // Follow chip
    const chip = this.dom['follow-chip'];
    if (app.followId) {
      const b = eng.byId.get(app.followId);
      chip.textContent = `◎ Following ${b ? b.def.name : ''} — Esc to release`;
      chip.classList.remove('hidden');
    } else {
      chip.classList.add('hidden');
    }
    this._updateLive();
  }

  /* ── screenshot ─────────────────────────────────────────────────────── */
  screenshot() {
    this.app.renderer.canvas.toBlob(blob => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `orrery-${this.app.engine.def.id}.png`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    });
  }
}
