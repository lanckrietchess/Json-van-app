/*@@module lc155*/
const LC155=(()=>{
  "use strict";
  /* LC155 (build 9.122.0, asked by Kyenzo on 23 Dec 2026): the New Year / Pro entry offer, the giveaway, "Everything included" and the
     All Links & Checkout Hub. Everything about money is decided by the server (public._lc155_offer, read by lc155_state and by the
     `newyear` route of the stripe function): on / off, the prices, the end date, once per account, the free days an account still has.
     1. #new-year: ONE test month per account (EUR 9.99 until 10 January, EUR 19.99 after it), then EUR 39 a month until cancelled or the
        founding year (9.126.0; before, the test month went on at EUR 19.99); the free
        trial comes first for an account that never had it. The struck price is the LIVE monthly Pro price (stripe `pricing`), never a
        made-up one. The dates are written out per account; the box of LC99 is unticked; the button is off until it is ticked.
     2. The giveaway (until 1 February, 9.124.0 / LC157): an Elo race. The most Elo gained in rated rapid or blitz since joining wins 3
        extra months of Pro. The start is the server's race_at; raceGain() recomputes every gain from the public Chess.com / Lichess games.
        Behind its own switch (gw_mail, off): read the e-mail (the mail's link /app.html?gw=mail#new-year, or the box) = a chance at 3 free
        months; the best promo wins another 3. No marketing consent is taken here.
     3. "Everything included": counted from CONTENT and the database (lc155_state.counts); extra cards only from numbers Kyenzo typed.
     5. After the month (9.123.0, LC156): from 3 days before the first paid month ends, once per account: one feedback question, then the
        yearly launch price (openAfter; the stripe route newyear-year stops the monthly plan and keeps its paid days).
     6. Manage subscription (9.123.0): manage() on Account and Upgrades: what renews and when, Cancel in two taps, undo, card and invoices.
     4. hubHTML(): inside the Social Media Manager's onboarding card (lc122.js, Automations). Compact cards on #upgrades, Home, Community. */
  const VERSION="9.132.2",W=window,D=document,PROD=(typeof window!=="undefined"&&window.__lcSite||"https://lanckrietchess.com");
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
    if(SP)return SP;if(!force&&S&&Date.now()-SAT<3e5)return S;
    SP=(async()=>{const r=await rpc("lc155_state",{});if(r&&r.ok){S=r;SAT=Date.now();SKEW=new Date(r.now).getTime()-Date.now()}else if(!S)S={ok:false};
      const m=ls.get("lc155-month",null);if(!m||Date.now()-m.at>216e5){const p=await post("pricing",{});if(p&&+p.monthly>0){const t=+p.tranche||4,y=Array.isArray(p.yearly)?+p.yearly[t-1]||0:0;ls.set("lc155-month",{at:Date.now(),c:+p.monthly,y:y,t:t,base:+p.base||0,fx:p.fx||null})}}
      try{if(typeof LC173!=="undefined")LC173.repaint()}catch(e){}   /* a price that was drawn before this answer came gets the real one */
      if(S&&S.offer&&S.offer.why==="used")put({claimed:true});
      if(S&&S.gw){ls.set("lc155-gw",{on:S.gw.on===true,ends_at:S.gw.ends_at||null,months:+S.gw.months||3,season:+S.gw.season||1});raceMenu()}
      return S})();
    try{return await SP}finally{SP=null}
  }
  /* 9.125.0: the giveaway that runs now (the Social menu, the script prompts of LC79 / LC64 and the old giveaway page ask this) */
  /* 9.138.0 (LC200): the race goes on in seasons: until 1 February (3 months of Pro), until 1 April, then every three months (one month of Pro). The server says which one runs */
  const monthsOf=g=>+(g&&g.months)||3,prize=g=>monthsOf(g)===1?"a month of Pro":monthsOf(g)+" extra months of Pro",seasonOf=g=>+(g&&g.season)||1,raceName=g=>seasonOf(g)>1?"Elo race, season "+seasonOf(g):"New Year Elo race";
  function race(){const g=S&&S.gw||ls.get("lc155-gw",null),e=g&&g.ends_at?new Date(g.ends_at).getTime():0,on=!!(g&&g.on===true&&e>nowMs());
    return{on:on,last:e?lastDay(g.ends_at):"",prize:prize(g),line:on?raceName(g)+" in the Lanckriet Chess app: whoever gains the most Elo in rated rapid or blitz games until "+lastDay(g.ends_at)+" wins "+prize(g)+". Free to join: "+PROD.replace("https://","")+"/race.":""}}
  function raceMenu(){try{const r=race();Nav5._t.GROUPS.forEach(g=>g.sections.forEach(s=>s.items.forEach(i=>{if(i.race&&r.last)i.note="The most Elo gained until "+r.last+" wins "+r.prize+". Free to join"})))}catch(e){}}
  /* LC191 (9.137.0): the price follows the country of the visitor. The server names the country and the factor (S.offer.fair, signed); the same sum as public._lc191_price */
  const fairOf=()=>S&&S.offer&&S.offer.fair||null;
  function fairPrice(c,f){if(!(f>0&&f<1)||!(c>0))return c;const t=c*f,b=Math.floor(t/100)*100;return Math.max(149,[b-1,b+49,b+99].sort((x,y)=>Math.abs(x-t)-Math.abs(y-t)||x-y)[0])}
  const fair=c=>{const f=fairOf();return f?fairPrice(c,+f.f):c};
  const landOf=c=>{try{return new Intl.DisplayNames(["en"],{type:"region"}).of(c)||""}catch(e){return""}};
  const fairHTML=()=>{const f=fairOf();return f?'<p class="lc155-fair">'+ic("earth-africa")+" <b>Your price in "+E(landOf(f.c)||"your country")+".</b> What Pro costs follows what things cost where you live.</p>":""};
  const fairSend=()=>{const f=fairOf();return f?{c:f.c,sig:f.sig}:undefined};
  const monthly=()=>{const m=ls.get("lc155-month",null);return fair(m&&+m.c>0?+m.c:3900)};
  const nowMs=()=>Date.now()+SKEW;
  function addMonth(ms){const d=new Date(ms),day=d.getUTCDate();d.setUTCDate(1);d.setUTCMonth(d.getUTCMonth()+1);d.setUTCDate(Math.min(day,new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0)).getUTCDate()));return d.getTime()}
  /* pure: what this account pays and when. 9.126.0 (asked by Kyenzo on 24 Dec 2026): ONE test month per account (month_cents, EUR 9.99 in the
     New Year sale), then the normal price std_cents (EUR 39) a month, or the founding year. The launch discount is on the year only. */
  /* 9.139.0 (Kyenzo, 30 Dec 2026: first the month, "gedownselled naar boek of free trail"): on the road of his one link (LC186.road) the first month is paid
     today. The free days are for somebody who says he wants to try it first (LC203, "Not right now" -> takeFree). The New Year page keeps them in front: his
     messages say so */
  const payNow=()=>{try{return !ls.get("lc155-free",0)&&route()!=="new-year"&&typeof LC186!=="undefined"&&LC186.road()}catch(e){return false}};
  function takeFree(){const m=Q("[data-lc155-mail]");if(m&&m.value.trim())put({mail:m.value.trim()});ls.set("lc155-free",Date.now());paintAll();try{LC186.repaint(true)}catch(e){}}
  function plan(o,t0){
    if(!o)return null;const has=o.trial_ok?+o.trial_days||0:0,days=has&&payNow()?0:has,first=+o.first_cents,std=+o.std_cents,pay1=t0+days*864e5,pay2=addMonth(pay1);
    return{days:days,has:has,first:first,std:std,month:+o.month_cents||std,ny:!!o.newyear,cut:first<std,today:days?0:first,pay1:pay1,pay2:pay2,free:Math.round((pay2-t0)/864e5)};
  }
  function cd(iso){let s=Math.max(0,Math.floor((new Date(iso).getTime()-nowMs())/1000));const d=Math.floor(s/86400);s-=d*86400;const h=Math.floor(s/3600);s-=h*3600;const m=Math.floor(s/60),p=x=>String(x).padStart(2,"0");return(d?d+"d ":"")+p(h)+"h "+p(m)+"m "+p(s-m*60)+"s"}
  const cdHTML=(iso,l)=>'<span class="lc155-cd">'+ic("clock")+" "+E(l)+' <b data-lc155-cd="'+E(iso)+'">'+cd(iso)+"</b></span>";
  function tick(){QA("[data-lc155-cd]").forEach(b=>{const iso=b.getAttribute("data-lc155-cd"),t=cd(iso);if(b.textContent!==t)b.textContent=t;
    if(new Date(iso).getTime()<=nowMs()&&!b.__done){b.__done=1;setTimeout(()=>load(true).then(paintAll),1500)}})}

  /* ---------------- 1. the offer ---------------- */
  function words(p){
    const keep="I can still withdraw within 14 days with “Withdraw from contract here” (Account); I then get all my money back.";
    return"I ask for Pro to start right away. "+(p.days?"I pay €0 today. After "+p.days+" free days I pay "+eur(p.first)+(p.cut?" for my first month":" a month"):"Today I pay "+eur(p.first)+" for my first month")+(p.cut||!p.days?", then "+eur(p.std)+" a month":"")+" until I cancel. "+keep}
  function linesOf(p){const L=[];
    if(p.days){L.push(["Today","€0","Your "+p.days+" free days start, with full Pro"]);L.push([date(p.pay1),eur(p.first),p.ny?"Your first paid month, New Year price":"Your first paid month"])}
    else L.push(["Today",eur(p.first),p.ny?"Your first month, New Year price":"Your first month"]);
    L.push([date(p.pay2),eur(p.std),"Every month from here, until you cancel"]);return L}
  const billTable=p=>"<table><tbody>"+linesOf(p).map(x=>"<tr><th>"+E(x[0])+"</th><td><b>"+E(x[1])+"</b></td><td>"+E(x[2])+"</td></tr>").join("")+"</tbody></table>";
  const fx=c=>{try{return LC173.localHTML(c)}catch(e){return""}},fxNote=()=>{try{const t=LC173.payIn();return t?'<p class="small muted">'+E(t)+"</p>":""}catch(e){return""}};
  const askHTML='<label class="lc99-ok"><input type="checkbox" data-lc155-ok> <span data-lc155-words>',payBtn=p=>'</span></label><button type="button" class="btn btn-primary lc155-go" data-lc155-buy disabled>'+ic("lock")+" "+(p.days?"Start free, then "+E(eur(p.first)):"Get Pro for "+E(eur(p.first)))+'</button><p class="lc155-safe">'+ic("shield-halved")+' <b>14 days to decide.</b> Not happy? You get all your money back.</p><p class="small muted">Stripe handles the payment. I never see your card.</p>'+fxNote()+'<p class="lc155-err" data-lc155-err role="alert"></p>';
  /* 9.129.0: the payment alone, for LC173's sheet: what is paid and when, the unticked box, one button */
  /* 9.132.0: pay first, account later. Somebody without an account gives one thing, his e-mail address: Stripe's page opens at once, Pro is on this phone right
     after it (LC34 claims the paid session), and signing in with the same address opens it everywhere. Before, "Sign in and start" sent people inside Instagram
     to their mail app for a code before they could pay. An address the server knows already (a trial, a first month, Pro) signs in first. */
  const MAILRE=/^[^\s@<>"',;]{1,64}@[^\s@<>"',;]+\.[A-Za-z]{2,24}$/;
  const guestPlan=o=>plan(Object.assign({},o,{trial_ok:+o.trial_days>0}),nowMs());
  /* pure: a slip in a well-known domain, "anna@gmial.com" -> "anna@gmail.com" ("" = nothing to say) */
  const SLIP={"gmial.com":"gmail.com","gmal.com":"gmail.com","gamil.com":"gmail.com","gmai.com":"gmail.com","gmaill.com":"gmail.com","gmail.con":"gmail.com","gmail.co":"gmail.com","gmail.cm":"gmail.com","gmail.om":"gmail.com","gnail.com":"gmail.com","googlemail.con":"googlemail.com","hotmial.com":"hotmail.com","hotmal.com":"hotmail.com","hotmai.com":"hotmail.com","hotmail.con":"hotmail.com","hotmail.co":"hotmail.com","outlok.com":"outlook.com","outlook.con":"outlook.com","outloo.com":"outlook.com","yaho.com":"yahoo.com","yahoo.con":"yahoo.com","yhoo.com":"yahoo.com","iclod.com":"icloud.com","icloud.con":"icloud.com","icoud.com":"icloud.com"};
  function slip(v){const m=String(v||"").trim().match(/^([^@\s]+)@([^@\s]+)$/),d=m&&SLIP[m[2].toLowerCase()];return d?m[1]+"@"+d:""}
  function guestHTML(o){const p=guestPlan(o);
    return'<label class="lc155-mail"><span>Your e-mail address</span><input type="email" data-lc155-mail autocomplete="email" inputmode="email" autocapitalize="off" spellcheck="false" maxlength="130" placeholder="you@example.com" value="'+E(st().mail||"")+'"></label><p class="lc155-typo" data-lc155-typo hidden></p>'
      +askHTML+E(words(p))+payBtn(p)+'<p class="small muted lc155-have">Been here before? <button type="button" class="lc155-link" data-lc155-signin>Sign in</button></p>'}
  function payHTML(){
    const o=S&&S.offer;if(!o||["ok","sign_in"].indexOf(o.why)<0)return"";
    if(o.why==="sign_in")return'<div class="lc155-pay lc155-bill" data-lc155-offer data-guest>'+billTable(guestPlan(o))+guestHTML(o)+"</div>";
    const p=plan(o,nowMs());return'<div class="lc155-pay lc155-bill" data-lc155-offer>'+billTable(p)+askHTML+E(words(p))+payBtn(p)+"</div>"}
  function billHTML(p,guest){
    return'<div class="lc155-bill"><h3>'+(guest?"What a new account pays, and when":"What you pay, and when")+"</h3>"+billTable(p)+(guest&&p.days?'<p class="small muted">Free trial used before? Then your first month starts, and is paid, today.</p>':"")
      +'<ul class="lc155-rules"><li><b>Renews:</b> '+E(eur(p.std))+" a month, by itself, until you cancel in Account > Manage subscription.</li>"
      +"<li><b>Not happy?</b> In the first 14 days you get all your money back.</li></ul>"
      +'<details class="lc155-more"><summary>Good to know: cancel, once per account, a whole year</summary><ul class="lc155-rules">'
      +(p.cut&&!(typeof LC204!=="undefined"&&LC204.on())?"<li><b>Or a whole year:</b> after your first month you can switch to "+E(eur(yr().y))+" a year. That is "+E(eur(Math.round(yr().y/12)))+" a month.</li>":"")
      +"<li><b>Once per account:</b> "+(p.cut?"the "+E(eur(p.first))+" first month":"this entry price")+(p.days?" and the "+p.days+" free days":"")+". If you cancel and come back later, you pay the normal price of that moment.</li>"
      +"<li><b>Cancel any time.</b> "+(p.days?"Cancel before "+E(date(p.pay1))+" and you pay nothing.":"You keep Pro until the end of the month you paid.")+"</li></ul></details></div>"}
  function priceHTML(o,p){const m=monthly();
    return'<div class="lc155-price">'+(m>p.first?'<span class="lc155-was"><s>'+E(eur(m))+"</s><small>normal price a month</small></span>":"")
      +(p.ny&&p.month>p.first&&p.month<p.std?'<span class="lc155-std"><b>'+E(eur(p.month))+"</b><small>first month from "+E(NYD())+"</small></span>":"")
      +'<span class="lc155-now"><b>'+E(eur(p.first))+"</b><small>"+(p.cut?"your first month":"a month, entry price")+fx(p.first)+"</small></span></div>"+fairHTML()}
  const byHTML=()=>{try{return LC173.byHTML()}catch(e){return""}};   /* 9.134.0: the proof next to the price */
  /* the day after the sale: "11 January" */
  function NYD(){try{return new Date(Date.parse(S.offer.ends_at)+36e5).toLocaleDateString("en-GB",{day:"numeric",month:"long",timeZone:"Europe/Brussels"})}catch(e){return"11 January"}}
  const WHY={known:"I know this address already. Sign in with it once, and you see your own price.",bad_email:"That does not look like an e-mail address.",used:"You already used this offer on this account. It works once per account.",already_member:"You already have Pro. Nothing to do here: enjoy it.",off:"This offer is not open right now.",not_ready:"This offer is not open right now.",
    changed:"The price or your free days just changed. Here is the new overview.",consent:"Tick the box first.",slow_down:"Too many tries. Wait a minute.",in_progress:"A checkout is already open. Wait a minute and try again.",sign_in:"Sign in first.",stripe_error:"The payment page did not open. Nothing was charged. Try again.",network:"No connection. Try again."};
  function statusHTML(o,p){
    if(o.why==="sign_in")return'<p class="lc155-status is-ok">'+ic("circle-check")+" <b>New here?</b> "+(+o.trial_days?"You get "+o.trial_days+" free days first, so you pay €0 today.":"You get this price, once.")+"</p>";
    if(o.why!=="ok")return'<p class="lc155-status'+(o.why==="already_member"?" is-ok":"")+'">'+ic(o.why==="already_member"?"circle-check":"circle-info")+" "+E(WHY[o.why]||WHY.off)+"</p>";
    return'<p class="lc155-status is-ok">'+ic("circle-check")+" "+(p.days?"<b>Your account: free trial not used yet.</b> You get "+p.days+" free days on top, so your first "+p.free+" days cost "+E(eur(p.first))+" in total.":"<b>Your account: free trial already used.</b> You can still claim this price, once.")+"</p>"}
  function offerHTML(s){
    const o=s&&s.offer,ow=owner();if(!o||(o.why==="off"&&!ow))return'<section class="lc155-card"><p class="lc155-status">'+ic("circle-info")+" "+E(WHY.off)+' <a href="#upgrades">See Pro and its prices</a></p></section>';
    const p=plan(o,nowMs()),prev=o.why==="off";
    let h='<section class="lc155-card lc155-offer" data-lc155-offer'+(o.why==="sign_in"?" data-guest":"")+'>'+(prev?'<p class="lc155-prev">Preview: only you see this. Switch it on in All Links & Checkout Hub.</p>':"")
      +'<p class="lc155-k">'+ic(p.ny?"champagne-glasses":"bolt")+(p.ny?" New Year offer":" Your first month of Pro")+"</p><h2>"+(p.ny?"Start the year with full Pro for "+E(eur(p.first)):p.cut?"One month of full Pro for "+E(eur(p.first)):"Full Pro for "+E(eur(p.std))+" a month")+"</h2>"
      +priceHTML(o,p)+(p.ny?cdHTML(o.ends_at,"Ends "+lastDay(o.ends_at)+" at midnight:"):"")+byHTML()+statusHTML(o,p)
      /* 9.132.0: the button stands on the first screen: it goes to the address and the box, one screen down */
      +(["ok","sign_in"].indexOf(o.why)>=0?'<button type="button" class="btn btn-primary lc155-jump" data-lc155-jump>'+((o.why==="sign_in"?guestPlan(o):p).days?"Start free":"Get Pro for "+E(eur(p.first)))+" "+ic("arrow-down")+"</button>":"")
      +(["ok","sign_in","off"].indexOf(o.why)>=0?(o.why==="sign_in"?billHTML(plan(Object.assign({},o,{trial_ok:true}),nowMs()),true):billHTML(p)):"");
    if(o.why==="ok"||prev)h+=askHTML+E(words(p))+payBtn(p);
    else if(o.why==="sign_in")h+=guestHTML(o);
    return h+'<p class="lc155-ask'+(o.why==="sign_in"?"":" is-in")+'"><button type="button" class="btn btn-ghost btn-sm" data-lc155-ask>'+ic("comments")+" A question first? Ask me</button></p></section>"}   /* 9.127.0: the floating Kyenzo button lay over the buy button; here it stands under it */
  async function buy(b){
    const box=b.closest("[data-lc155-offer]"),err=Q("[data-lc155-err]",box);if(S&&S.offer&&S.offer.why==="off"){if(err)err.textContent="Preview only: switch the offer on first.";return}
    if(!Q("[data-lc155-ok]",box).checked)return;const g=box.hasAttribute("data-guest"),mi=g&&Q("[data-lc155-mail]",box),mail=mi?mi.value.trim():"",p=g?guestPlan(S.offer):plan(S.offer,nowMs());
    if(g&&!MAILRE.test(mail)){if(err)err.textContent=mail?"That does not look like an e-mail address.":"Type your e-mail address first: your Pro is linked to it.";try{mi.focus()}catch(e){}return}
    b.disabled=true;if(err)err.textContent="";put({from:route()});if(g)put({mail:mail});
    const r=await post("newyear",{guest_email:g?mail:undefined,consent:true,consent_v:(typeof LC99!=="undefined"&&LC99._t&&LC99._t.CONSENT_V)||"w3-2026-12-24",consent_text:Q("[data-lc155-words]",box).textContent,first_cents:p.first,std_cents:p.std,trial_days:p.days,pay_now:p.days?undefined:true,fair:fairSend()});
    if(r&&r.ok&&/^https:\/\/checkout\.stripe\.com\//.test(r.url||"")){try{LC94.step("checkout_started")}catch(e){}
      /* LC34 opens Pro on this phone with this session, also when the tab was closed after paying */
      if(g&&/^cs_/.test(r.session||""))ls.set("lc34-pending",{session:r.session,at:Date.now(),plan:"monthly",guest:1});location.href=r.url;return}
    const why=r&&r.reason||"network",msg=WHY[why]||"That did not work. Nothing was charged. Try again.";
    if(why==="known"){b.disabled=false;if(err)err.innerHTML=E(WHY.known)+' <button type="button" class="lc155-link" data-lc155-signin>Sign in</button>';return}
    if(["changed","used","already_member","off","sign_in"].indexOf(why)>=0){await load(true);paintAll();const e2=Q("[data-lc155-err]");if(e2)e2.textContent=msg;else say(msg,"bad")}
    else{b.disabled=false;if(err)err.textContent=msg}
  }
  /* 9.124.1: nobody is pulled off the offer page. Someone whose DM road is not finished was sent to #dm on every start and after signing in,
     right before paying. While #new-year is open, or the sign-in that started there comes back, the DM opens only from their own tap
     outside the page (the Kyenzo chip, a note, the menu). Asked by LC129.openSheet, LC140.openDm and LC140.afterSign. */
  let TAP=0,GO=0;const own=()=>["new-year","lifetime","race","my-gift"].indexOf(route())>=0||!!(W.LC210&&W.LC210.up());W.__lcOwnPage=own;   /* 9.128.0: nothing opens by itself in front of these pages */
  D.addEventListener("click",e=>{const t=e.target;if(e.isTrusted!==false&&t&&t.closest&&!t.closest("#view,.sheet-wrap"))TAP=Date.now()},true);
  const onCame=()=>{try{const c=LC26.pop.came();return !!c&&c===route()}catch(e){return false}};   /* 9.126.0: a link to a page shows that page, not the DM */
  W.__lcHoldDm=()=>(own()||onCame()||Date.now()-GO<12e3||Date.now()-(+st().back||0)<18e5&&signed())&&Date.now()-TAP>2500;
  const comeBack=to=>put({back:Date.now(),to:to||"new-year"});   /* after the sign-in: back to the page it started on (9.128.0: also #my-gift) */
  const paid=()=>{try{return LC145.paying()}catch(e){return false}};
  function signIn(send){comeBack(paid()?"my-month":["system","my-plan","dm"].indexOf(route())>=0?route():"");try{LC40._t.openAuth(st().mail||"",send===true)}catch(e){location.hash="#account"}}
  /* Stripe's "back": the page the payment started on, not the plans page */
  const cancelTo=()=>{const f=st().from;return["system","my-plan","new-year","lifetime","dm","my-month"].indexOf(f)>=0?f:""};
  /* after a payment without an account: Pro is open on this phone; one sign-in with the same address opens it everywhere (LC34's welcome shows it) */
  /* right after paying without an account. One sign-in and Pro is on every device: with any account, because the purchase moves to it (lc186_claim_sale, the id
     of the paid session is the key). Inside Instagram / TikTok Google refuses to sign anybody in and that window forgets everything: first to Safari / Chrome. */
  const iab=()=>{try{return !!(W.LC87&&W.LC87.on)}catch(e){return false}};
  function savedHTML(){
    const s=st();if(signed()||!s.sess)return"";const w=iab()?W.LC87.where||"your browser":"";
    if(iab())return'<div class="lc155-save"><p><b>One step to keep it.</b> You are in a small window inside another app, and it forgets you when you close it. Open your Pro in '+w+' once and sign in there.</p><button type="button" class="btn btn-primary" data-lc155-out>'+ic("arrow-up-right-from-square")+" Open my Pro in "+w+"</button></div>";
    return'<div class="lc155-save"><p><b>One step to keep it.</b> Sign in once, and your Pro opens on every device.</p><button type="button" class="btn btn-primary lc39-google" data-lc39-google>Sign in with Google</button><button type="button" class="lc155-link" data-lc155-code>Or with a code by e-mail</button></div>'}
  /* the paid session of somebody without an account (LC34 tells it), until it stands on an account */
  function paidNow(session){if(!signed()&&/^cs_[A-Za-z0-9_]{8,200}$/.test(session||"")&&st().moved!==session)put({sess:session,back:Date.now(),to:"my-month"})}
  let MOVING=false;
  async function moveSale(){
    const s=st().sess;if(!s||MOVING||!signed()||W.__lcSim)return;MOVING=true;
    try{const r=await rpc("lc186_claim_sale",{p_session:s});
      if(r&&r.ok){put({sess:"",moved:s});if(r.moved)say("Your Pro is on this account now.");try{const x=await LC30.authed("lc36_claim_my_licence",{p_device:deviceId()});if(x&&x.ok&&x.key&&typeof License!=="undefined")License.apply(x,x.key,"email")}catch(e){}}
      else if(r&&["has_account","too_old","not_found","bad_session"].indexOf(r.error)>=0){put({sess:"",moved:s});if(r.error==="has_account")say("Your Pro is linked to "+(st().mail||"the address you paid with")+". Sign in with that address to open it on every device.","")}
    }catch(e){}finally{MOVING=false}}
  function outside(){try{LC87.out(location.origin+location.pathname+(()=>{try{const x=LC94.src();return x?"?src="+encodeURIComponent(x):""}catch(e){return""}})()+"#upgrades?paid="+st().sess)}catch(e){location.hash="#account"}}

  /* what the plan renews into, for LC73's trial reminder */
  function renewText(){const o=S&&S.offer,a=S&&S.after;if(!(a&&o))return"";return"Pro costs "+eur(+o.std_cents)+" a month until you cancel (your first paid month has the price you signed up for)"}
  const best=()=>{const o=S&&S.offer;return !!(o&&o.newyear&&(o.why==="ok"||o.why==="sign_in"))&&!owner()};

  /* ---------------- 5. after the first month: feedback, then the yearly launch price ---------------- */
  const yr=()=>{const m=ls.get("lc155-month",null),y=m&&+m.y>0?m:{y:19950,t:1,base:39900};return fairOf()?Object.assign({},y,{y:fair(+y.y),base:fair(+y.base)}):y};
  const RATE={1:"Founding Member",2:"Early Adopter",3:"Launch",4:"Pro"};
  function yearWords(y){return"I ask for my Pro year to start right away. I pay "+eur(y.y)+" today for one year, then the same each year until I cancel. My monthly plan stops, and the days I already paid for are added to my year. I can still withdraw within 14 days with “Withdraw from contract here” (Account); I then get all my money back."}
  function fbHTML(){return'<div class="lc155-af"><p><b>Your first month of Pro is almost done.</b> Two short questions, so I can make it better for you. Kyenzo</p><form data-lc155-fb><fieldset class="lc155-stars"><legend>How was it?</legend>'+[1,2,3,4,5].map(n=>'<label><input type="radio" name="rating" value="'+n+'"><span>'+n+"</span></label>").join("")+'</fieldset><label>What helped you most?<textarea name="praise" rows="2" maxlength="1000"></textarea></label><label>What should I make better?<textarea name="improve" rows="2" maxlength="1000"></textarea></label><button type="submit" class="btn btn-primary lc155-go">Send</button><button type="button" class="lc155-quiet" data-lc155-af="skip">Skip</button><p class="lc155-err" data-lc155-err role="alert"></p></form></div>'}
  /* the 13th month somebody earned in the 2-week Sprint: the route `newyear-year` adds it (LC106) */
  const bonus13=()=>{try{const b=LC106.bonus&&LC106.bonus();return !!(b&&b.kind==="month")}catch(e){return false}};
  function yearHTML(){
    if(typeof LC204!=="undefined"&&LC204.on())return LC204.afterHTML(+(S&&S.offer&&S.offer.std_cents)||3900);   /* 9.140.0: lifetime access instead of the year, as long as there are places */
    const y=yr(),std=+(S&&S.offer&&S.offer.std_cents)||3900,a=S&&S.after,save=std*12-y.y,left=S&&S.founding_left,n=RATE[y.t]||"Pro",c=counts()||{},end=a&&a.month_ends?date(a.month_ends):"";
    return'<div class="lc155-af"><p class="lc155-k">'+ic("crown")+" "+E(n)+(y.t===1?" · for the first 100 members":"")+"</p><h3>Keep everything for a full year</h3>"+(typeof LC174!=="undefined"?LC174.yearLine():"")
      +'<div class="lc155-price"><span class="lc155-now"><b>'+E(eur(y.y))+"</b><small>a year = "+E(eur(Math.round(y.y/12)))+" a month</small></span><span class=\"lc155-std\"><b>"+E(eur(std*12))+"</b><small>12 months at "+E(eur(std))+"</small></span></div>"
      +(bonus13()?'<p class="lc155-ok">'+ic("gift")+" <b>Your Sprint bonus is in it:</b> 13 months for the price of 12.</p>":"")
      +'<ul class="lc155-rules">'+(save>0?"<li><b>A year costs about as much as "+Math.max(1,Math.round(y.y/std))+" months.</b> You get twelve, and you save "+E(eur(save))+".</li>":"")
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
    o=o||{};if(AF||Q(".sheet-wrap"))return null;try{if(typeof LC204!=="undefined")await Promise.race([LC204.load(),new Promise(r=>setTimeout(r,2500))])}catch(e){}if(AF||Q(".sheet-wrap"))return null;const pv=!!o.preview;
    let picked=false;
    const paint=h=>{const b=Q("[data-lc155-afbox]",AF&&AF.el);if(b){b.innerHTML=(pv?'<p class="lc155-prev">Preview: nothing is sent or paid.</p>':"")+h;try{AF.el.querySelector(".sheet").scrollTop=0}catch(e){}}};
    /* the app may hold an automatic sheet back for a moment (LC83: one at a time), so everything hangs on onMount; it is marked shown when it is really there */
    /* 9.129.0 (LC174): what the month did for them comes first, from their own games; nothing true to show = straight to the two questions */
    let rep="";if(o.step!=="year"&&typeof LC174!=="undefined"){try{rep=await Promise.race([LC174.report(),new Promise(r=>setTimeout(()=>r(""),3500))])||""}catch(e){}if(AF||Q(".sheet-wrap"))return null}
    openSheet({title:"Your month of Pro",cls:"lc155-sheet",noFocus:true,html:'<div data-lc155-afbox></div>',onClose(){AF=null;if(!pv&&!picked)rpc("lc155_follow",{p_event:"closed"})},onMount(sh){AF=sh;
    if(o.auto){if(S&&S.after)S.after.due=false;rpc("lc155_follow",{p_event:"shown"}).then(m=>{if(m&&m.ok===false){picked=true;if(AF)AF.close()}})}
    AF.el.addEventListener("submit",async e=>{const f=e.target;if(!f.matches("[data-lc155-fb]"))return;e.preventDefault();e.stopPropagation();const p={rating:(f.elements.rating&&f.elements.rating.value)||"",praise:f.elements.praise.value.trim(),improve:f.elements.improve.value.trim()};
      if(!p.rating&&!p.praise&&!p.improve){Q("[data-lc155-err]",f).textContent="Pick a number or write one line, or tap Skip.";return}
      if(!pv){const b=Q("button[type=submit]",f);b.disabled=true;const r=await rpc("lc141_feedback_add",{p_device:dev(),p_token:null,p:p});if(!r||(!r.ok&&r.error!=="rate")){b.disabled=false;Q("[data-lc155-err]",f).textContent="That was not sent. Try again, or tap Skip.";return}say("Thank you. I read every answer.")}
      paint(yearHTML())});
    AF.el.addEventListener("change",e=>{if(e.target.matches("[data-lc155-yok]")){const b=Q('[data-lc155-af="pay"]',AF.el);if(b)b.disabled=!e.target.checked}});
    AF.el.addEventListener("click",async e=>{const b=e.target.closest("[data-lc155-af]");if(!b)return;const a=b.getAttribute("data-lc155-af");
      if(a==="report")return paint(fbHTML());if(a==="skip"||a==="back")return paint(yearHTML());if(a==="year")return paint(yearPayHTML());
      if(a==="month"){picked=true;if(!pv)rpc("lc155_follow",{p_event:"month"});AF.close();say("Fine. You stay on the monthly plan.");return}
      if(a!=="pay")return;const er=Q("[data-lc155-err]",AF.el);if(!Q("[data-lc155-yok]",AF.el).checked)return;if(pv){er.textContent="Preview: this opens the Stripe page.";return}
      b.disabled=true;er.textContent="";const r=await post("newyear-year",{consent:true,consent_v:cv(),consent_text:Q("[data-lc155-ywords]",AF.el).textContent,yearly_cents:yr().y,fair:fairSend()});
      if(r&&r.ok&&/^https:\/\/checkout\.stripe\.com\//.test(r.url||"")){picked=true;rpc("lc155_follow",{p_event:"year"});location.href=r.url;return}
      if(r&&r.reason==="changed"){try{localStorage.removeItem("lc155-month")}catch(x){}await load(true);paint(yearHTML());say("The price changed while this was open. Here is the new one.","bad");return}
      b.disabled=false;er.textContent=r&&r.reason==="already_member"?"You already have a yearly plan.":WHY[r&&r.reason]||"That did not work. Nothing was charged. Try again."});
    paint(o.step==="year"?yearHTML():rep||fbHTML())}});return AF}
  const CALM=/^(home|community|upgrades|account|quests|system)$/;
  async function checkAfter(){if(busyAf||!signed()||owner()||quiet()||!CALM.test(route())||Q(".sheet-wrap"))return;busyAf=true;try{const s=await load();if(s&&s.after&&s.after.due&&!Q(".sheet-wrap")&&CALM.test(route()))await openAfter({auto:true})}catch(e){}finally{busyAf=false}}

  /* ---------------- 6. manage subscription ---------------- */
  const cv=()=>(typeof LC99!=="undefined"&&LC99._t&&LC99._t.CONSENT_V)||"w3-2026-12-24";
  const dday=ms=>new Date(ms).toLocaleDateString("en-GB",{day:"numeric",month:"long",year:"numeric",timeZone:"Europe/Brussels"});
  function subHTML(x){const per=x.every==="year"?"a year":"a month";
    return'<div class="lc155-sub" data-lc155-sub="'+E(x.id)+'">'+(x.stopping?"<p><b>Cancelled.</b> "+(x.trial?"Your free days run until ":"You keep everything until ")+"<b>"+E(dday(x.end))+"</b>. After that nothing is charged.</p>"
      :x.paused?"<p><b>Paused until "+E(dday(x.paused))+".</b> Nothing is charged. You still have the days you paid for after that: your next payment is on <b>"+E(dday(x.end))+"</b>.</p>"
      :"<p>"+(x.trial?"<b>Free trial until "+E(dday(x.end))+".</b> Then "+E(eur(x.next_cents))+(x.next_cents!==x.cents?" for your first month, then "+E(eur(x.cents))+" "+per:" "+per)+".":"<b>"+E(eur(x.cents))+" "+per+".</b> Next payment on <b>"+E(dday(x.end))+"</b>.")+"</p>")
      +'<div class="btn-row">'+(x.stopping?'<button type="button" class="btn btn-primary" data-lc155-ms="resume">Keep my subscription</button>':x.paused?'<button type="button" class="btn btn-primary" data-lc155-ms="unpause">Continue now</button>':'<button type="button" class="btn btn-ghost" data-lc155-ms="ask">Cancel subscription</button>')
      +(+x.can_pause>0?'<button type="button" class="btn btn-ghost" data-lc155-ms="askpause">Pause</button>':"")+(+x.refund_until>Date.now()?'<button type="button" class="btn btn-ghost" data-lc155-ms="askmoney">Get my money back</button>':"")+'<button type="button" class="btn btn-ghost" data-lc155-ms="portal">Card and invoices</button></div>'
      +(+x.can_pause>0?'<div class="lc155-sure" data-lc155-pause hidden><p><b>Exams, a holiday, no time?</b> Pro closes and nothing is charged. The days you paid for stay yours, and your next payment moves. Every review stays free.</p><div class="btn-row" role="group" aria-label="How long">'+[[2,"2 weeks"],[4,"4 weeks"],[8,"8 weeks"],[13,"3 months"]].filter(z=>z[0]*7<=+x.can_pause).map(z=>'<button type="button" class="btn btn-ghost" data-lc155-ms="pause" data-w="'+z[0]+'">'+z[1]+"</button>").join("")+'</div><p class="small muted">You can continue earlier whenever you want.</p></div>':"")
      +(+x.refund_until>Date.now()?'<div class="lc155-sure" data-lc155-money hidden><p><b>You get '+E(eur(+x.refund_cents))+' back,</b> all of it, to the card you paid with. Pro stops now. This works until '+E(dday(+x.refund_until-432e5))+', once.</p><label class="lc155-why"><span>What did you miss? (you may leave this empty)</span><textarea rows="2" maxlength="300" data-lc155-why></textarea></label><div class="btn-row"><button type="button" class="btn btn-primary" data-lc155-ms="refund">Yes, send my money back</button><button type="button" class="btn btn-ghost" data-lc155-ms="no">Go back</button></div></div>':"")
      +'<div class="lc155-sure" data-lc155-sure hidden><p>'+(x.trial?"Cancel now and you pay nothing. You keep Pro until "+E(dday(x.end))+".":"You keep Pro until "+E(dday(x.end))+". After that nothing is charged.")+'</p><div class="btn-row"><button type="button" class="btn btn-primary" data-lc155-ms="cancel">Yes, cancel</button><button type="button" class="btn btn-ghost" data-lc155-ms="no">Go back</button></div>'+(+x.can_pause>0?'<p class="small muted">Only no time right now? <button type="button" class="lc155-link" data-lc155-ms="askpause">Pause it</button>, and keep the days you paid for.</p>':"")+'</div></div>'}
  /* the licence on this phone follows at once: closed after a pause or a refund, open again after it */
  async function relic(){try{await License.check()}catch(e){}try{const x=await LC30.authed("lc36_claim_my_licence",{p_device:deviceId()});if(x&&x.ok&&x.key)License.apply(x,x.key,"email")}catch(e){}}
  async function manage(){
    if(!signed())return signIn();
    const old=Q(".lc155-sheet");if(AF){AF.close()}else if(old)return;
    const sh=openSheet({title:"Manage subscription",cls:"lc155-msheet",noFocus:true,html:'<div data-lc155-mbox><p class="muted">Loading…</p></div><p class="lc155-err" data-lc155-err role="alert"></p><p class="small muted">Bought it less than 14 days ago with a link in a chat? <a href="#withdraw">Withdraw from the contract</a> and get all your money back.</p>'}),box=Q("[data-lc155-mbox]",sh.el),err=Q("[data-lc155-err]",sh.el);
    if(!box)return sh; /* this sheet is already open (LC88 never stacks two with the same title) */
    const draw=async()=>{const r=await post("mysub",{op:"get"});if(!r||!r.ok){box.innerHTML='<p>I could not load your subscription. Try again in a minute, or message me in the <a href="#coach-chat">coach chat</a> and I stop it for you.</p>';return}
      box.innerHTML=r.life&&typeof LC204!=="undefined"?LC204.lifeHTML(r.life)+r.subs.map(subHTML).join(""):r.subs.length?r.subs.map(subHTML).join(""):'<p>There is no running subscription on this account. Paid with another e-mail? Sign in with that one, or message me in the <a href="#coach-chat">coach chat</a>.</p>'};
    sh.el.addEventListener("click",async e=>{const b=e.target.closest("[data-lc155-ms]");if(!b)return;const w=b.closest("[data-lc155-sub]"),a=b.getAttribute("data-lc155-ms"),sure=Q("[data-lc155-sure]",w);err.textContent="";
      const only=q=>QA(".lc155-sure",w).forEach(z=>{z.hidden=!q||!z.matches(q)||!z.hidden});
      if(a==="ask"){only("[data-lc155-sure]");return}if(a==="askpause"){only("[data-lc155-pause]");return}if(a==="askmoney"){only("[data-lc155-money]");return}if(a==="no"){only("");return}
      const why=Q("[data-lc155-why]",w);b.disabled=true;const r=await post("mysub",{op:a,id:w.getAttribute("data-lc155-sub"),weeks:+b.getAttribute("data-w")||undefined,confirm:a==="refund"||undefined,reason:a==="refund"&&why?why.value.trim():undefined});b.disabled=false;
      if(a==="refund"){if(r&&r.ok){box.innerHTML='<p class="lc155-ok">'+ic("circle-check")+" <b>"+E(eur(+r.refunded_cents))+" is on its way back to your card.</b></p><p>Most banks show it within 5 to 10 days. Pro is closed; every review stays free. Thank you for trying it.</p>";relic().then(()=>load(true)).then(paintAll)}else err.textContent=r&&r.reason==="too_late"?"The 14 days are over. Message me in the coach chat if something went wrong.":"That did not work yet. Message me in the coach chat and I send your money back myself.";return}
      if(a==="pause"||a==="unpause"){if(r&&r.ok){await draw();say(a==="pause"?"Paused. Good luck, and see you soon.":"Welcome back. Your Pro is open again.");await relic();await load(true);paintAll();try{LC97.refresh&&LC97.refresh()}catch(x){}}else err.textContent=r&&r.reason==="paused_enough"?"You paused 120 days this year already. Message me in the coach chat if you need more.":"That did not work. Try again, or message me in the coach chat.";return}
      if(a==="portal"){if(r&&r.ok&&/^https:\/\/billing\.stripe\.com\//.test(r.url||"")){location.href=r.url;return}err.textContent="Stripe's page is not available right now. Message me in the coach chat for an invoice or a new card.";return}
      if(!r||!r.ok){err.textContent="That did not work. Try again, or message me in the coach chat and I stop it for you.";return}
      w.outerHTML=subHTML(r.sub);say(a==="cancel"?"Cancelled. Nothing more is charged.":"Good. Your subscription goes on.");try{LC97.refresh&&LC97.refresh()}catch(x){}});
    await draw();return sh}
  const paused=()=>S&&S.paused&&Date.parse(S.paused.until)>nowMs()?S.paused:null;
  const payer=()=>{try{if(App.isPro())return true}catch(e){}return !!(S&&(S.after||S.paused))};   /* 9.126.0: the tier is a word ("vault"), so a yearly member never saw this card */
  function paintManage(){const v=Q("#view"),r=route();if(!v)return;const old=Q("[data-lc155-mcard]",v),want=(r==="account"||r==="upgrades")&&signed()&&!owner()&&payer();if(!want){if(old)old.remove();return}if(old)return;
    const a=S&&S.after,d=D.createElement("section");d.className="panel pad lc155-mcard";d.setAttribute("data-lc155-mcard","");
    const z=paused();d.innerHTML="<b>"+(z?"Paused until "+E(dday(Date.parse(z.until))):"Your subscription")+"</b><span class=\"small muted\">"+(z?"You still have "+E(z.left_days)+" days of Pro after that. Nothing is charged now.":"See your next payment, pause, cancel, or change your card.")+"</span><div class=\"btn-row\"><button type=\"button\" class=\"btn btn-ghost\" data-lc155-manage>"+(z?"Continue earlier":"Manage subscription")+"</button>"+(a&&a.can_year&&!z?'<button type="button" class="btn btn-primary" data-lc155-toyear>Switch to the yearly price</button>':"")+"</div>";
    const g=Q(":scope>[data-lc188-card]",v)||Q("[data-lc88]",v)||Q(".lc88",v);if(g&&g.parentNode===v)g.after(d);else v.prepend(d)}

  /* ---------------- 2. the giveaway ---------------- */
  const GE={closed:"The giveaway is closed.",bad_email:"That e-mail does not look right.",bad_url:"Use a link that starts with https://",empty:"Tick the box or add your promo first.",slow_down:"That is enough for today. Try again tomorrow.",taken:"This chess account is already in the race. Not you? Message me.",bad_name:"That username does not look right.",sign_in:"This e-mail is already in. Sign in with it to change your entry."};
  function mailHTML(s){
    const g=s&&s.gw;if(!g||!g.on||!g.mail_on)return"";const loc=st().gw||{},mail=g.mail||(!s.signed_in&&loc.mail),viaL=!!st().mailLink,pr=g.promo||(!s.signed_in&&loc.promo)||"",pu=g.promo_url||(!s.signed_in&&loc.url)||"";
    return'<section class="lc155-card lc155-gw" data-lc155-gw><p class="lc155-k">'+ic("gift")+' Giveaway</p><h2>Two more prizes: 3 free months each</h2>'
      +'<ol class="lc155-rules"><li><b>Read my e-mail before 1 February</b> and confirm it here: you have a chance at 3 free months.</li><li><b>Make the best promo</b> for Lanckriet Chess (a video, a post, a story, an idea): the best one when the giveaway closes wins another 3 free months.</li></ol>'
      +cdHTML(g.ends_at,"Closes "+lastDay(g.ends_at)+" at midnight:")
      +(mail||pr||pu?'<p class="lc155-status is-ok">'+ic("circle-check")+" You are in: "+[mail?"e-mail read":"",pr||pu?"promo sent":""].filter(Boolean).join(" and ")+".</p>":"")
      +'<form data-lc155-gwform>'+(s.signed_in?"":'<label>Your e-mail<input name="email" type="email" required maxlength="190" autocomplete="email" value="'+E(loc.email||"")+'"></label>')
      +'<label class="lc99-ok"><input type="checkbox" name="mail"'+(mail?" checked":"")+"> <span>I read Kyenzo's e-mail"+(viaL&&!mail?" (you came from its link: tick this to confirm)":"")+"</span></label>"
      +'<label>Your promo (optional)<textarea name="promo" rows="2" maxlength="600" placeholder="What did you make? Or paste your text here.">'+E(pr)+'</textarea></label><label>Link to it (optional)<input name="url" type="url" maxlength="300" placeholder="https://" value="'+E(pu)+'"></label>'
      +'<button class="btn btn-primary" type="submit">'+(mail||pr?"Save my entry":"Join the giveaway")+'</button><p class="lc155-err" data-lc155-err role="alert"></p>'
      +'<p class="small muted">Free, no purchase needed. One entry per person. I use your e-mail only for this giveaway: you are not signed up for anything else. I pick the best promo myself and message the winners after it closes.</p></form></section>'}
  /* the Elo race. pure: the gain per time control from one player's games [{t: ms, tc, r}] */
  function raceFrom(L,from,to){
    let best=null;["rapid","blitz"].forEach(tc=>{const a=L.filter(g=>g.tc===tc&&g.r>0&&g.t<to).sort((x,y)=>x.t-y.t),b=a.filter(g=>g.t<from),n=a.filter(g=>g.t>=from);
      if(!b.length||!n.length)return;const o={tc:tc,start:b[b.length-1].r,now:n[n.length-1].r,games:n.length};o.gain=o.now-o.start;if(!best||o.gain>best.gain)best=o});
    return best}
  async function raceGain(site,name,at,end){
    const from=new Date(at).getTime(),to=Math.min(new Date(end).getTime(),nowMs()+6e4),get=async u=>{const r=await fetch(u);if(!r.ok)throw new Error(r.status===404?"not_found":"http "+r.status);return r.json()},n=encodeURIComponent(name.toLowerCase());
    if(site==="lichess"){
      const [h,u]=await Promise.all([get("https://lichess.org/api/user/"+n+"/rating-history"),get("https://lichess.org/api/user/"+n)]),L=[];
      (h||[]).forEach(p=>{const tc=String(p.name||"").toLowerCase();if(tc==="rapid"||tc==="blitz")(p.points||[]).forEach(q=>L.push({tc:tc,r:q[3],t:Date.UTC(q[0],q[1],q[2],23,59,59)}))});
      /* Lichess gives one point a day: the day of joining counts as after */
      const o=raceFrom(L.map(g=>g.t>to&&g.t-to<864e5?Object.assign({},g,{t:to-1}):g),from,to);if(o){o.total=+(((u||{}).perfs||{})[o.tc]||{}).games||0;o.games=0}return o}
    const A=((await get("https://api.chess.com/pub/player/"+n+"/games/archives")).archives||[]).slice().reverse(),L=[],me=name.toLowerCase();let older=0;
    for(const u of A){const m=u.match(/(\d{4})\/(\d{2})$/);if(!m)continue;if(Date.UTC(+m[1],+m[2]-1,1)>to+864e5)continue;
      ((await get(u)).games||[]).forEach(g=>{if(!g.rated||g.rules!=="chess")return;const p=[g.white,g.black].find(x=>x&&String(x.username).toLowerCase()===me);if(p)L.push({tc:g.time_class,r:+p.rating,t:g.end_time*1000})});
      const has=tc=>L.some(g=>g.tc===tc&&g.t<from);if(Date.UTC(+m[1],+m[2],1)<=from||L.some(g=>g.t<from))older++;if((has("rapid")&&has("blitz"))||older>=6)break}
    const o=raceFrom(L,from,to);if(o){try{const x=(await get("https://api.chess.com/pub/player/"+n+"/stats"))["chess_"+o.tc].record;o.total=x.win+x.loss+x.draw}catch(e){}}
    return o}
  const sgn=n=>(n>0?"+":"")+n,siteName=s=>s==="lichess"?"Lichess":"Chess.com";
  function myName(){const L=st().race||{};if(L.name)return{site:L.site,name:L.name};for(const x of["chesscom","lichess"]){try{const a=Elo.acct(x);if(a&&a.user)return{site:x,name:String(a.user)}}catch(e){}}
    try{const p=App.profile||{};if(p.chess_com_username)return{site:"chesscom",name:p.chess_com_username};if(p.lichess_username)return{site:"lichess",name:p.lichess_username}}catch(e){}return{site:"chesscom",name:""}}
  const racer=s=>{const g=s&&s.gw||{},L=st().race;return g.race||(s&&!s.signed_in&&L&&L.at&&!(g.from&&new Date(L.at)<new Date(g.from))?L:null)};
  const lastRace=s=>{const g=s&&s.gw||{},L=st().race;return g.last||(s&&!s.signed_in&&L&&L.at&&g.from&&new Date(L.at)<new Date(g.from)?L:null)};   /* who raced before joins again with one tap */
  let RG=null;   /* my gain so far, checked at most every 10 minutes */
  function gainText(){return!RG||RG.busy?"Checking your gain…":RG.err?"Your gain could not be read right now. Your entry is safe.":RG.o?sgn(RG.o.gain)+" Elo so far in "+RG.o.tc+" ("+RG.o.start+" → "+RG.o.now+")":"No rated rapid or blitz game since you joined yet. Play one and it counts."}
  function checkGain(r,end){const k=r.site+r.name+r.at;if(RG&&RG.k===k&&(RG.busy||Date.now()-RG.t<6e5))return;RG={k:k,busy:true,t:Date.now()};
    raceGain(r.site,r.name,r.at,end).then(o=>{RG={k:k,t:Date.now(),o:o}},()=>{RG={k:k,t:Date.now(),err:1}}).then(()=>{const p=Q("[data-lc155-gain]");if(p)p.textContent=gainText()})}
  function gwHTML(s){
    const g=s&&s.gw;if(!g||!g.on)return"";const r=racer(s),old=r?null:lastRace(s),m=r||old||myName(),W1=prize(g);if(r)setTimeout(()=>checkGain(r,g.ends_at),0);
    const mail=s.signed_in?"":'<label>Your e-mail<input name="email" type="email" required maxlength="190" autocomplete="email" value="'+E((st().race||{}).email||(st().gw||{}).email||"")+'"></label>';
    return'<section class="lc155-card lc155-gw" data-lc155-race><p class="lc155-k">'+ic("trophy")+" "+raceName(g)+"</p><h2>Most Elo gained wins "+W1+"</h2>"
      +'<ol class="lc155-rules"><li><b>Join</b> with your Chess.com or Lichess name. Your rating now is your start.</li><li><b>Play and train.</b> Rated rapid or blitz, whichever you gain the most in.</li><li><b>The biggest gain</b> when it closes wins '+W1+", for free."+(g.goes_on!==false?" Then the next race starts.":"")+"</li></ol>"
      +cdHTML(g.ends_at,"Closes "+lastDay(g.ends_at)+" at midnight:")
      +(r?'<p class="lc155-status is-ok">'+ic("circle-check")+" You are in: "+E(r.name)+" on "+siteName(r.site)+", since "+date(r.at)+'.<br><b data-lc155-gain>'+E(gainText())+"</b></p>":"")
      +(old?'<p class="lc155-status">'+(old.won?ic("trophy")+" You won the last race. Great work, "+E(old.name)+"!":"The last race is over"+(old.season?". I check the games and message the winner":"")+". You raced as "+E(old.name)+".")+'</p><form data-lc155-raceform>'+mail+'<input type="hidden" name="site" value="'+E(old.site)+'"><input type="hidden" name="name" value="'+E(old.name)+'"><button class="btn btn-primary" type="submit">Race again as '+E(old.name)+'</button><p class="lc155-err" data-lc155-err role="alert"></p></form>':"")
      +(r||old?'<details class="lc122-det"><summary class="small">Use another chess account</summary>':"")
      +"<form data-lc155-raceform>"+mail
      +'<label>Where do you play?<select name="site"><option value="chesscom">Chess.com</option><option value="lichess"'+(m.site==="lichess"?" selected":"")+'>Lichess</option></select></label><label>Your username<input name="name" required maxlength="120" autocapitalize="none" autocomplete="off" spellcheck="false" value="'+E(m.name)+'"></label>'
      +'<button class="btn '+(old?"btn-ghost":"btn-primary")+'" type="submit">'+(r?"Start again with this account":"Join the race")+'</button><p class="lc155-err" data-lc155-err role="alert"></p></form>'+(r||old?"</details>":"")
      +'<p class="small muted">Free, no purchase needed. One entry per person, with your own account and at least 20 rated games in that time control before you join. The earlier you join, the more games count. On a tie, the one who joined first wins. I check the games myself; an account closed for fair play is out. I message the winner after it closes. I use your e-mail only for this race.</p></section>'+mailHTML(s)}
  async function joinRace(f){
    const v=n=>String((f.elements[n]&&f.elements[n].value)||"").trim(),err=Q("[data-lc155-err]",f),b=Q("button[type=submit]",f);let site=v("site"),name=v("name");
    const l=name.match(/(?:chess\.com\/(?:member|stats\/[^/]+\/[^/]+|stats)|lichess\.org\/@)\/([^\/?#\s]+)/i);if(l){site=/lichess/i.test(name)?"lichess":"chesscom";name=l[1]}name=name.replace(/^@/,"");
    b.disabled=true;err.textContent="";const stop=t=>{b.disabled=false;err.textContent=t};
    if(!/^[A-Za-z0-9_-]{2,30}$/.test(name))return stop(GE.bad_name);
    try{const r=await fetch(site==="lichess"?"https://lichess.org/api/user/"+name:"https://api.chess.com/pub/player/"+name.toLowerCase());if(r.status===404)return stop("I can't find “"+name+"” on "+siteName(site)+". Check the name and the site.")}catch(e){}
    const mail=v("email"),r=await rpc("lc155_race_join",{p_email:mail,p_site:site,p_name:name,p_device:dev()});if(!r||!r.ok)return stop(GE[r&&r.reason]||"That did not work. Try again.");
    b.disabled=false;RG=null;put({race:{email:mail,site:site,name:name,at:r.at}});try{D.activeElement.blur()}catch(e){}say("You are in. Good luck!");await load(true);paintAll();
  }
  /* owner: every entry's gain, one after the other: "now" = the race that runs, a number = a season that closed (LC200) */
  const RC={},closed=()=>((H&&H.seasons)||[]).filter(x=>(x.entries||[]).some(e=>!e.team));
  function racers(k){if(k==="now"){const c=(H&&H.offer)||{};return{L:((H&&H.entries)||[]).filter(x=>!x.team&&x.race_at),end:c.gw_ends,months:+c.gw_months||3}}
    const x=closed().find(q=>String(q.season)===String(k))||{};return{L:(x.entries||[]).filter(e=>!e.team),end:x.ends_at,months:+x.months||1}}
  async function raceCheck(k){
    if(RC[k]&&RC[k].busy)return;const R=racers(k),C=RC[k]={busy:true,n:0,of:R.L.length,by:{}};const p=()=>{const b=Q('[data-lc155-racelist="'+k+'"]');if(b)b.innerHTML=raceList(k)};p();
    for(const x of R.L){try{C.by[x.email]={o:await raceGain(x.site,x.name,x.race_at,R.end)}}catch(e){C.by[x.email]={err:e.message==="not_found"?"account not found":"could not be read"}}C.n++;p()}
    C.busy=false;p()}
  function raceList(k){
    const R=racers(k),L=R.L,C=RC[k],over=k!=="now",g=x=>{const r=C&&C.by[x.email];return r&&r.o?r.o.gain:-9999};if(!L.length)return'<p class="small muted">Nobody yet.</p>';
    return'<button type="button" class="btn btn-ghost btn-sm" data-lc155-racecheck="'+k+'"'+(C&&C.busy?" disabled":"")+">"+ic("rotate")+(C&&C.busy?" Checking "+C.n+" of "+C.of+"…":" Check who gained the most")+'</button><ul class="lc155-en">'
      +L.slice().sort((a,b)=>g(b)-g(a)||new Date(a.race_at)-new Date(b.race_at)).map(x=>{const r=C&&C.by[x.email],o=r&&r.o,low=o&&o.total!=null&&o.total-(o.games||0)<20;
        return"<li><b>"+(o?sgn(o.gain)+" Elo · ":"")+'<a href="'+(x.site==="lichess"?"https://lichess.org/@/":"https://www.chess.com/member/")+encodeURIComponent(x.name)+'" target="_blank" rel="noopener noreferrer">'+E(x.name)+"</a></b> "+E(siteName(x.site))+" · "+E(x.email)+(x.won?" "+badge("Winner","ok"):"")+"<br><small>Joined "+date(x.race_at)+(o?" · "+o.tc+" "+o.start+" → "+o.now+(o.games?" in "+o.games+" games":""):r?" · "+E(r.err||"no rated game since joining"):"")+(low?" · fewer than 20 rated games before: not eligible":"")+"</small>"
          +(over?'<br><button type="button" class="btn btn-ghost btn-sm" data-lc155-won="'+E(x.email)+'" data-season="'+k+'">'+ic("trophy")+" This is the winner</button>":"")+(!over||x.won?'<br><button type="button" class="btn btn-ghost btn-sm" data-lc172-for="'+E(x.email)+'" data-lc172-m="'+R.months+'" data-lc172-n="Elo race">'+ic("gift")+" Give "+R.months+(R.months===1?" month":" months")+" of Pro</button>":"")+"</li>"}).join("")+"</ul>"}
  function closedHTML(){return closed().map(x=>{const won=x.entries.find(e=>e.won);return'<details class="lc122-det"'+(won?"":" open")+'><summary class="small">Season '+x.season+", closed on "+lastDay(x.ends_at)+": "+(won?"won by "+E(won.name):"<b>pick the winner</b>")+'</summary><div data-lc155-racelist="'+x.season+'">'+raceList(x.season)+"</div></details>"}).join("")}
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
  function pageHTML(s){return'<div class="lc155-page">'+offerHTML(s)+valueHTML()+gwHTML(s)+'<a class="lc155-mini" href="/gift"><b>'+ic("gift")+' For somebody else?</b><small>Give Pro as a surprise: you get a card with a secret link, and their time only starts when they unwrap it.</small></a>'+'<p class="small muted"><a href="#upgrades">All plans and prices</a> · <a href="/terms.html">Terms</a> · <a href="#withdraw">Withdraw from contract here</a></p></div>'}
  /* 9.138.0: the race has a page of its own (#race, /race): it also runs when no offer is on */
  function racePage(s){const g=s&&s.gw;return'<div class="lc155-page">'+(g&&g.on?gwHTML(s):'<section class="lc155-card"><p class="lc155-k">'+ic("trophy")+" Elo race</p><h2>No race right now</h2><p>"+(g?"The next one starts soon. Come back in an hour.":"The race could not be loaded. Check your connection and open this page again.")+"</p></section>")
    +'<a class="lc155-mini" href="#home"><b>'+ic("play")+' How do you gain the most?</b><small>Play slow games, and train the mistake that costs you the most. Today’s session is ready for you.</small></a></div>'}
  const PAGES={"new-year":pageHTML,race:racePage};
  function paintPage(){const v=Q("#view"),f0=PAGES[route()];if(!v||!f0)return;const f=Q("[data-lc155-gwform],[data-lc155-raceform]",v);if(f&&f.contains(D.activeElement))return;v.innerHTML=f0(S)}
  function mount(v,k){v.innerHTML='<p class="muted">Loading…</p>';load().then(()=>{if(route()===k)v.innerHTML=PAGES[k](S)})}
  function quiet(){try{if(window.__lcSim||sessionStorage.getItem("lc150-film"))return true}catch(e){}
    try{if(!App.onboarded)return true}catch(e){}try{if(typeof LC140!=="undefined"&&LC140.dmRoad())return true}catch(e){}return false}
  function cardHTML(){
    const o=S&&S.offer,g=S&&S.gw,off=o&&(o.why==="ok"||o.why==="sign_in"),gw=g&&g.on;if(!off&&!gw)return"";const p=off?plan(o,nowMs()):null;
    /* 9.135.0 (LC189): on the start page two short lines with the last day, no clock that ticks */
    if(route()!=="upgrades"&&D.documentElement.classList.contains("lc189"))return(off&&(p.ny||p.cut)?'<a class="lc155-mini" href="#new-year"><b>'+(p.ny?"New Year: your":"Your")+" first month of Pro for "+E(eur(p.first))+"</b><small>"+(p.ny&&o.ends_at?"Until "+E(lastDay(o.ends_at))+", then "+E(eur(p.std))+" a month until you cancel":"Then "+E(eur(p.std))+" a month until you cancel")+"</small></a>":"")
      +(gw?'<a class="lc155-mini is-gw" href="#race"><b>'+raceName(g)+": the most Elo gained wins "+prize(g)+"</b><small>"+(racer(S)?"You are in. See your gain so far":lastRace(S)?"Race again with one tap":"Free to join")+(g.ends_at?", until "+E(lastDay(g.ends_at)):"")+"</small></a>":"");
    return(off?'<a class="lc155-mini" href="#new-year"><b>'+ic(p.ny?"champagne-glasses":"bolt")+(p.ny?" New Year: Pro for "+E(eur(p.first))+" your first month":p.cut?" One month of full Pro for "+E(eur(p.first)):" Pro from "+E(eur(p.std))+" a month")+"</b><small>"+(p.cut?"Then "+E(eur(p.std))+" a month until you cancel. Once per account. ":"Entry price, once per account. ")+(p.days?p.days+" free days first. ":"")+"</small>"+(p.ny?cdHTML(o.ends_at,"Ends in"):"")+"</a>":"")
      +(gw?'<a class="lc155-mini is-gw" href="#race"><b>'+ic("trophy")+" "+raceName(g)+": the most Elo gained wins "+prize(g)+"</b><small>"+(racer(S)?"You are in. See your gain so far. ":"Free to join with your Chess.com or Lichess name. ")+"</small>"+cdHTML(g.ends_at,"Closes in")+"</a>":"")}
  function paintCards(){
    const r=route(),v=Q("#view");if(!v)return;const old=Q("[data-lc155-cards]",v);
    if(["upgrades","home","community"].indexOf(r)<0||quiet()||!(S&&S.ok)){if(old)old.remove();return}
    if(r!=="upgrades"&&Date.now()-(+st().hide||0)<3*864e5){if(old)old.remove();return}
    const h=cardHTML();if(!h){if(old)old.remove();return}
    const d=old||D.createElement("div");d.setAttribute("data-lc155-cards","");d.className="lc155-cards";d.innerHTML=h+(r!=="upgrades"?'<button type="button" class="lc155-x" data-lc155-hide aria-label="Hide for 3 days">×</button>':"");
    if(!old){const g=Q(":scope>[data-lc188-card]",v)||Q("[data-lc88]",v)||Q(".lc88",v);if(g&&g.parentNode===v)g.after(d);else v.prepend(d)}
  }
  function paintAll(){try{paintPage();paintCards();paintManage();if(typeof LC173!=="undefined")LC173.repaint()}catch(e){console.error("lc155",e)}}

  /* ---------------- 4. All Links & Checkout Hub (owner; drawn inside lc122's onboarding card) ---------------- */
  let H=null,HE="";
  /* Kyenzo's DM texts: the numbers come from the app, the prices from the server */
  const DMS=[["The New Year sale, for who asks what it costs"],["Start with this: a question, no price and no link"],["Last day: 10 January"],["After 10 January, for who asks what it costs"],["To a member whose first month is almost over: the year"]],DMO=[1,0,2,3,4];   /* 9.134.0: his own numbers of 26 Dec 2026: 108 messages with a price or a link got 2 answers, 20 times "What ELO are you?" got 14 */
  function dmText(i){
    const c=counts()||{},o=(H&&H.offer)||{},ny=eur(+o.ny_cents||999),std=eur(+o.renew_cents||+o.std_cents||3900),m=eur(monthly()),yy=yr(),last=o.ny_ends?lastDay(o.ny_ends):"10 January",L=PROD+"/newyear",gwOn=o.gw_on===true&&(!o.gw_ends||Date.now()<new Date(o.gw_ends).getTime()),gwL=o.gw_ends?lastDay(o.gw_ends):"31 January";
    const GWT=gwOn?"\n\n🏆 And there's a giveaway: whoever gains the most Elo until "+gwL+" wins "+prize({months:o.gw_months})+". Free to join on the same page.":"";
    if(i===1)return"Hey, quick question: what costs you the most games right now? Openings, no plan in the middlegame, endgames, or just blunders?";
    if(i===2)return"Hey, last day for the New Year sale. Tonight at midnight the "+ny+" price for your first month of Pro is gone.\n\n"+L+GWT+"\n\nAfter that month it's "+std+" a month, and you can cancel any time. Not happy in the first 14 days? You get all your money back.";
    if(i===3)return"Hey! What costs you the most games right now: openings, middlegame or endgames?\n\nI ask because you can try everything I have for one month: "+eur(+o.std_cents||1999)+" instead of "+m+" for your first month of Pro.\n\n♟️ All my openings, "+nf(c.op)+" chapters, and a plan for every middlegame and endgame I teach\n♟️ A training schedule made from YOUR games\n♟️ Coaching on every game you play\n\nAt the end of the month you see your own numbers, before and after. Not happy in the first 14 days? You get all your money back.\n\n👉 "+PROD+"/pro\n\nAfter that month it's "+std+" a month, and you can cancel any time in the app.";
    if(i===4)return"Hey! Your first month of Pro is almost over. What changed the most in your chess?\n\nYour own numbers are in the app, under your account > Your month of Pro. Have a look, before and after.\n\nIf you want to keep going: a whole year is "+eur(yy.y)+". That is "+eur(Math.round(yy.y/12))+" a month instead of "+std+", and the days you already paid for are added to your year.\n\nNothing to do if you prefer to stay monthly. And tell me what I can make better for you, I read everything.";
    /* 9.132.2: one Instagram DM holds 1,000 characters, and the bulk update 900: with the giveaway in it this text was 1,032 (tests/suites/r9122.py F4) */
    return"Hey! Big New Year sale to start the year strong 🎉\n\nYour first month of Pro: "+ny+" instead of "+m+".\n\nYou get everything I use myself:\n♟️ My full opening repertoire: "+nf(c.groups)+" openings, "+nf(c.op)+" chapters, "+nf(c.lines)+" lines\n♟️ "+nf(c.mg)+" middlegame chapters, so you always have a plan\n♟️ "+nf(c.eg)+" endgame chapters, so you finish your winning games\n♟️ "+(c.games?nf(c.games)+" of my own games":"My own games")+", with positions to solve\n♟️ My MSPC thinking system + a training schedule made from YOUR games\n\nOne hour with a private coach costs about €80. This is a whole month.\n\nNever had the free trial? 14 free days first, so you pay €0 today.\n\n👉 "+L+(gwOn?"\n\n🏆 Giveaway on the same page: most Elo gained by "+gwL+" wins 3 extra months.":"")+"\n\nOnly until "+last+", once per person. Not happy in 14 days? All your money back. After the first month it's "+std+" a month, cancel any time in the app.\n\nQuestions? Just reply, I answer myself."}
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
    return'<h4>Checkout: New Year and entry price</h4><div class="btn-row"><button type="button" class="btn '+(on?"btn-ghost":"btn-primary")+' btn-sm" data-lc155-set="on" data-v="'+!on+'">'+(on?"Switch the offer off":"Switch the offer on")+'</button><button type="button" class="btn '+(c.gw_on?"btn-ghost":"btn-primary")+' btn-sm" data-lc155-set="gw_on" data-v="'+!c.gw_on+'">'+(c.gw_on?"Switch the giveaway off":"Switch the giveaway on")+'</button><button type="button" class="btn btn-ghost btn-sm" data-lc155-set="gw_mail" data-v="'+!c.gw_mail+'">'+(c.gw_mail?"E-mail and promo prizes: on":"E-mail and promo prizes: off")+"</button></div>"
      +'<p class="small"><b>VAT outside Belgium.</b> '+(c.managed===true?"Stripe is the seller: it takes the VAT out of the price and pays it in more than 80 countries (3.5 % extra per sale).":"You are the seller. Ask your accountant first: a small business in Belgium under the VAT limit often charges no VAT in the EU, and then this costs you money. With it, Stripe is the seller and takes the VAT out of every price in more than 80 countries (3.5 % extra per sale). It also has to be on at Stripe: Settings, Managed Payments. If Stripe refuses a sale, the normal checkout is used.")+' <button type="button" class="btn btn-ghost btn-sm" data-lc191-mp="'+(c.managed!==true)+'">'+(c.managed===true?"Switch it off":"Let Stripe do it")+"</button></p>"
      +linkRow("New Year Pro · "+eur(+c.ny_cents)+" first month, then "+eur(+c.renew_cents||+c.std_cents),PROD+"/newyear",!on?badge("Off","bad"):ny?badge("Live until "+lastDay(c.ny_ends),"ok"):badge("Ended","bad"))
      +linkRow("Pro, always the price of today (your bio, after the sale) · "+eur(+c.std_cents)+" first month, then "+eur(+c.renew_cents||+c.std_cents),PROD+"/pro",!on?badge("Off","bad"):ny?badge("Shows "+eur(+c.ny_cents)+" first until "+lastDay(c.ny_ends),"mid"):badge("Live","ok"))
      +'<p class="small muted">Counted in your own chats: a message with a price or a link gets 2 answers out of 100, a short question about their chess 30 to 70. So ask first, send the free lesson that fits their answer, and talk about the month after that.</p>'+DMO.map((i,n)=>[DMS[i],i,n]).map(([m,i,n])=>'<details class="lc122-det" data-lc155-m="'+i+'"'+(n?"":" open")+'><summary class="small">'+ic("comment")+" "+E(m[0])+'</summary><textarea readonly rows="'+(i===1?3:i?6:12)+'" class="lc155-dm" aria-label="'+E(m[0])+'">'+E(dmText(i))+'</textarea><button type="button" class="btn btn-primary btn-sm" data-lc155-copy="'+E(dmText(i))+'">'+ic("copy")+" Copy message</button>"+(i<2?' <button type="button" class="btn btn-ghost btn-sm" data-lc155-bulk="'+i+'">'+ic("users")+" Get it ready for everyone who replied</button>":"")+"</details>").join("")
      +'<button type="button" class="btn btn-ghost btn-sm" data-lc155-afpv>'+ic("eye")+" See the pop-up after their first month</button>"
      +'<p class="small muted">Claimed: '+nf(H.claims.paid)+" ("+nf(H.claims.newyear)+" at the New Year price). Checkouts open now: "+nf(H.claims.open)+".</p>"
      +"<h4>Checkout: fixed links</h4>"+dmRow("pro","The founding year, only after the first month").replace(/\/buy\/pro"/g,'/buy/pro?plan=year"')+dmRow("vip","VIP year")+dmRow("ebook","Book: The 2000+ Blueprint")
      +(typeof LC174!=="undefined"?LC174.ownerHTML():"")+(typeof LC171!=="undefined"?LC171.hubHTML():"")
      +"<h4>"+raceName({season:c.gw_season})+": the most Elo gained wins "+prize({months:c.gw_months})+"</h4>"+linkRow("Elo race",PROD+"/race",gw?badge("Open until "+lastDay(c.gw_ends),"ok"):badge("Closed","bad"))
      +'<details class="lc122-det"><summary class="small">Players in the race: '+nf(en.filter(x=>x.race_at).length)+"</summary><div data-lc155-racelist=\"now\">"+raceList("now")+"</div></details>"+closedHTML()
      +"<h4>Giveaway: e-mail and promo prizes</h4>"+linkRow("Link for your e-mail (marks it as read)",PROD+"/app.html?src=mail&gw=mail#new-year",gw&&c.gw_mail?badge("Open until "+lastDay(c.gw_ends),"ok"):badge("Closed","bad"))
      +'<details class="lc122-det"><summary class="small">Entries: '+nf(en.length)+" · read the e-mail: "+nf(en.filter(x=>x.mail).length)+" · promos: "+nf(en.filter(x=>x.promo||x.url).length)+"</summary>"+(en.length?'<ul class="lc155-en">'+en.map(x=>"<li><b>"+E(x.email)+"</b> "+(x.mail?badge(x.via==="link"?"Read, via the link":"Read","ok"):"")+(x.promo?"<br>"+E(x.promo):"")+(x.url?'<br><a href="'+E(x.url)+'" target="_blank" rel="noopener noreferrer">'+E(x.url)+"</a>":"")+"</li>").join("")+'</ul><button type="button" class="btn btn-ghost btn-sm" data-lc155-csv>'+ic("download")+" Export CSV</button>":'<p class="small muted">Nobody yet.</p>')+"</details>"
      +"<h4>Christmas and campaign links</h4>"+(list("campaign")||'<p class="small muted">None yet. Fill them in below.</p>')
      +"<h4>Partner and ref links</h4>"+(H.partners||[]).map(x=>linkRow(x.name||x.slug,PROD+"/l/"+x.slug,x.active?badge("Live","ok"):badge("Stopped","bad"))).join("")+list("ref")+(!(H.partners||[]).length&&!list("ref")?'<p class="small muted">No partners yet. <a href="#partners-admin">Add a partner</a></p>':"")
      +'<form data-lc155-linkform><details class="lc122-det"'+(items.length?"":" open")+'><summary class="small">'+ic("pen")+" Fill in or change links</summary>"+rows.map(form).join("")+'<p class="small muted">Empty the name to remove a row.</p><button class="btn btn-primary btn-sm" type="submit">Save links</button><p class="lc155-err" data-lc155-err role="alert"></p></details></form>'
      +'<form data-lc155-exform><details class="lc122-det"><summary class="small">'+ic("pen")+" Extra number cards on the offer page</summary>"+ex.map(x=>'<div class="lc155-f"><input name="value" maxlength="20" placeholder="Number" aria-label="Number" value="'+E(x.value||"")+'"><input name="label" maxlength="60" placeholder="What it counts" aria-label="What it counts" value="'+E(x.label||"")+'"></div>').join("")+'<p class="small muted">Only fill in numbers that are true. Empty cards stay hidden.</p><button class="btn btn-ghost btn-sm" type="submit">Save cards</button></details></form>'}
  function hubHTML(){setTimeout(()=>loadHub(false),0);return(typeof LC204!=="undefined"?LC204.hubHTML():"")+'<div class="lc155-hub" data-lc155-hub>'+hubInner()+"</div>"}
  let HP=false,HAT=0;
  async function loadHub(force){if(HP||(!force&&H&&Date.now()-HAT<6e4))return;HP=true;try{if(!(S&&S.counts))await load(true);   /* 9.132.2: the counts stand in the messages: never "0 of my own games" because the app was quicker */
    const r=await rpc("lc155_admin",{});if(r&&r.ok){H=r;HAT=Date.now();HE="";const z=await rpc("lc200_seasons",{});H.seasons=z&&z.ok?z.seasons:[]}else HE="The links could not be loaded. Is sql/20261223100000_lc155 live, and are you signed in as the owner?"}finally{HP=false}
    const b=Q("[data-lc155-hub]");if(b&&!b.contains(D.activeElement)||force&&b)b.innerHTML=hubInner()}
  async function save(p,err){const r=await rpc("lc155_save",{p:p});if(r&&r.ok){say("Saved");await loadHub(true);load(true);return true}const m=r&&r.reason==="bad_url"?"“"+(r.label||"A link")+"”: use an address that starts with https://":"Not saved. Try again.";if(err)err.textContent=m;else say(m,"bad");return false}
  function csv(){const q=v=>{let s=String(v==null?"":v);if(/^[=+\-@\t\r]/.test(s))s="'"+s;return'"'+s.replace(/"/g,'""')+'"'},R=[["email","read","via","promo","url","joined","site","username","race_start"]].concat((H.entries||[]).filter(x=>!x.team).map(x=>[x.email,x.mail?"yes":"no",x.via||"",x.promo,x.url,x.at,x.site||"",x.name||"",x.race_at||""]));
    const a=D.createElement("a");a.href=URL.createObjectURL(new Blob([R.map(r=>r.map(q).join(",")).join("\n")],{type:"text/csv"}));a.download="giveaway-entries.csv";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}
  async function copy(t){try{await navigator.clipboard.writeText(t);say("Copied")}catch(e){try{prompt("Copy this:",t)}catch(e2){}}}

  /* ---------------- events ---------------- */
  function onClick(e){
    const t=e.target;if(!t||!t.closest)return;let b;
    if(dead(e))return;
    if((b=t.closest("[data-lc155-buy]")))return void buy(b);
    if((b=t.closest("[data-lc155-jump]"))){const c=b.closest("[data-lc155-offer]"),x=Q("[data-lc155-mail]",c),y=x?x.closest("label"):Q("[data-lc155-ok]",c).closest("label"),calm=W.matchMedia&&matchMedia("(prefers-reduced-motion:reduce)").matches;
      y.scrollIntoView({block:"center",behavior:calm?"auto":"smooth"});if(x&&!x.value&&!(W.matchMedia&&matchMedia("(pointer:coarse)").matches))setTimeout(()=>{try{x.focus({preventScroll:true})}catch(z){}},500);return}
    if(t.closest("[data-lc155-out]"))return outside();
    if((b=t.closest("[data-lc155-bulk]"))){const i=+b.getAttribute("data-lc155-bulk");try{LC122.bulkWith({name:i?"New Year sale: follow-up":"New Year sale",template:dmText(i),view:"replied",days:60,platform:"instagram"})}catch(x){}return}   /* 9.132.2: the bulk list with this text in it; he looks first, and sends each one himself */
    if(t.closest("[data-lc155-code]"))return signIn(!!st().mail);   /* the code goes out at once, to the address they paid with */
    if(t.closest("[data-lc155-signin]")){const i=Q("[data-lc155-mail]",t.closest("[data-lc155-offer]")||D);if(i&&MAILRE.test(i.value.trim()))put({mail:i.value.trim()});return signIn()}
    if((b=t.closest("[data-lc155-slip]"))){const i=Q("[data-lc155-mail]",b.closest("[data-lc155-offer]"));if(i){i.value=b.getAttribute("data-lc155-slip");put({mail:i.value})}const x=b.closest("[data-lc155-typo]");if(x)x.hidden=true;return}
    if(t.closest("[data-lc155-ask]")){TAP=Date.now();const c=Q("#lc129-chip");if(c)c.click();else location.hash="#coach-chat";return}
    if(t.closest("[data-lc155-manage]")){e.preventDefault();return void manage()}
    if(t.closest("[data-lc155-toyear]")){e.preventDefault();return void openAfter({step:"year"})}
    if(t.closest("[data-lc155-afpv]")){e.preventDefault();return void openAfter({preview:true})}
    if(t.closest("[data-lc155-hide]")){e.preventDefault();put({hide:Date.now()});return paintCards()}
    if((b=t.closest("[data-lc155-copy]")))return void copy(b.getAttribute("data-lc155-copy"));
    if((b=t.closest("[data-lc191-mp]"))){b.disabled=true;return void rpc("lc191_managed",{p_on:b.getAttribute("data-lc191-mp")==="true"}).then(async r=>{b.disabled=false;if(!r||!r.ok)return say("That did not save. Try again.");await loadHub(true);say(r.on?"Stripe is the seller of every new sale of Pro, tokens, gifts and Kids.":"You are the seller again.")})}
    if((b=t.closest("[data-lc155-set]"))){b.disabled=true;return void save({[b.getAttribute("data-lc155-set")]:b.getAttribute("data-v")==="true"}).then(()=>{b.disabled=false})}
    if(t.closest("[data-lc155-csv]"))return csv();
    if((b=t.closest("[data-lc155-racecheck]")))return void raceCheck(b.getAttribute("data-lc155-racecheck"));
    if((b=t.closest("[data-lc155-won]"))){const se=+b.getAttribute("data-season"),em=b.getAttribute("data-lc155-won");b.disabled=true;return void rpc("lc200_won",{p_season:se,p_email:em}).then(r=>{if(!r||!r.ok){b.disabled=false;return say("That did not work. Try again.")}const x=closed().find(q=>q.season===se);if(x)x.entries.forEach(e=>{e.won=e.email===em});const h=Q('[data-lc155-racelist="'+se+'"]');if(h)h.innerHTML=raceList(se)})}
  }
  function onInput(e){const i=e.target;if(!i||!i.matches||!i.matches("[data-lc155-mail]"))return;const b=Q("[data-lc155-typo]",i.closest("[data-lc155-offer]")),s=slip(i.value);if(b){b.hidden=!s;b.innerHTML=s?'Did you mean <button type="button" class="lc155-link" data-lc155-slip="'+E(s)+'">'+E(s)+"</button>?":""}const er=Q("[data-lc155-err]",i.closest("[data-lc155-offer]"));if(er)er.textContent=""}
  /* 9.132.0: a tap on the button that is still off says what is missing (a dead button on a phone says nothing). It lets the tap through (CSS), so the place decides */
  function dead(e){if(!(e.clientX||e.clientY))return false;const b=QA("[data-lc155-buy]:disabled").filter(x=>{const r=x.getBoundingClientRect();return r.width&&e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom})[0];if(!b)return false;
    const x=b.closest("[data-lc155-offer]"),c=x&&Q("[data-lc155-ok]",x),er=x&&Q("[data-lc155-err]",x),m=x&&Q("[data-lc155-mail]",x);if(!c||c.checked)return false;
    const l=c.closest("label");l.classList.remove("is-miss");void l.offsetWidth;l.classList.add("is-miss");if(er)er.textContent=m&&!m.value.trim()?"Type your e-mail address and tick the box first.":"Tick the box first.";
    const r=l.getBoundingClientRect();if(r.top<100)l.scrollIntoView({block:"center",behavior:"smooth"});return true}
  function onChange(e){const c=e.target;if(c&&c.matches&&c.matches("[data-lc155-ok]")&&c.checked){const l=c.closest("label");if(l)l.classList.remove("is-miss");const er=Q("[data-lc155-err]",c.closest("[data-lc155-offer]"));if(er&&/tick the box/i.test(er.textContent))er.textContent=""}
    if(c&&c.matches&&c.matches("[data-lc155-ok]")){const b=Q("[data-lc155-buy]",c.closest("[data-lc155-offer]"));if(b)b.disabled=!c.checked}}
  function onSubmit(e){
    const f=e.target;if(!f||!f.matches)return;const rows=()=>QA(".lc155-f",f).map(r=>{const o={};QA("input,select",r).forEach(i=>o[i.name]=i.value.trim());return o});
    if(f.matches("[data-lc155-raceform]")){e.preventDefault();return void joinRace(f)}
    if(f.matches("[data-lc155-gwform]")){e.preventDefault();join(f)}
    else if(f.matches("[data-lc155-linkform]")){e.preventDefault();save({links:rows().filter(x=>x.label||x.url).map(x=>x.label?x:Object.assign(x,{label:x.url.replace(/^https:\/\//,"").slice(0,40)}))},Q("[data-lc155-err]",f))}
    else if(f.matches("[data-lc155-exform]")){e.preventDefault();save({extra:rows().filter(x=>x.label&&x.value)})}
  }
  function css(){if(Q("#lc155-css"))return;const s=D.createElement("style");s.id="lc155-css";
    s.textContent=".lc155-mail{display:grid;gap:6px;margin:4px 0 10px;font-weight:600;color:#e2e8f0}.lc155-mail input{width:100%;min-height:52px;padding:0 14px;border-radius:12px;border:1px solid #475569;background:#0b1222;color:#fff;font:inherit;font-weight:400;font-size:17px}.lc155-mail input:focus-visible{outline:3px solid #38bdf8;outline-offset:1px}.lc155-typo{margin:-4px 0 10px;color:#fde68a}.lc155-have{text-align:center;margin:12px 0 0}.lc155-save{margin:14px 0;padding:14px;border-radius:14px;background:#0f172a;display:grid;gap:10px;justify-items:start}.lc155-save p{margin:0}"
      +"#view:has(.lc155-page)>#lc88,#view:has(.lc155-page)>.lc88,html:has(.lc155-page) #lc129-chip{display:none!important}.lc155-ask{display:none;text-align:center;margin:12px 0 0}.lc155-ask.is-in,html:has(#lc129-chip) .lc155-ask{display:block}.lc155-page{display:grid;gap:16px;max-width:760px;margin:0 auto}.lc155-card{background:#1e293b;border:1px solid #334155;border-radius:16px;padding:16px;min-width:0}.lc155-offer{border-color:#38bdf8}.lc155-gw{border-color:#fbbf24}.lc155-card h2{font-size:22px;line-height:1.25;margin:4px 0 10px}.lc155-card h3{font-size:16px;margin:0 0 6px}.lc155-k{color:#38bdf8;font-weight:700;margin:0}.lc155-gw .lc155-k{color:#fbbf24}"
      +".lc155-price{display:flex;flex-wrap:wrap;gap:18px;align-items:flex-end;margin:0 0 12px}.lc155-price span{display:grid}.lc155-price small{color:#94a3b8;font-size:12px}.lc155-was s{font-size:20px;color:#94a3b8}.lc155-std b{font-size:22px}.lc155-now b{font-size:40px;line-height:1;color:#38bdf8}.lc155-cd{display:inline-block;font-size:14px;color:#cbd5e1}.lc155-cd b{color:#fbbf24;font-variant-numeric:tabular-nums}"
      +".lc155-status{margin:12px 0;padding:10px 12px;border-radius:10px;background:#0f172a}.lc155-status.is-ok i{color:#4ade80}.lc155-bill table{width:100%;border-collapse:collapse;margin:0 0 10px;font-size:14px}.lc155-bill th{text-align:left;font-weight:500;white-space:nowrap}.lc155-bill th,.lc155-bill td{padding:7px 8px 7px 0;border-bottom:1px solid #334155;vertical-align:top}.lc155-rules{margin:0 0 12px;padding-left:20px;display:grid;gap:6px;font-size:14px;list-style:disc}ol.lc155-rules{list-style:decimal}.lc155-more{margin:0 0 12px}.lc155-more summary{cursor:pointer;min-height:44px;display:flex;align-items:center;color:#38bdf8;font-size:14px}.lc155-safe{margin:10px 0 0;color:#bbf7d0}.lc155-go,.lc155-jump{width:100%;min-height:52px;margin-top:12px}.lc155-jump{margin-bottom:18px}.lc155-page h2>button{display:none!important}.lc34-first{display:grid;gap:12px;justify-items:start;margin:6px 0}.lc34-first p{margin:0}.lc34-keep summary{min-height:44px;display:flex;align-items:center;color:#94a3b8;cursor:pointer}.lc42-other{background:none;border:0;padding:6px 0;color:#7dd3fc;font:inherit;text-decoration:underline;cursor:pointer}.lc155-go:disabled{pointer-events:none}.lc99-ok.is-miss{animation:lc155miss .9s ease-out}@keyframes lc155miss{0%,60%{box-shadow:0 0 0 3px #fbbf24}100%{box-shadow:0 0 0 3px transparent}}.lc155-err{color:#f87171;margin:8px 0 0}.lc155-err:empty{display:none}.lc155-prev{background:#422006;color:#fbbf24;border-radius:8px;padding:8px 10px;margin:0 0 10px}"
      +".lc155-gw form{display:grid;gap:10px;margin-top:12px}.lc155-gw form label:not(.lc99-ok){display:grid;gap:4px;font-size:14px}.lc155-gw input:not([type=checkbox]),.lc155-gw select,.lc155-gw textarea,.lc155-f input,.lc155-f select,.lc155-l input{width:100%;min-width:0;background:#0f172a;color:#e2e8f0;border:1px solid #475569;border-radius:8px;padding:10px;font-size:16px}"
      +".lc155-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px;margin:12px 0}.lc155-stats div{background:#0f172a;border-radius:12px;padding:12px}.lc155-stats b{display:block;font-size:26px;line-height:1.1;color:#38bdf8}.lc155-stats small{color:#94a3b8}.lc155-inc{list-style:none;margin:0;padding:0}.lc155-inc a{display:flex;gap:12px;align-items:flex-start;padding:10px 0;border-top:1px solid #334155;color:inherit;text-decoration:none}.lc155-inc i{color:#38bdf8;margin-top:3px;width:20px;text-align:center}.lc155-inc small{display:block;color:#94a3b8}.lc155-num{font-style:normal;color:#38bdf8;font-weight:700}"
      +".lc155-cards{position:relative;display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:10px;margin:0 0 14px}.lc155-mini{display:grid;gap:4px;padding:12px 40px 12px 14px;border-radius:14px;background:#1e293b;border:1px solid #38bdf8;color:inherit;text-decoration:none}.lc155-mini.is-gw{border-color:#fbbf24}.lc155-mini small{color:#94a3b8}.lc155-x{position:absolute;right:0;top:0;width:44px;height:44px;background:none;border:0;color:#94a3b8;font-size:20px}"
      +".lc155-fair{margin:2px 0 10px;font-size:14px;color:#cbd5e1}.lc155-fair i{color:#38bdf8;margin-right:4px}.lc155-why{display:grid;gap:6px;margin:8px 0}.lc155-why textarea{width:100%;background:#0f172a;color:#e2e8f0;border:1px solid #475569;border-radius:10px;padding:10px;font-size:16px}"
      +".lc155-dm{width:100%;background:#0f172a;color:#e2e8f0;border:1px solid #475569;border-radius:8px;padding:10px;font-size:14px;margin:8px 0}.lc155-af{display:grid;gap:12px}.lc155-af form{display:grid;gap:12px}.lc155-af label:not(.lc99-ok){display:grid;gap:4px}.lc155-af textarea{background:#0f172a;color:#e2e8f0;border:1px solid #475569;border-radius:8px;padding:10px;font-size:16px}.lc155-stars{border:0;padding:0;margin:0;display:flex;flex-wrap:wrap;gap:8px}.lc155-stars legend{margin-bottom:6px}.lc155-stars label{display:block!important}.lc155-stars input{position:absolute;opacity:0}.lc155-stars span{display:grid;place-items:center;width:46px;height:46px;border-radius:10px;border:1px solid #475569;background:#0f172a;font-weight:700;cursor:pointer}.lc155-stars input:checked+span{background:#38bdf8;color:#0f172a}.lc155-stars input:focus-visible+span{outline:2px solid #fff}.lc155-quiet,.lc155-link{background:none;border:0;color:#94a3b8;text-decoration:underline;min-height:44px;cursor:pointer}.lc155-link{min-height:0;padding:0;color:#38bdf8}.lc155-sub{padding:12px 0;border-top:1px solid #334155}.lc155-sure{background:#0f172a;border-radius:10px;padding:12px;margin-top:10px}.lc155-mcard{display:grid;gap:6px;margin:0 0 14px}.lc155-hub h4{margin:16px 0 6px}.lc155-l{display:flex;flex-wrap:wrap;gap:8px;align-items:flex-end;padding:8px 0;border-top:1px solid #334155}.lc155-l>div{flex:1 1 260px;min-width:0}.lc155-l input{margin-top:4px;font-size:13px;padding:8px}.lc155-b{font-style:normal;font-size:12px;border-radius:999px;padding:1px 8px;background:#334155}.lc155-b.is-ok{background:#14532d;color:#bbf7d0}.lc155-b.is-bad{background:#7f1d1d;color:#fecaca}.lc155-b.is-mid{background:#713f12;color:#fde68a}.lc155-f{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}.lc155-f>*{flex:1 1 140px}.lc155-en{margin:8px 0;padding-left:18px;overflow-wrap:anywhere}";
    D.head.appendChild(s)}
  function init(){
    try{css();if(typeof MOUNT!=="undefined")Object.keys(PAGES).forEach(k=>{MOUNT[k]=v=>{mount(v,k);return()=>{}}});if(typeof DOC_TITLES!=="undefined"){DOC_TITLES["new-year"]="New Year offer";DOC_TITLES.race="Elo race"}
      try{const lv=LC26.levels,o=lv.minLevel;lv.minLevel=r=>PAGES[r]?1:o(r)}catch(e){}
      /* every Pro feature opens during this offer's free days too (LC111 holds the deepest levels back in the plain trial) */
      try{const A=window.__lcAccess,h=A&&A.trialHold;/* LC204: fourteen free days now, so the two deepest levels wait for the first payment there too (LC111) */if(h)A.trialHold=function(){return S&&S.after&&S.after.in_trial?h.apply(A,arguments):st().claimed||(S&&S.after)?false:h.apply(A,arguments)}}catch(e){}
      /* 9.124.1: someone new who came for the offer (or comes back from Stripe) gets that page: the first-run questions and the DM start wait for their next visit */
      const START=String(location.hash||""),here=()=>own()||/[?&]paid=/.test(START),skip=(ob,k,v)=>{try{const f=ob&&ob[k];if(typeof f==="function")ob[k]=function(){const chat=k==="deepStart"&&W.LC210&&W.LC210.on();/* 9.144.0: an unfinished conversation starts the app itself */return here()&&!chat?v:f.apply(this,arguments)}}catch(e){}};
      if(typeof LC94!=="undefined")skip(LC94,"deepStart",true);skip(W.LC80,"firstRun",true);skip(W,"openOnboarding");if(typeof LC30!=="undefined")skip(LC30.level0,"ask");
      const q=new URLSearchParams(location.search);if(q.get("gw")==="mail"){put({mailLink:true});q.delete("gw");const s=q.toString();history.replaceState(history.state,"",location.pathname+(s?"?"+s:"")+location.hash)}
      D.addEventListener("click",onClick);D.addEventListener("change",onChange);D.addEventListener("input",onInput);D.addEventListener("submit",onSubmit);setInterval(tick,1000);
      setTimeout(()=>{if(st().sess)moveSale()},5000);
      W.addEventListener("lc39-signed-in",()=>{setTimeout(moveSale,700);const back=Date.now()-(+st().back||0)<18e5?st().to||"new-year":"";if(back){GO=Date.now();put({back:0})}setTimeout(()=>load(true).then(()=>{if(back&&route()!==back)location.hash="#"+back;paintAll()}),900)});
    }catch(e){console.error("lc155",e)}
  }
  /* #upgrades, Home and Community draw themselves again after their own data arrives: keep the cards, without a loop */
  let MO=null,MT=0;
  function watch(){const v=Q("#view");if(!v||typeof MutationObserver==="undefined"||(MO&&MO.__v===v))return;if(MO)MO.disconnect();
    MO=new MutationObserver(()=>{if(MT||["upgrades","home","community","account"].indexOf(route())<0||(Q("[data-lc155-cards]",v)&&Q("[data-lc155-mcard]",v)))return;MT=setTimeout(()=>{MT=0;try{if(S){paintCards();paintManage()}}catch(e){}},250)});MO.__v=v;MO.observe(v,{childList:true})}
  function afterRender(){watch();try{if(["upgrades","home","community","account"].indexOf(route())>=0)setTimeout(()=>load().then(()=>{paintCards();paintManage()}).catch(()=>{}),500);if(CALM.test(route()))setTimeout(checkAfter,6000)}catch(e){}}
  return{init:init,afterRender:afterRender,version:VERSION,rpc:rpc,post:post,relic:relic,signIn:signIn,hubHTML:hubHTML,race:race,manage:manage,openAfter:openAfter,payHTML:payHTML,takeFree:takeFree,savedHTML:savedHTML,paidNow:paidNow,cancelTo:cancelTo,paused:paused,fairPrice:fairPrice,counts:()=>counts(),best:best,comeBack:comeBack,renewText:renewText,state:()=>S,load:load,_t:{slip:slip,guestPlan:guestPlan,guestHTML:guestHTML,raceFrom:raceFrom,raceGain:raceGain,mailHTML:mailHTML,yearWords:yearWords,yearHTML:yearHTML,subHTML:subHTML,dmText:dmText,plan:plan,words:words,linesOf:linesOf,addMonth:addMonth,cd:cd,eur:eur,counts:counts,offerHTML:offerHTML,gwHTML:gwHTML,valueHTML:valueHTML,lastDay:lastDay,setS:s=>{S=s;SAT=Date.now()}}};
})();
/*@@end lc155*/
