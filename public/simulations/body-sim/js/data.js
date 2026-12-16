'use strict';
/* data.js — system registry and the shared body atlas.
   Systems register themselves from their own files (js/systems/*.js) via
   registerSystem(def). The catalog fixes display order for all 11 major
   systems; unregistered or unavailable ones render as locked stubs. */

window.BodyData = {
  SYSTEMS: {},   // id → system definition (full contract or stub)
  CATALOG: [],   // display order of the 11 major systems
  ATLAS: {},     // shared body-space geometry
};

/* Register (or replace) a body-system definition. */
function registerSystem(def) {
  if (!def || !def.id) throw new Error('registerSystem: def.id required');
  window.BodyData.SYSTEMS[def.id] = def;
}

/* Definitions in catalog order, skipping anything missing from the registry. */
window.BodyData.catalogOrder = function () {
  return window.BodyData.CATALOG.map(c => window.BodyData.SYSTEMS[c.id]).filter(Boolean);
};

/* ── the 11 major organ systems (display order) ─────────── */

window.BodyData.CATALOG = [
  { id: 'integumentary',  name: 'Integumentary',  icon: '🧴', color: '#e8b4a0' },
  { id: 'skeletal',       name: 'Skeletal',       icon: '🦴', color: '#e7e2d5' },
  { id: 'muscular',       name: 'Muscular',       icon: '💪', color: '#f07060' },
  { id: 'nervous',        name: 'Nervous',        icon: '🧠', color: '#f5d76e' },
  { id: 'endocrine',      name: 'Endocrine',      icon: '⚗️', color: '#c58af9' },
  { id: 'cardiovascular', name: 'Cardiovascular', icon: '🫀', color: '#ff5964' },
  { id: 'lymphatic',      name: 'Lymphatic',      icon: '🛡️', color: '#9be564' },
  { id: 'respiratory',    name: 'Respiratory',    icon: '🫁', color: '#7cc4ff' },
  { id: 'digestive',      name: 'Digestive',      icon: '🍽️', color: '#f2b04e' },
  { id: 'urinary',        name: 'Urinary',        icon: '💧', color: '#5ad2f2' },
  { id: 'reproductive',   name: 'Reproductive',   icon: '🧬', color: '#f78fb3' },
];

/* ── shared body atlas ────────────────────────────────────────
   Body space: x 0..1 left→right (as viewed), y 0..1 head→feet.
   The silhouette is authored as the right half (viewer's right) and mirrored. */

(function buildAtlas() {
  const half = [
    [0.500, 0.004], [0.536, 0.012], [0.556, 0.032], [0.559, 0.058], [0.548, 0.084],
    [0.534, 0.100], [0.526, 0.113], [0.528, 0.128], [0.544, 0.142], [0.588, 0.163],
    [0.632, 0.184], [0.655, 0.198], [0.672, 0.232], [0.690, 0.282], [0.703, 0.338],
    [0.715, 0.398], [0.727, 0.452], [0.735, 0.488], [0.742, 0.516], [0.738, 0.538],
    [0.716, 0.542], [0.706, 0.514], [0.695, 0.470], [0.682, 0.415], [0.668, 0.360],
    [0.652, 0.308], [0.638, 0.262], [0.626, 0.232], [0.618, 0.252], [0.600, 0.312],
    [0.585, 0.372], [0.580, 0.412], [0.590, 0.452], [0.604, 0.486], [0.606, 0.516],
    [0.596, 0.570], [0.580, 0.632], [0.566, 0.694], [0.552, 0.754], [0.544, 0.812],
    [0.536, 0.868], [0.528, 0.916], [0.522, 0.946], [0.526, 0.972], [0.530, 0.982],
    [0.508, 0.988], [0.500, 0.966],
  ];
  const full = half.concat(mirrorPts(half).reverse());

  window.BodyData.ATLAS = {
    /* closed outline points (already Catmull-Rom smoothed for drawing) */
    bodyRaw: full,
    bodyOutline: catmullRom(full, true, 8),
  };
})();
