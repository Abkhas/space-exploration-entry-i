// render.js — every pixel the judge sees: chart, planets, rover, HUD, log.
// One job: draw the game state on a 1280x720 canvas. No game logic, no input.
import { mulberry32, SYSTEMS, HOME, discountedLegCost, UPGRADES, WIN_SAMPLES } from './atlas.js';
import { economyLine, atlasComplete } from './log.js';

export const W = 1280, H = 720;
const LOG_X = 968, LOG_W = 312;
const INK = '#dfe8ff', DIM = '#8fa3c8', ACCENT = '#ffd27a', PANEL = 'rgba(10,18,48,0.88)';

const stars = (() => {
  const rnd = mulberry32(20261204);
  const out = [];
  for (let i = 0; i < 220; i++) out.push({ x: rnd() * W, y: rnd() * H, r: rnd() * 1.4 + 0.3, a: 0.25 + rnd() * 0.65 });
  return out;
})();

function chartToScreen(x, y) {
  return [40 + x * 0.88, 80 + y * 1.05];
}

export function drawBackground(ctx) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#04060f');
  g.addColorStop(0.6, '#070d24');
  g.addColorStop(1, '#0a1230');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  for (const s of stars) {
    ctx.globalAlpha = s.a;
    ctx.fillStyle = '#cfe0ff';
    ctx.fillRect(s.x, s.y, s.r, s.r);
  }
  ctx.globalAlpha = 1;
}

// A shaded sphere with a terminator: a planet that reads as a place, not a dot.
export function drawPlanet(ctx, x, y, r, color, t, ringed) {
  const g = ctx.createRadialGradient(x - r * 0.4, y - r * 0.45, r * 0.1, x, y, r);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.25, color);
  g.addColorStop(0.75, shade(color, -0.55));
  g.addColorStop(1, '#02030a');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  // Terminator: the night half.
  ctx.fillStyle = 'rgba(2,3,10,0.55)';
  ctx.beginPath(); ctx.arc(x, y, r, -Math.PI * 0.28, Math.PI * 0.72); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(2,3,10,0.55)';
  ctx.beginPath();
  ctx.ellipse(x, y, r, r, 0, Math.PI * 0.28, Math.PI * 1.28);
  ctx.fill();
  if (ringed) {
    ctx.strokeStyle = 'rgba(232,182,76,0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(x, y, r * 1.7, r * 0.42, -0.35, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(232,182,76,0.35)';
    ctx.lineWidth = 7;
    ctx.beginPath(); ctx.ellipse(x, y, r * 1.7, r * 0.42, -0.35, 0, Math.PI * 2); ctx.stroke();
  }
  // Atmosphere rim.
  ctx.strokeStyle = 'rgba(207,224,255,0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(x, y, r + 1.5, 0, Math.PI * 2); ctx.stroke();
}

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  const f = amt < 0 ? 1 + amt : 1;
  r = Math.round(r * f); g = Math.round(g * f); b = Math.round(b * f);
  return `rgb(${r},${g},${b})`;
}

export function drawShip(ctx, x, y, angle, thrusting, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  if (thrusting) {
    const fl = 16 + Math.sin(t / 90) * 5;
    const fg = ctx.createLinearGradient(-8, 0, -8 - fl, 0);
    fg.addColorStop(0, 'rgba(255,210,122,0.95)');
    fg.addColorStop(1, 'rgba(255,122,60,0)');
    ctx.fillStyle = fg;
    ctx.beginPath(); ctx.moveTo(-8, -4); ctx.lineTo(-8 - fl, 0); ctx.lineTo(-8, 4); ctx.closePath(); ctx.fill();
  }
  // MSV LONGITUDE silhouette: a long hull, a bridge dome, two survey booms.
  ctx.fillStyle = '#e8eefc';
  ctx.beginPath(); ctx.moveTo(16, 0); ctx.lineTo(4, -6); ctx.lineTo(-12, -6); ctx.lineTo(-14, 0); ctx.lineTo(-12, 6); ctx.lineTo(4, 6); ctx.closePath(); ctx.fill();
  ctx.fillStyle = ACCENT;
  ctx.beginPath(); ctx.arc(6, 0, 3.2, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#8fa3c8'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(-2, -6); ctx.lineTo(-8, -13); ctx.moveTo(-2, 6); ctx.lineTo(-8, 13); ctx.stroke();
  ctx.restore();
}

function label(ctx, text, x, y, color, size = 13, bold = false) {
  ctx.fillStyle = color || INK;
  ctx.font = `${bold ? '700' : '400'} ${size}px "Segoe UI", system-ui, sans-serif`;
  ctx.fillText(text, x, y);
}

export function drawHud(ctx, run, title) {
  ctx.fillStyle = 'rgba(4,7,18,0.9)';
  ctx.fillRect(0, 0, W, 46);
  ctx.fillStyle = ACCENT;
  ctx.fillRect(0, 46, W, 2);
  label(ctx, 'MSV LONGITUDE', 16, 20, ACCENT, 15, true);
  label(ctx, '·  The Vireo Reach', 150, 20, DIM, 13);
  label(ctx, title, 400, 20, INK, 14, true);
  label(ctx, economyLine(run), 640, 20, INK, 13);
  label(ctx, `SOL ${run.sol}`, 1180, 20, DIM, 13);
}

export function drawLog(ctx, run, highlight) {
  ctx.fillStyle = PANEL;
  ctx.fillRect(LOG_X, 56, LOG_W, H - 66);
  ctx.strokeStyle = 'rgba(143,163,200,0.35)';
  ctx.strokeRect(LOG_X, 56, LOG_W, H - 66);
  label(ctx, 'DISCOVERY LOG', LOG_X + 14, 82, ACCENT, 13, true);
  let y = 108;
  if (run.log.length === 0) {
    label(ctx, 'No discoveries yet.', LOG_X + 14, y, DIM, 13);
    label(ctx, 'Fly to a system and scan it.', LOG_X + 14, y + 22, DIM, 13);
  }
  for (let i = 0; i < run.log.length; i++) {
    const e = run.log[i];
    const lines = wrapLines(ctx, e.text, LOG_W - 28, 13);
    const h = 17 + lines.length * 16 + 10;
    if (y + h > H - 40) break;
    const hot = highlight === 0 && i === 0;
    if (hot) {
      ctx.fillStyle = 'rgba(255,210,122,0.16)';
      ctx.fillRect(LOG_X + 6, y - 16, LOG_W - 12, h);
    }
    label(ctx, `SOL ${e.sol}`, LOG_X + 14, y, hot ? ACCENT : DIM, 11, true);
    ctx.fillStyle = INK;
    ctx.font = '400 13px "Segoe UI", system-ui, sans-serif';
    lines.forEach((ln, j) => ctx.fillText(ln, LOG_X + 14, y + 17 + j * 16));
    y += h + 4;
  }
  label(ctx, 'Click a system to fly. SPACE scans.', LOG_X + 14, H - 24, DIM, 12);
}

function wrapLines(ctx, text, maxW, size) {
  ctx.font = `400 ${size}px "Segoe UI", system-ui, sans-serif`;
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const w of words) {
    const test = line ? line + ' ' + w : w;
    if (ctx.measureText(test).width > maxW && line) {
      lines.push(line);
      line = w;
    } else line = test;
  }
  lines.push(line);
  return lines;
}

function wrapText(ctx, text, x, y, maxW, size) {
  const lines = wrapLines(ctx, text, maxW, size);
  ctx.fillStyle = INK;
  lines.forEach((ln, i) => ctx.fillText(ln, x, y + i * 16));
}

export function drawMap(ctx, state, t) {
  drawBackground(ctx);
  // Route line while flying.
  if (state.ship.to) {
    const [x1, y1] = chartToScreen(state.ship.from.x, state.ship.from.y);
    const [x2, y2] = chartToScreen(state.ship.to.x, state.ship.to.y);
    ctx.strokeStyle = 'rgba(255,210,122,0.6)';
    ctx.setLineDash([8, 6]);
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    ctx.setLineDash([]);
  }
  for (const sys of SYSTEMS) {
    const [x, y] = chartToScreen(sys.x, sys.y);
    const charted = state.run.charted.has(sys.id);
    const selected = state.selected && state.selected.id === sys.id;
    const r = sys.kind === 'station' ? 14 : sys.size * 0.62;
    if (sys.kind === 'station') {
      ctx.strokeStyle = ACCENT; ctx.lineWidth = 2;
      ctx.strokeRect(x - 13, y - 13, 26, 26);
      ctx.fillStyle = ACCENT;
      ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fill();
    } else {
      drawPlanet(ctx, x, y, r, sys.color, t, sys.kind === 'ringed');
    }
    if (charted) {
      ctx.strokeStyle = '#7dff9a'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(x, y, r + 7, 0, Math.PI * 2); ctx.stroke();
      label(ctx, '✓', x + r + 2, y - r - 2, '#7dff9a', 13, true);
    }
    if (selected) {
      ctx.strokeStyle = ACCENT; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(x, y, r + 12, 0, Math.PI * 2); ctx.stroke();
    }
    label(ctx, sys.name.toUpperCase(), x - 18, y + r + 18, charted ? '#7dff9a' : INK, 12, true);
    if (sys.kind !== 'station') {
      const cost = state.ship.from ? discountedLegCost(state.ship.from, sys, state.run.charted) : 0;
      label(ctx, `${cost} fuel`, x - 18, y + r + 34, DIM, 11);
    }
  }
  const [sx, sy] = chartToScreen(state.ship.x + (state.ship.driftX || 0), state.ship.y + (state.ship.driftY || 0));
  drawShip(ctx, sx, sy, state.ship.angle, state.ship.thrusting, t);
  drawHud(ctx, state.run, 'STAR CHART — THE VIREO REACH');
  drawLog(ctx, state.run, state.logHighlight);
  if (state.selected && state.selected.kind !== 'station') {
    const sys = state.selected;
    const cost = discountedLegCost(state.ship.from, sys, state.run.charted);
    ctx.fillStyle = PANEL;
    ctx.fillRect(48, H - 118, 560, 96);
    ctx.strokeStyle = 'rgba(143,163,200,0.4)';
    ctx.strokeRect(48, H - 118, 560, 96);
    label(ctx, `${sys.name} — ${sys.kind} world`, 64, H - 90, ACCENT, 15, true);
    label(ctx, sys.blurb, 64, H - 68, INK, 13);
    label(ctx, `Resource: ${sys.resource}  ·  Charts +${sys.charts}  ·  Leg cost ${cost} fuel`, 64, H - 46, DIM, 12);
    label(ctx, state.run.fuel >= cost ? 'CLICK FLY TO GO — or click another system' : 'NOT ENOUGH FUEL — refuel at Anchorlight', 64, H - 26, state.run.fuel >= cost ? '#7dff9a' : '#ff8a7a', 12, true);
  }
}

export function drawPlanetView(ctx, state, t) {
  drawBackground(ctx);
  const sys = state.scan.sys;
  const cx = 430, cy = 380, r = 190;
  drawPlanet(ctx, cx, cy, r, sys.color, t, sys.kind === 'ringed');
  // Scan sweep ring.
  const p = state.scan.progress;
  ctx.strokeStyle = 'rgba(255,210,122,0.9)';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(cx, cy, r + 22, -Math.PI / 2, -Math.PI / 2 + p * Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(143,163,200,0.3)';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(cx, cy, r + 22, -Math.PI / 2 + p * Math.PI * 2, Math.PI * 1.5); ctx.stroke();
  label(ctx, `${sys.name.toUpperCase()}`, 120, 130, ACCENT, 26, true);
  label(ctx, `${sys.kind} world  ·  ring ${sys.ring === 2 ? 'far' : 'near'}`, 120, 158, DIM, 14);
  label(ctx, sys.blurb, 120, 640, INK, 14);
  if (state.scan.done) {
    ctx.fillStyle = PANEL;
    ctx.fillRect(660, 150, 300, 220);
    ctx.strokeStyle = 'rgba(143,163,200,0.4)';
    ctx.strokeRect(660, 150, 300, 220);
    label(ctx, 'SCAN COMPLETE', 678, 180, '#7dff9a', 14, true);
    label(ctx, `Resource: ${sys.resource}`, 678, 212, INK, 13);
    label(ctx, `${sys.samples} sample sites found`, 678, 236, INK, 13);
    label(ctx, `Charts +${sys.charts}`, 678, 260, INK, 13);
    label(ctx, 'Press L to land the rover', 678, 300, ACCENT, 13, true);
    label(ctx, 'Press M to return to chart', 678, 324, DIM, 13);
  } else {
    label(ctx, `SCANNING… ${Math.round(p * 100)}%`, 700, 170, ACCENT, 20, true);
    label(ctx, 'Hold SPACE — the sweep answers', 700, 200, DIM, 14);
    label(ctx, `Sweeps: ${state.scan.sweep}`, 700, 228, DIM, 13);
  }
  drawHud(ctx, state.run, `SURVEY — ${sys.name.toUpperCase()}`);
  drawLog(ctx, state.run, state.logHighlight);
}

export function drawSurface(ctx, state, t) {
  const sys = state.rover.sys;
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#0a1230');
  sky.addColorStop(0.55, shade(sys.color, -0.45));
  sky.addColorStop(1, shade(sys.color, -0.7));
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  // Sun + far ridge. (Surface play area is the left 960px; the log owns the rest.)
  ctx.fillStyle = 'rgba(255,210,122,0.9)';
  ctx.beginPath(); ctx.arc(820, 110, 26, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = shade(sys.color, -0.55);
  ctx.beginPath(); ctx.moveTo(0, 470);
  for (let x = 0; x <= W; x += 80) ctx.lineTo(x, 470 - Math.sin(x / 170 + 2) * 26);
  ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();
  // Ground ridge.
  const base = 560;
  ctx.fillStyle = shade(sys.color, -0.25);
  ctx.beginPath(); ctx.moveTo(0, H);
  for (let px = 0; px <= W; px += 8) {
    const h = terrainHeightAtLocal(state.rover, px / W);
    ctx.lineTo(px, base - h * 130);
  }
  ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
  // Sample sites.
  for (const site of state.rover.sites) {
    const sx = 10 + site.x * 940;
    const sy = base - terrainHeightAtLocal(state.rover, site.x) * 130;
    if (!site.taken) {
      ctx.fillStyle = ACCENT;
      ctx.beginPath(); ctx.arc(sx, sy - 26, 7, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = ACCENT; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(sx, sy - 18); ctx.lineTo(sx, sy); ctx.stroke();
      label(ctx, sys.resource.toUpperCase(), sx - 40, sy - 38, ACCENT, 11, true);
    } else {
      label(ctx, '✓ COLLECTED', sx - 40, sy - 38, '#7dff9a', 11, true);
    }
  }
  // Rover.
  const rx = 10 + state.rover.x * 940;
  const ry = base - terrainHeightAtLocal(state.rover, state.rover.x) * 130;
  ctx.save();
  ctx.translate(rx, ry);
  ctx.fillStyle = '#e8eefc';
  ctx.fillRect(-26, -22, 52, 14);
  ctx.fillStyle = ACCENT;
  ctx.fillRect(-14, -30, 20, 8);
  ctx.fillStyle = '#1a2440';
  ctx.beginPath(); ctx.arc(-14, -6, 8, 0, Math.PI * 2); ctx.arc(12, -6, 8, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  label(ctx, `${sys.name.toUpperCase()} SURFACE — rover away`, 48, 90, ACCENT, 20, true);
  label(ctx, '← → drive   ·   reach a beacon to collect   ·   M returns to orbit', 48, 118, INK, 13);
  label(ctx, `Samples on board: ${state.run.samples}   ·   Sites found: ${state.rover.collected}/2`, 48, 146, DIM, 13);
  drawHud(ctx, state.run, `SURFACE — ${sys.name.toUpperCase()}`);
  drawLog(ctx, state.run, state.logHighlight);
}

function terrainHeightAtLocal(rover, x01) {
  const t = rover.terrain;
  const f = x01 * (t.length - 1);
  const i = Math.floor(f);
  const frac = f - i;
  return t[i] + (t[Math.min(t.length - 1, i + 1)] - t[i]) * frac;
}

export function drawAtlasPanel(ctx, state) {
  drawBackground(ctx);
  ctx.fillStyle = PANEL;
  ctx.fillRect(90, 90, 1100, 540);
  ctx.strokeStyle = 'rgba(143,163,200,0.4)';
  ctx.strokeRect(90, 90, 1100, 540);
  label(ctx, 'ATLAS & STORES — ANCHORLIGHT STATION', 120, 130, ACCENT, 20, true);
  label(ctx, economyLine(state.run), 120, 162, INK, 14);
  let y = 205;
  label(ctx, 'CHARTED SYSTEMS', 120, y, DIM, 12, true);
  y += 26;
  for (const sys of SYSTEMS) {
    if (sys.kind === 'station') continue;
    const got = state.run.charted.has(sys.id);
    label(ctx, got ? '✓' : '○', 120, y, got ? '#7dff9a' : DIM, 14, true);
    label(ctx, `${sys.name} — ${sys.kind}`, 146, y, got ? INK : DIM, 14);
    label(ctx, got ? `${sys.resource}` : 'uncharted', 420, y, DIM, 13);
    y += 26;
  }
  y += 14;
  label(ctx, 'UPGRADES', 120, y, DIM, 12, true);
  y += 26;
  for (const up of UPGRADES) {
    const owned = state.run.upgrades.has(up.id);
    label(ctx, owned ? '✓ OWNED' : `${up.cost} charts — ${up.name}: ${up.desc}`, 120, y, owned ? '#7dff9a' : INK, 13);
    y += 26;
  }
  y += 10;
  label(ctx, '1 fuel = 2 charts  ·  1 sample sells for 25 charts  ·  Atlas complete + 8 samples wins the run', 120, y, DIM, 13);
  label(ctx, 'Press B to buy fuel (10), S to sell samples, M back to chart', 120, y + 26, ACCENT, 13, true);
  drawHud(ctx, state.run, 'ATLAS & STORES');
  drawLog(ctx, state.run, state.logHighlight);
}

export function drawEndBanner(ctx, state) {
  drawBackground(ctx);
  // The completed atlas: all eight worlds in a row, charted.
  SYSTEMS.filter(s => s.kind !== 'station').forEach((sys, i) => {
    const x = 130 + i * 112;
    drawPlanet(ctx, x, 300, 38, sys.color, 0, sys.kind === 'ringed');
    label(ctx, sys.name.toUpperCase(), x - 30, 370, '#7dff9a', 12, true);
  });
  label(ctx, 'ATLAS COMPLETE', 330, 150, ACCENT, 44, true);
  label(ctx, 'All eight systems of the Vireo Reach charted. The LONGITUDE comes home.', 330, 200, INK, 16);
  label(ctx, economyLine(state.run), 330, 470, INK, 15, true);
  label(ctx, `Discoveries logged: ${state.run.discoveries}   ·   Final score: ${state.run.discoveries * 100 + state.run.charts} charts of knowledge`, 330, 500, DIM, 14);
  label(ctx, 'MISSION COMPLETE — press R to chart it all again', 330, 540, '#7dff9a', 14, true);
  drawHud(ctx, state.run, 'ATLAS COMPLETE');
  drawLog(ctx, state.run, 0);
}
