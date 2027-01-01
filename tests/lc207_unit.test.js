/* LC207 (9.141.0): your mistake as a puzzle for a friend. Pure parts of lc207.js. node tests/lc207_unit.test.js */
global.LC161 = require('../lc161.js'); const L = require('../lc207.js'), T = L._t; let pass = 0, fail = 0;
const t = (n, c, x) => { if (c) { pass++; console.log('  ok  ' + n); } else { fail++; console.log('  FAIL ' + n + (x === undefined ? '' : ' ' + JSON.stringify(x))); } };
t('one best move: one answer', JSON.stringify(T.goodOf([{ uci: 'f3g5', cp: 320 }, { uci: 'd2d4', cp: 40 }, { uci: 'a2a3', cp: 0 }], 'a2a3')) === '["f3g5"]');
t('a move that is as good counts too, and the move from the game never', JSON.stringify(T.goodOf([{ uci: 'f3g5', cp: 320 }, { uci: 'd2d4', cp: 300 }, { uci: 'c4f7', cp: 310 }], 'c4f7')) === '["f3g5","d2d4"]');
t('nothing from Stockfish: no puzzle', T.goodOf(null, 'e2e4').length === 0 && T.goodOf([], '').length === 0);
t('what it cost, in pawns, only when both are a real count', T.costOf(120, -190) === '3.1' && T.costOf(9999, -100) === '' && T.costOf(100, 80) === '', [T.costOf(120, -190), T.costOf(9999, -100), T.costOf(100, 80)]);
t('the link only under a real mistake, with everything the sheet needs', L.link({ fen: 'x', played: 'e2e4', best: '' }) === '' && /data-lc207=/.test(L.link({ fen: 'x "y', played: 'e2e4', best: 'd2d4' })) && !/x "y/.test(L.link({ fen: 'x "y', played: 'e2e4', best: 'd2d4' })));
t('the line of a sent puzzle', T.sentLine({ opens: 0 }) === 'Not opened yet' && T.sentLine({ opens: 2 }) === 'Opened, not solved yet' && T.sentLine({ tried: 1, found: 0 }) === '1 friend tried, nobody found it yet'
  && T.sentLine({ tried: 3, found: 2, first: 1, names: ['Bob', 'Zoë'] }) === '2 of 3 found it: Bob and Zoë · 1 at once' && T.sentLine({ tried: 5, found: 4, names: ['A', 'B', 'C', 'D'] }) === '4 of 5 found it: A, B and 2 more');
t('the message says what it is, and never the answer', /Do you see it\? https/.test(T.text('https://x')) && !/Nf3|Qx/.test(T.text('https://x')));
console.log('lc207_unit: ' + pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
