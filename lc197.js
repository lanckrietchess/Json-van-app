/*@@module lc197*/
/* LC197 (9.138.0, asked by Kyenzo on 26 Dec 2026): one page that says how the app is doing (#overview, owner only), and friends who started in the same week.
   1. seen(): once a day per page the app says "this page was open" (lc197_seen): the page name, nothing else. The country comes from Cloudflare on the server. Never from his own
      devices, a tester, a preview, a simulation or the film window.
   2. #overview: how many people trained three times this week (the one number), who needs a nudge with a message that is ready, where they are on a map, groups per week of
      arrival, does training work, every sale with what came before it, what people asked (and telling them when it is done), what nobody opens, the month, the database.
   3. mates: on Friends and on the People tab of the community, up to six members who started in the same week.
   Server: sql/20270104100000_lc197_overview.sql. Suite: python tests/run.py r9140; python3 tests/lc197_sql.test.py; node tests/lc197_unit.test.js */
const LC197=(()=>{
  "use strict";
  const VERSION="9.138.0",K="lc197",R="overview",W=typeof window!=="undefined"?window:{},D=typeof document!=="undefined"?document:null;
  const Q=(s,r)=>(r||D).querySelector(s),QA=(s,r)=>[].slice.call((r||D).querySelectorAll(s));
  const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const ic=n=>'<i class="fa-solid fa-'+n+'" aria-hidden="true"></i>';
  const ls={get(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
  const route=()=>String(location.hash||"").replace(/^#/,"").split(/[?&\/]/)[0].toLowerCase();
  const rpc=async(fn,a)=>{try{const c=CONFIG.features.supabase;if(!/^https:\/\//.test(c.url||"")||!c.anonKey)return null;let t="";try{t=typeof LC26!=="undefined"&&await LC26.sync.token()||""}catch(e){}
    const r=await fetch(String(c.url).replace(/\/+$/,"")+"/rest/v1/rpc/"+fn,{method:"POST",credentials:"omit",headers:{"Content-Type":"application/json",apikey:c.anonKey,Authorization:"Bearer "+(t||c.anonKey)},body:JSON.stringify(a||{})});return r.ok?await r.json():null}catch(e){return null}};
  const device=()=>{try{return String(deviceId()||"")}catch(e){return""}},say=(t,k)=>{try{toast(t,k||"good")}catch(e){}};
  const owner=()=>{try{return !!(LC49.owner()||Admin.active)}catch(e){return false}};
  const ymd=()=>{const d=new Date();return d.getFullYear()+"-"+("0"+(d.getMonth()+1)).slice(-2)+"-"+("0"+d.getDate()).slice(-2)};

  /* ================= 1. a page was open ================= */
  let wait=0;const bag=new Set();
  const quietPlace=()=>{try{return !!(W.__lcSim||sessionStorage.getItem("lc150-film")||ls.get("lc94-excluded",0)||localStorage.getItem("lc143-tester")||/\.vercel\.app$|\.workers\.dev$/.test(location.hostname)&&!/^lanckrietchesstrainerhub/.test(location.hostname)||/[?&]lc94=0/.test(W.__lcSearch||location.search)||owner())}catch(e){return true}};
  function seen(r){
    if(!/^[a-z][a-z0-9-]{1,23}$/.test(r||"")||quietPlace())return;const s=ls.get(K,{})||{},t=ymd(),p=s.d===t?s.p||[]:[];if(p.indexOf(r)>=0)return;bag.add(r);if(wait)return;
    wait=setTimeout(async()=>{wait=0;const L=[...bag].slice(0,12);bag.clear();const a=await rpc("lc197_seen",{p_device:device(),p_pages:L});if(a&&a.ok){const z=ls.get(K,{})||{},o=z.d===t?z.p||[]:[];ls.set(K,Object.assign(z,{d:t,p:o.concat(L).slice(-60)}))}},W.__lc197Wait||5000);
  }

  /* ================= 2. pure helpers for his page ================= */
  const eur=c=>(c<0?"−":"")+"€"+(Math.abs(c||0)/100).toFixed(2);
  const pct=(a,b)=>b?Math.round(100*a/b)+" %":"–";
  const daysAgo=(d,t)=>Math.round((Date.parse(t+"T12:00:00Z")-Date.parse(String(d).slice(0,10)+"T12:00:00Z"))/864e5);
  const COST={M:["what the other one threatens","seeing what he threatens"],S:["having a plan","finding a plan"],P:["checks and captures you do not see","seeing every check and capture"],C:["calculating","calculating without moving"],T:["the clock","using your time"]};
  /* a message that is ready: short, a question he can answer, never a sale */
  function nudgeText(x){
    const n=x.name?"Hey "+x.name:"Hey",c=COST[x.cost];
    if(x.goal)return n+", how did it go with your one thing: “"+String(x.goal).slice(0,90)+"”? One short training is ready for you, about fifteen minutes.";
    if(c)return n+", last time you told me "+c[0]+" cost"+(x.cost==="P"?"":"s")+" you the most. I put a short training on "+c[1]+" in your app. Shall we do one this week?";
    return x.n?n+", you were training well. What got in the way this week? A short one of fifteen minutes is ready for you.":n+", how is your chess going? Your first training is ready in the app, it takes about fifteen minutes.";
  }
  const PAGES={community:"Community",home:"Home",openings:"Openings",middlegame:"Middlegame",endgame:"Endgame",think:"MSPC trainer","learn-mspc":"MSPC System",trim:"Game review",system:"Your schedule","my-plan":"Full plan",schedule:"This week",ranked:"Ranked","ranked-mspc":"Ranked MSPC","my-mistakes":"Your own mistakes",books:"Books",upgrades:"Plans and prices",account:"Account",friends:"Friends","coach-chat":"Chat with Kyenzo",progress:"My progress","my-month":"My month",steps:"One step of MSPC","my-openings":"Opening report",guess:"Guess my move",premove:"Endgames on the clock",bot:"Play the bot",blueprint30:"30 days",themes:"Puzzle themes","import-games":"Import games",refer:"Give a month"};
  const pageName=p=>PAGES[p]||p.replace(/-/g," ").replace(/^./,c=>c.toUpperCase());
  /* pages under 3 in 100 people, only when there is something to say: 60 days of counting or 100 people */
  function rare(P,t){const n=P&&P.people||0,since=P&&P.since?daysAgo(P.since,t):0;if(!n)return{ready:false,since:since,n:n,list:[]};const L=(P.list||[]).filter(x=>PAGES[x.p]).concat(Object.keys(PAGES).filter(k=>!(P.list||[]).some(x=>x.p===k)).map(k=>({p:k,n:0}))).map(x=>({p:x.p,n:x.n,s:x.n/n})).sort((a,b)=>a.s-b.s);
    return{ready:since>=60&&n>=30,since:since,n:n,list:L.filter(x=>x.s<.03),top:L.slice().reverse().slice(0,6)}}
  function mapSVG(M,L){
    if(!M||!M.land)return"";const b=typeof atob==="function"?atob(M.land):Buffer.from(M.land,"base64").toString("binary"),w=M.w,h=M.h;let d="";
    for(let i=0;i<w*h;i++)if(b.charCodeAt(i>>3)&(128>>(i&7)))d+="M"+(i%w+.5)+" "+(Math.floor(i/w)+.5)+"h0";
    const mx=Math.max.apply(null,L.map(x=>x.n).concat(1)),p=L.map(x=>{const c=M.c[x.c];if(!c)return"";const X=(c[0]+180)/M.s,Y=(M.top-c[1])/M.s,r=(.9+3.1*Math.sqrt(x.n/mx)).toFixed(2);return'<circle cx="'+X.toFixed(1)+'" cy="'+Y.toFixed(1)+'" r="'+r+'" class="p"><title>'+E(c[2])+": "+x.n+"</title></circle>"}).join("");
    return'<svg viewBox="0 0 '+w+" "+h+'" class="lc197-map" role="img" aria-label="Where people are"><path d="'+d+'" class="l"/>'+p+"</svg>";
  }

  /* ================= the page ================= */
  let O=null,WORLD=null,MONTH=null;
  const row=(k,t,s,html,open)=>'<details class="lc189-f lc197-r" data-lc197-r="'+k+'"'+(open?" open":"")+"><summary><span><b>"+t+"</b>"+(s?"<small>"+s+"</small>":"")+'</span></summary><div class="lc189-fb">'+html+"</div></details>";
  function weeks(L){const mx=Math.max.apply(null,L.map(x=>x.trained).concat(1));return'<div class="lc197-w" role="img" aria-label="People who trained, per week">'+L.map((x,i)=>'<span title="Week of '+x.w+": "+x.trained+" trained, "+x.three+' three times"><i style="height:'+Math.round(64*x.trained/mx)+'px"><u style="height:'+(x.trained?Math.round(100*x.three/x.trained):0)+'%"></u></i><small>'+(i===L.length-1?"now":x.w.slice(8)+"/"+x.w.slice(5,7))+"</small></span>").join("")+"</div>"}
  function bodyHTML(o){
    const w=o.weeks||[],now=w[w.length-1]||{three:0,trained:0},pr=w[w.length-2]||{three:0,trained:0},t=o.today,n=o.now||{},P=rare(o.pages,t),ctry=o.countries||[],nm=c=>{const x=WORLD&&WORLD.c[c];return x?x[2]:c};
    const nudge=(o.nudge||[]).map((x,i)=>'<li><p><b>'+E(x.name||"No name yet")+"</b>"+(x.tier==="vip"||x.tier==="pro"?' <em>'+x.tier.toUpperCase()+"</em>":"")+" · last here "+daysAgo(x.last,t)+" days ago"+(x.cost&&COST[x.cost]?" · "+COST[x.cost][0]:"")+'</p><textarea rows="3" data-i="'+i+'">'+E(nudgeText(x))+'</textarea><div class="btn-row"><button type="button" class="btn btn-ghost btn-sm" data-lc197="send" data-i="'+i+'">Send</button></div></li>').join("");
    const g=(o.groups||[]).map(x=>{const a=daysAgo(x.w,t);return"<tr><th>"+x.w.slice(8)+"/"+x.w.slice(5,7)+"</th><td>"+x.n+"</td><td>"+(a>=8?pct(x.d1,x.n):"–")+"</td><td>"+(a>=14?pct(x.d7,x.n):"–")+"</td><td>"+(a>=37?pct(x.d30,x.n):"–")+"</td><td>"+x.three+"</td></tr>"}).join("");
    const K_=o.works||{},y=K_.yes||{n:0},z=K_.no||{n:0},few=y.n<10||z.n<10;
    const sales=(o.sales||[]).map(s=>"<li><p><b>"+E(s.who)+"</b> · "+E(s.what)+" · "+eur(s.cents)+(s.status==="refunded"?" · paid back":"")+" · "+E(String(s.at).slice(0,10))+"</p><p class=\"small muted\">"+(s.src?"From “"+E(s.src)+"”":"Source not known")+(s.days!=null?", "+(s.days?s.days+(s.days===1?" day":" days")+" after the first visit":"on the first day"):"")+"."+(s.said?" Last message before it"+(s.auto?" (automatic)":"")+": “"+E(s.said)+"”":" No message before it.")+"</p></li>").join("");
    const asked=(o.asked||[]).map(f=>'<li data-f="'+f.id+'"><p><b>'+E(f.who)+"</b>"+(f.rating?" · "+f.rating+" of 5":"")+(f.feature?" · "+E(pageName(f.feature)):"")+" · "+E(String(f.at).slice(0,10))+(f.state==="todo"?" · <em>working on it</em>":"")+'</p><p class="lc197-t">'+E(f.text)+"</p>"+(f.can_tell?'<textarea rows="3" hidden>You told me: “'+E(String(f.text).split("\n")[0].slice(0,120))+'”. That is done now. Thank you for telling me, it makes the app better for everyone.</textarea>':"")+'<div class="btn-row">'+(f.state==="todo"?"":'<button type="button" class="btn btn-quiet btn-sm" data-lc197="todo">Working on it</button>')+'<button type="button" class="btn btn-ghost btn-sm" data-lc197="'+(f.can_tell?"fixed":"seen")+'">'+(f.can_tell?"Fixed, tell them":"Fixed")+'</button><button type="button" class="btn btn-quiet btn-sm" data-lc197="seen">No change needed</button></div></li>').join("");
    const mb=o.db&&o.db.mb||0;
    return'<header class="page-head"><h1>Overview</h1></header><section class="lc197-top"><p class="lc197-n">'+now.three+"</p><p><b>"+(now.three===1?"person":"people")+" trained three times this week</b><small>"+(pr.three===now.three?"The same as last week":"Last week "+pr.three)+". "+now.trained+(now.trained===1?" person":" people")+" trained at least once.</small></p>"+weeks(w)+'<p class="small muted">Today '+(n.today||0)+" people in the app, this week "+(n.week||0)+", in 30 days "+(n.month||0)+". New this week: "+(n["new"]||0)+".</p></section>"
      +row("nudge","Who needs a nudge",(o.nudge||[]).length?(o.nudge||[]).length+" people were away for five days or more":"Nobody today",nudge?'<ul class="lc197-l">'+nudge+"</ul>":'<p class="muted">Everybody who has an account was here in the last five days, or just heard from you.</p>')
      +row("map","Where they are",ctry.length?ctry.slice(0,3).map(x=>nm(x.c)).join(", "):"The map fills up as people open the app",mapSVG(WORLD,ctry)+(ctry.length?'<ol class="lc197-c">'+ctry.slice(0,10).map(x=>"<li>"+E(nm(x.c))+" <b>"+x.n+"</b>"+(x.a?"<small>"+x.a+" this week</small>":"")+"</li>").join("")+"</ol>":'<p class="muted small">Counted since '+E(o.pages&&o.pages.since||t)+".</p>"))
      +row("groups","Per week they arrived","Who comes back after a day, a week, a month",g?'<div class="lc197-x"><table><thead><tr><th>Week of</th><th>New</th><th>Next day</th><th>After a week</th><th>After a month</th><th>Trained 3×</th></tr></thead><tbody>'+g+"</tbody></table></div>":'<p class="muted">No arrivals yet.</p>')
      +row("works","Does training work?",few?"Too few people to say":"The change in rating",'<div class="lc197-2"><p><b>'+(y.gain==null?"–":(y.gain>0?"+":"")+y.gain)+"</b><small>Elo, "+y.n+(y.n===1?" person":" people")+" who trained six days or more</small></p><p><b>"+(z.gain==null?"–":(z.gain>0?"+":"")+z.gain)+"</b><small>Elo, "+z.n+(z.n===1?" person":" people")+" who did not</small></p></div>"+(few?'<p class="small muted">From ten people on each side these numbers start to mean something. Do not use them in a video yet.</p>':'<p class="small muted">Who trains more is often more motivated too, so this is a sign, not a proof.</p>'))
      +row("sales","Every sale, and what came before it",(o.sales||[]).length?(o.sales||[]).length+" in four months":"None yet",sales?'<ul class="lc197-l">'+sales+"</ul>":'<p class="muted">Your first sale shows up here with the reel or link it came from and the last message before it.</p>')
      +row("asked","What people asked for",(o.asked||[]).length?(o.asked||[]).length+" remarks open":"Nothing open",asked?'<ul class="lc197-l">'+asked+"</ul>":'<p class="muted">Every remark has an answer.</p>')
      +row("pages","What nobody opens",P.ready?P.list.length+" pages under 3 in 100 people":"Counting since "+(P.since?P.since+(P.since===1?" day":" days"):"today")+", fair after 60",(P.ready?(P.list.length?'<p>Rework these or take them out of the menu:</p><ul class="lc197-p">'+P.list.map(x=>"<li>"+E(pageName(x.p))+" <b>"+x.n+"</b></li>").join("")+"</ul>":"<p>Every page is used.</p>"):'<p class="muted">After 60 days and 30 people this list says which pages may go.</p>')+(P.top&&P.top.length&&P.top[0].n?'<p>Most used now:</p><ul class="lc197-p">'+P.top.filter(x=>x.n).map(x=>"<li>"+E(pageName(x.p))+" <b>"+x.n+"</b></li>").join("")+"</ul>":""))
      +row("month","The month",'Income, costs and what is left. By mail on the 1st','<div data-lc197-month><p class="muted">Loading…</p></div>')
      +row("db","The database",mb+" of 500 MB"+(mb>=350?", time to clean up":""),'<div class="lc197-db"><i style="width:'+Math.min(100,mb/5)+'%"'+(mb>=350?' class="is-w"':"")+'></i><u></u></div><p class="small muted">Free up to 500 MB. From 350 MB you get a mail.</p><ul class="lc197-p">'+(o.db&&o.db.big||[]).map(x=>"<li>"+E(x.t)+" <b>"+x.mb+" MB</b></li>").join("")+"</ul>");
  }
  function monthHTML(m,costs){
    const x=m.month,b=m.before,L=[];const mm=x.month.split("-"),prev=b.month;
    return'<div class="btn-row"><button type="button" class="btn btn-quiet btn-sm" data-lc197="mon" data-m="'+prev+'">'+ic("arrow-left")+" "+prev+'</button><b class="lc197-m">'+x.month+'</b></div><div class="lc197-2"><p><b>'+eur(x.income)+"</b><small>earned</small></p><p><b>"+eur(x.costs)+"</b><small>costs</small></p><p><b>"+eur(x["left"])+"</b><small>left</small></p></div>"
      +'<p class="lc197-t">'+E(m.text)+'</p><h3>Your fixed costs</h3><ul class="lc197-p">'+(costs||[]).map(c=>"<li>"+E(c.name)+" <b>"+eur(c.cents)+" "+(c.every==="once"?"once":"a "+c.every)+'</b><button type="button" class="lc197-del" data-lc197="cstop" data-id="'+c.id+'" aria-label="'+E(c.name)+' stops">'+ic("xmark")+"</button></li>").join("")+'</ul><form data-lc197-cost class="lc197-f"><input name="name" maxlength="60" placeholder="What" aria-label="What"><input name="euro" inputmode="decimal" placeholder="€" aria-label="Euro"><select name="every" aria-label="How often"><option value="month">a month</option><option value="year">a year</option><option value="once">once</option></select><button class="btn btn-ghost btn-sm">Add</button></form>';
  }
  async function loadMonth(m){if(!Q("[data-lc197-month]"))return;const r=await rpc("lc197_month",{p_month:m||""}),h=Q("[data-lc197-month]");if(r&&r.ok)MONTH=r;if(!h)return;if(!r||!r.ok){h.innerHTML='<p class="muted">Could not load the month.</p>';return}h.innerHTML=monthHTML(r,O&&O.costs)}
  let OP=[];
  function draw(v){v.innerHTML='<div class="lc197">'+bodyHTML(O)+"</div>";const h=Q("[data-lc197-month]",v);if(h&&MONTH)h.innerHTML=monthHTML(MONTH,O.costs);OP.forEach(k=>{const d=Q('[data-lc197-r="'+k+'"]',v);if(d)d.open=true})}
  async function load(){
    const v=Q("#view");if(!v||route()!==R)return;if(!owner()){v.innerHTML='<div class="empty">This page is for Kyenzo.</div>';return}
    /* the page can be drawn again while the numbers come in: then the last ones stand there at once, with the same rows open */
    if(O){if(!Q(".lc197-top",v))draw(v)}else v.innerHTML='<div class="lc197"><header class="page-head"><h1>Overview</h1></header><p class="muted">Loading…</p></div>';
    const a=await Promise.all([rpc("lc197_overview"),WORLD||fetch("data/world.json?v=1").then(r=>r.ok?r.json():null).catch(()=>null)]);WORLD=a[1]||WORLD;if(route()!==R)return;
    if(!a[0]||!a[0].ok){v.innerHTML='<div class="lc197"><header class="page-head"><h1>Overview</h1></header><p class="muted">The numbers could not be loaded. Sign in as the owner and try again.</p></div>';return}
    O=a[0];draw(v);
  }
  async function click(e){
    const b=e.target&&e.target.closest&&e.target.closest("[data-lc197]");if(!b)return;const a=b.getAttribute("data-lc197");e.preventDefault();
    if(a==="send"){const x=(O&&O.nudge||[])[+b.getAttribute("data-i")],li=b.closest("li"),t=String(Q("textarea",li).value||"").trim();if(!x||!t)return;b.disabled=true;const r=await rpc("lc72_owner_send",{p_uid:x.uid,p_body:t,p_cta:{label:"Start my training",href:"#community"}});if(r&&r.ok!==false){li.innerHTML="<p>"+ic("check")+" Sent to "+E(x.name||"this member")+".</p>"}else{b.disabled=false;say("Could not send.","bad")}return}
    if(a==="todo"||a==="fixed"||a==="seen"){
      const li=b.closest("li"),id=+li.getAttribute("data-f"),t=Q("textarea",li);if(a==="fixed"&&t&&t.hidden){t.hidden=false;b.textContent="Send it";try{t.focus()}catch(x){}return}
      b.disabled=true;const r=await rpc("lc197_fix",{p_id:id,p_state:a,p_body:a==="fixed"&&t?t.value:""});if(!r||!r.ok){b.disabled=false;return say("Could not save.","bad")}
      if(a==="todo")load();else li.innerHTML="<p>"+ic("check")+(r.told?" Done, and they know.":" Done.")+"</p>";return}
    if(a==="mon")return loadMonth(b.getAttribute("data-m"));
    if(a==="cstop"){await rpc("lc197_cost_save",{p:{id:+b.getAttribute("data-id"),stop:true}});O=null;await load();return}
    if(a==="mate"){b.disabled=true;const r=await rpc("lc149_friend_request",{p_to:b.getAttribute("data-uid"),p_via:"week"});if(r&&r.ok){b.textContent=r.state==="friends"?"Friends":"Request sent"}else{b.disabled=false;say(r&&r.error==="rate_limited"?"That is enough requests for today.":"Could not send the request.","bad")}}
  }
  async function submit(e){const f=e.target;if(!f||!f.matches||!f.matches("[data-lc197-cost]"))return;e.preventDefault();const r=await rpc("lc197_cost_save",{p:{name:f.elements.name.value,euro:String(f.elements.euro.value||"").replace(",","."),every:f.elements.every.value}});if(!r||!r.ok)return say("Fill in a name and an amount.","bad");O=null;await load();const d=Q('[data-lc197-r="month"]');if(d){d.open=true}}

  /* ================= 3. who started in the same week ================= */
  let MT=null;
  const mateHTML=L=>'<section class="lc197-ma" data-lc197-mates><h2>You started in the same week</h2><p class="small muted">Training is easier with somebody who is on the same road.</p><ul>'+L.map(x=>"<li><span><b>"+E(x.name)+"</b><small>"+(x.rating?x.rating+" Elo":"No rating yet")+'</small></span><button type="button" class="btn btn-ghost btn-sm" data-lc197="mate" data-uid="'+E(x.uid)+'"'+(x.friend==="sent"?" disabled>Request sent":">Add friend")+"</button></li>").join("")+"</ul></section>";
  async function mates(){
    const r=route();if(r!=="friends"&&r!=="community")return;try{if(!LC26.sync.auth())return}catch(e){return}
    const host=r==="friends"?Q("#view [data-lc149-friends]"):Q("#view .lc153-pq");if(!host||Q("[data-lc197-mates]"))return;
    if(!MT)MT=rpc("lc197_mates");const a=await MT;if(!a||!a.ok){MT=null;return}if(!(a.mates||[]).length||Q("[data-lc197-mates]")||!host.isConnected)return;const d=D.createElement("div");d.innerHTML=mateHTML(a.mates);host.parentNode.insertBefore(d.firstChild,r==="friends"?host.nextSibling:host);
  }

  const CSS=".lc197{max-width:860px;margin:0 auto}.lc197-top{padding:4px 0 18px}.lc197-n{font-size:64px;line-height:1;font-weight:700;margin:0;color:#7dd3fc}.lc197-top b{display:block;font-size:19px}.lc197-top small{display:block;color:#94a3b8;font-size:14px;margin-top:2px}.lc197-w{display:flex;align-items:flex-end;gap:8px;height:92px;margin:18px 0 8px}.lc197-w span{flex:1;max-width:46px;text-align:center}.lc197-w i{display:flex;align-items:flex-end;background:rgba(125,211,252,.22);border-radius:6px 6px 0 0;min-height:2px}.lc197-w u{display:block;width:100%;background:#38bdf8;border-radius:6px 6px 0 0}.lc197-w small{display:block;margin-top:4px;font-size:11px;color:#94a3b8}"
    +".lc197-l{list-style:none;margin:0;padding:0}.lc197-l li{padding:14px 0;border-top:1px solid rgba(148,163,184,.16)}.lc197-l li:first-child{border-top:0}.lc197-l p{margin:0 0 6px}.lc197-l em{font-style:normal;color:#7dd3fc;font-weight:600}.lc197 textarea{width:100%;box-sizing:border-box;font:inherit;font-size:16px;padding:10px 12px;border-radius:12px;border:1px solid rgba(148,163,184,.28);background:rgba(15,23,42,.5);color:inherit}.lc197-t{white-space:pre-line}.lc197 .btn-row{margin-top:8px;display:flex;flex-wrap:wrap;gap:8px;align-items:center}"
    +".lc197-map{display:block;width:100%;height:auto;margin:4px 0 12px}.lc197-map .l{stroke:rgba(148,163,184,.42);stroke-width:.56;stroke-linecap:round;fill:none}.lc197-map .p{fill:rgba(56,189,248,.62);stroke:#e0f2fe;stroke-width:.18}.lc197-c{margin:0;padding:0;list-style:none;columns:2;column-gap:28px}.lc197-c li{display:flex;gap:8px;align-items:baseline;padding:5px 0;break-inside:avoid}.lc197-c b{margin-left:auto}.lc197-c small{color:#94a3b8;font-size:12px}"
    +".lc197-x{overflow-x:auto}.lc197 table{width:100%;border-collapse:collapse;font-size:14.5px}.lc197 th,.lc197 td{padding:9px 8px;text-align:right;border-top:1px solid rgba(148,163,184,.14);white-space:nowrap}.lc197 thead th{border-top:0;color:#94a3b8;font-weight:500;font-size:13px}.lc197 th:first-child{text-align:left}.lc197-2{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:14px;margin:6px 0 12px}.lc197-2 p{margin:0}.lc197-2 b{display:block;font-size:26px}.lc197-2 small{color:#94a3b8;font-size:13.5px}"
    +".lc197-p{list-style:none;margin:0 0 12px;padding:0}.lc197-p li{display:flex;align-items:center;gap:10px;padding:7px 0;border-top:1px solid rgba(148,163,184,.12)}.lc197-p li:first-child{border-top:0}.lc197-p b{margin-left:auto;font-weight:600}.lc197-del{width:44px;height:36px;border:0;background:none;color:#94a3b8;cursor:pointer}.lc197-f{display:flex;flex-wrap:wrap;gap:8px}.lc197-f input,.lc197-f select{font:inherit;font-size:16px;min-height:44px;padding:0 12px;border-radius:12px;border:1px solid rgba(148,163,184,.28);background:rgba(15,23,42,.5);color:inherit;min-width:0}.lc197-f input[name=name]{flex:1 1 150px}.lc197-f input[name=euro]{width:84px}"
    +".lc197-db{position:relative;height:12px;border-radius:99px;background:rgba(148,163,184,.18);margin:8px 0}.lc197-db i{display:block;height:100%;border-radius:99px;background:#38bdf8}.lc197-db i.is-w{background:#f59e0b}.lc197-db u{position:absolute;left:70%;top:-4px;bottom:-4px;border-left:2px solid #f59e0b}"
    +".lc197-ma{margin:22px 0}.lc197-ma h2{margin:0 0 2px;font-size:18px}.lc197-ma ul{list-style:none;margin:8px 0 0;padding:0}.lc197-ma li{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 0;border-top:1px solid rgba(148,163,184,.16)}.lc197-ma small{display:block;color:#94a3b8;font-size:13.5px}@media(max-width:560px){.lc197-c{columns:1}}";
  let wired=false;
  function init(){
    if(wired||!D)return;wired=true;try{MOUNT[R]=v=>{if(v){v.innerHTML="";}load();return()=>{}}}catch(e){}const s=D.createElement("style");s.id="lc197-css";s.textContent=CSS;D.head.appendChild(s);D.addEventListener("click",click);D.addEventListener("submit",submit);D.addEventListener("click",e=>{if(e.target&&e.target.closest&&e.target.closest(".lc153-tabs"))setTimeout(()=>{mates().catch(()=>{})},350)});
    D.addEventListener("toggle",e=>{const d=e.target,k=d&&d.getAttribute&&d.getAttribute("data-lc197-r");if(!k||!d.isConnected)return;OP=OP.filter(x=>x!==k);if(d.open)OP.push(k);if(d.open&&k==="month"&&!MONTH)loadMonth("")},true);
    try{const o=LC26.levels.minLevel;if(o&&!o.__lc197){LC26.levels.minLevel=function(r){return r===R?1:o.apply(this,arguments)};Object.keys(o).forEach(k=>{LC26.levels.minLevel[k]=o[k]});LC26.levels.minLevel.__lc197=1}}catch(e){}
  }
  function afterRender(r){r=String(r||"").split("?")[0]||route();seen(route()||r);if(r==="friends"||r==="community")[900,3000].forEach(ms=>setTimeout(()=>{mates().catch(()=>{})},ms))}
  return{init:init,afterRender:afterRender,version:VERSION,_t:{nudgeText:nudgeText,rare:rare,mapSVG:mapSVG,bodyHTML:bodyHTML,mateHTML:mateHTML,pct:pct,daysAgo:daysAgo,eur:eur,load:load,seen:seen,quiet:quietPlace,PAGES:PAGES,set:(o,w)=>{O=o;WORLD=w||WORLD}}};
})();
/*@@end lc197*/
