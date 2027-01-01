/*@@module lc128*/
const LC128=(()=>{
  "use strict";
  /* LC128 (build 9.94.0): the money side, honest and clear.
     1. The price as a week: next to the yearly Pro price as a month (e.g. EUR 16.63) always the week (EUR 3.83) and a private coach's
        hour (EUR 80), plus "Raw engine data vs your personal GPS" on #upgrades and #vip (what Chess.com's review gives, what the app adds).
        The same argument is a quick reply in the Social Media Manager (LC122).
     2. The Review Vault (#review-vault): Kyenzo's categorised VIP game reviews (video + game), one payment of EUR 60 (stripe route
        "vault", the digital-content consent box), included for VIP members. Titles and summaries for everyone, the videos and games
        for access only (rv_list on the server). Owner: add / edit / hide reviews, give access by e-mail.
     3. #vip: what VIP adds to Pro, the price, the Vault included; a "For clubs and coaches" section (group price, partner link, a
        Business account).
     4. Before Manage subscription (LC73's portal button): one question "Why do you want to stop?" with the alternative that fits the
        reason (yearly instead of monthly, the 3-session schedule, a free game review by Kyenzo, help in the coach chat); the answer is
        stored (lc128_churn_note) and the portal opens anyway when they continue.
     5. Gift a Friend in sight: a row on Home and on top of #upgrades (LC85's gift sheet).
     SQL: sql/20261208100000_lc126_funnel_dm_vault.sql. Suite: python tests/run.py r994; node tests/vault_stripe.test.mjs. */
  const VERSION="9.94.0";
  const D=document,Q=(s,r)=>(r||D).querySelector(s),QA=(s,r)=>Array.from((r||D).querySelectorAll(s));
  const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const ic=n=>{try{return icon(n)}catch(e){return""}};
  const say=(m,k)=>{try{toast(m,k||"")}catch(e){}};
  const ls={get:(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
  const route=()=>{let h="";try{h=decodeURIComponent(String(location.hash||"").replace(/^#/,"")).toLowerCase()}catch(e){h=""}return h.split(/[\/?&]/)[0]};
  const owner=()=>{try{return !!(LC49.owner()||Admin.active)}catch(e){return false}};
  const sess=()=>{try{return LC26.sync.session()}catch(e){return null}};
  const email=()=>{try{const s=sess();return s&&s.email||""}catch(e){return""}};
  async function tok(){try{return await LC26.sync.token()}catch(e){return""}}
  async function rpc(fn,args){
    try{const t=await tok();if(!t){const ep=endpoint();if(!ep)return{status:0,data:null};const r=await fetch(ep.u+"/rest/v1/rpc/"+fn,{method:"POST",credentials:"omit",headers:{"Content-Type":"application/json",apikey:ep.k,Authorization:"Bearer "+ep.k},body:JSON.stringify(args||{})});return{status:r.status,data:r.ok?await r.json():null}}
      return await LC26.sync.http("/rest/v1/rpc/"+fn,{method:"POST",headers:{Authorization:"Bearer "+t},body:JSON.stringify(args||{})})}catch(e){return{status:0,data:null}}
  }
  function endpoint(){let u="",k="";try{const c=CONFIG.features.supabase;u=c.url;k=c.anonKey}catch(e){}return/^https:\/\//.test(u||"")&&k?{u:String(u).replace(/\/+$/,""),k:k}:null}
  const eur=c=>{c=Math.round(+c||0);return"€"+(c%100===0?String(c/100):(c/100).toFixed(2))};
  const tier=()=>{try{if(typeof License!=="undefined"&&License.tier)return +License.tier()||0}catch(e){}try{return App.isPro&&App.isPro()?2:0}catch(e){return 0}};
  const CONSENT_V="w3-2026-12-24";
  const VAULT_TXT="I want access to The Review Vault to start right away. I pay once; there is no subscription. I understand that my 14-day right of withdrawal ends once access starts.";

  /* ---------- 1. the price as a week (pure) ---------- */
  const COACH_HOUR=8000;
  function anchor(yearlyCents){const y=Math.round(+yearlyCents||19950);return{year:y,month:Math.round(y/12),week:Math.round(y/52),coach:COACH_HOUR,weeksPerCoachHour:Math.round(COACH_HOUR/(y/52)*10)/10}}
  async function yearly(){
    try{const p=await Promise.race([LC34._t.pricing(),new Promise(r=>setTimeout(()=>r(null),2000))]);if(p&&p.ok&&Array.isArray(p.yearly)){const t=p.tranche||4;return +p.yearly[t-1]||+p.base||19950}}catch(e){}
    return 19950;
  }
  function anchorHTML(a){
    return'<div class="lc128-anchor" data-lc128-anchor><div><b>'+eur(a.month)+'</b><small>a month, billed yearly</small></div><div class="is-main"><b>'+eur(a.week)+'</b><small>a week</small></div><div class="is-off"><b>'+eur(a.coach)+'</b><small>one hour of private coaching</small></div></div>'
      +'<p class="small muted lc128-note">A whole year of Pro costs less than three hours with a private coach, and it looks at every game you play.</p>';
  }
  const GPS=[["Which move was best","✓","✓"],["Why you keep making that mistake","–","✓ your Working Points"],["What to train this week","–","✓ one lesson for your biggest leak"],["A schedule that fits your week","–","✓ 3 short sessions"],["Your own mistakes as puzzles","–","✓ My Mistakes"],["Your opening course, where you left it","–","✓ the exact move"],["A coach who reads your messages","–","✓ Kyenzo, in the app"]];
  function gpsHTML(){
    return'<section class="panel lc128-gps" data-lc128-gps><h2>'+ic("route")+' Raw engine data vs your personal GPS</h2><p class="small">A game review on Chess.com tells you <b>what</b> went wrong. The app tells you <b>why</b> it keeps happening and <b>what to do about it</b>.</p>'
      +'<table><thead><tr><th></th><th>Engine review</th><th>The app</th></tr></thead><tbody>'+GPS.map(r=>"<tr><td>"+E(r[0])+"</td><td>"+E(r[1])+"</td><td><b>"+E(r[2])+"</b></td></tr>").join("")+"</tbody></table></section>";
  }
  function giftHTML(){return'<div class="panel lc128-gift" data-lc128-gift><div><b>'+ic("gift")+' Gift a Friend</b><small>A month of Pro or lifetime access, as a surprise. You get a card to send or print, and their time only starts when they open it.</small></div><button type="button" class="btn btn-gold btn-sm" data-lc128="gift">Gift Pro</button></div>'}
  async function paintUpgrades(){
    const v=Q("#view");if(!v||route()!=="upgrades")return;
    if(!Q("[data-lc128-gift]",v)){const g=D.createElement("div");g.innerHTML=giftHTML();v.insertBefore(g.firstChild,v.firstChild)}
    if(!Q("[data-lc128-up]",v)){
      const a=anchor(await yearly());if(route()!=="upgrades"||Q("[data-lc128-up]",v))return;
      const box=D.createElement("section");box.className="section";box.setAttribute("data-lc128-up","");
      let yr=false;try{const k=LC173.kind();yr=k==="back"||k==="member"}catch(e){}   /* 9.129.0: the year only after the first month */
      box.innerHTML=(yr?'<div class="panel lc128-pricebox"><p class="lc128-k">'+ic("tag")+" Pro, honestly priced</p>"+anchorHTML(a)+'<div class="btn-row"><a class="btn btn-ghost btn-sm" href="#vip">'+ic("crown")+' What VIP adds</a><a class="btn btn-ghost btn-sm" href="#review-vault">'+ic("film")+" The Review Vault</a></div></div>":"")+gpsHTML();
      const g=Q("[data-lc128-gift]",v);if(g&&g.nextSibling)v.insertBefore(box,g.nextSibling);else v.appendChild(box);
    }
  }
  function paintHome(){
    const v=Q("#view");if(!v||route()!=="home"||Q("[data-lc128-homegift]",v)||tier()<0)return;
    const after=Q("[data-lc126-home]",v)||Q("[data-lc106-home]",v)||Q("#lc88",v);
    const b=D.createElement("section");b.className="section";b.setAttribute("data-lc128-homegift","");b.style.marginBottom="12px";b.innerHTML=giftHTML();
    if(after&&after.parentNode===v)v.insertBefore(b,after.nextSibling);else v.appendChild(b);
  }

  /* ---------- 3. #vip ---------- */
  function vipHTML(a){
    let f=[];try{f=((LC90._t.DEF||{}).vip_features||[]).filter(x=>x.on).map(x=>x.t)}catch(e){f=[]}
    let price="€299.50",pm="€24.96";try{const d=LC90._t.DEF||{};price=d.vip_price_yearly||price;pm=d.vip_price_month_equiv||pm}catch(e){}
    return'<section class="lc128" data-lc128-vip><h1>'+ic("crown")+' VIP</h1><p>Everything in Pro, plus Kyenzo closer by.</p>'
      +'<div class="panel lc128-card"><p class="lc128-k">What VIP adds</p><ul>'+f.map(x=>"<li>"+E(x)+"</li>").join("")+"<li><b>The Review Vault included</b>"+(vaultEmpty()?" as soon as it opens: the first reviews are being recorded":": every categorised VIP game review, video and game")+"</li></ul>"
      +'<p><b>'+E(price)+"</b> a year <span class=\"muted small\">(about "+E(pm)+' a month)</span></p><div class="btn-row"><button type="button" class="btn btn-gold" data-lc128="vip">Become VIP</button><a class="btn btn-ghost" href="#upgrades">Compare with Pro</a></div></div>'
      +gpsHTML()
      +'<section class="panel lc128-card" data-lc128-b2b><p class="lc128-k">'+ic("people-group")+' For clubs and coaches</p><h2>Bring the app to your club</h2><ul><li>A group price for your members</li><li>Your own partner link: you earn a share of every subscription it brings</li><li>A Business account with the Social Media Manager for your club’s Instagram</li></ul><div class="btn-row"><a class="btn btn-primary btn-sm" href="#coach-chat" data-lc128="b2b">Ask Kyenzo about a club offer</a></div><p class="small muted">Tell him the club’s name and how many members play online.</p></section></section>';
  }
  function mountVip(v){v.innerHTML=vipHTML();if(!RV)loadVault().then(()=>{if(route()==="vip"&&vaultEmpty()&&v.isConnected)v.innerHTML=vipHTML()}).catch(()=>{});return null}

  /* ---------- 2. #review-vault ---------- */
  let RV=null;
  /* 9.126.0: nothing in it = nothing to sell. The page asked EUR 60 for an empty Vault */
  const vaultEmpty=()=>!!(RV&&RV.ok!==false&&!(RV.items||[]).length);
  async function loadVault(){const r=await rpc("rv_list",{});RV=r&&r.data||{ok:false};return RV}
  function vaultHTML(){
    const d=RV;let h='<section class="lc128" data-lc128-vault><h1>'+ic("film")+' The Review Vault</h1><p>Kyenzo’s VIP game reviews, sorted by theme: the mistake, the plan he shows, the game.</p>';
    if(!d)return h+'<p class="muted">Loading…</p></section>';
    if(d.ok===false)return h+'<p class="muted">The Vault opens soon.</p></section>';
    const items=d.items||[],cats=Array.from(new Set(items.map(x=>x.category))).sort(),pick=ls.get("lc128-cat","");
    if(!d.access&&!items.length)return h+'<div class="panel lc128-card" data-lc128-soon><p class="lc128-k">'+ic("film")+' Opens soon</p><p><b>The first reviews are being recorded.</b> You can get the Vault as soon as they are in. VIP members have it included.</p><p>Your own games are reviewed right now, for free: the move that lost the game, the better move and the rule for the next one.</p><div class="btn-row"><a class="btn btn-primary" href="#trim">Review my last game</a></div></div></section>';
    if(!d.access)h+='<div class="panel lc128-card lc128-buy" data-lc128-buy><p class="lc128-k">'+ic("lock")+' One payment, no subscription</p><p><b>€60</b> for every review in the Vault, including the ones Kyenzo adds later. VIP members have it included.</p>'
      +(sess()?'<label class="lc128-check"><input type="checkbox" data-lc128-ok> <span data-lc128-ctext>'+E(VAULT_TXT)+'</span></label><div class="btn-row"><button type="button" class="btn btn-gold" data-lc128="vault-buy" disabled>Get the Vault · €60</button><a class="btn btn-ghost" href="#vip">Or VIP</a></div><p class="small muted lc128-msg" data-lc128-vmsg></p>':'<p class="small">Sign in first: access goes to your e-mail address.</p><a class="btn btn-primary btn-sm" href="#account">Sign in</a>')+"</div>";
    else h+='<p class="small lc128-ok">'+ic("check")+" "+(d.why==="vip"?"Included with your VIP membership.":d.why==="owner"?"Owner view: everything is open.":"Yours: thank you!")+"</p>";
    if(cats.length>1)h+='<div class="lc128-cats"><button type="button" class="'+(pick?"":"is-on")+'" data-lc128-cat="">All</button>'+cats.map(c=>'<button type="button" class="'+(pick===c?"is-on":"")+'" data-lc128-cat="'+E(c)+'">'+E(c)+"</button>").join("")+"</div>";
    const L=items.filter(x=>!pick||x.category===pick);
    h+=L.length?'<div class="lc128-grid">'+L.map(x=>'<article class="panel lc128-rv"><small class="muted">'+E(x.category)+(x.level?" · "+E(x.level):"")+"</small><b>"+E(x.title)+"</b>"+(x.summary?"<p class=\"small\">"+E(x.summary)+"</p>":"")
      +(d.access?'<div class="btn-row">'+(x.video_url?'<a class="btn btn-primary btn-sm" href="'+E(x.video_url)+'" target="_blank" rel="noopener">'+ic("play")+" Watch</a>":"")+(x.pgn?'<button type="button" class="btn btn-ghost btn-sm" data-lc128-game="'+x.id+'">Open the game</button>':"")+"</div>":'<p class="small muted">'+ic("lock")+(x.has_video?" Video":"")+(x.has_game?" + game":"")+"</p>")+"</article>").join("")+"</div>":'<p class="muted">Kyenzo is adding the first reviews.</p>';
    if(owner())h+=ownerHTML();
    return h+"</section>";
  }
  function ownerHTML(){
    return'<details class="panel lc128-card" data-lc128-own><summary><b>Owner: add a review</b></summary><form class="lc128-form" data-lc128-rvform><input name="title" placeholder="Title" required maxlength="140"><input name="category" placeholder="Category (Endgames, Openings, Tactics…)" maxlength="40"><input name="level" placeholder="Rating band, e.g. 1200-1600" maxlength="30"><textarea name="summary" rows="2" placeholder="What the review teaches"></textarea><input name="video_url" placeholder="Video address (https)"><textarea name="pgn" rows="2" placeholder="PGN of the game (optional)"></textarea><button class="btn btn-primary btn-sm" type="submit">Save the review</button></form>'
      +'<form class="lc128-form" data-lc128-grant><input name="email" type="email" placeholder="Give access to an e-mail"><button class="btn btn-ghost btn-sm" type="submit">Give access</button></form><p class="small muted" data-lc128-ostats></p></details>';
  }
  function mountVault(v){
    v.innerHTML=vaultHTML();
    try{const u=new URL(location.href);if(u.searchParams.get("paid")==="vault"){say("Thank you! The Vault opens for your e-mail address as soon as Stripe confirms (a few seconds).","good");u.searchParams.delete("paid");u.searchParams.delete("session_id");history.replaceState(null,"",u.pathname+(u.search||"")+u.hash);setTimeout(()=>{loadVault().then(()=>{if(route()==="review-vault")v.innerHTML=vaultHTML()})},4000)}}catch(e){}
    loadVault().then(()=>{if(route()==="review-vault")v.innerHTML=vaultHTML();if(owner())rpc("rv_admin_list",{}).then(r=>{const el=Q("[data-lc128-ostats]");if(el&&r.data&&r.data.ok)el.textContent=r.data.buyers+" buyers · "+eur(r.data.paid)+" paid · "+(r.data.items||[]).length+" reviews"})});
    return null;
  }
  async function buyVault(btn){
    btn.disabled=true;const m=Q("[data-lc128-vmsg]");if(m)m.textContent="Opening the secure checkout…";
    let api="";try{api=String(CONFIG.features.supabase.url).replace(/\/+$/,"")+"/functions/v1/stripe/vault"}catch(e){}
    try{const r=await fetch(api,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({email:email(),consent:true,consent_v:CONSENT_V,consent_text:VAULT_TXT,src:"app"})});const j=await r.json().catch(()=>({}));
      if(j.ok&&/^https:\/\/checkout\.stripe\.com\//.test(j.url||"")){location.href=j.url;return}
      if(m)m.textContent=j.reason==="have"?"You already have the Vault.":j.reason==="not_ready"?"The Vault opens soon.":"The checkout did not open"+(j.reason?" ("+j.reason+")":"")+".";
    }catch(e){if(m)m.textContent="No connection. Try again."}
    btn.disabled=false;
  }

  /* ---------- 4. before Manage subscription ---------- */
  const REASONS=[["price","It is too expensive"],["time","I have no time to train"],["progress","I do not see progress"],["other_app","I use another app"],["technical","Something does not work"],["break","I just need a break"],["other","Something else"]];
  /* the alternative for a reason (pure) */
  function offerFor(r){
    return{price:{id:"yearly",t:"Switch to the yearly plan: about €16.63 a month (€3.84 a week) instead of €39.",label:"Show me the yearly plan",href:"#upgrades"},
      time:{id:"schedule",t:"Keep your progress with 3 sessions of 20 minutes a week: the app plans them around your biggest leak.",label:"Make my schedule",href:"#schedule"},
      progress:{id:"review",t:"Send Kyenzo your last game: he looks at it himself and tells you the one thing to change.",label:"Message Kyenzo",href:"#coach-chat"},
      other_app:{id:"compare",t:"The app is the GPS next to your engine review: your Working Points, one lesson and a schedule. Keep both.",label:"See the difference",href:"#vip"},
      technical:{id:"help",t:"Tell Kyenzo what broke: he answers in the coach chat and fixes it.",label:"Get help",href:"#coach-chat"},
      break:{id:"keep",t:"Your Working Points, games and courses stay saved. Come back whenever you want.",label:"",href:""},
      other:{id:"talk",t:"Tell Kyenzo why in one line: it helps him make the app better.",label:"Message Kyenzo",href:"#coach-chat"}}[r]||null;
  }
  let pass=false;
  function churn(btn){
    try{openSheet({title:"Before you go",cls:"lc128-sheet",noFocus:true,html:'<div class="lc128-churn" data-lc128-churn><p>One question, so Kyenzo can make the app better: why do you want to stop?</p><div class="lc128-rs">'+REASONS.map(r=>'<label><input type="radio" name="r" value="'+r[0]+'"> <span>'+E(r[1])+"</span></label>").join("")+'</div><textarea rows="2" maxlength="500" placeholder="Anything else? (optional)" data-lc128-detail></textarea><div data-lc128-offer></div><div class="btn-row"><button type="button" class="btn btn-ghost btn-sm" data-lc128-go disabled>Continue to Manage subscription</button></div></div>',
      onMount(sh){
        const el=sh.el,of=Q("[data-lc128-offer]",el),go=Q("[data-lc128-go]",el);let reason="";
        el.addEventListener("change",e=>{if(e.target.name!=="r")return;reason=e.target.value;go.disabled=false;const o=offerFor(reason);of.innerHTML=o?'<div class="panel lc128-offer"><p>'+E(o.t)+"</p>"+(o.href?'<a class="btn btn-primary btn-sm" href="'+o.href+'" data-lc128-take="'+o.id+'" data-close>'+E(o.label)+"</a>":"")+"</div>":""});
        el.addEventListener("click",async e=>{
          const tk=e.target.closest("[data-lc128-take]");if(tk){rpc("lc128_churn_note",{p_reason:reason,p_detail:Q("[data-lc128-detail]",el).value,p_offer:tk.getAttribute("data-lc128-take"),p_took:true});return}
          if(e.target.closest("[data-lc128-go]")&&reason){await rpc("lc128_churn_note",{p_reason:reason,p_detail:Q("[data-lc128-detail]",el).value,p_offer:(offerFor(reason)||{}).id||"",p_took:false});ls.set("lc128-asked",Date.now());try{sh.close()}catch(x){}pass=true;btn.click();pass=false}
        });
      }})}catch(e){pass=true;btn.click();pass=false}
  }

  /* ---------- events, css, init ---------- */
  function onClick(e){
    const t=e.target;if(!t||!t.closest)return;
    const portal=t.closest('[data-lc73="portal"]');
    if(portal&&!pass&&sess()&&!owner()&&Date.now()-(+ls.get("lc128-asked",0)||0)>30*864e5){e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();churn(portal);return}
    const a=t.closest("[data-lc128]");
    if(a){const k=a.getAttribute("data-lc128");
      if(k==="gift"){e.preventDefault();try{LC85.gift()}catch(x){location.hash="#upgrades"}return}
      if(k==="vip"){e.preventDefault();try{LC90.open({from:"vip"})}catch(x){location.hash="#upgrades"}return}
      if(k==="vault-buy"){e.preventDefault();buyVault(a);return}}
    const c=t.closest("[data-lc128-cat]");if(c){ls.set("lc128-cat",c.getAttribute("data-lc128-cat"));const v=Q("#view");if(v&&route()==="review-vault")v.innerHTML=vaultHTML();return}
    const g=t.closest("[data-lc128-game]");if(g&&RV){const x=(RV.items||[]).filter(i=>String(i.id)===g.getAttribute("data-lc128-game"))[0];if(x&&x.pgn){try{App.ui.trimLoad={pgn:x.pgn,id:null,user:"w",review:false}}catch(y){}location.hash="#trim"}}
  }
  function onChange(e){const t=e.target;if(t&&t.matches&&t.matches("[data-lc128-ok]")){const b=Q('[data-lc128="vault-buy"]');if(b)b.disabled=!t.checked}}
  async function onSubmit(e){
    const f=e.target;if(!f||!f.matches)return;
    if(f.matches("[data-lc128-rvform]")){e.preventDefault();const o={};["title","category","level","summary","video_url","pgn"].forEach(k=>o[k]=f.elements[k].value);const r=await rpc("rv_admin_save",{p:o});const d=r.data||{};say(d.ok?"Review saved.":"Not saved: "+(d.error||"error"),d.ok?"good":"bad");if(d.ok){await loadVault();const v=Q("#view");if(v)v.innerHTML=vaultHTML()}return}
    if(f.matches("[data-lc128-grant]")){e.preventDefault();const r=await rpc("rv_admin_grant",{p_email:f.elements.email.value,p_on:true});const d=r.data||{};say(d.ok?"Access given.":"Not done: "+(d.error||"error"),d.ok?"good":"bad")}
  }
  function css(){
    if(Q("#lc128-css"))return;const s=D.createElement("style");s.id="lc128-css";
    s.textContent=".lc128{display:grid;gap:10px}.lc128 h1{margin:0;font-size:1.3rem}.lc128 p{margin:0}.lc128-k{margin:0 0 4px;font-size:12px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:#38bdf8}.lc128-card,.lc128-pricebox,.lc128-gps{display:grid;gap:8px;padding:12px 14px}"
      +".lc128-anchor{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}.lc128-anchor>div{display:grid;text-align:center;background:#0f172a;border:1px solid #334155;border-radius:12px;padding:8px 4px}.lc128-anchor b{font-size:1.15rem}.lc128-anchor small{color:#94a3b8;font-size:12px}.lc128-anchor .is-main{border-color:#38bdf8}.lc128-anchor .is-main b{color:#38bdf8;font-size:1.35rem}.lc128-anchor .is-off b{text-decoration:line-through;color:#94a3b8}"
      +".lc128-gps table{width:100%;border-collapse:collapse;font-size:13px}.lc128-gps th,.lc128-gps td{padding:6px 4px;border-bottom:1px solid #334155;text-align:left;vertical-align:top}.lc128-gps h2,.lc128-card h2{margin:0;font-size:1.05rem}"
      +".lc128-gift{display:flex;gap:10px;align-items:center;justify-content:space-between;flex-wrap:wrap;padding:10px 14px;border-color:#fbbf24}.lc128-gift>div{display:grid;min-width:0}.lc128-gift small{color:#cbd5e1}"
      +".lc128-check{display:flex;gap:8px;align-items:flex-start;font-size:14px}.lc128-check input{margin-top:3px;flex:none}.lc128-cats{display:flex;gap:6px;flex-wrap:wrap}.lc128-cats button{border:1px solid #334155;background:#1e293b;color:#e2e8f0;border-radius:999px;padding:4px 10px}.lc128-cats .is-on{border-color:#38bdf8;color:#38bdf8}"
      +".lc128-grid{display:grid;gap:8px;grid-template-columns:repeat(auto-fit,minmax(220px,1fr))}.lc128-rv{display:grid;gap:4px;padding:12px}.lc128-ok{color:#4ade80}.lc128-form{display:grid;gap:6px;margin-top:8px}.lc128-form input,.lc128-form textarea{border-radius:8px;background:#0f172a;color:#e2e8f0;border:1px solid #334155;padding:6px 8px}"
      +".lc128-churn{display:grid;gap:10px}.lc128-churn p{margin:0}.lc128-rs{display:grid;gap:6px}.lc128-rs label{display:flex;gap:8px;align-items:center}.lc128-churn textarea{border-radius:8px;background:#0f172a;color:#e2e8f0;border:1px solid #334155;padding:6px 8px}.lc128-offer{padding:10px 12px;display:grid;gap:8px;border-color:#38bdf8}";
    D.head.appendChild(s);
  }
  let mo=0;
  function afterRender(r){r=String(r||"");if(r==="upgrades")setTimeout(()=>paintUpgrades().catch(()=>{}),300);if(r==="home")setTimeout(paintHome,350)}
  function init(){
    css();
    try{if(typeof MOUNT!=="undefined"){MOUNT.vip=mountVip;MOUNT["review-vault"]=mountVault;try{DOC_TITLES.vip="VIP";DOC_TITLES["review-vault"]="The Review Vault"}catch(x){}}}catch(e){}
    try{const lv=LC26.levels,o=lv.minLevel;if(!lv.__lc128){lv.__lc128=1;lv.minLevel=r=>/^(vip|review-vault)$/.test(r)?1:o(r)}}catch(e){}
    D.addEventListener("click",onClick,true);D.addEventListener("change",onChange);D.addEventListener("submit",onSubmit);
    try{new MutationObserver(()=>{if(mo)return;mo=setTimeout(()=>{mo=0;const r=route();if(r==="upgrades"&&!Q("[data-lc128-up]"))paintUpgrades().catch(()=>{});if(r==="home"&&!Q("[data-lc128-homegift]"))paintHome()},300)}).observe(D.body,{childList:true,subtree:true})}catch(e){}
  }
  return{init:init,afterRender:afterRender,version:VERSION,churn:churn,_t:{anchor:anchor,offerFor:offerFor,REASONS:REASONS,GPS:GPS,vaultHTML:vaultHTML,set:d=>{RV=d}}};
})();
/*@@end lc128*/
