/*@@module lc201*/
/* LC201 (9.138.0, asked by Kyenzo on 26 Dec 2026): the bot plays like a person, and the Weakness Challenger tests your weak spot.
   Before, the levels under 800 played a random move every now and then, and the higher ones were Stockfish with a handbrake: nobody plays like that. Now, up to 1900, a small network
   that learned from millions of games between people of one rating (Maia, maia/worker.js, on the device, no server) says how likely every move is, and the bot takes one of them.
   How loose it plays per rating was measured, not guessed: over 4,400 positions from real games a player of 500 gives away 7.1 % win chance per move and the bot 7.2, at 900 it is
   5.7 and 5.7, at 1500 5.8 and 5.7, at 1900 4.4 and 4.8 (STYLE below; the network without it gave away 6 to 7 at every level). From 2000 on, with five pieces or fewer, and whenever the network cannot be loaded, Stockfish plays as before.
   The Weakness Challenger (LC63) uses the same moves, but prefers the ones that ask YOUR question: threats when you miss threats (M), quiet moves when you miss a plan (S), a human
   mistake now and then when you miss your own chances (P), captures and checks when you stop counting too early (C), an answer at once when the clock beats you (T), trades when
   the endgame costs you points. The bot's turn itself stays in BotTrainer.botTurn; it asks LC201.pick first. */
const LC201=(()=>{
  "use strict";
  const VERSION="9.138.0",TOP=1900,W=typeof window!=="undefined"?window:{};
  /* rating: [temperature, chance of any legal move]. Between two rows the numbers are mixed */
  const STYLE=[[300,1.3,.06],[500,1,.02],[700,.8,0],[900,.6,0],[1100,.42,0],[1300,.41,0],[1500,.41,0],[1700,.4,0],[1900,.35,0]];
  const netOf=r=>Math.min(1900,Math.max(1100,Math.round((r-1100)/200)*200+1100));
  function style(r){let a=STYLE[0],b=a;for(const x of STYLE){if(x[0]<=r)a=x;b=x;if(x[0]>=r)break}if(b[0]<=a[0])return{t:a[1],u:a[2]};const k=Math.max(0,Math.min(1,(r-a[0])/(b[0]-a[0])));return{t:a[1]+(b[1]-a[1])*k,u:a[2]+(b[2]-a[2])*k}}
  /* ---------- the worker ---------- */
  let wk=null,seq=0,dead=false;const wait={};
  function worker(){
    if(wk||dead)return wk;try{wk=new Worker("maia/worker.js?v="+VERSION);wk.onmessage=e=>{const d=e.data||{},w=wait[d.id];if(!w)return;delete wait[d.id];clearTimeout(w.t);if(d.error)w.no(new Error(d.error));else w.ok(d)};
      wk.onerror=()=>{dead=true;Object.keys(wait).forEach(k=>{clearTimeout(wait[k].t);wait[k].no(new Error("worker"));delete wait[k]});wk=null}}catch(e){dead=true;wk=null}return wk}
  function ask(q,ms){return new Promise((ok,no)=>{const w=worker();if(!w)return no(new Error("no worker"));const id=++seq;wait[id]={ok:ok,no:no,t:setTimeout(()=>{delete wait[id];no(new Error("slow"))},ms||8000)};w.postMessage(Object.assign({id:id},q))})}
  const warm=r=>{if(r&&r<=TOP)ask({net:netOf(r)},30000).catch(()=>{})};
  /* the last eight positions of a game of chess.js, and whether each was on the board before */
  function past(g,start){
    const ms=g.history({verbose:true}),b=start?new Chess(start):new Chess(),F=[b.fen()],R=[0],seen={},key=f=>f.split(" ").slice(0,4).join(" ");seen[key(F[0])]=1;
    for(const m of ms){if(!b.move({from:m.from,to:m.to,promotion:m.promotion||"q"}))return{fens:[g.fen()],reps:[0]};const f=b.fen(),k=key(f);F.push(f);R.push(seen[k]?1:0);seen[k]=1}
    return{fens:F.slice(-8),reps:R.slice(-8)}}
  const uci=m=>m.from+m.to+(m.promotion||"");
  /* every legal move with its chance, the likeliest first */
  async function policy(g,r,start){
    const L=g.moves({verbose:true}).filter((m,i,a)=>a.findIndex(x=>uci(x)===uci(m))===i),h=past(g,start),d=await ask({net:netOf(r),fens:h.fens,reps:h.reps,moves:L.map(uci)});
    return L.map((m,i)=>({m:m,uci:uci(m),p:d.p[i]})).sort((a,b)=>b.p-a.p)}
  /* pure: the chances for this rating */
  function bend(P,r){const s=style(r),n=P.length,q=P.map(x=>Math.pow(Math.max(x.p,1e-6),1/s.t)),t=q.reduce((a,b)=>a+b,0);return P.map((x,i)=>Object.assign({},x,{p:(1-s.u)*q[i]/t+s.u/n}))}
  const roll=(P,rnd)=>{let k=rnd()*P.reduce((s,x)=>s+x.p,0);for(const x of P){k-=x.p;if(k<=0)return x}return P[0]};
  /* ---------- the Weakness Challenger: which question does this move ask? ---------- */
  const WHY={M:"It keeps making threats. Do you see them in time?",S:"It plays quiet moves. Do you find a plan?",P:"Now and then it makes a human mistake. Do you see your chance?",C:"It goes for captures and checks. Do you count to the end?",T:"It answers at once. Do you still take your time?",E:"It trades pieces. Do you know what to do in the endgame?"};
  function facts(fen,m){
    const g=new Chess(fen),me=g.turn(),x=g.move({from:m.from,to:m.to,promotion:m.promotion||"q"});if(!x)return{};const f=g.fen(),o={check:g.in_check(),take:!!x.captured,quiet:!x.captured&&!g.in_check()&&!x.promotion,trade:false,threat:false,gift:0};
    try{const y=LC83.threatOf(f,g.turn(),2);o.gift=y?y.kind==="mate"?9:y.gain||2:0}catch(e){}   /* what you can win at once: two points or more, or mate */
    try{o.threat=!!LC83.threatOf(f,me,2)}catch(e){}
    try{o.trade=!!x.captured&&PVAL[x.piece]===PVAL[x.captured]&&g.moves({verbose:true}).some(z=>z.to===x.to)}catch(e){}
    return o}
  /* pure: how much more (or less) a move is wanted. turn = the bot's moves so far in this game */
  function taste(letter,x,turn){
    const G=x.gift?(letter==="P"&&turn%5===4?7:.2):1;   /* a gift only when that is the question, and not every move */
    if(letter==="M")return G*(x.threat?4:1);if(letter==="S")return G*(x.quiet&&!x.threat?2:.7);if(letter==="C")return G*(x.check?3:x.take?2.5:1);if(letter==="E")return G*(x.trade?5:1);return G}
  /* the bot's move, or null = let Stockfish play. o: {rating, letter, err, turn, start}; rnd for the tests */
  async function pick(g,o,rnd){
    rnd=rnd||Math.random;const r=+o.rating||0;if(!r||r>TOP||g.game_over())return null;
    if(g.fen().split(" ")[0].replace(/[^a-z]/gi,"").length<=5)return null;
    const P0=await policy(g,r,o.start);if(!P0.length)return null;let P=bend(P0,r);
    if(o.letter){const few=P.filter((x,i)=>i<10&&x.p>=.02);if(few.length){const fen=g.fen();P=few.map(x=>{const f=facts(fen,x.m);return Object.assign({},x,{f:f,p:x.p*taste(o.letter,f,o.turn||0)*(o.err&&f.gift?25:1)})})}}
    const x=roll(P,rnd);return{uci:x.uci,san:x.m.san,p:x.p,gift:!!(x.f&&x.f.gift)}}
  const levelOf=L=>+(L&&(L.rating||(String(L.label||"").match(/\d{3,4}/)||[])[0]))||0,on=L=>{const r=levelOf(L);return!dead&&r>0&&r<=TOP&&typeof Worker!=="undefined"};
  function init(){}
  return{init:init,afterRender:function(){},version:VERSION,pick:pick,on:on,levelOf:levelOf,warm:warm,why:l=>WHY[l]||WHY.P,_t:{style:style,bend:bend,roll:roll,taste:taste,facts:facts,past:past,netOf:netOf,policy:policy,STYLE:STYLE,TOP:TOP}};
})();
if(typeof module!=="undefined"&&module.exports)module.exports=LC201;
/*@@end lc201*/
