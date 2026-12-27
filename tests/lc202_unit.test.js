/* LC202 (9.136.0): the pure parts of "film a browser": the cut, the box, the corners and the sides, the ready layouts, and finding a chess board in a picture.
   node tests/lc202_unit.test.js */
"use strict";
const T = require("../lc202.js")._t; let ok = 0, bad = 0;
const t = (n, c, x) => { if (c) ok++; else { bad++; console.log("NOT OK", n, x === undefined ? "" : JSON.stringify(x)); } };
const near = (a, b, e) => Math.abs(a - b) <= (e || 1e-9), W = 1440, H = 820, v = { w: W, h: H }, L = 16 / 9, P = 9 / 16;

/* 1. the cut */
t("a cut never takes everything", (() => { const c = T.cut({ l: .7, r: .7, t: 2, b: -1 }); return c.l + c.r <= .95 + 1e-9 && c.t <= .95 && c.b === 0; })());
t("nothing given: the whole page", JSON.stringify(T.cut(null)) === JSON.stringify(T.ALL));
t("dragging a rectangle, whichever way", (() => { const a = T.cutOf(.1, .2, .6, .9), b = T.cutOf(.6, .9, .1, .2); return near(a.l, .1) && near(a.t, .2) && near(a.r, .4) && near(a.b, .1) && JSON.stringify(a) === JSON.stringify(b); })());
t("a click is no cut", T.cutOf(.3, .3, .31, .31) === null);

/* 2. the picture keeps its proportions, whatever he does */
const px = (b, A, c) => { const r = T.rect(b, A, v, c); return (r.w * A) / r.h; }, want = c => (1 - c.l - c.r) * W / ((1 - c.t - c.b) * H);
[T.ALL, T.cut({ l: .1, r: .4, t: .05, b: .02 }), T.cut({ t: .5 })].forEach((c, i) => [L, P].forEach(A => t("proportions " + i + " " + A.toFixed(2), near(px({ x: .1, y: .1, w: .5 }, A, c), want(c), 1e-6))));
/* a side cuts, the other sides stay where they are and the picture does not get bigger or smaller */
["n", "e", "s", "w"].forEach(k => { const c = T.cut({ l: .1, r: .3, t: .05, b: .1 }), b = { x: .1, y: .1, w: .5 }, r0 = T.rect(b, L, v, c), d = k === "e" || k === "s" ? -.08 : .08, o = T.side(b, c, k, d, L, v), r = T.rect(o.b, L, v, o.c);
  const s0 = r0.w / (1 - c.l - c.r), s1 = r.w / (1 - o.c.l - o.c.r); t("side " + k + ": same scale", near(s0, s1, 1e-9), [s0, s1]);
  t("side " + k + ": it cuts", (1 - o.c.l - o.c.r) * (1 - o.c.t - o.c.b) < (1 - c.l - c.r) * (1 - c.t - c.b));
  t("side " + k + ": the others stay", (k === "w" || near(r.x, r0.x)) && (k === "n" || near(r.y, r0.y)) && (k === "e" || near(r.x + r.w, r0.x + r0.w, 1e-9)) && (k === "s" || near(r.y + r.h, r0.y + r0.h, 1e-9)));
  const back = T.side(o.b, o.c, k, -d, L, v); t("side " + k + ": and back", near(back.b.x, b.x, 1e-9) && near(back.b.w, b.w, 1e-9) && ["l", "t", "r", "b"].every(z => near(back.c[z], c[z], 1e-9))); });
t("a side never gives back more than the page has", (() => { const o = T.side({ x: .1, y: .1, w: .5 }, T.cut({ r: .1 }), "e", 5, L, v); return o.c.r === 0; })());
["nw", "ne", "se", "sw"].forEach(k => { const c = T.ALL, q0 = T.ratio(v, c), b = { x: .2, y: .2, w: .4 }, r0 = T.rect(b, L, v, c), o = T.corner(b, k, k.includes("e") ? .1 : -.1, k.includes("s") ? .1 : -.1, L, q0), r = T.rect(o, L, v, c);
  const fx = k.includes("e") ? [r0.x, r.x] : [r0.x + r0.w, r.x + r.w], fy = k.includes("s") ? [r0.y, r.y] : [r0.y + r0.h, r.y + r.h]; t("corner " + k + ": bigger, the opposite corner stays", r.w > r0.w && near(fx[0], fx[1], 1e-9) && near(fy[0], fy[1], 1e-9)); });
t("a corner never makes it vanish", T.corner({ x: 0, y: 0, w: .3 }, "se", -5, -5, L, 1).w >= .08);
t("it snaps to the edge and the middle", (() => { const a = T.snap({ x: .005, y: .3, w: .5, h: .4 }), b = T.snap({ x: .253, y: .1, w: .5, h: .3 }); return a.x === 0 && near(a.y, .3) && near(b.x, .25); })());

/* 3. the ready layouts stay inside the video, the board is never cropped, page and camera do not cover each other beside him */
const board = T.cut({ l: 120 / W, r: 1 - 760 / W, t: 20 / H, b: 0 }), alone = T.cut({ l: 120 / W, r: 1 - 760 / W, t: 90 / H, b: 1 - 730 / H });
[["page", T.ALL], ["board and clocks", board], ["board", alone]].forEach(q => [L, P].forEach(A => ["side", "full"].forEach(k => { const o = T.layoutOf(k, A, v, q[1]), r = T.rect(o.b, A, v, q[1]), n = q[0] + " " + k + " " + (A > 1 ? "16:9" : "9:16"), e = 1e-6;
  if (!(k === "full" && q[0] === "page")) t(n + ": the whole cut-out is in the video", r.x >= -e && r.y >= -e && r.x + r.w <= 1 + e && r.y + r.h <= 1 + e, r);
  t(n + ": the camera is in the video", o.cam.x >= -e && o.cam.y >= -e && o.cam.x + o.cam.w <= 1 + e && o.cam.y + o.cam.h <= 1 + e, o.cam);
  if (k === "side" && !(A > 1 && q[0] === "page")) t(n + ": page and camera beside each other", r.x + r.w <= o.cam.x + e || r.y + r.h <= o.cam.y + e, [r, o.cam]); })));
t("a page fills the video in Full", (() => { const r = T.rect(T.layoutOf("full", L, v, T.ALL).b, L, v, T.ALL); return r.x <= 1e-9 && r.y <= 1e-9 && r.x + r.w >= 1 - 1e-9 && r.y + r.h >= 1 - 1e-9; })());

/* 4. finding the board: every site, colour, size and place; pieces, a lit-up last move, text and a list beside it */
function pic(w, h, o) { const a = new Uint8ClampedArray(w * h * 4), set = (x, y, c) => { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= w || y >= h) return; const i = (y * w + x) * 4; a[i] = c[0]; a[i + 1] = c[1]; a[i + 2] = c[2]; a[i + 3] = 255; }, box = (x, y, bw, bh, c) => { for (let j = Math.round(y); j < Math.round(y + bh); j++) for (let i = Math.round(x); i < Math.round(x + bw); i++) set(i, j, c); };
  box(0, 0, w, h, o.bg || [49, 46, 43]); let s = o.seed || 7; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  if (o.s) { const q = o.s / 8; for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) { let k = (r + c) % 2 ? o.dark : o.light; if ((o.lit || []).includes(r * 8 + c)) k = [k[0] * .8 + 50, k[1] * .9 + 40, k[2] * .5]; box(o.x + c * q, o.y + r * q, q, q, k);
    if (r < 2 || r > 5 || R() < .15) { const d = r < 3 ? [30, 30, 30] : [245, 245, 245], m = q * .3; for (let j = -m; j < m; j++) for (let i = -m; i < m; i++) if (i * i + j * j < m * m) set(o.x + (c + .5) * q + i, o.y + (r + .5) * q + j, d); } } }
  for (let i = 0; i < (o.text || 0); i++) box(w * .66 + R() * w * .3, R() * h, 4 + R() * 40, 3 + R() * 5, [200, 200, 200]);
  return a; }
const COL = [["green", [235, 236, 208], [115, 149, 82]], ["brown", [240, 217, 181], [181, 136, 99]], ["blue", [222, 227, 230], [140, 162, 173]], ["dark", [120, 130, 140], [60, 70, 82]], ["purple", [225, 215, 235], [150, 118, 180]]];
let n = 0, hit = 0; COL.forEach((c, i) => [[560, 319, 45, 35, 250], [560, 350, 160, 20, 310], [420, 540, 10, 120, 400], [560, 319, 300, 90, 168]].forEach((g, j) => { n++; const f = T.findBoard(pic(g[0], g[1], { x: g[2], y: g[3], s: g[4], light: c[1], dark: c[2], lit: [12, 28], text: 60, seed: 7 + i * 5 + j }), g[0], g[1]);
  const good = f && Math.abs(f.l * g[0] - g[2]) < 3 && Math.abs(f.t * g[1] - g[3]) < 3 && Math.abs((1 - f.r) * g[0] - g[2] - g[4]) < 3.5 && Math.abs((1 - f.b) * g[1] - g[3] - g[4]) < 3.5; if (good) hit++; else console.log("  missed", c[0], g, f && [f.l * g[0], f.t * g[1], (1 - f.r) * g[0]]); }));
t("the board is found on every picture", hit === n, [hit, n]);
t("no board: nothing is found", T.findBoard(pic(560, 319, { text: 200 }), 560, 319) === null && T.findBoard(pic(560, 319, { bg: [255, 255, 255] }), 560, 319) === null);
t("half a board is no board", T.findBoard(pic(560, 319, { x: 40, y: 150, s: 300, light: COL[0][1], dark: COL[0][2] }), 560, 319) === null);
t("too small a picture", T.findBoard(new Uint8ClampedArray(40 * 40 * 4), 40, 40) === null && T.findBoard(null, 500, 500) === null);
t("sharper: the lines, at most two pixels inside the board", (() => { const o = { x: 121, y: 87, s: 640, light: COL[0][1], dark: COL[0][2], text: 60 }, a = pic(1440, 820, o), f = T.exact(a, 1440, 820, { l: 124 / 1440, t: 90 / 820, r: 1 - 763 / 1440, b: 1 - 729 / 820 }); const x0 = f.l * 1440 - 121, y0 = f.t * 820 - 87, x1 = 761 - (1 - f.r) * 1440; return [x0, y0, x1].every(z => z > -1 && z <= 2); })());
t("with the names: a row above and below, never outside the page", (() => { const f = { l: .1, r: .4, t: .1, b: .02 }, a = T.boardCut(f, true), b = T.boardCut(f, false); return a.t < f.t && a.t >= 0 && a.b === 0 && a.l === f.l && a.r === f.r && b.t === f.t && b.b === f.b; })());
console.log(ok + " passed, " + bad + " failed"); process.exit(bad ? 1 : 0);
