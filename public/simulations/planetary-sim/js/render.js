'use strict';
/* ============================================================================
   render.js — canvas drawing: starfield, grid, belts, orbits, bodies,
   rings, comet tails, highlights and labels.
   ========================================================================== */

const _hexCache = new Map();
function hexToRgb(hex) {
  let c = _hexCache.get(hex);
  if (!c) {
    const h = hex.replace('#', '');
    c = [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
    _hexCache.set(hex, c);
  }
  return c;
}
function rgba(hex, a) {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r},${g},${b},${a})`;
}
function shade(hex, amt) {   // amt: -1 (black) .. +1 (white)
  const [r, g, b] = hexToRgb(hex);
  const f = v => Math.round(amt >= 0 ? v + (255 - v) * amt : v * (1 + amt));
  return `rgb(${f(r)},${f(g)},${f(b)})`;
}

const GRID_RADII = [0.05, 0.1, 0.25, 0.5, 1, 2, 5, 10, 20, 30, 50, 100, 200];

class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.stars = [];
    this.resize();
  }

  resize() {
    const dpr = window.devicePixelRatio || 1;
    this.W = window.innerWidth;
    this.H = window.innerHeight;
    this.canvas.width = Math.round(this.W * dpr);
    this.canvas.height = Math.round(this.H * dpr);
    this.canvas.style.width = this.W + 'px';
    this.canvas.style.height = this.H + 'px';
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this._genStars();
  }

  _genStars() {
    const rnd = mulberry32('starfield');
    this.stars = [];
    for (let i = 0; i < 480; i++) {
      this.stars.push({
        x: rnd(), y: rnd(),
        r: 0.4 + rnd() * (rnd() < 0.12 ? 1.6 : 0.9),
        a: 0.15 + rnd() * 0.7,
        tw: rnd() * Math.PI * 2,
        twSpeed: 0.5 + rnd() * 2,
      });
    }
  }

  /* ── main entry ──────────────────────────────────────────────────────── */
  draw(app, scene, wall) {
    const ctx = this.ctx;
    const view = app.view;
    const engine = app.engine;
    const opts = app.opts;
    const sinE = Math.sin(view.elev);

    // Deep space background
    const bg = ctx.createLinearGradient(0, 0, 0, this.H);
    bg.addColorStop(0, '#050810');
    bg.addColorStop(1, '#0a1124');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, this.W, this.H);

    this._drawStarfield(wall);

    if (opts.grid) this._drawGrid(engine, scene, view, sinE);
    if (opts.belts) this._drawBelts(engine, view, sinE);

    const toScreen = (wx, wy, wz) => ({
      x: (wx - view.cx) * view.zoom + this.W / 2,
      y: this.H / 2 - ((wy - view.cy) * sinE + wz * Math.cos(view.elev)) * view.zoom,
    });

    if (opts.orbits) {
      this._drawOrbits(engine, scene, view, toScreen);
      this._drawMoonOrbits(scene, sinE);
    }
    this._drawCometTails(scene);

    for (const it of scene.items) {
      if (!it.visible) continue;
      if (it.d.def.rings) this._drawRings(it, view, 'back');
      if (it.d.level === 0) this._drawStar(it);
      else this._drawSphere(it, scene.star);
    }
    for (const it of scene.items) {
      if (it.visible && it.d.def.rings) this._drawRings(it, view, 'front');
    }

    this._drawHighlights(app, scene, wall);
    if (opts.labels) this._drawLabels(scene);
  }

  /* ── layers ──────────────────────────────────────────────────────────── */
  _drawStarfield(wall) {
    const ctx = this.ctx;
    for (const s of this.stars) {
      const a = s.a * (0.72 + 0.28 * Math.sin(wall * s.twSpeed + s.tw));
      ctx.fillStyle = `rgba(210,225,255,${a})`;
      ctx.beginPath();
      ctx.arc(s.x * this.W, s.y * this.H, s.r, 0, 7);
      ctx.fill();
    }
  }

  _drawGrid(engine, scene, view, sinE) {
    const ctx = this.ctx;
    const star = scene.star;
    const maxDim = Math.max(this.W, this.H);
    ctx.font = '10px ui-monospace, monospace';
    for (const au of GRID_RADII) {
      const px = engine.compressR(au) * view.zoom;
      if (px < 48 || px > maxDim * 3) continue;
      ctx.strokeStyle = 'rgba(140,170,220,0.10)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(star.sx, star.sy, px, px * sinE, 0, 0, 7);
      ctx.stroke();
      if (px > 90) {
        ctx.fillStyle = 'rgba(160,185,230,0.35)';
        ctx.textAlign = 'left';
        ctx.fillText(`${au} AU`, star.sx + 6, star.sy - px * sinE - 5);
      }
    }
  }

  _drawBelts(engine, view, sinE) {
    const ctx = this.ctx;
    const t = engine.t;
    const tmp = { x: 0, y: 0, z: 0 };
    for (const belt of engine.belts) {
      ctx.fillStyle = belt.color;
      for (const p of belt.particles) {
        const th = p.th + (2 * Math.PI * t) / p.rate;
        engine.compressVec({ x: p.r * Math.cos(th), y: p.r * Math.sin(th), z: p.z }, tmp);
        const sx = (tmp.x - view.cx) * view.zoom + this.W / 2;
        const sy = this.H / 2 - ((tmp.y - view.cy) * sinE + tmp.z * Math.cos(view.elev)) * view.zoom;
        if (sx < -10 || sx > this.W + 10 || sy < -10 || sy > this.H + 10) continue;
        ctx.globalAlpha = belt.alpha * p.s;
        ctx.beginPath();
        ctx.arc(sx, sy, 0.9, 0, 7);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  _drawOrbits(engine, scene, view, toScreen) {
    const ctx = this.ctx;
    const sel = app_selectedId();
    for (const d of engine.bodies) {
      if (d.level !== 1 || !d.el) continue;
      const pts = engine.orbitPathU(d);
      ctx.beginPath();
      let started = false;
      for (const p of pts) {
        const s = toScreen(p.x, p.y, p.z);
        if (!started) { ctx.moveTo(s.x, s.y); started = true; }
        else ctx.lineTo(s.x, s.y);
      }
      const isSel = d.id === sel;
      const isHover = d.id === app_hoverId();
      ctx.strokeStyle = rgba(d.def.color, isSel ? 0.65 : isHover ? 0.5 : 0.26);
      ctx.lineWidth = isSel ? 1.6 : 1;
      ctx.stroke();
    }
  }

  _drawMoonOrbits(scene, sinE) {
    const ctx = this.ctx;
    for (const it of scene.items) {
      if (it.d.level !== 2 || !it.visible) continue;
      if (it.moonOrbitPx < 16 || it.moonOrbitPx > Math.max(this.W, this.H) * 2) continue;
      const par = scene.byId.get(it.d.def.parent)._item;
      ctx.strokeStyle = rgba(it.d.def.color, 0.2);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(par.sx, par.sy, it.moonOrbitPx, it.moonOrbitPx * sinE, 0, 0, 7);
      ctx.stroke();
    }
  }

  _drawCometTails(scene) {
    const ctx = this.ctx;
    const star = scene.star;
    for (const it of scene.items) {
      if (it.d.def.type !== 'comet' || !it.visible) continue;
      const r = it.distStarAu;
      const act = clamp(1.7 / r, 0, 1) * (r < 8 ? 1 : 0);
      if (act < 0.04) continue;
      const ang = Math.atan2(it.sy - star.sy, it.sx - star.sx);
      const len = 40 + 190 * act;

      const taper = (a, L, w, c0, c1) => {
        const px = Math.cos(a + Math.PI / 2) * w, py = Math.sin(a + Math.PI / 2) * w;
        const tx = it.sx + Math.cos(a) * L, ty = it.sy + Math.sin(a) * L;
        const g = ctx.createLinearGradient(it.sx, it.sy, tx, ty);
        g.addColorStop(0, c0); g.addColorStop(1, c1);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(it.sx - px, it.sy - py);
        ctx.lineTo(it.sx + px, it.sy + py);
        ctx.lineTo(tx, ty);
        ctx.closePath();
        ctx.fill();
      };
      // Ion tail (straight, blue) + dust tail (curved off-axis, warm)
      taper(ang, len, 1.5 + 4 * act, `rgba(160,220,255,${0.55 * act})`, 'rgba(160,220,255,0)');
      taper(ang + 0.16, len * 0.7, 3 + 7 * act, `rgba(232,217,168,${0.4 * act})`, 'rgba(232,217,168,0)');
      // Coma glow
      const cg = ctx.createRadialGradient(it.sx, it.sy, 0, it.sx, it.sy, it.drawPx * 3.5 + 6);
      cg.addColorStop(0, `rgba(200,235,255,${0.5 * act})`);
      cg.addColorStop(1, 'rgba(200,235,255,0)');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.arc(it.sx, it.sy, it.drawPx * 3.5 + 6, 0, 7);
      ctx.fill();
    }
  }

  /* ── bodies ──────────────────────────────────────────────────────────── */
  _drawStar(it) {
    const ctx = this.ctx;
    const c = it.d.def.color;
    const r = it.drawPx;
    const glow = (radius, alpha) => {
      const g = ctx.createRadialGradient(it.sx, it.sy, r * 0.4, it.sx, it.sy, radius);
      g.addColorStop(0, rgba(c, alpha));
      g.addColorStop(1, rgba(c, 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(it.sx, it.sy, radius, 0, 7);
      ctx.fill();
    };
    glow(r * 8, 0.16);
    glow(r * 3, 0.4);
    const core = ctx.createRadialGradient(it.sx, it.sy, 0, it.sx, it.sy, r);
    core.addColorStop(0, '#fff8e8');
    core.addColorStop(0.55, shade(c, 0.25));
    core.addColorStop(1, c);
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(it.sx, it.sy, r, 0, 7);
    ctx.fill();
  }

  _drawSphere(it, starItem) {
    const ctx = this.ctx;
    const c = it.d.def.color;
    const r = it.drawPx;
    const ang = Math.atan2(starItem.sy - it.sy, starItem.sx - it.sx);
    const gx = it.sx + Math.cos(ang) * r * 0.38;
    const gy = it.sy + Math.sin(ang) * r * 0.38;
    const g = ctx.createRadialGradient(gx, gy, r * 0.1, it.sx, it.sy, r * 1.02);
    g.addColorStop(0, shade(c, 0.42));
    g.addColorStop(0.55, c);
    g.addColorStop(1, shade(c, -0.72));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(it.sx, it.sy, r, 0, 7);
    ctx.fill();
    if (r > 2.5) {
      ctx.strokeStyle = 'rgba(255,255,255,0.10)';
      ctx.lineWidth = Math.max(1, r * 0.06);
      ctx.stroke();
    }
  }

  _drawRings(it, view, part) {
    const ctx = this.ctx;
    const rg = it.d.def.rings;
    const squish = Math.abs(Math.sin(view.elev + rg.tiltDeg * DEG));
    const start = part === 'back' ? Math.PI : 0;
    const end = part === 'back' ? Math.PI * 2 : Math.PI;
    for (const band of rg.bands) {
      const R = ((band.r0 + band.r1) / 2) * it.drawPx;
      ctx.strokeStyle = rgba(rg.color, band.alpha * (rg.opacity != null ? rg.opacity : 1));
      ctx.lineWidth = Math.max(0.8, (band.r1 - band.r0) * it.drawPx);
      ctx.beginPath();
      ctx.ellipse(it.sx, it.sy, R, R * squish, 0, start, end);
      ctx.stroke();
    }
  }

  /* ── overlays ────────────────────────────────────────────────────────── */
  _drawHighlights(app, scene, wall) {
    const ctx = this.ctx;
    const pulse = 1.5 * Math.sin(wall * 4);
    const ringFor = (it, color, dash, r) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.5;
      ctx.setLineDash(dash || []);
      ctx.beginPath();
      ctx.arc(it.sx, it.sy, Math.max(r, 10) + pulse, 0, 7);
      ctx.stroke();
      ctx.setLineDash([]);
    };
    const gh = app_glossaryHoverId();
    if (gh && scene.byId.get(gh)) ringFor(scene.byId.get(gh)._item, 'rgba(160,210,255,0.55)', [4, 4], scene.byId.get(gh)._item.drawPx + 6);
    const hv = app_hoverId();
    if (hv && hv !== app_selectedId() && scene.byId.get(hv)) ringFor(scene.byId.get(hv)._item, 'rgba(255,255,255,0.35)', [], scene.byId.get(hv)._item.drawPx + 4);
    const sel = app_selectedId();
    if (sel && scene.byId.get(sel)) {
      const it = scene.byId.get(sel)._item;
      ringFor(it, 'rgba(140,200,255,0.95)', [], it.drawPx + 6);
      // leader tick toward its parent
      if (it.d.parentRef) {
        const par = it.parentName && scene.byId.get(it.d.def.parent)._item;
        if (par && Math.hypot(par.sx - it.sx, par.sy - it.sy) > 60) {
          ctx.strokeStyle = 'rgba(140,200,255,0.25)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(it.sx, it.sy);
          ctx.lineTo(par.sx, par.sy);
          ctx.stroke();
        }
      }
    }
  }

  _drawLabels(scene) {
    const ctx = this.ctx;
    ctx.textAlign = 'center';
    for (const it of scene.items) {
      if (!it.visible) continue;
      const d = it.d;
      if (d.level === 2 && it.moonOrbitPx < 30) continue;
      const isStar = d.level === 0;
      const size = isStar ? 12 : d.level === 2 ? 10 : 11;
      const x = it.sx;
      const y = it.sy + it.drawPx + (isStar ? 22 : 14);
      ctx.font = `${d.id === app_selectedId() ? 700 : 500} ${size}px ui-sans-serif, system-ui`;
      ctx.fillStyle = 'rgba(5,10,20,0.8)';
      ctx.fillText(d.def.name, x + 1, y + 1);
      ctx.fillStyle = d.id === app_selectedId()
        ? 'rgba(190,225,255,0.98)'
        : d.level === 2 ? 'rgba(200,215,240,0.6)' : 'rgba(215,230,255,0.85)';
      ctx.fillText(d.def.name, x, y);
    }
  }
}

/* Small hooks so the renderer can read selection state without a circular
   dependency — main.js assigns these at boot. */
let _appRef = null;
function app_selectedId()      { return _appRef ? _appRef.selectedId : null; }
function app_hoverId()         { return _appRef ? _appRef.hoverId : null; }
function app_glossaryHoverId() { return _appRef ? _appRef.glossaryHover : null; }
