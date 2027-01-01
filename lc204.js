/*@@module lc204*/
/* LC204 (build 9.140.0, asked by Kyenzo on 1 Jan 2027): lifetime access. "zorg dat we eerst de lifetime access verkopen ... voor de risico weg te nemen",
   "dit zijn nu 2 producten naast elkaar: wil je €10 of €20 voor een maand proberen, of wil je gewoon direct €200 lifetime access".
   One choice, the same on every offer (LC173's sheet, the page after the review (LC186), #lifetime, #upgrades):
     Once          €200 for the first 100 members, then 300 (50), then 400 (50); the server decides (public._lc204_offer), this file only draws it
     A month first the first month of LC155, unchanged; what somebody paid for Pro comes off the lifetime price, as long as there are places
   html[data-lc204] = "life" | "month" (the pick, sessionStorage) or "off": [data-lc204-l] shows with "life", [data-lc204-m] with "month" or "off".
   priceHTML() payHTML() choiceHTML()   the parts; wrap(month) puts a part of the month in its place. mine() = this account has it
   "Lifetime" is always explained where it is sold: as long as Lanckriet Chess exists, all of Pro with every update, no separate courses that come later.
   How many places are gone is shown from ten on (never an empty list, never an invented number). SQL: sql/20270108100000_lc204_lifetime.sql, payment: the `lifetime`
   route of functions/stripe. Suites: node tests/lc204_unit.test.js, node tests/lc204_stripe.test.mjs, python3 tests/lc204_sql.test.py, python tests/run.py r9146. */
const LC204=(()=>{
  "use strict";
  const VERSION="9.140.0",W=typeof window!=="undefined"?window:{},D=typeof document!=="undefined"?document:null,PROD="https://lanckrietchess.com";
  const Q=(s,r)=>(r||D).querySelector(s),QA=(s,r)=>Array.from((r||D).querySelectorAll(s));
  const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const ic=n=>'<i class="fa-solid fa-'+n+'" aria-hidden="true"></i>';
  const eur=c=>"€"+(c%100?(c/100).toFixed(2):String(c/100));
  const ls={get(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
  const route=()=>String(location.hash||"").replace(/^#/,"").split(/[?&]/)[0].toLowerCase()||"home";
  const say=(t,k)=>{try{toast(t,k||"good")}catch(e){}};
  const signed=()=>{try{const s=LC26.sync.session();return !!(s&&(s.access_token||s.user))}catch(e){return false}};
  const owner=()=>{try{return !!((typeof LC49!=="undefined"&&LC49.owner())||Admin.active)}catch(e){return false}};
  const day=ms=>new Date(ms).toLocaleDateString("en-GB",{day:"numeric",month:"long",year:"numeric",timeZone:"Europe/Brussels"});
  const MAILRE=/^[^\s@<>"',;]{1,64}@[^\s@<>"',;]+\.[A-Za-z]{2,24}$/;

  /* ---------- the state ---------- */
  let S=null,AT=0,P=null;
  async function load(force){
    if(P)return P;if(!force&&S&&Date.now()-AT<3e5)return S;
    P=(async()=>{const r=await LC155.rpc("lc204_state",{});if(r&&r.ok){S=r;AT=Date.now();ls.set("lc204",{at:AT,on:isOn(r.offer),c:r.offer&&+r.offer.full_cents||0})}else if(!S)S={ok:false};mark();return S})();
    try{return await P}finally{P=null}}
  const isOn=o=>!!(o&&(o.why==="ok"||o.why==="sign_in")&&+o.cents>0);
  const offer=()=>S&&S.offer||null,on=()=>isOn(offer()),mine=()=>S&&S.mine||null;
  const pick=()=>{try{return sessionStorage.getItem("lc204-pick")==="month"?"month":"life"}catch(e){return"life"}};
  function mark(){if(!D)return;const v=on()?pick():"off";D.documentElement.setAttribute("data-lc204",v);QA("[data-lc204-pick]").forEach(b=>b.setAttribute("aria-checked",b.getAttribute("data-lc204-pick")===v?"true":"false"))}
  function setPick(v){try{sessionStorage.setItem("lc204-pick",v==="month"?"month":"life")}catch(e){}mark()}

  /* ---------- the words (pure on their input) ---------- */
  const MEANS="You pay once and Pro is yours for as long as Lanckriet Chess exists, with everything I add to Pro. Separate courses I may sell later are not part of it.";
  const nth=o=>{const a=(o.steps||[]).map(x=>+x.n),i=(+o.step||1)-1,from=a.slice(0,i).reduce((p,c)=>p+c,0);return i===0?"the first "+a[0]+" members":"members "+(from+1)+" to "+(from+(a[i]||0))};
  function ladder(o){const L=(o.steps||[]).slice((+o.step||1)-1).map(x=>eur(+x.c));return"For "+nth(o)+(L.length>1?". After that it costs "+L.slice(1).join(", then ")+".":", and then it closes.")+(o.left!=null?" "+o.left+" places left.":"")}
  function words(o){return"I ask for Pro to start right away. I pay "+eur(+o.cents)+" today, once, for lifetime access: Pro for as long as Lanckriet Chess exists. Nothing renews."+(+o.credit_cents>0?" A monthly plan I have now stops.":"")+" I can still withdraw within 14 days with “Withdraw from contract here” (Account); I then get all my money back."}
  const fx=c=>{try{return LC173.localHTML(c)}catch(e){return""}},by=()=>{try{return LC173.byHTML()}catch(e){return""}};
  function priceOf(o){return'<div class="lc173-price lc204-price"><p class="lc173-k">Lifetime access</p><p class="lc173-now"><b>'+E(eur(+o.cents))+"</b>"+(+o.credit_cents>0?" <s>"+E(eur(+o.full_cents))+"</s>":" <span>once</span>")+fx(+o.cents)+'</p><p class="lc173-goal">You pay once. No subscription.</p>'
      +(+o.credit_cents>0?'<p class="lc173-then">You already paid '+E(eur(+o.credit_cents))+" for Pro. That comes off.</p>":"")+'<p class="lc173-then">'+E(ladder(o))+"</p>"+(o.bonus?'<p class="lc173-then lc204-bonus">'+ic("video")+" <span><b>For the first 10:</b> I make a video about one of your own games.</span></p>":"")+by()+"</div>"}
  function payOf(o,guest){const c=+o.cents;
    return'<div class="lc155-pay lc155-bill lc204-pay" data-lc204-box'+(guest?" data-guest":"")+"><table><tbody><tr><th>Today</th><td><b>"+E(eur(c))+"</b></td><td>Lifetime access to all of Pro</td></tr><tr><th>After that</th><td><b>€0</b></td><td>No subscription, nothing renews</td></tr></tbody></table>"
      +(guest?'<label class="lc155-mail"><span>Your e-mail address</span><input type="email" data-lc204-mail autocomplete="email" inputmode="email" autocapitalize="off" spellcheck="false" maxlength="130" placeholder="you@example.com" value="'+E((ls.get("lc155",{})||{}).mail||"")+'"></label>':"")
      +'<label class="lc99-ok"><input type="checkbox" data-lc204-ok> <span data-lc204-words>'+E(words(o))+'</span></label><button type="button" class="btn btn-primary lc155-go" data-lc204-buy disabled>'+ic("lock")+" Get lifetime access for "+E(eur(c))+'</button><p class="lc155-safe">'+ic("shield-halved")+' <b>14 days to decide.</b> Not happy? You get all your money back.</p><p class="small muted">Stripe handles the payment. I never see your card.</p><p class="lc155-err" data-lc204-err role="alert"></p>'
      +(guest?'<p class="small muted lc155-have">Paid for a month of Pro before? <button type="button" class="lc155-link" data-lc155-signin>Sign in</button>, it comes off the price.</p>':"")
      +'<details class="lc155-more"><summary>What does lifetime mean here?</summary><p>'+E(MEANS)+" If I ever had to stop the app, your access stops with it. My plan is the opposite: I want to do this full time.</p></details></div>"}
  const priceHTML=()=>on()?'<div data-lc204-l>'+priceOf(offer())+"</div>":"";
  const payHTML=()=>on()?'<div data-lc204-l>'+payOf(offer(),offer().why==="sign_in")+"</div>":"";
  const raw=()=>on()?priceOf(offer())+payOf(offer(),offer().why==="sign_in"):"";   /* without the choice: for somebody who had the first month before */
  const wrap=h=>h&&on()?"<div data-lc204-m>"+h+"</div>":h;
  const alt=(l,m)=>on()?'<span data-lc204-l>'+l+"</span><span data-lc204-m>"+m+"</span>":m;
  /* m = the price of the first month (text) */
  function choiceHTML(m){if(!on()||!m)return"";const p=pick(),b=(k,t,x,n)=>'<button type="button" role="radio" aria-checked="'+(p===k)+'" data-lc204-pick="'+k+'"><span>'+t+"</span><b>"+E(x)+"</b><small>"+n+"</small></button>";
    return'<div class="lc204-ch" role="radiogroup" aria-label="How do you want to pay?">'+b("life","Once",eur(+offer().cents),"Yours, no subscription")+b("month","One month first",m,"Comes off the lifetime price")+"</div>"}

  /* ---------- paying ---------- */
  const WHY={known:"I know this address already. Sign in with it once, and you see your own price.",bad_email:"That does not look like an e-mail address.",already:"You have lifetime access already. Enjoy it.",off:"Lifetime access is not for sale right now.",sold_out:"All places are gone.",not_ready:"Lifetime access is not open right now.",
    changed:"The price just changed. Here is the new one.",consent:"Tick the box first.",slow_down:"Too many tries. Wait a minute.",sign_in:"Sign in first.",stripe_error:"The payment page did not open. Nothing was charged. Try again.",network:"No connection. Try again."};
  async function buy(b){
    const box=b.closest("[data-lc204-box]"),err=Q("[data-lc204-err]",box),o=offer();if(!o||!Q("[data-lc204-ok]",box).checked)return;
    const g=box.hasAttribute("data-guest"),mi=Q("[data-lc204-mail]",box),mail=mi?mi.value.trim():"";
    if(g&&!MAILRE.test(mail)){err.textContent=mail?WHY.bad_email:"Type your e-mail address first: your access is linked to it.";try{mi.focus()}catch(e){}return}
    b.disabled=true;err.textContent="";if(g)ls.set("lc155",Object.assign(ls.get("lc155",{})||{},{mail:mail}));
    const r=await LC155.post("lifetime",{guest_email:g?mail:undefined,consent:true,consent_v:(typeof LC99!=="undefined"&&LC99._t&&LC99._t.CONSENT_V)||"w3-2026-12-24",consent_text:Q("[data-lc204-words]",box).textContent,cents:+o.cents});
    if(r&&r.ok&&/^https:\/\/checkout\.stripe\.com\//.test(r.url||"")){try{LC94.step("checkout_started")}catch(e){}if(g&&/^cs_/.test(r.session||""))ls.set("lc34-pending",{session:r.session,at:Date.now(),plan:"lifetime",guest:1});location.href=r.url;return}
    const why=r&&r.reason||"network",msg=WHY[why]||"That did not work. Nothing was charged. Try again.";
    if(why==="known"){b.disabled=false;err.innerHTML=E(msg)+' <button type="button" class="lc155-link" data-lc155-signin>Sign in</button>';return}
    if(["changed","already","off","sold_out"].indexOf(why)>=0){await load(true);repaint();say(msg,why==="changed"?"":"bad")}else{b.disabled=false;err.textContent=msg}}

  /* ---------- its own page: #lifetime, the address /lifetime ---------- */
  const monthPrice=()=>{try{const o=LC155.state().offer;return o&&(o.why==="ok"||o.why==="sign_in")?eur(+o.first_cents):""}catch(e){return""}};
  const gets=()=>{try{return LC173.getsHTML("")}catch(e){return""}};
  function pageHTML(){
    const me=mine();if(me&&!owner())return'<section class="lc155-card lc204-page"><h2>You have lifetime access.</h2><p>You are number '+E(me.n)+". Everything in Pro is open for you.</p><a class=\"btn btn-primary\" href=\"#home\">Start training</a></section>";
    if(!on()){const so=offer()&&offer().why==="sold_out";return'<section class="lc155-card lc204-page"><h2>'+(so?"All lifetime places are gone.":"Lifetime access is not for sale right now.")+'</h2><p>You can start with one month of Pro.</p><a class="btn btn-primary" href="#new-year">See the first month</a></section>'}
    const m=monthPrice();let mp="",mpay="";try{mp=LC173.priceHTML();mpay=LC155.payHTML()}catch(e){}
    return'<section class="lc155-card lc204-page lc173"><h2>'+alt("All of Pro. You pay once.","One month of Pro first.")+"</h2>"+(mpay?choiceHTML(m):"")+priceHTML()+wrap(mp)+gets()+payHTML()+wrap(mpay)
      +'<p class="lc155-ask is-in"><button type="button" class="btn btn-ghost btn-sm" data-lc155-ask>'+ic("comments")+" A question first? Ask me</button>"+(typeof LC205!=="undefined"?LC205.askHTML()+LC205.remindHTML("pro"):"")+"</p></section>"}
  async function mount(v){v.innerHTML='<p class="muted">Loading…</p>';await Promise.all([load(),LC155.load()]).catch(()=>{});if(route()==="lifetime"){v.innerHTML=pageHTML();mark();try{LC94.step("paywall_seen")}catch(e){}}}
  function repaint(){mark();try{if(route()==="lifetime"){const v=Q("#view"),a=D.activeElement;if(v&&!(a&&v.contains(a)&&a.matches("input")))v.innerHTML=pageHTML()}}catch(e){}try{LC173.repaint()}catch(e){}mark();manageCard()}

  /* ---------- after the first month (LC155.openAfter): this instead of the year, as long as there are places ---------- */
  function afterHTML(std){const o=offer();return'<div class="lc155-af lc204-after"><h3>Keep Pro, and stop paying every month</h3>'+(typeof LC174!=="undefined"?LC174.yearLine():"")+'<div data-lc204-force>'+priceOf(o)+payOf(o,o.why==="sign_in")+'</div><button type="button" class="btn btn-ghost lc155-go" data-lc155-af="month">Stay monthly at '+E(eur(std))+'</button><p class="small muted">Want to stop? <button type="button" class="lc155-link" data-lc155-manage>Manage or cancel</button></p></div>'}

  /* ---------- the account: number, and the money back in one tap ---------- */
  function lifeHTML(x){return'<div class="lc155-sub" data-lc204-life><p><b>Lifetime access, number '+E(x.n)+".</b> "+(x.gift?"Somebody gave it to you.":"You paid "+E(eur(+x.cents))+" once.")+" Nothing renews.</p>"+(+x.refund_until>Date.now()?'<div class="btn-row"><button type="button" class="btn btn-ghost" data-lc204-ms="ask">Get my money back</button></div><div class="lc155-sure" data-lc204-sure hidden><p><b>You get '+E(eur(+x.cents))+" back,</b> all of it, to the card you paid with. Pro stops now. This works until "+E(day(+x.refund_until-432e5))+', once.</p><label class="lc155-why"><span>What did you miss? (you may leave this empty)</span><textarea rows="2" maxlength="300" data-lc204-why></textarea></label><div class="btn-row"><button type="button" class="btn btn-primary" data-lc204-ms="refund">Yes, send my money back</button><button type="button" class="btn btn-ghost" data-lc204-ms="no">Go back</button></div></div>':"")+'<p class="lc155-err" data-lc204-merr role="alert"></p></div>'}
  async function manage(b){const w=b.closest("[data-lc204-life]"),a=b.getAttribute("data-lc204-ms"),s=Q("[data-lc204-sure]",w),er=Q("[data-lc204-merr]",w);er.textContent="";if(a==="ask"||a==="no"){s.hidden=a==="no";return}
    b.disabled=true;const r=await LC155.post("mysub",{op:"refund_life",confirm:true,reason:Q("[data-lc204-why]",w).value.trim()});b.disabled=false;
    if(!r||!r.ok){er.textContent=r&&r.reason==="too_late"?"The 14 days are over. Message me in the coach chat if something went wrong.":"That did not work yet. Message me in the coach chat and I send your money back myself.";return}
    w.innerHTML='<p class="lc155-ok">'+ic("circle-check")+" <b>"+E(eur(+r.refunded_cents))+" is on its way back to your card.</b></p><p>Most banks show it within 5 to 10 days. Pro is closed; every review stays free. Thank you for trying it.</p>";
    try{await LC155.relic()}catch(e){}await load(true);repaint()}
  function manageCard(){const v=Q("#view"),me=mine();if(!v)return;const old=Q("[data-lc204-card]",v);if(route()!=="account"||!me){if(old)old.remove();return}
    if(old)return;const d=D.createElement("section");d.className="lc155-card";d.setAttribute("data-lc204-card","");d.innerHTML="<h3>You have lifetime access</h3><p>You are number "+E(me.n)+(me.gift?". Somebody gave it to you":". You paid once")+' and nothing renews.</p><button type="button" class="btn btn-ghost btn-sm" data-lc155-manage>Payment and money back</button>';v.insertBefore(d,v.firstChild)}

  /* ---------- the owner: on top of All Links & Checkout Hub ---------- */
  let H=null,HP=false;
  const link=src=>PROD+"/lifetime"+(src?"?src="+src:"");
  function dmText(){const o=H&&H.offer||offer()||{},c=(()=>{try{return LC155.counts()||{}}catch(e){return{}}})(),n=v=>Number(v||0).toLocaleString("en-GB");
    return"I want to work with "+((o.steps||[{n:100}])[0].n)+" people who are serious about their chess. They get lifetime access to my whole app for "+eur(+o.full_cents||20000)+", once, no subscription"+((o.steps||[])[1]?" (after them it costs "+eur(+o.steps[1].c)+")":"")+".\n\n"+(c.op?"In it: my full opening repertoire ("+n(c.op)+" chapters), "+n(c.mg)+" middlegame and "+n(c.eg)+" endgame chapters, my thinking system MSPC, and a training schedule made from your own games.\n\n":"")+(o.bonus?"The first 10 also get a video from me about one of their own games.\n\n":"")+"Not happy in the first 14 days? You get all your money back.\n\n"+link("dm")}
  function hubInner(){if(!H)return'<p class="muted">Loading…</p>';const o=H.offer,c=H.cfg,L=H.list||[];
    return'<h3>'+ic("infinity")+" Lifetime access</h3><p><b>"+E(H.sold)+" sold, "+E(eur(+H.cents))+".</b> "+(o.full_cents?"Now "+E(eur(+o.full_cents))+" for "+E(nth(o))+".":"All places are gone: the year is back by itself.")+(+H.back?" "+E(H.back)+" got the money back.":"")+"</p>"
      +'<div class="btn-row"><button type="button" class="btn btn-sm '+(c.on?"btn-ghost":"btn-primary")+'" data-lc204-set="'+(!c.on)+'">'+(c.on?"Switch it off":"Switch it on")+'</button><button type="button" class="btn btn-sm btn-primary" data-lc155-copy="'+E(dmText())+'">Copy the message</button><button type="button" class="btn btn-sm btn-ghost" data-lc155-copy="'+E(link(""))+'">Copy the link</button><a class="btn btn-sm btn-ghost" href="#lifetime">See the page</a></div>'
      +(L.length?'<ul class="lc204-l">'+L.map(x=>"<li><b>"+E(x.n)+"</b> <span>"+E(x.name||x.email)+"<br><small>"+E(eur(+x.cents))+", "+E(new Date(x.at).toLocaleDateString("en-GB",{day:"numeric",month:"short"}))+(x.uid?"":", no account yet")+"</small></span>"+(x.bonus?'<label><input type="checkbox" data-lc204-video="'+E(x.id)+'"'+(x.video?" checked":"")+"> Video sent</label>":"")+"</li>").join("")+"</ul>":'<p class="small muted">Nobody yet. The first ten: make them feel it. One video about their own game in the first week.</p>')}
  async function hub(){const b=Q("[data-lc204-hub]");if(!b||HP)return;HP=true;try{const r=await LC155.rpc("lc204_admin",{});if(r&&r.ok)H=r;const x=Q("[data-lc204-hub]");if(x)x.innerHTML=H?hubInner():'<p class="muted">The lifetime numbers could not be loaded.</p>'}finally{HP=false}}
  const hubHTML=()=>{setTimeout(hub,0);return'<section class="lc155-card" data-lc204-hub>'+hubInner()+"</section>"};

  function onClick(e){const t=e.target;if(!t||!t.closest)return;let b;
    if(b=t.closest("[data-lc204-pick]")){e.preventDefault();return setPick(b.getAttribute("data-lc204-pick"))}
    if(b=t.closest("[data-lc204-buy]")){e.preventDefault();return void buy(b)}
    if(b=t.closest("[data-lc204-ms]")){e.preventDefault();return void manage(b)}
    if(b=t.closest("[data-lc204-set]")){b.disabled=true;return void LC155.rpc("lc204_save",{p:{on:b.getAttribute("data-lc204-set")==="true"}}).then(r=>{if(r&&r.ok){H=r;say("Saved");const x=Q("[data-lc204-hub]");if(x)x.innerHTML=hubInner();load(true)}else{b.disabled=false;say("That did not save. Try again.","bad")}})}}
  function onChange(e){const c=e.target;if(!c||!c.matches)return;
    if(c.matches("[data-lc204-ok]")){const b=Q("[data-lc204-buy]",c.closest("[data-lc204-box]"));if(b)b.disabled=!c.checked}
    if(c.matches("[data-lc204-video]"))LC155.rpc("lc204_video",{p_session:c.getAttribute("data-lc204-video"),p_on:c.checked}).then(r=>{if(!r||!r.ok){c.checked=!c.checked;say("That did not save. Try again.","bad")}})}
  function css(){if(Q("#lc204-css"))return;const s=D.createElement("style");s.id="lc204-css";
    s.textContent='html[data-lc204="life"] [data-lc204-m]{display:none!important}html:not([data-lc204="life"]) [data-lc204-l],html:not([data-lc204="life"]):not([data-lc204="month"]) .lc204-ch{display:none!important}'
      +".lc204-ch{display:grid;grid-template-columns:1fr 1fr;gap:10px}.lc204-ch button{display:grid;gap:2px;justify-items:start;text-align:left;min-height:96px;padding:14px;border:0;border-radius:16px;background:#1e293b;color:#cbd5e1;font:inherit;cursor:pointer;box-shadow:inset 0 0 0 1px #475569}.lc204-ch b{font-size:26px;line-height:1.15;letter-spacing:-.02em;color:#f8fafc}.lc204-ch span{font-weight:600}.lc204-ch small{font-size:14px;line-height:1.35;color:#94a3b8}.lc204-ch [aria-checked=true]{background:#0c2a40;box-shadow:inset 0 0 0 2px #38bdf8}.lc204-ch [aria-checked=true] span{color:#7dd3fc}.lc204-ch button:focus-visible{outline:3px solid #7dd3fc;outline-offset:2px}"
      +".lc204-bonus{display:flex;gap:10px;align-items:baseline}.lc204-bonus i{color:#fbbf24}.lc173-now span{color:#cbd5e1;font-size:20px}.lc204-page{display:grid;gap:18px}.lc204-page>*{margin:0}.lc204-l{list-style:none;margin:14px 0 0;padding:0}.lc204-l li{display:flex;gap:14px;align-items:center;padding:10px 0;border-top:1px solid #334155}.lc204-l li>b{min-width:28px;color:#fbbf24}.lc204-l span{flex:1;min-width:0;overflow-wrap:anywhere}.lc204-l label{display:flex;gap:8px;align-items:center;min-height:44px}.lc204-l small{color:#94a3b8}"
      +".lc204-after [data-lc204-force]{display:grid;gap:16px}[data-lc204-card]{display:grid;gap:10px;justify-items:start;margin-bottom:14px}[data-lc204-card]>*{margin:0}";
    D.head.appendChild(s)}
  function init(){try{css();const c=ls.get("lc204",null);if(c&&c.on&&Date.now()-c.at<864e5)D.documentElement.setAttribute("data-lc204",pick());else mark();
    if(typeof MOUNT!=="undefined")MOUNT.lifetime=v=>{mount(v);return()=>{}};if(typeof DOC_TITLES!=="undefined")DOC_TITLES.lifetime="Lifetime access";
    try{const lv=LC26.levels,o=lv.minLevel;lv.minLevel=r=>r==="lifetime"?1:o(r)}catch(e){}
    D.addEventListener("click",onClick);D.addEventListener("change",onChange);W.addEventListener("lc39-signed-in",()=>setTimeout(()=>load(true).then(repaint),1200))}catch(e){console.error("lc204",e)}}
  function afterRender(){try{mark();if(route()==="account")setTimeout(()=>load().then(manageCard),600)}catch(e){}}
  return{init:init,afterRender:afterRender,version:VERSION,load:load,state:()=>S,on:on,mine:mine,offer:offer,priceHTML:priceHTML,payHTML:payHTML,choiceHTML:choiceHTML,wrap:wrap,raw:raw,alt:alt,afterHTML:afterHTML,lifeHTML:lifeHTML,hubHTML:hubHTML,repaint:repaint,setPick:setPick,line:()=>on()?"Lifetime access: "+eur(+offer().cents)+" once, no subscription.":"",eur:eur,
    _t:{words:words,ladder:ladder,nth:nth,priceOf:priceOf,payOf:payOf,pageHTML:pageHTML,dmText:dmText,lifeHTML:lifeHTML,isOn:isOn,setS:s=>{S=s;AT=Date.now();mark()},setH:h=>{H=h}}};
})();
/*@@end lc204*/
