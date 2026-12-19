// A painting as its line drawing: the seams between its parts (254 in the map) and the outline of its printed ink (255).
// Used by the museum, the list and the title screen.
export async function partMap(p) {   // the map at the painting's own crop: { W, H, v } with v = part number, 254, 255 or 0
  const im = await createImageBitmap(await (await fetch(`./masters/maps/${p.id}${p.hd ? '.hd' : ''}.png`)).blob());
  const src = p.hd ? [0, 0, im.width, im.height] : p.frame, W = src[2], H = src[3], g = new OffscreenCanvas(W, H).getContext('2d', { willReadFrequently: true });
  g.drawImage(im, ...src, 0, 0, W, H); im.close(); const a = g.getImageData(0, 0, W, H).data, v = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) v[i] = a[i * 4 + 3] > 0 ? a[i * 4] : 0;
  return { W, H, v };
}
// shown: how wide it is on the screen (CSS px). Small pictures get a wider pen, so a line never falls between the pixels.
export async function lineCanvas(p, width = 448, rgb = [255, 255, 255], shown = 0) {
  const { W, H, v } = await partMap(p), c = new OffscreenCanvas(W, H), g = c.getContext('2d'), d = g.createImageData(W, H), a = d.data;
  for (let i = 0; i < W * H; i++) {
    const k = v[i], line = k === 254 || (k === 255 && [i - 2, i + 2, i - 2 * W, i + 2 * W].some(n => v[n] !== undefined && v[n] < 254)) || (!p.hd && ((i % W && v[i - 1] !== k) || (i >= W && v[i - W] !== k)));
    a[i * 4] = rgb[0]; a[i * 4 + 1] = rgb[1]; a[i * 4 + 2] = rgb[2]; a[i * 4 + 3] = line ? 255 : 0;
  }
  g.putImageData(d, 0, 0); const o = document.createElement('canvas'); o.width = width; o.height = Math.round(width * H / W); const q = o.getContext('2d'); q.imageSmoothingQuality = 'high';
  if (!shown) { for (let n = 0; n < 2; n++) q.drawImage(c, 0, 0, o.width, o.height); return o; }   // twice: thin lines pale when scaled down
  const r = W / shown * 0.5, fat = new OffscreenCanvas(W, H), f = fat.getContext('2d'); for (let n = 0; n < 12; n++) f.drawImage(c, Math.cos(n * Math.PI / 6) * r, Math.sin(n * Math.PI / 6) * r); f.drawImage(c, 0, 0);
  q.drawImage(fat, 0, 0, o.width, o.height);
  return o;
}
// the original picture as a CSS background showing only the painting (its image is a whole 384 x 512 sheet)
export function cropOriginal(el, p) {
  const [x, y, w, h] = p.frame; el.style.backgroundImage = `url(./masters/maps/${p.id}.webp)`;
  el.style.backgroundSize = `${384 / w * 100}% ${512 / h * 100}%`; el.style.backgroundPosition = `${w < 384 ? x / (384 - w) * 100 : 0}% ${h < 512 ? y / (512 - h) * 100 : 0}%`;
}
