// Puzzle levels. Board 512 x 384 cells. `open` = wet channels, `goals` = the parts to colour (also open),
// `wells` = where drops may go, `gates` = where tape may go. Every level carries its own solution: the
// amounts a goal asks for (needs.json) are measured from it, so each level is solvable by construction
// (tests/puzzle.mjs plays them all). par = moves in that solution, or fewer when the solver found fewer.
const Y = 'Isoindolinone Yellow', R = 'Quinacridone Rose', B = 'Phthalo Blue (GS)', U = 'French Ultramarine', S = 'Pyrrole Scarlet', T = 'Phthalo Turquoise';
const D = (w, p) => ['drop', w, p], t = d => ['tilt', d], tape = g => ['tape', g], blow = (x, y, a) => ['blow', x, y, a], alc = (x, y) => ['alcohol', x, y], salt = (x, y) => ['salt', x, y], dry = ['dry'], mist = ['mist'];

export const CHAPTERS = ['tilt', 'mix', 'tape', 'straw', 'dryer', 'salt', 'alcohol', 'all'];
export const LEVELS = [
  // ---- tilt
  { id: 'stream', ch: 'tilt', wells: [[90, 192]], open: [{ l: [90, 192, 380, 192, 44] }], goals: [{ shapes: [{ c: [400, 192, 62] }], mix: [[B, 1]] }],
    paints: { [B]: 1 }, tools: {}, solution: [D(0, B), t('R')] },
  { id: 'corner', ch: 'tilt', wells: [[80, 90]], open: [{ l: [80, 90, 390, 90, 390, 260, 44] }], goals: [{ shapes: [{ c: [390, 280, 62] }], mix: [[R, 1]] }],
    paints: { [R]: 2 }, tools: {}, solution: [D(0, R), D(0, R), t('R'), t('D')] },
  { id: 'river', ch: 'tilt', wells: [[90, 80]], open: [{ l: [90, 80, 420, 80, 420, 195, 110, 195, 110, 300, 40] }], goals: [{ shapes: [{ e: [130, 312, 84, 46] }], mix: [[T, 1]] }],
    paints: { [T]: 3 }, tools: {}, solution: [D(0, T), D(0, T), D(0, T), t('R'), t('D'), t('L')] },
  { id: 'pockets', ch: 'tilt', wells: [[256, 110]], open: [{ l: [80, 110, 432, 110, 44] }, { l: [80, 110, 80, 250, 44] }, { l: [432, 110, 432, 250, 44] }],
    goals: [{ shapes: [{ e: [86, 280, 58, 60] }], mix: [[S, 1]] }, { shapes: [{ e: [426, 280, 58, 60] }], mix: [[U, 1]] }],
    paints: { [S]: 2, [U]: 2 }, tools: {}, solution: [D(0, S), D(0, S), t('L'), t('D'), D(0, U), D(0, U), t('R'), t('D')] },
  // ---- mix
  { id: 'leaf', ch: 'mix', wells: [[110, 80], [402, 80]], open: [{ l: [110, 80, 256, 200, 402, 80, 44] }, { l: [256, 200, 256, 280, 50] }],
    goals: [{ shapes: [{ e: [256, 290, 92, 66] }], mix: [[Y, 1], [B, 1]] }], paints: { [Y]: 2, [B]: 2 }, tools: {}, solution: [D(0, Y), D(1, B), t('D')] },
  { id: 'fruit', ch: 'mix', wells: [[256, 100]], open: [{ l: [86, 100, 426, 100, 44] }, { l: [86, 100, 86, 240, 44] }, { l: [426, 100, 426, 240, 44] }],
    goals: [{ shapes: [{ c: [90, 280, 64] }], mix: [[Y, 1], [R, 1]] }, { shapes: [{ c: [422, 280, 64] }], mix: [[Y, 1], [T, 1]] }],
    paints: { [Y]: 2, [R]: 1, [T]: 1 }, tools: {}, solution: [D(0, Y), D(0, R), t('L'), t('D'), D(0, Y), D(0, T), t('R'), t('D')] },
  { id: 'confluence', ch: 'mix', wells: [[80, 70], [432, 70]], open: [{ l: [80, 70, 80, 190, 432, 190, 432, 70, 42] }, { l: [256, 190, 256, 290, 46] }],
    goals: [{ shapes: [{ e: [256, 310, 100, 50] }], mix: [[R, 1], [U, 1]] }], paints: { [R]: 2, [U]: 2, [Y]: 1 }, tools: {}, solution: [D(0, R), D(1, U), t('D')] },
  // ---- tape
  { id: 'dam', ch: 'tape', wells: [[80, 110]], open: [{ l: [80, 110, 440, 110, 44] }, { l: [250, 110, 250, 240, 48] }, { l: [440, 110, 440, 240, 44] }],
    goals: [{ shapes: [{ c: [250, 280, 60] }], mix: [[S, 1]] }], gates: [{ r: [300, 84, 10, 54] }, { r: [180, 84, 10, 54] }],
    paints: { [S]: 2 }, tools: { tape: 1 }, solution: [tape(0), D(0, S), D(0, S), t('R'), t('D')] },
  { id: 'twodams', ch: 'tape', wells: [[60, 100], [140, 60], [256, 60]], open: [{ l: [60, 100, 450, 100, 44] }, { l: [140, 60, 140, 100, 40] }, { l: [256, 60, 256, 100, 40] }, { l: [140, 100, 140, 250, 46] }, { l: [300, 100, 300, 250, 46] }, { l: [450, 100, 450, 250, 44] }],
    goals: [{ shapes: [{ e: [140, 285, 54, 56] }], mix: [[Y, 1]] }, { shapes: [{ e: [300, 285, 54, 56] }], mix: [[S, 1]] }, { shapes: [{ e: [452, 285, 48, 56] }], mix: [[Y, 1], [S, 1]] }],
    gates: [{ r: [184, 74, 10, 54] }, { r: [346, 74, 10, 54] }, { r: [114, 140, 54, 10] }, { r: [274, 140, 54, 10] }],
    paints: { [Y]: 3, [S]: 3 }, tools: { tape: 2 }, solution: [tape(2), tape(3), D(1, Y), D(2, S), t('R'), t('D'), tape(2), tape(3), tape(0), tape(1), D(1, Y), D(1, Y), D(2, S), D(2, S), t('D')] },
  // ---- straw: the board only tips one way, breath does the rest
  { id: 'breath', ch: 'straw', wells: [[90, 270]], open: [{ l: [90, 270, 320, 270, 46] }, { l: [320, 270, 230, 150, 46] }], goals: [{ shapes: [{ c: [200, 108, 60] }], mix: [[R, 1]] }], tilt: 'R',
    paints: { [R]: 2 }, tools: { blow: 1 }, solution: [D(0, R), D(0, R), t('R'), blow(310, 260, -125)] },
  { id: 'fork', ch: 'straw', wells: [[80, 300]], open: [{ l: [80, 300, 360, 300, 360, 180, 180, 180, 46] }], tilt: '',
    goals: [{ shapes: [{ c: [130, 160, 60] }], mix: [[T, 1]] }],
    paints: { [T]: 2 }, tools: { blow: 5 }, solution: [D(0, T), D(0, T), blow(90, 300, 0), blow(190, 300, 0), blow(290, 300, 0), blow(360, 280, -90), blow(350, 185, 180)] },
  // ---- dryer + mist
  { id: 'layers', ch: 'dryer', wells: [[256, 192]], open: [{ l: [110, 192, 402, 192, 46] }], goals: [{ shapes: [{ c: [96, 192, 62] }], mix: [[S, 1]] }, { shapes: [{ c: [416, 192, 62] }], mix: [[T, 1]] }], tilt: 'LR',
    paints: { [S]: 2, [T]: 2 }, tools: { dry: 1, mist: 1 }, solution: [D(0, S), D(0, S), t('L'), dry, mist, D(0, T), D(0, T), t('R')] },
  { id: 'glaze', ch: 'dryer', wells: [[256, 192]], open: [{ l: [110, 192, 402, 192, 46] }], goals: [{ shapes: [{ c: [416, 192, 60] }], mix: [[Y, 1]] }, { shapes: [{ c: [96, 192, 60] }], mix: [[R, 1]] }, { shapes: [{ c: [256, 192, 60] }], mix: [[S, 1]] }], tilt: 'LR',
    paints: { [Y]: 2, [R]: 2, [S]: 2 }, tools: { dry: 1, mist: 1 }, solution: [D(0, Y), D(0, Y), t('R'), dry, mist, D(0, R), D(0, R), t('L'), D(0, S), D(0, S)] },
  // ---- salt: something spilled before you came
  { id: 'spill', ch: 'salt', wells: [[80, 192]], open: [{ l: [80, 192, 390, 192, 46] }], goals: [{ shapes: [{ c: [410, 192, 62] }], mix: [[Y, 1]] }], pre: [['drop', [240, 192], U]],
    paints: { [Y]: 2 }, tools: { salt: 1 }, solution: [salt(240, 192), D(0, Y), D(0, Y), t('R')] },
  { id: 'twospills', ch: 'salt', wells: [[256, 90]], open: [{ l: [100, 90, 412, 90, 44] }, { l: [100, 90, 100, 250, 44] }, { l: [412, 90, 412, 250, 44] }], pre: [['drop', [100, 180], R], ['drop', [412, 180], B]],
    goals: [{ shapes: [{ c: [104, 286, 60] }], mix: [[Y, 1]] }, { shapes: [{ c: [408, 286, 60] }], mix: [[B, 1], [Y, 6]] }],
    paints: { [Y]: 3 }, tools: { salt: 1 }, solution: [salt(100, 180), D(0, Y), D(0, Y), t('L'), t('D'), D(0, Y), t('R'), t('D')] },
  // ---- alcohol
  { id: 'flower', ch: 'alcohol', wells: [[256, 192]], open: [{ c: [256, 192, 44] }], tilt: '',
    goals: [{ shapes: [{ e: [256, 110, 34, 52] }], mix: [[R, 1]] }, { shapes: [{ e: [338, 192, 52, 34] }], mix: [[R, 1]] }, { shapes: [{ e: [256, 274, 34, 52] }], mix: [[R, 1]] }, { shapes: [{ e: [174, 192, 52, 34] }], mix: [[R, 1]] }],
    paints: { [R]: 2 }, tools: { alcohol: 1 }, solution: [D(0, R), D(0, R), alc(256, 192)] },
  // ---- all together
  { id: 'garden', ch: 'all', wells: [[256, 70], [160, 70], [352, 70]], open: [{ l: [70, 70, 442, 70, 42] }, { l: [70, 70, 70, 250, 42] }, { l: [256, 70, 256, 250, 46] }, { l: [442, 70, 442, 250, 42] }],
    goals: [{ shapes: [{ c: [80, 290, 58] }], mix: [[S, 1]] }, { shapes: [{ c: [256, 290, 58] }], mix: [[Y, 1]] }, { shapes: [{ c: [432, 290, 58] }], mix: [[U, 1]], dE: 13 }],
    gates: [{ r: [228, 104, 56, 10] }], paints: { [S]: 2, [Y]: 2, [U]: 2 }, tools: { tape: 1 },
    solution: [D(0, Y), D(0, Y), t('D'), tape(0), D(1, S), D(1, S), t('L'), t('D'), D(2, U), D(2, U), t('R'), t('D')] },
  { id: 'storm', ch: 'all', wells: [[80, 80]], open: [{ l: [80, 80, 430, 80, 430, 200, 200, 200, 44] }, { l: [200, 200, 200, 280, 46] }], pre: [['drop', [430, 150], B]],
    goals: [{ shapes: [{ e: [200, 305, 90, 50] }], mix: [[Y, 1], [R, 1]] }], paints: { [Y]: 2, [R]: 2 }, tools: { salt: 1, blow: 1 },
    solution: [salt(430, 150), D(0, Y), D(0, R), t('R'), t('D'), t('L')] },
];
