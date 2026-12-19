// Simulation core API (기획서 9.1절), engine-independent on the outside, Wet Edge
// (window.__sim) on the inside. The game UI only ever calls this module.

// Game paper presets: Wet Edge presets plus knob overrides. Dry sized paper pins a drop's
// edge so it barely spreads (Phase 0 spread.png); lower sizing and pinning let a drop bloom.
export const PAPERS = {
  hotPress: { base: 'hotPress', label: '세목', knobs: { sizing: 0.45, pinning: 0.2, capillarySpread: 0.1 } },
  coldPress: { base: 'coldPress', label: '중목', knobs: { sizing: 0.2, pinning: 0.08, capillarySpread: 0.2, paperRelief: 0.01 } },
  rough: { base: 'rough', label: '황목', knobs: { sizing: 0.18, pinning: 0.12, capillarySpread: 0.2, paperRelief: 0.05 } },
  // 10-31: two more. Cream = cold press on a warm toned sheet (the sim's 'cream' tone: colours sit warmer);
  // hanji = almost unsized, very absorbent paper: drops feather wide and soft, the ground for ink.
  cream: { base: 'coldPress', label: '크림색 종이', tone: 'cream', knobs: { sizing: 0.2, pinning: 0.08, capillarySpread: 0.2, paperRelief: 0.01 } },
  hanji: { base: 'rough', label: '한지', knobs: { sizing: 0.03, pinning: 0.03, capillarySpread: 0.4, paperRelief: 0.02 } },
};
// 먹 (sumi ink): a custom pigment built on Mars Black — deep, staining, hardly granulating, runs freely,
// so a drop on hanji feathers out like ink on rice paper. Added to the sim's paint box at init.
export const INK = { name: 'Sumi Ink', from: 'Mars Black', changes: { masstone: '#15130F', mid: '#4A463F', tint: '#9A948A', staining: 2.5, granulation: 0.1, flocculation: 0.1, mobility: 1, density: 1.1 } };
// Brush radius in cells (0.2 mm): a drop's physical size is the same on every sheet size.
export const DROP_SIZES = { small: 12, medium: 20, large: 30 };
// The 12-colour palette (names as in src/pigments.js).
export const PALETTE = [
  'Isoindolinone Yellow', 'Bismuth Vanadate Yellow', 'Pyrrole Scarlet', 'Quinacridone Rose',
  'Dioxazine Violet', 'French Ultramarine', 'Phthalo Blue (GS)', 'Phthalo Turquoise',
  'Phthalo Green', 'Perylene Green', 'Transparent Red Oxide', 'Raw Umber',
  'Sumi Ink',   // 먹: added to the paint box at init (INK)
];

const clamp01 = v => Math.min(1, Math.max(0, Number(v) || 0));

export async function createCore({ paper = 'coldPress', seed = 1, lockstep = false } = {}) {
  const S = await new Promise(resolve => {
    const t = setInterval(() => { if (window.__sim?.headless && window.__sim.path) { clearInterval(t); resolve(window.__sim); } }, 30);
  });
  const h = S.headless, V = S.values;
  const size = { w: window.__simSize?.w ?? 1024, h: window.__simSize?.h ?? 768 };
  // the ink pan (custom pigment); the box may already hold it from an earlier session
  try { S.pigments.get(INK.name); } catch { try { S.pigments.add(INK.from, INK.name, INK.changes); } catch (e) { console.warn('ink pigment', e); } }
  let queue = Promise.resolve();
  const serial = job => { const p = queue.then(job, job); queue = p.catch(() => {}); return p; };
  let currentPaper = paper, currentSeed = seed;
  // The input log (9.3절): every drop and dryer change with its sim time. Replayable through this
  // API in lockstep; saved with the work beside the exact snapshot.
  let log = [];
  const listeners = new Set();
  // Idle: once every cell is dry (surface water under wEps, fibre water under the dry line) and
  // the gum has set (bindTime of sim time since), nothing on the sheet moves, so the sim is paused:
  // an open window then costs almost no CPU instead of encoding 600 steps a second. Any input
  // (every logged event) resumes it at once. Checked every 2 s from a 7 MB readback; lockstep off.
  const idle = { paused: false, dryAt: null, lastInput: performance.now(), drying: false };
  const resume = () => { idle.lastInput = performance.now(); idle.dryAt = null; if (idle.paused) { idle.paused = false; try { S.act('pause', false); } catch (e) { console.warn(e); } } };
  const note = e => { const entry = { t: +S.time().toFixed(3), ...e }; log.push(entry); resume(); for (const fn of listeners) { try { fn(entry); } catch (err) { console.error(err); } } };
  async function idleCheck() {
    if (lockstep || idle.paused || idle.drying || performance.now() - idle.lastInput < 3000) return;
    const st = await S.stats();
    const dry = st.w.max <= (V.wEps ?? 0.004) && st.s.max < 0.25 * (V.dampThreshold ?? 0.05);
    if (!dry) { idle.dryAt = null; return; }
    const t = S.time();
    if (idle.dryAt === null) idle.dryAt = t;
    if (t - idle.dryAt >= (V.bindTime ?? 10) + 1) { idle.paused = true; S.act('pause', true); }
  }
  if (!lockstep) setInterval(() => idleCheck().catch(e => console.warn('idle check', e)), 2000);

  // onTop (12-17): the brush only tops a spot up to its water level, so on a spot still full from the last press a drop laid
  // next to nothing (fast presses on one spot: 263, 138, 62, 36, 28 ... of paint). Counted from the water already standing
  // there, every press lays its drop.
  const standing = async (x, y, r) => Math.min(3, (await S.sense(x, y, Math.max(3, r * 0.5))).water);
  const core = {
    size,
    sim: S,                 // escape hatch for tests; the UI must not use it
    values: V,
    paperKey: () => currentPaper,
    seed: () => currentSeed,
    log: () => log.map(e => ({ ...e })),
    on: fn => { listeners.add(fn); return () => listeners.delete(fn); },   // every logged event, as it happens
    // Restore a saved sheet (the sim's .wcpaint blob; must be this sheet's size). Carries on the
    // work's paper/seed/log so later drops append to the same history.
    openPainting(blob, { paper: key = currentPaper, seed: s = currentSeed, log: prior = [] } = {}) {
      return serial(async () => {
        window.__noAutosave = true;
        await S.open(blob);
        currentPaper = key; currentSeed = s; log = prior.map(e => ({ ...e }));
        note({ op: 'open' });
      });
    },
    pigments: () => PALETTE.map(name => { const r = S.pigments.get(name); return { name, masstone: r.masstone, tint: r.tint ?? r.masstone }; }),

    // A fresh sheet of a game paper preset, with a fixed seed (deterministic texture).
    // damp: 0..1 pre-wets the whole sheet (wet-in-wet: drops bloom wider and more unevenly;
    // measured 0.8 → 1.8× area, edge CV 0.065 vs 0.026 dry). Costs GPU time while it stays wet.
    async newPaper(key = currentPaper, paperSeed = seed, { damp = 0 } = {}) {
      const p = PAPERS[key] ?? PAPERS.coldPress;
      currentPaper = key; currentSeed = paperSeed;
      log = []; note({ op: 'paper', paper: key, seed: paperSeed });
      h.setPaper(p.base, paperSeed);
      Object.assign(V, p.knobs);
      h.setTone(p.tone ?? 'white');
      S.clear();
      if (damp > 0) { note({ op: 'dampen', level: clamp01(damp) }); const m = new Uint8Array(size.w * size.h).fill(1); await S.dampen(m, clamp01(damp), 0.03, 0); }
    },
    // Wet the sheet now (the "종이 적시기" button).
    dampen(level = 0.8) { note({ op: 'dampen', level: clamp01(level) }); const m = new Uint8Array(size.w * size.h).fill(1); return S.dampen(m, clamp01(level), 0.03, 0); },

    // inject: a drop of paint at grid cell (x, y). water, amount in [0,1]; size small|medium|large.
    // Returns when the brush has lifted (real time: ~0.2-1 s; the paint keeps moving after).
    inject({ x, y, pigment = PALETTE[5], water = 0.5, amount = 0.5, size: sz = 'medium', onTop = false }) {
      water = clamp01(water); amount = clamp01(amount);
      return serial(async () => {
        note({ op: 'inject', x: +x.toFixed(1), y: +y.toFixed(1), pigment, water: +water.toFixed(3), amount: +amount.toFixed(3), size: sz });
        h.setBrushPreset('mop');
        h.setBrush(pigment);   // a name, or a mix [[name, share], ...] (the masters' recipe brush: mixed as in a dish)
        V.brushRadius = typeof sz === 'number' ? sz : (DROP_SIZES[sz] ?? DROP_SIZES.medium);   // a number: that radius in cells (the masters fit a drop to its part)
        V.dipLoad = 0.2 + 0.8 * water;          // how much water the brush holds
        V.brushPigment = 0.04 + 0.7 * amount;   // how much pigment
        // A drop lands in 2..6 frames (<= 100 ms at 60 fps) so taps never queue up behind a
        // lingering brush: the resting brush gives up its load fast (lingerRate 2) and the
        // water level it lays rises with water (brushWater 0.4..1.0). Measured 768x576 coldPress:
        // water 0 -> 1152 cells, water 1 -> 5809 cells (the old 74-frame dab gave 4180).
        V.lingerRate = 2;
        V.brushWater = 0.4 + 0.6 * water + (onTop ? await standing(x, y, V.brushRadius) : 0);
        S.tool('paint');
        S.checkpoint();
        const frames = 2 + Math.round(4 * water);
        await S.path([[x, y, 1], [x, y, 1]], frames);
      });
    },
    // 들어올리기 (12-11, the masters): a thirsty brush (the sim's clean brush wrung out, Wetness 0) worked along points:
    // it drinks wet paint up and, firm, scrubs dried paint loose and takes it too, each pigment as its staining lets
    // (phthalos barely, earths and ultramarine readily). size: the brush's radius in cells; passes: how long it works.
    lift({ points, size = 12, passes = 1 }) {
      return serial(async () => {
        note({ op: 'lift', points: points.map(([x, y]) => [+x.toFixed(1), +y.toFixed(1)]), size, passes });
        h.setBrushPreset('round');
        S.tool('lift');   // the sim's own: the clean brush with Wetness right down (it sets dipLoad, so the knobs come after)
        V.brushRadius = size; V.dipLoad = 0; V.brushFirmness = 0.75; V.lingerRate = 2;
        S.checkpoint();
        // in short strokes, a fresh (wrung-out) brush each: a long one fills up and lays what it drank back down
        const pts = [points[0]];
        for (const p of points.slice(1)) if (Math.hypot(p[0] - pts[pts.length - 1][0], p[1] - pts[pts.length - 1][1]) >= 0.6 * size) pts.push(p);
        const segs = pts.length > 1 ? pts.slice(1).map((p, i) => [pts[i], p]) : [[pts[0], pts[0]]];
        for (let i = 0; i < passes; i++) for (const [a, b] of segs) { V.dipLoad = 0; await S.path([[a[0], a[1], 1], [b[0], b[1], 1]], 6); }
        S.tool('paint');
      });
    },
    // A drop of clean water (blooms on damp paint, rewets dry paint a little).
    dropWater({ x, y, water = 1, size: sz = 'medium', onTop = false }) {
      water = clamp01(water);
      return serial(async () => {
        note({ op: 'water', x: +x.toFixed(1), y: +y.toFixed(1), water: +water.toFixed(3), size: sz });
        h.setBrushPreset('mop');
        V.brushRadius = typeof sz === 'number' ? sz : (DROP_SIZES[sz] ?? DROP_SIZES.medium);   // a number: that radius in cells (the masters fit a drop to its part)
        V.dipLoad = 0.5 + 0.5 * water;
        V.lingerRate = 2;
        V.brushWater = 0.4 + 0.6 * water + (onTop ? await standing(x, y, V.brushRadius) : 0);
        S.tool('water');
        S.checkpoint();
        await S.path([[x, y, 1], [x, y, 1]], 2 + Math.round(4 * water));
        S.tool('paint');
      });
    },
    setDrying: on => { idle.drying = !!on; note({ op: 'dry', on: !!on }); return S.act('dry', !!on); },   // hair dryer held
    undo: () => serial(() => S.undo()),            // one step back (the last drop)
    clear: () => serial(() => { log = []; note({ op: 'clear' }); return S.clear(); }),
    time: () => S.time(),
    sense: (x, y, r = 6) => S.sense(x, y, r),      // { stage, water, ... } around a point
    stats: () => S.stats(),                        // sums of water / suspended / deposited
    read: () => S.read(),                          // Float32Array (w, g, d, s) per cell
    stateHashes: () => S.stateHashes(),
    lockstep: on => S.lockstep(on),
    wait: (seconds, opts) => S.wait(seconds, opts),
    paintingBlob: () => S.paintingBlob(),          // the sheet's exact state, gzip (.wcpaint)
    look: () => S.look('game'),                    // PNG of the sheet as rendered (W x H)
    stages: S.stages,
    whenIdle: () => queue,                         // resolves once queued drops/opens have finished
    // the player is at work: wakes a sheet that was paused for being dry (12-17: only drops did, so a tool, a tilt or a blow on a
    // dry sheet did nothing that could be seen until the next drop)
    touch: () => resume(),
    idle: () => ({ paused: idle.paused, dryAt: idle.dryAt, sinceInputMs: Math.round(performance.now() - idle.lastInput) }),
  };
  if (lockstep) S.lockstep(true);
  window.__noAutosave = true;   // the sim's own 20 s autosave (a full snapshot, gzipped) is off; works.js saves on demand
  // Undo keeps full GPU snapshots (272 B/cell: 214 MB each at 1024x768). The game undoes one
  // drop, so keep the minimum the sim allows (3) rather than its default 5.
  V.undoDepth = 3;
  // A drop is a pipette, not a brush: it never takes pigment off the paper. With the sim default
  // (brushPickup 0.1) a clean-water dab on wet paint lifted 4.4% of the pigment into the "brush"
  // (measured; and wet-edge's conserve probe reads 0.934 for the same reason), and carryKeep would
  // lay 20% of that under the next drop. With 0 the sheet conserves pigment exactly (1.000).
  V.brushPickup = 0;
  // Gum arabic sets over bindTime seconds after a cell dries; until then dried paint rewets
  // like fresh paint (a water drop on just-dried paint moved 36% of its pigment; on set paint
  // 0.5%). The sim default is 60 s, so paint the status line already calls "마름" would keep
  // dissolving for a minute. 10 s makes "마름" mean set, and a rim that flickers dry between
  // drops still barely sets. Bloom rings on damp paint are unchanged (tests/probes/bloom.mjs).
  V.bindTime = 10;
  core.newPaper(paper, seed);
  return core;
}
