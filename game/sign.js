// Signature (10-31): finishing a work means signing it, like a painter does. The signature is a small
// transparent PNG (drawn with the pointer on a pad, or a typed name in the handwriting font), kept once
// in localStorage (wc.signature) and reused. It is drawn on its own canvas at the sheet's bottom-right,
// multiplied like the line art, so the simulation never sees it; exports composite it the same way.
const BOX = { w: 0.17, mx: 0.03, my: 0.035 };   // fractions of the sheet: width, right/bottom margins

export function createSign(stage, canvas) {
  const g = canvas.getContext('2d');
  let img = null, shown = false;
  const fit = () => {
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    const w = Math.max(1, Math.round(stage.clientWidth * dpr)), h = Math.max(1, Math.round(stage.clientHeight * dpr));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  };
  const place = (W, H) => { const w = W * BOX.w, h = w * img.height / img.width; return { x: W - w - W * BOX.mx, y: H - h - H * BOX.my, w, h }; };
  const draw = () => {
    fit(); g.clearRect(0, 0, canvas.width, canvas.height);
    if (!img || !shown) return;
    const p = place(canvas.width, canvas.height);
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(img, p.x, p.y, p.w, p.h);
  };
  new ResizeObserver(draw).observe(stage);
  window.addEventListener('resize', draw);
  return {
    get dataURL() { return img?.src ?? null; },
    get shown() { return shown && !!img; },
    async setImage(dataURL) { if (!dataURL) { img = null; draw(); return; } const i = new Image(); i.src = dataURL; await i.decode(); img = i; draw(); },
    show(on) { shown = !!on; draw(); },
    // composite onto an export/thumbnail canvas of the sheet (W x H pixels)
    draw(ctx, W, H) {
      if (!img || !shown) return;
      const p = place(W, H);
      ctx.globalCompositeOperation = 'multiply'; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(img, p.x, p.y, p.w, p.h); ctx.globalCompositeOperation = 'source-over';
    },
    redraw: draw,
  };
}

// The pad in the signature dialog: pointer strokes in ink, or a typed name. toDataURL() trims to the ink.
export function createPad(canvas, { font = '64px "Nanum Pen", "Gaegu", cursive', ink = '#2b2420' } = {}) {
  const g = canvas.getContext('2d');
  let drawing = false, last = null, empty = true;
  const reset = () => { g.clearRect(0, 0, canvas.width, canvas.height); empty = true; };
  const pos = e => { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) * canvas.width / r.width, (e.clientY - r.top) * canvas.height / r.height]; };
  canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture?.(e.pointerId); drawing = true; last = pos(e); g.fillStyle = ink; const [x, y] = last; g.beginPath(); g.arc(x, y, 1.6, 0, Math.PI * 2); g.fill(); empty = false; });
  canvas.addEventListener('pointermove', e => {
    if (!drawing) return;
    const p = pos(e), v = Math.hypot(p[0] - last[0], p[1] - last[1]);
    g.strokeStyle = ink; g.lineCap = 'round'; g.lineJoin = 'round'; g.lineWidth = Math.max(1.6, 4.2 - v * 0.12);   // faster = thinner, like a pen
    g.beginPath(); g.moveTo(last[0], last[1]); g.lineTo(p[0], p[1]); g.stroke(); last = p;
  });
  const up = () => { drawing = false; last = null; };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); canvas.addEventListener('pointerleave', up);
  return {
    clear: reset,
    get empty() { return empty; },
    typed(name) { reset(); const s = String(name ?? '').trim(); if (!s) return; g.fillStyle = ink; g.font = font; g.textBaseline = 'middle'; g.textAlign = 'center'; g.fillText(s, canvas.width / 2, canvas.height / 2); empty = false; },
    async fromDataURL(url) { reset(); if (!url) return; const i = new Image(); i.src = url; await i.decode(); const k = Math.min(1, canvas.width * 0.9 / i.width, canvas.height * 0.9 / i.height); g.drawImage(i, (canvas.width - i.width * k) / 2, (canvas.height - i.height * k) / 2, i.width * k, i.height * k); empty = false; },
    // the ink's bounding box with a little padding, as a PNG data URL (null when nothing is drawn)
    toDataURL() {
      if (empty) return null;
      const { width: W, height: H } = canvas, d = g.getImageData(0, 0, W, H).data;
      let x0 = W, y0 = H, x1 = -1, y1 = -1;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] > 8) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      if (x1 < 0) return null;
      const pad = 6, w = x1 - x0 + 1 + pad * 2, h = y1 - y0 + 1 + pad * 2;
      const o = document.createElement('canvas'); o.width = w; o.height = h;
      o.getContext('2d').drawImage(canvas, x0 - pad, y0 - pad, w, h, 0, 0, w, h);
      return o.toDataURL('image/png');
    },
  };
}
