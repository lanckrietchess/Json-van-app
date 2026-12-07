/* functions/social/board.js (9.94.0, LC126): a chess board as SVG, and as PNG through resvg (wasm), for the in-app blunder card's server
   twin and for ManyChat / Instagram image cards (GET /functions/v1/social/board.png?fen=…&arrow=e2e4&bad=f1f7&best=d2d3&flip=1).
   Pure: boardSvg() takes a FEN and marks and returns an SVG string. Pieces: Colin M.L. Burnett's set (CC BY-SA 3.0), the same as the app.
   No text in the PNG (resvg has no system fonts here): captions go next to the image. */
export const PIECES = {wK:'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 45 45"><g fill="none" fill-rule="evenodd" stroke="#000" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M22.5 11.63V6M20 8h5" stroke-linejoin="miter"/><path d="M22.5 25s4.5-7.5 3-10.5c0 0-1-2.5-3-2.5s-3 2.5-3 2.5c-1.5 3 3 10.5 3 10.5" fill="#fff" stroke-linecap="butt" stroke-linejoin="miter"/><path d="M11.5 37c5.5 3.5 15.5 3.5 21 0v-7s9-4.5 6-10.5c-4-6.5-13.5-3.5-16 4V27v-3.5c-3.5-7.5-13-10.5-16-4-3 6 5 10 5 10V37z" fill="#fff"/><path d="M11.5 30c5.5-3 15.5-3 21 0m-21 3.5c5.5-3 15.5-3 21 0m-21 3.5c5.5-3 15.5-3 21 0"/></g></svg>',wQ:'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 45 45"><g fill="#fff" fill-rule="evenodd" stroke="#000" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M8 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0zM24.5 7.5a2 2 0 1 1-4 0 2 2 0 1 1 4 0zM41 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0zM16 8.5a2 2 0 1 1-4 0 2 2 0 1 1 4 0zM33 9a2 2 0 1 1-4 0 2 2 0 1 1 4 0z"/><path d="M9 26c8.5-1.5 21-1.5 27 0l2-12-7 11V11l-5.5 13.5-3-15-3 15-5.5-14V25L7 14l2 12zM9 26c0 2 1.5 2 2.5 4 1 1.5 1 1 .5 3.5-1.5 1-1.5 2.5-1.5 2.5-1.5 1.5.5 2.5.5 2.5 6.5 1 16.5 1 23 0 0 0 1.5-1 0-2.5 0 0 .5-1.5-1-2.5-.5-2.5-.5-2 .5-3.5 1-2 2.5-2 2.5-4-8.5-1.5-18.5-1.5-27 0z" stroke-linecap="butt"/><path d="M11.5 30c3.5-1 18.5-1 22 0M12 33.5c6-1 15-1 21 0" fill="none"/></g></svg>',wR:'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 45 45"><g fill="#fff" fill-rule="evenodd" stroke="#000" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9 39h27v-3H9v3zM12 36v-4h21v4H12zM11 14V9h4v2h5V9h5v2h5V9h4v5" stroke-linecap="butt"/><path d="M34 14l-3 3H14l-3-3"/><path d="M31 17v12.5H14V17" stroke-linecap="butt" stroke-linejoin="miter"/><path d="M31 29.5l1.5 2.5h-20l1.5-2.5"/><path d="M11 14h23" fill="none" stroke-linejoin="miter"/></g></svg>',wB:'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 45 45"><g fill="none" fill-rule="evenodd" stroke="#000" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><g fill="#fff" stroke-linecap="butt"><path d="M9 36c3.39-.97 10.11.43 13.5-2 3.39 2.43 10.11 1.03 13.5 2 0 0 1.65.54 3 2-.68.97-1.65.99-3 .5-3.39-.97-10.11.46-13.5-1-3.39 1.46-10.11.03-13.5 1-1.354.49-2.323.47-3-.5 1.354-1.94 3-2 3-2zM15 32c2.5 2.5 12.5 2.5 15 0 .5-1.5 0-2 0-2 0-2.5-2.5-4-2.5-4 5.5-1.5 6-11.5-5-15.5-11 4-10.5 14-5 15.5 0 0-2.5 1.5-2.5 4 0 0-.5.5 0 2zM25 8a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0z"/></g><path d="M17.5 26h10M15 30h15m-7.5-14.5v5M20 18h5" stroke-linejoin="miter"/></g></svg>',wN:'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 45 45"><g fill="none" fill-rule="evenodd" stroke="#000" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M 22,10 C 32.5,11 38.5,18 38,39 L 15,39 C 15,30 25,32.5 23,18" style="fill:#ffffff; stroke:#000000;"/><path d="M 24,18 C 24.38,20.91 18.45,25.37 16,27 C 13,29 13.18,31.34 11,31 C 9.958,30.06 12.41,27.96 11,28 C 10,28 11.19,29.23 10,30 C 9,30 5.997,31 6,26 C 6,24 12,14 12,14 C 12,14 13.89,12.1 14,10.5 C 13.27,9.506 13.5,8.5 13.5,7.5 C 14.5,6.5 16.5,10 16.5,10 L 18.5,10 C 18.5,10 19.28,8.008 21,7 C 22,7 22,10 22,10" style="fill:#ffffff; stroke:#000000;"/><path d="M 9.5 25.5 A 0.5 0.5 0 1 1 8.5,25.5 A 0.5 0.5 0 1 1 9.5 25.5 z" style="fill:#000000; stroke:#000000;"/><path d="M 15 15.5 A 0.5 1.5 0 1 1 14,15.5 A 0.5 1.5 0 1 1 15 15.5 z" transform="matrix(0.866,0.5,-0.5,0.866,9.693,-5.173)" style="fill:#000000; stroke:#000000;"/></g></svg>',wP:'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 45 45"><g><path d="M22.5 9c-2.21 0-4 1.79-4 4 0 .89.29 1.71.78 2.38C17.33 16.5 16 18.59 16 21c0 2.03.94 3.84 2.41 5.03-3 1.06-7.41 5.55-7.41 13.47h23c0-7.92-4.41-12.41-7.41-13.47 1.47-1.19 2.41-3 2.41-5.03 0-2.41-1.33-4.5-3.28-5.62.49-.67.78-1.49.78-2.38 0-2.21-1.79-4-4-4z" fill="#fff" stroke="#000" stroke-width="1.5" stroke-linecap="round"/></g></svg>',bK:'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 45 45"><g fill="none" fill-rule="evenodd" stroke="#000" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M22.5 11.63V6" stroke-linejoin="miter"/><path d="M22.5 25s4.5-7.5 3-10.5c0 0-1-2.5-3-2.5s-3 2.5-3 2.5c-1.5 3 3 10.5 3 10.5" fill="#000" stroke-linecap="butt" stroke-linejoin="miter"/><path d="M11.5 37c5.5 3.5 15.5 3.5 21 0v-7s9-4.5 6-10.5c-4-6.5-13.5-3.5-16 4V27v-3.5c-3.5-7.5-13-10.5-16-4-3 6 5 10 5 10V37z" fill="#000"/><path d="M20 8h5" stroke-linejoin="miter"/><path d="M32 29.5s8.5-4 6.03-9.65C34.15 14 25 18 22.5 24.5l.01 2.1-.01-2.1C20 18 9.906 14 6.997 19.85c-2.497 5.65 4.853 9 4.853 9M11.5 30c5.5-3 15.5-3 21 0m-21 3.5c5.5-3 15.5-3 21 0m-21 3.5c5.5-3 15.5-3 21 0" stroke="#fff"/></g></svg>',bQ:'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 45 45"><g fill="#000" fill-rule="evenodd" stroke="#000" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><g fill="#000" stroke="none"><circle cx="6" cy="12" r="2.75"/><circle cx="14" cy="9" r="2.75"/><circle cx="22.5" cy="8" r="2.75"/><circle cx="31" cy="9" r="2.75"/><circle cx="39" cy="12" r="2.75"/></g><path d="M9 26c8.5-1.5 21-1.5 27 0l2.5-12.5L31 25l-.3-14.1-5.2 13.6-3-14.5-3 14.5-5.2-13.6L14 25 6.5 13.5 9 26zM9 26c0 2 1.5 2 2.5 4 1 1.5 1 1 .5 3.5-1.5 1-1.5 2.5-1.5 2.5-1.5 1.5.5 2.5.5 2.5 6.5 1 16.5 1 23 0 0 0 1.5-1 0-2.5 0 0 .5-1.5-1-2.5-.5-2.5-.5-2 .5-3.5 1-2 2.5-2 2.5-4-8.5-1.5-18.5-1.5-27 0z" stroke-linecap="butt"/><path d="M11 38.5a35 35 1 0 0 23 0" fill="none" stroke-linecap="butt"/><path d="M11 29a35 35 1 0 1 23 0M12.5 31.5h20M11.5 34.5a35 35 1 0 0 22 0M10.5 37.5a35 35 1 0 0 24 0" fill="none" stroke="#fff"/></g></svg>',bR:'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 45 45"><g fill="#000" fill-rule="evenodd" stroke="#000" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9 39h27v-3H9v3zM12.5 32l1.5-2.5h17l1.5 2.5h-20zM12 36v-4h21v4H12z" stroke-linecap="butt"/><path d="M14 29.5v-13h17v13H14z" stroke-linecap="butt" stroke-linejoin="miter"/><path d="M14 16.5L11 14h23l-3 2.5H14zM11 14V9h4v2h5V9h5v2h5V9h4v5H11z" stroke-linecap="butt"/><path d="M12 35.5h21M13 31.5h19M14 29.5h17M14 16.5h17M11 14h23" fill="none" stroke="#fff" stroke-width="1" stroke-linejoin="miter"/></g></svg>',bB:'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 45 45"><g fill="none" fill-rule="evenodd" stroke="#000" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9 36c3.39-.97 10.11.43 13.5-2 3.39 2.43 10.11 1.03 13.5 2 0 0 1.65.54 3 2-.68.97-1.65.99-3 .5-3.39-.97-10.11.46-13.5-1-3.39 1.46-10.11.03-13.5 1-1.354.49-2.323.47-3-.5 1.354-1.94 3-2 3-2zm6-4c2.5 2.5 12.5 2.5 15 0 .5-1.5 0-2 0-2 0-2.5-2.5-4-2.5-4 5.5-1.5 6-11.5-5-15.5-11 4-10.5 14-5 15.5 0 0-2.5 1.5-2.5 4 0 0-.5.5 0 2zM25 8a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0z" fill="#000" stroke-linecap="butt"/><path d="M17.5 26h10M15 30h15m-7.5-14.5v5M20 18h5" stroke="#fff" stroke-linejoin="miter"/></g></svg>',bN:'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 45 45"><g fill="none" fill-rule="evenodd" stroke="#000" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M 22,10 C 32.5,11 38.5,18 38,39 L 15,39 C 15,30 25,32.5 23,18" style="fill:#000000; stroke:#000000;"/><path d="M 24,18 C 24.38,20.91 18.45,25.37 16,27 C 13,29 13.18,31.34 11,31 C 9.958,30.06 12.41,27.96 11,28 C 10,28 11.19,29.23 10,30 C 9,30 5.997,31 6,26 C 6,24 12,14 12,14 C 12,14 13.89,12.1 14,10.5 C 13.27,9.506 13.5,8.5 13.5,7.5 C 14.5,6.5 16.5,10 16.5,10 L 18.5,10 C 18.5,10 19.28,8.008 21,7 C 22,7 22,10 22,10" style="fill:#000000; stroke:#000000;"/><path d="M 9.5 25.5 A 0.5 0.5 0 1 1 8.5,25.5 A 0.5 0.5 0 1 1 9.5 25.5 z" style="fill:#ececec; stroke:#ececec;"/><path d="M 15 15.5 A 0.5 1.5 0 1 1 14,15.5 A 0.5 1.5 0 1 1 15 15.5 z" transform="matrix(0.866,0.5,-0.5,0.866,9.693,-5.173)" style="fill:#ececec; stroke:#ececec;"/><path d="M 24.55,10.4 L 24.1,11.85 L 24.6,12 C 27.75,13 30.25,14.49 32.5,18.75 C 34.75,23.01 35.75,29.06 35.25,39 L 35.2,39.5 L 37.45,39.5 L 37.5,39 C 38,28.94 36.62,22.15 34.25,17.66 C 31.88,13.17 28.46,11.02 25.06,10.5 L 24.55,10.4 z " style="fill:#ececec; stroke:none;"/></g></svg>',bP:'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 45 45"><g><path d="M22.5 9c-2.21 0-4 1.79-4 4 0 .89.29 1.71.78 2.38C17.33 16.5 16 18.59 16 21c0 2.03.94 3.84 2.41 5.03-3 1.06-7.41 5.55-7.41 13.47h23c0-7.92-4.41-12.41-7.41-13.47 1.47-1.19 2.41-3 2.41-5.03 0-2.41-1.33-4.5-3.28-5.62.49-.67.78-1.49.78-2.38 0-2.21-1.79-4-4-4z" fill="#000" stroke="#000" stroke-width="1.5" stroke-linecap="round"/></g></svg>'};
const FILES = 'abcdefgh';
const okSq = (s) => typeof s === 'string' && /^[a-h][1-8]$/.test(s);
export function parseFen(fen) {
  const f = String(fen || '').trim().split(/\s+/)[0] || '';
  const rows = f.split('/');
  if (rows.length !== 8) return null;
  const B = [];
  for (const r of rows) {
    const row = [];
    for (const ch of r) {
      if (/[1-8]/.test(ch)) { for (let i = 0; i < +ch; i++) row.push(null); }
      else if (/[pnbrqkPNBRQK]/.test(ch)) row.push((ch === ch.toUpperCase() ? 'w' : 'b') + ch.toUpperCase());
      else return null;
    }
    if (row.length !== 8) return null;
    B.push(row);
  }
  return B;
}
const xy = (sq, flip, s) => { const f = FILES.indexOf(sq[0]), r = +sq[1] - 1; return flip ? [(7 - f) * s, r * s] : [f * s, (7 - r) * s]; };
function arrow(from, to, flip, s, color) {
  const [x1, y1] = xy(from, flip, s), [x2, y2] = xy(to, flip, s), c = s / 2;
  const ax = x1 + c, ay = y1 + c, bx = x2 + c, by = y2 + c, dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
  const head = s * 0.42, w = s * 0.14, ex = bx - ux * head * 0.55, ey = by - uy * head * 0.55;
  const px = -uy, py = ux;
  const tri = [[bx, by], [ex - ux * head * 0.45 + px * head * 0.5, ey - uy * head * 0.45 + py * head * 0.5], [ex - ux * head * 0.45 - px * head * 0.5, ey - uy * head * 0.45 - py * head * 0.5]];
  return '<line x1="' + ax.toFixed(1) + '" y1="' + ay.toFixed(1) + '" x2="' + (ex - ux * head * 0.4).toFixed(1) + '" y2="' + (ey - uy * head * 0.4).toFixed(1) + '" stroke="' + color + '" stroke-width="' + w.toFixed(1) + '" stroke-linecap="round" opacity="0.85"/>'
    + '<polygon points="' + tri.map((p) => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ') + '" fill="' + color + '" opacity="0.9"/>';
}
/* o = {fen, flip, size, bad:[from,to], best:[from,to], arrow:[from,to], mark:[sq]} */
export function boardSvg(o) {
  o = o || {};
  const B = parseFen(o.fen);
  if (!B) return null;
  const size = Math.max(160, Math.min(1080, Math.round(+o.size || 640))), s = size / 8, flip = !!o.flip;
  const light = '#e2e8f0', dark = '#64748b';
  let h = '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="' + size + '" height="' + size + '" viewBox="0 0 ' + size + ' ' + size + '">';
  for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) {
    const x = (flip ? 7 - f : f) * s, y = (flip ? 7 - r : r) * s;
    h += '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + s.toFixed(1) + '" height="' + s.toFixed(1) + '" fill="' + ((r + f) % 2 ? dark : light) + '"/>';
  }
  const hl = (sq, col) => { if (!okSq(sq)) return ''; const [x, y] = xy(sq, flip, s); return '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + s.toFixed(1) + '" height="' + s.toFixed(1) + '" fill="' + col + '" opacity="0.45"/>'; };
  const bad = Array.isArray(o.bad) && okSq(o.bad[0]) && okSq(o.bad[1]) ? o.bad : null, best = Array.isArray(o.best) && okSq(o.best[0]) && okSq(o.best[1]) ? o.best : null;
  if (bad) h += hl(bad[0], '#f87171') + hl(bad[1], '#f87171');
  if (best) h += hl(best[0], '#4ade80') + hl(best[1], '#4ade80');
  (Array.isArray(o.mark) ? o.mark : []).forEach((sq) => { h += hl(sq, '#facc15'); });
  for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) {
    const p = B[r][f]; if (!p || !PIECES[p]) continue;
    const x = (flip ? 7 - f : f) * s, y = (flip ? 7 - r : r) * s;
    const inner = PIECES[p].replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');
    h += '<g transform="translate(' + x.toFixed(1) + ',' + y.toFixed(1) + ') scale(' + (s / 45).toFixed(4) + ')">' + inner + '</g>';
  }
  if (bad) h += arrow(bad[0], bad[1], flip, s, '#ef4444');
  if (best) h += arrow(best[0], best[1], flip, s, '#22c55e');
  if (Array.isArray(o.arrow) && okSq(o.arrow[0]) && okSq(o.arrow[1])) h += arrow(o.arrow[0], o.arrow[1], flip, s, '#38bdf8');
  return h + '</svg>';
}
const pair = (u) => { u = String(u || ''); return /^[a-h][1-8][a-h][1-8]/.test(u) ? [u.slice(0, 2), u.slice(2, 4)] : null; };
/* the query of /board.png → options; a FEN or the last game's final position of a Chess.com / Lichess user (public APIs) */
export function optsOf(q) {
  return { fen: String(q.get('fen') || '').replace(/_/g, ' ').slice(0, 100), flip: q.get('flip') === '1' || q.get('flip') === 'b', size: +q.get('size') || 640,
    bad: pair(q.get('bad')), best: pair(q.get('best')), arrow: pair(q.get('arrow')), mark: String(q.get('mark') || '').split(',').filter(okSq).slice(0, 8) };
}
export async function lastGameFen(fetchImpl, site, user) {
  if (!/^[A-Za-z0-9_-]{2,30}$/.test(user || '')) return null;
  try {
    if (site === 'lichess') {
      const r = await fetchImpl('https://lichess.org/api/games/user/' + encodeURIComponent(user) + '?max=1&finished=true&lastFen=true&moves=false', { headers: { Accept: 'application/x-ndjson' } });
      if (!r.ok) return null; const line = (await r.text()).trim().split('\n')[0]; if (!line) return null;
      const x = JSON.parse(line); const white = String(x.players && x.players.white && x.players.white.user && x.players.white.user.name || '').toLowerCase() === user.toLowerCase();
      return x.lastFen ? { fen: x.lastFen, flip: !white, last: x.lastMove || '' } : null;
    }
    const base = 'https://api.chess.com/pub/player/' + encodeURIComponent(user.toLowerCase());
    const a = await fetchImpl(base + '/games/archives'); if (!a.ok) return null;
    const urls = ((await a.json()).archives || []).slice(-2).reverse();
    for (const u of urls) {
      const g = await fetchImpl(u); if (!g.ok) continue;
      const list = ((await g.json()).games || []).filter((x) => x && x.fen && (!x.rules || x.rules === 'chess'));
      const x = list[list.length - 1]; if (!x) continue;
      const white = String(x.white && x.white.username || '').toLowerCase() === user.toLowerCase();
      return { fen: x.fen, flip: !white, last: '' };
    }
  } catch (e) { return null; }
  return null;
}
let wasm = null;
async function resvg(fetchImpl) {
  if (wasm) return wasm;
  wasm = (async () => {
    const mod = await import('npm:@resvg/resvg-wasm@2.6.2');
    const r = await fetchImpl('https://cdn.jsdelivr.net/npm/@resvg/resvg-wasm@2.6.2/index_bg.wasm');
    await mod.initWasm(r);
    return mod;
  })();
  try { return await wasm; } catch (e) { wasm = null; throw e; }
}
export async function svgToPng(svg, fetchImpl, mod) {
  const M = mod || await resvg(fetchImpl);
  const R = new M.Resvg(svg, { fitTo: { mode: 'original' } });
  return R.render().asPng();
}
/* GET /board.png | /board.svg */
export async function handleBoard(req, url, ctx) {
  const q = url.searchParams, o = optsOf(q), F = (ctx && ctx.fetch) || fetch;
  if (!o.fen && q.get('u')) { const g = await lastGameFen(F, q.get('site') === 'lichess' ? 'lichess' : 'chesscom', q.get('u')); if (g) { o.fen = g.fen; if (!q.get('flip')) o.flip = g.flip; if (!o.arrow && g.last) o.arrow = pair(g.last); } }
  const svg = boardSvg(o);
  const head = { 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'public, max-age=86400' };
  if (!svg) return new Response(JSON.stringify({ ok: false, error: 'bad_fen' }), { status: 400, headers: Object.assign({ 'Content-Type': 'application/json' }, head) });
  if (url.pathname.endsWith('.svg')) return new Response(svg, { status: 200, headers: Object.assign({ 'Content-Type': 'image/svg+xml' }, head) });
  try { const png = await svgToPng(svg, F, ctx && ctx.resvg); return new Response(png, { status: 200, headers: Object.assign({ 'Content-Type': 'image/png' }, head) }); }
  catch (e) { console.error('board.png', e); return new Response(svg, { status: 200, headers: Object.assign({ 'Content-Type': 'image/svg+xml', 'X-Board-Fallback': 'svg' }, head) }); }
}
