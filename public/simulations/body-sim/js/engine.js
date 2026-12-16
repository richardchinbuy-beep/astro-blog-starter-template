'use strict';
/* engine.js — simulation state, physiology integration, particle flow
   and scene building. Knows nothing about DOM or drawing. */

/* ── body-level (engine-owned) parameters — always shown as sliders ── */
const BODY_PARAMS = [
  { key: 'activity',  label: 'Activity',       min: 0,    max: 1,  step: 0.01, value: 0.05, unit: '%',
    desc: 'Whole-body exertion: drives heart rate, cardiac output, filtration and heat.' },
  { key: 'volFrac',   label: 'Blood volume',   min: 0.6,  max: 1.1, step: 0.01, value: 1.0, unit: '%',
    desc: 'Circulating volume as a fraction of normal 5 L. Low = hemorrhage/dehydration.' },
  { key: 'infection', label: 'Infection load', min: 0,    max: 1,  step: 0.01, value: 0,   unit: '%',
    desc: 'Pathogen pressure. Set above 0 to start one; back to 0 to watch the immune system clear it.' },
];

/* ── scenario presets: macros that set body parameters + extras ── */
const SCENARIOS = {
  rest: {
    name: 'Rest', icon: '🛋️',
    desc: 'Quiet baseline: lying down, healthy, calm.',
    set: { activity: 0.05, volFrac: 1.0, infection: 0 }, extra: { adrenaline: 0, fever: 0, heat: 0, meal: 0 },
  },
  exercise: {
    name: 'Exercise', icon: '🏃',
    desc: 'Sustained hard effort: heart rate and output climb, breathing deepens, muscles heat up, lymph flow surges.',
    set: { activity: 0.78, volFrac: 1.0, infection: 0 }, extra: { adrenaline: 0.25, fever: 0, heat: 0.25, meal: 0 },
  },
  fof: {
    name: 'Fight-or-flight', icon: '⚡',
    desc: 'Adrenaline surge: heart races, vessels constrict, pressure spikes — exercise chemistry without the motion.',
    set: { activity: 0.35, volFrac: 1.0, infection: 0 }, extra: { adrenaline: 1, fever: 0, heat: 0, meal: 0 },
  },
  infection: {
    name: 'Infection', icon: '🦠',
    desc: 'Bacterial challenge: nodes swell, white cells multiply, fever builds. Drop the slider to 0 to recover.',
    set: { activity: 0.12, volFrac: 1.0, infection: 0.7 }, extra: { adrenaline: 0, fever: 1, heat: 0, meal: 0 },
  },
  hemorrhage: {
    name: 'Hemorrhage', icon: '🩸',
    desc: 'Volume loss: baroreflex races the heart, vessels clamp down, kidneys shut down urine output.',
    set: { activity: 0.08, volFrac: 0.72, infection: 0 }, extra: { adrenaline: 0.4, fever: 0, heat: 0, meal: 0 },
  },
  meal: {
    name: 'Meal', icon: '🍽️',
    desc: 'A meal lands in the stomach: chyme transits the gut, glucose and fat are absorbed, lacteals feed the lymph system.',
    set: { activity: 0.06, volFrac: 1.0, infection: 0 }, extra: { adrenaline: 0, fever: 0, heat: 0, meal: 1 },
  },
  heat: {
    name: 'Heat', icon: '🌞',
    desc: 'Hot environment: core temperature climbs until sweating and skin vasodilation catch up.',
    set: { activity: 0.1, volFrac: 0.96, infection: 0 }, extra: { adrenaline: 0, fever: 0, heat: 1.15, meal: 0 },
  },
};

class Engine {
  constructor() {
    this.t = 0;            /* sim seconds since start */
    this.phase = 0;        /* heart cycle 0..1 */
    this.beats = 0;        /* completed beats */
    this.scenario = 'rest';
    this.systems = [];     /* active system defs, catalog order */
    this.state = {};       /* per-system state objects */
    this.flowsRt = [];     /* flow runtimes: sampled pts, arc table, particles */
    this.organsRt = [];
    this._acc = 0;
    this.initEnv();
    this.initParams();
    this.refresh(new Set(['cardiovascular', 'lymphatic']));
  }

  /* ── shared body environment: the coupling medium between systems ── */
  initEnv() {
    this.env = {
      /* cardiovascular domain */
      hr: 72, sv: 0.070, co: 5.0, resistance: 19,
      map: 92, pp: 40, sysBP: 118, diaBP: 78,
      o2: 98, bloodVol: 5.0, coreTemp: 37.0,
      /* shared chemistry / drive signals (scenario targets live on _adrT etc.) */
      adrenaline: 0, fever: 0, _adrT: 0, _heatT: 0, _mealT: 0,
      /* lymphatic domain */
      infection: 0, wbc: 7.0, nodeActivity: 0.05,
      filtration: 20, lymphFlow: 2.4, interstitial: 0,
      /* respiratory domain */
      respRate: 14, ventilation: 6.5, co2: 40, breathPhase: 0,
      /* renal domain */
      gfr: 125, urineRate: 1.0, adh: 0.3, bladder: 0.15,
      /* digestive domain */
      gastric: 0, glucose: 5.5, insulin: 0.6, fat: 0, glucoseDraw: 0,
      /* nervous domain */
      symp: 0.15, vagal: 0.35,
      /* endocrine domain */
      cortisol: 0.2, t3: 1.0,
      /* muscular / thermal exchange */
      muscleAct: 0.05, fatigue: 0, shiver: 0, heatBoost: 0, coolBoost: 0,
      /* integumentary domain */
      sweatRate: 0, skinFlow: 0.2,
    };
  }

  initParams() {
    this.params = {};
    for (const p of BODY_PARAMS) this.params[p.key] = p.value;
    for (const def of window.BodyData.catalogOrder()) {
      if (def.available && def.params) {
        for (const p of def.params) this.params[p.key] = p.value;
      }
    }
  }

  /* parameter definitions (body + active systems), grouped for the UI */
  paramDefs() {
    const groups = [{ group: 'Body', icon: '🧍', defs: BODY_PARAMS.slice() }];
    for (const def of this.systems) {
      if (def.params && def.params.length) {
        groups.push({ group: def.short || def.name, icon: def.icon, sysId: def.id, defs: def.params.slice() });
      }
    }
    return groups;
  }

  /* rebuild active systems + flow runtimes. activeIds: Set of system ids. */
  refresh(activeIds) {
    this.systems = window.BodyData.catalogOrder()
      .filter(def => def.available && activeIds.has(def.id));

    /* keep existing state when a system stays active (don't reset the sim on toggle) */
    const keep = this.state;
    this.state = {};
    for (const def of this.systems) {
      this.state[def.id] = keep[def.id] || {};
      if (def.init) def.init(this.state[def.id], this.env);
    }

    /* flow runtimes: resample paths, arc tables, node slow-zones, particles */
    this.flowsRt = [];
    for (const def of this.systems) {
      const anatomy = def.anatomy || {};
      const nodeCenters = (anatomy.organs || [])
        .filter(o => o.draw === 'nodegroup')
        .flatMap(o => o.centers);
      for (const f of (anatomy.flows || [])) {
        const pts = catmullRom(f.path, false, 9);
        const cum = arcLengths(pts);
        const rt = {
          defId: def.id, f,
          pts, cum,
          len: pathTotalLen(cum),
          slow: f.kind === 'lymph' ? this.slowZones(pts, cum, nodeCenters) : [],
          particles: [],
          rand: mulberry32(hashStr(def.id + ':' + f.id)),
        };
        this.seedParticles(rt);
        this.flowsRt.push(rt);
      }
    }

    /* organ runtimes: sample blob outlines once */
    this.organsRt = [];
    for (const def of this.systems) {
      for (const o of ((def.anatomy || {}).organs || [])) {
        const rt = { defId: def.id, o };
        if (o.pts) {
          rt.pts = catmullRom(o.pts, true, 8);
          rt.center = o.pts.reduce((a, p) => [a[0] + p[0] / o.pts.length, a[1] + p[1] / o.pts.length], [0, 0]);
          rt.rad = Math.max(...o.pts.map(p => Math.hypot(p[0] - rt.center[0], p[1] - rt.center[1])));
        } else {
          rt.centers = o.centers || [];
          rt.rad = o.r || 0.008;
        }
        this.organsRt.push(rt);
      }
    }
  }

  /* normalized-s positions where a lymph vessel passes near a node cluster */
  slowZones(pts, cum, nodeCenters) {
    const zones = [];
    const total = pathTotalLen(cum);
    let last = -1;
    for (let i = 0; i < pts.length; i++) {
      for (const c of nodeCenters) {
        if (Math.hypot(pts[i][0] - c[0], pts[i][1] - c[1]) < 0.030) {
          const s = cum[i] / total;
          if (s - last > 0.04) { zones.push(s); last = s; }
        }
      }
    }
    return zones;
  }

  seedParticles(rt) {
    const n = clamp(Math.round(rt.len * 42), 4, 38);
    rt.particles = [];
    for (let i = 0; i < n; i++) rt.particles.push(this.spawnParticle(rt, i / n));
  }

  spawnParticle(rt, s) {
    const kind = rt.f.kind;
    const inf = this.env.infection;
    const pWbc = kind === 'lymph' ? clamp(inf / 100, 0, 1) * 0.28
               : kind === 'vein' ? clamp(inf / 100, 0, 1) * 0.10 : 0;
    return {
      s: s !== undefined ? s : 0,
      off: (rt.rand() - 0.5) * (kind === 'lymph' ? 2.4 : 3.2),
      size: 0.85 + rt.rand() * 0.5,
      tint: rt.rand(),
      wbc: rt.rand() < pWbc,
    };
  }

  setParam(key, v) { this.params[key] = v; }
  getParam(key) { return this.params[key]; }

  setScenario(id) {
    const sc = SCENARIOS[id];
    if (!sc) return;
    this.scenario = id;
    for (const k of Object.keys(sc.set)) this.params[k] = sc.set[k];
    this.env._adrT = sc.extra.adrenaline || 0;
    this.env.fever = sc.extra.fever || 0;
    this.env._heatT = sc.extra.heat || 0;
    this.env._mealT = sc.extra.meal || 0;
  }

  reset() {
    this.t = 0; this.phase = 0; this.beats = 0;
    this.initEnv();
    this.initParams();
    this.setScenario(this.scenario);
    for (const def of this.systems) {
      this.state[def.id] = {};
      if (def.init) def.init(this.state[def.id], this.env);
    }
    for (const rt of this.flowsRt) this.seedParticles(rt);
  }

  isActive(id) { return this.systems.some(d => d.id === id); }

  /* ── time integration ──
     dtReal: wall seconds since last frame; speed: sim speed multiplier.
     Physiology steps at a fixed 30 Hz for stability. */
  tick(dtReal, speed) {
    const dt = Math.min(dtReal, 0.1) * speed;
    this._acc += dt;
    const STEP = 1 / 30;
    let n = 0;
    while (this._acc >= STEP && n < 10) { this._step(STEP); this._acc -= STEP; n++; }
    if (n === 10) this._acc = 0;
    this.advanceParticles(dt);
  }

  _step(h) {
    this.t += h;
    const env = this.env;
    const prevPhase = this.phase;
    this.phase = (this.phase + (env.hr / 60) * h) % 1;
    if (this.phase < prevPhase) this.beats++;
    env.breathPhase = (env.breathPhase + (env.respRate / 60) * h) % 1;

    /* adrenaline relaxes toward scenario target — unless the endocrine
       system is active, in which case it owns this signal */
    if (!this.isActive('endocrine')) {
      env.adrenaline = relaxTo(env.adrenaline, env._adrT || 0, 2.5, h);
    }

    /* active systems update in catalog order — cardiovascular runs first,
       lymphatic then reads its pressures */
    for (const def of this.systems) {
      if (def.update) def.update(h, this.state[def.id], env, this.params, this);
    }

    /* fallbacks when a system is offline: env drifts to neutral, and its
       responsibilities are left unhandled */
    if (!this.isActive('cardiovascular')) {
      env.hr = relaxTo(env.hr, 70, 3, h);
      env.sysBP = relaxTo(env.sysBP, 118, 3, h);
      env.diaBP = relaxTo(env.diaBP, 78, 3, h);
      env.o2 = relaxTo(env.o2, 98, 3, h);
      env.coreTemp = relaxTo(env.coreTemp, 37, 30, h);
    }
    if (!this.isActive('lymphatic')) {
      /* no immune response — infection drifts to the slider target unchecked,
         and filtered fluid accumulates as edema with nowhere to go */
      env.infection = relaxTo(env.infection, clamp(this.params.infection, 0, 1) * 100, 25, h);
      env.nodeActivity = relaxTo(env.nodeActivity, 0.04, 6, h);
      env.wbc = relaxTo(env.wbc, 7, 8, h);
      env.interstitial = clamp(env.interstitial + h * 0.045, 0, 1);
      env.filtration = relaxTo(env.filtration, 20, 5, h);
      env.lymphFlow = relaxTo(env.lymphFlow, 0.2, 5, h);
    }
    if (!this.isActive('respiratory')) {
      env.respRate = relaxTo(env.respRate, 14, 4, h);
      env.ventilation = relaxTo(env.ventilation, 6.5, 4, h);
      env.co2 = relaxTo(env.co2, 40, 4, h);
    }
    if (!this.isActive('urinary')) {
      env.gfr = relaxTo(env.gfr, 125, 6, h);
      env.urineRate = relaxTo(env.urineRate, 1, 6, h);
      env.adh = relaxTo(env.adh, 0.3, 8, h);
    }
    if (!this.isActive('digestive')) {
      env.gastric = relaxTo(env.gastric, 0, 20, h);
      env.glucose = relaxTo(env.glucose, 5.5, 10, h);
      env.fat = relaxTo(env.fat, 0, 10, h);
    }
    if (!this.isActive('nervous')) {
      env.symp = relaxTo(env.symp, 0.15 + 0.5 * clamp(this.params.activity, 0, 1), 3, h);
      env.vagal = relaxTo(env.vagal, 0.35, 3, h);
    }
    if (!this.isActive('endocrine')) {
      env.cortisol = relaxTo(env.cortisol, 0.2, 20, h);
      env.t3 = relaxTo(env.t3, 1, 30, h);
    }
    if (!this.isActive('muscular')) {
      env.muscleAct = relaxTo(env.muscleAct, clamp(this.params.activity, 0, 1), 2, h);
      env.fatigue = relaxTo(env.fatigue, 0, 40, h);
      env.heatBoost = relaxTo(env.heatBoost, 0, 10, h);
    }
    if (!this.isActive('integumentary')) {
      env.sweatRate = relaxTo(env.sweatRate, 0, 8, h);
      env.coolBoost = relaxTo(env.coolBoost, 0, 10, h);
      env.skinFlow = relaxTo(env.skinFlow, 0.2, 8, h);
    }
  }

  /* ── particle transport (visual layer, runs at frame rate) ── */
  advanceParticles(dt) {
    const env = this.env;
    const pulse = pulseWave(this.phase);
    const coF = clamp(env.co / 5, 0.2, 3);
    const act = clamp(this.params.activity, 0, 1);
    for (const rt of this.flowsRt) {
      const kind = rt.f.kind;
      let v;
      if (kind === 'artery') v = 0.16 * coF * (0.75 + 0.55 * pulse);
      else if (kind === 'vein') v = 0.11 * coF * 0.7;
      else if (kind === 'lymph') v = 0.075 * (0.35 + 0.65 * clamp(env.lymphFlow / 2.5, 0.1, 2)) * (1 + 1.8 * act);
      else if (kind === 'air') v = 0.55 * Math.sin(TAU * env.breathPhase); /* sloshes in & out */
      else if (kind === 'nerve') v = 0.45 * (0.45 + 0.55 * clamp(env.symp, 0.1, 1));
      else if (kind === 'urine') v = 0.05 * clamp((env.urineRate || 1) / 1.2, 0.08, 3);
      else if (kind === 'chyme') v = 0.035 * (0.35 + clamp(env.gastric || 0, 0, 1) * 1.9) * (1 - 0.55 * act);
      else v = 0.1;
      v *= rt.f.speedScale || 1;
      const air = kind === 'air';
      for (const p of rt.particles) {
        let sv = v;
        /* slow and jostle inside node clusters */
        for (const z of rt.slow) {
          const d = Math.min(Math.abs(p.s - z), 1 - Math.abs(p.s - z));
          sv *= 1 - 0.75 * gauss(d, 0, 0.022);
        }
        p.s += sv * dt * (p.dir || 1);
        if (air) {
          /* breath bounces between airway ends */
          if (p.s > 0.96) { p.s = 0.96; p.dir = -1; }
          if (p.s < 0.04) { p.s = 0.04; p.dir = 1; }
        } else if (p.s >= 1) {
          /* reached the end of the vessel — respawn at the start
             (blood "continues" through capillary beds, lymph through ducts) */
          const next = this.spawnParticle(rt, 0);
          p.s = 0; p.off = next.off; p.size = next.size; p.tint = next.tint; p.wbc = next.wbc;
        }
      }
    }
  }

  /* ── scene building: everything the renderer draws, in screen space ── */
  scene(view, W, H) {
    const z = view.zoom, ox = view.ox, oy = view.oy;
    const X = p => ox + (p[0] - view.cx) * z;
    const Y = p => oy + (p[1] - view.cy) * z;

    const bodyPts = window.BodyData.ATLAS.bodyOutline.map(p => [X(p), Y(p)]);

    const flows = this.flowsRt.map(rt => {
      const spts = rt.pts.map(p => [X(p), Y(p)]);
      const particles = rt.particles.map(p => {
        /* body-space position + unit normal; uniform zoom keeps the normal
           direction valid in screen space */
        const q = sampleNormalAt(rt.pts, rt.cum, p.s);
        const px = ox + (q.x - view.cx) * z, py = oy + (q.y - view.cy) * z;
        return {
          x: px + q.nx * p.off * 2.2,
          y: py + q.ny * p.off * 2.2,
          wbc: p.wbc, size: p.size, tint: p.tint,
        };
      });
      return {
        id: rt.defId + ':' + rt.f.id, sysId: rt.defId, f: rt.f,
        pts: spts, particles, kind: rt.f.kind,
        label: rt.f.label ? spts[Math.floor(spts.length * 0.45)] : null,
      };
    });

    const organs = this.organsRt.map(rt => {
      const o = rt.o;
      const pulse = o.draw === 'pulse' ? pulseWave(this.phase)
        : o.draw === 'inhale' ? 0.5 + 0.5 * Math.sin(TAU * this.env.breathPhase)
        : 0;
      return {
        id: rt.defId + ':' + o.id, sysId: rt.defId, o,
        pts: rt.pts ? rt.pts.map(p => [X(p), Y(p)]) : null,
        centers: rt.centers ? rt.centers.map(p => [X(p), Y(p)]) : null,
        center: [X(rt.center || [0.5, 0.5]), Y(rt.center || [0.5, 0.5])] ,
        rad: rt.rad * z,
        pulse,
      };
    });

    /* labels: solid organs + flagged flows only — node chains stay unlabeled
       (they are dots; the atlas names them). Side flips away from the midline. */
    const labels = [];
    for (const o of organs) {
      if (o.o.draw === 'nodegroup' || o.o.draw === 'skin') continue;
      const anchor = [o.center[0] + o.rad * 0.7, o.center[1] - o.rad * 0.4];
      labels.push({
        id: o.id, sysId: o.sysId, text: o.o.name,
        x: anchor[0], y: anchor[1], r: Math.max(o.rad, 10),
        side: o.center[0] < view.ox ? 'left' : 'right',  /* extend away from midline */
      });
    }
    for (const f of flows) if (f.label) {
      const la = f.f.labelAt ?? 0.45;
      const p = f.pts[Math.floor(f.pts.length * la)] || f.label;
      labels.push({ id: f.id, sysId: f.sysId, text: f.f.name, x: p[0], y: p[1], r: 12,
        side: f.pts[0][0] < view.ox ? 'left' : 'right' });
    }

    return {
      bodyPts, flows, organs, labels,
      env: this.env, params: this.params,
      phase: this.phase, pulse: pulseWave(this.phase),
      edema: this.env.interstitial,
      edemaAnchors: [[0.415, 0.90], [0.585, 0.90], [0.285, 0.46], [0.715, 0.46]].map(p => [X(p), Y(p)]),
    };
  }

  /* nearest structure to (mx, my): organs first, then vessel polylines */
  hitTest(scene, mx, my) {
    let best = null, bestD = 1e9;
    for (const o of scene.organs) {
      const cs = o.o.draw === 'nodegroup' ? o.centers : [o.center];
      for (const c of cs) {
        const d = Math.hypot(mx - c[0], my - c[1]) - Math.max(o.rad * (o.o.draw === 'nodegroup' ? 0.55 : 0.9), 8);
        if (d < 6 && d < bestD) { bestD = d; best = { id: o.id, sysId: o.sysId, kind: 'organ', o }; }
      }
    }
    if (best) return best;
    for (const f of scene.flows) {
      for (let i = 0; i < f.pts.length; i += 4) {
        const d = Math.hypot(mx - f.pts[i][0], my - f.pts[i][1]);
        if (d < 9 && d < bestD) { bestD = d; best = { id: f.id, sysId: f.sysId, kind: 'flow', f, at: f.pts[i] }; }
      }
    }
    return best;
  }

  /* screen anchor for a structure id (selection ring / centering) */
  anchor(scene, id) {
    for (const o of scene.organs) if (o.id === id) return { x: o.center[0], y: o.center[1], r: Math.max(o.rad, 12) };
    for (const f of scene.flows) if (f.id === id) {
      const mid = f.pts[Math.floor(f.pts.length / 2)];
      return { x: mid[0], y: mid[1], r: 14 };
    }
    return null;
  }

  /* fit the body to the available viewport */
  fit(view, W, H, topH) {
    view.cx = 0.5; view.cy = 0.5;
    view.ox = W / 2;
    view.oy = topH + (H - topH) / 2;
    view.zoom = Math.min((W - 90) / 0.52, (H - topH - 60) / 1.02);
  }

  /* aggregated stat rows for the vitals panel: [{sysId, def, rows:[…]}] */
  statsAll() {
    const out = [];
    for (const def of this.systems) {
      if (def.stats) out.push({ sysId: def.id, def, rows: def.stats(this.state[def.id], this.env, this.params, this) });
    }
    return out;
  }
}
