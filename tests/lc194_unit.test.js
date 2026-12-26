/* LC194 (9.138.0): hints in three steps (where to look, the piece, the square), words instead of numbers, the signs. With the real chess.js, on hand-made positions and on
   600 of Kyenzo's own positions, where every sentence is checked against the board. Run: node tests/lc194_unit.test.js [folder with puzzles-*.json] */
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..'), { Chess } = require('chess.js'); let ok = 0, bad = 0;
const t = (n, a, x) => { if (a) ok++; else { bad++; console.log('FAIL', n, x === undefined ? '' : JSON.stringify(x)); } };
const store = {}; global.localStorage = { getItem: k => k in store ? store[k] : null, setItem: (k, v) => { store[k] = String(v); } }; global.App = { profile: { elo: 1200 } };
const L = new Function('return (function(){' + fs.readFileSync(path.join(ROOT, 'lc194.js'), 'utf8').replace(/\/\*@@(module|end) \w+\*\//g, '') + ';return LC194})()')(), T = L._t, h = (f, u, n) => L.hint(f, u, n, Chess);
/* one position per kind */
t('mate', /almost no squares left/.test(h('6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1', 'd1d8', 1).t) && h('6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1', 'd1d8', 3).t === 'It goes to d8, and it is mate.');
t('a check', h('r3k3/8/8/8/8/8/8/R3K1N1 w - - 0 1', 'a1a8', 1).k === 'P' && /Start with the checks/.test(h('4k3/8/8/8/8/8/8/R3K3 w - - 0 1', 'a1a8', 1).t));
t('a capture', /what you can take/.test(h('4k3/8/8/3p4/8/2N5/8/4K3 w - - 0 1', 'c3d5', 1).t));
t('a piece in danger', (x => x.k === 'M' && /in danger/.test(x.t))(h('4k3/8/8/8/2p5/3B4/8/4K3 w - - 0 1', 'd3e4', 1)), h('4k3/8/8/8/2p5/3B4/8/4K3 w - - 0 1', 'd3e4', 1));
t('in check: that comes first', /You are in check/.test(h('4k3/8/8/8/8/8/4r3/4K3 w - - 0 1', 'e1d1', 1) ? h('4k3/8/8/8/4r3/8/8/4K3 w - - 0 1', 'e1d2', 1).t : ''));
t('castling', (a => /your own king first/.test(a.t))(h('4k3/pppppppp/8/8/8/8/PPPPPPPP/4K2R w K - 0 1', 'e1g1', 1)) && h('4k3/pppppppp/8/8/8/8/PPPPPPPP/4K2R w K - 0 1', 'e1g1', 3).t === 'Castle.');
t('nothing by force', h('4k3/pppppppp/8/8/8/8/PPPPPPPP/RN2K3 w - - 0 1', 'b1c3', 1).k === 'S');
t('the piece, then the square', h('4k3/8/8/3p4/8/2N5/8/4K3 w - - 0 1', 'c3d5', 2).t === 'It is a move with your knight on c3.' && h('4k3/8/8/3p4/8/2N5/8/4K3 w - - 0 1', 'c3d5', 2).sq === 'c3' && h('4k3/8/8/3p4/8/2N5/8/4K3 w - - 0 1', 'c3d5', 3).sq === 'd5');
t('no move, no hint', h('4k3/8/8/8/8/8/8/4K3 w - - 0 1', '', 1) === null && h('4k3/8/8/8/8/8/8/4K3 w - - 0 1', 'a1a8', 1) === null);
/* the words */
t('words for a number', [900000, 400, 200, 80, 0, -80, -200, -400, -9500].map(T.wordOf).join('|') === 'a forced mate for you|winning|clearly better|a little better|equal|a little worse|clearly worse|losing|getting mated');
t('from one to the other', L.swing(20, -290 - 20) === 'You went from equal to losing.' && L.swing(400, 390) === 'It made a winning position harder.' && L.swing(NaN, 1) === '');
t('numbers from 1000 on, words below, and one tap turns it', (() => { const a = L.simple(); App.profile.elo = 700; const b = L.simple(); App.profile.elo = 0; const c = L.simple(); store.lc194 = '{"num":0}'; const d = L.simple(); store.lc194 = '{"num":1}'; App.profile.elo = 700; const e = L.simple(); delete store.lc194; return !a && b && !c && d && !e; })());
t('both versions are in the page, one is hidden', (x => /data-lc194-w>W</.test(x) && /data-lc194-n hidden>N</.test(x))(L.both('W', 'N')));
t('the signs: six and three colours, folded', (x => (x.match(/<dt>/g) || []).length === 9 && /data-lc194-words/.test(x) && /^<details/.test(x) && !/<details[^>]* open/.test(x))(L.legend()));
/* the words: every board is a legal position that shows what the sentence says */
{ const W = Object.fromEntries(T.WORDS.map(x => [x[0], x])), at = (w, sq) => new Chess(W[w][2]).get(sq);
  const hits = (fen, from, to) => { const p = fen.split(' '), c = new Chess(fen).get(from).color; p[1] = c; p[3] = '-'; const g = new Chess(p.join(' ')); return g.moves({ square: from, verbose: true }).some(m => m.to === to); };
  t('twelve words, every position is legal', T.WORDS.length === 12 && T.WORDS.every(x => new Chess(x[2]).fen() === x[2]));
  t('every arrow starts on a piece, every ring on the board', T.WORDS.every(x => x[3].every(a => a.s ? /^[a-h][1-8]$/.test(a.s) : !!new Chess(x[2]).get(a.f))));
  t('fork: check, and the rook can be taken', new Chess(W.Fork[2]).in_check() && hits(W.Fork[2], 'c7', 'a8'));
  t('pin: the knight has no move', new Chess(W.Pin[2]).moves({ square: 'c6' }).length === 0);
  t('skewer: every king move lets the queen go', (g => g.in_check() && g.moves({ verbose: true }).every(m => { const h = new Chess(g.fen()); h.move(m); return m.piece !== 'k' || h.moves({ verbose: true }).some(x => x.to === 'e8' && x.captured === 'q'); }))(new Chess(W.Skewer[2])));
  t('discovered attack: the knight moves and it is check', (g => { g.move({ from: 'e5', to: 'c6' }); return g.in_check(); })(new Chess(W['Discovered attack'][2])));
  t('loose piece: taken for free', (g => { const m = g.move({ from: 'd1', to: 'g4' }); return m && m.captured === 'b' && !g.moves({ verbose: true }).some(x => x.to === 'g4'); })(new Chess(W['Loose piece'][2])));
  t('tempo: the knight hits the queen', at('Tempo', 'd5').type === 'q' && hits(W.Tempo[2], 'c3', 'd5'));
  t('outpost: no black pawn on c or e', !/[ce]/.test(['c', 'e'].filter(f => [2, 3, 4, 5, 6, 7].some(r => (p => p && p.type === 'p' && p.color === 'b')(at('Outpost', f + r)))).join('')));
  t('open file: no pawn on d', ![2, 3, 4, 5, 6, 7].some(r => (p => p && p.type === 'p')(at('Open file', 'd' + r))));
  t('passed pawn: nothing black on c, d, e in front', !['c', 'd', 'e'].some(f => [6, 7].some(r => at('Passed pawn', f + r))));
  t('back rank: mate', (g => { g.move({ from: 'd1', to: 'd8' }); return g.in_checkmate(); })(new Chess(W['Back rank'][2])));
  t('fianchetto: bishop g7 next to a castled king', at('Fianchetto', 'g7').type === 'b' && at('Fianchetto', 'g8').type === 'k');
  t('opposition: one square between the kings', at('Opposition', 'e4').type === 'k' && at('Opposition', 'e6').type === 'k' && !at('Opposition', 'e5'));
}
/* his own positions: every sentence is true on the board */
const dir = process.argv[2] || path.join(ROOT, 'tests', 'fixtures', 'master_data'), files = fs.readdirSync(dir).filter(f => /^puzzles-.*\.json$/.test(f)); let n = 0, wrong = []; const kinds = {};
for (const f of files) for (const p of JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'))) {
  if (n >= 600) break; const u = (p.solution || [p.best])[0]; if (!u) continue; n++;
  const g = new Chess(p.fen), inCheck = g.in_check(), m = g.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] || 'q' }), a = h(p.fen, u, 1), b = h(p.fen, u, 2), c = h(p.fen, u, 3); if (!m || !a) { wrong.push([p.fen, u, 'none']); continue; }
  const k = a.t.slice(0, 26); kinds[k] = (kinds[k] || 0) + 1;
  const truth = /^You are in check/.test(a.t) ? inCheck : /almost no squares/.test(a.t) ? g.in_checkmate() : /^Start with the checks/.test(a.t) ? g.in_check() : /what you can take/.test(a.t) ? !!m.captured : /new queen/.test(a.t) ? !!m.promotion
    : /in danger/.test(a.t) ? T.loose(Chess, p.fen, p.fen.split(' ')[1]).length > 0 : /own king first/.test(a.t) ? /[kq]/.test(m.flags) : /attacks something/.test(a.t) || /quiet move/.test(a.t) ? !m.captured && !g.in_check() : false;
  if (!truth || (b.sq !== m.from) || c.sq !== m.to || (m.piece !== 'k' || !/[kq]/.test(m.flags)) && b.t.indexOf(({ p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' })[m.piece] + ' on ' + m.from) < 0) wrong.push([p.fen, u, a.t]);
}
t(n + ' of his own positions: every hint is true', n > 3 && !wrong.length, wrong.slice(0, 3)); if (process.argv[2]) console.log(kinds);
console.log(ok + ' passed, ' + bad + ' failed'); process.exit(bad ? 1 : 0);
