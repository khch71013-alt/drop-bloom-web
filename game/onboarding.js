// First-run guide (6.4절): five short steps, each cleared by doing the thing, skippable any time,
// over in about a minute. A coach bubble points at the control for the step; the last step opens
// the first bundled line art with its suggested drop points (5.1절 힌트, onboarding only).
//   steps: tap anywhere → a second colour next to it → clean water on it → the hair dryer → first line art
import { t } from './i18n.js';
export const STEPS = [
  { id: 'tap', target: 'stage', text: 'ob.tap', done: e => e.op === 'inject' },
  { id: 'second', target: 'gamePalette', text: 'ob.second', done: (e, s) => e.op === 'inject' && e.pigment !== s.firstPigment },
  { id: 'water', target: 'gamePalette', text: 'ob.water', done: e => e.op === 'water' },
  { id: 'dryer', target: 'dryer', text: 'ob.dryer', done: (e, s) => e.op === 'dry' && e.on === false && s.dryHeldMs >= 700 },
  { id: 'lineart', target: 'lineSel', text: 'ob.lineart', done: e => e.op === 'inject' },
];
export const TOTAL_MS = 90_000;

export function createOnboarding({ core, ui, els, lineart, manifest, onHints, storage = localStorage }) {
  const S = { active: false, step: -1, firstPigment: null, dryHeldMs: 0, dryDownAt: 0, startedAt: 0, timer: null, off: null };
  const { coach, coachText, coachStep, coachSkip, coachNext } = els;
  const key = 'wc.onboarded';
  const read = () => { try { return storage.getItem(key) === '1'; } catch { return false; } };
  const mark = () => { try { storage.setItem(key, '1'); } catch {} };
  const clearTarget = () => { for (const el of document.querySelectorAll('.coach-target')) el.classList.remove('coach-target'); };
  const show = () => {
    const st = STEPS[S.step];
    clearTarget();
    const tgt = document.getElementById(st.target); if (tgt) tgt.classList.add('coach-target');
    coachText.textContent = t(st.text); coachStep.textContent = `${S.step + 1} / ${STEPS.length}`;
    coach.dataset.step = st.id; coach.classList.add('on');
    coachNext.textContent = t(S.step === STEPS.length - 1 ? 'coach.finish' : 'coach.skip');
  };
  const finish = (how) => {
    if (!S.active) return;
    S.active = false; clearTimeout(S.timer); S.off?.(); S.off = null;
    clearTarget(); coach.classList.remove('on'); onHints?.(null);
    mark();
    S.endedBy = how;
    api.onEnd?.(how);
  };
  const advance = async () => {
    S.step++;
    if (S.step >= STEPS.length) { finish('done'); return; }
    if (STEPS[S.step].id === 'lineart') {
      const first = manifest[0];
      if (first) { await lineart.setBundled(first); els.lineSel.value = first.id; onHints?.(first.hints ?? []); }
    }
    show();
  };
  const onEvent = e => {
    if (!S.active) return;
    if (e.op === 'inject' && S.firstPigment === null) S.firstPigment = e.pigment;
    if (e.op === 'dry') { if (e.on) S.dryDownAt = performance.now(); else S.dryHeldMs = performance.now() - S.dryDownAt; }
    const st = STEPS[S.step];
    if (st && st.done(e, S)) advance();
  };
  const api = {
    onEnd: null,
    get active() { return S.active; },
    get step() { return S.active ? STEPS[S.step].id : null; },
    get endedBy() { return S.endedBy ?? null; },
    seen: read,
    async start() {
      if (S.active) return;
      Object.assign(S, { active: true, step: -1, firstPigment: null, dryHeldMs: 0, startedAt: performance.now(), endedBy: null });
      S.off = core.on(onEvent);
      S.timer = setTimeout(() => finish('timeout'), TOTAL_MS);
      await advance();
    },
    skip: () => finish('skipped'),
    refresh: () => { if (S.active) show(); },   // after a language change
    next: () => { if (S.step === STEPS.length - 1) finish('done'); else advance(); },
  };
  coachSkip.addEventListener('click', api.skip);
  coachNext.addEventListener('click', api.next);
  return api;
}
