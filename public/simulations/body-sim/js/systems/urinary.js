'use strict';
/* systems/urinary.js — the urinary (excretory) system.
   Filters blood, balances fluid and electrolytes, removes liquid waste.
   The kidneys are pressure-sensitive: their filtration (GFR) tracks blood
   pressure, and ADH scales water reabsorption — which is why hemorrhage
   shuts urine output down while a big drink does the opposite.
   Reads from env: map, bloodVol, volFrac, coreTemp (sweat losses).
   Writes to env: gfr, urineRate, adh, bladder, and a small drain on bloodVol. */

registerSystem({
  id: 'urinary',
  name: 'Urinary System',
  short: 'Urinary',
  icon: '💧',
  color: '#5ad2f2',
  available: true,
  blurb: 'Kidneys filter the blood ~40 times a day; ADH decides what comes out as urine.',
  info: {
    description:
      'Each kidney holds a million nephrons filtering plasma into a daily 180 L of filtrate — ' +
      'then reabsorbs over 99% of it, fine-tuned by the hormone ADH. The result is a body that keeps ' +
      'its water and salts inside a very tight band no matter what you drink or sweat out. The kidneys ' +
      'are also pressure sensors: when blood volume or pressure falls, they help clamp the system shut ' +
      'and nearly stop urine production. Final urine collects in the bladder, stretch receptors there ' +
      'report to the spinal cord, and the rest is a learned decision.',
    tags: ['kidneys', 'nephrons', 'ADH', 'bladder', 'filtration'],
    facts: {
      'Filtrate': '180 L/day filtered; ~1.5 L leaves as urine — a 99.2% recycling rate.',
      'Blood supply': 'The kidneys take ~20% of cardiac output — 10× their share of body weight.',
      'ADH': 'One hormone, huge range: urine can swing from 0.3 to 15 L/day.',
      'EPO': 'Failing kidneys cause anemia — they make the hormone that tells marrow to build red cells.',
    },
    funFacts: [
      'Your kidneys filter your entire blood volume about 40 times every day.',
      '"Holding it" is a spinal reflex you learn to veto as a toddler.',
      'The kidneys sit partly under the ribcage — the only abdominal organs so protected.',
    ],
  },

  anatomy: {
    organs: [
      {
        id: 'kidneyR', name: 'Right kidney', draw: 'blob', color: '#5ad2f2',
        pts: blobPts(0.556, 0.418, 0.013, 0.021, -8, 12),
        desc: 'Bean-shaped blood filter — a million nephrons each, tucked against the back wall.',
        details: 'Blood enters through the renal artery, is strained at the glomerulus, then travels a twisting ' +
          'route through the nephron where water, salts and glucose are precisely reclaimed. The kidney also ' +
          'secretes renin (a blood-pressure hormone) and EPO (which tells the marrow to make red cells).',
        facts: {
          'Nephrons': '≈ 1 million per kidney — built before birth, never replaced.',
          'Filtrate': '180 L/day processed down to ~1.5 L of urine.',
          'Hormones': 'Renin (pressure), EPO (red cells), vitamin D activation.',
        },
      },
      {
        id: 'kidneyL', name: 'Left kidney', draw: 'blob', color: '#5ad2f2',
        pts: blobPts(0.448, 0.418, 0.013, 0.021, 8, 12),
        desc: 'The left kidney sits slightly higher; both filter ~125 mL of plasma per minute.',
      },
      {
        id: 'bladder', name: 'Bladder', draw: 'blob', color: '#8fd9e8',
        pts: blobPts(0.500, 0.516, 0.019, 0.015, 0, 12),
        desc: 'Muscular holding tank — stretch receptors announce fullness at roughly half a litre.',
      },
    ],
    flows: [
      {
        id: 'ureterR', name: 'Right ureter', kind: 'urine', speedScale: 1, loop: false,
        desc: 'Peristaltic tube ferrying urine from kidney to bladder — one-way valves stop backflow.',
        path: [[0.556, 0.436], [0.548, 0.460], [0.534, 0.485], [0.516, 0.505], [0.505, 0.512]],
      },
      {
        id: 'ureterL', name: 'Left ureter', kind: 'urine', speedScale: 1, loop: false,
        desc: 'Left ureter — urine moves in peristaltic squeezes, not gravity.',
        path: mirrorPts([[0.556, 0.436], [0.548, 0.460], [0.534, 0.485], [0.516, 0.505], [0.505, 0.512]]),
      },
    ],
  },

  params: [],

  init(state, env) {},

  /* ── physiology: pressure-dependent filtration + ADH water economy ── */
  update(h, s, env, p) {
    const deficit = clamp(1 - p.volFrac, 0, 0.5);

    /* GFR tracks renal perfusion pressure and volume */
    const gfrTarget = 125 * clamp(env.map / 93, 0.25, 1.35) * clamp(p.volFrac, 0.6, 1.08);
    env.gfr = relaxTo(env.gfr, gfrTarget, 5, h);

    /* ADH: antidiuretic hormone — rises sharply with volume/sweat losses */
    const adhTarget = clamp(0.25 + 2.6 * deficit + 0.15 * clamp(env._heatT, 0, 1), 0, 0.98);
    env.adh = relaxTo(env.adh, adhTarget, 8, h);

    /* urine output: a fraction of GFR, mostly reabsorbed in proportion to ADH */
    const uTarget = (env.gfr / 125) * 1.6 * (1 - 0.86 * Math.min(env.adh, 1));
    env.urineRate = relaxTo(env.urineRate, Math.max(0.02, uTarget), 4, h);

    /* bladder slowly fills at the urine rate; a static 0.3 stays "in storage" */
    env.bladder = clamp(env.bladder + (env.urineRate * h / 60 / 0.5) * 0.15, 0, 1);

    /* the voided/excreted water is a gentle drain on blood volume
       (the cardiovascular relaxation toward the volume target dominates) */
    env.bloodVol -= env.urineRate * h / 60 / 1000;
  },

  stats(s, env, p) {
    const deficit = clamp(1 - p.volFrac, 0, 0.5);
    return [
      { k: 'gfr',   label: 'GFR', text: Fmt.mlmin(env.gfr), sub: 'normal 100–130 mL/min',
        level: level(env.gfr, 95, 135, 1.5) },
      { k: 'urine', label: 'Urine output', text: Fmt.mlmin(env.urineRate), sub: 'normal 0.5–2 mL/min',
        level: level(env.urineRate, 0.4, 2.5, 1.6) },
      { k: 'adh',   label: 'ADH level', text: Fmt.pct(env.adh * 100), sub: 'rest ≈ 25%',
        level: env.adh > 0.75 ? 1 : 0 },
      { k: 'blad',  label: 'Bladder fill', text: Fmt.pct(env.bladder * 100), sub: 'signal at ~60%',
        level: env.bladder > 0.8 ? 1 : 0 },
    ];
  },
});
