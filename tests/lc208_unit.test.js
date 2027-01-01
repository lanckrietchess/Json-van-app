/* LC208 (9.142.0): the skill check (facts from captions) and the source file of the shared library. Pure parts of lc208.js. node tests/lc208_unit.test.js */
global.window = global; const fs = require('fs'), path = require('path'), vm = require('vm');
const src = fs.readFileSync(path.join(__dirname, '..', 'lc208.js'), 'utf8'); global.LC208 = vm.runInThisContext(src + ';LC208'); const T = LC208._t; let pass = 0, fail = 0;
const t = (n, c, x) => { if (c) { pass++; console.log('  ok  ' + n); } else { fail++; console.log('  FAIL ' + n + (x === undefined ? '' : ' ' + JSON.stringify(x))); } };
/* say(text, from, words a second): one caption line */
const say = (s, a, r) => ({ s: a, e: a + s.split(' ').length / (r || 3), t: s });
const good = [say('You can sacrifice a piece without calculating.', .3, 3), say('Count the pieces that are still sleeping on his side of the board.', 3.2, 3), say('Here all of them are at home and mine are all in the game so I give the rook.', 7.6, 3), say('Follow if you would rather understand one move than memorise ten.', 14, 3)];
let m = T.measure(good, null, 18);
t('a good opening: the first sentence, its words and when it is finished', m.ok && m.first === 'You can sacrifice a piece without calculating.' && m.fw === 7 && m.fs === 2.6, m);
t('words a minute over the whole video, one ask, no announcement, and it says you', m.wpm === Math.round(m.n / 18 * 60) && JSON.stringify(m.asks) === '["follow"]' && !m.announce && m.you, m);
t('five out of five', T.score(m) === 5 && T.judge(m).every(r => r.g === 1 && !r.tip), T.judge(m));
const bad = [say('hi guys my name is Tom and today i will show you how i help my students to get better at chess', 2, 2), say('so this is one of my students', 14, 2)];
m = T.measure(bad, null, 281);
t('live captions without full stops: the sentence ends at the pause', m.fw === 22 && m.lead === 2, m);
t('it announces the advice, far too long, slow, no ask: nought out of five, and every row says what to do', m.announce && T.score(m) === 0 && T.judge(m).every(r => r.g === 0 && r.tip), T.judge(m).map(r => [r.id, r.g, r.tip]));
t('every row sends you to a skill that exists', (() => { const d = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data/studio-library.json'))), ids = d.skills.map(s => s.id); return T.judge(m).every(r => ids.indexOf(r.skill) >= 0); })());
m = T.measure([say('This rule costs you games.', 0, 3), say('Follow me and comment app and download it with the link in my bio.', 4, 3)], null, 9);
t('three asks are not one ask', m.asks.length === 3 && T.judge(m).filter(r => r.id === 'ask')[0].g === .5, m.asks);
/* cuts: [2, 6] and [8, 10] of a take are kept */
const c = T.onClock(T.words([say('one two three four', 2, 1), say('cut', 6.5, 1), say('five six', 8, 1)]), [{ in: 2, out: 6 }, { in: 8, out: 10 }]);
t('what was cut does not count, and the clock is the one of the video', c.map(x => x.t).join(' ') === 'one two three four five six' && c[0].s === 0 && c[4].s === 4 && c[5].e === 6, c);
t('the words of a line with times keep their own times', JSON.stringify(T.words([{ s: 0, e: 2, t: 'a b', w: [{ s: .1, e: .4 }, { s: 1.5, e: 1.9 }] }]).map(x => x.s)) === '[0.1,1.5]');
t('no captions: it says so, no score', !T.measure([], null, 30).ok && /needs captions/.test(T.checkHTML(T.measure([], null, 30))) && T.judge(T.measure([], null, 30)).length === 0);
const H = (fw, wpm) => ({ id: 'x' + fw, m: { ok: true, fw: fw, fs: fw / 3, len: 60, wpm: wpm } });
t('the trend only from six videos, the middle one of three', T.trend([H(18, 100), H(17, 101)]) === null && JSON.stringify(T.trend([H(18, 100), H(30, 90), H(17, 101), H(12, 120), H(11, 150), H(9, 160)]).fw) === '[18,11]', T.trend([H(18, 100), H(30, 90), H(17, 101), H(12, 120), H(11, 150), H(9, 160)]));
t('the week: one to four, never five', T.weekOf(0) === 1 && T.weekOf(Date.now() - 8 * 864e5) === 2 && T.weekOf(Date.now() - 99 * 864e5) === 4);
t('a last sentence is never offered as an opening', LC208.opener({ kind: 'Take a side' }) && LC208.opener({}) && !LC208.opener({ kind: 'Last sentence' }) && !LC208.opener({ kind: 'Second hook' }));
t('text from captions is never html', !/<img/.test(T.checkHTML(T.measure([say('<img src=x onerror=1> is here for all of you.', 0, 3)], null, 5))));
/* the source file */
const d = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data/studio-library.json'), 'utf8')), all = JSON.stringify(d);
t('twelve skills in four weeks, each one complete', d.skills.length === 12 && d.weeks.length === 4 && d.skills.every(s => s.name && s.what && s.why && s.do.length === 4 && s.drill && s.check && s.week >= 1 && s.week <= 4));
t('no promise, no for life, no shouting, no long dash', !/guarantee|for life|forever|secret|!!| — |—/i.test(all));
t('openings are short enough for their own rule', d.hooks.filter(LC208.opener).filter(h => h.text.replace(/\[[^\]]*\]/g, 'x y').split(/[.?!]/)[0].split(/\s+/).length > 14).length === 0, d.hooks.filter(LC208.opener).filter(h => h.text.replace(/\[[^\]]*\]/g, 'x y').split(/[.?!]/)[0].split(/\s+/).length > 14).map(h => h.text));
t('every hook has a kind and a reason', d.hooks.every(h => h.kind && h.why && h.text.length < 130));
t('the numbers in the table are the ones in the skills', ['11 words and 3 seconds', '193 words a minute', '17 of the 21', '3 of 11'].every(x => all.indexOf(x) >= 0));
console.log('lc208_unit: ' + pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
