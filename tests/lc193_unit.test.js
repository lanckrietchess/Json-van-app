/* LC193 (9.138.0): the opening report. The name of an opening out of Chess.com's address and Lichess' header, the moves out of a game with clocks and variations, what is
   counted (results, few games, blitz that was left out), the worst and the best only when they really differ, where they and the course part, no HTML from a name.
   With the real courses and the real LC126 finder. Run: node tests/lc193_unit.test.js */
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..'); let ok = 0, bad = 0;
const t = (n, a) => { if (a) ok++; else { bad++; console.log('FAIL', n); } };
const load = f => new Function('return (function(){' + fs.readFileSync(path.join(ROOT, f + '.js'), 'utf8').replace(/\/\*@@(module|end) \w+\*\//g, '') + ';return ' + f.toUpperCase() + '})()')();
global.location = { hash: '' }; const L = load('lc193'), T = L._t;
const cc = s => '[ECOUrl "https://www.chess.com/openings/' + s + '"]\n\n1. e4 *', li = s => '[Opening "' + s + '"]\n\n1. e4 *';
const N = [['Caro-Kann-Defense-Advance-Variation-3...Bf5-4.Nf3', 'Caro-Kann Defense'], ['Kings-Pawn-Opening-Wayward-Queen-Attack', 'King’s Pawn Opening'], ['Queens-Gambit-Declined-Exchange-Variation', 'Queen’s Gambit'], ['Ruy-Lopez-Opening-Morphy-Defense', 'Ruy Lopez'], ['Sicilian-Defense-Open-2...d6', 'Sicilian Defense'],
  ['Vienna-Game-Max-Lange-Meitner-Mieses-Gambit', 'Vienna Game'], ['Petrovs-Defense', 'Petrov’s Defense'], ['Nimzowitsch-Larsen-Attack', 'Nimzowitsch-Larsen Attack'], ['Birds-Opening', 'Bird’s Opening'], ['London-System-2...Nf6', 'London System'], ['Slav-Defense-Quiet-Variation', 'Slav Defense'], ['Undefined', '']];
N.forEach(([a, b]) => { const g = T.family(cc(a)); t('name: ' + a + ' -> ' + g, g === b); });
t('Lichess names', T.family(li('Caro-Kann Defense: Advance Variation, Short Variation')) === 'Caro-Kann Defense' && T.family(li('Scandinavian Defense')) === 'Scandinavian Defense' && T.family(li("Van't Kruijs Opening")) === 'Van ’t Kruijs Opening');
t('no name in the game: no guess', T.family('1. e4 e5') === '' && T.family(null) === '');
t('the moves, without clocks, variations and marks', T.sans('[White "a b"]\n[Black "1. x"]\n\n1. e4 {[%clk 0:09:59]} 1... c6 {[%clk 0:09:58]} 2. d4 (2. Nc3 d5) 2... d5 $1 3. e5 Bf5 0-1').join(' ') === 'e4 c6 d4 d5 e5 Bf5');
let id = 0; const g = (color, eco, res, moves, early) => ({ id: 'g' + (++id), t: id, color, res, pgn: '[ECOUrl "https://www.chess.com/openings/' + eco + '"]\n\n' + (moves || '1. e4 e5 2. Nf3 Nc6'), ana: { v: 1, worst: early ? [{ ph: 'opening' }] : [] } });
const many = (n, f) => Array.from({ length: n }, (_, i) => f(i));
let G = [].concat(many(12, i => g('w', 'Vienna-Game', i < 9 ? 'win' : 'loss')), many(10, i => g('b', 'French-Defense', i < 3 ? 'win' : 'loss', null, i > 6)), many(3, () => g('b', 'Alekhines-Defense', 'loss')));
let R = T.report(G); t('scores: a draw is half a point, most played first', R.w[0].name === 'Vienna Game' && R.w[0].pct === 75 && R.b[0].name === 'French Defense' && R.b[0].pct === 30 && R.b[0].early === 3 && T.report([g('w', 'A-Game', 'draw')]).w[0].pct === 50);
t('the worst and the best, only from five games on', R.worst.name === 'French Defense' && R.best.name === 'Vienna Game');
t('the first sentence is what was counted', T.head(R) === 'The French Defense, with Black, costs you the most: 30 % from 10 games. Your best is the Vienna Game, with White: 75 %.');
t('no real difference: said', (r => r.worst === null && /No opening costs you clearly more/.test(T.head(r)))(T.report([].concat(many(10, i => g('w', 'Vienna-Game', i < 5 ? 'win' : 'loss')), many(9, i => g('b', 'French-Defense', i < 4 ? 'win' : 'loss'))))));
t('few games: said', /a few more games/.test(T.head(T.report(G.slice(0, 3)))) && /import-games/.test(T.pageHTML(T.report([]))) && /a few games/.test(T.pageHTML(R)));
t('blitz that was left out does not count, a game without a side neither', T.report([Object.assign(g('w', 'Vienna-Game', 'win'), { ana: { skip: 'fast' } }), Object.assign(g('w', 'Vienna-Game', 'win'), { color: '' }), null]).n === 0);
/* the real finder on the real courses */
const C = JSON.parse(fs.readFileSync(path.join(ROOT, 'content.json'), 'utf8')), csan = s => String(s).replace(/[+#!?]/g, '');
const trees = C.trees.map(x => { const idx = {}, w = (n, p) => (n.c || []).map(k => { const q = p ? p + ' ' + csan(k.m) : csan(k.m), z = { san: k.m, path: q }; z.kids = w(k, q); idx[q] = z; return z; }); w({ c: x.tree }, ''); return { id: x.id, title: x.title, group: x.group, side: x.side, idx }; });
const src = fs.readFileSync(path.join(ROOT, 'lc126.js'), 'utf8'), a = src.indexOf('function openingExit('), b = src.indexOf('/* the line of that chapter', a), exitF = new Function('csan', src.slice(a, b) + ';return openingExit')(csan);
const caro = '1. e4 {[%clk 0:09:59]} 1... c6 {[%clk 0:09:59]} 2. d4 {[%clk 0:09:55]} 2... d5 {[%clk 0:09:57]} 3. e5 {[%clk 0:09:50]} 3... e6 {[%clk 0:09:50]} 4. Nf3 Nd7';
R = T.report([].concat(many(6, i => g('b', 'Caro-Kann-Defense-Advance-Variation', i ? 'loss' : 'win', caro))), (s, c) => exitF(s, c, trees));
t('where they and the course part: move 3, what they played, what the course plays', R.exits.length === 1 && R.exits[0].n === 6 && R.exits[0].ex.played === 'e6' && R.exits[0].ex.no === 3 && R.exits[0].ex.course.length > 0 && R.exits[0].ex.course.indexOf('e6') < 0);
let h = T.pageHTML(R, () => ({ id: 'x' }), ''); t('the page says it and can teach it', /<b>3\.\.\. e6<\/b> in 6 games/.test(h) && /data-lc193-line="x"/.test(h) && /learn the first move of that last list/.test(h));
t('a name never becomes HTML', !/<img/.test(T.pageHTML(T.report(many(6, () => ({ pgn: '[Opening "<img src=x> Game"]\n\n1. e4', color: 'w', res: 'win', t: 1 }))))));
console.log(ok + ' passed, ' + bad + ' failed'); process.exit(bad ? 1 : 0);
