// 명화 퍼즐 (12-10): colour a public-domain painting with real watercolour. Each region of the painting is a
// field cut out of masking fluid; paint, water and every tool are unlimited, in real time. The score is what
// the sheet shows: each region's colour (as rendered, once dry) against the painting's colour there, and how
// much of it is covered. A finished painting goes to the player's museum (museum.html).
import { createCore, PAPERS, DROP_SIZES } from '../core.js';
import { createSound } from '../sound.js';
import { t, apply as applyI18n, setLang, getLang, onLang, LANGS } from '../i18n.js';
import { downloadBlob } from '../works.js';
import { createTimelapse } from '../timelapse.js';
import { deltaE2000, linearToLab, srgbToLinear } from '../puzzle/color.js';
import { gallery, progress, HANG, hangs } from './store.js';

const $ = id => document.getElementById(id);
import { lineCanvas, cropOriginal } from './lines.js';
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const q = new URLSearchParams(location.search), S2 = window.__mastersScale ?? 2;
// 12-19 난이도: how many parts, and how many of them need two paints mixed (their hint's recipe). Easiest first in the list;
// nothing is locked (every painting can be opened at once).
const hard = p => p.regions.length + 12 * p.regions.filter(g => g.hint && new Set(g.hint.seq).size > 1).length / p.regions.length;
export const level = p => (hard(p) < 25 ? 1 : hard(p) < 32 ? 2 : 3);
const PAINTINGS = (await (await fetch('./masters/paintings.json')).json()).map((p, i) => ({ p, i })).sort((a, b) => hard(a.p) - hard(b.p) || a.i - b.i).map(o => o.p);
const lang = () => getLang();
const tr = o => o?.[lang()] ?? (lang() === 'zh' ? o?.['zh-TW'] : undefined) ?? o?.en ?? o?.ko ?? '';
// 원본과의 싱크율 (12-10, colour only since 12-11): each part's colour on the finished sheet (seams filled) against
// the painting's colour in that part (scripts/make-refs.mjs: a trimmed CIELAB mean of the painting there). A part's
// colour is the mean (CIELAB) of all its cells, painted or not, so how the colour got there does not matter: salt
// speckles, alcohol blooms, tilted runs, blown edges and granulation are free, only the colour they add up to counts.
// A part left half bare is paler for it, so covering it still matters. Its CIEDE2000 difference d from the painting's
// colour gives a likeness s(d) = 1 / (1 + (d / SYNC_D)^2) (d 2 → 98%, 5 → 90%, 10 → 69%, 20 → 36%).
// 0% is the blank sheet (12-10, "0%로 보정"): when a painting opens, the bare sheet is measured once (b per part), and
// sync = Σ a(s − b) / Σ a(1 − b) over the parts, a = the part's area: how much of what could be gained over bare paper
// was gained. A part whose colour is the paper's already counts for little; painting it wrong can still lose. Floored at 0.
export const SYNC_D = 15;
export const likeness = d => 1 / (1 + (d / SYNC_D) * (d / SYNC_D));
const PAINTED = 0.7;      // from this much of both its sides, the line between two parts is gone
const COVER = 0.85;      // a region counts as painted when this much of it is
const REGION_OK = 85;    // a region's sync from which it gets its tick
export const HINTS = 3;  // hints a painting gives (kept per painting: a revealed one stays revealed)
applyI18n();
{ const intro = () => { $('mIntro').textContent = t('ms.intro', { hang: HANG }); }; intro(); onLang(intro); }
window.__game = { ready: false, autosave: async () => true };
{ const err = $('error'); new MutationObserver(() => { const m = err.textContent.trim(); if (m) { $('fatalMsg').textContent = m; $('fatal').classList.add('on'); $('loading').classList.add('hide'); } }).observe(err, { childList: true, subtree: true, characterData: true }); }
// no WebGPU (a plain browser without it, 12-19 web build): the sheet would wait forever, so say so instead
if (q.get('p')) {
  const noGpu = m => { if ($('fatal').classList.contains('on')) return; $('fatalMsg').textContent = m; $('fatal').classList.add('on'); $('loading').classList.add('hide'); };
  if (!navigator.gpu) noGpu(t('fatal.noWebGPU'));
  else navigator.gpu.requestAdapter().then(a => { if (!a) noGpu(t('fatal.noAdapter')); }).catch(e => noGpu(String(e)));
}

// ---------------------------------------------------------------- the list
const done = (await gallery.all()).filter(hangs);   // only what hangs counts as finished
const best = Object.fromEntries(done.map(w => [w.id, w]));
// the list is a wall of framed pictures: a finished one in colour, the others as line drawings (made as they come into
// view, kept for the next showList), with the original's colours while pointed at
const drawn = new Map(), wanted = new Map(); let drawing = false;
const seen = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) { seen.unobserve(e.target); wanted.set(e.target, PAINTINGS.find(p => p.id === e.target.dataset.lines)); } drawNext(); }, { rootMargin: '300px' });
async function drawNext() {
  if (drawing) return; drawing = true;
  for (const [box, p] of wanted) { wanted.delete(box); if (!box.isConnected) continue; try { if (!drawn.has(p.id)) drawn.set(p.id, await lineCanvas(p, 320, [22, 22, 22], 160)); box.prepend(drawn.get(p.id)); } catch (e) { console.warn('line drawing', p.id, e); } }
  drawing = false; if (wanted.size) drawNext();
}
function showList() {
  const box = $('mList'); box.replaceChildren();
  let syncSum = 0, doneN = 0;
  for (const p of PAINTINGS) {
    const w = best[p.id]; if (w) { syncSum += w.sync ?? 0; doneN++; }
    const going = progress.index()[p.id];
    const b = el('button', { type: 'button', className: 'mcard' + (w ? ' done' : '') + (going ? ' going' : '') });
    b.dataset.id = p.id;
    const img = el('span', { className: 'pic' });
    const ar = p.frame[2] / p.frame[3], art = el('span', { className: 'art ' + (ar > 0.75 ? 'wide' : 'tall') }); art.style.setProperty('--ar', ar); img.append(art);
    if (w) art.append(el('img', { src: w.thumb, alt: '' })); else { img.classList.add('ghost'); const o = el('i'); art.append(o); b.addEventListener('pointerenter', () => cropOriginal(o, p), { once: true }); b.addEventListener('focus', () => cropOriginal(o, p), { once: true }); art.dataset.lines = p.id; seen.observe(art); }
    b.append(img, el('span', { className: 'nm', textContent: tr(p.title) }), el('span', { className: 'by', textContent: `${tr(p.artist)}, ${p.year}` }),
      el('span', { className: 'lv lv' + level(p), textContent: t('ms.lv.' + level(p)) }), el('span', { className: 'st', textContent: going ? t('ms.inProgress', { p: going.sync ?? 0 }) : w ? (w.sync != null ? t('mu.sync', { p: w.sync }) : '') : t('ms.regions', { n: p.regions.length }) }));
    b.onclick = () => open(p.id);
    box.append(b);
  }
  const last = progress.latest(), lp = PAINTINGS.find(x => x.id === last);
  $('mResume').hidden = !lp; if (lp) { $('mResume').textContent = t('ms.continue', { title: tr(lp.title) }); $('mResume').onclick = () => open(lp.id); }
  $('mStars').textContent = t('ms.listSum', { n: doneN, total: PAINTINGS.length, p: doneN ? Math.round(syncSum / doneN) : 0 });
  document.body.classList.add('listing');
}
const open = id => { const p = PAINTINGS.find(x => x.id === id); location.href = `./masters.html?p=${id}&fw=${p.frame[2]}&fh=${p.frame[3]}${q.get('lang') ? '&lang=' + q.get('lang') : ''}${q.get('scale') ? '&scale=' + q.get('scale') : ''}${q.get('lockstep') ? '&lockstep=1' : ''}`; };
$('mHome').onclick = $('mHome2').onclick = () => { location.href = './index.html'; };
$('mMuseum').onclick = $('mMuseum2').onclick = () => { location.href = './museum.html'; };
for (const [k, v] of Object.entries(LANGS)) $('langSel').append(el('option', { value: k, textContent: v }));
$('langSel').value = getLang(); $('langSel').onchange = () => setLang($('langSel').value);

const painting = PAINTINGS.find(p => p.id === q.get('p'));
if (!painting) {
  showList(); onLang(showList);
  $('loading').classList.add('hide'); window.__game.ready = true;
} else await play(painting);

// The design map (384 x 512, red = region) to the sheet's cells with smooth borders: every label (each region, the
// ink) is cut from its own layer, scaled with smoothing, where it covers more than half a cell.
async function smoothMap(img, [fx, fy, fw, fh], W, H) {
  const src = new OffscreenCanvas(fw, fh), sg = src.getContext('2d', { willReadFrequently: true });
  sg.drawImage(img, fx, fy, fw, fh, 0, 0, fw, fh);
  const sp = sg.getImageData(0, 0, fw, fh).data, labels = new Set();
  for (let c = 0; c < fw * fh; c++) if (sp[c * 4 + 3] > 0 && sp[c * 4]) labels.add(sp[c * 4]);
  const out = new Uint8Array(W * H), cover = new Float32Array(W * H);
  const one = new OffscreenCanvas(fw, fh), og1 = one.getContext('2d'), big = new OffscreenCanvas(W, H), bg = big.getContext('2d', { willReadFrequently: true });
  bg.imageSmoothingEnabled = true; bg.imageSmoothingQuality = 'high';
  for (const k of labels) {
    const d = og1.createImageData(fw, fh);
    for (let c = 0; c < fw * fh; c++) if (sp[c * 4 + 3] > 0 && sp[c * 4] === k) d.data[c * 4 + 3] = 255;
    og1.putImageData(d, 0, 0); bg.clearRect(0, 0, W, H); bg.drawImage(one, 0, 0, W, H);
    const a = bg.getImageData(0, 0, W, H).data;
    for (let c = 0; c < W * H; c++) { const v = a[c * 4 + 3]; if (v > 127 && v > cover[c]) { cover[c] = v; out[c] = k; } }
  }
  return out;
}

async function exactMap(img, W, H) {
  const c = new OffscreenCanvas(W, H), g = c.getContext('2d', { willReadFrequently: true });
  g.imageSmoothingEnabled = false; g.drawImage(img, 0, 0, W, H);
  const d = g.getImageData(0, 0, W, H).data, out = new Uint8Array(W * H);
  for (let i = 0; i < out.length; i++) out[i] = d[i * 4 + 3] > 0 ? d[i * 4] : 0;
  return out;
}

function toast(text, ms = 3200) { const b = $('toast'); if (!b) return; b.textContent = text; b.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => b.classList.remove('on'), ms); }

// ---------------------------------------------------------------- one painting
async function play(P) {
  document.body.classList.remove('listing');
  const lockstep = q.get('lockstep') === '1';
  const core = await createCore({ paper: 'coldPress', seed: 11, lockstep });
  const sim = core.sim, V = core.values, Z = sim.puzzle, W = core.size.w, H = core.size.h;
  const sound = createSound({ core });
  window.addEventListener('pointerdown', () => sound.ensure(), { capture: true });
  // ---- the map: region number per cell (0 paper / white line, 255 ink), sampled from the 384 x 512 design map
  const mapImg = await createImageBitmap(await (await fetch(`./masters/maps/${P.id}${P.hd ? '.hd' : ''}.png`)).blob());
  const mc = new OffscreenCanvas(W, H), mg = mc.getContext('2d', { willReadFrequently: true });
  const [fx, fy, fw, fh] = P.frame;
  // detailed maps (scripts/make-maps.mjs) are made at the sheet's own size (two cells a unit); the mobile ones are scaled up
  const region = P.hd ? await exactMap(mapImg, W, H) : await smoothMap(mapImg, P.frame, W, H);
  const N = P.regions.length, masks = P.regions.map((_, k) => region.map(v => (v === k + 1 ? 1 : 0)));
  const area = masks.map(m => m.reduce((a, b) => a + b, 0)), total = area.reduce((a, b) => a + b, 0);
  // how deep each cell sits inside its own part (cells to the nearest other label): a drop must not reach across a seam
  const depth = new Float32Array(W * H);
  { const BIG = 1e9; for (let c = 0; c < W * H; c++) depth[c] = region[c] >= 1 && region[c] <= N ? BIG : 0;
    const same = (c, j) => region[j] === region[c];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const c = y * W + x; if (!depth[c]) continue; let d = depth[c];
      d = Math.min(d, x > 0 && same(c, c - 1) ? depth[c - 1] + 1 : 1, y > 0 && same(c, c - W) ? depth[c - W] + 1 : 1, x > 0 && y > 0 && same(c, c - W - 1) ? depth[c - W - 1] + 1.414 : 1.414, x < W - 1 && y > 0 && same(c, c - W + 1) ? depth[c - W + 1] + 1.414 : 1.414); depth[c] = d; }
    for (let y = H - 1; y >= 0; y--) for (let x = W - 1; x >= 0; x--) { const c = y * W + x; if (!depth[c]) continue; let d = depth[c];
      d = Math.min(d, x < W - 1 && same(c, c + 1) ? depth[c + 1] + 1 : 1, y < H - 1 && same(c, c + W) ? depth[c + W] + 1 : 1, x < W - 1 && y < H - 1 && same(c, c + W + 1) ? depth[c + W + 1] + 1.414 : 1.414, x > 0 && y < H - 1 && same(c, c + W - 1) ? depth[c + W - 1] + 1.414 : 1.414); depth[c] = d; } }
  // where a drop meant for (x, y) really lands: inside the part under it (or the nearest part, off a seam), rolled
  // inward until its whole footprint fits, and made smaller in a part too narrow for it. Returns [x, y, radius] or null.
  function settle(x, y, size) {
    const R = typeof size === 'number' ? size : DROP_SIZES[size] ?? DROP_SIZES.medium;
    let cx = Math.round(x), cy = Math.round(y), c0 = cy * W + cx;
    if (cx < 0 || cy < 0 || cx >= W || cy >= H) return null;
    let k = region[c0];
    if (!(k >= 1 && k <= N)) {   // on a seam, a line or paper: the nearest part within a few cells
      let best = null; for (let dy = -6; dy <= 6; dy++) for (let dx = -6; dx <= 6; dx++) { const xx = cx + dx, yy = cy + dy; if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue; const v = region[yy * W + xx]; if (v >= 1 && v <= N) { const d = dx * dx + dy * dy; if (!best || d < best[0]) best = [d, xx, yy]; } }
      if (!best) return null; cx = best[1]; cy = best[2]; c0 = cy * W + cx; k = region[c0];
    }
    if (depth[c0] >= R) return [cx, cy, R];
    // the nearest cell of the same part deep enough for this drop; failing that, the deepest one near and a smaller drop
    const S = Math.ceil(R * 2.2); let fit = null, deep = null;
    for (let dy = -S; dy <= S; dy++) for (let dx = -S; dx <= S; dx++) {
      const xx = cx + dx, yy = cy + dy; if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue; const j = yy * W + xx; if (region[j] !== k) continue;
      const d2 = dx * dx + dy * dy, dp = depth[j];
      if (dp >= R && (!fit || d2 < fit[0])) fit = [d2, xx, yy];
      if (!deep || dp > deep[0] || (dp === deep[0] && d2 < deep[1])) deep = [dp, d2, xx, yy];
    }
    if (fit) return [fit[1], fit[2], R];
    return [deep[2], deep[3], Math.max(3, Math.floor(deep[0]))];
  }
  const refs = P.regions.map(r => linearToLab(hexLin(r.ref)));
  function hexLin(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(srgbToLinear); }
  // the masking fluid: everything that is not a region (white lines, paper, ink); tape adds to it
  const base = region.map(v => (v >= 1 && v <= N ? 0 : 1));
  let tape = new Uint8Array(W * H);
  const fluid = () => base.map((v, i) => v | tape[i]);
  await core.newPaper('coldPress', 11);
  Object.assign(V, PAPERS.coldPress.knobs);
  await Z.setMask(fluid());
  sim.checkpoint();
  // ---- the overlay: ink lines (printed), region numbers, the region under the pointer, tools
  const ov = $('mOver'), og = ov.getContext('2d'); const OS = Math.max(1, Math.round(1400 / Math.max(W, H)));
  ov.width = W * OS; ov.height = H * OS;
  // 칸 나누는 선 (12-10 dotted, 12-17 solid): the seams between the parts. A line stays, clear and dark, until the parts on both
  // its sides are painted; then it is covered with the paint beside it, so a painted sheet shows no lines at all (the seam
  // itself is masked, bare paper: not drawn over, it would be a white line). Redrawn after each measure. Looks only: the sync
  // is measured on the sheet, not on this.
  const seams = []; for (let c = 0; c < W * H; c++) if (region[c] === 254) seams.push(c);
  const seamShown = new Uint8Array(seams.length).fill(1);
  const near = [1, 2, 3].map(r => { const o = []; for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (Math.max(Math.abs(x), Math.abs(y)) === r) o.push([x, y]); return o; });
  // the parts beside each seam cell, and the cells of them its colour is taken from
  const seamBy = seams.map(c => { const x = c % W, y = (c / W) | 0, ks = new Set(); let from = [];
    for (const ring of near) { const got = []; for (const [dx, dy] of ring) { const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue; const j = yy * W + xx, k = region[j]; if (k >= 1 && k <= N) { ks.add(k - 1); got.push(j); } } if (!from.length) from = got; if (ks.size > 1) break; }
    return { ks: [...ks], from }; });
  const seamLayer = new OffscreenCanvas(W * 2, H * 2), fillLayer = new OffscreenCanvas(W, H);
  function drawSeams(px = null) {
    const g = seamLayer.getContext('2d'); g.clearRect(0, 0, W * 2, H * 2);
    const raw = new OffscreenCanvas(W * 2, H * 2), rg = raw.getContext('2d'); rg.fillStyle = 'rgb(22,22,22)';
    for (let i = 0; i < seams.length; i++) if (seamShown[i]) rg.fillRect((seams[i] % W) * 2 - 1, ((seams[i] / W) | 0) * 2 - 1, 4, 4);
    g.filter = 'blur(1.1px)'; g.drawImage(raw, 0, 0); g.filter = 'none'; g.drawImage(g.canvas, 0, 0);   // its cell steps rounded off
    if (!px) return;
    const fg = fillLayer.getContext('2d'), im = fg.createImageData(W, H), o = im.data;
    for (let i = 0; i < seams.length; i++) {
      if (seamShown[i]) continue; const f = seamBy[i].from; if (!f.length) continue;
      // (the cells beside it too, in their own colour: scaled to the screen, the white seam bleeds half a cell into them)
      let r = 0, gg = 0, bb = 0; for (const j of f) { const p = j * 4; r += o[p] = px[p]; gg += o[p + 1] = px[p + 1]; bb += o[p + 2] = px[p + 2]; o[p + 3] = 255; }
      const q = seams[i] * 4; o[q] = r / f.length; o[q + 1] = gg / f.length; o[q + 2] = bb / f.length; o[q + 3] = 255;
    }
    fg.putImageData(im, 0, 0);
  }
  drawSeams();
  // a part's inside edge, in one colour (a low part, the part a whole-part tool would paint)
  const edgeMade = new Map();
  function edgeOf(k, rgba) {
    const key = k + '|' + rgba; if (edgeMade.has(key)) return edgeMade.get(key);
    const c = new OffscreenCanvas(W, H), g = c.getContext('2d'); g.fillStyle = rgba;
    const m = masks[k]; for (let i = 0; i < W * H; i++) if (m[i] && depth[i] <= 3.5) g.fillRect(i % W, (i / W) | 0, 1, 1);
    edgeMade.set(key, c); return c;
  }
  const inkLayer = new OffscreenCanvas(W, H); { const g = inkLayer.getContext('2d'), d = g.createImageData(W, H), ink = P.ink ? hexRGB(P.ink) : null;
    for (let c = 0; c < region.length; c++) if (region[c] === 255 && ink) { d.data.set([...ink, 255], c * 4); } g.putImageData(d, 0, 0); }
  // what needs no paint (no part there; the sheet is masked): blank with a few pen strokes, not the masking fluid's cream
  const offLayer = new OffscreenCanvas(W * 2, H * 2); { const g = offLayer.getContext('2d'); g.fillStyle = '#f7f7f5'; for (let c = 0; c < region.length; c++) if (!region[c]) g.fillRect((c % W) * 2, ((c / W) | 0) * 2, 2, 2);
    g.globalCompositeOperation = 'source-atop'; g.strokeStyle = 'rgba(22,22,22,.22)'; g.lineWidth = 1.6; g.beginPath(); for (let d = -H * 2; d < W * 2; d += 22) { g.moveTo(d, H * 2); g.lineTo(d + H * 2, 0); } g.stroke(); }
  function hexRGB(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  // a label point per region: the cell deepest inside its biggest piece
  const label = masks.map(m => deepest(m));
  function deepest(m) {
    const d = new Float32Array(m.length); const BIG = 1e9;
    for (let c = 0; c < m.length; c++) d[c] = m[c] ? BIG : 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const c = y * W + x; if (!d[c]) continue; d[c] = Math.min(d[c], x ? d[c - 1] + 1 : 0, y ? d[c - W] + 1 : 0); }
    for (let y = H - 1; y >= 0; y--) for (let x = W - 1; x >= 0; x--) { const c = y * W + x; if (!d[c]) continue; d[c] = Math.min(d[c], x < W - 1 ? d[c + 1] + 1 : 0, y < H - 1 ? d[c + W] + 1 : 0); }
    let best = 0; for (let c = 0; c < d.length; c++) if (d[c] > d[best]) best = c;
    return [best % W, Math.floor(best / W), d[best]];
  }
  const ui = { pig: P.palette[0], water: 0.6, amount: 0.1, r: DROP_SIZES.medium, showLow: false, marks: [], tool: 'drop', hover: null, drag: null, tilt: null, done: false, showOriginal: false, measured: null, tapes: [], fluidLines: [] };
  window.__masters = { seamsShown: () => seamShown.reduce((a, b) => a + b, 0), seamCount: seams.length, resumed: () => !!ui.resumed, settle: (x, y, s) => settle(x, y, s), depth, P, core, ui, useHint: (k, o) => useHint(k, o), reveal: k => reveal(k), revealed: () => revealed(), sync: () => ui.sync, blankAvg: () => { let t = 0, n = 0; area.forEach((a, i) => { t += blank[i] * a; n += a; }); return Math.round(1000 * t / n) / 10; }, HANG, masks, region, measure: o => measure(o), finish: () => finish(), drop: (x, y, o) => drop(x, y, o), useTool: (k, ...a) => toolAt(k, ...a), stars: () => ui.result, fluid };
  // at most once a frame, however many pointer events there are
  let drawAsked = false;
  const draw = () => { if (drawAsked) return; drawAsked = true; requestAnimationFrame(() => { drawAsked = false; drawNow(); }); };
  function drawNow() {
    og.setTransform(1, 0, 0, 1, 0, 0); og.clearRect(0, 0, ov.width, ov.height);
    og.imageSmoothingEnabled = false; og.drawImage(inkLayer, 0, 0, ov.width, ov.height);
    if (!ui.done) {
      og.imageSmoothingEnabled = true; og.drawImage(offLayer, 0, 0, ov.width, ov.height); og.imageSmoothingEnabled = false;
      og.drawImage(fillLayer, 0, 0, ov.width, ov.height);
      if (ui.showLow) for (const k of lowParts()) og.drawImage(edgeOf(k, 'rgb(232,72,30)'), 0, 0, ov.width, ov.height);
      if (ui.tool === 'grad' && ui.hover?.region && ui.hover.x != null) og.drawImage(edgeOf(ui.hover.region - 1, 'rgba(22,22,22,.5)'), 0, 0, ov.width, ov.height);
      og.imageSmoothingEnabled = true; og.drawImage(seamLayer, 0, 0, ov.width, ov.height);
    }
    og.setTransform(OS, 0, 0, OS, 0, 0);
    if (ui.done) return;
    const hov = ui.hover?.region;
    P.regions.forEach((r, k) => {
      const [x, y, d] = label[k], m = ui.measured?.[k];
      if (d < 5) return;
      const s = Math.min(15, 6 + d / 4);
      if (ui.showLow && isLow(k)) {   // its sync, on a tag
        const txt = `${k + 1} · ${m.sync}%`, fs = Math.max(11, s); og.font = `700 ${fs}px Gaegu, sans-serif`; const w = og.measureText(txt).width + 10;
        og.fillStyle = 'rgba(232,72,30,.95)'; og.beginPath(); og.roundRect(x - w / 2, y - fs * 0.7, w, fs * 1.4, fs * 0.5); og.fill();
        og.fillStyle = '#fff'; og.textAlign = 'center'; og.textBaseline = 'middle'; og.fillText(txt, x, y + 0.5); return;
      }
      og.fillStyle = m?.ok ? 'rgba(22,22,22,.7)' : k + 1 === hov || k === ui.sel ? 'rgba(22,22,22,1)' : 'rgba(22,22,22,.5)';
      og.font = `700 ${s}px Gaegu, sans-serif`; og.textAlign = 'center'; og.textBaseline = 'middle';
      og.fillText(m?.ok ? '✓' : String(k + 1), x, y);
    });
    if (ui.hover?.x != null && !ui.panning) toolMark(ui.hover.x, ui.hover.y);
    // a press shows at once, before its paint is laid: the drop's colour where it will land, a ring for a tool
    for (const m of ui.marks) { og.globalAlpha = 0.55; og.fillStyle = og.strokeStyle = m.css; og.lineWidth = 2; og.beginPath(); og.arc(m.x, m.y, m.r, 0, 7); if (m.fill) og.fill(); else og.stroke(); og.globalAlpha = 1; }
    for (const tp of ui.tapes) { og.strokeStyle = 'rgba(214,186,124,.92)'; og.lineWidth = TAPE_W; og.lineCap = 'butt'; og.beginPath(); og.moveTo(tp[0], tp[1]); og.lineTo(tp[2], tp[3]); og.stroke(); }
    for (const l of ui.fluidLines) line(l, 'rgba(146,186,214,.88)', maskW(l), 'round');
    if (ui.drag?.path) {
      const d = ui.drag;
      if (d.tool === 'mask') line(d.pts, 'rgba(146,186,214,.6)', MASK_W * scale(), 'round');
      else if (d.tool === 'dry' || d.tool === 'lift') line(d.pts, 'rgba(22,22,22,.18)', 2 * R[d.tool] * scale(), 'round');
      else if (d.tool === 'grad') { og.setLineDash([6, 5]); line([d.pts[0], [d.x, d.y]], 'rgba(22,22,22,.7)', 2, 'butt'); og.setLineDash([]); og.fillStyle = 'rgba(22,22,22,.7)'; og.beginPath(); og.arc(d.pts[0][0], d.pts[0][1], 4, 0, 7); og.fill(); }
    }
    if (ui.drag?.tape) { og.strokeStyle = 'rgba(214,186,124,.6)'; og.lineWidth = TAPE_W; og.beginPath(); og.moveTo(ui.drag.x0, ui.drag.y0); og.lineTo(ui.drag.x, ui.drag.y); og.stroke(); }
  }
  // 칠하는 범위 (12-17): ui.r, a drop's radius in cells (6..45, 20 the old middle size); every tool with a reach (R, at 20) grows with it
  const RMIN = 6, RMAX = 45, scale = (r = ui.r) => r / DROP_SIZES.medium, rangeAt = r => Math.round(100 * Math.log(r / RMIN) / Math.log(RMAX / RMIN));
  const R = { salt: 26 * S2, alcohol: 22 * S2, blow: 30 * S2, swirl: 24 * S2, wrap: 30 * S2, lift: 9 * S2, spatter: 20 * S2, blot: 22 * S2, dry: 6 * S2 };
  function line(pts, style, width, cap) {
    og.strokeStyle = style; og.lineWidth = width; og.lineCap = cap; og.lineJoin = 'round'; og.beginPath(); og.moveTo(pts[0][0], pts[0][1]);
    for (const [px, py] of pts.length > 1 ? pts.slice(1) : [pts[0]]) og.lineTo(px + (pts.length > 1 ? 0 : 0.01), py); og.stroke();
  }
  function toolMark(x, y) {
    let r = ui.tool === 'mask' ? MASK_W * scale() / 2 : R[ui.tool] && R[ui.tool] * scale();
    if (ui.tool === 'drop') { const at = settle(x, y, ui.r); if (!at) return; [x, y, r] = at; }   // where it will land, as big as it will be there
    if (!r) return;
    og.lineWidth = 3; og.strokeStyle = 'rgba(255,255,255,.75)'; og.beginPath(); og.arc(x, y, r, 0, 7); og.stroke();
    og.lineWidth = 1.5; og.strokeStyle = 'rgba(22,22,22,.85)'; og.setLineDash([5, 4]); og.beginPath(); og.arc(x, y, r, 0, 7); og.stroke(); og.setLineDash([]);
  }
  // ---- side panels
  const NAMES = { 'Isoindolinone Yellow': 'yellow', 'Quinacridone Rose': 'rose', 'Phthalo Blue (GS)': 'blue', 'French Ultramarine': 'ultra', 'Pyrrole Scarlet': 'scarlet', 'Phthalo Turquoise': 'turq' };
  const pigs = Object.fromEntries(core.pigments().map(p => [p.name, p]));
  for (const name of P.palette) { if (!pigs[name]) { try { const r = sim.pigments.get(name); pigs[name] = { name, masstone: r.masstone, tint: r.tint ?? r.masstone }; } catch {} } }
  // 12-19 마른 색 배합판: the pad shows each paint as it dries (the real dried swatches of scripts/make-hints.mjs, a wash at that
  // strength), and its height runs over the strengths that change the colour. Linear 0..1 put half the pad past 0.5, where
  // every paint has long dried to its darkest: someone picking "the colour on the pad" painted near-black.
  const AMIN = 0.012, AMAX = 0.7;
  const amtAt = t => (t <= 0 ? 0 : AMIN * (AMAX / AMIN) ** Math.min(1, t)), tAt = a => (a <= AMIN ? Math.max(0, a / AMIN) * 0.02 : Math.min(1, Math.log(a / AMIN) / Math.log(AMAX / AMIN)));
  const dried = {};
  try { for (const s of (await (await fetch('./masters/swatches.json')).json()).list) if (s.seq.length === 1) (dried[s.seq[0]] ??= []).push([s.amt, s.rgb]); for (const k in dried) dried[k].sort((a, b) => a[0] - b[0]); } catch {}
  function driedAt(name, a) {   // [r, g, b] a wash of this paint dries to at strength a; null when there is no swatch for it
    const s = dried[name]; if (!s?.length) return null;
    if (a <= s[0][0]) { const f = Math.max(0, a / s[0][0]); return s[0][1].map(v => Math.round(250 + (v - 250) * f)); }
    for (let i = 1; i < s.length; i++) if (a <= s[i][0]) { const [a0, c0] = s[i - 1], [a1, c1] = s[i], f = Math.log(a / a0) / Math.log(a1 / a0); return c0.map((v, j) => Math.round(v + (c1[j] - v) * f)); }
    return s.at(-1)[1];
  }
  const css = c => `rgb(${c.join(',')})`;
  function padLook() {
    const pad = $('mPad'), knob = $('mKnob');
    if (ui.pig === 'water' || !dried[ui.pig]) { pad.style.removeProperty('--pad'); knob.style.background = ''; return; }
    const stops = []; for (let i = 0; i <= 12; i++) { const t = i / 12; stops.push(`${css(driedAt(ui.pig, amtAt(t)))} ${(t * 100).toFixed(1)}%`); }
    pad.style.setProperty('--pad', `linear-gradient(to top, ${stops.join(', ')})`);
    knob.style.background = css(driedAt(ui.pig, ui.amount) ?? [255, 255, 255]);
  }
  function panels() {
    $('mName').textContent = tr(P.title); $('mBy').textContent = `${tr(P.artist)}, ${P.year}`;
    const pal = $('mPalette'); pal.replaceChildren();
    for (const name of [...P.palette, 'water']) {
      const inRecipe = ui.recipe?.seq.includes(name), i = P.palette.indexOf(name);
      const b = el('button', { type: 'button', className: 'pan' + ((ui.recipe ? inRecipe : ui.pig === name) && PAINTS.has(ui.tool) ? ' on' : ''), title: name === 'water' ? t('palette.water') : `${i + 1}. ${name}` });
      if (i >= 0) b.dataset.n = String(i + 1);
      if (name === 'water') b.classList.add('water'); else { b.style.setProperty('--c', pigs[name]?.masstone ?? '#888'); b.style.setProperty('--t', pigs[name]?.tint ?? '#ccc'); }
      b.onclick = () => { ui.pig = name; ui.tool = PAINTS.has(ui.tool) ? ui.tool : 'drop'; ui.recipe = null; sound.ui.tin(); panels(); draw(); };
      pal.append(b);
    }
    $('mPad').style.setProperty('--c', ui.pig === 'water' ? '#a9cdec' : pigs[ui.pig]?.masstone ?? '#888'); padLook();
    for (const b of document.querySelectorAll('[data-tool]')) b.classList.toggle('on', ui.tool === b.dataset.tool);
    $('mPaintBox').classList.toggle('off', !PAINTS.has(ui.tool));   // the pans and the pad count only for the tools that lay paint
    const whole = ui.tool === 'grad' || ui.tool === 'mist';
    $('mRangeBox').classList.toggle('off', whole); $('mRange').disabled = whole; $('mRange').value = String(rangeAt(ui.r)); $('mRangeNow').textContent = whole ? t(ui.tool === 'mist' ? 'ms.rangeAll' : 'ms.rangeWhole') : `${Math.round(scale() * 100)}%`;
    { const low = ui.measured ? lowParts().length : 0; $('mLow').textContent = low ? t('ms.low', { n: low }) : t('ms.lowNone'); $('mLow').disabled = !low; $('mLow').classList.toggle('on', ui.showLow && low > 0); }
    const list = $('mRegions'); list.replaceChildren();
    P.regions.forEach((r, k) => {
      const m = ui.measured?.[k];
      const row = el('div', { className: 'reg' + (m?.ok ? ' ok' : '') + (m && isLow(k) ? ' low' : '') + (ui.hover?.region === k + 1 ? ' hot' : '') + (ui.sel === k ? ' sel' : '') });
      const sw = el('span', { className: 'sw' }); sw.style.setProperty('--target', r.ref); sw.style.setProperty('--now', m?.hex ?? 'transparent');
      row.append(el('b', { textContent: m?.ok ? '✓' : String(k + 1) }), sw, el('small', { textContent: m ? `${m.sync}%` : '', title: m ? t('mu.sync', { p: m.sync }) : '' }));
      row.onclick = () => { ui.sel = ui.sel === k ? null : k; sound.ui.size(); panels(); draw(); };
      row.onmouseenter = () => { ui.hover = { region: k + 1 }; draw(); }; row.onmouseleave = () => { ui.hover = null; draw(); };
      list.append(row);
    });
    hintCard();
    if (ui.measured) { $('mScore').textContent = t('ms.now', { p: ui.sync }) + ' · ' + t('ms.hangLine', { hang: HANG }); $('mScore').classList.toggle('hangs', ui.sync >= HANG); $('mScore').style.setProperty('--p', Math.min(100, ui.sync)); $('mScore').style.setProperty('--hang', HANG); }
  }
  // ---- 칸별 배합 힌트 (12-10): the recipe whose dried swatch came closest to the painting there (scripts/make-hints.mjs),
  // shown as numbered pans with counts and a strength; "paint with it" turns the drop into a recipe brush that drops
  // the pigments in turn at that strength, until a pan is picked.
  const STRENGTH = a => (a <= 0.04 ? 1 : a <= 0.08 ? 2 : a <= 0.15 ? 3 : a <= 0.3 ? 4 : 5);
  function hintCard() {
    const box = $('mHint'); box.replaceChildren();
    const k = ui.sel, r = k == null ? null : P.regions[k];
    if (!r) { box.append(el('p', { className: 'hint', textContent: t('ms.hintPick') }), el('p', { className: 'hint tip', textContent: t('ms.tipWash') })); box.classList.remove('on'); return; }
    box.classList.add('on');
    box.append(el('div', { className: 'hh', textContent: t('ms.hintHead', { n: k + 1 }) }));
    const h = r.hint;
    if (!h) { box.append(el('p', { className: 'hint', textContent: t('ms.hintNone') })); return; }
    const open = revealed();
    if (!open.includes(k)) {
      const left = HINTS - open.length;
      if (left <= 0) { box.append(el('p', { className: 'hint', textContent: t('ms.hintOut', { n: HINTS }) })); return; }
      const show = el('button', { type: 'button', className: 'use', textContent: t('ms.hintReveal', { n: left, total: HINTS }) });
      show.onclick = () => { reveal(k); sound.ui.tin(); panels(); };
      box.append(show); return;
    }
    const counts = new Map(); for (const p of h.seq) counts.set(p, (counts.get(p) ?? 0) + 1);
    const row = el('div', { className: 'mix' });
    [...counts].forEach(([p, c], i) => {
      if (i) row.append(el('span', { className: 'plus', textContent: '+' }));
      const chip = el('span', { className: 'chip', title: p }); chip.style.setProperty('--c', pigs[p]?.masstone ?? '#888'); chip.style.setProperty('--t', pigs[p]?.tint ?? '#ccc');
      chip.textContent = String(P.palette.indexOf(p) + 1);
      row.append(chip, el('b', { textContent: '×' + c }));
    });
    box.append(row);
    const pv = el('div', { className: 'pv' }); const a = el('i'), b2 = el('i'); a.style.background = r.ref; b2.style.background = `rgb(${h.rgb.join(',')})`;
    pv.append(a, el('small', { textContent: t('ms.hintTarget') }), b2, el('small', { textContent: t('ms.hintDry') }));
    box.append(pv, el('p', { className: 'hint', textContent: `${t('ms.str.' + STRENGTH(h.amt))} · ${t('ms.hintNote')}` }));
    const use = el('button', { type: 'button', className: 'use' + (ui.recipe?.k === k ? ' on' : ''), textContent: ui.recipe?.k === k ? t('ms.hintOn') : t('ms.hintUse') });
    use.onclick = () => useHint(k);
    box.append(use);
  }
  // which regions' hints this painting has given (localStorage, per painting; restarting does not give them back)
  const HKEY = 'wc.hints.' + P.id;
  function revealed() { try { return JSON.parse(localStorage.getItem(HKEY) || '[]'); } catch { return []; } }
  function reveal(k) { const o = revealed(); if (o.includes(k) || o.length >= HINTS) return o.includes(k); o.push(k); try { localStorage.setItem(HKEY, JSON.stringify(o)); } catch {} return true; }
  function useHint(k, { force = false } = {}) {
    const h = P.regions[k]?.hint; if (!h) return;
    if (!force && !revealed().includes(k)) return;
    ui.recipe = { k, seq: h.seq, amt: h.amt, sw: h.sw ?? h.amt, i: 0 }; if (!PAINTS.has(ui.tool)) ui.tool = 'drop'; ui.amount = h.amt; ui.water = 0.95; ui.pig = h.seq[0];
    syncPad(); sound.ui.tin(); panels(); draw();
  }
  // ---- measuring the sheet as it looks (see SYNC_D above). Live: every third cell of the raw sheet; finished: every
  // cell of the sheet with its seams filled. Also each region's painted share and mean colour, for the list.
  let blank = null;   // each part's likeness on the bare sheet (measured once, below)
  let bare = null;    // and its colour there (Lab): "painted" means changed from this, not from one paper colour for the whole sheet
  const moved = (l, c, paper, min) => (bare ? Math.hypot(l[0] - bare[c * 3], l[1] - bare[c * 3 + 1], l[2] - bare[c * 3 + 2]) : Math.hypot(l[0] - paper[0], l[1] - paper[1], l[2] - paper[2])) >= min;
  const rescale = (like, base, n) => { const room = n - base; if (room > n * 0.02) return Math.max(0, Math.min(1, (like - base) / room)); return base > 0 ? Math.max(0, Math.min(1, like / base)) : 0; };
  async function measure({ source = null, stride = 3, baseline = false } = {}) {
    const src = source ?? await createImageBitmap(await core.look());
    const c = new OffscreenCanvas(W, H), g = c.getContext('2d', { willReadFrequently: true });
    let crisp = null; if (!baseline) { g.drawImage(src, 0, 0); crisp = g.getImageData(0, 0, W, H).data; }   // for the seams' colours
    g.filter = 'blur(1px)'; g.drawImage(src, 0, 0); g.filter = 'none'; if (!source) src.close();
    const d = g.getImageData(0, 0, W, H).data;
    const lut = new Float32Array(256); for (let i = 0; i < 256; i++) lut[i] = srgbToLinear(i);
    // the paper's own colour (the sim's tone): the brightest region cell, for telling painted cells from bare ones
    let paper = [0, 0, 0];
    for (let c0 = 0; c0 < W * H; c0 += stride) { const k = region[c0]; if (!(k >= 1 && k <= N)) continue; const q4 = c0 * 4; const l = linearToLab([lut[d[q4]], lut[d[q4 + 1]], lut[d[q4 + 2]]]); if (l[0] > paper[0]) paper = l; }
    paper = [Math.max(paper[0], 90), paper[1], paper[2]];
    const acc = P.regions.map(() => ({ n: 0, sL: 0, sA: 0, sB: 0, L: 0, A: 0, B: 0, painted: 0 }));
    for (let c0 = 0; c0 < W * H; c0 += stride) {
      const k = region[c0]; if (!(k >= 1 && k <= N)) continue;
      const q4 = c0 * 4, l = linearToLab([lut[d[q4]], lut[d[q4 + 1]], lut[d[q4 + 2]]]), r = acc[k - 1];
      if (baseline) { bare[c0 * 3] = l[0]; bare[c0 * 3 + 1] = l[1]; bare[c0 * 3 + 2] = l[2]; }
      r.n++; r.sL += l[0]; r.sA += l[1]; r.sB += l[2];
      if (!baseline && moved(l, c0, paper, 4)) { r.painted++; r.L += l[0]; r.A += l[1]; r.B += l[2]; }
    }
    // each part's colour: the mean of its cells, and how like the painting's colour there that is
    const lks = acc.map((r, i) => r.n ? likeness(deltaE2000([r.sL / r.n, r.sA / r.n, r.sB / r.n], refs[i])) : 0);
    if (baseline) { lks.forEach((v, i) => { blank[i] = v; }); return null; }
    let like = 0, base = 0, n = 0;
    const wasOk = ui.measured ? ui.measured.map(r => r.ok) : null;
    ui.measured = acc.map((r, i) => {
      const a = area[i]; like += lks[i] * a; base += blank[i] * a; n += a;
      const sync = r.n ? Math.round(100 * rescale(lks[i], blank[i], 1)) : 0, cover = r.n ? r.painted / r.n : 0;
      const lab = r.painted ? [r.L / r.painted, r.A / r.painted, r.B / r.painted] : null;
      return { sync, cover, hex: lab ? labHex(lab) : null, ok: cover >= COVER && sync >= REGION_OK };
    });
    ui.sync = n ? Math.round(1000 * rescale(like, base, n)) / 10 : 0;
    if (wasOk && !ui.done && ui.measured.some((r, i) => r.ok && !wasOk[i])) sound.ui.chime(ui.measured.filter(r => r.ok).length - 1);   // a part just came right
    // a line goes once the parts on both its sides are painted
    for (let i = 0; i < seams.length; i++) seamShown[i] = seamBy[i].ks.length && seamBy[i].ks.every(k => ui.measured[k].cover >= PAINTED) ? 0 : 1;
    drawSeams(crisp);
    panels(); draw();
    return ui.measured;
  }
  // 싱크율 낮은 칸 (12-17): a part someone has painted whose colour is still under the museum's line. What repainting it could add to
  // the painting's sync (its area, what it lacks) puts the most worthwhile first. Parts still bare are not low, only unpainted.
  const isLow = k => { const m = ui.measured?.[k]; return !!m && m.cover >= 0.3 && m.sync < HANG; };
  const gain = k => area[k] * (1 - (blank?.[k] ?? 0)) * (100 - ui.measured[k].sync);
  const lowParts = () => P.regions.map((_, k) => k).filter(isLow).sort((a, b) => gain(b) - gain(a));
  function labHex([L0, a, b]) {   // CIELAB → sRGB hex (D65), for the "now" swatch
    const fy = (L0 + 16) / 116, fx = fy + a / 500, fz = fy - b / 200, f = t3 => (t3 ** 3 > 216 / 24389 ? t3 ** 3 : (116 * t3 - 16) / (24389 / 27));
    const X = 0.95047 * f(fx), Y = f(fy), Z3 = 1.08883 * f(fz);
    const r = 3.2406 * X - 1.5372 * Y - 0.4986 * Z3, gg = -0.9689 * X + 1.8758 * Y + 0.0415 * Z3, bb = 0.0557 * X - 0.204 * Y + 1.057 * Z3;
    const e = v => Math.round(255 * Math.min(1, Math.max(0, v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055)));
    return '#' + [r, gg, bb].map(v => e(v).toString(16).padStart(2, '0')).join('');
  }
  // ---- painting
  const lapse = createTimelapse({ look: () => core.look(), max: 120 });
  window.__masters.lapse = lapse;
  // 12-17: everything the player does to the sheet goes through one line, in the order it was pressed and with the paint, the
  // range and the recipe as they were then: presses that overlapped could undo each other or leave the sheet frozen.
  let inputs = Promise.resolve(), waiting = 0, lastInput = 0;
  const input = job => {
    waiting++; lastInput = performance.now(); core.touch();
    const run = async () => { core.touch(); try { return await job(); } finally { waiting--; lastInput = performance.now(); } };
    const p = inputs.then(run, run); inputs = p.catch(e => console.warn('input', e)); return p;
  };
  window.__masters.whenInput = () => inputs;
  const brushNow = () => ({ recipe: ui.recipe, pig: ui.pig, amount: ui.amount, water: ui.water, r: ui.r });
  const mark = (x, y, r, css, fill) => { const m = { x, y, r, css, fill }; ui.marks.push(m); draw(); return () => { const i = ui.marks.indexOf(m); if (i >= 0) ui.marks.splice(i, 1); draw(); }; };
  let lastDrops = [];   // where drops were pressed in the last seconds (see core.inject's onTop)
  function drop(x, y, opts = {}) {
    let { pigment = ui.pig, water = ui.water, amount = ui.amount, size = ui.r } = opts;
    // the recipe brush: one drop carries the whole mix (as mixed in a dish), so even a part one drop wide gets the right colour
    if (ui.recipe && !opts.pigment) { const n = new Map(); for (const p of ui.recipe.seq) n.set(p, (n.get(p) ?? 0) + 1); pigment = n.size === 1 ? ui.recipe.seq[0] : [...n].map(([p, c]) => [p, c / ui.recipe.seq.length]); amount = ui.recipe.amt; water = 0.95; }
    const at = settle(x, y, size); if (!at) return Promise.resolve();
    const r = at[2], now = performance.now(); lastDrops = lastDrops.filter(d => now - d[2] < 8000);
    // the same spot again (not a neighbouring one: covering a part, drops overlap, and the hints' strengths are measured so)
    const onTop = lastDrops.some(d => Math.hypot(d[0] - x, d[1] - y) < 0.4 * r); lastDrops.push([x, y, now]);
    const off = mark(at[0], at[1], r, pigment === 'water' ? '#8fbef0' : pigs[typeof pigment === 'string' ? pigment : pigment[0][0]]?.tint ?? '#999', true);
    return input(async () => {
      try {
        if (pigment === 'water') await core.dropWater({ x: at[0], y: at[1], water: Math.max(0.5, water), size: r, onTop });
        else await core.inject({ x: at[0], y: at[1], pigment, water, amount, size: r, onTop });
        dirty();
      } finally { off(); }
    });
  }
  let measureTimer = 0, lastGrab = 0;
  let unsaved = false, saving = null, lastSave = performance.now();
  const dirty = () => { unsaved = true; clearTimeout(measureTimer); measureTimer = setTimeout(() => measure().catch(() => {}), 1200); };
  // 칠하던 그림 이어 하기 (12-10): the whole sheet (wet paint mid-flow included), the tapes and the time-lapse are kept
  // every 20 s while something changed, before leaving for another screen and when the window closes (main.cjs asks
  // window.__game.autosave). Finishing the painting, or starting it over, removes it.
  async function saveProgress() {
    if (!unsaved || ui.done || ui.drag || ui.tilt) return false;
    if (saving) return saving;
    saving = (async () => {
      await inputs; lastSave = performance.now();
      try {
        unsaved = false;
        const sheetBlob = await core.paintingBlob();
        await progress.put({ id: P.id, at: Date.now(), sync: ui.sync ?? 0, sheet: sheetBlob, tapes: ui.tapes.map(x => [...x]), fluidLines: ui.fluidLines.map(l => l.map(p => [...p])), frames: lapse.frames() });
        return true;
      } catch (e) { console.warn('progress', e); unsaved = true; return false; }
      finally { saving = null; }
    })();
    return saving;
  }
  window.__game.autosave = saveProgress;
  window.__masters.saveProgress = saveProgress;
  // (12-17: in a pause of the player's work, every 20 s; a minute of work without a pause saves anyway)
  if (!lockstep) setInterval(() => { const now = performance.now(), since = now - lastSave; if (!document.hidden && since > 20_000 && ((!waiting && now - lastInput > 2000) || since > 60_000)) saveProgress(); }, 1000);
  const leave = async url => { document.body.classList.add('busy'); await saveProgress().catch(() => {}); location.href = url; };
  // tools: each one a real effect in the sim
  const TAPE_W = 4 * S2;
  // 12-12: the paint the brush holds now (a hint's recipe, a pan, or clean water), and a drop's paint and water per cell
  // (measured: 0.95 x its pigment load, 0.89 x its water load), so paint laid straight onto cells looks like a drop's.
  // wash: the recipe at its swatch's strength (the hint's own is raised for drops shrunk into narrow parts; a wash is not)
  const PAINTS = new Set(['drop', 'spatter', 'grad', 'dry']);
  const held = (b, wash = false) => {
    if (b.recipe) { const n = new Map(); for (const p of b.recipe.seq) n.set(p, (n.get(p) ?? 0) + 1); return { pigs: [...n].map(([p, c]) => [p, c / b.recipe.seq.length]), amount: wash ? b.recipe.sw : b.recipe.amt, water: 0.95 }; }
    if (b.pig === 'water') return { pigs: [], amount: 0, water: b.water };
    return { pigs: [[b.pig, 1]], amount: b.amount, water: b.water };
  };
  const cellPaint = a => 0.95 * (0.04 + 0.7 * a), cellWater = w => 0.89 * (0.4 + 0.6 * w);
  // a wash's paint per cell to dry like the swatch: fitted 12-12 on 62 parts of 3 paintings washed at two strengths
  // (tests/probes/hint-gap.mjs, GAP_MODE=wash): a drop's per-cell paint x 16.3 x its load, so pale colours about a drop's
  // own and dark ones several times it (a swatch's overlapping drops pile up where they are strong)
  // 12-19: x 0.55. Measured again part by part (tests/probes/pad-truth.mjs), a wash dried about one strength darker than its
  // swatch (mean RGB distance 52); at 0.55 it is 15-21, so the pad's colour, and a hint's "dried" colour, is what the part dries to.
  const WASH_K = 0.55;
  const washPaint = a => { const load = 0.04 + 0.7 * a; return 0.95 * load * Math.min(5, 16.3 * load) * WASH_K * (window.__washK ?? 1); };
  const partAt = (x, y) => { const k = regionAt(x, y); return k >= 1 && k <= N ? k : 0; };
  const openIn = k0 => { const fl = fluid(); return c => region[c] === k0 && !fl[c]; };   // the part's cells not under fluid or tape
  const seeded = (x, y, salt = 0) => { let q = (Math.round(x) * 73856093) ^ (Math.round(y) * 19349663) ^ salt; return () => { q = (Math.imul(q ^ (q >>> 15), 2246822519) + 0x9e3779b9) | 0; return (q >>> 0) / 4294967296; }; };
  const vnoise = (rnd, cell) => {   // smooth value noise, cells of that size
    const g = new Map(), at = (i, j) => { const key = i * 65537 + j; if (!g.has(key)) g.set(key, rnd()); return g.get(key); }, sm = t => t * t * (3 - 2 * t);
    return (x, y) => { const fx = x / cell, fy = y / cell, i = Math.floor(fx), j = Math.floor(fy), u = sm(fx - i), v = sm(fy - j), a = at(i, j), b = at(i + 1, j), c = at(i, j + 1), d = at(i + 1, j + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
  };
  const pathDist = (x, y, pts) => { let m = Infinity; if (pts.length < 2) return Math.hypot(x - pts[0][0], y - pts[0][1]); for (let i = 1; i < pts.length; i++) m = Math.min(m, segDist(x, y, [pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1]])); return m; };
  const box = (pts, pad) => { let x0 = W, y0 = H, x1 = 0, y1 = 0; for (const [px, py] of pts) { x0 = Math.min(x0, px); y0 = Math.min(y0, py); x1 = Math.max(x1, px); y1 = Math.max(y1, py); } return [Math.max(0, Math.floor(x0 - pad)), Math.max(0, Math.floor(y0 - pad)), Math.min(W - 1, Math.ceil(x1 + pad)), Math.min(H - 1, Math.ceil(y1 + pad))]; };
  const MASK_W = 2.5 * S2, maskW = l => l[0][2] ?? MASK_W;   // a line keeps the width it was drawn with, on its first point
  // wind that blows for a while, then stops: one press's end must not stop the next one's, and a press waiting in line cuts it short
  let windOf = 0;
  async function gust(knobs, ms) {
    const mine = ++windOf; Object.assign(V, knobs);
    if (lockstep) await core.wait(ms / 1000); else { const T0 = performance.now(); while (windOf === mine && performance.now() - T0 < (waiting > 1 ? Math.min(ms, 300) : ms)) await new Promise(r => setTimeout(r, 30)); }
    if (windOf === mine) Object.assign(V, { windR: 0, windRad: 0, windSpin: 0 });
  }
  function toolAt(k, x, y, x2, y2) {
    const b = brushNow(), r = R[k] && R[k] * scale(b.r), off = r && k !== 'dry' && k !== 'lift' ? mark(x, y, r, '#8a6a3c', false) : () => {};
    return input(async () => { try { return await doTool(b, k, x, y, x2, y2); } finally { off(); } });
  }
  async function doTool(b, k, x, y, x2, y2) {
    const big = scale(b.r), reach = R[k] * big;
    if (k === 'salt') {
      const r = reach, keep = new Float32Array(W * H).fill(1);
      let s = (Math.round(x) * 73856093) ^ (Math.round(y) * 19349663);
      const rnd = () => { s = (Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9) | 0; return (s >>> 0) / 4294967296; };
      for (let j = Math.max(0, Math.floor(y - r)); j < Math.min(H, y + r); j++) for (let i = Math.max(0, Math.floor(x - r)); i < Math.min(W, x + r); i++) {
        const dd = Math.hypot(i - x, j - y) / r;
        // salt: crystals drink up the wet paint in speckles, densest in the middle
        if (dd < 1) keep[j * W + i] = rnd() < 0.55 * (1 - dd * dd) ? 0.15 : 0.75 + 0.25 * dd;
      }
      sim.checkpoint(); await Z.soak(keep); sound.ui.salt();
    } else if (k === 'alcohol') {
      sound.ui.alcohol(); await gust({ windPX: x, windPY: y, windR: reach, windX: 0, windY: 0, windRad: 0.09, windSpin: 0 }, 900);
    } else if (k === 'swirl') {
      // 소용돌이 (12-11, ours): the wet paint under it turns round the point for a while and marbles; nothing is
      // taken away, so the colours it mixes are what the sync sees
      sound.ui.water(); await gust({ windPX: x, windPY: y, windR: reach, windX: 0, windY: 0, windRad: -0.01, windSpin: 0.07 }, 1800);
    } else if (k === 'wrap') {
      // 랩 주름 (12-11): crumpled plastic laid on the wet wash. Where it touches (the panes) the paint is pushed into the
      // creases between them, which dry as dark veins round pale facets. All of it moves, none is lost (sim gather).
      const r = reach, keep = new Float32Array(W * H).fill(1);
      let s = (Math.round(x) * 2654435761) ^ (Math.round(y) * 40503) ^ 0x5bd1e995;
      const rnd = () => { s = (Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9) | 0; return (s >>> 0) / 4294967296; };
      const seeds = []; for (let i = 0; i < 16; i++) { const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd()) * r; seeds.push([x + Math.cos(a) * d, y + Math.sin(a) * d]); }
      for (let j = Math.max(0, Math.floor(y - r)); j < Math.min(H, y + r); j++) for (let i = Math.max(0, Math.floor(x - r)); i < Math.min(W, x + r); i++) {
        const dd = Math.hypot(i - x, j - y) / r; if (dd >= 1) continue;
        let d1 = 1e9, d2 = 1e9; for (const [sx, sy] of seeds) { const q = Math.hypot(i - sx, j - sy); if (q < d1) { d2 = d1; d1 = q; } else if (q < d2) d2 = q; }
        const edge = d2 - d1, fade = 1 - dd * dd;   // edge ~ 0 on a crease
        keep[j * W + i] = edge < 1.2 * S2 ? 1 + 2 * fade : 1 - 0.75 * fade;
      }
      sim.checkpoint(); await Z.gather(keep, { water: false, dry: 0, settle: true }); sound.ui.paper();
    } else if (k === 'lift') {
      // 들어올리기 (12-11): a thirsty brush pressed or dragged in one part takes paint up (core.lift), wet paint
      // readily, dried paint as its pigment's staining lets. The only tool that takes paint away: for a part painted too dark.
      const pts = x2 ?? [[x, y]], k0 = region[Math.min(H - 1, Math.max(0, Math.round(y))) * W + Math.min(W - 1, Math.max(0, Math.round(x)))];   // the part pressed
      if (!(k0 >= 1 && k0 <= N)) return false;
      // each point is pulled in to fit the part (settle, like a drop); the brush takes the typical fit along the drag,
      // and points too tight for it (a neck of the part) are skipped, so it stays inside the part
      const at = pts.map(([px, py]) => settle(px, py, reach)).filter(v => v && region[Math.round(v[1]) * W + Math.round(v[0])] === k0);
      if (!at.length) return false;
      const r = Math.max(3, at.map(v => v[2]).sort((p, q) => p - q)[at.length >> 1]), keep = at.filter(v => v[2] >= 0.8 * r).map(v => [v[0], v[1]]);
      await core.lift({ points: keep, size: r, passes: 2 }); sound.ui.paper();
    } else if (k === 'mask') {
      // 마스킹액 (12-12): drawn freehand, a dot or a line (stars, glints, foam, a white collar). Paint and water keep off it
      // until it is peeled with the tape when the painting is finished, or it is pressed again to rub it off. Like the tape,
      // it takes up wet paint under it: lay it on dry paper or dry paint.
      ui.fluidLines.push((x2 ?? [[x, y]]).map(([px, py], i) => (i ? [px, py] : [px, py, MASK_W * big]))); stampTapes(); sim.checkpoint(); await Z.setMask(fluid()); sound.ui.tape();
    } else if (k === 'unmask') {
      const i = ui.fluidLines.findIndex(l => onFluid(x, y, l)); if (i < 0) return false;
      ui.fluidLines.splice(i, 1); stampTapes(); sim.checkpoint(); await Z.setMask(fluid()); sound.ui.tape();
    } else if (k === 'spatter') {
      // 뿌리기 (12-12): the held paint flicked off a toothbrush: a spray of small dots and a few big ones, only in the part
      // pressed. Clean water spatters too: on a wet wash its drops bloom.
      const k0 = partAt(x, y); if (!k0) return false;
      const open = openIn(k0), h = held(b), rnd = seeded(x, y, 0x51 + (spatters++ % 64) * 7919), paint = new Float32Array(W * H), water = new Float32Array(W * H);
      let any = false;
      for (let i = 0; i < Math.round(Math.min(120, Math.max(8, 36 * big * big))); i++) {   // as dense at any range
        const a = rnd() * 6.2832, d = reach * Math.sqrt(rnd()), cx = x + Math.cos(a) * d, cy = y + Math.sin(a) * d;
        const rr = (rnd() < 0.15 ? 1.4 + rnd() : 0.45 + 0.7 * rnd()) * S2;
        for (let j = Math.max(0, Math.floor(cy - rr)); j <= Math.min(H - 1, Math.ceil(cy + rr)); j++) for (let ii = Math.max(0, Math.floor(cx - rr)); ii <= Math.min(W - 1, Math.ceil(cx + rr)); ii++) {
          const c = j * W + ii; if (Math.hypot(ii - cx, j - cy) > rr || !open(c)) continue;
          paint[c] = cellPaint(h.amount) * 1.4; water[c] = 0.35; any = true;
        }
      }
      if (!any) return false;
      sim.checkpoint(); await Z.lay(h.pigs.length ? paint : null, water, h.pigs); sound.ui.spatter();
    } else if (k === 'blot') {
      // 휴지 찍기 (12-12): a crumpled tissue pressed on the wet paint of the part: where its folds touch it drinks the paint and
      // water up, leaving pale cloud-like mottling, and with it most of the paint that has settled but not yet bound
      // (12-12, stronger: a blot on a settling wash showed little). Paint already bound stays (that is 닦아내기's work).
      const k0 = partAt(x, y); if (!k0) return false;
      const open = openIn(k0), r = reach, keep = new Float32Array(W * H).fill(1), fix = new Float32Array(W * H), rnd = seeded(x, y, 0xb1), broad = vnoise(rnd, 7 * S2), fine = vnoise(rnd, 2.6 * S2);
      const st = (e0, e1, v) => { const t = Math.min(1, Math.max(0, (v - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };
      for (let j = Math.max(0, Math.floor(y - r)); j < Math.min(H, y + r); j++) for (let i = Math.max(0, Math.floor(x - r)); i < Math.min(W, x + r); i++) {
        const c = j * W + i, dd = Math.hypot(i - x, j - y) / (r * (0.7 + 0.3 * broad(i + 91, j + 37))); if (dd >= 1 || !open(c)) continue;   // a ragged edge
        const touch = st(0.35, 0.5, 0.65 * broad(i, j) + 0.35 * fine(i, j)) * (1 - dd ** 3);
        keep[c] = 1 - 0.97 * touch; fix[c] = 1 - st(0.5, 1, dd);   // the folds drink; under the tissue the paint left is pressed in, less toward its edge (no rim)
      }
      sim.checkpoint(); await Z.soak(keep, { dep: 0.85, fix }); sound.ui.paper();
    } else if (k === 'grad') {
      // 그러데이션 칠 (12-12): a wash over the whole part pressed, at full strength where the drag starts and fading to a tenth
      // where it ends (a press without a drag: a flat wash). A swatch's paint per cell (washPaint) and a drop's water, so a hint's colour holds.
      const k0 = partAt(x, y); if (!k0) return false;
      const pts = x2 ?? [[x, y]], [ex, ey] = pts[pts.length - 1], dx = ex - x, dy = ey - y, L2 = dx * dx + dy * dy, flat = L2 < 64;
      const open = openIn(k0), h = held(b, true), full = washPaint(h.amount), wet = cellWater(h.water), paint = new Float32Array(W * H), water = new Float32Array(W * H);
      let any = false;
      for (let c = 0; c < W * H; c++) {
        if (!open(c)) continue; const i = c % W, j = (c / W) | 0;
        const t = flat ? 0 : Math.min(1, Math.max(0, ((i - x) * dx + (j - y) * dy) / L2));
        paint[c] = full * (1 - 0.9 * t); water[c] = wet; any = true;
      }
      if (!any) return false;
      sim.checkpoint(); await Z.lay(h.pigs.length ? paint : null, water, h.pigs); sound.ui.water();
    } else if (k === 'dry') {
      // 마른 붓 (12-12): a nearly dry brush dragged over the part catches only the raised grain of the paper: broken,
      // sparkling strokes (bark, rock, glitter on water). Hardly any water goes down, so the paint stays where it caught.
      const k0 = partAt(x, y); if (!k0) return false;
      const h = held(b, true); if (!h.pigs.length) return false;
      const pts = x2 ?? [[x, y]], open = openIn(k0), hgt = await Z.height(), rw = reach, [bx0, by0, bx1, by1] = box(pts, rw);
      const paint = new Float32Array(W * H), water = new Float32Array(W * H), amt = cellPaint(h.amount) * 1.3;
      let any = false;
      for (let j = by0; j <= by1; j++) for (let i = bx0; i <= bx1; i++) {
        const c = j * W + i; if (!open(c)) continue; const d = pathDist(i, j, pts); if (d >= rw) continue;
        if (hgt[c] > 0.42 + 0.3 * (d / rw) ** 2) { paint[c] = amt; water[c] = 0.06; any = true; }
      }
      if (!any) return false;
      sim.checkpoint(); await Z.lay(paint, water, h.pigs); sound.ui.paper();
    } else if (k === 'mist') {
      const open = fluid().map(v => 1 - v); sim.checkpoint(); await Z.wet(open, 0.025); sound.ui.spray();
    } else if (k === 'tape') {
      // 12-12: the tape button is gone (the masking fluid does its work: Shift-drag for a straight line); kept for scripts,
      // a straight line of fluid
      return doTool(b, 'mask', x, y, [[x, y], [x2, y2]]);
    } else if (k === 'untape') return doTool(b, 'unmask', x, y);
    dirty(); draw(); return true;
  }
  let spatters = 0;   // each flick falls differently, on the same spot too
  const onFluid = (x, y, l) => pathDist(x, y, l) < maskW(l) / 2 + MASK_W;
  const PATHS = new Set(['lift', 'mask', 'grad', 'dry']);   // dragged along a path (a press alone: one point)
  const segDist = (x, y, [ax, ay, bx, by]) => { const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy || 1, tt = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l)); return Math.hypot(x - ax - tt * dx, y - ay - tt * dy); };
  function stampTapes() {
    tape = new Uint8Array(W * H);
    for (const l of ui.fluidLines) { const lw = maskW(l), [x0, y0, x1, y1] = box(l, lw); for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (pathDist(x, y, l) <= lw / 2) tape[y * W + x] = 1; }
    for (const tp of ui.tapes) {
      const [ax, ay, bx, by] = tp, minx = Math.max(0, Math.floor(Math.min(ax, bx) - TAPE_W)), maxx = Math.min(W - 1, Math.ceil(Math.max(ax, bx) + TAPE_W)), miny = Math.max(0, Math.floor(Math.min(ay, by) - TAPE_W)), maxy = Math.min(H - 1, Math.ceil(Math.max(ay, by) + TAPE_W));
      for (let y = miny; y <= maxy; y++) for (let x = minx; x <= maxx; x++) if (segDist(x, y, tp) <= TAPE_W / 2) tape[y * W + x] = 1;
    }
  }
  // ---- input on the sheet
  const pos = e => { const r = ov.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H]; };
  const regionAt = (x, y) => region[Math.min(H - 1, Math.max(0, Math.floor(y))) * W + Math.min(W - 1, Math.max(0, Math.floor(x)))];
  ov.addEventListener('pointermove', e => {
    if (ui.done || ui.panning) return;
    const [x, y] = pos(e); const rg = regionAt(x, y);
    ui.hover = { x, y, region: rg >= 1 && rg <= N ? rg : null };
    if (ui.drag) { ui.drag.x = x; ui.drag.y = y;
      if (ui.drag.path && ui.drag.tool === 'mask' && e.shiftKey) ui.drag.pts = [ui.drag.pts[0], [x, y]];   // Shift: a straight line (what the tape was for)
      else if (ui.drag.path) { const [lx, ly] = ui.drag.pts[ui.drag.pts.length - 1]; if (Math.hypot(x - lx, y - ly) >= 4) ui.drag.pts.push([x, y]); }
      if (ui.drag.blow) { const dx = x - ui.drag.px, dy = y - ui.drag.py, l = Math.hypot(dx, dy); if (l > 1) Object.assign(V, { windPX: x, windPY: y, windR: R.blow * scale(), windX: dx / l * 0.08, windY: dy / l * 0.08, windRad: 0 }); ui.drag.px = x; ui.drag.py = y; }
    }
    draw();
  });
  ov.addEventListener('pointerleave', () => { if (!ui.drag) { ui.hover = null; draw(); } });
  ov.addEventListener('pointerdown', async e => {
    if (ui.done || e.button || ui.space || ui.panning) return;
    const [x, y] = pos(e); core.touch(); lastInput = performance.now();
    if (ui.tool === 'drop') { await drop(x, y); return; }
    if (ui.tool === 'blow') { windOf++; ov.setPointerCapture(e.pointerId); ui.drag = { blow: true, px: x, py: y, x, y }; sound.ui.water(); return; }
    if (ui.tool === 'mask' && ui.fluidLines.some(l => onFluid(x, y, l))) { await toolAt('unmask', x, y); return; }
    if (PATHS.has(ui.tool)) { ov.setPointerCapture(e.pointerId); ui.drag = { path: true, tool: ui.tool, pts: [[x, y]], x, y }; draw(); return; }
    await toolAt(ui.tool, x, y);
  });
  // a drag taken away (a lost pointer, another window) ends there: left hanging, it kept every later save from happening
  ov.addEventListener('pointercancel', () => { const d = ui.drag; ui.drag = null; if (d?.blow) { Object.assign(V, { windR: 0, windX: 0, windY: 0 }); dirty(); } draw(); });
  ov.addEventListener('pointerup', async e => {
    if (e.button) return; const d = ui.drag; ui.drag = null; if (!d) return;
    if (d.blow) { Object.assign(V, { windR: 0, windX: 0, windY: 0 }); sim.checkpoint(); dirty(); }
    if (d.path) await toolAt(d.tool, d.pts[0][0], d.pts[0][1], d.pts);
    draw();
  });
  // tilt: hold an arrow (keyboard or the buttons round the sheet)
  const TILT = 0.02;
  const tilt = dir => {
    core.touch(); lastInput = performance.now(); ui.tilt = dir; const [x, y] = { L: [-1, 0], R: [1, 0], U: [0, -1], D: [0, 1] }[dir] ?? [0, 0];
    V.tiltX = x * TILT; V.tiltY = y * TILT;
    $('stage').style.transform = dir ? { L: 'rotateY(-7deg)', R: 'rotateY(7deg)', U: 'rotateX(7deg)', D: 'rotateX(-7deg)' }[dir] : '';
    if (!dir) dirty();
  };
  for (const d of 'LRUD') { const b = $('tilt' + d); b.onpointerdown = () => { tilt(d); sound.ui.water(); }; b.onpointerup = b.onpointerleave = () => { if (ui.tilt === d) tilt(null); }; }
  // the sim listens to the window for its own lab keys (c clears, space pauses...): this page takes them first
  window.addEventListener('keydown', e => {
    if (document.querySelector('dialog[open]')) return;
    e.stopImmediatePropagation();
    const d = { ArrowLeft: 'L', ArrowRight: 'R', ArrowUp: 'U', ArrowDown: 'D' }[e.key];
    if (d) { e.preventDefault(); if (!e.repeat) tilt(d); return; }
    if (e.key === ' ') { e.preventDefault(); ui.space = true; ov.classList.add('grab'); return; }
    if (e.key === '[' || e.key === ']') { setRange(ui.r * (e.key === ']' ? 1.12 : 1 / 1.12)); return; }
    if (!e.ctrlKey && (e.key === '+' || e.key === '=')) { zoomTo(zoom.z * 1.35); return; }
    if (!e.ctrlKey && e.key === '-') { zoomTo(zoom.z / 1.35); return; }
    if (e.repeat) return;
    if (e.key === '0') { zoomTo(1); return; }
    if (e.key === 'l' || e.key === 'L') { $('mLow').click(); return; }
    if ((e.ctrlKey || e.metaKey) && (e.key === 'z' || e.key === 'Z')) { undo(); return; }
    if (e.key === 'o' || e.key === 'O') { original(true); return; }
    const n = Number(e.key); if (n >= 1 && n <= P.palette.length) { ui.pig = P.palette[n - 1]; ui.tool = 'drop'; ui.recipe = null; panels(); }
    if ((e.key === 'h' || e.key === 'H') && ui.hover?.region) { ui.sel = ui.hover.region - 1; panels(); draw(); }
    if (e.key === 'w' || e.key === 'W') { ui.pig = 'water'; ui.tool = 'drop'; ui.recipe = null; panels(); }
  }, { capture: true });
  window.addEventListener('keyup', e => {
    e.stopImmediatePropagation();
    if ({ ArrowLeft: 'L', ArrowRight: 'R', ArrowUp: 'U', ArrowDown: 'D' }[e.key] === ui.tilt) tilt(null);
    if (e.key === 'o' || e.key === 'O') original(false);
    if (e.key === ' ') { ui.space = false; ov.classList.remove('grab'); }
  }, { capture: true });
  for (const b of document.querySelectorAll('[data-tool]')) b.onclick = () => { ui.tool = b.dataset.tool; sound.ui.size(); panels(); draw(); };
  // the range: a slider (each step the same share bigger) and [ ]
  const setRange = r => { ui.r = Math.min(RMAX, Math.max(RMIN, r)); panels(); draw(); };
  $('mRange').oninput = () => setRange(RMIN * (RMAX / RMIN) ** ($('mRange').value / 100));
  $('mRange').onchange = () => { sound.ui.size(); $('mRange').blur(); };
  window.__masters.setRange = setRange;
  $('mLow').onclick = () => { if ($('mLow').disabled) return; ui.showLow = !ui.showLow; sound.ui.size(); panels(); draw(); };
  // ---- 확대 (12-17): the wheel at the pointer, + - 0, the buttons; moved with the right or middle button, or Space and drag.
  // The sheet grows inside its own frame (#mLens); pos() reads the canvas's place on screen, so painting needs nothing more.
  const zoom = { z: 1, x: 0, y: 0 }, lens = $('mLens'), ZMAX = 6;   // x, y: the sheet's offset, in frame widths and heights
  const zoomShow = () => {
    zoom.x = Math.min(0, Math.max(1 - zoom.z, zoom.x)); zoom.y = Math.min(0, Math.max(1 - zoom.z, zoom.y));
    $('mSheet').style.transform = zoom.z > 1 ? `translate(${zoom.x * 100}%, ${zoom.y * 100}%) scale(${zoom.z})` : '';
    $('zoomReset').textContent = Math.round(zoom.z * 100) + '%'; $('mZoom').classList.toggle('on', zoom.z > 1); $('zoomIn').disabled = zoom.z >= ZMAX; $('zoomOut').disabled = zoom.z <= 1;
  };
  function zoomTo(z, fx = 0.5, fy = 0.5) {   // fx, fy: the point of the frame that stays where it is
    z = Math.min(ZMAX, Math.max(1, z)); if (z < 1.02) z = 1;
    const k = z / zoom.z; zoom.x = fx - (fx - zoom.x) * k; zoom.y = fy - (fy - zoom.y) * k; zoom.z = z; zoomShow();
  }
  window.__masters.zoom = zoom; window.__masters.zoomTo = zoomTo;
  $('zoomIn').onclick = () => zoomTo(zoom.z * 1.5); $('zoomOut').onclick = () => zoomTo(zoom.z / 1.5); $('zoomReset').onclick = () => zoomTo(1);
  const inFrame = e => { const r = lens.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
  lens.addEventListener('wheel', e => { e.preventDefault(); if (ui.done) return; zoomTo(zoom.z * Math.exp(-Math.max(-120, Math.min(120, e.deltaY)) * 0.0022), ...inFrame(e)); }, { passive: false });
  lens.addEventListener('contextmenu', e => e.preventDefault());
  lens.addEventListener('pointerdown', e => {
    if (ui.drag || !(e.button === 1 || e.button === 2 || (e.button === 0 && ui.space))) return;
    e.preventDefault(); lens.setPointerCapture(e.pointerId); ui.panning = inFrame(e); ov.classList.add('grabbing'); draw();
  });
  lens.addEventListener('pointermove', e => { if (!ui.panning) return; const [x, y] = inFrame(e); zoom.x += x - ui.panning[0]; zoom.y += y - ui.panning[1]; ui.panning = [x, y]; zoomShow(); });
  for (const ev of ['pointerup', 'pointercancel']) lens.addEventListener(ev, () => { if (!ui.panning) return; ui.panning = null; ov.classList.remove('grabbing'); });
  window.addEventListener('blur', () => { ui.space = false; ov.classList.remove('grab'); });
  zoomShow();
  const pad = $('mPad'), knob = $('mKnob');
  const syncPad = () => { knob.style.left = `${ui.water * 100}%`; knob.style.top = `${(1 - tAt(ui.amount)) * 100}%`; padLook(); };
  const padPick = e => { const r = pad.getBoundingClientRect(); ui.water = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)); ui.amount = amtAt(Math.min(1, Math.max(0, 1 - (e.clientY - r.top) / r.height))); syncPad(); sound.ui.pad(); };
  pad.onpointerdown = e => { pad.setPointerCapture(e.pointerId); padPick(e); }; pad.onpointermove = e => { if (e.buttons) padPick(e); };
  syncPad();
  const undo = () => input(undoNow);
  async function undoNow() { await core.undo(); sound.ui.undo(); lastDrops = []; try { const mf = await sim.maskField(); tape = mf.map((v, i) => (v > 0.5 && !base[i] ? 1 : 0)); if (!tape.some(Boolean)) { ui.tapes = []; ui.fluidLines = []; } } catch {} dirty(); }
  $('mUndo').onclick = undo;
  $('mRestart').onclick = async () => { if (!confirm(t('ms.restartQ'))) return; unsaved = false; await progress.remove(P.id); location.reload(); };
  // the painting itself, held up beside the sheet while O or the button is held
  const original = on => { ui.showOriginal = on; $('mOrig').classList.toggle('on', on); };
  $('mOrigBtn').onpointerdown = () => original(true); $('mOrigBtn').onpointerup = $('mOrigBtn').onpointerleave = () => original(false);
  $('mOrig').style.backgroundImage = `url(./masters/maps/${P.id}.webp)`;
  $('mList2').onclick = () => leave('./masters.html' + (q.get('lang') ? '?lang=' + q.get('lang') : ''));
  $('mHome').onclick = () => leave('./index.html');
  $('mMuseum2').onclick = () => leave('./museum.html');
  // ---- finishing: dry it all, peel the fluid, measure, score, hang it
  async function finish() {
    if (ui.done) return;
    ui.done = true; document.body.classList.add('busy'); await inputs; zoomTo(1);
    try {
      $('mFinish').disabled = true; $('mScore').textContent = t('done.drying');
      core.setDrying(true);
      for (let i = 0; i < 40; i++) { const st = await core.stats(); if (st.w.max <= (V.wEps ?? 0.004) * 1.5) break; await core.wait(lockstep ? 1 : 0.5); if (!lockstep) await new Promise(r => setTimeout(r, 500)); }
      core.setDrying(false);
      const before = lockstep ? null : await createImageBitmap(await core.look());   // with its masking fluid, for the peel
      ui.tapes = []; ui.fluidLines = []; tape = new Uint8Array(W * H); await Z.setMask(new Uint8Array(W * H)); if (lockstep) await core.wait(0.05); else await new Promise(r => setTimeout(r, 200));
      const done = await sheet();
      if (before) { await peel(before, done); before.close(); }
      await lapse.add(await done.convertToBlob({ type: 'image/png' })); draw();
      const m = await measure({ source: done, stride: 1 });
      ui.result = { sync: ui.sync, regions: m.map(r => ({ cover: +r.cover.toFixed(3), sync: r.sync })) };
      const pic = await picture(1200);
      const thumb = await toDataURL(await picture(240), 'image/webp');
      const old = best[P.id];
      const pass = ui.sync >= HANG;
      const keep = pass && (!old || old.sync == null || ui.sync > old.sync);
      if (pass) { unsaved = false; await progress.remove(P.id); if (keep) best[P.id] = { id: P.id, sync: ui.sync }; }
      else { ui.done = false; unsaved = true; await saveProgress(); ui.done = true; }   // not hung: the painting stays in progress, to be painted on
      if (keep) await gallery.put({ id: P.id, sync: ui.sync, at: Date.now(), w: W, h: H, hints: revealed().length, image: await pic.convertToBlob({ type: 'image/png' }), thumb });
      $('winBest').textContent = keep ? (old ? t('ms.best') : t('ms.firstDone')) : ''; $('winBest').hidden = !keep;
      $('winStars').textContent = '0%';
      $('winText').textContent = t('ms.result', { p: ui.sync.toFixed(1) }) + ' ' + (!pass ? t('ms.needHang', { hang: HANG }) : keep ? t('ms.hung') : t('ms.kept'));
      showWorst(pass); partsLine(m); nextButton(pass);
      $('mWin').classList.toggle('short', !pass); $('winMuseum').hidden = !pass; $('winGo').hidden = pass;
      $('winCompare').style.backgroundImage = `url(./masters/maps/${P.id}.webp)`;
      $('winMine').style.backgroundImage = `url(${URL.createObjectURL(await pic.convertToBlob({ type: 'image/png' }))})`;
      sound.ui.paper(); setTimeout(() => sound.ui.done(pass), 350); $('mWin').classList.remove('framed'); $('mWin').showModal();
      countUp(ui.sync); setTimeout(() => $('mWin').classList.add('framed'), lockstep ? 0 : 250);
      return ui.result;
    } finally { document.body.classList.remove('busy'); }
  }
  // 12-19 퍼즐로서의 완성: how many parts match (each part's tick, as on the list), and straight on to the next painting
  function partsLine(m) {
    let p = $('winParts'); if (!p) { p = el('p', { id: 'winParts', className: 'hint parts' }); $('winText').before(p); }
    p.textContent = t('ms.partsOk', { n: m.filter(r => r.ok).length, total: m.length });
  }
  function nextButton(pass) {
    let b = $('winNext'); const at = PAINTINGS.indexOf(P), after = [...PAINTINGS.slice(at + 1), ...PAINTINGS.slice(0, at)];
    const nx = after.find(p => !best[p.id]) ?? after[0];
    if (!b) { b = el('button', { type: 'button', id: 'winNext' }); $('winMuseum').before(b); }
    b.hidden = !pass || !nx; if (!nx) return;
    b.textContent = t('ms.next', { title: tr(nx.title) }); b.onclick = () => open(nx.id);
  }
  // under the museum's line: the parts that would raise the sync most if painted again, as the painting has them | as they are
  // now. A press goes back to the sheet with that part picked
  function showWorst(pass) {
    const box = $('winLow'); box.replaceChildren(); box.hidden = pass; if (pass) return;
    const worst = P.regions.map((_, k) => k).filter(k => ui.measured[k].sync < HANG).sort((a, b) => gain(b) - gain(a)).slice(0, 5);
    const row = el('div', { className: 'lowRow' });
    for (const k of worst) {
      const m = ui.measured[k], b = el('button', { type: 'button', className: 'lowChip' }), sw = el('span', { className: 'sw' }); sw.style.setProperty('--target', P.regions[k].ref); sw.style.setProperty('--now', m.hex ?? 'transparent');
      b.append(el('b', { textContent: String(k + 1) }), sw, el('small', { textContent: m.cover < 0.3 ? t('ms.lowBare') : `${m.sync}%` }));
      b.onclick = () => { ui.sel = k; $('winGo').click(); }; row.append(b);
    }
    box.append(el('p', { textContent: t('ms.lowWin') }), row);
  }
  // the sheet as it looks, its seams (254) filled with the paint on either side, so no line is left between colours
  async function sheet() {
    const im = await createImageBitmap(await core.look()), c = new OffscreenCanvas(W, H), g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(im, 0, 0); im.close();
    const d = g.getImageData(0, 0, W, H), px = d.data;
    let todo = []; for (let i = 0; i < W * H; i++) if (region[i] === 254) todo.push(i);
    const done = new Uint8Array(W * H); for (let i = 0; i < W * H; i++) if (region[i] >= 1 && region[i] <= N) done[i] = 1;
    for (let pass = 0; pass < 4 && todo.length; pass++) {
      const next = [], fill = [];
      for (const i of todo) {
        const x = i % W, y = (i / W) | 0; let r = 0, gg = 0, bb = 0, n = 0;
        for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, y > 0 ? i - W : -1, y < H - 1 ? i + W : -1]) if (j >= 0 && done[j]) { r += px[j * 4]; gg += px[j * 4 + 1]; bb += px[j * 4 + 2]; n++; }
        if (n) fill.push([i, r / n, gg / n, bb / n]); else next.push(i);
      }
      for (const [i, r, gg, bb] of fill) { px[i * 4] = r; px[i * 4 + 1] = gg; px[i * 4 + 2] = bb; done[i] = 1; }
      todo = next;
    }
    g.putImageData(d, 0, 0);
    return c;
  }
  // 완성 연출 (12-10): the masking fluid comes off as a strip of tape pulled corner to corner, then the sync counts up
  function peel(before, after) {
    return new Promise(done => {
      const c = $('mReveal'); c.width = W; c.height = H; c.classList.add('on'); const g = c.getContext('2d');
      const T0 = performance.now(), DUR = 1500, L = (W + H) * 1.08; sound.ui.tape();
      const step = now => {
        const k = Math.min(1, (now - T0) / DUR), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2, line = e * L - 40;
        g.clearRect(0, 0, W, H); g.drawImage(after, 0, 0);
        g.save(); g.beginPath(); g.moveTo(Math.max(0, line), 0); g.lineTo(W, 0); g.lineTo(W, H); g.lineTo(0, H); g.lineTo(0, Math.max(0, line)); g.closePath();
        // the part not yet peeled: x + y > line
        g.beginPath(); g.moveTo(line, 0); g.lineTo(W + H, 0); g.lineTo(W + H, H); g.lineTo(line - H, H); g.closePath(); g.clip(); g.drawImage(before, 0, 0); g.restore();
        // the strip being pulled, lying along the edge
        g.save(); g.translate(line / 2, line / 2); g.rotate(-Math.PI / 4); g.fillStyle = 'rgba(253,253,251,.96)'; g.shadowColor = 'rgba(22,22,22,.6)'; g.shadowBlur = 8; g.shadowOffsetY = 3;
        g.fillRect(-(W + H), -9, 2 * (W + H), 18); g.restore();
        if (k < 1) requestAnimationFrame(step); else { c.classList.remove('on'); done(); }
      };
      requestAnimationFrame(step);
    });
  }
  function countUp(target) {
    const el2 = $('winStars'); if (lockstep) { el2.textContent = target.toFixed(1) + '%'; return; }
    const T0 = performance.now(), DUR = 1300; let lastTick = 0;
    const step = now => { const k = Math.min(1, (now - T0) / DUR), v = target * (1 - Math.pow(1 - k, 3)); el2.textContent = v.toFixed(1) + '%';
      if (Math.floor(v / 10) > lastTick) { lastTick = Math.floor(v / 10); sound.ui.size(); } if (k < 1) requestAnimationFrame(step); else el2.textContent = target.toFixed(1) + '%'; };
    requestAnimationFrame(step);
  }
  async function picture(w) {
    const im = await sheet(), h = Math.round(w * H / W), c = new OffscreenCanvas(w, h), g = c.getContext('2d');
    g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, w, h);
    g.imageSmoothingEnabled = false; g.drawImage(inkLayer, 0, 0, w, h);
    return c;
  }
  const toDataURL = async (c, type) => { const b = await c.convertToBlob({ type, quality: 0.85 }); return new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(b); }); };
  $('mFinish').onclick = finish;
  $('winMuseum').onclick = () => { location.href = `./museum.html?at=${P.id}&hang=1`; };
  $('winAgain').onclick = () => location.reload();
  // below the museum's line: back to the sheet (dry, the masking peeled) to paint on
  $('winGo').onclick = () => { $('mWin').close(); ui.done = false; ui.result = null; $('mFinish').disabled = false; ui.showLow = true; measure().catch(() => {}); };
  $('winList').onclick = () => $('mList2').click();
  $('winPNG').onclick = async () => { downloadBlob(await (await picture(2048)).convertToBlob({ type: 'image/png' }), `drop-bloom-${P.id}.png`); $('winMsg').textContent = t('export.pngDone'); };
  $('winGIF').onclick = async () => { $('winMsg').textContent = t('export.making'); const b = await lapse.gif({ width: 480, over: (g, w, h) => { g.imageSmoothingEnabled = false; g.drawImage(inkLayer, 0, 0, w, h); } }); if (b) { downloadBlob(b, `drop-bloom-${P.id}.gif`); $('winMsg').textContent = t('pz.gifDone'); } };
  // a time-lapse frame every 2 s while paint moves
  if (!lockstep) setInterval(() => { if (!ui.done && !document.hidden && !core.idle().paused && core.log().some(e => e.op === 'inject')) lapse.grab().catch(() => {}); }, 2000);
  // 0%: the bare sheet, measured once before anything is painted
  blank = new Float32Array(N); bare = new Float32Array(W * H * 3); await measure({ stride: 1, baseline: true });
  // where it was left: the sheet as saved, then the board level and still (a save mid-tilt or mid-blow keeps those knobs)
  const kept = await progress.get(P.id);
  if (kept?.sheet) {
    try {
      await core.openPainting(kept.sheet, { paper: 'coldPress', seed: 11 });
      Object.assign(V, { tiltX: 0, tiltY: 0, windR: 0, windX: 0, windY: 0, windRad: 0 });
      ui.tapes = []; ui.fluidLines = [...(kept.fluidLines ?? []).map(l => l.map(p => [...p])), ...(kept.tapes ?? []).map(([ax, ay, bx, by]) => [[ax, ay], [bx, by]])];   // a save from before 12-12: its tapes come back as straight fluid lines
      stampTapes();   // (12-17: from 12-12 this call sat inside the comment above: the sheet itself kept its fluid and no paint got under it, but the tools here did not know of it until the next line was drawn)
      lapse.load(kept.frames);
      ui.resumed = true; toast(t('ms.resumed'));
    } catch (e) { console.warn('resume', e); await progress.remove(P.id); }
  }
  await measure();
  // the stage's shape follows the painting
  $('stage').style.aspectRatio = `${W} / ${H}`;
  $('stage').style.maxWidth = `calc((100vh - 124px) * ${W / H})`;
  onLang(() => { panels(); draw(); });
  panels(); draw();
  $('loading').classList.add('hide');
  window.__game.ready = true;
}
