// atlas.js — the Vireo Reach: sector data, seeded procgen, economy constants.
// One job: what exists in the sector and what it is worth. No drawing, no input.
// All numbers are fixed by the seed, so every run of the game is identical.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const SEED = 20261204;
export const TANK_BASE = 100;
export const FUEL_START = 100;
export const CHARTS_START = 40;

// A leg's fuel cost: distance across the chart, in fuel units.
export function legCost(from, to) {
  const dx = from.x - to.x, dy = from.y - to.y;
  const d = Math.sqrt(dx * dx + dy * dy);
  return Math.max(4, Math.round(d / 9));
}

// The eight systems of the Vireo Reach. x/y are chart coordinates (0..1000, 0..560).
// ring: 0 = home ring, 1 = near, 2 = far — farther pays more, and costs more fuel.
export const SYSTEMS = [
  { id: 'anchorlight', name: 'Anchorlight', kind: 'station', ring: 0, x: 500, y: 300, color: '#ffd27a', size: 26,
    blurb: 'Home station. Refuel and sell samples here.', resource: null, charts: 0, samples: 0 },
  { id: 'ivo', name: 'Ivo', kind: 'ice', ring: 1, x: 330, y: 170, color: '#bfe6ff', size: 34,
    blurb: 'Ice shelves under a thin sky. Ferric cores in the melt lines.', resource: 'Ferric cores', charts: 60, samples: 3 },
  { id: 'brenna', name: 'Brenna', kind: 'ocean', ring: 1, x: 660, y: 150, color: '#2fb3a6', size: 40,
    blurb: 'A world ocean with one dry ridge. Brine crystals on the shore.', resource: 'Brine crystals', charts: 70, samples: 3 },
  { id: 'sable', name: 'Sable', kind: 'volcanic', ring: 1, x: 700, y: 430, color: '#ff7a3c', size: 32,
    blurb: 'Fresh lava fields. Obsidian glass where the flows cooled.', resource: 'Obsidian glass', charts: 65, samples: 2 },
  { id: 'quill', name: 'Quill', kind: 'desert', ring: 1, x: 300, y: 450, color: '#e0a458', size: 30,
    blurb: 'Dune seas that sing at dusk. Amber nodules under the slip faces.', resource: 'Amber nodules', charts: 55, samples: 2 },
  { id: 'fen', name: 'Fen', kind: 'swamp', ring: 2, x: 150, y: 300, color: '#7fc24a', size: 36,
    blurb: 'Low cloud, black water, floating reed mats. Spore pods drift here.', resource: 'Spore pods', charts: 95, samples: 4 },
  { id: 'tarn', name: 'Tarn', kind: 'ringed', ring: 2, x: 850, y: 280, color: '#e8b64c', size: 46,
    blurb: 'A ringed giant. Its shepherd moons hide a shortcut lane to Brenna.', resource: 'Ring ice', charts: 110, samples: 4 },
  { id: 'mallow', name: 'Mallow', kind: 'fungal', ring: 2, x: 520, y: 90, color: '#c77dff', size: 30,
    blurb: 'Violet fungal forests glow under a dim sun. Bloom spores, rare.', resource: 'Bloom spores', charts: 120, samples: 5 },
  { id: 'voss', name: 'Voss', kind: 'storm', ring: 2, x: 880, y: 500, color: '#9a8cff', size: 38,
    blurb: 'Permanent storm bands. Storm glass forms in the lightning flats.', resource: 'Storm glass', charts: 130, samples: 5 },
];

export const PLANETS = SYSTEMS.filter(s => s.kind !== 'station');
export const HOME = SYSTEMS[0];

export function systemById(id) {
  return SYSTEMS.find(s => s.id === id);
}

// Fuel discount: charting Tarn reveals a shortcut lane that makes Brenna cheap.
export function discountedLegCost(from, to, charted) {
  const base = legCost(from, to);
  if (charted.has('tarn') && to.id === 'brenna') return Math.max(3, base - 10);
  return base;
}

export const UPGRADES = [
  { id: 'tank', name: 'Long tank', cost: 150, desc: '+40 max fuel. Fly farther without refuel.' },
  { id: 'scanner', name: 'Deep scanner', cost: 120, desc: 'Scans finish in one pass. No second sweep.' },
  { id: 'grip', name: 'Rover grip', cost: 100, desc: 'Rover climbs the steep sample ridges.' },
];

export const SAMPLE_PRICE = 25;   // charts paid per sample sold at Anchorlight
export const FUEL_PRICE = 2;      // charts per 1 fuel bought at Anchorlight
export const WIN_SAMPLES = 8;     // samples needed (with a full atlas) to complete the run
