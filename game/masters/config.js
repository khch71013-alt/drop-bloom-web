// Runs before src/main.js on masters.html: the sheet is the painting's own frame (?p=<id>&fw=&fh=, the frame
// in design units, put there by masters.js), two cells a design unit. The list alone gets a small sheet.
(() => {
  const q = new URLSearchParams(location.search);
  const S = Number(q.get('scale') ?? 2);                       // tests: ?scale=1 for a quicker sheet
  const fw = Number(q.get('fw')), fh = Number(q.get('fh'));
  window.__simSize = q.get('p') && fw > 0 && fh > 0 ? { w: Math.round(fw * S), h: Math.round(fh * S) } : { w: 96, h: 128 };
  window.__mastersScale = S;
})();
