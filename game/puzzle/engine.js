// Puzzle engine: a board of wet channels cut out of masking fluid, played in MOVES. Nothing moves between
// moves (the sim is held in lockstep), and a move always steps the same simulated time, so the same moves
// give the same sheet and a player can think as long as they like.
// Moves (arrays, also what tests and the solver use):
//   ['drop', wellIndex, pigment]      one drop of paint in a well
//   ['tilt', 'L'|'R'|'U'|'D']         tip the board: the water runs that way until it pools
//   ['tape', gateIndex]               put tape on a gate, or peel it off
//   ['blow', x, y, degrees]           a straw: push the water near (x, y) one way
//   ['alcohol', x, y]                 a drop of alcohol: paint flees outward from it
//   ['salt', x, y]                    salt drinks up water and paint around it
//   ['dry']                           hair dryer: everything on the sheet is fixed where it is
//   ['mist']                          water spray: the channels are wet again
import { PAPERS } from '../core.js';
import { deltaE2000, parseRGB } from './color.js';

export const BOARD = { w: 512, h: 384 };
// Paper for puzzles: a plate that holds its water (nothing soaks in or dries between moves) and paint that
// travels instead of settling. Measured in tests/probes/flow.mjs.
export const KNOBS = { sizing: 1, pinning: 0, absorption: 0, evaporation: 0, paperEvaporation: 0, edgeEvaporation: 0, capillarySpread: 0, bodyHold: 0, density: 0.002, staining: 0.1, granulation: 0.1, flocculation: 0, dragDepth: 0.006, paperRelief: 0.003, bindTime: 0.2, jamLo: 60, jamHi: 120, packLo: 3, packHi: 6, settleDepth: 0, rewetLift: 0, thickRewet: 0, soakRewet: 0 };
export const FEEL = {
  film: 0.06,
  drop: { water: 1, amount: 0.6, size: 'medium', rest: 0.25 },
  tilt: { g: 0.05, sec: 3, rest: 0.25 },
  blow: { a: 0.09, r: 60, sec: 1.1, rest: 0.5 },
  alcohol: { a: 0.09, r: 46, sec: 0.9, rest: 0.4 },
  salt: { r: 62, keep: 0.06, sec: 0.4 },
  dry: { sec: 4 },
  mist: { film: 0.06, sec: 0.3 },
};
export const PASS_DE = 9;      // a goal's colour counts as matched at this CIEDE2000 or less
export const TOOLS = ['tape', 'blow', 'alcohol', 'salt', 'dry', 'mist'];
const DIRS = { L: [-1, 0], R: [1, 0], U: [0, -1], D: [0, 1] };
const { w: W, h: H } = BOARD;
const WELL_R = 30;

// shapes in board cells: {r:[x,y,w,h,radius]} {e:[cx,cy,rx,ry,deg]} {c:[cx,cy,r]} {l:[x0,y0,x1,y1,...,width]} {p:'svg path'}
export function trace(g, s) {
  g.beginPath();
  if (s.r) { const [x, y, w, h, rad = 12] = s.r; g.roundRect(x, y, w, h, rad); g.fill(); }
  else if (s.e) { const [cx, cy, rx, ry, deg = 0] = s.e; g.ellipse(cx, cy, rx, ry, deg * Math.PI / 180, 0, 2 * Math.PI); g.fill(); }
  else if (s.c) { const [cx, cy, r] = s.c; g.arc(cx, cy, r, 0, 2 * Math.PI); g.fill(); }
  else if (s.l) {
    const pts = s.l.slice(0, -1);
    g.lineWidth = s.l.at(-1); g.lineCap = 'round'; g.lineJoin = 'round';
    g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
    g.stroke();
  } else if (s.p) g.fill(new Path2D(s.p));
}
export function raster(shapes) {
  const cv = new OffscreenCanvas(W, H), g = cv.getContext('2d', { willReadFrequently: true });
  g.fillStyle = g.strokeStyle = '#000';
  for (const s of shapes) trace(g, s);
  const px = g.getImageData(0, 0, W, H).data, m = new Uint8Array(W * H);
  for (let c = 0; c < m.length; c++) m[c] = px[c * 4 + 3] > 127 ? 1 : 0;
  return m;
}
const and = (a, b) => a.map((v, i) => v & b[i]);
const total = o => Object.values(o).reduce((a, b) => a + b, 0);

// needs: { levelId: [amount per goal] } (puzzle/needs.json, measured from each level's own solution).
// frame: { next(): Promise, slice } on the page, so the player sees a move run; null = as fast as it goes.
export async function createEngine({ core, needs = {}, frame = null }) {
  const S = core.sim, P = S.puzzle, V = S.values;
  core.lockstep(true);
  P.noHistory();
  let level = null, m = null, st = null, history = [], busy = false;
  const listeners = new Set();
  const emit = (e, d) => { for (const fn of listeners) fn(e, d); };
  const run = async (sec, opts) => {
    if (!frame) return S.wait(sec, opts);
    const n = Math.max(1, Math.round(sec * 60)), k = frame.slice ?? 2;
    for (let i = 0; i < n; i += k) { await S.wait(Math.min(k, n - i) / 60, opts); await frame.next(); }
  };
  const closed = () => {
    const c = new Uint8Array(W * H);
    for (let i = 0; i < c.length; i++) c[i] = m.open[i] ? 0 : 1;
    st.taped.forEach((on, g) => { if (on) for (let i = 0; i < c.length; i++) if (m.gates[g][i]) c[i] = 1; });
    return c;
  };
  const openNow = () => { const c = closed(); return c.map(v => 1 - v); };
  const fresh = lv => ({ moves: 0, taped: (lv.gates ?? []).map(g => !!g.on), left: { ...lv.paints }, tools: { ...lv.tools }, list: [], goals: [], clear: false });

  async function measure() {
    const r = await P.regions(m.goals);
    st.goals = level.goals.map((g, i) => {
      const amount = total(r[i].amounts), now = amount > 4 ? P.mix(Object.entries(r[i].amounts)) : null;
      if (g.clean) return { clean: true, amount, now, fill: 1, dE: 0, ok: amount <= (g.max ?? 12) };
      const need = needs[level.id]?.[i] ?? g.need ?? 0;
      const dE = now ? deltaE2000(parseRGB(now), parseRGB(m.targets[i])) : 100;
      return { amount, need, fill: need ? Math.min(1, amount / need) : 0, dE, now, target: m.targets[i], parts: r[i].amounts, ok: need > 0 && amount >= need && dE <= (g.dE ?? PASS_DE) };
    });
    st.clear = st.goals.every(g => g.ok);
    return st.goals;
  }
  const dropHistory = () => { for (const h of history) P.free(h.snap); history = []; };
  async function load(lv) {
    level = lv; dropHistory();
    const wells = lv.wells.map(s => ({ c: [...s, WELL_R] }));
    const open = raster([...lv.open, ...lv.goals.flatMap(g => g.shapes), ...wells]);
    m = { open, goals: lv.goals.map(g => and(raster(g.shapes), open)), gates: (lv.gates ?? []).map(g => and(raster([{ r: [...g.r, 0] }]), open)), targets: lv.goals.map(g => (g.mix ? P.mix(g.mix) : null)) };
    return reset();
  }
  async function reset() {
    dropHistory();
    st = fresh(level);
    Object.assign(V, { tiltX: 0, tiltY: 0, windR: 0, windX: 0, windY: 0, windRad: 0 });
    await core.newPaper('hotPress', level.seed ?? 7);
    Object.assign(V, PAPERS.hotPress.knobs, KNOBS);
    P.noHistory();
    await P.setMask(closed());
    await P.wet(openNow(), level.film ?? FEEL.film);
    for (const [, [x, y], pigment] of level.pre ?? []) { await core.inject({ x, y, pigment, water: FEEL.drop.water, amount: 0.35, size: 'small' }); }   // what was spilled before the player came
    Object.assign(V, KNOBS);
    await S.wait(0.3);
    await measure();
    emit('load', st);
    return st;
  }
  // can this move be made now? (null = yes, else a reason key)
  function refuse([op, a, b]) {
    if (op === 'drop') return !(st.left[b] > 0) ? 'noPaint' : !level.wells[a] ? 'notWell' : null;
    if (op === 'tilt') return DIRS[a] && (level.tilt ?? 'LRUD').includes(a) ? null : 'noTool';
    if (op === 'tape') return !m.gates[a] ? 'notGate' : st.taped[a] || st.tools.tape > 0 ? null : 'noTool';
    return st.tools[op] > 0 ? null : 'noTool';
  }
  const ops = {
    async drop(a, b) {
      const [x, y] = level.wells[a], k = st.list.filter(q => q[0] === 'drop' && q[1] === a).length, f = FEEL.drop;
      await core.inject({ x: x + [0, 7, -7, 0, 0][k % 5], y: y + [0, 0, 0, 7, -7][k % 5], pigment: b, water: f.water, amount: f.amount, size: f.size });
      await run(f.rest); st.left[b]--;
    },
    async tilt(a) {
      const [x, y] = DIRS[a], f = FEEL.tilt;
      V.tiltX = x * f.g; V.tiltY = y * f.g; emit('tilting', a);
      await run(f.sec);
      V.tiltX = V.tiltY = 0; emit('tilting', null);
      await run(f.rest);
    },
    async tape(a) {
      st.taped[a] = !st.taped[a];
      st.tools.tape = (st.tools.tape ?? 0) + (st.taped[a] ? -1 : 1);
      await P.setMask(closed());
      if (!st.taped[a]) await P.wet(m.gates[a], 0.03);
      await run(0.1);
    },
    async blow(x, y, deg) {
      const f = FEEL.blow, r = deg * Math.PI / 180;
      Object.assign(V, { windPX: x, windPY: y, windR: f.r, windX: Math.cos(r) * f.a, windY: Math.sin(r) * f.a, windRad: 0 });
      await run(f.sec);
      Object.assign(V, { windR: 0, windX: 0, windY: 0 });
      await run(f.rest); st.tools.blow--;
    },
    async alcohol(x, y) {
      const f = FEEL.alcohol;
      Object.assign(V, { windPX: x, windPY: y, windR: f.r, windX: 0, windY: 0, windRad: f.a });
      await run(f.sec);
      Object.assign(V, { windR: 0, windRad: 0 });
      await run(f.rest); st.tools.alcohol--;
    },
    async salt(x, y) {
      const f = FEEL.salt, keep = new Float32Array(W * H).fill(1);
      let s = (Math.round(x) * 73856093) ^ (Math.round(y) * 19349663);   // same spot, same crystals
      const rnd = () => { s = (Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9) | 0; return (s >>> 0) / 4294967296; };
      for (let j = Math.max(0, Math.floor(y - f.r)); j < Math.min(H, y + f.r); j++) for (let i = Math.max(0, Math.floor(x - f.r)); i < Math.min(W, x + f.r); i++) {
        const d = Math.hypot(i - x, j - y) / f.r;
        if (d < 1) keep[j * W + i] = d < 0.82 ? f.keep : f.keep + (1 - f.keep) * ((d - 0.82) / 0.18) * (0.5 + 0.5 * rnd());
      }
      await P.soak(keep);
      await run(f.sec); st.tools.salt--;
    },
    async dry() {
      Object.assign(V, { evaporation: 0.00012, paperEvaporation: 0.00057 }); emit('drying', true);
      await run(FEEL.dry.sec, { dry: true });
      Object.assign(V, { evaporation: 0, paperEvaporation: 0 }); emit('drying', false);
      st.tools.dry--;
    },
    async mist() { await P.wet(openNow(), FEEL.mist.film); await run(FEEL.mist.sec); st.tools.mist--; },
  };
  const copySt = s => ({ ...s, taped: [...s.taped], left: { ...s.left }, tools: { ...s.tools }, list: [...s.list] });
  async function apply(mv) {
    if (busy) return { ok: false, why: 'busy' };
    const why = refuse(mv); if (why) return { ok: false, why };
    busy = true;
    try {
      history.push({ snap: P.snap(), st: copySt(st) });
      while (history.length > 10) P.free(history.shift().snap);   // ten moves back
      emit('move', mv);
      await ops[mv[0]](...mv.slice(1));
      st.list.push(mv); st.moves++;
      await measure();
      emit('done', st);
      return { ok: true, clear: st.clear, goals: st.goals };
    } finally { busy = false; }
  }
  async function undo() {
    if (busy || !history.length) return false;
    const h = history.pop();
    await P.restore(h.snap); P.free(h.snap); st = h.st;
    emit('load', st);
    return true;
  }
  return {
    load, reset, apply, undo, refuse, run,
    on: fn => { listeners.add(fn); return () => listeners.delete(fn); },
    state: () => st, level: () => level, masks: () => m, busy: () => busy, canUndo: () => history.length > 0,
    // for the solver
    snap: () => ({ snap: P.snap(), st: copySt(st) }),
    restore: async h => { await P.restore(h.snap); st = copySt(h.st); },
    free: h => P.free(h.snap), forget: dropHistory,
    // the picture without its masking fluid
    peel: async () => { await P.setMask(new Uint8Array(W * H)); await S.wait(0.05); },
  };
}
// stars: cleared = 1, within par + 2 = 2, within par = 3
export const starsFor = (moves, par) => (moves <= par ? 3 : moves <= par + 2 ? 2 : 1);
