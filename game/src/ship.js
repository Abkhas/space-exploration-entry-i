// ship.js — the MSV LONGITUDE in flight: thrust, drift, fuel burn.
// One job: move the ship from one system to another. No drawing, no input.

import { discountedLegCost } from './atlas.js';

export function newShip(home) {
  return {
    x: home.x, y: home.y,           // chart coordinates
    vx: 0, vy: 0,
    angle: -Math.PI / 2,
    thrusting: false,
    from: home, to: null,
    progress: 0,                    // 0..1 along the leg
    legCost: 0,
  };
}

// Start a leg. Returns false when the tank cannot pay for it.
export function startLeg(ship, run, from, to) {
  const cost = discountedLegCost(from, to, run.charted);
  if (run.fuel < cost) return false;
  run.fuel -= cost;
  run.sol += 1;
  ship.from = from;
  ship.to = to;
  ship.legCost = cost;
  ship.progress = 0;
  ship.vx = 0; ship.vy = 0;
  const dx = to.x - from.x, dy = to.y - from.y;
  ship.angle = Math.atan2(dy, dx);
  ship.thrusting = true;
  return true;
}

// Advance the leg by dt seconds. Returns true while still flying.
export function flyStep(ship, dt) {
  if (!ship.to) return false;
  // Thrust for the first third, drift for the rest: you can see both.
  const thrustPhase = ship.progress < 0.35;
  ship.thrusting = thrustPhase;
  const speed = thrustPhase ? 0.55 : 0.30;   // chart units per ms, scaled by dt
  ship.progress = Math.min(1, ship.progress + speed * dt / 1000);
  const t = ship.progress;
  const dx = ship.to.x - ship.from.x, dy = ship.to.y - ship.from.y;
  ship.x = ship.from.x + dx * t;
  ship.y = ship.from.y + dy * t;
  // A little drift off the straight line, so the wake reads as motion.
  const wob = Math.sin(t * Math.PI) * 6;
  ship.driftX = -dy / Math.hypot(dx, dy) * wob;
  ship.driftY = dx / Math.hypot(dx, dy) * wob;
  if (ship.progress >= 1) {
    ship.x = ship.to.x; ship.y = ship.to.y;
    ship.thrusting = false;
    const arrived = ship.to;
    ship.from = arrived;
    ship.to = null;
    return false;
  }
  return true;
}
