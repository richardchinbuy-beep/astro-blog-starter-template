'use strict';
/* systems/integumentary.js — the integumentary system.
   Skin, hair, nails, glands: barrier, thermostat and sensory coat. This file
   models the thermostat role — sweat evaporation pulls core temperature down
   while skin vasodilation flushes heat to the surface (visible as the body's
   flush and glistening sweat in the render).
   Reads from env: coreTemp, activity, _heatT.
   Writes to env: sweatRate, skinFlow, coolBoost (→ temperature target). */

registerSystem({
  id: 'integumentary',
  name: 'Integumentary System',
  short: 'Integumentary',
  icon: '🧴',
  color: '#e8b4a0',
  available: true,
  blurb: 'Your biggest organ: 2 m² of thermostat, barrier and sensor.',
  info: {
    description:
      'Skin is the interface between you and the world: a self-repairing barrier against microbes and ' +
      'water loss, a radar of touch, heat and pain — and the radiator the body uses to dump heat. When ' +
      'the core runs hot, the hypothalamus opens skin blood flow wide (you flush pink) and starts sweat ' +
      'glands; evaporation then carries ~2.4 kJ of heat away per gram of water. In the cold the flow ' +
      'closes down and you blanch pale. The body silhouette itself shows this: watch it flush during ' +
      'exercise or the heat scenario, and glisten with sweat.',
    tags: ['skin', 'sweat', 'thermoregulation', 'barrier'],
    facts: {
      'Area': '≈ 2 m² of skin, weighing about 4 kg — the body\'s largest organ.',
      'Cooling power': 'Every gram of evaporated sweat carries ~2.4 kJ of heat away.',
      'Flow range': 'Skin blood flow can swing 20-fold between cold and heat.',
      'Renewal': 'The outer layer is completely replaced every ~4 weeks.',
    },
    funFacts: [
      'Sweat is basically water with a pinch of salt — it only smells after skin bacteria feast on it.',
      'You have ~3 million sweat glands; the fittest people start sweating earliest.',
      'Goosebumps are a vestige: fluffing fur once trapped an insulating air layer.',
    ],
  },

  anatomy: {
    organs: [
      {
        id: 'skin', name: 'Skin', draw: 'skin', color: '#e8b4a0',
        glands: [[0.470, 0.058], [0.530, 0.058], [0.352, 0.238], [0.648, 0.238], [0.272, 0.505], [0.728, 0.505], [0.443, 0.522], [0.557, 0.522]],
        desc: 'The body surface — vasodilation flushes it, sweat glands cool it. Shown as the silhouette tint and sweat glints.',
      },
    ],
    flows: [],
  },

  params: [],

  init(state, env) {},

  /* ── physiology: sweating + skin blood flow ── */
  update(h, s, env, p) {
    const act = clamp(p.activity, 0, 1);

    /* sweat answers core temperature above threshold, plus work rate */
    const sweatTarget = clamp((env.coreTemp - 37.2) * 2.4 + 0.45 * act + 0.5 * clamp(env._heatT, 0, 1.5), 0, 4);
    env.sweatRate = relaxTo(env.sweatRate, sweatTarget, 6, h);

    /* evaporative cooling pulls the temperature target back down
       (the cardiovascular system subtracts coolBoost from its target) */
    env.coolBoost = env.sweatRate * 0.62;

    /* skin blood flow: the visible flush */
    const flushTarget = clamp(0.2 + 0.6 * (env.coreTemp - 36.8) / 1.6 + 0.15 * act, 0, 1);
    env.skinFlow = relaxTo(env.skinFlow, flushTarget, 5, h);
  },

  stats(s, env, p) {
    return [
      { k: 'sweat', label: 'Sweat rate', text: Fmt.num(env.sweatRate, 2) + ' L/h', sub: '0% cool & dry',
        level: env.sweatRate > 1.5 ? (env.sweatRate > 2.5 ? 2 : 1) : 0 },
      { k: 'flow',  label: 'Skin blood flow', text: Fmt.pct(env.skinFlow * 100), sub: 'vasodilation flush',
        level: 0 },
      { k: 'cool',  label: 'Evaporative cooling', text: '−' + Fmt.num(env.coolBoost, 2) + ' °C', sub: 'pulls core temp down',
        level: 0 },
      { k: 'barrier', label: 'Barrier integrity', text: '100%', sub: 'intact', level: 0 },
    ];
  },
});
