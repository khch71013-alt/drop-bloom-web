// The puzzle screen: level list, the board, its tools, goals, the result. Rules and physics are in engine.js,
// the levels in levels.js. Free painting stays on index.html.
import { createCore } from '../core.js';
import { createSound } from '../sound.js';
import { t, apply as applyI18n, setLang, getLang, onLang, LANGS } from '../i18n.js';
import { downloadBlob } from '../works.js';
import { createTimelapse } from '../timelapse.js';
import { createEngine, starsFor, trace, BOARD, TOOLS, FEEL } from './engine.js';
import { LEVELS, CHAPTERS } from './levels.js';

const $ = id => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const q = new URLSearchParams(location.search), FAST = q.get('fast') === '1';   // tests: no slices, no waiting for frames

// ---- no WebGPU: say so
function fatal(msg) {
  if (/no graphics adapter|requestAdapter/i.test(msg)) msg = t('fatal.noAdapter'); else if (/navigator.gpu|WebGPU is not|needs WebGPU/i.test(msg)) msg = t('fatal.noWebGPU');
  $('fatalMsg').textContent = msg; $('fatal').classList.add('on'); $('loading').classList.add('hide');
}
{
  const err = $('error'); new MutationObserver(() => { const m = err.textContent.trim(); if (m) fatal(m); }).observe(err, { childList: true, characterData: true, subtree: true });
  if (!navigator.gpu) fatal(t('fatal.noWebGPU'));
}
applyI18n();

// ---- progress: { id: { stars, moves, thumb } } in localStorage
const store = { read: () => { try { return JSON.parse(localStorage.getItem('wc.puzzle') || '{}') || {}; } catch { return {}; } }, write: v => { try { localStorage.setItem('wc.puzzle', JSON.stringify(v)); } catch {} } };
let progress = store.read();
// The next three uncleared levels are open: a hard one never blocks the way.
const unlocked = () => { let gap = 0; return LEVELS.map(l => { if (progress[l.id]) return true; return gap++ < 3 || q.get('all') === '1'; }); };

const core = await createCore({ paper: 'hotPress', seed: 7, lockstep: true });
const needs = await (await fetch('./puzzle/needs.json')).json();
const sound = createSound({ core });
window.addEventListener('pointerdown', () => sound.ensure(), { capture: true });
const lapse = createTimelapse({ look: () => core.look(), every: 5 });
const frame = FAST ? null : { slice: 2, next: async () => { await new Promise(r => requestAnimationFrame(r)); await lapse.grab(); } };
const E = await createEngine({ core, needs, frame });

const ui = { level: null, paint: null, tool: null, hover: null, drag: null, won: false, marks: [], pending: null };
window.__puzzle = { engine: E, ui, core, LEVELS, lapse, progress: () => progress, open: id => openLevel(LEVELS.find(l => l.id === id)), play: mv => play(mv), list: () => showList() };
window.__game = { ready: false, core, autosave: async () => true };   // (main.cjs asks for an autosave on close: progress is already stored)

// ---- board overlay: pencil outlines, wells, tape slots, targets
const over = $('over'), og = over.getContext('2d');
const SC = 3; over.width = BOARD.w * SC; over.height = BOARD.h * SC;
const shapesOf = lv => [...lv.open, ...lv.goals.flatMap(g => g.shapes), ...lv.wells.map(w => ({ c: [...w, 30] }))];
function outline(g, shapes, width, colour) {
  const cv = new OffscreenCanvas(BOARD.w * SC, BOARD.h * SC), c = cv.getContext('2d');
  c.scale(SC, SC); c.fillStyle = c.strokeStyle = colour;
  for (const s of shapes) grow(c, s, width);
  c.globalCompositeOperation = 'destination-out'; c.fillStyle = c.strokeStyle = '#000';
  for (const s of shapes) trace(c, s);
  g.drawImage(cv, 0, 0, BOARD.w, BOARD.h);
}
function grow(c, s, n) {
  if (s.l) return trace(c, { l: [...s.l.slice(0, -1), s.l.at(-1) + 2 * n] });
  trace(c, s); c.save(); c.lineWidth = 2 * n; c.lineJoin = 'round'; c.stroke(); c.restore();
}
const goalColour = i => E.state().goals[i]?.target ?? null;
function draw() {
  const lv = ui.level; og.setTransform(SC, 0, 0, SC, 0, 0); og.clearRect(0, 0, BOARD.w, BOARD.h); if (!lv) return;
  const st = E.state();
  outline(og, shapesOf(lv), 1.1, 'rgba(59,49,41,.85)');
  if (ui.won) return;
  lv.goals.forEach((g, i) => {
    const col = goalColour(i); const ok = st.goals[i]?.ok;
    if (col) {
      outline(og, g.shapes, 4, col);
      if (!ok) { og.save(); og.globalAlpha = .16; og.fillStyle = og.strokeStyle = col; for (const s of g.shapes) trace(og, s); og.restore(); }
    }
    const [cx, cy] = centre(g.shapes);
    og.fillStyle = 'rgba(59,49,41,.75)'; og.font = '700 15px Gaegu, sans-serif'; og.textAlign = 'center'; og.textBaseline = 'middle';
    og.fillText(ok ? '✓' : String(i + 1), cx, cy);
  });
  lv.wells.forEach((w, i) => {
    const hot = ui.hover?.well === i && ui.paint && !ui.tool;
    og.setLineDash([5, 4]); og.lineWidth = hot ? 2.6 : 1.4; og.strokeStyle = hot ? '#b8862b' : 'rgba(59,49,41,.7)';
    og.beginPath(); og.arc(w[0], w[1], 22, 0, 7); og.stroke(); og.setLineDash([]);
    if (!hot) { og.fillStyle = 'rgba(59,49,41,.5)'; og.beginPath(); og.arc(w[0], w[1] + 2, 4, 0, 7); og.fill(); og.beginPath(); og.moveTo(w[0] - 3.6, w[1]); og.lineTo(w[0], w[1] - 8); og.lineTo(w[0] + 3.6, w[1]); og.fill(); }
  });
  (lv.gates ?? []).forEach((gt, i) => {
    const [x, y, w, h] = gt.r, hot = ui.hover?.gate === i;
    const pad = w < h ? [4, 3] : [3, 4];
    if (st.taped[i]) { og.fillStyle = hot ? 'rgba(225,200,140,1)' : 'rgba(214,186,124,.96)'; og.fillRect(x - pad[0], y - pad[1], w + 2 * pad[0], h + 2 * pad[1]); og.strokeStyle = 'rgba(120,90,40,.6)'; og.lineWidth = 1; og.strokeRect(x - pad[0], y - pad[1], w + 2 * pad[0], h + 2 * pad[1]); }
    else { og.setLineDash([4, 3]); og.lineWidth = hot ? 2.4 : 1.3; og.strokeStyle = hot ? '#b8862b' : 'rgba(120,90,40,.75)'; og.strokeRect(x - 2, y - 2, w + 4, h + 4); og.setLineDash([]); }
  });
  if (ui.pending) marker(ui.pending);
  else if (ui.tool && ui.hover) marker(ui.drag ? ['blow', ui.drag.x, ui.drag.y, ui.drag.deg] : [ui.tool, ui.hover.x, ui.hover.y, null]);
  if (ui.hintMove) marker(ui.hintMove, '#d9407a');
}
function marker([op, a, b, c], colour = '#3b3129') {
  og.strokeStyle = og.fillStyle = colour; og.lineWidth = 1.8; og.setLineDash([4, 3]);
  if (op === 'drop' || op === 'tape') { const lv = ui.level; const [x, y] = op === 'drop' ? lv.wells[a] : [lv.gates[a].r[0] + lv.gates[a].r[2] / 2, lv.gates[a].r[1] + lv.gates[a].r[3] / 2]; og.beginPath(); og.arc(x, y, 30, 0, 7); og.stroke(); og.setLineDash([]); return; }
  if (op !== 'salt' && op !== 'blow' && op !== 'alcohol') { og.setLineDash([]); return; }
  const r = { salt: FEEL.salt.r, alcohol: FEEL.alcohol.r, blow: FEEL.blow.r }[op];
  og.beginPath(); og.arc(a, b, r, 0, 7); og.stroke(); og.setLineDash([]);
  if (op === 'blow' && c != null) { const k = c * Math.PI / 180, x = a + Math.cos(k) * 46, y = b + Math.sin(k) * 46; og.lineWidth = 2.6; og.beginPath(); og.moveTo(a, b); og.lineTo(x, y); og.stroke(); og.beginPath(); for (const d of [2.6, -2.6]) { og.moveTo(x, y); og.lineTo(x + Math.cos(k + d) * 12, y + Math.sin(k + d) * 12); } og.stroke(); }
  else { og.beginPath(); og.arc(a, b, 3, 0, 7); og.fill(); }
}
function centre(shapes) { const s = shapes[0]; if (s.c) return s.c; if (s.e) return s.e; if (s.r) return [s.r[0] + s.r[2] / 2, s.r[1] + s.r[3] / 2]; return [s.l[0], s.l[1]]; }

// ---- side panels
const NAMES = { 'Isoindolinone Yellow': 'yellow', 'Quinacridone Rose': 'rose', 'Phthalo Blue (GS)': 'blue', 'French Ultramarine': 'ultra', 'Pyrrole Scarlet': 'scarlet', 'Phthalo Turquoise': 'turq' };
const pigName = p => t('pz.pig.' + (NAMES[p] ?? p));
const mass = p => core.pigments().find(x => x.name === p)?.masstone ?? '#888';
const ICON = { tape: '▭', blow: '〰', alcohol: '◌', salt: '✳', dry: '♨', mist: '∴' };
function panels() {
  const lv = ui.level, st = E.state(); if (!lv) return;
  const n = LEVELS.indexOf(lv) + 1;
  $('pzName').textContent = `${n}. ${t('pz.lv.' + lv.id)}`;
  $('pzMoves').textContent = t('pz.moves', { n: st.moves, par: lv.par ?? lv.solution.length });
  $('pzTip').textContent = t('pz.tip.' + lv.ch);
  const paints = $('pzPaints'); paints.replaceChildren();
  for (const p of Object.keys(lv.paints)) {
    const b = el('button', { type: 'button', className: 'cup' + (ui.paint === p && !ui.tool ? ' on' : ''), title: pigName(p), disabled: !(st.left[p] > 0) });
    b.style.setProperty('--c', mass(p)); b.dataset.pig = p;
    b.append(el('i'), el('span', { textContent: pigName(p) }), el('b', { textContent: '×' + st.left[p] }));
    b.onclick = () => { ui.paint = p; ui.tool = null; sound.ui.tin(); panels(); draw(); };
    paints.append(b);
  }
  const tools = $('pzTools'); tools.replaceChildren();
  for (const k of TOOLS) {
    if (!(k in (lv.tools ?? {})) ) continue;
    const left = st.tools[k] ?? 0, aimed = ['blow', 'alcohol', 'salt'].includes(k);
    const b = el('button', { type: 'button', className: 'tool' + (ui.tool === k ? ' on' : ''), title: t('pz.toolTip.' + k), disabled: k !== 'tape' && left <= 0 });
    b.dataset.tool = k; b.append(el('em', { textContent: ICON[k] }), el('span', { textContent: t('pz.tool.' + k) }), el('b', { textContent: '×' + left }));
    b.onclick = () => { if (aimed) { ui.tool = ui.tool === k ? null : k; panels(); draw(); } else if (k !== 'tape') play([k]); else say(t('pz.toolTip.tape')); };
    tools.append(b);
  }
  $('pzToolsLabel').hidden = !tools.children.length;
  const goals = $('pzGoals'); goals.replaceChildren();
  st.goals.forEach((g, i) => {
    const row = el('div', { className: 'goal' + (g.ok ? ' ok' : '') });
    const sw = el('span', { className: 'sw' }); sw.style.setProperty('--target', g.target ?? '#fff'); sw.style.setProperty('--now', g.now ?? 'transparent');
    const bar = el('span', { className: 'bar' }, el('i')); bar.firstChild.style.width = Math.round(g.fill * 100) + '%'; bar.firstChild.style.background = g.now ?? 'transparent';
    const hue = !g.now || g.clean ? '' : g.dE <= (lv.goals[i].dE ?? 9) ? t('pz.hueOk') : t('pz.hueOff');
    row.append(el('b', { textContent: g.ok ? '✓' : String(i + 1) }), sw, el('span', { className: 'col' }, bar, el('small', { textContent: `${Math.round(g.fill * 100)}% ${hue}` })));
    goals.append(row);
  });
  for (const d of 'LRUD') $('tilt' + d).disabled = !(lv.tilt ?? 'LRUD').includes(d);
  for (const d of 'LRUD') $('tilt' + d).hidden = !(lv.tilt ?? 'LRUD').includes(d);
  $('pzUndo').disabled = !E.canUndo(); $('pzReset').disabled = !st.moves;
}
let sayTimer = 0;
function say(text, ms = 2600) { const b = $('toast'); b.textContent = text; b.classList.add('on'); clearTimeout(sayTimer); sayTimer = setTimeout(() => b.classList.remove('on'), ms); }

// ---- play
const lock = on => { document.body.classList.toggle('busy', on); };
async function play(mv) {
  if (!ui.level || ui.won || E.busy()) return { ok: false, why: 'busy' };
  const why = E.refuse(mv);
  if (why) { if (why !== 'busy') say(t('pz.no.' + why)); return { ok: false, why }; }
  ui.marks.push(lapse.mark()); ui.hintMove = null;
  ui.pending = ['blow', 'alcohol', 'salt'].includes(mv[0]) ? mv : null;
  if (mv[0] === 'tape') sound.ui.tape(); else if (mv[0] === 'tilt') sound.ui.water(); else if (mv[0] === 'mist') sound.ui.water(); else if (mv[0] === 'salt') sound.ui.size();
  lock(true); draw();
  let r;
  try { r = await E.apply(mv); } finally { ui.pending = null; lock(false); }
  if (ui.tool && !(E.state().tools[ui.tool] > 0)) ui.tool = null;
  if (ui.paint && !(E.state().left[ui.paint] > 0)) ui.paint = Object.keys(E.state().left).find(p => E.state().left[p] > 0) ?? null;
  panels(); draw();
  if (r.clear) await won();
  return r;
}
E.on((e, d) => {
  if (e === 'tilting') { const s = $('stage').style; s.transform = d ? { L: 'rotateY(-9deg)', R: 'rotateY(9deg)', U: 'rotateX(9deg)', D: 'rotateX(-9deg)' }[d] : ''; }
  if (e === 'drying') { if (d) sound.preview('dryer'); }
});
async function undo() { if (E.busy() || ui.won || !E.canUndo()) return; lock(true); await E.undo(); const m = ui.marks.pop(); if (m) lapse.rewind(m); lock(false); ui.hintMove = null; sound.ui.undo(); panels(); draw(); }
async function restart() { if (E.busy() || ui.finishing) return; lock(true); ui.won = false; ui.marks = []; ui.hintMove = null; await E.reset(); lapse.reset(); await lapse.grab(true); lock(false); ui.paint = Object.keys(ui.level.paints)[0]; ui.tool = null; panels(); draw(); }
async function openLevel(lv) {
  if (!lv || E.busy() || ui.finishing) return;
  document.body.classList.remove('listing'); $('pzWin').close?.();
  lock(true); ui.level = lv; ui.won = false; ui.marks = []; ui.tool = null; ui.hintMove = null; ui.paint = Object.keys(lv.paints)[0];
  try { await E.load(lv); lapse.reset(); await lapse.grab(true); } finally { lock(false); }
  try { localStorage.setItem('wc.puzzleLast', lv.id); } catch {}
  panels(); draw();
}
// the hint shows the next move of the solution, as long as the player is still on its path
function hint() {
  if (E.busy() || ui.won) return;
  const done = E.state().list, sol = ui.level.solution;
  if (!done.every((m, i) => m.join() === sol[i]?.join())) { say(t('pz.hintOff'), 4000); return; }
  const mv = sol[done.length]; if (!mv) return;
  ui.hintMove = mv;
  say(`${t('pz.hint')}: ${describe(mv)}`, 4500); draw();
}
function describe([op, a, b]) {
  if (op === 'drop') return t('pz.do.drop', { p: pigName(b) });
  if (op === 'tilt') return t('pz.do.tilt', { d: { L: '←', R: '→', U: '↑', D: '↓' }[a] });
  return t('pz.tool.' + op);
}
async function won() {
  ui.won = true; ui.finishing = true; lock(true);
  const lv = ui.level, st = E.state(), par = lv.par ?? lv.solution.length, stars = starsFor(st.moves, par);
  await lapse.grab(true);
  await E.peel(); sound.ui.tape(); draw(); await lapse.grab(true);
  const thumb = await thumbnail(), old = progress[lv.id];
  progress = store.read();
  progress[lv.id] = { stars: Math.max(stars, old?.stars ?? 0), moves: Math.min(st.moves, old?.moves ?? Infinity), thumb };
  store.write(progress);
  if (!FAST) await new Promise(r => setTimeout(r, 900));
  ui.finishing = false; lock(false);
  $('winStars').textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars);
  $('winMoves').textContent = t('pz.winMoves', { n: st.moves, par });
  $('winNext').hidden = LEVELS.indexOf(lv) === LEVELS.length - 1;
  $('winMsg').textContent = '';
  if (!$('pzWin').open) $('pzWin').showModal();
}
// the finished sheet with its pencil lines
async function picture(w) {
  const im = await createImageBitmap(await core.look()), cv = new OffscreenCanvas(w, Math.round(w * 3 / 4)), g = cv.getContext('2d');
  g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, cv.width, cv.height); lines(g, cv.width, cv.height);
  return cv;
}
function lines(g, w, h) { g.save(); g.globalCompositeOperation = 'multiply'; g.setTransform(w / BOARD.w, 0, 0, h / BOARD.h, 0, 0); outline(g, shapesOf(ui.level), 1, 'rgba(59,49,41,.8)'); g.restore(); }
async function thumbnail() { const b = await (await picture(200)).convertToBlob({ type: 'image/webp', quality: .8 }); return new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(b); }); }
const fileName = ext => `drop-bloom-${ui.level.id}-${new Date().toISOString().slice(0, 10)}.${ext}`;
$('winPNG').onclick = async () => { downloadBlob(await (await picture(2048)).convertToBlob({ type: 'image/png' }), fileName('png')); $('winMsg').textContent = t('export.pngDone'); };
$('winGIF').onclick = async () => {
  $('winMsg').textContent = t('export.making'); $('winGIF').disabled = true;
  try { const b = await lapse.gif({ over: lines }); if (b) { downloadBlob(b, fileName('gif')); $('winMsg').textContent = t('pz.gifDone'); } } finally { $('winGIF').disabled = false; }
};
$('winNext').onclick = () => openLevel(LEVELS[LEVELS.indexOf(ui.level) + 1]);
$('winAgain').onclick = () => { $('pzWin').close(); restart(); };
$('winList').onclick = () => { $('pzWin').close(); showList(); };
$('pzWin').addEventListener('cancel', e => e.preventDefault());

// ---- the level list
function showList() {
  if (E.busy() || ui.finishing) return;
  if ($('pzWin').open) $('pzWin').close();
  const open = unlocked(), box = $('pzLevels'); box.replaceChildren();
  let total = 0;
  for (const ch of CHAPTERS) {
    const grid = el('div', { className: 'lvGrid' });
    LEVELS.forEach((lv, i) => {
      if (lv.ch !== ch) return;
      const p = progress[lv.id]; total += p?.stars ?? 0;
      const b = el('button', { type: 'button', className: 'lv' + (p ? ' done' : ''), disabled: !open[i], title: t('pz.lv.' + lv.id) });
      b.dataset.id = lv.id;
      const pic = el('span', { className: 'pic' }); if (p?.thumb) pic.style.backgroundImage = `url(${p.thumb})`; else pic.textContent = open[i] ? String(i + 1) : '·';
      b.append(pic, el('span', { className: 'nm', textContent: t('pz.lv.' + lv.id) }), el('span', { className: 'st', textContent: p ? '★'.repeat(p.stars) + '☆'.repeat(3 - p.stars) : ' ' }));
      b.onclick = () => { sound.ui.paper(); openLevel(lv); };
      grid.append(b);
    });
    box.append(el('div', { className: 'chap' }, el('h3', { textContent: t('pz.ch.' + ch) }), grid));
  }
  $('pzStars').textContent = `★ ${total} / ${LEVELS.length * 3}`;
  ui.level = null; draw();
  document.body.classList.add('listing');
}

// ---- input
const pos = e => { const r = over.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * BOARD.w, (e.clientY - r.top) / r.height * BOARD.h]; };
function hit(x, y) {
  const lv = ui.level, h = { x, y };
  const w = lv.wells.findIndex(s => Math.hypot(s[0] - x, s[1] - y) < 34); if (w >= 0) h.well = w;
  const g = (lv.gates ?? []).findIndex(({ r }) => x > r[0] - 14 && x < r[0] + r[2] + 14 && y > r[1] - 12 && y < r[1] + r[3] + 12); if (g >= 0) h.gate = g;
  return h;
}
over.addEventListener('pointermove', e => {
  if (!ui.level || ui.won) return;
  const [x, y] = pos(e); ui.hover = hit(x, y);
  if (ui.drag) ui.drag.deg = Math.hypot(x - ui.drag.x, y - ui.drag.y) > 8 ? Math.round(Math.atan2(y - ui.drag.y, x - ui.drag.x) * 180 / Math.PI / 5) * 5 : null;
  over.style.cursor = ui.tool ? 'crosshair' : ui.hover.well !== undefined || ui.hover.gate !== undefined ? 'pointer' : 'default';
  draw();
});
over.addEventListener('pointerleave', () => { if (!ui.drag) { ui.hover = null; draw(); } });
over.addEventListener('pointerdown', e => {
  if (!ui.level || ui.won || E.busy() || e.button) return;
  const [x, y] = pos(e); ui.hover = hit(x, y);
  if (ui.tool === 'blow') { over.setPointerCapture(e.pointerId); ui.drag = { x: Math.round(x), y: Math.round(y), deg: null }; return; }
  if (ui.tool) { play([ui.tool, Math.round(x), Math.round(y)]); return; }
  if (ui.hover.gate !== undefined) { play(['tape', ui.hover.gate]); return; }
  if (ui.hover.well !== undefined && ui.paint) play(['drop', ui.hover.well, ui.paint]);
});
over.addEventListener('pointerup', () => { const d = ui.drag; ui.drag = null; if (!d) return; if (d.deg == null) { say(t('pz.toolTip.blow')); draw(); return; } play(['blow', d.x, d.y, d.deg]); });
for (const d of 'LRUD') $('tilt' + d).onclick = () => play(['tilt', d]);
window.addEventListener('keydown', e => {
  if (!ui.level || document.querySelector('dialog[open]')) return;
  const d = { ArrowLeft: 'L', ArrowRight: 'R', ArrowUp: 'U', ArrowDown: 'D' }[e.key];
  if (d) { e.preventDefault(); if (!e.repeat) play(['tilt', d]); }
  else if ((e.key === 'z' || e.key === 'Z') && !e.repeat) undo();
  else if ((e.key === 'r' || e.key === 'R') && !e.repeat) restart();
  else if (e.key === 'Escape') { ui.tool = null; panels(); draw(); }
  else if (/^[1-9]$/.test(e.key)) { const b = $('pzPaints').children[+e.key - 1]; if (b && !b.disabled) b.click(); }
});
$('pzUndo').onclick = undo; $('pzReset').onclick = restart; $('pzHint').onclick = hint; $('pzList').onclick = showList;
$('pzHome').onclick = $('pzHome2').onclick = () => { if (!E.busy() && !ui.finishing) location.href = './index.html' + location.search; };
// sound and language share the free sheet's settings
$('vol').value = sound.volume; $('vol').oninput = () => { sound.volume = $('vol').value; };
const syncMute = () => { $('mute').textContent = sound.muted ? '🔇' : '🔊'; $('mute').classList.toggle('on', sound.muted); };
$('mute').onclick = () => { sound.muted = !sound.muted; syncMute(); }; syncMute();
for (const [k, v] of Object.entries(LANGS)) $('langSel').append(el('option', { value: k, textContent: v }));
$('langSel').value = getLang(); $('langSel').onchange = () => setLang($('langSel').value);
onLang(() => { document.title = t('app.title'); if (ui.level) { panels(); draw(); } else showList(); });

if (q.get('level')) await openLevel(LEVELS.find(l => l.id === q.get('level'))); else showList();
$('loading').classList.add('hide');
window.__game.ready = true;
