// Auto tier: how fast does this machine run the sheet when all of it is wet?
// Phase 0 showed the sim's cost is per wet cell (and the "종이 적시기" button wets the whole
// sheet), so the worst case is the whole sheet wet. We wet it, let the real-time loop run for a
// moment in lockstep, and compare simulated seconds against wall seconds: 1.0 = real time. The cost scales
// with the cell count, so one measurement at the small sheet predicts the others; the pick is
// verified once at its own size on the next load (config.js, game.js).
const ORDER = ['low', 'mid', 'high'];
export const NEED = 1.2;      // predicted speed ratio a tier must reach (headroom for UI and drops)
export const KEEP = 1.0;      // measured at its own size: below this, step down one tier

export async function measureSpeed(core, simSeconds = 0.5) {
  await core.dampen(1.0);
  await new Promise(r => setTimeout(r, 300));          // the dampening settles
  // Lockstep: the sim steps as fast as the GPU goes (the live loop never runs ahead of real
  // time, so measuring it would saturate at 1.0 and hide the headroom). 300 steps = 0.5 s of sim.
  core.lockstep(true);
  const t0 = performance.now();
  await core.wait(simSeconds);
  const wall = (performance.now() - t0) / 1000;
  core.lockstep(false);
  // Then the live loop for a moment: the frame rate while the whole sheet is wet.
  const t1 = performance.now(); let frames = 0;
  await new Promise(r => { const tick = () => { frames++; if (performance.now() - t1 >= 700) r(); else requestAnimationFrame(tick); }; requestAnimationFrame(tick); });
  return { ratio: +(simSeconds / wall).toFixed(3), fps: +(frames / ((performance.now() - t1) / 1000)).toFixed(1), wall: +wall.toFixed(3) };
}

// The largest tier whose predicted ratio (cells scale the cost) reaches NEED; never below low.
export function chooseTier(ratio, measuredAt, SIZES) {
  const cells = t => SIZES[t].w * SIZES[t].h;
  let pick = 'low';
  const predicted = {};
  for (const t of ORDER) { predicted[t] = +(ratio * cells(measuredAt) / cells(t)).toFixed(3); if (predicted[t] >= NEED) pick = t; }
  return { pick, predicted };
}

export const lower = t => ORDER[Math.max(0, ORDER.indexOf(t) - 1)];

const write = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch {} };
export function saveTier(tier, info) { write('wc.tier', JSON.stringify({ tier, at: new Date().toISOString(), ...info })); }
export function setVerify(on) { write('wc.tierVerify', on ? '1' : null); }
export function setManual(tier) { write('wc.tierManual', tier); }
export function resetTier() { write('wc.tier', null); write('wc.tierManual', null); write('wc.tierVerify', null); }
