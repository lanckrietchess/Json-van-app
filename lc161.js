/*@@module lc161*/
/* LC161 (9.125.0): your own mistakes, as training.
   Every blunder and mistake from a reviewed game is stored on the device (MistakeLog: the Trim review and the background analysis of
   LC119). Home, My progress, the import page and the schedule all said "Fix 5 now", but the page behind it (#my-mistakes) only knew
   the misses inside the trainers: a player's own game mistakes could not be trained anywhere. Now that page opens with them.
     - One position once: the same mistake in three games is one puzzle that says so ("You made this mistake in 3 games").
     - Which ones first: what comes back today, then the ones made most often, then the most expensive. Filter per MSPC letter.
     - Right at the first try: it comes back after 3 days. Right again: fixed for good. Wrong or shown: once more at the end of this
       set, and again tomorrow.
     - The answer: Stockfish's move, or any move the browser's own Stockfish finds as good. A wrong move hears what it allows.
     - The explanation is the checked coach (LC83.diagnose with Stockfish's two lines, LC145's three facts, LC158's playable lines).
   Under every Trim report: "3 mistakes from this game are puzzles now" with one button. Everything stays on this device (localStorage
   lc161 {m: {id: {ok, n, due, at}}, fixed}); no server, no AI, no cost, open to everyone.
   Pure parts for the tests: status, grade, uniq, split, next, tier.
   Suites: node tests/lc161_unit.test.js, python tests/run.py r9125. */
const LC161=(()=>{
  "use strict";
  const VERSION="9.125.0",KEY="lc161",DAY=864e5,AGAIN=3,SET=5;
  const D=typeof document!=="undefined"?document:null,W=typeof window!=="undefined"?window:{};
  const Q=(s,r)=>(r||D).querySelector(s);
  const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const ic=n=>{try{return typeof icon==="function"?icon(n):""}catch(e){return""}};
  const ls={get:(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
  const route=()=>{try{return decodeURIComponent(String(location.hash||"").replace(/^#/,"")).toLowerCase().split(/[?&\/]/)[0]}catch(e){return""}};
  const LET={M:"Move",S:"Specifics",P:"Priorities",C:"Calculation"};
  const ASK={M:"What does their last move threaten?",S:"Which of your pieces is loose or badly placed?",P:"Look at every check and every capture first.",C:"What is their best answer to your move?"};
  const st=()=>{const s=ls.get(KEY,null);return s&&typeof s==="object"&&s.m&&typeof s.m==="object"?s:{m:{},fixed:0}};
  const plural=(n,a,b)=>n+" "+(n===1?a:b||a+"s");

  /* ================= pure ================= */
  const mid=t=>{const d=new Date(t);d.setHours(0,0,0,0);return+d};
  const wp=cp=>50+50*(2/(1+Math.exp(-.00368208*Math.max(-1500,Math.min(1500,+cp||0))))-1);
  /* t = when it was last seen in a game: a fixed mistake that is played again is open again */
  function status(r,now,t){return !r||!r.at?"new":r.ok>=2?(+t>r.at?"due":"fixed"):r.due>now?"wait":"due"}
  function grade(r,right,now){
    const o=Object.assign({ok:0,n:0},r||{});o.n++;o.at=now;
    if(right){o.ok=Math.min(2,(+o.ok||0)+1);o.due=mid(now)+AGAIN*DAY}else{o.ok=0;o.due=mid(now)+DAY}
    return o;
  }
  /* one position once; the newest game gives the puzzle, times = in how many games it happened */
  function uniq(L){
    const by={};(L||[]).forEach(x=>{if(!x||!x.fen||!x.san||!x.best)return;const k=String(x.fen).split(" ").slice(0,4).join(" ")+"|"+x.san,o=by[k];
      if(!o){by[k]=Object.assign({},x,{ids:[x.id],times:1});return}
      if(o.ids.indexOf(x.id)<0){o.ids.push(x.id);o.times++}if((+x.t||0)>(+o.t||0)){const ids=o.ids,n=o.times;by[k]=Object.assign({},x,{ids:ids,times:n})}});
    return Object.keys(by).map(k=>by[k]);
  }
  const recOf=(x,m)=>{let r=null;(x.ids||[x.id]).forEach(i=>{const q=m[i];if(q&&(!r||(+q.at||0)>(+r.at||0)))r=q});return r};
  function split(L,m,now){const o={due:[],wait:[],fixed:[]};L.forEach(x=>{const s=status(recOf(x,m),now,x.t);(s==="fixed"?o.fixed:s==="wait"?o.wait:o.due).push(x)});return o}
  function cost(x){const v=String(x.color)==="b"?-1:1,b=wp((+x.before||0)*v),a=wp((+x.after||0)*v);return Math.max(0,b-a)}
  function next(L,m,now,o){
    o=o||{};const s=split(L,m,now).due.filter(x=>!o.k||x.k===o.k),back=x=>status(recOf(x,m),now,x.t)==="due"?1:0;
    return s.sort((a,b)=>back(b)-back(a)||b.times-a.times||cost(b)-cost(a)||(+b.t||0)-(+a.t||0)).slice(0,o.n||SET);
  }
  /* before / after: the mover's evaluation in centipawns, with best play and after the move that was tried */
  function tier(before,after){const l=wp(before)-wp(after);return l<=5||l<=10&&after>=500?"full":l<=10?"close":"off"}

  /* ================= data ================= */
  /* checked only for the position that is shown (the log can hold 800 of them) */
  function legal(x){try{const g=new Chess(x.fen),m=g.move({from:x.best.slice(0,2),to:x.best.slice(2,4),promotion:x.best[4]||"q"});if(!m)return false;x.bestSan=m.san;const h=new Chess(x.fen);return !!h.move(x.san,{sloppy:true})}catch(e){return false}}
  let C={n:-1,L:[]};
  function list(){let A=[];try{A=MistakeLog.all()||[]}catch(e){A=[]}const n=A.length+"|"+(A.length?A[A.length-1].id:"");if(C.n!==n)C={n:n,L:uniq(A)};return C.L}
  function count(){const s=split(list(),st().m,Date.now());return{due:s.due.length,wait:s.wait.length,fixed:s.fixed.length}}
  const dayName=t=>new Date(t).toLocaleDateString("en-GB",{weekday:"long",day:"numeric",month:"long"});
  const svg=(x,s)=>{try{return LC126._t.boardSvg({fen:x.fen,flip:x.color==="b",size:s||120})||""}catch(e){return""}};
  const label=(x,san)=>x.num+(x.color==="b"?"...":".")+san;

  /* ================= the page block ================= */
  let K="",S=null;
  function panelHTML(){
    const L=list(),now=Date.now(),m=st().m,all=split(L,m,now),n=all.due.length;let h='<p class="lc161-k">From your own games</p>';
    if(!L.length)return h+'<h2>Your mistakes become puzzles here</h2><p>Review a game, and every mistake in it waits here until you find the better move yourself.</p><div class="btn-row"><a class="btn btn-primary" href="#trim">Review my last game</a><a class="btn btn-ghost" href="#import-games">Load all my games</a></div>';
    if(K&&!all.due.some(x=>x.k===K))K="";
    const pick=next(L,m,now,{k:K,n:SET}),stats=[all.wait.length?all.wait.length+" coming back":"",all.fixed.length?all.fixed.length+" fixed for good":""].filter(Boolean).join(" · ");
    if(!n){const d=all.wait.map(x=>recOf(x,m).due).sort((a,b)=>a-b)[0];
      return h+"<h2>All fixed for today</h2><p>"+(d?"The next one comes back on "+E(dayName(d))+".":"Every mistake is fixed for good.")+" Now play a game and look for them.</p>"+(stats?'<p class="small muted">'+E(stats)+"</p>":"")+'<div class="btn-row"><button type="button" class="btn btn-primary" data-lc161="play">'+ic("chess-knight")+' I’m going to play a game</button><a class="btn btn-ghost" href="#trim">Review a game</a></div>'}
    h+="<h2>"+plural(n,"mistake")+" to fix</h2><p>Find the better move yourself. Right at the first try and it comes back in 3 days. Right again and it is fixed for good.</p>";
    const per=["M","S","P","C"].map(k=>[k,all.due.filter(x=>x.k===k).length]).filter(x=>x[1]);
    if(per.length>1)h+='<div class="lc161-ks" role="group" aria-label="Which mistakes">'+[["",n]].concat(per).map(x=>'<button type="button" data-lc161-k="'+x[0]+'" aria-pressed="'+(K===x[0])+'">'+(x[0]?E(LET[x[0]]):"All")+" "+x[1]+"</button>").join("")+"</div>";
    h+='<button type="button" class="btn btn-primary lc161-go" data-lc161="go">Fix '+(pick.length===1?"it":pick.length)+" now</button>";
    h+='<div class="lc161-ths">'+pick.slice(0,3).map(x=>'<button type="button" class="lc161-th" data-lc161-one="'+E(x.id)+'">'+svg(x,120)+"<span><b>"+E(label(x,x.san))+"</b><small>"+(x.times>1?"in "+x.times+" games":E(x.opening&&x.opening!=="Other"?x.opening:LET[x.k]||""))+"</small></span></button>").join("")+"</div>";
    return h+(stats?'<p class="small muted">'+E(stats)+"</p>":"");
  }
  let MO=null;
  function paint(){
    const r=route();if(r!=="my-mistakes"&&r!=="srs"){if(MO){MO.disconnect();MO=null}if(S)stop();return}
    const v=Q("#view");if(!v)return;
    if(!MO&&typeof MutationObserver!=="undefined"){MO=new MutationObserver(()=>{if(!Q("[data-lc161-page]",v))paint()});MO.observe(v,{childList:true})}   /* the older page draws itself again: this block comes back */
    let b=Q("[data-lc161-page]",v);
    if(!b){b=S&&S.box||D.createElement("section");b.className="lc161 panel pad";b.setAttribute("data-lc161-page","");
      if(!b.__lc161){b.__lc161=1;b.addEventListener("click",e=>{if(e.target.closest&&e.target.closest("[data-sq]"))e.stopPropagation()})}   /* the older page reads data-sq as its own filter */
      const h=Q(".page-head",v);if(h&&h.parentNode===v)h.after(b);else v.prepend(b)}
    v.classList.toggle("lc161-on",!!S);if(!S)b.innerHTML=panelHTML();
    /* the misses inside the trainers keep their own part; an empty one is not shown twice */
    let t=0;try{const c=SRS.counts("all");t=Object.keys(c).reduce((a,k)=>a+(+c[k]||0),0)}catch(e){t=1}v.classList.toggle("lc161-only",!t);
    const mt=Q(".metrics",v);if(t&&mt&&mt.parentNode===v&&!Q(".lc161-h",v)){const h=D.createElement("h2");h.className="lc161-h";h.textContent="From the trainers";mt.before(h)}
    const go=W.__lc161Go;if(go&&!S){W.__lc161Go=null;start(go)}
  }

  /* ================= the trainer ================= */
  function start(o){
    o=o||{};const L=list(),m=st().m;let P=o.ids?o.ids.map(i=>L.filter(x=>x.ids.indexOf(i)>=0)[0]).filter((x,i,a)=>x&&a.indexOf(x)===i):next(L,m,Date.now(),{k:K,n:SET});
    if(!P.length)return;const v=Q("#view");if(!v)return;
    S={q:P.map(x=>({x:x})),i:0,n:P.length,right:0,fixed:0,box:Q("[data-lc161-page]",v)};if(!S.box){S=null;return}
    v.classList.add("lc161-on");show();try{S.box.scrollIntoView({block:"start"})}catch(e){}
  }
  function stop(){S=null;const v=Q("#view");if(v)v.classList.remove("lc161-on")}
  function show(){
    while(S.q[S.i]&&!legal(S.q[S.i].x))S.i++;
    const c=S.q[S.i];if(!c)return finish();const x=c.x,side=x.color==="b"?"b":"w";S.miss=0;S.hint=0;S.done=false;S.busy=false;
    S.box.innerHTML='<div class="lc161-top"><b>'+(c.again?"Once more":(S.i+1)+" of "+S.n)+"</b><span>"+E(x.opening&&x.opening!=="Other"?x.opening:LET[x.k]||"")+'</span><button type="button" class="btn btn-quiet btn-sm" data-lc161="stop">Stop</button></div>'
      +"<h2>You played "+E(label(x,x.san))+'. What is better?</h2><div class="lc161-b" data-lc161-b></div><p class="small muted lc161-side">'+(side==="w"?"White":"Black")+" to play. That is you."+(x.times>1?" You made this mistake in "+x.times+" games.":"")+'</p><div class="lc161-fb" data-lc161-fb role="status" aria-live="polite"></div>'
      +'<div class="btn-row"><button type="button" class="btn btn-ghost" data-lc161="hint">'+ic("lightbulb")+' Hint</button><button type="button" class="btn btn-ghost" data-lc161="show" hidden>Show me</button><button type="button" class="btn btn-primary" data-lc161="next" hidden>'+"Next</button></div>";
    S.B=LC126.board(Q("[data-lc161-b]",S.box),x.fen,{side:side,flip:side==="b",locked:()=>S&&(S.done||S.busy),onMove:mv=>{judge(mv);return true}});
    lines(x);   /* Stockfish works out both lines while the player thinks */
  }
  const say=(h,k)=>{const f=S&&Q("[data-lc161-fb]",S.box);if(f){f.className="lc161-fb"+(k?" is-"+k:"");f.innerHTML=h}};
  const btn=(a,on)=>{const b=S&&Q('[data-lc161="'+a+'"]',S.box);if(b)b.hidden=!on};
  const wait=ms=>new Promise(r=>setTimeout(r,ms));
  async function run(fen,n){for(let t=0;t<5;t++){try{return await Engine.analyse(fen,{movetime:450,multipv:n||1})}catch(e){if(!/supersed|cancel|busy/i.test(String(e&&e.message)))return null;await wait(350)}}return null}
  function lines(x){
    if(x.__p)return x.__p;
    return x.__p=(async()=>{try{
      if(!(await Engine.load()))return null;const v=x.color==="b"?-1:1,cp=l=>l?Engine.toCp(l)*v:null;
      const a=await run(x.fen,3),L=a&&a.lines||[],l0=L[0],hit=L.filter(l=>l.pv&&l.pv[0]===x.best)[0]||l0;if(!l0)return null;
      const g=new Chess(x.fen),m=g.move(x.san,{sloppy:true}),r=m&&!g.game_over()?await run(g.fen()):null,l1=r&&r.lines&&r.lines[0]||null;
      return{first:l0.pv&&l0.pv[0]||"",before:cp(l0),after:l1?cp(l1):(+x.after||0)*v,x:{fen:x.fen,no:x.num,played:{san:m.san,from:m.from,to:m.to,promotion:m.promotion||""},bestUci:hit.pv[0],bestPv:hit.pv.slice(0,12),replyUci:l1&&l1.pv&&l1.pv[0]||"",replyPv:l1&&l1.pv?l1.pv.slice(0,12):[],replyMate:l1&&l1.mate!=null?l1.mate:null,before:cp(l0),after:l1?cp(l1):(+x.after||0)*v}};
    }catch(e){return null}})();
  }
  const within=(p,ms)=>Promise.race([p,wait(ms).then(()=>null)]);
  /* the weekly test (LC190): a few of your most expensive mistakes, and whether a move is as good as Stockfish's first choice */
  function pick(n){const L=list().slice().sort((a,b)=>cost(b)-cost(a)).slice(0,12).sort(()=>Math.random()-.5),o=[];for(const x of L){if(o.length>=n)break;if(legal(x))o.push(x)}return o}
  async function good(x,u){
    const same=(a,b)=>!!a&&!!b&&a.slice(0,4)===b.slice(0,4);if(same(x.best,u))return true;const g=new Chess(x.fen);if(!g.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]||"q"}))return false;if(g.in_checkmate())return true;if(g.game_over())return false;
    const L=await within(lines(x),6000);if(!L)return false;if(same(L.first,u))return true;const r=await within(run(g.fen()),4000),l=r&&r.lines&&r.lines[0];return!!l&&tier(L.before,Engine.toCp(l)*(x.color==="b"?-1:1))==="full";
  }
  async function judge(mv){
    const me=S,x=S.q[S.i].x,u=mv.from+mv.to+(mv.promotion||""),same=(a,b)=>a&&b&&(a===b||a.slice(0,4)===b.slice(0,4)&&!mv.promotion);if(S.busy)return;S.busy=true;
    if(same(x.best,u))return solved(mv.san);
    const old=(()=>{try{const m=new Chess(x.fen).move(x.san,{sloppy:true});return m?m.from+m.to:""}catch(e){return""}})()===u.slice(0,4);
    say("Checking your move…");const L=await within(lines(x),7000);if(S!==me||S.q[S.i].x!==x||S.done)return;
    if(L&&same(L.first,u))return solved(mv.san);
    let what="";
    if(old&&L){try{const d=LC145.concrete(L.x);what=d&&d.punish||""}catch(e){}}
    else if(!old){try{
      const g=new Chess(x.fen);g.move({from:mv.from,to:mv.to,promotion:mv.promotion||"q"});if(g.in_checkmate())return solved(mv.san,true);
      const r=L&&!g.game_over()?await run(g.fen()):null,l=r&&r.lines&&r.lines[0];if(S!==me||S.q[S.i].x!==x||S.done)return;
      if(l){const af=Engine.toCp(l)*(x.color==="b"?-1:1),t=tier(L.before,af);if(t==="full")return solved(mv.san,true);
        if(t==="close"){back(x);return say("<b>"+E(mv.san)+" is playable.</b> There is a stronger move. Look once more.")}
        const d=LC83.diagnose({fen:x.fen,color:x.color,played:{from:mv.from,to:mv.to,promotion:mv.promotion||"q",san:mv.san},bestUci:L.x.bestUci,bestPv:L.x.bestPv,replyUci:l.pv&&l.pv[0]||"",replyPv:(l.pv||[]).slice(0,12),replyMate:l.mate!=null?l.mate:null,evBefore:L.before,evAfter:af});what=d&&d.what||""}}catch(e){}}
    S.miss++;back(x);say("<b>"+(old?"That is the move from your game.":"Not this one.")+"</b> "+E(what)+(S.miss===1&&ASK[x.k]?' <span class="lc161-ask">'+E(ASK[x.k])+"</span>":""),"off");btn("show",true);
  }
  function back(x){const me=S;setTimeout(()=>{if(S===me&&S.q[S.i]&&S.q[S.i].x===x&&!S.done){try{S.B.set(x.fen)}catch(e){}S.busy=false}},900)}
  async function solved(san,also){
    const c=S.q[S.i],x=c.x,me=S,clean=!S.miss&&!S.hint&&!S.shown;S.done=true;
    if(!c.again){const s=st(),r=grade(recOf(x,s.m),clean,Date.now());x.ids.forEach(i=>{s.m[i]=r});if(r.ok>=2){s.fixed=(+s.fixed||0)+1;S.fixed++}ls.set(KEY,s);if(clean){S.right++;try{V6.addXp("think",r.ok>=2?15:10,{noBench:true,noFw:true})}catch(e){}}
      if(!clean)S.q.push({x:x,again:true});c.r=r}
    const r=c.r,head=S.shown?"<b>The better move: "+E(label(x,san))+".</b> You see it again at the end.":"<b>Yes: "+E(label(x,san))+".</b> "+(also?"That is just as good as "+E(x.bestSan)+". ":"")+(c.again?"Tomorrow it comes back once.":r&&r.ok>=2?"Fixed for good.":clean?"It comes back in 3 days.":"You see it again at the end.");
    S.shown=false;say(head+'<div data-lc161-why class="lc161-why"></div>'+friend(x),"good");btn("hint",false);btn("show",false);btn("next",true);const nb=Q('[data-lc161="next"]',S.box);if(nb){nb.textContent=S.i+1<S.q.length?"Next mistake":"Finish";try{nb.focus({preventScroll:true})}catch(e){}}
    const L=await within(lines(x),9000),w=Q("[data-lc161-why]",me.box);if(S!==me||!w||!L)return;
    try{const k=LC145.concrete(L.x);if(k&&k.diag&&k.diag.train&&!c.again)(S.like=S.like||[]).push(k.diag.train.theme);if(k){w.innerHTML=LC145.concreteHTML(k,{})+(typeof LC158!=="undefined"?LC158.bar(k.diag,{fen:x.fen,flip:x.color==="b",played:L.x.played}):"");if(typeof LC158!=="undefined")LC158.attach(w,{set:(f,m)=>{if(S===me)S.B.set(f,m?[m.from,m.to]:[])}})}}catch(e){}
  }
  /* LC207: the one you just fixed is a good puzzle for a friend */
  function friend(x){try{if(typeof LC207==="undefined")return"";const m=new Chess(x.fen).move(x.san,{sloppy:true}),v=x.color==="b"?-1:1;return m?LC207.link({fen:x.fen,played:m.from+m.to+(m.promotion||""),best:x.best,san:m.san,no:x.num,cost:LC207._t.costOf((+x.before||0)*v,(+x.after||0)*v)}):""}catch(e){return""}}
  function reveal(){
    const x=S.q[S.i].x;S.shown=true;S.busy=true;try{S.B.set(x.fen);S.B.move({from:x.best.slice(0,2),to:x.best.slice(2,4),promotion:x.best[4]||"q"})}catch(e){}solved(x.bestSan);
  }
  function finish(){
    const s=S,left=count();S.done=true;
    S.box.innerHTML='<p class="lc161-k">Done</p><h2>'+s.right+" of "+s.n+" right at the first try</h2><p>"+(s.fixed?plural(s.fixed,"mistake")+" fixed for good. ":"")+(s.right<s.n?"The ones you missed come back tomorrow, the others in 3 days.":"They come back in 3 days, to see if it sticks.")+" The real test is your next game.</p>"
      +'<div class="btn-row"><button type="button" class="btn btn-primary" data-lc161="play">'+ic("chess-knight")+" I’m going to play a game</button>"+(left.due?'<button type="button" class="btn btn-ghost" data-lc161="more">Fix '+Math.min(SET,left.due)+" more</button>":"")+'<a class="btn btn-ghost" href="#system">My training schedule</a></div>'
      +(typeof LC198!=="undefined"?LC198.likeHTML(LC198.like(s.like,x=>{try{return!!ThemePuzzles.theme(x)}catch(e){return false}})):"");   /* LC198: the same ideas from other games */
    const v=Q("#view");if(v)v.classList.remove("lc161-on");S=null;try{s.box.scrollIntoView({block:"start"})}catch(e){}
    try{D.dispatchEvent(new CustomEvent("lc-part"))}catch(e){}   /* today's session (LC188): this part is done */
  }

  /* ================= under every Trim report ================= */
  function trimHTML(T){
    try{if(typeof LC42!=="undefined"&&LC42.owns())return""}catch(e){}
    try{const A=T&&T.A,g=A&&A.review&&gameSig(A);if(!g)return"";const ids=A.review.items.filter(it=>it.color===A.user&&(it.cls==="blunder"||it.cls==="mistake")&&it.best).map(it=>g+"|"+it.i);if(!ids.length)return"";
      return'<div class="panel lc161-tr" data-lc161-tr><b>'+(ids.length===1?"This mistake is a puzzle now":"These "+ids.length+" mistakes are puzzles now")+'</b><p class="small">Find the better move yourself, on the board. That is how it sticks.</p><button type="button" class="btn btn-primary btn-sm" data-lc161-fix="'+E(ids.join(","))+'">Fix '+(ids.length===1?"it":"them")+" now</button></div>"}catch(e){return""}
  }
  let hooked=false;
  function hook(){try{if(hooked||typeof V34==="undefined"||!V34.reportExtra)return;hooked=true;const ox=V34.reportExtra;V34.reportExtra=function(T){let h="";try{h=ox.call(V34,T)||""}catch(e){}return trimHTML(T)+h};Object.keys(ox).forEach(k=>{V34.reportExtra[k]=ox[k]})}catch(e){}}

  /* ================= events ================= */
  function goto(o){W.__lc161Go=o||{};if(route()==="my-mistakes"||route()==="srs")paint();else location.hash="#my-mistakes"}
  function onClick(e){
    const t=e.target&&e.target.closest?e.target:null;if(!t)return;
    const f=t.closest("[data-lc161-fix]");if(f){e.preventDefault();goto({ids:f.getAttribute("data-lc161-fix").split(",")});return}
    if(t.closest("[data-lc161-start]")){e.preventDefault();goto(count().due?{}:null);return}
    const one=t.closest("[data-lc161-one]");if(one){e.preventDefault();const P=next(list(),st().m,Date.now(),{k:K,n:SET}),id=one.getAttribute("data-lc161-one");start({ids:[id].concat(P.map(x=>x.id).filter(i=>i!==id))});return}
    const k=t.closest("[data-lc161-k]");if(k){e.preventDefault();K=k.getAttribute("data-lc161-k")||"";paint();return}
    const a=t.closest("[data-lc161]");if(!a||!a.getAttribute("data-lc161"))return;const act=a.getAttribute("data-lc161");e.preventDefault();
    if(act==="go"||act==="more"){start();return}
    if(act==="play"){try{LC126.preGame()}catch(x){location.hash="#trim"}return}
    if(!S)return;
    if(act==="stop"){stop();paint();return}
    if(act==="next"){S.i++;show();try{S.box.scrollIntoView({block:"nearest"})}catch(x){}return}
    if(act==="show"){reveal();return}
    if(act==="hint"){const x=S.q[S.i].x;S.hint=Math.min(3,S.hint+1);const h=LC194.hint(x.fen,x.best,S.hint);if(h){if(h.sq){const q=Q('[data-sq="'+h.sq+'"]',S.box);if(q)q.classList.add("is-hint")}say((h.k?"<b>"+h.k+" first.</b> ":"")+E(h.t));const b=Q('[data-lc161="hint"]',S.box);if(b){b.lastChild.textContent=" "+LC194.hintLabel(S.hint);b.hidden=S.hint>=3}}btn("show",S.hint>=2)}
  }
  function css(){
    if(!D||Q("#lc161-css"))return;const s=D.createElement("style");s.id="lc161-css";
    s.textContent="#view.lc161-on>*:not([data-lc161-page]){display:none!important}#view.lc161-only>.metrics,#view.lc161-only>.seg,#view.lc161-only>.srs36-actions,#view.lc161-only>.section,#view:has(>.lc161)>.page-head p{display:none!important}.lc161 [hidden]{display:none!important}.lc161-h{margin:26px 0 8px;font-size:1.15rem}.lc161{display:grid;gap:12px;border:1px solid rgba(56,189,248,.45);margin:0 0 18px;min-width:0}.lc161 h2{margin:0;font-size:1.35rem;line-height:1.2}.lc161 p{margin:0}.lc161-k{color:#38bdf8;font-weight:700;font-size:.85rem}"
      +".lc161-ks{display:flex;flex-wrap:wrap;gap:8px}.lc161-ks button{min-height:44px;padding:8px 14px;border-radius:999px;border:1px solid #334155;background:#0f172a;color:#e2e8f0;font:inherit;font-size:.92rem;font-weight:600;cursor:pointer}.lc161-ks button[aria-pressed=true]{border-color:#38bdf8;color:#38bdf8}.lc161-go{min-height:52px;width:100%;max-width:420px;justify-content:center}"
      +".lc161-ths{display:grid;grid-template-columns:repeat(3,minmax(0,140px));gap:10px}.lc161-th{display:grid;grid-template-columns:minmax(0,1fr);gap:6px;padding:0;border:0;background:none;color:#e2e8f0;font:inherit;text-align:left;cursor:pointer;min-width:0}.lc161-th svg{width:100%;height:auto;border-radius:8px;display:block}.lc161-th>span{min-width:0}.lc161-th b,.lc161-th small{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.lc161-th small{color:#94a3b8;font-size:.8rem}"
      +".lc161-top{display:flex;align-items:center;gap:10px;min-width:0}.lc161-top b{color:#38bdf8;white-space:nowrap}.lc161-top span{flex:1;min-width:0;color:#94a3b8;font-size:.88rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.lc161-b{width:min(100%,460px,62vh)}.lc161-side{margin-top:-6px!important}.lc161-fb{min-height:1.6em;line-height:1.5}.lc161-fb.is-good>b{color:#4ade80}.lc161-fb.is-off>b{color:#f87171}.lc161-ask{display:block;color:#cbd5e1;margin-top:4px}.lc161-why{margin-top:10px}"
      +".lc161 .btn-row .btn{min-height:48px}.lc161-tr{margin:14px 0;padding:14px 16px;border:1px solid #38bdf8;border-radius:14px;display:grid;gap:6px;justify-items:start}.lc161-tr p{margin:0}"
      +"@media(min-width:900px){#view.lc161-on .lc161{grid-template-columns:minmax(0,480px) minmax(0,1fr);column-gap:28px;align-items:start}#view.lc161-on .lc161>.lc161-top,#view.lc161-on .lc161>h2{grid-column:1/-1}#view.lc161-on .lc161>.lc161-b{grid-row:3/7}#view.lc161-on .lc161>*:not(.lc161-top):not(h2):not(.lc161-b){grid-column:2}}";
    D.head.appendChild(s);
  }
  function init(){try{css();hook();D.addEventListener("click",onClick,true)}catch(e){console.error("lc161",e)}}
  function afterRender(){try{hook();paint()}catch(e){console.error("lc161",e)}}
  return{init:init,afterRender:afterRender,version:VERSION,count:count,go:goto,list:list,pick:pick,good:good,_t:{status:status,grade:grade,uniq:uniq,split:split,next:next,cost:cost,tier:tier,recOf:recOf,trimHTML:trimHTML,panelHTML:panelHTML,state:()=>S,DAY:DAY,mid:mid}};
})();
if(typeof module!=="undefined"&&module.exports)module.exports=LC161;
/*@@end lc161*/
