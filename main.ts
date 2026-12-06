// CHARTKEEPER — Atlas of the Vireo Reach. A space-exploration entry.
//
// Pitch: you are the chartkeeper of the MSV LONGITUDE, a lone survey skiff
// mapping the eight uncharted systems of the Vireo Reach. Fly the chart,
// scan each world, land the rover for samples, sell them at Anchorlight,
// and come home with a finished atlas before your fuel and nerve run out.
// Features: seeded procgen sector (8 named worlds, one station) · fuel
// economy where every leg is a decision · scan sweeps that reveal resources
// and log entries · rover surface runs with drift and grip · a discovery
// log that changes the next move (the Tarn lane) · upgrades (tank, scanner,
// rover grip) · a win condition: a full atlas plus 8 samples.
//
// This entrypoint hands the game in: it copies game/ and screenshots/ from
// beside this file to /output and writes /output/dossier.json with the
// vendored make.fun library, exactly as the kit's starter does. Outside the
// grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's own caps: only text_max_bytes shapes the bytes; the others
// refuse an entry the scorer would refuse (more than 4 screenshots or one
// over 256 KiB; more than 993 files in game/ or 48 MiB of game files).
const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  console.error('dossier failed:', err instanceof Error ? err.message : err);
  process.exit(1);
}
console.log('wrote', out);
