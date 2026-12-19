// Runs before src/main.js: picks the sheet size (tier) for this launch.
// Cells are 0.2 mm, so a smaller grid is a smaller sheet, not a coarser one (AC-08a).
//   ?size=low|mid|high   forces a tier (tests, --size); no benchmark
//   wc.tierManual        the player's own choice from the settings (localStorage); no benchmark
//   wc.tier              the tier the benchmark chose on this machine (JSON {tier, ratio, ...})
//   none of these, or ?bench=1  → start at low and benchmark (bench.js), then reload at the chosen tier
(() => {
  const SIZES = { low: { w: 512, h: 384 }, mid: { w: 768, h: 576 }, high: { w: 1024, h: 768 } };
  const q = new URLSearchParams(location.search);
  const read = k => { try { return localStorage.getItem(k); } catch { return null; } };
  const forced = SIZES[q.get('size')] ? q.get('size') : null;
  const manual = SIZES[read('wc.tierManual')] ? read('wc.tierManual') : null;
  let saved = null; try { saved = JSON.parse(read('wc.tier') ?? 'null'); } catch {}
  if (!saved || !SIZES[saved.tier]) saved = null;
  const verify = read('wc.tierVerify') === '1';   // the benchmark's pick is checked once at its own size
  let openPending = null; try { openPending = JSON.parse(read('wc.openPending') ?? 'null'); } catch {}
  if (openPending && !SIZES[openPending.tier]) openPending = null;   // (game.js opens the work and clears the key)
  const bench = !forced && !openPending && (q.get('bench') === '1' || (!manual && !saved));
  const tier = forced ?? openPending?.tier ?? (bench ? 'low' : (manual ?? saved.tier));
  window.__simSize = SIZES[tier];
  window.__gameConfig = {
    tier, SIZES, bench, verify: !forced && !openPending && !manual && !bench && verify, saved, openPending,
    source: forced ? 'url' : openPending ? 'open' : bench ? 'bench' : manual ? 'manual' : 'saved',
    lockstep: q.get('lockstep') === '1', paper: q.get('paper') ?? 'coldPress', seed: Number(q.get('seed') ?? 1),
    version: q.get('v') ?? 'dev',
  };
})();
