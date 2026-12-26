/*@@module lc148*/ const LC148=(()=>{
  "use strict";
  /* LC148 (build 9.113.0, asked by Kyenzo on 17 Dec 2026): value, results and daily use.
     1. No account: "No Chess.com or Lichess account?" in the DM -> a rating guess -> one of Kyenzo's own LOST games from when he was
        rated about the same (lc148_demo_game), reviewed by the same first review (LC42 with the site "kyenzo").
     2. The training-day reminder: the #schedule plan (LC126) goes to the server (lc148_sched_set); on every chosen day Kyenzo's
        message comes in the DM / coach chat (lc148_sched_tick). A switch on #schedule.
     3. Before / after: every 10 newly analysed games (from 20) the first 10 against the newest 10, only true improvements.
     4. A Working Point is "fixed" when its letter did not come back in the last 12 games played after it was made: a pop-up, XP.
     5. Home: today's puzzle from their OWN mistakes with a streak (one missed day a week is forgiven), and their latest game's
        turning point, both one tap.
     6. MSPC Graduate: the book's 30 days done (20+ full days) = a badge, XP, a proof candidate.
     7. Feedback per feature: after a few minutes on a feature, ONE question when they leave it (once per feature, once a day).
     8. Why not Pro (offer): four chips at the "another offer" choice (LC139 reasons).
     9. Proof: measured results with the person's permission wait in #proof-inbox; Kyenzo approves -> the landing's Proof Queue.
     10. Student review (Creator Studio): the next student game by priority on the board, recording starts, then the video goes to
        the student and into the "Student reviews" course (lc148_review_send).
     11. A short system note after a game (the app is open in the background and notes are allowed). */
  const VERSION="9.114.0",W=window,D=document;
  const Q=(s,r)=>(r||D).querySelector(s),QA=(s,r)=>Array.from((r||D).querySelectorAll(s));
  const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const ic=n=>'<i class="fa-solid fa-'+n+'" aria-hidden="true"></i>';
  const ls={get(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
  const K="lc148",st=()=>ls.get(K,{})||{},put=o=>{const s=Object.assign(st(),o);ls.set(K,s);return s};
  const route=()=>String(location.hash||"").replace(/^#/,"").split("?")[0].toLowerCase()||"home";
  /* 9.119.0: the daily cards also show in the "Today" block on top of the community (LC153), the page the app opens on */
  const dailyHost=()=>{const r=route();if(r==="home")return Q("#view");if(r==="community"){try{return window.__lcDailyHost?window.__lcDailyHost():null}catch(e){return null}}return null};
  const DAY=864e5,ymd=t=>{const d=new Date(t||Date.now());return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};
  const dev=()=>{try{return deviceId()}catch(e){return""}};
  const inv=()=>{const v=ls.get("lc126-inv",null);return v&&v.t&&/^[A-Za-z0-9_-]{8,24}$/.test(v.t)?v.t:""};
  const owner=()=>{try{return !!((typeof LC49!=="undefined"&&LC49.owner())||Admin.active)}catch(e){return false}};
  const toast2=(t,k)=>{try{toast(t,k||"good")}catch(e){}};
  const LET={M:"Move",S:"Specifics",P:"Priorities",C:"Calculation",T:"the clock"};
  function endpoint(){let u="",k="";try{const c=CONFIG.features.supabase;u=c.url;k=c.anonKey}catch(e){}return/^https:\/\//.test(u||"")&&k?{u:String(u).replace(/\/+$/,""),k:k}:null}
  async function anon(fn,args){const ep=endpoint();if(!ep)return null;
    try{const r=await fetch(ep.u+"/rest/v1/rpc/"+fn,{method:"POST",credentials:"omit",headers:{"Content-Type":"application/json",apikey:ep.k,Authorization:"Bearer "+ep.k},body:JSON.stringify(args||{})});return r.ok?await r.json():null}catch(e){return null}}
  async function rpc(fn,args){try{const t=await LC26.sync.token();if(!t)return null;const r=await LC26.sync.http("/rest/v1/rpc/"+fn,{method:"POST",headers:{Authorization:"Bearer "+t},body:JSON.stringify(args||{})});return r&&r.data}catch(e){return null}}
  const xp=(n,why)=>{try{if(typeof V6!=="undefined"&&V6.addXp)V6.addXp("think",n,{noBench:true,noFw:true})}catch(e){}};
  const games=async()=>{try{return(await LC119._t.all()).filter(x=>x&&x.ana&&x.ana.v)}catch(e){return[]}};
  const byTime=a=>a.slice().sort((x,y)=>(+x.t||0)-(+y.t||0));

  /* ---------------- 1. no account: one of Kyenzo's own games ---------------- */
  const RATES=[400,700,1000,1300,1600,1900];
  function demoLink(){return'<div class="lc148-noacc" data-lc148-noacc><button type="button" class="lc148-link" data-lc148-noacc-open>No Chess.com or Lichess account?</button></div>'}
  function demoPick(){return'<div class="lc148-noacc is-open" data-lc148-noacc><p><b>No problem.</b> About what rating do you play at? A guess is fine. I show you one of my own games from when I was that rating, and we review it together.</p>'
    +'<div class="lc148-rates">'+RATES.map(r=>'<button type="button" class="btn btn-ghost btn-sm" data-lc148-rate="'+r+'">'+(r===400?"Under 500":r===1900?"1800+":"About "+r)+"</button>").join("")+"</div></div>"}
  let DEMO=null;
  async function demoStart(rate){
    const r=await anon("lc148_demo_game",{p_rating:+rate||1000});
    if(!r||!r.ok||!r.pgn){toast2("I could not load one of my games right now. Try again in a moment.","bad");return false}
    DEMO={id:String(r.id),pgn:String(r.pgn),color:r.color==="b"?"b":"w",rating:+r.rating||+rate,opening:r.opening||"",date:r.date||"",at:Date.now()};
    put({demo:DEMO});
    try{LC140._t.put({claim:{u:"Kyenzo",site:"kyenzo",demo:+rate,at:Date.now()},err:""})}catch(e){}
    try{if(typeof LC140!=="undefined"&&LC140.funnel)LC140.funnel("dm_demo")}catch(e){}
    try{const sh=Q(".lc129-sheet");if(sh&&!sh.classList.contains("lc129-page"))sh.remove()}catch(e){}
    try{const now=Date.now();LC42._t.put({step:"tease",site:"kyenzo",user:"Kyenzo",at:now,since:now});setTimeout(()=>{try{LC42._t.teaser()}catch(e){}},350)}catch(e){return false}
    demoNote();
    return true;
  }
  /* the review says "you" (it is the same first review): one line on top says whose game it is, kept while the review redraws */
  function demoNote(){
    let n=0;const d=DEMO||st().demo;if(!d)return;
    const txt='<p class="lc148-demo-note" data-lc148-demo-note>'+ic("chess-king")+" <b>This is one of my own games</b>, from when I was rated about "+(+d.rating||"")+". Play it as if you were me: \"you\" is me here. Once you have a Chess.com or Lichess account, I review your own games the same way.</p>";
    const tick=()=>{n++;const sh=Q(".lc42-tease");if(sh){const b=Q(".sheet-body",sh)||sh.querySelector("[class*=body]")||sh.lastElementChild||sh;if(b&&!Q("[data-lc148-demo-note]",sh))b.insertAdjacentHTML("afterbegin",txt)}if(n<120)setTimeout(tick,1000)};
    setTimeout(tick,600);
  }
  function demoGames(){const d=DEMO||st().demo;if(!d||!d.pgn)return[];
    return[{id:"kg:"+d.id,pgn:d.pgn,color:d.color,res:"",opp:"my opponent (I was "+d.rating+")",t:Date.parse(d.date)||Date.now()}]}
  function wrapGames(){
    try{if(typeof LC39==="undefined"||!LC39._t||!LC39._t.games||LC39._t.games.__lc148)return;
      const o=LC39._t.games;const f=function(site,user,n){if(site==="kyenzo")return Promise.resolve(demoGames());return o.apply(this,arguments)};f.__lc148=1;LC39._t.games=f}catch(e){}
    try{if(typeof LC140!=="undefined"&&LC140.framework&&!LC140.framework.__lc148){const o=LC140.framework;const f=function(u,site){if(site==="kyenzo")return Promise.resolve(null);return o.apply(this,arguments)};f.__lc148=1;LC140.framework=f}}catch(e){}
  }

  /* ---------------- 2. the training-day reminder ---------------- */
  async function schedSync(force){
    if(owner()||W.__lcSim)return;const p=ls.get("lc126-plan",null);const on=st().remind!==false;
    if(!p||!Array.isArray(p.days))return;
    const sig=JSON.stringify([p.days,p.wp,on,(p.s||[]).map(x=>x.title)]);if(!force&&st().schedSig===sig)return;
    const r=await anon("lc148_sched_set",{p_device:dev(),p_token:inv()||null,p_days:p.days,p_tz:-new Date().getTimezoneOffset(),p_wp:String(p.wp||"").slice(0,120),
      p_sessions:(p.s||[]).slice(0,3).map(x=>({title:String(x.title||"").slice(0,60),min:+x.min||20})),p_on:on});
    if(r&&r.ok)put({schedSig:sig});
  }
  /* 9.129.0: the training days in their own calendar. Pure: the first coming day at 19:00, every week, twelve weeks long. A Google Calendar link works on every phone; the file is for
     Outlook and Apple on a computer (inside an installed app on an iPhone a file download does nothing, so it is not shown there) */
  const BYD=["SU","MO","TU","WE","TH","FR","SA"];
  function calendar(p,now){
    const days=(p&&Array.isArray(p.days)?p.days:[]).map(Number).filter(d=>d>=0&&d<7);if(!days.length)return null;
    const n=now?new Date(now):new Date(),d=new Date(n);d.setHours(19,0,0,0);for(let i=0;i<8&&(days.indexOf(d.getDay())<0||d<=n);i++)d.setDate(d.getDate()+1);
    const z=x=>String(x).padStart(2,"0"),f=x=>x.getFullYear()+z(x.getMonth()+1)+z(x.getDate())+"T"+z(x.getHours())+z(x.getMinutes())+"00",min=Math.max(15,Math.min(60,Math.max.apply(null,(p.s||[]).map(x=>+x.min||20).concat([20]))));
    const rule="FREQ=WEEKLY;BYDAY="+days.slice().sort((a,b)=>(a||7)-(b||7)).map(x=>BYD[x]).join(",")+";COUNT="+days.length*12,span=f(d)+"/"+f(new Date(+d+min*6e4)),to=(W.__lcSite||"https://lanckrietchesstrainerhub.vercel.app")+"/app.html#schedule",text="Chess training ("+min+" min)";
    return{google:"https://calendar.google.com/calendar/render?action=TEMPLATE&text="+encodeURIComponent(text)+"&dates="+span+"&recur="+encodeURIComponent("RRULE:"+rule)+"&details="+encodeURIComponent("Open today's session: "+to),
      ics:["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Lanckriet Chess//Training//EN","BEGIN:VEVENT","UID:lc-training-"+f(d)+"@lanckrietchess","DTSTAMP:"+f(n),"DTSTART:"+span.split("/")[0],"DTEND:"+span.split("/")[1],"RRULE:"+rule,"SUMMARY:"+text,"DESCRIPTION:Open today's session: "+to,"URL:"+to,"BEGIN:VALARM","ACTION:DISPLAY","DESCRIPTION:Chess training","TRIGGER:-PT10M","END:VALARM","END:VEVENT","END:VCALENDAR"].join("\r\n")};
  }
  const iosApp=()=>{try{return/iPhone|iPad|iPod/i.test(navigator.userAgent)&&(navigator.standalone===true||matchMedia("(display-mode: standalone)").matches)}catch(e){return false}};
  function schedSwitch(){
    const host=Q("[data-lc126-plan]");if(!host||Q("[data-lc148-remind]",host))return;const on=st().remind!==false;
    host.insertAdjacentHTML("beforeend",'<label class="lc148-remind" data-lc148-remind><input type="checkbox" data-lc148-remind-on'+(on?" checked":"")+'> <span>'+ic("bell")+" Remind me in my messages on my training days</span></label>");
    const c=calendar(ls.get("lc126-plan",null));
    if(c)host.insertAdjacentHTML("beforeend",'<p class="lc148-cal" data-lc148-cal><span>Put my training days in my calendar:</span> <a class="btn btn-ghost btn-sm" href="'+E(c.google)+'" target="_blank" rel="noopener">Google Calendar</a>'+(iosApp()?"":' <button type="button" class="btn btn-ghost btn-sm" data-lc148-ics>Outlook or Apple</button>')+"</p>");
  }

  /* ---------------- 3 + 4. before / after, and a Working Point fixed ---------------- */
  const errs=g=>(+g.ana.bl||0)+(+g.ana.mi||0);
  const avg=(a,f)=>a.length?a.reduce((s,x)=>s+f(x),0)/a.length:0;
  function beforeAfter(list){
    const a=byTime(list);if(a.length<20)return null;
    const f=a.slice(0,10),l=a.slice(-10),out=[];
    const e1=avg(f,errs),e2=avg(l,errs);if(e2<e1-.05)out.push("Mistakes and blunders per game: "+e1.toFixed(1)+" → "+e2.toFixed(1));
    const ac=x=>x.filter(g=>g.ana.acc!=null),a1=avg(ac(f),g=>+g.ana.acc),a2=avg(ac(l),g=>+g.ana.acc);
    if(ac(f).length>=5&&ac(l).length>=5&&a2>a1+.5)out.push("Accuracy: "+Math.round(a1)+"% → "+Math.round(a2)+"%");
    return{n:a.length,lines:out,better:out.length>0,drop:e1>0?Math.round((1-e2/e1)*100):0};
  }
  function fixedPoints(list){
    let pts=[];try{pts=Framework.ranked()||[]}catch(e){pts=[]}
    const a=byTime(list),done=st().fixed||{},out=[];
    pts.forEach(p=>{if(!p||!p.id||done[p.id]||!LET[p.cat])return;const t0=Date.parse(p.created)||+p.created||0;if(!t0)return;
      const after=a.filter(g=>(+g.t||0)>t0);if(after.length<12)return;
      const last=after.slice(-12);if(last.every(g=>!(+((g.ana.lk||{})[p.cat])||0)))out.push(p)});
    return out;
  }
  async function onGames(){
    const list=await games();if(!list.length)return;
    /* before / after, every 10 games from 20 */
    const n=list.length,m=Math.floor(n/10)*10,s=st();
    if(m>=20&&m>(+s.baM||0)){const r=beforeAfter(list);put({baM:m,ba:r?{m:m,lines:r.lines,at:Date.now()}:null});
      if(r&&r.better){try{Quiet.push("rank","Your last "+m+" games, before and after",r.lines.join(" · "))}catch(e){}
        if(r.drop>=20)proof("progress",{body:"Over "+m+" analysed games: "+r.lines.join(", ")+"."})}}
    /* a Working Point fixed */
    const fx=fixedPoints(list);if(fx.length){const p=fx[0],f=Object.assign({},st().fixed||{});f[p.id]=Date.now();put({fixed:f});fixedPopup(p)}
    gradCheck();
  }
  function fixedPopup(p){
    xp(150);try{Quiet.push("rank","Working Point fixed","“"+String(p.text||LET[p.cat])+"” did not come back in your last 12 games. +150 XP")}catch(e){}
    proof("fixed",{body:"Fixed a Working Point ("+LET[p.cat]+"): it did not come back in 12 games in a row."});
    if(typeof openSheet!=="function"||Q(".sheet-wrap")||Q("#lc132-lock"))return;
    openSheet({title:"Working Point fixed",cls:"lc148-sheet",noFocus:true,html:'<div class="lc148-win"><p class="lc148-big">'+ic("trophy")+"</p><p><b>"+E(p.text||LET[p.cat])+"</b></p><p>This leak did not come back in your last <b>12 games</b>. That is what training does. <b>+150 XP</b>.</p>"
      +'<p class="small muted">It stays in your MSPC System, so you keep an eye on it. Your schedule moves on to the next leak.</p><div class="btn-row"><a class="btn btn-primary" href="#system" data-close>See my next Working Point</a></div></div>'});
  }

  /* ---------------- 5. today's puzzle from your own mistakes + your latest game ---------------- */
  function pool(list){
    const out=[];byTime(list).forEach(g=>(g.ana.worst||[]).forEach(w=>{if(!w||!w.fen||!w.best)return;
      try{const c=new Chess();if(!c.load(w.fen))return;const m=c.move(w.best,{sloppy:true});if(!m)return;out.push({id:g.id+":"+w.i,fen:w.fen,best:m.san,uci:m.from+m.to+(m.promotion||""),san:w.san,k:w.k,vs:g.opp||"",res:g.res||"",i:+w.i||0,t:+g.t||0})}catch(e){}}));
    return out;
  }
  const hash=s=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0};
  function today(P){if(!P.length)return null;const t=ymd(),s=st();const fresh=P.filter(p=>!(s.solved||{})[p.id]);const L=fresh.length?fresh:P;return L[hash(t+dev())%L.length]}
  function streak(){const s=st().streak||{n:0,last:"",best:0,fw:""};return s}
  function isoWeek(t){const d=new Date(t);d.setHours(0,0,0,0);d.setDate(d.getDate()+3-(d.getDay()+6)%7);const w1=new Date(d.getFullYear(),0,4);return d.getFullYear()+"-"+(1+Math.round(((d-w1)/DAY-3+(w1.getDay()+6)%7)/7))}
  function solvedToday(id){
    const s=streak(),t=ymd(),y=ymd(Date.now()-DAY),y2=ymd(Date.now()-2*DAY);if(s.last===t)return s;
    let n=1,fw=s.fw||"";if(s.last===y)n=(+s.n||0)+1;else if(s.last===y2&&fw!==isoWeek(Date.now())){n=(+s.n||0)+1;fw=isoWeek(Date.now())}
    const o={n:n,last:t,best:Math.max(+s.best||0,n),fw:fw};const sol=Object.assign({},st().solved||{});sol[id]=t;put({streak:o,solved:sol});xp(15);return o;
  }
  const liveStreak=()=>{const s=streak();return s.last===ymd()||s.last===ymd(Date.now()-DAY)||(s.last===ymd(Date.now()-2*DAY)&&s.fw!==isoWeek(Date.now()))?+s.n||0:0};
  function thumb(fen,flip){try{return LC126._t.boardSvg({fen:fen,flip:!!flip,size:120})}catch(e){return""}}
  function solve(p,title){
    if(typeof openSheet!=="function"||typeof LC126==="undefined"||!LC126.board)return;
    const side=String(p.fen).split(" ")[1]==="b"?"b":"w";let tries=0;
    const sh=openSheet({title:title||"Today's puzzle",cls:"lc148-sheet lc148-pz",noFocus:true,html:'<p class="small">'+(p.vs?"From your game vs "+E(p.vs)+". ":"From one of your games. ")+"You played <b>"+E(p.san)+"</b> here. Find the better move: "+(side==="w"?"White":"Black")+' to play.</p><div data-lc148-board class="lc148-board"></div><p class="lc148-msg" data-lc148-msg aria-live="polite"></p>'});
    const el=sh&&sh.el;if(!el)return;const host=Q("[data-lc148-board]",el),msg=Q("[data-lc148-msg]",el);
    LC126.board(host,p.fen,{side:side,flip:side==="b",onMove(m){
      const u=m.from+m.to+(m.promotion||"");
      if(u===p.uci||m.san===p.best){const s=solvedToday(p.id);msg.innerHTML="<b>"+ic("check")+" Yes: "+E(p.best)+".</b> "+(s.n>1?"🔥 "+s.n+" days in a row. ":"")+"+15 XP. Same mistake next game? You will see it now.";
        try{askLater("daily")}catch(e){}paintHome();return true}
      tries++;msg.innerHTML=tries>=3?"The better move was <b>"+E(p.best)+"</b>. Try it on the board, then you have it.":"Not this one. "+(3-tries)+" more tries.";return false}});
  }
  async function paintHome(){
    const v=dailyHost();if(!v)return;
    const list=await games();let box=Q("[data-lc148-home]",v);
    const P=pool(list);if(!P.length&&!st().grad){if(box)box.remove();return}
    const p=today(P),n=liveStreak(),done=p&&(st().solved||{})[p.id]===ymd();
    const last=byTime(list).reverse().find(g=>Date.now()-(+g.t||0)<3*DAY&&(g.ana.worst||[]).length);
    const lp=last?P.filter(x=>x.id.indexOf(last.id+":")===0)[0]:null;
    let h=(st().grad?'<p class="lc148-grad">'+ic("graduation-cap")+" MSPC Graduate</p>":"");
    if(p)h+='<div class="lc148-card"><span class="lc148-th">'+thumb(p.fen,String(p.fen).split(" ")[1]==="b")+'</span><span><b>'+(done?"Today's puzzle: solved ✓":"Today's puzzle: one of your own mistakes")+'</b><small>'+(n?"🔥 "+n+(n===1?" day":" days")+" in a row":"Start a streak today")+' · one missed day a week is forgiven</small>'
      +(done?"":'<button type="button" class="btn btn-primary btn-sm" data-lc148-daily>'+ic("puzzle-piece")+" Solve it</button>")+"</span></div>";
    if(lp)h+='<div class="lc148-card"><span class="lc148-th">'+thumb(lp.fen,last.color==="b")+'</span><span><b>Your latest game'+(last.opp?" vs "+E(last.opp):"")+(last.res==="loss"?" (lost)":last.res==="win"?" (won)":"")+'</b><small>The moment it turned: move '+(Math.floor(lp.i/2)+1)+(lp.i%2?"…":".")+E(lp.san)+'</small><button type="button" class="btn btn-ghost btn-sm" data-lc148-last="'+E(lp.id)+'">'+ic("magnifying-glass")+" Find the better move</button></span></div>";
    if(!h){if(box)box.remove();return}
    if(!box){box=D.createElement("section");box.className="lc148-home";box.setAttribute("data-lc148-home","");const g=Q("[data-lc88]",v)||Q(".lc88",v);if(g&&g.parentNode===v)g.after(box);else v.prepend(box)}
    box.innerHTML=h;
  }

  /* ---------------- 6. MSPC Graduate ---------------- */
  function gradCheck(){
    if(st().grad)return;let s=null,ok=false;try{s=ls.get("lc109-b30",null);const T=LC109._t;if(s&&s.start&&T.dayNo(s.start,Date.now())>=30){let full=0;for(let d=1;d<=30;d++)if(T.complete(s,d))full++;ok=full>=20}}catch(e){ok=false}
    if(!ok)return;put({grad:Date.now()});xp(300);proof("graduate",{body:"Finished the 30-day MSPC plan of The 2000+ Blueprint."});
    try{Quiet.push("rank","MSPC Graduate","You finished the 30 days of the MSPC plan. +300 XP")}catch(e){}
    if(typeof openSheet==="function"&&!Q(".sheet-wrap"))openSheet({title:"MSPC Graduate",cls:"lc148-sheet",noFocus:true,html:'<div class="lc148-win"><p class="lc148-big">'+ic("graduation-cap")+"</p><p><b>You finished the 30 days.</b> Thinking with MSPC is now a habit, not a plan. <b>+300 XP</b>, and the MSPC Graduate badge on your Home.</p><div class=\"btn-row\"><a class=\"btn btn-primary\" href=\"#coach-chat\" data-close>Tell Kyenzo</a></div></div>"});
  }

  /* ---------------- 7. feedback per feature ---------------- */
  const FEAT={"my-plan":"your training schedule",system:"your MSPC System",schedule:"your weekly schedule","eg-lab":"the Endgame Lab","mg-lab":"the Middlegame Lab",kgames:"training on my games",think:"the MSPC trainer",
    premove:"the premove trainer","learn-mspc":"the MSPC System page","ranked-mspc":"Ranked MSPC",openings:"the opening courses",trim:"the game review",daily:"today's puzzle"};
  let dwell={r:"",t:0};
  function track(){const r=route(),now=Date.now();if(dwell.r&&dwell.r!==r&&now-dwell.t>=40e3&&FEAT[dwell.r])askLater(dwell.r);if(dwell.r!==r)dwell={r:r,t:now}}
  function askLater(f){const s=st(),fb=s.fb||{};if(fb[f])return;fb[f]="q";put({fb:fb});setTimeout(askNow,1200)}
  function askNow(){
    const s=st(),fb=s.fb||{},f=Object.keys(fb).find(k=>fb[k]==="q");if(!f)return;
    try{if(typeof LC186!=="undefined"&&LC186.quiet())return}catch(e){}   /* 9.132.1: not over the short schedule or its free first part: that page asks one thing */
    if(s.fbDay===ymd()||owner()||W.__lcSim||Q(".sheet-wrap")||Q("#lc132-lock")||Q("[data-lc148-fb]")||Q(".lc140-backfix"))return;   /* 9.130.0: not over a schedule they just opened */
    put({fbDay:ymd()});
    const b=D.createElement("div");b.className="lc148-fb";b.setAttribute("data-lc148-fb",f);b.setAttribute("role","dialog");b.setAttribute("aria-label","Quick feedback");
    b.innerHTML='<button type="button" class="lc148-x" data-lc148-fbx aria-label="Close">×</button><p><b>How useful '+(f==="openings"?"were ":"was ")+E(FEAT[f]||f)+'?</b></p><div class="lc148-stars">'+[1,2,3,4,5].map(i=>'<button type="button" data-lc148-star="'+i+'" aria-label="'+i+' of 5">★</button>').join("")
      +'</div><div class="lc148-fbt" hidden><textarea rows="2" maxlength="600" placeholder="What would make it better? (optional)" data-lc148-fbtext></textarea><button type="button" class="btn btn-primary btn-sm" data-lc148-fbsend>Send</button></div>';
    D.body.appendChild(b);
  }
  async function fbSend(box,rating){
    const f=box.getAttribute("data-lc148-fb"),t=String((Q("[data-lc148-fbtext]",box)||{}).value||"");
    const fb=Object.assign({},st().fb||{});fb[f]="done";put({fb:fb});box.remove();toast2("Thank you. I read every answer.");
    await anon("lc148_feedback",{p_device:dev(),p_token:inv()||null,p_feature:f,p_rating:rating,p_text:t});
  }

  /* ---------------- 8. why not Pro, at the "another offer" choice ---------------- */
  const WHY=[["price","Too expensive right now"],["later","Not now, maybe later"],["unsure","Not sure it works for me"],["other","Something else"]];
  function whyHTML(){const w=st().why;if(w)return'<p class="small muted">Thanks for telling me.</p>';
    return'<div class="lc148-why" data-lc148-why><p class="small"><b>Quick question:</b> what holds you back from Pro? It helps me make it better.</p><div class="lc148-chips">'+WHY.map(x=>'<button type="button" class="btn btn-ghost btn-sm" data-lc148-whyc="'+x[0]+'">'+E(x[1])+"</button>").join("")+"</div></div>"}

  /* ---------------- 9. proof candidates and the owner's inbox ---------------- */
  function proof(kind,data){
    if(owner()||W.__lcSim)return;let name="",site="";try{const p=App.profile||{};if(p.chess_com_username){name=p.chess_com_username;site="chesscom"}else if(p.lichess_username){name=p.lichess_username;site="lichess"}}catch(e){}
    anon("lc148_proof_add",{p_device:dev(),p_token:inv()||null,p_kind:kind,p_data:Object.assign({name:name,site:site},data||{})});
  }
  async function mountProof(v){
    if(!owner()){v.innerHTML='<section class="section"><p>This page is for Kyenzo.</p></section>';return}
    v.innerHTML='<section class="section lc148-proof"><h1>'+ic("award")+' Proof inbox</h1><p class="muted small">Results measured in the app, from people who allow their games to be used. Approve = one card in the Proof Queue on the landing page (the name only when they allowed it). Nothing here is ever shown without your yes.</p><div data-lc148-plist><p class="muted">Loading…</p></div></section>';
    const r=await rpc("lc148_proof_list",{p_status:"pending"}),host=Q("[data-lc148-plist]",v);if(!host)return;
    const it=r&&r.items||[];host.innerHTML=it.length?it.map(x=>'<div class="lc148-pr" data-lc148-pid="'+x.id+'"><p><b>'+E(x.name||"A member")+'</b> <small class="muted">'+E(x.kind)+" · "+E(String(x.created_at||"").slice(0,10))+(x.start_r?" · "+x.start_r+(x.peak_r?" → "+x.peak_r:""):"")+'</small></p><textarea rows="2" maxlength="1200" data-lc148-pbody>'+E(x.body)+'</textarea><div class="btn-row"><button type="button" class="btn btn-primary btn-sm" data-lc148-pok>Approve: show on the landing page</button><button type="button" class="btn btn-quiet btn-sm" data-lc148-pno>Not this one</button></div></div>').join(""):'<p class="muted">Nothing waiting. Results come in when members fix a Working Point, finish the 30 days or improve over 20+ games.</p>';
  }
  async function decide(row,ok){
    const id=+row.getAttribute("data-lc148-pid"),body=String((Q("[data-lc148-pbody]",row)||{}).value||"");
    const r=await rpc("lc148_proof_decide",{p_id:id,p_ok:ok,p_body:body});
    if(r&&r.ok){row.remove();toast2(ok?"On the landing page now.":"Skipped.")}else toast2("That did not work: "+(r&&r.error||"no answer"),"bad");
  }

  /* ---------------- 10. student game (YouTube) and student moment (Shorts) in the Creator Studio ----------------
     9.114.0: two buttons. Student game = the next student game by priority on the board, at the start; Student moment = the
     Position card on student games, an instructive moment checked like my own games. Neither starts recording: Kyenzo presses
     Record himself. After the next take the send sheet asks where it goes (the student's DM + the course). */
  let SR=null;
  const studio=()=>{try{return window.LanckrietStudio||null}catch(e){return null}};
  async function studentGame(){
    if(!owner()){toast2("Sign in as the owner first.","bad");return}
    const S=studio();if(!S||!S.board){toast2("Open the Creator Studio first.","bad");return}
    const r=await rpc("lc149_student_game",{p_buyers_first:true});
    if(!r||!r.ok){toast2("The student games could not load"+(r&&r.error?": "+r.error:"")+".","bad");return}
    if(r.empty){toast2("No student games waiting yet. They come in as players analyse their games.","bad");return}
    try{const x=S.board.loadPGN(r.pgn);if(x&&x.ok===false)throw new Error("pgn");try{S.board.goto(0)}catch(e){}try{if(r.color==="b"&&S.board.orient!=="b")S.board.flip();if(r.color!=="b"&&S.board.orient==="b")S.board.flip()}catch(e){}}catch(e){toast2("That game could not be loaded on the board.","bad");return}
    SR={mode:"game",game:r.id,moment:null,label:[r.name||"A student",r.rating?String(r.rating):"",r.buyer?r.buyer+" buyer":"",r.opening||""].filter(Boolean).join(" · "),opening:r.opening||"",rating:r.rating||null,key:r.key_plies||[]};
    const keys=(r.key_plies||[]).map(k=>(Math.floor(k/2)+1)+(k%2?"…":".")).slice(0,4).join(", ");
    toast2("Student game on the board: "+SR.label+(keys?". Key moments: move "+keys:"")+". Press Record when you are ready.");
  }
  function studentMoment(){
    if(!owner()){toast2("Sign in as the owner first.","bad");return}
    if(typeof LC79==="undefined"||!LC79.studentPos){toast2("Open the Creator Studio first.","bad");return}
    SR=null;LC79.studentPos();   /* 9.134.0: first the question, a good move or a mistake */
  }
  /* "Make a project" on a student moment: the next take of that project is a Short for that student */
  function onStudentProject(e){const d=e&&e.detail||{};if(!d.stid)return;
    SR={mode:"moment",game:null,moment:d.stid,label:d.label||"A student",opening:d.opening||"",rating:null,cls:d.cls||""}}
  function wrapTake(){
    try{if(typeof LC79==="undefined"||!LC79.afterTake||LC79.afterTake.__lc148)return;const o=LC79.afterTake;
      const f=function(t){const r=o.apply(this,arguments);try{if(SR&&t&&t.blob&&!/\((export|edited)\)/.test(String(t.name||"")))setTimeout(()=>sendPanel(t),600)}catch(e){}return r};f.__lc148=1;LC79.afterTake=f}catch(e){}
  }
  function sendPanel(t){
    if(!SR||typeof openSheet!=="function")return;const mb=Math.round((t.blob.size||0)/1048576),big=mb>48;
    const mom=SR.mode==="moment",course=mom?"Student moments":"Student reviews";
    openSheet({title:mom?"Send this Short":"Send this review",cls:"lc148-sheet",noFocus:true,html:'<div class="lc148-send" data-lc148-send><p><b>'+E(SR.label)+'</b></p><p class="small">The video goes into their messages (with the question if you may show their name) and into the course <b>'+course+'</b> in the Review Vault. Not the right take? Tap Later.</p>'
      +(big?'<p class="small">This take is '+mb+' MB, too big to upload here (50 MB). Paste the link of the stream or the unlisted YouTube video instead.</p>':'<p class="small muted">'+mb+" MB, uploads straight from here.</p>")
      +'<label class="small">Or a YouTube link (your stream)<input type="url" data-lc148-yt placeholder="https://youtu.be/…"></label><label class="small">Title in the course<input data-lc148-ttl maxlength="120" value="'+E((mom?"Student moment: ":"Student review: ")+(SR.opening||(mom?"a key move":"a game"))+(SR.rating?" ("+SR.rating+")":""))+'"></label>'
      +'<div class="btn-row"><button type="button" class="btn btn-primary" data-lc148-sendgo>'+ic("paper-plane")+' Send to the student + add to the course</button><button type="button" class="btn btn-quiet" data-close>Later</button></div><p class="small" data-lc148-smsg aria-live="polite"></p></div>',
      onMount(sh){const b=Q("[data-lc148-sendgo]",sh.el);if(b)b.addEventListener("click",()=>doSend(sh.el,t,big))}});
  }
  async function upload(blob){
    const ep=endpoint();let tok=null;try{tok=await LC26.sync.token()}catch(e){}if(!ep||!tok)throw new Error("Sign in as the owner first.");
    const ext=/mp4/.test(blob.type)?"mp4":"webm",rand=Array.from(crypto.getRandomValues(new Uint8Array(12))).map(b=>b.toString(16).padStart(2,"0")).join(""),path="reviews/"+rand+"."+ext;
    const r=await fetch(ep.u+"/storage/v1/object/lc147-videos/"+path,{method:"POST",headers:{apikey:ep.k,Authorization:"Bearer "+tok,"Content-Type":blob.type.split(";")[0]||"video/webm","x-upsert":"false"},body:blob});
    if(!r.ok){const x=await r.text().catch(()=>"");throw new Error("Upload refused (HTTP "+r.status+"): "+x.slice(0,160))}
    return ep.u+"/storage/v1/object/public/lc147-videos/"+path;
  }
  async function doSend(el,t,big){
    const msg=Q("[data-lc148-smsg]",el),b=Q("[data-lc148-sendgo]",el),yt=String((Q("[data-lc148-yt]",el)||{}).value||"").trim(),ttl=String((Q("[data-lc148-ttl]",el)||{}).value||"");
    if(big&&!yt){msg.textContent="Paste the YouTube link first.";return}
    b.disabled=true;msg.textContent=yt?"Sending…":"Uploading…";
    try{const url=yt||await upload(t.blob);const r=await rpc("lc149_review_send",{p_game:SR.game||null,p_moment:SR.moment||null,p_url:url,p_title:ttl,p_note:"",p_form:SR.mode==="moment"?"moment":"game"});
      if(!r||!r.ok)throw new Error(r&&r.error==="bad_url"?"That link is not a YouTube video link.":"Not sent: "+(r&&r.error||"no answer"));
      msg.textContent=r.to==="none"?"Added to the course. This student has no chat to send it to.":"Sent to the student and added to the course.";b.textContent="✓ Done";SR=null;
    }catch(e){msg.textContent=String(e&&e.message||e);b.disabled=false}
  }

  /* ---------------- 11. a system note after a game ---------------- */
  function notify(title,body){
    try{if(typeof LC166!=="undefined"&&LC166.on())return;if(!("Notification" in W)||Notification.permission!=="granted"||!D.hidden||!navigator.serviceWorker)return;   /* 9.127.0: with Web Push on, the server writes */
      navigator.serviceWorker.ready.then(r=>r.showNotification(String(title).slice(0,80),{body:String(body).slice(0,200),icon:"icons/icon-192.png",tag:"lc148-game",data:{url:"/app.html#home"}})).catch(()=>{})}catch(e){}
  }
  const installed=()=>{try{return(W.matchMedia&&W.matchMedia("(display-mode: standalone)").matches)||(typeof LC87!=="undefined"&&LC87.installed())}catch(e){return false}};
  function notifyAsk(){
    if(route()!=="home"||!installed()||st().noAsk)return;const v=Q("#view"),box=v&&Q("[data-lc148-home]",v);
    if(box&&typeof LC166!=="undefined")LC166.askHome(box);   /* 9.127.0: one question for messages (LC166), also when the app is closed */
  }

  /* ---------------- clicks, CSS, init ---------------- */
  function onClick(e){
    if(route()==="schedule")setTimeout(()=>{schedSwitch();schedSync(false)},400);   /* LC126 draws #schedule again after a tap */
    try{const P=e.composedPath?e.composedPath():[],has=a=>P.some(n=>n&&n.hasAttribute&&n.hasAttribute(a));   /* the Studio menu sits in a shadow root */
      if(has("data-lc148-studgame")||has("data-lc148-studrev")){studentGame();return}if(has("data-lc148-studmom")){studentMoment();return}}catch(x){}
    const t=e.target;if(!t||!t.closest)return;
    if(t.closest("[data-lc148-noacc-open]")){const w=t.closest("[data-lc148-noacc]");if(w)w.outerHTML=demoPick();return}
    const rb=t.closest("[data-lc148-rate]");if(rb){e.preventDefault();rb.disabled=true;demoStart(rb.getAttribute("data-lc148-rate")).then(ok=>{if(!ok)rb.disabled=false});return}
    if(t.closest("[data-lc148-daily]")){games().then(l=>{const p=today(pool(l));if(p)solve(p,"Today's puzzle")});return}
    const lb=t.closest("[data-lc148-last]");if(lb){const id=lb.getAttribute("data-lc148-last");games().then(l=>{const p=pool(l).filter(x=>x.id===id)[0];if(p)solve(p,"Your latest game")});return}
    const st_=t.closest("[data-lc148-star]");if(st_){const box=st_.closest("[data-lc148-fb]"),n=+st_.getAttribute("data-lc148-star");QA("[data-lc148-star]",box).forEach((b,i)=>b.classList.toggle("is-on",i<n));box.setAttribute("data-r",n);const tx=Q(".lc148-fbt",box);if(tx)tx.hidden=false;return}
    if(t.closest("[data-lc148-fbsend]")){const box=t.closest("[data-lc148-fb]");fbSend(box,+box.getAttribute("data-r")||3);return}
    if(t.closest("[data-lc148-fbx]")){const box=t.closest("[data-lc148-fb]");const f=box.getAttribute("data-lc148-fb"),fb=Object.assign({},st().fb||{});fb[f]="closed";put({fb:fb});box.remove();return}
    const wc=t.closest("[data-lc148-whyc]");if(wc){const c=wc.getAttribute("data-lc148-whyc");put({why:c});try{LC139.reason("offer","why_"+c)}catch(x){}const w=wc.closest("[data-lc148-why]");if(w)w.outerHTML='<p class="small muted">Thanks for telling me.</p>';return}
    if(t.closest("[data-lc148-ics]")){const c=calendar(ls.get("lc126-plan",null));if(!c)return;const a=D.createElement("a");a.href=URL.createObjectURL(new Blob([c.ics],{type:"text/calendar"}));a.download="chess-training.ics";D.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);return}
    if(t.closest("[data-lc148-remind-on]")){put({remind:!!t.closest("[data-lc148-remind-on]").checked});schedSync(true);return}
    const row=t.closest("[data-lc148-pid]");if(row&&t.closest("[data-lc148-pok]")){decide(row,true);return}if(row&&t.closest("[data-lc148-pno]")){decide(row,false);return}
  }
  function css(){if(Q("#lc148-css"))return;const s=D.createElement("style");s.id="lc148-css";
    s.textContent=".lc148-noacc{margin:6px 0 2px}.lc148-link{background:none;border:0;color:#38bdf8;text-decoration:underline;padding:6px 0;min-height:44px;font:inherit;cursor:pointer}"
      +".lc148-noacc.is-open{padding:10px;border:1px dashed #38bdf8;border-radius:12px}.lc148-rates,.lc148-chips{display:flex;flex-wrap:wrap;gap:6px}"
      +".lc148-home{display:grid;gap:8px;margin:0 0 12px}.lc148-card{display:flex;gap:10px;align-items:center;padding:10px;border-radius:12px;background:#1e293b;border:1px solid #334155}"
      +".lc148-card>span:last-child{display:grid;gap:4px;min-width:0}.lc148-card small{color:#94a3b8}.lc148-th{flex:0 0 72px;width:72px}.lc148-th svg{width:72px;height:72px;display:block;border-radius:6px}"
      +".lc148-grad{margin:0;color:#fbbf24;font-weight:700}.lc148-board{max-width:min(92vw,380px);margin:8px auto}.lc148-msg{min-height:2.4em}"
      +".lc148-win{text-align:center}.lc148-big{font-size:42px;margin:4px 0;color:#fbbf24}"
      +".lc148-fb{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(14px + env(safe-area-inset-bottom));z-index:80;width:min(94vw,420px);padding:12px 14px;border-radius:14px;background:#1e293b;border:1px solid #38bdf8;box-shadow:0 10px 30px rgba(0,0,0,.5)}"
      +".lc148-fb p{margin:0 28px 6px 0}.lc148-x{position:absolute;right:6px;top:4px;background:none;border:0;color:#94a3b8;font-size:22px;min-width:44px;min-height:44px;cursor:pointer}"
      +".lc148-stars{display:flex;gap:4px}.lc148-stars button{background:none;border:0;color:#475569;font-size:28px;min-width:44px;min-height:44px;cursor:pointer}.lc148-stars button.is-on{color:#fbbf24}"
      +".lc148-fbt{display:grid;gap:6px;margin-top:6px}.lc148-fbt textarea{width:100%;background:#0f172a;color:#e2e8f0;border:1px solid #334155;border-radius:8px;padding:6px}"
      +".lc148-demo-note{margin:0 0 10px;padding:8px 10px;border-radius:10px;background:#0f172a;border:1px solid #fbbf24;font-size:.9rem}.lc148-why{margin-top:8px}.lc148-cal{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:0 0 10px;font-size:.92rem;color:#cbd5e1}.lc148-cal .btn{min-height:44px;display:inline-flex;align-items:center}.lc148-remind{display:flex;gap:8px;align-items:center;margin:10px 0;min-height:44px}"
      +".lc148-pr{padding:10px;border:1px solid #334155;border-radius:12px;margin:8px 0}.lc148-pr textarea,.lc148-send input{width:100%;background:#0f172a;color:#e2e8f0;border:1px solid #334155;border-radius:8px;padding:6px}"
      +".lc148-send label{display:grid;gap:4px;margin:8px 0}";
    D.head.appendChild(s)}
  let tmr=0;
  function onGameEvt(){clearTimeout(tmr);tmr=setTimeout(()=>{onGames().catch(()=>{});paintHome()},1500)}
  function init(){
    css();wrapGames();wrapTake();D.addEventListener("click",onClick);D.addEventListener("submit",()=>{if(route()==="schedule")setTimeout(()=>{schedSwitch();schedSync(true)},600)});W.addEventListener("lc119-game",onGameEvt);W.addEventListener("lc79-student-project",onStudentProject);
    W.addEventListener("hashchange",track);track();
    try{MOUNT["proof-inbox"]=v=>{mountProof(v);return()=>{}}}catch(e){}
    setTimeout(()=>{onGames().catch(()=>{});schedSync(false)},4000);
  }
  function afterRender(){
    try{wrapGames();wrapTake();track();const r=route();
      if(r==="home")setTimeout(()=>{paintHome().then(notifyAsk)},300);
      if(r==="community")setTimeout(()=>{paintHome().catch(()=>{})},350);
      if(r==="schedule"){schedSwitch();schedSync(false)}
      if(r==="upgrades"){const v=Q("#view");if(v&&!Q("[data-lc148-inside]",v)&&typeof LC145!=="undefined"&&LC145.insideHTML){const h=LC145.insideHTML();if(h){const d=D.createElement("div");d.setAttribute("data-lc148-inside","");d.innerHTML=h;const g=Q("[data-lc88]",v)||Q(".lc88",v);if(g&&g.parentNode===v)g.after(d);else v.prepend(d)}}}
      if(r==="growth"&&owner()){const v=Q("#view");if(v&&!Q("[data-lc148-plink]",v))v.insertAdjacentHTML("afterbegin",'<p data-lc148-plink class="small"><a href="#proof-inbox">'+ic("award")+" Proof inbox: measured results waiting for your yes</a></p>")}
      setTimeout(askNow,2500);
    }catch(e){}
  }
  return{init:init,afterRender:afterRender,version:VERSION,daily:()=>paintHome().catch(()=>{}),demoLink:demoLink,demoStart:demoStart,whyHTML:whyHTML,notify:notify,studentGame:studentGame,studentMoment:studentMoment,studentReview:studentGame,proof:proof,
    _t:{upload:upload,calendar:calendar,sr:()=>SR,beforeAfter:beforeAfter,fixedPoints:fixedPoints,pool:pool,today:today,solvedToday:solvedToday,liveStreak:liveStreak,isoWeek:isoWeek,demoGames:demoGames,st:st,put:put,schedSync:schedSync,
      gradCheck:gradCheck,askLater:askLater,askNow:askNow,paintHome:paintHome,onGames:onGames,FEAT:FEAT,SR:()=>SR,ymd:ymd}};
})();
/*@@end lc148*/
