// 펜화 화면 (12-17): the title screen, the list and the painting screens drawn in pen like the museum (museum/pen.js is
// its 3D pen), so that the paint is the only colour. Here: a 2D pen, the rooms behind the screens, the tools' icons.
export const INK = '#161616';

export class Pen2 {
  constructor(g, seed = 5) { this.g = g; this.s = seed; g.strokeStyle = INK; g.lineCap = 'round'; }
  r() { this.s = (this.s * 16807) % 2147483647; return this.s / 2147483647; }
  stroke(x0, y0, x1, y1, w = 1.3, a = 1, over = 0, j = 0.8) {
    const g = this.g, L = Math.hypot(x1 - x0, y1 - y0); if (L < 1) return; const ux = (x1 - x0) / L, uy = (y1 - y0) / L, n = Math.max(2, Math.min(14, Math.round(L / 70)));
    const s = -over * (0.4 + this.r()), e = L + over * (0.4 + this.r()); g.globalAlpha = a; g.lineWidth = w; g.beginPath();
    for (let i = 0; i <= n; i++) { const d = s + (e - s) * i / n, o = (this.r() - 0.5) * 2 * j; g.lineTo(x0 + ux * d - uy * o, y0 + uy * d + ux * o); } g.stroke(); g.globalAlpha = 1;
  }
  line(x0, y0, x1, y1, w = 1.4, over = 5) { this.stroke(x0, y0, x1, y1, w, 1, over); this.stroke(x0, y0, x1, y1, w * 0.5, 0.55, over, 1.6); }
  poly(p, w, over = 4) { p.forEach((a, i) => { const b = p[(i + 1) % p.length]; this.line(a[0], a[1], b[0], b[1], w, over); }); }
  fill(p, c = '#fdfdfb') { const g = this.g; g.fillStyle = c; g.beginPath(); p.forEach(a => g.lineTo(a[0], a[1])); g.fill(); }
  box(x, y, w, h, lw = 1.3) { const p = [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]; this.fill(p); this.poly(p, lw); }
  // n parallel strokes (dx, dy) long from (x, y), set apart along (vx, vy)
  hatch(x, y, dx, dy, vx, vy, n, { w = 0.8, a = 0.45, ragged = 0.35, crowd = 1 } = {}) { for (let i = 0; i < n; i++) { const t = ((i + this.r() * 0.7) / n) ** crowd, e = 1 - this.r() * ragged, s = this.r() * 0.04; this.stroke(x + vx * t + dx * s, y + vy * t + dy * s, x + vx * t + dx * e, y + vy * t + dy * e, w, a * (0.6 + this.r() * 0.4), 0, 0.5); } }
  plant(x, y, s = 1) {   // a square pot and bending leaves, its foot at (x, y)
    const g = this.g, w = 46 * s, h = 48 * s;
    for (let i = 0; i < 13; i++) { const a = -Math.PI / 2 + (i - 6) * 0.2 + (this.r() - 0.5) * 0.14, L = (95 + this.r() * 55) * s, tx = x + Math.cos(a) * L, ty = y - h + Math.sin(a) * L + Math.abs(i - 6) * 7 * s, mx = x + Math.cos(a) * L * 0.45, my = y - h + Math.sin(a) * L * 0.75 - 8 * s, b = 7 * s;
      g.fillStyle = '#fdfdfb'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x, y - h); g.quadraticCurveTo(mx - b, my, tx, ty); g.quadraticCurveTo(mx + b, my + b * 0.6, x, y - h); g.fill(); g.stroke(); g.globalAlpha = 0.5; g.lineWidth = 0.7; g.beginPath(); g.moveTo(x, y - h); g.quadraticCurveTo(mx, my + 2, tx, ty); g.stroke(); g.globalAlpha = 1; }
    this.hatch(x - w * 0.2, y + 2, w * 1.5, 0, 0, 9 * s, 6, { a: 0.5 }); this.box(x - w / 2, y - h, w, h, 1.5); this.hatch(x - w / 2 + 3, y - h + 3, 0, h - 6, w - 6, 0, 10, { a: 0.5 });
  }
  bench(x, y, w, s = 1) {   // seen from the front, its feet at y
    const h = 56 * s, t = 15 * s; this.hatch(x - w / 2 - 12, y + 1, w + 34, 0, 0, 13 * s, 8, { a: 0.6, ragged: 0.15 });
    for (const k of [-1, 1]) { const lx = x + k * w * 0.37 - 14 * s; this.box(lx, y - h + t, 28 * s, h - t, 1.5); this.hatch(lx + 3, y - h + t + 2, 0, h - t - 4, 28 * s - 6, 0, 6, { a: 0.55 }); }
    const top = [[x - w / 2 + 12 * s, y - h - 13 * s], [x + w / 2 - 12 * s, y - h - 13 * s], [x + w / 2, y - h], [x - w / 2, y - h]]; this.fill(top); this.poly(top, 1.4); this.box(x - w / 2, y - h, w, t, 1.6); this.hatch(x - w / 2 + 4, y - h + 2, 0, t - 4, w - 8, 0, 26, { a: 0.4 });
  }
  // boards running from the wall's foot (y) towards the viewer, drawn between x0 and x1, meeting at (vx, vy)
  floor(x0, x1, y, H, vx, vy, gap = 62) {
    const g = this.g; g.save(); g.beginPath(); g.rect(x0, y, x1 - x0, H - y); g.clip();
    const k = (H + 4 - vy) / (y - vy), at = (x, yy) => vx + (x - vx) * (yy - vy) / (y - vy), far = Math.max(vx - x0, x1 - vx) + gap;
    for (let x = vx - Math.ceil(far / gap) * gap; x <= vx + far; x += gap) { this.stroke(x, y, vx + (x - vx) * k, H + 4, 1, 0.6); for (let n = 0, yy = y; n < 2; n++) { yy += (H - y) * (0.12 + this.r() * 0.5); if (yy < H) this.stroke(at(x, yy), yy, at(x + gap, yy), yy, 0.9, 0.5); } }
    this.hatch(x0, y + 3, x1 - x0, 0, 0, (H - y) * 0.16, 7, { a: 0.4, ragged: 0.3, crowd: 1.5 }); g.restore();
  }
}

function canvas2d(c, w, h) { const d = Math.min(2, devicePixelRatio || 1); c.width = Math.round(w * d); c.height = Math.round(h * d); const g = c.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h); return g; }
const rel = (el, box) => { const a = el.getBoundingClientRect(), b = box.getBoundingClientRect(); return { x: a.left - b.left, y: a.top - b.top, w: a.width, h: a.height }; };
const shadow = (p, r, s = 1) => { p.hatch(r.x + 10, r.y + r.h + 4, r.w + 6, 0, 0, 22 * s, 9, { a: 0.6, ragged: 0.16, crowd: 1.3 }); p.hatch(r.x + r.w + 3, r.y + 12, 16 * s, 0, 0, r.h, Math.round(r.h / 7), { a: 0.45, ragged: 0.6 }); };

// the gallery wall of the title screen: corners, mouldings, floor, a bench and a plant; a shadow under every .inkFrame
function gallery(c, box) {
  const W = box.clientWidth, H = box.clientHeight; if (!W || !H) return; const g = canvas2d(c, W, H), p = new Pen2(g, 11);
  const l = W * 0.035, r = W * 0.97, top = H * 0.065, y = H * 0.86, vx = W * 0.4, vy = H * 0.42, out = (x0, y0, x) => y0 + (y0 - vy) * (x - x0) / (x0 - vx);
  p.floor(0, W, y, H, vx, vy); g.fillStyle = '#fdfdfb'; for (const [x, e] of [[l, 0], [r, W]]) { p.fill([[x, y], [e, out(x, y, e)], [e, y - 60], [x, y - 60]]); p.line(x, y, e, out(x, y, e), 1.6, 0); p.line(x, y - 16, e, out(x, y - 16, e), 0.9, 0); p.line(x, top, e, out(x, top, e), 1.6, 0); p.line(x, top + 13, e, out(x, top + 13, e), 0.8, 0); p.line(x, top, x, y, 1.6); p.hatch(x, top + 20, e - x, 0, 0, y - top - 40, 60, { a: 0.5, ragged: 0.6 }); }
  p.line(l, y, r, y, 1.8); p.line(l, y - 16, r, y - 16, 0.9); p.line(l, top, r, top, 1.7); p.line(l, top + 13, r, top + 13, 0.9);
  p.hatch(l + 2, top + 22, W * 0.05, 0, 0, y - top - 50, 46, { a: 0.4, ragged: 0.8 }); p.hatch(r - 2, top + 22, -W * 0.03, 0, 0, y - top - 50, 40, { a: 0.35, ragged: 0.8 });
  for (let k = 1; k < 14; k++) p.stroke(W * k / 14 + (W * k / 14 - vx) * 0.02, top - 2, W * k / 14 + (W * k / 14 - vx) * 0.16, 0, 0.8, 0.35);
  for (const f of box.querySelectorAll('.inkFrame')) if (f.offsetParent) shadow(p, rel(f, box));
  const big = box.querySelector('.inkFrame.big'); if (big) { const b = rel(big, box); p.bench(b.x + b.w / 2, H * 0.955, Math.min(330, b.w * 0.8), Math.min(1, H / 900)); }
  p.plant(l + 62, H * 0.925, Math.min(1.1, H / 820));
}
// the studio round a sheet: wall and floor between the two columns, the sheet (#stage) on an easel
function studio(c) {
  const W = innerWidth, H = innerHeight, st = document.getElementById('stage'), left = document.getElementById('left'), right = document.getElementById('right'); if (!st || !st.clientWidth) return;
  const g = canvas2d(c, W, H), p = new Pen2(g, 17), s = { x: 0, y: 0, w: st.offsetWidth, h: st.offsetHeight }; for (let e = st; e; e = e.offsetParent) { s.x += e.offsetLeft; s.y += e.offsetTop; }
  const x0 = left.getBoundingClientRect().right, x1 = right.getBoundingClientRect().left, y = H * 0.9, cx = s.x + s.w / 2, b = s.y + s.h;
  p.floor(x0, x1, y, H, cx, H * 0.3, 74); p.line(x0, y, x1, y, 1.6, 0); p.line(x0, y - 14, x1, y - 14, 0.8, 0);
  for (const [x, d] of [[x0, 1], [x1, -1]]) { p.line(x, 0, x, H, 1.5, 0); p.hatch(x + d * 2, 8, d * 34, 0, 0, y - 30, 60, { a: 0.35, ragged: 0.8 }); }
  // the easel: a mast behind the sheet, two legs, the ledge it stands on
  const leg = (xa, ya, xb, yb, w) => { const q = [[xa - w, ya], [xa + w, ya], [xb + w, yb], [xb - w, yb]]; p.fill(q); p.poly(q, 1.4, 3); p.hatch(xa, ya + 4, 0, 0, 0, 0, 0); };
  leg(cx - s.w * 0.22, s.y, cx - s.w * 0.36, H + 12, 7); leg(cx + s.w * 0.22, s.y, cx + s.w * 0.36, H + 12, 7); leg(cx, 6, cx, H - 20, 10); p.hatch(cx + 2, 10, 0, s.y - 14, 8, 0, 3, { a: 0.6 });
  p.box(s.x - 16, b + 2, s.w + 32, 15, 1.6); p.hatch(s.x - 12, b + 5, 0, 10, s.w + 24, 0, Math.round(s.w / 9), { a: 0.45 }); p.hatch(s.x + s.w + 3, s.y + 10, 15, 0, 0, s.h - 14, Math.round(s.h / 8), { a: 0.45, ragged: 0.6 });
  p.box(cx - 24, s.y - 15, 48, 13, 1.4);
}
// the wall behind a list: mouldings along the top, shade in the corners
function wall(c, box) { const W = box.clientWidth, H = box.clientHeight; if (!W) return; const g = canvas2d(c, W, H), p = new Pen2(g, 23); p.line(0, 9, W, 9, 1.6, 0); p.line(0, 20, W, 20, 0.8, 0); p.hatch(0, 30, 52, 0, 0, H - 40, 70, { a: 0.3, ragged: 0.85 }); p.hatch(W, 30, -44, 0, 0, H - 40, 60, { a: 0.28, ragged: 0.85 }); }
const ROOMS = { gallery, studio, wall };
export function drawRooms() { for (const c of document.querySelectorAll('canvas[data-room]')) ROOMS[c.dataset.room](c, c.parentElement); }

// the tools in pen: 24 x 24, strokes only (filled parts use class f)
const ICON = {
  drop: '<path d="M12 3c4 5.5 6 8.300 6 11.300a6 6 0 0 1-12 0C6 11.300 8 8.500 12 3z"/><path d="M9 15.500a3 3 0 0 0 2.300 2.300"/>',
  grad: '<path d="M4 4h16v16H4z"/><path d="M4 6.500h16M4 8.500h16M4 11h16M4 14h16"/>',
  spatter: '<circle class="f" cx="7" cy="8" r="2.400"/><circle class="f" cx="15" cy="6" r="1.300"/><circle class="f" cx="17" cy="13" r="2"/><circle class="f" cx="9" cy="16" r="1.500"/><circle class="f" cx="13" cy="19" r="1"/><circle class="f" cx="20" cy="18" r=".9"/><circle class="f" cx="4" cy="13.500" r=".9"/>',
  dry: '<path d="M20 3l-7.500 8.500M13 10l2 2-4 4.500c-2 2.200-4.500 2.800-7 4 .6-2.500 1-5 3-7L11 9.500z"/><path d="M6 18.500l3.500-4M8 19l3-3.500"/>',
  blow: '<path d="M3 9h10.500a2.700 2.700 0 1 0-2.500-3.800M3 13h15a2.700 2.700 0 1 1-2.500 3.800M3 17h7"/>',
  swirl: '<path d="M12.300 12.200c-.9-1.300 1.200-2.500 2.400-1.300 1.700 1.800-.2 4.800-2.800 4.600-3.600-.2-5-4.300-3-7.200C11.400 4.900 17 5.300 19 9c2 4-.3 9-4.600 10.400"/>',
  alcohol: '<circle cx="12" cy="12" r="8.500"/><circle cx="12" cy="12" r="4.700"/><circle class="f" cx="12" cy="12" r="1.200"/>',
  wrap: '<path d="M4 4h16v16H4z"/><path d="M4 9l6 2 3-7M10 11l-2 9M10 11l6 3 4-4M16 14l-1 6"/>',
  salt: '<path d="M12 3v18M4.200 7.500l15.600 9M19.800 7.500l-15.600 9"/><path d="M9.800 4.800L12 7l2.200-2.200M9.800 19.200L12 17l2.200 2.200"/>',
  blot: '<path d="M4 8l8-4 8 4-8 4z"/><path d="M4 8v8l8 4 8-4V8"/><path d="M12 12v8M7 13l2 1M15 14l2-1"/>',
  lift: '<path d="M4 15L13 5l7 6-8 9H8z"/><path d="M8.500 10l7 6.200M4 21h16"/>',
  mist: '<path d="M8 10h7l1 11H7zM9 10V6h5v4M14 7h3"/><path d="M19.500 4.500l1.500-1M19.800 7H22M19.500 9.500l1.500 1"/>',
  mask: '<path d="M8 9h8l1.500 12h-11zM9.500 9V5h5v4"/><path d="M7.300 15h9.400M9.500 18h5"/>',
};
export const icon = k => ICON[k] ? `<svg viewBox="0 0 24 24" class="ic" aria-hidden="true">${ICON[k]}</svg>` : '';
export function inkIcons(root = document) { for (const e of root.querySelectorAll('.tool[data-tool] em')) { const k = e.parentElement.dataset.tool; if (ICON[k] && !e.firstElementChild) e.innerHTML = icon(k); } }

let asked = 0; const again = () => { cancelAnimationFrame(asked); asked = requestAnimationFrame(drawRooms); };
inkIcons(); again(); addEventListener('resize', again);
{ const ro = new ResizeObserver(again); for (const id of ['stage', 'title', 'mListScreen', 'left']) { const e = document.getElementById(id); if (e) ro.observe(e); } }
