// The book (도감, 11-05): a record, not a reward system. Every bundled line art is a page; a page is
// "filled" when a work with that line art has been signed (done). Beside it, a handful of gentle
// suggestions ("해 보기") that tick themselves when a signed work happens to satisfy them — nothing is
// unlocked by them, nothing is forced. The only external effect is Steam achievements (via the preload
// bridge window.desk.achieve), which do not exist outside Steam.
//
// facts: what a signed work records about how it was painted (computed once at signing from the input
// log + sheet), so the suggestions can be judged without replaying anything.
export function factsOf({ core, lineart }) {
  const log = core.log();
  const injects = log.filter(e => e.op === 'inject'), waters = log.filter(e => e.op === 'water');
  const firstDrop = log.findIndex(e => e.op === 'inject' || e.op === 'water');
  const pigments = [...new Set(injects.map(e => e.pigment))];
  return {
    paper: core.paperKey(), drops: injects.length + waters.length, waterDrops: waters.length, pigments,
    maxWater: Math.max(0, ...injects.map(e => e.water), ...waters.map(e => e.water)),
    dampenFirst: log.slice(0, Math.max(0, firstDrop)).some(e => e.op === 'dampen'),
    dried: log.some(e => e.op === 'dry' && e.on),
    lineart: lineart.info?.kind ?? null, lineartId: lineart.info?.kind === 'bundled' ? lineart.info.id : null,
  };
}

// Suggestions: id, Steam achievement API name, test over one signed work's facts.
export const SUGGESTIONS = [
  { id: 'water', ach: 'WATER_BLOOM', test: f => f.waterDrops >= 1 && f.pigments.length >= 1 },
  { id: 'ink', ach: 'INK_ON_HANJI', test: f => f.paper === 'hanji' && f.pigments.length === 1 && f.pigments[0] === 'Sumi Ink' },
  { id: 'two', ach: 'TWO_COLOURS', test: f => f.pigments.length === 2 },
  { id: 'three', ach: 'THREE_DROPS', test: f => f.drops > 0 && f.drops <= 3 },
  { id: 'big', ach: 'BIG_DROP', test: f => f.maxWater >= 0.95 },
  { id: 'wet', ach: 'WET_START', test: f => f.dampenFirst },
  { id: 'cream', ach: 'CREAM_PAPER', test: f => f.paper === 'cream' },
  { id: 'dryer', ach: 'DRYER', test: f => f.dried },
  { id: 'five', ach: 'FIVE_COLOURS', test: f => f.pigments.length >= 5 },
  { id: 'blank', ach: 'BLANK_SHEET', test: f => f.lineart == null },
  { id: 'mine', ach: 'MY_DRAWING', test: f => f.lineart === 'imported' },
];
// Milestones over the book itself.
export const MILESTONES = [
  { id: 'first', ach: 'FIRST_SIGN', test: s => s.signed >= 1 },
  { id: 'ten', ach: 'SIGN_10', test: s => s.filled >= 10 },
  { id: 'all', ach: 'SIGN_ALL', test: s => s.total > 0 && s.filled >= s.total },
];
export const ACHIEVEMENTS = [...MILESTONES, ...SUGGESTIONS].map(x => x.ach);

export function createBook({ works, manifest, t, achieve = name => window.desk?.achieve?.(name) }) {
  const granted = new Set(); try { for (const a of JSON.parse(localStorage.getItem('wc.achieved') || '[]')) granted.add(a); } catch {}
  const grant = name => { if (granted.has(name)) return false; granted.add(name); try { localStorage.setItem('wc.achieved', JSON.stringify([...granted])); } catch {} try { achieve(name); } catch {} return true; };

  // the state of the book from the gallery: pages filled, suggestions met, milestones
  async function state() {
    const list = (await works.list()).filter(w => w.done);
    const byLine = new Map();
    for (const w of list) if (w.lineart?.kind === 'bundled' && w.lineart.id && !byLine.has(w.lineart.id)) byLine.set(w.lineart.id, w);
    const pages = manifest.map(e => ({ entry: e, work: byLine.get(e.id) ?? null }));
    const met = Object.fromEntries(SUGGESTIONS.map(s => [s.id, list.some(w => w.facts && s.test(w.facts))]));
    const s = { signed: list.length, filled: pages.filter(p => p.work).length, total: pages.length, pages, met };
    s.milestones = Object.fromEntries(MILESTONES.map(m => [m.id, m.test(s)]));
    return s;
  }
  // after a signing: grant whatever is newly true (Steam only ever sees the API names)
  async function check() {
    const s = await state();
    const fresh = [];
    for (const m of MILESTONES) if (s.milestones[m.id] && grant(m.ach)) fresh.push(m.ach);
    for (const g of SUGGESTIONS) if (s.met[g.id] && grant(g.ach)) fresh.push(g.ach);
    return { state: s, fresh };
  }
  // render into a container: pages grid + suggestions list
  async function render(grid, list, { onOpen, lineTitle, thumbURL }) {
    const s = await state();
    grid.replaceChildren();
    for (const p of s.pages) {
      const card = document.createElement('button'); card.type = 'button'; card.className = 'page' + (p.work ? ' filled' : '');
      card.title = lineTitle(p.entry);
      const img = document.createElement('img'); img.alt = lineTitle(p.entry);
      img.src = p.work ? thumbURL(p.work) : p.entry.url;
      const cap = document.createElement('span'); cap.className = 'cap'; cap.textContent = lineTitle(p.entry);
      card.append(img, cap);
      card.addEventListener('click', () => onOpen(p));
      grid.appendChild(card);
    }
    list.replaceChildren();
    for (const g of SUGGESTIONS) {
      const li = document.createElement('li'); li.className = s.met[g.id] ? 'met' : '';
      li.innerHTML = `<i>${s.met[g.id] ? '✓' : ''}</i><span>${t('try.' + g.id)}</span>`;
      list.appendChild(li);
    }
    return s;
  }
  return { state, check, render, granted: () => [...granted], SUGGESTIONS, MILESTONES };
}
