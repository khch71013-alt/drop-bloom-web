// Game screen for Phase 1: drops only. Everything the user does goes through core.js.
import { createCore, PALETTE, PAPERS } from './core.js';
import { measureSpeed, chooseTier, lower, saveTier, setVerify, setManual, resetTier, KEEP } from './bench.js';
import { createLineArt, loadManifest, decodeImport, toLineArt, lineArtPNG, PROMPT } from './lineart.js';
import { works, snapshotWork, restoreWork, renderPicture, downloadBlob, copyPNG, AUTOSAVE_ID } from './works.js';
import { createSign, createPad } from './sign.js';
import { createBook, factsOf } from './book.js';
import { createOnboarding } from './onboarding.js';
import { t, apply as applyI18n, setLang, getLang, onLang, lineTitle, LANGS, missingKeys } from './i18n.js';
import { track, watch as watchEvents, events as eventLog } from './analytics.js';
import { createSound } from './sound.js';
import { createTimelapse } from './timelapse.js';

// ---- no WebGPU, no game: say so plainly instead of a blank sheet (R1/R2). The sim's own init
// errors land in the hidden #error element; those are shown the same way.
function fatal(msg) {
  const el = document.getElementById('fatal'); if (!el || el.classList.contains('on')) return;   // first message wins
  if (/no graphics adapter|requestAdapter/i.test(msg)) msg = t('fatal.noAdapter'); else if (/navigator.gpu|WebGPU is not/i.test(msg)) msg = t('fatal.noWebGPU');
  document.getElementById('fatalMsg').textContent = msg;
  el.classList.add('on'); document.getElementById('loading')?.classList.add('hide');
  window.__game = Object.assign(window.__game ?? {}, { fatal: msg });
}
{
  const err = document.getElementById('error');
  if (err) new MutationObserver(() => { const m = err.textContent.trim(); if (m) fatal(m); }).observe(err, { childList: true, characterData: true, subtree: true });
  if (!navigator.gpu) fatal(t('fatal.noWebGPU'));
  else navigator.gpu.requestAdapter().then(a => { if (!a) fatal(t('fatal.noAdapter')); }).catch(e => fatal(String(e)));
}
applyI18n();

const cfg = window.__gameConfig ?? {};
const $ = id => document.getElementById(id);
const stage = $('stage'), canvas = $('canvas'), input = $('gameInput'), ring = $('holdRing');
const loading = $('loading'), loadingText = $('loadingText');
const T_PAGE = performance.now();
const say = t => { if (loadingText) loadingText.textContent = t; };

// ---- state the UI owns
const ui = { pigment: PALETTE[5], waterOnly: false, water: 0.6, amount: 0.5, size: 'medium', hover: null };
let dirty = false, autosaving = false;   // the sheet changed since the last save/autosave (autosave below)
const MAX_TAPS_PER_S = 8;
let tapTimes = [];

const core = await createCore({ paper: cfg.paper, seed: cfg.seed, lockstep: cfg.lockstep });
const tierInfo = { tier: cfg.tier, source: cfg.source, saved: cfg.saved, bench: null };
window.__game = { core, ui, ready: false, tier: tierInfo };
// ---- sound: simulation events are wired inside; the props call sound.ui.* below. Audio starts on the first gesture.
const sound = createSound({ core });
window.__game.sound = sound;
window.addEventListener('pointerdown', () => sound.ensure(), { once: true, capture: true });

// ---- auto tier (config.js decides whether this launch benchmarks). Returns true if reloading.
const TIER_LABEL = new Proxy({}, { get: (_, k) => t('tier.' + k) });
async function setupTier() {
  if (cfg.lockstep) return false;
  const sinceLoad = () => performance.now() - T_PAGE;
  if (cfg.bench) {
    say(t('loading.bench'));
    while (sinceLoad() < 1200) await new Promise(r => setTimeout(r, 50));   // warm-up frames pass
    const m = await measureSpeed(core);
    const { pick, predicted } = chooseTier(m.ratio, cfg.tier, cfg.SIZES);
    tierInfo.bench = { measuredAt: cfg.tier, ...m, predicted, pick };
    saveTier(pick, { ratio: m.ratio, measuredAt: cfg.tier, predicted, fps: m.fps });
    setVerify(pick !== cfg.tier);
    if (pick !== cfg.tier) { say(t('loading.tierPick', { tier: TIER_LABEL[pick] })); location.replace(location.pathname); return true; }
    core.clear(); return false;
  }
  if (cfg.verify) {
    say(t('loading.verify'));
    while (sinceLoad() < 1200) await new Promise(r => setTimeout(r, 50));
    const m = await measureSpeed(core);
    tierInfo.bench = { measuredAt: cfg.tier, ...m, verify: true };
    if (m.ratio < KEEP && cfg.tier !== 'low') {
      const down = lower(cfg.tier);
      saveTier(down, { ratio: m.ratio, measuredAt: cfg.tier, steppedDownFrom: cfg.tier, fps: m.fps });
      setVerify(true);                       // check the lower tier too
      say(t('loading.tierDown', { tier: TIER_LABEL[down] })); location.replace(location.pathname); return true;
    }
    saveTier(cfg.tier, { ...(cfg.saved ?? {}), verified: m.ratio, fps: m.fps });
    setVerify(false);
    core.clear(); return false;
  }
  return false;
}
if (await setupTier()) { await new Promise(() => {}); }   // reloading: nothing more to do here
// The first second after load draws at 60-80 ms a frame (pipelines warming up): keep the cover on.
(async () => { while (!cfg.lockstep && performance.now() - T_PAGE < 1000) await new Promise(r => setTimeout(r, 50)); loading?.classList.add('hide'); })();

// ---- palette
const palette = $('gamePalette');
for (const p of core.pigments()) {
  const b = document.createElement('button');
  b.className = 'swatch'; b.title = p.name; b.style.setProperty('--c', p.masstone); b.style.setProperty('--t', p.tint);   // game.css paints the dried cake
  b.addEventListener('click', () => { ui.pigment = p.name; ui.waterOnly = false; syncPalette(); sound.ui.tin(); });
  b.dataset.name = p.name;
  palette.appendChild(b);
}
const waterBtn = document.createElement('button');
waterBtn.className = 'swatch water'; waterBtn.title = t('palette.water');
waterBtn.addEventListener('click', () => { ui.waterOnly = !ui.waterOnly; syncPalette(); sound.ui.water(); });
palette.appendChild(waterBtn);
function syncPalette() {
  for (const b of palette.querySelectorAll('.swatch')) b.classList.toggle('on', b === waterBtn ? ui.waterOnly : (!ui.waterOnly && b.dataset.name === ui.pigment));
}
syncPalette();

// ---- water / pigment pad (x: water, y: pigment)
const pad = $('pad'), knob = $('padKnob');
function syncPad() { knob.style.left = `${ui.water * 100}%`; knob.style.top = `${(1 - ui.amount) * 100}%`; }
function padPick(e) {
  const r = pad.getBoundingClientRect();
  ui.water = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
  ui.amount = Math.min(1, Math.max(0, 1 - (e.clientY - r.top) / r.height));
  syncPad(); sound.ui.pad();
}
pad.addEventListener('pointerdown', e => { pad.setPointerCapture(e.pointerId); padPick(e); });
pad.addEventListener('pointermove', e => { if (e.buttons) padPick(e); });
for (const b of document.querySelectorAll('[data-preset]')) {
  b.addEventListener('click', () => { const [w, a] = b.dataset.preset.split(',').map(Number); ui.water = w; ui.amount = a; syncPad(); });
}
syncPad();

// ---- size, paper, actions
for (const b of document.querySelectorAll('[data-size]')) {
  b.addEventListener('click', () => { ui.size = b.dataset.size; for (const o of document.querySelectorAll('[data-size]')) o.classList.toggle('on', o === b); sound.ui.size(); });
}
const paperSel = $('paper');
for (const key of Object.keys(PAPERS)) paperSel.appendChild(Object.assign(document.createElement('option'), { value: key, textContent: t('paper.' + key) }));
paperSel.value = core.paperKey();
// a new sheet of another paper wipes the paint: ask first when there is any
paperSel.addEventListener('change', () => {
  const painted = core.log().some(e => e.op === 'inject' || e.op === 'water');
  if (painted && !confirm(t('paper.confirm'))) { paperSel.value = core.paperKey(); return; }
  core.newPaper(paperSel.value, Date.now() % 100000); currentWork = null; sign.show(false);
});
$('newPaper').addEventListener('click', () => core.newPaper(paperSel.value, Date.now() % 100000));
$('wetPaper').addEventListener('click', () => core.dampen(0.8));
$('undo').addEventListener('click', () => { core.undo(); sound.ui.undo(); });
$('clear').addEventListener('click', () => core.clear());
const dryer = $('dryer');
const dryOn = on => { core.setDrying(on); dryer.classList.toggle('on', on); };
dryer.addEventListener('pointerdown', e => { dryer.setPointerCapture(e.pointerId); dryOn(true); });
dryer.addEventListener('pointerup', () => dryOn(false));
dryer.addEventListener('pointercancel', () => dryOn(false));
window.addEventListener('keydown', e => { if ((e.key === 'd' || e.key === 'D') && !e.repeat) dryOn(true); if ((e.ctrlKey || e.metaKey) && e.key === 'z') { core.undo(); sound.ui.undo(); } if (e.key === 'w' || e.key === 'W') { ui.waterOnly = !ui.waterOnly; syncPalette(); sound.ui.water(); } });
window.addEventListener('keyup', e => { if (e.key === 'd' || e.key === 'D') dryOn(false); });

// ---- sheet size (tier): auto (benchmark) or the player's choice; a change reloads the page
const tierSel = $('tierSel');
if (tierSel) {
  tierSel.value = cfg.source === 'manual' ? cfg.tier : 'auto';
  tierSel.title = cfg.source === 'url' ? t('tier.urlFixed', { tier: TIER_LABEL[cfg.tier] }) : t('tier.now', { tier: TIER_LABEL[cfg.tier] }) + (cfg.source === 'saved' || cfg.source === 'bench' ? t('tier.autoSuffix') : '');
  tierSel.addEventListener('change', () => {
    const v = tierSel.value;
    if (!confirm(t('tier.confirm'))) { tierSel.value = cfg.source === 'manual' ? cfg.tier : 'auto'; return; }
    if (v === 'auto') resetTier(); else { resetTier(); setManual(v); }
    location.replace(location.pathname);
  });
}

// ---- line art: a guide drawn over the paint on its own canvas; the simulation never sees it
const lineart = createLineArt(stage, $('lineart'));
window.__game.lineart = lineart;
// the signature layer; the signature itself is remembered once drawn
const sign = createSign(stage, $('sign'));
window.__game.sign = sign;
try { const s = localStorage.getItem('wc.signature'); if (s) sign.setImage(s); } catch {}
window.__game.lineartTools = { decodeImport, toLineArt, lineArtPNG, loadManifest, PROMPT };
const lineSel = $('lineSel');
let manifest = [];
try { manifest = await loadManifest(); } catch (e) { console.warn('lineart manifest', e); }
for (const e of manifest) lineSel.appendChild(Object.assign(document.createElement('option'), { value: e.id, textContent: lineTitle(e) }));
const book = createBook({ works, manifest, t });
window.__game.book = book;
const importedOpt = Object.assign(document.createElement('option'), { value: '__imported', textContent: t('line.imported'), hidden: true });
lineSel.appendChild(importedOpt);
const importOpt = Object.assign(document.createElement('option'), { value: '__import', textContent: t('line.import') });
lineSel.appendChild(importOpt);
const selectShown = () => { lineSel.value = lineart.info?.kind === 'bundled' ? lineart.info.id : lineart.info?.kind === 'imported' ? '__imported' : ''; };
lineSel.addEventListener('change', async () => {
  const v = lineSel.value;
  if (v === '__import') { selectShown(); openImport(); return; }
  if (v === '') lineart.clear();
  else if (v === '__imported') { /* already shown */ }
  else await lineart.setBundled(manifest.find(e => e.id === v));
});
// import dialog (5.5절): file or paste → grey → "선 감도" threshold → black lines on alpha → preview
const dlg = $('importDlg'), importFile = $('importFile'), prev = $('importPreview'), sens = $('importSens'), sensVal = $('importSensVal'), thick = $('importThick'), applyBtn = $('importApply');
let imported = null, processed = null, importName = '';
async function refreshPreview() {
  if (!imported) return;
  processed = await toLineArt(imported, { sensitivity: +sens.value, thicken: thick.checked });
  const g = prev.getContext('2d'), sc = Math.min(prev.width / processed.width, prev.height / processed.height);
  g.fillStyle = '#fff'; g.fillRect(0, 0, prev.width, prev.height);
  g.drawImage(processed, (prev.width - processed.width * sc) / 2, (prev.height - processed.height * sc) / 2, processed.width * sc, processed.height * sc);
  applyBtn.disabled = false;
}
function openImport() { if (!dlg.open) { dlg.showModal(); sound.ui.tape(); } }
importFile.addEventListener('change', async () => { const f = importFile.files[0]; if (!f) return; importName = f.name; imported = await decodeImport(f); await refreshPreview(); });
sens.addEventListener('input', () => { sensVal.textContent = (+sens.value).toFixed(2); refreshPreview(); });
thick.addEventListener('change', refreshPreview);
$('importPrompt').addEventListener('click', async () => { try { await navigator.clipboard.writeText(PROMPT()); $('importPrompt').textContent = t('import.copied'); setTimeout(() => { $('importPrompt').textContent = t('import.prompt'); }, 1500); } catch {} });
$('importCancel').addEventListener('click', () => dlg.close());
applyBtn.addEventListener('click', () => {
  if (processed) { lineart.setImported(processed, { name: importName, sensitivity: +sens.value, thicken: thick.checked }); importedOpt.hidden = false; selectShown(); }
  dlg.close();
});
window.addEventListener('paste', async e => {
  const it = [...(e.clipboardData?.items ?? [])].find(i => i.type.startsWith('image/'));
  if (!it) return;
  importName = t('import.clipboard'); imported = await decodeImport(it.getAsFile()); openImport(); await refreshPreview();
});

// ---- works: save to the gallery, open, export (12절). All local (IndexedDB).
let currentWork = null;            // { id, title, createdAt } of the work on the sheet, if saved/opened
const workTools = { core, lineart, lineArtPNG, decodeImport, manifest, sign };
window.__game.works = works;
window.__game.workTools = { snapshotWork, restoreWork, renderPicture, current: () => currentWork, setCurrent: w => { currentWork = w; } };
const flash = (el, text, ms = 1500) => { const was = el.textContent; el.textContent = text; setTimeout(() => { el.textContent = was; }, ms); };
async function saveWork() {
  const btn = $('save'); btn.disabled = true;
  try {
    const w = await snapshotWork({ ...workTools, tier: cfg.tier, prev: currentWork });
    await works.put(w);
    currentWork = { id: w.id, title: w.title, createdAt: w.createdAt };
    track('work_saved', { drops: w.drops, tier: w.tier, lineart: w.lineart?.kind ?? null });
    flash(btn, t('btn.saved')); sound.ui.paper();
  } catch (e) { console.error(e); flash(btn, t('btn.saveFail'), 2500); }
  finally { btn.disabled = false; }
}
async function openWork(id) {
  const w = await works.get(id);
  if (!w) return;
  if (w.size.w !== core.size.w || w.size.h !== core.size.h) {
    // another sheet size: reload at that tier, then open (config.js reads wc.openPending)
    try { localStorage.setItem('wc.openPending', JSON.stringify({ id, tier: w.tier })); } catch {}
    location.replace(location.pathname); return;
  }
  await restoreWork(w, workTools);
  track('work_opened', { tier: w.tier, auto: !!w.auto });
  // the autosave slot stands in for the work it came from (if that one was saved), never for itself
  currentWork = w.auto ? (w.ref ? { id: w.ref, title: w.refTitle, createdAt: 0 } : null) : { id: w.id, title: w.title, createdAt: w.createdAt };
  selectShown(); paperSel.value = core.paperKey(); dirty = false;
}
const gDlg = $('galleryDlg'), gGrid = $('galleryGrid');
let lastWorksCount = 0;
const showGalleryCount = () => { $('galleryCount').textContent = lastWorksCount ? t('gallery.count', { n: lastWorksCount }) : ''; };
async function showGallery() {
  const list = await works.list();
  $('galleryCount').textContent = list.length ? t('gallery.count', { n: list.length }) : '';
  lastWorksCount = list.length;
  gGrid.replaceChildren();
  if (!list.length) gGrid.appendChild(Object.assign(document.createElement('div'), { className: 'empty', textContent: t('gallery.empty') }));
  for (const w of list) {
    const card = document.createElement('div'); card.className = 'work';
    const img = document.createElement('img'); img.src = URL.createObjectURL(w.thumb); img.alt = w.title;
    const meta = document.createElement('div'); meta.className = 'meta';
    meta.innerHTML = `<b>${w.title}</b><br>${w.size.w}×${w.size.h} · ${t('gallery.drops', { n: w.drops })} · ${w.lineart ? (w.lineart.kind === 'imported' ? t('gallery.imported') : t('gallery.lineart')) : t('gallery.blank')}`;
    if (w.done) { card.classList.add('done'); card.appendChild(Object.assign(document.createElement('span'), { className: 'badge', textContent: t('gallery.done') })); }
    const acts = document.createElement('div'); acts.className = 'acts';
    const open = Object.assign(document.createElement('button'), { type: 'button', textContent: t('gallery.open') });
    open.addEventListener('click', async () => { gDlg.close(); await openWork(w.id); });
    const del = Object.assign(document.createElement('button'), { type: 'button', textContent: t('gallery.delete') });
    del.addEventListener('click', async () => { if (!confirm(t('gallery.deleteConfirm', { title: w.title }))) return; await works.remove(w.id); if (currentWork?.id === w.id) currentWork = null; showGallery(); });
    acts.append(open, del); card.append(img, meta, acts); gGrid.appendChild(card);
  }
  if (!gDlg.open) { gDlg.showModal(); sound.ui.tape(); setTab('works'); }
}
$('save').addEventListener('click', saveWork);
$('gallery').addEventListener('click', showGallery);
$('galleryClose').addEventListener('click', () => gDlg.close());
// the book tab: pages (one per bundled line art, filled by a signed work) and the suggestions
const bookGrid = $('bookGrid'), tryList = $('tryList');
let bookURLs = [];
async function showBook() {
  for (const u of bookURLs) URL.revokeObjectURL(u); bookURLs = [];
  const s = await book.render(bookGrid, tryList, {
    lineTitle, thumbURL: w => { const u = URL.createObjectURL(w.thumb); bookURLs.push(u); return u; },
    onOpen: async p => {
      const painted = core.log().some(e => e.op === 'inject' || e.op === 'water');
      if (painted && !confirm(t('paper.confirm'))) return;
      gDlg.close(); titleApi.hide('book');
      core.newPaper(paperSel.value, Date.now() % 100000); sign.show(false); currentWork = null; dirty = false;
      await lineart.setBundled(p.entry); selectShown(); hintList = null; drawHints();
    },
  });
  $('galleryCount').textContent = t('book.count', { n: s.filled, total: s.total });
}
const setTab = which => {
  $('tabWorks').classList.toggle('on', which === 'works'); $('tabBook').classList.toggle('on', which === 'book');
  $('worksPane').hidden = which !== 'works'; $('bookPane').hidden = which !== 'book';
  if (which === 'book') showBook(); else showGalleryCount();
};
$('tabWorks').addEventListener('click', () => setTab('works'));
$('tabBook').addEventListener('click', () => setTab('book'));
window.__game.showBook = async () => { if (!gDlg.open) await showGallery(); setTab('book'); };
window.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && (e.key === 's' || e.key === 'S')) { e.preventDefault(); saveWork(); } });
const xDlg = $('exportDlg'), xMsg = $('exportMsg');
const exportName = () => `${t('export.file')}-${(d => [d.getFullYear(), d.getMonth() + 1, d.getDate(), d.getHours(), d.getMinutes()].map((v, i) => String(v).padStart(i ? 2 : 4, '0')).join(''))(new Date())}.png`;   // local time
$('export').addEventListener('click', () => { xMsg.textContent = ''; xDlg.showModal(); sound.ui.tape(); });
$('exportClose').addEventListener('click', () => xDlg.close());
$('exportPNG').addEventListener('click', async () => {
  try { xMsg.textContent = t('export.making'); const png = await renderPicture(core, lineart, 2048, { withLineArt: $('exportLineArt').checked, sign }); downloadBlob(png, exportName()); track('export', { how: 'png', lineart: $('exportLineArt').checked }); xMsg.textContent = t('export.pngDone'); }
  catch (e) { console.error(e); xMsg.textContent = t('export.fail'); }
});
// the spreading as a GIF: a small frame every 1.5 s while the sheet is alive, from a fresh sheet on
const lapse = createTimelapse({ look: () => core.look(), max: 90 });
window.__game.lapse = lapse;
core.on(e => { if (['paper', 'clear', 'open'].includes(e.op)) lapse.reset(); });
if (!cfg.lockstep) setInterval(() => { if (!document.hidden && !core.idle().paused && !titleApi.shown && core.log().some(e => e.op === 'inject' || e.op === 'water')) lapse.grab().catch(() => {}); }, 1500);
$('exportGIF').addEventListener('click', async () => {
  try {
    if (lapse.count < 2) { xMsg.textContent = t('pz.gifNone'); return; }
    xMsg.textContent = t('export.making'); await lapse.grab(true);
    const gif = await lapse.gif({ width: 640, delay: 10 }); downloadBlob(gif, exportName().replace(/\.png$/, '.gif')); track('export', { how: 'gif' }); xMsg.textContent = t('pz.gifDone');
  } catch (e) { console.error(e); xMsg.textContent = t('export.fail'); }
});
$('exportCopy').addEventListener('click', async () => {
  try { xMsg.textContent = t('export.making'); const png = await renderPicture(core, lineart, 2048, { withLineArt: $('exportLineArt').checked, sign }); await copyPNG(png); xMsg.textContent = t('export.copyDone'); }
  catch (e) { console.error(e); xMsg.textContent = t('export.copyFail'); }
});
// a work waiting to be opened after a reload at its own sheet size
if (cfg.openPending) {
  try { localStorage.removeItem('wc.openPending'); } catch {}
  try { await openWork(cfg.openPending.id); } catch (e) { console.error('open pending work', e); }
}
$('newPaper').addEventListener('click', () => { currentWork = null; sign.show(false); });
$('clear').addEventListener('click', () => { currentWork = null; sign.show(false); });
$('importBtn').addEventListener('click', openImport);

// ---- the paper: tap = drop, hold = a bigger drop; drag does nothing (no brush strokes, by design)
const toGrid = e => { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * core.size.w, (e.clientY - r.top) / r.height * core.size.h]; };
let press = null;
input.addEventListener('pointerdown', e => {
  if (e.button !== 0 && e.pointerType === 'mouse') return;
  try { input.setPointerCapture(e.pointerId); } catch {}   // synthetic events have no active pointer
  press = { id: e.pointerId, x0: e.clientX, y0: e.clientY, t0: performance.now(), moved: false, fill: setTimeout(() => { if (press && !press.moved) sound.ui.hold(); }, 300) };
  const r = stage.getBoundingClientRect();
  ring.style.left = `${e.clientX - r.left}px`; ring.style.top = `${e.clientY - r.top}px`;
  ring.style.transform = 'translate(-50%, -50%) scale(1)'; ring.classList.add('on');
});
input.addEventListener('pointermove', e => {
  ui.hover = toGrid(e);
  if (!press || e.pointerId !== press.id) return;
  if (Math.hypot(e.clientX - press.x0, e.clientY - press.y0) > 8) press.moved = true;
  const held = Math.min(2000, performance.now() - press.t0);
  ring.style.transform = `translate(-50%, -50%) scale(${1 + held / 2000})`;
});
const endPress = e => {
  ring.classList.remove('on');
  if (!press || e.pointerId !== press.id) return;
  clearTimeout(press.fill); sound.ui.release();
  const held = performance.now() - press.t0, moved = press.moved; press = null;
  if (moved) return;                                   // a drag: not a stroke, not a drop
  const now = performance.now(); tapTimes = tapTimes.filter(t => now - t < 1000);
  if (tapTimes.length >= MAX_TAPS_PER_S) return;
  tapTimes.push(now);
  const [x, y] = toGrid(e);
  const water = held > 300 ? Math.min(1, ui.water + 0.5 * Math.min(1, (held - 300) / 1700)) : ui.water;
  if (ui.waterOnly) core.dropWater({ x, y, water, size: ui.size });
  else core.inject({ x, y, pigment: ui.pigment, water, amount: ui.amount, size: ui.size });
};
input.addEventListener('pointerup', endPress);
input.addEventListener('pointercancel', endPress);
input.addEventListener('pointerleave', () => { ui.hover = null; });
input.addEventListener('contextmenu', e => e.preventDefault());

// ---- status: fps (mirrored from the sim's own counter) and the paper's stage under the cursor.
// Frame-rate guard: if an auto-chosen sheet runs under 40 fps for 5 s straight, the next launch
// uses the tier below (noted in the status line; nothing changes mid-painting).
const STAGE_KO = new Proxy({}, { get: (_, k) => t('stage.' + k) });
const fpsEl = $('fps'), status = $('status');
let slowFor = 0, stepped = false, note = '';
setInterval(async () => {
  let stage = '';
  if (ui.hover) { try { const s = await core.sense(ui.hover[0], ui.hover[1], 6); stage = STAGE_KO[s.stage] ?? s.stage ?? ''; } catch {} }
  status.innerHTML = `<b>${stage || t('status.paper')}</b> · ${fpsEl?.textContent || ''} · ${core.size.w}×${core.size.h} · ${core.time().toFixed(0)}s${note}`;
}, 250);
if (!cfg.lockstep && (cfg.source === 'saved' || cfg.source === 'bench') && performance.now() - T_PAGE >= 0) {
  setInterval(() => {
    if (stepped || performance.now() - T_PAGE < 3000) return;
    const fps = parseFloat(fpsEl?.textContent) || 60;
    slowFor = fps < 40 ? slowFor + 1 : 0;
    if (slowFor >= 5 && cfg.tier !== 'low') {
      stepped = true; const down = lower(cfg.tier);
      saveTier(down, { ...(cfg.saved ?? {}), steppedDownFrom: cfg.tier, slowFps: fps }); setVerify(false);
      note = ` · <span class="warn">${t('status.slow', { tier: TIER_LABEL[down] })}</span>`;
    }
  }, 1000);
}

// ---- hint dots (suggested drop points) over the line art; only the onboarding shows them
const hintsEl = $('hints');
let hintList = null;
function drawHints() {
  hintsEl.replaceChildren();
  const box = lineart.fitBox();
  if (!hintList || !box) return;
  hintList.forEach((h, i) => {
    const d = document.createElement('div'); d.className = 'hint-dot'; d.textContent = String(i + 1); d.title = h.note ?? '';
    d.style.left = `${box.x + h.x * box.w}px`; d.style.top = `${box.y + h.y * box.h}px`;
    hintsEl.appendChild(d);
  });
}
new ResizeObserver(drawHints).observe(stage);
lineSel.addEventListener('change', () => { if (lineSel.value !== (hintList && lineart.info?.id)) { hintList = null; drawHints(); } });

// ---- onboarding (6.4절): first launch, or the "안내" button, or ?onboarding=1
const onboarding = createOnboarding({ core, ui, lineart, manifest, onHints: h => { hintList = h; drawHints(); },
  els: { coach: $('coach'), coachText: $('coachText'), coachStep: $('coachStep'), coachSkip: $('coachSkip'), coachNext: $('coachNext'), lineSel } });
window.__game.onboarding = onboarding;
function C_newPaperForGuide() { lineart.clear(); sign.show(false); selectShown(); currentWork = null; core.newPaper(paperSel.value, Date.now() % 100000); }

// ---- finishing = signing (10-31). The pad draws (or types) a signature, kept for next time; "완성" dries
// the sheet, puts the signature in the corner, saves the work as done and exports the PNG.
const toastEl = $('toast'); let toastT = 0;
const toast = (msg, ms = 2800) => { toastEl.textContent = msg; toastEl.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('on'), ms); };
const sDlg = $('signDlg'), signPad = createPad($('signPad'));
async function openSign() { await signPad.fromDataURL(sign.dataURL); $('signName').value = ''; sDlg.showModal(); sound.ui.tape(); }
$('signBtn').addEventListener('click', openSign);
$('signClear').addEventListener('click', () => signPad.clear());
$('signType').addEventListener('click', () => signPad.typed($('signName').value));
$('signName').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); signPad.typed($('signName').value); } });
$('signCancel').addEventListener('click', () => sDlg.close());
// run the dryer until the sheet reads dry (bounded); in lockstep the sim is stepped instead of waited for
async function dryOut(maxMs = 15000) {
  core.setDrying(true);
  try {
    const t0 = performance.now();
    for (let i = 0; i < 80 && performance.now() - t0 < maxMs; i++) {
      const s = await core.stats();
      if (s.w.max <= 0.004 && s.s.max < 0.0125) break;
      if (cfg.lockstep && core.wait) await core.wait(0.5); else await new Promise(r => setTimeout(r, 250));
    }
  } finally { core.setDrying(false); }
}
async function complete(url) {
  const facts = factsOf({ core, lineart });   // how it was painted, before the finishing dryer runs
  try { localStorage.setItem('wc.signature', url); } catch {}
  await sign.setImage(url);
  const btn = $('signBtn'); btn.disabled = true;
  toast(t('done.drying'), 20000);
  try {
    await dryOut();
    sign.show(true); sound.ui.paper();
    const w = await snapshotWork({ ...workTools, tier: cfg.tier, prev: currentWork, done: true, extra: { facts } });
    await works.put(w); currentWork = { id: w.id, title: w.title, createdAt: w.createdAt }; dirty = false;
    const png = await renderPicture(core, lineart, 2048, { withLineArt: true, sign });
    downloadBlob(png, exportName());
    track('work_done', { drops: w.drops });
    book.check().then(r => { if (r.fresh.length) track('book', { fresh: r.fresh }); }).catch(() => {});
    toast(t('done.toast'));
    return w;
  } catch (e) { console.error(e); toast(t('btn.saveFail')); return null; }
  finally { btn.disabled = false; }
}
$('signApply').addEventListener('click', async () => {
  const url = signPad.toDataURL();
  if (!url) { $('signPad').classList.add('shake'); setTimeout(() => $('signPad').classList.remove('shake'), 500); return; }
  sDlg.close(); await complete(url);
});
window.__game.finish = { openSign, complete, pad: signPad, toast };

// ---- autosave (10-31): the sheet as it is, in one slot, whenever it changed — every 20 s, on the way to the
// title screen, on quit (main.cjs asks before the window closes). "이어 그리기" opens it first.
core.on(e => { if (e.op !== 'open') dirty = true; });
async function autosave() {
  if (!dirty || autosaving) return false;
  autosaving = true;
  try {
    const w = await snapshotWork({ ...workTools, tier: cfg.tier, id: AUTOSAVE_ID, title: t('title.autosave'), extra: { auto: true, ref: currentWork?.id ?? null, refTitle: currentWork?.title ?? null } });
    if (w.drops === 0) await works.remove(AUTOSAVE_ID); else await works.put(w);
    dirty = false; return true;
  } catch (e) { console.warn('autosave', e); return false; }
  finally { autosaving = false; }
}
window.__game.autosave = autosave;
setInterval(() => { if (!cfg.lockstep && !document.hidden) autosave(); }, 20_000);
// ---- title screen (10-31): shown at launch (not in lockstep/probes unless ?title=1, not when a work is
// about to open). The first-run guide waits until the player leaves it.
const title = $('title'), tLang = $('tLang');
let pendingGuide = false;
const titleApi = {
  get shown() { return title.classList.contains('on'); },
  async show() {
    tLang.value = getLang(); $('tVersion').textContent = `v${cfg.version}`;
    for (const b of title.querySelectorAll('.blobs i')) { b.style.animation = 'none'; void b.offsetWidth; b.style.animation = ''; }   // bloom again
    title.classList.add('on');                                   // shown at once; "continue" fills in when the list arrives
    $('tContinue').disabled = true;
    const all = await works.list({ all: true }).catch(() => []);
    const auto = all.find(w => w.id === AUTOSAVE_ID && w.drops > 0), latest = all.find(w => w.id !== AUTOSAVE_ID);
    const pick = auto ?? latest;   // what the player left on the desk first, else the newest gallery work
    $('tContinue').disabled = !pick; $('tContinue').dataset.id = pick?.id ?? '';
  },
  hide(how = 'start') {
    if (!title.classList.contains('on')) return;
    title.classList.remove('on'); sound.ui.paper(); track('title_' + how);
    if (pendingGuide) { pendingGuide = false; setTimeout(() => { if (!onboarding.active) onboarding.start(); }, cfg.lockstep ? 0 : 600); }
  },
};
window.__game.title = titleApi;
$('tMasters').addEventListener('click', async () => { await autosave(); location.href = './masters.html' + (new URLSearchParams(location.search).get('lang') ? '?lang=' + new URLSearchParams(location.search).get('lang') : ''); });
$('tMuseum').addEventListener('click', async () => { await autosave(); location.href = './museum.html'; });
$('tPuzzle').addEventListener('click', async () => { await autosave(); location.href = './puzzle.html' + location.search; });
$('tStart').addEventListener('click', async () => { await autosave(); titleApi.hide('start'); if (core.log().length) { lineart.clear(); sign.show(false); selectShown(); currentWork = null; core.newPaper(paperSel.value, Date.now() % 100000); dirty = false; } });
$('tContinue').addEventListener('click', async () => { const id = $('tContinue').dataset.id; titleApi.hide('continue'); if (id) await openWork(id); });
$('tGallery').addEventListener('click', () => { titleApi.hide('gallery'); showGallery(); });
$('tGuide').addEventListener('click', () => { pendingGuide = false; titleApi.hide('guide'); C_newPaperForGuide(); onboarding.start(); });
$('tQuit').addEventListener('click', async () => { track('quit'); await autosave(); if (window.desk?.quit) window.desk.quit(); else window.close(); });
$('tQuit').hidden = !window.desk?.quit;   // only the Electron shell can quit (preload.cjs)
tLang.addEventListener('change', () => setLang(tLang.value));
$('home').addEventListener('click', async () => { if (onboarding.active) onboarding.skip(); await autosave(); titleApi.show(); });
{
  const q = new URLSearchParams(location.search), want = q.get('onboarding'), wantTitle = q.get('title');
  const auto = want === '1' || (want !== '0' && !cfg.lockstep && !onboarding.seen() && cfg.source !== 'url');
  const showTitle = wantTitle === '1' || (wantTitle !== '0' && !cfg.lockstep && !cfg.openPending);
  if (showTitle) { pendingGuide = auto; titleApi.show(); }
  else if (auto) setTimeout(() => onboarding.start(), cfg.lockstep ? 0 : 1200);
}

// ---- info: version, open-source notices, privacy policy (served from game/)
const infoDlg = $('infoDlg'), infoText = $('infoText');
$('infoVersion').textContent = `v${cfg.version}`;
// the privacy policy exists in ko/en/ja; other languages read the English one
const showDoc = async file => { try { let r = await fetch(file); if (!r.ok && /privacy\./.test(file)) r = await fetch('./privacy.en.md'); infoText.textContent = await r.text(); } catch (e) { infoText.textContent = String(e); } };
$('info').addEventListener('click', () => { showDoc('./NOTICE.md'); infoDlg.showModal(); sound.ui.tape(); });
// ---- sound controls: volume and mute, remembered
const volEl = $('vol'), muteBtn = $('mute');
const syncSound = () => { volEl.value = sound.volume; muteBtn.textContent = sound.muted ? '🔇' : '🔊'; muteBtn.title = t(sound.muted ? 'sound.unmute' : 'sound.mute'); muteBtn.classList.toggle('on', sound.muted); };
volEl.addEventListener('input', () => { sound.volume = +volEl.value; if (sound.muted && +volEl.value > 0) sound.muted = false; syncSound(); });
volEl.addEventListener('change', () => sound.ui.tin());
muteBtn.addEventListener('click', () => { sound.muted = !sound.muted; syncSound(); });
syncSound();
// per-sound levels: one slider per sound, grouped; releasing a slider plays that sound at its level
const mixDlg = $('soundDlg'), mixList = $('mixList');
const MIX_GROUPS = [['sfx.group.paint', ['drop', 'water', 'fill']], ['sfx.group.props', ['tin', 'jar', 'tick']], ['sfx.group.desk', ['dryer', 'brush', 'paper', 'tape', 'undo']], ['sfx.group.puzzle', ['effect', 'chime']]];
function buildMix() {
  mixList.replaceChildren();
  for (const [gk, keys] of MIX_GROUPS) {
    mixList.appendChild(Object.assign(document.createElement('div'), { className: 'h', textContent: t(gk) }));
    for (const k of keys) {
      const id = `mix-${k}`, v = sound.mix.get(k);
      const lab = Object.assign(document.createElement('label'), { htmlFor: id, textContent: t('sfx.' + k) });
      const inp = Object.assign(document.createElement('input'), { type: 'range', id, min: '0', max: '1', step: '0.05', value: String(v) });
      const out = Object.assign(document.createElement('output'), { textContent: `${Math.round(v * 100)}%` });
      inp.addEventListener('input', () => { sound.mix.set(k, +inp.value); out.textContent = `${Math.round(+inp.value * 100)}%`; });
      inp.addEventListener('change', () => sound.preview(k));
      mixList.append(lab, inp, out);
    }
  }
}
$('soundCfg').addEventListener('click', () => { buildMix(); mixDlg.showModal(); sound.ui.tape(); });
$('mixReset').addEventListener('click', () => { sound.mix.reset(); buildMix(); });
$('soundClose').addEventListener('click', () => mixDlg.close());
window.__game.soundUI = { buildMix };
$('infoLicenses').addEventListener('click', () => showDoc('./NOTICE.md'));
$('infoPrivacy').addEventListener('click', () => showDoc(`./privacy.${getLang()}.md`));
$('infoClose').addEventListener('click', () => infoDlg.close());
window.__game.events = eventLog;

// ---- language: static strings re-apply; the selects and an open guide redraw theirs
const langSel = $('langSel');
langSel.value = getLang();
langSel.addEventListener('change', () => setLang(langSel.value));
window.__game.i18n = { t, setLang, getLang, langs: Object.keys(LANGS), missingKeys };
onLang(() => {
  langSel.value = getLang(); tLang.value = getLang();
  for (const o of paperSel.options) o.textContent = t('paper.' + o.value);
  for (const o of lineSel.options) { const e = manifest.find(m => m.id === o.value); if (e) o.textContent = lineTitle(e); }
  importedOpt.textContent = t('line.imported'); importOpt.textContent = t('line.import');
  waterBtn.title = t('palette.water');
  tierSel.title = cfg.source === 'url' ? t('tier.urlFixed', { tier: TIER_LABEL[cfg.tier] }) : t('tier.now', { tier: TIER_LABEL[cfg.tier] }) + (cfg.source === 'saved' || cfg.source === 'bench' ? t('tier.autoSuffix') : '');
  onboarding.refresh(); syncSound();
});

// ---- play events, local only (13절)
watchEvents(core, cfg);
onboarding.onEnd = how => track('onboarding_' + how);

// Everything above is wired: scripts and the Electron shell wait for this.
window.__game.ready = true;
