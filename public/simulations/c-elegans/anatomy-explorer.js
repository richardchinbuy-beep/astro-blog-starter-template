/* ============================================================================
   anatomy-explorer.js — interactive 3D C. elegans (canvas, zero dependencies)
   ============================================================================
   Renders a schematic, rotatable model of an adult hermaphrodite from the
   content in WORM_CONTENT.anatomy.parts (see content.js for the data schema
   and DEVELOPERS.md for architecture notes).

   Interaction
     · drag ......... rotate (yaw / pitch)
     · wheel, +/- ... zoom
     · hover ........ identify the part under the cursor (tooltip)
     · click ........ open the part's dossier in the side panel
     · SURFACE/X-RAY  toggle between outer anatomy and internal organs
     · parts list ... click a chip to jump straight to a part

   Model
     The worm is a parametric tube: a sinusoidal spine swept with rings whose
     radius follows a head/neck/midbody/tail profile. Internal organs are
     additional tubes/spheres/tori placed along the same spine. Each frame the
     quads are rotated, perspective-projected, depth-sorted (painter's
     algorithm) and shaded with a fixed Lambert light.

   GEOMETRY IDS
     Geometry builders are keyed by part id (BUILDERS table below). If you add
     a part in content.js, add a matching builder here — a console warning
     reminds you if the two files drift apart.
   ============================================================================ */
(function () {
  'use strict';

  const C = window.WORM_CONTENT && window.WORM_CONTENT.anatomy;
  if (!C || !C.parts) { console.warn('[anatomy] WORM_CONTENT.anatomy missing — explorer disabled'); return; }

  /* Error capture: embedded views can fail in surprising ways; keep the last
     few errors inspectable via window.__anatomyErrors and the console. */
  window.__anatomyErrors = window.__anatomyErrors || [];
  function safeInit() {
    try { init(); }
    catch (err) {
      window.__anatomyErrors.push('init: ' + (err && err.stack ? err.stack : String(err)));
      console.error('[anatomy] init failed:', err);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', safeInit);
  else safeInit();

  function init() {
    const canvas = document.getElementById('anatomyCanvas');
    const tip = document.getElementById('anatomyTip');
    const viz = canvas ? canvas.closest('.anatomy-viz') : null;
    const chipsBox = document.getElementById('partChips');
    const modal = document.getElementById('partModal');
    const pmBody = document.getElementById('pmBody');
    const pmClose = document.getElementById('pmClose');
    const pmBackdrop = document.getElementById('pmBackdrop');
    if (!canvas || !tip || !viz || !chipsBox || !modal || !pmBody || !pmClose || !pmBackdrop) {
      console.warn('[anatomy] required DOM nodes missing — explorer disabled');
      return;
    }
    const ctx = canvas.getContext('2d');
    const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

    /* ---------------- tiny 3-vector helpers ---------------- */
    const V = {
      add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
      sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
      mul: (a, s) => [a[0] * s, a[1] * s, a[2] * s],
      dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
      cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
      norm: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
    };
    const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
    const smooth = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };

    /* ---------------- worm body model (schematic) ---------------- */
    const BODY = { len: 3.3, amp: 0.32, freq: 1.02, phase: 0.5, zAmp: 0.06, R: 0.20 };

    function spinePoint(t) {
      return [
        (t - 0.5) * BODY.len,
        BODY.amp * Math.sin(2 * Math.PI * BODY.freq * t + BODY.phase),
        BODY.zAmp * Math.sin(2 * Math.PI * 0.9 * t + 1.25)
      ];
    }
    function spineTangent(t) {
      const e = 0.004;
      return V.norm(V.sub(spinePoint(Math.min(1, t + e)), spinePoint(Math.max(0, t - e))));
    }
    function frameAt(t) {
      const T = spineTangent(t);
      const N = V.norm(V.cross(T, [0, 1, 0]));
      const B = V.cross(T, N);
      return { T, N, B };
    }
    /* radius profile: narrow head, full midbody, long taper, thin tail tip */
    function bodyRadius(t) {
      const head = smooth(0, 0.15, t);
      const tail = 1 - smooth(0.55, 0.97, t);
      return BODY.R * (0.55 + 0.45 * head) * (0.25 + 0.75 * tail);
    }
    const zone = (t0, t1) => s => spinePoint(t0 + (t1 - t0) * s);
    const zoneR = (t0, t1) => s => bodyRadius(t0 + (t1 - t0) * s);

    /* ---------------- mesh builders ---------------- */
    /* tube: sweep `sides`-gon rings along pathFn (s: 0→1) with radiusFn(s) */
    function tube(pathFn, radiusFn, slices, sides, partId) {
      const rings = [];
      for (let i = 0; i <= slices; i++) {
        const s = i / slices;
        const p = pathFn(s);
        const e = 0.004;
        const T = V.norm(V.sub(pathFn(Math.min(1, s + e)), pathFn(Math.max(0, s - e))));
        const N = V.norm(V.cross(T, [0, 1, 0]));
        const B = V.cross(T, N);
        const r = Math.max(0.004, radiusFn(s));
        const ring = [];
        for (let j = 0; j < sides; j++) {
          const a = j / sides * Math.PI * 2;
          ring.push(V.add(p, V.add(V.mul(N, r * Math.cos(a)), V.mul(B, r * Math.sin(a)))));
        }
        rings.push(ring);
      }
      return { partId, rings };
    }
    function sphere(center, r, partId, rows = 9, sides = 10) {
      const rings = [];
      for (let i = 0; i <= rows; i++) {
        const th = i / rows * Math.PI;
        const y = Math.cos(th) * r, rr = Math.sin(th) * r;
        const ring = [];
        for (let j = 0; j < sides; j++) {
          const ph = j / sides * Math.PI * 2;
          ring.push([center[0] + rr * Math.cos(ph), center[1] + y, center[2] + rr * Math.sin(ph)]);
        }
        rings.push(ring);
      }
      return { partId, rings };
    }
    /* torus around the spine — used for the nerve ring */
    function torus(center, N, B, R, r, partId, seg = 40, sides = 8) {
      const T = V.norm(V.cross(N, B));
      const rings = [];
      for (let i = 0; i <= seg; i++) {
        const a = i / seg * Math.PI * 2;
        const radial = V.add(V.mul(N, Math.cos(a)), V.mul(B, Math.sin(a)));
        const tan = V.add(V.mul(N, -Math.sin(a)), V.mul(B, Math.cos(a)));
        const c = V.add(center, V.mul(radial, R));
        const ring = [];
        for (let j = 0; j < sides; j++) {
          const b = j / sides * Math.PI * 2;
          ring.push(V.add(c, V.add(V.mul(radial, r * Math.cos(b)), V.mul(T, r * Math.sin(b)))));
        }
        rings.push(ring);
      }
      return { partId, rings };
    }

    /* organ paths (model space; +y is ventral, spine x runs head→tail) */
    const pharynxPath = s => { const t = 0.008 + 0.157 * s; const p = spinePoint(t); return [p[0], p[1] + 0.012, p[2]]; };
    const pharynxRadius = s => {
      const t = 0.008 + 0.157 * s;
      return 0.030 + 0.042 * Math.exp(-Math.pow((t - 0.075) / 0.020, 2)) + 0.038 * Math.exp(-Math.pow((t - 0.148) / 0.016, 2));
    };
    const gutPath = s => { const t = 0.20 + 0.50 * s; const p = spinePoint(t); return [p[0], p[1] - 0.015, p[2] + 0.02]; };
    /* gonad: reflexed U built from Catmull-Rom through control points
       [spine-t, ventral(+) / dorsal(−) offset, depth offset] */
    const GONAD_CTRL = [
      [0.52, 0.03, -0.05], [0.44, -0.02, -0.06], [0.33, -0.045, -0.06],
      [0.275, -0.02, 0.03], [0.31, -0.045, 0.07], [0.45, -0.06, 0.075],
      [0.62, -0.06, 0.075], [0.78, -0.05, 0.07], [0.86, -0.03, 0.06]
    ];
    function catmull(P, s) {
      const n = P.length;
      const fs = clamp(s, 0, 1) * (n - 1);
      const i = Math.min(n - 2, Math.floor(fs));
      const u = fs - i;
      const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(n - 1, i + 2)];
      const cr = (a, b, c, d) => {
        const t = u, t2 = t * t, t3 = t2 * t;
        return 0.5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      };
      return [cr(p0[0], p1[0], p2[0], p3[0]), cr(p0[1], p1[1], p2[1], p3[1]), cr(p0[2], p1[2], p2[2], p3[2])];
    }
    const gonadPath = s => { const v = catmull(GONAD_CTRL, s); const p = spinePoint(v[0]); return [p[0], p[1] + v[1], p[2] + v[2]]; };
    /* ventral nerve cord: hugs the ventral (bottom) edge of the body */
    const vncPath = s => {
      const t = 0.12 + 0.78 * s;
      const f = frameAt(t);
      return V.add(spinePoint(t), V.mul(f.B, bodyRadius(t) * 0.92));
    };
    /* gentle-touch neuron cell bodies: [spine-t, direction, radial fraction]
       direction: '+N'/'-N' = left/right, '+B' = ventral, '-B' = dorsal      */
    const TOUCH_DOTS = [
      [0.15, '+N', 0.72], [0.15, '-N', 0.72],
      [0.30, '+B', 0.85], [0.62, '+B', 0.85],
      [0.70, '+N', 0.72], [0.70, '-N', 0.72]
    ];

    /* ---------------- build all meshes ---------------- */
    const meshes = [];
    const PARTS = {};                     // id → content entry
    C.parts.forEach(p => { PARTS[p.id] = p; });
    function addMesh(m) {
      const part = PARTS[m.partId];
      if (!part) { console.warn('[anatomy] geometry exists for unknown part id "' + m.partId + '"'); return; }
      meshes.push(m);
    }
    (function buildAll() {
      addMesh(tube(zone(0.15, 0.86), zoneR(0.15, 0.86), 76, 20, 'cuticle'));
      addMesh(tube(zone(0.0, 0.15), zoneR(0.0, 0.15), 18, 16, 'head'));
      addMesh(tube(zone(0.86, 1.0), zoneR(0.86, 1.0), 18, 14, 'tail'));
      addMesh(tube(zone(0.06, 0.96), s => bodyRadius(0.06 + 0.90 * s) * 0.90, 44, 12, 'muscle'));
      addMesh(tube(pharynxPath, pharynxRadius, 30, 10, 'pharynx'));
      addMesh(tube(gutPath, s => 0.055 * (0.85 + 0.30 * Math.sin(Math.PI * s)), 36, 10, 'gut'));
      addMesh(tube(gonadPath, () => 0.042, 60, 8, 'gonad'));
      addMesh(tube(vncPath, () => 0.014, 40, 6, 'vnc'));
      {
        const f = frameAt(0.075);
        addMesh(torus(spinePoint(0.075), f.N, f.B, bodyRadius(0.075) * 0.80, 0.020, 'nervering'));
      }
      {
        const f = frameAt(0.012), c = spinePoint(0.012), k = bodyRadius(0.012) * 0.72;
        addMesh(sphere(V.add(c, V.mul(f.N, k)), 0.020, 'amphids'));
        addMesh(sphere(V.add(c, V.mul(f.N, -k)), 0.020, 'amphids'));
      }
      {
        const f = frameAt(0.52);
        addMesh(sphere(V.add(spinePoint(0.52), V.mul(f.B, bodyRadius(0.52) * 1.0)), 0.030, 'vulva'));
      }
      TOUCH_DOTS.forEach(d => {
        const f = frameAt(d[0]);
        const dir = d[1] === '+N' ? f.N : d[1] === '-N' ? V.mul(f.N, -1) : d[1] === '+B' ? f.B : V.mul(f.B, -1);
        addMesh(sphere(V.add(spinePoint(d[0]), V.mul(dir, bodyRadius(d[0]) * d[2])), 0.014, 'touchcells', 7, 8));
      });
      C.parts.forEach(p => {
        if (!meshes.some(m => m.partId === p.id) && !['cuticle', 'head', 'tail'].includes(p.id)) {
          console.warn('[anatomy] part "' + p.id + '" has no mesh — check the BUILDERS section');
        }
      });
    })();

    /* per-part visibility: 'surface' parts show on the outside; everything
       else is internal and drawn only in X-ray mode                          */
    const VIEW = {}; C.parts.forEach(p => { VIEW[p.id] = p.view === 'surface' ? 'surface' : 'xray'; });

    /* ---------------- state ---------------- */
    const st = {
      yaw: -0.55, pitch: 0.30, zoom: 1,
      mode: 'surface',
      hover: null, selected: null,
      spin: true, dragging: false,
      lastX: 0, lastY: 0, moved: 0,
      lastAct: performance.now()
    };
    const DEF_VIEW = { yaw: -0.55, pitch: 0.30, zoom: 1 };

    /* ---------------- canvas sizing ---------------- */
    let W = 0, H = 0, dpr = 1;
    function resize() {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      W = canvas.clientWidth; H = canvas.clientHeight;
      canvas.width = Math.max(1, Math.round(W * dpr));
      canvas.height = Math.max(1, Math.round(H * dpr));
    }
    window.addEventListener('resize', () => { resize(); });
    resize();

    /* ---------------- projection & drawing ---------------- */
    const LIGHT = V.norm([-0.45, -0.7, -0.55]);
    const FOV = 4.5, CAM_E = FOV;
    const hexRGB = h => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
    let screenQuads = [];   // rebuilt each frame; used for hit-testing
  let lastDraw = 0;       // timestamp of the last completed draw

    function draw() {
      try { drawInner(); }
      catch (err) {
        window.__anatomyErrors.push('draw: ' + (err && err.message ? err.message : String(err)));
        if (window.__anatomyErrors.length <= 5) console.error('[anatomy] draw failed:', err);
        lastDraw = performance.now(); // avoid hot-looping on a persistent failure
      }
    }
    function drawInner() {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);

      const cx = W / 2, cy = H / 2;
      const ppu = Math.min(W / (BODY.len * 1.12), H / 1.55) * st.zoom;
      const cyw = Math.cos(st.yaw), syw = Math.sin(st.yaw);
      const cp = Math.cos(st.pitch), sp = Math.sin(st.pitch);

      function proj(p) {
        const x = p[0], y = p[1], z = p[2];
        const rx = x * cyw + z * syw;
        const rz = -x * syw + z * cyw;
        const ry = y * cp - rz * sp;
        const rz2 = y * sp + rz * cp;
        const pf = FOV / (FOV - rz2);
        return { x: cx + rx * ppu * pf, y: cy + ry * ppu * pf, v: [rx, ry, rz2] };
      }

      /* soft glow behind the worm */
      const bg = ctx.createRadialGradient(cx, cy, 10, cx, cy, Math.max(W, H) * 0.55);
      bg.addColorStop(0, 'rgba(79,240,154,0.07)');
      bg.addColorStop(1, 'rgba(79,240,154,0)');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      const quads = [];
      const hi = new Set();
      if (st.hover) hi.add(st.hover);
      if (st.selected) hi.add(st.selected);

      for (const m of meshes) {
        const vm = VIEW[m.partId];
        if (st.mode === 'surface' && vm !== 'surface') continue;
        const part = PARTS[m.partId];
        let alpha;
        if (st.mode === 'surface') alpha = 0.97;
        else if (vm === 'surface') alpha = 0.10;
        else if (m.partId === 'muscle') alpha = 0.32;
        else alpha = 0.95;
        const cullBack = alpha > 0.8;
        const hovered = hi.has(m.partId);
        const boost = hovered ? (alpha < 0.3 ? 1.9 : 1.35) : 1;
        const rgb = hexRGB(part.color);
        const R0 = Math.min(255, rgb[0] * boost), G0 = Math.min(255, rgb[1] * boost), B0 = Math.min(255, rgb[2] * boost);

        for (let i = 0; i < m.rings.length - 1; i++) {
          const A = m.rings[i], B2 = m.rings[i + 1];
          const n = A.length;
          for (let j = 0; j < n; j++) {
            const j2 = (j + 1) % n;
            const p1 = proj(A[j]), p2 = proj(A[j2]), p3 = proj(B2[j2]), p4 = proj(B2[j]);
            const e1 = V.sub(p3.v, p1.v), e2 = V.sub(p4.v, p2.v);
            const nm = V.cross(e1, e2);
            const nl = Math.hypot(nm[0], nm[1], nm[2]);
            if (nl < 1e-9) continue;
            nm[0] /= nl; nm[1] /= nl; nm[2] /= nl;
            const depth = (p1.v[2] + p2.v[2] + p3.v[2] + p4.v[2]) / 4;
            if (cullBack) {
              const toEye = [-p1.v[0], -p1.v[1], CAM_E - p1.v[2]];
              if (V.dot(nm, toEye) < 0) continue;
            }
            const shade = 0.38 + 0.62 * Math.abs(V.dot(nm, LIGHT));
            const r = Math.round(R0 * shade), g = Math.round(G0 * shade), b = Math.round(B0 * shade);
            quads.push({
              pts: [[p1.x, p1.y], [p2.x, p2.y], [p3.x, p3.y], [p4.x, p4.y]],
              depth, fill: 'rgb(' + r + ',' + g + ',' + b + ')',
              alpha, partId: m.partId,
              bx0: Math.min(p1.x, p2.x, p3.x, p4.x), bx1: Math.max(p1.x, p2.x, p3.x, p4.x),
              by0: Math.min(p1.y, p2.y, p3.y, p4.y), by1: Math.max(p1.y, p2.y, p3.y, p4.y)
            });
          }
        }
      }

      quads.sort((a, b) => b.depth - a.depth);   // far → near
      screenQuads = quads;

      ctx.lineWidth = 0.6;
      for (const q of quads) {
        ctx.globalAlpha = q.alpha;
        ctx.fillStyle = q.fill;
        ctx.beginPath();
        const p = q.pts;
        ctx.moveTo(p[0][0], p[0][1]);
        ctx.lineTo(p[1][0], p[1][1]);
        ctx.lineTo(p[2][0], p[2][1]);
        ctx.lineTo(p[3][0], p[3][1]);
        ctx.closePath();
        ctx.fill();
        /* stroke only opaque quads — stroking translucent ones accumulates
           into a wireframe "net" */
        if (q.alpha > 0.5) { ctx.strokeStyle = q.fill; ctx.stroke(); }
      }

      /* highlight outlines for hover / selection */
      ctx.globalAlpha = 1;
      ctx.lineWidth = 1.4;
      for (let i = quads.length - 1; i >= 0; i--) {
        const q = quads[i];
        if (!hi.has(q.partId)) continue;
        if (q.alpha < 0.3) continue;   // outlining translucent quads paints a wireframe net
        const edge = q.partId === st.selected ? 'rgba(255,255,255,0.65)' : 'rgba(255,255,255,0.38)';
        if (ctx.strokeStyle !== edge) ctx.strokeStyle = edge;
        ctx.globalAlpha = q.alpha + 0.25;
        const p = q.pts;
        ctx.beginPath();
        ctx.moveTo(p[0][0], p[0][1]);
        ctx.lineTo(p[1][0], p[1][1]);
        ctx.lineTo(p[2][0], p[2][1]);
        ctx.lineTo(p[3][0], p[3][1]);
        ctx.closePath();
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      lastDraw = performance.now();
    }

    /* ---------------- animation loop ----------------
       requestAnimationFrame drives the smooth path; the watchdog interval below
       guarantees the model still renders in embedded views where rAF is
       throttled or never fires at all. */
    setInterval(() => {
      if (W <= 0 || H <= 0) return;
      if (performance.now() - lastDraw > 200) {
        if (st.spin && !st.dragging && performance.now() - st.lastAct > 2500) st.yaw += 0.012;
        draw();
      }
    }, 90);
    function frame() {
      /* self-heal: a poisoned value must never leave the model undrawable */
      if (!Number.isFinite(st.yaw)) st.yaw = DEF_VIEW.yaw;
      if (!Number.isFinite(st.pitch)) st.pitch = DEF_VIEW.pitch;
      if (!Number.isFinite(st.zoom) || st.zoom <= 0) st.zoom = DEF_VIEW.zoom;
      /* keep the backing store in sync even when no window-resize event fires
         (e.g. embedded panes being resized) */
      if (canvas.clientWidth && canvas.clientHeight &&
          (canvas.clientWidth !== W || canvas.clientHeight !== H)) resize();
      if (st.spin && !st.dragging && performance.now() - st.lastAct > 2500) st.yaw += 0.0016;
      if (W > 0 && H > 0) draw();
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);

    /* ---------------- hit testing ---------------- */
    function side(a, b, x, y) { return (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]); }
    function triHit(a, b, c, x, y) {
      const d1 = side(a, b, x, y), d2 = side(b, c, x, y), d3 = side(c, a, x, y);
      return !(((d1 < 0) || (d2 < 0) || (d3 < 0)) && ((d1 > 0) || (d2 > 0) || (d3 > 0)));
    }
    function quadHit(q, x, y) {
      if (x < q.bx0 || x > q.bx1 || y < q.by0 || y > q.by1) return false;
      const p = q.pts;
      return triHit(p[0], p[1], p[2], x, y) || triHit(p[0], p[2], p[3], x, y);
    }
    function pick(x, y) {
      let fallback = null;
      /* pass 1: in X-ray mode, prefer internal organs over the glassy skin */
      for (let i = screenQuads.length - 1; i >= 0; i--) {
        const q = screenQuads[i];
        if (!quadHit(q, x, y)) continue;
        if (st.mode === 'xray' && VIEW[q.partId] === 'surface') {
          if (!fallback) fallback = q.partId;
          continue;
        }
        return q.partId;
      }
      return fallback;
    }

    /* ---------------- tooltip / selection / panel ---------------- */
    function setHover(id, mx, my) {
      st.hover = id;
      if (id) {
        const p = PARTS[id];
        tip.innerHTML = '<b>' + p.name + '</b><span>' + p.short + '</span>';
        tip.style.display = 'block';
        const left = clamp(mx + canvas.offsetLeft + 14, 6, viz.clientWidth - tip.offsetWidth - 8);
        tip.style.left = left + 'px';
        tip.style.top = clamp(my + canvas.offsetTop + 14, 6, viz.clientHeight - tip.offsetHeight - 8) + 'px';
        canvas.style.cursor = 'pointer';
      } else {
        tip.style.display = 'none';
        canvas.style.cursor = st.dragging ? 'grabbing' : 'grab';
      }
    }

    const ORDER = C.parts.map(p => p.id);

    /* dossier pop-up — opens over the page so the layout underneath stays put */
    function openDossier(p) {
      const viewTag = VIEW[p.id] === 'surface' ? 'Body surface' : 'Internal · X-ray';
      let h = '<div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px">' +
        '<span class="pd-tag">' + viewTag + '</span>' +
        '<span><button class="hudbtn" id="pdSpeak" aria-label="Read this dossier aloud" title="Read aloud">🔊</button> ' +
        '<button class="hudbtn" id="pdPrev" aria-label="Previous part">‹</button> ' +
        '<button class="hudbtn" id="pdNext" aria-label="Next part">›</button></span></div>';
      h += '<h4 id="pmTitle">' + p.name + '</h4>';
      h += '<p class="pd-tagline">' + p.tagline + '</p>';
      h += '<p style="font-size:14px;color:var(--ink2)">' + p.overview + '</p>';
      if (p.facts && p.facts.length) {
        h += '<h5>Key facts</h5><ul>' + p.facts.map(f => '<li>' + f + '</li>').join('') + '</ul>';
      }
      if (p.genes && p.genes.length) {
        h += '<h5>Genes</h5><div class="gene-chips">' + p.genes.map(g => '<span class="gene-chip">' + esc(g) + '</span>').join('') + '</div>';
      }
      if (p.links && p.links.length) {
        h += '<div class="pd-links">' + p.links.map(l => '<a class="btn small ghost" href="' + l.hash + '">' + esc(l.label) + '</a>').join('') + '</div>';
      }
      if (p.refs && p.refs.length) {
        h += '<h5>Sources</h5><p class="small muted" style="margin:0">' + p.refs.map(esc).join(' · ') + '</p>';
      }
      pmBody.innerHTML = h;
      const prev = document.getElementById('pdPrev');
      const next = document.getElementById('pdNext');
      if (prev) prev.addEventListener('click', () => cycle(-1));
      if (next) next.addEventListener('click', () => cycle(1));
      const spk = document.getElementById('pdSpeak');
      if (spk) spk.addEventListener('click', () => { if (window.Voice) Voice.speakPart(p, { interrupt: true }); });
      /* opening a dossier narrates it — each new part replaces the previous narration */
      if (window.Voice && Voice.isEnabled()) Voice.speakPart(p, { interrupt: true });
    }
    function openModal() {
      if (!modal.classList.contains('open')) {
        modal.classList.add('open');
        document.body.style.overflow = 'hidden';
        pmClose.focus();
      }
    }
    function closeModal() {
      if (modal.classList.contains('open')) {
        modal.classList.remove('open');
        document.body.style.overflow = '';
        if (window.Voice) Voice.stop();   // closing the dossier ends its narration
      }
    }
    function cycle(dir) {
      const i = ORDER.indexOf(st.selected);
      select(ORDER[(i + dir + ORDER.length) % ORDER.length]);
    }
    pmClose.addEventListener('click', closeModal);
    pmBackdrop.addEventListener('click', closeModal);
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && modal.classList.contains('open')) closeModal();
    });

    function updateChips() {
      chipsBox.querySelectorAll('.part-chip').forEach(c => {
        c.classList.toggle('active', c.dataset.id === st.selected);
      });
    }

    function setMode(mode) {
      st.mode = mode;
      document.querySelectorAll('.seg button[data-mode]').forEach(b => {
        b.classList.toggle('active', b.dataset.mode === mode);
      });
      if (st.selected && VIEW[st.selected] === 'xray' && mode === 'surface') {
        st.selected = null;
        closeModal();
        updateChips();
      }
      st.lastAct = performance.now();
    }

    function select(id) {
      if (!PARTS[id]) return;
      if (VIEW[id] === 'xray' && st.mode === 'surface') setMode('xray');
      st.selected = id;
      st.hover = null;
      tip.style.display = 'none';
      openDossier(PARTS[id]);
      openModal();
      updateChips();
    }

    /* ---------------- chips (parts list) ---------------- */
    chipsBox.innerHTML = C.parts.map(p =>
      '<button class="part-chip" data-id="' + p.id + '" title="' + esc(p.short) + '">' +
      '<span class="dot" style="background:' + p.color + '"></span>' + esc(p.name) + '</button>'
    ).join('');
    chipsBox.querySelectorAll('.part-chip').forEach(chip => {
      chip.addEventListener('click', () => select(chip.dataset.id));
      chip.addEventListener('mouseenter', () => { st.hover = chip.dataset.id; });
      chip.addEventListener('mouseleave', () => { if (st.hover === chip.dataset.id) st.hover = null; });
    });

    /* ---------------- HUD buttons ---------------- */
    document.querySelectorAll('.seg button[data-mode]').forEach(b => {
      b.addEventListener('click', () => setMode(b.dataset.mode));
    });
    const spinBtn = document.getElementById('spinBtn');
    if (spinBtn) spinBtn.addEventListener('click', () => {
      st.spin = !st.spin;
      spinBtn.classList.toggle('active', st.spin);
      spinBtn.setAttribute('aria-pressed', String(st.spin));
      st.lastAct = performance.now();
    });
    const zin = document.getElementById('zoomIn');
    const zout = document.getElementById('zoomOut');
    if (zin) zin.addEventListener('click', () => { st.zoom = clamp(st.zoom * 1.22, 0.6, 2.0); st.lastAct = performance.now(); });
    if (zout) zout.addEventListener('click', () => { st.zoom = clamp(st.zoom / 1.22, 0.6, 2.0); st.lastAct = performance.now(); });
    const rst = document.getElementById('resetView');
    if (rst) rst.addEventListener('click', () => {
      st.yaw = DEF_VIEW.yaw; st.pitch = DEF_VIEW.pitch; st.zoom = DEF_VIEW.zoom;
      st.lastAct = performance.now();
    });

    /* ---------------- pointer interaction ---------------- */
    canvas.addEventListener('pointerdown', e => {
      if (!Number.isFinite(e.clientX) || !Number.isFinite(e.clientY)) return;
      st.dragging = true; st.moved = 0;
      st.lastX = e.clientX; st.lastY = e.clientY;
      st.lastAct = performance.now();
      canvas.classList.add('dragging');
      try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
    });
    canvas.addEventListener('pointermove', e => {
      if (!Number.isFinite(e.clientX) || !Number.isFinite(e.clientY)) return;
      const r = canvas.getBoundingClientRect();
      const mx = e.clientX - r.left, my = e.clientY - r.top;
      if (st.dragging) {
        const dx = e.clientX - st.lastX, dy = e.clientY - st.lastY;
        st.moved += Math.abs(dx) + Math.abs(dy);
        st.yaw += dx * 0.0062;
        st.pitch = clamp(st.pitch + dy * 0.005, -1.25, 1.25);
        st.lastX = e.clientX; st.lastY = e.clientY;
        st.lastAct = performance.now();
        return;
      }
      setHover(pick(mx, my), mx, my);
      /* hovering counts as activity — pause the auto-spin so tooltips stay put */
      st.lastAct = performance.now();
    });
    window.addEventListener('pointerup', e => {
      if (!st.dragging) return;
      if (!Number.isFinite(e.clientX) || !Number.isFinite(e.clientY)) {
        st.dragging = false;
        canvas.classList.remove('dragging');
        return;
      }
      st.dragging = false;
      canvas.classList.remove('dragging');
      st.lastAct = performance.now();
      if (st.moved < 6) {
        const r = canvas.getBoundingClientRect();
        const id = pick(e.clientX - r.left, e.clientY - r.top);
        if (id) select(id);
      }
    });
    canvas.addEventListener('pointerleave', () => {
      if (!st.dragging) setHover(null, 0, 0);
    });
    /* zoom only on a deliberate gesture — pinch, or ctrl/⌘ + scroll.
       Plain scrolling over the canvas must keep scrolling the page. */
    canvas.addEventListener('wheel', e => {
      if (!(e.ctrlKey || e.metaKey)) return;
      e.preventDefault();
      const dy = Number.isFinite(e.deltaY) ? e.deltaY : 0;
      st.zoom = clamp(st.zoom * Math.exp(-dy * 0.0022), 0.6, 2.0);
      st.lastAct = performance.now();
    }, { passive: false });

    draw();   // first paint — the watchdog keeps it alive if rAF never fires
  }
})();
