/* LC206 (9.141.0): the student behind a video. Pure parts of lc206.js. node tests/lc206_unit.test.js */
const L = require('../lc206.js'), T = L._t; let pass = 0, fail = 0; const t = (n, c, x) => { if (c) { pass++; console.log('  ok  ' + n); } else { fail++; console.log('  FAIL ' + n + (x === undefined ? '' : ' ' + JSON.stringify(x).slice(0, 300))); } };
t('the time in words', T.span(9) === '9 days' && T.span(36) === '5 weeks' && T.span(95) === '3 months', [T.span(9), T.span(36), T.span(95)]);
t('what they won, only when it is a win of ten or more', L.gainText({ gain: 85, days: 36 }) === '+85 Elo in 5 weeks' && L.gainText({ gain: 4, days: 36 }) === '' && L.gainText({ gain: -40, days: 36 }) === '' && L.gainText(null) === '');
t('the line under a video', L.line({ rating: 1240, res: { gain: 85, days: 36 } }) === '1240 Elo · +85 Elo in 5 weeks' && L.line({ rating: 1240 }) === '1240 Elo' && L.line({}) === '');
const g = 'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d4 exd4'.split(' ');
t('their game on the board: yes', T.same(g, g) && T.same(g, g.slice(0, 6)) && T.same(g.slice(0, 6), g)); t('another game on the board: no, and too little to know is no', !T.same(g, ['d4', 'd5', 'c4', 'e6']) && !T.same(g, ['e4', 'e5']) && !T.same(g, []));
const k = L.keep({ mode: 'moment', moment: 7, label: 'A student · 1240', rating: 1240, res: { gain: 85, days: 36 }, sans: g, name: 'x' });
t('what stays with a take: whose game, never the moves or a name field', k.moment === 7 && k.game === null && !('sans' in k) && !('name' in k), k);
const P = { clips: [{ take: 'a' }, { take: 'b' }] }, take = id => ({ a: { id: 'a' }, b: { id: 'b', stu: k } })[id];
t('the student of a project: its own, else of its first take that has one', L.of(P, take) === k && L.of({ stu: { game: 1 }, clips: [] }, take).game === 1 && L.of({ clips: [{ take: 'a' }] }, take) === null && L.of(null, take) === null);
t('the tick stands there only with a student, and is off until he wants it', L.tick(null) === '' && /data-stu/.test(L.tick(k, false)) && !/ checked/.test(L.tick(k, false)) && / checked/.test(L.tick(k, true)) && !/<b>/.test(L.tick({ label: '<b>x' }, false)));
console.log('lc206_unit: ' + pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
