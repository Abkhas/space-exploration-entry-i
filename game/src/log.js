// log.js — the discovery log and the ship's economy (fuel, samples, charts).
// One job: what the crew found, and what it is worth. No drawing, no input.

import { SAMPLE_PRICE, FUEL_PRICE, UPGRADES, WIN_SAMPLES, PLANETS } from './atlas.js';

export function newRun() {
  return {
    sol: 12,
    fuel: 100,
    maxFuel: 100,
    samples: 0,
    charts: 40,
    charted: new Set(),
    scanned: new Set(),
    upgrades: new Set(),
    log: [],
    discoveries: 0,
  };
}

export function addLog(run, text) {
  run.log.unshift({ sol: run.sol, text });
  if (run.log.length > 7) run.log.length = 7;
  return run.log[0];
}

export function chartSystem(run, sys) {
  if (run.charted.has(sys.id)) return false;
  run.charted.add(sys.id);
  run.charts += sys.charts;
  run.discoveries += 1;
  addLog(run, `Charted ${sys.name}: ${sys.blurb} (+${sys.charts} charts)`);
  if (sys.id === 'tarn') {
    addLog(run, 'Tarn lane found: the Brenna leg now costs 10 less fuel.');
  }
  return true;
}

export function collectSample(run, sys) {
  run.samples += 1;
  addLog(run, `Sample taken on ${sys.name}: ${sys.resource}. (${run.samples} held)`);
}

export function sellSamples(run) {
  if (run.samples === 0) return 0;
  const paid = run.samples * SAMPLE_PRICE;
  run.charts += paid;
  addLog(run, `Sold ${run.samples} samples at Anchorlight (+${paid} charts).`);
  run.samples = 0;
  return paid;
}

export function buyFuel(run, amount) {
  const cost = amount * FUEL_PRICE;
  const room = run.maxFuel - run.fuel;
  const n = Math.min(amount, room);
  if (n <= 0 || run.charts < n * FUEL_PRICE) return 0;
  run.charts -= n * FUEL_PRICE;
  run.fuel += n;
  return n;
}

export function buyUpgrade(run, id) {
  const up = UPGRADES.find(u => u.id === id);
  if (!up || run.upgrades.has(id) || run.charts < up.cost) return false;
  run.charts -= up.cost;
  run.upgrades.add(id);
  if (id === 'tank') run.maxFuel += 40;
  addLog(run, `Installed: ${up.name} (−${up.cost} charts).`);
  return true;
}

export function atlasComplete(run) {
  return PLANETS.every(p => run.charted.has(p.id));
}

export function runWon(run) {
  return atlasComplete(run) && run.samples >= WIN_SAMPLES;
}

export function economyLine(run) {
  return `FUEL ${run.fuel}/${run.maxFuel}   SAMPLES ${run.samples}   CHARTS ${run.charts}   ATLAS ${run.charted.size}/${PLANETS.length}`;
}
