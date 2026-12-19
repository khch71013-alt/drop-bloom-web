// Line art: a black drawing shown over the paint as a guide. It lives on its own canvas at the
// screen's resolution (not the sim grid, AC-08b) and the simulation never sees it, so pigment
// spreads across lines exactly as it would without them (3절: 선화는 색소를 막지 않는다).
//
//   bundled: game/lineart/manifest.json lists SVG files (black lines, transparent background)
//   imported: any PNG/JPG the player brings (5.5절); converted here: grey → threshold on
//             "선 감도" → black with alpha → optional thickening to the minimum line width.
import { t } from './i18n.js';
export const PROMPT = () => t('import.promptText');
export const MAX_IMPORT_PX = 4096;

export async function loadManifest(base = './lineart/') {
  const r = await fetch(base + 'manifest.json');
  const m = await r.json();
  return m.map(e => ({ ...e, url: base + e.file }));
}

// Draws `source` (an ImageBitmap / HTMLImageElement, or null) on `canvas` sized to the stage.
export function createLineArt(stage, canvas) {
  const g = canvas.getContext('2d');
  let source = null, info = null;
  const fit = () => {
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    const w = Math.max(1, Math.round(stage.clientWidth * dpr)), h = Math.max(1, Math.round(stage.clientHeight * dpr));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  };
  const draw = () => {
    fit();
    g.clearRect(0, 0, canvas.width, canvas.height);
    if (!source) return;
    // contain: the drawing keeps its aspect, centred, with margins if it is not 4:3
    const sw = source.width, sh = source.height, s = Math.min(canvas.width / sw, canvas.height / sh);
    const dw = sw * s, dh = sh * s;
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    g.drawImage(source, (canvas.width - dw) / 2, (canvas.height - dh) / 2, dw, dh);
  };
  new ResizeObserver(draw).observe(stage);
  window.addEventListener('resize', draw);
  return {
    get info() { return info; },
    get source() { return source; },
    // an SVG from the pack: rasterised by the browser at the canvas size, so it stays crisp
    async setBundled(entry) {
      const img = new Image(); img.src = entry.url;
      await img.decode();
      source = img; info = { kind: 'bundled', id: entry.id, title: entry.title }; draw();
    },
    setImported(bitmap, meta = {}) { source = bitmap; info = { kind: 'imported', ...meta }; draw(); },
    clear() { source = null; info = null; draw(); },
    redraw: draw,
    pixelSize: () => ({ w: canvas.width, h: canvas.height }),
    // the drawing's box in CSS pixels of the stage (contain-fit), for overlays placed on it
    fitBox() {
      if (!source) return null;
      const cw = stage.clientWidth, ch = stage.clientHeight, s = Math.min(cw / source.width, ch / source.height);
      const w = source.width * s, h = source.height * s;
      return { x: (cw - w) / 2, y: (ch - h) / 2, w, h };
    },
  };
}

// Decode a player's file (PNG/JPG, ≤ 4096 px on the long side; larger ones are scaled down).
export async function decodeImport(file) {
  let bmp = await createImageBitmap(file);
  const long = Math.max(bmp.width, bmp.height);
  if (long > MAX_IMPORT_PX) {
    const s = MAX_IMPORT_PX / long;
    const c = new OffscreenCanvas(Math.round(bmp.width * s), Math.round(bmp.height * s));
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    bmp = await createImageBitmap(c);
  }
  return bmp;
}

// grey → lines. sensitivity 0..1: how light a mark still counts as a line (0.5 keeps clear
// black lines and drops grey shading; higher keeps more). thicken: dilate so lines are at
// least ~0.4% of the width (5.1 최소 굵기). Returns an ImageBitmap with black lines on alpha.
export async function toLineArt(bitmap, { sensitivity = 0.5, thicken = false } = {}) {
  const w = bitmap.width, h = bitmap.height;
  const c = new OffscreenCanvas(w, h), g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(bitmap, 0, 0);
  const img = g.getImageData(0, 0, w, h), d = img.data;
  // Luminance threshold with a soft edge: lum below `lo` is a full line, above `hi` is paper.
  const thr = 0.25 + 0.6 * sensitivity;          // 0.25 .. 0.85
  const lo = thr - 0.08, hi = thr + 0.08;
  const alpha = new Uint8ClampedArray(w * h);
  for (let i = 0, p = 0; i < d.length; i += 4, p++) {
    const a = d[i + 3] / 255;
    const lum = (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]) / 255;
    const l = 1 - a + a * lum;                   // transparent counts as paper
    alpha[p] = l <= lo ? 255 : l >= hi ? 0 : Math.round(255 * (hi - l) / (hi - lo));
  }
  let out = alpha;
  if (thicken) {
    const r = Math.max(1, Math.round(w * 0.002));   // dilate by r: lines gain 2r ≈ 0.4% of the width
    out = new Uint8ClampedArray(w * h);
    const tmp = new Uint8ClampedArray(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let m = 0; for (let k = -r; k <= r; k++) { const xx = x + k; if (xx >= 0 && xx < w) m = Math.max(m, alpha[y * w + xx]); } tmp[y * w + x] = m; }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let m = 0; for (let k = -r; k <= r; k++) { const yy = y + k; if (yy >= 0 && yy < h) m = Math.max(m, tmp[yy * w + x]); } out[y * w + x] = m; }
  }
  for (let i = 0, p = 0; i < d.length; i += 4, p++) { d[i] = d[i + 1] = d[i + 2] = 0; d[i + 3] = out[p]; }
  g.putImageData(img, 0, 0);
  return createImageBitmap(c);
}

// Export the current line art alone as a PNG blob at `size` px wide (for AC-05.5a round trips
// and for saving a work with its imported drawing embedded).
export async function lineArtPNG(source, width = 2048) {
  const s = width / source.width, c = new OffscreenCanvas(width, Math.round(source.height * s));
  c.getContext('2d').drawImage(source, 0, 0, c.width, c.height);
  return c.convertToBlob({ type: 'image/png' });
}
