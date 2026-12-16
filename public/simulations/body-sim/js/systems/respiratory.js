'use strict';
/* systems/respiratory.js — the respiratory system.
   Brings in O₂ and expels CO₂ through a breathing cycle: air sloshes down
   the trachea and bronchi, the lungs inflate with each breath, gas exchange
   happens across the alveoli.
   Reads from env: activity, adrenaline, fever, blood-volume deficit.
   Writes to env: respRate, ventilation, o2, co2 (owns O₂ while active —
   the cardiovascular system defers to it via engine.isActive). */

registerSystem({
  id: 'respiratory',
  name: 'Respiratory System',
  short: 'Respiratory',
  icon: '🫁',
  color: '#7cc4ff',
  available: true,
  blurb: 'Airways and lungs — breathing cycle, oxygen pickup, CO₂ disposal.',
  info: {
    description:
      'Air travels down the trachea, splits at the bronchi and ends in ~480 million alveoli — ' +
      'a gas-exchange surface the size of a tennis court wrapped into the chest. Oxygen diffuses ' +
      'into capillary blood and bonds to hemoglobin; CO₂ diffuses out and is exhaled. The breathing ' +
      'rate and depth are tuned by the brainstem to hold arterial CO₂ in a tight window: breathing ' +
      'is the body\'s fastest lever on blood chemistry. The diaphragm does most of the work, ' +
      'contracting ~20,000 times a day.',
    tags: ['lungs', 'alveoli', 'breathing', 'gas exchange'],
    facts: {
      'Surface area': '≈ 70 m² of alveolar membrane folded into the chest.',
      'Breaths per day': '≈ 20,000 at rest — more when you exercise or stress.',
      'Tidal volume': '≈ 0.5 L per quiet breath; deep exercise breathing moves 3+ L.',
      'CO₂ drive': 'The urge to breathe comes from rising CO₂, not falling O₂.',
    },
    funFacts: [
      'Holding your breath doesn\'t fail from lack of oxygen — it fails from the CO₂ alarm going off.',
      'The left lung is smaller: the heart reserves the space.',
      'Your lungs are the only internal organs light enough to float on water.',
    ],
  },

  anatomy: {
    organs: [
      {
        id: 'lungR', name: 'Right lung', draw: 'inhale', color: '#7cc4ff',
        pts: blobPts(0.567, 0.262, 0.030, 0.050, -14, 16),
        desc: 'The larger lung: three lobes, sitting on the viewer\'s right (the body\'s right).',
        details: 'Each lung is a sponge of branching airways ending in alveolar clusters wrapped in capillary nets. ' +
          'The right lung\'s three lobes handle roughly 55% of gas exchange. There are no pain nerves inside the lung ' +
          'tissue itself — the pleura around it does the complaining.',
        facts: {
          'Lobes': 'Three on the right (upper, middle, lower), two on the left.',
          'Alveoli': '≈ 480 million air sacs, each wrapped in a capillary net.',
          'Exchange': 'O₂ crosses into blood in under a second — a membrane just 0.5 µm thick.',
        },
      },
      {
        id: 'lungL', name: 'Left lung', draw: 'inhale', color: '#7cc4ff',
        pts: blobPts(0.428, 0.262, 0.025, 0.046, 14, 16),
        desc: 'Two lobes with a cardiac notch — the heart claims part of this lung\'s space.',
        details: 'Slightly smaller to make room for the heart\'s notch. Its upper lobe hooks over the main bronchus, ' +
          'which is why inhaled objects more often end up on the right.',
        facts: {
          'Cardiac notch': 'A groove carved out for the heart — evolution\'s space-saving trick.',
          'Lobes': 'Two: upper and lower, separated by an oblique fissure.',
        },
      },
      {
        id: 'diaphragm', name: 'Diaphragm', draw: 'inhale', color: '#5aa8d8',
        pts: blobPts(0.500, 0.330, 0.088, 0.010, 0, 14),
        desc: 'The dome-shaped muscle under the lungs — contraction pulls air in, relaxation lets it out.',
      },
    ],
    flows: [
      {
        id: 'trachea', name: 'Trachea & bronchi', kind: 'air', label: true, labelAt: 0.4, speedScale: 1, loop: false,
        desc: 'The windpipe: cartilage-ringed airway splitting into the two main bronchi at the carina.',
        path: [[0.500, 0.125], [0.500, 0.155], [0.500, 0.185], [0.490, 0.205], [0.470, 0.225], [0.450, 0.245]],
      },
      {
        id: 'bronchiR', name: 'Right bronchus', kind: 'air', speedScale: 0.9, loop: false,
        desc: 'Airway into the right lung — wider and more vertical, which is why inhaled objects favour it.',
        path: [[0.500, 0.185], [0.520, 0.205], [0.545, 0.230], [0.562, 0.255]],
      },
      {
        id: 'bronchiL', name: 'Left bronchus', kind: 'air', speedScale: 0.9, loop: false,
        desc: 'Airway into the left lung, looping over the heart.',
        path: [[0.500, 0.185], [0.482, 0.208], [0.458, 0.232], [0.440, 0.256]],
      },
    ],
  },

  params: [],

  init(state, env) {},

  /* ── physiology: ventilation and gas exchange ── */
  update(h, s, env, p, engine) {
    const activity = clamp(p.activity, 0, 1);

    /* breathing controller: CO₂-driven rate & depth */
    const rrTarget = 12 + 10 * activity + 5 * env.adrenaline + (env.fever ? 5 * env.infection / 100 : 0);
    env.respRate = relaxTo(env.respRate, clamp(rrTarget, 8, 45), 2, h);
    const tidal = 0.5 + 0.55 * activity;
    env.ventilation = env.respRate * tidal; /* L/min — dead space ignored, educational model */

    /* gas exchange: healthy lungs hold O₂ saturation high even at exercise;
       CO₂ falls with hyperventilation, rises with hypoventilation or volume loss */
    const o2Target = 98 - 5 * clamp(activity - 0.6, 0, 0.4) - 4 * clamp(1 - p.volFrac, 0, 0.4)
      - 3 * clamp(env._heatT, 0, 1);
    env.o2 = relaxTo(env.o2, o2Target, 3, h);
    const co2Target = 40 - 10 * clamp(activity - 0.55, 0, 0.45)
      + 8 * (1 - clamp(env.ventilation / 9, 0, 1));
    env.co2 = relaxTo(env.co2, co2Target, 4, h);
  },

  stats(s, env, p) {
    const act = clamp(p.activity, 0, 1);
    return [
      { k: 'rr',  label: 'Breathing rate', text: Fmt.int(env.respRate) + ' /min', sub: 'normal 12–20',
        level: level(env.respRate, 12, 20 + 18 * act, 1.4) },
      { k: 'vent', label: 'Ventilation', text: Fmt.lpm(env.ventilation), sub: 'normal 6–8 L/min',
        level: level(env.ventilation, 5, 9 + 14 * act, 1.4) },
      { k: 'o2',  label: 'O₂ saturation', text: Fmt.pct(env.o2, 1), sub: 'normal 95–100%',
        level: level(env.o2, 92, 100, 0.99) },
      { k: 'co2', label: 'CO₂ (end-tidal)', text: Fmt.mmHg(env.co2), sub: 'normal 35–45 mmHg',
        level: level(env.co2, 30, 46, 1.3) },
    ];
  },
});
