/*@@module lc203*/
const LC203=(()=>{
  "use strict";
  /* LC203 (9.139.0, asked by Kyenzo on 30 Dec 2026: "dat ze dan in mijn dms in de app komen ... ze voeren een getal in ... wat houd je tegen ... dan consumeren ze
     de free sample ... dan verkopen we de eerste maand en downsellen we de game review"). The road itself is a light page: learn.html on lanckrietchess.com/start,
     texts in data/learn/start.json. This module is what the app does with it:
       ownerHTML()   on top of #lesson-links: the one link per place, how far people came, what they wrote themselves (and your answer), who came last
       hubHTML()     the same links in All Links & Checkout Hub
       noHTML()      "Not right now" under the first month (LC186): what holds them back from it, and what fits: the free days, the book, or training for free
       monthHTML()   on #my-month (LC174): the number of the first day and the number of today. line() says it in the step to the year (LC155)
     Server: sql/20270107100000_lc203_start.sql. Suites: python tests/run.py r9145, python3 tests/lc203_sql.test.py. */
  const VERSION="9.139.0",W=typeof window!=="undefined"?window:{},D=typeof document!=="undefined"?document:null,DAY=864e5;
  const Q=(s,r)=>(r||D).querySelector(s),QA=(s,r)=>Array.from((r||D).querySelectorAll(s));
  const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const ic=n=>'<i class="fa-solid fa-'+n+'" aria-hidden="true"></i>';
  const route=()=>String(location.hash||"").replace(/^#/,"").split(/[?&\/]/)[0].toLowerCase()||"home";
  const say=(t,k)=>{try{toast(t,k||"good")}catch(e){}};
  const rd=k=>{try{return JSON.parse(localStorage.getItem(k)||"null")}catch(e){return null}};
  const SITE=()=>W.__lcSite||"https://lanckrietchess.com";
  const owner=()=>{try{return !!((typeof LC49!=="undefined"&&LC49.owner())||Admin.active)}catch(e){return false}};
  const signed=()=>{try{return !!LC26.sync.session()}catch(e){return false}};
  async function rpc(fn,a){let c=null;try{c=CONFIG.features.supabase}catch(e){}if(!c||!c.url)return null;let t="";try{t=await LC26.sync.token()||""}catch(e){}if(!t)return null;
    try{const r=await fetch(String(c.url).replace(/\/+$/,"")+"/rest/v1/rpc/"+fn,{method:"POST",credentials:"omit",headers:{"Content-Type":"application/json",apikey:c.anonKey,Authorization:"Bearer "+t},body:JSON.stringify(a||{})});return r.ok?await r.json():null}catch(e){return null}}
  const day=d=>new Date(d).toLocaleDateString("en-GB",{day:"numeric",month:"long"});

  /* ================= the links ================= */
  const PLACES=[
    {k:"ig",t:"Instagram, in ManyChat",x:"The button under the message. Pick First Name and Instagram Username from ManyChat’s own list, then the chat says their name and you see who it is.",q:"?n={{first_name}}&ig={{ig_username}}"},
    {k:"tt",t:"TikTok bio",x:"Until TikTok lets you put a link there, say it: lanckrietchess dot com."},
    {k:"yt",t:"Under a YouTube video",x:"The first line of the description, and the pinned comment."},
    /* 9.144.0, in his own words of 2 Jan 2027: "hey, how is the chess ... want to see how I can help you? ... yes, and then the link" */
    {k:"m1",t:"Your own chat, first message",x:"No link in it yet. In your chats until 26 December 4 of 36 people answered this one, and 14 of 20 answered “What Elo are you right now?”. Use that one when it stays quiet.",m:"Hey, how’s your chess going?"},
    {k:"m2",t:"They answered",x:"Say one sentence about what they wrote, then this.",m:"Want to see how I can help you? I’ll bring you to the right lessons for you, free and paid."},
    {k:"m3",t:"They said yes",x:"The app does the rest: two questions, the lesson, the offer, and free training for a no.",m:"Here you go: https://lanckrietchess.com/start/dm Two questions, and you’re at the lesson you need."}];
  const linkOf=k=>SITE()+"/start/"+k+((PLACES.find(p=>p.k===k)||{}).q||"");
  const textOf=p=>(p.m||linkOf(p.k)).replace("https://lanckrietchess.com",SITE());
  /* pure: they answered his question with a number; the next message, with the number already in the link (the chat goes on with "What holds you back the most?") */
  const nextOf=n=>(n<4?"Thanks for being honest. ":n>8?"Nice, a "+n+"! ":an("A "+n+". "))+(n===10?"Then let’s see if I can still show you something new: ":(n>6?"What stands between you and a 10":"What holds you back the most")+"? Pick it here, and you get a free lesson for exactly that: ")+linkOf("dm")+"?s="+n;
  const nextHTML=()=>'<li class="lc203-nx"><div><b>They gave you a number from 1 to 10?</b><small>Tap it. The next message is copied, with the link in it, and the app does not ask it again.</small><div class="lc203-n">'+[1,2,3,4,5,6,7,8,9,10].map(n=>'<button type="button" data-lc203-next="'+n+'" aria-label="They said '+n+'">'+n+"</button>").join("")+"</div></div></li>";
  const SRC={ig:"Instagram",tt:"TikTok",yt:"YouTube",dm:"Your chats",site:"The home page",lesson:"A lesson you sent by itself",other:"Without a place",all:"Together"};
  const src=s=>SRC[s]||(/^ig/.test(s)?"Instagram ("+s+")":/^(tt|tk)/.test(s)?"TikTok ("+s+")":/^yt/.test(s)?"YouTube ("+s+")":s);
  const WHY={think:"Blunders, misses things",time:"No time",plans:"No plan after the opening",openings:"Forgets openings",endgames:"Throws away winning games",review:"Doesn’t know why they lose",other:"Something else"};
  function hubHTML(){return'<div class="lc185-hub" data-lc203-hub><b>'+ic("comments")+' Your one link: '+E(SITE().replace("https://",""))+'/start</b><p class="small muted">Opens your app in the messages with you: 1 to 10, what holds you back, a free lesson, the offer, and for a no the review, the schedule and free training every day.</p><div class="lc187-row">'+PLACES.map(p=>'<button type="button" class="btn btn-ghost btn-sm" data-lc203-copy="'+p.k+'">'+ic("copy")+" "+E({ig:"ManyChat",tt:"TikTok",yt:"YouTube",m1:"Chat 1",m2:"Chat 2",m3:"Chat 3"}[p.k])+"</button>").join("")+'</div><a class="btn btn-quiet btn-sm" href="#lesson-links">How it goes</a></div>'}

  /* ================= the owner's part of #lesson-links ================= */
  let AD=null,BUSY=0;
  /* pure: the steps of the road with how many are left at each, and the step that loses the most people (from ten people on) */
  const STEPS=[["opened","Opened the link"],["score","Gave a number"],["struggle","Said what holds them back"],["done","Finished the lesson"],["took","Got something out of it"],["ask","Saw the question"],["yes","Said yes"],["pay","Opened the payment page"],["paid","Paid"]];
  function steps(r){let w=-1,low=2;const L=STEPS.filter(s=>s[0]!=="took"||+r.took||+r.took_no).map((s,i,A)=>{const n=+r[s[0]]||0,b=i?+r[A[i-1][0]]||0:0,q=i&&b?n/b:null;if(q!=null&&b>=10&&q<low){low=q;w=i}return{k:s[0],t:s[1],n:n,p:(+r.opened||0)?Math.round(100*n/+r.opened):0,q:q}});return{L:L,worst:w}}
  function roadHTML(r){const s=steps(r);return'<ol class="lc203-road">'+s.L.map((x,i)=>'<li'+(i===s.worst?' class="is-low"':"")+'><span>'+E(x.t)+'</span><b>'+x.n+'</b><i style="width:'+Math.max(2,x.p)+'%"></i>'+(i===s.worst?"<em>Here you lose the most people.</em>":"")+"</li>").join("")+"</ol>"}
  function numbersHTML(){
    if(!AD)return'<p class="small muted">'+ic("spinner fa-spin")+" Loading…</p>";if(!AD.ok)return'<p class="small muted">The numbers did not load. Sign in as the owner and open this page again.</p>';
    const R=AD.rows||[],all=R.find(x=>x.src==="all"),le=R.find(x=>x.src==="lesson"),leH=le?'<p class="small muted"><b>'+E(SRC.lesson)+":</b> "+le.done+" finished, "+le.score+" gave a number after it, "+le.yes+" yes, "+le.pay+" to the payment page, "+le.paid+" paid.</p>":"";
    if(!all||!+all.opened)return'<p class="small muted">Nobody opened it yet. The first people show up here a minute after they tap.</p>'+leH;
    const why=Object.entries(AD.why||{}).sort((a,b)=>b[1]-a[1]);
    return roadHTML(all)+'<p class="small muted">'+(+all.review||0)+" went on to the free review, "+(+all.seen||0)+" saw the move that lost their game."+(all.avg?" They give their chess a "+E(all.avg)+" on average.":"")+(+all.life||+all.month?" "+(+all.life||0)+" chose lifetime access, "+(+all.month||0)+" one month first.":"")+(+all.took_no?" "+all.took_no+" got nothing out of the lesson.":"")+"</p>"
      +(R.filter(x=>x.src!=="lesson").length>2?'<details><summary>Per place</summary><ul class="lc203-src">'+R.filter(x=>x.src!=="all"&&x.src!=="lesson").map(x=>"<li><b>"+E(src(x.src))+"</b> "+x.opened+" opened, "+x.score+" a number, "+x.done+" finished, "+x.yes+" yes, "+x.pay+" to the payment page, "+x.paid+" paid</li>").join("")+"</ul></details>":"")+leH
      +(why.length?'<p class="lc203-why"><b>What holds them back:</b> '+why.map(x=>E(WHY[x[0]]||x[0])+" "+x[1]).join(" · ")+"</p>":"")}
  function wordsHTML(){
    const L=AD&&AD.ok&&AD.words||[];if(!L.length)return"";
    return'<h3>What they wrote themselves</h3><p class="small muted">Your answer stands on top when they open the link again, and in your DM in the app. When three people write the same, it is time for a new lesson.</p><ul class="lc203-w">'+L.map(w=>'<li data-lc203-w="'+E(w.id)+'"><p><b>'+E(w.who)+"</b>"+(w.score?" <small>"+an("a "+w.score)+" out of 10</small>":"")+" <small>"+E(src(w.src))+", "+E(day(w.at))+"</small></p><blockquote>"+E(w.words)+"</blockquote>"
      +(w.answered?'<p class="lc203-ok">'+ic("circle-check")+" You answered.</p>":w.token?'<form data-lc203-a="'+E(w.token)+'"><textarea class="input" rows="2" maxlength="900" aria-label="Your answer to '+E(w.who)+'" placeholder="Your answer"></textarea><div class="btn-row"><button class="btn btn-primary btn-sm" type="submit">Send</button>'+(w.handle?'<a class="btn btn-ghost btn-sm" href="https://ig.me/m/'+encodeURIComponent(w.handle)+'" target="_blank" rel="noopener">Open Instagram</a>':"")+"</div></form>":"")
      +(w.reach?'<p class="small muted">Tell them on: <b>'+E(w.reach)+"</b></p>":"")+"</li>").join("")+"</ul>"}
  function lastHTML(){
    const L=AD&&AD.ok&&AD.last||[];if(!L.length)return"";
    const st=x=>x.paid?"Paid":x.back?"Came back from the payment page":x.pay?"Opened the payment page":x.offer?"Saw the first month":x.answer==="no"?"Not right now":x.review?"On to the free review":x.done?"Finished: "+(x.result||"the lesson"):x.kind?"In the lesson":x.struggle?"Said what holds them back":"Gave a number";
    return'<details><summary>Who came last</summary><ul class="lc185-log">'+L.slice(0,25).map(x=>"<li><div><b>"+E(x.who)+"</b><small>"+(x.score?an("A "+x.score+(x.goal?", wants a "+x.goal:""))+" · ":"")+E(WHY[x.struggle]||"")+" · "+E(src(x.src))+", "+E(day(x.at))+'</small></div><em class="'+(x.paid?"is-on":"")+'">'+(x.paid?ic("circle-check")+" ":"")+E(st(x))+(x.handle?' <a href="https://ig.me/m/'+encodeURIComponent(x.handle)+'" target="_blank" rel="noopener">Instagram</a>':"")+"</em></li>").join("")+"</ul></details>"}
  function ownerInner(){
    return"<h2>"+ic("comments")+' Your one link</h2><p>It opens your app, on the page with their messages with you. They give their chess a number, say what holds them back and do one lesson with a result. Then the app offers lifetime access or the first month. A no gets the review of their last lost game, a training schedule, the free days, and otherwise five free minutes a day. The whole talk stands in your messages with them.</p>'
      +'<ul class="lc203-l">'+PLACES.map(p=>'<li><div><b>'+E(p.t)+"</b><code>"+E(textOf(p))+"</code><small>"+E(p.x)+'</small></div><button type="button" class="btn btn-ghost btn-sm" data-lc203-copy="'+p.k+'">'+ic("copy")+" Copy</button></li>").join("")+nextHTML()+'</ul><div class="btn-row"><a class="btn btn-primary" href="/start/dm?lc94=0" target="_blank" rel="noopener">Walk it yourself</a></div>'
      +"<h3>The last 30 days</h3>"+numbersHTML()+wordsHTML()+(typeof LC205!=="undefined"?LC205.ownerHTML(AD):"")+lastHTML()}
  function ownerHTML(){if(!owner())return"";if(!AD&&!BUSY)setTimeout(()=>{load().catch(()=>{})},30);return'<section class="panel pad lc185-s lc203-own" data-lc203-own>'+ownerInner()+"</section>"}
  function paint(){const b=Q("[data-lc203-own]");if(!b)return;const a=D.activeElement;if(a&&b.contains(a)&&a.matches("textarea"))return;const o=QA("details",b).map(d=>d.open);b.innerHTML=ownerInner();QA("details",b).forEach((d,i)=>{if(o[i])d.open=true})}
  async function load(){if(BUSY||!owner())return;BUSY=1;try{const r=await rpc("lc203_admin",{p_days:30});AD=r&&r.ok?r:{ok:false}}finally{BUSY=0}paint()}
  async function answer(f){const ta=Q("textarea",f),t=ta.value.trim(),b=Q("button",f);if(!t){ta.focus();return}b.disabled=true;const r=await rpc("lc129_owner_say",{p_token:f.getAttribute("data-lc203-a"),p_body:t});b.disabled=false;
    if(!r||r.ok===false){say("Not sent. Try again.","bad");return}const li=f.closest("[data-lc203-w]"),w=(AD.words||[]).find(x=>String(x.id)===li.getAttribute("data-lc203-w"));if(w)w.answered=true;ta.blur();paint();say("Sent. They see it when they open the link or the app.")}

  /* ================= "Not right now" under the first month ================= */
  /* pure: the four reasons, and what fits each of them. p = LC186's price */
  function fits(k,p){
    if(k==="try")return p&&(p.days||p.has)?["Then take "+(p.days||p.has)+" free days first.","Every course is open, the two deepest levels come with your first payment. You pay €0 today. If it’s not for you, you cancel in the app with two taps, and nothing is charged.",'<button type="button" class="btn btn-primary" data-lc203-free7>Start my free days</button>']
      :["You have 14 days to try it.","You pay for the first month today. Not happy in the first 14 days? You get all your money back, with one tap in the app.",'<button type="button" class="btn btn-primary" data-lc203-pay>Start my first month</button>'];
    if(k==="sub"&&typeof LC204!=="undefined"&&LC204.on())return["Then pay once.","Lifetime access has no subscription: "+LC204.eur(+LC204.offer().cents)+" once, and all of Pro is yours for as long as Lanckriet Chess exists. Not happy in the first 14 days? You get all your money back.",'<a class="btn btn-primary" href="#lifetime" data-lc203-x>See lifetime access</a><a class="btn btn-ghost" href="/buy/ebook?src=road" data-lc203-book>Or my book, €9.99</a>'];
    if(k==="sub")return["Then read my book.","The 2000+ Blueprint: the same system on paper, with a plan for your first 30 days. €9.99, one payment, no subscription.",'<a class="btn btn-primary" href="/buy/ebook?src=road" data-lc203-book>Get the book for €9.99</a>'];
    if(k==="money")return["Then train for free.","Every review of your games, this schedule and three positions from my games a day stay free. Want me to ask you again on a better day, or is there somebody who would love to give it to you?",'<button type="button" class="btn btn-primary" data-lc203-free>Train five minutes a day, for free</button><button type="button" class="btn btn-ghost" data-lc203-x data-lc205-remind="pro">Remind me on a better day</button><button type="button" class="btn btn-ghost" data-lc203-x data-lc205-ask>Ask somebody to buy it for me</button><a class="btn btn-ghost" href="#refer" data-lc203-x>My link for a friend</a>'];
    return["Tell me what it is.","I read it and answer it myself.",'<button type="button" class="btn btn-primary" data-lc203-ask>Write to Kyenzo</button>']}
  /* ================= 9.144.0: no money now, then a player who comes back every day ================= */
  const EVERY=[0,1,2,3,4,5,6],THREE=[1,3,5];
  /* pure: the days as the server keeps them (lc148_sched_set: 0 = Sunday); the button under each message opens #today (LC188) */
  const schedOf=k=>{const d=(k==="all"?EVERY:THREE).slice();return{days:d,sessions:d.map(()=>({title:"Your five minutes",min:5,href:"#today"}))}};
  const freeHTML=()=>"<h3>Good. Five minutes a day is enough to start.</h3><p>Every day one thing, for what costs you the most. On which days may I write to you? The message comes here in the app.</p>"
    +'<div class="lc203-r"><button type="button" class="btn btn-primary" data-lc203-days="all">Every day</button><button type="button" class="btn btn-ghost" data-lc203-days="three">Monday, Wednesday and Friday</button><button type="button" class="btn btn-ghost" data-lc203-days="none">I’ll come by myself</button></div>';
  const phone=()=>{try{return !LC166.on()&&"PushManager" in W&&"Notification" in W&&Notification.permission!=="denied"}catch(e){return false}};
  const readyHTML=k=>"<h3>"+(k==="none"?"Good. Your first five minutes are ready.":"Done. I write to you "+(k==="all"?"every day":"on those three days")+", around five.")+"</h3><p>"+(k==="none"?"They stand on the first page of the app, every day.":"Your first five minutes are ready now. You can change the days, or stop it, under your training of the day.")+"</p>"
    +'<div class="lc203-r"><button type="button" class="btn btn-primary" data-lc203-today>Start my five minutes</button>'+(k!=="none"&&phone()?'<button type="button" class="btn btn-ghost" data-lc203-ring>'+ic("bell")+" Let my phone tell me too</button>":"")+"</div>";
  async function anon(fn,a){let c=null;try{c=CONFIG.features.supabase}catch(e){}if(!c||!c.url)return null;let t="";try{t=await LC26.sync.token()||""}catch(e){}
    try{const r=await fetch(String(c.url).replace(/\/+$/,"")+"/rest/v1/rpc/"+fn,{method:"POST",credentials:"omit",headers:{"Content-Type":"application/json",apikey:c.anonKey,Authorization:"Bearer "+(t||c.anonKey)},body:JSON.stringify(a||{})});return r.ok?await r.json():null}catch(e){return null}}
  const DAYS_K="lc203-days",daysSet=()=>String(rd(DAYS_K)||"");
  /* under the session of the day (LC188): when the app writes, and the way to change or stop it */
  const daysHTML=()=>'<button type="button" class="lc173-lnk lc203-dl" data-lc203-free>'+({all:"I write to you every day. Change",three:"I write to you on Monday, Wednesday and Friday. Change"}[daysSet()]||"Want me to write to you on the days you train?")+"</button>";
  const title=t=>{const h=Q(".lc203-sheet h2");if(h)h.textContent=t};
  function free(){if(!Q("[data-lc203-box]")&&typeof openSheet==="function")openSheet({title:"Your free training",cls:"lc203-sheet",noFocus:true,html:"<div data-lc203-box></div>",onMount(s){SH=s},onClose(){SH=null}});title("Your free training");const b=Q("[data-lc203-box]");try{LC186.goFree()}catch(e){}try{LC139.reason("offer","why_free")}catch(e){}if(b)b.innerHTML=freeHTML()}
  async function days(k,btn){const b=Q("[data-lc203-box]");if(btn)btn.disabled=true;
    if(k!=="none"||daysSet()&&daysSet()!=="none"){const s=schedOf(k),v=rd("lc126-inv");let d="";try{d=deviceId()}catch(e){}const r=await anon("lc148_sched_set",{p_device:d,p_token:v&&v.t||null,p_days:s.days,p_tz:-new Date().getTimezoneOffset(),p_wp:"",p_sessions:s.sessions,p_on:k!=="none"});
      if(!r||!r.ok){if(btn)btn.disabled=false;say("Not saved. Check your connection and try again.","bad");return}}
    try{localStorage.setItem(DAYS_K,JSON.stringify(k))}catch(e){}if(b)b.innerHTML=readyHTML(k)}
  const REASONS=[["try","I want to try it first"],["sub","I don’t want a subscription"],["money","It’s too much for me right now"],["else","Something else"]];
  const noHTML=()=>'<button type="button" class="lc173-lnk" data-lc203-no>Not right now</button>';
  let SH=null;
  const price=()=>{try{return LC186._t.price()}catch(e){return null}};
  function no(){if(typeof openSheet!=="function")return;
    openSheet({title:"Not right now",cls:"lc203-sheet",noFocus:true,html:'<div data-lc203-box><p>That’s fine. What makes you wait?</p><div class="lc203-r">'+REASONS.map(r=>'<button type="button" class="btn btn-ghost" data-lc203-why="'+r[0]+'">'+E(r[1])+"</button>").join("")+"</div></div>",onMount(s){SH=s},onClose(){SH=null}})}
  function why(k){const b=Q("[data-lc203-box]"),x=fits(k,price());if(!b)return;try{LC139.reason("offer","why_"+k)}catch(e){}b.innerHTML="<h3>"+E(x[0])+"</h3><p>"+E(x[1])+'</p><div class="lc203-r">'+x[2]+"</div>"}

  /* ================= the number of the first day, and the number of today ================= */
  let ME=null,MP=null,OPEN=false;
  async function mine(force){if(!signed())return null;if(ME&&!force)return ME;if(MP)return MP;MP=(async()=>{const r=await rpc("lc203_mine",{});MP=null;if(r&&r.ok){
    /* just paid and signed in: the server links the answers of /start to the account a moment later; this device knows them already */
    const s=(rd("lc187")||{}).st;if(!r.first&&s&&+s.score)r.first={score:+s.score,goal:+s.goal||0,struggle:s.struggle||"",at:new Date(+s.at||Date.now()).toISOString()};ME=r}return ME})();return MP}
  /* pure: a 4, but an 8 */
  const an=h=>String(h).replace(/\b([Aa]) (<b>)?8(?!\d)/g,(m,a,b)=>a+"n "+(b||"")+"8");
  /* pure: [first {score, goal, at}, last {score, at}] out of the server's row */
  function ends(x){if(!x)return[null,null];const m=(x.marks||[]).map(y=>({score:+y.score,at:y.day})),f=x.first?{score:+x.first.score,goal:+x.first.goal||0,at:x.first.at}:m[0]?{score:m[0].score,goal:0,at:m[0].at}:null,l=m.length?m[m.length-1]:null;
    return[f,l&&f&&(x.first||m.length>1)?l:null]}
  /* pure: what the page of the month asks or says. wait = days between two questions */
  function turn(x,now){const e=ends(x),f=e[0],l=e[1],at=l?Date.parse(l.at):f?Date.parse(f.at):0;if(!f)return"first";return(now-at)/DAY>=(l?10:6)?"again":l?"said":"wait"}
  const nums=()=>'<div class="lc203-n" role="group" aria-label="From 1 to 10">'+[1,2,3,4,5,6,7,8,9,10].map(n=>'<button type="button" data-lc203-n="'+n+'" aria-label="'+n+' out of 10">'+n+"</button>").join("")+'</div><p class="lc203-lh"><span>1 = stuck</span><span>10 = couldn’t be better</span></p>';
  function saidHTML(f,l,year){const d=l.score-f.score;
    if(d>0)return"<h2>From a "+f.score+" to a "+l.score+".</h2><p>That’s your own number, not mine."+(f.goal>l.score?" You wanted a "+f.goal+", so we’re not done.":f.goal?" You wanted a "+f.goal+", and you’re there.":"")+'</p><div class="btn-row">'+(year?'<button type="button" class="btn btn-primary" data-lc174-year>What would a whole year do?</button>':"")+'<button type="button" class="btn btn-ghost" data-lc203-ask>Tell me what changed</button></div>';
    return"<h2>"+(d?"From a "+f.score+" to a "+l.score+".":"Still a "+l.score+".")+"</h2><p>Thanks for being honest. Then something in your training has to change, and I want to help with it. What’s missing?</p><div class=\"btn-row\"><button type=\"button\" class=\"btn btn-primary\" data-lc203-ask>Tell Kyenzo</button></div>"}
  function inner(year){
    if(!ME)return"";const k=turn(ME,Date.now()),e=ends(ME),f=e[0],l=e[1];
    if(k==="first")return"<h2>How is your chess going today?</h2><p>Give it a number. In four weeks I ask you again, and then you see it for yourself.</p>"+nums();
    if(k==="again"&&!OPEN)return"<h2>And now?</h2><p>On "+E(day(f.at))+an(" you gave your chess a <b>"+f.score+"</b>.")+" What is it today?</p>"+nums();
    return l?an(saidHTML(f,l,year)):""}
  function monthHTML(m){
    const y=!!(m&&m.year);if(!ME&&signed()&&!owner())mine().then(()=>fill(y)).catch(()=>{});const h=owner()?"":inner(y);
    return'<section class="lc174-box lc203-m" data-lc203-month data-y="'+(y?1:0)+'"'+(h?"":" hidden")+">"+h+"</section>"}
  function fill(y){const b=Q("[data-lc203-month]");if(!b)return;const h=inner(y);b.innerHTML=h;b.hidden=!h}
  async function mark(n,b){QA("[data-lc203-n]",b).forEach(x=>{x.disabled=true});const r=await rpc("lc203_mark",{p_score:n});if(!r||!r.ok){QA("[data-lc203-n]",b).forEach(x=>{x.disabled=false});say("Not saved. Try again.","bad");return}
    ME=r;OPEN=true;const h=inner(b.getAttribute("data-y")==="1");b.innerHTML=h||"<h2>"+an("A "+n)+". Noted.</h2><p>In four weeks I ask you again.</p>";b.hidden=false}
  /* for the step to the year: only when their own number went up */
  function line(){const e=ends(ME),f=e[0],l=e[1];return f&&l&&l.score>f.score?an('<p class="lc174-next">You gave your chess a <b>'+f.score+"</b> on "+E(day(f.at))+", and a <b>"+l.score+"</b> now."+(f.goal>l.score?" Your own goal is a "+f.goal+": that’s what the year is for.":"")+"</p>"):""}

  /* the short schedule (LC186) starts with what they said on /start, on the same device */
  function said(){const s=rd("lc187"),c=s&&s.st;return c&&+c.score?{score:+c.score,goal:+c.goal>+c.score?+c.goal:0}:null}

  function paidHTML(){const s=said();return s?an("<p>You gave your chess a <b>"+s.score+"</b>"+(s.goal?", and you want a <b>"+s.goal+"</b>":""))+". That’s what we work on now.</p>":""}
  /* the goal of the month that fits what they said on /start (LC174 puts it first); null = nothing said, or nothing that fits a goal */
  const SAID={think:["blunder","I blunder and miss things"],openings:["opening","I forget my openings"],plans:["plan","After the opening I have no plan"],endgames:["endgame","I throw away winning games"]};
  function told(){const s=(rd("lc187")||{}).st||{},k=(ME&&ME.first&&ME.first.struggle)||s.struggle||"";return SAID[k]?{goal:SAID[k][0],t:SAID[k][1]}:null}

  /* ================= doing ================= */
  async function copy(t,ok){try{await navigator.clipboard.writeText(t);say(ok)}catch(e){try{prompt("Copy this:",t)}catch(x){}}}
  function talk(){location.hash=signed()?"#coach-chat":"#dm"}
  function onClick(e){
    const t=e.target;if(!t||!t.closest)return;let b;
    if(b=t.closest("[data-lc203-copy]")){const p=PLACES.find(x=>x.k===b.getAttribute("data-lc203-copy"));copy(textOf(p),p.m?"Copied. Paste it in the chat.":"Link copied.");return}
    if(b=t.closest("[data-lc203-next]")){copy(nextOf(+b.getAttribute("data-lc203-next")),"Copied. Paste it in the chat.");return}
    if(t.closest("[data-lc203-no]")){e.preventDefault();no();return}
    if(b=t.closest("[data-lc203-why]")){why(b.getAttribute("data-lc203-why"));return}
    const f7=t.closest("[data-lc203-free7]");if(f7)try{LC155.takeFree()}catch(x){}
    if(f7||t.closest("[data-lc203-pay]")){if(SH)SH.close();setTimeout(()=>{const j=Q("[data-lc186-jump]");if(j)j.click();else location.hash="#new-year"},350);return}
    if(t.closest("[data-lc203-free]")){e.preventDefault();free();return}
    if(b=t.closest("[data-lc203-days]")){days(b.getAttribute("data-lc203-days"),b).catch(()=>{});return}
    if(b=t.closest("[data-lc203-ring]")){b.disabled=true;LC166.turnOn().then(r=>{if(r==="on"){b.remove();say("Good. Your phone tells you too.")}else b.disabled=false}).catch(()=>{b.disabled=false});return}
    if(t.closest("[data-lc203-today]")){if(SH)SH.close();setTimeout(()=>{location.hash="#today"},320);return}
    if(t.closest("[data-lc203-x]")){if(SH)SH.close();return}
    if(t.closest("[data-lc203-ask]")){if(SH)SH.close();setTimeout(talk,SH?350:0);return}
    if(b=t.closest("[data-lc203-n]")){mark(+b.getAttribute("data-lc203-n"),b.closest("[data-lc203-month]"))}
  }
  function onSubmit(e){const f=e.target;if(f&&f.matches&&f.matches("[data-lc203-a]")){e.preventDefault();answer(f)}}
  function css(){if(Q("#lc203-css"))return;const s=D.createElement("style");s.id="lc203-css";
    s.textContent=".lc203-l,.lc203-w,.lc203-src{list-style:none;margin:0;padding:0;display:grid;gap:12px}.lc203-l li{display:flex;gap:12px;align-items:flex-start;justify-content:space-between;border-top:1px solid #334155;padding-top:12px}.lc203-l div{min-width:0;display:grid;gap:3px}.lc203-l code{font-size:.86rem;color:#7dd3fc;overflow-wrap:anywhere;white-space:normal}.lc203-l small{color:#94a3b8}.lc203-l .btn{flex:none;min-height:44px}.lc203-l li.lc203-nx>div{flex:1;gap:8px}.lc203-l .lc203-n{display:grid}.lc203-own h3{margin:18px 0 6px}"
      +".lc203-road{list-style:none;margin:0;padding:0;display:grid;gap:9px}.lc203-road li{display:grid;grid-template-columns:1fr auto;gap:2px 10px;color:#cbd5e1}.lc203-road b{color:#f8fafc;font-variant-numeric:tabular-nums}.lc203-road i{grid-column:1/-1;height:6px;border-radius:6px;background:#38bdf8}.lc203-road em{grid-column:1/-1;font-style:normal;color:#fda4af;font-size:.9rem}.lc203-road .is-low i{background:#fb7185}.lc203-why{color:#cbd5e1}.lc203-w li{border-top:1px solid #334155;padding-top:12px;display:grid;gap:8px}.lc203-w p{margin:0}.lc203-w blockquote{margin:0;padding-left:12px;border-left:3px solid #38bdf8;color:#f1f5f9;overflow-wrap:anywhere}.lc203-ok{color:#86efac}.lc203-w form{display:grid;gap:8px}"
      +".lc203-dl{justify-self:center;font-size:14px;color:#94a3b8}.lc203-r{display:grid;gap:10px;margin-top:14px}.lc203-r .btn{min-height:52px;white-space:normal}.lc203-sheet h3{margin:0 0 8px;font-size:1.35rem}.lc203-m[hidden]{display:none}.lc203-n{display:grid;grid-template-columns:repeat(5,1fr);gap:8px}@media(min-width:640px){.lc203-n{grid-template-columns:repeat(10,1fr)}}.lc203-n button{min-height:52px;border:0;border-radius:12px;background:#1b2740;color:#f8fafc;font:inherit;font-weight:700;font-size:19px;cursor:pointer}.lc203-n button:hover{background:#22314f}.lc203-n button:disabled{opacity:.5}.lc203-lh{display:flex;justify-content:space-between;color:#94a3b8;font-size:14px}.lc186-said{color:#cbd5e1}.lc186-no2{margin:4px 0 0;text-align:center}.lc186-no2 .lc173-lnk{min-height:44px}";
    D.head.appendChild(s)}
  function init(){try{css();D.addEventListener("click",onClick);D.addEventListener("submit",onSubmit);W.addEventListener("lc39-signed-in",()=>{ME=null})}catch(e){console.error("lc203",e)}}
  function afterRender(){const r=route();if(r==="lesson-links"&&owner()&&AD)setTimeout(()=>{load().catch(()=>{})},400);if(r==="my-month"&&signed()&&!owner())mine().catch(()=>{})}
  return{init:init,daysHTML:daysHTML,schedOf:schedOf,afterRender:afterRender,version:VERSION,ownerHTML:ownerHTML,hubHTML:hubHTML,noHTML:noHTML,monthHTML:monthHTML,line:line,said:said,told:told,paidHTML:paidHTML,an:an,mine:mine,
    _t:{steps:steps,ends:ends,turn:turn,fits:fits,linkOf:linkOf,textOf:textOf,nextOf:nextOf,PLACES:PLACES,saidHTML:saidHTML,set:x=>{ME=x}}};
})();
if(typeof module!=="undefined")module.exports=LC203;
/*@@end lc203*/
