/*@@module lc171*/
const LC171=(()=>{
  "use strict";
  /* LC171 (build 9.128.0, asked by Kyenzo on 24 Dec 2026: "dat ze het als cadeau kunnen kopen voor een ander e-mailadres, als verrassing ... het
     abonnement begint pas als die mail actief wordt en dan gaan de meldingen naar daar"): Pro as a gift.
     - Buying it and the giver's own page: gift.html (/gift, /gift?k=<key>), without an account. Unwrapping: g.html (/g/<code>). Here is the last step:
     - #my-gift (/app.html?gift=<code>#my-gift): sign in with any address, then lc171_open makes the licence and the time starts, never earlier. It comes
       after the Pro somebody already has. Then a thank-you (LC76) and the first step.
     - Who signs in with the address the giver typed gets one note that a gift waits (lc171_waiting), also without the link.
     - #account: the gifts this member gave, each with its page. Every older "Gift a Friend" button leads to /gift.
     - The owner: hubHTML() inside the All Links & Checkout Hub (LC155): the link, a text for a DM or story, every gift and its state (lc171_admin).
     Until it is opened the messages go to the giver, after that to the receiver (public._lc171_tell). SQL: sql/20261225200000_lc171_gifts.sql. */
  const VERSION="9.128.0",W=window,D=document,ROUTE="my-gift",PROD=(typeof window!=="undefined"&&window.__lcSite||"https://lanckrietchess.com");
  const Q=(s,r)=>(r||D).querySelector(s),QA=(s,r)=>[...(r||D).querySelectorAll(s)];
  const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const ic=n=>'<i class="fa-solid fa-'+n+'" aria-hidden="true"></i>',eur=c=>"€"+(c%100?(c/100).toFixed(2):String(c/100));
  const K="lc171",st=()=>{try{return JSON.parse(localStorage.getItem(K)||"{}")||{}}catch(e){return{}}},put=o=>{const s=Object.assign(st(),o);try{localStorage.setItem(K,JSON.stringify(s))}catch(e){}return s};
  const route=()=>String(location.hash||"").replace(/^#/,"").split("?")[0].toLowerCase()||"home",say=(t,k)=>{try{toast(t,k||"good")}catch(e){}};
  const sess=()=>{try{const s=LC26.sync.session();return s&&(s.access_token||s.user)?s:null}catch(e){return null}},mail=()=>{const s=sess();return s&&s.email||""};
  const owner=()=>{try{return !!((typeof LC49!=="undefined"&&LC49.owner())||Admin.active)}catch(e){return false}},sim=()=>{try{return !!W.__lcSim||!!sessionStorage.getItem("lc150-film")}catch(e){return false}};
  const day=t=>new Date(t).toLocaleDateString("en-GB",{day:"numeric",month:"long",year:"numeric",timeZone:"Europe/Brussels"}),norm=c=>String(c||"").replace(/[^A-Za-z0-9]/g,"").toUpperCase().slice(0,12);
  async function rpc(fn,args){
    let c=null;try{c=CONFIG.features.supabase}catch(e){}if(!c||!/^https:\/\//.test(c.url||"")||!c.anonKey)return null;let t="";try{t=sess()?await LC26.sync.token():""}catch(e){}
    try{const r=await fetch(String(c.url).replace(/\/+$/,"")+"/rest/v1/rpc/"+fn,{method:"POST",credentials:"omit",headers:{"Content-Type":"application/json",apikey:c.anonKey,Authorization:"Bearer "+(t||c.anonKey)},body:JSON.stringify(args||{})});return r.ok?await r.json():null}catch(e){return null}
  }
  const what=p=>p==="year"?"year":"month",LF=g=>!!g&&g.plan==="life",name1=p=>p==="life"?"lifetime access":"1 "+what(p),dev=()=>{try{return deviceId()}catch(e){return""}};

  /* ---------- receiving ---------- */
  let G=null,DONE=null,BUSY=false,ERR="",THX="";
  const code=()=>{const s=st();return s.code&&Date.now()-(+s.at||0)<30*864e5?s.code:""};
  const signIn=()=>{try{LC155.comeBack(ROUTE)}catch(e){}put({go:Date.now()});try{LC40._t.openAuth()}catch(e){location.hash="#account"}};
  async function look(){
    const c=code();if(!c){G={ok:false,error:"none"};return}
    G=await rpc("lc171_look",{p_code:c,p_device:dev()})||{ok:false,error:"network"};
  }
  async function claim(){   /* the licence on this device, at once */
    try{const r=await LC30.authed("lc36_claim_my_licence",{p_device:deviceId()});if(r&&r.ok&&r.key&&typeof License!=="undefined")License.apply(r,r.key,"email")}catch(e){}
    try{Quota.refresh()}catch(e){}
  }
  async function start(){
    const c=code();if(!c||BUSY)return;if(!sess())return signIn();BUSY=true;ERR="";paint();
    const r=await rpc("lc171_open",{p_code:c});BUSY=false;
    if(r&&r.ok){DONE=r;G=null;put({code:"",go:0,last:c});await claim();try{W.dispatchEvent(new Event("lc171-opened"))}catch(e){}}
    else{const x=r&&r.error||"network";if(x==="sign_in"){paint();return signIn()}
      ERR={month_once:"You already had a gift month on this account. The card still works for somebody else, so give it to a friend.",opened:"This gift was started on another account already.",has_life:"You have lifetime access already. The card still works for somebody else, so give it to a friend.",gone:"This card does not work any more. Ask the person who gave it to you.",unknown:"I do not know this code. Look at the card once more.",rate_limited:"Too many tries. Wait an hour and try again."}[x]||"No connection. Your gift is safe: try again in a moment."}
    paint();
  }
  const alone=()=>{try{return matchMedia("(display-mode: standalone)").matches||navigator.standalone===true}catch(e){return false}};
  const next=p=>'<h3>Start here</h3><div class="btn-row"><a class="btn btn-primary" href="#my-month">'+ic("bullseye")+' Pick my goal for this '+E(p)+'</a><a class="btn btn-ghost" href="#system">'+ic("calendar-check")+" Make my training schedule</a>"+(alone()?"":'<button type="button" class="btn btn-ghost" data-lc107="install">'+ic("download")+" Install the app</button>")+"</div>";
  function html(){
    const who=g=>g&&g.from_name?E(g.from_name):"",wrap=h=>'<div class="lc171-page"><section class="panel pad lc171-card">'+h+"</section></div>";
    if(DONE){const p=what(DONE.plan),f=who(DONE);return wrap('<span class="lc171-ic">'+ic("gift")+"</span><h2>"+(LF(DONE)?"You have lifetime access to Pro":"Your "+p+" of Pro has started")+"</h2><p>"+(LF(DONE)?"Every course, for as long as Lanckriet Chess exists. No card, nothing renews. Do you still have a monthly plan? Stop it under <a href=\"#account\">Account</a>, or it keeps renewing.":"It runs until <b>"+E(day(DONE.until))+"</b> and stops by itself. No card, nothing renews.")+(DONE.later&&!LF(DONE)?" You already had Pro, so this "+p+" comes after the time you had.</p><p>Is your Pro a subscription? Stop it under <a href=\"#account\">Account</a>, so you do not pay while your gift runs.":"")+"</p>"
      +(DONE.can_thank&&!THX?'<form class="lc171-thx" data-lc171-thx><label class="field"><span class="field-label">Say thank you'+(f?" to "+f:"")+'</span><textarea class="input" name="t" rows="2" maxlength="600" placeholder="Thank you! See you on the board."></textarea></label><button type="submit" class="btn btn-ghost">Send it</button></form>':THX?'<p class="lc171-ok">'+ic("check")+" "+E(THX)+"</p>":"")+next(p))}
    if(!G)return wrap('<p class="muted">Looking for your gift…</p>');
    const type='<form class="lc171-code" data-lc171-code><label class="field"><span class="field-label">The code on your card</span><input class="input" name="c" maxlength="16" autocapitalize="characters" autocomplete="off" spellcheck="false" placeholder="ABCD-EFGH-JKMN"></label><button type="submit" class="btn btn-primary">Open my gift</button></form>';
    const err=ERR?'<p class="lc171-err" role="alert">'+E(ERR)+"</p>":"";
    if(G.ok&&G.state==="ready"){const p=what(G.plan),f=who(G);
      return wrap('<span class="lc171-ic">'+ic("gift")+"</span><h2>"+(f?f+" gave you":"You got")+(LF(G)?" lifetime access to Pro":" a "+p+" of Pro")+"</h2>"+(G.note?'<p class="lc171-note">'+E(G.note)+"</p>":"")
        +(sess()?"<p>It starts on the account <b>"+E(mail())+"</b>, right when you tap.</p>"+err+'<button type="button" class="btn btn-primary lc171-go" data-lc171-start'+(BUSY?" disabled":"")+">"+(BUSY?"One moment…":LF(G)?"Start now":"Start my "+p+" now")+'</button><button type="button" class="btn btn-ghost btn-sm" data-lc171-other>Use another account</button>'
          :"<p>One step left: sign in, so your gift has a home. "+(LF(G)?"It starts right after.":"Your "+p+" starts right after.")+"</p>"+err+'<button type="button" class="btn btn-primary lc171-go" data-lc171-start>'+ic("user")+" Sign in and start</button>")
        +'<p class="small muted">No card, nothing renews. Not today? The gift waits for you.</p>')}
    if(G.ok&&G.state==="mine")return wrap('<span class="lc171-ic">'+ic("gift")+"</span><h2>This gift is yours</h2><p>"+(LF(G)?"You have lifetime access to Pro.":"You have Pro until <b>"+E(day(G.until))+"</b>. It stops by itself.")+"</p>"+next());
    if(G.ok&&G.state==="opened")return wrap("<h2>This gift was opened already</h2><p>Was that you? Then sign in with the same account.</p>"+(sess()?"":'<button type="button" class="btn btn-primary" data-lc171-start>'+ic("user")+" Sign in</button>")+"<h3>Another card?</h3>"+type);
    if(G.ok&&G.state==="gone")return wrap("<h2>This card does not work any more</h2><p>Ask the person who gave it to you.</p>"+type);
    if(G.error==="network")return wrap('<h2>No connection</h2><p>Your gift is safe. Try again in a moment.</p><button type="button" class="btn btn-primary" data-lc171-again>Try again</button>');
    return wrap("<h2>Do you have a gift card?</h2>"+(G.error==="unknown"?'<p class="lc171-err" role="alert">I do not know this code. Look at the card once more.</p>':"")+type+'<p class="small muted">Want to give one? <a href="/gift">Give Pro to a friend</a></p>');
  }
  function paint(){if(route()!==ROUTE)return;const v=Q("#view");if(v)v.innerHTML=html()}
  async function mount(v){v.innerHTML=html();if(DONE)return;await look();if(sess()&&Date.now()-(+st().go||0)<18e5&&G.ok&&G.state==="ready"){put({go:0});return start()}paint()}   /* back from the sign-in that started here: no second tap */

  /* one note when a gift waits for this address (once a day at most, never over something else) */
  let HOLD=false;   /* while this runs or its note is open, the e-mail question waits (LC36, LC39 ask __lcOwnPage) */
  async function waiting(force){
    if(!sess()||sim()||owner()||code()||(!force&&Date.now()-(+st().w||0)<432e5))return;put({w:Date.now()});
    HOLD=true;let r=null;try{r=await rpc("lc171_waiting",{})}finally{HOLD=false}const c=r&&r.ok&&Array.isArray(r.codes)?r.codes[0]:"";if(!c)return;
    const show=n=>{if(Q(".sheet-wrap")||Q("#lc132-lock")||route()===ROUTE||D.hidden){if(n<80)setTimeout(()=>show(n+1),8e3);return}
      try{openSheet({title:"There is a gift for you",noFocus:true,html:'<div class="lc171-w"><span class="lc171-ic">'+ic("gift")+'</span><p>Somebody has something for you. It is still wrapped.</p><a class="btn btn-primary" href="/g/'+E(c)+'">Unwrap it</a></div>'})}catch(e){location.href="/g/"+c}};
    show(0);
  }

  /* ---------- giving ---------- */
  let MINE=null,MAT=0,MP=null;
  const state=g=>g.status==="opened"?(LF(g)?"Opened":"Opened. Runs until "+day(g.until)):g.status==="refunded"?"Money back":g.seen?"Looked at, not started yet":"Still wrapped";
  async function mine(){
    const v=Q("#view");if(route()!=="account"||!v||!sess())return;if(!MINE||Date.now()-MAT>3e5){if(!MP)MP=rpc("lc171_mine",{}).then(r=>{MAT=Date.now();MINE=r&&r.gifts||[];MP=null});await MP}
    if(route()!=="account"||Q("[data-lc171-mine]",v)||!MINE.length)return;
    const d=D.createElement("section");d.className="panel pad";d.setAttribute("data-lc171-mine","");d.style.margin="14px 0";
    d.innerHTML="<h2>"+ic("gift")+' Gifts you gave</h2><div class="lc171-list">'+MINE.map(g=>'<a href="/gift?k='+E(g.key)+'"><b>'+E(g.to_name||"Your friend")+" · "+name1(g.plan)+"</b><small>"+E(state(g))+"</small></a>").join("")+'</div><a class="btn btn-ghost btn-sm" href="/gift">Give another one</a>';
    const m=Q("[data-lc155-mcard]",v);if(m)m.after(d);else v.appendChild(d);
  }

  /* ---------- the owner ---------- */
  let A=null;
  const dmText=()=>"Still looking for a gift for a chess player? 🎁\n\nYou can give my Pro now: a month, or everything for good. You pay once and you get a card with a secret link, ready within a minute. You can send it or print it.\n\nThey unwrap it when you want, and only then it starts. Nothing renews, not for you and not for them. Not happy in the first 14 days? You get all your money back.\n\n👉 "+PROD+"/gift";
  function hubHTML(){const l=PROD+"/gift",cp=(v,t)=>'<button type="button" class="btn btn-primary btn-sm" data-lc155-copy="'+E(v)+'">'+ic("copy")+" "+t+"</button>";
    return'<div data-lc171-hub><h4>Pro as a gift</h4><div class="lc155-l"><div><b>Give Pro to somebody else</b> <em class="lc155-b is-ok">Live</em><input readonly aria-label="Gift link" value="'+l+'"></div><span class="btn-row">'+cp(l,"Copy")+'</span></div>'
    +'<details class="lc122-det"><summary class="small">'+ic("comment")+' DM or story text: Pro as a gift</summary><textarea readonly rows="10" class="lc155-dm" aria-label="Gift message">'+E(dmText())+"</textarea>"+cp(dmText(),"Copy message")+'</details><div data-lc171-admin>'+adminHTML()+"</div></div>"}
  function adminHTML(){
    if(!A)return'<button type="button" class="btn btn-ghost btn-sm" data-lc171-load>'+ic("gift")+" See the gifts</button>";if(!A.ok)return'<p class="small muted">The list did not load.</p>';
    return'<p class="small">'+(A.paid?"<b>"+A.paid+"</b> gift"+(A.paid===1?"":"s")+" paid ("+E(eur(+A.cents||0))+"), <b>"+A.opened+"</b> opened":"No gifts yet.")+(A.refunded?", "+A.refunded+" refunded":"")+"</p>"+((A.rows||[]).length?'<div class="lc171-list">'+A.rows.map(g=>"<div><b>"+E(g.from_name||g.from_email)+" → "+E(g.to_name||g.to_email||"?")+" · "+name1(g.plan)+" · "+E(eur(+g.cents))+"</b><small>"+E(state(g))+(g.opened_email?" · "+E(g.opened_email):"")+"</small></div>").join("")+"</div>":"");
  }

  /* ---------- glue ---------- */
  async function onClick(e){
    const t=e.target;if(!t||!t.closest)return;
    if(t.closest("[data-lc171-start]"))return start();
    if(t.closest("[data-lc171-again]")){G=null;const v=Q("#view");if(v)mount(v);return}
    if(t.closest("[data-lc171-other]")){try{LC26.sync.signOut()}catch(x){}G=G&&Object.assign({},G);paint();return signIn()}
    if(t.closest("[data-lc171-load]")){A=await rpc("lc171_admin",{})||{ok:false};const h=Q("[data-lc171-admin]");if(h)h.innerHTML=adminHTML()}
  }
  async function onSubmit(e){
    const f=e.target;if(!f||!f.matches)return;
    if(f.matches("[data-lc171-code]")){e.preventDefault();const c=norm(f.elements.c.value);if(c.length<12){say("The code has 12 letters and numbers.","bad");return}put({code:c,at:Date.now()});G=null;ERR="";paint();await look();return paint()}
    if(f.matches("[data-lc171-thx]")){e.preventDefault();const m=f.elements.t.value.trim();if(!m){say("Write a few words first.","bad");return}const b=Q("button",f);b.disabled=true;let n="";try{n=App.profile&&App.profile.name||""}catch(x){}
      const r=await rpc("lc76_gift_thanks",{p_key:DONE.gkey,p_body:m,p_name:n});if(r&&r.ok){THX="Sent. "+(DONE.from_name||"The person who gave it")+" can read it on the gift page.";paint()}else{b.disabled=false;say("Not sent. Try again.","bad")}}
  }
  function css(){if(Q("#lc171-css"))return;const s=D.createElement("style");s.id="lc171-css";
    s.textContent="#view:has(.lc171-page)>#lc88,#view:has(.lc171-page)>.lc88,html:has(.lc171-page) #lc129-chip{display:none!important}.lc171-page{max-width:560px;margin:0 auto}.lc171-card{display:grid;gap:14px;padding:22px 20px}.lc171-card>*{margin:0}.lc171-card h3{margin-top:6px}.lc171-ic{display:inline-grid;place-items:center;width:58px;height:58px;border-radius:18px;background:#0b2234;color:#38bdf8;font-size:26px}"
      +".lc171-note{font:italic 400 21px/1.4 Newsreader,Georgia,serif;overflow-wrap:anywhere}.lc171-go{min-height:54px;font-size:18px}.lc171-err{color:#fca5a5;font-weight:600}.lc171-ok{color:#86efac;font-weight:600}.lc171-code,.lc171-thx,.lc171-w{display:grid;gap:12px}.lc171-w{justify-items:start}.lc171-code .input{letter-spacing:.06em;text-transform:uppercase}"
      +".lc171-list{display:grid;margin:8px 0 12px}.lc171-list>*{display:grid;gap:2px;padding:12px 0;border-top:1px solid #334155;color:inherit;text-decoration:none;overflow-wrap:anywhere}.lc171-list b{color:#e2e8f0}.lc171-list a b{color:#38bdf8}.lc171-list small{color:#94a3b8}";
    D.head.appendChild(s)}
  function init(){
    try{css();
      const q=new URLSearchParams(location.search),c=norm(q.get("gift"));if(c.length===12){put({code:c,at:Date.now()});q.delete("gift");const s=q.toString();history.replaceState(history.state,"",location.pathname+(s?"?"+s:"")+(location.hash||"#"+ROUTE))}
      if(typeof MOUNT!=="undefined")MOUNT[ROUTE]=v=>{mount(v);return()=>{if(route()!==ROUTE&&!BUSY){G=null;ERR=""}}};if(typeof DOC_TITLES!=="undefined")DOC_TITLES[ROUTE]="Your gift";
      try{const lv=LC26.levels,o=lv.minLevel;lv.minLevel=r=>r===ROUTE?1:o(r)}catch(e){}
      D.addEventListener("click",onClick);D.addEventListener("submit",onSubmit);
      const op=W.__lcOwnPage;W.__lcOwnPage=()=>HOLD||!!Q(".lc171-w")||(op?op():false);
      W.addEventListener("lc39-signed-in",()=>{MINE=null;setTimeout(()=>{if(route()===ROUTE){const v=Q("#view");if(v&&!DONE)mount(v)}},1300);if(route()!==ROUTE&&!code())setTimeout(()=>waiting(true),200)});
      setTimeout(()=>waiting(false),1200);
    }catch(e){console.error("lc171",e)}
  }
  let MO=null,MT=0;   /* #account draws itself again after its own data arrives: keep the card, without a loop */
  function watch(){const v=Q("#view");if(!v||typeof MutationObserver==="undefined"||(MO&&MO.__v===v))return;if(MO)MO.disconnect();
    MO=new MutationObserver(()=>{if(MT||route()!=="account"||Q("[data-lc171-mine]",v))return;MT=setTimeout(()=>{MT=0;mine().catch(()=>{})},300)});MO.__v=v;MO.observe(v,{childList:true})}
  function afterRender(){watch();if(route()==="account")setTimeout(()=>{mine().catch(()=>{})},700)}
  return{init:init,afterRender:afterRender,version:VERSION,code:code,hubHTML:hubHTML,_t:{norm:norm,state:state,dmText:dmText,html:html,waiting:waiting,set:o=>{if("G" in o)G=o.G;if("DONE" in o)DONE=o.DONE}}};
})();
/*@@end lc171*/
