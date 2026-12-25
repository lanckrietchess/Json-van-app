/* One note per move, calm to read (9.129.0). Run: node tests/notes_view.test.js
   NoteView lives in app.html (right above notesHTML): `text` turns a line that begins in capitals into a bold sentence, `cut` folds a long note. */
const fs = require('fs'), path = require('path'), vm = require('vm');
const s = fs.readFileSync(path.join(__dirname, '..', 'app.html'), 'utf8');
const i = s.indexOf('const NoteView=(()=>{'), j = s.indexOf('return{text:text,cut:cut,calm:calm}})();', i);
if (i < 0 || j < 0) throw new Error('NoteView is not in app.html');
const ctx = {}; vm.createContext(ctx); vm.runInContext(s.slice(i, j + 'return{text:text,cut:cut,calm:calm}})();'.length) + ';this.N=NoteView;', ctx);
const N = ctx.N; let ok = 0, bad = 0;
const eq = (name, a, b) => { if (JSON.stringify(a) === JSON.stringify(b)) { ok++; } else { bad++; console.log('FAIL', name, '\n   got ', JSON.stringify(a), '\n   want', JSON.stringify(b)); } };
eq('capitals become a bold sentence', N.calm('THE KEY REGROUPING, and it is worth knowing.'), '**The key regrouping,** and it is worth knowing.');
eq('names keep their capital', N.calm('THE COLLE KOLTANOWSKI SETUP. White is ready.'), '**The Colle Koltanowski setup.** White is ready.');
eq('squares and moves stay', N.calm('THE e5 KNIGHT IS THE KEY. Trade it.'), '**The e5 knight is the key.** Trade it.');
eq('one capital word with a colon', N.calm('WARNING: do not take.'), '**Warning:** do not take.');
eq('one short capital word is left alone', N.calm('MSPC says: look first.'), 'MSPC says: look first.');
eq('a normal line does not change', N.calm('White plays Nf3 and castles.'), 'White plays Nf3 and castles.');
eq('a move at the start is no headline', N.calm('Nf3 is the move, and Qe2 is next.'), 'Nf3 is the move, and Qe2 is next.');
eq('a numbered line keeps its number', N.calm('1. THE PAWN BREAK: e4.'), '1. **The pawn break:** e4.');
eq('MSPC inside capitals stays', N.calm('MSPC FOR THIS MOVE: ask first.'), '**MSPC for this move:** ask first.');
eq("King's Indian", N.calm("THE KING'S INDIAN SETUP. Good."), "**The King's Indian setup.** Good.");
const short = 'One short note.';
eq('a short note is not cut', N.cut(short), [short, '']);
const P = n => 'Sentence number ' + n + ' says something useful about this position and the plan. '.repeat(2).trim();
const long = Array.from({length: 9}, (_, k) => P(k)).join('\n\n');
const c = N.cut(long);
eq('a long note opens with its first part', [c[0].length < 640, c[1].length > 100, (c[0] + '\n\n' + c[1]) === long], [true, true, true]);
const lines = Array.from({length: 9}, (_, k) => P(k)).join('\n'); const d = N.cut(lines);
eq('also when it is one paragraph per line', [d[0].length < 640, (d[0] + '\n' + d[1]) === lines], [true, true]);
/* on the real courses: nothing is lost, nothing is left in capitals at the start of a line, and the board notation is not touched */
const C = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'content.json'), 'utf8')); let notes = 0, lost = 0, shout = [], first = 0, changed = [];
const plain = x => x.replace(/\*\*/g, '').toLowerCase();
const walk = n => { for (const x of n.n || []) { notes++; const t = N.text(x); if (plain(t) !== plain(x)) { lost++; if (changed.length < 5) changed.push([x.slice(0, 80), t.slice(0, 80)]); }
    t.split('\n').forEach(l => { if (/^\*{0,2}(?:[A-Z]{3,}[ ,:.]+){2,}/.test(l) && !/MSPC|IQP/.test(l)) shout.push(l.slice(0, 80)); });
    const k = N.cut(x); first = Math.max(first, k[0].length); }
  for (const y of n.c || []) walk(y); };
C.trees.forEach(t => t.tree.forEach(walk));
eq('every word of every note is still there', [lost, changed], [0, []]);
eq('no line shouts any more', shout.slice(0, 5), []);
eq('the first part is never a wall of text', first <= 1000, true);
console.log(notes, 'notes, longest first part', first);
console.log(ok + ' passed, ' + bad + ' failed'); process.exit(bad ? 1 : 0);
