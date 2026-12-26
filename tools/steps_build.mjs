/* The positions of "One step at a time" (LC190, #steps): data/steps/<step>-<band>.json, made from Kyenzo's own analysed games (master/data/puzzles-*.json on the
   branch master-data). Every answer is worked out from the board: LC83's exchange count (winnable, gainOf, threatOf), chess.js for checks and mates, the stored
   only-move lines for Calculation. python3 tests/lc190_truth.test.py checks every answer again with python-chess, an independent rule book.
   Run: node tools/steps_build.mjs <folder with puzzles-*.json> [positions per file, default 60]. Needs chess.js@0.10.3 (tests/node_modules). */
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { createRequire } from 'node:module';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), need = createRequire(path.join(ROOT, 'tests', 'x.js')), { Chess } = need('chess.js'); global.Chess = Chess;
global.Store = { m: {}, get(k, d) { return k in this.m ? this.m[k] : d }, set(k, v) { this.m[k] = v } }; global.window = global; global.localStorage = { getItem: () => null, setItem() {} };
const LC83 = new Function(fs.readFileSync(path.join(ROOT, 'lc83.js'), 'utf8').replace(/\/\*@@(module|end) \w+\*\//g, '') + ';return LC83;')();
const F="abcdefgh",NAME={p:"pawn",n:"knight",b:"bishop",r:"rook",q:"queen",k:"king"},VAL={p:1,n:3,b:3,r:5,q:9,k:0},other=c=>c==="w"?"b":"w";
const turnOf=fen=>String(fen).split(" ")[1];
const fen4=f=>String(f).split(" ").slice(0,4).join(" ");
const game=fen=>{const g=new Chess();return g.load(fen)?g:null};
/* M. what their last move (and the moves before it) leaves on the board. mine = my pieces they would win on the move, theirs = their pieces I win now */
function marks(fen,prev){
  const me=turnOf(fen),th=other(me),B=LC83.parse(fen),was=prev?LC83.parse(prev):null,out=[],t=LC83.threatOf(fen,th,1);
  const old=(c,sq)=>!!was&&LC83.winnable(was,c).some(x=>x.sq===sq);
  if(t&&t.kind==="mate"){const k=Object.keys(B).find(s=>B[s].t==="k"&&B[s].c===me);out.push({sq:k,side:"me",t:"k",why:"Your king on "+k+": "+t.san+" would be checkmate.",isNew:true})}
  LC83.winnable(B,me).forEach(x=>out.push({sq:x.sq,side:"me",t:x.t,isNew:!old(me,x.sq),why:"Your "+NAME[x.t]+" on "+x.sq+": their "+NAME[x.byT]+" on "+x.by+" takes it"+(x.free?" and nothing takes back.":", and you lose more than you win back.")}));
  LC83.winnable(B,th).forEach(x=>out.push({sq:x.sq,side:"them",t:x.t,isNew:!old(th,x.sq),why:"Their "+NAME[x.t]+" on "+x.sq+": your "+NAME[x.byT]+" on "+x.by+" takes it"+(x.free?" for free.":", and you come out ahead.")}));
  return out;
}
/* P. every check, every capture that does not lose material, every quiet move that attacks something new (or threatens mate) without losing the piece that moves */
function prio(fen){
  const g=game(fen);if(!g)return[];const me=g.turn(),th=other(me),B=LC83.parse(fen),had=new Set(LC83.winnable(B,th).map(x=>x.sq)),out=[],seen=new Set();
  g.moves({verbose:true}).forEach(m=>{
    const id=m.from+m.to;if(seen.has(id))return;if(m.promotion&&m.promotion!=="q")return;seen.add(id);
    if(/[+#]/.test(m.san)){out.push({k:"check",from:m.from,to:m.to,san:m.san});return}
    if(m.captured){const w=B[m.to]?LC83.gainOf(B,m.from,m.to):1;if(w>=0)out.push({k:"capture",from:m.from,to:m.to,san:m.san,gain:w});return}
    const h=game(fen);h.move({from:m.from,to:m.to,promotion:"q"});const f2=h.fen(),A=LC83.parse(f2);if(LC83.winnable(A,me).some(x=>x.sq===m.to))return;
    const t=LC83.threatOf(f2,me,2),x=LC83.winnable(A,th).filter(y=>y.gain>=2&&!had.has(y.sq)).sort((a,b)=>b.gain-a.gain)[0];
    if(t&&t.kind==="mate"&&!mateNow(fen,me))out.push({k:"attack",from:m.from,to:m.to,san:m.san,what:"threatens "+t.san});
    else if(x)out.push({k:"attack",from:m.from,to:m.to,san:m.san,what:"attacks the "+NAME[x.t]+" on "+x.sq});
  });
  return out;
}
const mateNow=(fen,c)=>{const t=LC83.threatOf(fen,c,9);return !!(t&&t.kind==="mate")};
/* S. features that can be pointed at. Each one: the question, the squares (or a file), and the words */
function features(fen){
  const B=LC83.parse(fen),me=turnOf(fen),th=other(me),P={w:{},b:{}},out=[];Object.keys(B).forEach(s=>{const p=B[s];if(p.t==="p")(P[p.c][s[0]]=P[p.c][s[0]]||[]).push(+s[1])});
  const nb=(c,f)=>{const i=F.indexOf(f);return [F[i-1],F[i+1]].filter(x=>x&&P[c][x])};
  const pas=[],iso=[],dbl=[];Object.keys(B).forEach(s=>{const p=B[s];if(p.t!=="p")return;if(LC83.passed(B,s))pas.push(s);if(!nb(p.c,s[0]).length)iso.push(s);if(P[p.c][s[0]].length>1)dbl.push(s)});
  const open=F.split("").filter(f=>!P.w[f]&&!P.b[f]);
  const loose=Object.keys(B).filter(s=>B[s].t!=="k"&&B[s].t!=="p"&&!LC83.attackers(B,s,B[s].c).length);
  if(pas.length&&pas.length<=3)out.push({k:"passed",q:pas.length>1?"Tap every passed pawn, yours and theirs.":"One pawn has no enemy pawn left to stop it. Tap it.",sq:pas,why:"A passed pawn: no enemy pawn in front of it or beside it can stop it."});
  if(iso.length&&iso.length<=3)out.push({k:"isolated",q:iso.length>1?"Tap every pawn that no other pawn can ever guard.":"One pawn has no neighbour left to guard it. Tap it.",sq:iso,why:"An isolated pawn: pieces have to guard it, so it is a target."});
  if(dbl.length===2)out.push({k:"doubled",q:"Two pawns of one side stand on the same file. Tap them.",sq:dbl,why:"Doubled pawns: they cannot guard each other."});
  if(open.length&&open.length<=2)out.push({k:"open",file:true,q:open.length>1?"Tap a square on every open file.":"One file has no pawns at all. Tap any square on it.",sq:open,why:"An open file: the road for rooks and queens."});
  if(loose.length&&loose.length<=3)out.push({k:"loose",q:"Which pieces are not guarded by anything? Tap them, yours and theirs.",sq:loose,why:"Loose pieces: tactics start there."});
  return out;
}
/* the plan behind the best move, only when exactly one of these is true of it */
const PLANS={passer:"Push the passed pawn",kingin:"Bring the king to the centre",file:"Put a rook or the queen on the open file",trade:"Trade pieces: you are ahead",defend:"Guard the piece they attack",attack:"Attack a piece that cannot be guarded well",castle:"Bring the king to safety first"};
const count=(B,c)=>Object.keys(B).reduce((a,s)=>a+(B[s].c===c?VAL[B[s].t]:0),0);
function planOf(fen,uci){
  const g=game(fen);if(!g)return"";const me=g.turn(),th=other(me),B=LC83.parse(fen),from=uci.slice(0,2),to=uci.slice(2,4),p=B[from];if(!p)return"";const m=g.move({from,to,promotion:uci[4]||"q"});if(!m)return"";const A=LC83.parse(g.fen()),hit=[];
  if(/[+#]/.test(m.san))return"";
  if(m.flags.indexOf("k")>=0||m.flags.indexOf("q")>=0)return"castle";
  if(p.t==="p"&&!m.captured&&LC83.passed(B,from))hit.push("passer");
  const heavy=Object.keys(B).filter(s=>"qr".indexOf(B[s].t)>=0).length,non=count(B,"w")+count(B,"b");
  if(p.t==="k"&&non<=34&&!heavy){const c=s=>Math.max(Math.abs(F.indexOf(s[0])-3.5),Math.abs(+s[1]-4.5));if(c(to)<c(from))hit.push("kingin")}
  const pawns=f=>Object.keys(B).some(s=>B[s].t==="p"&&s[0]===f);if((p.t==="r"||p.t==="q")&&!m.captured&&from[0]!==to[0]&&!pawns(to[0])&&pawns(from[0]))hit.push("file");
  if(m.captured&&m.captured!=="p"&&VAL[m.captured]===VAL[p.t]&&count(B,me)-count(B,th)>=2)hit.push("trade");
  if(!m.captured&&LC83.winnable(B,me).some(x=>x.gain>=2&&x.sq!==from)&&!LC83.winnable(A,me).some(x=>x.gain>=2))hit.push("defend");
  if(!m.captured&&!LC83.winnable(B,th).some(x=>x.gain>=2)){const x=LC83.winnable(A,th).filter(y=>y.gain>=2);if(x.length)hit.push("attack")}
  return hit.length===1?hit[0]:"";
}
/* plans that make no sense in this position: safe wrong answers */
function wrongPlans(fen,right){
  const B=LC83.parse(fen),me=turnOf(fen),th=other(me),o=[],pas=Object.keys(B).some(s=>B[s].t==="p"&&B[s].c===me&&LC83.passed(B,s)),d=count(B,me)-count(B,th),heavy=Object.keys(B).some(s=>B[s].t==="q"),king=Object.keys(B).find(s=>B[s].t==="k"&&B[s].c===me),open=F.split("").some(f=>!Object.keys(B).some(s=>B[s].t==="p"&&s[0]===f));
  if(!pas)o.push("passer");if(d<=-2)o.push("trade");if(heavy)o.push("kingin");if(!open)o.push("file");if(!LC83.winnable(B,me).length)o.push("defend");
  if(/^[abcgh]/.test(king)&&String(fen).split(" ")[2].replace(/-/g,"").split("").every(c=>(c===c.toUpperCase()?"w":"b")!==me))o.push("castle");
  return o.filter(x=>x!==right);
}
/* C. the stored line of only moves: what is played on my second (or third) move */
function calc(p){
  const s=(p.solution||[]).slice();if(s.length<3)return null;const g=game(p.fen);if(!g)return null;const san=[];for(const u of s){const m=g.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]||undefined});if(!m)return null;san.push(m.san)}
  const n=s.length>=5?4:2;return{n:n,uci:s.slice(0,n+1),san:san,ask:s[n],fens:null};
}
/* C, deeper: Stockfish's own line of four or six moves, and at the end exactly one of their pieces can be won, not where the last move landed. The pieces on the
   board stand still, so the square has to be seen in the head */
function deep(p, plies) {
  const L = (p.line || []).slice(0, plies); if (L.length < plies) return null; const g = game(p.fen), me = g.turn(), san = []; let last = null;
  for (const u of L) { const m = g.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] || undefined }); if (!m) return null; san.push(m.san); last = m; }
  if (g.in_check() || g.game_over()) return null; const w = LC83.winnable(LC83.parse(g.fen()), other(me)).filter(x => x.gain >= 1); if (w.length !== 1 || w[0].gain < 2 || w[0].sq === last.to) return null;
  if (!g.moves({ verbose: true }).some(m => m.from === w[0].by && m.to === w[0].sq)) return null;
  return { uci: L, san, x: w[0].sq, t: NAME[w[0].t], by: w[0].by, free: w[0].free };
}
/* does a position fit a step? the answer sheet, or null */
function sheet(k,p,rnd){
  const g=game(p.fen);if(!g||g.in_check())return null;const r=rnd||Math.random;
  if(k==="M"){const m=marks(p.fen,p.prev_fen);return m.length<=4?{t:m}:null}
  if(k==="P"){const m=prio(p.fen);return m.length>=2&&m.length<=8?{t:m}:null}
  if(k==="C"){const c=calc(p);return c?c:null}
  if(k==="S"){const f=features(p.fen);const best=(p.solution||p.line||[])[0];const pl=best?planOf(p.fen,best):"";if(!f.length||!pl)return null;const w=wrongPlans(p.fen,pl);if(w.length<2)return null;const a=w.sort(()=>r()-.5).slice(0,2);return{f:f[Math.floor(r()*f.length)],plan:pl,opts:[pl].concat(a).sort(()=>r()-.5),best:best}}
  return null;
}


const prevSan = p => { try { const g = game(p.prev_fen), m = g && g.move({ from: p.prev.slice(0, 2), to: p.prev.slice(2, 4), promotion: p.prev[4] || undefined }); return m ? m.san : ''; } catch (e) { return ''; } };
/* ---------- which positions: his own rating then decides the band; quiet and sharp ones mixed; one position per game ---------- */
const BANDS = ['0-799', '800-1199', '1200-1599', '1600-1999', '2000+'], KINDS = { M: ['punish', 'blunder', 'missed', 'great', 'mistake'], P: ['great', 'punish', 'brilliant', 'missed'], C: ['great', 'punish', 'brilliant'], S: ['great', 'missed', 'mistake'] };
const dir = process.argv[2], PER = +process.argv[3] || 60; let P = [];
for (const f of fs.readdirSync(dir).filter(f => /^puzzles-.*\.json$/.test(f)).sort()) P = P.concat(JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')));
let seed = 20261226; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const key = p => { let h = 7; for (const c of p.id) h = (h * 31 + c.charCodeAt(0)) % 1000003; return h; }; P.sort((a, b) => key(a) - key(b) || (a.id < b.id ? -1 : 1));
const out = path.join(ROOT, 'data', 'steps'); fs.mkdirSync(out, { recursive: true }); const NUM = { '0-799': 0, '800-1199': 1, '1200-1599': 2, '1600-1999': 3, '2000+': 4 };
/* a round feels different every time: no more than this share of one answer type */
const typeOf = (k, s) => k === 'S' ? s.plan : k === 'M' ? (s.t.length ? (s.t.some(x => x.t === 'k') ? 'mate' : s.t[0].side + s.t.length) : 'none') : k === 'C' ? (s.x ? 'x' : 'n' + s.n) : 'p' + s.t.length, CAP = { S: .3, M: .3, C: 1, P: .3 }, ONLY = process.argv[4] || 'MSPC';
for (const k of ONLY) for (const b of BANDS) {
  const L = [], games = new Set(), T = {};
  for (const p of P) {
    if (L.length >= PER) break; const own = KINDS[k].includes(p.kind); if (p.tier !== b || !(own || (k === 'C' && NUM[b] >= 1)) || p.phase === 'opening' || games.has(p.game_id) || !p.prev) continue;
    let s = null; try { s = k === 'C' && NUM[b] >= 1 && (T.x || 0) < PER * (NUM[b] > 2 ? .6 : .4) ? deep(p, NUM[b] > 2 && (T.x || 0) % 2 ? 6 : 4) : null; if (s && game(p.fen).in_check()) s = null; if (!s && own) s = sheet(k, p, rnd); } catch (e) { s = null; } if (!s) continue; const t = typeOf(k, s); if ((T[t] || 0) >= Math.ceil(PER * (t === 'attack' ? .2 : CAP[k]))) continue; T[t] = (T[t] || 0) + 1; games.add(p.game_id);
    const o = { i: p.id, f: p.fen, v: p.prev, w: prevSan(p) };
    if (k === 'M') o.t = s.t.map(x => [x.sq, x.side === 'me' ? 1 : 0, x.why, x.isNew ? 1 : 0]); if (k === 'P') o.t = s.t.map(x => [x.k === 'check' ? 'k' : x.k[0], x.from + x.to, x.san, x.k === 'capture' ? (x.gain > 0 ? 1 : 0) : x.what || '']);
    if (k === 'C') { o.u = s.uci; o.s = s.san; if (s.x) { o.x = s.x; o.t = s.t; o.b = s.by; } } if (k === 'S') { o.k = s.f.k; o.q = s.f.q; o.sq = s.f.sq; o.y = s.f.why; o.p = s.plan; o.o = s.opts; o.b = s.best; }
    L.push(o);
  }
  fs.writeFileSync(path.join(out, k.toLowerCase() + '-' + NUM[b] + '.json'), JSON.stringify(L)); console.log(k, b, L.length, JSON.stringify(T));
}
