/*@@module lc155*/
const LC155=(()=>{
  "use strict";
  /* LC155 (build 9.122.0, asked by Kyenzo on 23 Dec 2026): the New Year / Pro entry offer, the giveaway, "Everything included" and the
     All Links & Checkout Hub. Everything about money is decided by the server (public._lc155_offer, read by lc155_state and by the
     `newyear` route of the stripe function): on / off, the prices, the end date, once per account, the free days an account still has.
     1. #new-year: EUR 9.99 for the first month until 10 January, then EUR 19.99 a month until cancelled, once per account; the free
        trial comes first for an account that never had it. The struck price is the LIVE monthly Pro price (stripe `pricing`), never a
        made-up one. The dates are written out per account; the box of LC99 is unticked; the button is off until it is ticked.
     2. The giveaway (until 1 February): read the e-mail (the mail's link /app.html?gw=mail#new-year, or the box) = a chance at 3 free
        months; the best promo wins another 3. No marketing consent is taken here.
     3. "Everything included": counted from CONTENT and the database (lc155_state.counts); extra cards only from numbers Kyenzo typed.
     5. After the month (9.123.0, LC156): from 3 days before the first paid month ends, once per account: one feedback question, then the
        yearly launch price (openAfter; the stripe route newyear-year stops the monthly plan and keeps its paid days).
     6. Manage subscription (9.123.0): manage() on Account and Upgrades: what renews and when, Cancel in two taps, undo, card and invoices.
     4. hubHTML(): inside the Social Media Manager's onboarding card (lc122.js, Automations). Compact cards on #upgrades, Home, Community. */
  const VERSION="9.123.0",W=window,D=document,PROD="https://lanckrietchesstrainerhub.vercel.app";
  const Q=(s,r)=>(r||D).querySelector(s),QA=(s,r)=>[...(r||D).querySelectorAll(s)];
  const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const ic=n=>'<i class="fa-solid fa-'+n+'" aria-hidden="true"></i>';
  const nf=n=>Number(n||0).toLocaleString("en-GB"),eur=c=>"€"+(c%100?(c/100).toFixed(2):String(c/100));
  const ls={get(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
  const K="lc155",st=()=>ls.get(K,{})||{},put=o=>{const s=Object.assign(st(),o);ls.set(K,s);return s};
  const route=()=>String(location.hash||"").replace(/^#/,"").split("?")[0].toLowerCase()||"home";
  const say=(t,k)=>{try{toast(t,k||"good")}catch(e){}};
  const signed=()=>{try{const s=LC26.sync.session();return !!(s&&(s.access_token||s.user))}catch(e){return false}};
  const owner=()=>{try{return !!((typeof LC49!=="undefined"&&LC49.owner())||Admin.active)}catch(e){return false}};
  const dev=()=>{try{return deviceId()}catch(e){return""}};
  const conf=()=>{try{const c=CONFIG.features.supabase;return/^https:\/\//.test(c.url||"")&&c.anonKey?{u:String(c.url).replace(/\/+$/,""),k:c.anonKey}:null}catch(e){return null}};
  const date=d=>new Date(d).toLocaleDateString("en-GB",{day:"numeric",month:"long",timeZone:"Europe/Brussels"});
  const lastDay=iso=>date(new Date(iso).getTime()-1000);   /* the end is midnight in Brussels: the last day is the day before */

  async function rpc(fn,args){const c=conf();if(!c)return null;let t="";try{t=signed()?await LC26.sync.token():""}catch(e){}
    try{const r=await fetch(c.u+"/rest/v1/rpc/"+fn,{method:"POST",credentials:"omit",headers:{"Content-Type":"application/json",apikey:c.k,Authorization:"Bearer "+(t||c.k)},body:JSON.stringify(args||{})});return r.ok?await r.json():null}catch(e){return null}}
  async function post(path,body){const c=conf();if(!c)return{ok:false,reason:"network"};let t="";try{t=signed()?await LC26.sync.token():""}catch(e){}
    try{const r=await fetch(c.u+"/functions/v1/stripe/"+path,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(Object.assign({token:t||"",device:dev()},body||{}))});return await r.json()}catch(e){return{ok:false,reason:"network"}}}

  /* ---------------- the state ---------------- */
  let S=null,SAT=0,SKEW=0,SP=null;
  async function load(force){
    if(!force&&S&&Date.now()-SAT<3e5)return S;if(SP)return SP;
    SP=(async()=>{const r=await rpc("lc155_state",{});if(r&&r.ok){S=r;SAT=Date.now();SKEW=new Date(r.now).getTime()-Date.now()}else if(!S)S={ok:false};
      const m=ls.get("lc155-month",null);if(!m||Date.now()-m.at>216e5){const p=await post("pricing",{});if(p&&+p.monthly>0){const t=+p.tranche||4,y=Array.isArray(p.yearly)?+p.yearly[t-1]||0:0;ls.set("lc155-month",{at:Date.now(),c:+p.monthly,y:y,t:t,base:+p.base||0})}}
      if(S&&S.offer&&S.offer.why==="used")put({claimed:true});
      return S})();
    try{return await SP}finally{SP=null}
  }
  const monthly=()=>{const m=ls.get("lc155-month",null);return m&&+m.c>0?+m.c:3900};
  const nowMs=()=>Date.now()+SKEW;
  function addMonth(ms){const d=new Date(ms),day=d.getUTCDate();d.setUTCDate(1);d.setUTCMonth(d.getUTCMonth()+1);d.setUTCDate(Math.min(day,new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0)).getUTCDate()));return d.getTime()}
  /* pure: what this account pays and when */
  function plan(o,t0){
    if(!o)return null;const days=o.trial_ok?+o.trial_days||0:0,first=+o.first_cents,std=+o.std_cents,pay1=t0+days*864e5,pay2=addMonth(pay1);
    return{days:days,first:first,std:std,cut:first<std,today:days?0:first,pay1:pay1,pay2:pay2,free:Math.round((pay2-t0)/864e5)};
  }
  function cd(iso){let s=Math.max(0,Math.floor((new Date(iso).getTime()-nowMs())/1000));const d=Math.floor(s/86400);s-=d*86400;const h=Math.floor(s/3600);s-=h*3600;const m=Math.floor(s/60),p=x=>String(x).padStart(2,"0");return(d?d+"d ":"")+p(h)+"h "+p(m)+"m "+p(s-m*60)+"s"}
  const cdHTML=(iso,l)=>'<span class="lc155-cd">'+ic("clock")+" "+E(l)+' <b data-lc155-cd="'+E(iso)+'">'+cd(iso)+"</b></span>";
  function tick(){QA("[data-lc155-cd]").forEach(b=>{const iso=b.getAttribute("data-lc155-cd"),t=cd(iso);if(b.textContent!==t)b.textContent=t;
    if(new Date(iso).getTime()<=nowMs()&&!b.__done){b.__done=1;setTimeout(()=>load(true).then(paintAll),1500)}})}

  /* ---------------- 1. the offer ---------------- */
  function words(p){
    const keep="I can still withdraw within 14 days with “Withdraw from contract here” (Account); I then pay only for the days I used and get the rest back.";
    return"I ask for Pro to start right away. "+(p.days?"I pay €0 today. After "+p.days+" free days I pay "+eur(p.first)+(p.cut?" for my first month":" a month"):"Today I pay "+eur(p.first)+" for my first month")+(p.cut||!p.days?", then "+eur(p.std)+" a month":"")+" until I cancel. "+keep}
  function linesOf(p){const L=[];
    if(p.days){L.push(["Today","€0","Your "+p.days+" free days start, with full Pro"]);L.push([date(p.pay1),eur(p.first),p.cut?"Your first paid month, New Year price":"Your first paid month"])}
    else L.push(["Today",eur(p.first),p.cut?"Your first month, New Year price":"Your first month"]);
    L.push([date(p.pay2),eur(p.std),"Every month from here, until you cancel"]);return L}
  function billHTML(p){
    return'<div class="lc155-bill"><h3>What you pay, and when</h3><table><tbody>'+linesOf(p).map(x=>"<tr><th>"+E(x[0])+"</th><td><b>"+E(x[1])+"</b></td><td>"+E(x[2])+"</td></tr>").join("")+"</tbody></table>"
      +'<ul class="lc155-rules"><li><b>Renews:</b> '+E(eur(p.std))+" a month, by itself, until you cancel in Account > Manage subscription.</li>"
      +"<li><b>Once per account:</b> "+(p.cut?"the "+E(eur(p.first))+" first month":"this entry price")+(p.days?", the "+p.days+" free days":"")+(p.cut?" and the "+E(eur(p.std))+" entry price":"")+". If you cancel and come back later, you pay the normal price of that moment.</li>"
      +"<li><b>Cancel any time.</b> "+(p.days?"Cancel before "+E(date(p.pay1))+" and you pay nothing.":"You keep Pro until the end of the month you paid.")+"</li></ul></div>"}
  function priceHTML(o,p){const m=monthly();
    return'<div class="lc155-price">'+(m>p.std?'<span class="lc155-was"><s>'+E(eur(m))+"</s><small>normal monthly price</small></span>":"")
      +(p.cut?'<span class="lc155-std"><b>'+E(eur(p.std))+"</b><small>entry price a month</small></span>":"")
      +'<span class="lc155-now"><b>'+E(eur(p.first))+"</b><small>"+(p.cut?"your first month":"a month, entry price")+"</small></span></div>"}
  const WHY={used:"You already used this offer on this account. It works once per account.",already_member:"You already have Pro. Nothing to do here: enjoy it.",off:"This offer is not open right now.",not_ready:"This offer is not open right now.",
    changed:"The price or your free days just changed. Here is the new overview.",consent:"Tick the box first.",slow_down:"Too many tries. Wait a minute.",in_progress:"A checkout is already open. Wait a minute and try again.",sign_in:"Sign in first.",stripe_error:"The payment page did not open. Nothing was charged. Try again.",network:"No connection. Try again."};
  function statusHTML(o,p){
    if(o.why==="sign_in")return'<p class="lc155-status">'+ic("user")+" Sign in to see your own status. A new account gets "+(+o.trial_days?o.trial_days+" free days first.":"the entry price once.")+"</p>";
    if(o.why!=="ok")return'<p class="lc155-status'+(o.why==="already_member"?" is-ok":"")+'">'+ic(o.why==="already_member"?"circle-check":"circle-info")+" "+E(WHY[o.why]||WHY.off)+"</p>";
    return'<p class="lc155-status is-ok">'+ic("circle-check")+" "+(p.days?"<b>Your account: free trial not used yet.</b> You get "+p.days+" free days on top, so your first "+p.free+" days cost "+E(eur(p.first))+" in total.":"<b>Your account: free trial already used.</b> You can still claim this price, once.")+"</p>"}
  function offerHTML(s){
    const o=s&&s.offer,ow=owner();if(!o||(o.why==="off"&&!ow))return'<section class="lc155-card"><p class="lc155-status">'+ic("circle-info")+" "+E(WHY.off)+' <a href="#upgrades">See Pro and its prices</a></p></section>';
    const p=plan(o,nowMs()),prev=o.why==="off";
    let h='<section class="lc155-card lc155-offer" data-lc155-offer>'+(prev?'<p class="lc155-prev">Preview: only you see this. Switch it on in All Links & Checkout Hub.</p>':"")
      +'<p class="lc155-k">'+ic(p.cut?"champagne-glasses":"bolt")+(p.cut?" New Year offer":" Pro entry price")+"</p><h2>"+(p.cut?"Start the year with full Pro for "+E(eur(p.first)):"Full Pro for "+E(eur(p.std))+" a month")+"</h2>"
      +priceHTML(o,p)+(p.cut?cdHTML(o.ends_at,"Ends "+lastDay(o.ends_at)+" at midnight:"):"")+statusHTML(o,p)
      +(["ok","sign_in","off"].indexOf(o.why)>=0?billHTML(p):"");
    if(o.why==="ok"||prev)h+='<label class="lc99-ok"><input type="checkbox" data-lc155-ok> <span data-lc155-words>'+E(words(p))+'</span></label><button type="button" class="btn btn-primary lc155-go" data-lc155-buy disabled>'+ic("lock")+" "+(p.days?"Start free, then "+E(eur(p.first)):"Get Pro for "+E(eur(p.first)))+'</button><p class="small muted">Stripe handles the payment. I never see your card.</p><p class="lc155-err" data-lc155-err role="alert"></p>';
    else if(o.why==="sign_in")h+='<button type="button" class="btn btn-primary lc155-go" data-lc155-signin>'+ic("user")+" Sign in and claim it</button>";
    return h+"</section>"}
  async function buy(b){
    const box=b.closest("[data-lc155-offer]"),err=Q("[data-lc155-err]",box);if(S&&S.offer&&S.offer.why==="off"){if(err)err.textContent="Preview only: switch the offer on first.";return}
    if(!Q("[data-lc155-ok]",box).checked)return;const p=plan(S.offer,nowMs());b.disabled=true;if(err)err.textContent="";
    const r=await post("newyear",{consent:true,consent_v:(typeof LC99!=="undefined"&&LC99._t&&LC99._t.CONSENT_V)||"w2-2026-11-23",consent_text:Q("[data-lc155-words]",box).textContent,first_cents:p.first,std_cents:p.std,trial_days:p.days});
    if(r&&r.ok&&/^https:\/\/checkout\.stripe\.com\//.test(r.url||"")){try{LC94.step("checkout_started")}catch(e){}location.href=r.url;return}
    const why=r&&r.reason||"network",msg=WHY[why]||"That did not work. Nothing was charged. Try again.";
    if(["changed","used","already_member","off","sign_in"].indexOf(why)>=0){await load(true);paintAll();const e2=Q("[data-lc155-err]");if(e2)e2.textContent=msg;else say(msg,"bad")}
    else{b.disabled=false;if(err)err.textContent=msg}
  }
  function signIn(){put({back:Date.now()});try{LC40._t.openAuth()}catch(e){location.hash="#account"}}

  /* what the plan renews into, for LC73's trial reminder */
  function renewText(){const o=S&&S.offer,a=S&&S.after;if(!(a&&o))return"";return"Pro costs "+eur(+o.std_cents)+" a month until you cancel (your first paid month has the price you signed up for)"}
  const best=()=>{const o=S&&S.offer;return !!(o&&o.newyear&&(o.why==="ok"||o.why==="sign_in"))&&!owner()};

  /* ---------------- 5. after the first month: feedback, then the yearly launch price ---------------- */
  const yr=()=>{const m=ls.get("lc155-month",null);return m&&+m.y>0?m:{y:19950,t:1,base:39900}};
  const RATE={1:"Founding Member",2:"Early Adopter",3:"Launch",4:"Pro"};
  function yearWords(y){return"I ask for my Pro year to start right away. I pay "+eur(y.y)+" today for one year, then the same each year until I cancel. My monthly plan stops, and the days I already paid for are added to my year. I can still withdraw within 14 days with “Withdraw from contract here” (Account); I then pay only for the days I used and get the rest back."}
  function fbHTML(){return'<div class="lc155-af"><p><b>Your first month of Pro is almost done.</b> Two short questions, so I can make it better for you. Kyenzo</p><form data-lc155-fb><fieldset class="lc155-stars"><legend>How was it?</legend>'+[1,2,3,4,5].map(n=>'<label><input type="radio" name="rating" value="'+n+'"><span>'+n+"</span></label>").join("")+'</fieldset><label>What helped you most?<textarea name="praise" rows="2" maxlength="1000"></textarea></label><label>What should I make better?<textarea name="improve" rows="2" maxlength="1000"></textarea></label><button type="submit" class="btn btn-primary lc155-go">Send</button><button type="button" class="lc155-quiet" data-lc155-af="skip">Skip</button><p class="lc155-err" data-lc155-err role="alert"></p></form></div>'}
  function yearHTML(){
    const y=yr(),std=+(S&&S.offer&&S.offer.std_cents)||1999,a=S&&S.after,save=std*12-y.y,left=S&&S.founding_left,n=RATE[y.t]||"Pro",c=counts()||{},end=a&&a.month_ends?date(a.month_ends):"";
    return'<div class="lc155-af"><p class="lc155-k">'+ic("crown")+" "+E(n)+(y.t===1?" · for the first 100 members":"")+"</p><h3>Keep everything for a full year</h3>"
      +'<div class="lc155-price"><span class="lc155-now"><b>'+E(eur(y.y))+"</b><small>a year = "+E(eur(Math.round(y.y/12)))+" a month</small></span><span class=\"lc155-std\"><b>"+E(eur(std*12))+"</b><small>12 months at "+E(eur(std))+"</small></span></div>"
      +'<ul class="lc155-rules">'+(save>0?"<li><b>You save "+E(eur(save))+" a year</b> compared with staying monthly.</li>":"")
      +(y.t<4?"<li><b>Your price stays "+E(eur(y.y))+"</b> every year, for as long as you keep your subscription."+(y.base>y.y?" When the launch places are gone, a year costs "+E(eur(y.base))+".":"")+"</li>":"")
      +(c.op?"<li>All "+nf(c.op)+" opening, "+nf(c.mg)+" middlegame and "+nf(c.eg)+" endgame chapters stay open, with your games and your training schedule.</li>":"")
      +"<li>One hour with a private coach costs about €80. This is less than "+Math.ceil(y.y/8000)+" of those hours, for a whole year.</li></ul>"
      +(y.t===1&&left!=null&&left<100?'<p class="small">Founding places left: <b>'+nf(left)+"</b> of 100.</p>":"")
      +'<button type="button" class="btn btn-primary lc155-go" data-lc155-af="year">Get my '+E(n==="Pro"?"Pro":n)+" year</button>"
      +'<button type="button" class="btn btn-ghost lc155-go" data-lc155-af="month">Stay monthly at '+E(eur(std))+"</button>"
      +'<p class="small muted">'+(end?"Do nothing and your plan goes on at "+E(eur(std))+" a month from "+E(end)+", unless you cancelled. ":"")+'Want to stop? <button type="button" class="lc155-link" data-lc155-manage>Manage or cancel</button></p></div>'}
  function yearPayHTML(){const y=yr();return'<div class="lc155-af"><h3>'+E(RATE[y.t]||"Pro")+' year</h3><ul class="lc155-rules"><li>'+E(eur(y.y))+" today, then the same every year until you cancel.</li><li>Your monthly plan stops by itself: you never pay twice. The days you already paid for are added to your year.</li><li>Cancel any time in Account > Manage subscription.</li></ul>"
      +'<label class="lc99-ok"><input type="checkbox" data-lc155-yok> <span data-lc155-ywords>'+E(yearWords(y))+'</span></label><button type="button" class="btn btn-primary lc155-go" data-lc155-af="pay" disabled>'+ic("lock")+" Pay "+E(eur(y.y))+' securely</button><button type="button" class="lc155-quiet" data-lc155-af="back">Back</button><p class="lc155-err" data-lc155-err role="alert"></p></div>'}
  let AF=null,busyAf=false;
  async function openAfter(o){
    o=o||{};if(AF||Q(".sheet-wrap"))return null;const pv=!!o.preview;
    let picked=false;
    const paint=h=>{const b=Q("[data-lc155-afbox]",AF&&AF.el);if(b){b.innerHTML=(pv?'<p class="lc155-prev">Preview: nothing is sent or paid.</p>':"")+h;try{AF.el.querySelector(".sheet").scrollTop=0}catch(e){}}};
    /* the app may hold an automatic sheet back for a moment (LC83: one at a time), so everything hangs on onMount; it is marked shown when it is really there */
    openSheet({title:"Your month of Pro",cls:"lc155-sheet",noFocus:true,html:'<div data-lc155-afbox></div>',onClose(){AF=null;if(!pv&&!picked)rpc("lc155_follow",{p_event:"closed"})},onMount(sh){AF=sh;
    if(o.auto){if(S&&S.after)S.after.due=false;rpc("lc155_follow",{p_event:"shown"}).then(m=>{if(m&&m.ok===false){picked=true;if(AF)AF.close()}})}
    AF.el.addEventListener("submit",async e=>{const f=e.target;if(!f.matches("[data-lc155-fb]"))return;e.preventDefault();e.stopPropagation();const p={rating:(f.elements.rating&&f.elements.rating.value)||"",praise:f.elements.praise.value.trim(),improve:f.elements.improve.value.trim()};
      if(!p.rating&&!p.praise&&!p.improve){Q("[data-lc155-err]",f).textContent="Pick a number or write one line, or tap Skip.";return}
      if(!pv){const b=Q("button[type=submit]",f);b.disabled=true;const r=await rpc("lc141_feedback_add",{p_device:dev(),p_token:null,p:p});if(!r||(!r.ok&&r.error!=="rate")){b.disabled=false;Q("[data-lc155-err]",f).textContent="That was not sent. Try again, or tap Skip.";return}say("Thank you. I read every answer.")}
      paint(yearHTML())});
    AF.el.addEventListener("change",e=>{if(e.target.matches("[data-lc155-yok]")){const b=Q('[data-lc155-af="pay"]',AF.el);if(b)b.disabled=!e.target.checked}});
    AF.el.addEventListener("click",async e=>{const b=e.target.closest("[data-lc155-af]");if(!b)return;const a=b.getAttribute("data-lc155-af");
      if(a==="skip"||a==="back")return paint(yearHTML());if(a==="year")return paint(yearPayHTML());
      if(a==="month"){picked=true;if(!pv)rpc("lc155_follow",{p_event:"month"});AF.close();say("Fine. You stay on the monthly plan.");return}
      if(a!=="pay")return;const er=Q("[data-lc155-err]",AF.el);if(!Q("[data-lc155-yok]",AF.el).checked)return;if(pv){er.textContent="Preview: this opens the Stripe page.";return}
      b.disabled=true;er.textContent="";const r=await post("newyear-year",{consent:true,consent_v:cv(),consent_text:Q("[data-lc155-ywords]",AF.el).textContent,yearly_cents:yr().y});
      if(r&&r.ok&&/^https:\/\/checkout\.stripe\.com\//.test(r.url||"")){picked=true;rpc("lc155_follow",{p_event:"year"});location.href=r.url;return}
      if(r&&r.reason==="changed"){try{localStorage.removeItem("lc155-month")}catch(x){}await load(true);paint(yearHTML());say("The price changed while this was open. Here is the new one.","bad");return}
      b.disabled=false;er.textContent=r&&r.reason==="already_member"?"You already have a yearly plan.":WHY[r&&r.reason]||"That did not work. Nothing was charged. Try again."});
    paint(o.step==="year"?yearHTML():fbHTML())}});return AF}
  const CALM=/^(home|community|upgrades|account|quests|system)$/;
  async function checkAfter(){if(busyAf||!signed()||owner()||quiet()||!CALM.test(route())||Q(".sheet-wrap"))return;busyAf=true;try{const s=await load();if(s&&s.after&&s.after.due&&!Q(".sheet-wrap")&&CALM.test(route()))await openAfter({auto:true})}catch(e){}finally{busyAf=false}}

  /* ---------------- 6. manage subscription ---------------- */
  const cv=()=>(typeof LC99!=="undefined"&&LC99._t&&LC99._t.CONSENT_V)||"w2-2026-11-23";
  const dday=ms=>new Date(ms).toLocaleDateString("en-GB",{day:"numeric",month:"long",year:"numeric",timeZone:"Europe/Brussels"});
  function subHTML(x){const per=x.every==="year"?"a year":"a month";
    return'<div class="lc155-sub" data-lc155-sub="'+E(x.id)+'">'+(x.stopping?"<p><b>Cancelled.</b> "+(x.trial?"Your free days run until ":"You keep everything until ")+"<b>"+E(dday(x.end))+"</b>. After that nothing is charged.</p>"
      :"<p>"+(x.trial?"<b>Free trial until "+E(dday(x.end))+".</b> Then "+E(eur(x.next_cents))+(x.next_cents!==x.cents?" for your first month, then "+E(eur(x.cents))+" "+per:" "+per)+".":"<b>"+E(eur(x.cents))+" "+per+".</b> Next payment on <b>"+E(dday(x.end))+"</b>.")+"</p>")
      +'<div class="btn-row">'+(x.stopping?'<button type="button" class="btn btn-primary" data-lc155-ms="resume">Keep my subscription</button>':'<button type="button" class="btn btn-ghost" data-lc155-ms="ask">Cancel subscription</button>')+'<button type="button" class="btn btn-ghost" data-lc155-ms="portal">Card and invoices</button></div>'
      +'<div class="lc155-sure" data-lc155-sure hidden><p>'+(x.trial?"Cancel now and you pay nothing. You keep Pro until "+E(dday(x.end))+".":"You keep Pro until "+E(dday(x.end))+". After that nothing is charged.")+'</p><div class="btn-row"><button type="button" class="btn btn-primary" data-lc155-ms="cancel">Yes, cancel</button><button type="button" class="btn btn-ghost" data-lc155-ms="no">Go back</button></div></div></div>'}
  async function manage(){
    if(!signed())return signIn();
    const old=Q(".lc155-sheet");if(AF){AF.close()}else if(old)return;
    const sh=openSheet({title:"Manage subscription",cls:"lc155-msheet",noFocus:true,html:'<div data-lc155-mbox><p class="muted">Loading…</p></div><p class="lc155-err" data-lc155-err role="alert"></p><p class="small muted">Bought it less than 14 days ago? You can also <a href="#withdraw">withdraw from the contract</a> and get the unused days back.</p>'}),box=Q("[data-lc155-mbox]",sh.el),err=Q("[data-lc155-err]",sh.el);
    const draw=async()=>{const r=await post("mysub",{op:"get"});if(!r||!r.ok){box.innerHTML='<p>I could not load your subscription. Try again in a minute, or message me in the <a href="#coach-chat">coach chat</a> and I stop it for you.</p>';return}
      box.innerHTML=r.subs.length?r.subs.map(subHTML).join(""):'<p>There is no running subscription on this account. Paid with another e-mail? Sign in with that one, or message me in the <a href="#coach-chat">coach chat</a>.</p>'};
    sh.el.addEventListener("click",async e=>{const b=e.target.closest("[data-lc155-ms]");if(!b)return;const w=b.closest("[data-lc155-sub]"),a=b.getAttribute("data-lc155-ms"),sure=Q("[data-lc155-sure]",w);err.textContent="";
      if(a==="ask"){sure.hidden=false;return}if(a==="no"){sure.hidden=true;return}
      b.disabled=true;const r=await post("mysub",{op:a,id:w.getAttribute("data-lc155-sub")});b.disabled=false;
      if(a==="portal"){if(r&&r.ok&&/^https:\/\/billing\.stripe\.com\//.test(r.url||"")){location.href=r.url;return}err.textContent="Stripe's page is not available right now. Message me in the coach chat for an invoice or a new card.";return}
      if(!r||!r.ok){err.textContent="That did not work. Try again, or message me in the coach chat and I stop it for you.";return}
      w.outerHTML=subHTML(r.sub);say(a==="cancel"?"Cancelled. Nothing more is charged.":"Good. Your subscription goes on.");try{LC97.refresh&&LC97.refresh()}catch(x){}});
    await draw();return sh}
  const payer=()=>{try{if(+((App.access||{}).tier||0)>=2)return true}catch(e){}return !!(S&&S.after)};
  function paintManage(){const v=Q("#view"),r=route();if(!v)return;const old=Q("[data-lc155-mcard]",v),want=(r==="account"||r==="upgrades")&&signed()&&!owner()&&payer();if(!want){if(old)old.remove();return}if(old)return;
    const a=S&&S.after,d=D.createElement("section");d.className="panel pad lc155-mcard";d.setAttribute("data-lc155-mcard","");
    d.innerHTML="<b>Your subscription</b><span class=\"small muted\">See your next payment, cancel, or change your card.</span><div class=\"btn-row\"><button type=\"button\" class=\"btn btn-ghost\" data-lc155-manage>Manage subscription</button>"+(a&&a.can_year?'<button type="button" class="btn btn-primary" data-lc155-toyear>Switch to the yearly price</button>':"")+"</div>";
    const g=Q("[data-lc88]",v)||Q(".lc88",v);if(g&&g.parentNode===v)g.after(d);else v.prepend(d)}

  /* ---------------- 2. the giveaway ---------------- */
  const GE={closed:"The giveaway is closed.",bad_email:"That e-mail does not look right.",bad_url:"Use a link that starts with https://",empty:"Tick the box or add your promo first.",slow_down:"That is enough for today. Try again tomorrow.",sign_in:"This e-mail is already in. Sign in with it to change your entry."};
  function gwHTML(s){
    const g=s&&s.gw;if(!g||!g.on)return"";const loc=st().gw||{},mail=g.mail||(!s.signed_in&&loc.mail),viaL=!!st().mailLink,pr=g.promo||(!s.signed_in&&loc.promo)||"",pu=g.promo_url||(!s.signed_in&&loc.url)||"";
    return'<section class="lc155-card lc155-gw" data-lc155-gw><p class="lc155-k">'+ic("gift")+' Giveaway</p><h2>Win 3 free months of Pro, twice</h2>'
      +'<ol class="lc155-rules"><li><b>Read my e-mail before 1 February</b> and confirm it here: you have a chance at 3 free months.</li><li><b>Make the best promo</b> for Lanckriet Chess (a video, a post, a story, an idea): the best one when the giveaway closes wins another 3 free months.</li></ol>'
      +cdHTML(g.ends_at,"Closes "+lastDay(g.ends_at)+" at midnight:")
      +(mail||pr||pu?'<p class="lc155-status is-ok">'+ic("circle-check")+" You are in: "+[mail?"e-mail read":"",pr||pu?"promo sent":""].filter(Boolean).join(" and ")+".</p>":"")
      +'<form data-lc155-gwform>'+(s.signed_in?"":'<label>Your e-mail<input name="email" type="email" required maxlength="190" autocomplete="email" value="'+E(loc.email||"")+'"></label>')
      +'<label class="lc99-ok"><input type="checkbox" name="mail"'+(mail?" checked":"")+"> <span>I read Kyenzo's e-mail"+(viaL&&!mail?" (you came from its link: tick this to confirm)":"")+"</span></label>"
      +'<label>Your promo (optional)<textarea name="promo" rows="2" maxlength="600" placeholder="What did you make? Or paste your text here.">'+E(pr)+'</textarea></label><label>Link to it (optional)<input name="url" type="url" maxlength="300" placeholder="https://" value="'+E(pu)+'"></label>'
      +'<button class="btn btn-primary" type="submit">'+(mail||pr?"Save my entry":"Join the giveaway")+'</button><p class="lc155-err" data-lc155-err role="alert"></p>'
      +'<p class="small muted">Free, no purchase needed. One entry per person. I use your e-mail only for this giveaway: you are not signed up for anything else. I pick the best promo myself and message the winners after it closes.</p></form></section>'}
  async function join(f){
    const v=n=>String((f.elements[n]&&f.elements[n].value)||"").trim(),mail=!!f.elements.mail.checked,err=Q("[data-lc155-err]",f),b=Q("button[type=submit]",f);b.disabled=true;err.textContent="";
    const r=await rpc("lc155_gw_join",{p_email:v("email"),p_mail:mail,p_via:st().mailLink?"link":"self",p_promo:v("promo"),p_url:v("url"),p_device:dev()});b.disabled=false;
    if(!r||!r.ok){err.textContent=GE[r&&r.reason]||"That did not work. Try again.";return}
    if(!S.signed_in)put({gw:{email:v("email"),mail:mail||!!(st().gw||{}).mail,promo:v("promo"),url:v("url")}});
    say("You are in. Good luck!");await load(true);paintAll();
  }

  /* ---------------- 3. everything included: real counts only ---------------- */
  function counts(){
    try{const C=CONTENT||{},cc=C.courses||{},ln=(C.openings||[]).filter(o=>o&&o.tree&&!/model games/i.test(o.group||"")),x=typeof LC145!=="undefined"&&LC145.inside?LC145.inside():null,k=(S&&S.counts)||{};
      return{op:new Set(ln.map(o=>o.tree)).size,lines:ln.length,groups:new Set(ln.map(o=>o.group)).size,mg:(cc.middlegame||[]).length,eg:(cc.endgame||[]).length,mgp:x?x.mg:0,egp:x?x.eg:0,games:+k.games||0,pos:+k.positions||0,mgg:+k.mg_games||0,egg:+k.eg_games||0,opg:+k.op_games||0}}catch(e){return null}
  }
  function valueHTML(){
    const c=counts();if(!c||!c.op)return"";const n=nf,row=(i,t,d,href,b)=>'<li><a href="'+href+'">'+ic(i)+"<span><b>"+t+"</b>"+(b?' <em class="lc155-num">'+b+"</em>":"")+"<small>"+d+"</small></span></a></li>";
    const stat=(v,l)=>'<div><b>'+E(v)+"</b><small>"+E(l)+"</small></div>",ex=((S&&S.extra)||[]).filter(x=>x&&x.label&&x.value);
    return'<section class="lc155-card" data-lc155-value><p class="lc155-k">'+ic("box-open")+' Everything included in Pro</p><div class="lc155-stats">'
      +stat(n(c.op),"opening chapters")+stat(n(c.lines),"opening lines")+stat(n(c.mg),"middlegame chapters")+stat(n(c.eg),"endgame chapters")+(c.games?stat(n(c.games),"example games, all my own"):"")+(c.pos?stat(n(c.pos),"positions from those games"):"")+(c.mgp+c.egp?stat(n(c.mgp+c.egp),"middlegame and endgame exercises"):"")+ex.map(x=>stat(x.value,x.label)).join("")+"</div><ul class=\"lc155-inc\">"
      +row("chess-knight","MSPC System","Move, Specifics, Priorities, Calculation: one way to think on every move","#learn-mspc")
      +row("layer-group","Triple-T Method","Think, Theory, Trim: what to train and in which order","#system")
      +row("magnifying-glass-chart","How to Analyze Your Game Like a Pro","Trim your own games: the mistake, the reason and the next step","#trim")
      +row("book-open","Complete Opening Repertoire","White and Black, every level · "+n(c.lines)+" lines"+(c.opg?" · example games: "+n(c.opg):""),"#openings",n(c.op)+" chapters")
      +(c.games?row("flask","Try new: MSPC System + example games","PGN example games I played myself, turned into positions to solve","#kgames",n(c.games)+" games"):"")
      +row("chess-board","Middlegame Strategy","Plans, structures and sacrifices"+(c.mgg?" · example games: "+n(c.mgg):""),"#middlegame",n(c.mg)+" chapters")
      +row("chess-king","Endgames","The endings you need, step by step"+(c.egg?" · example games: "+n(c.egg):""),"#endgame",n(c.eg)+" chapters")
      +'</ul><p class="small muted">Counted live from the app. One example game can show up in more than one part.</p></section>'}

  /* ---------------- the page and the small cards ---------------- */
  function pageHTML(s){return'<div class="lc155-page">'+offerHTML(s)+gwHTML(s)+valueHTML()+'<p class="small muted"><a href="#upgrades">All plans and prices</a> · <a href="/terms.html">Terms</a> · <a href="#withdraw">Withdraw from contract here</a></p></div>'}
  function paintPage(){const v=Q("#view");if(!v||route()!=="new-year")return;const f=Q("[data-lc155-gwform]",v);if(f&&f.contains(D.activeElement))return;v.innerHTML=pageHTML(S)}
  function mount(v){v.innerHTML='<p class="muted">Loading…</p>';load().then(()=>{if(route()==="new-year")v.innerHTML=pageHTML(S)})}
  function quiet(){try{if(window.__lcSim||sessionStorage.getItem("lc150-film"))return true}catch(e){}
    try{if(!App.onboarded)return true}catch(e){}try{if(typeof LC140!=="undefined"&&LC140.dmFirst())return true}catch(e){}return false}
  function cardHTML(){
    const o=S&&S.offer,g=S&&S.gw,off=o&&(o.why==="ok"||o.why==="sign_in"),gw=g&&g.on;if(!off&&!gw)return"";const p=off?plan(o,nowMs()):null;
    return(off?'<a class="lc155-mini" href="#new-year"><b>'+ic(p.cut?"champagne-glasses":"bolt")+(p.cut?" New Year: Pro for "+E(eur(p.first))+" your first month":" Pro from "+E(eur(p.std))+" a month")+"</b><small>"+(p.cut?"Then "+E(eur(p.std))+" a month until you cancel. Once per account. ":"Entry price, once per account. ")+(p.days?p.days+" free days first. ":"")+"</small>"+(p.cut?cdHTML(o.ends_at,"Ends in"):"")+"</a>":"")
      +(gw?'<a class="lc155-mini is-gw" href="#new-year"><b>'+ic("gift")+" Giveaway: win 3 free months of Pro</b><small>"+(g.mail||(st().gw||{}).mail?"You are in. Send your best promo for another 3 months. ":"Read my e-mail and confirm it. The best promo wins another 3 months. ")+"</small>"+cdHTML(g.ends_at,"Closes in")+"</a>":"")}
  function paintCards(){
    const r=route(),v=Q("#view");if(!v)return;const old=Q("[data-lc155-cards]",v);
    if(["upgrades","home","community"].indexOf(r)<0||quiet()||!(S&&S.ok)){if(old)old.remove();return}
    if(r!=="upgrades"&&Date.now()-(+st().hide||0)<3*864e5){if(old)old.remove();return}
    const h=cardHTML();if(!h){if(old)old.remove();return}
    const d=old||D.createElement("div");d.setAttribute("data-lc155-cards","");d.className="lc155-cards";d.innerHTML=h+(r!=="upgrades"?'<button type="button" class="lc155-x" data-lc155-hide aria-label="Hide for 3 days">×</button>':"");
    if(!old){const g=Q("[data-lc88]",v)||Q(".lc88",v);if(g&&g.parentNode===v)g.after(d);else v.prepend(d)}
  }
  function paintAll(){try{paintPage();paintCards();paintManage()}catch(e){console.error("lc155",e)}}

  /* ---------------- 4. All Links & Checkout Hub (owner; drawn inside lc122's onboarding card) ---------------- */
  let H=null,HE="";
  /* Kyenzo's DM texts: the numbers come from the app, the prices from the server */
  const DMS=[["DM message: the New Year sale"],["Follow-up: no answer after 2 or 3 days"],["Last day: 10 January"]];
  function dmText(i){
    const c=counts()||{},o=(H&&H.offer)||{},ny=eur(+o.ny_cents||999),std=eur(+o.std_cents||1999),m=eur(monthly()),last=o.ny_ends?lastDay(o.ny_ends):"10 January",L=PROD+"/newyear";
    if(i===1)return"Hey, did you see my New Year sale? A full month of Pro for "+ny+" instead of "+m+", and if you never had the free trial you pay €0 today and get 7 days on top.\n\nWhat do you want to fix first this year: openings, middlegame or endgames? Then I tell you where to start.\n\n"+L;
    if(i===2)return"Hey, last day for the New Year sale. Tonight at midnight the "+ny+" price for your first month of Pro is gone.\n\n"+L+"\n\nAfter that month it's "+std+" a month, and you can cancel any time.";
    return"Hey! Big New Year sale to start the year strong 🎉\n\nYour first month of Pro: "+ny+" instead of "+m+".\n\nYou get everything I use myself:\n♟️ My full opening repertoire: "+nf(c.groups)+" openings, "+nf(c.op)+" chapters, "+nf(c.lines)+" lines\n♟️ "+nf(c.mg)+" middlegame chapters, so you always have a plan\n♟️ "+nf(c.eg)+" endgame chapters, so you know how to finish a winning game\n♟️ "+nf(c.games)+" of my own games as examples, with positions to solve\n♟️ My MSPC thinking system and a training schedule made from YOUR games\n\nOne hour with a private coach costs about €80. This is a whole month for "+ny+".\n\nNever had the free trial? Then you get 7 free days on top and pay €0 today.\n\n👉 "+L+"\n\nOnly until "+last+", once per person. After the first month it's "+std+" a month, and you can cancel any time in the app.\n\nQuestions? Just reply, I answer myself."}
  const badge=(t,k)=>'<em class="lc155-b is-'+k+'">'+E(t)+"</em>";
  const linkRow=(l,url,b,extra)=>'<div class="lc155-l"><div><b>'+E(l)+"</b> "+b+'<input readonly aria-label="'+E(l)+'" value="'+E(url||"")+'" placeholder="Missing: paste the address below"></div><span class="btn-row">'+(url?'<button type="button" class="btn btn-primary btn-sm" data-lc155-copy="'+E(url)+'">'+ic("copy")+" Copy</button>":"")+(extra||"")+"</span></div>";
  function hubInner(){
    if(!H)return'<p class="muted small">'+(HE?E(HE):"Loading the links…")+"</p>";
    const c=H.offer||{},on=c.on===true,t=new Date(H.now).getTime(),ny=t<new Date(c.ny_ends).getTime(),gw=c.gw_on===true&&t<new Date(c.gw_ends).getTime(),dm=k=>(H.dm||[]).find(x=>x.tier===k)||null;
    const dmRow=(k,l)=>{const x=dm(k),ok=x&&x.active&&/^https:\/\/buy\.stripe\.com\//.test(x.url||"");return linkRow(l+(x&&+x.cents?" · "+eur(+x.cents):""),PROD+"/buy/"+k,ok?badge("Live","ok"):badge("Missing","bad"),'<a class="btn btn-ghost btn-sm" href="#dm-sales">Change</a>')};
    const items=H.links||[],form=(x,i)=>'<div class="lc155-f"><input name="label" maxlength="80" placeholder="Name" aria-label="Name" value="'+E(x.label||"")+'"><input name="url" maxlength="500" placeholder="Paste the address: https://" aria-label="Address" value="'+E(x.url||"")+'"><select name="group" aria-label="Group"><option value="campaign"'+(x.group!=="ref"?" selected":"")+'>Campaign</option><option value="ref"'+(x.group==="ref"?" selected":"")+">Partner / ref</option></select></div>";
    const list=g=>items.filter(x=>(x.group||"campaign")===g).map(x=>linkRow(x.label,x.url,x.url?badge("Filled in","ok"):badge("Missing","bad"))).join("");
    const rows=items.length?items.slice():[{label:"Christmas offer",url:"",group:"campaign"}];while(rows.length<Math.max(3,items.length+1))rows.push({label:"",url:"",group:"campaign"});
    const ex=(c.extra||[]).slice();while(ex.length<3)ex.push({label:"",value:""});const en=(H.entries||[]).filter(x=>!x.team);
    return'<h4>Checkout: New Year and entry price</h4><div class="btn-row"><button type="button" class="btn '+(on?"btn-ghost":"btn-primary")+' btn-sm" data-lc155-set="on" data-v="'+!on+'">'+(on?"Switch the offer off":"Switch the offer on")+'</button><button type="button" class="btn '+(c.gw_on?"btn-ghost":"btn-primary")+' btn-sm" data-lc155-set="gw_on" data-v="'+!c.gw_on+'">'+(c.gw_on?"Switch the giveaway off":"Switch the giveaway on")+"</button></div>"
      +linkRow("New Year Pro · "+eur(+c.ny_cents)+" first month",PROD+"/newyear",!on?badge("Off","bad"):ny?badge("Live until "+lastDay(c.ny_ends),"ok"):badge("Ended","bad"))
      +linkRow("Pro entry price · "+eur(+c.std_cents)+" a month",PROD+"/app.html?src=pro#new-year",!on?badge("Off","bad"):ny?badge("Shows "+eur(+c.ny_cents)+" first until "+lastDay(c.ny_ends),"mid"):badge("Live","ok"))
      +DMS.map((m,i)=>'<details class="lc122-det"'+(i?"":" open")+'><summary class="small">'+ic("comment")+" "+E(m[0])+'</summary><textarea readonly rows="'+(i?6:12)+'" class="lc155-dm" aria-label="'+E(m[0])+'">'+E(dmText(i))+'</textarea><button type="button" class="btn btn-primary btn-sm" data-lc155-copy="'+E(dmText(i))+'">'+ic("copy")+" Copy message</button></details>").join("")
      +'<button type="button" class="btn btn-ghost btn-sm" data-lc155-afpv>'+ic("eye")+" See the pop-up after their first month</button>"
      +'<p class="small muted">Claimed: '+nf(H.claims.paid)+" ("+nf(H.claims.newyear)+" at the New Year price). Checkouts open now: "+nf(H.claims.open)+".</p>"
      +"<h4>Checkout: fixed links</h4>"+dmRow("pro","Founding year (Pro)")+dmRow("vip","VIP year")+dmRow("ebook","Book: The 2000+ Blueprint")
      +"<h4>Giveaway</h4>"+linkRow("Link for your e-mail (marks it as read)",PROD+"/app.html?src=mail&gw=mail#new-year",gw?badge("Open until "+lastDay(c.gw_ends),"ok"):badge("Closed","bad"))
      +'<details class="lc122-det"><summary class="small">Entries: '+nf(en.length)+" · read the e-mail: "+nf(en.filter(x=>x.mail).length)+" · promos: "+nf(en.filter(x=>x.promo||x.url).length)+"</summary>"+(en.length?'<ul class="lc155-en">'+en.map(x=>"<li><b>"+E(x.email)+"</b> "+(x.mail?badge(x.via==="link"?"Read, via the link":"Read","ok"):"")+(x.promo?"<br>"+E(x.promo):"")+(x.url?'<br><a href="'+E(x.url)+'" target="_blank" rel="noopener noreferrer">'+E(x.url)+"</a>":"")+"</li>").join("")+'</ul><button type="button" class="btn btn-ghost btn-sm" data-lc155-csv>'+ic("download")+" Export CSV</button>":'<p class="small muted">Nobody yet.</p>')+"</details>"
      +"<h4>Christmas and campaign links</h4>"+(list("campaign")||'<p class="small muted">None yet. Fill them in below.</p>')
      +"<h4>Partner and ref links</h4>"+(H.partners||[]).map(x=>linkRow(x.name||x.slug,PROD+"/l/"+x.slug,x.active?badge("Live","ok"):badge("Stopped","bad"))).join("")+list("ref")+(!(H.partners||[]).length&&!list("ref")?'<p class="small muted">No partners yet. <a href="#partners-admin">Add a partner</a></p>':"")
      +'<form data-lc155-linkform><details class="lc122-det"'+(items.length?"":" open")+'><summary class="small">'+ic("pen")+" Fill in or change links</summary>"+rows.map(form).join("")+'<p class="small muted">Empty the name to remove a row.</p><button class="btn btn-primary btn-sm" type="submit">Save links</button><p class="lc155-err" data-lc155-err role="alert"></p></details></form>'
      +'<form data-lc155-exform><details class="lc122-det"><summary class="small">'+ic("pen")+" Extra number cards on the offer page</summary>"+ex.map(x=>'<div class="lc155-f"><input name="value" maxlength="20" placeholder="Number" aria-label="Number" value="'+E(x.value||"")+'"><input name="label" maxlength="60" placeholder="What it counts" aria-label="What it counts" value="'+E(x.label||"")+'"></div>').join("")+'<p class="small muted">Only fill in numbers that are true. Empty cards stay hidden.</p><button class="btn btn-ghost btn-sm" type="submit">Save cards</button></details></form>'}
  function hubHTML(){setTimeout(()=>loadHub(false),0);return'<div class="lc155-hub" data-lc155-hub>'+hubInner()+"</div>"}
  let HP=false,HAT=0;
  async function loadHub(force){if(HP||(!force&&H&&Date.now()-HAT<6e4))return;HP=true;try{const r=await rpc("lc155_admin",{});if(r&&r.ok){H=r;HAT=Date.now();HE=""}else HE="The links could not be loaded. Is sql/20261223100000_lc155 live, and are you signed in as the owner?"}finally{HP=false}
    const b=Q("[data-lc155-hub]");if(b&&!b.contains(D.activeElement)||force&&b)b.innerHTML=hubInner()}
  async function save(p,err){const r=await rpc("lc155_save",{p:p});if(r&&r.ok){say("Saved");await loadHub(true);load(true);return true}const m=r&&r.reason==="bad_url"?"“"+(r.label||"A link")+"”: use an address that starts with https://":"Not saved. Try again.";if(err)err.textContent=m;else say(m,"bad");return false}
  function csv(){const q=v=>{let s=String(v==null?"":v);if(/^[=+\-@\t\r]/.test(s))s="'"+s;return'"'+s.replace(/"/g,'""')+'"'},R=[["email","read","via","promo","url","joined"]].concat((H.entries||[]).filter(x=>!x.team).map(x=>[x.email,x.mail?"yes":"no",x.via||"",x.promo,x.url,x.at]));
    const a=D.createElement("a");a.href=URL.createObjectURL(new Blob([R.map(r=>r.map(q).join(",")).join("\n")],{type:"text/csv"}));a.download="giveaway-entries.csv";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}
  async function copy(t){try{await navigator.clipboard.writeText(t);say("Copied")}catch(e){try{prompt("Copy this:",t)}catch(e2){}}}

  /* ---------------- events ---------------- */
  function onClick(e){
    const t=e.target;if(!t||!t.closest)return;let b;
    if((b=t.closest("[data-lc155-buy]")))return void buy(b);
    if(t.closest("[data-lc155-signin]"))return signIn();
    if(t.closest("[data-lc155-manage]")){e.preventDefault();return void manage()}
    if(t.closest("[data-lc155-toyear]")){e.preventDefault();return void openAfter({step:"year"})}
    if(t.closest("[data-lc155-afpv]")){e.preventDefault();return void openAfter({preview:true})}
    if(t.closest("[data-lc155-hide]")){e.preventDefault();put({hide:Date.now()});return paintCards()}
    if((b=t.closest("[data-lc155-copy]")))return void copy(b.getAttribute("data-lc155-copy"));
    if((b=t.closest("[data-lc155-set]"))){b.disabled=true;return void save({[b.getAttribute("data-lc155-set")]:b.getAttribute("data-v")==="true"}).then(()=>{b.disabled=false})}
    if(t.closest("[data-lc155-csv]"))return csv();
  }
  function onChange(e){const c=e.target;if(c&&c.matches&&c.matches("[data-lc155-ok]")){const b=Q("[data-lc155-buy]",c.closest("[data-lc155-offer]"));if(b)b.disabled=!c.checked}}
  function onSubmit(e){
    const f=e.target;if(!f||!f.matches)return;const rows=()=>QA(".lc155-f",f).map(r=>{const o={};QA("input,select",r).forEach(i=>o[i.name]=i.value.trim());return o});
    if(f.matches("[data-lc155-gwform]")){e.preventDefault();join(f)}
    else if(f.matches("[data-lc155-linkform]")){e.preventDefault();save({links:rows().filter(x=>x.label||x.url).map(x=>x.label?x:Object.assign(x,{label:x.url.replace(/^https:\/\//,"").slice(0,40)}))},Q("[data-lc155-err]",f))}
    else if(f.matches("[data-lc155-exform]")){e.preventDefault();save({extra:rows().filter(x=>x.label&&x.value)})}
  }
  function css(){if(Q("#lc155-css"))return;const s=D.createElement("style");s.id="lc155-css";
    s.textContent="#view:has(.lc155-page)>#lc88,#view:has(.lc155-page)>.lc88{display:none!important}.lc155-page{display:grid;gap:16px;max-width:760px;margin:0 auto}.lc155-card{background:#1e293b;border:1px solid #334155;border-radius:16px;padding:16px;min-width:0}.lc155-offer{border-color:#38bdf8}.lc155-gw{border-color:#fbbf24}.lc155-card h2{font-size:22px;line-height:1.25;margin:4px 0 10px}.lc155-card h3{font-size:16px;margin:0 0 6px}.lc155-k{color:#38bdf8;font-weight:700;margin:0}.lc155-gw .lc155-k{color:#fbbf24}"
      +".lc155-price{display:flex;flex-wrap:wrap;gap:18px;align-items:flex-end;margin:0 0 12px}.lc155-price span{display:grid}.lc155-price small{color:#94a3b8;font-size:12px}.lc155-was s{font-size:20px;color:#94a3b8}.lc155-std b{font-size:22px}.lc155-now b{font-size:40px;line-height:1;color:#38bdf8}.lc155-cd{display:inline-block;font-size:14px;color:#cbd5e1}.lc155-cd b{color:#fbbf24;font-variant-numeric:tabular-nums}"
      +".lc155-status{margin:12px 0;padding:10px 12px;border-radius:10px;background:#0f172a}.lc155-status.is-ok i{color:#4ade80}.lc155-bill table{width:100%;border-collapse:collapse;margin:0 0 10px;font-size:14px}.lc155-bill th{text-align:left;font-weight:500;white-space:nowrap}.lc155-bill th,.lc155-bill td{padding:7px 8px 7px 0;border-bottom:1px solid #334155;vertical-align:top}.lc155-rules{margin:0 0 12px;padding-left:20px;display:grid;gap:6px;font-size:14px;list-style:disc}ol.lc155-rules{list-style:decimal}.lc155-go{width:100%;min-height:48px;margin-top:12px}.lc155-err{color:#f87171;margin:8px 0 0}.lc155-err:empty{display:none}.lc155-prev{background:#422006;color:#fbbf24;border-radius:8px;padding:8px 10px;margin:0 0 10px}"
      +".lc155-gw form{display:grid;gap:10px;margin-top:12px}.lc155-gw form label:not(.lc99-ok){display:grid;gap:4px;font-size:14px}.lc155-gw input:not([type=checkbox]),.lc155-gw textarea,.lc155-f input,.lc155-f select,.lc155-l input{width:100%;min-width:0;background:#0f172a;color:#e2e8f0;border:1px solid #475569;border-radius:8px;padding:10px;font-size:16px}"
      +".lc155-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px;margin:12px 0}.lc155-stats div{background:#0f172a;border-radius:12px;padding:12px}.lc155-stats b{display:block;font-size:26px;line-height:1.1;color:#38bdf8}.lc155-stats small{color:#94a3b8}.lc155-inc{list-style:none;margin:0;padding:0}.lc155-inc a{display:flex;gap:12px;align-items:flex-start;padding:10px 0;border-top:1px solid #334155;color:inherit;text-decoration:none}.lc155-inc i{color:#38bdf8;margin-top:3px;width:20px;text-align:center}.lc155-inc small{display:block;color:#94a3b8}.lc155-num{font-style:normal;color:#38bdf8;font-weight:700}"
      +".lc155-cards{position:relative;display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:10px;margin:0 0 14px}.lc155-mini{display:grid;gap:4px;padding:12px 40px 12px 14px;border-radius:14px;background:#1e293b;border:1px solid #38bdf8;color:inherit;text-decoration:none}.lc155-mini.is-gw{border-color:#fbbf24}.lc155-mini small{color:#94a3b8}.lc155-x{position:absolute;right:0;top:0;width:44px;height:44px;background:none;border:0;color:#94a3b8;font-size:20px}"
      +".lc155-dm{width:100%;background:#0f172a;color:#e2e8f0;border:1px solid #475569;border-radius:8px;padding:10px;font-size:14px;margin:8px 0}.lc155-af{display:grid;gap:12px}.lc155-af form{display:grid;gap:12px}.lc155-af label:not(.lc99-ok){display:grid;gap:4px}.lc155-af textarea{background:#0f172a;color:#e2e8f0;border:1px solid #475569;border-radius:8px;padding:10px;font-size:16px}.lc155-stars{border:0;padding:0;margin:0;display:flex;flex-wrap:wrap;gap:8px}.lc155-stars legend{margin-bottom:6px}.lc155-stars label{display:block!important}.lc155-stars input{position:absolute;opacity:0}.lc155-stars span{display:grid;place-items:center;width:46px;height:46px;border-radius:10px;border:1px solid #475569;background:#0f172a;font-weight:700;cursor:pointer}.lc155-stars input:checked+span{background:#38bdf8;color:#0f172a}.lc155-stars input:focus-visible+span{outline:2px solid #fff}.lc155-quiet,.lc155-link{background:none;border:0;color:#94a3b8;text-decoration:underline;min-height:44px;cursor:pointer}.lc155-link{min-height:0;padding:0;color:#38bdf8}.lc155-sub{padding:12px 0;border-top:1px solid #334155}.lc155-sure{background:#0f172a;border-radius:10px;padding:12px;margin-top:10px}.lc155-mcard{display:grid;gap:6px;margin:0 0 14px}.lc155-hub h4{margin:16px 0 6px}.lc155-l{display:flex;flex-wrap:wrap;gap:8px;align-items:flex-end;padding:8px 0;border-top:1px solid #334155}.lc155-l>div{flex:1 1 260px;min-width:0}.lc155-l input{margin-top:4px;font-size:13px;padding:8px}.lc155-b{font-style:normal;font-size:12px;border-radius:999px;padding:1px 8px;background:#334155}.lc155-b.is-ok{background:#14532d;color:#bbf7d0}.lc155-b.is-bad{background:#7f1d1d;color:#fecaca}.lc155-b.is-mid{background:#713f12;color:#fde68a}.lc155-f{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}.lc155-f>*{flex:1 1 140px}.lc155-en{margin:8px 0;padding-left:18px;overflow-wrap:anywhere}";
    D.head.appendChild(s)}
  function init(){
    try{css();if(typeof MOUNT!=="undefined")MOUNT["new-year"]=v=>{mount(v);return()=>{}};
      try{const lv=LC26.levels,o=lv.minLevel;lv.minLevel=r=>r==="new-year"?1:o(r)}catch(e){}
      /* every Pro feature opens during this offer's free days too (LC111 holds the deepest levels back in the plain trial) */
      try{const A=window.__lcAccess,h=A&&A.trialHold;if(h)A.trialHold=function(){return st().claimed||(S&&S.after)?false:h.apply(A,arguments)}}catch(e){}
      /* while the New Year price is open, a Pro button leads to it: never a worse price than the one in the message */
      try{const op=LC90.open;LC90.open=function(o){if(o&&o.from&&o.from!=="vip"&&!o.preview&&best()){location.hash="#new-year";return}return op.apply(LC90,arguments)}}catch(e){}
      const q=new URLSearchParams(location.search);if(q.get("gw")==="mail"){put({mailLink:true});q.delete("gw");const s=q.toString();history.replaceState(history.state,"",location.pathname+(s?"?"+s:"")+location.hash)}
      D.addEventListener("click",onClick);D.addEventListener("change",onChange);D.addEventListener("submit",onSubmit);setInterval(tick,1000);
      W.addEventListener("lc39-signed-in",()=>{const back=Date.now()-(+st().back||0)<18e5;if(back)put({back:0});setTimeout(()=>load(true).then(()=>{if(back&&route()!=="new-year")location.hash="#new-year";paintAll()}),900)});
    }catch(e){console.error("lc155",e)}
  }
  /* #upgrades, Home and Community draw themselves again after their own data arrives: keep the cards, without a loop */
  let MO=null,MT=0;
  function watch(){const v=Q("#view");if(!v||typeof MutationObserver==="undefined"||(MO&&MO.__v===v))return;if(MO)MO.disconnect();
    MO=new MutationObserver(()=>{if(MT||["upgrades","home","community","account"].indexOf(route())<0||(Q("[data-lc155-cards]",v)&&Q("[data-lc155-mcard]",v)))return;MT=setTimeout(()=>{MT=0;try{if(S){paintCards();paintManage()}}catch(e){}},250)});MO.__v=v;MO.observe(v,{childList:true})}
  function afterRender(){watch();try{if(["upgrades","home","community","account"].indexOf(route())>=0)setTimeout(()=>load().then(()=>{paintCards();paintManage()}).catch(()=>{}),500);if(CALM.test(route()))setTimeout(checkAfter,6000)}catch(e){}}
  return{init:init,afterRender:afterRender,version:VERSION,hubHTML:hubHTML,manage:manage,openAfter:openAfter,best:best,renewText:renewText,state:()=>S,load:load,_t:{yearWords:yearWords,yearHTML:yearHTML,subHTML:subHTML,dmText:dmText,plan:plan,words:words,linesOf:linesOf,addMonth:addMonth,cd:cd,eur:eur,counts:counts,offerHTML:offerHTML,gwHTML:gwHTML,valueHTML:valueHTML,lastDay:lastDay,setS:s=>{S=s;SAT=Date.now()}}};
})();
/*@@end lc155*/
