/*@@module lc188*/
const LC188=(()=>{
  "use strict";
  /* LC188 (9.135.0, asked by Kyenzo on 26 Dec 2026: "Start today's session, elke dag een ritueel", "drie keer per week is de norm", "zondag drie vragen",
     "de coach onthoudt wat je zei en vraagt hoe het gaat"): one button on the start page that does the choosing.
       the card      a greeting, three dots for this week (three sessions is the norm, more is a bonus) and today's three parts: Think, Theory, Trim, five minutes
                     each. The parts come from their own mistakes, their leak and their last game (plan()).
       the bar       while a session runs, one quiet row at the bottom: which part, and Next. It sees by itself when a part is done; it never holds anybody back.
       the end       what you did, how the week stands, and what to do next.
       the week      three short questions at the end of the week (Sunday, or the first visit after it): how it went, what cost the most, one thing for next week.
                     That one thing stands on the card all week, and the next Sunday the app asks whether it worked. Kyenzo sees the answers with the person
                     (lc188_week_put / lc188_weeks, sql/20270102100000_lc188_week.sql).
     Everything else stays on the device (localStorage lc188). No AI, no cost, open to everyone. Suites: python tests/run.py r9138, node tests/lc188_unit.test.js. */
  const VERSION="9.135.0",K="lc188",NORM=3,DAY=864e5,W=typeof window!=="undefined"?window:{},D=typeof document!=="undefined"?document:null;
  const Q=(s,r)=>(r||D).querySelector(s),QA=(s,r)=>Array.from((r||D).querySelectorAll(s));
  const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const ic=n=>'<i class="fa-solid fa-'+n+'" aria-hidden="true"></i>';
  const ls={get(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
  const st=()=>{const s=ls.get(K,null);return s&&typeof s==="object"?s:{}},put=o=>{const s=Object.assign(st(),o);ls.set(K,s);return s};
  const route=()=>String(location.hash||"").replace(/^#/,"").split(/[?&\/]/)[0].toLowerCase()||"home";
  const now=()=>W.__lc188Now?W.__lc188Now():Date.now();

  /* ================= pure ================= */
  const p2=n=>String(n).padStart(2,"0");
  const ymd=t=>{const d=new Date(t);return d.getFullYear()+"-"+p2(d.getMonth()+1)+"-"+p2(d.getDate())};
  /* the week runs Monday to Sunday (ISO): "2026-W52" */
  function weekKey(t){const d=new Date(t);d.setHours(12,0,0,0);d.setDate(d.getDate()+4-(d.getDay()||7));const y=d.getFullYear(),a=new Date(y,0,1,12);return y+"-W"+p2(Math.ceil(((d-a)/DAY+1)/7))}
  const weekBack=(t,n)=>weekKey(t-n*7*DAY);
  const daysOf=(s,w)=>((s&&s.w||{})[w]||[]).slice();
  /* this week, and how many full weeks (three sessions) came before it in a row; a week that is still running never breaks the row */
  function week(s,t){const w=weekKey(t),d=daysOf(s,w);let run=0;for(let i=1;i<60&&daysOf(s,weekBack(t,i)).length>=NORM;i++)run++;
    return{key:w,days:d,n:d.length,left:Math.max(0,NORM-d.length),run:run+(d.length>=NORM?1:0),today:d.indexOf(ymd(t))>=0}}
  /* the day the next session should be: spread over what is left of the week, never two days in a row when there is room */
  function nextDay(s,t){const x=week(s,t),d=new Date(t),dow=d.getDay()||7,left=7-dow;if(!x.left)return 7-dow+1;if(!left)return 1;return Math.max(1,Math.min(left,Math.floor(left/x.left)||1))}
  const DAYS=["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
  const dayName=(t,n)=>n===1?"tomorrow":DAYS[new Date(t+n*DAY).getDay()];
  const STEP={M:"M: see what they threaten",S:"S: what is special, and the plan",P:"P: every check, capture and attack",C:"C: calculate without moving"};
  /* the three parts of today. c: due = own mistakes that wait, step = the letter of MSPC to train (LC190), n = sessions this week, opening = the course name, lesson = {title, href, kind, id} for their leak,
     game = {opp, res} when the newest game was not looked at yet, games = is a Chess.com / Lichess account linked */
  function plan(c){
    const o=[];
    o.push(c.due>0?{k:"think",t:"Fix "+(c.due===1?"one of your own mistakes":Math.min(5,c.due)+" of your own mistakes"),s:"Find the better move yourself.",h:"#my-mistakes",tap:'[data-lc161="go"]',need:0,mod:""}
      :STEP[c.step]?{k:"think",t:STEP[c.step],s:"Five positions from my games, one step of MSPC.",h:"#steps",step:c.step,need:0,mod:""}
      :{k:"think",t:"Three positions from my games",s:"Move, Specifics, Priorities, Calculation. Then play.",h:"#think",tap:"",need:3,mod:"think"});
    const L=c.lesson,third=c.n%3;
    if(third===1&&L)o.push({k:"theory",t:L.title,s:L.kind==="eg"?"One endgame idea that costs you points.":L.kind==="mg"?"The lesson for what costs you the most.":"For what costs you the most.",h:L.href,tap:"",need:L.kind==="route"?0:2,mod:L.kind==="eg"?"endgame":L.kind==="mg"?"middlegame":"",ch:L});
    else if(third===2)o.push({k:"theory",t:"One endgame you must win",s:"The next one at your level.",h:"#endgame",tap:'[data-lc56="instant"]',need:2,mod:"endgame"});
    else o.push({k:"theory",t:"Your next opening line",s:c.opening?c.opening+".":"",h:"#openings",run:"line",need:4,mod:"openings"});
    o.push(c.game?{k:"trim",t:"Your last game"+(c.game.opp?" against "+c.game.opp:""),s:c.game.res==="loss"?"You lost it. One lesson is enough.":c.game.res==="win"?"You won it. What would you do again?":"One lesson is enough.",h:"#trim",need:0,mod:""}
      :c.games?{k:"trim",t:"Play one game, then review it",s:"Ten minutes or more, so you have time to think.",h:"",run:"play",need:0,mod:""}
      :{k:"trim",t:"Review your last game",s:"Your Chess.com or Lichess name is all I need.",h:"#trim",need:0,mod:""});
    return o;
  }
  /* pure, 9.144.0: who came through his link and did not pay (yet) gets one part a day, five minutes: the first day the thinking, then each part in turn */
  const plan5=(P,total)=>{const p=P[(+total||0)%P.length];return p?[p]:P};
  const totalOf=s=>Object.keys(s&&s.w||{}).reduce((a,k)=>a+(s.w[k]||[]).length,0);
  /* the three questions: which week they are about. Sunday asks about the week that ends; Monday to Wednesday still ask when nobody answered */
  function askWeek(s,t){
    const d=new Date(t).getDay(),cur=weekKey(t),prev=weekBack(t,1),q=s&&s.q||{},hid=s&&s.qx||"";
    const w=d===0?cur:d>=1&&d<=3?prev:"";if(!w||q[w]||hid===w)return"";
    return daysOf(s,w).length||q[weekBack(d===0?t:t-7*DAY,1)]?w:"";
  }
  const goalNow=(s,t)=>{const q=s&&s.q||{},a=q[weekBack(t,1)],b=q[weekKey(t)];return new Date(t).getDay()===0&&b&&b.goal?b.goal:a&&a.goal||""};
  const COST=[["M","Their threats","I look at what their last move attacks before I move."],["S","No plan","I say my plan in one sentence before I move."],["P","Missed tactics","I look at every check and every capture first."],["C","Miscounting","I play their best answer in my head before I move."],
    ["T","The clock","I use my time on the three moves that matter."],["O","My opening","I learn one line a session, and I play only that."],["E","My endgames","I play one endgame against the computer in every session."]];
  const WENT=[["up","Better than last week"],["same","About the same"],["down","Worse"]],KEPT=[["yes","Yes"],["some","A bit"],["no","Not yet"]];

  /* ================= their own data ================= */
  const nameOf=()=>{try{return String(App.profile&&App.profile.name||"").trim().split(/\s+/)[0].slice(0,20)}catch(e){return""}};
  const linked=()=>{try{const a=typeof Elo!=="undefined"&&Elo.acct||{};return !!(a.chesscom||a.lichess||App.profile&&(App.profile.chesscom||App.profile.lichess))}catch(e){return false}};
  const owner=()=>{try{return !!((typeof LC49!=="undefined"&&LC49.owner())||Admin.active)}catch(e){return false}};
  const calm=()=>{try{return !!(W.__lcSim||(typeof LC132!=="undefined"&&LC132.running&&LC132.running())||(typeof LC140!=="undefined"&&LC140.dmRoad&&LC140.dmRoad()))}catch(e){return false}};
  const five=()=>{try{return typeof LC186!=="undefined"&&(LC186.free()||LC186.road())&&!LC145.paying()}catch(e){return false}};
  const today=c=>{const P=plan(c);return five()?plan5(P,totalOf(st())):P};
  const off=()=>{try{return /[?&]lc188=0/.test(location.search)||ls.get("lc188-off",0)===1}catch(e){return false}};
  const within=(p,ms,d)=>Promise.race([p,new Promise(r=>setTimeout(()=>r(d),ms))]);
  const OPEN=()=>{try{return[LC104.groups()[0]].concat(LC104.blackGroups())}catch(e){return["Colle-Koltanowski","Caro-Kann","Semi-Slav"]}};
  async function context(){
    const s=st(),x=week(s,now()),c={n:x.n,due:0,opening:OPEN()[Object.keys(s.w||{}).reduce((a,k)=>a+(s.w[k]||[]).length,0)%3],lesson:null,game:null,games:linked()};
    try{c.due=typeof LC161!=="undefined"?LC161.count().due:0}catch(e){}
    try{const r=await within(LC126.recommendation(),2500,null);if(r&&r.known){if(r.ch)c.lesson=r.ch;if(STEP[r.k])c.step=r.k}}catch(e){}
    if(!c.step&&typeof LC190!=="undefined")c.step="MPSC"[Object.keys(s.w||{}).reduce((a,k)=>a+(s.w[k]||[]).length,0)%4];
    try{const L=(await within(LC119._t.all(),2500,[])||[]).filter(g=>g&&g.color&&+g.t>0).sort((a,b)=>b.t-a.t),g=L[0];if(g&&now()-g.t<7*DAY&&s.seen!==g.id)c.game={id:g.id,opp:String(g.opp||"").slice(0,24),res:g.res||""}}catch(e){}
    return c;
  }

  /* ================= the card on the start page ================= */
  const hello=t=>{const h=new Date(t).getHours();return h<5?"Good evening":h<12?"Good morning":h<18?"Good afternoon":"Good evening"};
  const dots=x=>'<span class="lc188-dots" role="img" aria-label="'+x.n+" of "+NORM+' sessions this week">'+[0,1,2].map(i=>'<i class="'+(i<x.n?"on":"")+'"></i>').join("")+"</span>";
  const weekLine=x=>x.n>=NORM?(x.run>1?x.run+" full weeks in a row":"This week is full")+(x.n>NORM?" · "+x.n+" sessions":""):x.n+" of "+NORM+" this week";
  const PART={think:["brain","Think"],theory:["book-open","Theory"],trim:["scissors","Trim"]};
  function cardHTML(P,s,t){
    const x=week(s,t),nm=nameOf(),g=goalNow(s,t),run=s.run&&s.run.d===ymd(t)?s.run:null,i=run?run.i:-1,done=x.today;
    return'<header class="lc188-hd"><h1>'+E(hello(t))+(nm?", "+E(nm):"")+'</h1><p>'+dots(x)+" <span>"+E(weekLine(x))+"</span></p></header>"
      +(g?'<p class="lc188-goal">'+ic("bullseye")+" <span>This week: "+E(g)+"</span></p>":"")
      +(done&&!run?'<div class="lc188-box"><p class="lc188-k">Done for today</p><p class="lc188-big">See you '+E(dayName(t,nextDay(s,t)))+'.</p><p class="lc188-sub">'+(x.left?"Rest is part of training. ":"Three sessions a week is all it takes. ")+'Feel like more?</p><button type="button" class="btn btn-ghost" data-lc188="start">One more session</button></div>'
        :'<div class="lc188-box"><p class="lc188-k">Today · '+(P.length<2?"5":"15")+' minutes</p><ol class="lc188-parts">'+P.map((p,n)=>'<li class="'+(run&&run.done&&run.done[p.k]?"is-done":n===i?"is-now":"")+'"><span class="lc188-ic">'+ic(run&&run.done&&run.done[p.k]?"check":PART[p.k][0])+'</span><span><small>'+PART[p.k][1]+"</small><b>"+E(p.t)+"</b></span></li>").join("")+'</ol><button type="button" class="btn btn-primary lc188-go" data-lc188="start">'+(run?"Go on with today’s session":"Start today’s session")+"</button>"+(P.length<2&&typeof LC203!=="undefined"?LC203.daysHTML():"")+"</div>");
  }
  let CTX=null,PAINT=0;
  async function paint(){
    if(!D||off())return;const r=route();if(r!=="community"&&r!=="home")return;if(calm())return;
    const v=Q("#view");if(!v||Q(".landing",v))return;const me=++PAINT;
    let host=Q(":scope>[data-lc188-card]",v);if(!host){host=D.createElement("section");host.className="lc188";host.setAttribute("data-lc188-card","");v.prepend(host)}
    if(!CTX||now()-CTX.at>12e4)CTX={at:now(),c:await context()};if(me!==PAINT||!host.isConnected)return;
    const s=st(),t=now(),h=cardHTML(s.run&&s.run.d===ymd(t)&&s.run.p?s.run.p:today(CTX.c),s,t)+askHTML(s,t);if(host.innerHTML!==h)host.innerHTML=h;
    D.documentElement.classList.add("lc188-home");
  }

  /* ================= a session ================= */
  const running=()=>{const r=st().run;return r&&r.d===ymd(now())&&!r.end?r:null};
  async function start(){
    let r=running();if(!r){if(!CTX)CTX={at:now(),c:await context()};r={d:ymd(now()),p:today(CTX.c),i:0,done:{},n:0,at:now()};put({run:r})}
    step(r.i);
  }
  function step(i){
    const r=running();if(!r)return;r.i=i;r.n=0;r.at=now();put({run:r});const p=r.p[i];bar();if(!p)return finish();
    if(p.step){try{sessionStorage.setItem("lc190-go",p.step)}catch(e){}}
    if(p.run==="line"){try{LC81.train.run(OPEN().indexOf(p.s.replace(/\.$/,""))>=0?p.s.replace(/\.$/,""):OPEN()[0]);look();return}catch(e){}}
    if(p.run==="play"){try{LC126.preGame();return}catch(e){}}
    if(p.ch&&(p.ch.kind==="mg"||p.ch.kind==="eg")){try{sessionStorage.setItem("lc105-focus",JSON.stringify({id:p.ch.id,title:p.ch.title,lvl:p.ch.lvl||1}))}catch(e){}}
    const go=()=>{if(p.tap)tapWhen(p,14)};
    if(location.hash===p.h){try{rerender()}catch(e){}}else location.hash=p.h;setTimeout(go,500);look();
  }
  /* the page draws itself in steps: press its own start button as soon as it stands there */
  function tapWhen(p,n){
    if(route()!==p.h.slice(1))return;const b=Q("#view "+p.tap);
    if(b&&!b.disabled){b.click();return}if(n>0)setTimeout(()=>tapWhen(p,n-1),400);
  }
  const look=()=>{try{W.scrollTo({top:0,behavior:"auto"})}catch(e){}};
  function partDone(){const r=running();if(!r)return;const p=r.p[r.i];if(!p||r.done[p.k])return;r.done[p.k]=now();put({run:r});if(p.k==="trim"&&CTX&&CTX.c.game)put({seen:CTX.c.game.id});bar()}
  /* an answer in one of the trainers; a part that needs none is done by its own event (lc-part) or by the person */
  function answered(mod){const r=running();if(!r)return;const p=r.p[r.i];if(!p||!p.need||p.mod!==mod)return;r.n=(r.n||0)+1;put({run:r});if(r.n>=p.need)partDone()}
  function next(){const r=running();if(!r)return;const p=r.p[r.i];if(p&&!r.done[p.k]){if(now()-(r.at||0)>45e3)r.done[p.k]=now();else r.skip=Object.assign({},r.skip,{[p.k]:1})}if(p&&p.k==="trim"&&CTX&&CTX.c.game)put({seen:CTX.c.game.id});put({run:r});if(r.i+1<r.p.length)step(r.i+1);else finish()}
  function finish(){
    const s=st(),r=s.run;if(!r||r.end)return;const t=now(),w=weekKey(t),n=Object.keys(r.done||{}).length;r.end=t;const ww=Object.assign({},s.w);
    if(n){const d=(ww[w]||[]).slice();if(d.indexOf(r.d)<0)d.push(r.d);ww[w]=d;Object.keys(ww).sort().slice(0,-60).forEach(k=>{ww[k]=undefined})}
    put({run:null,w:ww});CTX=null;bar();if(n){try{V6.addXp("think",15,{noBench:true,noFw:true})}catch(e){}if(!owner())rpc("lc188_day_put",{p_device:device(),p_parts:n})}
    const x=week(st(),t),g=goalNow(st(),t);
    const did=r.p.map(p=>'<li class="'+(r.done[p.k]?"is-done":"")+'"><span class="lc188-ic">'+ic(r.done[p.k]?"check":"minus")+"</span><span><small>"+PART[p.k][1]+"</small><b>"+E(p.t)+"</b></span></li>").join("");
    try{openSheet({title:n?"Done for today":"Next time",cls:"lc188-sheet",html:'<ol class="lc188-parts">'+did+'</ol><p class="lc188-wk">'+dots(x)+" <span>"+E(weekLine(x))+'</span></p><p class="lc188-next"><b>What now?</b> '
      +(n?(x.left?"Rest. The next one is "+E(dayName(t,nextDay(st(),t)))+".":"Rest, or play a game. This week is full.")+(g?" In every game until then: "+E(g.charAt(0).toLowerCase()+g.slice(1)):" In your next game: one look at what their last move attacks, before every move of yours."):"Nothing counted this time. Even one part counts as a session.")+"</p>"
      +(n&&x.n>=NORM&&tryIt()?'<p class="lc188-try">You trained '+x.n+' times this week. <button type="button" class="lc173-lnk" data-close data-lc188="try">Try every course for free</button></p>':"")
      +'<div class="btn-row"><button type="button" class="btn btn-primary" data-close data-lc188="home">Finish</button><button type="button" class="btn btn-quiet" data-close data-lc188="play">I’m going to play a game</button></div>'})}catch(e){}
    try{D.dispatchEvent(new CustomEvent("lc188-session",{detail:{parts:n,week:x.n}}))}catch(e){}
  }
  /* 9.144.0: a full week is the moment to show the free days again, for who has none of it yet */
  const tryIt=()=>{try{return five()&&+(LC186._t.price()||{}).has>0}catch(e){return false}};
  function stop(){const r=running();if(!r)return;const n=Object.keys(r.done||{}).length;if(n)finish();else{put({run:null});bar();paint()}}
  function bar(){
    if(!D||!D.body)return;const r=running(),r0=route(),show=!!r&&r0!=="community"&&r0!=="home"&&!off();let b=D.getElementById("lc188-bar");D.documentElement.classList.toggle("lc188-on",show);
    if(!show){if(b)b.remove();return}const p=r.p[r.i],done=!!r.done[p.k],last=r.i+1>=r.p.length;
    if(!b){b=D.createElement("div");b.id="lc188-bar";b.setAttribute("role","region");b.setAttribute("aria-label","Today’s session");D.body.appendChild(b)}
    const h='<button type="button" class="lc188-x" data-lc188="stop" aria-label="Stop today’s session">×</button><span class="lc188-bt"><small>'+(r.i+1)+" of "+r.p.length+" · "+PART[p.k][1]+"</small><b>"+E(done?"Done":p.t)+'</b></span><button type="button" class="btn '+(done?"btn-primary":"btn-ghost")+' btn-sm" data-lc188="next">'+(last?"Finish":"Next")+"</button>";
    b.classList.toggle("is-done",done);if(b.innerHTML!==h)b.innerHTML=h;
  }

  /* ================= three questions at the end of the week ================= */
  let A=null;
  function askHTML(s,t){
    const w=askWeek(s,t);if(!w)return"";if(!A||A.w!==w)A={w:w,went:"",kept:"",cost:"",goal:"",i:0};
    const prev=(s.q||{})[weekBack(new Date(t).getDay()===0?t:t-7*DAY,1)],old=prev&&prev.goal;
    const chip=(k,v,l,on)=>'<button type="button" class="lc188-chip'+(on?" on":"")+'" data-lc188-q="'+k+'" data-v="'+v+'" aria-pressed="'+!!on+'">'+E(l)+"</button>";
    let h='<div class="lc188-box lc188-ask" data-lc188-ask><p class="lc188-k">Your week, three questions</p>';
    if(A.i===0)h+=old?"<h2>You wanted: “"+E(old)+'” Did it work?</h2><div class="lc188-chips">'+KEPT.map(x=>chip("kept",x[0],x[1],A.kept===x[0])).join("")+"</div>":'<h2>How did your games go?</h2><div class="lc188-chips">'+WENT.map(x=>chip("went",x[0],x[1],A.went===x[0])).join("")+"</div>";
    else if(A.i===1)h+='<h2>What cost you the most?</h2><div class="lc188-chips">'+COST.map(x=>chip("cost",x[0],x[1],A.cost===x[0])).join("")+"</div>";
    else{const c=COST.filter(x=>x[0]===A.cost)[0]||COST[0];h+='<h2>One thing for next week</h2><label class="lc188-in"><span>Your own words, or keep mine</span><textarea rows="2" maxlength="120" data-lc188-goal>'+E(A.goal||c[2])+'</textarea></label><button type="button" class="btn btn-primary" data-lc188="week">That is my week</button>'}
    return h+'<button type="button" class="lc188-no" data-lc188="noweek">Not this week</button></div>';
  }
  function answer(k,v){if(!A)return;A[k]=v;A.i=k==="cost"?2:1;PAINT++;const s=st(),b=Q("[data-lc188-ask]");if(b)b.outerHTML=askHTML(s,now())}
  const rpc=async(fn,a)=>{try{const c=CONFIG.features.supabase;if(!/^https:\/\//.test(c.url||"")||!c.anonKey)return null;let t="";try{t=typeof LC26!=="undefined"&&await LC26.sync.token()||""}catch(e){}
    const r=await fetch(String(c.url).replace(/\/+$/,"")+"/rest/v1/rpc/"+fn,{method:"POST",credentials:"omit",headers:{"Content-Type":"application/json",apikey:c.anonKey,Authorization:"Bearer "+(t||c.anonKey)},body:JSON.stringify(a||{})});return r.ok?await r.json():null}catch(e){return null}};
  const device=()=>{try{return String(deviceId()||"")}catch(e){try{return String(localStorage.getItem("lc-hub-device")||"").replace(/"/g,"")}catch(x){return""}}};
  function saveWeek(){
    if(!A)return;const g=Q("[data-lc188-goal]"),goal=String(g&&g.value||"").replace(/\s+/g," ").trim().slice(0,120),s=st(),q=Object.assign({},s.q);q[A.w]={went:A.went,kept:A.kept,cost:A.cost,goal:goal,at:now()};
    put({q:q});rpc("lc188_week_put",{p_device:device(),p_week:A.w,p_went:A.went,p_kept:A.kept,p_cost:A.cost,p_goal:goal,p_n:daysOf(s,A.w).length});
    A=null;paint();try{toast("Saved. I ask you next Sunday if it worked.","good")}catch(e){}
  }

  /* ================= for Kyenzo: what holds a person back, and the messages that go by themselves ================= */
  function personHTML(p){
    if(!p||!p.ok)return"";const W0=p.weeks||[],w=W0[0],L=p.lessons||[],pt=((p.plan||{}).points||[]).slice(0,3).map(x=>({M:"Move",S:"Specifics",P:"Priorities",C:"Calculation",T:"the clock"})[x&&x.k]||"").filter((x,i,a)=>x&&a.indexOf(x)===i);
    if(!w&&!L.length&&!pt.length&&!p.days)return"";const cost=k=>(COST.filter(x=>x[0]===k)[0]||[])[1]||"",wt=k=>(WENT.filter(x=>x[0]===k)[0]||[])[1]||"",kp=k=>({yes:"it worked",some:"it worked a bit",no:"not yet"})[k]||"";
    const T={think:"Think before you move",openings:"One picture, three openings",plans:"What to do when nothing happens",endgames:"Endgames without counting",review:"Review a lost game",time:"A whole training in 5 minutes"};
    return'<div class="lc188-p" data-lc188-p><p class="small"><b>What holds them back</b><br>'+(w&&w.cost?E(cost(w.cost))+(w.went?" · "+E(wt(w.went).toLowerCase()):""):pt.length?E(pt.join(", "))+" (from their schedule)":"Not said yet")+"</p>"
      +(w&&w.goal?'<p class="small"><b>Their one thing this week</b><br>“'+E(w.goal)+"”"+(w.kept?' <small class="muted">last time: '+E(kp(w.kept))+"</small>":"")+"</p>":"")
      +'<p class="small"><b>Trains</b><br>'+(+p.days?p.days+" days in the last four weeks"+(p.last?", last on "+E(new Date(p.last).toLocaleDateString("en-GB",{day:"numeric",month:"short"})):""):"no session yet")+(L.length?"<br>Lesson: "+L.map(x=>E(T[x.kind]||x.kind)+(x.done?"":" (not finished)")).join(", "):"")+"</p></div>";
  }
  const TN=[["pro3","Pro, day 3"],["pro10","Pro, day 10: what do you miss?"],["pro21","Pro, day 21: Wall of Love"],["peak","A new hundred on Chess.com or Lichess"],["renew30","A month before their year renews"],["back30","A month of silence (a draft for you)"],["mail_pro0","Mail after buying Pro"],["mail_pro2","Mail, two days later"],["mail_pro6","Mail, six days later"],["mail_book0","Mail after buying the book"],["mail_book4","Mail, four days later"]];
  let TX=null;
  const textsIn=()=>{
    const L=TX&&TX.texts;let h="<h2>"+ic("comment-dots")+" More messages that go by themselves</h2>";if(!L)return h+'<p class="small muted">'+(TX&&TX.ok===false?"Not switched on yet: the database part of 9.135.0 is not live.":"Loading…")+"</p>";
    return h+'<p class="small muted">Once per person, by day, never in the middle of a conversation. {name} = their first name.</p>'+TN.map(n=>{const x=L.filter(y=>y.event===n[0])[0];if(!x)return"";const c=(TX.sent||{})[n[0]]||0;
      return'<details><summary>'+E(n[1])+' <small class="muted">'+(x.on?c?c+" sent":"on":"off")+'</small></summary><form data-lc188-text="'+E(x.event)+'"><textarea class="input" name="body" rows="5" maxlength="1500" aria-label="'+E(n[1])+'">'+E(x.body)+'</textarea><label class="lc187-sw"><input type="checkbox" name="on"'+(x.on?" checked":"")+'> Send this one</label><button class="btn btn-primary btn-sm" type="submit">Save</button></form></details>'}).join("");
  };
  const paintTexts=()=>{const b=Q("[data-lc188-texts]");if(b)b.innerHTML=textsIn()};
  async function loadTexts(){const r=await rpc("lc188_texts_get",{});TX=r&&r.ok?r:{ok:false};paintTexts()}
  function textsHTML(){if(!owner())return"";if(!TX||TX.ok===false){TX=null;loadTexts()}return'<section class="panel pad lc185-s" data-lc188-texts>'+textsIn()+"</section>"}
  async function submit(e){
    const f=e.target&&e.target.closest&&e.target.closest("form[data-lc188-text]");if(!f)return;e.preventDefault();const ev=f.getAttribute("data-lc188-text"),b=f.elements.body.value,on=f.elements.on.checked,r=await rpc("lc188_texts_save",{p_event:ev,p_on:on,p_body:b});
    if(r&&r.ok){(TX.texts||[]).forEach(x=>{if(x.event===ev){x.body=b;x.on=on}});try{toast("Saved.","good")}catch(x){}}else try{toast(r&&r.error==="text"?"At least a sentence, and never “lifetime”.":"Not saved. Check the connection.")}catch(x){}
  }

  /* ================= events ================= */
  function click(e){
    const q=e.target.closest&&e.target.closest("[data-lc188-q]");if(q){e.preventDefault();answer(q.getAttribute("data-lc188-q"),q.getAttribute("data-v"));return}
    const b=e.target.closest&&e.target.closest("[data-lc188]");if(!b)return;const a=b.getAttribute("data-lc188");
    if(a==="start"){e.preventDefault();b.disabled=true;start().finally(()=>{b.disabled=false});return}
    if(a==="next"){e.preventDefault();next();return}
    if(a==="stop"){e.preventDefault();stop();return}
    if(a==="week"){e.preventDefault();saveWeek();return}
    if(a==="noweek"){e.preventDefault();const w=askWeek(st(),now());put({qx:w});A=null;paint();return}
    if(a==="home"){location.hash="#community";return}
    if(a==="try"){try{LC155.takeFree()}catch(x){}setTimeout(()=>{location.hash="#new-year"},300);return}
    if(a==="play"){setTimeout(()=>{try{LC126.preGame()}catch(x){}},120)}
  }
  let wired=false;
  function init(){
    if(wired||!D)return;wired=true;D.addEventListener("click",click);D.addEventListener("submit",submit);
    try{const o=V6.recordAnswer;if(o&&!o.__lc188){V6.recordAnswer=function(m){const r=o.apply(this,arguments);try{answered(m)}catch(e){}return r};V6.recordAnswer.__lc188=1}}catch(e){}
    /* 9.144.0: #today, the button under the message of a training day: the start page, and the session starts */
    const go=()=>{if(route()!=="today")return;location.replace("#community");setTimeout(()=>{if(calm()||off())return;start()},900)};W.addEventListener("hashchange",go);go();
    D.addEventListener("lc-part",()=>partDone());D.addEventListener("lc119-game",()=>{CTX=null});
    const s=D.createElement("style");s.id="lc188-css";s.textContent=CSS;D.head.appendChild(s);
  }
  function afterRender(){D.documentElement.classList.remove("lc188-home");bar();paint().catch(()=>{})}
  const CSS=".lc188-try{margin:0 0 14px;color:#cbd5e1}.lc188{display:grid;gap:18px;margin:4px 0 26px}.lc188-hd{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:6px 18px}.lc188-hd h1{font-size:clamp(25px,6.4vw,34px);line-height:1.12;margin:0;font-weight:650;letter-spacing:-.022em}.lc188-hd p,.lc188-wk{display:flex;align-items:center;gap:9px;margin:0;color:var(--fog);font-size:14.5px}"
    +".lc188-dots{display:inline-flex;gap:5px}.lc188-dots i{width:9px;height:9px;border-radius:50%;box-shadow:inset 0 0 0 1.5px var(--dim)}.lc188-dots i.on{background:var(--accent);box-shadow:none}"
    +".lc188-goal{display:flex;gap:10px;margin:0;color:var(--chalk);font-size:15px;line-height:1.5}.lc188-goal i{color:var(--accent);margin-top:4px}"
    +".lc188-box{display:grid;gap:14px;padding:22px 20px;border-radius:20px;background:var(--surface)}.lc188-k{margin:0;color:var(--fog);font-size:13.5px}.lc188-big{margin:0;font-size:21px;font-weight:650;letter-spacing:-.015em}.lc188-sub{margin:0;color:var(--fog);line-height:1.55}.lc188-box .btn{justify-self:start}.lc188-box .lc188-go{justify-self:stretch;min-height:54px;font-size:17px}"
    +".lc188-parts{list-style:none;margin:0;padding:0;display:grid}.lc188-parts li{display:grid;grid-template-columns:38px minmax(0,1fr);gap:13px;align-items:center;padding:11px 0}.lc188-parts li+li{border-top:1px solid var(--hair)}.lc188-parts small{display:block;color:var(--fog);font-size:13px;line-height:1.3}.lc188-parts b{display:block;font-weight:600;line-height:1.35;overflow-wrap:anywhere}"
    +".lc188-ic{width:38px;height:38px;border-radius:12px;display:grid;place-items:center;background:rgba(148,163,184,.1);color:var(--accent);font-size:15px}.lc188-parts .is-done .lc188-ic{background:rgba(74,222,128,.14);color:var(--good)}.lc188-parts .is-done b{color:var(--fog);font-weight:500}"
    +".lc188-ask h2{margin:0;font-size:19px;line-height:1.35;font-weight:650}.lc188-chips{display:flex;flex-wrap:wrap;gap:9px}.lc188-chip{min-height:44px;padding:9px 16px;border-radius:999px;border:1px solid var(--hair);background:rgba(148,163,184,.07);color:var(--chalk);font:inherit;font-weight:600;font-size:15px;cursor:pointer}.lc188-chip.on,.lc188-chip:hover{border-color:var(--accent)}.lc188-in{display:grid;gap:7px;color:var(--fog);font-size:14px}.lc188-in textarea{width:100%;padding:12px 14px;border-radius:12px;border:1px solid var(--rule);background:rgba(2,6,23,.35);color:var(--chalk);font:inherit;font-size:16px;line-height:1.45;resize:vertical}"
    +".lc188-no{justify-self:start;min-height:40px;padding:0;border:0;background:none;color:var(--fog);font:inherit;font-size:14px;cursor:pointer}"
    +"#lc188-bar{position:fixed;z-index:60;left:50%;transform:translateX(-50%);bottom:calc(10px + env(safe-area-inset-bottom));width:min(560px,calc(100vw - 20px));display:grid;grid-template-columns:36px minmax(0,1fr) auto;gap:8px;align-items:center;padding:8px 9px 8px 6px;border-radius:17px;background:rgba(24,35,58,.94);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);box-shadow:0 14px 40px rgba(2,6,23,.55),inset 0 0 0 1px rgba(148,163,184,.14)}#lc188-bar.is-done{box-shadow:0 14px 40px rgba(2,6,23,.55),inset 0 0 0 1px rgba(74,222,128,.4)}"
    +".lc188-x{width:36px;height:40px;border:0;background:none;color:var(--fog);font-size:21px;cursor:pointer}.lc188-bt{min-width:0}.lc188-bt small{display:block;color:var(--fog);font-size:12.5px;line-height:1.3}.lc188-bt b{display:block;font-size:14.5px;font-weight:600;line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#lc188-bar .btn{min-height:42px;padding:0 17px}"
    +"html.lc188-on body{padding-bottom:84px}html.lc188-on #lc129-chip,html.lc188-on #lc119-pill,html.lc188-on #lc88{display:none!important}.lc188-sheet .lc188-next{line-height:1.6}.lc188-sheet .lc188-wk{margin:14px 0}@media(max-width:420px){.lc188-box{padding:20px 17px}}";
  return{init:init,afterRender:afterRender,version:VERSION,personHTML:personHTML,textsHTML:textsHTML,paint:paint,start:start,running:running,_t:{plan5:plan5,totalOf:totalOf,weekKey:weekKey,week:week,plan:plan,nextDay:nextDay,askWeek:askWeek,goalNow:goalNow,dayName:dayName,step:step,next:next,finish:finish,partDone:partDone,answered:answered,st:st,put:put,COST:COST,NORM:NORM}};
})();
/*@@end lc188*/
