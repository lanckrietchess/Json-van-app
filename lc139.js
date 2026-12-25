/*@@module lc139*/
/* LC139 (9.103.0): sealing the leaks of the improvement doc of 10 Dec 2026 (sql/20261211100000_lc139_leak_sealer.sql).
   1. Why people drop off: LC139.reason(kind, code, detail) keeps ONE line per device (lc139_reason, anon, rate-limited): a first review
      that did not finish (LC42: no games, the site did not answer, Stockfish did not start, clean games, closed early), a first-run
      sheet closed without a name (the inline first-run sheet), a tour that ended early (LC132). The owner reads them on #growth.
   2. Kids and Calm mode get their own funnel (LC94 steps kids_start / calm_start and *_active3 on the third different day; kids.html
      sends kids_visit). LC94 also sends day7_return / day30_return.
   3. One-week progress: after 6 days, with 6+ analysed games (LC119), the app sends lc126_dm('progress7') with two numbers:
      blunders + mistakes per game in the first 5 and in the last 5 games, and the rating gain the device saw (lc126-elo). The
      server writes the sentence and sends it once (coach chat).
   4. Home shows today's session first (LC126's card moves to the top), the rest stays below.
   5. #upgrades starts with the price ladder: free review -> the book EUR 9.99 -> the free Pro trial -> Pro EUR 199.50 a year
      (EUR 3.84 a week); one next step and at most one other button.
   6. #growth (owner): return on day 2 / 7 / 30 per source, the drop-off reasons, Kids / Calm, book -> Pro, the checkout nudges,
      club requests, the weekly digest (Monday, also shown once as a note), the sales ledger, and the nudge settings.
   Suites: python tests/run.py r9103, node tests/lc139_unit.test.js, python3 tests/lc139_sql.test.py. */
const LC139=(()=>{
  "use strict";
  const VERSION="9.103.0",K="lc139";
  const D=typeof document!=="undefined"?document:null,W=typeof window!=="undefined"?window:{},Q=(s,r)=>(r||D).querySelector(s),QA=(s,r)=>Array.from((r||D).querySelectorAll(s));
  const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const ic=n=>{try{return icon(n)}catch(e){return""}};
  const say=(m,k)=>{try{toast(m,k||"")}catch(e){}};
  const ls={get:(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
  const route=()=>{let h="";try{h=decodeURIComponent(String(location.hash||"").replace(/^#/,"")).toLowerCase()}catch(e){h=""}return h.split(/[\/?&]/)[0]};
  const owner=()=>{try{return !!(LC49.owner()||Admin.active)}catch(e){return false}};
  const st=()=>{const s=ls.get(K,{});return s&&typeof s==="object"?s:{}};
  const put=o=>{const s=Object.assign(st(),o);ls.set(K,s);return s};
  function endpoint(){let u="",k="";try{const c=CONFIG.features.supabase;u=c.url;k=c.anonKey}catch(e){}return/^https:\/\//.test(u||"")&&k?{u:String(u).replace(/\/+$/,""),k:k}:null}
  async function anon(fn,args){
    const ep=endpoint();if(!ep)return null;
    try{const r=await fetch(ep.u+"/rest/v1/rpc/"+fn,{method:"POST",credentials:"omit",keepalive:true,headers:{"Content-Type":"application/json",apikey:ep.k,Authorization:"Bearer "+ep.k},body:JSON.stringify(args||{})});return r.ok?await r.json():null}catch(e){return null}
  }
  async function rpc(fn,args){
    try{const t=await LC26.sync.token();if(!t)return null;const r=await LC26.sync.http("/rest/v1/rpc/"+fn,{method:"POST",headers:{Authorization:"Bearer "+t},body:JSON.stringify(args||{})});return r&&r.data}catch(e){return null}
  }
  const dev=()=>{try{if(typeof deviceId==="function")return deviceId()}catch(e){}return ls.get("lc-hub-device","")||""};
  const lcStep=s=>{try{if(typeof LC94!=="undefined")LC94.step(s)}catch(e){}};

  /* ================= pure helpers (node tests: _t) ================= */
  const KINDS=["review","onboard","tour","offer","checkout"];
  const cleanCode=c=>String(c||"").toLowerCase().replace(/[^a-z0-9_]+/g,"_").replace(/^_+|_+$/g,"").slice(0,40);
  /* blunders + mistakes per game in the first n and the last n analysed games (oldest first by their date) */
  function firstLast(games,n){
    n=n||5;const g=(games||[]).filter(x=>x&&x.ana&&x.ana.v&&+x.ana.n>0).sort((a,b)=>(+a.t||0)-(+b.t||0));
    if(g.length<n+1)return null;
    const per=l=>Math.round(l.reduce((s,x)=>s+(+x.ana.bl||0)+(+x.ana.mi||0),0)/l.length*10)/10;
    const a=g.slice(0,n),b=g.slice(-n);
    return{start:per(a),now:per(b),games:g.length};
  }
  /* the rating the device saw first and the latest one (lc126-elo: {"YYYY-MM-DD": rating}) */
  function gainOf(elo){const ks=Object.keys(elo||{}).sort();if(ks.length<2)return 0;return Math.round((+elo[ks[ks.length-1]]||0)-(+elo[ks[0]]||0))}
  const fmt1=x=>(Math.round(x*10)/10).toFixed(1).replace(/\.0$/,"");
  /* the price ladder: which step is next for this player */
  function ladderStep(o){
    o=o||{};
    if(o.pro)return"pro";
    if(o.trialing)return"trialing";
    return o.reviewed||o.book?"pro":"review";   /* 9.129.0: the first month comes right after the review; the book is the quieter way in */
  }
  function ladderHTML(o){
    o=o||{};const next=ladderStep(o);   /* 9.129.0: the first month; the year is the step after it, without a price */
    const rows=[["review","Your free game review","The mistake that costs you most, explained with MSPC.",o.reviewed],
      ["pro","One month of Pro"+(o.first?" · "+o.first:""),"Every course and level, and 10 deep reviews of your own games a day. A private coach costs about EUR 80 for one hour.",o.pro||o.trialing],
      ["year","Then a whole year","When you have seen your own numbers after a month. You pay less than half a month.",false]];
    const btn={review:'<a class="btn btn-primary" href="#trim" data-lc139-ladder="review">Review my last game</a>',
      pro:'<button type="button" class="btn btn-primary" data-lc139-ladder="pro">'+E(o.cta||"Start my first month")+"</button>"};
    const second=next!=="trialing"&&!o.pro&&!o.book?'<a class="btn btn-ghost" href="/buy/ebook?src=ladder" data-lc139-ladder="book">Or the book first · €9.99</a>':"";
    const head=next==="pro"&&o.pro?"You are Pro. Thank you.":next==="trialing"?"Your Pro trial is running.":"Your next step";
    return'<section class="section lc139-ladder" data-lc139-ladderbox><div class="panel"><p class="lc139-k">'+ic("stairs")+" The road</p><h2>"+E(head)+"</h2>"
      +'<ol class="lc139-steps">'+rows.map(r=>'<li class="'+(r[3]?"is-done":r[0]===next?"is-next":"")+'"><b>'+E(r[1])+"</b><span>"+E(r[2])+"</span></li>").join("")+"</ol>"
      +(btn[next]&&!o.pro?'<div class="btn-row">'+btn[next]+second+"</div>":"")+"</div></section>";
  }
  /* the Growth extra: plain tables (pure, from the server's JSON) */
  const pct=(a,b)=>b>0?Math.round(a/b*100)+"%":"–";
  const CODES={no_games:"No finished rated game found",site_unreachable:"Chess.com / Lichess did not answer",engine:"Stockfish did not start",clean_games:"Clean games (no big mistake)",closed_early:"Closed before the result",
    mail_not_sent:"The sign-in e-mail was refused: set your own mail server in Supabase (Authentication > Emails > SMTP)",mail_limit:"The sign-in e-mail limit was reached: set your own mail server in Supabase (Authentication > Emails > SMTP)"};
  function codeName(kind,code){if(CODES[code])return CODES[code];if(/^closed_step_/.test(code))return"First-run sheet closed (step "+code.slice(12)+")";if(/^ended_at_/.test(code))return"Tour ended at “"+code.slice(9)+"”";return code.replace(/_/g," ")}
  function growthHTML(x,cfg){
    if(!x||x.ok===false)return"";
    const ret=x.retention||[],rs=x.reasons||[],k=x.kids||{},b=x.book||{},cl=x.clubs||[],wk=(x.weekly||[])[0],tw=x.this_week||{};
    const tr=(cells,h)=>"<tr>"+cells.map(c=>"<"+(h?"th":"td")+">"+c+"</"+(h?"th":"td")+">").join("")+"</tr>";
    let h='<section class="lc137-card lc139-g" data-lc139-growth><div class="lc137-h"><h2>'+ic("magnifying-glass-chart")+" Leaks: why people stop and who comes back</h2></div>";
    h+="<h3>Return per source</h3>"+(ret.length?'<div class="lc137-tw"><table class="lc137-tbl">'+tr(["Source","Opened the app","Day 2","Day 7","Day 30"],1)
      +ret.map(r=>tr([E(r.src),E(r.opened),pct(r.d2,r.d2_base)+" <small>("+E(r.d2)+"/"+E(r.d2_base)+")</small>",pct(r.d7,r.d7_base)+" <small>("+E(r.d7)+"/"+E(r.d7_base)+")</small>",pct(r.d30,r.d30_base)+" <small>("+E(r.d30)+"/"+E(r.d30_base)+")</small>"])).join("")+"</table></div>"
      :'<p class="lc137-empty">No app opens in this period yet.</p>');
    h+="<h3>Why they stopped</h3>"+(rs.length?'<div class="lc137-tw"><table class="lc137-tbl">'+tr(["Where","Reason","People"],1)+rs.slice(0,12).map(r=>tr([E(r.kind),E(codeName(r.kind,r.code)),E(r.n)])).join("")+"</table></div>"
      :'<p class="lc137-empty">No drop-off reasons recorded yet. They come in from the first review, the first-run sheet and the tour.</p>');
    h+="<h3>Kids and Calm mode</h3>"+'<div class="lc137-chips"><span>Kids page visits '+E(k.visit||0)+"</span><span>Kids started "+E(k.start||0)+"</span><span>3 active days "+E(k.active3||0)+"</span><span>Paid "+E(k.paid||0)+"</span><span>Calm mode started "+E(k.calm_start||0)+"</span><span>Calm 3 days "+E(k.calm_active3||0)+"</span></div>";
    h+="<h3>Book, then Pro</h3><p class=\"small\">"+E(b.buyers||0)+" book buyers in the last year, "+E(b.trial_offered||0)+" got the trial offer, "+E(b.pro||0)+" became Pro. Checkout reminders this period: "+E((x.nudges||{}).pro||0)+" Pro, "+E((x.nudges||{}).book||0)+" book.</p>";
    const dg=wk&&wk.data||tw||{},fu=dg.funnel||{};
    h+="<h3>"+(wk?"Weekly digest · week of "+E(wk.week):"This week so far")+"</h3><p class=\"small\" data-lc139-digest>Reels "+E(dg.reels||0)+" · new leads "+E(dg.new_leads||0)+" · outreach "+E(fu.outreach||0)+" · replies "+E(fu.replied||0)+" · link opened "+E(fu.link||0)+" · Pro "+E(dg.pro_sales||0)+" · books "+E(dg.books||0)
      +(dg.worst?" · biggest drop: "+E(String(dg.worst).replace(/_/g," "))+" ("+E(dg.worst_rate)+"%)":"")+".</p>";
    h+="<h3>Clubs and coaches</h3>"+(cl.length?'<div class="lc137-tw"><table class="lc137-tbl">'+tr(["When","Name","Club","Seats","E-mail","Message",""],1)+cl.slice(0,20).map(c=>tr([E(String(c.at||"").slice(0,10)),E(c.name),E(c.club),E(c.seats||""),'<a href="mailto:'+E(c.email)+'">'+E(c.email)+"</a>",E(c.msg),'<button type="button" class="btn btn-quiet btn-sm" data-lc139-club="'+E(c.id)+'">'+(c.handled?"Handled ✓":"Mark handled")+"</button>"])).join("")+"</table></div>"
      :'<p class="lc137-empty">No requests yet. Share <a href="/clubs">/clubs</a> with a club or a coach.</p>');
    h+='<details class="lc137-det" data-lc139-salesbox><summary>Sales ledger: every sale, its source and its lead</summary><div data-lc139-sales><p class="small muted">Open to load.</p></div></details>';
    if(cfg)h+='<details class="lc137-det"><summary>Checkout reminders and the book → trial message</summary><form class="lc137-form" data-lc139-cfg>'
      +'<label><span>Reminder on</span><input type="checkbox" name="nudge_on"'+(cfg.nudge_on!==false?" checked":"")+"></label>"
      +'<label><span>After (minutes)</span><input type="number" name="nudge_minutes" min="15" max="1440" value="'+E(cfg.nudge_minutes||60)+'"></label>'
      +'<label><span>Book → trial on</span><input type="checkbox" name="book_trial_on"'+(cfg.book_trial_on!==false?" checked":"")+"></label>"
      +'<label><span>Days after the book</span><input type="number" name="book_trial_days" min="1" max="21" value="'+E(cfg.book_trial_days||3)+'"></label>'
      +'<label style="grid-column:1/-1"><span>Pro reminder ({name})</span><textarea name="nudge_pro_body" rows="3" maxlength="800">'+E(cfg.nudge_pro_body||"")+"</textarea></label>"
      +'<label style="grid-column:1/-1"><span>Book reminder ({name})</span><textarea name="nudge_book_body" rows="2" maxlength="800">'+E(cfg.nudge_book_body||"")+"</textarea></label>"
      +'<div class="btn-row"><button class="btn btn-primary btn-sm" type="submit">Save</button></div></form></details>';
    return h+"</section>";
  }
  function salesHTML(r){
    const rows=r&&r.rows||[];if(!rows.length)return'<p class="lc137-empty">No sales in the last 90 days.</p>';
    const eur=c=>"EUR "+(Math.round(+c||0)/100).toFixed(2);
    return'<div class="lc137-tw"><table class="lc137-tbl"><tr><th>When</th><th>What</th><th>Amount</th><th>E-mail</th><th>Lead</th></tr>'+rows.slice(0,200).map(x=>"<tr><td>"+E(String(x.at||"").slice(0,10))+"</td><td>"+E(x.kind)+"</td><td>"+E(eur(x.cents))+"</td><td>"+E(x.email||"")+"</td><td>"+(x.lead?E((x.lead.platform||"")+" · @"+(x.lead.name||"")):'<span class="muted">no DM lead</span>')+"</td></tr>").join("")+"</table></div>";
  }

  /* ================= 1. reasons ================= */
  function reason(kind,code,detail){
    const c=cleanCode(code);if(KINDS.indexOf(kind)<0||c.length<2)return false;
    if(owner())return false;
    try{if(typeof LC94!=="undefined"&&LC94.excluded&&LC94.excluded())return false}catch(e){}
    const id=dev();if(!/^[A-Za-z0-9_-]{8,64}$/.test(id||""))return false;
    anon("lc139_reason",{p_aid:id,p_kind:kind,p_code:c,p_detail:String(detail||"").slice(0,200)}).catch(()=>{});
    return true;
  }
  /* ================= 2. Kids / Calm days ================= */
  function modeDay(mode){
    const key=mode==="kids"?"kids":"calm",s=st(),days=Array.isArray(s[key+"Days"])?s[key+"Days"]:[],today=new Date().toISOString().slice(0,10);
    lcStep(key+"_start");
    if(days.indexOf(today)<0){days.push(today);while(days.length>10)days.shift();const o={};o[key+"Days"]=days;put(o)}
    if(days.length>=3)lcStep(key+"_active3");
    return days.length;
  }
  /* ================= 3. one-week progress ================= */
  async function progressCheck(){
    const s=st(),today=new Date().toISOString().slice(0,10);
    if(s.p7done||s.p7try===today||owner())return null;
    const first=+ls.get("lc94-first",0)||0;if(!first||Date.now()-first<6*864e5)return null;
    let tok=null;try{tok=await LC26.sync.token()}catch(e){tok=null}if(!tok)return null;
    let games=[];try{games=typeof LC119!=="undefined"?(await LC119._t.all())||[]:[]}catch(e){games=[]}
    const fl=firstLast(games,5);put({p7try:today});if(!fl)return null;
    const ctx={start:fmt1(fl.start),now:fmt1(fl.now),gain:String(gainOf(ls.get("lc126-elo",{})))};
    let name="";try{name=(App.profile&&(App.profile.name||App.profile.chess_com_username||App.profile.lichess_username))||""}catch(e){}
    const r=await rpc("lc126_dm",{p_event:"progress7",p_ctx:ctx,p_name:String(name).slice(0,40)});
    if(r&&r.ok&&(r.sent||r.why==="done_or_off"))put({p7done:Date.now()});
    return r;
  }
  /* ================= 4. Home: today's session first ================= */
  function homeFocus(){
    const v=Q("#view");if(!v||route()!=="home")return false;
    const card=Q("[data-lc126-home]",v);if(!card||card.getAttribute("data-lc139-top"))return false;
    const anchor=Q("#lc88",v);
    if(anchor&&anchor.parentNode===v)v.insertBefore(card,anchor.nextSibling);else v.insertBefore(card,v.firstChild);
    card.setAttribute("data-lc139-top","1");return true;
  }
  /* ================= 5. #upgrades: the ladder ================= */
  async function paintLadder(){
    const v=Q("#view");if(!v||route()!=="upgrades"||Q("[data-lc139-ladderbox]",v))return;
    let pro=false,trialing=false,trialOk=true,book=false,reviewed=false,first="",cta="";try{cta=LC173.cta();const f=LC155.state().offer;if(+f.first_cents>0&&(f.why==="ok"||f.why==="sign_in"))first=LC173._t.eur(+f.first_cents)}catch(e){}
    try{pro=License.tier()>=2}catch(e){}
    try{trialing=typeof LC97!=="undefined"&&!!LC97.trialing()}catch(e){}
    try{trialOk=typeof LC97==="undefined"||LC97.trialEligible()!==false}catch(e){}
    try{book=!!ls.get("lc113-paid",null)&&/ebook|book/.test(JSON.stringify(ls.get("lc113-paid",{})))}catch(e){}
    try{const s=Store.get("lc42-onb",null);reviewed=!!(s&&(s.step==="done"||s.m&&s.m.list&&s.m.list.length))}catch(e){}
    try{reviewed=reviewed||(typeof LC119!=="undefined"&&((await LC119._t.all())||[]).some(g=>g&&g.ana&&g.ana.v))}catch(e){}
    if(route()!=="upgrades"||Q("[data-lc139-ladderbox]",v))return;
    const box=D.createElement("div");box.innerHTML=ladderHTML({pro:pro,trialing:trialing,trialOk:trialOk,book:book,reviewed:reviewed,first:first,cta:cta});
    v.insertBefore(box.firstChild,v.firstChild);
  }
  /* ================= 6. #growth extra ================= */
  let GX=null;
  async function paintGrowth(){
    const host=Q("[data-lc137-page]");if(!host||route()!=="growth"||Q("[data-lc139-growth]",host)||!owner())return;
    if(!Q('[data-lc137="full"] .lc137-card',host))return;   /* LC137 first */
    const days=+((Q('[data-lc137="full"]',host)||{}).getAttribute&&Q('[data-lc137="full"]',host).getAttribute("data-days"))||30;
    const x=await rpc("lc139_growth_extra",{p_days:days});
    if(!x||x.ok===false||route()!=="growth"||Q("[data-lc139-growth]",host))return;
    GX=x;const cfg=x.cfg||st().cfg||{nudge_on:true,nudge_minutes:60,book_trial_on:true,book_trial_days:3,nudge_pro_body:"",nudge_book_body:""};
    const box=D.createElement("div");box.innerHTML=growthHTML(x,cfg);host.appendChild(box.firstChild);
    const wk=(x.weekly||[])[0];if(wk&&st().seenWeek!==wk.week){put({seenWeek:wk.week});say("Your weekly digest is ready: it is on the Growth dashboard.","")}
    paintErrs(host,days).catch(()=>{});
  }
  /* 9.129.0: what broke on the players' phones (LC177 collects it, lc177_list), under the leaks: the errors most people saw first, and one button that copies them for whoever repairs the app */
  let EX=null;
  const phoneOf=u=>(/iPhone|iPad|iPod/.test(u||"")?"iPhone":/Android/.test(u||"")?"Android":/Windows/.test(u||"")?"Windows":/Macintosh/.test(u||"")?"Mac":"computer")+(/Instagram/i.test(u||"")?" in Instagram":/TikTok|musical_ly|Bytedance/i.test(u||"")?" in TikTok":/FBAN|FBAV/.test(u||"")?" in Facebook":"");
  function errsHTML(x){
    const R=(x&&x.rows)||[],when=t=>{const d=new Date(t);return isNaN(d)?"":d.toLocaleString("en-GB",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"})};
    return'<section class="lc137-card lc139-g" data-lc139-errs><div class="lc137-h"><h2>'+ic("bug")+" What broke on their phones</h2></div>"
      +(R.length?'<ul class="lc139-el">'+R.slice(0,8).map(r=>"<li><b>"+E(r.kind==="boot"?"The app stayed empty for 20 seconds":r.msg)+"</b><span>"+E([(+r.people||0)>0?r.people+(+r.people===1?" person":" people"):"only your own device",phoneOf(r.ua),(r.routes||[]).length?"on "+r.routes.map(p=>"#"+p).join(", "):"","version "+(r.builds||[]).join(", "),"last "+when(r.last)].filter(Boolean).join(" · "))+"</span></li>").join("")+"</ul>"
        +(R.length>8?'<p class="small muted">And '+(R.length-8)+" more.</p>":"")+'<div class="btn-row"><button type="button" class="btn btn-ghost btn-sm" data-lc139-errcopy>'+ic("copy")+" Copy for Claude</button></div>"
        :'<p class="small muted">Nothing broke in this period. When something goes wrong on somebody\'s phone, it shows here by itself.</p>')+"</section>";
  }
  const errsText=x=>((x&&x.rows)||[]).slice(0,20).map((r,i)=>(i+1)+". ["+r.kind+"] "+r.msg+"\n   "+(r.people||0)+" people, "+r.n+" times, "+phoneOf(r.ua)+", pages "+((r.routes||[]).join(", ")||"-")+", versions "+(r.builds||[]).join(", ")+", "+(r.src||"-")+"\n   "+String(r.stack||"").split("\n").slice(0,3).join(" | ")).join("\n");
  async function paintErrs(host,days){
    if(!host||Q("[data-lc139-errs]",host))return;const x=await rpc("lc177_list",{p_days:Math.min(60,days)});if(!x||!x.ok||route()!=="growth"||Q("[data-lc139-errs]",host))return;
    EX=x;const box=D.createElement("div");box.innerHTML=errsHTML(x);host.appendChild(box.firstChild);
  }
  async function digestNote(){
    if(!owner()||route()==="growth")return;
    const s=st(),today=new Date().toISOString().slice(0,10);if(s.dgTry===today)return;put({dgTry:today});
    if(new Date().getDay()!==1&&new Date().getDay()!==2)return;
    const x=await rpc("lc139_growth_extra",{p_days:7});const wk=x&&(x.weekly||[])[0];
    if(wk&&s.seenWeek!==wk.week){put({seenWeek:wk.week});say("Your weekly digest is ready (Growth dashboard).","")}
  }

  /* ================= events ================= */
  async function onClick(e){
    const t=e.target;if(!t||!t.closest)return;
    if(t.closest("[data-lc139-errcopy]")){try{await navigator.clipboard.writeText("What broke on the phones of my players (Lanckriet Chess):\n"+errsText(EX));say("Copied. Paste it in your chat with Claude.","good")}catch(x){say("Copying did not work here.","bad")}return}
    const ld=t.closest("[data-lc139-ladder]");if(ld){const k=ld.getAttribute("data-lc139-ladder");
      if(k==="pro"){e.preventDefault();try{LC173.open({from:"ladder"})}catch(x){location.hash="#new-year"}return}
      return}
    const cb=t.closest("[data-lc139-club]");if(cb){e.preventDefault();const r=await rpc("lc139_club_done",{p_id:+cb.getAttribute("data-lc139-club")});if(r&&r.ok)cb.textContent=cb.textContent==="Mark handled"?"Handled ✓":"Mark handled";return}
    const sb=t.closest("[data-lc139-salesbox] summary");if(sb){const box=Q("[data-lc139-sales]");if(box&&!box.getAttribute("data-loaded")){box.setAttribute("data-loaded","1");box.innerHTML=salesHTML(await rpc("lc139_sales",{p_days:90}))}return}
  }
  async function onSubmit(e){
    const f=e.target;if(!f||!f.matches||!f.matches("[data-lc139-cfg]"))return;e.preventDefault();if(!owner())return;
    const v=n=>{const x=f.elements[n];return x?(x.type==="checkbox"?x.checked:x.value):undefined};
    const p={nudge_on:!!v("nudge_on"),book_trial_on:!!v("book_trial_on"),nudge_minutes:+v("nudge_minutes")||60,book_trial_days:+v("book_trial_days")||3};
    ["nudge_pro_body","nudge_book_body"].forEach(k=>{if(String(v(k)||"").trim())p[k]=v(k)});
    const r=await rpc("lc139_cfg_save",{p:p});
    if(r&&r.ok){put({cfg:r.cfg});say("Saved.","good")}else say(r&&r.error==="lifetime"?"Never “lifetime”, “for life” or “forever”.":"Not saved.","bad");
  }
  function css(){
    if(!D||Q("#lc139-css"))return;const s=D.createElement("style");s.id="lc139-css";
    s.textContent=".lc139-ladder .panel{display:grid;gap:8px}.lc139-k{margin:0;color:#38bdf8;font-weight:800;font-size:11px;letter-spacing:.06em;text-transform:uppercase}.lc139-ladder h2{margin:0;font-size:20px}"
      +".lc139-steps{list-style:none;margin:0;padding:0;display:grid;gap:6px;counter-reset:s}.lc139-steps li{counter-increment:s;display:grid;grid-template-columns:28px 1fr;column-gap:8px;padding:8px 10px;border:1px solid #334155;border-radius:10px;background:#0f172a}"
      +".lc139-steps li::before{content:counter(s);grid-row:span 2;display:grid;place-items:center;width:24px;height:24px;border-radius:50%;background:#334155;color:#e2e8f0;font-weight:800;font-size:13px}"
      +".lc139-steps li b{font-size:14px}.lc139-steps li span{color:#94a3b8;font-size:13px}.lc139-steps li.is-done{opacity:.65}.lc139-steps li.is-done::before{content:'✓';background:#22c55e;color:#0f172a}.lc139-steps li.is-next{border-color:#38bdf8}.lc139-steps li.is-next::before{background:#38bdf8;color:#0f172a}"
      +".lc139-g h3{margin:8px 0 2px;font-size:14px}.lc139-g textarea{width:100%}.lc139-el{list-style:none;margin:0;padding:0;display:grid;gap:8px}.lc139-el li{display:grid;gap:2px;padding:10px;border:1px solid #334155;border-radius:10px;background:#0f172a}.lc139-el b{font-size:14px;overflow-wrap:anywhere}.lc139-el span{color:#94a3b8;font-size:13px}";
    D.head.appendChild(s);
  }
  let busyR=0;
  function afterRender(r){
    r=String(r||route());
    if(r==="kids"||r==="seniors")modeDay(r==="kids"?"kids":"calm");
    if(r==="home")setTimeout(homeFocus,450);
    if(r==="upgrades")setTimeout(()=>paintLadder().catch(()=>{}),350);
    if(r==="growth"){clearInterval(busyR);let n=0;busyR=setInterval(()=>{n++;if(n>40||Q("[data-lc139-growth]")||route()!=="growth"){clearInterval(busyR);return}paintGrowth().catch(()=>{})},500)}
  }
  function init(){
    if(!D)return;css();
    D.addEventListener("click",onClick);D.addEventListener("submit",onSubmit);
    setTimeout(()=>{progressCheck().catch(()=>{});digestNote().catch(()=>{})},15000);
    try{new MutationObserver(()=>{const r=route();if(r==="home"&&Q("[data-lc126-home]:not([data-lc139-top])"))homeFocus();if(r==="upgrades"&&!Q("[data-lc139-ladderbox]"))paintLadder().catch(()=>{})}).observe(Q("#view")||D.body,{childList:true})}catch(e){}
  }
  return{init:init,afterRender:afterRender,version:VERSION,reason:reason,progressCheck:progressCheck,modeDay:modeDay,
    _t:{firstLast:firstLast,errsHTML:errsHTML,errsText:errsText,gainOf:gainOf,ladderStep:ladderStep,ladderHTML:ladderHTML,growthHTML:growthHTML,salesHTML:salesHTML,codeName:codeName,cleanCode:cleanCode,homeFocus:homeFocus,paintGrowth:paintGrowth,paintLadder:paintLadder,st:st}};
})();
/*@@end lc139*/
