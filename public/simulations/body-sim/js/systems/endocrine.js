'use strict';
/* systems/endocrine.js — the endocrine system.
   Chemical command signals broadcast through the blood: adrenaline from the
   adrenal glands, cortisol the stress hormone, T3 from the thyroid setting
   the metabolic thermostat, and insulin from the pancreas managing glucose.
   While this system is active it owns env.adrenaline (the engine and the
   nervous system both defer to it).
   Reads from env: _adrT (scenario), symp (nervous), glucose (digestive),
   activity, infection.
   Writes to env: adrenaline, cortisol, t3, insulin, and metabolic heat via
   t3 (the cardiovascular system folds t3 into the temperature target). */

registerSystem({
  id: 'endocrine',
  name: 'Endocrine System',
  short: 'Endocrine',
  icon: '⚗️',
  color: '#c58af9',
  available: true,
  blurb: 'Glands broadcasting hormones — adrenaline now, cortisol slow, thyroid always.',
  info: {
    description:
      'Where nerves are instant and local, hormones are slow and everywhere: one gland secretes into ' +
      'one bloodstream and every organ listens. Adrenaline acts within seconds on heart and vessels; ' +
      'cortisol follows stress over minutes to hours, mobilising fuel and tuning the immune system down; ' +
      'thyroid hormone (T3) sets the idle speed of metabolism — and therefore how warm you run; insulin ' +
      'ushers glucose out of the blood after a meal. Feedback loops keep the whole choir in tune.',
    tags: ['adrenaline', 'cortisol', 'thyroid', 'insulin', 'hormones'],
    facts: {
      'Speed range': 'Hormones act in seconds (adrenaline) to months (thyroid) — one system, all timescales.',
      'Adrenaline': 'Released within seconds of a threat; cleared again within minutes.',
      'Cortisol': 'Peaks on waking, suppresses inflammation — and the immune system, chronically.',
      'Thyroid': 'T3 sets basal metabolic rate: too much = hot and racing, too little = cold and slow.',
    },
    funFacts: [
      'The pituitary is the size of a pea and is called the "master gland" — it bosses the others around.',
      'Adrenaline is so fast it\'s a hormone AND a neurotransmitter, depending on where it acts.',
      'Insulin was the first hormone ever isolated (1921) — a discovery that made diabetes survivable.',
    ],
  },

  anatomy: {
    organs: [
      {
        id: 'pituitary', name: 'Pituitary gland', draw: 'nodegroup', color: '#c58af9', r: 0.006,
        centers: [[0.500, 0.093]],
        desc: 'The pea-sized master gland under the brain, directing the other glands via signals.',
      },
      {
        id: 'thyroid', name: 'Thyroid', draw: 'blob', color: '#c58af9', glowKey: 't3', glowMax: 1.4,
        pts: blobPts(0.496, 0.168, 0.018, 0.009, 0, 12),
        desc: 'Butterfly-shaped gland on the windpipe — T3 from here sets your metabolic idle speed.',
      },
      {
        id: 'adrenalR', name: 'Right adrenal gland', draw: 'blob', color: '#d9a8ff', glowKey: 'adrenaline', glowMax: 1,
        pts: blobPts(0.556, 0.393, 0.009, 0.006, -10, 10),
        desc: 'Caps the kidney; its medulla squirts adrenaline within seconds of an alarm.',
      },
      {
        id: 'adrenalL', name: 'Left adrenal gland', draw: 'blob', color: '#d9a8ff', glowKey: 'adrenaline', glowMax: 1,
        pts: blobPts(0.448, 0.393, 0.009, 0.006, 10, 10),
        desc: 'Left adrenal — also makes cortisol, the slower stress hormone.',
      },
      {
        id: 'pancreas', name: 'Pancreas', draw: 'blob', color: '#e0b8e8', glowKey: 'insulin', glowMax: 2,
        pts: blobPts(0.520, 0.398, 0.018, 0.007, -12, 12),
        desc: 'Its islets secrete insulin right into the blood as glucose rises after a meal.',
      },
    ],
    flows: [],
  },

  params: [],

  init(state, env) {},

  /* ── physiology: hormone waves ── */
  update(h, s, env, p) {
    const act = clamp(p.activity, 0, 1);

    /* adrenaline: scenario surge plus sympathetic drive from the nervous system */
    const adrTarget = clamp((env._adrT || 0) + 0.5 * Math.max(0, env.symp - 0.3), 0, 1);
    env.adrenaline = relaxTo(env.adrenaline, adrTarget, 2, h);

    /* cortisol: slow wave following effort, alarm, and illness */
    const corTarget = clamp(0.2 + 0.45 * act + 0.35 * env.adrenaline + 0.35 * env.infection / 100, 0, 1);
    env.cortisol = relaxTo(env.cortisol, corTarget, 25, h);

    /* thyroid: metabolic idle speed (relaxes to whatever the liver decides) */
    env.t3 = relaxTo(env.t3, 1 + 0.25 * (act - 0.3), 40, h);

    /* insulin: pancreatic answer to blood glucose (digestive system feeds it) */
    env.insulin = relaxTo(env.insulin, 0.6 + 1.5 * clamp((env.glucose - 5.2) / 3.5, 0, 1), 5, h);
  },

  stats(s, env, p) {
    return [
      { k: 'adr', label: 'Adrenaline', text: Fmt.pct(env.adrenaline * 100), sub: '0% calm',
        level: env.adrenaline > 0.5 ? 1 : 0 },
      { k: 'cor', label: 'Cortisol', text: Fmt.pct(env.cortisol * 100), sub: 'rest ≈ 20%',
        level: env.cortisol > 0.6 ? 1 : 0 },
      { k: 't3',  label: 'Thyroid (T3) index', text: Fmt.num(env.t3, 2) + ' ×', sub: 'normal 0.9–1.1',
        level: level(env.t3, 0.85, 1.15, 1.4) },
      { k: 'ins', label: 'Insulin', text: Fmt.num(env.insulin, 2) + ' index', sub: 'rest ≈ 0.6',
        level: 0 },
    ];
  },
});
