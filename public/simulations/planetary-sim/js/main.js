'use strict';
/* ============================================================================
   main.js — application bootstrap, camera, input handling, main loop.
   ========================================================================== */

const SETTINGS_KEY = 'orrery-settings-v1';

const app = {
  engine: new Engine(),
  view: { cx: 0, cy: 0, zoom: 50, elev: 62 * DEG, width: 0, height: 0 },
  opts: { orbits: true, labels: true, belts: true, grid: true, realScale: false },
  paused: false,
  speed: 2,
  dir: 1,
  selectedId: null,
  hoverId: null,
  followId: null,
  glossaryHover: null,
  glossaryOpen: false,
  scene: null,
  mouse: { x: 0, y: 0, over: false, down: false, moved: false, sx: 0, sy: 0, cx0: 0, cy0: 0 },

  /* ── system / view management ── */
  setSystem(id) {
    this.engine.setSystem(window.SimData.SYSTEMS[id] || Object.values(window.SimData.SYSTEMS)[0]);
    this.selectedId = this.hoverId = this.followId = null;
    this.speed = clamp(this.engine.def.settings.defaultSpeed, 0.01, 1000);
    this.setMode('compact');
    this.fit(['planet']);
    this.ui.setSystem(this.engine.def);
    this.saveSettings();
  },

  setMode(mode) {
    this.engine.setMode(mode);
    this.opts.realScale = mode === 'realistic';
    this.ui.dom['tg-real'].classList.toggle('active', this.opts.realScale);
    this.fit(['planet']);
  },

  fit(kinds) {
    const rAu = this.engine.fitRadius(kinds || null);
    const Ru = this.engine.compressR(rAu);
    const minDim = Math.min(this.view.width, this.view.height) || 800;
    this.view.zoom = clamp((minDim * 0.46) / Ru, this._zoomMin(), this._zoomMax());
    this.view.cx = this.view.cy = 0;
    this.engine._fitZoomRef = this.view.zoom;
    this.releaseFollow();
  },

  _zoomMin() { return this.engine.mode === 'realistic' ? 0.02 : 4; },
  _zoomMax() { return this.engine.mode === 'realistic' ? 5e6 : 60000; },

  zoomAt(factor, px, py) {
    const v = this.view;
    const z0 = v.zoom;
    const z1 = clamp(z0 * factor, this._zoomMin(), this._zoomMax());
    if (px == null || this.followId) { v.zoom = z1; return; }
    const sinE = Math.max(Math.sin(v.elev), 0.25);
    const wx = v.cx + (px - v.width / 2) / z0;
    const wy = v.cy + (v.height / 2 - py) / (z0 * sinE);
    v.zoom = z1;
    v.cx = wx - (px - v.width / 2) / z1;
    v.cy = wy - (v.height / 2 - py) / (z1 * sinE);
  },

  select(id, opts = {}) {
    this.selectedId = id;
    if (opts.center || opts.follow) {
      const pos = this.engine.positions(this.engine.t);
      const c = this.engine.compressVec(pos.get(id), {});
      this.view.cx = c.x;
      this.view.cy = c.y;
    }
    if (opts.follow) this.followId = id;
    if (opts.openModal) this.ui.openModal(id);
    this.ui._markGlossSelection();
    this.saveSettings();
  },

  releaseFollow() { this.followId = null; },

  togglePause() {
    this.paused = !this.paused;
    this.ui.dom['btn-pause'].textContent = this.paused ? '▶' : '⏸';
    this.ui.dom['btn-pause'].classList.toggle('active', this.paused);
  },

  toggleReverse() {
    this.dir *= -1;
    this.ui.dom['btn-reverse'].classList.toggle('active', this.dir < 0);
    this.ui.updateSpeedLabel();
  },

  jumpToday() {
    if (this.engine.def.calendar) this.engine.t = (Date.now() - J2000_MS) / 86400000;
    else this.engine.t = 0;
  },

  setSpeed(v) {
    this.speed = clamp(v, 0.01, 1000);
    this.ui.dom['speed'].value = clamp(20 * Math.log10(this.speed * 100), 0, 100);
    this.ui.updateSpeedLabel();
  },

  /* ── settings persistence ── */
  saveSettings() {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify({
        system: this.engine.def.id, speed: this.speed, paused: this.paused, dir: this.dir,
        opts: this.opts, elevDeg: this.view.elev / DEG, glossaryOpen: this.glossaryOpen,
      }));
    } catch (e) { /* storage unavailable — ignore */ }
  },
  loadSettings() {
    try {
      const s = JSON.parse(localStorage.getItem(SETTINGS_KEY) || 'null');
      return s && window.SimData.SYSTEMS[s.system] ? s : null;
    } catch (e) { return null; }
  },
};

/* ── boot ───────────────────────────────────────────────────────────────── */
function boot() {
  const canvas = document.getElementById('sim');
  app.renderer = new Renderer(canvas);
  app.view.width = app.renderer.W;
  app.view.height = app.renderer.H;
  app.ui = new UI(app);
  app.ui.init();

  // Keep the glossary panel below the (possibly wrapping) top bar.
  const syncTopbarH = () => {
    const tb = document.getElementById('topbar');
    document.documentElement.style.setProperty('--topbar-h', tb.offsetHeight + 'px');
  };
  syncTopbarH();
  window.addEventListener('resize', syncTopbarH);

  const saved = app.loadSettings();
  app.setSystem(saved ? saved.system : Object.keys(window.SimData.SYSTEMS)[0]);
  if (saved) {
    app.speed = clamp(saved.speed, 0.01, 1000);
    app.paused = !!saved.paused;
    app.dir = saved.dir || 1;
    Object.assign(app.opts, saved.opts || {});
    if (saved.elevDeg != null) app.view.elev = clamp(saved.elevDeg, 5, 90) * DEG;
    app.glossaryOpen = !!saved.glossaryOpen;
    // Reflect restored state in the controls
    app.ui.dom['speed'].value = clamp(20 * Math.log10(app.speed * 100), 0, 100);
    app.ui.dom['tilt'].value = clamp(app.view.elev / DEG, 5, 90);
    app.ui.dom['tg-orbits'].classList.toggle('active', app.opts.orbits);
    app.ui.dom['tg-labels'].classList.toggle('active', app.opts.labels);
    app.ui.dom['tg-belts'].classList.toggle('active', app.opts.belts);
    app.ui.dom['tg-grid'].classList.toggle('active', app.opts.grid);
    app.ui.dom['tg-real'].classList.toggle('active', app.opts.realScale);
    app.ui.dom['btn-pause'].textContent = app.paused ? '▶' : '⏸';
    app.ui.dom['btn-reverse'].classList.toggle('active', app.dir < 0);
    app.engine.setMode(app.opts.realScale ? 'realistic' : 'compact');
    app.fit(['planet']);
    if (app.glossaryOpen) app.ui.toggleGlossary(true);
  }
  app.ui.updateSpeedLabel();

  bindInput(canvas);
  window.addEventListener('resize', () => {
    app.renderer.resize();
    app.view.width = app.renderer.W;
    app.view.height = app.renderer.H;
  });
  window.addEventListener('keydown', onKey);

  window.APP = app;   // handy for debugging
  requestAnimationFrame(frame);
}

/* ── input ──────────────────────────────────────────────────────────────── */
function bindInput(canvas) {
  const m = app.mouse;
  canvas.addEventListener('mousedown', e => {
    m.down = true; m.moved = false;
    m.sx = e.clientX; m.sy = e.clientY;
    m.cx0 = app.view.cx; m.cy0 = app.view.cy;
    document.body.classList.add('panning');
  });
  window.addEventListener('mousemove', e => {
    m.x = e.clientX; m.y = e.clientY;
    m.over = e.target === canvas;
    if (m.down) {
      const dx = e.clientX - m.sx, dy = e.clientY - m.sy;
      if (Math.abs(dx) + Math.abs(dy) > 4) m.moved = true;
      if (m.moved) {
        app.releaseFollow();
        const v = app.view;
        v.cx = m.cx0 - dx / v.zoom;
        v.cy = m.cy0 + dy / (v.zoom * Math.max(Math.sin(v.elev), 0.25));
      }
    }
  });
  window.addEventListener('mouseup', e => {
    if (m.down && !m.moved && e.target === canvas) {
      const hit = app.engine.hitTest(app.scene, m.x, m.y);
      if (hit) app.select(hit.id, { openModal: true });
      else { app.selectedId = null; app.ui._markGlossSelection(); }
    }
    m.down = false;
    document.body.classList.remove('panning');
  });
  canvas.addEventListener('dblclick', e => {
    const hit = app.engine.hitTest(app.scene, e.clientX, e.clientY);
    if (hit) app.select(hit.id, { center: true, follow: true });
  });
  canvas.addEventListener('wheel', e => {
    e.preventDefault();
    app.zoomAt(Math.pow(1.0016, -e.deltaY), e.clientX, e.clientY);
  }, { passive: false });
  canvas.addEventListener('mouseleave', () => { m.over = false; });
}

function onKey(e) {
  if (e.target && /input|select|textarea/i.test(e.target.tagName)) return;
  const helpOpen = !app.ui.dom['help-overlay'].classList.contains('hidden');
  switch (e.key) {
    case ' ':
      e.preventDefault();
      if (!helpOpen) app.togglePause();
      break;
    case '+': case '=': app.setSpeed(app.speed * 1.5); break;
    case '-': case '_': app.setSpeed(app.speed / 1.5); break;
    case 'o': app.ui.dom['tg-orbits'].click(); break;
    case 'l': app.ui.dom['tg-labels'].click(); break;
    case 'b': app.ui.dom['tg-belts'].click(); break;
    case 'g': app.ui.toggleGlossary(); break;
    case 'h': case '?': app.ui.showHelp(!helpOpen); break;
    case 'f': app.fit(null); break;
    case 'Escape':
      if (app.ui.modal.open) app.ui.closeModal();
      else if (helpOpen) app.ui.showHelp(false);
      else if (app.ui.dom['glossary'].classList.contains('open')) app.ui.toggleGlossary(false);
      else if (app.followId) app.releaseFollow();
      else { app.selectedId = null; app.ui._markGlossSelection(); }
      break;
  }
}

/* ── main loop ──────────────────────────────────────────────────────────── */
let _lastTs = 0;
function frame(ts) {
  const dt = Math.min((ts - _lastTs) / 1000 || 0.016, 0.1);
  _lastTs = ts;
  const wall = ts / 1000;

  if (!app.paused) app.engine.t += app.speed * app.dir * dt;

  // Camera follows selected body
  if (app.followId) {
    const pos = app.engine.positions(app.engine.t);
    const p = pos.get(app.followId);
    if (p) {
      const c = app.engine.compressVec(p, {});
      app.view.cx = c.x;
      app.view.cy = c.y;
    }
  }

  app.scene = app.engine.scene(app.view);

  // Hover detection under the cursor (objects move under a still cursor)
  const m = app.mouse;
  if (m.over && !m.down && app.scene) {
    const hit = app.engine.hitTest(app.scene, m.x, m.y);
    app.hoverId = hit ? hit.id : null;
    canvasCursor(hit != null);
    if (hit) app.ui.showTooltip(hit, m.x, m.y);
    else app.ui.hideTooltip();
  } else {
    app.hoverId = null;
    app.ui.hideTooltip();
  }

  app.renderer.draw(app, app.scene, wall);
  app.ui.tick();
  requestAnimationFrame(frame);
}

function canvasCursor(pointer) {
  const c = document.getElementById('sim');
  const want = pointer ? 'pointer' : (app.mouse.down ? 'grabbing' : 'grab');
  if (c.style.cursor !== want) c.style.cursor = want;
}

window.addEventListener('error', e => {
  let el = document.getElementById('err-toast');
  if (!el) {
    el = document.createElement('div');
    el.id = 'err-toast';
    el.style.cssText = 'position:fixed;left:12px;bottom:12px;z-index:99;background:#5b1620;color:#ffd9de;' +
      'padding:10px 14px;border-radius:8px;font:12px ui-monospace,monospace;max-width:520px';
    document.body.appendChild(el);
  }
  el.textContent = 'Error: ' + e.message;
});

boot();
