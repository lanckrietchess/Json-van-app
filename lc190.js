/*@@module lc190*/
const LC190=(()=>{
  "use strict";
  /* LC190 (9.135.0, asked by Kyenzo on 26 Dec 2026: "ik wil dat elke stap van MSPC apart getraind kan worden ... M: elke dreiging, blunder en nieuwe zwakte
     aanduiden, S: aanduiden wat er specifiek is en dan het plan, P: alle checks, captures en attacks die de moeite zijn, C: berekenen, en dan allemaal samen, uit
     mijn partijen"): #steps, one step of MSPC at a time.
       M   tap every piece of yours they can win, and every piece they left for you. Some positions have none: "Nothing" is an answer too
       S   first the feature (tap it on the board), then the plan that belongs to it
       P   play every check, every capture worth a look and every attack; each one goes back, the counters say what is still missing
       C   the line is read out, the pieces stand still: tap the move that comes at the end of it
       T   (9.138.0) how much time is this move worth: a few seconds (take back), half a minute (nothing happens), or the moment of the game
     And once a week "Test yourself": two of each, one try, next to the result of last time.
     Five positions a round, from his own games, at the player's own rating. The positions come with their answers (data/steps/<step>-<band>.json, about 60 each,
     made by tools/steps_build.mjs from the board: exchanges counted, checks and mates from the rules, the only-move lines for C), and python-chess checked every
     answer again (tests/lc190_truth.test.py). So it is instant, it works without a connection after the first time, and nothing is guessed.
     Free: one round a day per step; Pro: no limit. Suites: python tests/run.py r9138, python3 tests/lc190_truth.test.py. */
  const VERSION="9.138.0",K="lc190",N=5,W=typeof window!=="undefined"?window:{},D=typeof document!=="undefined"?document:null;
  const Q=(s,r)=>(r||D).querySelector(s),QA=(s,r)=>Array.from((r||D).querySelectorAll(s));
  const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const ic=n=>'<i class="fa-solid fa-'+n+'" aria-hidden="true"></i>';
  const ls={get(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
  const st=()=>ls.get(K,{})||{},put=o=>ls.set(K,Object.assign(st(),o));
  const route=()=>String(location.hash||"").replace(/^#/,"").split(/[?&\/]/)[0].toLowerCase();
  const F="abcdefgh",NAME={p:"pawn",n:"knight",b:"bishop",r:"rook",q:"queen",k:"king"};

  const turnOf=fen=>String(fen).split(" ")[1];
  const game=fen=>{const g=new Chess();return g.load(fen)?g:null};
  /* piece placement: {e4: {t: "p", c: "w"}} */
  const parse=fen=>{const o={};String(fen).split(" ")[0].split("/").forEach((r,i)=>{let c=0;r.split("").forEach(x=>{if(/\d/.test(x))c+=+x;else{o[F[c]+(8-i)]={t:x.toLowerCase(),c:x===x.toLowerCase()?"b":"w"};c++}})});return o};
  const PLANS={passer:"Push the passed pawn",kingin:"Bring the king to the centre",file:"Put a rook or the queen on the open file",trade:"Trade pieces: you are ahead",defend:"Guard the piece they attack",attack:"Attack a piece that cannot be guarded well",castle:"Bring the king to safety first"};

  /* ================= the page ================= */
  const STEPS={M:["Move","See what they threaten","Tap your pieces they can win, and their pieces you can take."],S:["Specifics","Say what is special, then the plan","Point at the feature. Then pick the plan that fits it."],P:["Priorities","Find every check, capture and attack","Play them one by one. Each move goes back."],C:["Calculation","Calculate without moving","The pieces stand still. You see the line in your head."],T:["Time","Say how long a move deserves","How much time is this move worth?"]};
  /* 9.138.0 (asked by Kyenzo): how much time is this move worth. Data: tools/worth_build.py (his own games, proven by Stockfish) */
  const WORTH=["A few seconds","Half a minute","Take my time"],WNOT=["You would waste time here.","You would miss the moment of the game."];
  /* the test of the month: three positions of M, S, P, C and T, no answers in between, and a result you can put next to the last one */
  const TEST=["M","S","P","C","T"],EACH=2;
  /* O (9.138.0, asked by Kyenzo): the weekly test also asks two of your own mistakes again, out of games you reviewed (LC161) */
  const OWN=["Your own games","Find the better move in your own game","What is better? Tap from and to."],INFO=k=>k==="O"?OWN:STEPS[k];
  function own(n){try{return LC161.pick(n).map(x=>({k:"O",p:{id:x.id,fen:x.fen,prev:"",san:"",tier:band(elo())},s:{x:x}}))}catch(e){return[]}}
  const TIERS=["0-799","800-1199","1200-1599","1600-1999","2000+"];
  const elo=()=>{try{const p=App.profile||{};return +(p.elo||0)||1000}catch(e){return 1000}};
  const band=r=>r<800?TIERS[0]:r<1200?TIERS[1]:r<1600?TIERS[2]:r<2000?TIERS[3]:TIERS[4];
  const pro=()=>{try{if(Admin.active)return true}catch(e){}try{return App.can("coachPaid")}catch(e){return false}};
  const ymd=()=>{const d=new Date();return d.getFullYear()+"-"+(d.getMonth()+1)+"-"+d.getDate()};
  const canPlay=k=>pro()||((st().day||{})[k]!==ymd());
  let S=null;const DATA={};
  /* step T: every kind in a round, and never in a row that gives it away */
  function pickT(k,L,n){if(k!=="T")return L.slice(0,n);const of=a=>L.filter(x=>+x.a===a),c=of(2),h=of(1),q=of(0),out=n<4?[c[0],Math.random()<.5?h[0]:q[0]]:[c[0],c[1],h[0],h[1],q[0]];return out.filter(Boolean).slice(0,n).sort(()=>Math.random()-.5)}
  /* positions not seen lately come first */
  async function load(k,n){
    const b=TIERS.indexOf(band(elo())),f=k.toLowerCase()+"-"+b,seen=st().seen||{};if(!DATA[f]){const r=await fetch("data/steps/"+f+".json?v=1");if(!r.ok)throw new Error("HTTP "+r.status);DATA[f]=await r.json()}
    const num=n||N,L=pickT(k,DATA[f].slice().map(x=>({x:x,o:(seen[x.i]||0)*10+Math.random()})).sort((a,b)=>a.o-b.o).map(y=>y.x),num),m=Object.assign({},seen);L.forEach(x=>{m[x.i]=(m[x.i]||0)+1});
    const ks=Object.keys(m);if(ks.length>1500)ks.slice(0,400).forEach(z=>{delete m[z]});put({seen:m});return L.map(o=>({p:{id:o.i,fen:o.f,prev:o.v,san:o.w,tier:TIERS[b]},s:k==="M"?{t:o.t.map(y=>({sq:y[0],me:!!y[1],why:y[2],isNew:!!y[3]}))}:k==="P"?{t:o.t.map(y=>({k:y[0]==="k"?"check":y[0]==="c"&&typeof y[3]==="number"?"capture":"attack",u:y[1],san:y[2],gain:y[3],what:String(y[3]||"")}))}
      :k==="T"?{a:+o.a,why:o.y,best:o.b}:k==="C"?{n:o.u.length-1,uci:o.u,san:o.s,ask:o.x?"":o.u[o.u.length-1],x:o.x||"",t:o.t||"",by:o.b||""}:{f:{k:o.k,q:o.q,sq:o.sq,why:o.y,file:o.k==="open"},plan:o.p,opts:o.o.slice().sort(()=>Math.random()-.5),best:o.b}}));
  }
  function homeHTML(){
    const s=st().best||{},T=tests(),last=T[T.length-1],wait=testWait();return'<section class="lc190"><header class="page-head"><h1>One step at a time</h1></header><p class="muted">MSPC has four steps. Train the one that costs you points, five positions a round, all from my own games.</p><div class="lc190-l">'
      +Object.keys(STEPS).map(k=>'<button type="button" class="lc190-row" data-lc190-go="'+k+'"><span class="lc190-k">'+k+"</span><span><b>"+E(STEPS[k][1])+"</b><small>"+E(STEPS[k][0])+(s[k]!=null?" · best round "+s[k]+" %":"")+(canPlay(k)?"":" · again tomorrow, or with Pro")+"</small></span></button>").join("")
      +'<button type="button" class="lc190-row" data-lc190-go="test"'+(wait?" disabled":"")+'><span class="lc190-k">'+ic("clipboard-check")+"</span><span><b>Test yourself</b><small>"+(wait?"You did it this week"+(last?": "+last.all+" %":"")+". Again in "+wait+(wait===1?" day":" days"):(own(1).length?"Ten positions and two of your own mistakes":"Ten positions")+", the result at the end. Once a week"+(last?", last time "+last.all+" %":""))+"</small></span></button>"
      +'<a class="lc190-row" href="#ranked-mspc"><span class="lc190-k">'+ic("layer-group")+'</span><span><b>All four together</b><small>Ranked MSPC, eight positions</small></span></a></div></section>';
  }
  /* the page can be drawn again while a round runs (another module, a sync): the round, or its result, stays on the screen until the person leaves the page */
  let KEPT=null;
  const draw=h=>{const v=Q("#view");if(!v)return;v.innerHTML=h;KEPT=v.firstElementChild};
  const leave=()=>{clearTimeout(TM);S=null;KEPT=null};
  function mount(v){
    let k="";try{k=sessionStorage.getItem("lc190-go")||"";sessionStorage.removeItem("lc190-go")}catch(e){}
    if(KEPT&&(!k||S&&S.k===k)){v.replaceChildren(KEPT);return}
    leave();v.innerHTML=homeHTML();if(STEPS[k])start(k);
  }
  /* the weekly test: two positions of every step, one try each, the result at the end; kept on the device, at most 60 */
  const tests=()=>{const t=st().tests;return Array.isArray(t)?t:[]},NOW=()=>{try{return typeof W.__lc188Now==="function"?W.__lc188Now():Date.now()}catch(e){return Date.now()}};
  const testWait=()=>{const T=tests(),l=T[T.length-1];return l?Math.max(0,Math.ceil((l.at+6.5*864e5-NOW())/864e5)):0};
  async function startTest(){
    const v=Q("#view");if(!v||testWait())return;v.innerHTML='<section class="lc190"><p class="muted" aria-live="polite">Looking for the positions of your test…</p></section>';let L=[];
    try{for(const k of TEST){const l=await load(k,EACH);l.forEach(x=>{x.k=k});L=L.concat(l)}}catch(e){L=[]}
    if(route()!=="steps")return;if(L.length<TEST.length*EACH){v.innerHTML='<section class="lc190"><p>The positions did not come in. Check your connection and try again.</p><button type="button" class="btn btn-primary" data-lc190-go="test">Try again</button></section>';return}
    S={k:"M",L:L.concat(own(EACH)),i:0,pts:0,max:0,test:{},miss:[]};show();
  }
  const pcOf=a=>a&&a[1]?Math.round(100*a[0]/a[1]):0;
  function testDone(){
    const b=S.test,PART=TEST.concat(b.O?["O"]:[]),miss=S.miss||[],T=tests(),prev=T[T.length-1]||null,o={at:NOW(),all:pcOf([S.pts,S.max])};PART.forEach(k=>{o[k]=pcOf(b[k])});put({tests:T.concat(o).slice(-60)});
    const weak=PART.slice().sort((x,y)=>o[x]-o[y])[0],d=prev?o.all-prev.all:0;
    draw('<section class="lc190"><p class="muted">Test yourself</p><h1 class="lc190-big">'+o.all+" %</h1><p>"+(prev?(d>4?d+" points better than last time.":d<-4?-d+" points lower than last time. One test says little: look at the row below.":"About the same as last time."):"This is your first one. Next week you see what changed.")+'</p><ul class="lc190-t">'
      +PART.map(k=>'<li><span class="lc190-k">'+(k==="O"?ic("chess-knight"):k)+"</span><span><b>"+E(INFO(k)[0])+'</b><i aria-hidden="true"><u style="width:'+o[k]+'%"></u></i></span><span class="lc190-pc">'+o[k]+" %"+(prev&&prev[k]!=null?"<small>was "+prev[k]+" %</small>":"")+"</span></li>").join("")
      +"</ul><p>"+(o[weak]>=90?"Every step works. Keep your three sessions a week.":weak==="O"?"<b>This week: your own mistakes.</b> You still miss moves from your own games. Fix them on the board.":"<b>This week: "+E(STEPS[weak][0])+".</b> Three rounds of five positions.")+'</p><div class="btn-row">'+(o[weak]>=90?'<a class="btn btn-primary" href="#community">Back to today</a>':weak==="O"?'<button type="button" class="btn btn-primary" data-lc161-fix="'+E(miss.join(","))+'">Fix '+(miss.length===1?"it":"them")+" now</button>":'<button type="button" class="btn btn-primary" data-lc190-go="'+weak+'">Train '+E(STEPS[weak][0])+"</button>")+'<button type="button" class="btn btn-ghost" data-lc190="home">All steps</button></div></section>');S=null;
    try{D.dispatchEvent(new CustomEvent("lc-part"))}catch(e){}
  }
  async function start(k){
    if(k==="test")return startTest();
    const v=Q("#view");if(!v||!STEPS[k])return;if(!canPlay(k)){try{LC90.open({from:"steps"})}catch(e){location.hash="#upgrades"}return}
    v.innerHTML='<section class="lc190"><p class="muted" aria-live="polite">Looking for five positions at your level…</p></section>';let L=[];try{L=await load(k)}catch(e){L=[]}
    if(route()!=="steps")return;if(!L.length){v.innerHTML='<section class="lc190"><p>No positions came back. Check your connection and try again.</p><button type="button" class="btn btn-primary" data-lc190-go="'+k+'">Try again</button></section>';return}
    S={k:k,L:L,i:0,pts:0,max:0};show();
  }
  /* a board that shows pieces and takes taps; marks stay until the next position */
  function drawBoard(o){
    const b=Q("[data-lc190-b]");if(!b)return;const B=parse(o.fen),fl=o.flip,m=o.m||{};let h="";
    const img=p=>{try{return"data:image/svg+xml;utf8,"+encodeURIComponent(PIECE_SVG[p.c+p.t.toUpperCase()])}catch(e){return""}};
    for(let r=0;r<8;r++)for(let c=0;c<8;c++){const sq=F[fl?7-c:c]+(fl?r+1:8-r),p=B[sq],dark=(F.indexOf(sq[0])+ +sq[1])%2===1;h+='<button type="button" class="lc190-sq'+(dark?" is-d":"")+(m[sq]?" m-"+m[sq]:"")+((o.last||[]).indexOf(sq)>=0?" is-last":"")+(o.sel===sq?" is-sel":"")+'" data-lc190-sq="'+sq+'" aria-label="'+sq+(p?", "+(p.c==="w"?"white ":"black ")+NAME[p.t]:"")+'">'+(p?'<img src="'+img(p)+'" alt="">':"")+"</button>"}
    b.innerHTML=h;
  }
  const paint=()=>drawBoard({fen:S.fen,flip:S.flip,m:S.m,last:S.last,sel:S.sel});
  function show(){
    if(S.L[S.i].k)S.k=S.L[S.i].k;const x=S.L[S.i],k=S.k,me=turnOf(x.p.fen),T=INFO(k);S.fen=x.p.fen;S.flip=me==="b";S.m={};S.sel="";S.last=x.p.prev?[x.p.prev.slice(0,2),x.p.prev.slice(2,4)]:[];S.done=false;S.found=new Set();S.wrong=0;S.phase=0;
    const c=x.s,ask=k==="M"?"They just played "+E(x.p.san||"their move")+". "+T[2]:k==="S"?c.f.q:k==="P"?T[2]:k==="T"?(x.p.san?"They just played "+E(x.p.san)+". ":"")+T[2]:k==="O"?"In your game you played <b>"+E(c.x.san)+"</b>. "+T[2]:c.x?"In your head: "+c.san.map((m,i)=>(i%2?"they answer ":i?"you play ":"you play ")+"<b>"+E(m)+"</b>").join(", ")+". At the end one of their pieces can be taken. On which square? The pieces here stand still."
      :"You play <b>"+E(c.san[0])+"</b>, they answer <b>"+E(c.san[1])+"</b>"+(c.n===4?", you play <b>"+E(c.san[2])+"</b>, they answer <b>"+E(c.san[3])+"</b>":"")+". What do you play now? Tap from and to, the pieces stand still.";
    draw('<section class="lc190"><div class="lc190-top"><b>'+E((k==="O"?"":k+" · ")+T[0])+"</b><small>"+(S.i+1)+" of "+S.L.length+'</small></div><div class="lc190-b" data-lc190-b></div><p class="lc190-q" data-lc190-q>'+ask+'</p><div class="lc190-n" data-lc190-n></div><div class="btn-row" data-lc190-a></div><div class="lc190-r" data-lc190-r aria-live="polite"></div></section>');
    paint();acts();try{bringBoard(400)}catch(e){}
  }
  function acts(){
    const a=Q("[data-lc190-a]"),n=Q("[data-lc190-n]"),k=S.k,x=S.L[S.i].s;if(!a)return;let h="";
    if(S.done)h='<button type="button" class="btn btn-primary" data-lc190="next">'+(S.i+1<S.L.length?"Next position":"See my round")+"</button>";
    else if(k==="M")h='<button type="button" class="btn btn-primary" data-lc190="check"'+(Object.keys(S.m).length?"":" disabled")+'>That is all</button><button type="button" class="btn btn-ghost" data-lc190="none">Nothing here</button>';
    else if(k==="S")h=S.phase?x.opts.map(o=>'<button type="button" class="btn btn-ghost lc190-o" data-lc190-plan="'+o+'">'+E(PLANS[o])+"</button>").join(""):'<button type="button" class="btn btn-ghost" data-lc190="show">Show me</button>';
    else if(k==="P")h='<button type="button" class="btn btn-ghost" data-lc190="check">I see no more</button>';
    else if(k==="T")h=WORTH.map((t,i)=>'<button type="button" class="btn btn-ghost lc190-o" data-lc190-worth="'+i+'">'+t+"</button>").join("");
    else if(k==="O")h='<button type="button" class="btn btn-ghost" data-lc190="pass">I don’t see it</button>';
    else h='<button type="button" class="btn btn-ghost" data-lc190="show">Show the line</button>';
    a.innerHTML=h;
    if(k==="P"&&n){const c=t=>{const L=x.t.filter(y=>y.k===t);return L.length?"<span><b>"+L.filter(y=>S.found.has(y.u)).length+" / "+L.length+"</b> "+(t==="check"?"checks":t==="capture"?"captures":"attacks")+"</span>":""};n.innerHTML=c("check")+c("capture")+c("attack")}
  }
  const say=(h,cls)=>{const r=Q("[data-lc190-r]");if(r){r.className="lc190-r"+(cls?" is-"+cls:"");r.innerHTML=h}};
  function score(got,max){if(S.test){const f=max?got/max:1,b=S.test[S.k]||(S.test[S.k]=[0,0]);b[0]+=f;b[1]++;S.pts+=f;S.max++;S.done=true;const me=S,i=S.i;say("Noted.","");const a=Q("[data-lc190-a]");if(a)a.innerHTML="";TM=setTimeout(()=>{if(S===me&&S.i===i)next()},W.__lcFast?20:500);return}
    S.pts+=got;S.max+=max;S.done=true;try{V6.recordAnswer("think",Math.max(1,TIERS.indexOf(S.L[S.i].p.tier)+1),max?got/max:1)}catch(e){}acts()}
  function tap(sq){
    const x=S.L[S.i],k=S.k,B=parse(S.fen),me=turnOf(S.fen),p=B[sq];if(S.done)return;
    if(k==="M"){if(!p)return;if(S.m[sq])delete S.m[sq];else S.m[sq]=p.c===me?"bad":"good";paint();acts();return}
    if(k==="S"&&!S.phase){const f=x.s.f,hit=f.file?f.sq.indexOf(sq[0])>=0:f.sq.indexOf(sq)>=0,key=f.file?sq[0]:sq;
      if(!hit){S.wrong++;say(S.wrong>1?"Look again: "+E(f.why):"Not that one.","bad");if(S.wrong>2)feature(false);return}
      S.found.add(key);if(f.file)for(let r=1;r<9;r++)S.m[sq[0]+r]="good";else S.m[sq]="good";paint();if(S.found.size>=f.sq.length)feature(true);else say("Yes. "+(f.sq.length-S.found.size)+" more.","good");return}
    if(k==="O"){if(S.sel&&S.sel!==sq&&!(p&&p.c===me)){const u=S.sel+sq;S.sel="";ownMove(u);return}if(p&&p.c===me){S.sel=S.sel===sq?"":sq;paint()}return}
    if(k==="C"&&x.s.x){if(sq===x.s.x){line(true);return}S.wrong++;S.m={};S.m[sq]="no";paint();if(S.wrong<2&&!S.test)say("Not there. Go through the line once more, one move at a time.","bad");else line(false);return}
    if(k==="P"||k==="C"){
      if(S.sel&&S.sel!==sq){const u=S.sel+sq;S.sel="";if(p&&p.c===me&&k==="P"){S.sel=sq;paint();return}move(u);return}
      if(p&&p.c===me||k==="C"){S.sel=S.sel===sq?"":sq;paint()}   /* C: the piece can stand on a square that is still empty on this board */
    }
  }
  function feature(ok){const f=S.L[S.i].s.f;(f.file?[].concat.apply([],f.sq.map(c=>[1,2,3,4,5,6,7,8].map(r=>c+r))):f.sq).forEach(s=>{S.m[s]="good"});paint();S.fOk=ok&&S.wrong===0;S.phase=1;const q=Q("[data-lc190-q]");if(q)q.textContent="And what is the plan here?";say("<b>"+(ok?"Yes.":"Here it is.")+"</b> "+E(f.why),ok?"good":"");acts()}
  function plan(o){
    const x=S.L[S.i],ok=o===x.s.plan,g=game(S.fen),m=g.move({from:x.s.best.slice(0,2),to:x.s.best.slice(2,4),promotion:x.s.best[4]||"q"});S.last=[m.from,m.to];S.fen=g.fen();S.m={};paint();
    say("<b>"+(ok?"Yes: ":"The plan is: ")+E(PLANS[x.s.plan].toLowerCase())+".</b> The move is "+E(m.san)+"."+(ok?"":" “"+E(PLANS[o])+"” does not fit here"+E(WHYNOT[o]?": "+WHYNOT[o]:"")+"."),ok?"good":"bad");score((S.fOk?1:0)+(ok?1:0),2);
  }
  /* T: one step away is half right */
  function worth(n){const x=S.L[S.i],a=x.s.a,ok=n===a;[x.s.best.slice(0,2),x.s.best.slice(2,4)].forEach(q=>{S.m[q]="good"});paint();say("<b>"+(ok?"Yes.":E(WORTH[a])+". "+(n>a?WNOT[0]:WNOT[1]))+"</b> "+E(x.s.why),ok?"good":"bad");score(ok?1:Math.abs(n-a)===1?.5:0,1)}
  const WHYNOT={passer:"you have no passed pawn",trade:"you are behind, and every trade brings them closer to the win",kingin:"with the queens on the board your king is not safe there",file:"no file is open",defend:"they attack nothing you can lose",castle:"your king cannot castle any more"};
  function move(u){
    const x=S.L[S.i],k=S.k;
    if(k==="P"){const g=game(S.fen),m=g.move({from:u.slice(0,2),to:u.slice(2,4),promotion:"q"});if(!m){paint();return}const t=x.s.t.filter(y=>y.u===u)[0];
      if(t){const again=S.found.has(u);S.found.add(u);S.m[t.u.slice(2)]="good";say("<b>"+E(t.san)+"</b> "+(again?"you had that one.":t.k==="check"?"is a check.":t.k==="capture"?(t.gain>0?"wins material.":"is a capture worth a look."):E(t.what)+"."),"good")}
      else{S.wrong++;say("<b>"+E(m.san)+"</b> "+(m.captured?"loses material: they take back.":"gives no check, takes nothing and attacks nothing new.")+" Leave it.","bad")}
      paint();acts();if(S.found.size>=x.s.t.length)finP();return}
    const ok=u===x.s.ask.slice(0,4);if(!ok){S.wrong++;S.sel="";paint();if(S.wrong<2&&!S.test){say("Not yet. Say the line again in your head: where do the pieces stand after "+E(x.s.san[x.s.n-1])+"?","bad");return}}
    line(ok);
  }
  /* O: one try. Another move that Stockfish finds just as good counts too (LC161) */
  function ownMove(u){
    const x=S.L[S.i],me=S,i=S.i,g=game(S.fen),m=g.move({from:u.slice(0,2),to:u.slice(2,4),promotion:"q"});if(!m){paint();return}
    S.done=true;S.fen=g.fen();S.last=[m.from,m.to];paint();const a=Q("[data-lc190-a]");if(a)a.innerHTML="";say("Checking your move…","");
    LC161.good(x.s.x,m.from+m.to+(m.promotion||"")).catch(()=>false).then(ok=>{if(S!==me||S.i!==i)return;if(!ok)S.miss.push(x.s.x.id);score(ok?1:0,1)});
  }
  function finP(){const x=S.L[S.i],miss=x.s.t.filter(y=>!S.found.has(y.u));miss.forEach(y=>{S.m[y.u.slice(2)]="miss"});paint();say(miss.length?"<b>You missed "+miss.length+":</b> "+miss.map(y=>E(y.san)+" ("+(y.k==="attack"?E(y.what):y.k)+")").join(", ")+".":"<b>All of them.</b> Now you choose from the right moves.",miss.length?"bad":"good");score(Math.max(0,S.found.size-Math.floor(S.wrong/2)),x.s.t.length)}
  function finM(){
    const x=S.L[S.i],T=x.s.t,hit=T.filter(y=>S.m[y.sq]),miss=T.filter(y=>!S.m[y.sq]),extra=Object.keys(S.m).filter(s=>!T.some(y=>y.sq===s));miss.forEach(y=>{S.m[y.sq]="miss"});extra.forEach(s=>{S.m[s]="no"});paint();
    say((T.length?"<b>"+(hit.length===T.length&&!extra.length?"All of it.":hit.length+" of "+T.length+".")+"</b><ul>"+T.map(y=>"<li>"+E(y.why)+(y.isNew?" <em>New after their last move.</em>":"")+"</li>").join("")+"</ul>":"<b>"+(extra.length?"Nothing hangs here.":"Right: nothing hangs, on either side.")+"</b> Then you go on to S.")+(extra.length?"<p>"+(extra.length===1?"The piece on "+extra[0]+" is":"The pieces on "+extra.join(" and ")+" are")+" safe: taking there wins nothing.</p>":""),hit.length===T.length&&!extra.length?"good":"bad");
    score(T.length?Math.max(0,hit.length-extra.length):extra.length?0:1,T.length||1);
  }
  let TM=0;
  function line(ok){
    if(S.test){score(ok?1:0,1);return}
    const x=S.L[S.i],g=game(S.fen),me=S;let i=0;S.done=true;S.sel="";const a=Q("[data-lc190-a]");if(a)a.innerHTML="";say(x.s.x?"<b>"+(ok?"Yes: ":"It is ")+"the "+E(x.s.t)+" on "+E(x.s.x)+".</b> This is the line:":"<b>"+(ok?"Yes: ":"The move is ")+E(x.s.san[x.s.n])+".</b> This is the line:",ok?"good":"bad");S.m={};
    const go=()=>{if(S!==me||S.L[S.i]!==x)return;if(i>x.s.n){if(x.s.x){S.m[x.s.x]="good";paint()}S.done=false;score(ok?S.wrong?.5:1:0,1);return}const u=x.s.uci[i++],m=g.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]||undefined});S.fen=g.fen();S.last=[m.from,m.to];paint();TM=setTimeout(go,W.__lcFast?20:850)};TM=setTimeout(go,W.__lcFast?20:600);
  }
  function next(){clearTimeout(TM);if(S.test){if(S.i+1<S.L.length){S.i++;show()}else testDone();return}
    if(!S.i)put({day:Object.assign({},st().day,{[S.k]:ymd()})});if(S.i+1<S.L.length){S.i++;show();return}
    const pc=S.max?Math.round(100*S.pts/S.max):0,k=S.k,b=st().best||{},rec=b[k]==null||pc>b[k];put({best:Object.assign({},b,{[k]:Math.max(pc,b[k]||0)})});const r=pc>=80?"This step works. Now use it in a game: only this one, on every move.":pc>=50?"Halfway. One round a day, and in your games only this question.":"This is the step that costs you points. Give it a week, one round a day.";
    draw('<section class="lc190"><p class="muted">'+E(k+" · "+STEPS[k][0])+'</p><h1 class="lc190-big">'+pc+" %</h1><p>"+(rec?"Your best round so far. ":"")+r+'</p><div class="btn-row"><button type="button" class="btn btn-primary" data-lc190="game">'+"I’m going to play a game</button>"+'<button type="button" class="btn btn-ghost" data-lc190="home">Another step</button></div></section>');S=null;
    try{D.dispatchEvent(new CustomEvent("lc-part"))}catch(e){}
  }
  function click(e){
    const t=e.target;if(!t||!t.closest)return;const g=t.closest("[data-lc190-go]");if(g){e.preventDefault();start(g.getAttribute("data-lc190-go"));return}if(route()!=="steps")return;
    const q=t.closest("[data-lc190-sq]");if(q&&S){e.preventDefault();tap(q.getAttribute("data-lc190-sq"));return}
    const o=t.closest("[data-lc190-plan]");if(o&&S&&!S.done){e.preventDefault();plan(o.getAttribute("data-lc190-plan"));return}
    const wo=t.closest("[data-lc190-worth]");if(wo&&S&&!S.done){e.preventDefault();worth(+wo.getAttribute("data-lc190-worth"));return}
    const b=t.closest("[data-lc190]");if(!b)return;e.preventDefault();const a=b.getAttribute("data-lc190");
    if(a==="home"){leave();mount(Q("#view"));return}if(a==="game"){try{LC126.preGame()}catch(x){}return}if(!S)return;
    if(a==="next")next();else if(a==="pass"){if(S.k==="O"&&!S.done){S.miss.push(S.L[S.i].s.x.id);score(0,1)}}else if(a==="none"){S.m={};finM()}else if(a==="check")S.k==="M"?finM():finP();else if(a==="show"){if(S.k==="S")feature(false);else line(false)}
  }
  let wired=false;
  function init(){
    if(wired||!D)return;wired=true;try{MOUNT.steps=mount}catch(e){}D.addEventListener("click",click);W.addEventListener("hashchange",()=>{if(route()!=="steps")leave()});
    try{const o=LC26.levels.minLevel;if(o&&!o.__lc190){LC26.levels.minLevel=function(r){return r==="steps"?1:o.apply(this,arguments)};Object.keys(o).forEach(k=>{LC26.levels.minLevel[k]=o[k]});LC26.levels.minLevel.__lc190=1}}catch(e){}
    const s=D.createElement("style");s.id="lc190-css";s.textContent=CSS;D.head.appendChild(s);
  }
  const CSS=".lc190{display:grid;gap:14px;max-width:560px;margin:0 auto}.lc190-l{display:grid}.lc190-row{display:grid;grid-template-columns:46px minmax(0,1fr);gap:14px;align-items:center;min-height:74px;padding:12px 2px;border:0;border-top:1px solid var(--hair);background:none;color:var(--chalk);font:inherit;text-align:left;text-decoration:none;cursor:pointer}.lc190-row:last-child{border-bottom:1px solid var(--hair)}.lc190-row b{display:block;font-weight:600;font-size:16.5px;line-height:1.35}.lc190-row small{color:var(--fog);font-size:14px}.lc190-k{width:46px;height:46px;border-radius:14px;display:grid;place-items:center;background:rgba(56,189,248,.13);color:var(--accent);font-weight:700;font-size:19px}"
    +".lc190-top{display:flex;justify-content:space-between;align-items:baseline}.lc190-top small{color:var(--fog)}.lc190-b{display:grid;grid-template-columns:repeat(8,1fr);width:100%;max-width:min(100%,62vh);margin:0 auto;border-radius:10px;overflow:hidden;touch-action:manipulation}.lc190-sq{position:relative;aspect-ratio:1;border:0;padding:0;background:var(--sq-light);cursor:pointer}.lc190-sq.is-d{background:var(--sq-dark)}.lc190-sq img{width:100%;height:100%;display:block;pointer-events:none}.lc190-sq.is-last{box-shadow:inset 0 0 0 100px rgba(250,204,21,.24)}.lc190-sq.is-sel{box-shadow:inset 0 0 0 4px var(--accent)}"
    +".lc190-sq::after{content:\"\";position:absolute;inset:5%;border-radius:50%;pointer-events:none}.lc190-sq.m-good::after{box-shadow:0 0 0 3px #22c55e}.lc190-sq.m-bad::after{box-shadow:0 0 0 3px #f43f5e}.lc190-sq.m-miss::after{border:3px dashed #fbbf24}.lc190-sq.m-no::after{box-shadow:0 0 0 2px rgba(15,23,42,.55)}"
    +".lc190-q{margin:0;font-size:17px;line-height:1.45;font-weight:600}.lc190-n{display:flex;gap:18px;color:var(--fog)}.lc190-n:empty{display:none}.lc190-n b{color:var(--chalk);font-variant-numeric:tabular-nums}.lc190-r{line-height:1.55}.lc190-r:empty{display:none}.lc190-r ul{margin:8px 0 0;padding-left:20px;display:grid;gap:5px}.lc190-r em{color:var(--fog);font-style:normal}.lc190-r.is-good>b{color:var(--good)}.lc190-r.is-bad>b{color:var(--warn)}.lc190-o{flex:1 1 100%;justify-content:flex-start;white-space:normal;text-align:left}.lc190-big{font-size:54px;margin:0;line-height:1}.lc190-row[disabled]{cursor:default;opacity:.62}.lc190-t{list-style:none;margin:0;padding:0}.lc190-t li{display:grid;grid-template-columns:46px minmax(0,1fr) auto;gap:14px;align-items:center;padding:12px 0;border-top:1px solid var(--hair)}.lc190-t li:last-child{border-bottom:1px solid var(--hair)}.lc190-t i{display:block;height:5px;border-radius:3px;background:rgba(148,163,184,.2);overflow:hidden;margin-top:8px}.lc190-t u{display:block;height:100%;background:var(--accent)}.lc190-pc{text-align:right;font-variant-numeric:tabular-nums}.lc190-pc small{display:block;color:var(--fog);font-size:13px}";
  return{init:init,afterRender:()=>{},version:VERSION,start:start,_t:{TEST:TEST,pickT:pickT,testWait:testWait,PLANS:PLANS,WHYNOT:WHYNOT,STEPS:STEPS,state:()=>S,tap:tap,band:band,parse:parse}};
})();
/*@@end lc190*/
