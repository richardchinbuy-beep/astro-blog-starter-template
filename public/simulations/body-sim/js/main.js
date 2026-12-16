'use strict';
/* main.js — the app singleton, input handling, keyboard, persistence
   and the requestAnimationFrame loop. */

const app = {
  engine: new Engine(),
  view: { cx: 0.5, cy: 0.5, tx: 0.5, ty: 0.5, zoom: 800, ox: 0, oy: 0 },
  opts: { labels: true, particles: true },
  speed: 1.0,
  paused: false,
  scenario: 'rest',
  activeSystems: new Set(['cardiovascular', 'lymphatic']),
  selectedId: null,
  hoverId: null,
  mouse: { x: 0, y: 0, over: false, down: false, moved: false },
  drag: { active: false, sx: 0, sy: 0, cx0: 0, cy0: 0 },
  scene: null,
  renderer: null,
  ui: null,
  settings: {},

  /* ── actions ── */
  toggleSystem(id) {
    const def = window.BodyData.SYSTEMS[id];
    if (!def || !def.available) return;
    if (this.activeSystems.has(id)) this.activeSystems.delete(id);
    else this.activeSystems.add(id);
    this.engine.refresh(this.activeSystems);
    this.ui.buildChips();
    this.ui.buildSliders();
    this.ui.refreshStats();
    this.ui.buildAtlas();
    this.ui.scenarioActive(this.engine.scenario);
    this.ui.toast(this.activeSystems.has(id)
      ? `${def.icon} ${def.name} enabled`
      : `${def.icon} ${def.short} disabled`);
    Sound.toggle();
    this.saveSettings();
  },

  setScenario(id) {
    this.scenario = id;
    this.engine.setScenario(id);
    this.ui.scenarioActive(id);
    this.ui.syncSliders();
    Sound.toggle();
    this.saveSettings();
  },

  /* user dragged a body slider — presets no longer reflect state */
  customizeScenario() {
    if (this.scenario !== 'custom') {
      this.scenario = 'custom';
      this.ui.scenarioActive('__none');
    }
  },

  setParam(key, v) { this.engine.setParam(key, v); },

  setSpeed(sliderVal) {
    /* log scale: 0 → ×0.1, 50 → ×1, 100 → ×10 */
    this.speed = 0.1 * Math.pow(10, sliderVal / 50);
    this.saveSettings();
  },

  togglePause() {
    this.paused = !this.paused;
    this.ui.dom['btn-pause'].textContent = this.paused ? '▶' : '⏸';
    this.ui.dom['btn-pause'].classList.toggle('active', this.paused);
    this.saveSettings();
  },

  resetSim() {
    this.engine.scenario = this.scenario === 'custom' ? 'rest' : this.scenario;
    this.engine.reset();
    this.ui.syncSliders();
    this.ui.scenarioActive(this.engine.scenario);
    this.ui.toast('⟲ Simulation reset to ' + (SCENARIOS[this.engine.scenario] || {}).name);
  },

  fit() {
    this.engine.fit(this.view, window.innerWidth, window.innerHeight, this.ui.dom.topbar.offsetHeight);
    this.view.tx = this.view.cx;
    this.view.ty = this.view.cy;
    this.view.userAdjusted = false;
  },

  zoomAt(sx, sy, factor) {
    const v = this.view;
    const wx = v.cx + (sx - v.ox) / v.zoom;
    const wy = v.cy + (sy - v.oy) / v.zoom;
    v.zoom = clamp(v.zoom * factor, 120, 6000);
    v.cx = v.tx = wx - (sx - v.ox) / v.zoom;
    v.cy = v.ty = wy - (sy - v.oy) / v.zoom;
    v.userAdjusted = true;
    Sound.zoom();
  },

  select(id) {
    this.selectedId = id;
    if (id) Sound.click();
  },

  toggleAtlas(force) {
    const want = force !== undefined ? force : !this.ui.dom.atlas.classList.contains('open');
    this.ui.dom.atlas.classList.toggle('open', want);
    this.saveSettings();
  },

  /* ── persistence ── */
  saveSettings() {
    try {
      localStorage.setItem('corpus-settings-v1', JSON.stringify({
        activeSystems: [...this.activeSystems],
        scenario: this.scenario,
        params: this.engine.params,
        speed: this.speed,
        sliderVal: +this.ui.dom.speed.value,
        paused: this.paused,
        opts: this.opts,
        sound: this.settings.sound,
        vitalsCollapsed: this.ui.dom.vitals.classList.contains('collapsed'),
        atlasOpen: this.ui.dom.atlas.classList.contains('open'),
      }));
    } catch (e) { /* storage unavailable — ignore */ }
  },

  loadSettings() {
    try {
      const raw = localStorage.getItem('corpus-settings-v1');
      if (!raw) return;
      const s = JSON.parse(raw);
      this.settings = s;
      if (Array.isArray(s.activeSystems)) {
        this.activeSystems = new Set(s.activeSystems.filter(id => {
          const def = window.BodyData.SYSTEMS[id];
          return def && def.available;
        }));
      }
      if (s.scenario && (s.scenario === 'custom' || SCENARIOS[s.scenario])) this.scenario = s.scenario;
      if (s.params) for (const [k, v] of Object.entries(s.params)) {
        if (this.engine.params[k] !== undefined) this.engine.params[k] = v;
      }
      if (typeof s.speed === 'number') this.speed = clamp(s.speed, 0.1, 10);
      this.paused = !!s.paused;
      if (s.opts) Object.assign(this.opts, s.opts);
      if (s.sound) {
        if (typeof s.sound.muted === 'boolean') Sound.muted = s.sound.muted;
        if (s.sound.volumes) Object.assign(Sound.volumes, s.sound.volumes);
        if (s.sound.flags) Object.assign(Sound.flags, s.sound.flags);
      }
    } catch (e) { /* corrupt settings — start fresh */ }
  },
};

/* ── input ── */
function bindInput() {
  const cv = app.renderer.canvas;
  const v = app.view;

  cv.addEventListener('mousemove', (e) => {
    app.mouse.x = e.clientX; app.mouse.y = e.clientY;
    app.mouse.over = true;
    if (!app.scene) return;
    if (app.drag.active) {
      const dx = e.clientX - app.drag.sx, dy = e.clientY - app.drag.sy;
      if (Math.abs(dx) + Math.abs(dy) > 3) app.mouse.moved = true;
      v.tx = v.cx = app.drag.cx0 - dx / v.zoom;
      v.ty = v.cy = app.drag.cy0 - dy / v.zoom;
      v.userAdjusted = true;
      return;
    }
    const hit = app.engine.hitTest(app.scene, e.clientX, e.clientY);
    app.hoverId = hit ? hit.id : null;
    cv.style.cursor = hit ? 'pointer' : 'grab';
  });

  cv.addEventListener('mousedown', (e) => {
    if (e.button !== 0) return;
    app.drag.active = true;
    app.mouse.moved = false;
    app.drag.sx = e.clientX; app.drag.sy = e.clientY;
    app.drag.cx0 = v.cx; app.drag.cy0 = v.cy;
    cv.style.cursor = 'grabbing';
  });

  window.addEventListener('mouseup', (e) => {
    if (!app.drag.active) return;
    app.drag.active = false;
    cv.style.cursor = app.hoverId ? 'pointer' : 'grab';
    if (!app.mouse.moved && e.target === cv) {
      /* treat as click: select / open modal, or clear on empty space */
      const hit = app.engine.hitTest(app.scene, e.clientX, e.clientY);
      if (hit) {
        app.select(hit.id);
        app.ui.openModal(hit.id);
      } else {
        app.select(null);
        app.ui.closeModal();
      }
    }
  });

  cv.addEventListener('mouseleave', () => {
    app.mouse.over = false;
    app.hoverId = null;
  });

  cv.addEventListener('wheel', (e) => {
    e.preventDefault();
    app.zoomAt(e.clientX, e.clientY, Math.pow(1.0016, -e.deltaY));
  }, { passive: false });

  cv.addEventListener('dblclick', (e) => {
    const hit = app.engine.hitTest(app.scene, e.clientX, e.clientY);
    if (hit) _centerOn(app.scene, hit.id);
  });

  window.addEventListener('keydown', onKey);
}

/* double-click: center the structure on screen */
function _centerOn(scene, id) {
  const a = app.engine.anchor(scene, id);
  if (!a) return;
  const v = app.view;
  /* convert the screen anchor back to body space and set the eased target */
  v.tx = v.cx + (a.x - v.ox) / v.zoom;
  v.ty = v.cy + (a.y - v.oy) / v.zoom;
}

function onKey(e) {
  const t = e.target;
  if (t && (t.tagName === 'INPUT' || t.tagName === 'SELECT' || t.tagName === 'TEXTAREA')) return;
  const k = e.key;
  const bumpSpeed = (d) => {
    const nv = clamp(+app.ui.dom.speed.value + d, 0, 100);
    app.ui.dom.speed.value = nv;
    app.setSpeed(nv);
  };
  if (k === ' ') { e.preventDefault(); app.togglePause(); }
  else if (k === '+' || k === '=') bumpSpeed(4);
  else if (k === '-' || k === '_') bumpSpeed(-4);
  else if (k === 'f' || k === 'F') app.fit();
  else if (k === 'r' || k === 'R') app.resetSim();
  else if (k === 'l' || k === 'L') { app.opts.labels = !app.opts.labels; app.ui.dom['tg-labels'].classList.toggle('active', app.opts.labels); app.saveSettings(); }
  else if (k === 'p' || k === 'P') { app.opts.particles = !app.opts.particles; app.ui.dom['tg-particles'].classList.toggle('active', app.opts.particles); app.saveSettings(); }
  else if (k === 'g' || k === 'G') app.toggleAtlas();
  else if (k === 'h' || k === 'H' || k === '?') app.ui.toggleHelp(app.ui.dom['help-overlay'].classList.contains('hidden'));
  else if (k === 'c' || k === 'C') app.toggleSystem('cardiovascular');
  else if (k === 'i' || k === 'I') app.toggleSystem('lymphatic');
  else if (k === 'Escape') {
    if (!app.ui.dom['modal-overlay'].classList.contains('hidden')) app.ui.closeModal();
    else if (!app.ui.dom['help-overlay'].classList.contains('hidden')) app.ui.toggleHelp(false);
    else if (app.ui.dom.atlas.classList.contains('open')) app.toggleAtlas(false);
    else app.select(null);
  }
}

/* ── boot ── */
function boot() {
  app.ui = new UI(app);
  app.renderer = new Renderer(document.getElementById('sim'));

  app.loadSettings();
  app.engine.refresh(app.activeSystems);

  /* apply persisted state to controls */
  app.ui.init();
  app.ui.dom['tg-labels'].classList.toggle('active', app.opts.labels);
  app.ui.dom['tg-particles'].classList.toggle('active', app.opts.particles);
  if (app.paused) { app.ui.dom['btn-pause'].textContent = '▶'; app.ui.dom['btn-pause'].classList.add('active'); }
  if (app.settings.vitalsCollapsed) {
    app.ui.dom.vitals.classList.add('collapsed');
    app.ui.dom['v-toggle'].textContent = '▸';
  }
  app.ui.scenarioActive(app.scenario === 'custom' ? '__none' : app.engine.scenario);
  app.ui.syncSliders();
  app.ui.dom.speed.value = clamp(50 * Math.log10(app.speed / 0.1), 0, 100);

  bindInput();
  app.ui.bindSoundPanel();
  app.ui.syncSoundPanel();
  app.fit();
  app.scene = app.engine.scene(app.view, window.innerWidth, window.innerHeight);
  window.addEventListener('resize', () => {
    app.renderer.resize();
    /* keep the user's pan/zoom across resizes; re-center only untouched views */
    const keep = app.view.userAdjusted;
    const snap = { cx: app.view.cx, cy: app.view.cy, tx: app.view.tx, ty: app.view.ty, zoom: app.view.zoom };
    app.fit();
    if (keep) Object.assign(app.view, snap);
  });
  /* browsers only allow audio after a first user gesture */
  window.addEventListener('pointerdown', () => Sound.ensure(), { once: false });

  requestAnimationFrame(frame);
}

  /* ── the frame loop ── */
let _lastTs = 0;
let _lastBeats = 0;
function frame(ts) {
  const dt = Math.min((ts - _lastTs) / 1000 || 0.016, 0.1);
  _lastTs = ts;

  if (!app.paused) app.engine.tick(dt, app.speed);

  /* heartbeat audio: one lub-dub per completed beat */
  if (app.engine.beats !== _lastBeats) {
    _lastBeats = app.engine.beats;
    Sound.heartbeat(0.7 + 0.3 * app.engine.env.pp / 50);
  }

  /* eased camera target (double-click centering) */
  const v = app.view;
  v.cx += (v.tx - v.cx) * 0.14;
  v.cy += (v.ty - v.cy) * 0.14;

  app.scene = app.engine.scene(v, window.innerWidth, window.innerHeight);
  app.renderer.draw(app, app.scene, ts / 1000);
  app.ui.tick(app.mouse.x, app.mouse.y);

  requestAnimationFrame(frame);
}

boot();
