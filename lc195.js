/*@@module lc195*/
/* LC195 (9.138.0, asked by Kyenzo on 26 Dec 2026: "raad de zet in mijn partijen"): #guess. The player sits on Kyenzo's side of a game he won, twelve times it is his turn.
   The games and every sensible answer come ready from tools/guess_build.py (data/guess.json: his won games without a mistake, per moment what each move costs by Stockfish),
   so there is no engine, no waiting and nothing guessed: the same move 3 points, a move that is just as good also 3, a slightly weaker one 1.
   Games close to the player's own rating come first. Free: one game a day; Pro: no limit. Suite: python tests/run.py r9140, node tests/lc195_unit.test.js. */
const LC195=(()=>{
  "use strict";
  const VERSION="9.138.0",K="lc195",R="guess",W=typeof window!=="undefined"?window:{},D=typeof document!=="undefined"?document:null;
  const Q=(s,r)=>(r||D).querySelector(s);
  const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const ic=n=>'<i class="fa-solid fa-'+n+'" aria-hidden="true"></i>';
  const ls={get(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
  const st=()=>ls.get(K,{})||{},put=o=>ls.set(K,Object.assign(st(),o)),ymd=()=>{const d=new Date();return d.getFullYear()+"-"+(d.getMonth()+1)+"-"+d.getDate()};
  const route=()=>String(location.hash||"").replace(/^#/,"").split(/[?&\/]/)[0].toLowerCase();
  const pro=()=>{try{if(Admin.active)return true}catch(e){}try{return App.can("coachPaid")}catch(e){return false}};
  const elo=()=>{try{return +((App.profile||{}).elo)||1000}catch(e){return 1000}};
  const canPlay=()=>pro()||st().day!==ymd();
  const OKAY=20,NEAR=80,FULL=3;

  /* ================= pure ================= */
  /* what a guess is worth: {p points, k kind, cost centipawns or null when it is worse than everything on the list} */
  function judge(q,his,uci){
    const a=q[1]||{};if(uci===his)return{p:FULL,k:"same",cost:0};
    const l=a[uci]!=null?a[uci]:uci.length===4&&a[uci+"q"]!=null?a[uci+"q"]:null,h=a[his]||0;if(l==null)return{p:0,k:"off",cost:null};
    const d=Math.max(0,l-h);return d<=OKAY?{p:FULL,k:"good",cost:d}:d<=NEAR?{p:1,k:"near",cost:d}:{p:0,k:"off",cost:d};
  }
  /* the next game: not played lately, near this rating */
  function pick(G,r,done,not){return G.filter(g=>g.id!==not).map(g=>({g:g,o:(done[g.id]||0)*2000+Math.abs(g.r-r)+Math.random()*160})).sort((a,b)=>a.o-b.o).map(x=>x.g)[0]||null}
  const cost=(c,words)=>c==null?(words?"That gives something away.":"That costs more than three pawns."):words?(c>200?"That is a lot worse.":"That is clearly worse."):"That costs "+(c/100).toFixed(1)+" pawns.";
  const intro=g=>"I was rated "+g.r+" here, my opponent "+g.o+". "+(g.c==="w"?"I have White":"I have Black")+(g.op?", "+g.op:"")+".";

  /* ================= the page ================= */
  let G=null,S=null;
  async function load(){if(!G){const r=await fetch("data/guess.json?v=1");if(!r.ok)throw new Error("HTTP "+r.status);G=(await r.json()).games||[]}return G}
  const words=()=>{try{return LC194.simple()}catch(e){return false}};
  function homeHTML(){
    const s=st(),b=s.best||0,n=Object.keys(s.done||{}).length;
    return'<section class="lc195"><header class="page-head"><h1>Guess my move</h1></header><p class="muted">You sit in my chair, in a game I won. Twelve times it is your turn. Find what I played, or something just as good.</p>'
      +(canPlay()?'<div class="btn-row"><button type="button" class="btn btn-primary" data-lc195="go">'+ic("play")+(n?" Next game":" Start")+"</button></div>":'<div class="lc195-w"><p><b>That was today\'s game.</b> Tomorrow there is a new one.</p><div class="btn-row"><button type="button" class="btn btn-primary" data-lc195="pro">Play them all with Pro</button></div></div>')
      +(b?'<p class="small muted">Your best: '+b+" of "+FULL*12+" points"+(n>1?", "+n+" games played":"")+".</p>":'<p class="small muted">About five minutes. The games are around your own rating first.</p>')+"</section>";
  }
  function draw(){const v=Q("#view");if(!v||route()!==R)return;if(S&&S.box&&!v.contains(S.box)){v.innerHTML="";v.appendChild(S.box);return}if(!S)v.innerHTML=homeHTML()}
  async function start(){
    const v=Q("#view");if(!v||!canPlay())return;const old=S&&S.g&&S.g.id;stop();let L;try{L=await load()}catch(e){const m=Q(".lc195");if(m)m.insertAdjacentHTML("beforeend",'<p class="small" role="alert">The game could not be loaded ('+E(e&&e.message||"no connection")+"). Try again in a moment.</p>");return}
    const g=pick(L,elo(),st().done||{},old);if(!g||route()!==R)return;if(!pro())put({day:ymd()});
    S={g:g,m:g.m.split(" "),i:0,ply:0,pts:0,hit:0,res:[],box:D.createElement("section"),t:0,b:null,wait:false,hint:0};S.box.className="lc195";
    S.box.innerHTML='<div class="lc195-h"><b data-l="n"></b><span data-l="p"></span><button type="button" class="lc195-x" data-lc195="stop" aria-label="Stop">'+ic("xmark")+'</button></div><p class="lc195-i small muted">'+E(intro(g))+'</p><div class="lc195-b" data-l="b"></div><p class="lc195-q" data-l="q" aria-live="polite"></p><div class="btn-row" data-l="r"></div>';
    v.innerHTML="";v.appendChild(S.box);head();
    const X=S;S.b=LC126.board(L_("b"),new Chess().fen(),{flip:g.c==="b",side:g.c,locked:()=>!X.wait,onMove:guess});play();try{bringBoard(600)}catch(e){}
  }
  const L_=k=>Q('[data-l="'+k+'"]',S&&S.box);
  function head(){L_("n").textContent="Move "+Math.min(S.i+1,S.g.q.length)+" of "+S.g.q.length;L_("p").textContent=S.pts+(S.pts===1?" point":" points")}
  /* my moves and theirs up to the next moment, quickly */
  function play(){
    const q=S.g.q[S.i];if(!q)return finish();S.wait=false;L_("q").textContent=S.ply?"":"The opening first…";L_("r").innerHTML="";const X=S;
    const step=()=>{if(S!==X)return;if(S.ply>=q[0])return ask();const m=S.b.g.move(S.m[S.ply]);if(!m)return finish();S.ply++;S.b.set(S.b.g.fen(),[m.from,m.to]);S.t=setTimeout(step,W.__lc195Speed||(S.i?420:q[0]-S.ply>4?130:380))};
    S.t=setTimeout(step,W.__lc195Speed||300);
  }
  function ask(){S.wait=true;S.hint=0;S.fen=S.b.g.fen();head();L_("q").innerHTML="<b>Your move.</b> What did I play here?";buttons()}
  function buttons(){let l="Hint";try{l=LC194.hintLabel(S.hint)}catch(e){}L_("r").innerHTML=(S.hint<3?'<button type="button" class="btn btn-ghost btn-sm" data-lc195="hint">'+ic("lightbulb")+" "+l+"</button>":"")+'<button type="button" class="btn btn-quiet btn-sm" data-lc195="show">Show me</button>'}
  const his=()=>{const g=new Chess();g.load(S.fen);const m=g.move(S.m[S.ply]);return m?{u:m.from+m.to+(m.promotion||""),m:m}:null};
  /* the board plays the guess, takes it back (false), and then my own move comes on it */
  function guess(mv){
    if(!S||!S.wait)return false;const h=his(),X=S,to=mv.from+mv.to;if(!h)return false;S.wait=false;const j=judge(S.g.q[S.i],h.u,to===h.u.slice(0,4)?h.u:to+(mv.promotion||""));
    setTimeout(()=>{if(S===X)answer(j,h,mv.san,X.fen)},0);return false;
  }
  function answer(j,h,san,fen){
    S.wait=false;const p=Math.max(0,j.p-(S.hint?1:0)-(S.hint>1?1:0));S.pts+=p;if(j.k==="same")S.hit++;S.res.push(j.k);let why="";try{const f=LC83.solutionFacts(fen,[h.u],S.g.c);why=f&&f.text?f.text.replace(/^[^:]+: /,""):""}catch(e){}
    const t=j.k==="same"?"<b>That is what I played.</b>":j.k==="good"?"<b>"+E(san)+" is just as good.</b> I played "+E(h.m.san)+".":j.k==="near"?"<b>Not bad.</b> I played "+E(h.m.san)+", a little better.":j.k==="shown"?"<b>I played "+E(h.m.san)+".</b>":"<b>I played "+E(h.m.san)+".</b> "+E(san)+": "+cost(j.cost,words()).replace(/^That/,"that");
    why=why&&!/^a quiet move that prepares/i.test(why)?" "+why.charAt(0).toUpperCase()+why.slice(1):"";
    const m=S.b.g.move(S.m[S.ply]);S.ply++;S.b.set(S.b.g.fen(),[m.from,m.to]);S.i++;head();S.box.classList.remove("is-g","is-n","is-o");S.box.classList.add(j.k==="same"||j.k==="good"?"is-g":j.k==="near"?"is-n":"is-o");
    L_("q").innerHTML=t+E(why)+(p?' <span class="lc195-pt">+'+p+"</span>":"");L_("r").innerHTML='<button type="button" class="btn btn-primary" data-lc195="next">'+(S.i<S.g.q.length?"Go on":"The result")+"</button>";try{Q('[data-lc195="next"]',S.box).focus({preventScroll:true})}catch(e){}
  }
  function finish(){
    if(!S)return;clearTimeout(S.t);const max=FULL*S.g.q.length,s=st(),done=Object.assign({},s.done);done[S.g.id]=(done[S.g.id]||0)+1;const best=Math.max(s.best||0,S.pts),rec=S.pts>(s.best||0)&&!!s.best;put({done:done,best:best});
    const good=S.res.filter(x=>x==="same"||x==="good").length,x=S.pts/max;
    S.box.innerHTML='<div class="lc195-d"><p class="lc195-k">'+S.pts+" of "+max+"</p><h1>"+(x>=.8?"You think like me here.":x>=.5?"Good. You found most of the plan.":"This one was hard.")+"</h1><p>You found my move "+S.hit+(S.hit===1?" time":" times")+(good>S.hit?", and "+(good-S.hit)+" more just as good":"")+"."+(rec?" Your best so far.":"")+" I won this one"+(S.g.e==="mate"?" by mate":/resign/i.test(S.g.e||"")?" when my opponent gave up":/time/i.test(S.g.e||"")?" on time":"")+' in '+Math.ceil(S.m.length/2)+' moves.</p><div class="btn-row">'
      +(canPlay()?'<button type="button" class="btn btn-primary" data-lc195="go">Another game</button>':'<button type="button" class="btn btn-primary" data-lc195="pro">Play them all with Pro</button>')+'<a class="btn btn-ghost" href="#think">Train the same thinking</a></div></div>';
    S.end=true;try{V6.addXp("think",Math.min(24,S.pts),{noBench:true,noFw:true})}catch(e){}try{FeatureChecklist.mark("mspc")}catch(e){}try{D.dispatchEvent(new CustomEvent("lc-part",{detail:{k:"guess"}}))}catch(e){}
  }
  function stop(){if(S)clearTimeout(S.t);S=null}
  function click(e){
    const b=e.target&&e.target.closest&&e.target.closest("[data-lc195]");if(!b)return;const a=b.getAttribute("data-lc195");
    if(a==="go")return start();if(a==="stop"){stop();return draw()}if(a==="pro"){try{LC90.open({from:"guess"})}catch(x){location.hash="#upgrades"}return}
    if(!S)return;if(a==="next"){if(S.end)return;return S.i<S.g.q.length?play():finish()}
    if(!S.wait)return;const h=his();if(!h)return;
    if(a==="hint"){S.hint=Math.min(3,S.hint+1);const t=LC194.hint(S.fen,h.u,S.hint);if(t){if(t.sq){const q=Q('[data-sq="'+t.sq+'"]',S.box);if(q)q.classList.add("is-hint")}L_("q").innerHTML=(t.k?"<b>"+t.k+" first.</b> ":"")+E(t.t)}buttons();return}
    if(a==="show"){S.hint=0;answer({p:0,k:"shown",cost:null},h,h.m.san,S.fen)}
  }
  function mount(v){v=v||Q("#view");if(!v)return null;if(S&&S.box){v.innerHTML="";v.appendChild(S.box)}else v.innerHTML=homeHTML();return()=>{}}
  /* a row on the trainer page and on "One step at a time" */
  function rows(r){
    const g=r==="think"?Q('#view [data-lc189-steps]'):null;if(!g||Q("#view [data-lc195-row]"))return;const a=D.createElement("a");a.className="lc189-row";a.href="#guess";a.setAttribute("data-lc195-row","");a.innerHTML="<span><b>Guess my move</b><small>Play one of my won games, twelve times it is your turn</small></span>"+ic("chevron-right");g.after(a);
  }
  const CSS=".lc195{max-width:560px;margin:0 auto}.lc195-h{display:grid;grid-template-columns:auto 1fr auto;gap:12px;align-items:center;min-height:44px}.lc195-h span{color:#94a3b8;font-size:14px}.lc195-x{width:44px;height:44px;border:0;background:none;color:#94a3b8;font-size:18px;cursor:pointer}.lc195-i{margin:0 0 10px}.lc195-b{max-width:min(100%,520px);margin:0 auto}.lc195-q{min-height:52px;margin:14px 0 10px;font-size:16px;line-height:1.5}.lc195-pt{display:inline-block;margin-left:4px;color:#4ade80;font-weight:700}.lc195.is-g .lc195-b .lc126-b{box-shadow:0 0 0 3px rgba(34,197,94,.5)}.lc195.is-n .lc195-b .lc126-b{box-shadow:0 0 0 3px rgba(250,204,21,.45)}.lc195.is-o .lc195-b .lc126-b{box-shadow:0 0 0 3px rgba(148,163,184,.35)}"
    +".lc195-d{text-align:center;padding:28px 0}.lc195-d h1{margin:6px 0 10px}.lc195-d .btn-row{justify-content:center;margin-top:18px}.lc195-k{font-size:34px;font-weight:700;margin:0;color:#7dd3fc}.lc195-w{border-top:1px solid rgba(148,163,184,.18);border-bottom:1px solid rgba(148,163,184,.18);padding:14px 0;margin:14px 0}.lc195 .btn-row{margin-top:12px}";
  let wired=false;
  function init(){
    if(wired||!D)return;wired=true;try{MOUNT.guess=mount}catch(e){}const s=D.createElement("style");s.id="lc195-css";s.textContent=CSS;D.head.appendChild(s);D.addEventListener("click",click);W.addEventListener("hashchange",()=>{if(route()!==R)stop()});
    try{const o=LC26.levels.minLevel;if(o&&!o.__lc195){LC26.levels.minLevel=function(r){return r===R?1:o.apply(this,arguments)};Object.keys(o).forEach(k=>{LC26.levels.minLevel[k]=o[k]});LC26.levels.minLevel.__lc195=1}}catch(e){}
  }
  function afterRender(r){r=String(r||"").split("?")[0];if(r===R)draw();else if(r==="think"||r==="kgames")[700,2600].forEach(ms=>setTimeout(()=>{try{rows(route()==="kgames"?"think":route())}catch(e){}},ms))}
  return{init:init,afterRender:afterRender,version:VERSION,mount:mount,start:start,_t:{judge:judge,pick:pick,cost:cost,intro:intro,S:()=>S,st:st}};
})();
/*@@end lc195*/
