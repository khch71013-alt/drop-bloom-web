// The title screen as the entrance of an exhibition (12-17): on a pen-drawn wall, one painting as its line drawing,
// coloured a drop at a time by falling drops, then the next one. Beside it the player's two newest finished paintings
// (line drawings until there are any). game.js shows and hides #title and owns the other buttons.
import { t, onLang, getLang } from './i18n.js';
import { gallery, hangs, progress } from './masters/store.js';
import { partMap, lineCanvas } from './masters/lines.js';
import { drawRooms } from './ink.js';

const $ = id => document.getElementById(id), title = $('title'), q = new URLSearchParams(location.search);
const PAINTINGS = await (await fetch('./masters/paintings.json')).json(), tr = o => o?.[getLang()] ?? (getLang() === 'zh' ? o?.['zh-TW'] : undefined) ?? o?.en ?? o?.ko ?? '';
const lang = q.get('lang') ? '&lang=' + q.get('lang') : '', paintURL = p => `./masters.html?p=${p.id}&fw=${p.frame[2]}&fh=${p.frame[3]}${lang}`;
const SHOWN = ['sunflowers', 'great-wave', 'mona-lisa', 'starry-night', 'red-fuji', 'pearl', 'almond', 'cafe-terrace'].map(id => PAINTINGS.find(p => p.id === id)).filter(Boolean);
const still = matchMedia('(prefers-reduced-motion: reduce)').matches, nap = ms => new Promise(r => setTimeout(r, ms));
const go = async url => { await window.__game?.autosave?.().catch?.(() => {}); location.href = url; };
let now = null, works = [];

function words() {
  const p = now ?? SHOWN[0]; $('lobbyName').textContent = tr(p.title); $('lobbyBy').textContent = `${tr(p.artist)}, ${p.year}`;
  const last = PAINTINGS.find(x => x.id === progress.latest()), r = $('tResume'); r.hidden = !last; if (last) { r.textContent = t('ms.continue', { title: tr(last.title) }); r.onclick = () => go(paintURL(last)); } $('tMasters').classList.toggle('main', !last);
  $('tMuseum').dataset.sub = `${works.length} / ${PAINTINGS.length}`;
}
async function side() {
  works = (await gallery.all()).filter(hangs).sort((a, b) => b.at - a.at); words();
  const empty = PAINTINGS.filter(p => !works.some(w => w.id === p.id) && !SHOWN.slice(0, 3).includes(p));
  for (const [i, f] of [...title.querySelectorAll('.inkFrame.side')].entries()) {
    const w = works[i], p = w ? PAINTINGS.find(x => x.id === w.id) : empty[i * 3 + 1]; if (!p) continue; const art = f.querySelector('.art'); f.style.setProperty('--ar', p.frame[2] / p.frame[3]); f.title = tr(p.title); f.onclick = () => go(w && !document.documentElement.hasAttribute('data-web') ? `./museum.html?at=${p.id}${lang}` : paintURL(p));   // web build: no museum
    if (w) { const im = new Image(); im.src = w.thumb; im.alt = ''; art.replaceChildren(im); } else lineCanvas(p, 200, [22, 22, 22], 100).then(c => art.replaceChildren(c)).catch(() => {});
  }
  drawRooms();
}

// ---- colouring: per part, the cells in the order the paint reaches them
const smooth = (seed, W, H, cell) => { const w = Math.ceil(W / cell) + 2, h = Math.ceil(H / cell) + 2, n = new Float32Array(w * h); let s = seed; for (let i = 0; i < n.length; i++) { s = (s * 16807) % 2147483647; n[i] = s / 2147483647; }
  return (x, y) => { const fx = x / cell, fy = y / cell, ix = fx | 0, iy = fy | 0, u = fx - ix, v = fy - iy, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), k = iy * w + ix; return (n[k] * (1 - a) + n[k + 1] * a) * (1 - b) + (n[k + w] * (1 - a) + n[k + w + 1] * a) * b; }; };
async function prepare(p) {
  const { W, H, v } = await partMap(p), N = W * H, lab = new Uint8Array(v), hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), inkC = hex(p.ink ?? '#161616');
  // how far a cell is from a seam; then the seams go to the part beside them
  const d = new Float32Array(N); for (let i = 0; i < N; i++) d[i] = v[i] > 0 && v[i] < 254 ? 1e6 : 0;
  for (let i = W + 1; i < N; i++) if (d[i]) d[i] = Math.min(d[i], d[i - 1] + 1, d[i - W] + 1, d[i - W - 1] + 1.4); for (let i = N - W - 2; i >= 0; i--) if (d[i]) d[i] = Math.min(d[i], d[i + 1] + 1, d[i + W] + 1, d[i + W + 1] + 1.4);
  let edge = []; for (let i = 0; i < N; i++) if (lab[i] > 0 && lab[i] < 254) edge.push(i);
  for (let n = 0; n < 6 && edge.length; n++) { const next = []; for (const i of edge) for (const j of [i - 1, i + 1, i - W, i + W]) if (j >= 0 && j < N && (lab[j] === 254 || lab[j] === 0)) { lab[j] = lab[i]; next.push(j); } edge = next; }
  await nap(0);
  const n1 = smooth(7, W, H, 46), n2 = smooth(91, W, H, 13), col = new Uint8ClampedArray(N * 3), refs = p.regions.map(r => hex(r.ref));
  for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) { const c = refs[lab[i] - 1]; if (!c) continue; const k = 1 + (n1(x, y) - 0.5) * 0.15 + (n2(x, y) - 0.5) * 0.05 + (Math.random() - 0.5) * 0.04 - 0.22 * Math.exp(-d[i] / 3.5), m = 0.05; for (let e = 0; e < 3; e++) col[i * 3 + e] = c[e] * k * (1 - m) + 250 * m; }
  await nap(0);
  // every piece of a part is reached from its middle outwards, sooner where the paper is thirsty
  const seen = new Uint8Array(N), parts = p.regions.map(() => ({ pieces: [], at: 0, size: 0 }));
  for (let s = 0; s < N; s++) {
    if (seen[s] || !lab[s] || lab[s] >= 254) continue; const k = lab[s], cells = [s]; seen[s] = 1; let mid = s;
    for (let a = 0; a < cells.length; a++) { const i = cells[a], x = i % W; if (d[i] > d[mid]) mid = i; for (const j of [x ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) if (j >= 0 && j < N && !seen[j] && lab[j] === k) { seen[j] = 1; cells.push(j); } }
    const buckets = [[mid]], order = []; seen[mid] = 2;
    for (let b = 0; b < buckets.length; b++) { const list = buckets[b]; if (!list) continue; for (let a = 0; a < list.length; a++) { const i = list[a], x = i % W, y = (i / W) | 0; order.push(i); const cost = 1 + ((n2(x, y) * 0.6 + n1(x, y) * 0.4) * 9 | 0); for (const j of [x ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) if (j >= 0 && j < N && seen[j] === 1 && lab[j] === k) { seen[j] = 2; (buckets[b + cost] ??= []).push(j); } } }
    const P = parts[k - 1]; if (!P) continue; P.pieces.push(Uint32Array.from(order)); if (cells.length > P.size) { P.size = cells.length; P.at = mid; }
  }
  const img = new ImageData(W, H), o = img.data; for (let i = 0; i < N; i++) { const c = v[i] === 255 ? inkC : v[i] === 254 ? [22, 22, 22] : [253, 253, 251]; o[i * 4] = c[0]; o[i * 4 + 1] = c[1]; o[i * 4 + 2] = c[2]; o[i * 4 + 3] = 255; }
  return { p, W, H, col, img, parts: parts.filter(x => x.size) };
}
const visible = () => title.classList.contains('on') && !document.hidden;
async function colour(A) {
  const c = $('lobbyArt'); c.width = A.W; c.height = A.H; const g = c.getContext('2d'), o = A.img.data, css = A.W / Math.max(1, c.clientWidth);
  const tint = (i, a) => { for (let e = 0; e < 3; e++) o[i * 4 + e] += (A.col[i * 3 + e] - o[i * 4 + e]) * a; };
  now = A.p; words(); $('lobbyBig').style.setProperty('--ar', A.W / A.H); g.putImageData(A.img, 0, 0); c.classList.add('in'); requestAnimationFrame(drawRooms);
  // the big parts first, the rest mixed
  const seq = A.parts.map(x => ({ x, o: -x.size * (0.4 + Math.random()) })).sort((a, b) => a.o - b.o).map(({ x }) => ({ ...x, lead: x.pieces.map(() => 0), tail: x.pieces.map(() => 0) }));
  const FALL = 420, SPREAD = 1700, GAP = Math.min(900, 15000 / seq.length), end = 900 + seq.length * GAP + FALL + SPREAD * 1.2; let time = still ? 1e9 : 0, last = performance.now();
  await new Promise(done => { const step = t1 => {
    const dt = Math.min(60, t1 - last); last = t1; if (visible()) time += dt; else { setTimeout(() => requestAnimationFrame(step), 300); return; }
    const falling = [];
    seq.forEach((s, n) => {
      const u = time - 900 - n * GAP; if (u < 0) return; if (u < FALL) { falling.push([s.at, u / FALL]); return; }
      const ease = x => 1 - (1 - Math.max(0, Math.min(1, x))) ** 2.4, a = ease((u - FALL) / SPREAD), b = ease((u - FALL) / SPREAD - 0.16);
      s.pieces.forEach((cells, k) => { const A1 = a * cells.length | 0, B1 = (u - FALL > SPREAD * 1.16 ? 1 : b) * cells.length | 0; for (let i = s.lead[k]; i < A1; i++) tint(cells[i], 0.55); s.lead[k] = Math.max(s.lead[k], A1); for (let i = s.tail[k]; i < B1; i++) tint(cells[i], 1); s.tail[k] = Math.max(s.tail[k], B1); });
    });
    g.putImageData(A.img, 0, 0);
    for (const [at, f] of falling) { const x = at % A.W, y0 = (at / A.W) | 0, y = y0 * f * f - 10 * css, r = 7 * css, k = at * 3; g.fillStyle = `rgb(${A.col[k]},${A.col[k + 1]},${A.col[k + 2]})`; g.strokeStyle = '#161616'; g.lineWidth = 1.2 * css; g.beginPath(); g.moveTo(x, y - r * 2.1); g.bezierCurveTo(x + r * 0.5, y - r, x + r, y - r * 0.5, x + r, y); g.arc(x, y, r, 0, Math.PI); g.bezierCurveTo(x - r, y - r * 0.5, x - r * 0.5, y - r, x, y - r * 2.1); g.fill(); g.stroke(); }
    if (time < end) requestAnimationFrame(step); else done();
  }; requestAnimationFrame(step); });
}
$('lobbyBig').onclick = () => go(paintURL(now ?? SHOWN[0]));
onLang(() => { words(); });
async function run() {
  const i0 = Math.max(0, Number(sessionStorage.getItem('wc.lobby') ?? 0)) % SHOWN.length;
  for (let i = i0; ; i = (i + 1) % SHOWN.length) {
    while (!visible()) await nap(400);
    sessionStorage.setItem('wc.lobby', String(i + 1)); const A = await prepare(SHOWN[i]); await colour(A); await nap(6500); while (!visible()) await nap(400);
    $('lobbyArt').classList.remove('in'); await nap(900);
  }
}
new MutationObserver(() => { if (title.classList.contains('on')) side(); }).observe(title, { attributes: true, attributeFilter: ['class'] });
words(); if (title.classList.contains('on')) side();
run().catch(e => console.warn('lobby', e));
