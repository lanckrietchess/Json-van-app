/*@@module lc186*/
const LC186=(()=>{
  "use strict";
  /* LC186 (9.132.0, asked by Kyenzo on 25 Dec 2026): "dat ik ze gewoon een link stuur en de app doet alles zelf ... en altijd de eerste maand Pro verkoopt."
     The automatic road behind ONE link (/l/<code>), without a wall in it. Measured from 12 to 25 December: 55 people opened his DM in the app, 22 gave their
     name, 13 went through their review, 7 saw the schedule and 2 saw an offer: after the review stood a sign-in, and on the schedule the offer came after six
     screens, under two bars.
       1 one question on the first screen, the username (LC159)
       2 the review: at most MAX mistakes; the last button opens the schedule (LC42 asks stepHTML; LC140.toSchedule)
       3 #system in its short form for a new player: what costs them the most (their own position), four weeks that fix it, and the first month of Pro with
         everything that is in it, counted from the app (the same list as his New Year message), paid right there (LC155.payHTML), also without an account
       4 the full schedule is one tap away, and it is the normal page for everybody else and after FRESH days
     Nothing here writes to the server; the DM thread gets its messages from LC138 as before. ?lc186=0 = off for one tab.
     Suites: node tests/lc186_unit.test.js, python tests/run.py r9135. */
  const VERSION="9.132.1",K="lc186",MAX=3,MINELO=5,PEAK=2105,FRESH=3*864e5,W=typeof window!=="undefined"?window:{},D=typeof document!=="undefined"?document:null;
  const Q=(s,r)=>(r||D).querySelector(s);
  const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const ic=n=>'<i class="fa-solid fa-'+n+'" aria-hidden="true"></i>';
  const nf=v=>Number(v||0).toLocaleString("en-GB");
  const ls={get(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
  const st=()=>ls.get(K,{})||{},put=o=>{const s=Object.assign(st(),o);ls.set(K,s);return s};
  const route=()=>String(location.hash||"").replace(/^#/,"").split(/[?&\/]/)[0].toLowerCase()||"home";
  const owner=()=>{try{return !!((typeof LC49!=="undefined"&&LC49.owner())||Admin.active)}catch(e){return false}};
  const paying=()=>{try{return typeof LC145!=="undefined"&&LC145.paying()}catch(e){return false}};
  const offHere=()=>{try{const q=new URLSearchParams(location.search);if(q.get("lc186")==="0")sessionStorage.setItem("lc186-off","1");return sessionStorage.getItem("lc186-off")==="1"}catch(e){return false}};

  /* ================= who is on this road ================= */
  /* somebody who came through a link of Kyenzo or a partner (the DM flow, LC140's short road), without Pro. Never the owner */
  function road(){try{return !offHere()&&typeof LC140!=="undefined"&&LC140._t.on()&&LC140.cfg().road!=="tour"&&!!(ls.get("lc126-inv",null)||ls.get("lc136-start",null))&&!owner()&&!paying()}catch(e){return false}}
  /* pure: does the schedule open in its short form? Not after "See my full schedule", and only in the first days */
  function wants(o,now){return !!(o.road&&!o.full&&(!o.at||now-o.at<FRESH))}
  /* the first review was gone through (LC42 finished it, or they went on to the schedule) */
  const reviewed=()=>{if(st().at)return true;try{const s=LC42._t.st();return !!(s&&s.m&&s.m.fin&&(s.m.list||[]).length)}catch(e){return false}};
  /* pure: a later visit without a page in the address (the same link again, or the app itself) opens on their schedule, not on the home page of a member */
  const NIGHT=72e6,starts=(o,now)=>!o.hash&&o.reviewed&&!o.free&&wants(o,now)&&!(o.at&&now-o.at>NIGHT);
  /* pure, 9.144.0: from the second day on, and for who chose to train for free, the app opens on the session of today (LC188), not on the offer again */
  const trains=(o,now)=>!!(!o.hash&&o.reviewed&&o.road&&(o.free||o.at&&now-o.at>NIGHT));
  const free=()=>!!st().free;
  let STARTED=false;
  function start(){if(STARTED)return;STARTED=true;try{const s=st();const o={hash:route()==="home"?"":route(),reviewed:reviewed(),road:road(),full:s.full,free:s.free,at:s.at},n=Date.now();if(starts(o,n))location.replace("#system");else if(trains(o,n))location.replace("#community")}catch(e){}}
  const want=()=>{const s=st();return route()==="system"&&wants({road:road(),full:s.full,at:s.at},Date.now())};
  const on=()=>{const v=D&&Q("#view");return !!(v&&v.classList.contains("lc186-on"))};
  /* 9.132.1: "Try 3 positions for free" opens the free part of week 1 with nothing else around it: the way back on top, the board under it, and at the end
     the way to the first month. Only that page, and at most two hours. pure: */
  const TRY_MS=2*36e5,tries=(o,now)=>!!(o.road&&!o.full&&o.tr&&o.tr.r&&o.tr.r===o.route&&now-(+o.tr.at||0)<TRY_MS);
  const trying=()=>{const s=st();return tries({road:road(),full:s.full,tr:s.tr,route:route()},Date.now())};

  /* ================= the review's buttons (LC42, LC140) ================= */
  function stepHTML(more){return more
    ?'<button type="button" class="btn btn-primary lc42-yes" data-lc42-next>Yes, I’ll apply this. Next mistake</button><button type="button" class="btn btn-quiet lc186-skip" data-lc186-go>Skip to my training schedule</button>'
    :'<button type="button" class="btn btn-primary lc42-yes" data-lc186-go>'+ic("calendar-check")+" Show me my training schedule</button>"}
  function endHTML(guest){return'<div class="btn-row">'+stepHTML(false)+"</div>"+(guest?'<p class="small muted">Free, and no sign-up needed.</p>':"")}
  function go(){
    /* the mistake on screen counts as seen; the last one ends the review (LC94 first_review_done) */
    try{const s=LC42._t.st();if(s&&s.m&&Array.isArray(s.m.list)&&s.m.idx+1>=s.m.list.length)LC42._t.put({m:Object.assign({},s.m,{idx:s.m.list.length,fin:true})})}catch(e){}
    try{LC94.step("review_seen")}catch(e){}   /* LC94 looks every 4 seconds: who reads faster still counts */
    GO=Date.now();put({at:st().at||GO});
    try{LC140._t.toSchedule()}catch(e){location.hash="#system"}
  }

  /* ================= the short schedule: pure parts (node tests) ================= */
  /* what each leak is called here, and the week that works on it. Only what the app really has; the counts come from the app */
  const WEEK={
    review:{t:"Stop giving pieces away",d:"Before every move you ask what their last move threatens. 10 positions a day, from games I played myself."},
    tactics:{t:"See the shot before you play",d:"Checks, captures and threats, theirs first. 10 positions a day, from games I played myself."},
    opening:{t:"An opening you really know",d:"One line a day, with my own notes along the way. You start with what players under 2000 play the most."},
    middlegame:{t:"A plan when the opening ends",d:"What to do in the positions you get, one pawn structure at a time."},
    endgame:{t:"Finish the games you are winning",d:"The endings you need, played out against Stockfish until they are easy."},
    clock:{t:"Time left when it matters",d:"Won positions against the clock, and a look at the games you lost on time."},
    proof:{t:"Look at your own numbers",d:"Big mistakes per game, before and after. Then you know what the month did."}};
  /* one plain sentence per letter: true after one game as well ("keep coming back" is not) */
  const PAIN={M:"You miss what their last move threatens",P:"You miss checks and captures, theirs and yours",C:"You stop calculating one move too early",S:"You run out of a plan",T:"You lose good games on the clock"};
  const PHASE={opening:"You lose games in the first 15 moves",middlegame:"You run out of a plan in the middlegame",endgame:"Good positions slip away in the endgame"};
  /* two leaks at most, one per kind of work: [{cat, pain, elo, n, k}] from LC138's model */
  function leaksOf(M){
    const out=[],add=(cat,pain,x)=>{if(!pain||out.some(y=>y.cat===cat||y.pain===pain))return;out.push(Object.assign({cat:cat,pain:pain,elo:0,n:0,k:""},x))};
    const catOf=(k,ph)=>k==="M"?"review":k==="T"?"clock":k==="S"?(ph==="opening"?"opening":ph==="endgame"?"endgame":"middlegame"):"tactics";
    const list=M&&M.mistakes||[],n=k=>list.filter(m=>m.k===k).length;
    (M&&M.wps||[]).forEach(w=>{const ph=(list.filter(m=>m.k===w.k)[0]||{}).ph||"";add(catOf(w.k,ph),w.k==="S"&&PHASE[ph]||PAIN[w.k],{elo:+w.elo||0,n:n(w.k),k:w.k})});
    (M&&M.phases||[]).forEach(p=>{if(p.src==="games"&&(p.worst||p.verdict==="Leak"))add(p.k,PHASE[p.k],{})});
    if(!out.length)list.forEach(m=>add(catOf(m.k,m.ph),PAIN[m.k],{n:n(m.k),k:m.k}));
    return out.slice(0,2);
  }
  /* four weeks: their leaks first, then the parts of the game that are not in it yet, the numbers last */
  function weeksOf(leaks){
    const c=[];(leaks||[]).forEach(l=>{if(WEEK[l.cat]&&c.indexOf(l.cat)<0)c.push(l.cat)});
    if(!c.length)c.push("tactics");
    if(c.indexOf("review")>=0&&c.indexOf("tactics")>=0)c.splice(c.indexOf(c[0]==="review"?"tactics":"review"),1);   /* the same week twice */
    ["opening","middlegame","endgame"].forEach(x=>{if(c.length<3&&c.indexOf(x)<0)c.push(x)});
    return c.slice(0,3).concat(["proof"]).map((x,i)=>Object.assign({w:i+1,cat:x},WEEK[x]));
  }
  /* what a week uses, counted */
  function inPro(cat,c){if(!c)return"";return cat==="opening"&&c.op?nf(c.op)+" opening chapters":cat==="middlegame"&&c.mg?nf(c.mg)+" middlegame chapters":cat==="endgame"&&c.eg?nf(c.eg)+" endgame chapters":(cat==="tactics"||cat==="review")&&c.pos?nf(c.pos)+" positions from my games":""}
  const demo=M=>!!(M&&(M.site==="kyenzo"||M.user==="Kyenzo"));   /* no account: they went through one of my games (LC148) */
  function madeFrom(M){const n=+(M&&M.analysed)||0,t=+(M&&M.target)||0;
    if(demo(M))return{t:"This one is made from one of my own lost games, at about your rating. With your Chess.com or Lichess name I make it from yours.",busy:false};
    if(n&&t>n)return{t:"Made from "+n+" of your games. I am reading "+(t-n)+" more, so this page gets sharper by itself.",busy:true};
    if(n)return{t:"Made from your last "+n+" games.",busy:false};
    return{t:"Made from the game you just went through. I am reading your other games now, so this page gets sharper by itself.",busy:true}}
  /* the one position that shows the first leak: their own mistake */
  function example(M,leak){const l=(M&&M.mistakes||[]).filter(m=>m.fen&&m.from&&m.to);return l.filter(m=>leak&&m.k===leak.k)[0]||l[0]||null}
  const FAQ=[["What do I pay today?",p=>p.days?"Nothing. You get "+p.days+" free days first. After that your first month costs "+p.first+", then "+p.std+" a month until you cancel.":p.first+" for your first month. After that "+p.std+" a month until you cancel."],
    ["What if it is not for me?",p=>(p.days?"Cancel in the app before the free days end and you pay nothing. ":"Cancel in the app any time. ")+"And in the first 14 days after you start you get all your money back."],
    ["How much time does it take?",()=>"Three times a week, about twenty minutes. The app says what to do each time. A little every day works too."],
    ["And without Pro?",()=>"Your game reviews and this schedule stay free. You train on the free part of every course and three positions from my games a day."],
    ["I already use Chess.com. Do I need this too?",()=>"Keep playing there, I do too. This app is for finding out why you lose, and what to train first. I put both next to each other, also when you should not pay me.",["/compare","See the list"]]];

  /* ================= drawing ================= */
  let M=null,DRAWN={},SEEN=false,GO=0,TOPAY=0,RT=0,FORCE=false;
  const price=()=>{try{const o=LC155.state().offer,g=o&&o.why==="sign_in",p=o&&["ok","sign_in"].indexOf(o.why)>=0?LC155._t.plan(g?Object.assign({},o,{trial_ok:+o.trial_days>0}):o,Date.now()):null;return p?{days:p.days,has:p.has,first:LC155._t.eur(p.first),std:LC155._t.eur(p.std),cut:p.cut,ny:p.ny,last:p.ny?LC155._t.lastDay(o.ends_at):""}:null}catch(e){return null}};
  const counts=()=>{try{return LC155.counts()}catch(e){return null}};
  /* the first moment: the review that was just closed is enough for a first version (LC138's full model follows within seconds) */
  function quick(){try{const s=LC42._t.st(),T=LC138._t,l=T.mistakesFrom((s.m&&s.m.list||[]).filter(x=>x&&x.fen),[]);if(!l.length)return null;const x=ls.get("lc136-start",{})||{},r=s.g1&&s.g1.pgn?T.ratingsFrom([s.g1])[0]:null;return{mistakes:l,wps:T.workingPoints(null,[],l),phases:[],analysed:0,target:0,est:r?{est:r.me}:null,user:s.user||x.u||"",site:s.site||x.site||""}}catch(e){return null}}
  /* 9.139.0 (LC203): what they said on /start: their own number, and where they want to be */
  function saidHTML(){let s=null;try{s=LC203.said()}catch(e){}return s?LC203.an('<p class="lc186-said">You gave your chess a <b>'+s.score+"</b>"+(s.goal?", and you want a <b>"+s.goal+"</b>":""))+". This is the way there.</p>":""}
  function headHTML(){const n=M&&(M.user||M.name)||"",m=madeFrom(M);
    return'<p class="lc186-k">'+ic("calendar-check")+" Your training schedule</p><h1>"+(demo(M)?"This is how your schedule works.":(n?E(n)+", this":"This")+" is what holds you back.")+"</h1>"+saidHTML()+(m.busy?waitBox():"")+(m.busy&&waitBox()?"":"<p class=\"lc186-from\">"+(m.busy?ic("rotate")+" ":"")+E(m.t)+"</p>")}
  /* 9.133.0: the analysis takes a while on a phone: say that the schedule is ready and give them something to do (the way back stays on top) */
  function waitBox(){try{return LC145.waitHTML(M,{attr:r=>' data-lc186-try="'+r+'"'})}catch(e){return""}}
  function leaksHTML(){
    const L=leaksOf(M);if(!L.length)return'<p class="muted">Your biggest leak shows up here as soon as your first game is read.</p>';
    const x=example(M,L[0]);let b="";
    if(x){let s="";try{s=LC138._t.boardSvg(x.fen,{flip:x.side==="b",from:x.from,to:x.to,bfrom:x.bfrom,bto:x.bto,size:320})}catch(e){}
      if(s)b='<figure class="lc186-pos">'+s+"<figcaption>"+(demo(M)?"One of my lost games":x.src==="review"?"The game you just went through":"One of your games")+". "+(demo(M)?"I":"You")+" played <b>"+E(x.no?x.no+(x.side==="b"?"...":".")+" "+x.san:x.san)+"</b>"+(x.best?", better was <b>"+E(x.best)+"</b>":"")+".</figcaption></figure>"}
    return L.map((l,i)=>'<article class="lc186-leak"><p class="lc186-no">'+(i?"And this":"This costs you the most")+"</p><h2>"+E(l.pain)+"</h2>"+(l.elo&&+(M&&M.analysed)>=MINELO?'<p class="lc186-elo">'+ic("arrow-trend-down")+" About <b>"+l.elo+" Elo</b> <small>an estimate from your own games</small></p>":l.n>1?'<p class="lc186-elo">'+ic("arrow-trend-down")+" <b>"+l.n+" times</b> in the games I read so far</p>":"")+(i?"":b)+"</article>").join("")}
  const freeLeft=()=>{try{return LC95._t.freeLeft()}catch(e){return 3}};
  function weeksHTML(){
    const L=leaksOf(M),c=counts(),cat=L[0]?L[0].cat:"tactics";let sm=null;try{sm=cat==="review"?["#kgames"]:(LC145._t.CATS[cat]||{}).sample}catch(e){}
    return'<h2>Your next four weeks</h2><ol class="lc186-wk">'+weeksOf(L).map(w=>{const p=inPro(w.cat,c);return'<li><span class="lc186-w">Week '+w.w+"</span><div><b>"+E(w.t)+"</b><p>"+E(w.d)+"</p>"+(p?'<small>'+ic("lock-open")+" In Pro: "+E(p)+"</small>":"")+"</div></li>"}).join("")+"</ol>"
      +(sm&&sm[0]==="#kgames"&&!freeLeft()?'<p class="lc186-tom">'+ic("circle-check")+" You did today’s three free positions. Three new ones tomorrow.</p>":sm?'<a class="btn btn-ghost lc186-try" href="'+E(sm[0])+'" data-lc186-try="'+E(String(sm[0]).slice(1))+'" data-lc145-work="'+E(cat)+'" data-k="'+E(L[0]&&L[0].k||"")+'">'+ic("play")+(sm[0]==="#kgames"?" Try 3 positions for free":" Try it for free")+"</a>":"")}
  /* the bar on top of the free part */
  /* their rating, as far as the schedule knows it (LC138's estimate from their own games) */
  const level=()=>{const t=st().tr;return Math.round(+(t&&t.elo)||+(M&&M.est&&M.est.est)||+(()=>{try{return App.profile.elo}catch(e){return 0}})()||0)};
  function barHTML(){const lv=level();
    return'<a class="lc186-back" href="#system">'+ic("arrow-left")+" My schedule</a><p>"+(route()==="kgames"?"<b>Week 1, to try for free.</b> Three positions from my own games"+(lv>0&&lv<=PEAK?", from when I was at about your level":"")+". First look at their last move, then at your checks and captures. Then play.":"<b>This part is free.</b> Take your time, your schedule waits for you.")+"</p>"}
  function bar(){
    const v=Q("#view"),want=trying();let b=Q("[data-lc186-bar]");D.documentElement.classList.toggle("lc186-tr",want);
    if(!want||!v){if(b)b.remove();return}
    if(!b){b=D.createElement("div");b.className="lc186-bar";b.setAttribute("data-lc186-bar","");b.innerHTML=barHTML()}
    if(b.parentNode!==v)v.insertBefore(b,v.firstChild);
  }
  /* LC95 shows this after the last free position of the day, in place of its lock card */
  const doneTitle=(ok,n)=>ok>=n?"All "+n+" at the first try.":ok>0?"You found "+ok+" of "+n+" at the first try.":"That was your first taste of week 1.";
  function doneHTML(ok){const p=price();
    return'<div class="panel pad lc186-done"><h2>'+E(doneTitle(+ok||0,3))+'</h2><p>Week 1 is ten of these a day, until it is a habit: their last move first, then your own checks and captures.</p>'
      +(p?"<p><b>Go on today?</b> With everything open your first month costs "+E(p.first)+(p.days?", and the first "+p.days+" days are free":"")+".</p>":"")
      +'<div class="btn-row"><button type="button" class="btn btn-primary" data-lc186-topay>'+(p&&p.days?"Start free":"Start my first month")+'</button><a class="btn btn-ghost" href="#system">Back to my schedule</a></div><p class="small muted">Or come back tomorrow: three new ones every day, free.</p></div>'}
  /* 9.144.0 (Kyenzo, 2 Jan 2027: a no gets the review, the schedule, the free trial, and otherwise the free training of every day). Pure: did they say no in the chat? */
  const declined=s=>!!(s&&(s.answer==="no"||s.no2));
  let TOOK=false;
  /* who said no to the price in the chat sees the free days first here (once; the month and lifetime access stay one tap away) */
  function freeFirst(){if(TOOK)return;const p=price();if(!p||!(p.has>0)||p.days||!declined((ls.get("lc187",{})||{}).st))return;TOOK=true;
    try{if(typeof LC204!=="undefined")LC204.setPick("month")}catch(e){}ls.set("lc155-free",Date.now())}
  function offerHTML(){
    freeFirst();
    let k="wait";try{k=LC173.kind()}catch(e){}
    if(k!=="first"&&k!=="wait"){try{return LC173.cardHTML({from:"road",cat:(leaksOf(M)[0]||{}).cat})}catch(e){return""}}
    const p=price();if(!p)return'<div class="lc173"><h2>Do these four weeks with everything open</h2><p class="muted">'+ic("spinner fa-spin")+" Loading the price…</p></div>";
    let pr="",ge="",pay="",q="";try{const L=typeof LC204!=="undefined"&&LC204.on()?LC204:null;pr=LC173.priceHTML();ge=LC173.getsHTML("");pay=LC155.payHTML();if(L&&pay){pr=L.choiceHTML(p.first)+L.priceHTML()+L.wrap(pr);pay=L.payHTML()+L.wrap(pay)}q=LC173.quoteHTML(LC173.proof("trim"))}catch(e){}
    return'<div class="lc173"><h2>Do these four weeks with everything open</h2>'+pr+ge+'<div class="lc186-pay" data-lc186-pay>'+pay+"</div>"+(typeof LC203!=="undefined"?'<p class="lc186-no2">'+LC203.noHTML()+(typeof LC205!=="undefined"?" "+LC205.askHTML():"")+"</p>":"")+q+"</div>"}
  function faqHTML(){const p=price();if(!p)return"";return'<h2>Good to know</h2>'+FAQ.map(x=>"<details><summary>"+E(x[0])+"</summary><p>"+E(x[1](p))+(x[2]?' <a href="'+x[2][0]+'" target="_blank" rel="noopener">'+E(x[2][1])+"</a>":"")+"</p></details>").join("")}
  function footHTML(){return'<div class="lc186-foot"><button type="button" class="btn btn-ghost" data-lc186-full>'+ic("table-columns")+' See my full schedule</button><button type="button" class="lc173-lnk" data-lc173-tour>2-minute tour of the app</button><button type="button" class="lc173-lnk" data-lc173-ask>Ask me a question</button></div>'}
  function stickHTML(){const p=price();if(!p)return"";let k="";try{k=LC173.kind()}catch(e){}if(k!=="first")return"";
    if(typeof LC204!=="undefined"&&LC204.on())return"<div>"+LC204.alt("<b>"+E(LC204.eur(+LC204.offer().cents))+"</b> <small>once, lifetime access</small>","<b>"+E(p.first)+"</b> <small>your first month</small>")+"</div>"+'<button type="button" class="btn btn-primary" data-lc186-jump>Start</button>';
    return"<div><b>"+E(p.first)+"</b> "+(p.cut?"<s>"+E(p.std)+"</s> ":"")+"<small>your first month"+(p.days?" · "+p.days+" free days first":"")+'</small></div><button type="button" class="btn btn-primary" data-lc186-jump>'+(p.days?"Start free":"Start")+"</button>"}
  const PARTS=[["head",headHTML],["leaks",leaksHTML],["weeks",weeksHTML],["offer",offerHTML],["faq",faqHTML],["ring",()=>""],["foot",footHTML]];   /* ring (9.134.0): LC166 asks there, once, if it may write after their next game */
  /* a part that is being used (an address half typed, a ticked box) is left alone */
  const busyPart=b=>{const a=D.activeElement;return !!(b&&((a&&b.contains(a)&&a.matches("input,textarea,select"))||Q("input[type=checkbox]:checked",b)||Array.from(b.querySelectorAll("[data-lc155-mail],[data-lc204-mail]")).some(m=>m.value.trim())))};
  function paint(){
    const box=Q("[data-lc186]");if(!box)return;
    PARTS.forEach(x=>{const b=Q('[data-p="'+x[0]+'"]',box);if(!b)return;let h="";try{h=x[1]()}catch(e){console.error("lc186 "+x[0],e)}if(DRAWN[x[0]]===h||(!FORCE&&busyPart(b)))return;const open=[].map.call(b.querySelectorAll("details"),d=>d.open);DRAWN[x[0]]=h;b.innerHTML=h;[].forEach.call(b.querySelectorAll("details"),(d,i)=>{if(open[i])d.open=true})});
    const s=Q("[data-lc186-stick]"),h=stickHTML();if(s&&DRAWN.stick!==h){DRAWN.stick=h;s.innerHTML=h}
    stick();
  }
  function open(){
    const v=Q("#view");if(!v)return;
    if(!Q("[data-lc186]",v)){DRAWN={};const d=D.createElement("section");d.className="lc186";d.setAttribute("data-lc186","");d.innerHTML=PARTS.map(x=>'<div class="lc186-p lc186-'+x[0]+'" data-p="'+x[0]+'"></div>').join("")+'<div class="lc186-stick" data-lc186-stick></div>';v.insertBefore(d,v.firstChild);
      if(!st().at)put({at:Date.now()});try{Promise.all([LC155.load(),typeof LC204!=="undefined"?LC204.load():0]).then(paint,paint)}catch(e){}}
    if(!M)M=quick();
    v.classList.add("lc186-on");D.documentElement.classList.add("lc186-page");paint();
    clearTimeout(RT);RT=setTimeout(()=>{try{if(on())LC166.askSched(Q('[data-lc186] [data-p="ring"]'))}catch(e){}},5000);
    if(TOPAY){const t=TOPAY;TOPAY=0;if(Date.now()-t<15e3)setTimeout(jump,350)}
  }
  function close(){const v=Q("#view"),d=Q("[data-lc186]");if(d)d.remove();if(v)v.classList.remove("lc186-on");if(D)D.documentElement.classList.remove("lc186-page")}
  /* the price stays in reach at the bottom: from the moment they scroll on, and not while the payment itself is on screen */
  function stick(){const s=Q("[data-lc186-stick]");if(!s)return;const o=Q('[data-p="offer"]'),r=o?o.getBoundingClientRect():null,h=W.innerHeight||0;const show=(W.scrollY||0)>140&&!(r&&r.top<h*.72&&r.bottom>h*.3);s.classList.toggle("is-on",!!show&&!!s.innerHTML&&!Q(".sheet-wrap"));
    if(r&&r.height>200&&r.top<h*.6&&r.bottom>h*.4&&!SEEN){SEEN=true;try{LC94.step("paywall_seen")}catch(e){}}}
  function jump(){const x=Q("[data-lc186-pay]")||Q('[data-p="offer"]');if(!x)return;const calm=W.matchMedia&&matchMedia("(prefers-reduced-motion:reduce)").matches;x.scrollIntoView({block:"start",behavior:calm?"auto":"smooth"});
    /* on a phone the keyboard would cover what they pay today */
    const m=Q("[data-lc155-mail]",x),touch=W.matchMedia&&matchMedia("(pointer:coarse)").matches;if(m&&!m.value&&!touch)setTimeout(()=>{try{m.focus({preventScroll:true})}catch(e){}},calm?60:520)}
  function onClick(e){const t=e.target;if(!t||!t.closest)return;
    if(t.closest("[data-lc186-go]")){e.preventDefault();e.stopPropagation();go();return}
    if(t.closest("[data-lc186-jump]")){e.preventDefault();jump();return}
    const tr=t.closest("[data-lc186-try]");if(tr){put({tr:{r:tr.getAttribute("data-lc186-try"),at:Date.now(),elo:Math.round(+(M&&M.est&&M.est.est)||0)}});return}   /* the link itself does the rest */
    if(t.closest("[data-lc186-topay]")){e.preventDefault();TOPAY=Date.now();location.hash="#system";return}
    if(t.closest("[data-lc186-full]")){e.preventDefault();put({full:Date.now()});close();W.scrollTo(0,0);return}
  }
  function css(){if(Q("#lc186-css"))return;const s=D.createElement("style");s.id="lc186-css";
    s.textContent="#view.lc186-on>*:not([data-lc186]){display:none!important}html.lc186-page #lc129-chip:not(.is-own),html.lc186-page #lc119-pill,html.lc186-page .lc140-backfix,.lc186 h1>button{display:none!important}html.lc186-page .n5-tab{animation:none!important;box-shadow:none!important}html.lc186-page #lc129-chip.is-own{bottom:calc(104px + env(safe-area-inset-bottom))}"
      +"html.lc186-tr #lc129-chip:not(.is-own),html.lc186-tr #lc119-pill,html.lc186-tr #lc88,html.lc186-tr #lc135-note,html.lc186-tr .lc140-backfix,html.lc186-tr .lc95-hd,html.lc186-tr .lc95-climb,html.lc186-tr .lc95-tabs{display:none!important}html.lc186-tr .n5-tab{animation:none!important;box-shadow:none!important}"
      +".lc186-bar{order:-101;width:100%;max-width:1100px;margin:0 auto 14px;display:grid;gap:6px}#view:has(.lc186-done) .lc186-bar p{display:none}.lc186-tom{color:#cbd5e1}.lc186-tom i{color:#4ade80}.lc186-bar p{margin:0;color:#cbd5e1;line-height:1.5}.lc186-bar b{color:#f8fafc}.lc186-back{justify-self:start;display:inline-flex;align-items:center;gap:8px;min-height:44px;color:#7dd3fc;font-weight:600;text-decoration:none}.lc186-done{display:grid;gap:12px}.lc186-done>*{margin:0}"
      +"#view>.lc186{width:100%;max-width:640px}.lc186{margin:0 auto;display:grid;gap:44px;padding-bottom:96px}.lc186-p:empty{display:none}.lc186-p>*{margin:0}.lc186 h1{font-size:clamp(28px,7.6vw,38px);line-height:1.12;letter-spacing:-.02em;color:#f8fafc;text-wrap:balance}.lc186 h2{font-size:clamp(22px,5.8vw,27px);line-height:1.2;letter-spacing:-.01em;color:#f8fafc;text-wrap:balance}"
      +".lc186-head{display:grid;gap:10px}.lc186-k{color:#7dd3fc;font-weight:600;font-size:15px}.lc186-from{color:#94a3b8}.lc186-leaks{display:grid;gap:34px}.lc186-leak{display:grid;gap:10px}.lc186-leak>*{margin:0}.lc186-no{color:#fca5a5;font-weight:600;font-size:15px}.lc186-elo{color:#cbd5e1}.lc186-elo i{color:#f87171}.lc186-elo small{color:#94a3b8}"
      +".lc186-pos{margin:8px 0 0;display:grid;gap:10px;justify-items:center}.lc186-pos svg{width:min(100%,320px);height:auto;border-radius:12px}.lc186-pos figcaption{color:#cbd5e1;text-align:center;text-wrap:balance}"
      +".lc186-weeks{display:grid;gap:18px}.lc186-wk{list-style:none;margin:0;padding:0;display:grid;gap:0}.lc186-wk li{display:grid;grid-template-columns:72px minmax(0,1fr);gap:14px;padding:16px 0;border-top:1px solid #334155}.lc186-wk li:first-child{border-top:0;padding-top:0}.lc186-w{color:#7dd3fc;font-weight:600}.lc186-wk b{display:block;color:#f1f5f9;font-size:17px}.lc186-wk p{margin:4px 0 0;color:#cbd5e1;line-height:1.5}.lc186-wk small{display:inline-block;margin-top:6px;color:#94a3b8}.lc186-wk small i{color:#4ade80}.lc186-try{justify-self:start;min-height:48px}"
      +".lc186-pay .lc155-pay{margin-top:4px}.lc186-pay{scroll-margin-top:92px}.lc186-offer .lc173{gap:20px}.lc186-faq{display:grid;gap:4px}.lc186-faq h2{margin-bottom:8px}.lc186-faq details{border-top:1px solid #334155}.lc186-faq summary{cursor:pointer;min-height:52px;display:flex;align-items:center;color:#e2e8f0;font-weight:600}.lc186-faq p{margin:0 0 16px;color:#cbd5e1;line-height:1.55}"
      +".lc186-foot>div,.lc186-foot{display:flex;flex-wrap:wrap;gap:6px 22px;align-items:center;justify-content:center}.lc186-foot .btn{min-height:48px}.lc186-skip{min-height:44px}"
      +".lc186-stick{position:fixed;left:0;right:0;bottom:0;z-index:87;display:flex;align-items:center;justify-content:space-between;gap:14px;padding:12px max(18px,env(safe-area-inset-right)) calc(12px + env(safe-area-inset-bottom)) max(18px,env(safe-area-inset-left));background:#101a2c;border-top:1px solid #38bdf8;transform:translateY(110%);transition:transform .22s ease;max-width:760px;margin:0 auto}.lc186-stick.is-on{transform:none}.lc186-stick b{font-size:22px;color:#f8fafc}.lc186-stick s{color:#94a3b8}.lc186-stick small{display:block;color:#cbd5e1}.lc186-stick .btn{min-height:50px;min-width:128px;flex:none}@media(min-width:760px){.lc186-stick{border:1px solid #38bdf8;border-bottom:0;border-radius:16px 16px 0 0}}@media(prefers-reduced-motion:reduce){.lc186-stick{transition:none}}";
    D.head.appendChild(s)}
  function init(){
    try{css();W.addEventListener("click",onClick,true);W.addEventListener("scroll",stick,{passive:true});W.addEventListener("resize",stick);
      /* the short schedule follows every game that is read (LC138 builds the model for LC140's page, which stands behind this one) */
      W.addEventListener("lc138-built",e=>{M=e&&e.detail||M;if(on())paint()});
      W.addEventListener("hashchange",()=>{if(route()!=="system")close();if(!trying())bar()});
    }catch(e){console.error("lc186",e)}
  }
  function afterRender(){start();if(want())open();else close();bar()}
  return{init:init,afterRender:afterRender,version:VERSION,MAX:MAX,free:free,goFree:()=>{put({free:Date.now(),full:Date.now()});close()},road:road,on:on,reviewed:reviewed,trying:trying,level:level,doneHTML:doneHTML,quiet:()=>on()||trying()||Date.now()-GO<5000,stepHTML:stepHTML,endHTML:endHTML,repaint:f=>{if(!on())return;FORCE=!!f;try{paint()}finally{FORCE=false}},_t:{price:price,wants:wants,starts:starts,trains:trains,declined:declined,tries:tries,doneTitle:doneTitle,leaksOf:leaksOf,weeksOf:weeksOf,madeFrom:madeFrom,inPro:inPro,example:example,demo:demo,PAIN:PAIN,WEEK:WEEK,FAQ:FAQ,st:st,put:put,go:go,want:want}};
})();
if(typeof module!=="undefined")module.exports=LC186;
/*@@end lc186*/
