/*@@module lc140*/
/* LC140 (9.105.0): every new player starts in Kyenzo's DM (asked by Kyenzo on 13 Dec 2026; sql/20261213100000_lc140_dm_first.sql).
   The road: a link -> the app (or first the download page, by Kyenzo's setting) -> Kyenzo's DM: "So happy that you made it! To claim your
   free game review, I need your Chess.com or Lichess account" with two boxes -> the review of their last lost game (LC42, then the
   complete review card in the DM, LC135) -> install the app to unlock the other mistakes (the install step) -> "I analyse your last 100
   games, take the app tour meanwhile" (LC138 review_done, LC132 app tour) -> the personal training schedule (#my-plan: As-Is, mistakes,
   action steps) -> ONE Pro offer: Upgrade right now / Go on to the Pro Tour / Maybe I'm interested in another offer (book, trial, free).
   1. Who: a NEW person (not onboarded, no review on this device, not signed in, not the owner) who opens the app on its home screen,
      or anyone with an onboarding link (LC136). No first-run sheet, no "How did you find us?" (the link already says where they come
      from: LC94's source, LC30's local attribution is filled from it, V71's server question is held back). LC94.deepStart, LC80's
      first run and openOnboarding are wrapped; LC136 makes the DM session and the lead, LC129 shows the thread.
   2. The name is asked INSIDE the DM (dmBottom): Chess.com and Lichess, one is enough, a pasted profile link works. A failed review
      (LC42's reasons: no games, site down, engine, closed early, clean games) brings the boxes back with the reason in plain words.
   3. The install step (gate, setting 'smart' / 'hard' / 'off'): in the browser only the biggest mistake of the review is open; the
      other mistakes and the next step open when the app is installed (the native prompt, the iPhone steps, or "open in Chrome /
      Safari" inside Instagram / TikTok, which carries the DM along with ?inv=). 'smart' shows "Continue in the browser for now" where
      installing is not one tap (or after a declined prompt); 'hard' only after two tries.
   4. When the review is open and unlocked, the message about the 100 games and the app tour comes by itself (no extra button).
   5. #system is the live training schedule: As-Is, the mistakes they make most with their priority and severity, the next steps; it
      follows every game (LC119 auto-sync on, a sync when the page opens and is older than an hour). The first visit without an account
      asks ONCE (again after 3 days at most twice) to sign in with Google, with the reason: the data lives on this device.
   6. Payments: a Payment Link bought on this device follows the account that signs in on it (lc140_claim_device), once.
   7. Owner (#dm-funnel): the switches (on, entry: app / landing / split, install step) and the report per road (lc140_entry_report).
   ?lc140=0 switches it off for one tab (tests). Suites: python tests/run.py r9105, python3 tests/lc140_sql.test.py, node tests/lc140_unit.test.js. */
const LC140=(()=>{
  "use strict";
  const VERSION="9.126.0",K="lc140",KC="lc140-cfg",K136="lc136-start",K_INV="lc126-inv",K_DEEP="lc94-deep",NAME=/^[A-Za-z0-9_-]{2,30}$/;
  const D=document,W=window,Q=(s,r)=>(r||D).querySelector(s),QA=(s,r)=>Array.from((r||D).querySelectorAll(s));
  const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const ic=n=>{try{return icon(n)}catch(e){return""}};
  const say=(m,k)=>{try{toast(m,k||"")}catch(e){}};
  const ls={get:(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set:(k,v)=>{try{if(v==null)localStorage.removeItem(k);else localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
  const ss={get:k=>{try{return JSON.parse(sessionStorage.getItem(k)||"null")}catch(e){return null}},set:(k,v)=>{try{if(v==null)sessionStorage.removeItem(k);else sessionStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
  const owner=()=>{try{return !!(LC49.owner()||Admin.active)}catch(e){return false}};
  const sess=()=>{try{return LC26.sync.session()}catch(e){return null}};
  /* 9.110.0: a "member" for the DM road = signed in and not inside "Simulate first login" (a simulation keeps the guest DM, also when
     Google signs the owner in again) */
  const mem=()=>!!sess()&&!window.__lcSim;
  const route=()=>{let h="";try{h=decodeURIComponent(String(location.hash||"").replace(/^#/,"")).toLowerCase()}catch(e){h=""}return h.split(/[\/?&]/)[0]};
  const dev=()=>{try{return deviceId()}catch(e){return""}};
  const standalone=()=>{try{return matchMedia("(display-mode: standalone)").matches||navigator.standalone===true}catch(e){return false}};
  const iab=()=>{try{return W.__lcIab==="soft"||!!(W.LC87&&W.LC87.isIab&&W.LC87.isIab())}catch(e){return false}};
  const ios=()=>{try{return !!(W.LC87&&W.LC87.ios)}catch(e){return false}};
  const appName=()=>{try{return W.LC87.app||"this app"}catch(e){return"this app"}};
  function endpoint(){let u="",k="";try{const c=CONFIG.features.supabase;u=c.url;k=c.anonKey}catch(e){}return/^https:\/\//.test(u||"")&&k?{u:String(u).replace(/\/+$/,""),k:k}:null}
  async function anon(fn,args){
    const ep=endpoint();if(!ep)return null;
    try{const r=await fetch(ep.u+"/rest/v1/rpc/"+fn,{method:"POST",credentials:"omit",headers:{"Content-Type":"application/json",apikey:ep.k,Authorization:"Bearer "+ep.k},body:JSON.stringify(args||{})});return r.ok?await r.json():null}catch(e){return null}
  }
  async function rpc(fn,args){
    try{const t=await LC26.sync.token();if(!t)return{status:401,data:null};
      return await LC26.sync.http("/rest/v1/rpc/"+fn,{method:"POST",headers:{Authorization:"Bearer "+t},body:JSON.stringify(args||{})})}catch(e){return{status:0,data:null}}
  }
  const st=()=>{const s=ls.get(K,{});return s&&typeof s==="object"?s:{}};
  const put=o=>{const s=Object.assign(st(),o);ls.set(K,s);return s};
  function funnel(step){try{if(typeof LC94!=="undefined"&&LC94.step)LC94.step(step)}catch(e){}}

  /* ================= settings ================= */
  const DEF={on:true,entry:"app",gate:"smart",road:"short"};   /* road (9.129.0): short = the schedule right after the review; tour = the app tour, 10 analysed games and the install first */
  const short=()=>cfg().road!=="tour";
  function cfg(){const c=ls.get(KC,null);return Object.assign({},DEF,c&&c.v||{})}
  async function loadCfg(force){
    const c=ls.get(KC,null);if(!force&&c&&Date.now()-(+c.at||0)<6e5)return cfg();
    const r=await anon("lc140_cfg_public",{});
    if(r&&r.ok)ls.set(KC,{at:Date.now(),v:{on:r.on!==false,entry:/^(app|landing|split)$/.test(r.entry||"")?r.entry:"app",gate:/^(smart|hard|off)$/.test(r.gate||"")?r.gate:"smart",road:r.road==="tour"?"tour":"short"}});
    return cfg();
  }
  function offHere(){try{const q=new URLSearchParams(location.search);if(q.get("lc140")==="0")ss.set("lc140-off",1)}catch(e){}return !!ss.get("lc140-off")}
  const on=()=>cfg().on!==false&&!offHere();

  /* ================= pure helpers (node tests: _t) ================= */
  /* a name typed or pasted: "anna_b", "@anna_b", "chess.com/member/anna_b", "lichess.org/@/anna_b" */
  function parseName(v,site){
    v=String(v||"").trim();if(!v)return null;
    const m=v.match(/(chess\.com\/(?:member|players?)\/|lichess\.org\/@\/)([A-Za-z0-9_-]{2,30})/i);
    if(m)return{u:m[2],site:/lichess/i.test(m[1])?"lichess":"chesscom"};
    v=v.replace(/^@/,"");return NAME.test(v)?{u:v,site:site==="lichess"?"lichess":"chesscom"}:null;
  }
  /* both boxes: the account to review first (Chess.com when both are given), and the other one kept for the schedule */
  function pickClaim(ccRaw,liRaw){
    const cc=parseName(ccRaw,"chesscom"),li=parseName(liRaw,"lichess");
    const bad=(String(ccRaw||"").trim()&&!cc)||(String(liRaw||"").trim()&&!li);
    if(!cc&&!li)return{ok:false,error:bad?"bad":"empty"};
    const main=cc&&cc.site==="chesscom"?cc:li&&li.site==="lichess"?li:(cc||li);
    const out={ok:true,u:main.u,site:main.site,cc:"",li:""};
    [cc,li].forEach(x=>{if(x){if(x.site==="chesscom")out.cc=x.u;else out.li=x.u}});
    if(bad)out.warn="bad";
    return out;
  }
  /* the platform of a source for the DM session (LC136 knows instagram / messenger / tiktok) */
  function platformOf(src){
    src=String(src||"").toLowerCase();
    return/^(mc_|dm_)?(ig|insta)/.test(src)?"instagram":/^(mc_|dm_)?(tt|tk|tiktok)/.test(src)?"tiktok":/^(mc_|dm_)?(fb|facebook|messenger)/.test(src)?"messenger":"";
  }
  const slug=s=>String(s||"").toLowerCase().replace(/[^a-z0-9_-]/g,"").slice(0,24);
  const ERR={
    no_games:"I could not find a finished game for that name. Check the spelling, or give me your other account.",
    site_unreachable:"Chess.com or Lichess did not answer just now. Try again in a minute.",
    engine:"The engine could not start on this device. Reload the page and try again.",
    clean_games:"Your last games have no big mistake to show (well played). Give me your other account, or play a game and come back.",
    closed_early:"The review was closed before it was ready. Tap the button again and it starts over."};
  const errText=c=>ERR[c]||"The review did not work this time. Try again.";
  /* the install step: is it locked, and may the player skip it? */
  function gateState(o){
    o=o||{};
    if(o.off||o.gate==="off"||(+o.n||0)<2||o.installed||o.skipped)return{locked:false};
    const tries=+o.tries||0,skip=o.gate==="hard"?tries>=2:(!o.oneTap||tries>=1);
    return{locked:true,skip:skip};
  }

  /* ================= 1. who starts in the DM ================= */
  function reviewHas(){try{const s=Store.get("lc42-onb",null);return !!(s&&s.m&&Array.isArray(s.m.list)&&s.m.list.length)}catch(e){return false}}
  const flowState=()=>{const s=ls.get(K136,null);return s&&s.v===1?s:null};
  const inv=()=>{const v=ls.get(K_INV,null);return v&&v.t&&/^[A-Za-z0-9_-]{8,24}$/.test(v.t)?v:null};
  function newPerson(){
    if(!on()||owner())return false;
    try{if(typeof App==="undefined"||App.onboarded)return false}catch(e){return false}
    if(sess()||reviewHas())return false;
    const r=route();if(r&&r!=="home")return false;          /* someone who came for a page (Kids, Calm, a book page, …) gets that page */
    return true;
  }
  function attribution(src){
    try{
      if(typeof LC30==="undefined"||!LC30.attribution||(LC30.state()||{}).attr)return;
      const pl=(typeof LC94!=="undefined"&&LC94._t&&LC94._t.platformOf)?LC94._t.platformOf(src):"";
      const A=LC30.attribution;
      if(/(^|[?&])ref=/.test(location.search)||/^ref/.test(src))A.save({source:"friend"});
      else A.save({source:"social",detail:pl&&A.PLATFORMS[pl]?pl:"lanckrietchess",creator:A.DEFAULT_CREATOR});
    }catch(e){}
  }
  /* LC30's own question sheet (a signed-in newcomer who never did the first review): the source comes from the link too */
  const source=()=>{if(on())attribution((typeof LC94!=="undefined"&&LC94.src&&LC94.src())||"")};
  /* 9.126.0: the road of the first day is over (signed in, the review is there, a night later): the app opens as it does for every member */
  /* 9.144.0: also without an account. Before, somebody who said no and never signed in stayed on this road for good: no session of the day, no week, on day five the
     old start page with everything on it */
  const roadDone=()=>{const v=inv(),f=flowState();return !W.__lcSim&&reviewHas()&&Date.now()-Math.max(+(v&&(v.arrived||v.at))||0,+(f&&f.at)||0)>72e6};
  let STARTED=0;
  function startDm(){
    if(STARTED)return true;STARTED=Date.now();
    let src="";try{src=(typeof LC94!=="undefined"&&LC94.src&&LC94.src())||""}catch(e){}
    let early=false,gs=null;try{early=!!(W.LC159&&W.LC159.state&&W.LC159.state().sent)}catch(e){}      /* 9.125.0: the name was typed before the app was there */
    const made=!flowState();
    if(made){
      const o={v:1,at:Date.now(),lead:"",platform:platformOf(src),source:slug(src)||"direct",bad:"",via:"lc140"};
      const d=ss.get(K_DEEP);if(d&&NAME.test(d.u||"")){o.u=d.u;o.site=d.site==="lichess"?"lichess":"chesscom"}
      /* an invite already on this device (?inv=, a DM continued in Chrome / Safari): the DM goes on in the same thread */
      const v=inv();if(v){o.token=v.t;o.kind="resume";o.ok=true}
      ls.set(K136,o);
    }
    /* 9.131.0: a link with a name and no site (LC185: somebody gave his name in the chat, and nobody knows of which site): looked up first */
    const F0=flowState(),D0=ss.get(K_DEEP);
    if(F0&&F0.u&&D0&&D0.guess&&D0.u===F0.u){F0.wait=Date.now();ls.set(K136,F0);
      gs=whichSite(F0.u).catch(()=>"").then(w=>{const s=w==="lichess"?"lichess":"chesscom",x=ss.get(K_DEEP),k=ls.get(K136,null);
        if(x&&x.u===F0.u){x.site=s;delete x.guess;ss.set(K_DEEP,x)}if(k){if(k.u===F0.u)k.site=s;delete k.wait;ls.set(K136,k)}return s})}
    if(made&&F0&&F0.u&&!W.__lcSignIn){const pre=s=>{try{if(typeof LC50!=="undefined")LC50.pre.start(s,F0.u)}catch(e){}};if(gs)gs.then(pre);else pre(F0.site)}   /* the scan starts now, not after the DM session (with ?signin=1 this page is about to leave for Google) */
    try{App.onboarded=true;App.save()}catch(e){}
    attribution(src);
    funnel("dm_open");if(early)funnel("dm_claim");
    const go=()=>{
      let p=null;try{if(typeof LC136!=="undefined")p=LC136.run("boot")}catch(e){console.error("lc140 dm",e)}
      Promise.resolve(p).then(r=>{
        if(r||reviewHas())return;
        /* no DM session (offline, a server problem): the review still starts when the name is known, else the old first-run sheet */
        const f=flowState();
        if(f&&f.u){try{LC136._t.startReview(f)}catch(e){}return}
        setTimeout(()=>{if(inv()||reviewHas()||Q(".lc129-sheet")||Q(".sheet-wrap"))return;try{if(ORIG_FR)ORIG_FR.call(W.LC80);else if(ORIG_ONB)ORIG_ONB(true)}catch(e){}},3000);
      }).catch(()=>{});
    };
    /* 9.126.0: opened from Instagram / TikTok by the Google button (LC39 readSignin): the sign-in comes first, the review right after it */
    setTimeout(function wait(){if(W.__lcSignIn)setTimeout(wait,400);else if(gs)gs.then(go);else go()},0);
    return true;
  }
  /* 9.125.0: LC159 shows Kyenzo's welcome and the username box before the app is there; from here on it talks to this module */
  function early(){
    const E=W.LC159;if(!E||!E.on||!E.on())return;
    if(/^(box|busy)$/.test(E.state().kind)&&(!on()||owner())){E.close();return}
    const until=(ok,ms)=>new Promise(r=>{const t0=Date.now(),go=()=>{if(ok()||Date.now()-t0>ms)r();else setTimeout(go,100)};go()});
    /* 9.132.0: the question stays until it is answered, but never over another page, and not over a conversation: they wrote to Kyenzo first, or he wrote himself */
    const talking=()=>{try{return((LC129._t.th()||{}).messages||[]).some(x=>x.kind!=="import"&&(!x.owner||x.kind==="owner"))}catch(e){return false}};
    E.ready({still:()=>/^(home|dm)?$/.test(route()||"")&&(dmActive()||newPerson())&&!talking(),
      type:v=>{if(waiting())prefetch(v)},claim:async(u,site)=>{
      await until(()=>!!flowState()&&!!(Q(".lc129-sheet")||inv()),6000);
      if(!claimWith(site==="lichess"?"":u,site==="lichess"?u:"",null))E.fail("That did not work. Try it once more.")},
      demo:async rate=>{let ok=false;try{ok=await LC148.demoStart(rate)}catch(e){}if(!ok)E.fail("I could not load one of my games right now. Try it with your username.","")}});
  }
  /* the DM flow is on and the name is still missing / the review is not there yet */
  const dmActive=()=>on()&&!!flowState()&&!reviewHas()&&!owner();
  function openDm(){
    if(W.__lcHoldDm&&W.__lcHoldDm())return;   /* 9.124.1: someone on the New Year offer page stays there */
    if(on()&&mem()&&!owner()){location.hash="#coach-chat";chatBottom();return}   /* 9.108.2: signed in = the real DM, never the pop-up */
    try{
      if(typeof LC129==="undefined")return;
      if(Q(".lc129-sheet")){LC129._t.setTH(LC129._t.th());chatBottom();return}
      const v=inv();if(v&&!v.arrived){LC129._t.arrive().then(()=>{if(!Q(".lc129-sheet"))LC129.open();chatBottom()}).catch(()=>{});return}
      LC129.open();chatBottom();
    }catch(e){}
  }
  function repaintDm(){try{if(Q(".lc129-sheet"))LC129._t.setTH(LC129._t.th())}catch(e){}}
  let ORIG_FR=null,ORIG_ONB=null;
  function wrapBoot(){
    try{if(typeof LC94!=="undefined"&&!LC94.__lc140){const prev=LC94.deepStart;LC94.__lc140=1;
      LC94.deepStart=function(){if(W.LC210&&W.LC210.on())return W.LC210.boot();if(newPerson())return startDm();return prev.apply(LC94,arguments)}}}catch(e){}
    try{if(W.LC80&&!W.LC80.__lc140){const f=W.LC80.firstRun;ORIG_FR=f;W.LC80.__lc140=1;W.LC80.firstRun=function(){if(dmActive()){openDm();return true}return f.apply(this,arguments)}}}catch(e){}
    try{if(typeof W.openOnboarding==="function"&&!W.openOnboarding.__lc140){const f=W.openOnboarding;ORIG_ONB=f;const g=function(first){if(first&&dmActive()){openDm();return}return f.apply(this,arguments)};g.__lc140=1;W.openOnboarding=g}}catch(e){}
    /* V71's "How did you find Lanckriet Chess?" is not asked: the link already says it */
    try{const p=LC26.pop,h=p.hold;if(!p.__lc140){p.__lc140=1;p.hold=function(k){if(k==="attribution"&&on())return true;return h.apply(p,arguments)}}}catch(e){}
  }

  /* ================= 2. the name, inside the DM ================= */
  const TYPED={cc:"",li:""};
  /* LC136 asks for the name: here it is the DM with the two boxes */
  function dmName(){if(!on())return false;openDm();return true}
  function holdDm(){
    if(!on())return false;
    const s=flowState();if(!s)return false;
    if(reviewHas())return!!Q(".sheet-wrap");                   /* the review sheet of LC42 is still open */
    return !!(s.u||st().claim)&&!st().err;                     /* the review runs: the DM comes back when it is ready */
  }
  function claimHTML(err){
    const p=(()=>{try{return App.profile||{}}catch(e){return{}}})();
    const cc=TYPED.cc||p.chess_com_username||"",li=TYPED.li||p.lichess_username||"";
    /* 9.113.0: ONE box (it was two). The site is found by the public Chess.com and Lichess APIs; when the name is on both, they pick.
       The box keeps the name "cc"; "li" stays as a hidden field for a Lichess name that is already known. */
    return'<form class="lc140-claim" data-lc140-claim autocomplete="off">'
      +'<label><span>'+ic("chess-board")+' Your Chess.com or Lichess username</span><input name="cc" value="'+E(cc||li)+'" placeholder="Username or profile link" autocapitalize="off" autocorrect="off" spellcheck="false" maxlength="80" aria-label="Your Chess.com or Lichess username"></label>'
      +'<input type="hidden" name="li" value="'+E(cc&&li?li:"")+'">'
      +'<p class="small lc140-err" data-lc140-err role="alert">'+E(err||"")+"</p>"
      +'<div data-lc140-both></div>'
      +'<button class="btn btn-primary" type="submit">'+ic("magnifying-glass-chart")+" Claim my free game review</button>"
      +'<p class="small muted">In a few seconds you see the move that cost you your last lost game. No e-mail, no password. A profile link works too.</p>'+(typeof LC148!=="undefined"?LC148.demoLink():"")+'</form>';
  }
  function dmBottom(){
    try{
      if(!on()||owner())return"";
      const s=flowState();if(!s||reviewHas())return"";
      const x=st();
      if(x.err)return claimHTML(errText(x.err));
      const name=s.u||(x.claim&&x.claim.u);
      if(name){
        const site=(s.site||(x.claim&&x.claim.site))==="lichess"?"Lichess":"Chess.com";
        return'<div class="lc140-busy" data-lc140-busy><p>'+ic("spinner")+" <b>Reading the games of "+E(name)+" on "+site+"…</b></p>"
          +'<p class="small muted">Your last lost game opens in a moment, mistake by mistake.</p>'
          +(Q(".sheet-wrap")?"":'<button type="button" class="btn btn-ghost btn-sm" data-lc140-again>Start my review again</button>')+"</div>";
      }
      return claimHTML("");
    }catch(e){return""}
  }
  function onInput(e){const t=e.target;if(!t||!t.closest)return;
    if(t.closest("[data-lc140-claim]")&&(t.name==="cc"||t.name==="li")){TYPED[t.name]=String(t.value||"").slice(0,80);prefetch(t.value);const b=Q("[data-lc140-both]");if(b)b.innerHTML=""}
    else if(t.closest("form[data-lc129-say]")&&waiting())prefetch(t.value)}
  function claim(f){
    const cc=String(f.elements.cc.value||"").trim(),li=String(f.elements.li&&f.elements.li.value||"").trim(),er=Q("[data-lc140-err]",f);
    const p=parseName(cc,"chesscom");
    if(!p||li||/lichess\.org|chess\.com/i.test(cc))return claimWith(cc,li,er);
    const b=Q("[data-lc140-submit]",f)||Q("button[type=submit]",f);if(b)b.disabled=true;if(er)er.textContent="Looking you up…";
    whichSite(p.u).then(w=>{if(b)b.disabled=false;
      if(w==="none"){if(er)er.textContent=noName(p.u);return}
      if(w==="both"){if(er)er.textContent="";bothAsk(f,p.u);return}
      claimWith(w==="lichess"?"":p.u,w==="lichess"?p.u:"",er)});
    return true;
  }
  /* 9.113.0: the name on Chess.com, on Lichess, on both, or not found (then Chess.com, as before; LC42 says it if there are no games) */
  const SITES={};
  const noName=u=>"I can't find “"+u+"” on Chess.com or Lichess. Check the spelling, or paste the link of your profile.";
  async function whichSite(u){
    const k=String(u).toLowerCase();if(SITES[k])return SITES[k];
    const get=async url=>{try{const c=typeof AbortController!=="undefined"?new AbortController():null,t=setTimeout(()=>{try{c&&c.abort()}catch(e){}},1800);
      const r=await fetch(url,c?{signal:c.signal}:{});clearTimeout(t);return r.ok?1:r.status===404?-1:0}catch(e){return 0}};
    const [a,b]=await Promise.all([get("https://api.chess.com/pub/player/"+encodeURIComponent(k)),get("https://lichess.org/api/user/"+encodeURIComponent(u))]);
    if(a<0&&b<0)return"none";                                   /* 9.125.0: both sites say that this name does not exist: a typo, said before a review that cannot work */
    return SITES[k]=a>0&&b>0?"both":b>0?"lichess":"chesscom";
  }
  function bothAsk(host,u){
    const box=Q("[data-lc140-both]",host)||Q("[data-lc140-both]");if(!box)return;
    box.innerHTML='<div class="lc140-both"><p class="small"><b>'+E(u)+'</b> is on both sites. Which one is you?</p><div class="btn-row"><button type="button" class="btn btn-ghost btn-sm" data-lc140-site="chesscom" data-u="'+E(u)+'">'+ic("chess-board")+' Chess.com</button><button type="button" class="btn btn-ghost btn-sm" data-lc140-site="lichess" data-u="'+E(u)+'">'+ic("chess-knight")+" Lichess</button></div></div>";
    try{box.scrollIntoView({block:"nearest"})}catch(e){}
  }
  /* 9.113.0 (1.5): a name typed in the box or the chat box is looked up and its games fetched while they are still typing / reading */
  let preT=0;
  function prefetch(v){clearTimeout(preT);preT=setTimeout(async()=>{try{const p=parseName(v,"chesscom");if(!p)return;let site=p.site;
      if(!/lichess\.org|chess\.com/i.test(v)){const w=await whichSite(p.u);if(w==="both"||w==="none")return;site=w}
      /* 9.125.0: with the name known, the scan of the last lost game starts too: the first mistake is often ready at the tap */
      if(typeof LC39!=="undefined"&&LC39._t&&LC39._t.games)LC39._t.games(site,p.u,10).then(g=>{try{if(g&&g.length&&waiting()&&typeof LC50!=="undefined")LC50.pre.start(site,p.u)}catch(e){}}).catch(()=>{})}catch(e){}},900)}
  /* Stockfish (1.2 MB) is fetched the moment somebody starts to type a name, not after the tap */
  let warmed=false;
  function warm(e){const t=e.target;if(warmed||!t||!t.closest||!(t.closest("[data-lc140-claim]")||t.closest("form[data-lc129-say]")&&waiting()))return;warmed=true;try{if(typeof Engine!=="undefined"&&Engine.load)Engine.load().catch(()=>{})}catch(x){}}
  function claimWith(ccRaw,liRaw,er){
    const r=pickClaim(ccRaw,liRaw);
    if(!r.ok){if(er)er.textContent=r.error==="bad"?"That does not look like a username: letters, numbers, - and _ only.":"Type your Chess.com or your Lichess username (one is enough).";return false}
    try{const p=Object.assign({},App.profile||{});if(r.cc)p.chess_com_username=r.cc;if(r.li)p.lichess_username=r.li;App.profile=typeof sanitizeProfile==="function"?sanitizeProfile(p):p;App.onboarded=true;App.save()}catch(e){}
    try{if(typeof LC119!=="undefined"&&LC119._t&&LC119._t.put)LC119._t.put({auto:true})}catch(e){}   /* the schedule follows their games from now on */
    /* a second try after a failed review: LC42 starts over with the new name */
    if(st().err||st().claim){try{const c=LC42._t.st();if(/^(tease|first)$/.test(String(c.step||""))&&!reviewHas())LC42._t.put({step:""})}catch(e){}}
    put({claim:{u:r.u,site:r.site,cc:r.cc,li:r.li,at:Date.now()},err:""});
    TYPED.cc="";TYPED.li="";
    try{if(typeof LC136!=="undefined"){LC136._t.put({u:r.u,site:r.site});LC136._t.restart()}}catch(e){}
    funnel("dm_claim");
    try{const sh=Q(".lc129-sheet");if(sh&&!sh.classList.contains("lc129-page"))sh.remove()}catch(e){}           /* the review opens over the DM page */
    try{if(typeof LC136!=="undefined")LC136.run("named")}catch(e){}
    return true;
  }
  /* 9.112.0: live numbers of 16-17 Dec showed 11 of 12 people stop in the DM before the review: in an Instagram / TikTok browser the
     two boxes sat below the fold inside the chat's own scroll, and the only box on screen was "Write to Kyenzo…" (one person typed
     their username there, twice). While the username is missing, that always-visible chat box asks for the username ("Claim my
     review"; the site is found by the public Chess.com, then Lichess API), the tip and the content bar step aside, and the two boxes
     stay in the thread for whoever wants to give both accounts. Any other text still goes to Kyenzo. */
  function waiting(){
    try{if(!on()||owner())return false;const s=flowState();if(!s||reviewHas())return false;const x=st();return !!x.err||!(s.u||(x.claim&&x.claim.u))}catch(e){return false}
  }
  async function claimFromChat(f){
    const inp=f.elements.t,v=String(inp&&inp.value||"").trim(),p=parseName(v,"chesscom");
    const form=Q("[data-lc140-claim]"),er=form&&Q("[data-lc140-err]",form);
    if(!p){if(er)er.textContent="To start your free review, type your Chess.com or Lichess username.";return false}
    let site=p.site;if(!/lichess\.org|chess\.com/i.test(v))site=await whichSite(p.u);
    if(site==="none"){if(er){er.textContent=noName(p.u);try{er.scrollIntoView({block:"nearest"})}catch(e){}}return false}
    if(inp)inp.value="";
    if(site==="both"){bothAsk(Q("[data-lc140-claim]")||D,p.u);if(er)er.textContent="";return false}
    return claimWith(site==="lichess"?"":p.u,site==="lichess"?p.u:"",er);
  }
  /* celebrations (badges such as "Status unlocked: OG") wait while the username is missing: the DM is a page, not a sheet, so LC25's
     queue for sheets did not hold them, and on a phone they covered the welcome message in the first seconds */
  const CQ=[],calmNow=()=>{if(waiting())return true;try{return typeof LC186!=="undefined"&&LC186.quiet()}catch(e){return false}};   /* 9.132.1: nor over the short schedule and its free first part */
  function holdCelebrate(){
    try{if(typeof Celebrate==="undefined"||!Celebrate||Celebrate.__lc140)return;Celebrate.__lc140=1;
      Object.keys(Celebrate).forEach(k=>{const f=Celebrate[k];if(typeof f!=="function")return;
        Celebrate[k]=function(){if(!calmNow())return f.apply(this,arguments);const a=[].slice.call(arguments),sig=k+"|"+JSON.stringify(a);
          if(CQ.length<3&&!CQ.some(x=>x.sig===sig))CQ.push({f:f,a:a,sig:sig,self:this})}})}catch(e){}
  }
  function flushCelebrate(){if(!CQ.length||calmNow()||Q(".sheet-wrap"))return;const x=CQ.shift();try{x.f.apply(x.self,x.a)}catch(e){}}
  /* the chat box at the bottom is always on screen: while the username is missing it IS the username field */
  const WAIT_PH="Chess.com or Lichess username",WAIT_BTN="Claim";
  function waitUi(){
    try{const w=waiting();QA(".lc129-sheet").forEach(sh=>{sh.classList.toggle("lc140-wait",w);
      const f=Q("form[data-lc129-say]",sh);if(!f)return;const i=f.elements.t,b=Q("button[type=submit]",f);if(!i)return;
      if(w&&!f.__lc140w){f.__lc140w={ph:i.placeholder,al:i.getAttribute("aria-label")||"",bt:b?b.textContent:""};i.placeholder=WAIT_PH;i.setAttribute("aria-label",WAIT_PH);
        i.setAttribute("autocapitalize","off");i.setAttribute("spellcheck","false");if(b){b.textContent=WAIT_BTN;b.setAttribute("data-lc117-keep","")}}
      else if(!w&&f.__lc140w){const o=f.__lc140w;i.placeholder=o.ph;i.setAttribute("aria-label",o.al);if(b){b.textContent=o.bt;b.removeAttribute("data-lc117-keep")}f.__lc140w=null}})}catch(e){}
  }
  /* LC42's reasons for a review that did not finish: the boxes come back in the DM with the reason */
  function wrapReason(){
    try{if(typeof LC139==="undefined"||LC139.__lc140)return;const f=LC139.reason;LC139.__lc140=1;
      LC139.reason=function(kind,code){
        try{if(kind==="review"&&flowState()&&!reviewHas()&&/^(no_games|site_unreachable|engine|clean_games|closed_early)$/.test(String(code||""))){
          put({err:String(code)});try{LC136._t.put({u:""})}catch(x){}
          setTimeout(()=>{if(!Q(".sheet-wrap"))openDm();else put({reopen:1})},400)}}catch(x){}
        return f.apply(LC139,arguments)}}catch(e){}
  }

  /* ================= 3. the install step ================= */
  function installed(){
    if(standalone()||st().installedAt)return true;
    try{if(W.LC87&&W.LC87.installed&&W.LC87.installed()&&!ios())return true}catch(e){}
    return false;
  }
  function gate(n){
    try{
      if(!on()||owner()||!inv())return null;
      const c=cfg(),x=st();
      const g=gateState({gate:c.gate,n:n,installed:installed(),skipped:!!x.gateSkip,tries:x.gateTries,oneTap:!!W.__lcBip&&!iab()});
      if(!g.locked)return null;
      if(!x.gateSeen){put({gateSeen:Date.now()});funnel("gate_seen")}
      return{locked:true,html:gateHTML(n,g.skip)};
    }catch(e){return null}
  }
  function gateHTML(n,skip){
    const k=n-1,one=!!W.__lcBip&&!iab(),inA=iab(),io=ios();
    const how=inA?"Open this page in "+(io?"Safari":"Chrome")+" first and install it there: your messages come along."
      :one?"One tap, no store, no account."
      :io?"Two taps in Safari: Share, then Add to Home Screen."
      :"One step in your browser menu: Install app.";
    return'<div class="lc140-gate" data-lc140-gate><p class="lc140-gk">'+ic("lock")+" "+k+" more mistake"+(k===1?"":"s")+" and your personal training schedule</p>"
      +"<p>Install the app to unlock them. "+E(how)+" Your review stays right here.</p>"
      +'<button type="button" class="btn btn-primary" data-lc140-install>'+ic(inA?"arrow-up-right-from-square":"download")+" "+(inA?"Open in "+(io?"Safari":"Chrome"):"Install the app and unlock")+"</button>"
      +(skip?'<button type="button" class="btn btn-quiet btn-sm" data-lc140-skip>Continue in the browser for now</button>':"")+"</div>";
  }
  function resumeUrl(){
    const v=inv()||{},s=flowState()||{},x=st().claim||{},u=new URL("/app.html",location.href);
    if(v.t)u.searchParams.set("inv",v.t);
    const name=s.u||x.u;if(name&&NAME.test(name)){u.searchParams.set("u",name);u.searchParams.set("site",(s.site||x.site)==="lichess"?"lichess":"chesscom")}
    try{const src=LC94.src();if(src)u.searchParams.set("src",src)}catch(e){}
    return u.href;
  }
  function markInstalled(how){
    put({installedAt:Date.now(),how:how||""});funnel("gate_install");
    try{if(W.LC87&&W.LC87.setInstalled)W.LC87.setInstalled(true)}catch(e){}
    say(how==="told"?"Unlocked. Open Lanckriet Chess from your home screen any time.":"Installed. Open Lanckriet Chess from your home screen, or keep going right here: everything is unlocked.","good");
    if(planWanted()){setTimeout(goSchedule,500);return}
    if(Q(".lc129-sheet"))repaintDm();else setTimeout(openDm,300);
    setTimeout(afterUnlock,900);
  }
  async function install(){
    put({gateTries:(+st().gateTries||0)+1});
    if(iab()){try{W.LC87.out(resumeUrl())}catch(e){location.href=resumeUrl()}setTimeout(repaintDm,1500);return}
    const bip=W.__lcBip;
    if(bip&&typeof bip.prompt==="function"){
      W.__lcBip=null;
      try{bip.prompt();const c=await bip.userChoice;if(c&&c.outcome==="accepted"){markInstalled("prompt");return}}catch(e){}
      repaintDm();return;
    }
    steps();
  }
  function steps(){
    if(typeof openSheet!=="function"){say(ios()?"Tap Share, then Add to Home Screen.":"Open your browser menu and tap Install app.");return}
    const io=ios();
    try{const sh=Q(".lc129-sheet");if(sh&&!sh.classList.contains("lc129-page"))sh.remove()}catch(e){}            /* the steps sheet sits under a pop-up DM otherwise */
    document.querySelectorAll(".lc140-sgate").forEach(x=>{const w=x.closest(".sheet-wrap");if(w)w.remove()});   /* one step at a time: the steps replace the "download the app first" sheet */
    openSheet({title:"Install the app",cls:"lc140-sheet",noFocus:true,html:'<ol class="lc140-steps">'+(io
      ?"<li>Tap <b>Share</b> (the square with the arrow; in Safari 26 it is behind <b>⋯</b>).</li><li>Choose <b>Add to Home Screen</b>, then <b>Add</b>.</li>"
      :"<li>Open your browser menu (<b>⋮</b> at the top right, or the install icon in the address bar).</li><li>Tap <b>Install app</b> (or <b>Add to Home screen</b>).</li>")+"</ol>"
      +'<p class="small muted">'+(io?"Then open Lanckriet Chess from your Home Screen: type your name once more there and your review is waiting.":"Your review and your messages come along.")+"</p>"
      +'<div class="btn-row"><button type="button" class="btn btn-primary" data-lc140-done data-close>'+ic("check")+' I installed it</button><button type="button" class="btn btn-quiet" data-lc140-back data-close>Back to my messages</button></div>'});
  }
  function skip(){put({gateSkip:Date.now()});funnel("gate_skip");repaintDm();setTimeout(afterUnlock,300)}

  /* ================= 4. after the review: the message about the 100 games and the tour, by itself ================= */
  let SENDING=false;
  async function afterUnlock(){
    if(SENDING||!on())return;
    try{
      if(typeof LC135==="undefined"||!inv()||!LC135._t.mistakes().length||LC135._t.reviewed())return;
      if(gate(LC135._t.mistakes().length))return;
      if(!Q(".lc129-sheet")&&route()!=="coach-chat"&&!st().dmBack)return;
      SENDING=true;
      LC135._t.put({reviewed:Date.now(),t:inv().t});
      try{LC135._t.prefetch()}catch(e){}
      try{if(typeof LC138!=="undefined")await LC138.step("review_done")}catch(e){}
      repaintDm();
    }finally{SENDING=false}
  }
  /* every second while the DM flow runs: bring the DM back after the review, unlock after an install */
  function watch(){
    waitUi();flushCelebrate();
    if(!on()||owner())return;
    const s=flowState();if(!s)return;
    if(reviewHas()){
      if(!st().dmBack&&!Q(".sheet-wrap")&&!(typeof LC132!=="undefined"&&LC132.running())){put({dmBack:Date.now()});
        if(/^(|home|dm|trim|coach-chat)$/.test(route()))openDm();   /* 9.110.0: the DM is a page now: never pull someone away from the schedule or another page they opened */
        setTimeout(afterUnlock,1200)}
      else if(st().dmBack)afterUnlock();
    }else if(st().reopen&&!Q(".sheet-wrap")){put({reopen:0});openDm()}
  }

  /* ================= 5. #system: the live training schedule ================= */
  let SYS_BUSY=false;
  const SEV=["","Low","Medium","High"];
  function rankedPoints(){
    try{return(Framework.ranked()||[]).slice(0,6).map(r=>({text:r.p.text,cat:r.p.cat||"",prio:r.v,sev:+r.p.sev||1,freq:+r.p.freq||1}))}catch(e){return[]}
  }
  function schedHTML(M){
    const pts=rankedPoints(),name=(M&&M.name)||(()=>{try{return App.profile.chess_com_username||App.profile.lichess_username||""}catch(e){return""}})();
    const last=(()=>{try{return +LC119._t.st().lastSync||0}catch(e){return 0}})();
    let h='<div class="panel lc140-sch"><p class="lc140-k">'+ic("calendar-check")+" Your personal training schedule</p>"
      +"<h2>"+(M&&M.est&&+M.est.est>=2000?(name?E(name)+"’s next step":"Your next step"):name?E(name)+"’s road to 2000":"Your road to 2000")+"</h2>"
      +'<p class="small lc140-live">'+ic("rotate")+" Always up to date: this page follows every game you play. You never have to go back to the chat for it."
      +(last?" Last check of your games: "+E(new Date(last).toLocaleString("en-GB",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"}))+".":"")
      +' <button type="button" class="btn btn-quiet btn-sm" data-lc140-sync>'+ic("arrows-rotate")+" Check my new games</button></p>";
    /* 9.111.0 (LC145): no games yet = ONE clear step (the username), never an empty page; the MSPC frame on top */
    const L=typeof LC145!=="undefined"?LC145:null,T8=LC138._t;
    if(L&&!(T8.hasData&&T8.hasData(M))&&!pts.length)return'<div class="panel lc140-sch">'+L.emptyHTML({})+"</div>";
    try{if(M&&LC145.waitHTML)h+=LC145.waitHTML(M)}catch(e){}   /* 9.133.0: nobody waits for the analysis */
    if(M&&T8.mspcStrip)h+=T8.mspcStrip(M);
    h+='<h3 class="lc140-h3">1 · Where you stand</h3>'+(M?LC138._t.asisHTML(M):'<p class="muted">Review a game first: your As-Is situation shows up here.</p>');
    h+='<h3 class="lc140-h3">2 · The mistakes you make most</h3>';
    if(pts.length)h+='<ol class="lc140-pts">'+pts.map(p=>'<li><div><b>'+E(p.text)+"</b>"+(p.cat?' <span class="lc140-cat">'+E(p.cat)+"</span>":"")+(L&&pts.indexOf(p)>=3?" "+L.tagHTML({k:p.cat==="time"?"T":p.cat,rec:p.cat==="M"&&p.freq>=2}):"")+"</div>"+(L&&pts.indexOf(p)<3?L.leakHTML({k:p.cat==="time"?"T":p.cat,rec:p.cat==="M"&&p.freq>=2}):"")
        +'<div class="lc140-sc"><span title="How urgent it is to train this (1 to 100)">Priority <b>'+p.prio+'</b>/100</span><span class="is-sev'+p.sev+'" title="How much it costs you when it happens">Severity <b>'+SEV[p.sev]+"</b></span><span>How often <b>"+SEV[p.freq]+"</b></span></div></li>").join("")+"</ol>"
        +'<p class="small muted">Priority mixes how often a mistake comes back, how much it costs and how long it stays. It moves with every game you play.</p>';
    else if(M&&M.wps&&M.wps.length)h+=M.wps.slice(0,4).map((w,i)=>'<p><b>'+(i+1)+". "+E(w.letter)+"</b> · "+E(w.plain)+(w.elo?" <small>≈ "+w.elo+" Elo</small>":"")+"</p>"+(L?L.leakHTML({k:w.k,rec:w.k==="M",elo:w.elo}):"")).join("");
    else h+='<p class="muted">Your mistakes show up here after your first analysed games.</p>';
    h+='<h3 class="lc140-h3">3 · Your next steps</h3>'+(M?(M.weak?'<p class="lc140-weak">'+ic("crosshairs")+" Where you struggle most right now: <b>"+E(M.weak)+"</b>.</p>":"")+LC138._t.nextHTML(M):'<p class="muted">Your steps show up after your first review.</p>');
    if(M&&T8.proHTML)h+=T8.proHTML(M,"system");
    h+='<div class="btn-row"><a class="btn btn-ghost btn-sm" href="#my-plan">'+ic("table-columns")+" Open it as tabs · download</a></div></div>";
    return h;
  }
  /* 9.130.0: the panel stands on the page at once (with one line), so nothing jumps down when the schedule comes in */
  function schedBox(){
    const v=Q("#view");if(!v)return null;let box=Q("[data-lc140-sched]",v);if(box)return box;
    box=D.createElement("section");box.className="section";box.setAttribute("data-lc140-sched","");box.style.margin="4px 0 12px";
    const g=Q("#lc88",v);if(g&&g.parentNode===v)v.insertBefore(box,g.nextSibling);else v.insertBefore(box,v.firstChild);
    box.innerHTML='<div class="panel lc140-sch is-wait"><p class="lc140-k">'+ic("calendar-check")+' Your personal training schedule</p><p class="muted">'+ic("spinner")+" Building it from your games…</p></div>";
    return box;
  }
  async function paintSystem(){
    if(SYS_BUSY||route()!=="system")return;SYS_BUSY=true;
    try{
      const v=Q("#view");if(!v)return;
      if(inv()&&!Q("[data-lc140-back]",v)&&Date.now()-(+st().planOpen||0)<24*36e5){   /* 9.110.0: they look around first; after 15 s a bar at the bottom brings them back to the DM */
        const b=document.createElement("div");b.setAttribute("data-lc140-back","");b.className="lc140-back lc140-backfix";
        b.innerHTML='<p><b>Kyenzo sent you a message.</b> Your schedule stays here: the MSPC System page, always up to date.</p><button type="button" class="btn btn-primary" data-lc140-todm>'+ic("comment")+' Back to my messages</button>';
        b.setAttribute("data-at",String(Date.now()));v.appendChild(b)}
      const box=schedBox();if(!box)return;
      let M=null;try{if(typeof LC138!=="undefined")M=await Promise.race([LC138._t.build(),new Promise(r=>setTimeout(()=>r(null),8000))])}catch(e){M=null}
      if(route()!=="system"||!box.isConnected)return;
      box.innerHTML=schedHTML(M);
      if(!st().planSeen){put({planSeen:Date.now()});funnel("plan_seen")}
      setTimeout(googleAsk,1500);
      try{const L=+LC119._t.st().lastSync||0;if(Date.now()-L>36e5)LC119.autoSync(true)}catch(e){}
    }finally{SYS_BUSY=false}
  }
  /* the one reason to sign in: the data lives on this device */

  /* 9.107.0: one step at a time. The "Game done" card of the first review in a DM flow has ONE button:
     not signed in = save it with Google (inside Instagram / TikTok, where Google refuses, that button opens Chrome / Safari), signed in =
     open the messages. */
  function oneStep(){
    if(!on()||owner()||!ls.get(K_INV,null))return"";
    if(R186())return LC186.endHTML(!sess());   /* 9.132.0: the next step is the training schedule. Of 13 people who finished a review 2 signed in here, and nobody saw the offer behind it */
    if(!mem()&&window.__lcSim)return'<p class="small muted">Simulation: the Google step is skipped here, because Google would sign you in as the owner. Test the real sign-in in a private window with one of your test accounts.</p><div class="btn-row"><button type="button" class="btn btn-primary" data-lc140-todm>'+ic("comment")+' Go to my messages</button></div>';
    if(!sess())return'<p>The app wants to keep this review, so you always know what to improve next.</p><div class="btn-row"><button type="button" class="btn btn-primary lc39-google" data-lc39-google>'+ic("shield-halved")+' Save my review with Google</button></div>'
      +(iab()?'<p class="small muted lc140-gmail">Google does not work inside '+E(appName())+", so this opens your own browser. Your messages come along.</p>"
          +'<button type="button" class="btn btn-quiet btn-sm" data-lc140-todm>Not now, go to my messages</button>'
        :'<p class="small muted lc140-gmail">No Google? <a href="#account" data-close>Use your e-mail</a>.</p>');
    return'<div class="btn-row"><button type="button" class="btn btn-primary" data-lc140-todm>'+ic("comment")+' Go to my messages</button></div>';
  }
  function googleAsk(){
    if(!on()||route()!=="system"||owner()||S186()||Q(".sheet-wrap")||typeof openSheet!=="function")return;
    /* 9.109.0: one step at a time on #system: the install wall first (installWall), the Google ask only after it, for a guest */
    if(mem()||window.__lcSim||(!installed()&&inv()))return;
    try{if(typeof LC132!=="undefined"&&LC132.running())return}catch(e){}
    const x=st(),n=+x.gAsks||0;if(n>=3||Date.now()-(+x.gAt||0)<3*864e5)return;
    put({gAt:Date.now(),gAsks:n+1});
    openSheet({title:"Keep your progress safe",cls:"lc140-gsheet",noFocus:true,html:'<p>All your data is stored <b>on this device</b> for now: your review, your mistakes and your training schedule. That keeps it private, but a cleared browser or a new phone would lose it.</p>'
      +"<p>Sign in with Google and it stays safe, never gets lost, and your schedule is on every device you use.</p>"
      +'<div class="btn-row"><button type="button" class="btn btn-primary lc39-google" data-lc39-google>'+ic("shield-halved")+' Sign in with Google</button><button type="button" class="btn btn-quiet" data-close>Not now</button></div>'
      +'<p class="small muted lc140-gmail">No Google? <a href="#account" data-close>Use your e-mail instead</a>.</p>'});
  }

  /* ================= 6. a purchase made on this device follows the account ================= */
  async function claimPurchase(){
    if(!mem()||owner())return;
    const d=dev();if(!d)return;
    const key="lc140-pc:"+d;if(Date.now()-(+ls.get(key,0)||0)<6*36e5)return;ls.set(key,Date.now());
    let r=null;try{r=await LC30.authed("lc140_claim_device",{p_device:d})}catch(e){r=null}
    if(!r||!r.ok||!(+r.moved>0))return;
    say("Your purchase is now on this account.","good");
    try{const x=await LC30.authed("lc36_claim_my_licence",{p_device:d});if(x&&x.ok&&x.key&&typeof License!=="undefined")License.apply(x,x.key,"email")}catch(e){}
    try{if(typeof LC36!=="undefined"&&LC36.tokens&&LC36.tokens.claim)LC36.tokens.claim()}catch(e){}
  }

  /* ================= 7. owner ================= */
  let REP=null;
  function ownerHTML(){
    if(!owner())return"";
    const c=cfg(),o=(k,v,l)=>'<option value="'+v+'"'+(c[k]===v?" selected":"")+">"+E(l)+"</option>";
    const arms=REP&&REP.arms||{},stp=REP&&REP.steps||{};
    const rows=["dm_open","dm_claim","review_seen","first_review_done","gate_seen","gate_install","gate_skip","app_tour_done","plan_seen","schedule_work","schedule_paid","pro_tour_done","checkout_started"];
    const lab={review_seen:"Saw their first mistake",schedule_work:"Tapped Work on this",schedule_paid:"Tapped the paid course",dm_open:"DM opened",dm_claim:"Name given",first_review_done:"Went through the whole review",gate_seen:"Install step seen",gate_install:"Installed",gate_skip:"Went on in the browser",app_tour_done:"App tour done",plan_seen:"Schedule seen",pro_tour_done:"Pro Tour done",checkout_started:"Checkout started"};
    const pct=(a,b)=>b?Math.round(a/b*100)+"%":"–";
    const table=REP?'<table class="lc140-rep"><thead><tr><th>Step</th><th>Straight into the app ('+(+arms.app||0)+')</th><th>Download page first ('+(+arms.landing||0)+")</th></tr></thead><tbody>"
      +rows.map(k=>{const a=+((stp.app||{})[k])||0,b=+((stp.landing||{})[k])||0;return"<tr><td>"+E(lab[k])+"</td><td>"+a+" <small>"+pct(a,+arms.app||0)+"</small></td><td>"+b+" <small>"+pct(b,+arms.landing||0)+"</small></td></tr>"}).join("")+"</tbody></table>"
      :'<p class="small muted" data-lc140-rep>Loading the numbers…</p>';
    return'<section class="lc129-card lc140-own" data-lc140-own><h2>'+ic("route")+" The first road: DM first</h2>"
      +'<p class="small muted">Every new player starts in your DM: the two boxes for the Chess.com / Lichess name, the review, the training schedule, one month of Pro. No first-run questions and no "How did you find us?".</p>'
      +'<form class="lc140-cfg" data-lc140-cfg><label class="lc129-sw"><input type="checkbox" name="on"'+(c.on!==false?" checked":"")+"> DM first is on</label>"
      +'<label>A link opens <select name="entry">'+o("entry","app","straight into the app (the DM)")+o("entry","landing","the download page first")+o("entry","split","half and half (test which loses fewer people)")+"</select></label>"
      +'<label>Install step after the first mistake <select name="gate">'+o("gate","smart","smart: required where it is one tap")+o("gate","hard","strict: only after two tries")+o("gate","off","off: everything open in the browser")+"</select></label>"
      +'<label>After the review <select name="road">'+o("road","short","short: the training schedule at once, the tour is a choice")+o("road","tour","long: the app tour, 10 analysed games and the install first")+"</select></label>"
      +'<div class="btn-row"><button class="btn btn-primary btn-sm" type="submit">Save</button></div></form>'
      +"<h3>Per road, last 30 days</h3>"+table+"</section>";
  }
  async function ownerLoad(){
    if(!owner())return;
    const r=await rpc("lc140_entry_report",{p_days:30});
    REP=r&&r.data&&r.data.ok?r.data:{arms:{},steps:{}};
    const box=Q("[data-lc140-own]");if(box)box.outerHTML=ownerHTML();
  }
  async function saveCfg(f){
    const p={on:!!f.elements.on.checked,entry:f.elements.entry.value,gate:f.elements.gate.value,road:f.elements.road.value};
    const r=await rpc("lc140_cfg_save",{p:p});
    if(r&&r.data&&r.data.ok){ls.set(KC,{at:Date.now(),v:Object.assign({},DEF,r.data.cfg||p)});say("Saved. New visitors get it within the hour.","good")}
    else say("Not saved: "+((r&&r.data&&(r.data.error||r.data.message))||"no answer"),"bad");
  }

  /* ================= events ================= */
  async function onClick(e){
    const t=e.target;if(!t||!t.closest)return;
    const sb=t.closest("[data-lc140-site]");if(sb){e.preventDefault();const u=sb.getAttribute("data-u"),site=sb.getAttribute("data-lc140-site"),er=Q("[data-lc140-err]");
      const box=sb.closest("[data-lc140-both]");if(box)box.innerHTML="";claimWith(site==="lichess"?"":u,site==="lichess"?u:"",er);return}
    if(on()&&!owner()&&(inv()||sess())&&t.closest("[data-lc138-open]")){   /* the schedule card: locked while the first games are analysed; then #system opens at once */
      e.preventDefault();e.stopPropagation();
      if(planLocked()){puzzleSheet();return}
      if(needApp()){schedGate();return}   /* 9.110.0: "To easily access your training schedule, download the app first" */
      goSchedule();return;
    }
    if(t.closest("[data-lc140-keepx]")){e.preventDefault();put({keepX:Date.now()});const k=Q("[data-lc140-keep]");if(k)k.remove();return}
    if(t.closest("[data-lc140-keepgo]")){e.preventDefault();const k=Q("[data-lc140-keep]");if(k)k.remove();put({keepX:Date.now()});schedGate(true);return}
    if(t.closest("[data-lc140-puz]")){e.preventDefault();e.stopPropagation();puzzleSheet();return}
    if(t.closest("[data-lc140-todm]")){e.preventDefault();document.querySelectorAll(".sheet-wrap").forEach(x=>x.remove());put({dmBack:Date.now()});setTimeout(()=>{try{openDm()}catch(er){}},120);return}
    if(t.closest("[data-lc140-install]")){e.preventDefault();e.stopPropagation();install();return}
    if(t.closest("[data-lc140-skip]")){e.preventDefault();e.stopPropagation();skip();return}
    if(t.closest("[data-lc140-done]")){markInstalled("told");return}
    if(t.closest("[data-lc140-back]")){setTimeout(openDm,200);return}
    if(t.closest("[data-lc140-sgo]")){e.preventDefault();document.querySelectorAll(".sheet-wrap").forEach(x=>x.remove());goSchedule();return}
    if(t.closest("[data-lc140-locked]")){e.preventDefault();e.stopPropagation();const g=Q("[data-lc140-gate]");if(g){g.classList.remove("is-shake");void g.offsetWidth;g.classList.add("is-shake");try{g.scrollIntoView({block:"nearest",behavior:"smooth"})}catch(x){}}return}
    if(t.closest("[data-lc140-again]")){e.preventDefault();e.stopPropagation();put({err:""});
      try{const c=LC42._t.st();if(c.step==="tease")LC42._t.put({step:""})}catch(x){}
      try{const sh=Q(".lc129-sheet");if(sh&&!sh.classList.contains("lc129-page"))sh.remove()}catch(x){}
      try{LC136._t.restart();LC136.run("named")}catch(x){}return}
    if(t.closest("[data-lc140-sync]")){e.preventDefault();say("Checking your new games…","");try{await LC119.autoSync(true)}catch(x){}setTimeout(()=>{const b=Q("[data-lc140-sched]");if(b)b.remove();paintSystem()},2500);return}
  }
  function onSubmit(e){
    const f=e.target;if(!f||!f.matches)return;
    if(f.matches("[data-lc140-claim]")){e.preventDefault();e.stopPropagation();claim(f);return}
    /* a username in the chat box starts the review; anything else goes to Kyenzo as a normal message, with the hint */
    if(f.matches("[data-lc129-say]")&&waiting()){const v=String(f.elements.t&&f.elements.t.value||"").trim();
      if(parseName(v,"chesscom")){e.preventDefault();e.stopPropagation();claimFromChat(f);return}
      const er=Q("[data-lc140-err]");if(er)er.textContent="To start your free review, type your Chess.com or Lichess username.";return}
    if(f.matches("[data-lc140-cfg]")){e.preventDefault();if(owner())saveCfg(f)}
  }
  function css(){
    if(Q("#lc140-css"))return;const s=D.createElement("style");s.id="lc140-css";
    s.textContent=".lc140-claim{display:grid;gap:8px;margin:6px 0 4px;padding:12px;border:1px solid #38bdf8;border-radius:12px;background:#0f172a}"
      /* 9.112.0: while the username is missing the claim boxes are the only input (see waitUi) */
      +".lc140-wait form[data-lc129-say]+p.small,.lc140-wait .lc141-bar{display:none!important}.lc140-wait form[data-lc129-say]{display:flex;gap:6px;min-width:0}"
      +".lc140-wait form[data-lc129-say] input{flex:1 1 auto;min-width:0;border-color:#38bdf8}.lc140-wait form[data-lc129-say] button{flex:0 0 auto;white-space:nowrap}"
      +".lc140-claim label{display:grid;gap:4px;font-size:13px;font-weight:700;color:#cbd5e1}.lc140-claim input{background:#1e293b;color:#e2e8f0;border:1px solid #334155;border-radius:10px;padding:10px 12px;font:inherit;font-size:16px;min-height:44px}"
      +".lc140-claim input:focus{outline:2px solid #38bdf8;outline-offset:1px}.lc140-claim .btn{width:100%;min-height:46px}.lc140-err{margin:0;color:#f87171;min-height:1em}"
      +".lc140-busy{margin:6px 0;padding:10px 12px;border:1px dashed #334155;border-radius:12px;background:#0f172a}.lc140-busy p{margin:0 0 4px}"
      +".lc140-gate{margin:10px 0 0;padding:12px;border:1px solid #fbbf24;border-radius:12px;background:rgba(251,191,36,.08);display:grid;gap:8px}.lc140-gate p{margin:0;font-size:14px}.lc140-gk{font-weight:800;color:#fde68a}.lc140-gate .btn-primary{width:100%;min-height:46px}"
      +".lc140-gate.is-shake{animation:lc140sh .4s}@keyframes lc140sh{0%,100%{transform:none}25%{transform:translateX(-5px)}75%{transform:translateX(5px)}}.lc140-steps{margin:0 0 8px;padding-left:20px;display:grid;gap:6px}"
      +".panel.lc140-sch{background:none;border:0;border-radius:0;padding:0}.lc140-sch h2{margin:2px 0 4px;font-size:1.25rem}.lc140-k{margin:0;color:#38bdf8;font-weight:800;font-size:11px;letter-spacing:.06em;text-transform:uppercase}.lc140-live{color:#94a3b8;display:flex;flex-wrap:wrap;gap:6px;align-items:center}"
      +".lc140-h3{margin:16px 0 6px;font-size:1rem;color:#e2e8f0;border-top:1px solid #1e293b;padding-top:10px}.lc140-pts{margin:0;padding-left:20px;display:grid;gap:8px}.lc140-pts li{line-height:1.4}"
      +".lc140-sc{display:flex;flex-wrap:wrap;gap:6px;margin-top:3px;font-size:12px}.lc140-sc span{background:#0f172a;border:1px solid #334155;border-radius:999px;padding:2px 8px;color:#cbd5e1}.lc140-sc .is-sev3{border-color:#f87171;color:#fecaca}.lc140-sc .is-sev2{border-color:#fbbf24;color:#fde68a}"
      +".lc140-cat{font-size:11px;font-weight:800;color:#38bdf8;background:rgba(56,189,248,.12);border-radius:6px;padding:1px 6px}.lc140-weak{margin:4px 0 8px}"
      +".lc140-cfg{display:grid;gap:8px;margin:8px 0}.lc140-cfg label{display:grid;gap:4px;font-size:13px}.lc140-cfg select{background:#0f172a;color:#e2e8f0;border:1px solid #334155;border-radius:8px;padding:6px 8px;font:inherit;max-width:100%}"
      +".lc140-rep{width:100%;border-collapse:collapse;font-size:13px}.lc140-rep th,.lc140-rep td{text-align:left;padding:5px 6px;border-bottom:1px solid #1e293b}.lc140-rep small{color:#94a3b8}"
      +"#lc140-wall{position:fixed;inset:0;z-index:2147483000;background:rgba(2,6,23,.9);display:flex;align-items:center;justify-content:center;padding:16px}"
      +".lc140-wallbox{background:#1e293b;border:1px solid #38bdf8;border-radius:14px;max-width:420px;padding:20px;text-align:center}.lc140-wallbox h3{font-size:1.2rem;margin:0 0 8px}.lc140-wallbox p{margin:0 0 14px}"
      +".lc140-locked{opacity:.45;cursor:not-allowed}.lc140-waitl{margin:6px 0 0;font-size:13px;color:#cbd5e1}"
      +".lc140-puzb{background:none;border:0;padding:0;color:#38bdf8;font-weight:700;text-decoration:underline;cursor:pointer;font-size:13px}"
      +".lc140-puzsheet{display:grid;gap:8px}.lc140-pb{max-width:320px;width:100%;margin:0 auto}"
      +".lc140-back{display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between;background:#1e293b;border:1px solid #38bdf8;border-radius:12px;padding:12px 14px;margin:0 0 12px}.lc140-back p{margin:0}.lc140-backfix{position:fixed;left:10px;right:10px;bottom:14px;z-index:88;margin:0;max-width:760px;margin-inline:auto;box-shadow:0 10px 30px rgba(2,6,23,.6);transform:translateY(160%);transition:transform .35s ease}.lc140-backfix.is-on{transform:none}";
    D.head.appendChild(s);
  }
  function afterRender(){
    css();
    if(route()==="system"){if(typeof LC138!=="undefined")schedBox();setTimeout(()=>paintSystem().catch(()=>{}),400)}
    if(+st().planOpen&&!owner())claimReview();
    if(route()==="dm-funnel"&&owner()&&!REP)ownerLoad().catch(()=>{});
  }
  function arm(){
    try{
      localStorage.removeItem("lc140-bar");                     /* the app is opened: the landing page's "No pressure" bar can go */
      if(st().armSent)return;
      let a=localStorage.getItem("lc140-arm");
      if(!a&&/[?&](src|ref|utm_source|start|lead|inv|u)=/i.test(location.search))a="app";   /* a link straight to the app */
      if(a!=="app"&&a!=="landing")return;
      put({armSent:a});funnel(a==="app"?"arm_app":"arm_landing");
    }catch(e){}
  }
  /* ================= 9.109.0: the DM road, checked end to end ================= */
  /* the old two-step questionnaire (LC30's level-0 "Step 2 of 2 · Connect") never shows on the DM road: the DM asks for the account */
  const dmFirst=()=>on()&&!owner()&&(!!(W.LC210&&W.LC210.on())||!!flowState()||!!inv()||newPerson());
  /* 9.139.0: still on the road of a DM link? It ends with Pro, and otherwise on the second day after the review. Before, a phone that once opened his link stayed on it
     for good: no step to the year at the end of the month (LC155), no question of the week (LC188), no week in review (LC167), for exactly his own customers */
  const dmRoad=()=>dmFirst()&&!roadDone()&&!freeRoad()&&!(()=>{try{return LC145.paying()}catch(e){return false}})();
  /* 9.144.0: they chose to train for free (LC203 "Not right now"): from then on the app is a training app, not an offer */
  const freeRoad=()=>{try{return LC186.free()}catch(e){return false}};
  function noLevel0(){
    try{
      const L=typeof LC30!=="undefined"&&LC30.level0;if(!L||L.__lc140)return;L.__lc140=1;
      const ask=L.ask;L.ask=function(){if(dmFirst()){try{L.set({choice:"know",auto:true,dm:true})}catch(e){}return}return ask.apply(this,arguments)};
    }catch(e){}
  }
  function killConnect(){   /* a safety net: a question sheet that was already on screen goes away as soon as the DM road starts */
    if(!dmFirst())return;
    document.querySelectorAll(".lc30-ask").forEach(w=>w.remove());
    Array.from(document.body.children).forEach(w=>{if(!w.querySelector(".lc129-sheet")&&!w.matches(".lc129-sheet")&&/Hub can read your games/.test(w.textContent||""))w.remove()});
  }
  function oneDm(){   /* signed in, LC129's pop-up DM always hands over to the coach chat (the real DM) */
    if(typeof LC129==="undefined"||LC129.__lc140one)return;const o=LC129.open;LC129.__lc140one=true;
    LC129.open=function(){if(W.__lcHoldDm&&W.__lcHoldDm())return;if(on()&&mem()&&!owner()){location.hash="#coach-chat";chatBottom();return}return o.apply(this,arguments)};
  }
  /* the schedule card (#my-plan) always opens the MSPC System page; Level 2 is claimed by itself and the Pro offer is asked for */
  function planRoute(e){
    if(!on()||owner()||String(location.hash).replace(/^#/,"")!=="my-plan")return;
    /* 9.130.0: only the first time, from the DM. Whoever has his schedule open asked for this page: "Full plan" and "Open it as tabs · download" always jumped back */
    if(+st().planOpen||!(inv()||flowState())||/^(system|schedule)\b/.test(String(e&&e.oldURL||"").split("#")[1]||""))return;
    if(planLocked()){   /* still analysing: back where the card was, with the puzzles */
      history.replaceState(null,"",mem()?"#coach-chat":"#dm");try{W.dispatchEvent(new HashChangeEvent("hashchange"))}catch(e){}setTimeout(()=>{if(!Q(".lc140-puzsheet"))puzzleSheet()},700);return}
    if(needApp()){history.replaceState(null,"",mem()?"#coach-chat":"#dm");try{W.dispatchEvent(new HashChangeEvent("hashchange"))}catch(e){}setTimeout(schedGate,500);return}
    document.querySelectorAll(".lc129-sheet:not(.lc129-page)").forEach(x=>x.remove());
    put({planOpen:Date.now()});claimReview();
    history.replaceState(null,"","#system");try{W.dispatchEvent(new HashChangeEvent("hashchange"))}catch(e){}
    try{if(typeof LC138!=="undefined")LC138.step("plan_open",{weak:weakNow()})}catch(e){}
  }
  /* 9.110.0: "Continue to my training schedule" (the card after the app tour): the app is installed first, then #system opens.
     iPhone keeps the Home Screen app's storage apart, so a guest there saves the progress with Google first (one step at a time). */
  /* 9.132.0 (LC186): from the last mistake straight to the training schedule. The other games are read meanwhile, the messages of the DM follow in the thread */
  const R186=()=>{try{return typeof LC186!=="undefined"&&LC186.road()}catch(e){return false}};
  function toSchedule(){
    put({dmBack:Date.now()});let first=null;
    try{if(typeof LC135!=="undefined"&&inv()&&!LC135._t.reviewed()){LC135._t.put({reviewed:Date.now(),t:inv().t});LC135._t.prefetch();if(typeof LC138!=="undefined")first=LC138.step("review_done").catch(()=>{})}}catch(e){}
    goSchedule(first);
  }
  const planWanted=()=>Date.now()-(+st().goPlan||0)<30*60e3;
  const needApp=()=>on()&&!short()&&!owner()&&!installed()&&!!(inv()||flowState()||st().fb)&&cfg().sched_app!==false;
  function goSchedule(after){
    put({goPlan:0,dmBack:after!==undefined?Date.now():0,planOpen:Date.now(),backAt:0});claimReview();
    document.querySelectorAll(".sheet-wrap,.lc129-sheet:not(.lc129-page)").forEach(x=>x.remove());
    location.hash="#system";
    const po=()=>{try{if(typeof LC138!=="undefined")LC138.step("plan_open",{weak:weakNow()})}catch(er){}};if(after&&after.then)after.then(po);else po();
  }
  /* the review that led to this schedule is done (also for somebody whose schedule was open already before 9.130.0) */
  function claimReview(){try{const p=+st().planOpen||0;if(p&&p>=(+LC42._t.st().at||0))LC42.roadClaim()}catch(e){}}
  /* what costs them the most, in their own words, for the message that follows (from the review they just saw) */
  function weakNow(){try{const m=(LC135._t.mistakes()||[])[0],p=m&&LC145.solFor({k:m.k}).pain;return p?p.charAt(0).toLowerCase()+p.slice(1):""}catch(e){return""}}
  function schedGate(soft){
    if(typeof openSheet!=="function"){goSchedule();return}
    put({goPlan:Date.now()});if(!st().gateSeen){put({gateSeen:Date.now()});funnel("gate_seen")}
    document.querySelectorAll(".lc140-sgate").forEach(x=>{const w=x.closest(".sheet-wrap");if(w)w.remove()});
    const io=ios(),inA=iab(),sign=io&&!inA&&!mem()&&!window.__lcSim;
    const how=inA?"Open this page in "+(io?"Safari":"Chrome")+" and install it there: your messages come along."
      :sign?"On iPhone the Home Screen app keeps its own storage. Save your progress first, then add the app to your Home Screen."
      :W.__lcBip?"One tap, no store, no account. It takes a few seconds."
      :io?"Two taps in Safari: Share, then Add to Home Screen.":"One step in your browser menu: Install app.";
    openSheet({title:soft===true?"Keep it on your phone":"Download the app first",cls:"lc140-gsheet lc140-sgate",noFocus:true,html:"<p><b>"+(soft===true?"Your schedule stays one tap away, and it follows every game you play.":"To easily access your training schedule, download the app first.")+'</b></p><p class="small muted">'+E(how)+"</p>"
      +'<div class="btn-row">'+(sign?'<button type="button" class="btn btn-primary lc39-google" data-lc39-google>'+ic("shield-halved")+" Save my progress with Google</button>"
        :'<button type="button" class="btn btn-primary" data-lc140-install>'+ic(inA?"arrow-up-right-from-square":"download")+" "+(inA?"Open in "+(io?"Safari":"Chrome"):"Download the app")+"</button>")+"</div>"
      +(sign?'<p class="small muted lc140-gmail">No Google? <a href="#account" data-close>Use your e-mail</a>.</p>':"")});
  }
  function afterSign(){
    if(!on()||owner()||!inv())return;
    document.querySelectorAll(".sheet-wrap").forEach(w=>{if(w.querySelector("[data-lc39-google]"))w.remove()});
    if(W.__lcHoldDm&&W.__lcHoldDm())return;
    if(planWanted()&&!installed()){setTimeout(schedGate,400);return}
    if(reviewHas()&&typeof LC135!=="undefined"&&!LC135._t.reviewed()){put({dmBack:Date.now()});openDm();setTimeout(afterUnlock,1500)}
  }
  /* #system on the DM road: install the app to keep the schedule (no close button) */
  function backBar(){   /* one thing at a time: the bar slides up after 15 s, only while no sheet is open */
    const b=Q(".lc140-backfix");if(!b)return;
    const on2=!S186()&&Date.now()-(+b.getAttribute("data-at")||0)>(short()?45000:15000)*(+W.__lc140Speed||1)&&!Q(".sheet-wrap")&&!Q("#lc140-wall")&&!Q("[data-lc140-keep]");
    b.classList.toggle("is-on",on2);
  }
  const S186=()=>{try{return typeof LC186!=="undefined"&&LC186.on()}catch(e){return false}};   /* the short schedule is on screen: it has its own next step */
  /* 9.129.0, the short road: they look at their schedule first; then one quiet bar asks to keep it on the phone */
  let SYS_AT=0;
  function keepBar(){
    if(route()!=="system")SYS_AT=0;else if(!SYS_AT)SYS_AT=Date.now();
    const b=Q("[data-lc140-keep]");let tour=false;try{tour=typeof LC132!=="undefined"&&LC132.running()}catch(e){}
    const want=on()&&!owner()&&!S186()&&route()==="system"&&!installed()&&!!(inv()||flowState()||st().fb)&&Date.now()-(+st().keepX||0)>3*864e5&&!Q(".sheet-wrap")&&!tour&&SYS_AT&&Date.now()-SYS_AT>20000*(+W.__lc140Speed||1);
    if(!want){if(b)b.remove();return}
    if(b)return;const d=document.createElement("div");d.className="lc140-back lc140-backfix is-on";d.setAttribute("data-lc140-keep","");
    d.innerHTML='<p><b>Keep this schedule on your phone.</b> It follows every game you play.</p><div class="btn-row"><button type="button" class="btn btn-primary" data-lc140-keepgo>'+ic("download")+' Add the app</button><button type="button" class="btn btn-quiet" data-lc140-keepx>Later</button></div>';
    document.body.appendChild(d);if(!st().gateSeen){put({gateSeen:Date.now()});funnel("gate_seen")}
  }
  function installWall(){
    if(short()){const x=Q("#lc140-wall");if(x)x.remove();backBar();keepBar();return}
    backBar();const w=Q("#lc140-wall");
    let tour=false;try{tour=typeof LC132!=="undefined"&&LC132.running()}catch(e){}
    if(!on()||owner()||route()!=="system"||installed()||!(inv()||flowState()||st().fb)||Q(".sheet-wrap")||planLocked()||tour||cfg().sched_app===false){if(w)w.remove();return}   /* only on the DM road, never for an existing member */
    if(w)return;const d=document.createElement("div");d.id="lc140-wall";d.setAttribute("role","dialog");d.setAttribute("aria-modal","true");
    d.innerHTML='<div class="lc140-wallbox"><h3>Your training schedule is ready</h3><p>To easily access your training schedule, download the app first.</p><button type="button" class="btn btn-primary" data-lc140-install>'+ic("download")+' Download the app</button></div>';
    document.body.appendChild(d);
  }
  function noLock(){   /* the training schedule pages are never locked by a quest level */
    try{const lv=LC26.levels,o=lv.minLevel;if(lv&&!lv.__lc140){lv.__lc140=1;lv.minLevel=r=>(r==="system"||r==="my-plan")?1:o(r)}}catch(e){}
  }
  /* somebody who touches or scrolls the chat is reading: from then on nothing moves it under his finger */
  const reading=since=>(+W.__lcChatAt||0)>since;
  function chatBottom(){   /* the DM (coach chat or pop-up) always opens on the last message */
    const t0=Date.now(),go=()=>{if(reading(t0))return;document.querySelectorAll("[data-lc129-list],.lc72-thread,.lc72-msgs,[data-lc72-list],[data-lc72-msgs]").forEach(x=>{x.scrollTop=x.scrollHeight});
      const m=document.querySelectorAll(".lc72-msg,.lc72-m,.lc129-m");if(m.length)try{m[m.length-1].scrollIntoView({block:"end"})}catch(e){}};
    [300,900,1800,3000].forEach(t=>setTimeout(go,t));
  }

  /* ---------- the training schedule: the first 10 games first, the other 90 after ----------
     LC135 (after the review) and LC138 call framework(): the last 10 games are imported and analysed first (LC119, with
     window.__lc119Rush so the analysis does not wait for the tour or the puzzles), then the last 100 are imported and analysed one by one.
     The schedule card stays locked until those first 10 are analysed (at most 12 minutes; a player without games is never locked). */
  const FIRST=10,MAXWAIT=12*60e3;
  function framework(user,site){
    if(!user||!/^(chesscom|lichess)$/.test(site||"")||typeof LC126==="undefined"||!LC126.makeFramework)return false;
    const f0=st().fb;if(f0&&f0.user===user&&f0.at>Date.now()-6*36e5)return false;
    put({fb:{at:Date.now(),user:user,site:site,st:"import",n:0,a:0,told:0}});
    W.__lc119Rush=true;
    Promise.resolve(LC126.makeFramework(user,site,FIRST)).then(r=>{
      const n=r&&r.ok?Math.min(FIRST,+r.games||0):0,f=st().fb||{};
      put({fb:Object.assign({},f,{st:n?"analyse":"none",n:n})});
      if(!n)W.__lc119Rush=false;
      return LC126.makeFramework(user,site,100);
    }).catch(()=>{const f=st().fb||{};if(f.st==="import")put({fb:Object.assign({},f,{st:"none"})});W.__lc119Rush=false});
    return true;
  }
  let FB_A=0,FB_T=0;
  async function countFirst(){
    if(Date.now()-FB_T<1500)return FB_A;FB_T=Date.now();
    try{const g=(await LC119._t.all())||[];g.sort((a,b)=>(+b.t||0)-(+a.t||0));
      const f=st().fb||{},top=g.slice(0,Math.max(1,f.n||FIRST));FB_A=top.filter(x=>x&&x.ana&&(x.ana.v||x.ana.skip)).length}catch(e){}
    return FB_A;
  }
  function fbState(){
    const f=st().fb;if(!f)return{lock:false};
    if(f.st==="ready"||f.st==="none")return{lock:false,f:f};
    if(Date.now()-(+f.at||0)>MAXWAIT)return{lock:false,f:f,late:true};
    if(f.st==="import")return{lock:true,f:f,text:"Loading your last games…"};
    const n=Math.max(1,+f.n||FIRST),a=Math.min(n,FB_A);
    if(a>=n)return{lock:false,f:f,ready:true};
    return{lock:true,f:f,text:"Analysing your first games: "+a+" / "+n};
  }
  const planLocked=()=>on()&&!owner()&&!short()&&fbState().lock;
  function lockCard(c,txt){
    c.setAttribute("data-lc140-lock","1");c.setAttribute("aria-disabled","true");c.classList.add("lc140-locked");
    const box=c.parentNode;let n=box&&box.querySelector("[data-lc140-wait]");
    const t=ic("lock")+" "+E(txt)+' · <button type="button" class="lc140-puzb" data-lc140-puz>Make puzzles meanwhile</button>';
    if(n){if(n.innerHTML!==t)n.innerHTML=t}else{n=D.createElement("p");n.setAttribute("data-lc140-wait","");n.className="lc140-waitl";n.innerHTML=t;c.after(n)}
  }
  function freeCard(c,more){
    c.removeAttribute("data-lc140-lock");c.removeAttribute("aria-disabled");c.classList.remove("lc140-locked");
    const box=c.parentNode,n=box&&box.querySelector("[data-lc140-wait]");
    if(more){const t=ic("rotate")+(more<0?" Ready from your review. I am reading your other games now, so it gets sharper by the minute.":" Ready from your first games. The other "+more+" are still loading: your schedule updates as they come in.");
      if(n){if(n.innerHTML!==t)n.innerHTML=t}else{const d=D.createElement("p");d.setAttribute("data-lc140-wait","");d.className="lc140-waitl";d.innerHTML=t;c.after(d)}}
    else if(n)n.remove();
  }
  async function planLock(){
    if(!on()||owner())return;
    const f=st().fb;if(!f)return;
    if(f.st==="analyse")await countFirst();
    const S=fbState(),cards=document.querySelectorAll("[data-lc138-open]");
    let more=0;try{const L=LC119._t.st()||{};more=Math.max(0,(+L.total||0)-(+L.done||0))}catch(e){}
    cards.forEach(c=>{if(S.lock&&!short())lockCard(c,S.text);else freeCard(c,f.st==="none"?0:S.lock?-1:more)});
    if(S.lock&&!short()&&cards.length&&!f.card)put({fb:Object.assign({},f,{card:Date.now()})});
    if(!S.lock&&(S.ready||S.late)&&f.st==="analyse"){
      const g=Object.assign({},st().fb,{st:"ready",readyAt:Date.now()});put({fb:g});W.__lc119Rush=false;
      if(g.card&&!g.told&&typeof openSheet==="function"&&!Q(".sheet-wrap")&&!(typeof LC132!=="undefined"&&LC132.running())){
        put({fb:Object.assign({},g,{told:Date.now()})});
        document.querySelectorAll(".lc140-puzsheet").forEach(x=>{const w=x.closest(".sheet-wrap");if(w)w.remove()});
        openSheet({title:"Your training schedule is ready",cls:"lc140-gsheet",noFocus:true,html:'<p>Your personalized training schedule is ready. Do you want to open it?</p><div class="btn-row"><a class="btn btn-primary" href="#my-plan" data-close>'+ic("calendar-check")+' Open my schedule</a></div>'});
      }
    }
  }
  /* puzzles while the games are analysed: Kids-mode puzzles (mate in one, a free piece), checked with chess.js, no engine needed */
  async function puzzleSheet(){
    if(typeof openSheet!=="function"||typeof LC126==="undefined")return;
    let L=[];try{L=(await LC126._t.puzzles())||[]}catch(e){L=[]}
    if(!L.length){location.hash="#themes";return}
    let solved=0;
    const show=()=>{
      const box=Q(".lc140-puzsheet");if(!box)return;
      const p=L[Math.floor(Math.random()*Math.min(L.length,120))],me=p.fen.split(" ")[1],S=fbState();
      box.innerHTML='<p class="small" data-lc140-pst>'+E(S.lock?S.text:"Your schedule is ready.")+(solved?" · Solved: "+solved:"")+'</p><p><b>'+(p.kind==="mate"?"Find checkmate in one":"Win a piece for free")+"</b> ("+(me==="w"?"White":"Black")+' to move)</p><div class="lc140-pb" data-lc140-pb></div><p class="small" data-lc140-pfb></p><div class="btn-row"><button type="button" class="btn btn-ghost btn-sm" data-lc140-pnext>Next puzzle</button></div>';
      const fb=Q("[data-lc140-pfb]",box);
      LC126.board(Q("[data-lc140-pb]",box),p.fen,{flip:me==="b",onMove:m=>{if((p.moves||[]).some(x=>x.slice(0,4)===m.from+m.to)){solved++;fb.textContent=p.kind==="mate"?"Checkmate! That is the C of MSPC: calculate the forcing move.":"Yes, that piece was free.";setTimeout(show,1400)}else fb.textContent="Not this one. Look at every check and capture first (the P of MSPC)."}});
    };
    openSheet({title:"Puzzles while I analyse your games",cls:"lc140-gsheet",noFocus:true,html:'<div class="lc140-puzsheet"></div>'});
    show();
    const t=setInterval(()=>{const b=Q(".lc140-puzsheet");if(!b){clearInterval(t);return}const x=Q("[data-lc140-pst]",b),S=fbState();if(x&&!S.lock){x.innerHTML=ic("check")+' Your schedule is ready. <a href="#my-plan" data-close>Open it</a>'}},1500);
  }

  /* ---------- testers: Kyenzo's test accounts (and ?test=1, and "Simulate first login") never count in the data ---------- */
  async function tester(){
    try{
      if(sess()){
        const r=await rpc("lc143_tester_me",{p_aid:dev()}),d=r&&r.data;
        if(d&&d.tester){ls.set("lc94-excluded",Date.now());ls.set("lc143-tester",1);ls.set("lc143-dev",dev())}
      }
      if(ls.get("lc143-tester",0)&&ls.get("lc143-dev","")!==dev()&&dev()){
        const r=await anon("lc143_tester_device",{p_aid:dev()});if(r&&r.ok)ls.set("lc143-dev",dev());
      }
    }catch(e){}
  }
  let SYS_RF=0;
  function sysRefresh(){clearTimeout(SYS_RF);SYS_RF=setTimeout(()=>{if(route()!=="system")return;if(Q(".sheet-wrap")||(typeof LC132!=="undefined"&&LC132.running())){sysRefresh();return}
    const b=Q("[data-lc140-sched]");if(!b)return;const y=W.scrollY||0;paintSystem().then(()=>{try{W.scrollTo(0,y)}catch(e){}}).catch(()=>{})},+W.__lc138RefreshMs||4000)}
  function init(){
    ["pointerdown","wheel","touchmove"].forEach(ev=>D.addEventListener(ev,e=>{const t=e.target;if(t&&t.closest&&t.closest(".lc129-sheet,.lc135-rev,.lc72-thread,.lc72-msgs,[data-lc72-list],[data-lc72-msgs]"))W.__lcChatAt=Date.now()},{capture:true,passive:true}));
    D.addEventListener("focusin",warm,true);setTimeout(early,0);
    holdCelebrate();setTimeout(holdCelebrate,0);
    W.addEventListener("lc119-game",()=>{if(route()==="system")sysRefresh()});   /* 9.111.0: a new analysed game updates the schedule in place */
    setInterval(()=>{planLock().catch(()=>{})},1000);
    setTimeout(noLock,0);setTimeout(noLevel0,0);setTimeout(noLevel0,500);window.addEventListener("hashchange",()=>{noLock();if(String(location.hash).replace(/^#/,"")==="coach-chat")chatBottom()});
    if(String(location.hash).replace(/^#/,"")==="coach-chat")chatBottom();
    window.addEventListener("hashchange",planRoute);setTimeout(planRoute,300);setInterval(installWall,1000);
    setTimeout(oneDm,0);
    let kc=0;try{new MutationObserver(()=>{if(kc)return;kc=setTimeout(()=>{kc=0;killConnect()},150)}).observe(document.body,{childList:true,subtree:true})}catch(e){}

    try{
      css();offHere();
      loadCfg().catch(()=>{});
      wrapBoot();wrapReason();arm();
      W.__lc140Up=true;
      W.addEventListener("click",onClick,true);   /* 9.109.0: on window, so it runs before LC138's own card handler */D.addEventListener("submit",onSubmit,true);D.addEventListener("input",onInput,true);
      W.addEventListener("appinstalled",()=>{if(inv()&&st().gateSeen&&!st().installedAt)markInstalled("prompt")});
      W.addEventListener("lc132-done",e=>{const d=e&&e.detail||{};
        if(d.done&&d.kind==="app")funnel("app_tour_done");
        if(d.kind==="pro"){if(d.done)funnel("pro_tour_done");if(inv()&&(d.from==="dm"||d.from==="resume"))setTimeout(()=>{openDm();setTimeout(()=>{const o=Q(".lc129-sheet [data-lc138-offer]");if(o)try{o.scrollIntoView({block:"center"})}catch(x){}},700)},300)}});
      W.addEventListener("lc132-upgrade",()=>{try{if(typeof LC138!=="undefined"&&inv())LC138.step("pro_click").catch(()=>{})}catch(e){}
        try{LC173.open({from:"pro_tour"})}catch(e){location.hash="#new-year"}});   /* 9.129.0: always the first month */
      W.addEventListener("lc39-signed-in",()=>{setTimeout(()=>claimPurchase().catch(()=>{}),1500);setTimeout(()=>tester(),800);setTimeout(afterSign,900)});
      setTimeout(()=>tester(),2500);
      setTimeout(()=>claimPurchase().catch(()=>{}),6000);
      setInterval(watch,1000);
    }catch(e){console.error("lc140",e)}
  }
  return{init:init,afterRender:afterRender,version:VERSION,oneStep:oneStep,framework:framework,dmFirst:dmFirst,dmRoad:dmRoad,source:source,roadDone:roadDone,planLocked:planLocked,dmBottom:dmBottom,dmName:dmName,holdDm:holdDm,gate:gate,funnel:funnel,ownerHTML:ownerHTML,cfg:cfg,
    _t:{parseName:parseName,pickClaim:pickClaim,platformOf:platformOf,gateState:gateState,errText:errText,newPerson:newPerson,startDm:startDm,claim:claim,
      st:st,put:put,loadCfg:loadCfg,schedHTML:schedHTML,paintSystem:paintSystem,googleAsk:googleAsk,resumeUrl:resumeUrl,markInstalled:markInstalled,skip:skip,
      afterUnlock:afterUnlock,toSchedule:toSchedule,watch:watch,claimPurchase:claimPurchase,steps:steps,install:install,schedGate:schedGate,goSchedule:goSchedule,needApp:needApp,ownerLoad:ownerLoad,installed:installed,on:on,fbState:fbState,planLock:planLock,countFirst:countFirst,puzzleSheet:puzzleSheet,tester:tester,waiting:waiting,claimFromChat:claimFromChat,waitUi:waitUi,whichSite:whichSite,bothAsk:bothAsk,claimWith:claimWith}};
})();
/*@@end lc140*/
