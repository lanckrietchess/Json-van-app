/*@@module lc174*/
/* LC174 (build 9.129.0, asked by Kyenzo on 24 Dec 2026: "hoe we zorgen dat iemand na deze maand een jaar zal kopen"): your month of Pro.
   #my-month shows a member what the month does for them, so the year after it is an easy yes (or an honest no):
   1. One goal, asked once. The suggestion comes from their own games. Then four weeks of three small steps; every step opens the page it is about.
   2. Before and now: mistakes per game, accuracy and rating, from up to 20 analysed games before the start and up to 20 since. Not better is said too.
   3. What is open and not tried yet, three at a time.
   4. In the last days: the month in numbers with a picture to share. LC155.openAfter shows it first, then two questions, then the year.
   The goal, the ticks and the two sets of numbers follow the account (lc174_get / lc174_put). Everything else is made on the device: no AI, no cost.
   Kyenzo sees every member in a month of Pro in All Links & Checkout Hub (ownerHTML). SQL: sql/20261226120000_lc174_my_month.sql.
   Suites: node tests/lc174_unit.test.js, python tests/run.py r9131, python3 tests/lc174_sql.test.py */
const LC174=(()=>{
  "use strict";
  const VERSION="9.129.0",W=typeof window!=="undefined"?window:{},D=typeof document!=="undefined"?document:null,K="lc174",DAY=864e5,MIN=5,ROUTE="my-month";
  const Q=(s,r)=>(r||D).querySelector(s);
  const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const ic=n=>'<i class="fa-solid fa-'+n+'" aria-hidden="true"></i>';
  const ls={get(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
  const st=()=>ls.get(K,{})||{},put=o=>ls.set(K,Object.assign(st(),o));
  const route=()=>String(location.hash||"").replace(/^#/,"").split(/[?&\/]/)[0]||"home";
  const say=(t,k)=>{try{toast(t,k||"good")}catch(e){}};
  const owner=()=>{try{return !!((typeof LC49!=="undefined"&&LC49.owner())||Admin.active)}catch(e){return false}};
  const today=()=>{const d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};
  const r1=x=>Math.round(x*10)/10;

  /* ---------- 1. four goals, four weeks each, three steps a week ---------- */
  const S=(t,h)=>({t:t,h:h}),GAMES=(n,x)=>S(n+" rapid games of 10 minutes or more"+(x?", "+x:""),"play"),LOOK=S("Review them all, the losses first","#trim"),PROVE=["Prove it","The same games as always, played the new way.",[GAMES(5),S("Review all five","#trim"),S("Look at your numbers above, and tell me what changed","chat")]];
  const GOALS={
    blunder:{t:"Stop giving games away",s:"See their threat before you move",i:"shield-halved",w:[
      ["See it","Most games are lost by one move. First you learn to see it coming.",[S("Read how MSPC works, five minutes","#learn-mspc"),S("10 positions in the MSPC trainer","#think"),S("Fix 10 of your own mistakes","#my-mistakes")]],
      ["Do it in a game","One question before every move: what does their last move attack?",[GAMES(3),LOOK,S("Fix 10 more of your own mistakes","#my-mistakes")]],
      ["Under pressure","The same check, now with a clock and an opponent.",[S("One round of Ranked MSPC on three days","#ranked-mspc"),S("One game against the bot, MSPC on every move","#bot"),GAMES(3,"all reviewed")]],PROVE]},
    opening:{t:"An opening I trust",s:"Know your first ten moves, and why",i:"chess-board",w:[
      ["One answer as White","Fewer openings, better known.",[S("Pick yours: the Colle or the Vienna","#openings"),S("Learn the first chapter, one whole level","#openings"),S("Drill it until you make no mistake","#shuffle")]],
      ["And one as Black","Caro-Kann against 1.e4, Semi-Slav against 1.d4.",[S("The first Caro-Kann chapter","#openings"),S("The first Semi-Slav chapter","#openings"),GAMES(3,"then see where you left your opening")]],
      ["What they really play","The chapters stand in the order you meet them.",[S("The next two chapters of your White opening","#openings"),S("Two of my own games in it: open a chapter, then Model games","#openings"),S("One Shuffle round, every line mixed","#shuffle")]],
      ["From the opening into a plan","An opening is worth what you do after it.",[S("Master one opening: the middlegame that comes out of it","#opening-path"),GAMES(5,"with your opening"),S("Look at your numbers above, and tell me what changed","chat")]]]},
    plan:{t:"A plan in the middlegame",s:"Know what to do when nothing is hanging",i:"compass",w:[
      ["Read the position","The S of MSPC: what is special here?",[S("Read how MSPC works, the S above all","#learn-mspc"),S("The pawn structure of your own opening","#mg-lab"),S("10 positions in the MSPC trainer, say S out loud","#think")]],
      ["Plans you can use tomorrow","A plan is one sentence: this piece goes there, because.",[S("Two middlegame lessons: learn, then train","#middlegame"),GAMES(3,"say your plan at move 12"),S("Review them: was that the plan?","#trim")]],
      ["When to attack","Not every position wants an attack. These do.",[S("The sacrifices in the Middlegame Lab","#mg-lab"),S("Two more middlegame lessons","#middlegame"),S("Fix 10 of your own mistakes","#my-mistakes")]],PROVE]},
    endgame:{t:"Win my won games",s:"Turn an extra pawn into a point",i:"crown",w:[
      ["The positions you must know","A few positions decide most endgames.",[S("Play out the must-know positions of king and pawn","#eg-lab"),S("Queen mate and rook mate on the clock","#premove"),S("Fix 10 of your own mistakes","#my-mistakes")]],
      ["King and pawns","Every trade ends here, so this comes first.",[S("Two pawn endgame lessons: learn, then train","#endgame"),GAMES(3,"trade when you are ahead"),LOOK]],
      ["Rook endgames","The endgame you get most.",[S("Lucena and Philidor: play both","#eg-lab"),S("Two rook endgame lessons","#endgame"),S("Play one of my own endgames against Stockfish","#eg-lab")]],PROVE]}
  };
  const PRO=[["#openings","book-open","Every opening, every level","See the lines above your own level too."],["#think","chess-knight","The MSPC trainer on my own games","Thousands of positions I played myself."],["#eg-lab","crown","The Endgame Lab","Play the winning positions against Stockfish."],["#mg-lab","compass","The Middlegame Lab","A plan for every pawn structure."],
    ["#ranked-mspc","ranking-star","Ranked MSPC","Your own rating for how you think."],["#premove","stopwatch","Win it on the clock","Six won endgames, seconds left."],["#opening-path","route","Master one opening","Opening, middlegame and endgame in one road."],["#my-mistakes","rotate-right","Your own mistakes as puzzles","They come back until you know them."]];

  /* ---------- 2. pure: days, weeks, numbers ---------- */
  function clock(span,now){
    const a=Date.parse(span.start),b=span.end?Date.parse(span.end):0,d=Math.max(1,Math.floor((now-a)/DAY)+1),n=b>a?Math.max(1,Math.round((b-a)/DAY)):0,left=b?Math.max(0,Math.ceil((b-now)/DAY)):null;
    return{day:n?Math.min(d,n):d,days:n,left:left,week:Math.min(4,Math.floor((d-1)/7)+1),pct:n?Math.min(100,Math.round(100*(now-a)/(b-a))):0}}
  const key=g=>g.site+":"+(g.tc||"");
  const eloOf=g=>{try{return LC167._t.elo(g)}catch(e){return +g.elo||0}};
  function nums(list){
    if(!list.length)return null;const ac=list.map(g=>g.ana.acc).filter(x=>x!=null),o={n:list.length,err:r1(list.reduce((s,g)=>s+(+g.ana.bl||0)+(+g.ana.mi||0),0)/list.length)};
    if(ac.length)o.acc=Math.round(ac.reduce((s,x)=>s+ +x,0)/ac.length);return o}
  /* up to 20 analysed games before the start, up to 20 since; the rating of the kind of game played most since the start */
  function measure(games,start){
    const all=(games||[]).filter(g=>g&&g.color&&+g.t>0).sort((a,b)=>a.t-b.t),A=all.filter(g=>g.ana&&g.ana.v),b=nums(A.filter(g=>g.t<start).slice(-20)),c=nums(A.filter(g=>g.t>=start).slice(-20)),since=all.filter(g=>g.t>=start&&eloOf(g));
    const m={};since.forEach(g=>{m[key(g)]=(m[key(g)]||0)+1});const k=Object.keys(m).sort((x,y)=>m[y]-m[x])[0];
    if(k){const before=all.filter(g=>g.t<start&&key(g)===k&&eloOf(g)).slice(-1)[0],mine=since.filter(g=>key(g)===k);if(before&&b)b.elo=eloOf(before);if(c)c.elo=eloOf(mine[mine.length-1])}
    return{base:b,cur:c}}
  /* the rows that may be shown: five games on both sides, and the same number on both */
  function rows(base,cur){
    if(!base||!cur||base.n<MIN||cur.n<MIN)return[];const R=[];
    const add=(k,t,low,u)=>{const a=base[k],b=cur[k];if(a==null||b==null)return;const d=r1(b-a);R.push({k:k,t:t,from:a,to:b,d:d,u:u||"",good:d===0?0:(d<0)===!!low?1:-1})};
    add("err","Mistakes per game",true);add("acc","Accuracy",false,"%");add("elo","Rating",false);return R}
  function better(R){return R.filter(x=>x.good>0)}
  /* which goal their games ask for: the phase or the letter that costs the most, only with enough games */
  function suggest(games){
    const A=(games||[]).filter(g=>g&&g.ana&&g.ana.v).slice(-60);if(A.length<MIN)return"";const ph={opening:0,middlegame:0,endgame:0},n={opening:0,middlegame:0,endgame:0},wl={M:0,S:0,P:0,C:0};
    A.forEach(g=>{Object.keys(ph).forEach(p=>{const x=(g.ana.ph||{})[p];if(x){ph[p]+=(+x.bl||0)*2+(+x.mi||0);n[p]++}});Object.keys(wl).forEach(k=>{wl[k]+=+((g.ana.wl||{})[k])||(+((g.ana.lk||{})[k])||0)*15})});
    const rate=p=>n[p]>=MIN?ph[p]/n[p]:0,e=rate("endgame"),o=rate("opening"),m=rate("middlegame"),top=Object.keys(wl).sort((a,b)=>wl[b]-wl[a])[0];
    if(e>m*1.15&&e>o&&e>.8)return"endgame";if(o>m*1.15&&o>e&&o>.8)return"opening";if(top==="S"&&wl.S>0)return"plan";return"blunder"}
  const id=(w,i)=>w+"abc"[i];
  const ticks=(done,w)=>[0,1,2].filter(i=>done&&done[id(w,i)]).length;
  const kindWord=s=>s.kind==="year"?"year":"month";
  function headline(span,c){
    if(span.kind==="year")return span.life?"You have lifetime access. Take it one month at a time.":"You have the whole year. Take it one month at a time.";
    if(span.life)return"You have lifetime access. This is your first month: day "+c.day+" of "+c.days+".";
    if(span.kind==="trial"&&c.day<=(+span.free||7))return"Free day "+c.day+" of "+(+span.free||7)+". After that your first month starts"+(span.end?", until "+date(span.end):"")+".";
    return span.first?"Day "+c.day+" of "+c.days+(c.left<=5?". "+(c.left<=1?"The last day":c.left+" days left")+".":"."):"Your next month of Pro"+(span.end?", until "+date(span.end):"")+"."}
  const date=x=>new Date(x).toLocaleDateString("en-GB",{day:"numeric",month:"long",timeZone:"Europe/Brussels"});

  /* ---------- 3. html, pure on its model: m = {span, now, goal, done, base, cur, sug, week, seen, year} ---------- */
  const num=(v,u)=>E(String(v))+u;
  function rowsHTML(R){return'<div class="lc174-nums">'+R.map(x=>'<div class="lc174-num'+(x.good>0?" is-up":x.good<0?" is-down":"")+'"><span>'+E(x.t)+'</span><p><small>'+num(x.from,x.u)+"</small> "+ic("arrow-right")+" <b>"+num(x.to,x.u)+"</b></p><em>"+(x.d===0?"the same":(x.d>0?"+":"−")+Math.abs(x.d)+(x.u||"")+(x.good>0?", better":""))+"</em></div>").join("")+"</div>"}
  function numbersHTML(m){
    const R=rows(m.base,m.cur),b=m.base,c=m.cur;
    if(R.length){const up=better(R).length;return'<section class="lc174-box" data-lc174-num><h2>Before and now</h2>'+rowsHTML(R)+'<p class="lc174-note">'+(up?"Your last "+c.n+" games against the "+b.n+" before you started.":"Your last "+c.n+" games against the "+b.n+" before you started. Not better yet, and that is normal in the first weeks: new habits cost time before they win games. Keep the steps below small.")+"</p></section>"}
    const need=MIN-((c&&c.n)||0);
    return'<section class="lc174-box" data-lc174-num><h2>Before and now</h2>'+(b&&b.n>=MIN?'<p><b>Before:</b> '+num(b.err,"")+" mistakes per game"+(b.acc!=null?", "+num(b.acc,"%")+" accuracy":"")+', in your last '+b.n+' games.</p><p class="lc174-note">Play '+need+" more game"+(need===1?"":"s")+" and your first difference stands here.</p>"
      :'<p>Here you see your own numbers: before you started, and now.</p><p class="lc174-note">I need a few analysed games from before today for that.</p><a class="btn btn-ghost" href="#import-games">Read my older games</a>')+"</section>"}
  function goalsHTML(m){
    /* 9.139.0: what they said themselves on /start comes first, then what their games say */
    const to=m.told&&GOALS[m.told.goal]?m.told:null,w=g=>(to&&to.goal===g?2:0)+(m.sug===g?1:0),ord=Object.keys(GOALS).sort((a,b)=>w(b)-w(a));
    return'<section class="lc174-box lc174-pick" data-lc174-pick><h2>What should this month do for you?</h2><p class="lc174-note">Pick one. You can change it any time.</p><div class="lc174-goals">'+ord.map(g=>'<button type="button" class="lc174-goal" data-lc174-goal="'+g+'">'+ic(GOALS[g].i)+"<span><b>"+E(GOALS[g].t)+"</b><small>"+(to&&to.goal===g?"You said: “"+E(to.t)+"”"+(g===m.sug?", and your games say it too":""):g===m.sug?"Your games ask for this one":E(GOALS[g].s))+"</small></span></button>").join("")+"</div></section>"}
  function weekHTML(m,c){
    const G=GOALS[m.goal],w=Math.max(1,Math.min(4,m.week||c.week)),x=G.w[w-1],n=ticks(m.done,w);
    return'<section class="lc174-box" data-lc174-week="'+w+'"><p class="lc174-goalnow">'+ic(G.i)+" "+E(G.t)+' <button type="button" class="lc174-lnk" data-lc174-change>Change</button></p><nav class="lc174-weeks" aria-label="Weeks">'+[1,2,3,4].map(k=>'<button type="button" data-lc174-w="'+k+'"'+(k===w?' aria-current="true"':"")+">"+(ticks(m.done,k)===3?ic("check")+" ":"")+"Week "+k+"</button>").join("")+"</nav>"
      +"<h2>"+E(x[0])+"</h2><p>"+E(x[1])+'</p><ul class="lc174-steps">'+x[2].map((s,i)=>{const k=id(w,i),on=!!(m.done&&m.done[k]);
        return'<li class="'+(on?"is-done":"")+'"><label><input type="checkbox" data-lc174-tick="'+k+'"'+(on?" checked":"")+"><span>"+E(s.t)+"</span></label>"+(s.h==="play"?'<button type="button" class="btn btn-ghost btn-sm" data-lc126="pregame">Get ready</button>':s.h==="chat"?'<button type="button" class="btn btn-ghost btn-sm" data-lc174-ask>Message me</button>':'<a class="btn btn-ghost btn-sm" href="'+E(s.h)+'">Open</a>')+"</li>"}).join("")+"</ul>"
      +(n===3?'<p class="lc174-won">'+ic("circle-check")+" "+(w<4?"Week "+w+" is done. "+'<button type="button" class="lc174-lnk" data-lc174-w="'+(w+1)+'">Go to week '+(w+1)+"</button>":"All four weeks are done. Pick your next goal, and keep what you built.")+"</p>":"")+"</section>"}
  function openHTML(m){
    const L=PRO.filter(p=>!(m.seen||{})[p[0].slice(1)]).slice(0,3);if(!L.length)return"";
    return'<section class="lc174-box"><h2>Open for you, not tried yet</h2><ul class="lc174-new">'+L.map(p=>'<li><a href="'+p[0]+'">'+ic(p[1])+"<span><b>"+E(p[2])+"</b><small>"+E(p[3])+"</small></span>"+ic("chevron-right")+"</a></li>").join("")+"</ul></section>"}
  function endHTML(m,c){
    if(m.span.kind==="year"||!m.span.first||c.left==null||c.left>5)return"";const R=rows(m.base,m.cur);
    return'<section class="lc174-box lc174-end" data-lc174-end><h2>Your month in numbers</h2><p>'+(better(R).length?"This is what you did in one month.":"One month, "+((m.cur&&m.cur.n)||0)+" analysed games.")+'</p><div class="btn-row"><button type="button" class="btn btn-primary" data-lc174-share>'+ic("share-nodes")+" Share my month</button>"+(m.year?'<button type="button" class="btn btn-ghost" data-lc174-year>What happens after this month?</button>':"")+"</div></section>"}
  function html(m){
    const c=clock(m.span,m.now);
    return'<section class="lc174" data-lc174><header><h1>Your '+kindWord(m.span)+" of Pro</h1><p>"+E(headline(m.span,c))+"</p>"+(m.span.kind!=="year"&&c.days?'<div class="lc174-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+c.pct+'" aria-label="How far your month is"><i style="width:'+c.pct+'%"></i></div>':"")+"</header>"
      +endHTML(m,c)+(typeof LC203!=="undefined"?LC203.monthHTML(m):"")+(m.goal&&GOALS[m.goal]?weekHTML(m,c):goalsHTML(m))+numbersHTML(m)+openHTML(m)
      +'<section class="lc174-box lc174-me"><h2>Stuck? Ask me.</h2><p>I answer every message myself. Tell me what goes wrong in your games.</p><button type="button" class="btn btn-ghost" data-lc174-ask>'+ic("comment")+' Message Kyenzo</button><a class="btn btn-quiet" href="#refer">'+ic("user-plus")+" Bring a friend: you both get a month on top</a></section></section>"}

  /* ---------- 4. the state: the server's row, the games of this device ---------- */
  let S1=null,AT=0,P=null,MODEL=null,WEEK=0,sendT=0;
  async function rpc(n,a){try{const t=await LC26.sync.token();if(!t)return null;const r=await LC26.sync.http("/rest/v1/rpc/"+n,{method:"POST",headers:{Authorization:"Bearer "+t},body:JSON.stringify(a||{})});return r&&r.data&&typeof r.data==="object"?r.data:null}catch(e){return null}}
  const signed=()=>{try{return !!LC26.sync.session()}catch(e){return false}};
  async function load(force){if(P)return P;if(!force&&S1&&Date.now()-AT<6e5)return S1;if(!signed())return null;P=(async()=>{const r=await rpc("lc174_get");if(r&&r.ok){S1=r;AT=Date.now();put({span:r.span?Object.assign({},r.span):null,goal:r.goal||"",at:AT})}P=null;return S1})();return P}
  const games=async()=>{try{return await LC119._t.all()}catch(e){return[]}};
  async function model(){
    const s=await load();if(!s||!s.span)return null;const G=await games(),x=measure(G,Date.parse(s.span.start));
    /* a device without the older games keeps the numbers the account already had */
    const base=s.base&&s.base.n>=MIN?s.base:x.base,cur=x.cur&&(!s.cur||x.cur.n>=(s.cur.n||0)||x.cur.n>=20)?x.cur:s.cur||x.cur;
    if(base&&(!s.base||JSON.stringify(cur)!==JSON.stringify(s.cur)))send({base:base,cur:cur});
    let to=null;try{to=LC203.told();if(!to&&!owner()){await Promise.race([LC203.mine(),new Promise(r=>setTimeout(r,1200))]);to=LC203.told()}}catch(e){}
    /* 9.139.0: the page can be the first one of the day (a link in a message): without the offer it did not know that the year is open */
    if(s.span.kind!=="year"&&!owner())try{await Promise.race([LC155.load(),new Promise(r=>setTimeout(r,1500))])}catch(e){}
    let yr=false;try{const a=LC155.state();yr=!!(a&&a.after&&a.after.can_year)}catch(e){}
    return MODEL={span:s.span,now:Date.now(),goal:s.goal,done:s.done||{},base:base,cur:cur,sug:suggest(G),told:to,week:WEEK,seen:st().seen||{},year:yr,n:G.length}}
  function send(p){clearTimeout(sendT);sendT=setTimeout(()=>{const o=Object.assign({},p);if(S1){o.goal=S1.goal;o.done=S1.done}rpc("lc174_put",{p:o}).then(r=>{if(r&&r.ok&&S1){S1.base=r.base;S1.cur=r.cur}})},700)}
  function tick(k,on){if(!S1)return;const d=Object.assign({},S1.done||{});if(on)d[k]=today();else delete d[k];S1.done=d;send({});
    if(on){const once=st().xp||{};const u=S1.goal+k;if(!once[u]){once[u]=1;put({xp:once});try{V6.addXp("think",15)}catch(e){}}const w=+k[0];if(ticks(d,w)===3)say("Week "+w+" is done. Well played.")}
    if(MODEL)MODEL.done=d}
  function pick(g){if(!S1||!GOALS[g])return;const same=S1.goal===g;S1.goal=g;if(!same)S1.done={};WEEK=0;put({goal:g});send({});paint()}

  /* ---------- 5. the page, the card on Home, the end of the month ---------- */
  async function paint(){
    const v=Q("#view");if(!v||route()!==ROUTE)return;let b=Q("[data-lc174-page]",v);
    if(!b){v.innerHTML='<div data-lc174-page><p class="muted">Loading your month…</p></div>';b=Q("[data-lc174-page]",v)}
    if(!signed()){b.innerHTML='<section class="lc174"><header><h1>Your month of Pro</h1><p>Sign in, and your month opens here.</p></header><button type="button" class="btn btn-primary" data-lc174-signin>Sign in</button></section>';return}
    const m=await model();if(route()!==ROUTE||!b.isConnected)return;
    if(!m){const o=owner();if(!o){try{await LC155.load()}catch(e){}if(route()!==ROUTE||!b.isConnected)return}b.innerHTML='<section class="lc174"><header><h1>Your month of Pro</h1><p>'+(o?"You are the owner, so there is no month here. This is how a member sees it on day 6.":"You have no Pro at the moment. Your schedule and your game reviews stay open.")+"</p></header>"+(o?"":cardOffer())+"</section>"+(o?html(demo()):"");return}
    b.innerHTML=html(m)}
  const cardOffer=()=>{try{return LC173.cardHTML({from:"my-month"})}catch(e){return'<a class="btn btn-primary" href="#new-year">See Pro</a>'}};
  function demo(){const n=Date.now();return{span:{kind:"month",start:new Date(n-5.4*DAY).toISOString(),end:new Date(n+25.6*DAY).toISOString(),first:true},now:n,goal:"blunder",done:{"1a":today()},base:{n:20,err:4.1,acc:71,elo:1040},cur:{n:9,err:3.2,acc:75,elo:1068},sug:"blunder",week:0,seen:{openings:1},year:false}}
  /* Home / Today: one line and the next step of this week */
  async function card(){
    const r=route();if(r!=="home"&&r!=="community"||owner())return;let v=null;if(r==="home")v=Q("#view");else try{v=W.__lcDailyHost?W.__lcDailyHost():null}catch(e){}
    if(!v||Q("[data-lc174-home]",v))return;const c0=st();if(!signed()||!(paying()||c0.span))return;
    const s=await load();if(route()!==r||!v.isConnected||Q("[data-lc174-home]",v))return;const sp=s&&s.span;if(!sp||sp.kind==="year"&&!s.goal)return;
    const c=clock(sp,Date.now()),g=GOALS[s.goal],w=c.week,nx=g&&g.w[w-1][2].map((x,i)=>({x:x,k:id(w,i)})).find(o=>!(s.done||{})[o.k]);
    const b=D.createElement("section");b.className="lc174-home";b.setAttribute("data-lc174-home","");
    b.innerHTML="<div><small>"+E("Your "+kindWord(sp)+" of Pro"+(sp.first&&c.days?" · day "+c.day+" of "+c.days:""))+"</small><b>"+E(!g?"Pick one goal for this month":nx?nx.x.t:"Week "+w+" is done")+'</b></div><a class="btn btn-primary btn-sm" href="#my-month">'+(g?"Open":"Pick my goal")+"</a>";
    const a=Q("#lc88",v);if(a&&a.parentNode===v)v.insertBefore(b,a.nextSibling);else v.insertBefore(b,v.firstChild)}
  const paying=()=>{try{return LC145.paying()}catch(e){return false}};
  /* the first page of LC155's pop-up at the end of the month: "" = nothing true to show */
  async function report(){
    let m=null;try{m=await model()}catch(e){}if(!m)return"";const R=rows(m.base,m.cur),up=better(R),t=Object.keys(m.done||{}).length;if(!R.length&&!t&&!(m.cur&&m.cur.n))return"";
    const g=GOALS[m.goal];
    return'<div class="lc174 lc174-rep" data-lc174-rep><h3>'+(up.length?"Look what one month did.":"Your month in numbers")+"</h3>"+(g?"<p>Your goal: <b>"+E(g.t)+"</b>"+(t?", "+t+" of 12 steps done":"")+".</p>":"")+(R.length?rowsHTML(R):"")
      +'<p class="lc174-note">'+(up.length?"From your own games: "+m.cur.n+" since you started, "+m.base.n+" before.":(m.cur?m.cur.n+" games analysed since you started. ":"")+"A habit needs more than four weeks before it wins games, so do not judge it too early.")+'</p><button type="button" class="btn btn-primary lc155-go" data-lc155-af="report">Next</button><button type="button" class="btn btn-ghost lc155-go" data-lc174-share>'+ic("share-nodes")+" Share my month</button></div>"}
  /* the argument for the year, from what they did: how many of the four goals are left */
  function yearLine(){const g=S1&&GOALS[S1.goal],own=typeof LC203!=="undefined"?LC203.line():"";if(!g)return own;const rest=Object.keys(GOALS).filter(k=>k!==S1.goal).map(k=>GOALS[k].t.charAt(0).toLowerCase()+GOALS[k].t.slice(1));return own+'<p class="lc174-next">This month was about one thing: <b>'+E(g.t.charAt(0).toLowerCase()+g.t.slice(1))+"</b>. Next in your year: "+E(rest.slice(0,2).join(", ")+" and "+rest[2])+".</p>"}

  /* ---------- 6. the picture ---------- */
  async function picture(m){
    const X=1080,Y=1350,c=D.createElement("canvas");c.width=X;c.height=Y;const g=c.getContext("2d"),F=(s,b)=>(b||800)+" "+s+"px 'Schibsted Grotesk',system-ui,-apple-system,'Segoe UI',Roboto,sans-serif",T=(s,x,y,f,col,al)=>{g.font=f;g.fillStyle=col;g.textAlign=al||"left";g.fillText(s,x,y)};
    let a=g.createLinearGradient(0,0,0,Y);a.addColorStop(0,"#0b1220");a.addColorStop(1,"#111c33");g.fillStyle=a;g.fillRect(0,0,X,Y);a=g.createRadialGradient(X*.85,140,40,X*.85,140,820);a.addColorStop(0,"rgba(56,189,248,.34)");a.addColorStop(1,"rgba(56,189,248,0)");g.fillStyle=a;g.fillRect(0,0,X,900);
    T("One month of real training",80,150,F(58),"#f8fafc");const G=GOALS[m.goal];T(G?"My goal: "+G.t.charAt(0).toLowerCase()+G.t.slice(1):"My own games, before and now",80,214,F(38,500),"#94a3b8");
    const R=rows(m.base,m.cur).filter(x=>x.good>0),L=R.length?R:[];let y=400;
    L.forEach(x=>{T(x.t,80,y,F(38,600),"#cbd5e1");T(String(x.from)+x.u,80,y+130,F(92,600),"#64748b");const w=g.measureText(String(x.from)+x.u).width;T("→",80+w+40,y+126,F(80,600),"#38bdf8");T(String(x.to)+x.u,80+w+160,y+130,F(130),"#4ade80");y+=240});
    if(!L.length){T(String((m.cur&&m.cur.n)||0),80,y+140,F(220),"#38bdf8");T("games played and reviewed",80,y+220,F(44,600),"#cbd5e1");const t=Object.keys(m.done||{}).length;if(t){T(String(t)+" of 12",80,y+430,F(130),"#4ade80");T("training steps done",80,y+500,F(44,600),"#cbd5e1")}}
    T("Lanckriet Chess",80,Y-130,F(46),"#f8fafc");T("Train the way you actually lose games.",80,Y-78,F(32,500),"#94a3b8");
    try{LC19.ui._t.drawQR(g,Friends.link(),X-80-200,Y-70-200,200)}catch(e){}
    return new Promise(res=>c.toBlob(res,"image/png"))}
  async function share(b){
    const m=MODEL||await model();if(!m)return;if(b)b.disabled=true;
    try{const blob=await picture(m);if(!blob)throw 0;const f=new File([blob],"my-month-of-chess.png",{type:"image/png"});
      if(navigator.canShare&&navigator.canShare({files:[f]})){try{await navigator.share({files:[f],title:"One month of real training"});return}catch(e){if(e&&e.name==="AbortError")return}}
      const a=D.createElement("a");a.href=URL.createObjectURL(blob);a.download=f.name;D.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);say("Your picture is saved. Post it as a story and tag me.")}
    catch(e){say("The picture could not be made on this device.","bad")}finally{if(b)b.disabled=false}}

  /* ---------- 7. Kyenzo: who is in a month of Pro ---------- */
  const ago=x=>{if(!x)return"never";const d=Math.floor((Date.now()-Date.parse(x))/DAY);return d<1?"today":d===1?"yesterday":d+" days ago"};
  function ownerRow(x){
    const c=clock(x,Date.now()),R=rows(x.base,x.cur),g=GOALS[x.goal],end=x.end?date(x.end):"no end";
    return'<li><div><b>'+E(x.name)+"</b> "+(x.vip?"VIP":"Pro")+", "+E(x.life?"lifetime access":x.kind==="trial"?"free days":x.kind==="year"?"year":x.kind==="gift"?"a gift":x.kind==="given"?"given by you":"month")+"<br><small>"+(c.days&&x.kind!=="year"?"Day "+c.day+" of "+c.days+". ":"")+"Ends "+E(end)+(x.renews?" and renews":"")+". Last sign-in "+E(ago(x.seen))+".</small></div><p>"+(g?E(g.t)+", "+(+x.ticks||0)+" of 12 steps":"<em>No goal picked yet</em>")+(R.length?"<br>"+R.map(r=>E(r.t)+" "+E(String(r.from)+r.u)+" → <b>"+E(String(r.to)+r.u)+"</b>").join(", "):"")+"</p>"
      +(x.kind!=="year"&&c.left!=null&&c.left<=7?'<p class="lc174-due">'+ic("bell")+" The month ends in "+c.left+" days: a good moment for a personal message.</p>":"")+"</li>"}
  function ownerHTML(){setTimeout(ownerLoad,60);return'<h4>Members now</h4><p class="small muted">Everybody with Pro or VIP, the month that ends first on top: their goal, their steps and their own numbers.</p><div data-lc174-own><p class="small muted">Loading…</p></div>'}
  async function ownerLoad(){const r=await rpc("lc174_admin"),b=Q("[data-lc174-own]");if(!b)return;if(!r||!r.ok){b.innerHTML='<p class="small muted">Not loaded. Sign in as the owner and open this page again.</p>';return}
    b.innerHTML=r.rows.length?'<ul class="lc174-own">'+r.rows.map(ownerRow).join("")+'</ul><p class="small"><a href="#coach-chat">Open the coach inbox to write to somebody</a></p>':'<p class="small muted">Nobody has Pro at the moment. The first member stands here a minute after the payment.</p>'}

  function onClick(e){const t=e.target;if(!t||!t.closest)return;let b;
    if(b=t.closest("[data-lc174-goal]")){e.preventDefault();pick(b.getAttribute("data-lc174-goal"));return}
    if(b=t.closest("[data-lc174-w]")){e.preventDefault();WEEK=+b.getAttribute("data-lc174-w");if(MODEL){MODEL.week=WEEK;const p=Q("[data-lc174-week]");if(p){const x=D.createElement("div");x.innerHTML=weekHTML(MODEL,clock(MODEL.span,Date.now()));p.replaceWith(x.firstElementChild);const n=Q('[data-lc174-w="'+WEEK+'"]');if(n)n.focus({preventScroll:true})}}return}
    if(t.closest("[data-lc174-change]")){e.preventDefault();const p=Q("[data-lc174-week]");if(p&&MODEL){const x=D.createElement("div");x.innerHTML=goalsHTML(MODEL);p.replaceWith(x.firstElementChild)}return}
    if(b=t.closest("[data-lc174-share]")){e.preventDefault();share(b);return}
    if(t.closest("[data-lc174-year]")){e.preventDefault();try{LC155.openAfter({step:"year"})}catch(x){location.hash="#account"}return}
    if(t.closest("[data-lc174-ask]")){e.preventDefault();location.hash="#coach-chat";return}
    if(t.closest("[data-lc174-signin]")){e.preventDefault();try{LC155.comeBack(ROUTE)}catch(x){}try{LC39.signIn?LC39.signIn():location.hash="#account"}catch(x){location.hash="#account"}}}
  function onChange(e){const t=e.target;if(!t||!t.matches||!t.matches("[data-lc174-tick]"))return;const k=t.getAttribute("data-lc174-tick");tick(k,t.checked);const li=t.closest("li");if(li)li.classList.toggle("is-done",t.checked);
    if(ticks((S1||{}).done,+k[0])===3&&MODEL){MODEL.week=+k[0];const p=Q("[data-lc174-week]");if(p){const x=D.createElement("div");x.innerHTML=weekHTML(MODEL,clock(MODEL.span,Date.now()));p.replaceWith(x.firstElementChild)}}}
  function css(){if(Q("#lc174-css"))return;const s=D.createElement("style");s.id="lc174-css";
    s.textContent=".lc174{display:grid;grid-template-columns:minmax(0,1fr);gap:18px;max-width:760px;margin:0 auto}.lc174>*,.lc174 h1,.lc174 h2,.lc174 p,.lc174 ul{margin:0}.lc174 header{display:grid;gap:8px;padding:6px 0 2px}.lc174 h1{font-size:clamp(30px,8vw,40px);line-height:1.1;letter-spacing:-.02em;color:#f8fafc}.lc174 header p{color:#94a3b8;font-size:17px}.lc174 h2{font-size:22px;line-height:1.2;color:#f8fafc;letter-spacing:-.01em}.lc174-bar{height:6px;border-radius:6px;background:#1e293b;overflow:hidden}.lc174-bar i{display:block;height:100%;border-radius:6px;background:#38bdf8}"
      +".lc174-box{display:grid;grid-template-columns:minmax(0,1fr);gap:14px;padding:20px;border-radius:18px;background:#131d31;color:#cbd5e1;line-height:1.5}.lc174-note{color:#94a3b8;font-size:15px}.lc174-goals{display:grid;gap:10px}@media(min-width:640px){.lc174-goals{grid-template-columns:1fr 1fr}}.lc174-goal{display:flex;gap:14px;align-items:center;min-height:72px;padding:14px 16px;border:0;border-radius:14px;background:#1b2740;color:#e2e8f0;font:inherit;text-align:left;cursor:pointer;transition:background .15s}.lc174-goal:hover{background:#22314f}.lc174-goal:active{transform:scale(.985)}.lc174-goal>i{color:#38bdf8;font-size:20px;width:26px;text-align:center}.lc174-goal span{display:grid;gap:2px}.lc174-goal b{color:#f8fafc;font-size:17px}.lc174-goal small{color:#94a3b8;font-size:14px}.lc174-goal:first-child small{color:#7dd3fc}"
      +".lc174-goalnow{color:#7dd3fc;font-weight:600}.lc174-lnk{min-height:32px;padding:0 4px;border:0;background:none;color:#94a3b8;font:inherit;font-weight:400;font-size:15px;text-decoration:underline;text-underline-offset:3px;cursor:pointer}.lc174-weeks{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}.lc174-weeks button{min-height:44px;border:0;border-radius:10px;background:#1b2740;color:#94a3b8;font:inherit;font-size:15px;cursor:pointer;white-space:nowrap}.lc174-weeks button[aria-current]{background:#38bdf8;color:#06263a;font-weight:700}"
      +".lc174-steps{list-style:none;padding:0;display:grid;gap:4px}.lc174-steps li{display:flex;gap:12px;align-items:center;justify-content:space-between;padding:10px 0;border-top:1px solid rgba(148,163,184,.14)}.lc174-steps label{display:flex;gap:12px;align-items:flex-start;flex:1;min-width:0;min-height:44px;align-items:center;cursor:pointer;color:#e2e8f0}.lc174-steps input{width:24px;height:24px;flex:none;accent-color:#38bdf8}.lc174-steps .is-done span{color:#94a3b8;text-decoration:line-through;text-decoration-color:rgba(148,163,184,.5)}.lc174-steps .btn{flex:none;min-height:44px}.lc174-won{color:#86efac}.lc174-won .lc174-lnk{color:#7dd3fc}"
      +".lc174-nums{display:grid;gap:10px}@media(min-width:640px){.lc174-nums{grid-template-columns:repeat(3,1fr)}}.lc174-num{display:grid;gap:4px;padding:14px 16px;border-radius:14px;background:#1b2740}.lc174-num span{color:#94a3b8;font-size:15px}.lc174-num p{display:flex;gap:10px;align-items:baseline;font-variant-numeric:tabular-nums}.lc174-num small{font-size:20px;color:#94a3b8}.lc174-num p i{font-size:13px;color:#64748b}.lc174-num b{font-size:32px;line-height:1.1;color:#f8fafc}.lc174-num em{font-style:normal;font-size:14px;color:#94a3b8}.lc174-num.is-up b,.lc174-num.is-up em{color:#4ade80}"
      +".lc174-new{list-style:none;padding:0}.lc174-new a{display:flex;gap:14px;align-items:center;min-height:64px;padding:8px 0;border-top:1px solid rgba(148,163,184,.14);color:#e2e8f0;text-decoration:none}.lc174-new li:first-child a{border-top:0}.lc174-new i:first-child{width:26px;text-align:center;color:#38bdf8}.lc174-new i:last-child{color:#64748b;font-size:13px}.lc174-new span{flex:1;display:grid}.lc174-new small{color:#94a3b8;font-size:14px}.lc174-me .btn,.lc174-end .btn{min-height:52px;white-space:normal;line-height:1.35}.lc174-end{background:linear-gradient(160deg,#0c2a40,#131d31 70%);box-shadow:inset 0 0 0 1px rgba(56,189,248,.45)}"
      +".lc174-rep h3{margin:0;font-size:26px;line-height:1.15;color:#f8fafc}.lc174-next{padding-left:14px;border-left:3px solid #38bdf8;color:#cbd5e1}.lc174-home{display:flex;gap:14px;align-items:center;justify-content:space-between;margin:0 0 12px;padding:16px 18px;border-radius:16px;background:linear-gradient(160deg,#0c2a40,#131d31 70%);box-shadow:inset 0 0 0 1px rgba(56,189,248,.35)}.lc174-home div{min-width:0;display:grid;gap:2px}.lc174-home small{color:#7dd3fc;font-size:14px}.lc174-home b{color:#f8fafc}.lc174-home .btn{flex:none;min-height:44px}"
      +".lc174-own{list-style:none;margin:0;padding:0;display:grid;gap:12px}.lc174-own li{display:grid;gap:6px;padding:14px 16px;border-radius:14px;background:#1b2740}.lc174-own p{margin:0}.lc174-own small{color:#94a3b8}.lc174-due{color:#fde68a}@media(max-width:520px){.lc174-box{padding:18px 16px}.lc174-me .btn,.lc174-end .btn{width:100%}}@media(prefers-reduced-motion:reduce){.lc174-goal{transition:none}}";
    D.head.appendChild(s)}
  function init(){
    try{css();if(typeof MOUNT!=="undefined")MOUNT[ROUTE]=v=>{v.innerHTML='<div data-lc174-page><p class="muted">Loading your month…</p></div>';paint();return()=>{}};if(typeof DOC_TITLES!=="undefined")DOC_TITLES[ROUTE]="Your month of Pro";
      try{const lv=LC26.levels,o=lv.minLevel;lv.minLevel=r=>r===ROUTE?1:o(r)}catch(e){}   /* somebody who just paid is not on level 2 yet: this is their first step, never a locked page */
      if(typeof ROUTE_TITLES!=="undefined")ROUTE_TITLES[ROUTE]="your month of Pro";
      D.addEventListener("click",onClick);D.addEventListener("change",onChange);W.addEventListener("lc119-game",()=>{if(route()===ROUTE)setTimeout(()=>{if(!Q(".lc174 :focus"))paint()},400)});W.addEventListener("lc39-signed-in",()=>{S1=null;if(route()===ROUTE)setTimeout(paint,600)})}catch(e){console.error("lc174",e)}}
  function afterRender(){
    const r=route();if(r==="home"||r==="community")setTimeout(()=>{card().catch(()=>{})},1100);
    if(PRO.some(p=>p[0]==="#"+r)&&paying()){const s=st().seen||{};if(!s[r]){s[r]=today();put({seen:s})}}
    if(r==="account"&&paying()&&!owner())setTimeout(()=>{const v=Q("#view");if(!v||Q("[data-lc174-acc]",v))return;const x=Q("[data-lc160-plan],.lc160-plan",v)||Q("h1",v);if(x)x.insertAdjacentHTML("afterend",'<p data-lc174-acc><a class="btn btn-ghost" href="#my-month">'+ic("chart-line")+" Your month of Pro: goal, steps and your own numbers</a></p>")},900)}
  return{init:init,afterRender:afterRender,version:VERSION,report:report,yearLine:yearLine,ownerHTML:ownerHTML,load:load,_t:{GOALS:GOALS,PRO:PRO,clock:clock,measure:measure,nums:nums,rows:rows,better:better,suggest:suggest,html:html,headline:headline,ownerRow:ownerRow,demo:demo,ticks:ticks,state:()=>S1,set:x=>{S1=x;AT=Date.now()},picture:picture,model:model}};
})();
if(typeof module!=="undefined"&&module.exports)module.exports=LC174;
/*@@end lc174*/
