// main.js — boot, screen state machine, keyboard and mouse.
// One job: run the game. All drawing lives in render.js, all rules in atlas/log.
import { W, H, drawMap, drawPlanetView, drawSurface, drawAtlasPanel, drawEndBanner } from './render.js';
import { newRun, addLog, chartSystem, collectSample, sellSamples, buyFuel, buyUpgrade, atlasComplete, runWon } from './log.js';
import { newShip, startLeg, flyStep } from './ship.js';
import { newScan, scanStep } from './scan.js';
import { newRover, roverStep } from './rover.js';
import { systemById, HOME, SYSTEMS, discountedLegCost } from './atlas.js';
import { SHOTS } from './shots.js';

const params = new URLSearchParams(location.search);
const shotNum = Number(params.get('shot') || 0);

const canvas = document.getElementById('game');
canvas.width = W; canvas.height = H;
const ctx = canvas.getContext('2d');

let state;
if (shotNum && SHOTS[shotNum]) {
  state = SHOTS[shotNum]();
} else {
  const run = newRun();
  addLog(run, 'Sol 12 — Departed Anchorlight. The Vireo Reach is uncharted.');
  state = { run, ship: newShip(HOME), screen: 'map', selected: null, t: 0 };
}
state.t = state.t || 0;

const keys = { left: false, right: false, space: false };

function screenPos(e) {
  const r = canvas.getBoundingClientRect();
  return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height];
}

function chartHit(px, py) {
  let best = null, bestD = 1e9;
  for (const sys of SYSTEMS) {
    const sx = 40 + sys.x * 0.88, sy = 80 + sys.y * 1.05;
    const d = Math.hypot(px - sx, py - sy);
    if (d < 46 && d < bestD) { best = sys; bestD = d; }
  }
  return best;
}

canvas.addEventListener('click', (e) => {
  const [px, py] = screenPos(e);
  if (state.screen !== 'map' && state.screen !== 'fly') return;
  const sys = chartHit(px, py);
  if (!sys) { state.selected = null; return; }
  if (sys.kind === 'station') {
    state.screen = 'atlas';
    return;
  }
  if (state.selected && state.selected.id === sys.id && state.ship.from) {
    if (startLeg(state.ship, state.run, state.ship.from, sys)) {
      state.screen = 'fly';
      addLog(state.run, `Burning for ${sys.name} (−${state.ship.legCost} fuel).`);
    } else {
      addLog(state.run, `Not enough fuel for ${sys.name}. Refuel at Anchorlight.`);
    }
    return;
  }
  state.selected = sys;
});

addEventListener('keydown', (e) => {
  if (e.key === 'ArrowLeft' || e.key === 'a') keys.left = true;
  if (e.key === 'ArrowRight' || e.key === 'd') keys.right = true;
  if (e.key === ' ') { keys.space = true; e.preventDefault(); }
  if (e.key === 'm' || e.key === 'M') {
    if (state.screen === 'scan' || state.screen === 'surface' || state.screen === 'atlas') {
      state.screen = 'map';
      state.selected = null;
    }
  }
  if (e.key === 'l' || e.key === 'L') {
    if (state.screen === 'scan' && state.scan.done) {
      state.rover = newRover(state.scan.sys);
      state.screen = 'surface';
      addLog(state.run, `Rover down on ${state.scan.sys.name}. Find the beacons.`);
    }
  }
  if (e.key === 'b' || e.key === 'B') {
    if (state.screen === 'atlas') {
      const n = buyFuel(state.run, 10);
      if (n) addLog(state.run, `Bought ${n} fuel at Anchorlight.`);
    }
  }
  if (e.key === 's' || e.key === 'S') {
    if (state.screen === 'atlas') sellSamples(state.run);
  }
  if (e.key === '1' || e.key === '2' || e.key === '3') {
    if (state.screen === 'atlas') {
      const ids = ['tank', 'scanner', 'grip'];
      buyUpgrade(state.run, ids[Number(e.key) - 1]);
    }
  }
  if (e.key === 'r' || e.key === 'R') {
    if (state.screen === 'end') location.reload();
  }
});

addEventListener('keyup', (e) => {
  if (e.key === 'ArrowLeft' || e.key === 'a') keys.left = false;
  if (e.key === 'ArrowRight' || e.key === 'd') keys.right = false;
  if (e.key === ' ') keys.space = false;
});

let last = 0;
function frame(now) {
  const dt = Math.min(50, now - (last || now));
  last = now;
  state.t += dt;
  if (state.screen === 'fly') {
    const flying = flyStep(state.ship, dt);
    if (!flying) {
      state.screen = 'scan';
      state.scan = newScan(state.ship.from, state.run.upgrades.has('scanner'));
      addLog(state.run, `Arrived at ${state.ship.from.name}. Sweeping…`);
    }
  }
  if (state.screen === 'scan' && state.scan && keys.space) {
    const ev = scanStep(state.scan, dt);
    if (ev === 'done') {
      chartSystem(state.run, state.scan.sys);
      state.logHighlight = 0;
      if (atlasComplete(state.run) && runWon(state.run)) {
        state.screen = 'end';
        addLog(state.run, 'Atlas complete: all eight systems charted. The LONGITUDE comes home.');
      }
    }
  }
  if (state.screen === 'surface' && state.rover) {
    const ev = roverStep(state.rover, keys, state.run.upgrades.has('grip'), dt);
    if (ev === 'site') {
      collectSample(state.run, state.rover.sys);
      state.logHighlight = 0;
      if (runWon(state.run) && atlasComplete(state.run)) {
        state.screen = 'end';
        addLog(state.run, 'Atlas complete: all eight systems charted. The LONGITUDE comes home.');
      }
    }
  }
  // Draw.
  if (state.screen === 'map' || state.screen === 'fly') drawMap(ctx, state, state.t);
  else if (state.screen === 'scan') drawPlanetView(ctx, state, state.t);
  else if (state.screen === 'surface') drawSurface(ctx, state, state.t);
  else if (state.screen === 'atlas') drawAtlasPanel(ctx, state);
  else if (state.screen === 'end') drawEndBanner(ctx, state);
  requestAnimationFrame(frame);
}

// Screenshot states render one fixed frame; the live game runs the loop.
if (shotNum && SHOTS[shotNum]) {
  state.t = state.t || 0;
  if (state.screen === 'map' || state.screen === 'fly') drawMap(ctx, state, state.t);
  else if (state.screen === 'scan') drawPlanetView(ctx, state, state.t);
  else if (state.screen === 'surface') drawSurface(ctx, state, state.t);
  else if (state.screen === 'end') drawEndBanner(ctx, state);
  document.title = `CHARTKEEPER — shot ${shotNum}`;
} else {
  requestAnimationFrame(frame);
}
