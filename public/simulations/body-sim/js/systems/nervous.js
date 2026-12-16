'use strict';
/* systems/nervous.js — the nervous system.
   Senses, decides, commands. This file models the autonomic branch: the
   sympathetic ("accelerator") and vagal ("brake") tones that set the heart's
   operating point, plus the neural signal traffic seen along the cord and
   major nerves. When the endocrine system is off, the sympathetic drive also
   feeds the adrenal medulla signal (env.adrenaline) directly.
   Reads from env: map (baroreflex), activity, adrenaline, fatigue.
   Writes to env: symp, vagal (the cardiovascular system reads both),
   and adrenaline when endocrine is inactive. */

registerSystem({
  id: 'nervous',
  name: 'Nervous System',
  short: 'Nervous',
  icon: '🧠',
  color: '#f5d76e',
  available: true,
  blurb: 'The body\'s control loop — autonomic tones steer the heart and vessels in real time.',
  info: {
    description:
      'Two opposing nerves fight for your heart every second: the vagus brakes it, the sympathetic ' +
      'chain accelerates it. The brainstem reads pressure sensors in the great arteries (the baroreflex) ' +
      'and continuously rebalances the two — which is why standing up doesn\'t black you out and why ' +
      'fear makes the heart pound before anything even happens. Signal traffic along the cord and ' +
      'peripheral nerves scales with arousal: watch the yellow pulses speed up as sympathetic tone rises.',
    tags: ['brain', 'vagus', 'sympathetic', 'baroreflex', 'reflexes'],
    facts: {
      'Baroreflex': 'Works in under a second — your pulse pressure each beat is reported back.',
      'Vagus': 'The longest cranial nerve; its "brake" is why resting heart rate is ~70, not 100.',
      'Speed': 'Motor nerves fire up to 120 m/s — the fastest signalling in the body.',
      'Budget': 'The brain is 2% of body weight but takes 20% of the oxygen and glucose.',
    },
    funFacts: [
      'The vagus "brakes" so hard that athletes can drop their resting pulse below 40.',
      'Your gut talks back: most vagus traffic is gut-to-brain, not brain-to-gut.',
      'A missing heartbeat after a startle is the baroreflex rebalancing in real time.',
    ],
  },

  anatomy: {
    organs: [
      {
        id: 'brain', name: 'Brain', draw: 'blob', color: '#f5d76e',
        pts: blobPts(0.500, 0.042, 0.030, 0.028, 0, 16),
        desc: 'The command centre — reads the baroreflex and sets the autonomic balance.',
        details: 'The brainstem (medulla, pons) runs the show you never think about: breathing rhythm, heart rate, vessel tone. ' +
          'Its pressure sensors feed a reflex arc that rebalances the sympathetic and vagal tones many times a second. ' +
          'The cortex handles everything else — perception, planning, and the anxieties that can override the whole system.',
        facts: {
          'Neurons': '≈ 86 billion neurons wired through ~100 trillion synapses.',
          'Power draw': '20 watts — a dim bulb running on 20% of your oxygen and glucose.',
          'Autonomic HQ': 'The medulla\'s cardiac centre tunes heart rate beat by beat.',
          'Speed': 'Thought is chemical: 10–100 ms per loop, vastly slower than nerve conduction.',
        },
      },
    ],
    flows: [
      {
        id: 'cord', name: 'Spinal cord', kind: 'nerve', label: true, labelAt: 0.45, speedScale: 1, loop: false,
        desc: 'The main neural trunk inside the spine — every body-to-brain message passes through.',
        path: [[0.500, 0.105], [0.497, 0.180], [0.494, 0.280], [0.493, 0.380], [0.492, 0.460]],
      },
      {
        id: 'vagus', name: 'Vagus nerve', kind: 'nerve', label: true, labelAt: 0.5, speedScale: 1.1, loop: false,
        desc: 'The parasympathetic brake line, wandering from the brainstem to the heart and gut.',
        path: [[0.508, 0.100], [0.504, 0.150], [0.500, 0.200], [0.494, 0.235], [0.486, 0.252]],
      },
      {
        id: 'brachialN', name: 'Brachial plexus → arm', kind: 'nerve', speedScale: 0.9, loop: false,
        desc: 'The arm\'s nerve trunk, threading between muscle layers to the hand.',
        path: [[0.494, 0.190], [0.430, 0.210], [0.380, 0.240], [0.336, 0.290], [0.306, 0.360], [0.286, 0.430], [0.274, 0.488]],
      },
      {
        id: 'sciatic', name: 'Sciatic nerve', kind: 'nerve', label: true, labelAt: 0.5, speedScale: 0.9, loop: false,
        desc: 'The thickest nerve in the body — thumb-wide, running the whole leg.',
        path: [[0.492, 0.460], [0.468, 0.505], [0.448, 0.545], [0.447, 0.600], [0.454, 0.660], [0.461, 0.720], [0.467, 0.780], [0.472, 0.840], [0.476, 0.890], [0.479, 0.935]],
      },
    ],
  },

  params: [],

  init(state, env) {},

  /* ── physiology: autonomic balance + baroreflex ── */
  update(h, s, env, p, engine) {
    const act = clamp(p.activity, 0, 1);

    /* baroreflex error: how far MAP sits below its healthy setpoint */
    const baroErr = clamp((95 - env.map) / 45, 0, 1);

    /* sympathetic accelerator: effort, adrenaline, and any pressure fall */
    const sympTarget = clamp(0.15 + 0.55 * act + 0.45 * env.adrenaline + 1.3 * baroErr, 0, 1);
    env.symp = relaxTo(env.symp, sympTarget, 1.6, h);

    /* vagal brake: strong at rest, withdrawn under effort or pressure falls */
    const vagalTarget = clamp(0.45 - 0.4 * act - 0.3 * env.symp + 0.2 * clamp((env.map - 100) / 30, 0, 1), 0.05, 0.8);
    env.vagal = relaxTo(env.vagal, vagalTarget, 2, h);

    /* without the endocrine system, the sympathetic chain still drives the
       adrenal medulla directly */
    if (engine && !engine.isActive('endocrine')) {
      const adrTarget = clamp(env._adrT * 1 + 0.45 * Math.max(0, env.symp - 0.3), 0, 1);
      env.adrenaline = relaxTo(env.adrenaline, adrTarget, 2.5, h);
    }
  },

  stats(s, env, p) {
    const act = clamp(p.activity, 0, 1);
    const reaction = 250 - 55 * env.symp + 90 * clamp(env.fatigue || 0, 0, 1);
    return [
      { k: 'symp', label: 'Sympathetic tone', text: Fmt.pct(env.symp * 100), sub: 'rest ≈ 15%',
        level: env.symp > 0.65 ? 1 : 0 },
      { k: 'vagal', label: 'Vagal tone', text: Fmt.pct(env.vagal * 100), sub: 'rest ≈ 45%',
        level: 0 },
      { k: 'reac', label: 'Reaction time', text: Fmt.mmHg(reaction) + ' ms', sub: 'normal ≈ 250 ms',
        level: reaction > 320 ? 1 : 0 },
      { k: 'drive', label: 'Neural drive', text: Fmt.pct(clamp(0.2 + 0.8 * env.symp, 0, 1) * 100),
        sub: 'signal traffic on nerves', level: 0 },
    ];
  },
});
