'use strict';
/* render.js — canvas 2D drawing. Consumes the engine scene; owns nothing
   about simulation state. */

/* ── color helpers ── */
const _rgbCache = new Map();
function hexToRgb(hex) {
  if (_rgbCache.has(hex)) return _rgbCache.get(hex);
  const h = hex.replace('#', '');
  const v = [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  _rgbCache.set(hex, v);
  return v;
}
function rgba(hex, a) {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r},${g},${b},${a})`;
}
function shade(hex, amt) { /* amt -1..1 (negative darkens) */
  const [r, g, b] = hexToRgb(hex);
  const f = c => Math.round(amt < 0 ? c * (1 + amt) : c + (255 - c) * amt);
  return `rgb(${f(r)},${f(g)},${f(b)})`;
}
function mixHex(a, b, t) {
  const A = hexToRgb(a), B = hexToRgb(b);
  return `rgb(${Math.round(lerp(A[0], B[0], t))},${Math.round(lerp(A[1], B[1], t))},${Math.round(lerp(A[2], B[2], t))})`;
}

const KIND_STYLE = {
  artery: { core: '#ff5964', glow: 0.17, w: 4.6, cw: 1.7, dash: null },
  vein:   { core: '#6f86ff', glow: 0.14, w: 4.0, cw: 1.5, dash: null },
  lymph:  { core: '#9be564', glow: 0.13, w: 2.8, cw: 1.3, dash: [7, 6] },
  air:    { core: '#7cc4ff', glow: 0.12, w: 3.2, cw: 1.2, dash: [3, 5] },
  urine:  { core: '#d9c94a', glow: 0.10, w: 2.2, cw: 1.1, dash: [4, 4] },
  chyme:  { core: '#d9a06a', glow: 0.11, w: 2.6, cw: 1.2, dash: [5, 4] },
  nerve:  { core: '#f5d76e', glow: 0.12, w: 2.2, cw: 1.1, dash: [2, 4] },
};

class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.dpr = 1;
    this.resize();
  }

  resize() {
    this.dpr = window.devicePixelRatio || 1;
    const w = window.innerWidth, h = window.innerHeight;
    this.canvas.width = Math.round(w * this.dpr);
    this.canvas.height = Math.round(h * this.dpr);
    this.canvas.style.width = w + 'px';
    this.canvas.style.height = h + 'px';
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.W = w; this.H = h;
  }

  draw(app, scene, wall) {
    const ctx = this.ctx, W = this.W, H = this.H;
    const env = scene.env;

    /* ── background ── */
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#060913');
    bg.addColorStop(1, '#0a101f');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    /* soft aura behind the torso */
    const aura = ctx.createRadialGradient(W / 2, H * 0.42, 10, W / 2, H * 0.42, Math.min(W, H) * 0.55);
    aura.addColorStop(0, 'rgba(124,196,255,0.055)');
    aura.addColorStop(1, 'rgba(124,196,255,0)');
    ctx.fillStyle = aura;
    ctx.fillRect(0, 0, W, H);

    /* ── body silhouette (fever warms the outline) ── */
    const feverT = clamp((env.coreTemp - 37) / 1.8, 0, 0.55);
    const strokeC = mixHex('#4d5d86', '#ff9a76', feverT);
    const bodyPath = new Path2D();
    scene.bodyPts.forEach((p, i) => i ? bodyPath.lineTo(p[0], p[1]) : bodyPath.moveTo(p[0], p[1]));
    bodyPath.closePath();
    ctx.fillStyle = 'rgba(15,23,44,0.72)';
    ctx.fill(bodyPath);
    ctx.strokeStyle = strokeC;
    ctx.lineWidth = 1.6;
    ctx.stroke(bodyPath);

    /* ── skin layer (integumentary): flush + sweat glints, under everything ── */
    const skin = scene.organs.find(o => o.o.draw === 'skin');
    if (skin) this._drawSkin(ctx, skin, scene, wall);

    /* ── interstitial edema (bluish tissue pools) ── */
    if (scene.edema > 0.02) {
      for (const a of scene.edemaAnchors) {
        const r = Math.min(W, H) * 0.07 * (1 + scene.edema);
        const g = ctx.createRadialGradient(a[0], a[1], 0, a[0], a[1], r);
        g.addColorStop(0, `rgba(110,150,255,${0.20 * scene.edema})`);
        g.addColorStop(1, 'rgba(110,150,255,0)');
        ctx.fillStyle = g;
        ctx.fillRect(a[0] - r, a[1] - r, r * 2, r * 2);
      }
    }

    /* ── vessel layers ── */
    for (const f of scene.flows) this._drawFlow(ctx, f, app);

    /* ── flowing particles (under organs, over vessels) ── */
    if (app.opts.particles) for (const f of scene.flows) this._drawParticles(ctx, f);

    /* ── organs on top (skin handled above) ── */
    for (const o of scene.organs) {
      if (o.o.draw === 'skin') continue;
      this._drawOrgan(ctx, o, scene, wall, app);
    }

    /* ── hover + selection ── */
    this._drawHighlights(ctx, app, scene, wall);

    /* ── labels ── */
    if (app.opts.labels) this._drawLabels(ctx, app, scene);
  }

  _drawFlow(ctx, f, app) {
    const st = KIND_STYLE[f.kind] || KIND_STYLE.artery;
    const hovered = app.hoverId === f.id;
    const dim = f.sysId !== _focusSys(app);

    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    /* soft glow under-stroke */
    ctx.beginPath();
    f.pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]));
    ctx.strokeStyle = rgba(st.core, st.glow * (hovered ? 2.1 : 1) * (dim ? 0.35 : 1));
    ctx.lineWidth = st.w + (hovered ? 2.5 : 0);
    ctx.stroke();

    /* core stroke */
    if (st.dash) ctx.setLineDash(st.dash);
    ctx.strokeStyle = rgba(st.core, (hovered ? 1 : 0.78) * (dim ? 0.4 : 1));
    ctx.lineWidth = st.cw + (hovered ? 0.8 : 0);
    ctx.stroke();
    ctx.restore();
  }

  _drawParticles(ctx, f) {
    for (const p of f.particles) {
      if (p.wbc) {
        ctx.fillStyle = 'rgba(255,255,255,0.18)';
        ctx.beginPath(); ctx.arc(p.x, p.y, 4.2, 0, TAU); ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(p.x, p.y, 2.3, 0, TAU); ctx.fill();
      } else if (f.kind === 'lymph') {
        ctx.fillStyle = mixHex('#cfe9a2', '#9be564', p.tint * 0.5);
        ctx.beginPath(); ctx.arc(p.x, p.y, 1.3 * p.size, 0, TAU); ctx.fill();
      } else if (f.kind === 'artery') {
        /* bright oxygenated red */
        ctx.fillStyle = mixHex('#ff7a6e', '#ffc0ae', p.tint * 0.6);
        ctx.beginPath(); ctx.arc(p.x, p.y, 1.6 * p.size, 0, TAU); ctx.fill();
      } else if (f.kind === 'air') {
        /* pale breath, brighter at the top of each inhale */
        ctx.fillStyle = mixHex('#8fc8ee', '#cfe8ff', 0.3 + 0.5 * p.tint);
        ctx.beginPath(); ctx.arc(p.x, p.y, 1.5 * p.size, 0, TAU); ctx.fill();
      } else if (f.kind === 'nerve') {
        /* signalling pulses */
        ctx.fillStyle = mixHex('#f5d76e', '#fff2b8', p.tint * 0.6);
        ctx.beginPath(); ctx.arc(p.x, p.y, 1.3 * p.size, 0, TAU); ctx.fill();
      } else if (f.kind === 'urine') {
        ctx.fillStyle = mixHex('#d9c94a', '#efe27a', p.tint * 0.5);
        ctx.beginPath(); ctx.arc(p.x, p.y, 1.2 * p.size, 0, TAU); ctx.fill();
      } else if (f.kind === 'chyme') {
        ctx.fillStyle = mixHex('#c99a6a', '#e2b984', p.tint * 0.6);
        ctx.beginPath(); ctx.arc(p.x, p.y, 1.6 * p.size, 0, TAU); ctx.fill();
      } else {
        /* venous: darker, bluer red */
        ctx.fillStyle = mixHex('#c96280', '#8a6ac2', p.tint * 0.55);
        ctx.beginPath(); ctx.arc(p.x, p.y, 1.5 * p.size, 0, TAU); ctx.fill();
      }
    }
  }

  _drawOrgan(ctx, o, scene, wall, app) {
    const col = o.o.color || '#9be564';
    const dim = o.sysId !== _focusSys(app);
    const aDim = dim ? 0.45 : 1;

    if (o.o.draw === 'nodegroup') {
      /* node chains brighten and pulse with immune activity */
      const na = clamp(scene.env.nodeActivity, 0, 1);
      const inf = clamp(scene.env.infection / 100, 0, 1);
      const breathe = 1 + 0.10 * Math.sin(wall * 2.1 + o.center[0] * 3.7) * na;
      const r = Math.max(o.rad * 0.9, 3.4) * breathe;
      for (const c of o.centers) {
        ctx.beginPath();
        ctx.arc(c[0], c[1], r, 0, TAU);
        ctx.fillStyle = rgba(col, 0.30 * na * aDim);
        ctx.fill();
        ctx.strokeStyle = rgba(col, (0.65 + inf * 0.3) * aDim);
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
      return;
    }

    /* blob / pulse / inhale organ */
    const pulseAmp = o.o.draw === 'pulse' ? 0.075 : o.o.draw === 'inhale' ? 0.05 : 0;
    const scale = 1 + pulseAmp * o.pulse;
    ctx.save();
    ctx.translate(o.center[0], o.center[1]);
    ctx.scale(scale, scale);
    ctx.translate(-o.center[0], -o.center[1]);

    const path = new Path2D();
    o.pts.forEach((p, i) => i ? path.lineTo(p[0], p[1]) : path.moveTo(p[0], p[1]));
    path.closePath();

    /* glowKey: hormones light their gland up (adrenaline → adrenals, etc.) */
    const gk = o.o.glowKey
      ? clamp((scene.env[o.o.glowKey] || 0) / (o.o.glowMax || 1), 0, 1)
      : 0;
    const baseAlpha = (o.o.alpha != null ? o.o.alpha : 1) * aDim;

    if (!dim || gk > 0) {
      const glowR = Math.max(o.rad * (o.pulse > 0 ? 3.4 : 2.0), 12);
      const glow = ctx.createRadialGradient(o.center[0], o.center[1], 0, o.center[0], o.center[1], glowR);
      glow.addColorStop(0, rgba(col, (0.22 + 0.16 * o.pulse + 0.3 * gk) * baseAlpha));
      glow.addColorStop(1, rgba(col, 0));
      ctx.fillStyle = glow;
      ctx.fillRect(o.center[0] - glowR, o.center[1] - glowR, glowR * 2, glowR * 2);
    }

    const g = ctx.createRadialGradient(
      o.center[0] - o.rad * 0.3, o.center[1] - o.rad * 0.35, o.rad * 0.15,
      o.center[0], o.center[1], o.rad * 1.25);
    g.addColorStop(0, shade(col, 0.25 + 0.3 * gk));
    g.addColorStop(1, shade(col, -0.38 + 0.25 * gk));
    ctx.globalAlpha = baseAlpha;
    ctx.fillStyle = g;
    ctx.fill(path);
    ctx.strokeStyle = rgba(col, 0.85 * aDim);
    ctx.lineWidth = 1.2;
    ctx.stroke(path);
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  /* the body surface itself: warm flush with vasodilation, sweat glints */
  _drawSkin(ctx, skin, scene, wall) {
    const env = scene.env;
    const flush = clamp(env.skinFlow || 0, 0, 1);
    const bodyPath = new Path2D();
    scene.bodyPts.forEach((p, i) => i ? bodyPath.lineTo(p[0], p[1]) : bodyPath.moveTo(p[0], p[1]));
    bodyPath.closePath();
    ctx.fillStyle = `rgba(232,150,130,${0.05 + 0.22 * flush})`;
    ctx.fill(bodyPath);
    ctx.strokeStyle = `rgba(240,180,160,${0.25 + 0.4 * flush})`;
    ctx.lineWidth = 1.2;
    ctx.stroke(bodyPath);

    /* sweat glints at the gland clusters */
    const sweat = clamp((env.sweatRate || 0) / 2, 0, 1);
    if (sweat > 0.06) {
      for (let i = 0; i < skin.centers.length; i++) {
        const c = skin.centers[i];
        const tw = 0.5 + 0.5 * Math.sin(wall * 3 + i * 2.4);
        ctx.fillStyle = `rgba(190,230,255,${(0.15 + 0.5 * sweat) * tw})`;
        ctx.beginPath();
        ctx.arc(c[0], c[1], 1.6 + sweat * 1.6 * tw, 0, TAU);
        ctx.fill();
      }
    }
  }

  _drawHighlights(ctx, app, scene, wall) {
    const ring = (x, y, r, col, phase) => {
      ctx.beginPath();
      ctx.arc(x, y, r + 3 + 2.5 * Math.sin(phase), 0, TAU);
      ctx.strokeStyle = col;
      ctx.lineWidth = 1.8;
      ctx.stroke();
    };

    if (app.hoverId) {
      const a = app.engine.anchor(scene, app.hoverId);
      if (a) ring(a.x, a.y, a.r, 'rgba(220,235,255,0.55)', wall * 3);
    }
    if (app.selectedId) {
      const a = app.engine.anchor(scene, app.selectedId);
      if (a) ring(a.x, a.y, a.r + 3, 'rgba(255,255,255,0.85)', wall * 2.4);
    }
  }

  _drawLabels(ctx, app, scene) {
    ctx.font = '11.5px ui-sans-serif, system-ui, sans-serif';
    ctx.textBaseline = 'middle';

    /* greedy collision resolver: hovered/selected labels win, then big
       organs, then flows — anything that doesn't fit is skipped (hover
       reveals it) */
    const placed = [];
    const fits = (x0, y, w) =>
      placed.every(p => Math.abs(y - p.y) > 13 || x0 + w < p.x - 4 || x0 > p.x + p.w + 4);
    const items = [...scene.labels].sort((a, b) => {
      const pa = (a.id === app.hoverId || a.id === app.selectedId) ? 2 : 0;
      const pb = (b.id === app.hoverId || b.id === app.selectedId) ? 2 : 0;
      if (pa !== pb) return pb - pa;
      return (b.r || 0) - (a.r || 0);
    });

    for (const l of items) {
      const left = l.side === 'left';
      const w = ctx.measureText(l.text).width;
      const x0 = left ? l.x - 8 - w : l.x + 8;
      if (!fits(x0, l.y, w)) continue;
      placed.push({ x: x0, y: l.y, w });

      const def = window.BodyData.SYSTEMS[l.sysId];
      const col = def ? def.color : '#8fa3c8';
      const on = l.id === app.hoverId || l.id === app.selectedId;
      ctx.beginPath();
      ctx.arc(l.x, l.y, 2, 0, TAU);
      ctx.fillStyle = rgba(col, on ? 1 : 0.75);
      ctx.fill();
      ctx.textAlign = left ? 'right' : 'left';
      ctx.fillStyle = on ? '#eef4ff' : 'rgba(219,230,255,0.72)';
      ctx.fillText(l.text, left ? l.x - 8 : l.x + 8, l.y);
    }
    ctx.textAlign = 'left';
  }
}

/* structures of the system under the cursor render at full strength; the
   sibling system dims slightly for readability */
function _focusSys(app) {
  if (app.hoverId) return app.hoverId.split(':')[0];
  if (app.selectedId) return app.selectedId.split(':')[0];
  return null;
}
