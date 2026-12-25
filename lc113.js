/*@@module lc113*/
const LC113=(()=>{
  "use strict";
  /* LC113 (build 9.85.0): DM sales and the road for people who already paid.
     1. DM links. Kyenzo sends a direct Stripe Payment Link in a DM: /buy/pro, /buy/vip or /buy/ebook (buy.html logs one click per device,
        link and day through lc113_dm_open, then opens Stripe; the Stripe addresses are its fallback). The links carry source dm and the
        tier, a required box with the withdrawal words (the in-app LC99 step is skipped by a direct link, so Stripe asks it) and "use the
        same Gmail you will sign in with". After paying, Stripe sends the buyer to /app.html?paid=dm&tier=<pro|vip|ebook>.
     2. The buyer may never have opened the app: the stripe-links webhook stores the licence / the book on the e-mail address at once, and
        it unlocks the moment that person signs in (lc36_claim_my_licence, lc70 by e-mail; SQL lc113). Pro and VIP include the e-book.
     3. Welcome: ?paid=dm opens one sheet (payment received; sign in with the e-mail you paid with; paid with another e-mail? write
        Kyenzo, who moves it in the DM Sales page), the device remembers the purchase (lc113-paid, 30 days) and LC88 shows the step
        "Finish your Pro: sign in" until the licence is on. Signed in: the licence is claimed right away and the sheet lists the 3 setup
        steps (link your chess account, your first review, the onboarding quest).
     4. No sales clutter for people who paid: window.__lcSkip(id) tells LC88 (and LC106's home card) to leave out, for Pro / VIP (also while
        the DM purchase waits for the sign-in), the Sprint (a discount on a purchase they made), the upgrade banner and the book step; for an
        e-book buyer, the book step. LC85, LC90 and LC107 already stay away from members.
     5. Owner: #dm-sales (owner menu > DM Sales & Stripe Links): the three links with Copy (the tracked /buy/ address and the direct Stripe
        address), clicks and people per link, sales / DM sales / revenue per tier, the last 50 buyers (e-mail, tier, amount, source, date,
        signed in or not), "Move to another e-mail" (lc113_move_purchase) and "Change the Stripe address" (lc113_dm_link_set).
     No AI. Suite: python tests/run.py lc113. */
  const VERSION="9.85.0",ROUTE="dm-sales",HOST=(typeof window!=="undefined"&&window.__lcSite||"https://lanckrietchesstrainerhub.vercel.app");
  const D=document,W=window,Q=(s,r)=>(r||D).querySelector(s),QA=(s,r)=>Array.from((r||D).querySelectorAll(s));
  const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const ic=n=>{try{return icon(n)}catch(e){return""}};
  const say=(m,k)=>{try{toast(m,k||"")}catch(e){}};
  const closeSheet=()=>{try{const b=QA(".sheet-wrap [data-close],.sheet-wrap .sheet-close").pop();if(b)b.click();else{const w=QA(".sheet-wrap").pop();if(w)w.remove()}}catch(e){}};
  const ls={get:(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
  const route=()=>{let h="";try{h=decodeURIComponent(String(location.hash||"").replace(/^#/,"")).toLowerCase()}catch(e){h=""}return h.split(/[\/?&]/)[0]};
  const owner=()=>{try{return !!(LC49.owner()||Admin.active)}catch(e){return false}};
  const sess=()=>{try{return LC26.sync.session()}catch(e){return null}};
  async function tok(){try{return await LC26.sync.token()}catch(e){return""}}
  async function rpc(fn,args){
    try{const t=await tok();if(!t)return{status:401,data:null};
      return await LC26.sync.http("/rest/v1/rpc/"+fn,{method:"POST",headers:{Authorization:"Bearer "+t},body:JSON.stringify(args||{})})}catch(e){return{status:0,data:null}}
  }
  const eur=c=>{c=Math.round(+c||0);return"€"+(c%100===0?String(c/100):(c/100).toFixed(2))};
  const day=t=>{try{return new Date(t).toLocaleDateString("en-GB",{day:"numeric",month:"short"})}catch(e){return""}};
  const K_PAID="lc113-paid",DAY=864e5;
  const TIERS={pro:"Pro",vip:"VIP",ebook:"The 2000+ Blueprint"},BOOK="blueprint-2000";
  const email=()=>{try{const a=LC26.sync.session();return a&&a.email||""}catch(e){return""}};

  /* ---------- who paid ---------- */
  function tier(){
    try{if(Admin.active&&Admin.preview&&Admin.preview())return Admin.preview()==="free"?"free":"pro"}catch(e){}
    try{return String(App.access&&App.access.tier||"free")}catch(e){return"free"}
  }
  function pending(){const p=ls.get(K_PAID,null);return p&&p.tier&&TIERS[p.tier]&&Date.now()-(+p.at||0)<30*DAY?p:null}
  /* pure: what to leave out for this player */
  function skips(o){
    o=o||{};const member=o.tier&&o.tier!=="free",p=o.pending&&o.pending.tier;
    const s=[];
    if(member||p==="pro"||p==="vip")s.push("sprint","upgrade","book");
    else if(p==="ebook"||o.ebook)s.push("book");
    return s;
  }
  function skip(id){try{return skips({tier:tier(),pending:pending()}).indexOf(String(id))>=0}catch(e){return false}}

  /* ---------- the DM welcome ---------- */
  function readReturn(){
    try{
      const u=new URL(location.href),pd=u.searchParams.get("paid"),t=String(u.searchParams.get("tier")||"").toLowerCase();
      if(pd!=="dm"||!TIERS[t])return null;
      const sid=String(u.searchParams.get("session_id")||"").replace(/[^A-Za-z0-9_]/g,"").slice(0,80);
      ls.set(K_PAID,{tier:t,at:Date.now(),session:sid});
      ["paid","tier","session_id"].forEach(k=>u.searchParams.delete(k));
      try{history.replaceState(null,"",u.pathname+(u.searchParams.toString()?"?"+u.searchParams.toString():"")+u.hash)}catch(e){}
      try{Telemetry.log({e:"lc113",x:"return",t:t})}catch(e){}
      return t;
    }catch(e){return null}
  }
  async function claim(t){
    try{
      /* 9.86.0: the e-book has no licence, so "signed in" was taken as "owned": ask the library itself (lc70_open) */
      if(t==="ebook"){if(!sess())return false;const r=await LC26.sync.rpc("lc70_open",{p_id:BOOK});return !!(r&&r.ok&&r.access)}
      if(typeof LC30==="undefined"||typeof deviceId!=="function"||!sess())return false;
      if(tier()!=="free")return true;
      const r=await LC30.authed("lc36_claim_my_licence",{p_device:deviceId()});
      if(r&&r.ok&&r.key&&typeof License!=="undefined"&&License.apply(r,r.key,"email")){try{Quota.refresh()}catch(e){}return true}
    }catch(e){}
    return false;
  }
  function setupHTML(t){
    const steps=t==="ebook"
      ?[["book-open","Open your book","#books"],["chess-board","Review your last game, free","#trim"],["route","Start the 30-day plan","#blueprint30"]]
      :[["link","Link your Chess.com or Lichess account","#account"],["chess-board","Your first game review","#trim"],["flag-checkered","The onboarding quest","#quests"]];
    return'<ol class="lc113-steps">'+steps.map(s=>'<li><a href="'+s[2]+'" data-lc113-close>'+ic(s[0])+" "+E(s[1])+"</a></li>").join("")+"</ol>";
  }
  function welcomeHTML(t,signedIn,on){
    const nm=TIERS[t]||"Pro",book=t==="ebook";
    if(signedIn&&on)return'<p><b>'+(book?"Your book is in your library.":nm+" is on for this account.")+"</b> "+(book?"":"Pro and VIP include the e-book too.")+"</p>"
      +"<p class=\"small\">Three steps and you're training:</p>"+setupHTML(t)
      +'<div class="btn-row"><button type="button" class="btn btn-primary" data-lc113-close>'+ic("play")+" Let's go</button></div>";
    return'<p><b>Payment received.</b> Sign in with the same e-mail you used at checkout: '+(book?"the book":nm)+" unlocks on its own, on every device.</p>"
      +(signedIn?'<p class="small lc113-warn">'+ic("triangle-exclamation")+" This account ("+E(email())+") has no "+E(nm)+" yet. It can take a minute after paying; if you paid with another e-mail, sign in with that one.</p>":"")
      +'<div class="btn-row"><button type="button" class="btn btn-primary" data-lc113-signin>'+ic("right-to-bracket")+(signedIn?" Sign in with another e-mail":" Sign in now")+"</button>"
      +(signedIn?'<button type="button" class="btn btn-ghost" data-lc113-again>'+ic("rotate")+" Check again</button>":"")+"</div>"
      +'<p class="small muted">Paid with an e-mail you don\'t use to sign in? <a href="#coach-chat" data-lc113-close>Message Kyenzo</a> with both addresses: he moves it to your account.</p>';
  }
  async function welcome(t){
    t=t||(pending()||{}).tier;if(!TIERS[t])return;
    let on=false;if(sess())on=await claim(t);
    try{openSheet({title:t==="ebook"?"Your book is ready":"Welcome to "+TIERS[t],html:'<div class="lc113-w" data-lc113-w="'+t+'">'+welcomeHTML(t,!!sess(),on)+"</div>",noFocus:true})}catch(e){}
  }
  /* LC88: one step until the licence is on */
  function guide(){
    try{
      const p=pending();if(!p||p.tier==="ebook"&&sess())return null;
      if(p.tier!=="ebook"&&tier()!=="free")return null;
      const nm=TIERS[p.tier];
      return{html:"<b>Finish your "+E(p.tier==="ebook"?"book":nm)+": sign in.</b> <span class=\"lc88-s\">Use the e-mail you paid with and it unlocks on its own.</span>",
        acts:[{label:"Sign in",run:()=>signIn(),primary:true}],sig:"lc113-paid"};
    }catch(e){return null}
  }
  function signIn(){try{LC40._t.openAuth()}catch(e){location.hash="#account"}}

  /* ---------- owner: DM Sales & Stripe Links ---------- */
  let REP=null,busy=false;
  const tracked=t=>HOST+"/buy/"+t;
  async function load(){
    try{LC155.load().then(paint,()=>{})}catch(e){}   /* the price of today next to the Pro link */
    if(busy)return;busy=true;
    try{const r=await rpc("lc113_dm_report",{p_days:+((Q("[data-lc113-days]")||{}).value||90)});REP=r&&r.status===200?r.data:{ok:false,error:r&&r.status===401?"sign_in":"no_answer"}}
    finally{busy=false}
    paint();
  }
  function linksHTML(R){
    const L=(R&&R.links)||[];
    if(!L.length)return'<p class="muted">No links yet.</p>';
    return'<div class="lc113-links">'+L.map(l=>'<div class="lc113-link"><div><b>'+E(l.tier==="pro"?"Pro, the first month":l.label)+"</b> <span class=\"muted\">"+(l.tier==="pro"?E((()=>{try{return LC173.line()}catch(e){return""}})()):eur(l.price_cents)+(l.tier==="ebook"?" once":" a year"))+"</span>"+(l.active?"":' <span class="lc113-off">off</span>')
      +'<small>'+E(l.clicks||0)+" clicks · "+E(l.people||0)+" people</small></div>"
      +'<div class="btn-row"><button type="button" class="btn btn-primary btn-sm" data-lc113-copy="'+E(tracked(l.tier))+'">'+ic("copy")+" Copy DM link</button>"
      +'<button type="button" class="btn btn-ghost btn-sm" data-lc113-copy="'+E(l.url)+'">'+ic("copy")+(l.tier==="pro"?" Yearly link, only after the first month":" Stripe address")+"</button>"
      +'<button type="button" class="btn btn-quiet btn-sm" data-lc113-edit="'+E(l.tier)+'" data-url="'+E(l.url)+'">'+ic("pen")+" Change</button></div>"
      +'<code class="lc113-url">'+E(tracked(l.tier))+"</code></div>").join("")+"</div>";
  }
  function tiersHTML(R){
    const T=(R&&R.tiers)||{},rows=["pro","vip","ebook"].map(t=>{const x=T[t]||{};return"<tr><td>"+E(TIERS[t])+"</td><td>"+E(x.sales||0)+"</td><td>"+E(x.dm||0)+"</td><td>"+eur(x.revenue_cents||0)+"</td></tr>"});
    return'<table class="lc113-tbl"><thead><tr><th>Tier</th><th>Sales</th><th>From DM</th><th>Revenue</th></tr></thead><tbody>'+rows.join("")+"</tbody></table>";
  }
  function buyersHTML(R){
    const B=(R&&R.recent)||[];
    if(!B.length)return'<p class="muted">No buyers yet in this period.</p>';
    return'<div class="lc113-scroll"><table class="lc113-tbl"><thead><tr><th>E-mail</th><th>Tier</th><th>Paid</th><th>From</th><th>Date</th><th>Signed in</th><th></th></tr></thead><tbody>'
      +B.map(b=>"<tr><td>"+E(b.email)+"</td><td>"+E(TIERS[b.tier]||b.tier||"?")+"</td><td>"+eur(b.amount_cents)+(b.status&&b.status!=="done"?' <span class="lc113-off">'+E(b.status)+"</span>":"")+"</td><td>"+E(b.source||"")+"</td><td>"+E(day(b.at))+"</td><td>"
        +(b.signed_in?'<span class="lc113-yes">'+ic("check")+" yes</span>":'<span class="lc113-no">not yet</span>')+'</td><td><button type="button" class="btn btn-quiet btn-sm" data-lc113-move="'+E(b.session)+'" data-email="'+E(b.email)+'">Move</button></td></tr>').join("")+"</tbody></table></div>";
  }
  function pageHTML(){
    const R=REP;
    if(!owner())return'<section class="lc113"><h1>DM Sales</h1><p class="muted">This page is for the owner.</p></section>';
    const err=R&&R.ok===false?'<p class="lc113-warn">'+E(R.error==="sign_in"?"Sign in with the owner account to see the numbers.":R.error==="owner_only"?"Only the owner account sees these numbers.":"The report did not answer ("+(R.error||"?")+").")+"</p>":"";
    return'<section class="lc113"><p class="lc113-k">Owner</p><h1>'+ic("comments-dollar")+" DM Sales & Stripe Links</h1>"
      +'<p class="muted">Send the DM link: it counts the click, then opens Stripe. Buyers pay with their e-mail and get Pro / VIP / the book the moment they sign in with it, even if they never opened the app.</p>'
      +'<div class="lc113-bar"><label>Period <select data-lc113-days><option value="7">7 days</option><option value="30">30 days</option><option value="90" selected>90 days</option><option value="365">1 year</option></select></label>'
      +'<button type="button" class="btn btn-ghost btn-sm" data-lc113-reload>'+ic("rotate")+" Refresh</button></div>"+err
      +'<div class="lc113-card"><h2>Did they pay?</h2><p class="small muted">A payment shows at Stripe within seconds, in every currency. Only the transfer to your bank takes days.</p><div data-lc113-paybox>'+payHTML()+"</div></div>"
      +'<div class="lc113-card"><h2>The links</h2>'+(R?linksHTML(R):'<p class="muted">Loading…</p>')+"</div>"
      +'<div class="lc113-card"><h2>Sales per tier</h2>'+(R?tiersHTML(R):"")+'<p class="small muted">Payment Link sales only (the app\'s links and the DM links). Trials and checkouts from the app\'s own Stripe pages are in the Funnel Command Center.</p></div>'
      +'<div class="lc113-card"><h2>Recent buyers</h2>'+(R?buyersHTML(R):"")+'<p class="small muted">"Signed in" = that e-mail has signed in to the app at least once. Move = the buyer paid with another e-mail than the one they sign in with.</p></div>'
      +'<div class="lc113-card"><h2>Check before you send</h2><ul class="small"><li>The book: upload the PDF and set "The 2000+ Blueprint" to live in Owner &gt; Library before you send the e-book link.</li><li>Stripe: Settings &gt; Public details &gt; Terms of service URL = '+E(HOST)+'/terms.html (the checkbox in the checkout links to it).</li></ul></div></section>';
  }
  /* 9.129.0 (asked by Kyenzo on 24 Dec 2026: "mijn klant zegt dat hij betaald heeft, maar ik zie nog geen betaling"): every payment page of the last
     days as Stripe itself has it (the stripe route owner-pay, read only): paid, refused and why, on its way, still open, left without paying */
  const PST={paid:["Paid","lc113-yes"],free:["Free days started","lc113-yes"],on_its_way:["On its way",""],refused:["Refused","lc113-no"],open:["Page open, not paid",""],left:["Left without paying","lc113-no"]};
  const NODEC=/^(bif|clp|djf|gnf|jpy|kmf|krw|mga|pyg|rwf|ugx|vnd|vuv|xaf|xof|xpf)$/i;
  function money(c,cur){try{return new Intl.NumberFormat("en-GB",{style:"currency",currency:String(cur).toUpperCase()}).format(NODEC.test(cur)?c:c/100)}catch(e){return c/100+" "+cur}}
  function land(c){try{return c?new Intl.DisplayNames(["en"],{type:"region"}).of(c):""}catch(e){return c||""}}
  let P=null,PQ="",PB=false;
  function payRows(rows,q){q=String(q||"").trim().toLowerCase();return(rows||[]).filter(r=>!q||String(r.email).indexOf(q)>=0||(q.length>5&&!r.email&&r.state!=="paid"))}   /* a page that was left has no address: it stays in the list while you search */
  function payHTML(){
    if(PB)return'<p class="muted">Asking Stripe…</p>';if(!P)return'<button type="button" class="btn btn-primary" data-lc113-pay>'+ic("magnifying-glass")+" Look at Stripe now</button>";
    if(!P.ok)return'<p class="lc113-warn">'+(P.reason==="not_owner"?"Sign in with the owner account.":"Stripe did not answer. Try again in a minute.")+'</p><button type="button" class="btn btn-ghost btn-sm" data-lc113-pay>Try again</button>';
    const n=k=>(P.count&&P.count[k])||0,R=payRows(P.rows,PQ);
    return'<p><b>'+n("paid")+" paid</b>"+(n("free")?", "+n("free")+" started free days":"")+", "+n("refused")+" refused, "+n("left")+" left without paying, "+n("open")+" still open in the last "+E(P.days)+" days.</p>"
      +'<label class="lc113-find">Their e-mail address<input class="input" type="email" data-lc113-payq autocapitalize="none" spellcheck="false" placeholder="player@example.com" value="'+E(PQ)+'"></label>'
      +(R.length?'<ul class="lc113-pays">'+R.slice(0,60).map(r=>{const s=PST[r.state]||[r.state,""],w=new Date(r.at).toLocaleString("en-GB",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"});
        return'<li><div><b>'+E(r.email||"No address left")+"</b><small>"+E([w,r.what,r.shown?money(r.shown.cents,r.shown.cur)+" ("+money(r.cents,"eur")+")":money(r.cents,"eur"),land(r.country)].filter(Boolean).join(" · "))+(r.why?"<br>"+E(r.why.charAt(0).toUpperCase()+r.why.slice(1))+".":"")+'</small></div><em class="'+s[1]+'">'+E(s[0])+"</em></li>"}).join("")+"</ul>":'<p class="muted">Nothing with that address. Then no payment reached Stripe.</p>')
      +'<button type="button" class="btn btn-ghost btn-sm" data-lc113-pay>'+ic("rotate")+" Ask again</button>"}
  async function pay(){
    if(PB)return;PB=true;paintPay();let r=null;try{const c=CONFIG.features.supabase,t=await LC26.sync.token();const x=await fetch(String(c.url).replace(/\/+$/,"")+"/functions/v1/stripe/owner-pay",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({token:t||"",days:30})});r=await x.json()}catch(e){r={ok:false,reason:"network"}}
    P=r&&typeof r==="object"?r:{ok:false};PB=false;paintPay()}
  function paintPay(){const b=Q("[data-lc113-paybox]");if(b)b.innerHTML=payHTML()}
  function paint(){const v=Q("[data-lc113-page]");if(v)v.innerHTML=pageHTML()}
  function mount(view){
    view.innerHTML='<div data-lc113-page>'+pageHTML()+"</div>";
    if(owner())load();
    return()=>{};
  }
  async function copy(u){
    try{await navigator.clipboard.writeText(u);say("Copied: "+u,"good")}catch(e){try{prompt("Copy this link",u)}catch(x){}}
  }
  async function move(sessionId,from){
    const to=(prompt("Move this purchase from "+from+" to which e-mail?","")||"").trim().toLowerCase();if(!to)return;
    const r=await rpc("lc113_move_purchase",{p_session:sessionId,p_email:to});
    if(r&&r.status===200&&r.data&&r.data.ok){say("Moved to "+to+". They get it the next time they sign in.","good");load()}
    else say("Could not move it: "+((r&&r.data&&(r.data.error||r.data.message))||"no answer"),"bad");
  }
  async function edit(t,url){
    const nu=(prompt("New Stripe Payment Link for "+TIERS[t]+" (https://buy.stripe.com/…):",url)||"").trim();if(!nu||nu===url)return;
    const r=await rpc("lc113_dm_link_set",{p_tier:t,p_url:nu,p_active:true});
    if(r&&r.status===200&&r.data&&r.data.ok){say("Saved. The DM link now opens the new address.","good");load()}else say("Not saved: "+((r&&r.data&&r.data.error)||"no answer"),"bad");
  }
  function onClick(e){
    const t=e.target;if(!t||!t.closest)return;
    const c=t.closest("[data-lc113-copy]");if(c){copy(c.getAttribute("data-lc113-copy"));return}
    if(t.closest("[data-lc113-reload]")){load();return}
    if(t.closest("[data-lc113-pay]")){pay();return}
    const m=t.closest("[data-lc113-move]");if(m){move(m.getAttribute("data-lc113-move"),m.getAttribute("data-email"));return}
    const ed=t.closest("[data-lc113-edit]");if(ed){edit(ed.getAttribute("data-lc113-edit"),ed.getAttribute("data-url"));return}
    if(t.closest("[data-lc113-signin]")){try{closeSheet()}catch(x){}signIn();return}
    if(t.closest("[data-lc113-again]")){(async()=>{const w=Q("[data-lc113-w]");const k=w&&w.getAttribute("data-lc113-w");const on=await claim(k);if(w)w.innerHTML=welcomeHTML(k,!!sess(),on)})();return}
    if(t.closest("[data-lc113-close]")){try{closeSheet()}catch(x){}}
  }
  function onInput(e){const i=e.target;if(!i||!i.matches||!i.matches("[data-lc113-payq]"))return;PQ=i.value;const p=i.selectionStart;paintPay();const n=Q("[data-lc113-payq]");if(n){n.focus({preventScroll:true});try{n.setSelectionRange(p,p)}catch(x){}}}
  function onChange(e){if(e.target&&e.target.matches&&e.target.matches("[data-lc113-days]"))load()}

  function ownerRow(){
    try{
      const m=Q("#lc49-menu");if(!m||Q("[data-lc113-ownrow]",m)||!owner())return;
      const ref=Q("[data-lc110-ownrow]",m)||Q("[data-lc85-own]",m)||Q("[data-lc73-own]",m)||Q("[data-lc59-admin]",m);if(!ref)return;
      const b=D.createElement("a");b.href="#"+ROUTE;b.className="lc49-mi lc49-tool";b.setAttribute("data-lc113-ownrow","1");
      b.innerHTML="<span><b>DM Sales & Stripe Links</b><small>Copy the Pro / VIP / e-book links, clicks, buyers, revenue</small></span>";
      b.addEventListener("click",()=>{try{const mm=Q("#lc49-menu");if(mm)mm.remove()}catch(x){}});
      ref.insertAdjacentElement("beforebegin",b);
    }catch(e){}
  }
  function css(){
    if(Q("#lc113-css"))return;const s=D.createElement("style");s.id="lc113-css";
    s.textContent=".lc113{display:grid;gap:14px;max-width:900px;margin:0 auto}.lc113 h1{margin:2px 0 0}.lc113-k{margin:0;font-size:12px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:#38bdf8}"
      +".lc113-card{background:#1e293b;border:1px solid #334155;border-radius:14px;padding:14px 16px;display:grid;gap:10px;min-width:0}.lc113-card h2{margin:0;font-size:17px}"
      +".lc113-bar{display:flex;gap:10px;align-items:center;flex-wrap:wrap}.lc113-bar select{min-height:40px;border-radius:10px;background:#0f172a;color:#e2e8f0;border:1px solid #334155;padding:0 8px}"
      +".lc113-links{display:grid;gap:10px}.lc113-link{border:1px solid #334155;border-radius:12px;background:#0f172a;padding:10px 12px;display:grid;gap:8px;min-width:0}.lc113-link small{display:block;color:#94a3b8}"
      +".lc113-url{font-size:12px;color:#7dd3fc;overflow-wrap:anywhere}.lc113-off{font-size:11px;color:#fbbf24;border:1px solid rgba(251,191,36,.4);border-radius:999px;padding:0 6px}"
      +".lc113-scroll{overflow-x:auto}.lc113-tbl{width:100%;border-collapse:collapse;font-size:13.5px}.lc113-tbl th,.lc113-tbl td{padding:6px 8px;border-bottom:1px solid rgba(148,163,184,.2);text-align:left;white-space:nowrap}"
      +".lc113-pays{list-style:none;margin:12px 0;padding:0}.lc113-pays li{display:flex;gap:12px;align-items:center;justify-content:space-between;padding:10px 0;border-top:1px solid #334155}.lc113-pays li>div{min-width:0;display:grid;gap:2px;overflow-wrap:anywhere}.lc113-pays small{color:#94a3b8;line-height:1.45}.lc113-pays em{flex:none;max-width:42%;font-style:normal;font-size:14px;text-align:right;color:#cbd5e1}.lc113-pays em.lc113-yes{color:#4ade80}.lc113-pays em.lc113-no{color:#fbbf24}.lc113-find{display:grid;gap:6px;margin-top:10px;font-weight:600}.lc113-yes{color:#4ade80}.lc113-no{color:#fbbf24}.lc113-warn{color:#fbbf24}.lc113-steps{margin:0;padding-left:20px;display:grid;gap:6px}.lc113-steps a{display:inline-flex;gap:6px;align-items:center;min-height:40px}";
    D.head.appendChild(s);
  }

  /* ---------- wiring ---------- */
  let ret=null;
  function afterRender(r){css();setTimeout(ownerRow,300)}
  function init(){
    try{
      css();D.addEventListener("click",onClick);D.addEventListener("change",onChange);D.addEventListener("input",onInput);
      W.__lcSkip=skip;
      ret=readReturn();
      if(typeof MOUNT!=="undefined"){MOUNT[ROUTE]=mount;try{DOC_TITLES[ROUTE]="DM Sales";ROUTE_TITLES[ROUTE]="DM sales"}catch(e){}}
      try{const lv=LC26.levels,o=lv.minLevel;if(lv&&!lv.__lc113){lv.__lc113=1;lv.minLevel=r=>r===ROUTE?1:o(r)}}catch(e){}
      if(ret)setTimeout(()=>welcome(ret),1800);
      W.addEventListener("lc39-signed-in",()=>{const p=pending();if(p)setTimeout(()=>welcome(p.tier),900)});
      let t=0;new MutationObserver(()=>{if(t)return;t=setTimeout(()=>{t=0;if(Q("#lc49-menu")&&!Q("[data-lc113-ownrow]"))ownerRow()},250)}).observe(D.body,{childList:true});
    }catch(e){console.error("lc113",e)}
  }
  return{init:init,afterRender:afterRender,mount:mount,guide:guide,skip:skip,welcome:welcome,version:VERSION,
    _t:{skips:skips,pending:pending,readReturn:readReturn,welcomeHTML:welcomeHTML,pageHTML:pageHTML,load:load,rep:()=>REP,setRep:r=>{REP=r;paint()}}};
})(); /*@@end lc113*/
