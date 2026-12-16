'use strict';
/* systems/digestive.js — the digestive system.
   Breaks food down, absorbs nutrients into the blood, and hands fats to the
   lymphatic system via the lacteals. Digestion is a rest-and-digest job:
   sympathetic drive (exercise, stress) diverts blood from the gut and slows
   absorption to a crawl.
   Reads from env: _mealT (scenario), activity, glucoseDraw (muscles).
   Writes to env: gastric, glucose, insulin, fat (lacteal load for lymphatic). */

registerSystem({
  id: 'digestive',
  name: 'Digestive System',
  short: 'Digestive',
  icon: '🍽️',
  color: '#f2b04e',
  available: true,
  blurb: 'Mouth to colon: a meal becomes chyme, then glucose for the blood and fat for the lymph.',
  info: {
    description:
      'A meal is processed in stages: the stomach liquefies it into chyme, the small intestine — with help ' +
      'from the liver, gallbladder and pancreas — breaks it down enzymatically, and the gut wall absorbs ' +
      'sugars and amino acids directly into portal blood while fats take the slow lymphatic road through ' +
      'the lacteals and the thoracic duct. The gut runs on parasympathetic ("rest and digest") tone: ' +
      'exercise or fear reroutes its blood to muscle and shuts absorption down, which is why swimming ' +
      'on a full stomach is a bad idea.',
    tags: ['stomach', 'intestines', 'liver', 'absorption', 'lacteals'],
    facts: {
      'Gut length': 'The small intestine alone is ~6 m long, folded into the abdomen.',
      'Portal vein': 'All absorbed sugar goes to the liver first — its quality-control stop.',
      'Lacteals': 'Dietary fat bypasses the liver, travelling via lymph for hours after a meal.',
      'Microbiome': '~40 trillion gut microbes finish the job we can\'t, making vitamins as rent.',
    },
    funFacts: [
      'The "gurgling" is the migrating motor complex — your gut\'s between-meal housekeeping.',
      'Stomach acid is strong enough to dissolve metal; the lining renews itself every few days.',
      'Your gut has its own "second brain" — 500 million neurons in the enteric plexus.',
    ],
  },

  anatomy: {
    organs: [
      {
        id: 'liver', name: 'Liver', draw: 'blob', color: '#c98a5a',
        pts: blobPts(0.442, 0.348, 0.034, 0.023, -6, 16),
        desc: 'The chemical plant: processes every absorbed nutrient, makes bile, stores glucose.',
        details: 'Everything absorbed by the gut arrives here first through the portal vein. The liver decides: store it ' +
          'as glycogen, burn it, ship it onward, or neutralise it — alcohol and most drugs meet their match here. ' +
          'It is the only human organ that regenerates substantially.',
        facts: {
          'Jobs': '≈ 500 known functions: storage, detox, bile, clotting factors, cholesterol.',
          'Regeneration': 'Can regrow from a fraction of its mass — unique among human organs.',
          'Blood': 'Filters ~1.5 L per minute, a quarter of cardiac output.',
        },
      },
      {
        id: 'stomach', name: 'Stomach', draw: 'blob', color: '#f2b04e',
        pts: blobPts(0.548, 0.374, 0.023, 0.027, 16, 14),
        desc: 'A muscular acid mixer that churns a meal into chyme over 2–4 hours.',
        details: 'The stomach is a sterilisation vat and a metering pump: hydrochloric acid at pH 1.5–3.5 kills most ' +
          'of what you swallowed, while muscular waves grind the meal and release it into the duodenum in controlled ' +
          'squirts. Its lining is replaced every few days to survive its own acid.',
        facts: {
          'Acidity': 'pH 1.5–3.5 — strong enough to dissolve metal splinters.',
          'Capacity': 'Roughly 1–1.5 L when comfortably full.',
          'Emptying': 'A mixed meal leaves over 2–4 hours; liquids much faster.',
        },
      },
      {
        id: 'smallIntestine', name: 'Small intestine', draw: 'blob', color: '#e0a86a',
        pts: blobPts(0.500, 0.432, 0.043, 0.026, 0, 16),
        desc: 'The absorption superhighway — villi give it a vast absorptive surface.',
      },
    ],
    flows: [
      {
        id: 'esophagus', name: 'Esophagus', kind: 'chyme', label: true, labelAt: 0.45, speedScale: 1.6, loop: false,
        desc: 'Peristalsis in action: a swallow reaches the stomach in seconds, fighting gravity.',
        path: [[0.500, 0.130], [0.500, 0.170], [0.505, 0.230], [0.522, 0.300], [0.536, 0.350]],
      },
      {
        id: 'smallBowels', name: 'Small intestine (chyme path)', kind: 'chyme', speedScale: 0.7, loop: true,
        desc: 'Chyme zigzags through the duodenum and jejunum while enzymes and villi do the work.',
        path: [[0.462, 0.412], [0.538, 0.420], [0.465, 0.432], [0.535, 0.442], [0.470, 0.452], [0.530, 0.458]],
      },
      {
        id: 'colon', name: 'Large intestine', kind: 'chyme', speedScale: 0.35, loop: false,
        desc: 'The colon reclaims water and electrolytes over 12–48 hours; the microbiome finishes the rest.',
        path: [[0.448, 0.462], [0.436, 0.420], [0.434, 0.382], [0.470, 0.370], [0.540, 0.372], [0.568, 0.385], [0.566, 0.425], [0.552, 0.460], [0.516, 0.472]],
      },
    ],
  },

  params: [],

  init(state, env) { state.gutPool = 0; state.gastric = 0; },

  /* ── physiology: meal transit + absorption ── */
  update(h, s, env, p) {
    const act = clamp(p.activity, 0, 1);

    /* a meal arrives (scenario), the stomach fills, then empties slowly */
    if (env._mealT > 0 && s.gastric < 0.95) s.gastric = Math.min(0.95, s.gastric + h * 0.25);
    const outflow = s.gastric * h * 0.09 * (1 - 0.7 * act); /* sympathetic slows emptying */
    s.gastric = Math.max(0, s.gastric - outflow);
    env.gastric = s.gastric;

    /* absorption into the "gut pool", throttled by gut perfusion */
    const absorbed = outflow * 0.85 * (1 - 0.62 * act);
    s.gutPool = clamp(s.gutPool + absorbed, 0, 2.2);
    s.gutPool = Math.max(0, s.gutPool - h * 0.02); /* tissues soak it up */

    /* glucose tracks the pool minus the muscle draw */
    const gTarget = 5.5 + 3.2 * clamp(s.gutPool, 0, 1) - 2.4 * clamp(env.glucoseDraw || 0, 0, 1);
    env.glucose = relaxTo(env.glucose, gTarget, 6, h);

    /* insulin answers glucose */
    env.insulin = relaxTo(env.insulin, 0.6 + 1.5 * clamp((env.glucose - 5.2) / 3.5, 0, 1), 5, h);

    /* dietary fat enters the lacteals — the lymphatic system reads env.fat */
    env.fat = relaxTo(env.fat, clamp(s.gutPool, 0, 1) * 0.9, 8, h);
  },

  stats(s, env, p) {
    const act = clamp(p.activity, 0, 1);
    return [
      { k: 'gastric', label: 'Stomach fill', text: Fmt.pct(s.gastric * 100), sub: 'empty at 0%',
        level: 0 },
      { k: 'glucose', label: 'Blood glucose', text: Fmt.num(env.glucose, 1) + ' mmol/L', sub: 'normal 4–7',
        level: level(env.glucose, 4, 7.5, 1.3) },
      { k: 'insulin', label: 'Insulin', text: Fmt.num(env.insulin, 2) + ' index', sub: 'rest ≈ 0.6',
        level: 0 },
      { k: 'fat',     label: 'Fat in lacteals', text: Fmt.pct(env.fat * 100), sub: '0% fasting',
        level: 0 },
      { k: 'perf',    label: 'Gut perfusion', text: Fmt.pct((1 - 0.62 * act) * 100), sub: 'rest 100%',
        level: act > 0.5 ? 1 : 0 },
    ];
  },
});
