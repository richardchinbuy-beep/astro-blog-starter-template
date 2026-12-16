'use strict';
/* ============================================================================
   data.js — star system definitions.

   Every system is a plain data object registered below. The engine, renderer
   and UI read *everything* from this data — to add a new star system, copy a
   definition, change the values and call registerSystem(). Full schema in
   README.md. No code changes required.

   Orbital elements are J2000 mean elements (a in AU, e, i, Ω, longitude of
   perihelion ϖ, mean longitude L). Moons use aKm + phaseDeg; their phases
   are illustrative. Positions are good to a fraction of a degree over decades.
   ========================================================================== */

window.SimData = { SYSTEMS: {} };
function registerSystem(def) { window.SimData.SYSTEMS[def.id] = def; }

/* ════════════════════════════ SOLAR SYSTEM ══════════════════════════════ */
registerSystem({
  id: 'sol',
  name: 'Solar System',
  epochJD: 2451545.0,          // J2000.0 — 1 Jan 2000, 12:00 UTC
  calendar: true,              // show a real calendar date
  settings: { defaultSpeed: 2, distanceExp: 0.55 },
  info: {
    blurb: 'The Sun and its family of planets, dwarf planets, moons and small bodies. Orbits are propagated from J2000 mean elements.',
    source: 'Orbital elements: NASA/JPL approximate ephemerides (J2000). Physical data: NASA planetary fact sheets.',
  },

  star: {
    id: 'sun', name: 'Sun', type: 'star',
    color: '#ffce6b', radiusKm: 695700, massKg: 1.98892e30,
    spectralType: 'G2V', tempK: 5772, luminositySolar: 1.0,
    rotationHours: 609.12, axialTiltDeg: 7.25,
    atmosphere: {
      summary: 'Hydrogen–helium plasma photosphere at 5,772 K, topped by a corona hotter than 1,000,000 K.',
      composition: [
        { name: 'Hydrogen', pct: 73.5 }, { name: 'Helium', pct: 24.9 },
        { name: 'Oxygen', pct: 0.8 }, { name: 'Other', pct: 0.8 },
      ],
    },
    tags: ['g-type main sequence', 'yellow dwarf'],
    description: "The Sun is a G-type main-sequence star holding 99.86% of the Solar System's mass. Its core fuses roughly 600 million tonnes of hydrogen into helium every second, and has done so for 4.6 billion years.",
    discovery: 'Formed about 4.6 billion years ago',
    namedFor: 'Latin “Sol”; Old English “Sunne”',
    funFacts: [
      'Sunlight takes 8 minutes 20 seconds to reach Earth.',
      'About 1.3 million Earths would fit inside the Sun.',
      'The Sun orbits the centre of the Milky Way once every ~230 million years.',
    ],
    facts: {
      'Surface gravity': '274 m/s² (28 g)',
      'Structure': 'Core → radiative zone → convective zone → photosphere → chromosphere → corona',
      'Future': 'Will swell into a red giant in ~5 billion years',
    },
  },

  bodies: [
    /* ── Mercury ── */
    { id: 'mercury', name: 'Mercury', type: 'planet', parent: 'sun', color: '#a99e97',
      radiusKm: 2439.7, massKg: 3.301e23, rotationHours: 1407.6, axialTiltDeg: 0.034, meanTempC: 167,
      atmosphere: { summary: 'Almost none — a wispy exosphere of atoms blasted from the surface.', composition: null },
      tags: ['rocky', 'terrestrial', 'airless'],
      description: 'The smallest planet and the nearest to the Sun, Mercury is a heavily cratered, airless world of temperature extremes, swinging from 427 °C at noon to −173 °C after dark.',
      discovery: 'Known since antiquity', namedFor: 'Roman messenger god (Mercurius)',
      funFacts: [
        'One Mercury solar day (sunrise to sunrise) lasts 176 Earth days — two Mercury years.',
        'It has the most eccentric orbit of the eight planets.',
        'Despite being closest to the Sun, it is not the hottest planet — Venus is.',
      ],
      facts: { 'Surface temp': '−173 to 427 °C', 'Moons': '0', 'Largest crater': 'Caloris Basin — 1,550 km across', 'Visited by': 'Mariner 10, MESSENGER; BepiColombo arrives 2026' },
      orbit: { aAu: 0.38710, e: 0.20563, incDeg: 7.005, nodeDeg: 48.331, periDeg: 77.456, meanLongDeg: 252.251, periodDays: 87.969 } },

    /* ── Venus ── */
    { id: 'venus', name: 'Venus', type: 'planet', parent: 'sun', color: '#e6c98f',
      radiusKm: 6051.8, massKg: 4.8675e24, rotationHours: -5832.5, axialTiltDeg: 177.4, meanTempC: 464,
      atmosphere: {
        summary: 'A crushing CO₂ atmosphere 92× Earth\'s surface pressure, with sulphuric-acid clouds — a runaway greenhouse world.',
        composition: [{ name: 'Carbon dioxide', pct: 96.5 }, { name: 'Nitrogen', pct: 3.5 }],
      },
      tags: ['rocky', 'terrestrial', 'greenhouse'],
      description: 'Nearly Earth\'s twin in size, Venus is instead a furnace wrapped in reflective sulphuric-acid clouds. Its surface is hot enough to melt lead, and it spins backwards, slower than it orbits.',
      discovery: 'Known since antiquity', namedFor: 'Roman goddess of love',
      funFacts: [
        'A Venusian day (243 Earth days) is longer than its year (225 days).',
        'It rotates retrograde — the Sun rises in the west.',
        'Surface pressure equals being 900 m underwater on Earth.',
      ],
      facts: { 'Surface temp': '≈464 °C — hottest planet', 'Moons': '0', 'Clouds': 'Sulphuric acid droplets', 'Visited by': '60+ missions, from Venera to Akatsuki' },
      orbit: { aAu: 0.72333, e: 0.00677, incDeg: 3.395, nodeDeg: 76.680, periDeg: 131.533, meanLongDeg: 181.980, periodDays: 224.701 } },

    /* ── Earth ── */
    { id: 'earth', name: 'Earth', type: 'planet', parent: 'sun', color: '#4d9de0',
      radiusKm: 6371.0, massKg: 5.97237e24, rotationHours: 23.934, axialTiltDeg: 23.44, meanTempC: 15,
      atmosphere: {
        summary: 'A nitrogen–oxygen atmosphere with a protective ozone layer — the only known world with breathable air.',
        composition: [{ name: 'Nitrogen', pct: 78.08 }, { name: 'Oxygen', pct: 20.95 }, { name: 'Argon', pct: 0.93 }, { name: 'CO₂ + trace', pct: 0.04 }],
      },
      tags: ['rocky', 'terrestrial', 'habitable', 'has life', 'oceans'],
      description: 'Earth is the only known world with liquid-water oceans, plate tectonics and life. Its large Moon stabilises the axial tilt that gives us seasons.',
      discovery: 'Home', namedFor: 'Old English “Eorþe”; not named for a god',
      funFacts: [
        'The only planet not named after a Greek or Roman deity.',
        '71% of the surface is ocean, but all that water is a film compared to the planet.',
        'Travels around the Sun at ~29.8 km/s — about 100× the speed of sound.',
      ],
      facts: { 'Moons': '1 — the Moon', 'Age': '≈4.54 billion years', 'Magnetic field': 'Generated by a churning iron core', 'Population': '≈8 billion humans' },
      orbit: { aAu: 1.00000, e: 0.01671, incDeg: 0.0, nodeDeg: 0.0, periDeg: 102.947, meanLongDeg: 100.464, periodDays: 365.256 } },

    { id: 'moon', name: 'Moon', type: 'moon', parent: 'earth', color: '#b8b8b8',
      radiusKm: 1737.4, massKg: 7.342e22, rotationHours: 655.7, axialTiltDeg: 6.68, meanTempC: -53,
      atmosphere: { summary: 'Essentially none — a trace exosphere of argon, helium and sodium.', composition: null },
      tags: ['rocky', 'airless', 'tidally locked'],
      description: 'Earth\'s Moon is unusually large for its planet, likely born from a giant impact 4.5 billion years ago. It is tidally locked, forever showing us the same face.',
      discovery: 'Prehistoric', namedFor: 'Latin “Luna”; many cultures\' deities',
      funFacts: [
        'It drifts 3.8 cm farther from Earth every year.',
        'Twelve humans have walked on it, all between 1969 and 1972.',
        'Moonquakes ring like a bell — the interior is drier and more rigid than Earth\'s.',
      ],
      facts: { 'Surface temp': '−173 to 127 °C', 'Orbit': 'Tidally locked — one face always toward Earth', 'Missions': 'Apollo, Luna, Chang\'e, Artemis programme' },
      orbit: { aKm: 384400, e: 0.0549, incDeg: 5.145, nodeDeg: 125.08, periDeg: 318.15, phaseDeg: 135, periodDays: 27.322 } },

    /* ── Mars ── */
    { id: 'mars', name: 'Mars', type: 'planet', parent: 'sun', color: '#d1683f',
      radiusKm: 3389.5, massKg: 6.4171e23, rotationHours: 24.62, axialTiltDeg: 25.19, meanTempC: -63,
      atmosphere: {
        summary: 'A thin CO₂ atmosphere — less than 1% of Earth\'s pressure, with seasonal dust storms that can shroud the planet.',
        composition: [{ name: 'Carbon dioxide', pct: 95.3 }, { name: 'Nitrogen', pct: 2.7 }, { name: 'Argon', pct: 1.6 }],
      },
      tags: ['rocky', 'terrestrial', 'explored', 'polar caps'],
      description: 'The rusty red planet is a cold desert world with the largest volcano and deepest canyon in the Solar System. Dry riverbeds and minerals show it was once warmer and wetter.',
      discovery: 'Known since antiquity', namedFor: 'Roman god of war',
      funFacts: [
        'Olympus Mons rises 22 km — nearly 3× the height of Everest.',
        'Valles Marineris would stretch from New York to Los Angeles.',
        'Its red colour is iron oxide — the planet is literally rusting.',
      ],
      facts: { 'Moons': '2 — Phobos and Deimos', 'Day length': '24 h 37 m — a “sol”', 'Polar caps': 'Water ice and frozen CO₂', 'Robots': 'Curiosity, Perseverance and more active today' },
      orbit: { aAu: 1.52368, e: 0.09340, incDeg: 1.850, nodeDeg: 49.558, periDeg: 336.041, meanLongDeg: 355.453, periodDays: 686.980 } },

    { id: 'phobos', name: 'Phobos', type: 'moon', parent: 'mars', color: '#8f8478',
      radiusKm: 11.3, massKg: 1.0659e16, rotationHours: 7.65, axialTiltDeg: 0, meanTempC: -40,
      atmosphere: { summary: 'None.', composition: null },
      tags: ['small body', 'captured?'],
      description: 'Mars\'s larger moon is a rubble-pile just 22 km across, spiralling slowly inward. In ~50 million years it will break apart or crash into Mars.',
      discovery: 'Asaph Hall, 1877', namedFor: 'Greek personification of fear',
      funFacts: [
        'Rises in the west and sets in the east, twice each Martian day.',
        'Orbits faster than Mars rotates — the only large moon that does.',
      ],
      facts: { 'Fate': 'Will impact Mars or form a ring in ~50 Myr', 'Stickney crater': '9 km — nearly half its diameter' },
      orbit: { aKm: 9376, e: 0.0151, incDeg: 1.08, periodDays: 0.31891, phaseDeg: 40 } },

    { id: 'deimos', name: 'Deimos', type: 'moon', parent: 'mars', color: '#97897c',
      radiusKm: 6.2, massKg: 1.4762e15, rotationHours: 30.35, axialTiltDeg: 0, meanTempC: -40,
      atmosphere: { summary: 'None.', composition: null },
      tags: ['small body'],
      description: 'The smaller, smoother outer moon of Mars — a 12 km chunk of rock that may itself be a captured asteroid.',
      discovery: 'Asaph Hall, 1877', namedFor: 'Greek personification of dread',
      funFacts: [ 'From Mars it would look like a bright star, not a moon.', 'Its escape velocity is a brisk 5.6 m/s — you could jump off it.' ],
      facts: { 'Orbit': 'Slowly drifting outward, unlike Phobos' },
      orbit: { aKm: 23463, e: 0.00033, incDeg: 1.79, periodDays: 1.26344, phaseDeg: 200 } },

    /* ── Jupiter ── */
    { id: 'jupiter', name: 'Jupiter', type: 'planet', parent: 'sun', color: '#d9a066',
      radiusKm: 69911, massKg: 1.8982e27, rotationHours: 9.925, axialTiltDeg: 3.13, meanTempC: -108,
      atmosphere: {
        summary: 'Banded hydrogen–helium clouds with ammonia crystal decks; storms can persist for centuries.',
        composition: [{ name: 'Hydrogen', pct: 89.8 }, { name: 'Helium', pct: 10.2 }],
      },
      tags: ['gas giant', 'has rings (faint)', 'stormy'],
      description: 'Jupiter is the Solar System\'s giant — more massive than all other planets combined. Its Great Red Spot is a storm wider than Earth that has raged for at least 190 years.',
      discovery: 'Known since antiquity; moons by Galileo, 1610', namedFor: 'Roman king of the gods',
      funFacts: [
        '95 confirmed moons — a miniature planetary system.',
        'Its magnetic field is 20,000× stronger than Earth\'s.',
        'It spins fastest of all planets: a day lasts under 10 hours.',
      ],
      facts: { 'Great Red Spot': 'A storm ~16,000 km wide', 'Moons': '95 confirmed; 4 Galilean moons', 'Rings': 'Faint dust rings, discovered 1979' },
      orbit: { aAu: 5.20260, e: 0.04849, incDeg: 1.303, nodeDeg: 100.464, periDeg: 14.331, meanLongDeg: 34.397, periodDays: 4332.59 } },

    { id: 'io', name: 'Io', type: 'moon', parent: 'jupiter', color: '#e8d05a',
      radiusKm: 1821.6, massKg: 8.9319e22, rotationHours: 42.46, axialTiltDeg: 0, meanTempC: -143,
      atmosphere: { summary: 'A trace sulphur-dioxide atmosphere, supplied by volcanic outgassing.', composition: [{ name: 'Sulphur dioxide', pct: 100 }] },
      tags: ['volcanic', 'tidally locked'],
      description: 'The most volcanically active world known — hundreds of volcanoes, some venting sulphur plumes 500 km high, kept molten by tidal squeezing from Jupiter.',
      discovery: 'Galileo Galilei, 1610', namedFor: 'Zeus\'s mythological lover',
      funFacts: [
        'Over 400 active volcanoes.',
        'Its surface is repaved so fast that it has almost no impact craters.',
      ],
      facts: { 'Volcanism driver': 'Tidal flexing — Io\'s surface flexes up to 100 m', 'Plumes': 'Up to 500 km tall' },
      orbit: { aKm: 421700, e: 0.0041, incDeg: 0.05, periodDays: 1.769, phaseDeg: 10 } },

    { id: 'europa', name: 'Europa', type: 'moon', parent: 'jupiter', color: '#d8cfc0',
      radiusKm: 1560.8, massKg: 4.7998e22, rotationHours: 85.22, axialTiltDeg: 0, meanTempC: -160,
      atmosphere: { summary: 'A tenuous oxygen exosphere.', composition: null },
      tags: ['ocean world', 'astrobiology target', 'tidally locked'],
      description: 'Beneath a shell of cracked ice lies a salty global ocean with perhaps twice the water of all Earth\'s seas — one of the most promising places to look for life.',
      discovery: 'Galileo Galilei, 1610', namedFor: 'Phoenician princess of Greek myth',
      funFacts: [
        'Its ice shell may be 15–25 km thick over a 60–150 km deep ocean.',
        'NASA\'s Europa Clipper arrives in 2030 to study it up close.',
      ],
      facts: { 'Surface': 'Smoothest solid surface in the Solar System', 'Radiation': 'Jupiter\'s belts make the surface lethal; the ocean may be safe' },
      orbit: { aKm: 671034, e: 0.009, incDeg: 0.47, periodDays: 3.551, phaseDeg: 95 } },

    { id: 'ganymede', name: 'Ganymede', type: 'moon', parent: 'jupiter', color: '#a89f8f',
      radiusKm: 2634.1, massKg: 1.4819e23, rotationHours: 171.71, axialTiltDeg: 0, meanTempC: -163,
      atmosphere: { summary: 'A trace oxygen exosphere.', composition: null },
      tags: ['largest moon', 'own magnetic field', 'subsurface ocean'],
      description: 'The largest moon in the Solar System — bigger than the planet Mercury — and the only moon with its own magnetic field, generated by a liquid-iron core.',
      discovery: 'Galileo Galilei, 1610', namedFor: ' Trojan youth cup-bearer to the gods',
      funFacts: [
        'Larger than Mercury — 5,268 km across.',
        'Likely hides a saltwater ocean beneath 150 km of ice.',
      ],
      facts: { 'ESA JUICE mission': 'Will orbit Ganymede in the 2030s — a first for a moon' },
      orbit: { aKm: 1070412, e: 0.0013, incDeg: 0.20, periodDays: 7.155, phaseDeg: 230 } },

    { id: 'callisto', name: 'Callisto', type: 'moon', parent: 'jupiter', color: '#8a7f6f',
      radiusKm: 2410.3, massKg: 1.0759e23, rotationHours: 400.54, axialTiltDeg: 0, meanTempC: -139,
      atmosphere: { summary: 'A very thin carbon-dioxide exosphere.', composition: null },
      tags: ['cratered', 'ancient surface'],
      description: 'The most heavily cratered body known — an ancient, unchanging surface nearly 4.6 billion years old, outside Jupiter\'s worst radiation belts.',
      discovery: 'Galileo Galilei, 1610', namedFor: 'A nymph of Artemis',
      funFacts: [
        'Its ~4.6 Gyr surface is a near-perfect fossil of the early Solar System.',
        'Often proposed as a future human base — lowest radiation of the Galilean moons.',
      ],
      facts: { 'Craters': 'More than any other known body' },
      orbit: { aKm: 1882709, e: 0.0074, incDeg: 0.19, periodDays: 16.689, phaseDeg: 310 } },

    /* ── Saturn ── */
    { id: 'saturn', name: 'Saturn', type: 'planet', parent: 'sun', color: '#e3c983',
      radiusKm: 58232, massKg: 5.6834e26, rotationHours: 10.66, axialTiltDeg: 26.73, meanTempC: -139,
      rings: { tiltDeg: 26.7, opacity: 1, color: '#cdb98f', bands: [
        { r0: 1.24, r1: 1.53, alpha: 0.35 }, { r0: 1.53, r1: 1.95, alpha: 0.9 },
        { r0: 2.03, r1: 2.27, alpha: 0.65 }, { r0: 2.32, r1: 2.36, alpha: 0.4 } ] },
      atmosphere: {
        summary: 'Hazy hydrogen–helium bands, milder than Jupiter\'s but with hexagonal polar jet streams.',
        composition: [{ name: 'Hydrogen', pct: 96.3 }, { name: 'Helium', pct: 3.25 }],
      },
      tags: ['gas giant', 'spectacular rings', 'hexagon storm'],
      description: 'Saturn is the jewel of the Solar System, girdled by rings of water ice spanning 280,000 km yet mostly just ~10 m thick. The planet itself is less dense than water.',
      discovery: 'Known since antiquity; rings by Christiaan Huygens, 1655', namedFor: 'Roman god of agriculture',
      funFacts: [
        'Average density 0.69 g/cm³ — it would float, if you found a big enough bathtub.',
        'A bizarre hexagonal jet stream circles its north pole, 30,000 km across.',
        '274 confirmed moons — the most of any planet.',
      ],
      facts: { 'Rings': '99%+ water ice; span 280,000 km but ~10 m thick in places', 'Moons': '274 confirmed (2025)', 'Probe': 'Cassini orbited 2004–2017' },
      orbit: { aAu: 9.55491, e: 0.05551, incDeg: 2.489, nodeDeg: 113.666, periDeg: 93.057, meanLongDeg: 49.954, periodDays: 10759.22 } },

    { id: 'enceladus', name: 'Enceladus', type: 'moon', parent: 'saturn', color: '#e8f0f2',
      radiusKm: 252.1, massKg: 1.0802e20, rotationHours: 32.89, axialTiltDeg: 0, meanTempC: -198,
      atmosphere: { summary: 'A plume-derived exosphere of water vapour.', composition: null },
      tags: ['ocean world', 'cryovolcanic', 'astrobiology target'],
      description: 'A small bright ice moon venting geysers of salty water from a global subsurface ocean. Cassini flew through the plumes and tasted organic molecules.',
      discovery: 'William Herschel, 1789', namedFor: 'A Giant of Greek myth',
      funFacts: [
        'Its geysers supply material to Saturn\'s E ring.',
        'The most reflective body in the Solar System — fresh snow-white ice.',
        'Plume chemistry includes organics, salts and molecular hydrogen: food for microbes.',
      ],
      facts: { 'South pole': '“Tiger stripe” fissures vent the ocean', 'Ocean depth': '≈10 km under ~20 km of ice' },
      orbit: { aKm: 237948, e: 0.0047, incDeg: 0.009, periodDays: 1.37022, phaseDeg: 60 } },

    { id: 'rhea', name: 'Rhea', type: 'moon', parent: 'saturn', color: '#c8c8c8',
      radiusKm: 763.8, massKg: 2.3065e21, rotationHours: 108.44, axialTiltDeg: 0, meanTempC: -174,
      atmosphere: { summary: 'An extremely thin exosphere of oxygen and CO₂.', composition: null },
      tags: ['icy', 'cratered'],
      description: 'Saturn\'s second-largest moon: a dirty snowball of water ice pocked with bright craters, with hints of a thin ring system once reported.',
      discovery: 'Giovanni Cassini, 1672', namedFor: 'A Titaness of Greek myth',
      funFacts: [ 'May once have had its own faint ring — a “moon with a ring”.', 'Three-quarters water ice, one-quarter rock.' ],
      facts: { 'Surface': 'Ancient and heavily cratered' },
      orbit: { aKm: 527108, e: 0.001, incDeg: 0.345, periodDays: 4.51821, phaseDeg: 150 } },

    { id: 'titan', name: 'Titan', type: 'moon', parent: 'saturn', color: '#d8a85e',
      radiusKm: 2574.7, massKg: 1.3452e23, rotationHours: 382.69, axialTiltDeg: 0, meanTempC: -179,
      atmosphere: {
        summary: 'The only moon with a dense atmosphere — 1.5× Earth\'s pressure, orange organic haze, and methane rain.',
        composition: [{ name: 'Nitrogen', pct: 94.2 }, { name: 'Methane', pct: 5.65 }],
      },
      tags: ['earthlike processes', 'lakes of methane', 'astrobiology target'],
      description: 'Titan is the only world beyond Earth with standing surface liquid — rivers, lakes and seas of methane and ethane under a thick orange nitrogen sky. NASA\'s Dragonfly rotorcraft will fly its skies in the 2030s.',
      discovery: 'Christiaan Huygens, 1655', namedFor: 'The Titans of Greek myth',
      funFacts: [
        'Larger than Mercury; only Ganymede rivals its size.',
        'Its low gravity and thick air mean a human could fly by flapping strapped-on wings.',
        'Methane plays the role water does on Earth — rain, rivers, fog and lakes.',
      ],
      facts: { 'Kraken Mare': 'A methane sea larger than the Caspian', 'Mission': 'Dragonfly launches 2028, arrives 2034' },
      orbit: { aKm: 1221870, e: 0.0288, incDeg: 0.33, periodDays: 15.94542, phaseDeg: 260 } },

    /* ── Uranus ── */
    { id: 'uranus', name: 'Uranus', type: 'planet', parent: 'sun', color: '#9fd8e8',
      radiusKm: 25362, massKg: 8.681e25, rotationHours: -17.24, axialTiltDeg: 97.77, meanTempC: -197,
      rings: { tiltDeg: 97.8, opacity: 0.55, color: '#aebdc6', bands: [
        { r0: 1.64, r1: 1.68, alpha: 0.5 }, { r0: 1.95, r1: 1.99, alpha: 0.5 }, { r0: 2.00, r1: 2.02, alpha: 0.35 } ] },
      atmosphere: {
        summary: 'A serene blue-green hydrogen–helium–methane ice giant; methane absorbs red light.',
        composition: [{ name: 'Hydrogen', pct: 82.5 }, { name: 'Helium', pct: 15.2 }, { name: 'Methane', pct: 2.3 }],
      },
      tags: ['ice giant', 'tilted on its side', 'has rings'],
      description: 'An ice giant knocked onto its side — Uranus rolls around the Sun with its poles taking turns pointing sunward, giving 21-year-long seasons. It was the first planet discovered with a telescope.',
      discovery: 'William Herschel, 13 March 1781', namedFor: 'Greek god of the sky (Ouranos)',
      funFacts: [
        'Tilted 98° — it essentially orbits lying down.',
        'Coldest planetary atmosphere recorded: −224 °C.',
        'Only one spacecraft has visited: Voyager 2 in 1986.',
      ],
      facts: { 'Moons': '28 known, named for Shakespeare and Pope characters', 'Rings': '13 dark, narrow rings', 'Seasons': 'Each lasts ~21 Earth years' },
      orbit: { aAu: 19.21845, e: 0.04630, incDeg: 0.773, nodeDeg: 74.006, periDeg: 173.006, meanLongDeg: 313.238, periodDays: 30688.5 } },

    { id: 'titania', name: 'Titania', type: 'moon', parent: 'uranus', color: '#b0a8a0',
      radiusKm: 788.4, massKg: 3.527e21, rotationHours: 208.95, axialTiltDeg: 0, meanTempC: -203,
      atmosphere: { summary: 'Trace CO₂ exosphere at most.', composition: null },
      tags: ['icy', 'canyons'],
      description: 'Uranus\'s largest moon, scarred by huge fault canyons that hint at an interior that expanded as ancient ice froze.',
      discovery: 'William Herschel, 1787', namedFor: 'Queen of the fairies (Shakespeare)',
      funFacts: [ 'Messina Chasma, its great canyon system, runs 1,500 km.', 'Its name comes from A Midsummer Night\'s Dream.' ],
      facts: { 'Voyager 2': 'Only spacecraft to see it, 1986' },
      orbit: { aKm: 435910, e: 0.0011, incDeg: 0.34, periodDays: 8.70623, phaseDeg: 80 } },

    { id: 'oberon', name: 'Oberon', type: 'moon', parent: 'uranus', color: '#a09898',
      radiusKm: 761.4, massKg: 3.076e21, rotationHours: 323.11, axialTiltDeg: 0, meanTempC: -203,
      atmosphere: { summary: 'None detected.', composition: null },
      tags: ['icy', 'cratered'],
      description: 'The outermost major moon of Uranus — ancient, red-tinted ice with dark crater floors, named for the fairy king.',
      discovery: 'William Herschel, 1787', namedFor: 'King of the fairies (Shakespeare)',
      funFacts: [ 'A mountain ~6 km tall was spotted on its limb by Voyager 2.', 'Crater floors are coated with a mysterious dark material.' ],
      facts: { 'Discovery': 'Herschel found Titania and Oberon six years after Uranus itself' },
      orbit: { aKm: 583520, e: 0.0014, incDeg: 0.058, periodDays: 13.46324, phaseDeg: 190 } },

    /* ── Neptune ── */
    { id: 'neptune', name: 'Neptune', type: 'planet', parent: 'sun', color: '#5a7bd8',
      radiusKm: 24622, massKg: 1.02413e26, rotationHours: 16.11, axialTiltDeg: 28.32, meanTempC: -201,
      atmosphere: {
        summary: 'Deep-blue methane-tinged atmosphere hosting the fastest winds measured on any planet — up to 2,100 km/h.',
        composition: [{ name: 'Hydrogen', pct: 80 }, { name: 'Helium', pct: 19 }, { name: 'Methane', pct: 1.5 }],
      },
      tags: ['ice giant', 'stormy', 'found by mathematics'],
      description: 'The most distant true planet, a deep-blue ice giant with supersonic winds. Neptune was found with mathematics before telescopes: its position was computed from irregularities in Uranus\'s orbit.',
      discovery: 'Urbain Le Verrier & Johann Galle, 23 September 1846', namedFor: 'Roman god of the sea',
      funFacts: [
        'Discovered “at the tip of a pen” — predicted before it was seen.',
        'Winds reach 2,100 km/h, the fastest in the Solar System.',
        'It has completed just one orbit (165 years) since its discovery, in 2011.',
      ],
      facts: { 'Moons': '16 known; Triton is the giant', 'Great Dark Spot': 'A storm that appeared and vanished', 'Distance': '30 AU — sunlight takes 4.1 hours to arrive' },
      orbit: { aAu: 30.11039, e: 0.00899, incDeg: 1.770, nodeDeg: 131.784, periDeg: 48.124, meanLongDeg: 304.880, periodDays: 60182 } },

    { id: 'triton', name: 'Triton', type: 'moon', parent: 'neptune', color: '#d0c8d8',
      radiusKm: 1353.4, massKg: 2.139e22, rotationHours: 141.05, axialTiltDeg: 0, meanTempC: -229,
      atmosphere: { summary: 'A thin nitrogen atmosphere with seasonal haze.', composition: [{ name: 'Nitrogen', pct: 99 }, { name: 'Methane', pct: 1 }] },
      tags: ['captured world', 'retrograde orbit', 'cryovolcanic'],
      description: 'Neptune\'s great moon orbits backwards — the only large moon that does — betraying its origin as a captured Kuiper Belt world. Voyager 2 saw nitrogen geysers erupting from its pink-ish cap.',
      discovery: 'William Lassell, 10 October 1846', namedFor: 'Greek sea god, son of Poseidon',
      funFacts: [
        'Its retrograde orbit means it is slowly spiralling inward — doomed to become a ring.',
        'Surface temp −235 °C: one of the coldest known places.',
        'Likely a sibling of Pluto, captured from the Kuiper Belt.',
      ],
      facts: { 'Geysers': 'Nitrogen gas, 8 km high', 'Only visit': 'Voyager 2, August 1989' },
      orbit: { aKm: 354759, e: 0.000016, incDeg: 157, periodDays: 5.876854, phaseDeg: 330 } },

    /* ── Pluto ── */
    { id: 'pluto', name: 'Pluto', type: 'dwarf-planet', parent: 'sun', color: '#c4a484',
      radiusKm: 1188.3, massKg: 1.303e22, rotationHours: -153.3, axialTiltDeg: 122.5, meanTempC: -229,
      atmosphere: {
        summary: 'A thin nitrogen atmosphere that freezes onto the surface as Pluto moves toward aphelion.',
        composition: [{ name: 'Nitrogen', pct: 90 }, { name: 'Methane', pct: 9 }, { name: 'Carbon monoxide', pct: 1 }],
      },
      tags: ['dwarf planet', 'kuiper belt', 'heart glacier'],
      description: 'The king of the Kuiper Belt: a dwarf planet with ice mountains, glaciers of nitrogen ice shaped like a heart, and a big moon of its own. New Horizons revealed it in 2015.',
      discovery: 'Clyde Tombaugh, 18 February 1930', namedFor: 'Roman god of the underworld (suggested by Venetia Burney, aged 11)',
      funFacts: [
        'Smaller than seven moons in the Solar System — including our Moon.',
        'Its orbit is so eccentric it sometimes comes closer to the Sun than Neptune.',
        'Sputnik Planitia, its “heart”, is a churning glacier of nitrogen ice.',
      ],
      facts: { 'Status': 'Planet 1930–2006; now a dwarf planet', 'Moons': '5 — Charon, Nix, Hydra, Kerberos, Styx', 'Flyby': 'New Horizons, 14 July 2015' },
      orbit: { aAu: 39.482, e: 0.2488, incDeg: 17.16, nodeDeg: 110.299, periDeg: 224.075, meanLongDeg: 238.929, periodDays: 90560 } },

    { id: 'charon', name: 'Charon', type: 'moon', parent: 'pluto', color: '#a89890',
      radiusKm: 606, massKg: 1.586e21, rotationHours: 153.3, axialTiltDeg: 0, meanTempC: -220,
      atmosphere: { summary: 'None — too small to hold one.', composition: null },
      tags: ['binary partner', 'red pole'],
      description: 'Half the size of Pluto itself, Charon and Pluto orbit a point in open space between them — effectively a double dwarf planet, locked face to face forever.',
      discovery: 'James Christy, 22 June 1978', namedFor: 'Ferryman of the dead (Greek myth)',
      funFacts: [
        'Its reddish north pole, “Mordor Macula”, is painted by gases escaping Pluto.',
        'Pluto and Charon are mutually tidally locked — both show each other one face.',
      ],
      facts: { 'Size': 'Half Pluto\'s diameter — largest moon relative to its planet' },
      orbit: { aKm: 19591, e: 0.0002, incDeg: 0.08, periodDays: 6.38723, phaseDeg: 45 } },

    /* ── Ceres ── */
    { id: 'ceres', name: 'Ceres', type: 'dwarf-planet', parent: 'sun', color: '#9c8f7f',
      radiusKm: 469.7, massKg: 9.3839e20, rotationHours: 9.07, axialTiltDeg: 4, meanTempC: -105,
      atmosphere: { summary: 'Trace water vapour, detected by the Herschel telescope.', composition: null },
      tags: ['dwarf planet', 'asteroid belt', 'briny cryovolcanism'],
      description: 'The largest object in the asteroid belt and the first asteroid ever discovered. Ceres holds more fresh water than Earth\'s fresh water supply — most of it frozen in a buried salty ocean.',
      discovery: 'Giuseppe Piazzi, 1 January 1801', namedFor: 'Roman goddess of the harvest',
      funFacts: [
        'Contains ~25% of the entire asteroid belt\'s mass.',
        'The bright spots of Occator crater are salt left by briny water eruptions.',
        'Was called a planet for 50 years after its discovery.',
      ],
      facts: { 'Orbiter': 'Dawn orbited 2015–2018', 'Water': 'Buried brine ocean beneath the crust' },
      orbit: { aAu: 2.7675, e: 0.0757, incDeg: 10.593, nodeDeg: 80.393, periDeg: 153.99, meanLongDeg: 249.98, periodDays: 1681.6 } },

    /* ── Halley ── */
    { id: 'halley', name: "Halley's Comet", type: 'comet', parent: 'sun', color: '#9fd8e8',
      radiusKm: 5.5, massKg: 2.2e14, rotationHours: 52.8, axialTiltDeg: 0, meanTempC: -70,
      atmosphere: { summary: 'A transient coma of sublimating ices and dust when near the Sun.', composition: null },
      tags: ['comet', 'periodic', 'retrograde orbit'],
      description: 'The most famous comet: a 15×8 km dirty snowball on a 76-year retrograde loop from the warmth of the inner system to beyond Neptune. Each pass near the Sun grows it a glowing coma and twin tails.',
      discovery: 'Periodicity computed by Edmond Halley, 1705; observed since 240 BC', namedFor: 'Edmond Halley, who predicted its return',
      funFacts: [
        'Recorded by astronomers as early as 240 BC.',
        'It swings around the Sun backwards — a rare retrograde orbit.',
        'Next perihelion: 28 July 2061. Mark your calendar.',
      ],
      facts: { 'Nucleus': '15 × 8 km (imaged by Giotto, 1986)', 'Last seen': '1986', 'Meteor showers': 'Source of the Orionids and Eta Aquariids' },
      orbit: { aAu: 17.834, e: 0.96714, incDeg: 162.26, nodeDeg: 58.42, periDeg: 169.75, phaseDeg: 66.4, periodDays: 27510 } },
  ],

  belts: [
    { name: 'Main Asteroid Belt', innerAu: 2.1, outerAu: 3.3, count: 520, color: '#9c8f7f', thickness: 0.06, alpha: 0.55 },
    { name: 'Kuiper Belt', innerAu: 30, outerAu: 50, count: 640, color: '#7f92a8', thickness: 0.045, alpha: 0.33 },
  ],
});

/* ═════════════════════════════ TRAPPIST-1 ═══════════════════════════════ */
registerSystem({
  id: 'trappist-1',
  name: 'TRAPPIST-1',
  epochJD: 2451545.0,
  calendar: false,             // no real calendar — show elapsed simulation time
  settings: { defaultSpeed: 0.08, distanceExp: 0.55 },
  info: {
    blurb: 'Seven Earth-sized worlds in tight orbits around an ultracool red dwarf, 40.7 light-years away. The whole system would fit inside Mercury\'s orbit.',
    source: 'Planet parameters: Gillon et al. 2017, Agol et al. 2021. Mean anomalies are not precisely known — starting phases here are illustrative.',
  },

  star: {
    id: 'trappist1', name: 'TRAPPIST-1', type: 'star',
    color: '#ff7a52', radiusKm: 82930, massKg: 1.786e29,
    spectralType: 'M8V', tempK: 2566, luminositySolar: 0.000553,
    rotationHours: 79.2, axialTiltDeg: 0,
    atmosphere: {
      summary: 'A cool, dim, convective red photosphere at 2,566 K — glowing ember-orange.',
      composition: [{ name: 'Hydrogen', pct: 74 }, { name: 'Helium', pct: 24 }, { name: 'Metals', pct: 2 }],
    },
    tags: ['m-type main sequence', 'ultracool dwarf', 'red dwarf'],
    description: 'TRAPPIST-1 is an ultracool red dwarf with ~9% of the Sun\'s mass and a temperate glow. Its seven Earth-sized planets make it the most famous planetary system beyond our own.',
    discovery: 'Catalogued by 2MASS (1999); planets found 2016–2017',
    namedFor: 'The TRAPPIST telescope in Chile that found its first planets',
    funFacts: [
      'All seven planets would fit comfortably inside Mercury\'s orbit.',
      'So dim that its habitable zone lies closer in than Mercury is to the Sun.',
      'Likely flares violently — a challenge for its planets\' atmospheres.',
    ],
    facts: {
      'Distance': '40.7 light-years (constellation Aquarius)',
      'Age': '≈7.6 billion years',
      'Mass': '0.0898 M☉ — just above the hydrogen-burning limit',
      'Planets': '7 transiting Earth-sized worlds',
    },
  },

  bodies: [
    { id: 't1b', name: 'TRAPPIST-1b', type: 'planet', parent: 'trappist1', color: '#cf6b4f',
      radiusKm: 7110, massKg: 8.207e24, rotationHours: 36.26, axialTiltDeg: 0, meanTempC: 127,
      atmosphere: { summary: 'JWST finds little to no thick atmosphere — likely a bare, dayside-roasted rock.', composition: null },
      tags: ['rocky', 'tidally locked', 'innermost'],
      description: 'The innermost world, blasted by ~4× the sunlight Earth gets. JWST thermal measurements suggest a bare rock with no significant atmosphere.',
      discovery: 'Michaël Gillon et al., 2016 (TRAPPIST)', namedFor: 'System designation — planet “b”',
      funFacts: [ 'Receives about 4× Earth\'s insolation.', 'Its dayside was directly imaged in thermal light by JWST — a first for rocky exoplanets.' ],
      facts: { 'Orbit': '1.51 days — a year lasts 36 hours', 'Tidal lock': 'One face eternal day' },
      orbit: { aAu: 0.01154, e: 0.0810, incDeg: 1.6, nodeDeg: 0, periDeg: 20, phaseDeg: 0, periodDays: 1.51087 } },

    { id: 't1c', name: 'TRAPPIST-1c', type: 'planet', parent: 'trappist1', color: '#dda45e',
      radiusKm: 6993, massKg: 7.813e24, rotationHours: 58.12, axialTiltDeg: 0, meanTempC: 74,
      atmosphere: { summary: 'JWST suggests a bare rock or at most a thin CO₂ veil.', composition: null },
      tags: ['rocky', 'venus-like insolation'],
      description: 'A rocky world receiving about the sunlight Venus does. JWST thermal eclipse data point to little atmosphere — more Mars than Venus.',
      discovery: 'Gillon et al., 2016 (TRAPPIST/Spitzer)', namedFor: 'System designation — planet “c”',
      funFacts: [ 'Second from the star; its year is 2.4 days.', 'One of the first rocky exoplanets whose dayside temperature JWST measured.' ],
      facts: { 'Insolation': '≈1.7× Earth\'s' },
      orbit: { aAu: 0.01580, e: 0.0830, incDeg: 1.4, nodeDeg: 0, periDeg: 80, phaseDeg: 120, periodDays: 2.42182 } },

    { id: 't1d', name: 'TRAPPIST-1d', type: 'planet', parent: 'trappist1', color: '#9fbf7a',
      radiusKm: 5020, massKg: 2.317e24, rotationHours: 97.19, axialTiltDeg: 0, meanTempC: 7,
      atmosphere: { summary: 'Uncertain — modelling hints at a thin atmosphere or perhaps a steam/haze layer.', composition: null },
      tags: ['rocky', 'inner edge of habitable zone'],
      description: 'The smallest of the seven, sitting at the inner edge of the habitable zone. Depending on its atmosphere, TRAPPIST-1d could be a desert world, a steam planet, or an airless rock.',
      discovery: 'Gillon et al., 2016/2017', namedFor: 'System designation — planet “d”',
      funFacts: [ 'Receives near-Earth levels of starlight — 1.14×.', 'Its low mass (0.39 M⊕) makes holding an atmosphere a struggle against stellar flares.' ],
      facts: { 'Radius': '0.79 R⊕ — smallest in the system' },
      orbit: { aAu: 0.02227, e: 0.0700, incDeg: 1.3, nodeDeg: 0, periDeg: 150, phaseDeg: 40, periodDays: 4.04961 } },

    { id: 't1e', name: 'TRAPPIST-1e', type: 'planet', parent: 'trappist1', color: '#58a8c8',
      radiusKm: 5861, massKg: 4.133e24, rotationHours: 146.38, axialTiltDeg: 0, meanTempC: -22,
      atmosphere: { summary: 'Unknown — a prime JWST target for atmosphere searches; possibly a nitrogen-rich envelope over an ocean.', composition: null },
      tags: ['habitable zone', 'ocean world candidate', 'best earth analogue'],
      description: 'The best Earth analogue in the system: right size, right density, and squarely in the habitable zone. JWST observations are now probing whether it holds onto an atmosphere.',
      discovery: 'Gillon et al., 2017 (Spitzer)', namedFor: 'System designation — planet “e”',
      funFacts: [ 'Often called the system\'s most habitable candidate.', 'Receives 0.66× Earth\'s light — a world of eternal afternoon.' ],
      facts: { 'Density': 'Suggests an iron core and rocky mantle like Earth\'s', 'Year': '6.1 days' },
      orbit: { aAu: 0.02925, e: 0.0851, incDeg: 1.2, nodeDeg: 0, periDeg: 220, phaseDeg: 200, periodDays: 6.09904 } },

    { id: 't1f', name: 'TRAPPIST-1f', type: 'planet', parent: 'trappist1', color: '#4f9fd8',
      radiusKm: 6658, massKg: 6.205e24, rotationHours: 220.95, axialTiltDeg: 0, meanTempC: -55,
      atmosphere: { summary: 'Unknown; if it has one, surface conditions could allow liquid water.', composition: null },
      tags: ['habitable zone', 'water world candidate'],
      description: 'A nearly Earth-sized world in the habitable zone with a low enough density to hint at a volatile-rich makeup — perhaps a global ocean under ice or haze.',
      discovery: 'Gillon et al., 2017 (Spitzer)', namedFor: 'System designation — planet “f”',
      funFacts: [ 'Density suggests ~5% water by mass — tens of times Earth\'s water fraction.', 'Its year lasts just 9.2 days.' ],
      facts: { 'Insolation': '0.38× Earth\'s' },
      orbit: { aAu: 0.03849, e: 0.1120, incDeg: 1.9, nodeDeg: 0, periDeg: 300, phaseDeg: 300, periodDays: 9.20621 } },

    { id: 't1g', name: 'TRAPPIST-1g', type: 'planet', parent: 'trappist1', color: '#7fc98f',
      radiusKm: 7193, massKg: 7.890e24, rotationHours: 296.45, axialTiltDeg: 0, meanTempC: -74,
      atmosphere: { summary: 'Unknown; likely a cold world, with or without a thin atmosphere.', composition: null },
      tags: ['habitable zone (outer)', 'water world candidate'],
      description: 'The largest of the seven, orbiting at the outer edge of the habitable zone — a chilly world that could be an icy or ocean-covered snowball.',
      discovery: 'Gillon et al., 2017 (Spitzer)', namedFor: 'System designation — planet “g”',
      funFacts: [ 'Largest planet of the system at 1.13 R⊕.', 'Starlight there is 0.26× Earth\'s — closer to Mars than Earth.' ],
      facts: { 'Year': '12.4 days' },
      orbit: { aAu: 0.04683, e: 0.0620, incDeg: 1.7, nodeDeg: 0, periDeg: 30, phaseDeg: 80, periodDays: 12.35194 } },

    { id: 't1h', name: 'TRAPPIST-1h', type: 'planet', parent: 'trappist1', color: '#9fb3c8',
      radiusKm: 4810, massKg: 1.947e24, rotationHours: 450.43, axialTiltDeg: 0, meanTempC: -101,
      atmosphere: { summary: 'Unknown; almost certainly frozen over without strong greenhouse warming.', composition: null },
      tags: ['cold', 'outermost'],
      description: 'The outermost and least explored of the seven — a frozen little world completing its year in 18.8 days, at the edge of what this dim star can warm.',
      discovery: 'Gillon et al., 2017 (Spitzer)', namedFor: 'System designation — planet “h”',
      funFacts: [ 'Despite being outermost, it is closer to its star than Mercury is to the Sun.', 'Its 18.8-day year is shorter than Mercury\'s 88-day year.' ],
      facts: { 'Insolation': '0.13× Earth\'s' },
      orbit: { aAu: 0.06189, e: 0.1370, incDeg: 1.5, nodeDeg: 0, periDeg: 110, phaseDeg: 160, periodDays: 18.77286 } },
  ],

  belts: [],
});
