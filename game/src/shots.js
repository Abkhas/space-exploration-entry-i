// shots.js — the four screenshot states. One job: put the game in an exact,
// repeatable frame for the maker’s screenshots. Every shot is a different system.
import { newRun, addLog, chartSystem } from './log.js';
import { newShip } from './ship.js';
import { newScan } from './scan.js';
import { newRover } from './rover.js';
import { systemById, HOME } from './atlas.js';

// Shared opening: the crew has already charted Ivo and Brenna, so the log and
// the economy read as a game in progress, not an empty start.
function warmedRun() {
  const run = newRun();
  run.fuel = 82;
  run.charts = 340;
  run.samples = 5;
  chartSystem(run, systemById('ivo'));
  chartSystem(run, systemById('brenna'));
  return run;
}

// 01 — cover: the chart, the LONGITUDE mid-leg with thrust, three named
// planets, the resource figures and the log. (System in flight: Sable.)
export function shotCover() {
  const run = warmedRun();
  const ship = newShip(HOME);
  const sable = systemById('sable');
  ship.from = systemById('brenna');
  ship.to = sable;
  ship.progress = 0.55;
  ship.x = 640; ship.y = 300;
  ship.angle = Math.atan2(sable.y - 660, sable.x - 660);
  ship.thrusting = true;
  ship.driftX = 0; ship.driftY = 5;
  return { run, ship, screen: 'map', selected: sable, t: 900 };
}

// 02 — approaching Tarn: the scan ring half-drawn around the ringed giant.
export function shotScan() {
  const run = warmedRun();
  const ship = newShip(HOME);
  const tarn = systemById('tarn');
  const scan = newScan(tarn, false);
  scan.progress = 0.55;
  scan.sweep = 1;
  return { run, ship, screen: 'scan', scan, t: 1400 };
}

// 03 — landed on Mallow: the rover at a bloom-spore beacon, the log popping
// the fresh discovery.
export function shotSurface() {
  const run = warmedRun();
  chartSystem(run, systemById('mallow'));
  const ship = newShip(HOME);
  const mallow = systemById('mallow');
  const rover = newRover(mallow);
  rover.x = 0.34;
  rover.sites[0].taken = true;
  rover.collected = 1;
  run.samples = 6;
  addLog(run, 'Sample taken on Mallow: Bloom spores. (6 held)');
  return { run, ship, screen: 'surface', rover, logHighlight: 0, t: 2000 };
}

// 04 — mission complete: the full atlas, all eight worlds charted.
export function shotEnd() {
  const run = warmedRun();
  for (const id of ['sable', 'quill', 'fen', 'tarn', 'mallow', 'voss']) chartSystem(run, systemById(id));
  run.samples = 9;
  run.charts = 812;
  run.discoveries = 8;
  addLog(run, 'Atlas complete: all eight systems charted. The LONGITUDE comes home.');
  const ship = newShip(HOME);
  return { run, ship, screen: 'end', logHighlight: 0, t: 2600 };
}

export const SHOTS = { 1: shotCover, 2: shotScan, 3: shotSurface, 4: shotEnd };
