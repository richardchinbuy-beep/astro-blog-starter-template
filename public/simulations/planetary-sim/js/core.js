'use strict';
/* ============================================================================
   core.js — constants, orbital mechanics and formatting helpers.
   Pure functions only; no DOM access.
   ========================================================================== */

const AU_KM         = 149597870.7;     // 1 astronomical unit in km
const G_SI          = 6.6743e-11;      // gravitational constant, m³/kg·s²
const EARTH_RADIUS_KM = 6371.0;
const EARTH_MASS_KG   = 5.97237e24;
const JUPITER_MASS_KG = 1.8982e27;
const SUN_RADIUS_KM   = 695700;
const SUN_MASS_KG     = 1.98892e30;
const J2000_MS        = Date.UTC(2000, 0, 1, 12, 0, 0);
const DEG             = Math.PI / 180;

function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
function lerp(a, b, t)  { return a + (b - a) * t; }

/* ── Orbital mechanics ──────────────────────────────────────────────────── */

/* Solve Kepler's equation  M = E − e·sinE  (radians) via Newton iteration. */
function solveKepler(M, e) {
  let E = e < 0.8 ? M : Math.PI;
  for (let i = 0; i < 14; i++) {
    const dE = (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
    E -= dE;
    if (Math.abs(dE) < 1e-10) break;
  }
  return E;
}

/* Full orbital state from eccentric anomaly. Elements (el):
     aU          semi-major axis, AU
     e           eccentricity
     incDeg      inclination
     nodeDeg     longitude of ascending node Ω
     periDeg     longitude of perihelion ϖ (Ω + ω)
     meanAnomDeg mean anomaly at epoch
   Returns ecliptic-frame position in AU (z = north), radius and true anomaly. */
function stateFromE(el, E) {
  const e = el.e;
  const cosE = Math.cos(E), sinE = Math.sin(E);
  const nu = Math.atan2(Math.sqrt(1 - e * e) * sinE, cosE - e);   // true anomaly
  const r  = el.aU * (1 - e * cosE);                              // radius, AU
  const w  = (el.periDeg - (el.nodeDeg || 0)) * DEG;              // arg. of periapsis ω
  const u  = nu + w;                                              // argument of latitude
  const inc  = (el.incDeg  || 0) * DEG;
  const node = (el.nodeDeg || 0) * DEG;
  const x1 = r * Math.cos(u);
  const y1 = r * Math.sin(u);
  const y2 = y1 * Math.cos(inc);
  const z2 = y1 * Math.sin(inc);
  return {
    x: x1 * Math.cos(node) - y2 * Math.sin(node),
    y: x1 * Math.sin(node) + y2 * Math.cos(node),
    z: z2,
    r,
    trueAnom: ((nu / DEG) + 360) % 360,
  };
}

/* Position at t days past epoch, propagating the mean anomaly. */
function orbitPosition(el, tDays) {
  const M0 = (el.meanAnomDeg || 0);
  let M = (M0 + 360 * (tDays / el.periodDays)) % 360;
  if (M < 0) M += 360;
  const E = solveKepler(M * DEG, el.e);
  return stateFromE(el, E);
}

/* ── Physics helpers ────────────────────────────────────────────────────── */

function surfaceGravityG(massKg, radiusKm) {
  const g = G_SI * massKg / Math.pow(radiusKm * 1000, 2);
  return g / 9.80665;                       // in Earth g
}
function escapeVelocityKms(massKg, radiusKm) {
  return Math.sqrt(2 * G_SI * massKg / (radiusKm * 1000)) / 1000;
}
function densityGcc(massKg, radiusKm) {
  const v = (4 / 3) * Math.PI * Math.pow(radiusKm * 1000, 3);
  return (massKg / v) / 1000;               // g/cm³
}
/* Instantaneous orbital speed (vis-viva). Parent mass in kg, distances in AU. */
function visVivaKms(parentMassKg, rAu, aAu) {
  if (!parentMassKg || rAu <= 0) return 0;
  const mu = G_SI * parentMassKg;
  const r = rAu * AU_KM * 1000, a = aAu * AU_KM * 1000;
  return Math.sqrt(Math.max(mu * (2 / r - 1 / a), 0)) / 1000;
}
function meanOrbitalSpeedKms(parentMassKg, aAu) {
  if (!parentMassKg || aAu <= 0) return 0;
  return Math.sqrt(G_SI * parentMassKg / (aAu * AU_KM * 1000)) / 1000;
}
/* Estimated equilibrium temperature (bond albedo 0.3). L in L☉, a in AU. */
function equilibriumTempC(luminositySolar, aAu) {
  const T = 278.6 * Math.pow(1 - 0.3, 0.25) * Math.pow(Math.max(luminositySolar, 1e-12) / (aAu * aAu), 0.25);
  return T - 273.15;
}
/* Conservative habitable-zone edges (Kopparapu approx). L in L☉ → AU. */
function habitableZone(luminositySolar) {
  return { inner: Math.sqrt(luminositySolar / 1.1), outer: Math.sqrt(luminositySolar / 0.53) };
}

/* ── Formatting ─────────────────────────────────────────────────────────── */

const SUPS = '⁰¹²³⁴⁵⁶⁷⁸⁹';
function supStr(n) {
  const s = Math.abs(n).toString().split('').map(c => SUPS[+c]).join('');
  return (n < 0 ? '⁻' : '') + s;
}

const Fmt = {
  num(n, d = 0) {
    if (!isFinite(n)) return '—';
    return n.toLocaleString('en-US', { maximumFractionDigits: d, minimumFractionDigits: 0 });
  },
  sci(n) {
    if (!isFinite(n) || n === 0) return '0';
    const e = Math.floor(Math.log10(Math.abs(n)));
    const m = n / Math.pow(10, e);
    return `${m.toFixed(2)}×10${supStr(e)}`;
  },
  /* Mass: kg with Earth/Jupiter comparison where meaningful. */
  mass(kg) {
    let s = `${Fmt.sci(kg)} kg`;
    const me = kg / EARTH_MASS_KG;
    if (me >= 0.005) s += ` (${Fmt.num(me, me >= 10 ? 1 : 2)} M⊕)`;
    if (kg >= 1e26)  s += ` · ${Fmt.num(kg / JUPITER_MASS_KG, 2)} M♃`;
    return s;
  },
  starMass(kg) {
    return `${Fmt.num(kg / SUN_MASS_KG, 3)} M☉ · ${Fmt.sci(kg)} kg`;
  },
  radius(km) {
    let s = `${Fmt.num(km, km >= 100 ? 0 : km >= 10 ? 1 : 2)} km`;
    if (km >= 300) s += ` (${Fmt.num(km / EARTH_RADIUS_KM, 2)} R⊕)`;
    return s;
  },
  starRadius(km) {
    return `${Fmt.num(km / SUN_RADIUS_KM, 4)} R☉ · ${Fmt.num(km, 0)} km`;
  },
  dist(au) {
    if (au >= 0.01) return `${Fmt.num(au, au >= 100 ? 1 : 3)} AU · ${Fmt.num(au * AU_KM, 0)} km`;
    return `${Fmt.num(au * AU_KM, 0)} km`;
  },
  period(days) {
    if (days == null) return '—';
    if (days < 2)     return `${Fmt.num(days * 24, 1)} hours`;
    if (days < 700)   return `${Fmt.num(days, 1)} days`;
    return `${Fmt.num(days / 365.25, 1)} years`;
  },
  hours(h) {
    if (Math.abs(h) < 48) return `${Fmt.num(Math.abs(h), 1)} h${h < 0 ? ' (retrograde)' : ''}`;
    return Fmt.period(Math.abs(h) / 24) + (h < 0 ? ' (retrograde)' : '');
  },
  temp(c) {
    if (c == null || !isFinite(c)) return '—';
    return `${Fmt.num(c, 0)} °C (${Fmt.num(c + 273.15, 0)} K)`;
  },
  speed(dPerSec) {
    const s = Math.abs(dPerSec);
    if (s < 1)   return `${Fmt.num(s * 24, 1)} hr/s`;
    if (s < 365) return `${Fmt.num(s, s < 10 ? 1 : 0)} days/s`;
    return `${Fmt.num(s / 365.25, 1)} yr/s`;
  },
  firstSentence(text) {
    const i = text.indexOf('.');
    return i > 0 ? text.slice(0, i + 1) : text;
  },
};
