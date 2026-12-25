/*@@module lc172*/
const LC172=(()=>{
  "use strict";
  /* LC172 (build 9.129.0, asked by Kyenzo on 24 Dec 2026): "zorg dat ik altijd nog elk soort subscription kan toewijzen aan een e-mailadres."
     #give-access, owner only (Admin menu > Users & Tiers): any plan for any e-mail address: Pro, VIP, Kids, an e-book, the Review Vault or
     tokens, for a few days up to no end. No payment and nothing renews. Without an account it waits for the first sign-in with that address.
     Somebody who pays by card gets the free time as a pause of that card (the stripe route owner-time), so nobody pays for days that are free.
     What an address has now, everything that was given, and a stop. LC172.open(email, {what, months}) fills the form in (the giveaway list).
     Server: sql/20261226100000_lc172_give_access.sql (every function asks _lc_require_admin first). Suite: python tests/run.py r9131 */
  const VERSION="9.129.0",W=window,D=document,ROUTE="give-access";
  const Q=(s,r)=>(r||D).querySelector(s);
  const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const ic=n=>'<i class="fa-solid fa-'+n+'" aria-hidden="true"></i>';
  const route=()=>String(location.hash||"").replace(/^#/,"").split("?")[0].toLowerCase()||"home";
  const say=(t,k)=>{try{toast(t,k||"good")}catch(e){}};
  const owner=()=>{try{return !!((typeof LC49!=="undefined"&&LC49.owner())||Admin.active)}catch(e){return false}};
  const nf=n=>Number(n||0).toLocaleString("en-GB"),day=d=>{const t=new Date(d);return t.getTime()-Date.now()>8*31557600000?"no end":t.toLocaleDateString("en-GB",{day:"numeric",month:"long",year:"numeric",timeZone:"Europe/Brussels"})};
  const conf=()=>{try{const c=CONFIG.features.supabase;return/^https:\/\//.test(c.url||"")&&c.anonKey?{u:String(c.url).replace(/\/+$/,""),k:c.anonKey}:null}catch(e){return null}};
  const tok=async()=>{try{return await LC26.sync.token()||""}catch(e){return""}};
  async function rpc(fn,args){const c=conf();if(!c)return null;
    try{const r=await fetch(c.u+"/rest/v1/rpc/"+fn,{method:"POST",credentials:"omit",headers:{"Content-Type":"application/json",apikey:c.k,Authorization:"Bearer "+((await tok())||c.k)},body:JSON.stringify(args||{})});return r.ok?await r.json():{ok:false,error:r.status===401||r.status===403?"not_owner":"server"}}catch(e){return{ok:false,error:"network"}}}

  /* what can be given: [id, name, icon, needs a length of time, one line] */
  const WHAT=[["pro","Pro","crown",1,"Every course, every level, 10 coaching tokens a day"],["vip","VIP","gem",1,"Pro, plus the tokens upfront (500 a month), the Vault and priority"],["book","E-book","book-open",0,"An e-book from the library"],
    ["vault","Review Vault","box-archive",0,"Your sorted VIP game reviews"],["kids","Kids","child",1,"Kids mode for a parent's account"],["tokens","Tokens","coins",0,"Extra coaching tokens in their wallet"]];
  const TIME=[["7d","7 days"],["1","1 month"],["3","3 months"],["6","6 months"],["12","1 year"],["120","No end"],["date","Until a day"]];
  const name=w=>(WHAT.find(x=>x[0]===w)||["",""])[1]||w,length=t=>(TIME.find(x=>x[0]===t)||["",""])[1];
  const ERR={bad_email:"That e-mail address does not look right.",bad_time:"Pick how long.",bad_date:"Pick a day in the future.",bad_amount:"Pick how many tokens.",bad_item:"Pick the e-book.",not_owner:"Sign in with your owner account first.",network:"No connection. Try again.",server:"That did not work. Try again.",unknown:"That one is stopped already.",
    no_subscription:"I found no running subscription for this address. Give it the normal way.",stripe_error:"Stripe did not answer. Nothing changed. Try again."};

  /* the form and what came back */
  const fresh=()=>({email:"",what:"pro",time:"1",date:"",amount:"100",item:"",msg:null,send:true,note:"",who:null,busy:false,err:"",done:null});
  let F=fresh(),L=null,SURE=0;
  function text(){   /* pure: the message that goes with it, in the owner's own voice; he can change every word */
    const t=length(F.time).toLowerCase(),len=F.time==="date"?(F.date?"Pro until "+day(F.date):"Pro"):F.time==="120"?"":t;
    if(F.what==="pro"||F.what==="vip"){const P=name(F.what);return"I have something for you: "+(F.time==="date"?P+(F.date?" until "+day(F.date):""):F.time==="120"?P+", with no end date":F.time==="1"?"a month of "+P:F.time==="12"?"a whole year of "+P:len+" of "+P)+", on me. Every course and every level is open now. It stops by itself: no card, nothing renews.\n\nStart with your training schedule, I make it from your own games. Questions? Just write here.\n\nKyenzo"}
    if(F.what==="book")return"I have something for you: my e-book is yours now. You find it in the app under Learn > Kyenzo's books. Enjoy!\n\nKyenzo";
    if(F.what==="vault")return"I have something for you: the Review Vault is open for you now. You find my game reviews in the app under Learn > Review Vault.\n\nKyenzo";
    if(F.what==="kids")return"I have something for you: Kids mode is fully open on your account now. Open the app and tap your account > Kids & Calm mode.\n\nKyenzo";
    return"I have something for you: "+nf(F.amount)+" extra coaching tokens. They are in your wallet the next time you open the app. Use them on the games you want to understand.\n\nKyenzo";
  }
  const msg=()=>F.msg==null?text():F.msg;
  const PROD=(typeof window!=="undefined"&&window.__lcSite||"https://lanckrietchesstrainerhub.vercel.app");
  const dm=()=>"Hey! "+msg().replace(/\n\nKyenzo$/,"")+"\n\n👉 "+PROD+"/app.html\nSign in with "+(F.done?F.done.email:F.email)+" and it opens by itself.";

  /* ---------- drawing ---------- */
  function nowHTML(w){
    const a=w.account,L=w.now||[],src={gift:"given",stripe:"paid",payment_link:"paid",skool:"Skool",admin:"key"};
    const li=x=>{const t=x.what==="tokens"?nf(x.amount)+" tokens waiting":x.what==="book"?E(x.title||"E-book"):x.what==="vault"?"Review Vault":x.what==="kids"?"Kids until "+E(day(x.until)):name(x.what)+(x.open?", no end":x.until?" until "+E(day(x.until)):"");return'<li>'+ic((WHAT.find(k=>k[0]===x.what)||[])[2]||"check")+" <b>"+t+"</b> <small>"+(x.paid?"paid":E(src[x.from]||"given"))+"</small></li>"};
    return'<div class="lc172-who" data-lc172-who><p><b>'+E(w.email)+"</b><br><small>"+(a?"Has an account since "+E(day(a.since))+(a.chess&&a.chess.name?" · "+E(a.chess.name)+(a.chess.rating?", "+E(a.chess.rating)+" Elo":""):""):"No account yet. What you give waits here and opens at the first sign-in with this address.")+(w.partner?" · business partner":"")+"</small></p>"
      +(L.length?"<ul>"+L.map(li).join("")+"</ul>":'<p class="muted small">Has the free plan now.</p>')+"</div>"}
  const seg=(k,list,on)=>'<div class="lc172-seg" role="radiogroup" aria-label="'+E(k==="what"?"What do you give?":"For how long?")+'">'+list.map(x=>'<button type="button" role="radio" aria-checked="'+(on===x[0])+'" data-lc172-set="'+k+":"+x[0]+'">'+(k==="what"?ic(x[2])+" ":"")+E(x[1])+"</button>").join("")+"</div>";
  function formHTML(){
    const w=WHAT.find(x=>x[0]===F.what),card=F.who&&F.who.card&&(F.what==="pro"||F.what==="vip"),items=(L&&L.items)||[],lab=(w[3]?name(F.what)+(F.time==="date"?"":F.time==="120"?", no end":" for "+length(F.time)):F.what==="tokens"?nf(F.amount)+" tokens":F.what==="book"?"the e-book":"the Review Vault");
    return'<form class="panel pad lc172-form" data-lc172-form novalidate><label class="lc172-l">E-mail address<input class="input" name="email" type="email" inputmode="email" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="player@example.com" value="'+E(F.email)+'"></label>'
      +(F.who?nowHTML(F.who):"")
      +'<div class="lc172-l">What do you give?'+seg("what",WHAT,F.what)+'<small class="muted">'+E(w[4])+"</small></div>"
      +(w[3]?'<div class="lc172-l">For how long?'+seg("time",TIME,F.time)+(F.time==="date"?'<input class="input" name="date" type="date" aria-label="Until this day" value="'+E(F.date)+'">':"")+'<small class="muted">On top of what they already have, so no day is lost.</small></div>':"")
      +(F.what==="tokens"?'<div class="lc172-l">How many?'+seg("amount",[["50","50"],["100","100"],["250","250"],["500","500"],["1000","1,000"]],String(F.amount))+"</div>":"")
      +(F.what==="book"&&items.length>1?'<label class="lc172-l">Which one?<select class="input" name="item">'+items.map(i=>'<option value="'+E(i.id)+'"'+(F.item===i.id?" selected":"")+">"+E(i.title)+"</option>").join("")+"</select></label>":"")
      +(card&&F.time!=="date"&&F.time!=="120"?'<div class="lc172-card"><b>'+ic("credit-card")+" They pay by card now.</b><p>Give free time on top and their card would still be charged. Better: their next payment moves back, they pay nothing in between.</p><button type=\"button\" class=\"btn btn-primary\" data-lc172-pause"+(F.busy?" disabled":"")+">Move their next payment by "+E(length(F.time))+'</button></div>':"")
      +'<label class="lc172-l">Your message<textarea class="input" name="msg" rows="6" maxlength="1500">'+E(msg())+'</textarea></label><label class="lc172-ck"><input type="checkbox" name="send"'+(F.send?" checked":"")+"> <span>Send it in the app"+(F.who&&!F.who.account?" at their first sign-in":"")+"</span></label>"
      +'<p class="lc172-err" data-lc172-err role="alert">'+E(F.err)+'</p><button type="submit" class="btn '+(card?"btn-ghost":"btn-primary")+' lc172-go"'+(F.busy?" disabled":"")+">"+ic("gift")+" Give "+E(lab)+"</button></form>"}
  function doneHTML(){const d=F.done;return'<section class="panel pad lc172-done" data-lc172-done><p class="lc172-ok">'+ic("circle-check")+" "+E(d.line)+"</p>"+(d.sub?'<p class="muted small">'+E(d.sub)+"</p>":"")
      +'<label class="lc172-l">A message for Instagram or TikTok<textarea class="input" rows="7" readonly data-lc172-dm>'+E(dm())+'</textarea></label><div class="btn-row"><button type="button" class="btn btn-primary" data-lc172-copy>'+ic("copy")+' Copy message</button><button type="button" class="btn btn-ghost" data-lc172-new>Give something else</button></div></section>'}
  function logHTML(){
    if(!L)return'<p class="muted small">Loading…</p>';if(!L.ok)return'<p class="muted small">'+E(ERR[L.error]||ERR.server)+"</p>";const R=L.rows||[];if(!R.length)return'<p class="muted small">Nothing given yet. The first one shows up here.</p>';
    const st={waiting:["Waiting for their first sign-in","is-wait"],active:["Open","is-on"],ended:["Ended",""],stopped:["Stopped",""],moved:["Next payment moved","is-on"]};
    return'<ul class="lc172-log">'+R.map(x=>{const s=st[x.state]||["",""],t=x.what==="pause"?"Pays again on "+day(x.until):x.what==="tokens"?nf(x.amount)+" tokens":x.what==="book"?"E-book":name(x.what)+(x.until?", "+(day(x.until)==="no end"?"no end":"until "+day(x.until)):"");
      return"<li><div><b>"+E(x.email)+"</b><small>"+E(t)+" · given "+E(day(x.at))+(x.note?" · "+E(x.note):"")+'</small></div><em class="'+s[1]+'">'+E(s[0])+"</em>"+(x.state==="active"||x.state==="waiting"?'<button type="button" class="btn btn-ghost btn-sm" data-lc172-stop="'+E(x.id)+'">'+(SURE===x.id?"Yes, stop it":"Stop")+"</button>":"")+"</li>"}).join("")+"</ul>"}
  function html(){
    if(!owner())return'<div class="panel pad"><h1>Give access</h1><p>This page is for the owner. Sign in with your owner account.</p></div>';
    return'<div class="lc172-page"><header><h1>Give access</h1><p class="muted">Any plan, for any e-mail address. No payment, nothing renews.</p></header>'+(F.done?doneHTML():formHTML())
      +'<section class="panel pad"><h2>What you gave</h2><div data-lc172-list>'+logHTML()+'</div></section><p class="small muted">Somebody bought with another e-mail address? Move the purchase in <a href="#dm-sales">DM sales</a>. A business partner gets his access in <a href="#partners-admin">Business partners</a>.</p></div>'}
  function paint(keep){const v=Q("#view");if(!v||route()!==ROUTE)return;const a=D.activeElement,n=keep&&a&&v.contains(a)&&a.name,s=n&&a.selectionStart;v.innerHTML=html();if(n){const x=Q('[name="'+n+'"]',v);if(x){x.focus({preventScroll:true});try{x.setSelectionRange(s,s)}catch(e){}}}}
  async function log(){L=await rpc("lc172_log",{p_limit:80})||{ok:false,error:"network"};if(!F.item&&L.items&&L.items[0])F.item=L.items[0].id;const b=Q("[data-lc172-list]");if(b)b.innerHTML=logHTML()}

  /* ---------- doing ---------- */
  const okMail=e=>/^[^@\s]{1,64}@[^@\s]{1,120}\.[^@\s]{2,24}$/.test(e);
  let WT=0;
  async function look(){const e=F.email.trim().toLowerCase();if(!okMail(e)){if(F.who){F.who=null;paint(true)}return}if(F.who&&F.who.email===e)return;const r=await rpc("lc172_who",{p_email:e});if(F.email.trim().toLowerCase()!==e)return;F.who=r&&r.ok?r:null;F.err=r&&!r.ok&&r.error!=="bad_email"?ERR[r.error]||ERR.server:"";paint(true)}
  function fail(k){F.busy=false;F.err=ERR[k]||ERR.server;paint();const e=Q("[data-lc172-err]");if(e)try{e.scrollIntoView({block:"center"})}catch(x){}}
  async function give(){
    if(F.busy)return;const e=F.email.trim().toLowerCase();if(!okMail(e))return fail("bad_email");if(F.time==="date"&&!F.date&&WHAT.find(x=>x[0]===F.what)[3])return fail("bad_date");
    F.busy=true;F.err="";paint();const p={email:e,what:F.what,message:F.send?msg():"",note:F.note};
    if(F.time==="date")p.until=F.date;else if(F.time==="7d")p.days="7";else p.months=F.time;if(F.what==="tokens")p.amount=String(F.amount);if(F.what==="book")p.item=F.item;
    const r=await rpc("lc172_give",{p:p});if(!r||!r.ok)return fail(r&&r.error||"network");
    const g=r.given||{},has=!!r.account;F.busy=false;F.done={email:e,line:F.what==="tokens"?nf(g.amount)+" tokens for "+e+".":F.what==="book"?"The e-book is open for "+e+".":F.what==="vault"?"The Review Vault is open for "+e+".":name(F.what)+" for "+e+(day(g.until)==="no end"?", with no end.":" until "+day(g.until)+"."),
      sub:(has?"It is open now. If the app is open on their phone, it shows after they open it again.":"They have no account yet: it opens at the first sign-in with this address.")+(g.told?" Your message is in their chat.":"")+(F.what==="vip"&&g.amount?" "+nf(g.amount)+" tokens go with it.":"")};
    paint();try{W.scrollTo({top:0})}catch(x){}log();
  }
  async function pause(){
    if(F.busy)return;const c=conf(),e=F.email.trim().toLowerCase();if(!c)return;F.busy=true;F.err="";paint();let r=null;
    try{const x=await fetch(c.u+"/functions/v1/stripe/owner-time",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({token:await tok(),email:e,days:F.time==="7d"?7:0,months:F.time==="7d"?0:+F.time,message:F.send?"I have something for you: your next payment moves back by "+length(F.time)+". You keep everything open and pay nothing in between.\n\nKyenzo":""})});r=await x.json()}catch(x){r={ok:false,reason:"network"}}
    if(!r||!r.ok)return fail(r&&r.reason||"server");
    F.busy=false;F.done={email:e,line:"Done. The next payment of "+e+" is now on "+day(r.next)+".",sub:"They keep everything open and pay nothing before that day."+(r.told?" Your message is in their chat.":"")};F.msg="Your next payment moves back by "+length(F.time)+". You keep everything open and pay nothing in between.\n\nKyenzo";paint();log();
  }
  async function stop(id){if(SURE!==id){SURE=id;const b=Q("[data-lc172-list]");if(b)b.innerHTML=logHTML();return}SURE=0;const r=await rpc("lc172_stop",{p_id:id});say(r&&r.ok?"Stopped.":ERR[r&&r.error]||ERR.server,r&&r.ok?"good":"bad");log()}
  function open(email,o){F=Object.assign(fresh(),{email:String(email||"")},o||{});if(o&&o.months)F.time=String(o.months);location.hash="#"+ROUTE}

  function onClick(e){const t=e.target;if(!t||!t.closest)return;let b;
    if(b=t.closest("[data-lc172-for]")){e.preventDefault();return open(b.getAttribute("data-lc172-for"),{what:b.getAttribute("data-lc172-w")||"pro",months:b.getAttribute("data-lc172-m")||"3",note:b.getAttribute("data-lc172-n")||""})}
    if(route()!==ROUTE)return;
    if(b=t.closest("[data-lc172-set]")){const x=b.getAttribute("data-lc172-set"),i=x.indexOf(":");F[x.slice(0,i)]=x.slice(i+1);F.err="";paint();const n=Q('[data-lc172-set="'+x+'"]');if(n)n.focus({preventScroll:true});return}
    if(t.closest("[data-lc172-pause]"))return pause();
    if(b=t.closest("[data-lc172-stop]"))return stop(+b.getAttribute("data-lc172-stop"));
    if(t.closest("[data-lc172-new]")){F=fresh();if(L&&L.items&&L.items[0])F.item=L.items[0].id;paint();return}
    if(t.closest("[data-lc172-copy]")){const x=dm();(navigator.clipboard?navigator.clipboard.writeText(x):Promise.reject()).then(()=>say("Copied."),()=>{const a=Q("[data-lc172-dm]");if(a){a.focus();a.select();try{D.execCommand("copy");say("Copied.")}catch(z){}}})}}
  function onInput(e){const t=e.target;if(route()!==ROUTE||!t||!t.closest||!t.closest("[data-lc172-form]"))return;
    if(t.name==="email"){F.email=t.value;clearTimeout(WT);WT=setTimeout(look,450)}else if(t.name==="msg")F.msg=t.value;else if(t.name==="send")F.send=t.checked;else if(t.name==="item")F.item=t.value;else if(t.name==="date"){F.date=t.value;if(F.msg==null){const m=Q('[name="msg"]');if(m)m.value=text()}}}
  function onSubmit(e){const f=e.target;if(f&&f.matches&&f.matches("[data-lc172-form]")){e.preventDefault();give()}}
  function css(){if(Q("#lc172-css"))return;const s=D.createElement("style");s.id="lc172-css";
    s.textContent=".lc172-page{max-width:680px;margin:0 auto;display:grid;gap:18px}.lc172-page header h1{margin:0 0 4px}.lc172-page header p{margin:0}.lc172-form,.lc172-done{display:grid;gap:20px}.lc172-l{display:grid;gap:8px;font-weight:600;color:#e2e8f0}.lc172-l small{font-weight:400}.lc172-l .input{font-weight:400;width:100%}.lc172-l textarea{line-height:1.5;resize:vertical}"
      +".lc172-seg{display:flex;flex-wrap:wrap;gap:8px}.lc172-seg button{min-height:44px;padding:0 14px;border:1px solid #334155;border-radius:12px;background:#0f172a;color:#cbd5e1;font:600 15px/1 inherit;font-family:inherit;cursor:pointer}.lc172-seg button i{color:#64748b;margin-right:4px}.lc172-seg button[aria-checked=true]{border-color:#38bdf8;background:#0b2234;color:#f1f5f9}.lc172-seg button[aria-checked=true] i{color:#38bdf8}.lc172-seg button:focus-visible{outline:2px solid #38bdf8;outline-offset:2px}"
      +".lc172-who{border-left:3px solid #38bdf8;padding:4px 0 4px 14px;display:grid;gap:8px;overflow-wrap:anywhere}.lc172-who p{margin:0}.lc172-who small{color:#94a3b8;font-weight:400}.lc172-who ul{list-style:none;margin:0;padding:0;display:grid;gap:6px}.lc172-who li i{color:#38bdf8;width:20px}"
      +".lc172-ck{display:flex;gap:10px;align-items:center;min-height:44px}.lc172-ck input{width:20px;height:20px;accent-color:#38bdf8}.lc172-err{color:#fca5a5;font-weight:600;margin:0}.lc172-err:empty{display:none}.lc172-go{min-height:52px;font-size:17px}.lc172-ok{margin:0;font-size:19px;font-weight:600;color:#f1f5f9}.lc172-ok i{color:#4ade80}.lc172-done>p{margin:0}"
      +".lc172-card{border:1px solid #38bdf8;border-radius:14px;padding:16px;display:grid;gap:10px}.lc172-card p{margin:0;color:#cbd5e1}.lc172-log{list-style:none;margin:0;padding:0}.lc172-log li{display:flex;flex-wrap:wrap;gap:6px 14px;align-items:center;padding:12px 0;border-top:1px solid #334155}.lc172-log li:first-child{border-top:0}.lc172-log li>div{flex:1 1 220px;display:grid;gap:2px;overflow-wrap:anywhere}.lc172-log small{color:#94a3b8}.lc172-log em{font-style:normal;font-size:14px;color:#94a3b8}.lc172-log em.is-on{color:#86efac}.lc172-log em.is-wait{color:#fcd34d}";
    D.head.appendChild(s)}
  function mount(v){F.done=null;v.innerHTML=html();if(!owner())return;log();if(F.email&&!F.who)look()}
  function init(){try{css();if(typeof MOUNT!=="undefined")MOUNT[ROUTE]=v=>{mount(v);return()=>{SURE=0}};if(typeof DOC_TITLES!=="undefined")DOC_TITLES[ROUTE]="Give access";
      try{const lv=LC26.levels,o=lv.minLevel;lv.minLevel=r=>r===ROUTE?1:o(r)}catch(e){}
      D.addEventListener("click",onClick);D.addEventListener("input",onInput);D.addEventListener("submit",onSubmit)}catch(e){console.error("lc172",e)}}
  function afterRender(){}
  return{init:init,afterRender:afterRender,version:VERSION,open:open,_t:{text:o=>{const k=F;F=Object.assign(fresh(),o);const t=text();F=k;return t},html:html,day:day,get F(){return F}}};
})();
/*@@end lc172*/
