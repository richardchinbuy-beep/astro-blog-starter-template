'use strict';
/* systems/lymphatic.js — the lymphatic (immune) system.
   Balances tissue fluid and defends against infection: one-way lymph vessels
   collect fluid the capillaries leak out, filter it through lymph nodes, and
   return it to the bloodstream at the subclavian veins.
   Reads from env: map (capillary pressure proxy), activity, infection.
   Writes to env: filtration, lymphFlow, nodeActivity, wbc, infection,
   interstitial (edema), bloodVol (fluid return), and cooperates with the
   cardiovascular system via env.bloodVol. */

registerSystem({
  id: 'lymphatic',
  name: 'Lymphatic (Immune) System',
  short: 'Lymphatic',
  icon: '🛡️',
  color: '#9be564',
  available: true,
  blurb: 'A drainage-and-defense network: returns leaked fluid to the blood and hunts pathogens in lymph nodes.',
  info: {
    description:
      'Capillaries leak roughly 20 L of fluid a day; veins reabsorb all but about 3 L. The lymphatic system ' +
      'collects that remainder as lymph, moves it slowly through lymph nodes — where macrophages and lymphocytes ' +
      'inspect it for pathogens — and empties it back into the subclavian veins. When infection is detected, nodes ' +
      'swell and ramp up white blood cell production: that is why your "glands" come up in your neck when you are sick. ' +
      'Unlike the blood system, lymph flow has no central pump; it is driven by muscle movement, breathing pressure ' +
      'changes, and smooth muscle in the larger lymphatic trunks.',
    tags: ['lymph', 'lymph nodes', 'spleen', 'thymus', 'white blood cells', 'immunity'],
    facts: {
      'Fluid balance': 'Returns ~3 L of fluid per day to the blood — without it, tissues would swell within hours.',
      'Lymph nodes': '≈ 600 nodes clustered at the neck, armpits, groin and abdomen; all lymph is filtered at least once.',
      'White cells': 'A healthy count is 4–11 thousand per µL; infection can double it within hours.',
      'Spleen': 'Filters a quarter of your blood volume every minute and recycles old red cells.',
      'No pump': 'Lymph moves by muscle squeeze and breathing — "lymphatic flow follows motion".',
    },
    funFacts: [
      'Swollen "glands" during a cold are lymph nodes doing their job — housing the immune response, not the infection itself.',
      'The thymus is where T-cells learn friend from foe; it shrinks away to almost nothing after puberty.',
      'Intestinal lymph vessels (lacteals) carry dietary fat — cream-colored lymph after a fatty meal.',
      'Elephantiasis is what happens when lymphatic drainage is blocked long-term: limbs can swell enormously.',
    ],
  },

  anatomy: {
    organs: [
      {
        id: 'spleen', name: 'Spleen', draw: 'blob', color: '#9be564',
        pts: blobPts(0.585, 0.335, 0.017, 0.026, -18, 12),
        desc: 'A blood filter and lymphoid organ: removes old red cells, mounts immune responses to blood-borne antigens.',
      },
      {
        id: 'thymus', name: 'Thymus', draw: 'blob', color: '#c9f29e',
        pts: blobPts(0.500, 0.213, 0.019, 0.014, 0, 12),
        desc: 'Schoolhouse of T-lymphocytes, sitting behind the sternum; largest in childhood, then shrinks with age.',
      },
      {
        id: 'tonsils', name: 'Tonsils', draw: 'nodegroup', color: '#c9f29e', r: 0.006,
        centers: [[0.478, 0.093], [0.522, 0.093]],
        desc: 'Immune sentries at the throat, first to sample inhaled and swallowed pathogens.',
      },
      {
        id: 'cervicalR', name: 'Cervical nodes (right)', draw: 'nodegroup', color: '#9be564', r: 0.009,
        centers: [[0.470, 0.128], [0.464, 0.140], [0.476, 0.152]],
        desc: 'Neck node chain filtering lymph from the head and scalp — the ones that swell with throat infections.',
      },
      {
        id: 'cervicalL', name: 'Cervical nodes (left)', draw: 'nodegroup', color: '#9be564', r: 0.009,
        centers: mirrorPts([[0.470, 0.128], [0.464, 0.140], [0.476, 0.152]]),
        desc: 'Left neck node chain, draining into the thoracic duct.',
      },
      {
        id: 'axillaryR', name: 'Axillary nodes (right)', draw: 'nodegroup', color: '#9be564', r: 0.009,
        centers: [[0.352, 0.235], [0.360, 0.245], [0.345, 0.247]],
        desc: 'Armpit nodes filtering the arm and chest wall — the ones checked in breast screening.',
      },
      {
        id: 'axillaryL', name: 'Axillary nodes (left)', draw: 'nodegroup', color: '#9be564', r: 0.009,
        centers: mirrorPts([[0.352, 0.235], [0.360, 0.245], [0.345, 0.247]]),
        desc: 'Left armpit node chain, feeding the thoracic duct.',
      },
      {
        id: 'inguinalR', name: 'Inguinal nodes (right)', draw: 'nodegroup', color: '#9be564', r: 0.009,
        centers: [[0.442, 0.520], [0.452, 0.526], [0.434, 0.527]],
        desc: 'Groin nodes draining the legs — largest node group, handling most of the body\'s lymph volume.',
      },
      {
        id: 'inguinalL', name: 'Inguinal nodes (left)', draw: 'nodegroup', color: '#9be564', r: 0.009,
        centers: mirrorPts([[0.442, 0.520], [0.452, 0.526], [0.434, 0.527]]),
        desc: 'Left groin node chain.',
      },
      {
        id: 'mesenteric', name: 'Mesenteric nodes', draw: 'nodegroup', color: '#9be564', r: 0.008,
        centers: [[0.498, 0.402], [0.514, 0.415], [0.486, 0.420]],
        desc: 'Abdominal nodes sampling the gut — a huge immune interface with everything you eat.',
      },
      {
        id: 'cisterna', name: 'Cisterna chyli', draw: 'nodegroup', color: '#b7ee86', r: 0.010,
        centers: [[0.535, 0.462]],
        desc: 'A lymph reservoir at the base of the thoracic duct, collecting flow from the legs and gut.',
      },
    ],
    flows: [
      {
        id: 'thoracicDuct', name: 'Thoracic duct', kind: 'lymph', label: true, labelAt: 0.55, speedScale: 1.25, loop: false,
        desc: 'The body\'s main lymph vessel — ascends from the cisterna chyli and empties into the left subclavian vein.',
        path: [[0.535, 0.462], [0.528, 0.420], [0.520, 0.375], [0.512, 0.330], [0.505, 0.295], [0.499, 0.268], [0.494, 0.246], [0.488, 0.228], [0.482, 0.216]],
      },
      {
        id: 'rightDuct', name: 'Right lymphatic duct', kind: 'lymph', speedScale: 1.0, loop: false,
        desc: 'Short duct draining only the right head/neck/arm region into the right subclavian vein.',
        path: [[0.545, 0.235], [0.536, 0.228], [0.528, 0.222]],
      },
      {
        id: 'legLymphR', name: 'Right leg lymph vessels', kind: 'lymph', speedScale: 0.85, loop: false,
        desc: 'Valved lymphatics of the inner leg, ferrying fluid up to the inguinal nodes.',
        path: [[0.487, 0.930], [0.485, 0.880], [0.481, 0.830], [0.477, 0.780], [0.473, 0.730], [0.467, 0.680], [0.460, 0.630], [0.452, 0.580], [0.447, 0.540], [0.444, 0.525]],
      },
      {
        id: 'legLymphL', name: 'Left leg lymph vessels', kind: 'lymph', speedScale: 0.85, loop: false,
        desc: 'Left leg lymphatics, mirroring the right, up to the left inguinal nodes.',
        path: mirrorPts([[0.487, 0.930], [0.485, 0.880], [0.481, 0.830], [0.477, 0.780], [0.473, 0.730], [0.467, 0.680], [0.460, 0.630], [0.452, 0.580], [0.447, 0.540], [0.444, 0.525]]),
      },
      {
        id: 'armLymphR', name: 'Right arm lymph vessels', kind: 'lymph', speedScale: 0.8, loop: false,
        desc: 'Lymphatics following the veins up the arm to the axillary nodes.',
        path: [[0.282, 0.480], [0.294, 0.430], [0.308, 0.380], [0.322, 0.335], [0.336, 0.295], [0.348, 0.262], [0.354, 0.240]],
      },
      {
        id: 'armLymphL', name: 'Left arm lymph vessels', kind: 'lymph', speedScale: 0.8, loop: false,
        desc: 'Left arm lymphatics to the axillary chain.',
        path: mirrorPts([[0.282, 0.480], [0.294, 0.430], [0.308, 0.380], [0.322, 0.335], [0.336, 0.295], [0.348, 0.262], [0.354, 0.240]]),
      },
      {
        id: 'headLymphR', name: 'Right head/neck lymph vessels', kind: 'lymph', speedScale: 0.9, loop: false,
        desc: 'Drains the scalp and face down to the cervical node chain.',
        path: [[0.488, 0.075], [0.482, 0.100], [0.478, 0.122], [0.474, 0.140], [0.470, 0.152]],
      },
      {
        id: 'headLymphL', name: 'Left head/neck lymph vessels', kind: 'lymph', speedScale: 0.9, loop: false,
        desc: 'Left head drainage, joining the cervical chain and the thoracic duct terminus.',
        path: mirrorPts([[0.488, 0.075], [0.482, 0.100], [0.478, 0.122], [0.474, 0.140], [0.470, 0.152]]),
      },
      {
        id: 'abdominalLymph', name: 'Intestinal lymph vessels', kind: 'lymph', label: true, speedScale: 0.9, loop: false,
        desc: 'Lacteals of the gut carrying fat-rich lymph to the mesenteric nodes and cisterna chyli.',
        path: [[0.505, 0.400], [0.515, 0.425], [0.525, 0.445], [0.533, 0.458]],
      },
    ],
  },

  params: [
    { key: 'lymphReturn', label: 'Return efficiency', min: 0.5, max: 1.4, step: 0.05, value: 1.0, unit: '×',
      desc: 'How well lymph vessels drain tissue fluid. Low efficiency → interstitial fluid builds up (edema).' },
    { key: 'immuneResp',  label: 'Immune response',  min: 0.5, max: 1.6, step: 0.05, value: 1.0, unit: '×',
      desc: 'Responsiveness of nodes and white-cell production to detected infection.' },
  ],

  init(state, env) { state.surge = 0; },

  /* ── physiology: Starling filtration + immune kinetics ── */
  update(h, s, env, p) {
    const activity = clamp(p.activity, 0, 1);

    /* capillary filtration (mL/min): the net ultrafiltrate lymph must reclaim.
       Scaled so ~2 mL/min at rest (≈3 L/day), rising sharply with motion,
       and boosted by dietary fat arriving via the lacteals (digestive). */
    env.filtration = 0.032 * Math.max(0, env.map - 25)
      * (1 + 2.2 * activity)
      * (1 + 0.35 * clamp(env.fat || 0, 0, 1))
      * clamp(p.volFrac, 0.6, 1.05);

    /* what the lymphatics manage to return; node activity improves it */
    const returned = env.filtration * p.lymphReturn * (0.92 + 0.35 * env.nodeActivity);
    env.lymphFlow = returned * 1440 / 1000; /* L/day */

    /* tissue fluid balance: filtration not returned accumulates (0..1 edema scale);
       an active lymphatic system also steadily drains any backlog */
    env.interstitial = clamp(
      env.interstitial + (env.filtration - returned) * h / 60 / 400 - h * 0.05, 0, 1);

    /* returned lymph empties into the subclavian veins → venous side gets it back */
    env.bloodVol += returned * h / 60 / 1000 * 0.9;

    /* node activity: infection chiefly, motion a little — blunted by
       cortisol's immunosuppression (endocrine system) */
    const corSup = 1 - 0.3 * clamp(env.cortisol || 0, 0, 1);
    const naTarget = clamp(0.05 + env.infection / 100 * 0.85 + activity * 0.12, 0, 1) * corSup;
    env.nodeActivity = relaxTo(env.nodeActivity, naTarget, 5, h);

    /* white cell count tracks node output */
    const wbcTarget = 6.8 + 26 * env.nodeActivity * p.immuneResp;
    env.wbc = relaxTo(env.wbc, wbcTarget, 6, h);

    /* infection: influx vs immune clearance — set the slider to 0 to watch recovery */
    const influx = clamp(p.infection, 0, 1) * 100;
    const clearRate = 0.06 + 0.9 * env.nodeActivity * p.immuneResp * (env.wbc / 7);
    env.infection = clamp(env.infection + (influx - clearRate * env.infection) * h * 0.20, 0, 100);
  },

  /* ── live readouts ── */
  stats(s, env, p) {
    return [
      { k: 'flow',  label: 'Lymph flow', text: Fmt.lpd(env.lymphFlow), sub: 'normal 1–3 L/day',
        level: level(env.lymphFlow, 1, 3, 2) },
      { k: 'fil',   label: 'Capillary filtration', text: Fmt.mlmin(env.filtration), sub: 'normal 1.5–3 mL/min',
        level: level(env.filtration, 1.2, 3.5, 1.8) },
      { k: 'nodes', label: 'Node activity', text: Fmt.pct(env.nodeActivity * 100), sub: 'rest ≈ 5%',
        level: env.nodeActivity > 0.35 ? (env.nodeActivity > 0.6 ? 2 : 1) : 0 },
      { k: 'wbc',   label: 'White cell count', text: Fmt.kul(env.wbc), sub: 'normal 4–11 k/µL',
        level: level(env.wbc, 4, 11, 1.5) },
      { k: 'inf',   label: 'Infection load', text: Fmt.pct(env.infection), sub: '0% = clear',
        level: env.infection > 15 ? (env.infection > 45 ? 2 : 1) : 0 },
      { k: 'edema', label: 'Interstitial excess', text: Fmt.pct(env.interstitial * 100, 1), sub: '0% = balanced',
        level: env.interstitial > 0.12 ? (env.interstitial > 0.3 ? 2 : 1) : 0 },
    ];
  },
});
