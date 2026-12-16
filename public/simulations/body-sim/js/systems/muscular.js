'use strict';
/* systems/muscular.js — the muscular system.
   Moves the body and makes heat. Muscles are the source of "activity":
   activation tracks the effort slider, produces metabolic heat (with
   shivering when cold), tires out under sustained load, and burns glucose
   (the digestive system reads env.glucoseDraw to refill it).
   Reads from env: coreTemp (shivering trigger), fatigue feedback.
   Writes to env: muscleAct, fatigue, shiver, heatBoost (→ temperature
   target in cardiovascular), glucoseDraw (→ glucose target in digestive). */

registerSystem({
  id: 'muscular',
  name: 'Muscular System',
  short: 'Muscular',
  icon: '💪',
  color: '#f07060',
  available: true,
  blurb: 'Skeletal muscle — the engine of movement and most of your body heat.',
  info: {
    description:
      'Skeletal muscle is ~40% of body mass and its furnace output is why you run warm: contracting ' +
      'muscle turns only ~25% of its energy into motion — the rest arrives as heat. Sustained effort ' +
      'builds fatigue as fuel runs down and metabolites accumulate, which quietly lowers the ceiling on ' +
      'further effort. When core temperature drops, the thermostat calls on shivering — involuntary, ' +
      'uncoordinated contraction that can multiply heat output several-fold.',
    tags: ['muscles', 'shivering', 'fatigue', 'heat'],
    facts: {
      'Heat source': 'Contracting muscle is the body\'s radiator — up to 85% of body heat at work.',
      'Efficiency': 'Muscle converts ~25% of energy to motion; the rest is heat.',
      'Fibres': 'Slow fibres endurance, fast fibres power — most muscles mix both.',
      'Shivering': 'Involuntary tremor can raise heat production up to 5×.',
    },
    funFacts: [
      'Your gluteus maximus is the single strongest muscle by bulk — built for climbing and sprinting.',
      'Muscles can only pull, never push — every joint is a pulley system of opposed pairs.',
      'The busiest muscle? The heart — but your eye muscles win per-day movement count.',
    ],
  },

  anatomy: {
    organs: [
      {
        id: 'pectR', name: 'Pectoralis (right)', draw: 'blob', color: '#f07060', alpha: 0.4,
        pts: blobPts(0.435, 0.248, 0.027, 0.019, -8, 12),
        desc: 'Chest muscle — pushes, presses, and helps every deep breath in.',
      },
      {
        id: 'pectL', name: 'Pectoralis (left)', draw: 'blob', color: '#f07060', alpha: 0.4,
        pts: blobPts(0.565, 0.248, 0.027, 0.019, 8, 12),
        desc: 'Left pectoralis, mirrored across the sternum.',
      },
      {
        id: 'deltR', name: 'Deltoid (right)', draw: 'blob', color: '#f07060', alpha: 0.4,
        pts: blobPts(0.378, 0.232, 0.016, 0.017, 0, 12),
        desc: 'Shoulder cap muscle — raises the arm in every direction.',
      },
      {
        id: 'deltL', name: 'Deltoid (left)', draw: 'blob', color: '#f07060', alpha: 0.4,
        pts: blobPts(0.622, 0.232, 0.016, 0.017, 0, 12),
        desc: 'Left deltoid.',
      },
      {
        id: 'bicepR', name: 'Biceps (right)', draw: 'blob', color: '#f07060', alpha: 0.4,
        pts: blobPts(0.348, 0.300, 0.011, 0.026, 6, 12),
        desc: 'Upper-arm flexor — the classic show muscle, working with the triceps in pairs.',
      },
      {
        id: 'bicepL', name: 'Biceps (left)', draw: 'blob', color: '#f07060', alpha: 0.4,
        pts: blobPts(0.652, 0.300, 0.011, 0.026, -6, 12),
        desc: 'Left biceps.',
      },
      {
        id: 'abs', name: 'Abdominals', draw: 'blob', color: '#f07060', alpha: 0.4,
        pts: blobPts(0.500, 0.352, 0.028, 0.030, 0, 14),
        desc: 'Core stabilisers — they brace for every lift, cough and laugh.',
      },
      {
        id: 'quadR', name: 'Quadriceps (right)', draw: 'blob', color: '#f07060', alpha: 0.4,
        pts: blobPts(0.443, 0.625, 0.017, 0.048, 2, 14),
        desc: 'The thigh engine — walking, stairs, and every squat.',
      },
      {
        id: 'quadL', name: 'Quadriceps (left)', draw: 'blob', color: '#f07060', alpha: 0.4,
        pts: blobPts(0.557, 0.625, 0.017, 0.048, -2, 14),
        desc: 'Left quadriceps.',
      },
    ],
    flows: [],
  },

  params: [],

  init(state, env) {},

  /* ── physiology: activation, fatigue, thermogenesis ── */
  update(h, s, env, p) {
    const act = clamp(p.activity, 0, 1);

    /* activation follows effort, ceiling lowered by fatigue */
    const ceil = 1 - 0.45 * clamp(env.fatigue, 0, 1);
    env.muscleAct = relaxTo(env.muscleAct, Math.min(act, ceil), 1.4, h);
    const m = env.muscleAct;

    /* fatigue builds with heavy sustained work, recovers at rest */
    const fBuild = Math.max(0, m - 0.45) * 0.16;
    env.fatigue = clamp(env.fatigue + (fBuild - 0.05 * (1 - m)) * h, 0, 1);

    /* metabolic heat: work heat + shivering when the core runs cold */
    const shiverTarget = clamp((36.4 - env.coreTemp) * 3, 0, 1);
    env.shiver = relaxTo(env.shiver, shiverTarget, 3, h);
    env.heatBoost = 0.35 * m + 1.35 * env.shiver;

    /* working muscle pulls glucose from the blood (digestive refills it) */
    env.glucoseDraw = clamp(m * (1 + 0.6 * env.fatigue), 0, 1);
  },

  stats(s, env, p) {
    return [
      { k: 'act',  label: 'Activation', text: Fmt.pct(env.muscleAct * 100), sub: 'tracks effort',
        level: 0 },
      { k: 'fat',  label: 'Fatigue', text: Fmt.pct(env.fatigue * 100), sub: '0% fresh',
        level: env.fatigue > 0.35 ? (env.fatigue > 0.6 ? 2 : 1) : 0 },
      { k: 'heat', label: 'Heat output', text: Fmt.num(env.heatBoost, 2) + ' index', sub: 'rest ≈ 0.02',
        level: 0 },
      { k: 'shiv', label: 'Shivering', text: Fmt.pct(env.shiver * 100), sub: '0% warm',
        level: env.shiver > 0.3 ? 1 : 0 },
    ];
  },
});
