// scan.js — the survey scan: a sweep that answers, then a reveal.
// One job: run a scan to completion and say what it found. No drawing, no input.

export function newScan(sys, fast) {
  return {
    sys,
    progress: 0,                    // 0..1
    done: false,
    sweep: 0,                       // sweeps completed
    rate: fast ? 0.55 : 0.28,       // progress per second; deep scanner is one pass
  };
}

// Advance the scan by dt seconds. Returns 'done' once, 'sweep' each pass, else null.
export function scanStep(scan, dt) {
  if (scan.done) return null;
  const before = scan.progress;
  scan.progress = Math.min(1, scan.progress + scan.rate * dt / 1000);
  if (scan.progress >= 1) {
    scan.done = true;
    return 'done';
  }
  if (Math.floor(before * 2) !== Math.floor(scan.progress * 2)) {
    scan.sweep += 1;
    return 'sweep';
  }
  return null;
}

export function scanReveal(scan) {
  const sys = scan.sys;
  return {
    title: `${sys.name} — ${sys.kind} world`,
    lines: [
      sys.blurb,
      `Resource: ${sys.resource} — ${sys.samples} sites on the surface.`,
      `Charts for the atlas: +${sys.charts}.`,
    ],
  };
}
