'use strict';
/* ============================================================================
   engine.js — simulation state, scene computation and hit-testing.

   The engine is fully data-driven: it reads a system definition registered
   in data.js (see README for the schema) and exposes compressed-world scene
   items each frame for the renderer and the UI.

   Distances are kept in AU internally. "Compact" display mode compresses
   orbital radii with a power law (r^exp) so that inner and outer systems are
   visible together; "realistic" mode uses true scale.
   ========================================================================== */

/* Deterministic PRNG (mulberry32) + string hash, for belt particles. */
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

/* Display radius in base pixels from body radius (km), power-law compressed. */
function drawBasePx(b) {
  const r = Math.pow(Math.max(b.radiusKm, 1), 0.4) * 0.18;
  const min = b.type === 'moon' ? 1.3 : (b.type === 'star' ? 6 : 2.2);
  return Math.max(r, min);
}

class Engine {
  constructor() {
    this.def = null;
    this.t = 0;                 // days since system epoch
    this.mode = 'compact';      // 'compact' | 'realistic'
    this.bodies = [];           // prepared body descriptors (star first)
    this.byId = new Map();
    this.belts = [];
    this._order = [];           // bodies sorted parents-first
    this._orbitCache = new Map();
    this._positions = new Map();
    this._fitZoomRef = 50;      // zoom at last full fit — drives size growth
    this.innerAU = 1;
  }

  /* Prepare a system definition: derive orbital params, hierarchy, belts. */
  setSystem(def) {
    this.def = def;
    this.t = 0;
    this.mode = 'compact';
    this._orbitCache.clear();

    const all = [def.star, ...def.bodies];
    this.bodies = all.map(b => {
      const d = { def: b, id: b.id, level: 0, parentRef: null, children: [], siblingIndex: 0 };
      if (b.orbit) {
        d.aU = b.orbit.aAu != null ? b.orbit.aAu : b.orbit.aKm / AU_KM;
        d.e = b.orbit.e || 0;
        d.meanAnom = b.orbit.meanLongDeg != null
          ? b.orbit.meanLongDeg - b.orbit.periDeg
          : (b.orbit.phaseDeg || 0);
        d.periU = d.aU * (1 - d.e);
        d.apU = d.aU * (1 + d.e);
        d.periodDays = b.orbit.periodDays;
        d.el = Object.assign({}, b.orbit, { aU: d.aU, meanAnomDeg: d.meanAnom });
      } else {
        d.aU = 0; d.e = 0; d.periU = 0; d.apU = 0; d.periodDays = 0;
      }
      d.drawBase = drawBasePx(b);
      return d;
    });

    this.byId.clear();
    this.bodies.forEach(d => this.byId.set(d.id, d));
    this.bodies.forEach(d => {
      if (d.def.parent) {
        const p = this.byId.get(d.def.parent);
        d.parentRef = p;
        d.level = p.level + 1;
        d.siblingIndex = p.children.length;
        p.children.push(d);
      }
    });
    this._order = [...this.bodies].sort((a, b) => a.level - b.level);
    this.innerAU = Math.min(...this.bodies.filter(d => d.level === 1).map(d => d.periU));

    // Asteroid / Kuiper belts: deterministic particle fields.
    this.belts = (def.belts || []).map(bt => {
      const rnd = mulberry32(hashStr(def.id + '::' + bt.name));
      const particles = [];
      for (let i = 0; i < bt.count; i++) {
        const r = bt.innerAu + (bt.outerAu - bt.innerAu) * Math.pow(rnd(), 0.9);
        particles.push({
          r,
          th: rnd() * Math.PI * 2,
          z: (rnd() + rnd() - 1) * (bt.thickness || 0.05) * r,
          s: 0.45 + rnd() * 0.55,
          rate: 365.25 * Math.pow(r, 1.5),   // Kepler: P(days) for r in AU
        });
      }
      return Object.assign({}, bt, { particles });
    });
  }

  setMode(m) {
    if (m === this.mode) return;
    this.mode = m;
    this._orbitCache.clear();
  }

  /* Radius compression for the current display mode. */
  compressR(rAu) {
    return this.mode === 'realistic'
      ? rAu
      : Math.pow(Math.max(rAu, 1e-9), this.def.settings.distanceExp || 0.55);
  }
  compressVec(v, out) {
    const r = Math.hypot(v.x, v.y);
    if (r < 1e-12) { out.x = out.y = out.z = 0; return out; }
    const f = this.compressR(r) / r;
    out.x = v.x * f; out.y = v.y * f; out.z = v.z * f;
    return out;
  }

  /* True-scale positions (AU) of every body at time t, parents first. */
  positions(t) {
    const map = this._positions;
    map.clear();
    map.set(this.def.star.id, { x: 0, y: 0, z: 0 });
    for (const d of this._order) {
      if (!d.el) continue;
      const p = orbitPosition(d.el, t);
      if (d.level === 1) {
        map.set(d.id, p);
      } else {
        const pp = map.get(d.def.parent);
        map.set(d.id, { x: pp.x + p.x, y: pp.y + p.y, z: pp.z + p.z });
      }
    }
    return map;
  }

  /* Cached orbit polyline in compressed world space (level-1 bodies). */
  orbitPathU(d) {
    let pts = this._orbitCache.get(d.id);
    if (!pts) {
      const n = d.e > 0.5 ? 240 : 160;
      pts = [];
      const tmp = { x: 0, y: 0, z: 0 };
      for (let i = 0; i <= n; i++) {
        const s = stateFromE(d.el, (i / n) * Math.PI * 2);
        this.compressVec(s, tmp);
        pts.push({ x: tmp.x, y: tmp.y, z: tmp.z });
      }
      this._orbitCache.set(d.id, pts);
    }
    return pts;
  }

  /* Build the drawable scene for the current camera. Returns items sorted
     far-to-near, each with screen position, depth, draw radius and live stats. */
  scene(view) {
    const t = this.t;
    const pos = this.positions(t);
    const sinE = Math.sin(view.elev), cosE = Math.cos(view.elev);
    const { zoom, width: W, height: H, cx, cy } = view;
    const growth = clamp(Math.pow(zoom / this._fitZoomRef, 0.18), 1, 4);
    const starCap = Math.max(this.compressR(this.innerAU) * zoom * 0.42, 4);
    const tmp = { x: 0, y: 0, z: 0 };
    const items = [];

    for (const d of this._order) {
      const b = d.def;
      let wx = 0, wy = 0, wz = 0;
      let distParentAu = 0;

      if (d.level > 0) {
        const parItem = this.byId.get(b.parent)._item;
        const pp = pos.get(b.parent);
        const p = pos.get(d.id);
        const lvx = p.x - pp.x, lvy = p.y - pp.y, lvz = p.z - pp.z;
        distParentAu = Math.hypot(lvx, lvy, lvz);
        this.compressVec({ x: lvx, y: lvy, z: lvz }, tmp);
        let lx = tmp.x, ly = tmp.y, lz = tmp.z;
        let offU = Math.hypot(lx, ly);

        if (d.level === 2) {
          // Keep moons clear of the parent's disc when zoomed out.
          const nSib = d.parentRef.children.length;
          const minU = (parItem.drawPx + 5 + d.siblingIndex * 2.4) / zoom;
          if (offU > 1e-9 && offU < minU) {
            const k = minU / offU;
            lx *= k; ly *= k; lz *= k;
            offU = minU;
          }
          d.moonOrbitU = Math.max(offU, (parItem.drawPx + 4 + nSib * 2.4) / zoom);
        }
        wx = parItem.wx + lx; wy = parItem.wy + ly; wz = parItem.wz + lz;
      }

      const rx = wx - cx, ry = wy - cy;
      const sx = rx * zoom + W / 2;
      const syUp = ry * sinE + wz * cosE;
      const sy = H / 2 - syUp * zoom;
      const depth = ry * cosE - wz * sinE;      // larger = farther from camera
      const parent = d.level > 0 ? this.byId.get(b.parent) : null;
      const parentMass = d.level === 1 ? this.def.star.massKg
                       : d.level === 2 ? this.byId.get(b.parent).def.massKg : 0;
      const pAbs = pos.get(d.id);
      const rTrue = Math.hypot(pAbs.x, pAbs.y, pAbs.z);

      let drawPx = d.drawBase * growth;
      if (d.level === 0) drawPx = clamp(Math.min(d.drawBase * 1.35, starCap), 4, 400) * growth;

      const item = {
        d, id: d.id, sx, sy, depth, wx, wy, wz, drawPx,
        distParentAu,
        distStarAu: d.level === 0 ? 0 : Math.hypot(pAbs.x, pAbs.y, pAbs.z),
        speedKms: distParentAu > 0 ? visVivaKms(parentMass, distParentAu, d.aU) : 0,
        moonOrbitPx: d.moonOrbitU != null ? d.moonOrbitU * zoom : 0,
        visible: sx > -100 && sx < W + 100 && sy > -100 && sy < H + 100,
      };
      item.parentName = parent ? parent.def.name : null;
      d._item = item;
      items.push(item);
    }

    items.sort((a, b) => b.depth - a.depth);   // far first
    return { items, byId: this.byId, star: this.byId.get(this.def.star.id)._item };
  }

  /* Pick the topmost body near screen point (mx, my). */
  hitTest(scene, mx, my) {
    let best = null, bestScore = Infinity;
    for (const it of scene.items) {
      if (!it.visible) continue;
      const thr = Math.max(it.drawPx * 1.3 + 4, 9);
      const dd = Math.hypot(mx - it.sx, my - it.sy);
      if (dd <= thr) {
        const score = dd - it.drawPx * 0.5 + (it.d.level === 2 ? -2.5 : 0);
        if (score < bestScore) { bestScore = score; best = it; }
      }
    }
    return best;
  }

  /* Largest orbit radius (AU) — for fitting the view.
     kinds: array of types to include, or null for everything incl. belts. */
  fitRadius(kinds) {
    let r = 0, any = false;
    for (const d of this.bodies) {
      if (d.level !== 1) continue;
      if (kinds && !kinds.includes(d.def.type)) continue;
      r = Math.max(r, d.apU); any = true;
    }
    if (!kinds) for (const bt of this.belts) r = Math.max(r, bt.outerAu);
    return any || r > 0 ? r : 1;
  }
}
