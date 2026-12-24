/*@@module lc145*/
/* LC145 (9.111.0, asked by Kyenzo on 17 Dec 2026): the training schedule says where every leak is fixed, the review says what
   happened in plain chess, and nobody who opens the schedule without games lands on an empty page.
   1. Leak -> solution: every Working Point, mistake and phase in the schedule (#my-plan, LC138; #system, LC140) gets ONE short tag
      that names where exactly that problem is trained: "Fully covered in Pro" (openings that leave theory, middlegame plans and
      positional chaos, endgames), "Covered in Book" (no review framework: the same blunders keep coming back), "Covered in Book / Pro"
      (tactics, calculation, the clock). The tag links to the page that trains it. VIP is named only where a leak has followed the
      player for a long time and costs a lot (my own 1-on-1 reviews), never as a default. One calm card: "Your best support to fix
      these leaks fast is Pro" with one button (the same Pro button as the offer, LC138's data-lc138-pro). A paying member sees
      "In your Pro" instead, and no card.
   2. The MSPC frame: a strip on top of the schedule shows that it is built on the MSPC System (Move, Specifics, Priorities,
      Calculation), marks the letter that costs the most and says from how many recent games and at what time it was built.
      LC138 and LC140 rebuild the schedule by themselves when LC119 analyses a new game (event lc119-game).
   3. The empty state: the schedule without games or a linked account is never empty or broken: ONE clear step (your Chess.com or
      Lichess name -> LC140.framework / LC126.makeFramework import and analyse the last games in the background), then quietly an
      example schedule (one real position, labelled as an example) and the options (the book EUR 9.99, the free trial, Pro).
   4. The review in plain chess (no AI, no guessing; 9.125.0: one coach for every screen): concrete(x) gives one mistake of LC42's list
      to LC83.diagnose (the verified coach) and returns what you played with Stockfish's numbers, what happens after it, the better
      move and what it does, the question that finds it, the short tag and how easy it is to see. Shown by LC135's review card and
      the framework video (LC147); LC42's mistake card uses the same diagnosis.
   Suites: node tests/lc145_unit.test.js, python tests/run.py r9111. */
const LC145=(()=>{
  "use strict";
  const VERSION="9.125.0",K="lc145";
  const D=typeof document!=="undefined"?document:null,W=typeof window!=="undefined"?window:{};
  const Q=(s,r)=>(r||D).querySelector(s);
  const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const ic=n=>{try{return icon(n)}catch(e){return""}};
  const ls={get:(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};

  /* ================= 1. where each leak is fixed ================= */
  /* 9.112.0 (Kyenzo, 17 Dec): the Book is his story and his systems (MSPC, Triple-T) and how to use them in training; Pro is every
     course in the app (the Book included); VIP is Pro with tokens upfront and the future courses. So almost every leak leads to Pro:
     only a leak in the thinking system itself (the same blunders keep coming back, no fixed way to think) is "Covered in Book",
     and even that says "included in Pro". Every category has the pain in the player's words and the promise of how Pro fixes it. */
  const SOL={pro:{tag:"Fully covered in Pro",cls:"is-pro"},book:{tag:"Covered in Book",cls:"is-book"},both:{tag:"Covered in Book / Pro",cls:"is-both"}};
  const CATS={
    opening:{sample:["#openings","Try a free opening line first"],sol:"pro",ttt:"theory",href:"#openings",name:"Opening",pain:"You lose games in the first 15 moves",promise:"Get my whole repertoire, every line and level, easy to train today",what:"Every chapter and level of my opening courses, with the line where your games leave the course"},
    middlegame:{sample:["#mg-lab","Try a free middlegame position first"],sol:"pro",ttt:"theory",href:"#middlegame",name:"Middlegame plans",pain:"No plan after the opening, the position turns into chaos",promise:"My plans per pawn structure and the Middlegame Lab: you always know what to play",what:"Middlegame plans per pawn structure and the Middlegame Lab"},
    endgame:{sample:["#eg-lab","Try a free endgame rule first"],sol:"pro",ttt:"theory",href:"#eg-lab",name:"Endgame",pain:"Good positions slip away in the endgame",promise:"The Endgame Lab: the positions to know by heart, played out against Stockfish",what:"The Endgame Lab and every tier of the endgame Blueprint"},
    tactics:{sample:["#kgames","Try 3 free positions from my games first"],sol:"pro",ttt:"think",href:"#kgames",name:"Tactics & calculation",pain:"You miss checks, captures and tactics, theirs and yours",promise:"The MSPC trainer on 5,000+ positions from my games and Ranked MSPC: see the forcing moves before you play",what:"The MSPC trainer on my games and Ranked MSPC"},
    clock:{sample:["#premove","Try the premove trainer first"],sol:"pro",ttt:"trim",href:"#premove",name:"Clock",pain:"You lose good games on time",promise:"10 deep reviews a day of the games you lose on the clock, plus the premove trainer",what:"Deep reviews of your time trouble and the premove trainer"},
    review:{sample:["#learn-mspc","Read the MSPC System page first"],sol:"book",ttt:"think",href:"#books",name:"Thinking system",pain:"The same blunders keep coming back",promise:"My MSPC thinking system, step by step in The 2000+ Blueprint (included in Pro)",what:"The 2000+ Blueprint: MSPC on every move and a fixed review of every loss"}};
  const LETTERS={M:"Move",S:"Specifics",P:"Priorities",C:"Calculation",T:"Clock"};
  /* o = {k: M|S|P|C|T, ph: opening|middlegame|endgame, rec: true when the same mistake keeps coming back, phase: a whole phase} */
  function leakOf(o){
    o=o||{};const k=LETTERS[o.k]?o.k:"",ph=String(o.ph||"");
    if(o.phase)return ph==="opening"?"opening":ph==="endgame"?"endgame":"middlegame";
    if(ph==="endgame")return"endgame";
    if(k==="T")return"clock";
    if(k==="S")return ph==="opening"?"opening":"middlegame";   /* a plan / position mistake in the first moves = leaving theory */
    if(o.rec&&(k==="M"||k==="P"))return"review";
    return"tactics";
  }
  function solFor(o){const cat=leakOf(o),c=CATS[cat],s=SOL[c.sol];return{cat:cat,sol:c.sol,tag:s.tag,cls:s.cls,href:c.href,name:c.name,what:c.what,pain:c.pain,promise:c.promise,ttt:c.ttt,sample:c.sample}}
  function paying(){
    try{if(typeof Admin!=="undefined"&&Admin.active&&Admin.preview&&Admin.preview())return Admin.preview()!=="free"}catch(e){}
    try{return String(App.access&&App.access.tier||"free")!=="free"}catch(e){return false}
  }
  function tagHTML(o,pay){
    const s=o&&o.tag?o:solFor(o);const p=pay==null?paying():!!pay;
    return'<a class="lc145-tag '+(p?"is-mine":s.cls)+'" href="'+E(s.href)+'" data-lc145-tag="'+E(s.cat)+'" title="'+E(s.what)+'">'+(p?ic("check")+" In your Pro":E(s.tag))+"</a>";
  }
  /* 9.120.0: "Work on this" opens the free course part for the leak and remembers when the work started (per MSPC letter),
     so the card can show whether it works. The theory leaks also get the paid course: a tap = the free trial while it can
     start (LC90), else the Pro upsell (the support sheet). */
  const PAIDCAT={opening:"Full opening course · Pro",middlegame:"Full middlegame course · Pro",endgame:"Full endgame course · Pro"};
  const KWORK="lc145-work";
  const workGet=()=>{try{return JSON.parse(localStorage.getItem(KWORK)||"{}")||{}}catch(e){return{}}};
  function workMark(k,cat){if(!k)return;const w=workGet();if(!w[k]){w[k]={at:Date.now(),cat:cat};try{localStorage.setItem(KWORK,JSON.stringify(w))}catch(e){}}}
  /* games = LC119 games (t, ana.lk), k = the letter, since = when the work started. Before = up to 10 games before it,
     after = up to 10 games since. Honest: no number before 5 games after; "not better yet" when it is not. Pure. */
  function workResult(games,k,since){
    const done=(games||[]).filter(g=>g&&g.ana&&g.ana.v&&g.ana.lk).sort((a,b)=>(a.t||0)-(b.t||0));
    const per=l=>l.length?l.reduce((s,g)=>s+(+g.ana.lk[k]||0),0)/l.length:0;
    const before=done.filter(g=>(g.t||0)<since).slice(-10),after=done.filter(g=>(g.t||0)>=since).slice(0,10);
    if(!since)return{st:"none"};
    if(after.length<5||before.length<5)return{st:"wait",n:after.length,need:5,before:before.length};
    const a=Math.round(per(before)*10)/10,b=Math.round(per(after)*10)/10,pct=a>0?Math.round((a-b)/a*100):0;
    return{st:b<a&&pct>=10?"better":"same",a:a,b:b,pct:pct,n:after.length};
  }
  function resText(r,k){
    const L=(LETTERS[k]||k)+" mistakes per game";
    if(r.st==="wait")return r.before<5?"Your result shows once 5 games from before you started are analysed.":"Your result shows after 5 games played since you started ("+r.n+" so far).";
    if(r.st==="better")return"It works: "+L+" "+r.a+" → "+r.b+" (−"+r.pct+" %) in your "+r.n+" games since you started.";
    if(r.st==="same")return"Not better yet: "+L+" "+r.a+" → "+r.b+" in "+r.n+" games. Keep the daily dose; the full course goes deeper.";
    return"";
  }
  let RES_T=0;
  function paintResults(){
    clearTimeout(RES_T);RES_T=setTimeout(async()=>{
      const els=[].slice.call(D.querySelectorAll("[data-lc145-res]"));if(!els.length)return;
      const w=workGet();if(!els.some(el=>w[el.getAttribute("data-lc145-res")]))return;
      let games=[];try{if(typeof LC119!=="undefined"&&LC119._t&&LC119._t.all)games=await LC119._t.all()}catch(e){}
      els.forEach(el=>{const k=el.getAttribute("data-lc145-res"),x=w[k];if(!x){el.hidden=true;return}
        const r=workResult(games,k,x.at),t=resText(r,k);if(!t){el.hidden=true;return}
        const cls="lc145-res small is-"+r.st;if(el.textContent!==t)el.textContent=t;if(el.className!==cls)el.className=cls;el.hidden=false});
    },250);
  }
  function paidTap(cat,elo){
    let trial=false;try{trial=typeof LC90!=="undefined"&&LC90.open&&!(typeof LC97!=="undefined"&&LC97.trialEligible&&LC97.trialEligible()===false)}catch(e){trial=false}
    try{if(typeof LC140!=="undefined"&&LC140.funnel)LC140.funnel("schedule_paid_"+cat)}catch(e){}
    if(trial){try{LC90.open({from:"schedule-"+cat});return}catch(e){}}
    openSupport(cat,elo);
  }

  /* one Working Point: the pain in their words, what it costs, the tag and the promise, and ONE button to the support sheet */
  function leakHTML(o,pay){
    const s=solFor(o),p=pay==null?paying():!!pay,elo=+o.elo||0,k=LETTERS[o.k]?o.k:"";
    return'<div class="lc145-leak" data-lc145-leak="'+E(s.cat)+'"><p class="lc145-pain">'+ic("triangle-exclamation")+" "+E(s.pain)+(elo?' <span class="lc145-cost">≈ '+elo+" Elo</span>":"")+"</p>"
      +'<p class="lc145-fix">'+tagHTML(s,p)+" "+E(s.promise)+".</p>"
      +(p?'<p><a class="btn btn-primary btn-sm" href="'+E(s.href)+'" data-lc145-work="'+E(s.cat)+'" data-k="'+E(k)+'">'+ic("play")+" Work on this</a></p>"
        :'<p class="lc145-btns"><a class="btn btn-primary btn-sm" href="'+E(s.sample?s.sample[0]:s.href)+'" data-lc145-work="'+E(s.cat)+'" data-k="'+E(k)+'">'+ic("play")+" Work on this · free</a>"
          +(PAIDCAT[s.cat]?'<button type="button" class="btn btn-ghost btn-sm" data-lc145-paid="'+E(s.cat)+'"'+(elo?' data-elo="'+elo+'"':"")+">"+ic("lock")+" "+E(PAIDCAT[s.cat])+"</button>"
            :'<button type="button" class="lc145-lnk small" data-lc145-support="'+E(s.cat)+'"'+(elo?' data-elo="'+elo+'"':"")+">Fix it faster with Pro →</button>")+"</p>")
      +(k?'<p class="lc145-res small" data-lc145-res="'+E(k)+'" hidden></p>':"")+"</div>";
  }
  /* Think · Theory · Trim: what Pro does, the leak's own part first */
  const TTT={think:["Think","Think correctly with less chaos: the MSPC trainer on 5,000+ positions from my own games, and Ranked MSPC to measure it."],
    theory:["Theory","Get everything from my repertoires and courses: every opening chapter and level, my middlegame plans and the Endgame Lab, so you convert what you get."],
    trim:["Trim","Every game becomes a lesson: 10 deep reviews a day, and your schedule follows every game you play."]};
  function tttHTML(first){const order=[first].concat(["think","theory","trim"].filter(x=>x!==first)).filter((x,i,a)=>TTT[x]&&a.indexOf(x)===i);
    return'<ul class="lc145-ttt">'+order.map((k,i)=>'<li'+(i===0&&first?' class="is-mine"':"")+"><b>"+TTT[k][0]+"</b> "+E(TTT[k][1])+"</li>").join("")+"</ul>"}
  function priceOf(){try{const p=LC135._t.price();if(p&&p.year)return{year:p.year,week:p.week}}catch(e){}return{year:"€199.50",week:"€3.84"}}
  /* a private coach: about €80 an hour; three lessons and a few game reviews = about €240, and the reviews are free here */
  function anchorHTML(){const p=priceOf();
    return'<p class="lc145-anchor">'+ic("scale-balanced")+" A private coach costs about €80 an hour: three lessons and a few game reviews are about €240. Your game reviews are already free here. For less than that, Pro gives you a full year of everything above: "+E(p.year)+" a year, about "+E(p.week)+" a week.</p>"}
  /* 9.113.0 (2.1 / 2.3): what the leaks of their own games cost together, as an estimate of what fixing them is worth within a year.
     LC126's Elo cost per letter (about half of the win chance given away becomes a lost result; capped per letter), summed, rounded,
     capped at +500. An estimate, never a promise: the text says so every time. Kept in GAIN, refreshed after every analysed game. */
  let GAIN={n:0,elo:0,at:0};
  async function refreshGain(){
    try{const rows=(await LC119._t.all()).filter(x=>x&&x.ana&&x.ana.v);if(rows.length<3){GAIN={n:rows.length,elo:0,at:Date.now()};return GAIN}
      const P=LC119._t.profile(rows),c=LC126._t.costs(P)||[];const sum=c.slice(0,4).reduce((a,x)=>a+(+x.elo||0),0);
      GAIN={n:P.games||rows.length,elo:Math.min(500,Math.round(sum/10)*10),at:Date.now()}}catch(e){}
    return GAIN;
  }
  function gainLine(){if(!(GAIN.elo>=20))return"";return"Fix these leaks and the estimate is about +"+GAIN.elo+" Elo within a year with Pro."}
  function gainHTML(){const l=gainLine();if(!l)return"";
    return'<p class="lc145-gain">'+ic("arrow-trend-up")+" <b>"+E(l)+'</b> <small>An estimate from your last '+GAIN.n+" analysed games, not a promise.</small></p>"}
  /* 9.113.0 (2.5): what Pro holds, counted from the course data itself (never typed in) */
  function inside(){
    try{const C=CONTENT||{},op=(C.openings||[]).filter(o=>o&&(o.tree||o.pgn)),gr=new Set(op.map(o=>o.group).filter(Boolean)),rp=new Set(op.map(o=>o.side==="b"?"b":"w"));
      const steps=l=>(l||[]).reduce((a,x)=>a+((x&&x.steps)||[]).filter(st=>st&&(st.fen||st.ref)).length,0),cc=C.courses||{};
      return{lines:op.length,openings:gr.size,reps:rp.size,mg:steps(cc.middlegame)+(C.bridge||[]).length,eg:steps(cc.endgame)+(C.endgame||[]).length}}catch(e){return null}
  }
  function insideHTML(){const x=inside();if(!x||!x.lines)return"";const n=v=>Number(v).toLocaleString("en-GB");
    return'<div class="lc145-inside"><p class="lc145-k">'+ic("box-open")+" What's inside Pro</p><ul>"
      +"<li><b>"+n(x.lines)+"</b> opening lines in "+x.openings+" openings and "+x.reps+" repertoires"+(x.reps===2?" (White and Black)":"")+", every level</li>"
      +(x.mg?"<li><b>"+n(x.mg)+"</b> middlegame positions and how to play them</li>":"")
      +(x.eg?"<li><b>"+n(x.eg)+"</b> endgame positions, plus the Endgame Lab</li>":"")
      +"<li>The MSPC trainer on positions from my own 5,000+ games, and Ranked MSPC</li><li>10 deep game reviews a day, and a schedule that follows every game</li></ul></div>"}
  /* 9.113.0 (4.2): pay from the support sheet itself: the same terms, the same UNTICKED box and wording as LC99, logged the same way, then Stripe */
  function payHTML(cat){
    const p=priceOf(),o={plan:"yearly",tier:2,flow:"yearly"};let terms=[],words="";
    try{terms=LC99._t.confirmTerms(o,p.year)||[];words=LC99._t.confirmWords(o,p.year)||""}catch(e){}
    if(!words)return'<div class="btn-row"><button type="button" class="btn btn-primary" data-lc138-pro data-lc145-cta="support-'+E(cat)+'">'+ic("bolt")+" Upgrade to Pro</button></div>";
    return'<div class="lc145-pay" data-lc145-pay="'+E(cat)+'"><ul class="lc99-terms">'+terms.map(x=>"<li>"+E(x)+"</li>").join("")+"</ul>"
      +'<label class="lc99-ok"><input type="checkbox" data-lc145-payok> <span data-lc145-words>'+E(words)+"</span></label>"
      +'<button type="button" class="btn btn-primary" data-lc145-paygo disabled>'+ic("lock")+" Upgrade to Pro · "+E(p.year)+' a year</button><p class="small muted">Payment is handled by Stripe; we never see your card.</p></div>';
  }
  async function payGo(box){
    const b=Q("[data-lc145-paygo]",box);if(b)b.disabled=true;
    const words=String((Q("[data-lc145-words]",box)||{}).textContent||"");let em="";try{const ss=LC26.sync.session();em=String(ss&&ss.user&&ss.user.email||"")}catch(e){}
    try{const t=await LC26.sync.token(),dv=(()=>{try{return deviceId()}catch(e){return""}})();
      await Promise.race([LC26.sync.http("/rest/v1/rpc/lc100_consent_note",{method:"POST",headers:t?{Authorization:"Bearer "+t}:{},body:JSON.stringify({p_flow:"yearly",p_version:LC99._t.CONSENT_V,p_wording:words,p_device:dv,p_email:em})}),new Promise(z=>setTimeout(z,4000))])}catch(e){}
    try{if(typeof LC138!=="undefined")LC138.step("pro_click").catch(()=>{})}catch(e){}
    try{LC44.checkout("yearly",2,{confirmed:true})}catch(e){location.hash="#upgrades"}
  }
  function vipFits(w){return false}   /* 9.112.0: VIP is Pro + tokens upfront + the future courses, not 1-on-1: it is never pushed for a leak */
  function proCardHTML(o){
    o=o||{};if(paying()&&!o.preview)return"";
    return'<aside class="lc145-pro" data-lc145-pro><p class="lc145-k">'+ic("route")+" Where these leaks get fixed</p>"
      +"<p><b>Your best support to fix these leaks fast is Pro.</b> Every tag that says Pro opens with it, and the Book is included.</p>"
      +gainHTML()+tttHTML(o.ttt||"")+anchorHTML()
      +'<div class="btn-row"><button type="button" class="btn btn-primary btn-sm" data-lc138-pro data-lc145-cta="'+E(o.from||"plan")+'">'+ic("bolt")+' Upgrade to Pro</button><button type="button" class="btn btn-quiet btn-sm" data-lc145-tour>'+ic("route")+" See it first: the 2-minute Pro Tour</button></div>"
      +"</aside>";
  }
  /* the "your best support" sheet behind every "Fix this with Pro" button: the leak, what it costs, Think · Theory · Trim with the
     leak's part first, the coach anchor, then Upgrade (LC138's checkout) or the Pro Tour first */
  function supportHTML(cat,elo){
    const c=CATS[cat]||CATS.tactics;
    return'<div class="lc145-sup" data-lc145-sup="'+E(cat)+'"><p class="lc145-pain">'+ic("triangle-exclamation")+" "+E(c.pain)+(+elo?' <span class="lc145-cost">≈ '+(+elo)+" Elo</span>":"")+"</p>"
      +"<p><b>Your best support to fix this fast is Pro.</b> "+E(c.promise)+".</p>"+gainHTML()+tttHTML(c.ttt)+insideHTML()+anchorHTML()
      +payHTML(cat)
      +'<p><button type="button" class="btn btn-quiet btn-sm" data-lc145-tour>'+ic("route")+" See it first: the 2-minute Pro Tour</button></p></div>";
  }
  function openSupport(cat,elo){
    try{if(typeof LC139!=="undefined")LC139.reason("offer","support_"+cat)}catch(e){}
    try{if(typeof openSheet==="function"){openSheet({title:"Your best support: Pro",cls:"lc145-sheet",noFocus:true,html:supportHTML(cat,elo)});return}}catch(e){}
    location.hash="#upgrades";
  }
  /* 9.112.0: a reviewed game makes its Working Point: the letter of the biggest mistake goes into the framework once per game */
  function ensureWP(k,key){
    if(!LETTERS[k])return null;const st=ls.get(K,{})||{};st.wp=st.wp||{};if(key&&st.wp[key])return st.wp[key];
    let made=null;try{if(typeof Framework!=="undefined"&&Framework.coachAdd&&(!Framework.canAdd||Framework.canAdd())){const p=Framework.coachAdd(k==="T"?"time":k,null,{sev:2,freq:2,pers:1});made=p?{k:k,text:p.text||""}:null}}catch(e){made=null}
    if(made&&key){st.wp[key]=made;const ks=Object.keys(st.wp);if(ks.length>60)delete st.wp[ks[0]];ls.set(K,st)}
    return made;
  }
  /* one schedule, three views: the same bar on #system, #my-plan and #schedule */
  const SNAV=[["system","Overview"],["my-plan","Full plan"],["schedule","This week"]];
  function snavHTML(cur){return'<nav class="lc145-snav" data-lc145-snav aria-label="Your training schedule"><span class="lc145-k">'+ic("calendar-check")+" Your training schedule</span><div>"+SNAV.map(x=>'<a href="#'+x[0]+'" class="'+(x[0]===cur?"is-on":"")+'"'+(x[0]===cur?' aria-current="page"':"")+">"+x[1]+"</a>").join("")+"</div></nav>"}

  /* ================= 2. the MSPC frame ================= */
  function mspcHTML(o){
    o=o||{};const lead=LETTERS[o.lead]&&o.lead!=="T"?o.lead:"",n=+o.games||0;
    const when=o.at?new Date(o.at).toLocaleTimeString("en-GB",{hour:"2-digit",minute:"2-digit"}):"";
    return'<div class="lc145-mspc" data-lc145-mspc'+(lead?' data-lead="'+lead+'"':"")+'><p class="lc145-k">'+ic("layer-group")+" Built on the MSPC System</p>"
      +'<ol class="lc145-letters">'+["M","S","P","C"].map(k=>'<li class="'+(k===lead?"is-lead":"")+'"><b>'+k+"</b><span>"+LETTERS[k]+(k===lead?" · your biggest leak":"")+"</span></li>").join("")+"</ol>"
      +'<p class="small lc145-src">Every mistake, Working Point and lesson below is sorted by its MSPC letter. '
      +(n?"Built from your "+n+" most recent analysed game"+(n===1?"":"s"):"Built from your reviewed game")+(when?" · updated "+E(when):"")+". It changes with every new game you play.</p></div>";
  }

  /* ================= 3. the empty state ================= */
  /* the name we already know (the linked account, the profile): the box is filled in, one tap is enough */
  function knownName(){
    for(const x of["chesscom","lichess"]){try{const a=Elo.acct(x);if(a&&a.user)return(x==="lichess"?"lichess.org/@/":"")+a.user}catch(e){}}
    try{const p=App.profile||{};if(p.chess_com_username)return p.chess_com_username;if(p.lichess_username)return"lichess.org/@/"+p.lichess_username}catch(e){}
    return""}
  function emptyHTML(o){
    o=o||{};const st=ls.get(K,{})||{},busy=st.u&&Date.now()-(+st.at||0)<20*6e4;
    return'<section class="lc145-empty" data-lc145-empty><p class="lc145-k">'+ic("calendar-check")+" Your personal training schedule</p>"
      +"<h2>It is built from your own games</h2>"
      +"<p>Give me your Chess.com or Lichess name: I analyse your last games and your schedule shows where you stand, the mistakes you repeat and exactly what to train first.</p>"
      +(busy?'<p class="lc145-busy" data-lc145-busy>'+ic("spinner")+" Importing and analysing the games of <b>"+E(st.u)+"</b>. Your schedule fills in by itself: keep the app open.</p>"
        :'<form class="lc145-form" data-lc145-form autocomplete="off"><label class="sr-only" for="lc145-u">Your Chess.com or Lichess username</label><input id="lc145-u" class="input" name="u" maxlength="60" placeholder="Chess.com or Lichess username" autocapitalize="off" spellcheck="false" required value="'+E(knownName())+'">'
          +'<button type="submit" class="btn btn-primary">'+ic("bolt")+" Build my schedule</button></form>"
          +'<p class="small muted" data-lc145-err aria-live="polite"></p>')
      +'<details class="lc145-more"'+(o.open?" open":"")+'><summary>Not ready yet? See an example and the options</summary>'
      +'<div class="btn-row"><button type="button" class="btn btn-ghost btn-sm" data-lc145-example>'+ic("eye")+" See an example schedule</button></div>"
      +'<div class="lc145-opts"><a class="lc145-opt" href="/buy/ebook?src=plan_empty" data-lc145-opt="book"><b>The 2000+ Blueprint</b><small>The book · €9.99</small></a>'
      +'<button type="button" class="lc145-opt" data-lc145-opt="trial"><b>Free trial</b><small>Pro for a week</small></button>'
      +'<button type="button" class="lc145-opt is-pro" data-lc138-pro data-lc145-cta="empty"><b>Pro</b><small>Everything, under €4 a week billed yearly</small></button></div></details></section>';
  }
  /* one real position, labelled as an example: the Scholar's mate trap (3...Nf6?? 4.Qxf7#) */
  const EX_FEN="r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 3 3";
  function exampleModel(){
    if(typeof LC138==="undefined")return null;const T=LC138._t;
    const list=T.mistakesFrom([{fen:EX_FEN,played:{san:"Nf6",from:"g8",to:"f6"},bestUci:"g7g6",loss:900,k:"M"}],[]);
    const P={games:20,lk:{M:14,S:6,P:9,C:5,T:2},wl:{M:420,S:150,P:220,C:120,T:30},bl:22,mi:18,in:9,acc:74,ph:{opening:9,middlegame:34,endgame:12},ops:{"Italian Game":{n:6,win:2,loss:4,draw:0,err:14}},recent:2.1,older:2.6,with:{M:11,S:5,P:7,C:4,T:2},half:{a:{M:7,S:3,P:4,C:3},b:{M:7,S:3,P:5,C:2}}};
    const C=T.costsOf(P),ph=T.phases(P,list),sw=T.strengths(P,ph,C,list),wps=T.workingPoints(null,C,list).concat([]);
    const W2=[{k:"M",share:42,elo:120,pers:3},{k:"P",share:27,elo:65},{k:"S",share:18,elo:40}].map(w=>Object.assign({letter:LETTERS[w.k]},w,(T.FOCUS||{})[w.k]||{}));
    const ch={title:"Loose pieces and the double attack",href:"#middlegame"};
    return{example:true,at:Date.now(),name:"Example",user:"",site:"",known:1150,est:{est:1150,low:1100,high:1200,base:1150,perf:1130,n:20,from:"known"},P:P,games:20,analysed:20,target:20,
      phases:ph,sw:sw,costs:C,mistakes:list,wps:W2.length?W2:wps,lead:"M",ch:ch,seg:"800-1200",weeks:T.weeks("M",ch,"800-1200"),sessions:T.sessions("M",ch),weak:"Move: seeing what their last move does"};
  }
  function detect(name){
    /* the public profiles: Chess.com first, then Lichess (1.8 s each); nothing found = Chess.com */
    const t=ms=>new Promise(r=>setTimeout(()=>r(null),ms));
    const get=u=>Promise.race([fetch(u,{credentials:"omit"}).then(r=>r.ok?"ok":null).catch(()=>null),t(1800)]);
    return get("https://api.chess.com/pub/player/"+encodeURIComponent(name.toLowerCase())).then(a=>a?"chesscom":get("https://lichess.org/api/user/"+encodeURIComponent(name)).then(b=>b?"lichess":"chesscom"));
  }
  const NAME=/^[A-Za-z0-9_-]{2,30}$/;
  function parseName(v){
    v=String(v||"").trim();let site="";
    const m=/(?:chess\.com\/(?:member|players?)\/|lichess\.org\/@\/)([A-Za-z0-9_-]{2,30})/i.exec(v);
    if(m){site=/lichess/i.test(v)?"lichess":"chesscom";v=m[1]}
    v=v.replace(/^@/,"");return NAME.test(v)?{u:v,site:site}:null;
  }
  async function build(form){
    const inp=form.querySelector("input[name=u]"),err=Q("[data-lc145-err]",form.parentNode),btn=form.querySelector("button");
    const p=parseName(inp&&inp.value);if(!p){if(err)err.textContent="That does not look like a Chess.com or Lichess username.";return}
    if(btn)btn.disabled=true;if(err)err.textContent="Looking you up…";
    const site=p.site||await detect(p.u);
    let ok=false;
    try{if(typeof LC140!=="undefined"&&LC140.framework)ok=LC140.framework(p.u,site)}catch(e){}
    if(!ok){try{if(typeof LC126!=="undefined"&&LC126.makeFramework){LC126.makeFramework(p.u,site,10).then(()=>LC126.makeFramework(p.u,site,100)).catch(()=>{});ok=true}}catch(e){}}
    if(!ok){if(btn)btn.disabled=false;if(err)err.textContent="The import could not start on this device. Try again in a moment.";return}
    ls.set(K,{u:p.u,site:site,at:Date.now()});
    try{if(App.profile&&!App.profile.elo){if(site==="lichess")App.profile.lichess_username=App.profile.lichess_username||p.u;else App.profile.chess_com_username=App.profile.chess_com_username||p.u;App.save()}}catch(e){}
    const box=form.closest("[data-lc145-empty]");if(box)box.outerHTML=emptyHTML();
  }

  /* ================= 4. the review in plain chess ================= */
  const MATE=9000;
  const other=c=>c==="w"?"b":"w";
  const pw=cp=>(Math.abs(cp)/100).toFixed(1);
  /* loss in pawns: LC42 stores centipawns (150+), older fixtures pawns */
  const pawnsOf=l=>{l=Math.abs(+l||0);return l>=20?l/100:l};
  const evalText=cp=>{cp=+cp||0;return cp>=MATE?"mate for you":cp<=-MATE?"mate against you":(cp>0?"+":cp<0?"−":"")+pw(cp)};
  function ctor(Ch){return Ch||(typeof Chess!=="undefined"?Chess:null)}
  const label=(no,c,san)=>san?(no?no+(c==="b"?"...":". "):"")+san:"";
  /* one mistake in plain chess (9.125.0): LC83.diagnose reads the board and both Stockfish lines, every sentence is checked. x = an item
     of LC42's list, or a stored mistake with only the names of the moves (then the answer is not known and nothing is claimed about it). */
  const deepWord=n=>!(n>0)?"":n===1?"1 move deep":n<=4?n+" moves deep":"5+ moves deep";
  function uciOf(Ch,fen,v){
    if(!v)return"";if(typeof v==="object")return v.from?v.from+v.to+(v.promotion||""):uciOf(Ch,fen,v.san);
    if(/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(v))return v;
    try{const m=new Ch(fen).move(String(v),{sloppy:true});return m?m.from+m.to+(m.promotion||""):""}catch(e){return""}
  }
  function concrete(x,Ch){
    Ch=ctor(Ch);if(!Ch||!x||!x.fen||typeof LC83==="undefined"||!LC83.diagnose)return null;
    const me=String(x.fen).split(" ")[1]==="b"?"b":"w",them=other(me),no=+x.no||+String(x.fen).split(" ")[5]||0;
    const pu=uciOf(Ch,x.fen,x.played),bu=uciOf(Ch,x.fen,x.bestUci||x.bestSan);if(!pu)return null;
    let ru=x.replyUci||"";if(!ru&&x.replySan){try{const b=new Ch(x.fen);b.move({from:pu.slice(0,2),to:pu.slice(2,4),promotion:pu[4]||"q"});ru=uciOf(Ch,b.fen(),x.replySan)}catch(e){ru=""}}
    const d=LC83.diagnose(Object.assign(LC83.item(x,me),{played:{from:pu.slice(0,2),to:pu.slice(2,4),promotion:pu[4]||"q"},bestUci:bu,replyUci:ru}));if(!d)return null;
    const bf=+x.before,af=+x.after,lossP=x.loss!=null?pawnsOf(x.loss):(isFinite(bf)&&isFinite(af)?Math.max(0,bf-af)/100:0);
    return{me:me,played:label(no,me,d.played),best:d.best?label(no,me,d.best):"",reply:d.reply?label(me==="w"?no:no+1,them,d.reply):"",tags:[d.tag],level:deepWord(d.depth),kind:d.id,k:d.k,
      punish:d.what,bestWhy:d.better,ask:d.ask,rule:d.wp.text,state:d.state,miss:d.blind?d.blind.text:"",diag:d,fix:(LETTERS[d.k]?d.k+" · "+LETTERS[d.k]+": ":"")+d.ask,
      swing:isFinite(bf)&&isFinite(af)&&(bf||af)?"Stockfish: "+evalText(bf)+" → "+evalText(af):"",loss:lossP?(lossP>=60?"mate":"−"+lossP.toFixed(1)+" pawns"):""};
  }
  /* 9.125.0: "I know this one": how often this kind of mistake was the biggest one in Kyenzo's own lost games at the player's rating
     (counted, never guessed: tools/lost_games.mjs on his analysed Chess.com games) */
/*@@lost (tools/lost_games.mjs)*/
  const LOST={"all":{"n":2340,"one":1042,"g":{"win":244,"line":105,"piece":559,"mate":305,"quiet":413,"threat":436,"two":278}},"bands":{"0-800":{"n":425,"one":277,"g":{"win":58,"line":15,"piece":128,"mate":73,"quiet":28,"threat":88,"two":35}},"800-1200":{"n":189,"one":92,"g":{"win":20,"threat":45,"mate":33,"two":23,"quiet":28,"piece":36,"line":4}},"1200-1600":{"n":801,"one":337,"g":{"threat":157,"win":82,"mate":98,"line":32,"two":92,"piece":197,"quiet":143}},"1600-2000":{"n":897,"one":329,"g":{"win":82,"mate":95,"quiet":207,"threat":143,"two":124,"line":51,"piece":195}},"2000-plus":{"n":28,"one":7,"g":{"mate":6,"two":4,"quiet":7,"piece":3,"threat":3,"win":2,"line":3}}}};
  const LOSTG={"piece":["Hanging piece","Bad trade","Piece under attack","Left something loose","Guard left","Guard taken","Guard pulled away","Trapped piece"],"threat":["Ignored their threat","Missed a threat"],"mate":["Allowed mate"],"two":["Allowed fork","Two threats at once","Allowed pin","Allowed skewer","Discovered attack","Check with a point","In-between check","Opened a line"],"win":["Missed win","Missed chance","Missed mate","Missed free piece","Missed fork"],"line":["Forced line","Pawn gets through"],"quiet":["Their move with a point","Quiet mistake","King safety","Pawn structure","Development","Passed pawn","King activity","Rook activity"]};
/*@@end lost*/
  function mineLine(tag,rating){
    const k=Object.keys(LOSTG).find(x=>LOSTG[x].indexOf(tag)>=0);if(!k)return"";
    let r=+rating||0;if(!r)try{r=+(App.profile&&App.profile.elo)||0}catch(e){}
    const b=r>=100?(r<800?"0-800":r<1200?"800-1200":r<1600?"1200-1600":r<2000?"1600-2000":""):"",o=b&&LOST.bands[b]&&LOST.bands[b].n>=100?LOST.bands[b]:LOST.all,s=(o.g[k]||0)/o.n;
    if(s<.05)return"";
    return"I know this one. "+(o===LOST.all?"It":"When I was rated "+b.replace("-"," to ")+", it")+" was the biggest mistake in 1 of every "+Math.round(1/s)+" games I lost."}
  function concreteHTML(c,o){
    if(!c)return"";o=o||{};const row=(n,h)=>'<p class="lc145-row"><span class="lc145-n">'+n+"</span><span>"+h+"</span></p>";
    return'<div class="lc145-fx" data-lc145-fx="'+E(c.kind)+'">'
      +row(1,"<b>You played "+E(c.played)+".</b> "+(c.state?E(c.state):"")+(c.swing||c.loss?' <small class="lc145-ev">'+E([c.swing,c.loss==="mate"&&/mate/.test(c.swing)?"":c.loss].filter(Boolean).join(" · "))+"</small>":""))
      +row(2,"<b>What happens:</b> "+E(c.punish))
      +row(3,"<b>Better: "+E(c.best||"Stockfish's move")+".</b>"+(c.bestWhy?" "+E(c.bestWhy):""))
      +row(4,"<b>Ask yourself:</b> "+E(c.ask))
      +(c.miss?'<p class="lc145-miss small">Easy to miss: '+E(c.miss)+"</p>":"")
      +(m=>m?'<p class="lc145-mine small">'+E(m)+"</p>":"")(mineLine(c.tags[0]))
      +'<p class="lc145-tags">'+c.tags.filter((t,i,a)=>t&&a.indexOf(t)===i).map(t=>'<span class="lc145-chip">'+E(t)+"</span>").join("")+(c.level?'<span class="lc145-chip is-lv">'+E(c.level)+"</span>":"")+"</p>"
      +"</div>";
  }
  /* the opening line of the reviewed game: where it left the course (LC126's openingExit on the course trees) */
  function openingLine(pgn,color){
    try{if(typeof Chess==="undefined"||typeof LC126==="undefined"||typeof Trees==="undefined")return"";
      const c=new Chess();if(!c.load_pgn(String(pgn||"")))return"";
      const ex=LC126._t.openingExit(c.history(),color,Trees.all());if(!ex||!ex.course||!ex.course.length)return"";
      return(ex.mine?"Opening: at move "+ex.no+" you played "+(ex.played||"another move")+". In my "+ex.group+" course I play "+ex.course.join(" or ")+" there."
        :"Opening: your opponent left my "+ex.group+" course at move "+ex.no+(ex.played?" with "+ex.played:"")+".")}catch(e){return""}
  }

  /* ================= runtime ================= */
  function onSubmit(e){const f=e.target;if(f&&f.matches&&f.matches("[data-lc145-form]")){e.preventDefault();build(f)}}
  function onClick(e){
    const t=e.target;if(!t||!t.closest)return;
    const pk=t.closest("[data-lc145-payok]");if(pk){const box=pk.closest("[data-lc145-pay]"),g=box&&Q("[data-lc145-paygo]",box);if(g)g.disabled=!pk.checked;return}
    const pg=t.closest("[data-lc145-paygo]");if(pg){e.preventDefault();const box=pg.closest("[data-lc145-pay]"),ok=box&&Q("[data-lc145-payok]",box);if(ok&&ok.checked)payGo(box);return}
    const wk=t.closest("[data-lc145-work]");if(wk){workMark(wk.getAttribute("data-k"),wk.getAttribute("data-lc145-work"));try{if(typeof LC140!=="undefined"&&LC140.funnel)LC140.funnel("schedule_work_"+wk.getAttribute("data-lc145-work"))}catch(x){}return}
    const pd=t.closest("[data-lc145-paid]");if(pd){e.preventDefault();paidTap(pd.getAttribute("data-lc145-paid"),+pd.getAttribute("data-elo")||0);return}
    const sp=t.closest("[data-lc145-support]");if(sp){e.preventDefault();openSupport(sp.getAttribute("data-lc145-support"),+sp.getAttribute("data-elo")||0);return}
    if(t.closest("[data-lc145-tour]")){e.preventDefault();try{D.querySelectorAll(".sheet-wrap [data-close]").forEach(b=>b.click())}catch(x){}
      try{if(typeof LC140!=="undefined")LC140.funnel("pro_tour_start")}catch(x){}
      setTimeout(()=>{try{if(typeof LC132!=="undefined"){LC132.start("support","","pro");return}}catch(x){}location.hash="#pro-tour"},250);return}
    if(t.closest("[data-lc145-example]")){e.preventDefault();const M=exampleModel(),box=t.closest("[data-lc145-empty]");if(!M||!box)return;
      let h="";try{h=LC138._t.asisHTML(M)+LC138._t.mistHTML(M)+LC138._t.nextHTML(M)}catch(x){h=""}
      const ex=D.createElement("div");ex.className="lc145-example";ex.setAttribute("data-lc145-exbox","");
      ex.innerHTML='<p class="lc145-exk">'+ic("eye")+" Example schedule · not your data. Yours is built from your own games.</p>"+mspcHTML({lead:"M",games:20})+h;
      const old=Q("[data-lc145-exbox]");if(old)old.remove();box.appendChild(ex);try{ex.scrollIntoView({block:"start",behavior:"smooth"})}catch(x){}return}
    const op=t.closest("[data-lc145-opt]");if(op){const k=op.getAttribute("data-lc145-opt");
      if(k==="trial"){e.preventDefault();try{if(typeof LC90!=="undefined"){LC90.open({from:"plan-empty"});return}}catch(x){}location.hash="#upgrades"}
      return}
  }
  function css(){
    if(!D||Q("#lc145-css"))return;const s=D.createElement("style");s.id="lc145-css";
    s.textContent=".lc145-k{margin:0 0 4px;color:#38bdf8;font-weight:800;font-size:11px;letter-spacing:.06em;text-transform:uppercase}"
      +".lc145-tag{display:inline-flex;align-items:center;gap:4px;margin:2px 0 2px 6px;padding:2px 9px;border-radius:999px;font-size:12px;font-weight:700;line-height:1.5;text-decoration:none;white-space:nowrap;vertical-align:middle;border:1px solid}"
      +".lc145-tag.is-pro{color:#7dd3fc;border-color:#38bdf8;background:rgba(56,189,248,.1)}.lc145-tag.is-book{color:#fde68a;border-color:#fbbf24;background:rgba(251,191,36,.1)}.lc145-tag.is-both{color:#c4b5fd;border-color:#a78bfa;background:rgba(167,139,250,.1)}.lc145-tag.is-mine{color:#86efac;border-color:#4ade80;background:rgba(74,222,128,.1)}"
      +".lc145-pro{background:#0f172a;border:1px solid #38bdf8;border-radius:12px;padding:12px;margin:0 0 10px}.lc145-pro p{margin:0 0 6px}.lc145-vip{margin-top:6px!important}"
      +".lc145-mspc{background:#1e293b;border:1px solid #334155;border-radius:12px;padding:10px 12px;margin:0 0 10px}.lc145-letters{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;margin:4px 0 6px;padding:0;list-style:none}"
      +".lc145-letters li{display:grid;justify-items:center;text-align:center;gap:1px;background:#0f172a;border:1px solid #334155;border-radius:10px;padding:6px 4px;min-width:0}.lc145-letters b{font-size:18px;color:#38bdf8}.lc145-letters span{font-size:11px;color:#94a3b8;overflow-wrap:anywhere}"
      +".lc145-letters li.is-lead{border-color:#f87171}.lc145-letters li.is-lead b,.lc145-letters li.is-lead span{color:#fca5a5}.lc145-src{margin:0;color:#94a3b8}"
      +".lc145-empty{background:#1e293b;border:1px solid #334155;border-radius:14px;padding:14px;margin:0 0 10px}.lc145-empty h2{margin:0 0 6px;font-size:20px}.lc145-form{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0 4px}.lc145-form .input{flex:1 1 200px;min-width:0;min-height:44px}.lc145-form .btn{min-height:44px}"
      +".lc145-busy{color:#fde68a}.lc145-more{margin-top:10px}.lc145-more summary{cursor:pointer;color:#94a3b8;padding:8px 0;min-height:44px;display:flex;align-items:center}"
      +".lc145-opts{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;margin-top:8px}.lc145-opt{display:grid;gap:2px;text-align:left;font:inherit;color:#e2e8f0;background:#0f172a;border:1px solid #334155;border-radius:12px;padding:10px 12px;min-height:56px;text-decoration:none;cursor:pointer}.lc145-opt small{color:#94a3b8}.lc145-opt.is-pro{border-color:#38bdf8}"
      +".lc145-example{margin-top:12px;border-top:1px dashed #475569;padding-top:10px}.lc145-exk{color:#fde68a;font-size:13px;margin:0 0 8px}"
      +".lc145-fx{display:grid;gap:6px;margin:0 0 8px}.lc145-row{display:flex;gap:8px;margin:0;align-items:flex-start}.lc145-row>span:last-child{min-width:0;overflow-wrap:anywhere}.lc145-n{flex:none;width:22px;height:22px;border-radius:50%;background:#0f172a;border:1px solid #38bdf8;color:#38bdf8;font-size:12px;font-weight:800;display:inline-flex;align-items:center;justify-content:center}"
      +".lc145-chip.is-lv{background:rgba(148,163,184,.12);color:#cbd5e1;border-color:#475569}.lc145-miss{margin:0;color:#94a3b8}.lc145-mine,.lc42-mine{margin:0;padding:8px 10px;border-radius:10px;background:rgba(251,191,36,.08);border-left:3px solid #fbbf24;color:#e2e8f0}.lc145-ev{color:#94a3b8}.lc145-tags{display:flex;flex-wrap:wrap;gap:6px;margin:2px 0 0}.lc145-chip{font-size:12px;font-weight:700;padding:2px 8px;border-radius:999px;background:rgba(248,113,113,.12);color:#fca5a5;border:1px solid rgba(248,113,113,.5)}"
      +".lc135-mspc li.is-here{border-left:3px solid #f87171;padding-left:6px}.lc135-here{color:#fca5a5;font-weight:800}"
      +".lc145-leak{border:1px solid #334155;border-left:3px solid #f87171;border-radius:10px;padding:8px 10px;margin:6px 0;background:#0f172a}.lc145-leak p{margin:0 0 4px}.lc145-pain{color:#fecaca;font-weight:700}.lc145-cost{color:#fbbf24;font-weight:700;font-size:13px}.lc145-fix .lc145-tag{margin-left:0}"
      +".lc145-ttt{margin:6px 0;padding-left:18px;display:grid;gap:4px}.lc145-ttt li.is-mine{color:#e0f2fe}.lc145-ttt b{color:#38bdf8}.lc145-gain{margin:8px 0;color:#bbf7d0}.lc145-gain small{display:block;color:#94a3b8;font-weight:400}.lc145-inside{margin:10px 0;padding:10px;border-radius:12px;background:#0f172a;border:1px solid #334155}.lc145-inside ul{margin:4px 0 0;padding-left:18px}.lc145-btns{display:flex;gap:6px;flex-wrap:wrap}.lc145-lnk{background:none;border:0;padding:0 4px;color:#38bdf8;font:inherit;text-decoration:underline;cursor:pointer;min-height:36px}.lc145-res{margin:4px 0 0;color:#94a3b8}.lc145-res.is-better{color:#4ade80;font-weight:700}.lc145-sample{margin:2px 0 0;font-size:14px}.lc145-sample a{color:#38bdf8}.lc145-pay{display:grid;gap:8px;margin:10px 0}.lc145-pay .lc99-ok{display:flex;gap:8px;align-items:flex-start;font-size:14px}.lc145-pay .lc99-ok input{min-width:22px;min-height:22px;margin-top:2px}.lc145-anchor{font-size:13px;color:#cbd5e1;background:rgba(251,191,36,.08);border:1px solid rgba(251,191,36,.35);border-radius:10px;padding:8px 10px}"
      +".lc145-snav{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px 10px;margin:0 0 10px;padding:6px 10px;border:1px solid #334155;border-radius:12px;background:#1e293b}.lc145-snav .lc145-k{margin:0}.lc145-snav div{display:flex;gap:4px;flex-wrap:wrap}"
      +".lc145-snav a{padding:6px 12px;border-radius:999px;color:#94a3b8;text-decoration:none;font-weight:700;font-size:13px;border:1px solid transparent}.lc145-snav a.is-on{color:#0f172a;background:#38bdf8}@media (pointer:coarse){.lc145-snav a{min-height:44px;display:inline-flex;align-items:center}}"
      +".lc145-open{margin:0 0 8px;padding:8px 10px;border-left:3px solid #38bdf8;background:rgba(56,189,248,.07);border-radius:6px;font-size:14px}"
      /* phones (Instagram / TikTok in-app browsers): nothing wider than the screen, thumb-size targets */
      +".lc138-page,.lc140-sch,.lc135-rev,.lc129-page{max-width:100%;min-width:0}.lc138-page h1,.lc140-sch h2,.lc135-rev h3{overflow-wrap:anywhere}.lc138-tabs{scrollbar-width:none}.lc138-tabs::-webkit-scrollbar{display:none}"
      +"@media (pointer:coarse){.lc138-tab,.lc135-chip,.lc135-nav .btn,#lc132-card .btn,#lc132-card .lc132-x,#lc132-card .lc132-ic,.lc138-page .btn,.lc140-sch .btn,.lc138-offer .btn,.lc145-tag,.lc145-pro .btn{min-height:44px}.lc145-tag{padding:6px 11px}.lc132-modes .btn{min-height:48px}}"
      +"@media (max-width:420px){.lc138-hd .btn-row{width:100%}.lc138-hd .btn-row .btn{flex:1 1 0}.lc145-tag{margin-left:0;white-space:normal}.lc138-m{padding:10px 0}.lc138-mb{max-width:100%!important}#lc132-card{max-height:62vh}}";
    D.head.appendChild(s);
  }
  function init(){try{css();D.addEventListener("submit",onSubmit,true);D.addEventListener("click",onClick);window.addEventListener("lc119-game",()=>{refreshGain();setTimeout(paintResults,1500)});window.addEventListener("lc138-built",()=>setTimeout(paintResults,300));setTimeout(refreshGain,3000)}catch(e){console.error("lc145",e)}}
  const route=()=>{let h="";try{h=decodeURIComponent(String(location.hash||"").replace(/^#/,"")).toLowerCase()}catch(e){h=""}return h.split(/[\/?&]/)[0]};
  /* the schedule bar on the three schedule views; drawn again when a view re-renders */
  function snav(){
    if(!D)return;const r=route(),v=Q("#view");if(!v||!SNAV.some(x=>x[0]===r))return;
    const old=Q("[data-lc145-snav]",v);if(old&&old.getAttribute("data-r")===r&&old.parentNode===v)return;if(old)old.remove();
    const w=D.createElement("div");w.innerHTML=snavHTML(r);const n=w.firstChild;n.setAttribute("data-r",r);
    const g=Q("#lc88",v);if(g&&g.parentNode===v)v.insertBefore(n,g.nextSibling);else v.insertBefore(n,v.firstChild);
  }
  /* a page that paints itself later (LC138 builds async, LC140 refreshes) would wipe the bar: watch #view while on a schedule view */
  let MO=null;
  function watchView(){const v=Q("#view");if(!v||typeof MutationObserver==="undefined")return;if(MO&&MO.__v===v)return;if(MO)MO.disconnect();
    MO=new MutationObserver(()=>{if(SNAV.some(x=>x[0]===route())&&!Q("[data-lc145-snav]",v))snav()});MO.__v=v;MO.observe(v,{childList:true})}
  function afterRender(){try{snav();watchView();setTimeout(snav,600);setTimeout(paintResults,700)}catch(e){}}
  return{init:init,afterRender:afterRender,version:VERSION,workResult:workResult,mineLine:mineLine,resText:resText,paintResults:paintResults,workGet:workGet,gainLine:gainLine,gainHTML:gainHTML,refreshGain:refreshGain,insideHTML:insideHTML,inside:inside,payHTML:payHTML,solFor:solFor,tagHTML:tagHTML,leakHTML:leakHTML,supportHTML:supportHTML,openSupport:openSupport,ensureWP:ensureWP,snavHTML:snavHTML,tttHTML:tttHTML,anchorHTML:anchorHTML,proCardHTML:proCardHTML,mspcHTML:mspcHTML,emptyHTML:emptyHTML,concrete:concrete,concreteHTML:concreteHTML,openingLine:openingLine,paying:paying,vipFits:vipFits,
    _t:{leakOf:leakOf,SOL:SOL,CATS:CATS,parseName:parseName,pawnsOf:pawnsOf,exampleModel:exampleModel,EX_FEN:EX_FEN}};
})();
/*@@end lc145*/
