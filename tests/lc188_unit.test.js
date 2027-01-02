/* LC188 / LC189 (9.135.0): the pure parts of today's session. The week (ISO, over New Year), full weeks in a row, the three parts of today, the next training day,
   when the three questions are asked, the one thing of this week; the boards that are earned. Run: node tests/lc188_unit.test.js */
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..'); let ok = 0, bad = 0;
const t = (n, a) => { if (a) ok++; else { bad++; console.log('FAIL', n); } };
const store = {}; global.localStorage = { getItem: k => k in store ? store[k] : null, setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } };
const load = f => new Function('return (function(){' + fs.readFileSync(path.join(ROOT, f + '.js'), 'utf8').replace(/\/\*@@(module|end) \w+\*\//g, '') + ';return ' + f.toUpperCase() + '})()')();
const L = load('lc188'), T = L._t, at = s => new Date(s + 'T12:00:00').getTime();
/* weeks */
t('an ordinary week', T.weekKey(at('2026-12-23')) === '2026-W52');
t('New Year belongs to the week it stands in', T.weekKey(at('2026-12-31')) === '2026-W53' && T.weekKey(at('2027-01-03')) === '2026-W53' && T.weekKey(at('2027-01-04')) === '2027-W01');
const S = { w: { '2026-W50': ['a', 'b', 'c'], '2026-W51': ['a', 'b', 'c', 'd'], '2026-W52': ['2026-12-21', '2026-12-23'] } };
let x = T.week(S, at('2026-12-24')); t('two of three, two full weeks before it', x.n === 2 && x.left === 1 && x.run === 2 && !x.today);
t('the running week counts as soon as it is full', T.week({ w: Object.assign({}, S.w, { '2026-W52': ['1', '2', '3'] }) }, at('2026-12-24')).run === 3);
t('a week without a session breaks the row', T.week({ w: { '2026-W49': ['a', 'b', 'c'], '2026-W51': ['a', 'b', 'c'] } }, at('2026-12-24')).run === 1);
t('nothing stored', T.week({}, at('2026-12-24')).n === 0 && T.week(null, at('2026-12-24')).run === 0);
/* the next day */
t('two left on Monday: Thursday at the latest', [1, 2, 3].includes(T.nextDay({ w: { '2026-W52': ['2026-12-21'] } }, at('2026-12-21'))));
t('one left on Saturday: tomorrow', T.nextDay({ w: { '2026-W52': ['1', '2'] } }, at('2026-12-26')) === 1 && T.dayName(at('2026-12-26'), 1) === 'tomorrow');
t('a full week: Monday', T.dayName(at('2026-12-24'), T.nextDay({ w: { '2026-W52': ['1', '2', '3'] } }, at('2026-12-24'))) === 'Monday');
t('on Sunday with something left: tomorrow', T.nextDay({ w: {} }, at('2026-12-27')) === 1);
/* the three parts */
const lesson = { kind: 'mg', id: 'mgt-ch_1', title: 'Weak squares', lvl: 2, href: '#middlegame' };
let P = T.plan({ due: 9, n: 0, opening: 'Caro-Kann', lesson, game: { opp: 'tom', res: 'loss' }, games: true });
t('own mistakes, the next line, the last game', P.length === 3 && P.map(p => p.k).join() === 'think,theory,trim' && /Fix 5 of your own mistakes/.test(P[0].t) && P[0].h === '#my-mistakes' && P[1].run === 'line' && P[1].s === 'Caro-Kann.' && /against tom/.test(P[2].t) && /lost/.test(P[2].s));
P = T.plan({ due: 1, n: 1, opening: '', lesson, game: null, games: true });
t('one mistake, the lesson for their leak, play first', /one of your own mistakes/.test(P[0].t) && P[1].ch === lesson && P[1].h === '#middlegame' && P[2].run === 'play');
P = T.plan({ due: 0, n: 2, opening: '', lesson: null, game: null, games: false });
t('nothing known yet: positions of his games, an endgame, a first review', P[0].h === '#think' && P[0].need === 3 && P[1].h === '#endgame' && P[2].h === '#trim');
P = T.plan({ due: 0, n: 0, opening: '', lesson: null, game: null, games: true, step: 'P' });
t('no own mistakes: the step of MSPC that costs them most, on its own page', P[0].h === '#steps' && P[0].step === 'P' && /check, capture and attack/.test(P[0].t) && P[0].need === 0);
t('every part says where it leads and what counts', [0, 1, 2, 3, 4].every(n => T.plan({ due: n, n, lesson: n % 2 ? lesson : null, game: null, games: n > 2, opening: 'Semi-Slav' }).every(p => p.t && (p.h || p.run) && typeof p.need === 'number')));
/* 9.144.0: five minutes a day for free is ONE of the parts, the next one every session */
const P5 = T.plan({ due: 9, n: 0, opening: 'Caro-Kann', lesson, game: null, games: true });
t('five minutes: one part a day, the next one the day after, and round again', [0, 1, 2, 3].map(n => T.plan5(P5, n).map(p => p.k).join()).join(' ') === 'think theory trim think' && T.plan5([], 3).length === 0);
/* the questions */
const Z = { w: { '2026-W52': ['2026-12-22'] } };
t('Sunday asks about this week', T.askWeek(Z, at('2026-12-27')) === '2026-W52');
t('Monday to Wednesday still ask, Thursday not', T.askWeek(Z, at('2026-12-28')) === '2026-W52' && T.askWeek(Z, at('2026-12-30')) === '2026-W52' && T.askWeek(Z, at('2026-12-31')) === '');
t('not in the middle of the week', T.askWeek(Z, at('2026-12-25')) === '');
t('not without a session, not twice, not after "Not this week"', T.askWeek({ w: {} }, at('2026-12-27')) === '' && T.askWeek(Object.assign({ q: { '2026-W52': { goal: 'x' } } }, Z), at('2026-12-27')) === '' && T.askWeek(Object.assign({ qx: '2026-W52' }, Z), at('2026-12-27')) === '');
t('a goal of last week is asked about, also after a week without training', T.askWeek({ w: {}, q: { '2026-W51': { goal: 'I look first' } } }, at('2026-12-27')) === '2026-W52');
t('the one thing stands on the card the week after', T.goalNow({ q: { '2026-W52': { goal: 'I look first' } } }, at('2026-12-29')) === 'I look first' && T.goalNow({ q: { '2026-W52': { goal: 'I look first' } } }, at('2027-01-06')) === '');
t('every answer has its own advice, in the first person', T.COST.length === 7 && T.COST.every(c => /^I /.test(c[2]) && c[2].length <= 90));
/* for Kyenzo */
const H = L.personHTML({ ok: true, weeks: [{ week: '2026-W52', went: 'down', cost: 'T', goal: 'I use my <time>', kept: 'some', n: 2 }], days: 5, last: '2026-12-24', lessons: [{ kind: 'time', done: true }], plan: null });
t('what holds a person back, cleaned', /The clock/.test(H) && /worse/.test(H) && /I use my &lt;time&gt;/.test(H) && /5 days/.test(H) && /A whole training in 5 minutes/.test(H) && !/<time>/.test(H));
t('nothing known = nothing shown', L.personHTML({ ok: true, weeks: [], lessons: [], days: 0, plan: null }) === '' && L.personHTML(null) === '');
/* boards */
const B = load('lc189')._t; store.lc188 = JSON.stringify({ w: { '2026-W49': ['a', 'b', 'c'], '2026-W50': ['a', 'b', 'c'], '2026-W51': ['a', 'b', 'c'], '2026-W52': ['a'] } });
t('ten sessions = Sand, three full weeks in a row = Pine, the others wait', B.sessions() === 10 && B.weeks() === 3 && B.LOOKS.filter(b => B.has(b)).map(b => b[1]).join() === 'Slate,Sand,Pine');
store.lc188 = JSON.stringify({ w: { '2026-W52': ['a', 'b', 'c'], '2026-W53': ['a', 'b', 'c'], '2027-W01': ['a', 'b', 'c'] } }); t('a row goes on over New Year', B.weeks() === 3);
store.lc155 = JSON.stringify({ race: 1 }); t('the snow board for who joined the giveaway', B.has(B.LOOKS[4]));
/* the words: no dash, nothing promised, no exclamation marks in the app part */
const src = fs.readFileSync(path.join(ROOT, 'lc188.js'), 'utf8').split('const CSS=')[0]; const words = (src.match(/"[^"\n]*"|'[^'\n]*'/g) || []).join('\n');
t('no em dash or en dash and never "lifetime" as a promise', !/[–—]/.test(words) && !/lifetime access|guarantee/i.test(words));
console.log(ok + ' passed, ' + bad + ' failed'); process.exit(bad ? 1 : 0);
