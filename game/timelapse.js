// A painting's time-lapse: small frames of the sheet kept while paint moves, saved as a looping GIF.
// Used by the free sheet (game.js) and the puzzles (puzzle/puzzle.js). Nothing leaves the PC.

// frames: at most `max`; when full, every second one is dropped and the spacing doubles, so a long painting
// still fits. Each frame is a PNG blob (look()), decoded only when the GIF is made.
export function createTimelapse({ look, max = 120, every = 1 } = {}) {
  let frames = [], step = every, skip = 0, busy = false;
  return {
    get count() { return frames.length; },
    reset() { frames = []; step = every; skip = 0; },
    // kept with a half-done painting and given back when it is opened again
    frames: () => ({ list: frames.slice(), step }),
    load(f) { if (!f?.list) return; frames = f.list.slice(); step = f.step ?? every; skip = 0; },
    mark: () => ({ n: frames.length, step }),
    // back to a mark (undo); frames may have been thinned since, so the count is scaled
    rewind(m) { frames.length = Math.min(frames.length, Math.max(0, Math.round(m.n * m.step / step))); },
    // a ready frame (the finished picture), kept as the last one
    add(blob) { frames.push(blob); if (frames.length > max) { frames = frames.filter((_, i) => i % 2 === 0 || i === frames.length - 1); step *= 2; } },
    async grab(force = false) {
      if (busy || (!force && ++skip < step)) return false;
      skip = 0; busy = true;
      try {
        const b = await look(); if (!b) return false;
        frames.push(b);
        if (frames.length > max) { frames = frames.filter((_, i) => i % 2 === 0); step *= 2; }
        return true;
      } finally { busy = false; }
    },
    // over(g, w, h): drawn on every frame (the line work, a signature)
    async gif({ width = 480, delay = 8, hold = 150, over = null } = {}) {
      if (!frames.length) return null;
      const first = await createImageBitmap(frames[0]), w = width, h = Math.round(width * first.height / first.width);
      const cv = new OffscreenCanvas(w, h), g = cv.getContext('2d', { willReadFrequently: true });
      const pix = [];
      for (const b of frames) {
        const im = await createImageBitmap(b);
        g.globalCompositeOperation = 'source-over'; g.drawImage(im, 0, 0, w, h); im.close();
        over?.(g, w, h);
        pix.push(g.getImageData(0, 0, w, h).data);
      }
      return encodeGIF(pix, w, h, { delay, hold });
    },
  };
}

// ---- GIF89a: one palette for the whole clip (median cut), unchanged pixels transparent, LZW.
export function encodeGIF(frames, w, h, { delay = 8, hold = 150 } = {}) {
  const pal = palette(frames, 255), CLEAR = 255, lut = new Int16Array(32768).fill(-1);
  const nearest = k => {
    const r = ((k >> 10) & 31) * 8 + 4, g = ((k >> 5) & 31) * 8 + 4, b = (k & 31) * 8 + 4; let best = 0, bd = 1e9;
    for (let i = 0; i < pal.length; i++) { const p = pal[i], d = (p[0] - r) ** 2 * 2 + (p[1] - g) ** 2 * 4 + (p[2] - b) ** 2; if (d < bd) { bd = d; best = i; } }
    return best;
  };
  const out = [];
  const u16 = v => out.push(v & 255, v >> 8);
  for (const c of 'GIF89a') out.push(c.charCodeAt(0));
  u16(w); u16(h); out.push(0xf7, 0, 0);
  for (let i = 0; i < 256; i++) out.push(...(pal[i] ?? [0, 0, 0]));
  out.push(0x21, 0xff, 11); for (const c of 'NETSCAPE2.0') out.push(c.charCodeAt(0)); out.push(3, 1, 0, 0, 0);
  const chunks = [Uint8Array.from(out)];
  let prev = null;
  frames.forEach((px, f) => {
    const idx = new Uint8Array(w * h), cur = new Uint8Array(w * h);
    for (let i = 0, q = 0; i < cur.length; i++, q += 4) {
      const k = ((px[q] >> 3) << 10) | ((px[q + 1] >> 3) << 5) | (px[q + 2] >> 3);
      let v = lut[k]; if (v < 0) v = lut[k] = nearest(k);
      cur[i] = v; idx[i] = prev && prev[i] === v ? CLEAR : v;
    }
    prev = cur;
    const d = f === frames.length - 1 ? hold : delay;
    chunks.push(Uint8Array.from([0x21, 0xf9, 4, 0x05, d & 255, d >> 8, CLEAR, 0, 0x2c, 0, 0, 0, 0, w & 255, w >> 8, h & 255, h >> 8, 0, 8]));
    chunks.push(lzw(idx));
  });
  chunks.push(Uint8Array.from([0x3b]));
  return new Blob(chunks, { type: 'image/gif' });
}
function palette(frames, n) {
  const hist = new Map(), step = Math.max(1, Math.floor(frames.length / 12));
  for (let f = 0; f < frames.length; f += step) { const px = frames[f]; for (let q = 0; q < px.length; q += 4 * 3) { const k = ((px[q] >> 3) << 10) | ((px[q + 1] >> 3) << 5) | (px[q + 2] >> 3); hist.set(k, (hist.get(k) ?? 0) + 1); } }
  const cols = [...hist].map(([k, c]) => [((k >> 10) & 31) * 8 + 4, ((k >> 5) & 31) * 8 + 4, (k & 31) * 8 + 4, Math.sqrt(c)]);
  let boxes = [cols];
  while (boxes.length < n) {
    let bi = -1, bs = 0, ax = 0;
    boxes.forEach((b, i) => { if (b.length < 2) return; for (let a = 0; a < 3; a++) { let lo = 255, hi = 0; for (const c of b) { if (c[a] < lo) lo = c[a]; if (c[a] > hi) hi = c[a]; } const s = (hi - lo) * Math.sqrt(b.reduce((t, c) => t + c[3], 0)); if (s > bs) { bs = s; bi = i; ax = a; } } });
    if (bi < 0) break;
    const b = boxes[bi].sort((p, q) => p[ax] - q[ax]), half = b.reduce((t, c) => t + c[3], 0) / 2;
    let t = 0, k = 0; while (k < b.length - 1 && t < half) t += b[k++][3];
    k = Math.min(Math.max(1, k), b.length - 1);
    boxes.splice(bi, 1, b.slice(0, k), b.slice(k));
  }
  return boxes.filter(b => b.length).map(b => { const t = b.reduce((s, c) => s + c[3], 0); return [0, 1, 2].map(a => Math.round(b.reduce((s, c) => s + c[a] * c[3], 0) / t)); });
}
function lzw(idx) {
  const bytes = []; let acc = 0, bits = 0, size = 9, next = 258, dict = new Map();
  const emit = c => { acc |= c << bits; bits += size; while (bits >= 8) { bytes.push(acc & 255); acc >>>= 8; bits -= 8; } };
  emit(256);
  let cur = idx[0];
  for (let i = 1; i < idx.length; i++) {
    const c = idx[i], key = cur * 256 + c, hit = dict.get(key);
    if (hit !== undefined) { cur = hit; continue; }
    emit(cur);
    if (next < 4096) { dict.set(key, next++); if (next > (1 << size) && size < 12) size++; }
    else { emit(256); dict = new Map(); next = 258; size = 9; }
    cur = c;
  }
  emit(cur); emit(257); if (bits > 0) bytes.push(acc & 255);
  const out = new Uint8Array(bytes.length + Math.ceil(bytes.length / 255) + 1); let o = 0;
  for (let i = 0; i < bytes.length; i += 255) { const n = Math.min(255, bytes.length - i); out[o++] = n; for (let k = 0; k < n; k++) out[o++] = bytes[i + k]; }
  out[o++] = 0;
  return out.subarray(0, o);
}
