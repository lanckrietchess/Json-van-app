/* What would a person of this rating play here? A small runner for the Maia chess networks, in plain JavaScript, in a Web Worker on the player's own device.
   Maia: "Aligning Superhuman AI with Human Behavior: Chess as a Model System" (McIlroy-Young, Sen, Kleinberg, Anderson, KDD 2020), https://github.com/CSSLab/maia-chess, GPL-3.0.
   This file and the files m1100.bin ... m1900.bin (made from those networks by tools/maia_convert.py) are GPL-3.0 as well: see Copying.txt in this folder. The app only talks to
   this worker with messages, like it does with Stockfish.
   In:  {id, net: 1100 | 1300 | 1500 | 1700 | 1900, fens: [the last 8 positions, newest last], reps: [0 | 1 per position], moves: ["e2e4", "e7e8q", ...] legal moves}
   Out: {id, p: [one chance per move, together 1], ms} or {id, error} */
"use strict";
const NETS = {}, SHAPES = (() => { const L = [[64, 112 * 9]]; for (let i = 0; i < 6; i++) L.push([64, 576], [64, 576], [8, 64], [128, 8]); L.push([64, 576], [80, 576]); return L; })();
function parse(buf) {
  if (String.fromCharCode(...new Uint8Array(buf, 0, 4)) !== "LCM1") throw new Error("not a network");
  const nf = SHAPES.reduce((n, s) => n + 2 * s[0], 0), F = new Float32Array(buf, 4, nf), B = new Int8Array(buf, 4 + 4 * nf); let f = 0, b = 0;
  return SHAPES.map(([o, n]) => { const sc = F.subarray(f, f + o), bias = F.subarray(f + o, f + 2 * o), w = new Float32Array(o * n); f += 2 * o; for (let i = 0; i < o; i++) for (let j = 0; j < n; j++) w[i * n + j] = B[b++] * sc[i]; return { o, n, w, bias }; });
}
const net = (r) => NETS[r] || (NETS[r] = fetch("m" + r + ".bin").then((x) => { if (!x.ok) throw new Error("http " + x.status); return x.arrayBuffer(); }).then(parse).catch((e) => { delete NETS[r]; throw e; }));
/* 3 x 3 convolution on an 8 x 8 board, padded to 10 x 10 */
function conv(L, x, inp, relu) {
  const pad = new Float32Array(inp * 100), out = new Float32Array(L.o * 64), w = L.w;
  for (let c = 0; c < inp; c++) for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) pad[c * 100 + (r + 1) * 10 + f + 1] = x[c * 64 + r * 8 + f];
  for (let o = 0; o < L.o; o++) {
    const base = o * 64;
    for (let c = 0; c < inp; c++) {
      const k = o * L.n + c * 9, a = w[k], b = w[k + 1], d = w[k + 2], e = w[k + 3], g = w[k + 4], h = w[k + 5], i = w[k + 6], j = w[k + 7], l = w[k + 8], q = c * 100;
      for (let r = 0; r < 8; r++) { let p = q + r * 10, t = base + r * 8; for (let f = 0; f < 8; f++, p++, t++) out[t] += a * pad[p] + b * pad[p + 1] + d * pad[p + 2] + e * pad[p + 10] + g * pad[p + 11] + h * pad[p + 12] + i * pad[p + 20] + j * pad[p + 21] + l * pad[p + 22]; }
    }
    const bi = L.bias[o]; for (let t = base; t < base + 64; t++) { const v = out[t] + bi; out[t] = relu && v < 0 ? 0 : v; }
  }
  return out;
}
function run(N, x) {
  let v = conv(N[0], x, 112, true);
  for (let i = 0; i < 6; i++) {
    const k = 1 + i * 4, y = conv(N[k + 1], conv(N[k], v, 64, true), 64, false), g = new Float32Array(64), h = new Float32Array(8), s1 = N[k + 2], s2 = N[k + 3];
    for (let c = 0; c < 64; c++) { let s = 0; for (let t = 0; t < 64; t++) s += y[c * 64 + t]; g[c] = s / 64; }
    for (let a = 0; a < 8; a++) { let s = s1.bias[a]; for (let c = 0; c < 64; c++) s += s1.w[a * 64 + c] * g[c]; h[a] = s > 0 ? s : 0; }
    for (let c = 0; c < 64; c++) {
      let m = s2.bias[c], b = s2.bias[c + 64]; for (let a = 0; a < 8; a++) { m += s2.w[c * 8 + a] * h[a]; b += s2.w[(c + 64) * 8 + a] * h[a]; }
      m = 1 / (1 + Math.exp(-m)); for (let t = c * 64; t < c * 64 + 64; t++) { const z = v[t] + y[t] * m + b; y[t] = z > 0 ? z : 0; }
    }
    v = y;
  }
  return conv(N[26], conv(N[25], v, 64, true), 64, false);
}
/* the 112 planes: eight positions of twelve pieces and "seen before", then castling, the colour, the fifty-move count and a plane of ones; always seen from the side to move */
const PIECE = "pnbrqk";
function planes(fens, reps) {
  const x = new Float32Array(112 * 64), last = fens[fens.length - 1].split(" "), white = last[1] === "w", fill = (p, v) => x.fill(v, p * 64, p * 64 + 64);
  fens.slice(-8).reverse().forEach((f, h) => {
    f.split(" ")[0].split("/").forEach((row, i) => { let c = 0; for (const ch of row) { if (ch >= "1" && ch <= "8") { c += +ch; continue; } const own = (ch === ch.toUpperCase()) === white, r = white ? 7 - i : i; x[(h * 13 + (own ? 0 : 6) + PIECE.indexOf(ch.toLowerCase())) * 64 + r * 8 + c] = 1; c++; } });
    if (reps && reps[reps.length - 1 - h]) fill(h * 13 + 12, 1);
  });
  const c = last[2], us = white ? "QKqk" : "qkQK"; for (let i = 0; i < 4; i++) if (c.indexOf(us[i]) >= 0) fill(104 + i, 1);
  if (!white) fill(108, 1); fill(109, +last[4] || 0); fill(111, 1); return { x, white, board: last[0] };
}
const DIR = [[0, 1], [1, 1], [1, 0], [1, -1], [0, -1], [-1, -1], [-1, 0], [-1, 1]], KN = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]];
function at(board, sq) { const row = board.split("/")[8 - +sq[1]]; let c = 0; for (const ch of row) { if (ch >= "1" && ch <= "8") { c += +ch; continue; } if (c === sq.charCodeAt(0) - 97) return ch; c++; } return ""; }
/* where a move lives in the 80 planes; castling is "the king takes his own rook" */
function slot(m, white, board) {
  const f = m.charCodeAt(0) - 97, r = +m[1] - 1, R = white ? r : 7 - r; let F = m.charCodeAt(2) - 97; const T = white ? +m[3] - 1 : 8 - +m[3];
  if (Math.abs(F - f) === 2 && R === 0 && T === 0 && at(board, m.slice(0, 2)).toLowerCase() === "k") F = F > f ? 7 : 0;
  const dx = F - f, dy = T - R, sq = R * 8 + f, pr = m[4];
  if (pr && pr !== "n") return (64 + (dx + 1) * 3 + "rbq".indexOf(pr)) * 64 + sq;
  const k = KN.findIndex((d) => d[0] === dx && d[1] === dy); if (k >= 0) return (56 + k) * 64 + sq;
  const n = Math.max(Math.abs(dx), Math.abs(dy)), d = DIR.findIndex((q) => q[0] === Math.sign(dx) && q[1] === Math.sign(dy)); return (d * 7 + n - 1) * 64 + sq;
}
function policy(N, q) {
  const P = planes(q.fens, q.reps), o = run(N, P.x), v = q.moves.map((m) => o[slot(m, P.white, P.board)]), top = Math.max(...v), e = v.map((a) => Math.exp(a - top)), s = e.reduce((a, b) => a + b, 0); return e.map((a) => a / s);
}
if (typeof self !== "undefined" && typeof importScripts === "function") self.onmessage = async (ev) => {
  const q = ev.data || {}, t = Date.now(); try { const N = await net(q.net); if (!q.fens) return self.postMessage({ id: q.id, ready: true }); self.postMessage({ id: q.id, p: policy(N, q), ms: Date.now() - t }); } catch (e) { self.postMessage({ id: q.id, error: String((e && e.message) || e) }); }
};
if (typeof module !== "undefined" && module.exports) module.exports = { parse, policy, planes, slot };
