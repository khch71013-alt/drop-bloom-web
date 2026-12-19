// Play events (13절), kept on this machine only: a ring buffer of the last 500 events in
// localStorage (wc.events) plus per-session counters. Nothing is uploaded. If a hosted analytics
// provider is ever adopted it must be opt-in and go through this one function.
const KEY = 'wc.events', MAX = 500;
const session = { id: Math.random().toString(36).slice(2, 10), startedAt: Date.now(), drops: 0, waterDrops: 0 };
const read = () => { try { return JSON.parse(localStorage.getItem(KEY) ?? '[]'); } catch { return []; } };
const write = a => { try { localStorage.setItem(KEY, JSON.stringify(a.slice(-MAX))); } catch {} };

export function track(name, props = {}) {
  const e = { t: Date.now(), s: session.id, name, ...props };
  const a = read(); a.push(e); write(a);
  return e;
}
export const events = () => read();
export const clear = () => write([]);
export const sessionInfo = () => ({ ...session, seconds: Math.round((Date.now() - session.startedAt) / 1000) });

// Wire the core's input log: drops are counted, not stored one by one (no positions, no colours).
export function watch(core, cfg) {
  track('session_start', { tier: cfg.tier, source: cfg.source, lang: document.documentElement.lang, demo: !!cfg.demo, ua: navigator.userAgent.slice(0, 80) });
  core.on(e => { if (e.op === 'inject') session.drops++; else if (e.op === 'water') session.waterDrops++; });
  window.addEventListener('beforeunload', () => track('session_end', { drops: session.drops, waterDrops: session.waterDrops, seconds: Math.round((Date.now() - session.startedAt) / 1000) }));
}
