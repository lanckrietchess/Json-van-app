/*@@module lc83*/
const LC83=(()=>{
  "use strict";
  /* LC83 (build 9.43.0, 9.44.0): the honest MSPC engine, the calm guide and the mobile shell.
     1. TRUTH: every coach sentence about a move is built from facts read off the board (geometry + chess.js), never from a guess.
        A move "attacks" something only when that piece can really be won: the whole exchange on its square wins (9.125.0: legal
        captures only, so pins and checks count; before, "no defender or a cheaper attacker" was enough).
        A quiet move (h5, a3, Kh1) is called quiet: "it attacks nothing you can lose", with what it really changed (a pawn in front of
        its own king, a line it opened, a defence it gave up, a passed pawn, pressure on the king). Used by the marathon onboarding
        (LC42), the MSPC lens and the ranked entry gate (LC67) and Game-to-Script (LC79).
     2. CALM GUIDE: while the first-time marathon (LC42) is on screen, every other pop-up waits in a short queue and comes after it,
        one at a time, only when the screen is calm. Nothing pulls a person away to courses or stats in the middle of their analysis.
     3. MOBILE SHELL: the on-screen keyboard never covers a field or a sheet (visualViewport: sheets fit the visible part, the focused
        field scrolls into view, fixed bottom bars step aside), no zoom-on-focus on iPhone, no double-tap delay on buttons.
        Inside Instagram / TikTok / Facebook / Snapchat in-app browsers (which cannot install an app) a quiet bar shows how to open the
        Hub in the real browser and install it as a standalone app.
     9.44.0: ONE calm message at a time, everywhere. A pop-up the person did not ask for (no tap in the last 3 s) waits while another
        pop-up is open and never lands on the Trim analysis; an install / upgrade / promo pop-up also keeps 20 s away from the previous
        pop-up and never lands on an exercise: it comes when the person leaves. The road (LC42, LC84) and the sign-in sheets always pass.
        Trim on a phone: no sticky board that the page slides under, the title and its ? at the top, then board, move buttons, the moves and
        the review button, the coach, the report; engine lines, the library and the PGN box under that. A finished review keeps the board in
        view instead of jumping to the report. */
  const VERSION="9.125.0";
  const Q=(s,r)=>(r||document).querySelector(s),QA=(s,r)=>[].slice.call((r||document).querySelectorAll(s));
  const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const rd=(k,d)=>{try{const v=Store.get(k,d);return v==null?d:v}catch(e){return d}},wr=(k,v)=>{try{Store.set(k,v)}catch(e){}};

  /* ======================= 1. TRUTH ======================= */
  const FILES="abcdefgh",VAL={p:1,n:3,b:3,r:5,q:9,k:100},NAME={p:"pawn",n:"knight",b:"bishop",r:"rook",q:"queen",k:"king"};
  const other=c=>c==="w"?"b":"w";
  function parse(fen){
    const B={},rows=String(fen||"").split(" ")[0].split("/");
    rows.forEach((row,ri)=>{let f=0;for(const ch of row){if(/\d/.test(ch))f+=+ch;else{if(f<8)B[FILES[f]+(8-ri)]={t:ch.toLowerCase(),c:ch===ch.toUpperCase()?"w":"b"};f++}}});
    return B;
  }
  const on=(f,r)=>f>=0&&f<8&&r>=1&&r<=8;
  /* the squares a piece attacks (geometry: sliders stop at the first piece, that square included) */
  function attacksFrom(B,sq){
    const p=B[sq];if(!p)return[];const f0=FILES.indexOf(sq[0]),r0=+sq[1],out=[];
    const add=(f,r)=>{if(on(f,r))out.push(FILES[f]+r)};
    if(p.t==="p"){const d=p.c==="w"?1:-1;add(f0-1,r0+d);add(f0+1,r0+d);return out}
    if(p.t==="n"){[[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]].forEach(d=>add(f0+d[0],r0+d[1]));return out}
    if(p.t==="k"){for(let x=-1;x<=1;x++)for(let y=-1;y<=1;y++)if(x||y)add(f0+x,r0+y);return out}
    const dirs=(p.t==="b"?[]:[[1,0],[-1,0],[0,1],[0,-1]]).concat(p.t==="r"?[]:[[1,1],[1,-1],[-1,1],[-1,-1]]);
    dirs.forEach(d=>{let f=f0+d[0],r=r0+d[1];while(on(f,r)){const s=FILES[f]+r;out.push(s);if(B[s])break;f+=d[0];r+=d[1]}});
    return out;
  }
  const attackers=(B,sq,color)=>Object.keys(B).filter(s=>B[s].c===color&&attacksFrom(B,s).indexOf(sq)>=0);
  const defended=(B,sq)=>{const p=B[sq];return !!p&&attackers(B,sq,p.c).length>0};
  const kingSq=(B,c)=>Object.keys(B).filter(s=>B[s].c===c&&B[s].t==="k")[0]||"";
  /* ---- exchanges (9.125.0): a piece "can be won" only when the whole exchange on its square wins. Every capture is legal (pins and
     checks count), the cheapest piece takes first, both sides may stop. Before, an attacked piece without a defender was enough, so a
     pinned attacker, a covered square or an even trade could be called a loss. ---- */
  function put(B,from,to,promo){const N=Object.assign({},B),p=N[from];delete N[from];if(p)N[to]=promo?{t:promo,c:p.c}:p;return N}
  const checked=(B,c)=>{const k=kingSq(B,c);return !!k&&attackers(B,k,other(c)).length>0};
  const lastRow=(p,sq)=>p.t==="p"&&(sq[1]==="8"||sq[1]==="1");
  const takersOf=(B,sq,side)=>attackers(B,sq,side).filter(a=>!checked(put(B,a,sq),side)).sort((a,b)=>VAL[B[a].t]-VAL[B[b].t]);
  function swap(B,sq,side,n){
    const p=B[sq];if(!p||p.c===side||p.t==="k"||(n||0)>14)return 0;
    const a=takersOf(B,sq,side)[0];if(!a)return 0;
    const pr=lastRow(B[a],sq);
    return Math.max(0,VAL[p.t]+(pr?8:0)-swap(put(B,a,sq,pr?"q":""),sq,other(side),(n||0)+1));
  }
  /* what the capture from -> sq wins when the exchange on sq is played out (can be negative) */
  function gainOf(B,from,sq){const p=B[from],v=B[sq];if(!p||!v)return 0;const pr=lastRow(p,sq);return VAL[v.t]+(pr?8:0)-swap(put(B,from,sq,pr?"q":""),sq,other(p.c))}
  /* the pieces of `color` that the other side really wins when it is its move: {sq, t, by, byT, gain, free (nothing takes back)} */
  function winnable(B,color){
    const s=other(color),out=[];
    Object.keys(B).forEach(sq=>{const p=B[sq];if(p.c!==color||p.t==="k")return;let b=null;
      takersOf(B,sq,s).forEach(a=>{const g=gainOf(B,a,sq);if(g>=1&&(!b||g>b.gain))b={sq:sq,t:p.t,by:a,byT:B[a].t,gain:g}});
      if(b){b.free=!takersOf(put(B,b.by,sq),sq,color).length;out.push(b)}});
    return out;
  }
  const loose=(B,color)=>winnable(B,color).sort((a,b)=>VAL[b.t]-VAL[a.t]||b.gain-a.gain);
  function zone(sq){if(!sq)return[];const f0=FILES.indexOf(sq[0]),r0=+sq[1],z=[];for(let x=-1;x<=1;x++)for(let y=-1;y<=1;y++)if(on(f0+x,r0+y))z.push(FILES[f0+x]+(r0+y));return z}
  function zoneHits(B,color){   /* squares around the enemy king that `color` attacks */
    const z=zone(kingSq(B,other(color))),hit={};
    Object.keys(B).forEach(s=>{if(B[s].c!==color)return;attacksFrom(B,s).forEach(x=>{if(z.indexOf(x)>=0)hit[x]=1})});
    return Object.keys(hit).length;
  }
  function passed(B,sq){
    const p=B[sq];if(!p||p.t!=="p")return false;const f0=FILES.indexOf(sq[0]),r0=+sq[1],d=p.c==="w"?1:-1;
    for(let f=f0-1;f<=f0+1;f++)for(let r=r0+d;on(f,r);r+=d){const x=B[FILES[f]+r];if(x&&x.t==="p"&&x.c!==p.c)return false}
    return true;
  }
  const uciMove=u=>{u=String(u||"");return{from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]||undefined}};
  /* facts about one move. pov = the colour of the person reading ("your" / "their"). Only facts, never a guess. */
  function moveFacts(fenBefore,mv,pov){
    let g,m;
    try{g=new Chess(fenBefore);m=g.move(typeof mv==="string"&&/^[a-h][1-8][a-h][1-8]/.test(mv)?uciMove(mv):mv)}catch(e){m=null}
    if(!m)return null;
    const after=g.fen(),B0=parse(fenBefore),B1=parse(after),me=m.color,them=other(me),mine=pov?me===pov:true;
    const own=mine?"your":"their",opp=mine?"their":"your",pn=(w,t,s)=>w+" "+NAME[t]+" on "+s;
    const F=[];
    if(m.captured)F.push({k:"capture",t:"It took "+pn(opp,m.captured,/e/.test(m.flags||"")?m.to[0]+m.from[1]:m.to)+(/e/.test(m.flags||"")?" in passing.":".")});
    if(g.in_checkmate())F.push({k:"mate",t:"It is checkmate."});
    else if(g.in_check())F.push({k:"check",t:"It gives check: the king has to be dealt with first."});
    /* new real threats against the other side. Four different things, each said only when it is so (9.138.0: "it opened a line" was also said of a piece that attacked
       the square all along, after Bc4 and Qh5 for instance): the piece that moved attacks it, it joins an attack that was there, it opened a line, or it took the guard away */
    const tail=x=>x.free?", and nothing can take back":VAL[x.byT]<VAL[x.t]?" with a piece worth less":", and the exchange there wins material",was={};loose(B0,them).forEach(x=>{was[x.sq]=1});
    loose(B1,them).filter(x=>!was[x.sq]).slice(0,2).forEach(x=>{
      const v=pn(opp,x.t,x.sq),by=pn(own,x.byT,x.by);
      if(x.by===m.to)F.push({k:"threat",t:"It attacks "+v+tail(x)+"."});
      else if(attacksFrom(B1,m.to).indexOf(x.sq)>=0)F.push({k:"threat",t:"It joins the attack on "+v+": "+by+" can take it now"+(x.free?", and nothing can take back":"")+"."});
      else if(B0[x.by]&&B0[x.by].t===x.byT&&attacksFrom(B0,x.by).indexOf(x.sq)<0&&(between(x.by,x.sq)||[]).indexOf(m.from)>=0)F.push({k:"line",t:"It opened a line: "+by+" now attacks "+v+tail(x)+"."});
      else if(m.captured&&attacksFrom(B0,m.to).indexOf(x.sq)>=0)F.push({k:"threat",t:"It took a guard away: "+by+" can take "+v+" now"+(x.free?", and nothing can take back":"")+"."});
      else F.push({k:"threat",t:"After it, "+by+" can take "+v+(x.free?", and nothing can take back":"")+"."});
    });
    /* defence it gave up / its own piece left hanging */
    const was2={};loose(B0,me).forEach(x=>{was2[x.sq]=1});
    loose(B1,me).filter(x=>!was2[x.sq]).slice(0,2).forEach(x=>{
      if(x.sq===m.to){if(m.captured&&VAL[m.captured]>=VAL[m.piece])return;   /* a capture that can be recaptured is a trade, not a loss */
        F.push({k:"hang",t:"The "+NAME[x.t]+" on "+x.sq+" now stands where "+pn(opp,x.byT,x.by)+" can win it."})}
      else F.push({k:"undefend",t:attacksFrom(B0,m.from).indexOf(x.sq)>=0&&attacksFrom(B1,m.to).indexOf(x.sq)<0?"It stopped guarding "+pn(own,x.t,x.sq)+", which can be taken now.":"After it, "+pn(own,x.t,x.sq)+" can be taken."});
    });
    /* pawn facts */
    if(m.piece==="p"){
      const ks=kingSq(B1,me),kf=FILES.indexOf(ks[0]),pf=FILES.indexOf(m.to[0]),homeR=me==="w"?1:8,fromR=+m.from[1];
      /* only a king that has left the middle: 1.e4 is not a weakness */
      if(ks&&+ks[1]===homeR&&(kf<=2||kf>=6)&&m.from[0]===m.to[0]&&Math.abs(kf-pf)<=1&&(me==="w"?fromR<=3:fromR>=6))F.push({k:"shield",t:"It pushed a pawn in front of "+own+" own king: the squares around that king are weaker now."});
      if(passed(B1,m.to)&&!passed(B0,m.from))F.push({k:"passed",t:"It is now a passed pawn: no enemy pawn can stop it."});
      if(m.captured&&!Object.keys(B1).some(s=>s[0]===m.from[0]&&B1[s].t==="p"&&B1[s].c===me))F.push({k:"file",t:Object.keys(B1).some(s=>s[0]===m.from[0]&&B1[s].t==="p")?"There is no pawn of "+(mine?"yours":"theirs")+" on the "+m.from[0]+"-file any more.":"It opened the "+m.from[0]+"-file: no pawn stands on it any more."});
    }
    /* a line that opened for one of its own long-range pieces (no threat yet) */
    if(!F.some(x=>x.k==="line"))Object.keys(B1).forEach(s=>{
      const p=B1[s];if(F.some(x=>x.k==="opened")||p.c!==me||s===m.to||!/[bqr]/.test(p.t))return;
      const a0=B0[s]?attacksFrom(B0,s).length:0,a1=attacksFrom(B1,s).length;
      if(a1-a0>=3&&attacksFrom(B1,s).indexOf(m.from)>=0)F.push({k:"opened",t:"It opened a line for "+pn(own,p.t,s)+"."});
    });
    /* pressure on the king */
    const z0=zoneHits(B0,me),z1=zoneHits(B1,me);
    if(!g.in_check()&&z1-z0>=2)F.push({k:"king",t:(mine?"You":"They")+" cover "+z1+" of the squares around "+opp+" king now."});
    /* development (opening only) */
    const full=+String(fenBefore).split(" ")[5]||1,back=me==="w"?"1":"8";
    if(full<=12&&/[nb]/.test(m.piece)&&m.from[1]===back&&!F.length)F.push({k:"develop",t:"It develops the "+NAME[m.piece]+"."});
    return{san:m.san,from:m.from,to:m.to,piece:m.piece,color:me,captured:m.captured||null,after:after,facts:F,quiet:!F.length||F.every(x=>x.k==="develop")};
  }
  function factText(r,max,kinds){if(!r)return"";return r.facts.filter(x=>!kinds||kinds.test(x.k)).slice(0,max||3).map(x=>x.t).join(" ")}
  /* 9.54.0: what a puzzle's WINNING LINE really does, read off the board move by move (chess.js + geometry, no engine, no AI).
     Used for puzzle feedback so it always matches the move that was played: the first move's facts, a double attack when the moved
     piece hits two or more valuable targets (king included), and the result of the whole line (mate, promotion or the material won).
     Returns {san, line, motif, mate, net, text} or null. */
  function solutionFacts(fen,sol,pov){
    try{
      const g=new Chess(fen),me=g.turn();pov=pov||me;
      const list=(Array.isArray(sol)?sol:[]).map(uciMove);if(!list.length)return null;
      const first=moveFacts(fen,list[0],pov);if(!first)return null;
      const sans=[];let promo=false,mate=false;
      for(const u of list){let m=null;try{m=g.move(u)}catch(e){m=null}if(!m)break;sans.push(m.san);if(m.promotion&&m.color===me)promo=true;if(g.in_checkmate())mate=true}
      const st=walk(fen,sol,40),net=st.length?settle(st[st.length-1],me)-bal(parse(fen),me):0;   /* 9.138.0: the exchange on the last square is finished before it is counted */
      const B1=parse(first.after),targets=attacksFrom(B1,first.to).filter(s=>B1[s]&&B1[s].c!==me&&(B1[s].t==="k"||(B1[s].t!=="p"&&!checked(put(B1,first.to,s),me)&&gainOf(B1,first.to,s)>=1)));
      const dbl=targets.length>=2,motif=mate?"mate":dbl?"double attack":promo?"promotion":first.captured?"capture":first.facts.some(x=>x.k==="check")?"check":first.facts.some(x=>x.k==="line")?"discovered attack":first.facts.some(x=>x.k==="threat")?"threat":"quiet move";
      const own=pov===me?"you":"they",tgt=dbl?targets.slice(0,3).map(s=>(B1[s].t==="k"?"the king":"the "+NAME[B1[s].t])+" on "+s).join(" and "):"";
      let text=first.san+": "+(dbl?"one move, two targets: it hits "+tgt+" at the same time. ":"")+(factText(first,2,dbl?/capture|mate|check|line|passed|file/:null)||(first.quiet?mate||net>=2?"a quiet move that prepares the blow.":"a quiet move.":""));
      if(mate&&!first.facts.some(x=>x.k==="mate"))text+=" The line ends in checkmate.";
      else if(net>=2)text+=" The whole line wins "+(own==="you"?"":"them ")+net+" points of material.";
      else if(promo)text+=" The pawn promotes.";
      text=text.replace(/\s+/g," ").trim().replace(/^([^:]+: )([A-Z])(?=[a-z])/,(m0,a,b)=>a+b.toLowerCase());
      return{san:first.san,line:sans,motif:motif,mate:mate,net:net,text:text};
    }catch(e){return null}
  }
  /* what the side to move can do right now: checks, captures that win something, pieces of theirs that are loose */
  function cca(fen){
    const out={checks:[],wins:[],theirLoose:[],myLoose:[]};
    try{
      const g=new Chess(fen),me=g.turn(),B=parse(fen);
      g.moves({verbose:true}).forEach(m=>{
        if(/[+#]/.test(m.san))out.checks.push(m.san);
        if(m.captured&&(B[m.to]?gainOf(B,m.from,m.to):1)>=1)out.wins.push(m.san)
      });
      out.theirLoose=loose(B,other(me));out.myLoose=loose(B,me);
    }catch(e){}
    return out;
  }
  /* the pure MSPC breakdown of one mistake.
     r: {fen (before your move), color, played:{from,to,promotion,san}, bestUci, bestSan, replyUci, replySan, prevFen, oppUci, oppSan} */
  const NEXT={
    M:"Before you touch a piece, say out loud what their last move changed. Only a real threat counts: a piece of yours that can now be won.",
    S:"Before every move, find your loose pieces (no defender, or attacked by something cheaper) and protect one, or move it.",
    P:"Before a quiet move, list your checks, your captures that win something and your real threats. The strongest move is often one of them.",
    C:"Before you play it, look one move further: what is their best reply, and does your move still work after it?"};
  /* ======================= 1b. THE VERIFIED COACH (9.125.0) =======================
     One mistake, explained like a coach who checked everything first. Input: the position before the mistake (fen), the move played,
     Stockfish's better move (bestUci, bestPv), Stockfish's answer (replyUci, replyPv, replyMate), and when known the evaluations before
     and after (evBefore, evAfter: centipawns, from the mover's side), the move before (prevFen + oppUci) and the threat (threatUci).
     Rules: (1) both lines are played out move by move and the exchange on the last square is finished; (2) a cause is named only when it
     explains what the line really costs (or misses); (3) every sentence is a fact of this position: legal captures, squares, who guards
     what, the count of the line; nothing about what the player "thought"; (4) when no cause can be proven, it says so: Stockfish's
     answer, the line, the evaluation. It answers: why (their last move), error (what happened), better (what the better move does),
     alarm (the signal in this position), wp (the rule for this kind of mistake), action (the question to ask next time), find.
     Causes, the first one that is proven wins: their forced mate · my missed mate · what their line wins (their threat was already
     there · the piece I moved can be taken · a trade that does not add up · a guard left · a line opened · fork, pin, skewer, discovered
     attack, removed guard, trapped piece, promotion further in the line) · what my better move wins · a quiet comparison.
     tests/coach_truth.test.py checks the facts of thousands of real mistakes with python-chess. */
  function playOn(fen,u){try{const g=new Chess(fen),m=g.move(typeof u==="string"?uciMove(u):u);return m?{m:m,after:g.fen(),mate:g.in_checkmate(),check:g.in_check()}:null}catch(e){return null}}
  function withSide(fen,c){const p=String(fen).split(" ");p[1]=c;p[3]="-";return p.join(" ")}
  function between(a,b){
    const f0=FILES.indexOf(a[0]),r0=+a[1],f1=FILES.indexOf(b[0]),r1=+b[1],df=Math.sign(f1-f0),dr=Math.sign(r1-r0);
    if(a===b||!(f0===f1||r0===r1||Math.abs(f1-f0)===Math.abs(r1-r0)))return null;
    const out=[];let f=f0+df,r=r0+dr;while(f!==f1||r!==r1){out.push(FILES[f]+r);f+=df;r+=dr}return out;
  }
  const list=a=>a.length<2?a.join(""):a.slice(0,-1).join(", ")+" and "+a[a.length-1];
  const nm=(B,sq,own)=>(own?own+" ":"the ")+(B[sq]?NAME[B[sq].t]:"piece")+" on "+sq;
  /* what side `c` would win if it could move right now: mate, or the capture that wins most (`min` points or more, normally 2) */
  function threatOf(fen,c,min){
    const B=parse(fen);if(checked(B,other(c)))return null;                 /* the other king is in check already: no "free" move to imagine */
    const f2=withSide(fen,c);let g=null;try{g=new Chess();if(!g.load(f2))return null}catch(e){return null}
    for(const m of g.moves({verbose:true})){if(!/#/.test(m.san))continue;return{uci:m.from+m.to,san:m.san,kind:"mate",text:m.san+" would be checkmate"}}
    const x=winnable(B,other(c)).filter(y=>y.gain>=(min||2)).sort((a,b)=>b.gain-a.gain)[0];if(!x)return null;
    const p=playOn(f2,x.by+x.sq+(lastRow(B[x.by],x.sq)?"q":""));if(!p)return null;
    return{uci:x.by+x.sq,san:p.m.san,kind:"win",gain:x.gain,sq:x.sq,by:x.by,text:p.m.san+" would win the "+NAME[x.t]+" on "+x.sq+(x.free?", and nothing can take back":VAL[x.byT]>=VAL[x.t]?": the exchange there wins material":" for a "+NAME[x.byT])};
  }
  function kingRoom(fen,c){try{const g=new Chess();if(!g.load(withSide(fen,c)))return 0;return g.moves({verbose:true}).filter(m=>m.piece==="k"&&!/[kq]/.test(m.flags)).length}catch(e){return 0}}   /* castling is not a square to run to */
  function mobility(fen,sq){try{const B=new Chess(fen),p=B.get(sq);if(!p)return 0;const g=new Chess();if(!g.load(withSide(fen,p.color)))return 0;return g.moves({square:sq,verbose:true}).length}catch(e){return 0}}
  const PV=(a,u)=>(Array.isArray(a)&&a.length?a:u?[u]:[]).filter(x=>/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(String(x)));
  function walk(fen,pv,max){
    const steps=[];let g=null;try{g=new Chess(fen)}catch(e){return steps}
    for(const u of PV(pv).slice(0,max||8)){
      const fb=g.fen();let m=null;try{m=g.move(uciMove(u))}catch(e){m=null}if(!m)break;
      steps.push({m:m,before:fb,after:g.fen(),check:g.in_check(),mate:g.in_checkmate(),B0:parse(fb),B1:parse(g.fen())});
      if(g.game_over())break;
    }
    return steps;
  }
  function sanLine(steps,n){
    return steps.slice(0,n||6).map((s,i)=>{const no=+String(s.before).split(" ")[5]||1;return(s.m.color==="w"?no+".":i===0?no+"...":"")+(s.m.raw||s.m.san)}).join(" ");
  }
  const mat=(B,c)=>Object.keys(B).reduce((t,q)=>t+(B[q].c===c&&B[q].t!=="k"?VAL[B[q].t]:0),0);
  const bal=(B,me)=>mat(B,me)-mat(B,other(me));
  /* the captures still to come on the last square of a line (the exchange is always finished before it is counted) */
  function finish(st){
    const out=[];if(!st||st.mate||!st.m.captured)return out;let B=st.B1,side=other(st.m.color);const sq=st.m.to;
    for(let i=0;i<10&&swap(B,sq,side)>0;i++){const a=takersOf(B,sq,side)[0],pr=lastRow(B[a],sq);out.push({c:side,t:B[sq].t,pr:pr});B=put(B,a,sq,pr?"q":"");side=other(side)}
    return out;
  }
  const settle=(st,s)=>bal(st.B1,s)+finish(st).reduce((t,x)=>t+(x.c===s?1:-1)*(VAL[x.t]+(x.pr?8:0)),0);
  /* everything both sides captured in a line, in words: "a knight for a pawn". first = what the played move itself captured */
  function names(a){const c={},W=["","a ","two ","three ","four "];a.forEach(t=>{c[t]=(c[t]||0)+1});return list(["q","r","b","n","p"].filter(t=>c[t]).map(t=>(W[c[t]]||c[t]+" ")+NAME[t]+(c[t]>1?"s":"")))}
  function deal(steps,me,first){
    const lost=[],won=first?[first]:[];const add=(c,t,pr)=>{(c===me?won:lost).push(t);if(pr){(c===me?won:lost).push("q");(c===me?lost:won).push("p")}};
    steps.forEach(s=>{if(s.m.captured)add(s.m.color,s.m.captured,false);if(s.m.promotion){(s.m.color===me?won:lost).push(s.m.promotion);(s.m.color===me?lost:won).push("p")}});
    if(steps.length)finish(steps[steps.length-1]).forEach(x=>add(x.c,x.t,x.pr));
    const same=(a,b)=>a===b||(/[bn]/.test(a)&&/[bn]/.test(b));
    [(a,b)=>a===b,same].forEach(f=>{for(let i=lost.length-1;i>=0;i--){const j=won.findIndex(t=>f(t,lost[i]));if(j>=0){won.splice(j,1);lost.splice(i,1)}}});
    const v=a=>a.reduce((t,x)=>t+VAL[x],0);
    return{lost:lost,won:won,net:v(won)-v(lost)};
  }
  const forWhat=(give,get)=>give.length?names(give)+(get.length?" for "+names(get):""):"";
  /* material change for `me` over a line */
  function swingOf(fen,steps,me){
    if(!steps.length)return{net:0,mate:false,lost:[],won:[]};
    const last=steps[steps.length-1],lost=[],won=[];
    steps.forEach(s=>{if(s.m.captured)(s.m.color===me?won:lost).push(NAME[s.m.captured]);if(s.m.promotion)(s.m.color===me?won:lost).push("a new "+NAME[s.m.promotion])});
    return{net:settle(last,me)-bal(parse(fen),me),mate:last.mate&&last.m.color!==me?"them":last.mate?"me":false,lost:lost,won:won};
  }
  const SLIDE={b:[[1,1],[1,-1],[-1,1],[-1,-1]],r:[[1,0],[-1,0],[0,1],[0,-1]]};SLIDE.q=SLIDE.b.concat(SLIDE.r);
  /* the piece in front of and the piece behind it on every line of the long-range pieces of side `s` */
  function xray(B,s){
    const out=[];Object.keys(B).forEach(sq=>{const p=B[sq];if(p.c!==s||!SLIDE[p.t])return;const f0=FILES.indexOf(sq[0]),r0=+sq[1];
      SLIDE[p.t].forEach(d=>{let f=f0+d[0],r=r0+d[1],first=null;while(on(f,r)){const q=FILES[f]+r,x=B[q];if(x){if(x.c===s)break;if(!first)first=q;else{out.push({by:sq,front:first,behind:q});break}}f+=d[0];r+=d[1]}})});
    return out;
  }
  const pinsOf=(B,s)=>xray(B,s).filter(t=>B[t.behind].t==="k"&&B[t.front].t!=="p");      /* absolute pins only: the king stands behind */
  const lineTricks=(B,s)=>xray(B,s).map(t=>{const a=B[t.front],b=B[t.behind];return b.t==="k"&&a.t!=="p"?Object.assign({id:"pin",abs:true},t):(a.t==="k"||(VAL[a.t]>=5&&VAL[a.t]>VAL[b.t]))&&b.t!=="k"&&b.t!=="p"?Object.assign({id:"skewer"},t):null}).filter(Boolean);
  const without=(B,sq)=>{const N=Object.assign({},B);delete N[sq];return N};
  /* the words for a threat after a move of side s: "attacks" only what the piece that moved attacks, "uncovers" only when a line opened;
     when it became possible for another reason (they got out of check, one more helper) only what is true: it is under attack now */
  const byMover=(st,q)=>attacksFrom(st.B1,st.m.to).indexOf(q)>=0;
  const lineOpened=(st,s,q)=>Object.keys(st.B1).some(p=>p!==st.m.to&&st.B1[p].c===s&&st.B0[p]&&st.B0[p].c===s&&st.B0[p].t===st.B1[p].t&&attacksFrom(st.B1,p).indexOf(q)>=0&&attacksFrom(st.B0,p).indexOf(q)<0);
  function hitText(st,s,zs,vic){
    const a=zs.filter(z=>byMover(st,z.sq)),b=a.length?[]:zs.filter(z=>lineOpened(st,s,z.sq)),L=a.length?a:b.length?b:zs,n=list(L.map(z=>nm(st.B1,z.sq,vic))),two=L.length>1?" at the same time":"";
    return a.length?" attacks "+n+two:b.length?" uncovers an attack on "+n+two:" leaves "+n+" under attack";
  }
  /* a piece of side c that is attacked and loses material on every square it can go to (it is c's move) */
  function noWay(B,sq){
    const p=B[sq];if(!p||/[pk]/.test(p.t))return false;const s=other(p.c);if(!winnable(B,p.c).some(x=>x.sq===sq))return false;
    return attacksFrom(B,sq).filter(q=>!B[q]||B[q].c===s&&B[q].t!=="k").every(q=>{const N=put(B,sq,q);return checked(N,p.c)||(B[q]?VAL[B[q].t]:0)-swap(N,q,s)<0});
  }
  /* what ONE move of side s does by itself, proven on the board after it. pov = the reader. */
  function tricksAt(st,s,pov){
    const M=[],B0=st.B0,B1=st.B1,m=st.m,o=other(s),own=s===pov?"your":"their",vic=s===pov?"their":"your",kq=kingSq(B1,o);
    const T=winnable(B1,o),byM=T.filter(x=>attacksFrom(B1,m.to).indexOf(x.sq)>=0&&gainOf(B1,m.to,x.sq)>=1&&!checked(put(B1,m.to,x.sq),s)),kh=st.check&&attacksFrom(B1,m.to).indexOf(kq)>=0;
    const big=byM.slice().sort((a,b)=>VAL[b.t]-VAL[a.t]),men=big.filter(x=>x.t!=="p"),tg=(kh?[kq]:[]).concat(big.map(x=>x.sq)),real=kh||men.length>=2,show=(kh?[kq]:[]).concat((real?men:big).map(x=>x.sq)).slice(0,3);
    if(tg.length>=2&&men.length&&swap(B1,m.to,o)===0)
      M.push({id:"fork",label:!real?"Two targets at once":m.piece==="n"?"Knight fork":m.piece==="p"?"Pawn fork":"Fork",targets:tg,show:show,real:real,by:m.to,text:m.san+(real?" forks ":" attacks ")+list(show.map(q=>nm(B1,q,vic)))+(real?".":" at the same time.")});
    /* a long-range piece of s behind the piece that moved */
    Object.keys(B1).forEach(q=>{const x=B1[q];if(x.c!==s||q===m.to||!SLIDE[x.t]||!B0[q]||B0[q].t!==x.t)return;
      attacksFrom(B1,q).forEach(t=>{const y=B1[t];if(!y||y.c!==o||attacksFrom(B0,q).indexOf(t)>=0||(between(q,t)||[]).indexOf(m.from)<0)return;
        if(y.t==="k")M.push({id:"discovered",label:"Discovered check",targets:[t],by:q,text:m.san+" uncovers "+nm(B1,q,own)+": check."});
        else if(y.t!=="p"&&T.some(z=>z.sq===t)&&gainOf(B1,q,t)>=1)M.push({id:"discovered",label:"Discovered attack",targets:[t],by:q,text:m.san+" uncovers "+nm(B1,q,own)+", which now attacks "+nm(B1,t,vic)+"."})})});
    const was={};pinsOf(B0,s).forEach(t=>{was[t.by+t.front]=1});
    pinsOf(B1,s).filter(t=>!was[t.by+t.front]).forEach(t=>M.push({id:"pin",label:"Pin",targets:[t.front],by:t.by,text:m.san+" pins "+nm(B1,t.front,vic)+" to the king on "+t.behind+"."}));
    /* skewer: the big piece in front has to move, the one behind it falls */
    xray(B1,s).filter(t=>(t.by===m.to||(between(t.by,t.front)||[]).indexOf(m.from)>=0)&&(B1[t.front].t==="k"||(VAL[B1[t.front].t]>VAL[B1[t.behind].t]&&T.some(z=>z.sq===t.front&&z.gain>=2)))&&B1[t.behind].t!=="k"&&B1[t.behind].t!=="p")
      .forEach(t=>{if(B1[t.front].t==="k"&&!st.check)return;const N=without(B1,t.front);if(winnable(N,o).some(z=>z.sq===t.behind&&gainOf(N,t.by,t.behind)>=1))
        M.push({id:"skewer",label:"Skewer",targets:[t.behind],by:t.by,front:t.front,text:m.san+" skewers "+nm(B1,t.front,vic)+": when it moves, "+nm(B1,t.behind,vic)+" falls."})});
    /* only when THIS move did it: the attack is new, or the last safe square just went (a piece that was lost already is no news) */
    T.filter(x=>VAL[x.t]>=3&&noWay(B1,x.sq)&&!noWay(B0,x.sq)).slice(0,1).forEach(x=>M.push({id:"trapped",label:"Trapped piece",targets:[x.sq],by:x.by,text:m.san+" leaves "+nm(B1,x.sq,vic)+" under attack without a safe square."}));
    return M;
  }
  /* how a mate looks, only what can be read off the final position */
  function mateLook(st,pov){
    const m=st.m,B=st.B1,v=other(m.color),kk=kingSq(B,v),home=v==="w"?"1":"8",own=v===pov?"your":"their",nb=zone(kk).filter(q=>q!==kk);
    if(m.piece==="n"&&nb.every(q=>B[q]&&B[q].c===v))return{id:"smothered",label:"Smothered mate",text:m.san+" is a smothered mate: "+own+" own pieces stand on every square around the king on "+kk+"."};
    const front=nb.filter(q=>q[1]===(v==="w"?"2":"7")),pw=front.filter(q=>B[q]&&B[q].c===v&&B[q].t==="p");
    if(kk[1]===home&&/[rq]/.test(m.piece)&&m.to[1]===home&&pw.length>=2)return{id:"backRank",label:"Back-rank mate",text:m.san+" is mate on the back rank: "+own+" pawns on "+list(pw)+" leave the king on "+kk+" no way out."};
    return{id:"mateNet",label:"Checkmate",text:m.san+" is checkmate."};
  }
  /* what side s gets out of a line in which s moves first, measured against the balance `base` (for s) */
  function story(steps,s,base){
    const o={net:0,ply:-1,mate:0};if(!steps.length)return o;
    const last=steps[steps.length-1];if(last.mate){if(last.m.color===s)o.mate=Math.ceil(steps.length/2);else o.net=-99;return o}
    const val=steps.map(st=>settle(st,s)-base);o.net=val[val.length-1];o.val=val;
    if(o.net<1)return o;
    /* the capture this line is about: the biggest piece that falls while the gain stands, earlier counts more */
    const hits=[];steps.forEach((st,i)=>{if(st.m.color===s&&(st.m.captured||st.m.promotion)&&val[i]>=1&&!val.some((v,j)=>j>i&&steps[j].m.color===s&&v<1))hits.push({i:i,v:st.m.promotion?8:VAL[st.m.captured]})});
    if(!hits.length)steps.forEach((st,i)=>{if(st.m.color===s&&(st.m.captured||st.m.promotion)&&val[i]>=1)hits.push({i:i,v:st.m.promotion?8:VAL[st.m.captured]})});
    o.cut=-1;hits.sort((a,b)=>(b.v-b.i*0.6)-(a.v-a.i*0.6)||a.i-b.i);if(hits.length){o.ply=hits[0].i;o.cut=o.ply;if(o.ply>0)for(let i=o.ply;i<val.length&&i<=o.ply+4;i++)if(val[i]===o.net){o.cut=i;break}}
    return o;
  }
  /* the move of side s that made the gain at ply e possible, and how */
  function motifFor(steps,s,e,pov){
    const E=steps[e],o=other(s),vic=s===pov?"their":"your",own=s===pov?"your":"their";
    if(E.m.promotion)return{id:"promotion",label:"Promotion",ply:e,targets:[E.m.to],text:"The pawn gets through: "+E.m.san+"."};
    const back=(sq,c,k)=>{let q=sq;for(let i=e-1;i>k;i--){const m=steps[i].m;if(m.color===c&&m.to===q)q=m.from}return q};
    const V=E.m.captured;
    for(let j=e-2;j>=0;j-=2){
      const st=steps[j],m=st.m,v=back(E.m.to,o,j),c=back(E.m.from,s,j),tr=tricksAt(st,s,pov);
      if(!st.B1[v]||st.B1[v].c!==o)continue;const vn=nm(st.B1,v,vic);
      const g=tr.filter(x=>x.id==="fork"&&x.targets.indexOf(v)>=0&&c===m.to)[0]||tr.filter(x=>x.id==="skewer"&&x.targets[0]===v&&x.by===c)[0]||tr.filter(x=>x.id==="discovered"&&x.by===c&&x.targets.indexOf(v)>=0)[0]
        ||tr.filter(x=>x.id==="pin"&&x.targets[0]===v)[0]||tr.filter(x=>x.id==="trapped"&&x.targets[0]===v)[0];
      if(g)return Object.assign({ply:j},g,g.show&&g.show.indexOf(v)<0?{text:m.san+" forks "+list(g.show.slice(0,2).concat(v).map(q=>nm(st.B1,q,vic)))+"."}:{});
      const inT=winnable(st.B1,o).filter(x=>x.sq===v)[0],before=winnable(st.B0,o).some(x=>x.sq===v);
      /* the guard is taken, or pulled away by a check or a capture they have to answer */
      if(m.captured&&!before&&E.m.to!==m.to&&attacksFrom(st.B0,m.to).indexOf(v)>=0)return{id:"removal",label:"The guard is taken",ply:j,targets:[v],guard:m.to,text:m.san+" takes "+vic+" "+NAME[m.captured]+", the guard of "+vn+"."};
      const a=steps[j+1];
      if(a&&a.m.color===o&&a.m.from!==v&&E.m.to!==m.to&&(st.check||(m.captured&&a.m.to===m.to))&&attacksFrom(a.B0,a.m.from).indexOf(v)>=0&&attacksFrom(a.B1,a.m.to).indexOf(v)<0&&!before)
        return{id:"deflection",label:"The guard is pulled away",ply:j,targets:[v],guard:a.m.from,text:m.san+" pulls "+vic+" "+NAME[a.m.piece]+" away from "+a.m.from+", where it guarded "+vn+"."};
      if(inT&&st.check&&c!==m.to)return{id:"tempo",label:"A check at the right moment",ply:j,targets:[v],text:m.san+" comes with check, so there is no time to save "+vn+"."};
      /* the piece that takes was already looking at it before this move (they were in check, say): the attack is older, look further back */
      const mine=attacksFrom(st.B1,m.to).indexOf(v)>=0;if(!mine&&st.B0[c]&&attacksFrom(st.B0,c).indexOf(v)>=0)continue;
      if(inT&&!before){const two=winnable(st.B1,o).filter(x=>x.t!=="p"||x.sq===v).sort((a,b)=>(b.sq===v)-(a.sq===v)||VAL[b.t]-VAL[a.t]).slice(0,3);
        if(two.length>=2)return{id:"twoThreats",label:"Two threats at once",ply:j,targets:two.map(x=>x.sq),text:m.san+" leaves "+(two.length===2?"two":"three")+" pieces under attack: "+list(two.map(x=>nm(st.B1,x.sq,vic)))+"."};
        return{id:"attack",label:"A piece under attack",ply:j,targets:[v],text:m.san+hitText(st,s,[{sq:v}],vic)+(st.check&&mine?" with check":"")+"."}}
    }
    return null;
  }
  /* the tricks in a whole line for side s (kept for the case trainer and the Moment Finder): the mate, and what each move proves */
  function motifsOf(fen,steps,s,pov){
    const M=[];
    steps.forEach((st,i)=>{if(st.m.color!==s)return;
      if(st.mate){M.push(Object.assign({ply:i},mateLook(st,pov)));return}
      if(st.m.promotion)M.push({id:"promotion",ply:i,label:"Promotion",text:"The pawn promotes with "+st.m.san+"."});
      tricksAt(st,s,pov).forEach(x=>M.push(Object.assign({ply:i},x)))});
    const e=story(steps,s,bal(parse(fen),s)).ply;if(e>=2){const x=motifFor(steps,s,e,pov);if(x&&/^(removal|deflection)$/.test(x.id))M.push(x)}
    return M;
  }
  /* older data knows only the first move of a line. A fork or skewer is then played out two moves further, and only when EVERY answer
     still loses something (checked move by move): the text says "For example", never "Stockfish's line". */
  function extend(fen,steps,s){
    if(steps.length!==1||steps[0].mate)return steps;
    const st=steps[0],o=other(s);if(!tricksAt(st,s,s).some(t=>/^(fork|skewer|discovered|trapped)$/.test(t.id)))return steps;
    let low=null;
    try{for(const m of new Chess(st.after).moves({verbose:true})){
      const a=playOn(st.after,{from:m.from,to:m.to,promotion:m.promotion||"q"});if(!a||a.mate)return steps;
      const w=winnable(parse(a.after),o).sort((p,q)=>q.gain-p.gain)[0],net=(w?w.gain:0)-(m.captured?VAL[m.captured]:0);
      if(net<1)return steps;if(!low||net<low.net)low={net:net,u:m.from+m.to+(m.promotion||""),t:w.by+w.sq}}}catch(e){return steps}
    if(!low)return steps;
    const u=st.m.from+st.m.to+(st.m.promotion||""),L=walk(fen,[u,low.u,low.t],3);if(L.length!==3)return steps;L.own=true;return L;
  }
  const dist=(a,b)=>Math.max(Math.abs(FILES.indexOf(a[0])-FILES.indexOf(b[0])),Math.abs(+a[1]-+b[1]));
  const backward=m=>m.piece!=="p"&&m.piece!=="k"&&(m.color==="w"?+m.to[1]<+m.from[1]:+m.to[1]>+m.from[1]);
  /* ---- words for the position before and after, from the engine's own numbers ---- */
  const word=v=>v>=900?"completely winning":v>=300?"winning":v>=150?"clearly better":v>=60?"a bit better":v>-60?"about equal":v>-150?"a bit worse":v>-300?"clearly worse":v>-900?"losing":"lost";
  function stateOf(b,a){if(b==null||a==null||b<=-9000)return"";const x=word(b),y=a<=-9000?"":word(a);return!y||x===y?"":"You were "+x+"; after this move you are "+y+"."}
  /* what their last move did: the new threat, the capture, the check; "attacks nothing" is exactly that: no mate in one, no capture that wins */
  function whyOf(r,B0,me,th,rs,R){
    const o=r.prevFen&&r.oppUci?moveFacts(r.prevFen,r.oppUci,me):null,inC=checked(B0,me);
    if(!o)return{o:null,text:inC?"You were in check.":th?"Their threat in this position: "+th.text+".":"No capture of theirs wins anything in this position."};
    const cap=o.captured?" took your "+NAME[o.captured]+" on "+o.to:"",was=()=>{try{const Bp=parse(r.prevFen);if(th.kind==="mate"){const t=playOn(r.prevFen,th.uci);return !!t&&t.mate}return winnable(Bp,me).some(x=>x.sq===th.sq)}catch(e){return false}};
    if(inC)return{o:o,fresh:true,text:o.san+(cap?cap+" and gives check.":" gives check.")};
    if(th){
      const fresh=!was(),lead=cap?o.san+cap+". ":"";
      if(th.kind==="mate")return{o:o,fresh:fresh,text:fresh?(cap?lead+"Now they threaten mate: ":o.san+" threatens mate: ")+th.san+".":lead+th.san+", mate, was already their threat before "+o.san+"."};
      const V=NAME[B0[th.sq].t]+" on "+th.sq,cheap=VAL[B0[th.by].t]<VAL[B0[th.sq].t]&&takersOf(put(B0,th.by,th.sq),th.sq,me).length?" for a "+NAME[B0[th.by].t]:"";
      return{o:o,fresh:fresh,text:!fresh?lead+"Your "+V+" was already under attack before "+o.san+": "+th.san+" would win it"+cheap+"."
        :th.by===o.to&&!cap?o.san+" attacks your "+V+": "+th.san+" would win it"+cheap+".":(lead||"After "+o.san+" ")+(lead?"Now ":"")+th.san+" would win your "+V+cheap+"."};
    }
    /* the move that punishes was already possible: say so instead of "nothing" */
    let poss="";if(R){const t=playOn(withSide(r.fen,other(me)),R.m.from+R.m.to+(R.m.promotion||""));if(t&&(t.check||t.m.captured)){const p0=playOn(r.prevFen,R.m.from+R.m.to+(R.m.promotion||""));if(!p0||p0.m.san!==t.m.san)poss=t.m.san}}
    return{o:o,fresh:false,text:o.san+(cap?cap+".":poss?" makes "+poss+" possible.":" attacks nothing you can lose at once.")+(cap&&poss?" Now "+poss+" is possible.":"")};
  }
  /* what the better move does: one or two proven facts */
  function purposeOf(x){
    const S=x.Bm;if(!S)return"";const m=S.m,bs=m.san,me=x.me,them=x.them,B0=x.B0,Bb=parse(S.after),F=[],risk=winnable(Bb,me),at=x.at,b1=x.best[1]||null,sub=()=>F.length?"It":bs;
    if(S.mate)return bs+" is checkmate.";
    if(x.sB.mate)return bs+" starts a forced mate: "+sanLine(x.best,x.best.length)+".";
    if(x.okB){
      const d=deal(x.best.slice(0,(x.sB.cut>=0?x.sB.cut:x.sB.ply)+1),me),w=forWhat(d.won,d.lost);
      if(x.sB.ply===0&&w)return bs+" wins "+w+".";
      const mo=motifFor(x.best,me,x.sB.ply,me);if(mo&&mo.ply===0)F.push(mo.text);
      F.push(sub()+" wins "+(w||"material")+": "+sanLine(x.best,(x.sB.cut>=0?x.sB.cut:x.sB.ply)+1)+".");return F.join(" ");
    }
    /* a piece given for a moment: it can be taken, and the line brings it back */
    if(b1&&b1.m.captured&&b1.m.to===m.to&&VAL[m.piece]-(m.captured?VAL[m.captured]:0)>=2&&x.sB.net>=0&&x.best.length>=3){
      const t=tricksAt(x.best[2],me,me).filter(q=>/^(fork|discovered|skewer)$/.test(q.id))[0];
      return bs+" gives your "+NAME[m.piece]+" for a moment: "+(t?"after "+b1.m.san+", "+t.text:"you get it back with "+sanLine(x.best,Math.min(6,x.best.length))+".")}
    if(b1&&b1.m.captured&&b1.m.to===m.to&&VAL[m.piece]-(m.captured?VAL[m.captured]:0)>=2&&x.best.length>=3)
      return bs+" gives your "+NAME[m.piece]+(m.captured?" for their "+NAME[m.captured]:"")+" on purpose. The line goes on "+sanLine(x.best.slice(1),Math.min(5,x.best.length-1))+".";
    const mine=x.best.filter(q=>q.m.color===me);
    if(x.known&&Math.abs(x.eb)<=30&&mine.length>=3&&mine.every(q=>q.check)&&Math.abs(settle(mine[mine.length-1],me))>=1)return bs+" starts a perpetual check: "+sanLine(x.best,Math.min(5,x.best.length))+". That is a draw.";
    if(x.cause==="allowedMate")F.push(x.known?bs+" stops the mate.":"");
    if(at&&B0[at.sq]&&B0[at.sq].c===me){
      const pn="your "+NAME[B0[at.sq].t],onSq=pn+" on "+at.sq;
      if(m.from===at.sq){if(!risk.some(z=>z.sq===m.to))F.push(sub()+(m.captured?" takes the "+NAME[m.captured]+" and brings "+pn+" out of danger.":winnable(B0,me).some(z=>z.sq===m.from)?" brings "+pn+" to safety.":" moves "+pn+" away first."))}
      else if(at.by&&m.to===at.by)F.push(sub()+" takes the attacker.");
      else if(!risk.some(z=>z.sq===at.sq)&&Bb[at.sq]){
        if(at.by&&(between(at.by,at.sq)||[]).indexOf(m.to)>=0)F.push(sub()+" closes the line to "+onSq+".");
        else if(attacksFrom(Bb,m.to).indexOf(at.sq)>=0)F.push(sub()+" guards "+onSq+".");
        else F.push("After "+bs+" "+onSq+" is safe.")}
    }
    else{const r0=winnable(B0,me);if(!checked(B0,me)&&r0.some(z=>z.sq===m.from)&&!risk.some(z=>z.sq===m.to))F.push(sub()+" brings your "+NAME[m.piece]+" on "+m.from+" to safety.")}
    const was={};winnable(B0,them).forEach(z=>{was[z.sq]=1});
    const T=S.check?[]:winnable(Bb,them).filter(z=>!was[z.sq]&&(z.gain>=2||z.t!=="p")).sort((a,b)=>VAL[b.t]-VAL[a.t]).slice(0,2);
    if(T.length)F.push(sub()+hitText(S,me,T,"their")+".");
    const rights=c=>c==="w"?/[KQ]/.test(String(x.fen).split(" ")[2]):/[kq]/.test(String(x.fen).split(" ")[2]);
    if(S.check&&!x.P.check)F.push(sub()+" comes with check"+(b1&&b1.m.piece==="k"&&rights(them)&&!/O-O/.test(b1.m.san)?", and their king loses the right to castle: "+b1.m.san+".":"."));
    /* the reply that hurt no longer works */
    if(F.length<2&&x.R&&!S.check){const q=playOn(S.after,x.R.m.from+x.R.m.to+(x.R.m.promotion||""));
      if(!q)F.push(sub()+" stops "+x.R.m.san+".");else if(x.R.check&&!q.check)F.push("After "+bs+", "+q.m.san+" is no longer a check.");
      else if(!q.mate){
        const N=parse(q.after),to=x.R.m.to,big=B=>winnable(B,me).filter(z=>VAL[z.t]>=3),lost=!checked(N,me)&&to!==x.P.m.to&&(q.m.captured||"")===(x.R.m.captured||"")&&winnable(N,them).filter(z=>z.sq===to&&z.gain>(q.m.captured?VAL[q.m.captured]:0))[0],
          stuck=!x.R.check&&!q.check&&!x.R.m.captured&&big(x.R.B1).filter(z=>attacksFrom(x.R.B1,to).indexOf(z.sq)>=0&&noWay(x.R.B1,z.sq)&&z.sq!==x.P.m.to&&N[z.sq]&&N[z.sq].t===z.t&&!noWay(N,z.sq))[0],safe=!checked(N,me)&&!x.R.m.captured&&big(x.R.B1).filter(z=>z.sq!==x.P.m.to&&attacksFrom(x.R.B1,to).indexOf(z.sq)>=0&&N[z.sq]&&N[z.sq].t===z.t&&!winnable(N,me).some(w=>w.sq===z.sq))[0];
        if(lost)F.push("After "+bs+", "+q.m.san+" just loses the "+NAME[q.m.promotion||q.m.piece]+".");   /* the same reply is a mistake now */
        else if(safe)F.push("After "+bs+", "+q.m.san+" no longer wins your "+NAME[safe.t]+" on "+safe.sq+".");
        else if(stuck)F.push("After "+bs+", your "+NAME[stuck.t]+" on "+stuck.sq+" has a safe square again when they play "+q.m.san+".")}}
    if(/O-O/.test(bs))F.push(sub()+" brings your king out of the centre.");
    else if(!F.filter(Boolean).length){
      const full=+String(x.fen).split(" ")[5]||1,home=me==="w"?"1":"8",major=Object.keys(B0).filter(q=>/[nbrq]/.test(B0[q].t)).reduce((t,q)=>t+VAL[B0[q].t],0);
      const cen=q=>Math.max(Math.abs(FILES.indexOf(q[0])-3.5),Math.abs(+q[1]-4.5)),re=b1&&b1.m.captured&&b1.m.to===m.to;
      if(m.captured&&x.oppTo===m.to)F.push(bs+" takes back on "+m.to+".");
      else if(m.captured)F.push(re?bs+" trades "+(m.piece===m.captured?NAME[m.piece]+"s":"your "+NAME[m.piece]+" for their "+NAME[m.captured])+".":bs+" takes their "+NAME[m.captured]+" on "+m.to+".");
      else if(checked(B0,me))F.push(bs+" gets out of the check.");
      else if(m.piece==="p"&&passed(Bb,m.to))F.push(bs+(passed(B0,m.from)?" pushes your passed pawn.":" makes a passed pawn."));
      else if(/[nb]/.test(m.piece)&&m.from[1]===home&&full<=20)F.push(bs+" develops your "+NAME[m.piece]+".");
      else if(m.piece==="k"&&major<=26&&cen(m.to)<cen(m.from))F.push(bs+" brings your king closer to the centre, where it fights in the endgame.");
      else if(m.piece==="r"&&!Object.keys(Bb).some(q=>q[0]===m.to[0]&&Bb[q].t==="p")&&m.from[0]!==m.to[0])F.push(bs+" puts your rook on the open "+m.to[0]+"-file.");
      else if(/[nbr]/.test(m.piece)){const a=mobility(x.fen,m.from),b=mobility(S.after,m.to);if(b>=a+3)F.push(bs+" takes your "+NAME[m.piece]+" from "+a+" to "+b+" squares.")}
    }
    if(!F.filter(Boolean).length&&x.P.m.to===m.to&&x.P.m.piece===m.piece&&x.P.m.from!==m.from)F.push(bs+" goes to the same square with the other "+NAME[m.piece]+" and leaves your "+NAME[m.piece]+" on "+x.P.m.from+" where it is.");
    if(!F.filter(Boolean).length&&!risk.length&&winnable(x.R?x.R.B0:x.B1,me).length)F.push("After "+bs+" they can take nothing of yours.");
    return F.filter(Boolean).slice(0,2).join(" ");
  }
  /* no material and no mate in the lines: what really changed, only facts of these two positions */
  function quietOf(x){
    const F=[],P=x.P,R=x.R,Bm=x.Bm,me=x.me,them=x.them,B0=x.B0,B1=x.B1,ps=P.m.san,fen=x.fen,full=+String(fen).split(" ")[5]||1,home=me==="w"?"1":"8";
    const push=(k,t,label,wp,ask)=>F.push({k:k,t:t,label:label,wp:wp,ask:ask});
    const fk=R?tricksAt(R,them,me).filter(t=>t.id==="fork")[0]:null;
    if(fk&&!(R.m.captured&&!R.check&&!fk.real))push("reply",fk.text,fk.label,R.check?"Before a quiet move, I look at their checks.":"Before a quiet move, I ask which reply of theirs comes with a threat.",(R.check?"which checks do they have after it? ":"which of their moves attacks two things? ")+R.m.san+(R.check?" is one":" does"));
    else if(R&&x.ref[1]&&x.ref[1].m.to===R.m.to&&x.ref[1].m.captured&&VAL[R.m.piece]-(R.m.captured?VAL[R.m.captured]:0)>=2&&takersOf(R.B1,R.m.to,me).length)
      push("reply",R.m.san+" gives up a "+NAME[R.m.piece]+(R.m.captured?" for a "+NAME[R.m.captured]:"")+(R.check?" with check":"")+", and it works: "+sanLine(x.ref.slice(1),Math.min(3,x.ref.length-1))+".","A sacrifice that works","When they can give a piece near my king, I calculate it.","what if they give up a piece? "+R.m.san);
    else if(R&&R.m.captured&&!R.check&&B1[R.m.to]){const a=x.ref[1],bk=a&&a.m.captured&&a.m.to===R.m.to,V=NAME[R.m.captured]+" on "+R.m.to;
      push("reply",R.m.san+" takes your "+V+(bk?(VAL[R.m.captured]-VAL[R.m.piece]>=2?"; you take back, but that is a "+NAME[R.m.captured]+" for a "+NAME[R.m.piece]+".":"; you take back."):x.sR.net<1&&x.ref.length>=2?"; you win it back later in the line, but they get the better position.":"."),"Their capture comes first","Before a quiet move, I look at their captures.","which captures do they have after it? "+R.m.san+" is one")}
    else if(R&&!R.check){
      const mt=threatOf(R.after,them);const old=winnable(B1,me).map(z=>z.sq);
      if(mt&&mt.kind==="mate")push("reply",R.m.san+" threatens mate: "+mt.san+".","Their reply threatens mate","Before a quiet move, I ask which reply of theirs comes with a threat.","which of their moves would threaten something? "+R.m.san+" does");
      else{const t=winnable(R.B1,me).filter(z=>old.indexOf(z.sq)<0&&(z.gain>=2||z.t!=="p")).sort((a,b)=>VAL[b.t]-VAL[a.t])[0];
        if(t)push("reply",R.m.san+hitText(R,them,[t],"your")+", so you have to react.","Their reply gains time","Before a quiet move, I ask which reply of theirs comes with a threat.","which of their moves attacks something of yours? "+R.m.san+" does")}
    }else if(R&&R.check)push("reply",R.m.san+(R.m.captured&&B1[R.m.to]?" takes your "+NAME[R.m.captured]+" on "+R.m.to+" with check.":" comes with check, so they choose what happens next."),"Their reply is a check","Before a quiet move, I look at their checks.","which checks do they have after it? "+R.m.san+" is one");
    /* the better move came with a threat or a check: time that the played move gave away */
    if(Bm&&!P.check){const Bb=parse(Bm.after),had=winnable(B0,them).map(z=>z.sq),mv=winnable(B1,them).map(z=>z.sq),t=Bm.check?null:winnable(Bb,them).filter(z=>z.by===Bm.m.to&&z.t!=="p"&&had.indexOf(z.sq)<0&&mv.indexOf(z.sq)<0).sort((a,b)=>VAL[b.t]-VAL[a.t])[0];
      if(t)push("tempo",Bm.m.san+" attacks "+nm(Bb,t.sq,"their")+", so they have to react first. "+ps+" does not use that.","A move with a threat was there","In quiet positions, I look for the move that also attacks something.","which of my moves attacks something? "+Bm.m.san+" does")}
    const rights=String(fen).split(" ")[2]||"",after=String(P.after).split(" ")[2]||"",mineR=s=>me==="w"?/[KQ]/.test(s):/[kq]/.test(s),queens=Object.keys(B1).some(q=>B1[q].t==="q"&&B1[q].c===them);
    if(mineR(rights)&&!mineR(after)&&!/O-O/.test(ps)&&queens)push("castle",ps+" gives up castling.","The king stays in the centre","In the opening I castle before I start anything else.","can I still castle after this move?");
    const ks=kingSq(B1,me),kf=FILES.indexOf(ks[0]);
    if(P.m.piece==="p"&&queens&&ks[1]===home&&(kf>=5||kf<=2)&&Math.abs(kf-FILES.indexOf(P.m.from[0]))<=1&&(me==="w"?+P.m.from[1]<=3:+P.m.from[1]>=6))push("shield",ps+" moves a pawn away from your own king.","A pawn in front of your king","I leave the pawns in front of my king alone unless I have to.","what does this pawn protect?");
    /* a file without pawns, their rook or queen on it, my king on it or next to it: only when the line after the move opens it and the better line does not */
    const fileHit=L=>{if(!queens)return null;for(let i=0;i<Math.min(7,L.length);i++){const B=L[i].B1,k=kingSq(B,me);if(checked(B,me)&&L[i].m.color===me)continue;
      const q=Object.keys(B).filter(z=>B[z].c===them&&/[rq]/.test(B[z].t)&&Math.abs(FILES.indexOf(z[0])-FILES.indexOf(k[0]))<=1&&!Object.keys(B).some(w=>w[0]===z[0]&&B[w].t==="p")&&Object.keys(B0).some(w=>w[0]===z[0]&&B0[w].t==="p"&&B0[w].c===me)).sort((a,b)=>(b[0]===k[0])-(a[0]===k[0]))[0];
      /* far enough to be a file and not a check from next door, not their first move with check, and the piece stays: a trade of queens is another story */
      if(q&&Math.abs(+q[1]-+k[1])>=3&&!(i===0&&L[0].check)&&!L.slice(i+1).some(z=>z.m.color===me&&z.m.captured&&z.m.to===q)&&!(B[q].t==="q"&&L.slice(i+1).some(z=>z.m.color===them&&z.m.piece==="q"&&z.m.captured==="q")))return{f:q[0],q:q,t:B[q].t,k:k}}return null};
    const fh=fileHit(x.ref);if(fh&&!fileHit(x.best))push("openfile","In Stockfish's line the "+fh.f+"-file opens: their "+NAME[fh.t]+" stands on "+fh.q+", your king on "+fh.k+".","A file opens to your king","Before a pawn near my king is traded, I ask whose rook gets the open file.","which file opens next to my king? The "+fh.f+"-file");
    const pf=(B,c)=>{const o={};Object.keys(B).forEach(q=>{if(B[q].t==="p"&&B[q].c===c)o[q[0]]=(o[q[0]]||0)+1});return o},p0=pf(B0,me),p1=pf(B1,me);
    const gone=R&&R.m.captured&&R.m.to===P.m.to;
    if(!gone)Object.keys(p1).forEach(f=>{const i=FILES.indexOf(f),iso=o=>!(o[FILES[i-1]]||o[FILES[i+1]]);
      if(p1[f]>=2&&(p0[f]||0)<p1[f])push("doubled",ps+" doubles your pawns on the "+f+"-file.","Doubled pawns","Before a pawn takes, I ask whether a piece can take instead.","what does this do to my pawns?");
      else if(P.m.piece==="p"&&iso(p1)&&!(p0[f]&&iso(p0)))push("isolated",ps+" leaves your "+f+"-pawn without a neighbour: no pawn can guard it any more.","An isolated pawn","Before a pawn trade, I check which of my pawns will stand alone.","which of my pawns stands alone after this?")});
    const undev=Object.keys(B0).filter(q=>B0[q].c===me&&/[nb]/.test(B0[q].t)&&q[1]===home).length,devel=S=>S&&(/O-O/.test(S.m.san)||(/[nb]/.test(S.m.piece)&&S.m.from[1]===home));
    if(full<=12&&undev>=2&&!devel(P)){
      if(P.m.piece==="q")push("earlyq",ps+" moves the queen while "+undev+" of your knights and bishops are still at home.","The queen comes out early","In the first ten moves I bring out knights and bishops before the queen.","which piece is still at home?");
      else if(devel(Bm)&&!P.m.captured)push("develop",ps+" brings no new piece into the game, with "+undev+" knights and bishops still at home.","Pieces still at home","In the opening I count my pieces still at home before every move.","which piece is still at home?")}
    const endR=x.ref.length?String(x.ref[x.ref.length-1].after).split(" ")[2]||"":after,endB=x.best.length?String(x.best[x.best.length-1].after).split(" ")[2]||"":"",cs=l=>l.some(q=>q.m.color===me&&/O-O/.test(q.m.san)),kmv=x.ref.filter(q=>q.m.color===me&&q.m.piece==="k")[0];
    if(queens&&mineR(after)&&!mineR(endR)&&!cs(x.ref)&&kmv&&(mineR(endB)||cs(x.best)||/O-O/.test(ps)))push("castle","In Stockfish's line your king has to move ("+kmv.m.san+") and can no longer castle.","The king stays in the centre","In the opening I castle before I start anything else.","can they force my king to move after this?");
    const chk=x.ref.filter(q=>q.m.color===them&&q.check).length;
    if(chk>=3)push("chased","In Stockfish's line they give check "+chk+" times: your king gets no rest.","Your king gets chased","Before a quiet move, I look at their checks.","which checks do they have after it?"+(R&&R.check?" "+R.m.san+" is one":""));
    /* the end of the line after the move: a passed pawn or a king that is pulled out, only when the better line does not have it */
    const e1=x.ref.length>=3?x.ref[x.ref.length-1].B1:null,e2=x.best.length>=3?x.best[x.best.length-1].B1:null;
    if(e1&&e2){
      const far=q=>them==="w"?+q[1]>=5:+q[1]<=4,pp=B=>Object.keys(B).filter(q=>B[q].t==="p"&&B[q].c===them&&far(q)&&passed(B,q)),a=pp(e1),b=pp(e2),a0=pp(B0);
      if(a.length>b.length&&a.length>a0.length){const n=a.filter(q=>a0.indexOf(q)<0)[0];if(n)push("passer","In Stockfish's line they get a passed pawn on "+n+".","A passed pawn for them","I ask which pawn trade gives them a free pawn.","which pawn of theirs can run after this?")}
      const k1=kingSq(e1,me),k2=kingSq(e2,me),k0=kingSq(B1,me);
      if(queens&&k0[1]===home&&k1[1]!==home&&k2[1]===home&&Math.abs(+k1[1]-+home)>=1)push("kingout","In Stockfish's line your king is pulled out to "+k1+".","Your king is pulled out","I look at their checks before I let go of the piece.","where does my king end up after their checks?");
    }
    const cen=q=>Math.max(Math.abs(FILES.indexOf(q[0])-3.5),Math.abs(+q[1]-4.5)),major=Object.keys(B0).filter(q=>/[nbrq]/.test(B0[q].t)).reduce((t,q)=>t+VAL[B0[q].t],0);
    if(major<=26&&Bm&&Bm.m.piece==="k"&&P.m.piece==="k"&&cen(Bm.m.to)<cen(P.m.to))push("kingact",ps+" takes your king further from the centre than "+Bm.m.san+".","The king is a fighting piece","In the endgame I ask every move: can my king come closer?","where is my king needed?");
    if(Bm&&major<=26&&Bm.m.piece==="r"){const B2=parse(Bm.after),pq=Object.keys(B2).filter(q=>B2[q].t==="p"&&passed(B2,q)&&q[0]===Bm.m.to[0]);if(pq.length)push("rookpass",Bm.m.san+" puts the rook on the file of the passed pawn on "+pq[0]+", "+ps+" does not.","The rook and the passed pawn","In rook endgames I put my rook on the file of the passed pawn.","is there a passed pawn my rook should stand behind or in front of?")}
    return F;
  }
  /* why it is easy to miss: a fact about the key move, or nothing */
  function missOf(x,c){
    const R=x.R,B=x.best[0],ps=x.P.m.san;
    if(/^(missedTactic|missedMate)$/.test(c.id)){
      if(!B)return null;const m=B.m,bs=m.san;
      if(B.mate)return{id:"ownMate",label:"Your own checks",text:bs+" was mate.",habit:"Start every move with your own checks, the most forcing first."};
      if(m.piece!=="p"&&!B.mate&&swap(B.B1,m.to,x.them)>=2)return{id:"sacrifice",label:"A move that gives material first",text:bs+" can be taken, and it still works: the point comes a move later.",habit:"Look at moves that give something when their king or a piece is exposed."};
      if(backward(m))return{id:"ownBackward",label:"A backward move",text:bs+" goes backwards: those are the moves we look at last.",habit:"Include backward moves in your list."};
      if(!B.check&&!m.captured)return{id:"ownThreat",label:"No check, no capture",text:bs+" is no check and no capture: it wins because of what it attacks.",habit:"After checks and captures, list the moves that attack something."};
      return null}
    if(!R)return null;const m=R.m,rs=m.san;
    if(x.P.m.captured&&m.to!==x.P.m.to&&takersOf(x.B1,x.P.m.to,x.them).length&&(R.check||(m.captured&&VAL[m.captured]>=3)))
      return{id:"intermezzo",label:"They do not have to take back",text:"After "+ps+" they do not take back: "+rs+" comes first"+(R.check?", with check":"")+".",habit:"After every capture, ask: do they have to take back, or is there a check or a bigger capture first?"};
    const fp=xray(R.B0,x.me).filter(t=>t.front===m.from&&R.B0[t.behind].t!=="k"&&VAL[R.B0[t.behind].t]>VAL[R.B0[m.from].t]&&VAL[R.B0[t.behind].t]>=5&&attacksFrom(R.B1,m.to).indexOf(t.by)<0&&m.to!==t.by)[0];
    if(fp&&(between(fp.by,fp.behind)||[]).indexOf(m.to)<0)return{id:"fakePin",label:"A pin that was not a real pin",text:"Their "+NAME[m.piece]+" on "+m.from+" was pinned to the "+NAME[R.B0[fp.behind].t]+", not to the king, so it could still move: "+rs+".",habit:"Before you rely on a pin, ask: is it pinned to the king? If not, check what happens when it moves anyway."};
    if(/^(hanging|badTrade)$/.test(c.id)&&c.ply===0)return null;
    if(c.id==="positional"||c.id==="ignoredThreat"&&x.oppTo===m.from)return null;   /* the piece that had just moved there: nothing hidden about it */
    if(backward(m))return{id:"backward",label:"A backward move",text:rs+" goes backwards: those are the moves we look at last.",habit:"When you check their replies, include the moves that go backwards."};
    if(/[bqr]/.test(m.piece)&&dist(m.from,m.to)>=5)return{id:"long",label:"A long-range move",text:"Their "+NAME[m.piece]+" comes from "+m.from+", "+dist(m.from,m.to)+" squares away.",habit:"Before you move, follow every open line of their bishops, rooks and queen to the end."};
    if(!R.check&&!m.captured&&c.ply!==0)return{id:"quiet",label:"A quiet move",text:rs+" is no check and no capture, so a scan of their checks and captures does not find it.",habit:"After their checks and captures, ask one more question: which quiet move of theirs makes a new threat?"};
    if(c.ply>=4)return{id:"late",label:"The point comes later",text:"The loss comes on move "+(Math.floor(c.ply/2)+1)+" of the line, not at once.",habit:"When their reply is a check or a capture, calculate one move further."};
    return null;
  }
  const TRAIN={fork:"fork",doubleAttack:"fork",twoThreats:"fork",pin:"pin",skewer:"skewer",discovered:"discoveredAttack",removal:"capturingDefender",deflection:"deflection",intermezzo:"intermezzo",counter:"intermezzo",tempo:"intermezzo",
    trapped:"trappedPiece",promotion:"promotion",backRank:"backRankMate",smothered:"smotheredMate",missedMate:"mateIn1",blocker:"xRayAttack",hanging:"hangingPiece",badTrade:"hangingPiece",leftDefence:"hangingPiece",ignoredThreat:"hangingPiece",attack:"hangingPiece",missedTactic:"hangingPiece"};
  const TRAIN_LABEL={fork:"Fork",pin:"Pin",skewer:"Skewer",discoveredAttack:"Discovered attack",capturingDefender:"Capturing the defender",deflection:"Deflection",
    intermezzo:"In-between move",trappedPiece:"Trapped piece",promotion:"Promotion",backRankMate:"Back-rank mate",smotheredMate:"Smothered mate",mateIn1:"Mate in 1",mateIn2:"Mate in 2",mate:"Checkmate",
    quietMove:"Quiet move",xRayAttack:"X-ray attack",hangingPiece:"Hanging piece",pawnEndgame:"Pawn endgame",rookEndgame:"Rook endgame",advancedPawn:"Advanced pawn",opening:"Opening",castling:"Castling"};
  /* this player's own history of causes (Trim reviews of their own games only) */
  const MEM="lc83-brain";
  function remember(d,id){
    if(!d||!id)return;const m=rd(MEM,{})||{},it=m.items||{};if(it[id])return;
    it[id]={t:Date.now(),c:d.id,b:d.blind?d.blind.id:"",m:(d.motifs||[]).map(x=>x.id).slice(0,3)};
    const ks=Object.keys(it).sort((a,b)=>it[a].t-it[b].t);while(ks.length>300)delete it[ks.shift()];
    m.items=it;wr(MEM,m);
  }
  function patternOf(d,id){
    try{const it=(rd(MEM,{})||{}).items||{},ks=Object.keys(it).filter(k=>k!==id&&Date.now()-it[k].t<60*864e5);if(ks.length<3||d.id==="positional")return"";
      const n=ks.filter(k=>it[k].c===d.id).length;if(n>=2)return"“"+d.tag+"”: "+(n+1)+" of your last "+(ks.length+1)+" reviewed mistakes. That is a pattern, so it is your training.";
    }catch(e){}
    return"";
  }
  /* what each cause is called, its Working Point (the rule), the MSPC letter and the short tag */
  const CAUSE={
    allowedMate:["C","Allowed mate","Before I let go of the piece, I look at every check they have."],
    missedMate:["P","Missed mate","Every move starts with my own checks."],
    ignoredThreat:["M","Ignored their threat","After every move of theirs, I name their threat before I think about my own plan."],
    hanging:["C","Hanging piece","Before I put a piece on a square, I check which of their pieces can take there."],
    badTrade:["C","Bad trade","Before I take, I count the trade to the end: what do I give, what do I get?"],
    leftDefence:["S","Guard left","Before I move a piece, I name what it guards."],
    blocker:["C","Opened a line","Before a piece leaves its square, I check what it was shielding."],
    opened:["S","Left something loose","After my move, I check which of my pieces nothing guards any more."],
    counter:["C","In-between check","When I plan a capture, I check whether they have a check first."],
    fork:["C","Allowed fork","After my move, I look for one move of theirs that hits two of my pieces."],
    twoThreats:["C","Two threats at once","After my move, I count how many of my pieces are under attack."],
    pin:["C","Allowed pin","Before I move, I check which of my pieces stand on one line with my king."],
    skewer:["C","Allowed skewer","Before I move, I check which of my big pieces stand on one line with another piece."],
    discovered:["C","Discovered attack","When their piece stands in front of their bishop, rook or queen, I ask what happens when it moves."],
    removal:["C","Guard taken","I name which piece does the guarding, and what happens if they take it."],
    deflection:["C","Guard pulled away","I name which of my pieces does two jobs at once."],
    tempo:["C","Check with a point","I play through their checks first and ask what else each check attacks."],
    trapped:["S","Trapped piece","Before I put a piece on a square, I count its way back out."],
    promotion:["S","Pawn gets through","I count how many moves their passed pawn needs, and who stops it."],
    attack:["S","Piece under attack","After my move, I ask which of my pieces they can attack next, and where it goes."],
    forced:["C","Forced line","When their reply is a check or a capture, I calculate one move further."],
    missedTactic:["P","Missed win","Before a quiet move, I list my checks, my captures and my threats."],
    positional:["S","Quiet mistake","In quiet positions, I compare two candidate moves and their best answer before I play."]};
  /* an item of LC42's list (played {from,to}, before / after in centipawns from the mover's side) as the input of diagnose() */
  const item=(x,color)=>Object.assign({},x,{color:color||String(x&&x.fen||"").split(" ")[1]||"w",evBefore:x&&x.before!=null?x.before:null,evAfter:x&&x.after!=null?x.after:null});
  const QTAG={castle:"King safety",openfile:"King safety",shield:"King safety",kingout:"King safety",chased:"King safety",doubled:"Pawn structure",isolated:"Pawn structure",develop:"Development",earlyq:"Development",tempo:"Missed a threat",reply:"Their move with a point",passer:"Passed pawn",kingact:"King activity",rookpass:"Rook activity"};
  function diagnose(r){
    try{
      const fen=r.fen,me=r.color||(String(fen).split(" ")[1]||"w"),them=other(me);
      const pu=r.played&&r.played.from?{from:r.played.from,to:r.played.to,promotion:r.played.promotion||"q"}:r.playedUci;
      const P=pu?playOn(fen,pu):null;if(!P||P.m.color!==me)return null;
      const line=(pv,u)=>{const a=PV(pv);return a.length&&(!u||a[0].slice(0,4)===String(u).slice(0,4))?a:PV(null,u)};
      const B0=parse(fen),B1=parse(P.after),b0=bal(B0,me),ref=extend(P.after,walk(P.after,line(r.replyPv,r.replyUci),12),them),best=extend(fen,walk(fen,line(r.bestPv,r.bestUci),12),me);
      /* "Nxd5" and then "Nxd5": theirs gets its move number, so a sentence is never about the wrong move */
      const full=+String(fen).split(" ")[5]||1,same=z=>z&&(z===P.m.san||best[0]&&z===best[0].m.san);
      if(ref[0]&&same(ref[0].m.san))ref[0].m=Object.assign({},ref[0].m,{raw:ref[0].m.san,san:(me==="w"?full+"...":full+1+".")+ref[0].m.san});
      const R=ref[0]||null,Bm=best[0]||null,sR=story(ref,them,-b0),sB=story(best,me,b0);
      /* their first move simply takes a piece and keeps it: that is the story, whatever the line does five moves later */
      if(R&&R.m.captured&&sR.ply>0&&sR.net>=1&&B1[R.m.to]&&VAL[R.m.captured]>=3&&gainOf(B1,R.m.from,R.m.to)>=Math.min(2,sR.net)){
        let c0=0;while(ref[c0+1]&&ref[c0+1].m.captured&&ref[c0+1].m.to===R.m.to)c0++;   /* counted to the end of the exchange on that square */
        const q0=deal(ref.slice(0,c0+1),me,P.m.captured);if(q0.net<=-1){sR.ply=0;sR.cut=c0}}
      const num=v=>v===null||v===undefined||v===""||!isFinite(+v)?null:+v,eb=num(r.evBefore),ea=num(r.evAfter),known=eb!==null&&ea!==null,drop=known?(eb-ea)/100:99;
      const rm=num(r.replyMate),theyMate=sR.mate||(rm!==null&&rm!==0&&(me==="w"?rm<0:rm>0)?Math.abs(rm):0)||(known&&ea<=-9000&&eb>-9000?-1:0),iMate=sB.mate||(known&&eb>=9000&&ea<9000?-1:0);
      /* the engine's numbers have to agree with the count: a piece that "falls" while the evaluation hardly moves is no cause */
      const proof=(n,far)=>known?drop>=0.4*Math.min(9,n)||(drop>=1&&far):sR.net+sB.net>=1;
      let th=null;
      if(r.threatUci&&!checked(B0,me)){const t=playOn(withSide(fen,them),r.threatUci);
        if(t&&t.mate)th={uci:String(r.threatUci).slice(0,4),san:t.m.san,kind:"mate",text:t.m.san+" would be checkmate"}}
      if(!th)th=threatOf(fen,them,1);
      const Y=whyOf(r,B0,me,th,R?R.m.san:"",R),opp=Y.o,ps=P.m.san,bs=Bm?Bm.m.san:"",rs=R?R.m.san:"",mover=NAME[P.m.piece];
      const x={fen:fen,me:me,them:them,B0:B0,B1:B1,P:P,R:R,Bm:Bm,ref:ref,best:best,sR:sR,sB:sB,oppTo:r.oppUci?String(r.oppUci).slice(2,4):"",at:null};
      const c={id:"positional",ply:sR.ply,text:"",label:"",say:"",ask:"",facts:[]};
      const lost=deal(sR.cut>=0?ref.slice(0,sR.cut+1):ref,me,P.m.captured),costTxt=(d=>{const w=forWhat(d.lost,d.won);return w&&d.net<0?"That costs you "+w+".":""})(lost);
      const nCut=sR.cut>=0?sR.cut+1:Math.min(ref.length,6),line1=sanLine(ref,nCut);
      /* a pawn that falls four moves later is no lesson for a human: then the quiet facts speak and the late loss is one sentence */
      const deep=z=>z.ply>=6||(z.ply>=4&&z.net<=1),okR0=sR.ply>=0&&sR.net>=1&&proof(sR.net,ea<=-250),okB0=sB.ply>=0&&sB.net>=1&&proof(sB.net,eb>=250);
      /* unless ONE thing at the start causes it: a fork, a trapped piece, two pieces under attack, or their check in between your capture */
      const clear=(L,s,z)=>{const E=L[z.ply],V=E&&(E.m.promotion?"q":E.m.captured);if(!V||V==="p"||z.ply>8)return false;const mo=motifFor(L,s,z.ply,me);return !!mo&&mo.ply<=2&&/^(fork|skewer|trapped|discovered|removal|twoThreats|pin)$/.test(mo.id)};
      const ctr=(()=>{for(let i=2;i<=sR.ply;i++){const a=ref[i],b=ref[i-1];if(a.m.color===them&&a.check&&b.m.color===me&&b.m.captured&&VAL[b.m.captured]>=3&&a.m.to!==b.m.to&&bal(b.B1,me)-b0>=1)return i}return 0})();
      /* a new queen decides the game, however long the pawn walks */
      const queens=(L,z,v)=>known&&v>=250&&z.ply<=10&&!!L[z.ply].m.promotion;
      const okR=okR0&&(!deep(sR)||(ctr===2&&sR.ply<=8)||clear(ref,them,sR)||queens(ref,sR,-ea)),okB=okB0&&(!deep(sB)||clear(best,me,sB)||queens(best,sB,eb));
      /* "they play Ka7 and four moves later you lose a pawn" teaches nothing: a cause needs a capture, a check, a new attack or a real trick at the
         start of the line. Without one the quiet facts speak, and the loss is one sentence (it also made the verdict depend on a few milliseconds). */
      const force=z=>!!z&&!!(z.check||z.m.captured||z.m.promotion),opens=!!R&&/[brq]/.test(R.m.piece)&&(between(R.m.from,R.m.to)||[]).indexOf(P.m.from)>=0;
      const aims=z=>winnable(z.B1,other(z.m.color)).some(w=>!winnable(z.B0,other(z.m.color)).some(q=>q.sq===w.sq));
      const useR=okR&&!(sR.ply>=2&&!ctr&&!opens&&!force(R)&&!aims(R)&&!motifFor(ref,them,sR.ply,me));
      const useB=okB&&!(sB.ply>=2&&sB.net<3&&!force(Bm)&&!best[sB.ply].m.promotion&&!(q=>q&&q.ply===0)(motifFor(best,me,sB.ply,me)));
      /* you were winning, Stockfish's line is a run of checks and captures, and nothing is won in it yet: that is no quiet moment */
      const mineB=best.filter(z=>z.m.color===me).slice(0,4),storm=known&&eb>=300&&drop>=2&&force(Bm)&&mineB.length>=3&&mineB.filter(force).length>=2&&mineB.some(z=>z.check);
      if(theyMate&&R){
        /* ---- their mate ---- */
        c.id="allowedMate";const n=theyMate>0?theyMate:0;
        const n0=!checked(B0,me)?playOn(withSide(fen,them),R.m.from+R.m.to+(R.m.promotion||"")):null,wasMate=!!(R.mate&&n0&&n0.mate),gd=attacksFrom(B0,P.m.from).indexOf(R.m.to)>=0&&attacksFrom(B1,P.m.to).indexOf(R.m.to)<0&&P.m.to!==R.m.to,op=(between(R.m.from,R.m.to)||[]).indexOf(P.m.from)>=0&&/[brq]/.test(R.m.piece);
        const cause=R.mate&&wasMate?(opp&&Y.fresh?opp.san+" threatened mate, and "+ps+" does not stop it: "+rs+".":"The mate was already threatened. "+ps+" does not stop it: "+rs+"."):R.mate&&gd?"Your "+mover+" on "+P.m.from+" guarded "+R.m.to+". "+ps+" takes that guard away, and "+rs+" is mate.":R.mate&&op?"Your "+mover+" on "+P.m.from+" blocked the line. "+ps+" opens it, and "+rs+" is mate.":"";
        if(R.mate&&wasMate)c.k="M";
        if(R.mate){const mk=mateLook(R,me),kk=kingSq(R.B1,me),g=Object.keys(R.B1).filter(q=>R.B1[q].c===them&&q!==R.m.to&&attacksFrom(R.B1,q).indexOf(R.m.to)>=0)[0];
          c.text=(cause||ps+" allows "+rs+": checkmate.")+(mk.id!=="mateNet"?" "+mk.text.replace(/^[^:]*: /,"").replace(/^./,q=>q.toUpperCase()):zone(kk).indexOf(R.m.to)>=0&&g?" Your king cannot take the "+NAME[R.B1[R.m.to].t]+" on "+R.m.to+": their "+NAME[R.B1[g].t]+" on "+g+" covers it.":"")}
        else{const fm=" allows a forced mate"+(n?" in "+n:""),ln=sR.mate?": "+sanLine(ref,ref.length)+".":".";   /* what your move opened or let go of, when their first move needs exactly that */
          c.text=op?"Your "+mover+" on "+P.m.from+" blocked the line of their "+NAME[R.m.piece]+" on "+R.m.from+". "+ps+" opens it and"+fm+(sR.mate?ln:", starting with "+rs+".")
            :gd&&R.m.captured?"Your "+mover+" on "+P.m.from+" guarded "+R.m.to+". "+ps+" takes that guard away and"+fm+(sR.mate?ln:", starting with "+rs+"."):ps+fm+". It starts with "+rs+ln}
        const mk=ref.length&&ref[ref.length-1].mate?mateLook(ref[ref.length-1],me):null;c.motif=mk&&mk.id!=="mateNet"?mk:null;
        c.label=mk&&mk.id==="backRank"?"A back rank with no way out":"Your king is in danger";c.say=rs+(R.mate?" is mate":R.check?" comes with check and leads to mate":" is quiet, and it leads to mate")+".";
        if(c.k!=="M"&&!R.check)c.wp="Before I let go of the piece, I ask what their queen and rooks can do next to my king, also without a check.";   /* the mate starts with a quiet move: "look at every check" would not have found it */
        c.ask=(c.k==="M"?"what does their last move threaten? "+rs:R.check?"which checks do they have after "+ps+"? "+rs+" is one of them":"what do they threaten after "+ps+"? "+rs+" starts a mate");
      }else if(iMate&&Bm){
        /* ---- my mate ---- */
        c.id="missedMate";c.ply=0;const n=iMate>0?iMate:0;
        c.text=Bm.mate?"You had checkmate: "+bs+".":"You had a forced mate"+(n?" in "+n:"")+", starting with "+bs+(sB.mate?": "+sanLine(best,best.length)+".":".");
        const mk=best[best.length-1].mate?mateLook(best[best.length-1],me):null;c.motif=mk&&mk.id!=="mateNet"?mk:null;
        c.label="Their king has no way out";c.say=bs+(Bm.mate?" was mate.":Bm.check?" was one of your checks.":" was quiet: it threatens a mate they cannot stop.");
        c.ask="what are my checks? "+(Bm.check?bs+" is on that list":"And which quiet move threatens mate? "+bs);
      }else if(useR&&(!useB||sR.net>=sB.net*0.8)){
        /* ---- their line wins something: how? ---- */
        const e=sR.ply,E=ref[e],v=E.m.to,V=E.m.captured,ownP=B1[P.m.to],bySq=E.m.from,byN="their "+NAME[E.m.piece]+" on "+bySq,back=takersOf(E.B1,v,me).length>0;
        const inChk=checked(B0,me),pre=inChk?null:winnable(B0,me).filter(z=>z.sq===v)[0]||null;
        const path=R&&/[brq]/.test(R.m.piece)&&(between(R.m.from,R.m.to)||[]).indexOf(P.m.from)>=0;
        const mo=e>=2?motifFor(ref,them,e,me):null;c.motif=mo;
        /* the piece that falls was already under attack before my move, and still is after it: they can even wait a move */
        const v0=(()=>{let q=v;for(let i=e-1;i>=0;i--){const m=ref[i].m;if(m.color===me&&m.to===q)q=m.from}return q})(),
          hung=e>=2&&!inChk&&V!=="p"&&v0!==P.m.to&&B1[v0]&&B1[v0].c===me&&!(mo&&mo.ply===0&&/^(fork|skewer|discovered)$/.test(mo.id))?winnable(B0,me).filter(z=>z.sq===v0&&winnable(B1,me).some(w=>w.sq===v0))[0]||null:null;
        /* was the same shot already there before my move? then it is their threat that was ignored */
        let had=null;if(e>=2&&!inChk&&mo&&mo.ply===0){const s0=walk(withSide(fen,them),[R.m.from+R.m.to+(R.m.promotion||"")],1)[0];if(s0){const t0=tricksAt(s0,them,me).filter(t=>t.id===mo.id&&mo.targets.every(q=>t.targets.indexOf(q)>=0))[0];if(t0)had=s0}}
        /* the line runs on and the loss comes later, but it starts with a double attack that was on the board already (or with the move the engine
           names as their threat): that is what was missed, not the last link of the chain */
        if(!had&&!hung&&e>=2&&!inChk&&!opens){const s0=walk(withSide(fen,them),[R.m.from+R.m.to+(R.m.promotion||"")],1)[0];if(s0&&s0.m.san===R.m.raw||s0&&s0.m.san===R.m.san){
          const f=z=>tricksAt(z,them,me).filter(t=>t.id==="fork")[0],a=f(s0),b=f(R),tc=num(r.threatCp);
          if(a&&b&&b.targets.filter(q=>a.targets.indexOf(q)>=0).length>=2){had=s0;c.motif=Object.assign({ply:0},b);had.by=b}
          else if(r.threatUci&&String(r.threatUci).slice(0,4)===R.m.from+R.m.to&&tc!==null&&known&&(eb-tc)/100>=0.6*Math.min(9,sR.net)&&!/^(fork|skewer|discovered|trapped)$/.test(mo&&mo.ply===0?mo.id:"")){had=s0;had.by={text:""}}}}
        const setBy=opp&&Y.fresh!==false?opp.san:"";
        /* did their last move really start the attack on q? Not when the same piece already looked at it and your guards did not change (they were in check, say) */
        const newOn=(q,by)=>{if(!opp||!setBy)return false;try{const Bp=parse(r.prevFen);if(winnable(Bp,me).some(z=>z.sq===q))return false;
          const g=B=>B[q]?attackers(B,q,me).length:0;return !(Bp[by]&&Bp[by].c===them&&attacksFrom(Bp,by).indexOf(q)>=0&&g(Bp)<=g(B0)&&attackers(Bp,q,them).length>=attackers(B0,q,them).length)}catch(z){return false}};
        if(e===0&&!V&&E.m.promotion){c.id="promotion";c.text="After "+ps+", the pawn gets through: "+rs+".";c.label="A pawn that gets through";c.say="Nothing stops the pawn on "+bySq+" any more.";c.ask="who stops their passed pawn after "+ps+"? Nobody"}
        else if(e===0&&v===P.m.to&&P.m.captured){c.id="badTrade";
          c.text=ps+" takes a "+NAME[P.m.captured]+", but "+byN+" takes back. "+costTxt;
          c.label="A trade that does not add up";c.say="On "+v+" you give "+(names(lost.lost)||"more")+(lost.won.length?" and get "+names(lost.won):"")+".";c.ask="what do I give and what do I get on "+v+"? Count it to the end"}
        else if(e===0&&v===P.m.to){c.id="hanging";x.at=pre&&P.m.from===v?null:winnable(B0,me).some(z=>z.sq===P.m.from)?{sq:P.m.from}:null;
          c.text=ps+" puts your "+(P.m.promotion?NAME[P.m.promotion]:mover)+" on "+v+", where "+byN+" takes it: "+rs+". "+(back?costTxt:"Nothing takes back."+(lost.lost.length===1&&!lost.won.length?"":" "+costTxt));
          c.label="A square they control";c.say="Their "+NAME[E.m.piece]+" on "+bySq+" covers "+v+(back?", and it is worth less than your "+mover+".":".");if(back&&VAL[E.m.piece]>=VAL[P.m.piece])c.say="Their "+NAME[E.m.piece]+" on "+bySq+" covers "+v+".";
          c.ask="which of their pieces can take on "+v+"? "+byN.replace(/^their/,"The")+" can"}
        else if(e===0&&V&&B1[v]&&pre){c.id="ignoredThreat";x.at={sq:v,by:pre.by};
          const made=newOn(v,pre.by);
          c.text=(made?opp.san+(opp.to===pre.by?" attacked":" put pressure on")+" your "+NAME[V]+" on "+v+". ":"Your "+NAME[V]+" on "+v+" was already under attack. ")+ps+" does nothing about it, and "+rs+" takes it. "+(back||lost.won.length||lost.lost.length!==1?costTxt:"");
          c.label=made?"Their last move made a threat":"A threat still on the board";c.say="Their "+NAME[B0[pre.by].t]+" on "+pre.by+" attacks your "+NAME[V]+" on "+v+".";
          c.ask=(made?"what does their last move attack? Your ":"which of my pieces can they take right now? Your ")+NAME[V]+" on "+v}
        else if(e===0&&V&&B1[v]&&path){c.id="blocker";x.at={sq:v,by:bySq};
          c.text="Your "+mover+" on "+P.m.from+" stood between their "+NAME[R.m.piece]+" on "+R.m.from+" and your "+NAME[V]+" on "+v+". "+ps+" opens that line, and "+rs+" takes it"+(R.check?" with check":"")+". "+(back||lost.won.length||lost.lost.length!==1?costTxt:"");
          c.label="A piece that blocks a line";c.say="Your "+mover+" on "+P.m.from+" blocks the line of their "+NAME[R.m.piece]+" on "+R.m.from+".";c.ask="what does my "+mover+" on "+P.m.from+" shield? Your "+NAME[V]+" on "+v}
        else if(e===0&&V&&B1[v]&&attacksFrom(B0,P.m.from).indexOf(v)>=0&&attacksFrom(B1,P.m.to).indexOf(v)<0){c.id="leftDefence";x.at={sq:v,by:bySq};
          c.text="Your "+mover+" on "+P.m.from+" guarded your "+NAME[V]+" on "+v+". "+ps+" takes that guard away, and "+rs+" takes it. "+(back||lost.won.length||lost.lost.length!==1?costTxt:"");
          c.label="A piece with a job";c.say="Your "+mover+" on "+P.m.from+" guards your "+NAME[V]+" on "+v+".";c.ask="what does my "+mover+" on "+P.m.from+" guard? Your "+NAME[V]+" on "+v}
        else if(e===0&&V&&B1[v]){c.id="opened";x.at={sq:v,by:bySq};
          c.text="After "+ps+", "+rs+" takes your "+NAME[V]+" on "+v+(back?".":" and nothing takes back.")+" "+(back||lost.won.length||lost.lost.length!==1?costTxt:"");
          c.label="A piece nothing guards";c.say="After "+ps+" your "+NAME[V]+" on "+v+" can be taken.";c.ask="which of my pieces can they take after "+ps+"? Your "+NAME[V]+" on "+v}
        else if(e===0){c.id="opened";c.text="After "+ps+", "+rs+" wins material. "+costTxt;c.label="A capture they have";c.say=rs+" is possible after "+ps+".";c.ask="which captures do they have after "+ps+"? "+rs+" is one"}
        else if(hung){c.id="ignoredThreat";x.at={sq:v0,by:hung.by};const nw=newOn(v0,hung.by);
          c.text=(nw?opp.san+(opp.to===hung.by?" attacked":" put pressure on")+" your "+NAME[B1[v0].t]+" on "+v0+". ":"Your "+NAME[B1[v0].t]+" on "+v0+" was already under attack. ")+ps+" does nothing about it. "+costTxt;
          c.label=nw?"Their last move made a threat":"A threat still on the board";c.say="Their "+NAME[B0[hung.by].t]+" on "+hung.by+" attacks your "+NAME[B1[v0].t]+" on "+v0+".";
          c.ask=(nw?"what does their last move attack? Your ":"which of my pieces can they take right now? Your ")+NAME[B1[v0].t]+" on "+v0}
        else if(ctr&&(!mo||mo.ply>=ctr-1)){c.id="counter";const a=ref[ctr];
          c.text=ps+" counts on "+ref[ctr-1].m.san+", but then "+a.m.san+" comes with check first. "+costTxt;c.label="Their in-between check";c.say=sanLine(ref,ctr)+" looks good, but "+a.m.san+" comes first.";c.ask="when I take, do they have a check first? "+a.m.san}
        else if(had){c.id="ignoredThreat";const ht=had.by?had.by.text:mo.text;
          c.text=(setBy?opp.san+" made "+rs+" possible. ":rs+" was already possible before your move. ")+ps+" does not stop it"+(ht?": "+ht:". The line goes on "+sanLine(ref.slice(1),Math.max(1,nCut-1))+".")+" "+costTxt;x.at=null;
          c.label=setBy?"Their last move made a threat":"A threat still on the board";c.say=ht||rs+" is their idea.";c.ask="what do they want to play next? "+rs}
        else if(path){c.id="blocker";const la=R.m.from,lb=R.m.to,ln=la[0]===lb[0]?"the "+la[0]+"-file":la[1]===lb[1]?"rank "+la[1]:"the diagonal from "+la+" to "+lb;
          c.text="Your "+mover+" on "+P.m.from+" was blocking "+ln+" for their "+NAME[R.m.piece]+" on "+la+". "+ps+" opens it: "+rs+(R.check?" comes with check":" comes in")+". "+costTxt;
          c.label="A piece that blocks a line";c.say="Your "+mover+" on "+P.m.from+" blocks "+ln+" for their "+NAME[R.m.piece]+" on "+la+".";c.ask="which line do I open when my "+mover+" leaves "+P.m.from+"? "+ln.replace(/^./,q=>q.toUpperCase())}
        else if(mo){c.id=mo.id;c.text="After "+ps+(mo.ply===0?", "+mo.text:" comes "+sanLine(ref,mo.ply+1)+". "+mo.text)+" "+costTxt;
          c.label=mo.label;c.say=mo.text;c.ask=mo.ply===0?"what is their most annoying reply to "+ps+"? "+rs:"what is their best reply to "+ps+", and what do they want after that? It starts with "+rs}
        else{c.id="forced";const aim=R.check?[]:winnable(R.B1,me).filter(z=>!winnable(B1,me).some(q=>q.sq===z.sq)).sort((a,b)=>VAL[b.t]-VAL[a.t]).slice(0,2);
          c.text="After "+ps+", they play "+rs+(R.check?" with check":R.m.captured?" and take your "+NAME[R.m.captured]+(B1[R.m.to]?" on "+R.m.to:""):aim.length?hitText(R,them,aim,"your").replace(/^ (attack|uncover)s /," and $1 ").replace(/^ leaves .*/,""):"")+". The line goes on "+sanLine(ref.slice(1),Math.max(1,nCut-1))+". "+costTxt;c.label="A forced line";c.say=line1+".";c.ask="what happens after "+rs+"? Play it out one move further"}
      }else if(useB){
        /* ---- my line wins something ---- */
        c.id="missedTactic";const e=sB.ply,E=best[e],v=E.m.to,V=E.m.captured,d=deal(best.slice(0,(sB.cut>=0?sB.cut:e)+1),me),w=forWhat(d.won,d.lost),mo=e>=2?motifFor(best,me,e,me):null;c.ply=e;c.motif=mo;
        if(e===0&&V&&B0[v]){
          const fresh=opp&&opp.to===v,open=!fresh&&opp&&!(()=>{try{const Bp=parse(r.prevFen);return winnable(Bp,them).some(z=>z.sq===v)}catch(q){return true}})();
          const free=!takersOf(E.B1,v,them).length;
          c.text="You could win "+w+": "+bs+(free?" takes the "+NAME[V]+" on "+v+" and nothing takes back.":".")+(fresh?" "+opp.san+" had just put it there.":open?" Their last move, "+opp.san+", allowed it.":"");
          c.label="A piece you can take";c.say="Their "+NAME[V]+" on "+v+(free?" can be taken for free":" can be won")+": "+bs+".";c.ask="what can I take? "+bs+" is on that list"}
        else if(E.m.promotion){c.text="You could get a new "+NAME[E.m.promotion]+": "+sanLine(best,e+1)+".";c.label="A pawn that gets through";c.say="Nothing stops your pawn.";c.ask="which of my pawns can run? "+bs}
        else if(mo){c.text="You had a winning chance: "+(mo.ply===0?"":sanLine(best,mo.ply+1)+". ")+mo.text+" It wins "+(w||"material")+".";c.label=mo.label+" for you";c.say=mo.text;c.ask="what are my checks, captures and attacks? "+bs+" is on that list"}
        else{c.text="You had a line that wins "+(w||"material")+", starting with "+bs+".";c.label="A winning line for you";c.say=sanLine(best,Math.min(best.length,e+1))+".";c.ask="what are my checks, captures and attacks? "+bs+" is on that list"}
      }else{
        /* ---- nothing is won or lost by force: only what really changed ---- */
        /* the count of the line comes out even, but the evaluation fell two pawns or more and their best answer is a double attack, a skewer or a
           trapped piece: then that answer is the reason, and when it was on the board already it is a threat that was missed */
        const shot=!storm&&known&&drop>=2&&R&&!R.mate&&!checked(B0,me)?(()=>{const T=/^(fork|skewer|discovered|trapped)$/,b=tricksAt(R,them,me).filter(t=>T.test(t.id))[0];if(!b)return null;
          const s0=walk(withSide(fen,them),[R.m.from+R.m.to+(R.m.promotion||"")],1)[0],a=s0&&tricksAt(s0,them,me).filter(t=>t.id===b.id&&b.targets.filter(q=>t.targets.indexOf(q)>=0).length>=Math.min(2,b.targets.length))[0];return{b:b,old:!!a}})():null;
        c.id="positional";c.ply=-1;c.late=okR0;const f=quietOf(x);c.facts=f;const a=f[0],b=f.filter(q=>a&&q.k!==a.k)[0];
        if(shot){const mk=opp&&Y.fresh!==false?opp.san:"";c.motif=Object.assign({ply:0},shot.b);c.ply=0;c.say=shot.b.text;
          if(shot.old){c.id="ignoredThreat";c.text=(mk?mk+" made "+rs+" possible. ":rs+" was already possible before your move. ")+ps+" does not stop it: "+shot.b.text;c.label=mk?"Their last move made a threat":"A threat still on the board";c.ask="what do they want to play next? "+rs}
          else{c.id=shot.b.id;c.text="After "+ps+", "+shot.b.text;c.label=shot.b.label;c.ask="what is their most annoying reply to "+ps+"? "+rs}}
        else if(storm){c.id="missedTactic";c.text="You had a winning line: "+sanLine(best,Math.min(best.length,7))+".";c.label="A run of checks and captures";c.say=bs+" starts a run of checks and captures.";c.ask="what are my checks and captures? "+bs+" is on that list. Look one move further"}
        else if(a){c.text=a.t+(b?" "+b.t:"");c.label=a.label;c.say=a.t;c.ask=a.ask;c.wp=a.wp;c.quiet=a.k}
        else{c.text=known&&drop>=2&&ref.length>=3?"No single move punishes this. Stockfish needs a few moves to show it.":"Nothing is lost by force here. "+(rs?"Stockfish answers "+ps+" with "+rs+".":"");c.label="A quiet moment";c.say="No capture or check decides this position: compare moves.";c.ask="what is their best answer to "+ps+"?"+(rs?" Stockfish says "+rs:"")}
        if(okR0&&costTxt&&c.id==="positional")c.text+=" "+costTxt.replace("That costs you","A few moves later it costs you");
      }
      /* ---- put together ---- */
      x.cause=c.id;x.known=known&&eb>-9000;x.eb=eb;x.okB=okB;const K=CAUSE[c.id]||CAUSE.positional,better=purposeOf(x),state=known?stateOf(eb,ea):"",clean=t=>String(t||"").replace(/\s+/g," ").replace(/\s+([.,:])/g,"$1").replace(/\.\.+(?=\s|$)/g,".").trim();
      const long=ref.length>=2&&c.id!=="missedTactic"&&c.id!=="missedMate"&&!(c.id==="allowedMate"&&(R.mate||sR.mate))&&(c.ply!==0||c.id==="positional");
      const lineTxt=c.id==="positional"?((c.late||known&&drop>=2)&&ref.length>=3?" Stockfish's line: "+sanLine(ref,c.late?Math.max(6,nCut):6)+".":best.length>=2&&bs?" Stockfish's line: "+sanLine(best,5)+".":""):long?(c.id==="forced"?"":" Stockfish's line: "+sanLine(ref,Math.min(ref.length,Math.max(nCut,3)))+"."):c.id==="missedTactic"&&best.length>=2&&c.ply>0?" Stockfish's line: "+sanLine(best,Math.min(best.length,Math.max(3,(sB.cut>=0?sB.cut:c.ply)+1)))+".":"";
      const LT=ref.own||best.own?lineTxt.replace("Stockfish's line:","For example:"):lineTxt;
      const miss=missOf(x,c),upper=t=>/^[a-h](x[a-h])?[1-8]/.test(t)?t:t.replace(/^./,q=>q.toUpperCase());
      const out={id:c.id,k:c.k||K[0],tag:c.id==="positional"&&QTAG[c.quiet]||(c.id==="missedTactic"&&sB.net<3&&!storm&&!(known&&eb>=250&&ea<150)?"Missed chance":K[1]),why:Y.text,played:ps,best:bs,reply:R?R.m.raw||rs:"",state:state,better:clean(better),
        what:clean(c.text),error:clean(c.text)+LT,alarm:{label:c.label,say:clean(c.say)},wp:{k:c.k||K[0],text:c.k==="M"&&K[0]!=="M"?CAUSE.ignoredThreat[2]:c.wp||K[2]},
        ask:upper(clean(c.ask).replace(/\?\s+([^?]*)$/,(q,z)=>"? "+upper(z)).replace(/([^.?!])$/,"$1.")),
        refute:rs?(R.mate?rs+" is checkmate.":"After "+ps+", "+rs+" is their best answer."):"",quiet:c.quiet||"",blind:miss,
        level:(m=>m>0?m===1?"easy":m===2?"medium":"hard":c.ply===0?"easy":c.ply>0&&c.ply<=2?"medium":"hard")(c.id==="allowedMate"?theyMate:c.id==="missedMate"?iMate:0),
        depth:(c.id==="allowedMate"?Math.max(0,theyMate):c.id==="missedMate"?Math.max(0,iMate):0)||(c.ply>=0?Math.floor(c.ply/2)+1:0)};   /* how many moves you have to look ahead to see the point */
      out.action="Before "+ps+", ask: "+out.ask.replace(/^./,q=>q.toLowerCase())+(better?" "+clean(better):bs&&c.id!=="missedTactic"&&c.id!=="missedMate"?" Stockfish plays "+bs+".":"");
      out.find=better?clean(better):bs?"Stockfish plays "+bs+(best.length>=2?": "+sanLine(best,5)+".":"."):"";
      const mot=motifsOf(P.after,ref,them,me),bmot=motifsOf(fen,best,me,me);
      if(c.motif&&c.id!=="missedTactic"&&c.id!=="missedMate"&&!mot.some(q=>q.id===c.motif.id))mot.unshift(c.motif);
      if(c.id==="counter")mot.unshift({id:"counter",ply:c.ply,label:"Their in-between check",text:c.say});
      out.motifs=mot;out.bestMotifs=bmot;
      const nR=ref.length?-Math.min(99,sR.net):0;
      out.line={ref:sanLine(ref,6),best:sanLine(best,6),net:sR.mate?-99:nR,bestNet:sB.mate?99:sB.net,
        lost:sR.mate?"it ends in mate":okR&&forWhat(lost.lost,lost.won)?"you lose "+forWhat(lost.lost,lost.won):"",won:sB.mate?"it mates":okB?(w=>w?"you win "+w:"")((q=>forWhat(q.won,q.lost))(deal(best.slice(0,(sB.cut>=0?sB.cut:best.length-1)+1),me))):"",
        refN:sR.mate?ref.length:okR?Math.max(1,nCut):Math.min(ref.length,4),bestN:sB.mate?best.length:okB?(sB.cut>=0?sB.cut:0)+1:Math.min(best.length,4),refU:ref.map(s=>s.m.from+s.m.to+(s.m.promotion||"")),bestU:best.map(s=>s.m.from+s.m.to+(s.m.promotion||"")),after:P.after};
      const QT={kingact:"pawnEndgame",rookpass:"rookEndgame",passer:"advancedPawn",earlyq:"opening",castle:"castling",develop:"opening"};
      let theme="";if(c.id==="allowedMate"||c.id==="missedMate"){const n=c.id==="allowedMate"?theyMate:iMate;theme=c.motif&&TRAIN[c.motif.id]||(n===1?"mateIn1":n===2?"mateIn2":"mate")}
      else theme=(c.id==="missedTactic"||c.id==="ignoredThreat")&&c.motif&&TRAIN[c.motif.id]||TRAIN[c.id]||QT[c.quiet]||"";
      out.train=theme?{theme:theme,label:TRAIN_LABEL[theme]||theme}:null;
      out.pattern=patternOf(out,r.memKey||"");
      out.facts={ply:c.ply,at:x.at,motif:c.motif?{id:c.motif.id,ply:c.motif.ply,targets:c.motif.targets||[],by:c.motif.by||"",guard:c.motif.guard||""}:null,cost:sR.net,gain:sB.net,theyMate:theyMate,iMate:iMate,lost:lost.lost.join(""),won:lost.won.join("")};
      return out;
    }catch(e){return null}
  }
  /* what a wrong move allows, for the course boards: only their side of it, never the solution */
  const allows=d=>d&&!/^(positional|missedTactic|missedMate)$/.test(d.id)?d.what:"";
  /* the four steps of one mistake (M, S, P, C), only facts of this position. With a diagnosis every step says what is on the board and
     the step that would have caught the mistake carries its text; next = the rule to take to the next game. */
  function explain(r){
    const me=r.color||(String(r.fen).split(" ")[1]||"w"),out={k:"S",M:"",S:"",P:"",C:"",next:NEXT.S};
    try{
      const d=diagnose(r),B=parse(r.fen),c=cca(r.fen),one=(z,w)=>w+" "+NAME[z.t]+" on "+z.sq;
      const mine=c.myLoose.slice(0,2).map(z=>one(z,"your")),yours=c.theirLoose.slice(0,2).map(z=>one(z,"their")),up=t=>t.replace(/^./,q=>q.toUpperCase());
      out.S=checked(B,me)?"You are in check: that comes first.":(mine.length?up(list(mine))+" can be taken.":"Nothing of yours can be taken right now.")+(yours.length?" "+up(list(yours))+" can be taken by you.":"");
      out.P=(c.checks.length?"Your checks: "+c.checks.slice(0,4).join(", ")+".":"You have no checks.")+(c.wins.length?" Captures that win something: "+c.wins.slice(0,3).join(", ")+".":" No capture wins anything.");
      if(!d)return Object.assign(out,{M:"Look at what their last move changed.",C:"Calculate their best reply before you play."});
      out.diag=d;out.k=d.k;out.M=d.why;out.C=d.error;out.next=d.wp.text;out.plan=d.id==="positional";
      if(d.k==="S"&&d.id!=="positional")out.S=d.alarm.say+" "+(mine.length?up(list(mine))+" can be taken.":"");
      if(d.better)out.P+=" "+d.better;
      out.S=out.S.trim();
    }catch(e){out.M=out.M||"Look at what their last move changed."}
    return out;
  }
  /* one sentence about a move for the "M" step when only the position after it is known (no fen before it) */
  function threatsBy(fenAfter,sq,pov){
    try{
      const B=parse(fenAfter),p=B[sq];if(!p)return{list:[],text:""};
      const own=pov&&p.c===pov?"your":"their",opp=pov&&p.c===pov?"their":"your";
      const list=loose(B,other(p.c)).filter(x=>x.by===sq||attacksFrom(B,sq).indexOf(x.sq)>=0);
      return{list:list,text:list.length?"That "+NAME[p.t]+" now attacks "+list.slice(0,2).map(x=>opp+" "+NAME[x.t]+" on "+x.sq+(x.free?" (no defender)":"")).join(" and ")+".":"It attacks nothing you can lose: ask what it prepares and what it stopped defending."};
    }catch(e){return{list:[],text:""}}
  }

  /* ======================= 2. CALM GUIDE ======================= */
  const ALLOW=/lc42|lc84|lc40-auth|lc53|lc39|lc26|lc99-cf/;   /* 9.65.0: the consent step before a payment always follows a tap on Pay: never held back */
  const PROMO=/lc34|lc43|lc45|lc72|lc82|upsell|promo|install/;
  const TASKR=/^(trim|think|bot|shuffle|ranked-shuffle|themes|puzzles|mspc-rep|vision|survival|clinic)$/;
  const GAP=20000,USER_MS=3000;
  let held=[],relT=0,busyAt=0,lvl=null,gestAt=0,autoAt=0,allowTill=0;
  const hashNow=()=>{let h="";try{h=decodeURIComponent((location.hash||"").replace(/^#/,"")).toLowerCase()}catch(e){h=""}return h.split("/")[0].split("?")[0]};
  const marathon=()=>!!Q(".lc42-sheet");   /* the marathon itself and the Level sheet that ends it */
  const busy=()=>{if(marathon())busyAt=Date.now();return Date.now()-busyAt<4000};
  const reviewing=()=>{const b=Q("#an-review-bar");return !!b&&!b.hidden};
  const userish=()=>Date.now()-gestAt<USER_MS||Date.now()<allowTill;
  /* should this pop-up wait? auto = nobody tapped for it */
  function blocked(o,auto){
    const cls=String(o&&o.cls||"");
    if(ALLOW.test(cls))return false;
    if(busy())return true;
    if(!auto)return false;
    if(Q(".sheet-wrap"))return true;
    if(PROMO.test(cls)&&(TASKR.test(hashNow())||Date.now()-autoAt<GAP))return true;
    if(hashNow()==="trim")return true;   /* nothing pops up by itself on top of an analysis: it comes when the person leaves Trim */
    return false;
  }
  /* a caller that opens a pop-up on purpose without a tap (the landing page's ?install=1) */
  function allow(ms){allowTill=Date.now()+(+ms||2500)}
  function wrapSheets(){
    try{
      if(typeof openSheet!=="function"||openSheet.__lc83)return;
      const prev=openSheet;
      const f=function(o){
        try{
          const ti=String(o&&o.title||""),lm=ti.match(/^Level (\d+)$/),dm=ti.match(/^Level (\d+) unlocked$/);
          if(lm&&/lc42/.test(String(o&&o.cls||"")))lvl={n:lm[1],t:Date.now()};
          if(dm&&lvl&&lvl.n===dm[1]&&Date.now()-lvl.t<18e4)return{el:document.createElement("div"),close(){},deferred:true};   /* the same level-up twice: once is enough */
          const auto=!userish();
          if(blocked(o,auto)){
            held=held.filter(x=>x.o.title!==(o&&o.title)).concat([{o:o,t:Date.now()}]).slice(-3);
            schedule();
            return{el:document.createElement("div"),close(){},deferred:true};
          }
          if(auto&&!ALLOW.test(String(o&&o.cls||"")))autoAt=Date.now();
        }catch(e){}
        return prev.apply(this,arguments);
      };
      f.__lc83=true;openSheet=f;
    }catch(e){}
  }
  function schedule(){clearTimeout(relT);relT=setTimeout(release,2500)}
  function release(){
    if(!held.length)return;
    held=held.filter(x=>Date.now()-x.t<15*6e4);
    if(!held.length)return;
    if(blocked(held[0].o,true)||(document.activeElement&&/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName))){schedule();return}
    const x=held.shift();if(x){gestAt=0;try{openSheet(x.o)}catch(e){}}
    if(held.length)relT=setTimeout(release,3500);
  }

  /* ======================= 3. MOBILE SHELL ======================= */
  const UA=()=>String(navigator.userAgent||"");
  const isIOS=()=>/iPhone|iPad|iPod/i.test(UA())||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1);
  const isAndroid=()=>/Android/i.test(UA());
  function inApp(){const u=UA();return/FBAN|FBAV|FB_IAB|Instagram|TikTok|musical_ly|BytedanceWebview|Bytedance|Snapchat|Twitter|LinkedInApp|Line\//i.test(u)}
  const appName=()=>{const u=UA();return/Instagram/i.test(u)?"Instagram":/TikTok|musical_ly|Bytedance/i.test(u)?"TikTok":/FBAN|FBAV|FB_IAB/i.test(u)?"Facebook":/Snapchat/i.test(u)?"Snapchat":/Twitter/i.test(u)?"X":/LinkedIn/i.test(u)?"LinkedIn":"this app"};
  const standalone=()=>{try{return matchMedia("(display-mode: standalone)").matches||navigator.standalone===true}catch(e){return false}};
  function intentUrl(){
    const u=location.origin+location.pathname+location.search;
    return"intent://"+location.host+location.pathname+location.search+"#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url="+encodeURIComponent(u)+";end";
  }
  function iabBar(){
    if(!inApp()||standalone()||Q(".lc83-iab"))return;
    if(window.__lcIab==="soft")return;   /* 9.59.0: in LC87's soft mode the player first gets the review here; LC94's "Keep this review" step sends them to Chrome / Safari after it */
    if(Date.now()-(+rd("lc83-iab",0)||0)<864e5)return;
    const b=document.createElement("div");b.className="lc83-iab";b.setAttribute("role","note");
    const steps=isIOS()?"Tap <b>⋯</b> (top right), then <b>Open in browser</b>. In Safari: <b>Share</b> → <b>Add to Home Screen</b>."
      :"Open it in Chrome, then tap <b>Install app</b>. It runs full screen, like any app.";
    b.innerHTML='<p><b>You are inside '+esc(appName())+'.</b> Its browser cannot install apps. '+steps+' Your progress moves with your account once you sign in.</p>'
      +'<div class="lc83-iab-row">'+(isAndroid()?'<a class="btn btn-primary" href="'+esc(intentUrl())+'">Open in Chrome</a>':"")+'<button type="button" class="btn btn-ghost" data-lc83-copy>Copy link</button><button type="button" class="lc83-x" data-lc83-iabx aria-label="Hide for today">×</button></div>';
    document.body.appendChild(b);document.documentElement.classList.add("lc83-has-iab");
  }
  const field=t=>t&&/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)&&!/^(checkbox|radio|range|button|submit|file|color)$/i.test(t.type||"");
  function keyboard(){
    try{
      const m=Q('meta[name="viewport"]');if(m&&!/interactive-widget/.test(m.content))m.content=m.content+",interactive-widget=resizes-content";
    }catch(e){}
    const vv=window.visualViewport;if(!vv)return;
    const H=document.documentElement;
    const upd=()=>{
      const open=field(document.activeElement)&&vv.height<window.innerHeight*0.8;
      H.classList.toggle("lc-kb",!!open);
      H.style.setProperty("--lc-vvh",Math.round(vv.height)+"px");H.style.setProperty("--lc-vvt",Math.round(vv.offsetTop)+"px");
    };
    vv.addEventListener("resize",upd);vv.addEventListener("scroll",upd);
    document.addEventListener("focusin",e=>{if(!field(e.target))return;upd();setTimeout(()=>{upd();try{e.target.scrollIntoView({block:"center",behavior:"smooth"})}catch(x){}},350)});
    document.addEventListener("focusout",()=>setTimeout(upd,120));
  }
  function css(){
    if(Q("#lc83-css"))return;const s=document.createElement("style");s.id="lc83-css";
    s.textContent="@media (pointer:coarse){input:not([type=checkbox]):not([type=radio]):not([type=range]),select,textarea{font-size:max(16px,1em)!important}"
      +"button,a,.btn,[role=button],label,summary,select{touch-action:manipulation}}"
      +"html.lc-kb #lc49-float,html.lc-kb .lc49-float,html.lc-kb .lc42-claim,html.lc-kb .lc45-pill,html.lc-kb .lc72-note,html.lc-kb .lc69-bubble,html.lc-kb .lc67-simbar,html.lc-kb .lc25-wait,html.lc-kb .lc30-note,html.lc-kb .data-banner,html.lc-kb .cbar,html.lc-kb .lc83-iab,html.lc-kb .lc54-dock{display:none!important}"
      +"html.lc-kb .sheet-wrap{top:var(--lc-vvt,0px);bottom:auto;height:var(--lc-vvh,100%);align-items:flex-end}html.lc-kb .sheet{max-height:calc(var(--lc-vvh,90vh) - 8px)}"
      +".lc83-iab{position:fixed;left:8px;right:8px;bottom:calc(8px + env(safe-area-inset-bottom,0px));z-index:95;padding:10px 12px;border-radius:16px;background:#1e293b;border:1px solid #38bdf8;box-shadow:0 14px 40px rgba(0,0,0,.55);font-size:14px;line-height:1.4;max-width:560px;margin:0 auto}"
      +".lc83-iab p{margin:0 0 8px}.lc83-iab-row{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.lc83-iab .btn{min-height:44px}.lc83-x{margin-left:auto;width:44px;height:44px;border:0;background:transparent;color:#94a3b8;font-size:22px;cursor:pointer}"
      /* Trim on a phone: one column in reading order, nothing sticky for the page to slide under */
      +"@media (max-width:959px){#view:has(.an-grid){display:flex;flex-direction:column;overflow-x:clip}"
      +"#view:has(.an-grid)>.page-head{order:-30!important;margin:0 0 8px;padding:0}#view:has(.an-grid)>.page-head h1{font-size:22px!important;line-height:1.25;margin:0;display:flex;align-items:center;gap:8px;flex-wrap:wrap}#view:has(.an-grid)>.page-head>p,#view:has(.an-grid)>.page-head .lead{display:none}"
      +"#view:has(.an-grid)>.an-grid{order:-10!important;min-width:0}#view:has(.an-grid)>#lc73-pga{order:40}"
      +".an-grid .an-main{display:flex!important;flex-direction:column;min-width:0}"
      +".an-main>.board-shell,.an-main>.nav-row{position:static!important;top:auto!important;max-width:100%!important}"
      +".an-main>#an-meta{order:-4!important}.an-main>.board-shell{order:-3!important}.an-main>.nav-row{order:-2!important}.an-main>#an-interro{order:-1!important}"
      +".an-main>.panel.pad{order:1!important}.an-main>#an-report{order:2!important}.an-main>#coach{order:3!important}.an-main>.cp{order:4!important}.an-main>#an-var{order:5!important}"
      +".an-main:has(#an-moves .mv)>#lc39-lib{order:6!important}.an-main>#an-import{order:7!important}.an-main:not(:has(#an-moves .mv))>#lc39-lib{order:-6!important}"
      +".an-main>*{min-width:0;max-width:100%}.an-main pre,.an-main .cp,#coach{overflow-wrap:anywhere}}";
    document.head.appendChild(s);
  }
  function onClick(e){
    const t=e.target&&e.target.closest?e.target:null;if(!t)return;
    if(t.closest("[data-lc83-iabx]")){wr("lc83-iab",Date.now());const b=Q(".lc83-iab");if(b)b.remove();document.documentElement.classList.remove("lc83-has-iab");return}
    if(t.closest("[data-lc83-copy]")){const u=location.origin+"/app.html";(navigator.clipboard?navigator.clipboard.writeText(u):Promise.reject()).then(()=>{try{toast("Link copied. Paste it in Safari or Chrome.","good")}catch(x){}},()=>{try{prompt("Copy this link:",u)}catch(x){}});return}
  }
  function afterRender(){if(held.length)schedule()}
  /* a finished Trim review on a phone: keep the board in view (the old code jumped to the report at the bottom) */
  function keepBoard(){
    try{
      if(window.innerWidth>=960||hashNow()!=="trim")return false;
      const b=Q(".an-main>.board-shell")||Q("#an-board");if(!b)return false;
      const r=b.getBoundingClientRect();
      if(r.top<-40||r.top>window.innerHeight*0.45)b.scrollIntoView({behavior:"smooth",block:"start"});
      return true;
    }catch(e){return false}
  }
  function init(){
    css();wrapSheets();keyboard();
    document.addEventListener("click",onClick,true);
    ["pointerdown","keydown","touchstart"].forEach(n=>document.addEventListener(n,()=>{gestAt=Date.now()},true));
    setTimeout(iabBar,1500);
  }
  return{init:init,afterRender:afterRender,moveFacts:moveFacts,factText:factText,solutionFacts:solutionFacts,diagnose:diagnose,item:item,allows:allows,threatOf:threatOf,walk:walk,motifsOf:motifsOf,swingOf:swingOf,sanLine:sanLine,lineTricks:lineTricks,winnable:winnable,swap:swap,gainOf:gainOf,attackers:attackers,kingRoom:kingRoom,NAME:NAME,guarded:defended,deal:deal,names:names,passed:passed,playOn:playOn,withSide:withSide,kingSq:kingSq,remember:remember,patternOf:patternOf,explain:explain,cca:cca,threatsBy:threatsBy,loose:loose,parse:parse,attacksFrom:attacksFrom,
    NEXT:NEXT,inApp:inApp,intentUrl:intentUrl,allow:allow,keepBoard:keepBoard,_t:{held:()=>held,release:release,iabBar:iabBar,blocked:blocked,gap:()=>autoAt,touch:t=>{gestAt=t==null?Date.now():t},reset:()=>{autoAt=0;held=[];clearTimeout(relT)}},version:VERSION};
})(); /*@@end lc83*/
