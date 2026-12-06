// rover.js — the survey rover on a planet's surface: drive, climb, collect.
// One job: rover physics and the sample sites. No drawing, no input.

import { mulberry32 } from './atlas.js';

// A ridge line for one surface: 64 heights, seeded per planet so it never changes.
export function makeTerrain(seed, width = 64) {
  const rnd = mulberry32(seed);
  const h = [];
  let v = 0.5;
  for (let i = 0; i < width; i++) {
    v += (rnd() - 0.5) * 0.22;
    v = Math.max(0.15, Math.min(0.85, v));
    h.push(v);
  }
  return h;
}

export function newRover(sys) {
  const seed = 1000 + sys.name.length * 77 + sys.x;
  const terrain = makeTerrain(seed);
  // Two sample sites on the ridge line, one near, one far.
  const sites = [
    { x: 0.34, taken: false },
    { x: 0.78, taken: false },
  ];
  return {
    sys, terrain, sites,
    x: 0.06,                        // 0..1 across the surface
    vx: 0,
    grounded: true,
    collected: 0,
  };
}

// Drive: left/right keys, with grip. Returns 'site' when the rover reaches a
// fresh sample site, else null. dt in ms.
export function roverStep(rover, input, grip, dt) {
  const accel = grip ? 0.9 : 0.55;
  if (input.left) rover.vx -= accel * dt / 1000;
  if (input.right) rover.vx += accel * dt / 1000;
  // Dust drag: the rover drifts a little after you let go.
  rover.vx *= Math.pow(0.12, dt / 1000);
  rover.x = Math.max(0.02, Math.min(0.98, rover.x + rover.vx * dt / 1000 * 0.35));
  for (const site of rover.sites) {
    if (!site.taken && Math.abs(rover.x - site.x) < 0.03) {
      site.taken = true;
      rover.collected += 1;
      return 'site';
    }
  }
  return null;
}

export function terrainHeightAt(rover, x01) {
  const t = rover.terrain;
  const f = x01 * (t.length - 1);
  const i = Math.floor(f);
  const frac = f - i;
  const a = t[i], b = t[Math.min(t.length - 1, i + 1)];
  return a + (b - a) * frac;
}
