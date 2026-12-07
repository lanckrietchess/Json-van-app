/* 9.94.0 (LC126): functions/social/board.js. The board SVG from a FEN (64 squares, 32 pieces at the start, flipped for Black, the
   red played-move arrow and the green better-move arrow, marked squares), a bad FEN refused, the query parsed, the last game read from
   the public Chess.com / Lichess APIs (fake fetch), and a real PNG through resvg-wasm (the PNG signature and the size).
   node tests/board.test.mjs (needs npm install in tests/) */
import { boardSvg, parseFen, optsOf, lastGameFen, svgToPng, handleBoard } from '../functions/social/board.js';
import * as resvg from '@resvg/resvg-wasm';
import { readFileSync } from 'node:fs';
let pass = 0, fail = 0; const t = (n, c) => { if (c) { pass++; console.log('  ok  ' + n); } else { fail++; console.log('  FAIL ' + n); } };
const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const s = boardSvg({ fen: START, size: 640 });
t('64 squares and 32 pieces', (s.match(/<rect /g) || []).length === 64 && (s.match(/<g transform="translate/g) || []).length === 32);
t('a bad FEN gives nothing', boardSvg({ fen: 'nonsense' }) === null && parseFen('8/8/8') === null);
const a = boardSvg({ fen: START, bad: ['e2', 'e4'], best: ['d2', 'd4'], mark: ['f7'] });
t('two arrows (red, green) and the highlights', /stroke="#ef4444"/.test(a) && /stroke="#22c55e"/.test(a) && (a.match(/opacity="0\.45"/g) || []).length === 5);
const w = boardSvg({ fen: START, size: 400 }), b = boardSvg({ fen: START, size: 400, flip: true });
t('flipped for Black: the white king moves to the top half', /translate\(150\.0,350\.0\)/.test(w) && /translate\(200\.0,0\.0\)/.test(b));
const o = optsOf(new URLSearchParams('fen=8/8/8/8/8/8/8/K6k_w_-_-_0_1&bad=e2e4&best=d2d4q&flip=b&mark=a1,zz,h8'));
t('the query: FEN with _ for spaces, moves, flip, marks', o.fen === '8/8/8/8/8/8/8/K6k w - - 0 1' && o.bad[1] === 'e4' && o.best[0] === 'd2' && o.flip && o.mark.join() === 'a1,h8');
const fake = async (u) => {
  if (/archives$/.test(u)) return new Response(JSON.stringify({ archives: ['https://api.chess.com/pub/player/anna/games/2026/11', 'https://api.chess.com/pub/player/anna/games/2026/12'] }));
  if (/games\/2026\/12$/.test(u)) return new Response(JSON.stringify({ games: [{ rules: 'chess', fen: START, white: { username: 'bob' }, black: { username: 'Anna' } }, { rules: 'chess960', fen: 'x', white: { username: 'anna' } }] }));
  if (/lichess\.org/.test(u)) return new Response(JSON.stringify({ lastFen: START, lastMove: 'e2e4', players: { white: { user: { name: 'Kyenzo' } } } }) + '\n');
  return new Response('{}', { status: 404 });
};
const cc = await lastGameFen(fake, 'chesscom', 'anna');
t('Chess.com: the last standard game, from Black\'s side', cc && cc.fen === START && cc.flip === true);
const li = await lastGameFen(fake, 'lichess', 'kyenzo');
t('Lichess: the last game with its last move', li && li.flip === false && li.last === 'e2e4');
t('a bad username is not looked up', (await lastGameFen(fake, 'chesscom', 'a b')) === null);
await resvg.initWasm(readFileSync(new URL('./node_modules/@resvg/resvg-wasm/index_bg.wasm', import.meta.url)));
const png = await svgToPng(a, fake, resvg);
t('a real PNG (signature, about 640 px wide)', png[0] === 0x89 && png[1] === 0x50 && png[2] === 0x4e && png[3] === 0x47 && ((png[16] << 24) | (png[17] << 16) | (png[18] << 8) | png[19]) === 640);
let r = await handleBoard(new Request('https://x/functions/v1/social/board.png?u=anna&site=chesscom'), new URL('https://x/functions/v1/social/board.png?u=anna&site=chesscom'), { fetch: fake, resvg });
t('GET /board.png?u=…: a PNG of the last game, cached a day', r.status === 200 && r.headers.get('content-type') === 'image/png' && /max-age=86400/.test(r.headers.get('cache-control')));
r = await handleBoard(new Request('https://x/board.svg?fen=bad'), new URL('https://x/functions/v1/social/board.svg?fen=bad'), { fetch: fake });
t('a bad FEN: 400', r.status === 400);
r = await handleBoard(new Request('https://x/board.png'), new URL('https://x/functions/v1/social/board.png?fen=' + START.replace(/ /g, '_')), { fetch: fake, resvg: { Resvg: function () { throw new Error('no wasm'); } } });
t('resvg missing: the SVG instead, marked', r.status === 200 && r.headers.get('content-type') === 'image/svg+xml' && r.headers.get('x-board-fallback') === 'svg');
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
