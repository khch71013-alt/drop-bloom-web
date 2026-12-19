// The masters' records in IndexedDB 'wc-museum':
//   works     — finished paintings, for the list and the museum: { id, sync, at, w, h, hints, image (PNG), thumb (data URL) }, the best kept
//   progress  — a painting left half done (12-10, "칠하던 그림 이어 하기"): { id, at, sync, sheet (the sim's .wcpaint blob, wet
//               paint and all), tapes, frames (time-lapse PNGs) }; a small index of { id: { at, sync } } sits in localStorage
//               (wc.progress) so the list need not load the sheets
const open = () => new Promise((res, rej) => {
  const r = indexedDB.open('wc-museum', 2);
  r.onupgradeneeded = () => { const db = r.result; for (const n of ['works', 'progress']) if (!db.objectStoreNames.contains(n)) db.createObjectStore(n, { keyPath: 'id' }); };
  r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
});
const tx = (store) => async (mode, fn) => { const db = await open(); return new Promise((res, rej) => { const t = db.transaction(store, mode), s = t.objectStore(store); const out = fn(s); t.oncomplete = () => { db.close(); res(out instanceof IDBRequest ? out.result : out); }; t.onerror = () => { db.close(); rej(t.error); }; }); };
const works = tx('works'), prog = tx('progress');
// 12-11: a finished painting hangs in the museum only from this sync (%) up (?hangAt=N overrides it, for tests)
export const HANG = Number(new URLSearchParams(globalThis.location?.search ?? '').get('hangAt') ?? 0) || 60;
export const hangs = w => w?.sync != null && w.sync >= HANG;
export const gallery = {
  all: () => works('readonly', s => s.getAll()).catch(() => []),
  get: id => works('readonly', s => s.get(id)),
  put: w => works('readwrite', s => s.put(w)),
  remove: id => works('readwrite', s => s.delete(id)),
};
const INDEX = 'wc.progress';
const readIndex = () => { try { return JSON.parse(localStorage.getItem(INDEX) || '{}') || {}; } catch { return {}; } };
const writeIndex = v => { try { localStorage.setItem(INDEX, JSON.stringify(v)); } catch {} };
export const progress = {
  index: readIndex,                                   // { id: { at, sync } }, newest first by at
  get: id => prog('readonly', s => s.get(id)).catch(() => null),
  async put(p) { await prog('readwrite', s => s.put(p)); const i = readIndex(); i[p.id] = { at: p.at, sync: p.sync }; writeIndex(i); },
  async remove(id) { await prog('readwrite', s => s.delete(id)).catch(() => {}); const i = readIndex(); delete i[id]; writeIndex(i); },
  latest() { const i = readIndex(); return Object.entries(i).sort((a, b) => b[1].at - a[1].at)[0]?.[0] ?? null; },
};
