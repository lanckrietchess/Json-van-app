/*@@module lc120*/
const LC120=(()=>{
  "use strict";
  /* LC120 (build 9.87.0): Ranked MSPC (#ranked-mspc). Before 9.87.0 the "MSPC" card of the Ranked Shuffle strung together the few old
     generic think cases that had a playable line (about six). Now a ranked round is 8 real MSPC positions from Kyenzo's own games
     (public.master_puzzles through mg_puzzles, the same rows as the MSPC trainer LC95), each one played through the whole system:
       M  Their last move is shown. "Does it create a threat you must answer?" The truth is read off the board (LC83.threatOf:
          a mate or a capture that wins material). 1 point.
       S  "Count the material" (ahead / level / behind) and "could they win one of your pieces?" (LC83.cca). 1 point.
       P  The CCA scan: tap every piece that can give a check or make a capture, then Done. Scored on what you found and what you
          tapped wrongly against the legal moves. 2 points.
       C  Play your move. Kyenzo's move (the stored Stockfish line) = 3 points; another move that keeps the result (LC25.alt.check)
          = 2 points. Then the MSPC rule "always calculate one opponent move deeper": play their best reply for them = 1 point.
     After every step the board's own facts are shown (LC93). 7 points a position.
     Scoring and progression: the round's score goes to the Ranked "MSPC" module rank (V6.recordAnswer("think", level, credit)),
     XP, and an MSPC rating of its own (Elo-style: each position has the rating of the band it comes from, K 32), so the next round
     comes from the band around your rating. The summary shows the accuracy per MSPC step and where to train the weakest one.
     Free: one ranked round a day; Pro / VIP: unlimited (LC90.open({from:"ranked-mspc"})). No AI, no server engine. */
  const VERSION="9.136.0",ROUTE="ranked-mspc",N=8,KEY="lc120";
  const D=document,Q=(s,r)=>(r||D).querySelector(s),QA=(s,r)=>[].slice.call((r||D).querySelectorAll(s));
  const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const ic=n=>{try{return icon(n)}catch(e){return""}};
  const rd=(k,d)=>{try{const v=Store.get(k,d);return v==null?d:v}catch(e){return d}},wr=(k,v)=>{try{Store.set(k,v)}catch(e){}};
  const today=()=>new Date().toISOString().slice(0,10);
  const TIERS=["0-799","800-1199","1200-1599","1600-1999","2000+"],TR={"0-799":600,"800-1199":1000,"1200-1599":1400,"1600-1999":1800,"2000+":2200};
  const KINDS=["brilliant","great","punish","blunder","mistake","missed"],MAXP={M:1,S:1,P:2,C:4};
  const VAL={p:1,n:3,b:3,r:5,q:9,k:0};
  const other=c=>c==="w"?"b":"w";

  /* ---------------- pure helpers (tests/lc120_unit.test.js) ---------------- */
  function bandOf(r){r=+r||1000;return r<800?"0-799":r<1200?"800-1199":r<1600?"1200-1599":r<2000?"1600-1999":"2000+"}
  function elo(R,diff,score){const e=1/(1+Math.pow(10,(diff-R)/400));return Math.round(R+32*(score-e))}
  function materialDiff(fen,me){
    const rows=String(fen).split(" ")[0].split("/");let w=0,b=0;
    rows.forEach(r=>{for(const ch of r){const l=ch.toLowerCase();if(VAL[l]==null)continue;if(ch===l)b+=VAL[l];else w+=VAL[l]}});
    return me==="w"?w-b:b-w;
  }
  /* the squares of the pieces that can give a check or make a capture */
  function ccaSquares(fen){
    const out=new Set();try{const g=new Chess(fen);g.moves({verbose:true}).forEach(m=>{if(m.captured||/[+#]/.test(m.san))out.add(m.from)})}catch(e){}
    return[...out].sort();
  }
  function scoreP(picked,truth){
    const T=new Set(truth),P=new Set(picked);let hit=0,wrong=0;P.forEach(s=>{if(T.has(s))hit++;else wrong++});
    if(!T.size)return wrong?Math.max(0,1-wrong*.5):1;
    return Math.max(0,Math.min(1,(hit-wrong*.5)/T.size));
  }
  function summary(res){
    const s={M:0,S:0,P:0,C:0},m={M:0,S:0,P:0,C:0};
    res.forEach(r=>Object.keys(s).forEach(k=>{s[k]+=r[k]||0;m[k]+=MAXP[k]}));
    const pct={};Object.keys(s).forEach(k=>{pct[k]=m[k]?Math.round(s[k]/m[k]*100):0});
    const tot=Object.keys(s).reduce((a,k)=>a+s[k],0),max=Object.keys(m).reduce((a,k)=>a+m[k],0);
    const weak=Object.keys(pct).sort((a,b)=>pct[a]-pct[b])[0];
    return{pct:pct,total:max?Math.round(tot/max*100):0,weak:weak};
  }

  /* ---------------- data ---------------- */
  async function rpc(fn,args){
    try{const r=await LC26.sync.http("/rest/v1/rpc/"+fn,{method:"POST",headers:{},body:JSON.stringify(args||{})});
      try{if(r&&Array.isArray(r.data)&&typeof brilliantChecked==="function")r.data=r.data.map(brilliantChecked)}catch(e){}
      return r}catch(e){return{status:0,data:null}}
  }
  const usable=p=>p&&p.fen&&(Array.isArray(p.solution)&&p.solution[0]||p.best)&&(p.side==="w"||p.side==="b");
  async function load(R){
    const band=bandOf(R),i=TIERS.indexOf(band),seed="r"+Date.now().toString(36);
    let rows=[];
    for(const t of [band,TIERS[i+1],TIERS[i-1]].filter(Boolean)){
      const r=await rpc("mg_puzzles",{p_kinds:KINDS,p_tier:t,p_phase:null,p_eco:null,p_limit:30,p_offset:0,p_seed:seed+t});
      if(r&&r.status&&r.status>=400&&!rows.length)return{error:"The server answered HTTP "+r.status+(r.data&&r.data.message?": "+r.data.message:"")};
      if(r&&Array.isArray(r.data))rows=rows.concat(r.data.filter(usable).filter(p=>p.phase!=="opening"));
      if(rows.length>=N*2)break;
    }
    if(!rows.length)return{error:"No positions came back. Check your connection and try again."};
    /* one of each kind first, then the rest, never the same position twice */
    const seen=new Set(),pick=[];rows.sort(()=>Math.random()-.5);
    KINDS.forEach(k=>{const x=rows.find(p=>p.kind===k&&!seen.has(p.id));if(x&&pick.length<N){pick.push(x);seen.add(x.id)}});
    rows.forEach(p=>{if(pick.length<N&&!seen.has(p.id)){pick.push(p);seen.add(p.id)}});
    return{list:pick.sort(()=>Math.random()-.5)};
  }

  /* ---------------- state ---------------- */
  const ST=()=>Object.assign({r:0,n:0,best:0,day:"",rounds:0,hist:[]},rd(KEY,{}));
  const save=o=>wr(KEY,Object.assign(ST(),o));
  function myRating(){const s=ST();if(s.r)return s.r;let r=0;try{r=+V34.myRating()||0}catch(e){}try{if(!r)r=+(App.profile&&App.profile.elo)||0}catch(e){}return r||1000}
  function pro(){try{if(Admin.active)return true}catch(e){}try{return !!App.isPro()}catch(e){return false}}
  function canPlay(){if(pro())return true;const s=ST();return!(s.day===today()&&s.rounds>=1)}

  /* ---------------- the trainer ---------------- */
  let S=null;
  const sanOf=(fen,u)=>{try{const g=new Chess(fen),m=g.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]||"q"});return m?m.san:""}catch(e){return""}};
  const mv=u=>/^[a-h][1-8][a-h][1-8]/.test(u||"")?{from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]||undefined}:null;
  function cur(){return S&&S.list[S.i]}
  function shell(){
    return'<section class="section lc120" data-lc120><header class="page-head"><h1>'+ic("ranking-star")+' Ranked MSPC</h1><p class="muted">Real positions from Kyenzo’s games. Every one is played through the whole system: Move, Specifics, Priorities, Calculation. Your round score moves your MSPC rank.</p></header>'
      +'<div class="lc120-hud" data-lc120-hud></div>'
      +trainerShell("lc120-board","lc120-panel")+'</section>';
  }
  function hud(){
    const h=Q("[data-lc120-hud]");if(!h||!S)return;const s=ST();
    h.innerHTML='<span><b>'+(S.i+1)+'</b> / '+S.list.length+'</span><span>MSPC rating <b>'+(s.r||myRating())+'</b>'+(S.delta?' <em class="'+(S.delta>0?"up":"down")+'">'+(S.delta>0?"+":"")+S.delta+'</em>':'')+'</span><span>Round <b>'+Math.round(S.pts/Math.max(1,S.max)*100)+'%</b></span>';
  }
  function panel(html){const p=Q("#lc120-panel");if(p)p.innerHTML='<div class="lc120-step">'+html+'</div>'}
  const head=(k,t)=>'<p class="lc120-k"><span class="lc120-letter l-'+k+'">'+k+'</span> '+E(t)+'</p>';
  const facts=k=>{try{const p=cur();return LC93.html(k,{fen:p.fen,side:p.side,lastMove:mv(p.prev),prevFen:p.prev_fen||"",ucis:k==="P"?[]:(p.solution||[p.best])})}catch(e){return""}};
  function verdict(ok,txt){return'<p class="lc120-v '+(ok===true?"ok":ok===false?"no":"half")+'">'+(ok===true?ic("check")+" Right. ":ok===false?ic("xmark")+" Not quite. ":ic("circle-half-stroke")+" Partly. ")+E(txt||"")+'</p>'}
  function nextBtn(label,act){return'<div class="btn-row"><button type="button" class="btn btn-primary" data-lc120="'+act+'">'+E(label)+' '+ic("arrow-right")+'</button></div>'}

  function startPos(){
    const p=cur();if(!p)return finish();
    S.r={M:0,S:0,P:0,C:0};S.step="M";S.picks=new Set();
    const b=S.board,pv=mv(p.prev);
    try{b.orientation(p.side==="b"?"black":"white")}catch(e){}
    b.setInteractive(null);b.setTapMode(null);b.clearMarks();b.setArrows([]);
    if(p.prev_fen&&pv){b.setPosition(p.prev_fen,{animate:false});setTimeout(()=>{try{b.setPosition(p.fen,{animate:true,lastMove:{from:pv.from,to:pv.to}})}catch(e){}},450)}
    else b.setPosition(p.fen,{animate:false,lastMove:pv?{from:pv.from,to:pv.to}:null});
    hud();stepM();
  }
  /* M: their move and the threat */
  function stepM(){
    const p=cur(),last=p.prev&&p.prev_fen?sanOf(p.prev_fen,p.prev):"";
    panel(head("M","Move: what did their last move change?")
      +'<p>'+(last?"They just played <b>"+E(last)+"</b>.":"Look at their last move (highlighted).")+' Does it create a threat you must answer now?</p>'
      +'<div class="lc120-opts"><button type="button" class="btn btn-ghost" data-lc120-m="1">Yes, a real threat</button><button type="button" class="btn btn-ghost" data-lc120-m="0">No concrete threat</button></div>');
  }
  function answerM(yes){
    const p=cur();let th=null,ck=false;try{ck=new Chess(p.fen).in_check()}catch(e){}try{th=ck?null:LC83.threatOf(p.fen,other(p.side))}catch(e){th=null}
    const ok=(ck||!!th)===yes;S.r.M=ok?1:0;add(S.r.M,1);   /* 9.136.0: a check is something you must answer too */
    panel(head("M","Move")+verdict(ok,ck?"You are in check: that always comes first.":th?"Their threat: "+th.text+".":"There is no mate and no capture that wins material for them right now.")+facts("M")+nextBtn("Specifics","toS"));
  }
  /* S: material, and what they could win */
  function stepS(){
    S.step="S";S.sAns={};
    panel(head("S","Specifics: what does the board show?")
      +'<p><b>1.</b> Count the material.</p><div class="lc120-opts" data-lc120-g="mat"><button type="button" class="btn btn-ghost" data-lc120-s="mat:up">I am ahead</button><button type="button" class="btn btn-ghost" data-lc120-s="mat:eq">Material is level</button><button type="button" class="btn btn-ghost" data-lc120-s="mat:down">I am behind</button></div>'
      +'<p><b>2.</b> If it were their move, could they win one of your pieces?</p><div class="lc120-opts" data-lc120-g="loose"><button type="button" class="btn btn-ghost" data-lc120-s="loose:1">Yes</button><button type="button" class="btn btn-ghost" data-lc120-s="loose:0">No</button></div>');
  }
  function answerS(k,v){
    const g=Q('[data-lc120-g="'+k+'"]');if(!g||S.sAns[k]!=null)return;S.sAns[k]=v;
    QA("button",g).forEach(b=>{b.disabled=true;if(b.getAttribute("data-lc120-s")===k+":"+v)b.classList.add("is-picked")});
    if(S.sAns.mat==null||S.sAns.loose==null)return;
    const p=cur(),d=materialDiff(p.fen,p.side),truthMat=d>0?"up":d<0?"down":"eq";
    let loose=false,lw="";try{const L=LC83.cca(p.fen).myLoose;loose=L.length>0;if(loose)lw="your "+LC83.NAME[L[0].t]+" on "+L[0].sq}catch(e){}
    const a=S.sAns.mat===truthMat,b=(S.sAns.loose==="1")===loose,pts=(a?.5:0)+(b?.5:0);S.r.S=pts;add(pts,1);
    panel(head("S","Specifics")+verdict(pts===1?true:pts===0?false:null,(a?"Material: right. ":"Material: "+(truthMat==="up"?"you are ahead":truthMat==="down"?"you are behind":"level")+". ")+(b?"Your pieces: right.":loose?"They could win "+(lw||"one of your pieces")+".":"No capture of theirs wins something."))+facts("S")+nextBtn("Priorities","toP"));
  }
  /* P: the CCA scan by tapping */
  function stepP(){
    S.step="P";S.picks=new Set();const b=S.board;b.clearMarks();
    b.setTapMode(sq=>{
      const p=cur(),g=new Chess(p.fen),pc=g.get(sq);
      if(!pc||pc.color!==p.side)return;
      if(S.picks.has(sq)){S.picks.delete(sq);b.unmark("hl-sel")}else S.picks.add(sq);
      b.clearMarks();S.picks.forEach(s=>b.mark(s,"hl-sel"));
      const c=Q("[data-lc120-n]");if(c)c.textContent=S.picks.size;
    });
    panel(head("P","Priorities: your checks and captures")
      +'<p>Run your CCA scan. <b>Tap every piece of yours that can give a check or make a capture</b>, then press Done.</p>'
      +'<p class="small muted">Tapped: <b data-lc120-n>0</b>. Tap again to remove.</p>'
      +'<div class="btn-row"><button type="button" class="btn btn-primary" data-lc120="pdone">Done</button></div>');
  }
  function answerP(){
    const p=cur(),b=S.board,truth=ccaSquares(p.fen),picked=[...S.picks],sc=scoreP(picked,truth);
    b.setTapMode(null);b.clearMarks();truth.forEach(s=>b.mark(s,picked.indexOf(s)>=0?"hl-good":"hl-key"));picked.filter(s=>truth.indexOf(s)<0).forEach(s=>b.mark(s,"hl-bad"));
    const pts=Math.round(sc*2*10)/10;S.r.P=pts;add(pts,2);
    const miss=truth.filter(s=>picked.indexOf(s)<0),wrong=picked.filter(s=>truth.indexOf(s)<0);
    panel(head("P","Priorities")+verdict(sc>=.99?true:sc<=0.01?false:null,(truth.length?truth.length+" of your pieces can check or capture. ":"No check and no capture here. ")+(miss.length?"You missed "+miss.join(", ")+". ":"")+(wrong.length?"No check or capture from "+wrong.join(", ")+". ":""))+facts("P")+nextBtn("Calculation","toC"));
  }
  /* C: play the move, then one opponent move deeper */
  function stepC(){
    S.step="C";const p=cur(),b=S.board;b.clearMarks();b.setTapMode(null);
    b.setPosition(p.fen,{animate:false,lastMove:mv(p.prev)});
    panel(head("C","Calculation: play your move")+'<p>Pick your candidate, calculate their best answer to it (and any check, capture or attack), then play it on the board.</p>');
    S.mh=onMoveC;b.setOnMove(onMoveC);b.setInteractive(p.side);
  }
  function sol(p){return Array.isArray(p.solution)&&p.solution.length?p.solution:[p.best]}
  async function onMoveC(m){
    const p=cur(),b=S.board;if(!p||S.step!=="C")return;
    const g=new Chess(p.fen),x=g.move({from:m.from,to:m.to,promotion:m.promotion||"q"});if(!x){b.setPosition(p.fen,{animate:false});return}
    b.setInteractive(null);S.step="C-wait";
    const uci=x.from+x.to+(x.promotion||""),main=sol(p)[0];
    if(uci===main||uci.slice(0,4)===String(main).slice(0,4)&&!x.promotion){S.r.C=3;add(3,3);return deeper(x.san,true)}
    panel(head("C","Calculation")+'<p>'+ic("spinner")+' Checking '+E(x.san)+' with Stockfish…</p>');
    let r=null;try{r=await Promise.race([LC25.alt.check({fen:p.fen,from:x.from,to:x.to,promotion:x.promotion||"",san:x.san}),new Promise(res=>setTimeout(()=>res(null),9000))])}catch(e){r=null}
    if(r&&(r.tier==="full"||r.tier==="mostly")){S.r.C=2;add(2,3);return deeper(x.san,false,r)}
    S.r.C=0;add(0,3);add(0,1);
    const ms=mv(main);b.shake&&b.shake();
    setTimeout(()=>{b.setPosition(p.fen,{animate:false,lastMove:mv(p.prev)});if(ms)b.setArrows([{from:ms.from,to:ms.to}])},500);
    panel(head("C","Calculation")+verdict(false,x.san+" does not hold. "+(sanOf(p.fen,main)||"Another move")+" was the move"+(p.kind&&["blunder","mistake","missed"].indexOf(p.kind)>=0?" (Kyenzo missed it in the game).":" (Kyenzo found it in the game).")+(r&&r.text?" "+r.text:""))+facts("C")+nextBtn(S.i+1<S.list.length?"Next position":"See my round","next"));
    endPos();
  }
  function deeper(san,main,r){
    const p=cur(),b=S.board,line=sol(p);
    const g=new Chess(p.fen);const u=main?line[0]:null;let afterFen=null;
    if(main){g.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]||"q"});afterFen=g.fen()}
    if(!main||line.length<2){
      add(0,1);
      panel(head("C","Calculation")+verdict(true,(main?san+": the move Kyenzo "+(["blunder","mistake","missed"].indexOf(p.kind)>=0?"missed in the game.":"found in the game."):(r&&r.label||"Also good")+": "+san+" keeps the result. In the game the move was "+sanOf(p.fen,line[0])+"."))+facts("C")+nextBtn(S.i+1<S.list.length?"Next position":"See my round","next"));
      endPos();return;
    }
    S.step="C2";b.setPosition(afterFen,{animate:true,lastMove:mv(u)});
    panel(head("C","Calculation: one move deeper")+verdict(true,san+" is the move.")+'<p><b>Never stop on your own move.</b> What is their best answer? Play it for them.</p>');
    S.mh=async m2=>{
      if(S.step!=="C2")return;b.setInteractive(null);S.step="C-wait";
      const g2=new Chess(afterFen),y=g2.move({from:m2.from,to:m2.to,promotion:m2.promotion||"q"});
      const want=line[1],ok=y&&(y.from+y.to===String(want).slice(0,4));
      if(ok){S.r.C+=1;add(1,1)}else add(0,1);
      const ws=mv(want);b.setPosition(afterFen,{animate:false,lastMove:mv(u)});if(!ok&&ws)b.setArrows([{from:ws.from,to:ws.to}]);
      panel(head("C","Calculation")+verdict(ok,ok?"Yes: "+sanOf(afterFen,want)+" is their best answer.":"Their best answer is "+sanOf(afterFen,want)+(y?", not "+y.san:"")+". That is the move your calculation must see before you play.")+facts("C")+nextBtn(S.i+1<S.list.length?"Next position":"See my round","next"));
      endPos();
    };
    b.setOnMove(S.mh);b.setInteractive(other(p.side));
  }
  function add(got,max){S.pts+=got;S.max+=max;hud()}
  function endPos(){
    const p=cur(),credit=(S.r.M+S.r.S+S.r.P+S.r.C)/7;
    S.res.push(Object.assign({},S.r,{id:p.id,credit:credit}));
    const s=ST(),R=s.r||myRating(),nr=elo(R,TR[p.tier]||R,credit);S.delta=(S.delta||0)+(nr-R);save({r:nr,n:(s.n||0)+1});
    try{V6.recordAnswer("think",Math.max(1,TIERS.indexOf(p.tier)+1),credit)}catch(e){}
    try{V6.addXp("think",Math.round(4+8*credit))}catch(e){}
    try{Telemetry.log({e:"q",x:"lc120-"+(credit>=.8?"ok":"seen")})}catch(e){}
    hud();
  }
  function finish(){
    const sm=summary(S.res),s=ST(),name={M:"Move",S:"Specifics",P:"Priorities",C:"Calculation"};
    const where={M:["#think","Train M in the MSPC trainer"],S:["#middlegame","Train Specifics: Middlegame"],P:["#themes","Train your CCA scan: puzzles by theme"],C:["#think","Train Calculation in the MSPC trainer"]};
    save({best:Math.max(s.best||0,sm.total),day:today(),rounds:(s.day===today()?(s.rounds||0):0)+1,hist:(s.hist||[]).concat([{t:Date.now(),pct:sm.total,r:s.r}]).slice(-30)});
    try{FeatureChecklist.mark("mspc")}catch(e){}
    try{S.board.setInteractive(null);S.board.setTapMode(null)}catch(e){}
    const w=where[sm.weak];
    panel('<h2>'+ic("flag-checkered")+' Round done: '+sm.total+'%</h2>'
      +'<p>MSPC rating <b>'+ST().r+'</b> ('+(S.delta>=0?"+":"")+S.delta+' this round).</p>'
      +'<ul class="lc120-sum">'+Object.keys(name).map(k=>'<li><span class="lc120-letter l-'+k+'">'+k+'</span><span>'+name[k]+'</span><span class="lc120-bar"><span style="width:'+sm.pct[k]+'%"></span></span><b>'+sm.pct[k]+'%</b></li>').join("")+'</ul>'
      +'<p>Your weakest step this round: <b>'+name[sm.weak]+'</b>.</p>'
      +'<div class="btn-row"><button type="button" class="btn btn-primary" data-lc120="again">'+ic("rotate")+' Another ranked round</button><a class="btn btn-ghost" href="'+w[0]+'">'+E(w[1])+'</a><a class="btn btn-ghost" href="#ranked">Back to Ranked</a></div>');
    S.done=true;hud();
  }
  async function begin(view){
    if(!canPlay()){
      panel('<h2>Your free ranked round for today is done</h2><p>Free players get one Ranked MSPC round a day. Pro and VIP play as many as they like.</p><div class="btn-row"><button type="button" class="btn btn-gold" data-lc120="pro">'+ic("crown")+' '+(typeof LC173!=="undefined"?LC173.smallHTML():"Try Pro free")+'</button><a class="btn btn-ghost" href="#think">Train in the MSPC trainer</a></div>');
      return;
    }
    panel('<p>'+ic("spinner")+' Loading real positions from Kyenzo’s games around your rating ('+E(bandOf(myRating()))+')…</p>');
    const r=await load(myRating());
    if(r.error){panel('<p class="form-msg is-bad">'+E(r.error)+'</p><div class="btn-row"><button type="button" class="btn btn-primary" data-lc120="again">Try again</button></div>');return}
    S.list=r.list;S.i=0;S.res=[];S.pts=0;S.max=0;S.delta=0;S.done=false;startPos();
  }
  function mount(view){
    view.innerHTML=shell();
    S={view:view,board:Board(Q("#lc120-board",view),{}),list:[],i:0,res:[],pts:0,max:0,delta:0};
    const onClick=e=>{
      const m=e.target.closest&&e.target.closest("[data-lc120-m]");if(m&&S.step==="M"){e.preventDefault();S.step="M-done";answerM(m.getAttribute("data-lc120-m")==="1");return}
      const s=e.target.closest&&e.target.closest("[data-lc120-s]");if(s&&S.step==="S"){e.preventDefault();const v=s.getAttribute("data-lc120-s").split(":");answerS(v[0],v[1]);return}
      const b=e.target.closest&&e.target.closest("[data-lc120]");if(!b)return;e.preventDefault();const a=b.getAttribute("data-lc120");
      if(a==="toS")stepS();else if(a==="toP")stepP();else if(a==="pdone"&&S.step==="P"){S.step="P-done";answerP()}else if(a==="toC")stepC();
      else if(a==="next"){S.i++;S.board.setArrows([]);S.board.clearMarks();if(S.i<S.list.length)startPos();else finish()}
      else if(a==="again")begin(view);
      else if(a==="pro"){try{LC90.open({from:"ranked-mspc"})}catch(x){location.hash="#upgrades"}}
    };
    view.addEventListener("click",onClick);
    begin(view);
    return()=>{view.removeEventListener("click",onClick);try{S.board.destroy()}catch(e){}S=null};
  }
  /* the Ranked "MSPC" shuffle card opens this trainer instead of the old generic cases */
  function onDoc(e){
    const a=e.target.closest&&e.target.closest('[data-shuffle-mod="think"][data-shuffle-from="ranked"],[data-lc120-open]');
    if(!a)return;e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();location.hash="#"+ROUTE;
  }
  function card(r){
    try{
      if(r!=="ranked")return;const v=Q("#view");if(!v||Q("[data-lc120-card]",v))return;
      const c=D.createElement("section");c.className="panel pad lc120-card";c.setAttribute("data-lc120-card","");
      const s=ST();
      c.innerHTML='<div><b>'+ic("ranking-star")+' Ranked MSPC</b><p class="small muted">8 real positions from Kyenzo’s games, each through Move, Specifics, Priorities and Calculation. '+(s.r?"Your MSPC rating: <b>"+s.r+"</b>.":"Your first round places you.")+'</p></div><a class="btn btn-primary btn-sm" href="#'+ROUTE+'" data-lc120-open>'+ic("play")+' Start a ranked round</a>';
      const h=Q(".page-head",v);if(h&&h.nextSibling)h.parentNode.insertBefore(c,h.nextSibling);else v.prepend(c);
    }catch(e){}
  }
  function css(){
    if(Q("#lc120-css"))return;const s=D.createElement("style");s.id="lc120-css";
    s.textContent=".lc120-hud{display:flex;gap:12px;flex-wrap:wrap;font-size:14px;color:#94a3b8;margin:0 0 8px}.lc120-hud b{color:#e2e8f0}.lc120-hud em{font-style:normal;font-weight:700}.lc120-hud em.up{color:#4ade80}.lc120-hud em.down{color:#f87171}.lc120-step{display:grid;gap:8px}.lc120-k{margin:0;font-weight:700;display:flex;align-items:center;gap:8px}.lc120-letter{display:inline-grid;place-items:center;width:26px;height:26px;border-radius:8px;font-weight:800;color:#0f172a;background:#38bdf8}.lc120-letter.l-M{background:#f87171}.lc120-letter.l-S{background:#fbbf24}.lc120-letter.l-P{background:#a78bfa}.lc120-letter.l-C{background:#4ade80}.lc120-opts{display:flex;flex-wrap:wrap;gap:8px}.lc120-opts .btn,.lc120 .btn{min-height:44px}.lc120-opts .btn.is-picked{border-color:#38bdf8;color:#38bdf8}.lc120-v{margin:0;padding:8px 10px;border-radius:10px}.lc120-v.ok{background:rgba(74,222,128,.1);color:#4ade80}.lc120-v.no{background:rgba(248,113,113,.1);color:#fca5a5}.lc120-v.half{background:rgba(251,191,36,.1);color:#fbbf24}.lc120-sum{list-style:none;margin:0;padding:0;display:grid;gap:6px}.lc120-sum li{display:grid;grid-template-columns:26px 90px 1fr 44px;gap:8px;align-items:center}.lc120-bar{display:block;height:8px;border-radius:999px;background:#0f172a;overflow:hidden}.lc120-bar span{display:block;height:100%;background:#38bdf8}.lc120-card{display:flex;gap:10px;align-items:center;justify-content:space-between;flex-wrap:wrap;margin-bottom:12px}.lc120-card .btn{min-height:44px}";
    D.head.appendChild(s);
  }
  function init(){
    try{
      css();
      if(typeof MOUNT!=="undefined"){MOUNT[ROUTE]=mount;try{DOC_TITLES[ROUTE]="Ranked MSPC";ROUTE_TITLES[ROUTE]="Ranked MSPC"}catch(e){}}
      try{const lv=LC26.levels,o=lv.minLevel;if(lv&&!lv.__lc120){lv.__lc120=1;lv.minLevel=r=>r===ROUTE?o("ranked"):o(r)}}catch(e){}
      D.addEventListener("click",onDoc,true);
    }catch(e){console.error("lc120",e)}
  }
  function afterRender(r){card(r)}
  return{init:init,afterRender:afterRender,mount:mount,version:VERSION,_t:{play:u=>{const m=mv(u);if(S&&S.mh&&m)return S.mh(m)},bandOf:bandOf,elo:elo,materialDiff:materialDiff,ccaSquares:ccaSquares,scoreP:scoreP,summary:summary,load:load,ST:ST,save:save,canPlay:canPlay}};
})();
/*@@end lc120*/
