/* LC192 (9.138.0): how long did you think? The clock out of a Chess.com and a Lichess game, the time per move with an increment, the line under a mistake, what the last big
   mistakes say (too fast, no time left, not the problem), when it says nothing, and which games the coach reads under 2000. Run: node tests/lc192_unit.test.js */
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..'); let ok = 0, bad = 0;
const t = (n, a) => { if (a) ok++; else { bad++; console.log('FAIL', n); } };
global.App = { profile: {} };
const L = new Function('return (function(){' + fs.readFileSync(path.join(ROOT, 'lc192.js'), 'utf8').replace(/\/\*@@(module|end) \w+\*\//g, '') + ';return LC192})()')(), T = L._t;
const hms = s => Math.floor(s / 3600) + ':' + String(Math.floor(s % 3600 / 60)).padStart(2, '0') + ':' + (s % 60 < 10 ? '0' : '') + (Math.round(s % 60 * 10) / 10);
/* a game out of the seconds every half-move took */
function game(took, o) {
  o = Object.assign({ base: 600, inc: 0, w: 1100, b: 1200, li: false }, o); const left = [o.base, o.base]; let s = '';
  took.forEach((x, i) => { left[i % 2] = left[i % 2] - x + o.inc; const c = '[%clk ' + hms(left[i % 2]) + ']', m = i % 2 ? 'a6' : 'a3', n = Math.floor(i / 2) + 1; s += o.li ? (i % 2 ? '' : n + '. ') + m + ' { ' + c + ' } ' : n + (i % 2 ? '... ' : '. ') + m + ' {' + c + '} '; });
  return '[Event "Live Chess"]\n[Site "Chess.com"]\n[WhiteElo "' + o.w + '"]\n[BlackElo "' + o.b + '"]\n[TimeControl "' + (o.tc || o.base + (o.inc ? '+' + o.inc : '')) + '"]\n\n' + s + '0-1';
}
/* reading the clock */
let p = game([1, 2, 3.5, 4, 10, 60]), x = T.times(p);
t('one clock per half-move', T.clocks(p).length === 6 && T.clocks(p)[0] === 599 && T.clocks(p)[2] === 595.5);
t('the time a move took, and what stood on the clock before it', x.base === 600 && x.at[2].took === 3.5 && x.at[2].left === 599 && x.at[5].took === 60 && x.at[5].left === 594);
x = T.times(game([5, 5, 7, 3, 20, 4], { base: 180, inc: 2, li: true })); t('Lichess, with an increment', x.base === 180 && x.inc === 2 && x.at[4].took === 20 && x.at[2].took === 7 && x.at[3].left === 177);
t('a game over days, or one without a clock: nothing', T.times(game([1, 2, 3], { tc: '1/259200' })) === null && T.times('[TimeControl "600"]\n\n1. e4 e5') === null && T.times('') === null && T.times(null) === null);
t('a header with a clock in it is not a move', T.clocks('[Annotator "[%clk 0:01:00]"]\n\n1. e4 {[%clk 0:09:59]}').length === 1);
t('the half-move of a position', T.plyOf('8/8/8/8/8/8/8/8 w - - 0 1') === 0 && T.plyOf('8/8/8/8/8/8/8/8 b - - 0 12') === 23 && T.plyOf('') === -1);
/* the line under a mistake */
t('too fast, with time', T.lineOf({ took: 3, left: 372 }) === 'You played this in 3 seconds, with 6:12 on the clock.');
t('no time left comes first', T.lineOf({ took: 2, left: 14 }) === 'You had 14 seconds left on the clock here.');
t('a long think', T.lineOf({ took: 84, left: 300 }) === 'You thought 1:24 about this move.');
t('an ordinary move', T.lineOf({ took: 21, left: 245 }) === 'You took 21 seconds for this move. 4:05 stood on the clock.');
t('one second is one second', T.lineOf({ took: 1, left: 100 }) === 'You played this in 1 second, with 1:40 on the clock.' && /less than a second/.test(T.lineOf({ took: .4, left: 100 })));
t('at a position of the game', L.at(p, '8/8/8/8/8/8/8/8 w - - 0 2') === 'You played this in 4 seconds, with 9:59 on the clock.'.replace('4 seconds', '4 seconds') && L.at(p, '8/8/8/8/8/8/8/8 w - - 0 40') === '');
t('not in a bullet game', L.at(game([1, 1, 1, 1], { base: 60 }), '8/8/8/8/8/8/8/8 w - - 0 2') === '');
/* over the last games: every game is 30 moves, the mistakes on their own moves */
const mk = (n, o) => Array.from({ length: n }, (_, k) => { const took = Array.from({ length: 60 }, (_, i) => i % 2 ? 6 : (o.each || 6)); (o.at || [20, 30]).forEach(i => { took[i] = o.took; }); return { id: 'g' + k, t: 1e6 + k, color: 'w', tc: 'rapid', pgn: game(took, o), ana: { v: 1, worst: (o.at || [20, 30]).map(i => ({ i, cls: 'blunder', k: 'M' })) } }; });
let R = L.read(mk(6, { took: 2 })); t('ten mistakes, all in two seconds: too fast', R.kind === 'fast' && R.n === 10 && R.fast === 10 && R.low === 0 && R.dots.join('') === 'ffffffffff');
let w = T.words(R); t('the sentence is what was counted', w.h === '10 of your last 10 big mistakes took you less than 5 seconds.' && /you had time: \d:\d\d on the clock/.test(w.p) && /count to five/.test(w.r));
R = L.read(mk(6, { took: 3, each: 20, at: [58, 56] })); t('at the end, with an empty clock', R.kind === 'low' && R.low === 10 && R.fast === 0);
w = T.words(R); t('and where the time went', /10 of your last 10 big mistakes came when your clock was almost empty/.test(w.h) && /You used 50 % of your time on the first 15 moves/.test(w.p) && /move 15/.test(w.r));
R = L.read(mk(6, { took: 24 })); t('time is not the problem: said too', R.kind === 'ok' && /not your problem/.test(T.words(R).h) && /24 seconds/.test(T.words(R).p) && !/lc192-d/.test(T.html(R)));
t('five mistakes are not enough', L.read(mk(2, { took: 2 })) === null && L.read([]) === null && L.read(null) === null);
t('games of three minutes do not count', L.read(mk(6, { took: 2, base: 180 })) === null); t('an increment makes a game slow enough', L.read(mk(6, { took: 2, base: 180, inc: 5 })) !== null);
const half = mk(3, { took: 2 }).concat(mk(3, { took: 25 }).map(g => Object.assign(g, { t: 2e6 + g.t }))); R = L.read(half); t('the newest games first: four of ten is enough to say it', R.fast === 4 && R.kind === 'fast' && T.words(R).h.indexOf('4 of your last 10') === 0);
t('an old summary without a place is left out', L.read(mk(6, { took: 2 }).map(g => (g.ana.worst.forEach(y => delete y.i), g))) === null);
t('the block: ten dots, one way on', (h => (h.match(/<i /g) || []).length === 10 && (h.match(/is-on/g) || []).length === 10 && /href="#steps"/.test(h))(T.html(L.read(mk(6, { took: 2 })))));
/* which games the coach reads */
const G = (n, tc, elo, at) => Array.from({ length: n }, (_, k) => ({ id: tc + k + (at || ''), t: (at || 1000) + k, tc, color: 'w', pgn: game([1, 1], { w: elo }), ana: null }));
let all = G(12, 'rapid', 1100).concat(G(40, 'blitz', 1050, 5000), G(9, 'bullet', 1000, 9000));
t('under 2000 with ten slow games: no blitz, no bullet', L.level(all) === 2 && L.keep(all).length === 12 && L.keep(all).every(g => g.tc === 'rapid') && L.skipFast(all[20], all) && !L.skipFast(all[0], all));
all = G(4, 'rapid', 1100).concat(G(40, 'blitz', 1050, 5000), G(9, 'bullet', 1000, 9000)); t('who plays blitz gets his blitz read, not his bullet', L.level(all) === 1 && L.keep(all).length === 44 && !L.skipFast(all[10], all));
all = G(3, 'blitz', 900).concat(G(30, 'bullet', 900, 9000)); t('who only plays bullet still gets a schedule', L.level(all) === 0 && L.keep(all).length === 33);
all = G(12, 'classical', 2100).concat(G(40, 'blitz', 2080, 5000)); t('from 2000 on everything is read', L.level(all) === 0 && L.keep(all, 10).length === 10);
t('at most what was asked', L.keep(G(30, 'rapid', 1100), 10).length === 10); t('daily games and pasted games are slow games', L.quick('daily') === 0 && L.quick('') === 0 && L.quick('ultraBullet') === 2 && L.quick('blitz') === 1);
t('what was left out is said', L.leftOut([{ ana: { skip: 'fast' } }, { ana: { skip: 'side' } }, { ana: { v: 1 } }, null]) === 1 && /^34 blitz and bullet games left out/.test(L.outText(34)) && /^1 blitz and bullet game left out/.test(L.outText(1)) && L.outText(0) === '');
console.log(ok + ' passed, ' + bad + ' failed'); process.exit(bad ? 1 : 0);
