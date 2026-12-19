// Works: the player's paintings, kept on this machine only (12절: 기기 로컬, 서버 없음), in
// IndexedDB under the app's origin (main.cjs keeps the port fixed so the origin stays the same).
//
// A work (9.3절) = header (version, tier, size, paper, seed, sim time) + input log (every drop and
// dryer change, with sim time: replayable through core.js) + the sheet's exact snapshot (the
// sim's own .wcpaint blob, gzip: restores the sheet bit for bit, wet paint included, so machines
// that step differently still open the same picture) + a PNG thumbnail + the line art (a bundled
// id, or the imported drawing embedded as PNG).
export const WORK_VERSION = 1;
const DB = 'wc-works', STORE = 'works';

function open() {
  return new Promise((res, rej) => {
    const rq = indexedDB.open(DB, 1);
    rq.onupgradeneeded = () => { const s = rq.result.createObjectStore(STORE, { keyPath: 'id' }); s.createIndex('updatedAt', 'updatedAt'); };
    rq.onsuccess = () => res(rq.result);
    rq.onerror = () => rej(rq.error);
  });
}
const tx = async (mode, fn) => {
  const db = await open();
  try {
    return await new Promise((res, rej) => {
      const t = db.transaction(STORE, mode), s = t.objectStore(STORE);
      const rq = fn(s);
      t.oncomplete = () => res(rq?.result);
      t.onerror = () => rej(t.error);
    });
  } finally { db.close(); }
};

// the one autosave slot (the sheet as it was when the player left or the app closed); not a gallery work
export const AUTOSAVE_ID = '__auto';
export const works = {
  // newest first; without the big blobs (for the gallery grid). The autosave slot only with { all: true }.
  async list({ all = false } = {}) {
    const every = await tx('readonly', s => s.getAll());
    return every.filter(w => all || w.id !== AUTOSAVE_ID).sort((a, b) => b.updatedAt - a.updatedAt).map(({ painting, lineart, ...w }) => ({ ...w, lineart: lineart ? { kind: lineart.kind, id: lineart.id, name: lineart.name } : null }));
  },
  get: id => tx('readonly', s => s.get(id)),
  put: work => tx('readwrite', s => s.put(work)),
  remove: id => tx('readwrite', s => s.delete(id)),
  count: () => tx('readonly', s => s.count()),
};

export const newId = () => `w_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;

// Build a work record from the live game (core + line art). `prev` keeps id/createdAt/title.
export async function snapshotWork({ core, lineart, lineArtPNG, sign = null, tier, prev = null, title = null, id = null, done = false, extra = {} }) {
  const now = Date.now();
  const painting = await core.paintingBlob();
  const thumb = await thumbnail(core, lineart, 512, { sign });
  let la = null;
  if (lineart.info?.kind === 'bundled') la = { kind: 'bundled', id: lineart.info.id };
  else if (lineart.info?.kind === 'imported') la = { kind: 'imported', name: lineart.info.name, png: await lineArtPNG(lineart.source, Math.min(2048, lineart.source.width)) };
  return {
    id: id ?? prev?.id ?? newId(), version: WORK_VERSION,
    done: !!(done || prev?.done), signature: sign?.shown ? sign.dataURL : null, ...extra,
    title: title ?? prev?.title ?? new Date(now).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }),
    createdAt: prev?.createdAt ?? now, updatedAt: now,
    tier, size: { ...core.size }, paper: core.paperKey(), seed: core.seed(), simTime: core.time(),
    log: core.log(), drops: core.log().filter(e => e.op === 'inject' || e.op === 'water').length,
    lineart: la, painting, thumb,
  };
}

// The picture as it looks now: the sim's render upscaled smoothly to `width`, the line art drawn
// on top at that resolution (crisp from SVG) with multiply, like the screen. Returns a PNG blob.
export async function renderPicture(core, lineart, width = 2048, { withLineArt = true, sign = null } = {}) {
  const paint = await createImageBitmap(await core.look());
  const W = core.size.w, H = core.size.h, height = Math.round(width * H / W);
  const c = new OffscreenCanvas(width, height), g = c.getContext('2d');
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  g.drawImage(paint, 0, 0, width, height);
  if (withLineArt && lineart?.source) {
    const s = lineart.source, k = Math.min(width / s.width, height / s.height), dw = s.width * k, dh = s.height * k;
    g.globalCompositeOperation = 'multiply';
    g.drawImage(s, (width - dw) / 2, (height - dh) / 2, dw, dh);
    g.globalCompositeOperation = 'source-over';
  }
  sign?.draw(g, width, height);   // the signature, if the work is signed
  return c.convertToBlob({ type: 'image/png' });
}
export const thumbnail = (core, lineart, width = 512, opts = {}) => renderPicture(core, lineart, width, opts);

// Restore a work into the live game. The sheet must be the work's size: callers reload at that
// tier first (game.js). Returns the line art it carried so the caller can show it.
export async function restoreWork(work, { core, lineart, decodeImport, manifest, sign = null }) {
  if (work.size.w !== core.size.w || work.size.h !== core.size.h) throw new Error(`work is ${work.size.w}x${work.size.h}, sheet is ${core.size.w}x${core.size.h}`);
  await core.openPainting(work.painting, { paper: work.paper, seed: work.seed, log: work.log });
  if (sign) { if (work.signature) { await sign.setImage(work.signature); sign.show(true); } else sign.show(false); }
  if (!work.lineart) lineart.clear();
  else if (work.lineart.kind === 'bundled') { const e = manifest.find(m => m.id === work.lineart.id); if (e) await lineart.setBundled(e); else lineart.clear(); }
  else lineart.setImported(await decodeImport(work.lineart.png), { name: work.lineart.name });
}

export function downloadBlob(blob, name) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
}
export async function copyPNG(blob) {
  await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
}
