'use strict';
/* core.js — math, geometry and formatting helpers for the body simulator.
   Pure functions only; no DOM access. */

const TAU = Math.PI * 2;

/* ── basic math ─────────────────────────────────────────── */

function clamp(x, a, b) { return x < a ? a : (x > b ? b : x); }
function lerp(a, b, t) { return a + (b - a) * t; }
function smoothstep(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
function easeOutCubic(t) { return 1 - Math.pow(1 - clamp(t, 0, 1), 3); }
function gauss(x, mu = 0, sigma = 1) {
  const z = (x - mu) / sigma;
  return Math.exp(-0.5 * z * z);
}

/* first-order relaxation: move cur toward target with time constant tau (s) over step h */
function relaxTo(cur, target, tau, h) {
  return cur + (target - cur) * (1 - Math.exp(-h / clamp(tau, 0.01, 600)));
}

/* deterministic PRNG (mulberry32) — stable random fields across reloads */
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

/* ── body-space geometry (x, y in 0..1, y grows toward the feet) ── */

function mirrorX(x) { return 1 - x; }
function mirrorPts(pts) { return pts.map(p => [1 - p[0], p[1]]); }

/* points on a rotated ellipse — a quick way to author organ blobs */
function blobPts(cx, cy, rx, ry, tiltDeg = 0, n = 14) {
  const a = tiltDeg * Math.PI / 180;
  const out = [];
  for (let i = 0; i < n; i++) {
    const th = i / n * TAU;
    const ex = Math.cos(th) * rx, ey = Math.sin(th) * ry;
    out.push([cx + ex * Math.cos(a) - ey * Math.sin(a),
              cy + ex * Math.sin(a) + ey * Math.cos(a)]);
  }
  return out;
}

/* Catmull-Rom spline through pts → resampled polyline [[x,y], …] */
function catmullRom(pts, closed = false, samples = 10) {
  const n = pts.length;
  if (n < 2) return pts.slice();
  const P = i => {
    if (closed) return pts[(i + n) % n];
    return pts[clamp(i, 0, n - 1)];
  };
  const out = [];
  const segs = closed ? n : n - 1;
  for (let i = 0; i < segs; i++) {
    const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2);
    const last = (i === segs - 1);
    const m = last ? samples + 1 : samples;
    for (let j = 0; j < m; j++) {
      const t = j / samples, t2 = t * t, t3 = t2 * t;
      out.push([
        0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
        0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
      ]);
    }
  }
  return out;
}

/* cumulative arc length of a polyline; cum[i] = length up to pts[i] */
function arcLengths(pts) {
  const cum = [0];
  for (let i = 1; i < pts.length; i++) {
    const dx = pts[i][0] - pts[i - 1][0], dy = pts[i][1] - pts[i - 1][1];
    cum.push(cum[i - 1] + Math.hypot(dx, dy));
  }
  return cum;
}

function pathTotalLen(cum) { return cum[cum.length - 1] || 1e-6; }

/* position at normalized arc parameter s (0..1) */
function sampleAt(pts, cum, s) {
  const total = pathTotalLen(cum);
  const target = clamp(s, 0, 1) * total;
  let lo = 0, hi = cum.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (cum[mid] < target) lo = mid + 1; else hi = mid;
  }
  const i = Math.max(1, lo);
  const seg = cum[i] - cum[i - 1] || 1e-9;
  const t = clamp((target - cum[i - 1]) / seg, 0, 1);
  return [lerp(pts[i - 1][0], pts[i][0], t), lerp(pts[i - 1][1], pts[i][1], t)];
}

/* position + unit tangent at normalized s (for particle offsets) */
function sampleNormalAt(pts, cum, s) {
  const total = pathTotalLen(cum);
  const target = clamp(s, 0, 1) * total;
  let lo = 0, hi = cum.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (cum[mid] < target) lo = mid + 1; else hi = mid;
  }
  const i = Math.max(1, Math.min(lo, pts.length - 1));
  const seg = cum[i] - cum[i - 1] || 1e-9;
  const t = clamp((target - cum[i - 1]) / seg, 0, 1);
  const x = lerp(pts[i - 1][0], pts[i][0], t);
  const y = lerp(pts[i - 1][1], pts[i][1], t);
  let tx = pts[i][0] - pts[i - 1][0], ty = pts[i][1] - pts[i - 1][1];
  const tl = Math.hypot(tx, ty) || 1e-9;
  tx /= tl; ty /= tl;
  return { x, y, nx: -ty, ny: tx };
}

/* the heart-cycle pressure wave, phase 0..1 — sharp systolic peak + dicrotic notch */
function pulseWave(ph) {
  const sys = Math.exp(-Math.pow((ph - 0.14) / 0.055, 2));
  const dic = 0.22 * Math.exp(-Math.pow((ph - 0.38) / 0.11, 2));
  return sys + dic;
}

/* ── display formatting ─────────────────────────────────── */

/* how far outside [lo,hi] is a value? 0 ok, 1 warn, 2 alarm — used by stat rows */
function level(v, lo, hi, k = 1.3) {
  if (v < lo) return v < lo - (hi - lo) * (k - 1) * 0.8 ? 2 : 1;
  if (v > hi) return v > hi + (hi - lo) * (k - 1) * 0.8 ? 2 : 1;
  return 0;
}

const Fmt = {
  num(v, d = 0) {
    if (!isFinite(v)) return '—';
    return v.toFixed(d);
  },
  int(v) { return isFinite(v) ? String(Math.round(v)) : '—'; },
  pct(v, d = 0) { return isFinite(v) ? v.toFixed(d) + '%' : '—'; },
  bpm(v) { return isFinite(v) ? Math.round(v) + ' bpm' : '—'; },
  mmHg(v) { return isFinite(v) ? Math.round(v) + ' mmHg' : '—'; },
  lpm(v) { return isFinite(v) ? v.toFixed(1) + ' L/min' : '—'; },
  lpd(v) { return isFinite(v) ? v.toFixed(1) + ' L/day' : '—'; },
  mlmin(v) { return isFinite(v) ? v.toFixed(0) + ' mL/min' : '—'; },
  kul(v) { return isFinite(v) ? v.toFixed(1) + ' k/µL' : '—'; },
  temp(v) { return isFinite(v) ? v.toFixed(1) + ' °C' : '—'; },
  liters(v) { return isFinite(v) ? v.toFixed(2) + ' L' : '—'; },
  beats(v) { return isFinite(v) ? Math.round(v).toLocaleString() : '—'; },
  /* sim seconds → T+ mm:ss */
  clock(sec) {
    const m = Math.floor(sec / 60), s = Math.floor(sec % 60);
    return 'T+ ' + String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
  },
  firstSentence(s) {
    const m = String(s || '').match(/^[^.!?]*[.!?]/);
    return m ? m[0] : String(s || '');
  },
};
