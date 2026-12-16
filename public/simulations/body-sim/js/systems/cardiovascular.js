'use strict';
/* systems/cardiovascular.js — the circulatory system.
   Pumps and carries blood: delivers O₂ and nutrients, removes waste.
   Owns: heart rate, stroke volume, cardiac output, blood pressure, O₂ sat.
   Reads from the shared env: activity, blood-volume fraction, adrenaline.
   Writes to the shared env: hr, sv, co, resistance, map, pp, sysBP, diaBP,
   o2, coreTemp, bloodVol. */

registerSystem({
  id: 'cardiovascular',
  name: 'Cardiovascular System',
  short: 'Cardiovascular',
  icon: '🫀',
  color: '#ff5964',
  available: true,
  blurb: 'A pump-and-plumbing network that moves blood through ~100,000 km of vessels.',
  info: {
    description:
      'The heart drives two circuits in one: the pulmonary loop (right ventricle → lungs → left atrium), ' +
      'where blood picks up oxygen, and the systemic loop (left ventricle → body → right atrium), which ' +
      'delivers that oxygen to every organ. Arteries carry blood away at high pressure; veins return it at low pressure ' +
      'with the help of one-way valves and muscle pump action. Capillaries — one-cell-thick exchange vessels — are where ' +
      'the real work happens: oxygen and nutrients diffuse out, carbon dioxide and waste diffuse in.',
    tags: ['heart', 'arteries', 'veins', 'capillaries', 'blood'],
    facts: {
      'Blood vessels': 'If laid end to end, ~100,000 km — enough to wrap the Earth twice.',
      'Heart output': 'The heart pushes about 5 L/min at rest — roughly 200 million liters in a lifetime.',
      'Blood volume': 'An adult carries 4.5–5.5 L; about 45% of it is red cells.',
      'Pressure': 'Arterial pressure oscillates ~120/76 mmHg at rest, driven by ~70 beats a minute.',
      'Capillaries': '≈ 10 billion capillaries; no cell is more than a few cells away from one.',
    },
    funFacts: [
      'Your heart beats about 2.5 billion times over an average lifetime — without ever taking a service break.',
      'The "lub-dub" you hear is valve-sound: atrioventricular valves slamming shut, then the semilunar valves.',
      'Blood actually is a liquid tissue — 4% of your body weight, with a manufacturing plant (marrow) built into your bones.',
      'Coronary arteries are small but critical: they feed the heart muscle itself, and their blockage is what a heart attack is.',
    ],
  },

  anatomy: {
    organs: [
      {
        id: 'heart', name: 'Heart', draw: 'pulse', color: '#ff5964',
        pts: blobPts(0.474, 0.262, 0.031, 0.042, -22, 16),
        desc: 'A four-chambered muscular pump the size of a fist, sitting slightly left of midline behind the sternum.',
        details: 'Deoxygenated blood arrives in the right atrium, drops into the right ventricle and is dispatched to the lungs; ' +
          'oxygenated blood returns to the left atrium, drops into the left ventricle and is launched through the aorta. The left ' +
          'ventricle does most of the work — its wall is three times thicker than the right\'s. Four one-way valves keep every ' +
          'contraction moving blood forward, and a specialised patch of muscle (the SA node) sets the tempo without asking the brain.',
        facts: {
          'Chambers': 'Two atria (receiving) + two ventricles (pumping), synced by the SA node pacemaker.',
          'Output': '≈ 70 mL pumped per beat at rest — 5 L/min, and 4–5× that at full effort.',
          'Valves': 'Tricuspid, pulmonary, mitral, aortic — the source of the "lub-dub".',
          'Supply': 'The heart feeds itself first: coronary arteries branch off the aorta at the very start.',
        },
      },
    ],
    flows: [
      /* ── arteries (oxygen-rich, high pressure) ── */
      {
        id: 'aorta', name: 'Aorta', kind: 'artery', label: true, labelAt: 0.68, speedScale: 1.5, loop: false,
        desc: 'The body\'s main artery. Blood leaves the left ventricle, arches over the heart and descends along the spine.',
        path: [[0.478, 0.238], [0.484, 0.228], [0.496, 0.222], [0.512, 0.222], [0.524, 0.230], [0.526, 0.244], [0.516, 0.256], [0.504, 0.266], [0.498, 0.282], [0.496, 0.310], [0.494, 0.350], [0.493, 0.395], [0.492, 0.435], [0.489, 0.462], [0.485, 0.478]],
      },
      {
        id: 'carotidR', name: 'Right common carotid', kind: 'artery', label: true, speedScale: 1.0, loop: false,
        desc: 'Ascends the neck to supply the brain, face and scalp. You can feel its pulse beside the windpipe.',
        path: [[0.508, 0.230], [0.504, 0.196], [0.498, 0.168], [0.494, 0.142], [0.492, 0.120], [0.491, 0.098], [0.490, 0.080]],
      },
      {
        id: 'carotidL', name: 'Left common carotid', kind: 'artery', speedScale: 1.0, loop: false,
        desc: 'Left-side twin of the right carotid — branches straight off the aortic arch.',
        path: mirrorPts([[0.508, 0.230], [0.504, 0.196], [0.498, 0.168], [0.494, 0.142], [0.492, 0.120], [0.491, 0.098], [0.490, 0.080]]),
      },
      {
        id: 'brachialR', name: 'Right subclavian → brachial', kind: 'artery', speedScale: 0.8, loop: false,
        desc: 'Runs under the collarbone, down the shoulder and arm, becoming the brachial then radial/ulnar arteries at the wrist.',
        path: [[0.492, 0.234], [0.452, 0.224], [0.416, 0.220], [0.392, 0.226], [0.372, 0.240], [0.356, 0.266], [0.344, 0.296], [0.332, 0.330], [0.320, 0.364], [0.308, 0.398], [0.296, 0.430], [0.286, 0.458], [0.278, 0.482], [0.274, 0.500]],
      },
      {
        id: 'brachialL', name: 'Left subclavian → brachial', kind: 'artery', speedScale: 0.8, loop: false,
        desc: 'Left arm\'s arterial supply, branching off the aortic arch distal to the carotid.',
        path: mirrorPts([[0.492, 0.234], [0.452, 0.224], [0.416, 0.220], [0.392, 0.226], [0.372, 0.240], [0.356, 0.266], [0.344, 0.296], [0.332, 0.330], [0.320, 0.364], [0.308, 0.398], [0.296, 0.430], [0.286, 0.458], [0.278, 0.482], [0.274, 0.500]]),
      },
      {
        id: 'femoralR', name: 'Right iliac → femoral artery', kind: 'artery', label: true, speedScale: 0.9, loop: false,
        desc: 'The leg\'s main arterial line, passing under the inguinal ligament and behind the knee as the popliteal.',
        path: [[0.487, 0.478], [0.468, 0.492], [0.445, 0.516], [0.443, 0.570], [0.451, 0.632], [0.458, 0.694], [0.465, 0.754], [0.469, 0.812], [0.473, 0.868], [0.477, 0.916], [0.479, 0.944]],
      },
      {
        id: 'femoralL', name: 'Left iliac → femoral artery', kind: 'artery', speedScale: 0.9, loop: false,
        desc: 'Left leg\'s arterial supply, branching from the aorta\'s bifurcation.',
        path: mirrorPts([[0.487, 0.478], [0.468, 0.492], [0.445, 0.516], [0.443, 0.570], [0.451, 0.632], [0.458, 0.694], [0.465, 0.754], [0.469, 0.812], [0.473, 0.868], [0.477, 0.916], [0.479, 0.944]]),
      },

      /* ── veins (return lines, lower pressure, valved) ── */
      {
        id: 'svc', name: 'Superior vena cava', kind: 'vein', speedScale: 1.1, loop: false,
        desc: 'Collects all venous blood from head, neck and arms and empties into the right atrium.',
        path: [[0.524, 0.226], [0.522, 0.240], [0.518, 0.252], [0.512, 0.258]],
      },
      {
        id: 'ivc', name: 'Inferior vena cava', kind: 'vein', speedScale: 1.1, loop: false,
        desc: 'The body\'s largest vein — returns blood from the legs, pelvis and abdomen to the heart.',
        path: [[0.525, 0.478], [0.523, 0.430], [0.521, 0.380], [0.519, 0.330], [0.517, 0.290], [0.515, 0.262], [0.513, 0.248]],
      },
      {
        id: 'jugularR', name: 'Right internal jugular', kind: 'vein', speedScale: 0.9, loop: false,
        desc: 'Drains the brain and face, running beside the carotid to the brachiocephalic vein.',
        path: [[0.486, 0.080], [0.487, 0.105], [0.489, 0.130], [0.492, 0.155], [0.497, 0.180], [0.503, 0.202], [0.510, 0.218]],
      },
      {
        id: 'jugularL', name: 'Left internal jugular', kind: 'vein', speedScale: 0.9, loop: false,
        desc: 'Left-side drainage of the cranium; joins the subclavian vein to form the left brachiocephalic.',
        path: mirrorPts([[0.486, 0.080], [0.487, 0.105], [0.489, 0.130], [0.492, 0.155], [0.497, 0.180], [0.503, 0.202], [0.510, 0.218]]),
      },
      {
        id: 'armVeinR', name: 'Right arm veins', kind: 'vein', speedScale: 0.6, loop: false,
        desc: 'Superficial (cephalic/basilic) and deep veins pair with the arteries, carrying deoxygenated blood back to the subclavian.',
        path: [[0.280, 0.502], [0.288, 0.472], [0.300, 0.436], [0.314, 0.398], [0.328, 0.360], [0.340, 0.322], [0.352, 0.290], [0.366, 0.264], [0.386, 0.244], [0.414, 0.236], [0.448, 0.236], [0.478, 0.240], [0.505, 0.246]],
      },
      {
        id: 'armVeinL', name: 'Left arm veins', kind: 'vein', speedScale: 0.6, loop: false,
        desc: 'Left arm\'s venous return — the long brachiocephalic vein crosses the chest to reach the superior vena cava.',
        path: mirrorPts([[0.280, 0.502], [0.288, 0.472], [0.300, 0.436], [0.314, 0.398], [0.328, 0.360], [0.340, 0.322], [0.352, 0.290], [0.366, 0.264], [0.386, 0.244], [0.414, 0.236], [0.448, 0.236], [0.478, 0.240], [0.505, 0.246]]),
      },
      {
        id: 'legVeinR', name: 'Right saphenous → femoral vein', kind: 'vein', label: true, speedScale: 0.7, loop: false,
        desc: 'The great saphenous — the body\'s longest vein — climbs the inner leg; calf muscles squeeze it like a pump.',
        path: [[0.487, 0.944], [0.485, 0.916], [0.481, 0.868], [0.477, 0.812], [0.473, 0.754], [0.466, 0.694], [0.459, 0.632], [0.452, 0.570], [0.447, 0.516], [0.458, 0.495], [0.475, 0.484], [0.492, 0.479]],
      },
      {
        id: 'legVeinL', name: 'Left saphenous → femoral vein', kind: 'vein', speedScale: 0.7, loop: false,
        desc: 'Left leg\'s venous return into the femoral vein and onward to the inferior vena cava.',
        path: mirrorPts([[0.487, 0.944], [0.485, 0.916], [0.481, 0.868], [0.477, 0.812], [0.473, 0.754], [0.466, 0.694], [0.459, 0.632], [0.452, 0.570], [0.447, 0.516], [0.458, 0.495], [0.475, 0.484], [0.492, 0.479]]),
      },

      /* ── renal vessels (feed the kidneys of the urinary system) ── */
      {
        id: 'renalArtR', name: 'Right renal artery', kind: 'artery', speedScale: 0.7, loop: false,
        desc: 'Branches off the aorta straight into the kidney — 20% of cardiac output ends up here.',
        path: [[0.493, 0.408], [0.478, 0.408], [0.462, 0.412]],
      },
      {
        id: 'renalArtL', name: 'Left renal artery', kind: 'artery', speedScale: 0.7, loop: false,
        desc: 'Left kidney\'s arterial supply.',
        path: mirrorPts([[0.493, 0.408], [0.478, 0.408], [0.462, 0.412]]),
      },
      {
        id: 'renalVeinR', name: 'Right renal vein', kind: 'vein', speedScale: 0.7, loop: false,
        desc: 'Filtered blood leaves the right kidney for the inferior vena cava.',
        path: [[0.544, 0.430], [0.520, 0.428], [0.519, 0.428]],
      },
      {
        id: 'renalVeinL', name: 'Left renal vein', kind: 'vein', speedScale: 0.7, loop: false,
        desc: 'Left renal venous drainage into the inferior vena cava.',
        path: [[0.459, 0.430], [0.485, 0.430], [0.516, 0.428]],
      },
    ],
  },

  params: [
    { key: 'stiffness',      label: 'Vessel stiffness', min: 0.6, max: 1.6, step: 0.05, value: 1.0, unit: '×',
      desc: 'Arterial compliance. Stiffer vessels widen pulse pressure — a hallmark of ageing arteries.' },
    { key: 'heartStrength',  label: 'Heart strength',   min: 0.7, max: 1.3, step: 0.05, value: 1.0, unit: '×',
      desc: 'Contractility of the heart muscle — how hard each beat squeezes.' },
  ],

  init(state, env) { state.recovered = 0; },

  /* ── physiology: first-order hemodynamics ──
     HR → stroke volume → cardiac output → MAP = CO × resistance;
     pressure split from pulse pressure = SV / arterial compliance.
     Calibrated: rest ≈ 117/76 · exercise ≈ 145/72 · compensated
     hemorrhage ≈ 114/85 with narrowed pulse pressure.
     Ownership: O₂ belongs to the respiratory system when active; the
     temperature target folds in heat/cooling signals written by the
     muscular, endocrine and integumentary systems. */
  update(h, s, env, p, engine) {
    const activity = clamp(p.activity, 0, 1);
    const deficit = clamp(1 - p.volFrac, 0, 0.5);

    /* heart rate: effort + adrenaline + baroreflex compensation for volume
       loss, shifted by the autonomic tones (nervous system) around their
       resting operating point */
    const hrTarget = 62
      + 72 * activity
      + 40 * env.adrenaline
      + Math.min(deficit * 70, 40)
      + 22 * ((env.symp || 0.15) - 0.15)
      - 16 * ((env.vagal || 0.35) - 0.35);
    env.hr = relaxTo(env.hr, clamp(hrTarget, 40, 200), 2.2, h);

    /* stroke volume rises with activity (Frank-Starling), falls with volume loss */
    env.sv = 0.070 * (1 + 0.45 * activity) * p.heartStrength * clamp(p.volFrac, 0.65, 1.03);
    env.co = env.hr * env.sv; /* L/min */

    /* systemic vascular resistance (mmHg·min/L, rest ≈ 18):
       exercise dilates muscle beds hard; adrenaline's constriction is largely
       offset by beta-mediated muscle dilation; hemorrhage constricts mildly. */
    env.resistance = 19
      * (1 - 0.75 * activity)
      * (1 - 0.05 * env.adrenaline)
      * (1 + 0.08 * deficit);

    /* mean arterial pressure, pulse pressure.
       Compliance falls with heart rate (shorter diastolic filling) —
       exercise widens the pulse pressure: systolic up, diastolic flat. */
    env.map = env.co * env.resistance;
    const compliance = 1.75 * (1 - 0.35 * clamp((env.hr - 70) / 80, 0, 1));
    env.pp = clamp((env.sv * 1000) * p.stiffness / compliance, 12, 90);
    env.sysBP = Math.max(50, env.map + 0.62 * env.pp);
    env.diaBP = Math.max(35, env.map - 0.38 * env.pp);

    /* oxygen saturation: owned by the respiratory system while it is active */
    if (engine && !engine.isActive('respiratory')) {
      const o2Target = 98 - 16 * clamp(activity - 0.45, 0, 0.55) - 4 * deficit;
      env.o2 = relaxTo(env.o2, o2Target, 3, h);
    }

    /* core temperature: basal + work heat (muscular) + thyroid (endocrine)
       + scenario heat − evaporative cooling (integumentary) + fever drive */
    const tTarget = 36.9
      + 1.1 * activity
      + (env.heatBoost || 0) + 0.5 * ((env.t3 || 1) - 1)
      + 1.15 * (env._heatT || 0)
      - (env.coolBoost || 0)
      + (env.fever ? env.infection / 100 * 1.8 : 0);
    env.coreTemp = relaxTo(env.coreTemp, tTarget, env.fever ? 55 : 35, h);

    /* blood volume drifts toward the target; lymph return tops it up
       (lymphatic.js) and urine bleeds it down a touch (urinary.js) */
    env.bloodVol = relaxTo(env.bloodVol, 5 * p.volFrac, 60, h);
  },

  /* ── live readouts (level: 0 ok, 1 warn, 2 alarm).
     Normal ranges flex with activity — a heart rate of 130 is fine at exercise. ── */
  stats(s, env, p, eng) {
    const act = clamp(p.activity, 0, 1);
    const bp = env.sysBP, dia = env.diaBP;
    const rows = [
      { k: 'hr',  label: 'Heart rate', text: Fmt.bpm(env.hr), sub: 'normal 60–100 bpm',
        level: level(env.hr, 60, 100 + 90 * act, 1.4) },
      { k: 'bp',  label: 'Blood pressure', text: `${Math.round(bp)} / ${Math.round(dia)}`, sub: 'normal 90–120 / 60–80 mmHg',
        level: Math.max(level(bp, 90, 130 + 45 * act, 1.1), level(dia, 55, 85 + 12 * act, 1.2)) },
      { k: 'co',  label: 'Cardiac output', text: Fmt.lpm(env.co), sub: 'normal 4–8 L/min',
        level: level(env.co, 3.5, 8 + 10 * act, 1.4) },
      { k: 'pp',  label: 'Pulse pressure', text: Fmt.mmHg(env.pp), sub: 'normal 30–45 mmHg',
        level: level(env.pp, 28, 48 + 42 * act, 1.5) },
      { k: 'o2',  label: 'O₂ saturation', text: Fmt.pct(env.o2, 1), sub: 'normal 95–100%',
        level: level(env.o2, 92, 100, 0.99) },
      { k: 'vol', label: 'Blood volume', text: Fmt.liters(env.bloodVol), sub: 'normal 4.5–5.5 L',
        level: level(env.bloodVol, 4.5, 5.5, 0.99) },
      { k: 'temp', label: 'Core temperature', text: Fmt.temp(env.coreTemp), sub: 'normal 36.1–37.8 °C',
        level: level(env.coreTemp, 36.1, 37.8, 1.01) },
      { k: 'res', label: 'Vessel resistance', text: Fmt.num(env.resistance, 1) + ' PRU', sub: 'normal 15–22',
        level: level(env.resistance, 15 - 11 * act, 24, 1.4) },
      { k: 'beats', label: 'Beats since start', text: Fmt.beats(eng ? eng.beats : 0), sub: 'lifetime ≈ 2.5 billion',
        level: 0 },
    ];
    return rows;
  },
});
