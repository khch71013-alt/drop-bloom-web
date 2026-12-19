// The player's museum (12-10): rooms in a row, eight frames each (as many rooms as the paintings need), one for every painting in the masters
// list. A painting the player has finished hangs in its frame (their own sheet, not the original); the rest are
// empty frames with the title on the plaque. Walk with WASD / arrows and the mouse (pointer lock), E or a click
// to look closer: the player's painting beside the original. ?at=<id> starts in front of that painting.
// 12-17, 펜화: the museum is a pen drawing, black lines on white (white on black at night), so the paintings are the only
// colour in it. A painting not yet done hangs as its line drawing; a new one comes in as lines and its colour seeps in.
import * as THREE from '../vendor/three.module.min.js';
import { Pen, ink, res, px } from './pen.js';
import { t, apply as applyI18n, setLang, getLang, onLang, LANGS } from '../i18n.js';
import { gallery, hangs } from '../masters/store.js';
import { lineCanvas } from '../masters/lines.js';

const $ = id => document.getElementById(id);
const q = new URLSearchParams(location.search);
applyI18n();
const PAINTINGS = await (await fetch('./masters/paintings.json')).json();
const works = Object.fromEntries((await gallery.all()).filter(hangs).map(w => [w.id, w]));   // 12-11: from HANG % up
const tr = o => o?.[getLang()] ?? (getLang() === 'zh' ? o?.['zh-TW'] : undefined) ?? o?.en ?? o?.ko ?? '';

// ---- the building: rooms along x, each ROOM_W x ROOM_D, doors in the shared walls
const ROOM_W = 14, ROOM_D = 10, WALL_H = 4.2, ROOMS = Math.max(1, Math.ceil(PAINTINGS.length / 8)), DOOR = 2.6, EYE = 1.62;
const canvas = $('view');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: q.get('shot') === '1' });
renderer.setPixelRatio(Math.min(2, devicePixelRatio));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NoToneMapping;
const scene = new THREE.Scene();
scene.background = new THREE.Color('#fdfdfb');
const camera = new THREE.PerspectiveCamera(62, 1, 0.05, 120);
const loader = new THREE.TextureLoader();
const tex = (url, rep) => { const x = loader.load(url); x.colorSpace = THREE.SRGBColorSpace; if (rep) { x.wrapS = x.wrapT = THREE.RepeatWrapping; x.repeat.set(...rep); } x.anisotropy = 8; return x; };

// 미술관 꾸미기 (12-10; black and white since 12-17): wall pattern, floor, frames (all, and per painting with F), day or
// night, props. Kept in localStorage; choices saved before 12-17 (wall colours, the warm light) fall back to the plain ones.
const DECO_KEY = 'wc.museumDeco';
const deco = Object.assign({ wall: 'plain', floor: 'wood', frame: 'wood', light: 'day', plants: true, sculptures: false, benches: true, frames: {} }, (() => { try { return JSON.parse(localStorage.getItem(DECO_KEY) || '{}') || {}; } catch { return {}; } })());
const saveDeco = () => { try { localStorage.setItem(DECO_KEY, JSON.stringify(deco)); } catch {} };
const WALLS = ['plain', 'panel', 'stripe', 'brick'], FLOORS = ['wood', 'marble', 'dark'], FRAME_STYLES = ['gold', 'wood', 'black', 'white'];   // gold: carved, wood: double line, black: solid, white: thin
const LIGHTS = { day: { paper: '#fdfdfb', ink: '#161616' }, evening: { paper: '#0c0c0d', ink: '#f4f4f2' } };
if (!WALLS.includes(deco.wall)) deco.wall = 'plain'; if (!FLOORS.includes(deco.floor)) deco.floor = 'wood'; if (!LIGHTS[deco.light]) deco.light = 'day'; if (!FRAME_STYLES.includes(deco.frame)) deco.frame = 'wood';
// paper: every surface (it hides the lines behind it); inkMat: what is filled in black; hulls: the back of a slightly
// bigger copy in ink, the outline of a round thing
const paperMat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2 }), inkMat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), hulls = [];
const hullMat = () => { const m = inkMat.clone(); m.side = THREE.BackSide; hulls.push(m); return m; };
const total = ROOMS * ROOM_W, HD = ROOM_D / 2, T = 0.25;   // T: wall thickness
const plane = (w, h, x, y, z, rx) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), paperMat); m.rotation.x = rx; m.position.set(x, y, z); scene.add(m); };
plane(total, ROOM_D, total / 2, 0, 0, -Math.PI / 2); plane(total, ROOM_D, total / 2, WALL_H, 0, Math.PI / 2);
function box(w, h, d, x, y, z, to = scene) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), paperMat); m.position.set(x, y, z); to.add(m); return m; }
box(total, WALL_H, T, total / 2, WALL_H / 2, -HD - T / 2); box(total, WALL_H, T, total / 2, WALL_H / 2, HD + T / 2);
box(T, WALL_H, ROOM_D, -T / 2, WALL_H / 2, 0); box(T, WALL_H, ROOM_D, total + T / 2, WALL_H / 2, 0);
const seg = (ROOM_D - DOOR) / 2, DOOR_H = 3;
for (let r = 1; r < ROOMS; r++) {
  const x = r * ROOM_W;
  box(T, WALL_H, seg, x, WALL_H / 2, -HD + seg / 2); box(T, WALL_H, seg, x, WALL_H / 2, HD - seg / 2);
  box(T, WALL_H - DOOR_H, DOOR, x, DOOR_H + (WALL_H - DOOR_H) / 2, 0);
}
const west = r => r * ROOM_W + (r ? T / 2 : 0), east = r => (r + 1) * ROOM_W - (r < ROOMS - 1 ? T / 2 : 0);   // the faces of a room's end walls
// every wall face of the building: its bottom corner where it starts, the way along it, its length, and whether it has a door
const faces = [];
for (let r = 0; r < ROOMS; r++) {
  const a = west(r), b = east(r);
  faces.push({ o: [a, 0, -HD], u: [1, 0, 0], L: b - a }, { o: [b, 0, HD], u: [-1, 0, 0], L: b - a });
  faces.push({ o: [a, 0, HD], u: [0, 0, -1], L: ROOM_D, door: r > 0 }, { o: [b, 0, -HD], u: [0, 0, 1], L: ROOM_D, door: r < ROOMS - 1 });
}
const on = (f, s, y) => [f.o[0] + f.u[0] * s, y, f.o[2] + f.u[2] * s], D0 = HD - DOOR / 2, D1 = HD + DOOR / 2, TRIM = 0.13;
// a line along a wall at height y, broken by its door
const run = (p, f, y, o) => { if (f.door && y < DOOR_H) { p.line(on(f, 0, y), on(f, D0 - TRIM, y), o); p.line(on(f, D1 + TRIM, y), on(f, f.L, y), o); } else p.line(on(f, 0, y), on(f, f.L, y), o); };
// the lines that never change: edges, mouldings, doors, skylights, and shade hatched into the corners
{
  const p = new Pen(11);
  for (const f of faces) {
    run(p, f, 0, { w: 0.016 }); run(p, f, 0.15, { w: 0.007 }); run(p, f, WALL_H, { w: 0.016 }); run(p, f, WALL_H - 0.2, { w: 0.006 });
    p.line(on(f, 0, 0), on(f, 0, WALL_H), { w: 0.015 });
    if (f.door) for (const [e, w] of [[0, 0.014], [TRIM, 0.008]]) { p.line(on(f, D0 - e, 0), on(f, D0 - e, DOOR_H + e), { w }); p.line(on(f, D1 + e, 0), on(f, D1 + e, DOOR_H + e), { w }); p.line(on(f, D0 - e, DOOR_H + e), on(f, D1 + e, DOOR_H + e), { w }); }
    // the corners fall into shade, one side more than the other
    const al = f.u[0] ? 1 : 0.75, across = l => [f.u[0] * l, 0, f.u[2] * l], up = [0, WALL_H - 0.45, 0];
    p.hatch(on(f, 0.02, 0.2), across(1.5), up, 30, { ragged: 0.75, alpha: 0.7 * al }); p.hatch(on(f, f.L - 0.02, 0.2), across(-0.8), up, 22, { ragged: 0.8, alpha: 0.5 * al });
    if (!f.u[0]) p.hatch(on(f, 0.3, WALL_H - 0.22), across(f.L - 0.6), [0, -0.75, 0], 9, { ragged: 0.12, alpha: 0.55, crowd: 1.3 });
  }
  for (let r = 1; r < ROOMS; r++) for (const z of [-DOOR / 2, DOOR / 2]) p.hatch([r * ROOM_W - T / 2, 0, z], [0, DOOR_H, 0], [T, 0, 0], 8, { alpha: 0.9, ragged: 0.05 });   // inside the doorways
  for (let r = 0; r < ROOMS; r++) {
    const cx = r * ROOM_W + ROOM_W / 2, sw = ROOM_W * 0.55, sd = ROOM_D * 0.45, y = WALL_H;
    p.poly([[cx - sw / 2, y, -sd / 2], [cx + sw / 2, y, -sd / 2], [cx + sw / 2, y, sd / 2], [cx - sw / 2, y, sd / 2]], { w: 0.013 });
    for (let k = 1; k < 5; k++) p.line([cx - sw / 2 + sw * k / 5, y, -sd / 2], [cx - sw / 2 + sw * k / 5, y, sd / 2], { w: 0.007 }); p.line([cx - sw / 2, y, 0], [cx + sw / 2, y, 0], { w: 0.007 });
    for (const s of [-1, 1]) {
      p.hatch([cx - sw / 2, y, s * (sd / 2 + 0.06)], [0, 0, s * 1.5], [sw, 0, 0], 60, { ragged: 0.6, alpha: 0.6 }); p.hatch([cx + s * (sw / 2 + 0.06), y, -sd / 2], [s * 1.9, 0, 0], [0, 0, sd], 34, { ragged: 0.6, alpha: 0.6 });
      p.hatch([west(r) + 0.1, 0, s * (HD - 0.03)], [ROOM_W - 0.4, 0, 0], [0, 0, -s * 0.75], 10, { ragged: 0.3, alpha: 0.6, crowd: 1.6 });   // the floor, darker along the walls
    }
  }
  scene.add(p.mesh());
}
// what 꾸미기 changes: the wall's pattern and the floor
const clear = (f, s, y) => !(f.door && s > D0 - TRIM - 0.02 && s < D1 + TRIM + 0.02 && y < DOOR_H + TRIM);
const wallPen = {
  plain: () => {},
  panel: p => { for (const f of faces) {   // a dado rail with panels under it
    const n = Math.round(f.L / 1.15), w = f.L / n; for (const y of [1.0, 1.06]) run(p, f, y, { w: 0.008 });
    for (let i = 0; i < n; i++) {
      const a = i * w + 0.12, b = (i + 1) * w - 0.12; if (!clear(f, a, 0) || !clear(f, b, 0) || !clear(f, (a + b) / 2, 0)) continue;
      p.poly([on(f, a, 0.28), on(f, b, 0.28), on(f, b, 0.88), on(f, a, 0.88)], { w: 0.007 }); p.hatch(on(f, a, 0.28), [f.u[0] * (b - a), 0, f.u[2] * (b - a)], [0, 0.1, 0], 3, { alpha: 0.6 });
    } } },
  stripe: p => { for (const f of faces) for (let s = 0.3, i = 0; s < f.L; s += i++ % 2 ? 0.34 : 0.07) p.stroke(on(f, s, clear(f, s, 0) ? 0.16 : DOOR_H + TRIM), on(f, s, WALL_H - 0.2), { w: 0.006, least: 0, alpha: 0.65, step: 1 }); },
  brick: p => { for (const f of faces) for (let k = 0; k < f.L * 1.1; k++) {   // patches of bricks showing here and there, as one would sketch them
    const s0 = p.r() * (f.L - 1.2), row0 = 2 + Math.floor(p.r() * 20), rows = 2 + p.r() * 3;
    for (let j = 0; j < rows; j++) for (let i = 0, m = 1 + p.r() * 3; i < m; i++) {
      const y = (row0 + j) * 0.17, s = Math.round(s0 / 0.42) * 0.42 + i * 0.42 + ((row0 + j) % 2) * 0.21; if (y > WALL_H - 0.45 || s + 0.4 > f.L || !clear(f, s, y) || !clear(f, s + 0.4, y)) continue;
      const b = [on(f, s + 0.02, y), on(f, s + 0.4, y), on(f, s + 0.4, y + 0.15), on(f, s + 0.02, y + 0.15)]; for (let e = 0; e < 4; e++) p.stroke(b[e], b[(e + 1) % 4], { w: 0.006, j: 0.005, least: 0, alpha: 0.8, step: 0.4 });
    } } },
};
const floorPen = {
  wood: (p, dark = false) => {   // boards; dark: their grain hatched in as well
    const n = 26, w = ROOM_D / n;
    for (let i = 0; i < n; i++) {
      const z = -HD + i * w; if (i) p.stroke([0, 0, z], [total, 0, z], { w: 0.0065, least: 0.12, alpha: 0.8, step: 1.7 });
      for (let x = p.r() * 3; x < total; x += 1.6 + p.r() * 2.6) { p.stroke([x, 0, z], [x, 0, z + w], { w: 0.0065, least: 0.1, alpha: 0.8 }); if (dark || p.r() < 0.3) p.hatch([x + 0.05, 0, z + w * 0.15], [dark ? 1.5 + p.r() : 0.5 + p.r() * 0.9, 0, 0], [0, 0, w * 0.7], dark ? 5 : 2, { ragged: 0.6, alpha: dark ? 0.75 : 0.55, w: 0.0045 }); }
    } },
  dark: p => floorPen.wood(p, true),
  marble: p => {   // tiles, every other one hatched
    const S = 1.25; for (let z = -HD + S; z < HD - 0.1; z += S) p.stroke([0, 0, z], [total, 0, z], { w: 0.008, least: 0.15, step: 1.7 }); for (let x = S; x < total; x += S) p.stroke([x, 0, -HD], [x, 0, HD], { w: 0.008, least: 0.15, step: 1.2 });
    for (let x = 0, i = 0; x < total; x += S, i++) for (let z = -HD, j = 0; z < HD - 0.1; z += S, j++) if ((i + j) % 2) p.hatch([x + 0.06, 0, z + 0.08], [S - 0.12, 0, 0], [0, 0, S - 0.16], 11, { ragged: 0.1, alpha: 0.6, w: 0.0045, taper: 0.2 }); },
};
const part = { wall: { key: null, mesh: null }, floor: { key: null, mesh: null } };
function redraw(k, key, make) {
  const was = part[k]; if (was.key === key) return; if (was.mesh) { scene.remove(was.mesh); was.mesh.geometry.dispose(); }
  const p = new Pen(23); make[key](p); part[k] = { key, mesh: p.d.length ? p.mesh() : null }; if (part[k].mesh) scene.add(part[k].mesh);
}
// the props: white solids, their outlines in pen
const benches = new THREE.Group(), plants = new THREE.Group(), sculptures = new THREE.Group(); scene.add(benches, plants, sculptures);
{
  const p = new Pen(31);
  for (let r = 0; r < ROOMS; r++) {
    const cx = r * ROOM_W + ROOM_W / 2;
    for (const [w, h, d, x, y] of [[2.4, 0.1, 0.6, cx, 0.45], [0.12, 0.4, 0.5, cx - 1.0, 0.2], [0.12, 0.4, 0.5, cx + 1.0, 0.2]]) { box(w, h, d, x, y, 0, benches); p.box(w, h, d, x, y, 0, { shade: h > 0.2 ? 9 : 3 }); }
    p.hatch([cx - 1.3, 0, -0.35], [2.7, 0, 0], [0, 0, 0.85], 15, { alpha: 0.85, ragged: 0.12 });
  }
  benches.add(p.mesh());
}
const PLANT_SPOTS = [];
{
  const p = new Pen(37), tri = [];
  for (let r = 0; r < ROOMS; r++) for (const [dx, dz] of [[0.65, -HD + 0.65], [0.65, HD - 0.65], [ROOM_W - 0.65, -HD + 0.65], [ROOM_W - 0.65, HD - 0.65]]) {
    const x = r * ROOM_W + dx, z = dz; PLANT_SPOTS.push([x, z]); box(0.42, 0.46, 0.42, x, 0.23, z, plants); p.box(0.42, 0.46, 0.42, x, 0.23, z, { shade: 8 }); p.hatch([x - 0.45, 0, z - 0.35], [0.95, 0, 0], [0, 0, 0.7], 11, { alpha: 0.8, ragged: 0.4 });
    for (let i = 0; i < 15; i++) {   // long leaves bending outwards, two edges and a midrib each
      const a = i * 2.4 + p.r() * 0.5, up = 0.65 + p.r() * 0.55, out = 0.16 + p.r() * 0.4 + i * 0.007, wd = 0.045 + p.r() * 0.03, c = Math.cos(a), s = Math.sin(a), L = [], R = [], M = [];
      for (let k = 0; k <= 7; k++) { const t = k / 7, d = out * t ** 1.8, y = 0.46 + up * (t - 0.32 * t ** 3), w = wd * Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.88)); M.push([x + c * d, y, z + s * d]); L.push([x + c * d - s * w, y, z + s * d + c * w]); R.push([x + c * d + s * w, y, z + s * d - c * w]); }
      for (let k = 0; k < 7; k++) tri.push(...L[k], ...R[k], ...L[k + 1], ...R[k], ...R[k + 1], ...L[k + 1]); p.path(L, { w: 0.0085 }); p.path(R, { w: 0.0085 }); p.path(M, { w: 0.004, least: 0 });
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(tri, 3)); plants.add(new THREE.Mesh(g, paperMat), p.mesh());
}
// sculptures: a plinth with a knot, a ball or a pyramid engraved in rings, two to a room
const SCULPT_SPOTS = [];
{
  const p = new Pen(41), solid = (geo, mat, x, y) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, 0); sculptures.add(m); };
  for (let r = 0; r < ROOMS; r++) for (const dx of [-3.6, 3.6]) {
    const x = r * ROOM_W + ROOM_W / 2 + dx, kind = (r + (dx > 0 ? 1 : 0)) % 3; SCULPT_SPOTS.push([x, 0]);
    box(0.55, 1.0, 0.55, x, 0.5, 0, sculptures); p.box(0.55, 1.0, 0.55, x, 0.5, 0, { shade: 13 }); p.hatch([x - 0.5, 0, -0.4], [1.1, 0, 0], [0, 0, 0.85], 13, { alpha: 0.8, ragged: 0.3 });
    if (kind === 1) {
      const R = 0.24, cy = 1 + R; solid(new THREE.SphereGeometry(R, 32, 20), paperMat, x, cy); solid(new THREE.SphereGeometry(R + 0.006, 32, 20), hullMat(), x, cy);
      for (let k = 1; k < 15; k++) { const f = Math.PI * (0.35 + 0.65 * k / 15), rr = (R + 0.002) * Math.sin(f), y = cy + (R + 0.002) * Math.cos(f); p.path(Array.from({ length: 41 }, (_, i) => [x + rr * Math.cos(i * Math.PI / 20), y, rr * Math.sin(i * Math.PI / 20)]), { w: 0.0045, least: 0 }); }
    } else if (kind === 2) {
      const tip = [x, 1.62, 0], c = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [x + i * 0.2, 1, j * 0.2]), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(c.flatMap((a, i) => [...a, ...c[(i + 1) % 4], ...tip]), 3)); sculptures.add(new THREE.Mesh(g, paperMat));
      c.forEach((a, i) => { const b = c[(i + 1) % 4], n = i % 2 ? 16 : 6; p.line(a, b); p.line(a, tip); for (let k = 1; k < n; k++) { const s = k / n * 0.92, m = u => u.map((v, e) => v + (tip[e] - v) * s); p.stroke(m(a), m(b), { w: 0.0045, j: 0.001, least: 0 }); } });
    } else {
      const cy = 1.3, K = new THREE.TorusKnotGeometry(0.19, 0.055, 120, 12), P = K.attributes.position; solid(K, paperMat, x, cy); solid(new THREE.TorusKnotGeometry(0.19, 0.061, 120, 12), hullMat(), x, cy);
      for (let i = 0; i < 120; i += 2) p.path(Array.from({ length: 8 }, (_, j) => { const c = i * 13 + j; return [x + P.getX(c) * 1.003, cy + P.getY(c) * 1.003, P.getZ(c) * 1.003]; }), { w: 0.004, least: 0 });
    }
  }
  sculptures.add(p.mesh());
}

// ---- frames: per room three on each long wall, one on each side of its west door (the first room: its end wall)
const spots = [];
for (let r = 0; r < ROOMS; r++) {
  const x0 = r * ROOM_W;
  for (const k of [0, 1, 2]) { const x = x0 + ROOM_W * (k + 1) / 4; spots.push({ x, z: -ROOM_D / 2, ry: 0 }); }
  for (const k of [0, 1, 2]) { const x = x0 + ROOM_W * (3 - k) / 4; spots.push({ x, z: ROOM_D / 2, ry: Math.PI }); }
  for (const n of [-1, 1]) spots.push({ x: west(r), z: n * (DOOR / 2 + seg / 2), ry: Math.PI / 2 });   // on the wall's face (until 12-17, inside the wall from the second room on)
}
const hung = [];
// text and line drawings are white on clear, tinted with the ink, so they turn with the light
const tints = [], tinted = (map, opacity = 1) => { const m = new THREE.MeshBasicMaterial({ map, transparent: true, opacity, depthWrite: false }); m.color.copy(inkMat.color); tints.push(m); return m; };
const plaqueTex = (p, w) => {
  const c = document.createElement('canvas'); c.width = 512; c.height = 200; const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.textBaseline = 'top';
  g.font = '700 40px Gaegu, sans-serif'; g.fillText(fit(g, tr(p.title), 480), 16, 14);
  g.font = '30px Gaegu, sans-serif'; g.fillText(fit(g, `${tr(p.artist)}, ${p.year}`, 480), 16, 70);
  g.font = `${w ? '700 ' : ''}32px Gaegu, sans-serif`;
  const last = w ? `${w.sync != null ? t('mu.sync', { p: w.sync }) : ''}  ${t('mu.paintedOn', { d: new Date(w.at).toLocaleDateString(getLang()) })}` : t('mu.empty'); const lw = g.measureText(last).width; if (lw > 480) g.font = g.font.replace('32px', Math.max(22, Math.floor(32 * 480 / lw)) + 'px'); g.fillText(fit(g, last, 484), 16, 130);
  const x = new THREE.CanvasTexture(c); x.anisotropy = 8; return x;
};
function fit(g, s, w) { if (g.measureText(s).width <= w) return s; while (s.length > 1 && g.measureText(s + '…').width > w) s = s.slice(0, -1); return s + '…'; }
async function lineDrawing(p) { const x = new THREE.CanvasTexture(await lineCanvas(p)); x.anisotropy = 8; return x; }
// the painting's colour: whole, or seeping in from a few points (seeping 0..1) when it has just been hung
const seeping = { value: 1 };
function colourMat(map, seeps) {
  const m = new THREE.MeshBasicMaterial({ map, transparent: seeps }); if (!seeps) return m;
  m.onBeforeCompile = s => {
    s.uniforms.seep = seeping;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = uv;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform float seep; varying vec2 vP;
      float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); }
      float ns(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1., 0.)), f.x), mix(h2(i + vec2(0., 1.)), h2(i + 1.), f.x), f.y); }`)
      .replace('#include <map_fragment>', `#include <map_fragment>
      float dd = min(min(distance(vP, vec2(.3, .68)), distance(vP, vec2(.72, .4))), distance(vP, vec2(.42, .2))) * 1.5 + (ns(vP * 7.) * .6 + ns(vP * 19.) * .25) * .55;
      diffuseColor.a *= smoothstep(dd - .12, dd + .05, seep * 1.9 - .13);`);
  };
  return m;
}
// a frame in one of the styles, round a picture W0 x H0, with its shadow hatched on the wall
function drawFrame(h) {
  const u = h.userData, style = deco.frames[u.p.id] ?? deco.frame; if (u.style === style) return; u.style = style;
  if (u.frame) { u.grp.remove(u.frame); u.frame.traverse(o => o.geometry?.dispose()); }
  const F = { white: 0.035, wood: 0.09, black: 0.07, gold: 0.13 }[style], a = u.W0 / 2 + 0.15, b = u.H0 / 2 + 0.15, z = 0.086, g = new THREE.Group(), p = new Pen(51 + PAINTINGS.indexOf(u.p) * 13);
  const rect = (e, o) => p.poly([[-a - e, -b - e, z], [a + e, -b - e, z], [a + e, b + e, z], [-a - e, b + e, z]], o);
  for (const [w, hh, x, y] of [[2 * (a + F), F, 0, b + F / 2], [2 * (a + F), F, 0, -b - F / 2], [F, 2 * b, -a - F / 2, 0], [F, 2 * b, a + F / 2, 0]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, hh, 0.07), style === 'black' ? inkMat : paperMat); m.position.set(x, y, 0.05); g.add(m); }
  rect(F, { w: 0.011 }); rect(0, { w: 0.008 }); for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) p.line([i * (a + F), j * (b + F), 0], [i * (a + F), j * (b + F), z], { w: 0.009, over: 0 });
  if (style === 'wood') {
    rect(F * 0.35, { w: 0.005, over: 0 });
    for (const s of [-1, 1]) { p.hatch([s * a, -b, z], [s * F, 0, 0], [0, 2 * b, 0], Math.round(b * (s > 0 ? 110 : 45)), { alpha: s > 0 ? 0.8 : 0.45, ragged: 0.55, w: 0.0035 }); p.hatch([-a, s * b, z], [0, s * F, 0], [2 * a, 0, 0], Math.round(a * (s < 0 ? 110 : 45)), { alpha: s < 0 ? 0.8 : 0.45, ragged: 0.55, w: 0.0035 }); }
  }
  if (style === 'gold') {   // carved: a row of scallops along each side, a rosette at each corner
    rect(F * 0.22, { w: 0.005, over: 0 });
    const arc = (cx, cy, r, f0, f1, n = 9) => p.path(Array.from({ length: n + 1 }, (_, i) => { const f = f0 + (f1 - f0) * i / n; return [cx + r * Math.cos(f), cy + r * Math.sin(f), z]; }), { w: 0.006, least: 0.1 }), PI = Math.PI;
    for (const s of [-1, 1]) {
      const nx = Math.round(2 * a / 0.1), ny = Math.round(2 * b / 0.1), fx = s > 0 ? 0 : PI, fy = s > 0 ? -PI / 2 : PI / 2;
      for (let i = 0; i < nx; i++) for (const k of [1, 0.45]) arc(-a + (i + 0.5) * 2 * a / nx, s * (b + F * 0.28), a / nx * k, fx, fx + PI);
      for (let i = 0; i < ny; i++) for (const k of [1, 0.45]) arc(s * (a + F * 0.28), -b + (i + 0.5) * 2 * b / ny, b / ny * k, fy, fy + PI);
    }
    for (const i of [-1, 1]) for (const j of [-1, 1]) { const x = i * (a + F / 2), y = j * (b + F / 2); for (const r of [0.052, 0.03, 0.01]) arc(x, y, r, 0, 2 * PI, 16); for (let k = 0; k < 8; k++) { const c = Math.cos(k * PI / 4), s = Math.sin(k * PI / 4); p.path([[x + 0.03 * c, y + 0.03 * s, z], [x + 0.052 * c, y + 0.052 * s, z]], { w: 0.005, least: 0 }); } }
  }
  p.hatch([-a + 0.05, -b - F - 0.015, 0.004], [2 * a + F, 0, 0], [0, -0.2, 0], 13, { alpha: 0.75, ragged: 0.12, crowd: 1.4, w: 0.0045 }); p.hatch([a + F + 0.012, -b - F, 0.004], [0.1, 0, 0], [0, 2 * b, 0], Math.round(b * 90), { alpha: 0.6, ragged: 0.6, w: 0.004 });
  if (!u.w) p.poly([[-u.W0 / 2, -u.H0 / 2, 0.056], [u.W0 / 2, -u.H0 / 2, 0.056], [u.W0 / 2, u.H0 / 2, 0.056], [-u.W0 / 2, u.H0 / 2, 0.056]], { w: 0.005, over: 0.01 });
  g.add(p.mesh()); u.frame = g; u.grp.add(g);
}
await Promise.all([document.fonts.load('40px Gaegu'), document.fonts.load('700 40px Gaegu')]);
const fresh = q.get('hang') === '1' ? q.get('at') : null;
PAINTINGS.forEach((p, i) => {
  const s = spots[i]; if (!s) return;
  const w = works[p.id], ar = p.frame[3] / p.frame[2], W0 = ar > 1.2 ? 1.25 : 1.5, H0 = W0 * ar;
  const grp = new THREE.Group(); grp.position.set(s.x, 1.7, s.z); grp.rotation.y = s.ry;
  const mat = new THREE.Mesh(new THREE.PlaneGeometry(W0 + 0.3, H0 + 0.3), paperMat); mat.position.z = 0.05; grp.add(mat);
  const pic = new THREE.Mesh(new THREE.PlaneGeometry(W0, H0), w ? colourMat(tex(URL.createObjectURL(w.image)), p.id === fresh) : paperMat); pic.position.z = 0.055; pic.renderOrder = 2; grp.add(pic);
  const PX = W0 / 2 + 0.64, PY = -H0 / 2 + 0.1, card = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.24), paperMat); card.position.set(PX, PY, 0.035); grp.add(card);
  const words = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.234), tinted(plaqueTex(p, w))); words.position.set(PX, PY, 0.042); words.renderOrder = 6; grp.add(words);
  const pen = new Pen(91 + i); pen.poly([[PX - 0.31, PY - 0.12, 0.037], [PX + 0.31, PY - 0.12, 0.037], [PX + 0.31, PY + 0.12, 0.037], [PX - 0.31, PY + 0.12, 0.037]], { w: 0.005, over: 0.01, j: 0.002 }); grp.add(pen.mesh());
  scene.add(grp);
  pic.userData = { p, w, spot: s, grp, W0, H0 }; hung.push(pic);
});
// the line drawings of the paintings not done yet (and of the one just being hung), the nearest first as one walks
let drawingNow = false;
async function drawNear() {
  if (drawingNow) return; let near = null, bd = 17;
  for (const h of hung) { const u = h.userData; if (u.lines || (u.w && u.p.id !== fresh)) continue; const d = Math.hypot(u.spot.x - me.x, u.spot.z - me.z); if (d < bd) { bd = d; near = h; } }
  if (!near) return; drawingNow = true; const u = near.userData; u.lines = true;
  try { const m = new THREE.Mesh(new THREE.PlaneGeometry(u.W0, u.H0), tinted(await lineDrawing(u.p), u.w ? 0.9 : 0.7)); m.position.z = 0.058; m.renderOrder = u.w ? 1 : 3; u.grp.add(m); u.drawing = m; } catch (e) { console.warn('line drawing', u.p.id, e); } finally { drawingNow = false; }
}
function applyDeco() {
  const L = LIGHTS[deco.light]; scene.background.set(L.paper); paperMat.color.set(L.paper); ink.value.setStyle(L.ink, THREE.LinearSRGBColorSpace);   // (the pen's shader writes the screen's colour as it is)
  for (const m of [inkMat, ...hulls, ...tints]) m.color.set(L.ink); document.documentElement.classList.toggle('night', deco.light === 'evening');
  redraw('wall', deco.wall, wallPen); redraw('floor', deco.floor, floorPen);
  benches.visible = !!deco.benches; plants.visible = !!deco.plants; sculptures.visible = !!deco.sculptures;
  for (const h of hung) drawFrame(h);
  syncDecoPanel();
}
// the panel (museum.html #deco): open from the welcome card or with T while walking
function syncDecoPanel() { for (const b of document.querySelectorAll('#deco [data-k]')) b.classList.toggle('on', String(deco[b.dataset.k]) === b.dataset.v); }
{
  for (const b of document.querySelectorAll('#deco [data-k]')) b.addEventListener('click', () => {
    const k = b.dataset.k, v = b.dataset.v; deco[k] = v === 'true' ? true : v === 'false' ? false : v;
    if (k === 'frame') deco.frames = {};   // a frame for all of them replaces the single choices
    saveDeco(); applyDeco();
  });
  for (const b of document.querySelectorAll('#deco .toggle')) b.addEventListener('click', () => { const k = b.dataset.t; deco[k] = !deco[k]; b.classList.toggle('on', deco[k]); saveDeco(); applyDeco(); });
  for (const b of document.querySelectorAll('#deco .toggle')) b.classList.toggle('on', !!deco[b.dataset.t]);
}
const openDeco = on => { $('deco').classList.toggle('on', on); if (on) document.exitPointerLock?.(); };
$('muDeco').onclick = () => openDeco(true); $('decoClose').onclick = () => openDeco(false);
// F in front of a painting: its own frame, round the styles (back to the museum's after the last)
function cycleFrame(h) {
  const id = h.userData.p.id, cur = deco.frames[id], i = cur ? FRAME_STYLES.indexOf(cur) : -1;
  const next = FRAME_STYLES[(i + 1) % (FRAME_STYLES.length + 1)];
  if (!next || next === deco.frame && i === FRAME_STYLES.length - 1) delete deco.frames[id]; else deco.frames[id] = next;
  saveDeco(); applyDeco();
}
applyDeco();
$('muCount').textContent = t('mu.count', { n: Object.keys(works).length, total: PAINTINGS.length });

// ---- walking: pointer lock, WASD/arrows, shift to hurry, walls and benches in the way
const me = { x: 3, z: 0, yaw: -Math.PI / 2, pitch: 0 };
const at = PAINTINGS.findIndex(p => p.id === q.get('at'));
if (at >= 0 && spots[at]) { const s = spots[at], dx = Math.sin(s.ry) * 2.6, dz = Math.cos(s.ry) * 2.6; me.x = s.x + dx; me.z = s.z + dz; me.yaw = Math.atan2(-dx, -dz) + Math.PI; }
function free(x, z) {
  const R = 0.3;
  if (x < R || x > total - R || z < -ROOM_D / 2 + R || z > ROOM_D / 2 - R) return false;
  for (let r = 1; r < ROOMS; r++) { const wx = r * ROOM_W; if (Math.abs(x - wx) < T / 2 + R && Math.abs(z) > DOOR / 2 - R) return false; }
  if (deco.benches) for (let r = 0; r < ROOMS; r++) { const cx = r * ROOM_W + ROOM_W / 2; if (Math.abs(x - cx) < 1.2 + R && Math.abs(z) < 0.3 + R) return false; }
  if (deco.plants) for (const [px, pz] of PLANT_SPOTS) if (Math.hypot(x - px, z - pz) < 0.35 + R) return false;
  if (deco.sculptures) for (const [px, pz] of SCULPT_SPOTS) if (Math.abs(x - px) < 0.3 + R && Math.abs(z - pz) < 0.3 + R) return false;
  return true;
}
const hanging = q.get('hang') === '1' && at >= 0 ? hung.find(h => h.userData.p.id === PAINTINGS[at].id) : null;
if (hanging) {
  const g = hanging.userData.grp, nx = Math.sin(g.rotation.y), nz = Math.cos(g.rotation.y);
  hanging.userData.hang = { t0: null, from: [g.position.x + nx * 0.9, g.position.y + 0.25, g.position.z + nz * 0.9], to: [g.position.x, g.position.y, g.position.z] };
  g.position.set(...hanging.userData.hang.from);
  seeping.value = 0;
  $('newHung').textContent = t('mu.newHung', { title: tr(PAINTINGS[at].title) }); $('newHung').classList.add('on');
  setTimeout(() => $('newHung').classList.remove('on'), 6000);
}
function hangStep(now) {
  const h = hanging?.userData.hang; if (!h) return;
  if (h.t0 == null) h.t0 = now;
  const k = Math.min(1, (now - h.t0) / 1800), e = 1 - Math.pow(1 - k, 3), g = hanging.userData.grp;
  g.position.set(...h.from.map((v, i) => v + (h.to[i] - v) * e));
  if (k >= 1) { hanging.userData.hang = null; chime(); hanging.userData.seepAt = now + 250; }
}
// hung as a line drawing; then the player's colour spreads into it
function seepStep(now) {
  const u = hanging?.userData; if (!u?.seepAt || now < u.seepAt) return;
  const k = Math.min(1, (now - u.seepAt) / 2600); seeping.value = k * k * (3 - 2 * k); if (k >= 1) { u.seepAt = 0; if (u.drawing) u.drawing.visible = false; }
}
function chime() {
  if (!ac) return; const t0 = ac.currentTime;
  for (const [f, d] of [[880, 0], [1320, 0.12], [1760, 0.24]]) { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t0 + d); g.gain.exponentialRampToValueAtTime(0.12, t0 + d + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d + 1.4); o.connect(g).connect(gain); o.start(t0 + d); o.stop(t0 + d + 1.5); }
}
const keys = new Set();
addEventListener('keydown', e => { if ($('deco').classList.contains('on')) { if (e.key === 'Escape' || e.code === 'KeyT') openDeco(false); return; }
  if (e.code === 'KeyT') { openDeco(true); return; }
  if (e.code === 'KeyF' && aimedMesh) { cycleFrame(aimedMesh); return; }
  if ($('look').classList.contains('on')) { if (e.key === 'Escape' || e.key === 'e' || e.key === 'E') closeLook(); return; } keys.add(e.code); if (e.code === 'KeyE') lookAtAimed(); });
addEventListener('keyup', e => keys.delete(e.code));
canvas.addEventListener('click', () => { if (document.pointerLockElement === canvas) lookAtAimed(); else canvas.requestPointerLock?.(); });
document.addEventListener('pointerlockchange', () => { const on = document.pointerLockElement === canvas; $('enter').classList.toggle('off', on || $('look').classList.contains('on')); $('cross').classList.toggle('on', on); });
document.addEventListener('mousemove', e => { if (document.pointerLockElement !== canvas) return; me.yaw -= e.movementX * 0.0022; me.pitch = Math.max(-1.2, Math.min(1.2, me.pitch - e.movementY * 0.0022)); });
$('muWalk').onclick = () => canvas.requestPointerLock?.();
$('muPuzzle').onclick = () => { location.href = './masters.html'; };
$('muHome').onclick = () => { location.href = './index.html'; };
for (const [k, v] of Object.entries(LANGS)) $('langSel').append(Object.assign(document.createElement('option'), { value: k, textContent: v }));
$('langSel').value = getLang(); $('langSel').onchange = () => { setLang($('langSel').value); location.reload(); };
// ---- footsteps and a soft room tone (Web Audio, made here: nothing to load)
let ac = null, gain = null, stepT = 0;
const vol = () => { try { return localStorage.getItem('wc.mute') === '1' ? 0 : +(localStorage.getItem('wc.vol') ?? 0.7); } catch { return 0.7; } };
$('vol').value = vol(); $('vol').oninput = () => { try { localStorage.setItem('wc.vol', $('vol').value); localStorage.setItem('wc.mute', '0'); } catch {} if (gain) gain.gain.value = vol(); };
function audio() {
  if (ac) return; ac = new AudioContext(); gain = ac.createGain(); gain.gain.value = vol(); gain.connect(ac.destination);
  const n = ac.createBufferSource(), b = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = b.getChannelData(0); let v = 0;
  for (let i = 0; i < d.length; i++) { v = 0.995 * v + 0.005 * (Math.random() * 2 - 1); d[i] = v * 3; }
  n.buffer = b; n.loop = true; const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 400; const g = ac.createGain(); g.gain.value = 0.05; n.connect(f).connect(g).connect(gain); n.start();
}
addEventListener('pointerdown', audio, { once: true });
function step() {
  if (!ac) return; const t0 = ac.currentTime, n = ac.createBufferSource(), b = ac.createBuffer(1, ac.sampleRate * 0.12, ac.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ac.sampleRate * 0.018));
  n.buffer = b; const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 180 + Math.random() * 60; f.Q.value = 1.2; const g = ac.createGain(); g.gain.value = 0.5;
  n.connect(f).connect(g).connect(gain); n.start(t0);
}
// ---- looking closer
const ray = new THREE.Raycaster(); ray.far = 4.5;
let aimed = null, aimedMesh = null;
function aim() {
  ray.setFromCamera(new THREE.Vector2(0, 0), camera);
  const hit = ray.intersectObjects(hung)[0]; const a = hit?.object.userData ?? null; aimedMesh = hit?.object ?? null;
  if (a !== aimed) { aimed = a; const pl = $('plaque'); pl.classList.toggle('on', !!a); if (a) pl.textContent = `${tr(a.p.title)} · ${tr(a.p.artist)}${a.w?.sync != null ? ' · ' + t('mu.sync', { p: a.w.sync }) : ''} — ${a.w ? t('mu.lookKey') : t('mu.empty')} · ${t('mu.frameKey')}`; }
}
function lookAtAimed() { if (!aimed?.w) return; openLook(aimed); }
function openLook({ p, w }) {
  $('lookMine').src = URL.createObjectURL(w.image); $('lookOrig').src = `./masters/maps/${p.id}.webp`; const [fx, fy, fw, fh] = p.frame; $('lookOrig').style.objectViewBox = `inset(${fy / 512 * 100}% ${(1 - (fx + fw) / 384) * 100}% ${(1 - (fy + fh) / 512) * 100}% ${fx / 384 * 100}%)`;
  $('lookText').textContent = `${tr(p.title)} — ${tr(p.artist)}, ${p.year} · ${w.sync != null ? t('mu.sync', { p: w.sync }) : ''} · ${t('mu.left')}`;
  $('look').classList.add('on'); document.exitPointerLock?.();
}
function closeLook() { $('look').classList.remove('on'); canvas.requestPointerLock?.(); }
$('look').onclick = closeLook;
// ---- the loop
const clock = new THREE.Clock();
function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); renderer.getDrawingBufferSize(res.value); px.value = renderer.getPixelRatio(); camera.aspect = w / h; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();
function frame() {
  const dt = Math.min(0.05, clock.getDelta());
  const f = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0);
  const s = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
  if (f || s) {
    const sp = (keys.has('ShiftLeft') || keys.has('ShiftRight') ? 3.2 : 1.7) * dt, l = Math.hypot(f, s);
    const dx = (-Math.sin(me.yaw) * f + Math.cos(me.yaw) * s) / l * sp, dz = (-Math.cos(me.yaw) * f - Math.sin(me.yaw) * s) / l * sp;
    if (free(me.x + dx, me.z)) me.x += dx; if (free(me.x, me.z + dz)) me.z += dz;
    stepT += sp; if (stepT > 0.75) { stepT = 0; step(); }
  }
  camera.position.set(me.x, EYE + (f || s ? Math.sin(performance.now() / 160) * 0.015 : 0), me.z);
  camera.rotation.set(me.pitch, me.yaw, 0, 'YXZ');
  aim(); hangStep(performance.now()); seepStep(performance.now()); drawNear();
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
frame();
window.__museum = { deco, applyDeco, cycleFrame: id => { const h = hung.find(x => x.userData.p.id === id); if (h) cycleFrame(h); }, frameOf: id => { const h = hung.find(x => x.userData.p.id === id); return h?.userData.style; }, hangingDone: () => !hanging?.userData.hang && !hanging?.userData.seepAt, look: () => ({ wall: part.wall.key, floor: part.floor.key, paper: '#' + paperMat.color.getHexString(), ink: '#' + inkMat.color.getHexString() }), spots, drawn: () => hung.filter(h => h.userData.drawing).length, propsShown: () => ({ benches: benches.visible, plants: plants.visible, sculptures: sculptures.visible }), me, hung: hung.length, works: Object.keys(works).length, free, aimed: () => aimed && { id: aimed.p.id, painted: !!aimed.w }, open: id => { const h = hung.find(x => x.userData.p.id === id); if (h?.userData.w) openLook(h.userData); }, renderer, ready: true };
onLang(() => location.reload());
window.__game = { ready: true, autosave: async () => true };
