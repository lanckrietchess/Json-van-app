/*@@module lc151*/
const LC151=(()=>{
  "use strict";
  /* LC151 (build 9.116.0, asked by Kyenzo on 19 Dec 2026): business partners with a profit split.
     Owner: #partners-admin (Business dropdown and the Admin menu): make a partner (name, the e-mail of his account, his link code, his share,
     the products, how long per student, an optional fee taken off first), see every partner with students, revenue, his share, paid
     out and the balance; open a partner's dashboard, book a payout, add a student by e-mail, move a student.
     Partner (signed in with that e-mail; lc151_me): the Business menu, the Creator Studio and the Content Studio (his students only),
     and #partner-hub: his links to share (the bio link /l/<code>, the ManyChat link that fills the username, the direct app link), a new
     link, his numbers, his students (name, chess account and rating, plan, paid; no e-mail addresses), the ledger of every payment
     with his share, his payouts and balance, and a message to all or one of his students (in the app's direct messages).
     Everyone: the first source this device ever saw (LC94's lc94-src, or ?partner=) is sent once to lc151_join; when it is a partner's
     code the device is his student, and the account joins that row when they sign in (first touch wins: a later link never moves
     anyone; an account older than 2 days stays Kyenzo's). They get the normal onboarding; once, a short note says whose link they
     came through and what that coach sees. The money side lives on the server (lc151_ledger, the pg_cron job lc151-ledger). */
  const VERSION="9.116.0",W=window,D=document,K="lc151",KME="lc151-me";
  const Q=(s,r)=>(r||D).querySelector(s),QA=(s,r)=>Array.from((r||D).querySelectorAll(s));
  const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const ic=n=>'<i class="fa-solid fa-'+n+'" aria-hidden="true"></i>';
  const ls={get(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
  const route=()=>String(location.hash||"").replace(/^#/,"").split("?")[0].toLowerCase()||"home";
  const toast2=(t,k)=>{try{toast(t,k||"good")}catch(e){}};
  const owner=()=>{try{return !!((typeof LC49!=="undefined"&&LC49.owner())||Admin.active)}catch(e){return false}};
  const sess=()=>{try{return LC26.sync.session()}catch(e){return null}};
  const signed=()=>{const s=sess();return !!(s&&(s.access_token||s.user))};
  const device=()=>{try{return deviceId()}catch(e){return ls.get("lc-hub-device","")||""}};
  const HOST=(typeof window!=="undefined"&&window.__lcSite||"https://lanckrietchesstrainerhub.vercel.app");
  function endpoint(){let u="",k="";try{const c=CONFIG.features.supabase;u=c.url;k=c.anonKey}catch(e){}return/^https:\/\//.test(u||"")&&k?{u:String(u).replace(/\/+$/,""),k:k}:null}
  async function anon(fn,args){const ep=endpoint();if(!ep)return null;
    try{const r=await fetch(ep.u+"/rest/v1/rpc/"+fn,{method:"POST",credentials:"omit",headers:{"Content-Type":"application/json",apikey:ep.k,Authorization:"Bearer "+ep.k},body:JSON.stringify(args||{})});return r.ok?await r.json():null}catch(e){return null}}
  async function rpc(fn,args){try{const t=await LC26.sync.token();if(!t)return null;const r=await LC26.sync.http("/rest/v1/rpc/"+fn,{method:"POST",headers:{Authorization:"Bearer "+t},body:JSON.stringify(args||{})});return r&&r.data}catch(e){return null}}
  const call=(fn,args)=>signed()?rpc(fn,args):anon(fn,args);

  /* ================= pure ================= */
  const eur=c=>{c=Math.round(+c||0);const s=c<0?"−":"";c=Math.abs(c);return s+"€"+(c/100).toFixed(2)};
  const PRODUCTS=[["pro","Pro"],["vip","VIP"],["book","The book"],["tokens","Token packs"],["vault","Review Vault"],["kids","Kids"]];
  const prodName=k=>(PRODUCTS.find(p=>p[0]===k)||[k,k])[1];
  /* the deal in one plain sentence */
  function ruleText(p){
    if(!p)return"";const share=+p.share_pct||0,fee=(+p.fee_pct||0)||(+p.fee_cents||0);
    const prods=(p.products||[]).map(prodName);
    return E(p.name)+" gets "+share+" % of every payment from "+(p.name?"his or her":"their")+" students"
      +(fee?", after a fee of "+(+p.fee_pct?(+p.fee_pct)+" %":"")+(+p.fee_pct&&+p.fee_cents?" + ":"")+(+p.fee_cents?eur(p.fee_cents):""):"")
      +(prods.length?" (" +prods.join(", ")+")":"")
      +(p.months?", for the first "+p.months+" month"+(p.months>1?"s":"")+" after a student joined.":". Every future payment counts too (renewals).");
  }
  const links=code=>({bio:HOST+"/l/"+code,manychat:HOST+"/l/"+code+"/c/{{username}}",app:HOST+"/app.html?src="+code});
  const cleanCode=s=>String(s||"").toLowerCase().replace(/[^a-z0-9-]/g,"").slice(0,24);
  /* the code this device came with: the FIRST source it ever saw (LC94), else ?partner= on the first visit */
  function arrival(search){
    const first=cleanCode(ls.get("lc94-src","")||"");let p="";
    try{p=cleanCode(new URLSearchParams(search==null?location.search:search).get("partner"))}catch(e){}
    if(first)return{code:first,first:true};
    if(p)return{code:p,first:true};
    return null;
  }

  /* ================= state ================= */
  const st=()=>ls.get(K,{})||{},put=o=>{const s=Object.assign(st(),o);ls.set(K,s);return s};
  const me=()=>ls.get(KME,null);
  const isPartner=()=>{const m=me();return !!(m&&m.partner&&m.uid&&signed())};
  async function refreshMe(force){
    if(!signed()){return null}
    const m=me(),uid=(()=>{try{const s=sess();return s&&s.user&&s.user.id||s&&s.email||""}catch(e){return""}})();
    if(!force&&m&&m.uid===uid&&Date.now()-m.at<6*3600e3)return m;
    const r=await rpc("lc151_me",{});if(!r||!r.ok)return m;
    const v={at:Date.now(),uid:uid,partner:r.partner||null,student_of:r.student_of||null};ls.set(KME,v);wrapStudio();paintNotice();return v;
  }
  /* arriving: join once per device and code; after sign-in once more so the account joins the device's row */
  async function join(){
    const a=arrival();if(!a||!a.code||owner())return null;const s=st(),dv=device();if(!dv)return null;
    const key=a.code+(signed()?":u":":d");if(s.tried&&s.tried[key])return null;
    const r=await call("lc151_join",{p_device:dv,p_code:a.code,p_first:a.first});
    if(!r)return null;put({tried:Object.assign({},s.tried||{},{[key]:Date.now()})});
    if(r.ok&&r.joined&&r.partner)put({coach:r.partner});
    paintNotice();return r;
  }
  /* the partner gets the Business menu and the Creator Studio like a business account */
  let WRAPPED=false;
  function wrapStudio(){
    if(WRAPPED)return;try{if(typeof V71==="undefined"||!V71.studio)return}catch(e){return}
    const o=V71.studio,pt=V71.partnerTier;WRAPPED=true;
    V71.studio=function(){const r=o.apply(this,arguments)||{};if(isPartner())r.business=true;return r};
    if(typeof pt==="function")V71.partnerTier=function(){const t=pt.apply(this,arguments);return t||(isPartner()?"high":t)};
    try{const it=Nav5._t.BIZ.sections[0].items;
      if(!it.some(x=>x.href==="#partner-hub"))it.push({href:"#partner-hub",icon:"handshake",label:"Partner dashboard",note:"Your links, your students, your share",when:()=>isPartner()});
      if(!it.some(x=>x.href==="#biz-courses"))it.push({href:"#biz-courses",icon:"graduation-cap",label:"Business Courses",note:"How to grow your chess business with Kyenzo",when:()=>owner()||isPartner()});
      if(!it.some(x=>x.href==="#partners-admin"))it.push({href:"#partners-admin",icon:"briefcase",label:"Business partners (profit split)",note:"Partners, profit split, payouts",when:()=>owner()})}catch(e){}
  }

  /* ================= the student's note (once) ================= */
  function paintNotice(){
    try{
      const s=st(),m=me(),name=(m&&m.student_of&&m.student_of.name)||s.coach;if(!name||s.noted||isPartner()||owner())return;
      if(route()!=="home")return;const v=Q("#view");if(!v||Q("[data-lc151-note]",v))return;
      const el=D.createElement("section");el.setAttribute("data-lc151-note","1");el.className="panel pad";el.style.cssText="margin:10px 0;border:1px solid rgba(56,189,248,.4);border-radius:14px";
      el.innerHTML='<b>'+ic("handshake")+" You came through "+E(name)+"’s link</b><p class=\"small muted\" style=\"margin:.35rem 0 .5rem\">"+E(name)+" is your coach in the app: "+E(name)+" sees your name, your rating, your plan and your progress, and can send you messages. Your training with Kyenzo stays exactly the same.</p><button type=\"button\" class=\"btn btn-ghost\" data-lc151-noted>OK</button>";
      const first=v.firstElementChild;if(first&&first.nextSibling)v.insertBefore(el,first.nextSibling);else v.appendChild(el);
    }catch(e){}
  }

  /* ================= pages ================= */
  const CSS=`.lc151-page{max-width:1180px;margin:0 auto;padding:12px 12px 80px;color:#e2e8f0}.lc151-page h1{font-size:1.35rem;font-weight:800;margin:0 0 .3rem}
.lc151-page h2{font-size:1rem;font-weight:800;margin:0 0 .5rem;display:flex;gap:.45rem;align-items:center}.lc151-page h2 i{color:#38bdf8}
.lc151-card{background:#111c33;border:1px solid #1e293b;border-radius:14px;padding:12px;margin:12px 0}.lc151-note{font-size:.8rem;color:#94a3b8;margin:.3rem 0}
.lc151-kpis{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px}.lc151-kpi{background:#0f172a;border:1px solid #1e293b;border-radius:12px;padding:10px}
.lc151-kpi b{display:block;font-size:1.25rem}.lc151-kpi span{font-size:.75rem;color:#94a3b8}.lc151-kpi.hot{border-color:#38bdf8}.lc151-kpi.hot b{color:#38bdf8}
.lc151-btn{display:inline-flex;align-items:center;gap:.4rem;border:1px solid #334155;background:#1e293b;color:#e2e8f0;border-radius:10px;padding:.45rem .75rem;font-size:.84rem;font-weight:700;cursor:pointer;min-height:38px}
.lc151-btn:hover{border-color:#38bdf8}.lc151-btn.pri{background:#38bdf8;color:#04111f;border-color:#38bdf8}.lc151-btn.sm{padding:.25rem .55rem;min-height:32px;font-size:.76rem}
.lc151-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:.4rem 0}.lc151-grow{flex:1}
.lc151-tbl{width:100%;border-collapse:collapse;font-size:.82rem}.lc151-tbl th{text-align:left;color:#94a3b8;font-weight:700;padding:6px;border-bottom:1px solid #1e293b}
.lc151-tbl td{padding:6px;border-bottom:1px solid #1e293b;vertical-align:top}.lc151-wrap{overflow-x:auto}.lc151-ref{color:#94a3b8;text-decoration:line-through}
.lc151-in{background:#0f172a;border:1px solid #334155;color:#e2e8f0;border-radius:10px;padding:.45rem .55rem;font-size:.85rem;min-height:38px}
.lc151-form{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:8px}.lc151-form label{font-size:.78rem;color:#cbd5e1;display:flex;flex-direction:column;gap:3px}
.lc151-link{display:flex;gap:6px;align-items:center;flex-wrap:wrap;background:#0f172a;border:1px solid #1e293b;border-radius:10px;padding:8px;margin:6px 0}
.lc151-link code{font-size:.78rem;color:#7dd3fc;word-break:break-all;flex:1;min-width:180px}.lc151-pill{font-size:.7rem;border-radius:999px;padding:1px 8px;background:#1e293b;color:#cbd5e1}
.lc151-pill.off{background:rgba(248,113,113,.15);color:#fca5a5}.lc151-chk{display:flex;flex-wrap:wrap;gap:8px}.lc151-chk label{flex-direction:row;align-items:center;gap:6px}`;
  function css(){if(Q("#lc151-css"))return;const s=D.createElement("style");s.id="lc151-css";s.textContent=CSS;D.head.appendChild(s)}
  const kpi=(v,l,hot)=>'<div class="lc151-kpi'+(hot?" hot":"")+'"><b>'+E(v)+"</b><span>"+E(l)+"</span></div>";
  const dt=t=>{try{return t?new Date(t).toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"}):""}catch(e){return""}};
  let DASH=null,LIST=null;
  async function loadDash(slug){const r=await rpc("lc151_dashboard",{p_slug:slug||null});DASH=r&&r.ok?r:{ok:false,error:r&&r.error||"no answer"};return DASH}
  function dashHTML(d){
    if(!d||!d.ok)return'<section class="lc151-page" data-lc151-page><h1>'+ic("handshake")+' Partner dashboard</h1><p class="lc151-note">'+(d&&d.error==="not_found"?"No partner with this code.":"This page is for Kyenzo’s business partners. Sign in with the e-mail your partnership was made with.")+"</p></section>";
    const p=d.partner,t=d.totals||{},L=links(p.slug),adm=!!d.admin;
    const linkRow=(lab,url,note)=>'<div class="lc151-link"><b style="min-width:150px">'+E(lab)+"</b><code>"+E(url)+'</code><button type="button" class="lc151-btn sm" data-lc151-copy="'+E(url)+'">'+ic("copy")+" Copy</button>"+(note?'<span class="lc151-note" style="width:100%">'+E(note)+"</span>":"")+"</div>";
    const otherLinks=(d.links||[]).filter(l=>l.code!==p.slug);
    return'<section class="lc151-page" data-lc151-page data-slug="'+E(p.slug)+'"><div class="lc151-row"><h1>'+ic("handshake")+" "+E(p.name)+"</h1>"+(p.active?"":'<span class="lc151-pill off">paused</span>')+'<span class="lc151-grow"></span>'
      +(adm?'<a class="lc151-btn sm" href="#partners-admin">'+ic("arrow-left")+" All partners</a>":"")+'<a class="lc151-btn sm" href="#content-studio">'+ic("clapperboard")+' Content about my students</a><a class="lc151-btn sm" href="#studio">'+ic("video")+" Creator Studio</a></div>"
      +'<p class="lc151-note">'+ruleText(p)+(adm&&p.email?" · "+E(p.email):"")+"</p>"
      +'<div class="lc151-kpis">'+kpi(t.students||0,"students")+kpi(t.signed_in||0,"signed in")+kpi(t.paying||0,"paying")+kpi(eur(t.revenue_cents),"revenue from them")+kpi(eur(t.share_cents),"your share",true)+kpi(eur(t.month_share_cents),"your share this month")+kpi(eur(t.paid_out_cents),"paid out")+kpi(eur(t.balance_cents),"balance to be paid",true)+"</div>"
      +'<div class="lc151-card"><h2>'+ic("link")+" Your links</h2><p class=\"lc151-note\">Everyone who comes in through one of these links for the first time becomes your student: in your community and in Kyenzo’s, with the normal onboarding. Every payment they make, also later ones, counts for your share.</p>"
      +linkRow("Bio and posts",L.bio,(d.links||[]).filter(l=>l.code===p.slug).map(l=>l.clicks+" clicks · "+l.students+" students").join(""))
      +linkRow("ManyChat",L.manychat,"Fills in their Chess.com username: their free game review starts at once. Replace {{username}} with your ManyChat field.")
      +linkRow("Straight into the app",L.app,"")
      +(typeof LC185!=="undefined"&&!adm?LC185.hubHTML():"")   /* 9.131.0: a link with somebody's username in it */
      +(otherLinks.length?'<p class="lc151-note">Your other links:</p>'+otherLinks.map(l=>linkRow(l.label||l.code,HOST+"/l/"+l.code,l.clicks+" clicks · "+l.students+" students")).join(""):"")
      +'<div class="lc151-row"><input class="lc151-in" data-lc151-newcode placeholder="new-code (a-z, 0-9, -)" maxlength="24" aria-label="New link code"><input class="lc151-in" data-lc151-newlabel placeholder="Where you use it (YouTube, Instagram…)" maxlength="80" aria-label="Where you use it"><button type="button" class="lc151-btn sm pri" data-lc151-newlink>'+ic("plus")+" Make a new link</button></div></div>"
      +'<div class="lc151-card"><h2>'+ic("users")+" Your students ("+(d.students||[]).length+')</h2><div class="lc151-row"><textarea class="lc151-in lc151-grow" data-lc151-msg rows="2" maxlength="1000" placeholder="A message to all your signed-in students (in their direct messages in the app)"></textarea><button type="button" class="lc151-btn sm pri" data-lc151-send>'+ic("paper-plane")+" Send to all</button></div>"
      +'<p class="lc151-note">Twice a day to everyone at most. Guests who did not sign in yet cannot get messages.</p>'
      +((d.students||[]).length?'<div class="lc151-wrap"><table class="lc151-tbl"><thead><tr><th>Name</th><th>Chess</th><th>Plan</th><th>Joined</th><th>Paid</th><th>Last seen</th><th></th></tr></thead><tbody>'+d.students.map(s=>{const c=s.chess||{};
        return"<tr><td>"+E(s.name)+(adm&&s.email?'<br><span class="lc151-note">'+E(s.email)+"</span>":"")+"</td><td>"+(c.user?E(c.user)+" · "+E(c.site==="lichess"?"Lichess":"Chess.com")+(c.rating?"<br>"+E(c.rating)+" Elo"+(c.start&&c.rating>c.start?" (+"+(c.rating-c.start)+")":""):""):'<span class="lc151-note">not linked</span>')+"</td><td>"+E(s.plan)+"</td><td>"+E(dt(s.joined_at))+"</td><td>"+E(eur(s.paid_cents))+"</td><td>"+E(dt(s.last_seen))+"</td><td>"
          +(s.signed_in?'<button type="button" class="lc151-btn sm" data-lc151-one="'+E(s.id)+'" data-name="'+E(s.name)+'">'+ic("comment")+" Message</button>":'<span class="lc151-note">guest</span>')
          +(adm?' <select class="lc151-in" data-lc151-move="'+E(s.id)+'" aria-label="Move this student"><option value="">Move…</option><option value="-">Back to Kyenzo</option>'+((LIST&&LIST.partners)||[]).filter(x=>x.slug!==p.slug).map(x=>'<option value="'+E(x.slug)+'">'+E(x.name)+"</option>").join("")+"</select>":"")+"</td></tr>"}).join("")+"</tbody></table></div>":'<p class="lc151-note">No students yet. Share your link: the first person who comes in through it shows up here.</p>')
      +(adm?'<div class="lc151-row"><input class="lc151-in" data-lc151-addmail type="email" placeholder="Add a student by e-mail" aria-label="Student e-mail"><button type="button" class="lc151-btn sm" data-lc151-add>'+ic("user-plus")+" Add</button></div>":"")+"</div>"
      +'<div class="lc151-card"><h2>'+ic("receipt")+' Payments and your share</h2><div class="lc151-row"><span class="lc151-grow"></span><button type="button" class="lc151-btn sm" data-lc151-csv>'+ic("download")+" Export CSV</button></div>"
      +((d.months||[]).length?'<p class="lc151-note">'+d.months.map(m=>E(m.month)+": "+E(eur(m.share_cents))+" of "+E(eur(m.revenue_cents))).join(" · ")+"</p>":"")
      +((d.ledger||[]).length?'<div class="lc151-wrap"><table class="lc151-tbl"><thead><tr><th>Date</th><th>Student</th><th>Product</th><th>Paid</th><th>Fee</th><th>Your share</th></tr></thead><tbody>'+d.ledger.map(g=>'<tr class="'+(g.status==="refunded"?"lc151-ref":"")+'"><td>'+E(dt(g.at))+"</td><td>"+E(g.student)+"</td><td>"+E(prodName(g.product))+"</td><td>"+E(eur(g.cents))+"</td><td>"+E(eur(g.fee_cents))+"</td><td>"+E(eur(g.share_cents))+" ("+E(+g.share_pct)+" %)"+(g.status==="refunded"?" · refunded":"")+"</td></tr>").join("")+"</tbody></table></div>":'<p class="lc151-note">No payments yet.</p>')+"</div>"
      +'<div class="lc151-card"><h2>'+ic("money-bill-transfer")+" Payouts</h2>"+((d.payouts||[]).length?'<table class="lc151-tbl"><tbody>'+d.payouts.map(o=>"<tr><td>"+E(dt(o.paid_at))+"</td><td>"+E(eur(o.cents))+"</td><td>"+E(o.note)+"</td></tr>").join("")+"</tbody></table>":'<p class="lc151-note">Nothing paid out yet.</p>')
      +(adm?'<div class="lc151-row"><input class="lc151-in" data-lc151-pamount type="number" step="0.01" min="0" placeholder="Amount in €" aria-label="Payout amount"><input class="lc151-in" data-lc151-pnote placeholder="Note (bank transfer, month…)" maxlength="200" aria-label="Payout note"><input class="lc151-in" data-lc151-pdate type="date" aria-label="Paid on"><button type="button" class="lc151-btn sm pri" data-lc151-payout>'+ic("check")+" Book payout</button></div>":"")+"</div></section>";
  }
  async function mountPartner(view){
    css();view.innerHTML='<section class="lc151-page"><p class="lc151-note">Loading…</p></section>';
    if(!signed()){view.innerHTML=dashHTML(null);return()=>{}}
    let slug=null;try{slug=sessionStorage.getItem("lc151-view")||null}catch(e){}
    if(owner()&&!slug){location.hash="#partners-admin";return()=>{}}
    if(owner()&&!LIST)await loadList();
    const d=await loadDash(owner()?slug:null);if(route()==="partner-hub")view.innerHTML=dashHTML(d);return()=>{};
  }
  async function loadList(){const r=await rpc("lc151_partners_list",{});LIST=r&&r.ok?r:{ok:false,error:r&&r.error||"no answer",partners:[]};return LIST}
  function listHTML(L){
    if(!owner())return'<section class="lc151-page" data-lc151-page><p class="lc151-note">This page is Kyenzo’s.</p></section>';
    const P=(L&&L.partners)||[];
    return'<section class="lc151-page" data-lc151-page><h1>'+ic("briefcase")+' Business partners</h1><p class="lc151-note">A partner shares his own links. Everyone who comes in through them for the first time is his student, and every payment of his students is split by his rules. You pay out by hand and book it here.</p>'
      +(L&&L.error?'<p class="lc151-note" style="color:#fcd34d">'+E(L.error==="no answer"?"The partner list could not be read (is the LC151 SQL live?)":L.error)+"</p>":"")
      +(P.length?'<div class="lc151-card lc151-wrap"><table class="lc151-tbl"><thead><tr><th>Partner</th><th>Deal</th><th>Students</th><th>Revenue</th><th>Their share</th><th>Balance</th><th></th></tr></thead><tbody>'+P.map(p=>{const t=p.totals||{};
        return"<tr><td><b>"+E(p.name)+'</b><br><span class="lc151-note">'+E(p.email)+" · /l/"+E(p.slug)+"</span>"+(p.active?"":' <span class="lc151-pill off">paused</span>')+"</td><td>"+E(p.share_pct)+" %"+(p.months?" · "+p.months+" months":" · all future payments")+"</td><td>"+E(t.students||0)+" ("+E(t.paying||0)+" paying)</td><td>"+E(eur(t.revenue_cents))+"</td><td>"+E(eur(t.share_cents))+"</td><td><b>"+E(eur(t.balance_cents))+"</b></td><td>"
          +'<button type="button" class="lc151-btn sm pri" data-lc151-open="'+E(p.slug)+'">Open</button> <button type="button" class="lc151-btn sm" data-lc151-edit="'+E(p.slug)+'">Edit</button></td></tr>'}).join("")+"</tbody></table></div>":'<p class="lc151-note">No partners yet.</p>')
      +'<div class="lc151-card" data-lc151-formbox><h2>'+ic("user-plus")+' <span data-lc151-ftitle>New partner</span></h2><div class="lc151-form">'
      +'<label>Name<input class="lc151-in" data-f="name" maxlength="60" placeholder="Coach Pete"></label>'
      +'<label>E-mail of their account<input class="lc151-in" data-f="email" type="email" placeholder="pete@…"></label>'
      +'<label>Link code (a-z, 0-9, -)<input class="lc151-in" data-f="slug" maxlength="24" placeholder="pete"></label>'
      +'<label>Their share in %<input class="lc151-in" data-f="share_pct" type="number" min="0" max="100" step="0.5" value="50"></label>'
      +'<label>Months per student (empty = every future payment)<input class="lc151-in" data-f="months" type="number" min="1" max="120" placeholder="empty"></label>'
      +'<label>Fee off first, % (payment costs)<input class="lc151-in" data-f="fee_pct" type="number" min="0" max="20" step="0.1" value="0"></label>'
      +'<label>Fee off first, € per payment<input class="lc151-in" data-f="fee_eur" type="number" min="0" max="5" step="0.01" value="0"></label>'
      +'<label>Note (for you)<input class="lc151-in" data-f="note" maxlength="500"></label></div>'
      +'<p class="lc151-note">Products in the split:</p><div class="lc151-chk">'+PRODUCTS.map(x=>'<label><input type="checkbox" data-prod="'+x[0]+'" checked> '+E(x[1])+"</label>").join("")+'<label><input type="checkbox" data-f="active" checked> Active</label></div>'
      +'<div class="lc151-row"><button type="button" class="lc151-btn pri" data-lc151-save>'+ic("check")+' Save partner</button><span class="lc151-note">Saving makes the link /l/&lt;code&gt;, the partner’s community and the analytics row. The partner signs in with this e-mail to see the dashboard.</span></div></div></section>';
  }
  async function mountList(view){css();view.innerHTML='<section class="lc151-page"><p class="lc151-note">Loading…</p></section>';if(!owner()){view.innerHTML=listHTML(null);return()=>{}}
    const L=await loadList();if(route()==="partners-admin"){view.innerHTML=listHTML(L);paintData(view)}return()=>{}}
  /* ===== 9.121.0 (LC154): data per level for the admin: Overall / My data / one partner (his hub) ===== */
  async function paintData(view,sel){
    const pg=Q("[data-lc151-page]",view);if(!pg||!owner())return;let box=Q("[data-lc154-data]",pg);
    if(!box){box=D.createElement("div");box.className="lc151-card";box.setAttribute("data-lc154-data","");const h=Q("h1",pg);if(h)h.after(box);else pg.prepend(box)}
    const r=await rpc("lc154_data",{p_days:30});if(!r||!r.ok){box.innerHTML='<p class="lc151-note">Data: '+E(r&&r.error||"no answer (is the LC154 SQL live?)")+"</p>";return}
    sel=sel||box.getAttribute("data-sel")||"overall";box.setAttribute("data-sel",sel);
    const P=r.partners||[],x=sel==="mine"?r.mine:r.overall;
    box.innerHTML='<p><b>'+ic("chart-line")+' Data · last 30 days</b> <select data-lc154-sel aria-label="Data level"><option value="overall"'+(sel==="overall"?" selected":"")+'>Overall</option><option value="mine"'+(sel==="mine"?" selected":"")+'>My data</option>'
      +P.map(p=>'<option value="p:'+E(p.slug)+'">Partner · '+E(p.name||p.slug)+"</option>").join("")+"</select></p>"
      +"<p>"+(sel==="mine"?"Payments not made by a partner's student":"Every payment")+": <b>"+(+x.payments||0)+"</b> · revenue <b>"+eur(x.cents)+"</b></p>"
      +(sel==="overall"&&P.length?'<ul class="lc151-note">'+P.map(p=>"<li>"+E(p.name||p.slug)+": "+(+p.students||0)+" students, "+(+p.payments||0)+" payments, "+eur(p.cents)+" (their share "+eur(p.share_cents)+")</li>").join("")+"</ul>":"");
  }
  function fillForm(p){const f=Q("[data-lc151-formbox]");if(!f||!p)return;const set=(k,v)=>{const i=Q('[data-f="'+k+'"]',f);if(i){if(i.type==="checkbox")i.checked=!!v;else i.value=v==null?"":v}};
    set("name",p.name);set("email",p.email);set("slug",p.slug);set("share_pct",+p.share_pct);set("months",p.months||"");set("fee_pct",+p.fee_pct);set("fee_eur",((+p.fee_cents||0)/100).toFixed(2));set("note",p.note||"");set("active",p.active);
    QA("[data-prod]",f).forEach(c=>{c.checked=(p.products||[]).indexOf(c.getAttribute("data-prod"))>=0});const s=Q('[data-f="slug"]',f);if(s)s.readOnly=true;const t=Q("[data-lc151-ftitle]",f);if(t)t.textContent="Edit "+p.name;try{f.scrollIntoView({behavior:"smooth"})}catch(e){}}
  function formData(){const f=Q("[data-lc151-formbox]");const v=k=>{const i=Q('[data-f="'+k+'"]',f);return i?(i.type==="checkbox"?i.checked:i.value):""};
    return{name:v("name").trim(),email:v("email").trim(),slug:cleanCode(v("slug")),share_pct:+v("share_pct")||0,months:+v("months")||null,fee_pct:+v("fee_pct")||0,fee_cents:Math.round((+v("fee_eur")||0)*100),note:v("note"),active:!!v("active"),
      products:QA("[data-prod]",f).filter(c=>c.checked).map(c=>c.getAttribute("data-prod"))}}
  const ERR={slug:"Use 2 to 24 letters, digits or -.",email:"That e-mail does not look right.",name:"Give a name.",code_taken:"That code is already a link of someone else.",email_taken:"Another partner has that e-mail.",bad_input:"Check the numbers.",slow_down:"That is the limit for today.",length:"Write 2 to 1000 characters.",not_found:"Not found.",already:"Already someone’s student."};
  async function onClick(e){
    const t=e.target.closest&&e.target.closest("button,select");if(!t||!t.closest("[data-lc151-page],[data-lc151-note]"))return;const a=n=>t.hasAttribute(n),v=n=>t.getAttribute(n);
    if(await coursesClick(t))return;
    if(a("data-lc151-noted")){put({noted:Date.now()});const n=t.closest("[data-lc151-note]");if(n)n.remove();return}
    if(a("data-lc151-copy")){try{await navigator.clipboard.writeText(v("data-lc151-copy"));toast2("Copied.")}catch(x){toast2("Copy it by hand: "+v("data-lc151-copy"),"info")}return}
    if(a("data-lc151-open")){try{sessionStorage.setItem("lc151-view",v("data-lc151-open"))}catch(x){}location.hash="#partner-hub";return}
    if(a("data-lc151-edit")){fillForm(((LIST&&LIST.partners)||[]).find(p=>p.slug===v("data-lc151-edit")));return}
    if(a("data-lc151-save")){const d=formData();t.disabled=true;const r=await rpc("lc151_partner_save",{p:d});t.disabled=false;
      if(r&&r.ok){toast2(r.created?"Partner saved: their link is /l/"+r.slug:"Partner updated.");const L=await loadList();const v2=Q("#view");if(v2&&route()==="partners-admin")v2.innerHTML=listHTML(L)}else toast2(ERR[r&&r.error]||"That did not work: "+(r&&r.error||"no answer"),"warn");return}
    const page=t.closest("[data-lc151-page]"),slug=page&&page.getAttribute("data-slug");
    const reload=async()=>{const d=await loadDash(owner()?slug:null);const v2=Q("#view");if(v2&&route()==="partner-hub")v2.innerHTML=dashHTML(d)};
    if(a("data-lc151-send")||a("data-lc151-one")){
      let body="",ids=null;if(a("data-lc151-one")){body=W.prompt("Your message to "+v("data-name")+":","")||"";ids=[+v("data-lc151-one")]}else body=(Q("[data-lc151-msg]")||{}).value||"";
      if(body.trim().length<2){toast2("Write your message first.","info");return}
      const r=await rpc("lc151_message",{p_slug:slug,p_ids:ids,p_body:body.trim()});
      if(r&&r.ok){toast2("Sent to "+r.sent+" student"+(r.sent===1?"":"s")+(r.guests?" ("+r.guests+" guests cannot get messages yet)":"")+".");const m=Q("[data-lc151-msg]");if(m&&!ids)m.value=""}else toast2(ERR[r&&r.error]||"Not sent: "+(r&&r.error||"no answer"),"warn");return}
    if(a("data-lc151-newlink")){const c=cleanCode((Q("[data-lc151-newcode]")||{}).value),lab=((Q("[data-lc151-newlabel]")||{}).value||"").trim();
      if(c.length<2){toast2(ERR.slug,"info");return}
      const r=await rpc("lc73_link_save",{p:{code:c,label:lab,platform:"partner",dest:"/",partner_email:owner()&&DASH&&DASH.partner?DASH.partner.email:undefined}});
      if(r&&r.ok){try{await navigator.clipboard.writeText(HOST+"/l/"+c)}catch(x){}toast2("Link ready and copied: "+HOST+"/l/"+c);reload()}else toast2(r&&r.error==="taken"?ERR.code_taken:"Not saved: "+(r&&r.error||"no answer"),"warn");return}
    if(a("data-lc151-payout")){const am=Math.round((+(Q("[data-lc151-pamount]")||{}).value||0)*100);if(!am){toast2("Fill in the amount.","info");return}
      const r=await rpc("lc151_payout_add",{p_slug:slug,p_cents:am,p_note:(Q("[data-lc151-pnote]")||{}).value||"",p_paid_at:(Q("[data-lc151-pdate]")||{}).value||null});
      if(r&&r.ok){toast2("Payout booked.");reload()}else toast2("Not booked: "+(r&&r.error||"no answer"),"warn");return}
    if(a("data-lc151-add")){const em=((Q("[data-lc151-addmail]")||{}).value||"").trim();const r=await rpc("lc151_student_add",{p_slug:slug,p_email:em});
      if(r&&r.ok){toast2("Student added.");reload()}else toast2(ERR[r&&r.error]||"Not added: "+(r&&r.error||"no answer"),"warn");return}
    if(a("data-lc151-csv")){csv();return}
  }
  async function onChange(e){
    const t=e.target;
    if(t&&t.hasAttribute&&t.hasAttribute("data-lc154-sel")){const v=t.value;if(v.indexOf("p:")===0){try{sessionStorage.setItem("lc151-view",v.slice(2))}catch(x){}location.hash="#partner-hub";return}paintData(Q("#view"),v);return}if(!t||!t.hasAttribute||!t.hasAttribute("data-lc151-move")||!t.value)return;const page=t.closest("[data-lc151-page]"),slug=page&&page.getAttribute("data-slug");
    const to=t.value==="-"?null:t.value;if(!W.confirm(to?"Move this student to "+t.options[t.selectedIndex].text+"? Payments already booked stay where they are.":"Make this student Kyenzo’s again? Payments already booked stay where they are."))return;
    const r=await rpc("lc151_student_move",{p_id:+t.getAttribute("data-lc151-move"),p_slug:to});
    if(r&&r.ok){toast2("Moved.");const d=await loadDash(slug);const v2=Q("#view");if(v2&&route()==="partner-hub")v2.innerHTML=dashHTML(d)}else toast2("Not moved.","warn");
  }
  function csv(){
    const d=DASH;if(!d||!d.ok)return;const rows=[["date","student","product","paid_eur","fee_eur","share_pct","share_eur","status"]].concat((d.ledger||[]).map(g=>[String(g.at||"").slice(0,10),g.student,g.product,(g.cents/100).toFixed(2),(g.fee_cents/100).toFixed(2),g.share_pct,(g.share_cents/100).toFixed(2),g.status]));
    const s=rows.map(r=>r.map(x=>'"'+String(x==null?"":x).replace(/"/g,'""')+'"').join(",")).join("\n");
    try{const a=D.createElement("a");a.href=URL.createObjectURL(new Blob([s],{type:"text/csv"}));a.download="partner-"+(d.partner.slug)+"-ledger.csv";D.body.appendChild(a);a.click();a.remove()}catch(e){}
  }

  /* ===== 9.121.0 (LC154): Business Courses (admin edits, partners read + tick done) ===== */
  async function mountCourses(view){
    css();view.innerHTML='<section class="lc151-page" data-lc151-page data-lc154-page><p class="lc151-note">Loading…</p></section>';
    const r=await rpc("lc154_courses",{});const pg=Q("[data-lc154-page]",view);if(!pg)return;
    if(!r||!r.ok){pg.innerHTML='<h1>'+ic("graduation-cap")+' Business Courses</h1><p class="lc151-note">'+(r&&r.error==="forbidden"?"For business partners.":"Could not load the courses.")+"</p>";return}
    const adm=!!r.admin,C=r.courses||[],safe=u=>/^(https:\/\/|#[a-z0-9-]+$)/.test(u||"")?u:"";
    pg.innerHTML='<h1>'+ic("graduation-cap")+' Business Courses</h1>'
      +(adm?'<div class="lc151-card" data-lc154-form><input data-c="id" type="hidden"><p><input data-c="title" placeholder="Title" maxlength="140"></p><p><input data-c="descr" placeholder="Short description" maxlength="600"></p><p><input data-c="url" placeholder="Video / link (https://… or #page)"></p><p><textarea data-c="body" rows="3" placeholder="Text (optional)" maxlength="8000"></textarea></p><p><input data-c="sort" type="number" placeholder="Order" value="100"> <button class="lc151-btn" data-lc154-save>Save course</button></p></div>':"")
      +(C.length?C.map(c=>'<div class="lc151-card" data-id="'+c.id+'"><p><b>'+E(c.title)+"</b>"+(c.done?" ✓":"")+'</p><p class="lc151-note">'+E(c.descr)+"</p>"+(c.body?"<p>"+E(c.body).replace(/\n/g,"<br>")+"</p>":"")
        +'<p>'+(safe(c.url)?'<a class="lc151-btn sm" href="'+E(safe(c.url))+'"'+(c.url[0]==="#"?"":' target="_blank" rel="noopener"')+">"+ic("play")+" Open</a> ":"")
        +'<button class="lc151-btn sm" data-lc154-done="'+(c.done?0:1)+'">'+(c.done?"Mark not done":"Mark done")+"</button>"
        +(adm?' <button class="lc151-btn sm" data-lc154-edit>Edit</button> <button class="lc151-btn sm" data-lc154-del>Delete</button> <span class="lc151-note">'+(+c.done_n||0)+" done</span>":"")+"</p></div>").join("")
        :'<p class="lc151-note">No courses yet.</p>');
    pg._c=C;
  }
  async function coursesClick(t){
    const pg=t.closest("[data-lc154-page]");if(!pg)return false;const card=t.closest("[data-id]"),id=card?+card.getAttribute("data-id"):0;
    if(t.hasAttribute("data-lc154-done")){await rpc("lc154_done_set",{p_id:id,p_on:t.getAttribute("data-lc154-done")==="1"});mountCourses(Q("#view"));return true}
    if(t.hasAttribute("data-lc154-del")){if(!W.confirm("Delete this course?"))return true;await rpc("lc154_course_delete",{p_id:id});mountCourses(Q("#view"));return true}
    if(t.hasAttribute("data-lc154-edit")){const c=(pg._c||[]).find(x=>x.id===id),f=Q("[data-lc154-form]",pg);if(c&&f)["id","title","descr","url","body","sort"].forEach(k=>{const i=Q('[data-c="'+k+'"]',f);if(i)i.value=c[k]==null?"":c[k]});return true}
    if(t.hasAttribute("data-lc154-save")){const f=Q("[data-lc154-form]",pg),p={};["id","title","descr","url","body","sort"].forEach(k=>{const i=Q('[data-c="'+k+'"]',f);p[k]=i?i.value:""});
      const r=await rpc("lc154_course_save",{p:p});if(r&&r.ok){toast2("Course saved.");mountCourses(Q("#view"))}else toast2("Not saved: "+(r&&r.error||"no answer"),"warn");return true}
    return false;
  }
  /* the partner's "My Business Data" pill, where the owner has his Admin pill (RolePanel) */
  function paintPill(){
    let el=Q("#lc151-mbd");const on=isPartner()&&!owner();
    if(!on){if(el)el.remove();return}
    if(!el){el=D.createElement("div");el.id="lc151-mbd";el.className="rp";el.innerHTML='<a class="rp-pill" href="#partner-hub">'+ic("chart-line")+"<span>My Business Data</span></a>";D.body.appendChild(el)}
    try{const tb=Q("#topbar");el.style.setProperty("--rp-top",(tb?Math.round(tb.getBoundingClientRect().bottom):64)+8+"px")}catch(e){}
  }
  function init(){
    try{if(typeof MOUNT!=="undefined"){MOUNT["biz-courses"]=v=>{mountCourses(v);return()=>{}};MOUNT["partner-hub"]=v=>{mountPartner(v);return()=>{}};MOUNT["partners-admin"]=v=>{mountList(v);return()=>{}}}}catch(e){}
    D.addEventListener("click",onClick);D.addEventListener("change",onChange);
    wrapStudio();
    W.addEventListener("lc39-signed-in",()=>{setTimeout(()=>{refreshMe(true);join()},800)});
    setTimeout(()=>{join();refreshMe()},2500);
  }
  function afterRender(){try{wrapStudio();paintNotice();paintPill()}catch(e){}}
  return{init:init,afterRender:afterRender,version:VERSION,isPartner:isPartner,refreshMe:refreshMe,join:join,
    _t:{ruleText:ruleText,links:links,eur:eur,arrival:arrival,cleanCode:cleanCode,dashHTML:dashHTML,listHTML:listHTML,st:st,me:me}};
})();
/*@@end lc151*/
