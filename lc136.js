/*@@module lc136*/
/* LC136 (9.100.0): the onboarding links of the Social Media Manager's "Onboarding & DM Links" (Automations tab), opened in the app
   (sql/20261210400000_lc136_onboarding_links.sql).
     General link   /?start=dm-onboarding&source=tiktok          (TikTok and any outreach; the landing page passes it on to /app.html)
     Personal link  /?start=dm-onboarding&lead=<code>&platform=instagram|messenger[&u=<chess name>&site=chesscom|lichess]
   1. The link is read once (start, lead, platform, source leave the address bar) and kept on the device (localStorage lc136-start,
      7 days), so signing up, signing in (Google comes back to the app) or linking Chess.com / Lichess never loses it: every boot,
      sign-in and return to the tab resumes the flow where it stopped.
   2. Personal: lc136_open checks the code (unknown, expired, used on another device = the general flow below, with a line that says
      so), imports the lead's Instagram / Messenger chat into the guest DM (LC129), and LC126's invite (lc126-inv) takes over: arrival,
      Kyenzo's welcome, the review card and the Pro tour invitation (LC135), the chat into the coach chat at sign-in (lc126_invite_claim).
   3. General: lc136_session makes one DM session for the device (source TikTok, Instagram, Messenger, …) and, once a Chess.com /
      Lichess name is known, a lead in the owner workspace. No name yet: one small sheet asks it (a profile link works too); the app's
      own first-run questions are skipped (LC94.deepStart is wrapped), the review of the last lost game starts at once (LC94 / LC42).
   4. The owner's own device is never treated as a player (a line says to use a private window).
   Suite: python tests/run.py r9100, python3 tests/lc136_sql.test.py. */
const LC136=(()=>{
  "use strict";
  const VERSION="9.139.0",K="lc136-start",K_INV="lc126-inv",K_DEEP="lc94-deep",DAYS=7,NAME=/^[A-Za-z0-9_-]{2,30}$/,TOK=/^[A-Za-z0-9_-]{8,24}$/;
  const D=document,W=window,Q=(s,r)=>(r||D).querySelector(s);
  const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const ic=n=>{try{return icon(n)}catch(e){return""}};
  const say=(m,k)=>{try{toast(m,k||"")}catch(e){}};
  const ls={get:(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set:(k,v)=>{try{if(v==null)localStorage.removeItem(k);else localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
  const ss={get:k=>{try{return JSON.parse(sessionStorage.getItem(k)||"null")}catch(e){return null}},set:(k,v)=>{try{if(v==null)sessionStorage.removeItem(k);else sessionStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
  const owner=()=>{try{return !!(LC49.owner()||Admin.active)}catch(e){return false}};
  const dev=()=>{try{return deviceId()}catch(e){return""}};
  function endpoint(){let u="",k="";try{const c=CONFIG.features.supabase;u=c.url;k=c.anonKey}catch(e){}return/^https:\/\//.test(u||"")&&k?{u:String(u).replace(/\/+$/,""),k:k}:null}
  async function anon(fn,args){
    const ep=endpoint();if(!ep)return null;
    try{const r=await fetch(ep.u+"/rest/v1/rpc/"+fn,{method:"POST",credentials:"omit",headers:{"Content-Type":"application/json",apikey:ep.k,Authorization:"Bearer "+ep.k},body:JSON.stringify(args||{})});return r.ok?await r.json():null}catch(e){return null}
  }
  const PLAT={instagram:"instagram",ig:"instagram",messenger:"messenger",facebook:"messenger",fb:"messenger",tiktok:"tiktok",tt:"tiktok"};
  const FUNNEL={instagram:"dm_ig",messenger:"dm_fb",tiktok:"dm_tt"};
  const slug=s=>String(s||"").toLowerCase().replace(/[^a-z0-9_-]/g,"").slice(0,24);

  /* ---------- 1. the link, kept on the device ---------- */
  function readUrl(){
    let u;try{u=new URL(location.href)}catch(e){return null}
    const P=u.searchParams,start=String(P.get("start")||"").toLowerCase();
    if(start!=="dm-onboarding"&&start!=="dm")return null;
    const raw=String(P.get("lead")||""),lead=TOK.test(raw)?raw:"",pl=PLAT[String(P.get("platform")||"").toLowerCase()]||"";
    const src=slug(P.get("source"))||(lead?(pl==="messenger"?"messenger":"instagram"):pl||"direct");
    const o={v:1,at:Date.now(),lead:lead,platform:pl||PLAT[src]||"",source:src,bad:raw&&!lead?"bad_token":""};
    /* 9.101.0: the general link's A/B variant (?v=a|b), kept for the funnel (lc137_variant) */
    const vv=String(P.get("v")||"").toLowerCase();if(/^[ab]$/.test(vv))o.abv=vv;
    /* a chess name in the link (?u=): LC94 already took it for the review; a copy stays here for after sign-up */
    const d=ss.get(K_DEEP),pu=String(P.get("u")||"");
    if(d&&NAME.test(d.u||"")){o.u=d.u;o.site=d.site==="lichess"?"lichess":"chesscom"}
    else if(NAME.test(pu)){o.u=pu;o.site=/^li/i.test(String(P.get("site")||""))?"lichess":"chesscom"}
    const old=ls.get(K,null);
    if(old&&old.v===1&&old.lead===o.lead&&old.source===o.source&&!old.done&&Date.now()-(+old.at||0)<DAYS*864e5)ls.set(K,Object.assign(old,{at:Date.now()},o.u?{u:o.u,site:o.site}:{},o.abv&&!old.abv?{abv:o.abv}:{}));
    else ls.set(K,o);
    ["start","lead","platform","source","v"].forEach(k=>P.delete(k));
    try{history.replaceState(history.state,"",u.pathname+(P.toString()?"?"+P.toString():"")+u.hash)}catch(e){}
    /* the funnel's source (LC94) when this device has none yet */
    try{if(localStorage.getItem("lc94-src")==null)localStorage.setItem("lc94-src",JSON.stringify(FUNNEL[o.platform]||src))}catch(e){}
    return o;
  }
  const st=()=>{const s=ls.get(K,null);return s&&s.v===1&&!s.done&&Date.now()-(+s.at||0)<DAYS*864e5?s:null};
  const put=o=>{const s=Object.assign(ls.get(K,{})||{},o);ls.set(K,s);return s};
  function setInv(tok,extra){
    const cur=ls.get(K_INV,null);
    if(cur&&cur.t===tok){ls.set(K_INV,Object.assign(cur,extra||{}));return false}
    ls.set(K_INV,Object.assign({t:tok,at:Date.now()},extra||{}));return true;
  }
  function profileName(){
    try{const p=(typeof App!=="undefined"&&App.profile)||{};
      if(NAME.test(p.chess_com_username||""))return{u:p.chess_com_username,site:"chesscom"};
      if(NAME.test(p.lichess_username||""))return{u:p.lichess_username,site:"lichess"}}catch(e){}
    return null;
  }
  function reviewHas(){try{const s=Store.get("lc42-onb",null);return !!(s&&s.m&&Array.isArray(s.m.list)&&s.m.list.length)}catch(e){return false}}
  function reviewBusy(){try{return typeof LC42!=="undefined"&&LC42.owns()}catch(e){return false}}
  /* a name typed or pasted: "anna_b", "chess.com/member/anna_b", "lichess.org/@/anna_b" */
  function parseName(v,site){
    v=String(v||"").trim();
    const m=v.match(/(chess\.com\/member\/|lichess\.org\/@\/)([A-Za-z0-9_-]{2,30})/i);
    if(m)return{u:m[2],site:/lichess/i.test(m[1])?"lichess":"chesscom"};
    v=v.replace(/^@/,"");return NAME.test(v)?{u:v,site:site==="lichess"?"lichess":"chesscom"}:null;
  }

  /* ---------- 2 + 3. the flow, resumable ---------- */
  let running=false,asked=false,started=0,ORIG=null;
  async function run(why){
    const s0=st();if(!s0||running)return null;
    if(s0.wait&&Date.now()-s0.wait<4000)return null;         /* 9.131.0: LC140 is finding out on which site this name is */
    if(owner()){if(!ss.get("lc136-own")){ss.set("lc136-own",1);say("You are signed in as the owner: open the onboarding link in a private window to see what a player sees.","")}return null}
    running=true;
    try{
      /* personal link: the code is checked once per device */
      if(s0.lead&&!s0.ok){
        const r=await anon("lc136_open",{p_token:s0.lead,p_device:dev()});
        if(!r)return null;                                      /* offline: next boot / tab return tries again */
        if(r.ok){put({ok:true,token:s0.lead,kind:r.kind||"personal",name:r.name||"",u:s0.u||r.username||"",site:s0.site||r.site||"",history:+r.history||0,claimed:!!r.claimed});
          setInv(s0.lead,{name:r.name||"",user:r.username||"",site:r.site||"",msgs:+r.history||0,via:"lead"})}
        else{
          const cur=ls.get(K_INV,null);if(cur&&cur.t===s0.lead)ls.set(K_INV,null);
          put({lead:"",fallback:r.error||"unknown",ok:false});
          say(r.error==="expired"?"This personal link has expired. No problem: your free review and the Pro tour start here.":"This link does not work any more. No problem: your free review and the Pro tour start here.","");
        }
      }else if(s0.bad&&!s0.fallback){put({fallback:s0.bad})}
      let s=st();if(!s)return null;
      /* general link (and the fallback): one DM session for this device */
      if(!s.token){
        const pn=s.u?{u:s.u,site:s.site}:profileName();
        const r=await anon("lc136_session",{p_device:dev(),p_source:s.source||"direct",p_platform:s.platform||"",p_username:pn?pn.u:"",p_site:pn?pn.site:"",p_token:null});
        if(!r)return null;
        if(!r.ok){if(r.error==="slow_down")put({token:"",limited:Date.now()});return null}
        s=put({token:r.token,kind:"general",named:pn?pn.u:"",u:s.u||(pn?pn.u:""),site:s.site||(pn?pn.site:"")});
        setInv(r.token,{via:"general",source:s.source});
      }
      if(s.abv&&s.token&&!s.abSent){const r=await anon("lc137_variant",{p_token:s.token,p_device:dev(),p_variant:s.abv});if(r&&r.ok!==undefined)s=put({abSent:1})}
      /* the name: from the link, the sheet, or a linked account */
      if(!s.u){const pn=profileName();if(pn)s=put({u:pn.u,site:pn.site})}
      if(s.kind==="general"&&s.u&&s.named!==s.u){
        const r=await anon("lc136_session",{p_device:dev(),p_source:s.source||"direct",p_platform:s.platform||"",p_username:s.u,p_site:s.site||"chesscom",p_token:s.token});
        if(r&&r.ok)s=put({named:s.u,leadMade:!!r.lead});
      }
      /* into the DM (LC129): arrival, the welcome, the imported chat */
      try{const v=ls.get(K_INV,null);if(v&&v.t===s.token&&typeof LC129!=="undefined"){if(!v.arrived)await LC129._t.arrive();else await LC129._t.refresh()}}catch(e){}
      /* the review of the last lost game; the Pro tour waits on its card in the DM (LC135) */
      if(!reviewHas()&&!reviewBusy()){if(s.u)startReview(s);else if(why!=="silent")askName()}
      if(reviewHas()&&!s.noted){s=put({noted:Date.now()});try{if(!(typeof LC186!=="undefined"&&LC186.road()&&LC186.reviewed())&&typeof LC135!=="undefined"&&!Q(".lc129-sheet")&&!ls.get("lc129-revon",0))LC135._t.note("kyenzo","Your review is ready in Kyenzo's DM: tap Open")}catch(e){}}
      try{if(typeof LC135!=="undefined"&&LC135.unlocked())put({done:Date.now()})}catch(e){}
      return st();
    }finally{running=false}
  }
  function startReview(s){
    if(Date.now()-started<120000)return false;started=Date.now();
    ss.set(K_DEEP,{u:s.u,site:s.site==="lichess"?"lichess":"chesscom"});
    let ok=false;
    try{ok=!!(ORIG&&typeof LC94!=="undefined"&&ORIG.call(LC94))}catch(e){}
    if(!ok)try{ss.set(K_DEEP,null);if(typeof LC42!=="undefined"&&!LC42.owns())ok=!!LC42.begin(s.site==="lichess"?{li:s.u}:{cc:s.u})}catch(e){}
    put({reviewAt:Date.now()});return ok;
  }
  function askName(){
    /* 9.105.0: with LC140 the name is asked inside Kyenzo's DM (two boxes under his welcome), not in a sheet */
    /* 9.139.0: only where the DM road stands. Seen live on 30 Dec 2026: who had opened a DM link before, got this sheet over the page with the price */
    if(!/^#?(home|dm|)$/.test(String(location.hash||"").split(/[?&\/]/)[0]))return;
    try{if(typeof LC140!=="undefined"&&LC140.dmName&&LC140.dmName())return}catch(e){}
    if(asked||Q("[data-lc136-name]")||typeof openSheet!=="function")return;asked=true;
    try{D.querySelectorAll(".sheet-wrap [data-close]").forEach(b=>b.click())}catch(e){}
    const s=st()||{};
    openSheet({title:"Your free game review",html:'<form class="stack" data-lc136-name autocomplete="off"><p>Type your <b>Chess.com</b> or <b>Lichess</b> username. I find your last lost game and show you the moment it went wrong, then my Pro tour.</p>'
      +'<div class="seg" role="radiogroup" aria-label="Site"><label><input type="radio" name="site" value="chesscom"'+(s.site!=="lichess"?" checked":"")+'> Chess.com</label><label><input type="radio" name="site" value="lichess"'+(s.site==="lichess"?" checked":"")+"> Lichess</label></div>"
      +'<input class="input" name="u" placeholder="Your username or profile link" autocapitalize="off" spellcheck="false" required aria-label="Your username">'
      +'<p class="small lc136-err" data-lc136-err role="alert"></p><button class="btn btn-primary" type="submit">'+ic("magnifying-glass-chart")+" Review my last game</button>"
      +'<p class="small muted">No account and no e-mail needed for the review.</p></form>'});
  }
  function onSubmit(e){
    const f=e.target;if(!f||!f.matches||!f.matches("[data-lc136-name]"))return;
    e.preventDefault();e.stopPropagation();
    const site=(f.querySelector("input[name=site]:checked")||{}).value||"chesscom",p=parseName(f.elements.u.value,site),er=Q("[data-lc136-err]",f);
    if(!p){if(er)er.textContent="That does not look like a username: letters, numbers, - and _ only.";return}
    put({u:p.u,site:p.site});started=0;
    try{f.closest(".sheet-wrap").querySelector("[data-close]").click()}catch(x){}
    run("named");
  }

  /* ---------- wiring ---------- */
  function wrapDeep(){
    if(typeof LC94==="undefined"||LC94.__lc136)return;
    ORIG=LC94.deepStart;LC94.__lc136=1;
    /* boot asks this right before the first-run questions: an onboarding link without a chess name takes over (its own one question) */
    LC94.deepStart=function(){
      const s=st();
      if(s&&!owner()&&!ss.get(K_DEEP)&&!s.u&&!profileName()&&!reviewHas()){setTimeout(()=>run("boot"),0);return true}
      return ORIG.apply(LC94,arguments);
    };
  }
  let last=0;
  function afterRender(){if(st()&&Date.now()-last>15000){last=Date.now();setTimeout(()=>run("silent"),800)}}
  function css(){
    if(Q("#lc136-css"))return;const s=D.createElement("style");s.id="lc136-css";
    s.textContent="[data-lc136-name] .seg{display:flex;gap:10px}[data-lc136-name] .seg label{display:flex;gap:6px;align-items:center;font-weight:700}.lc136-err{color:#f87171;min-height:1em;margin:0}";
    D.head.appendChild(s);
  }
  function init(){
    try{
      css();readUrl();wrapDeep();
      D.addEventListener("submit",onSubmit,true);
      W.addEventListener("lc39-signed-in",()=>setTimeout(()=>run("signin"),600));
      D.addEventListener("visibilitychange",()=>{if(!D.hidden&&st())run("silent")});
      setTimeout(()=>{if(st())run("boot")},1500);
    }catch(e){console.error("lc136",e)}
  }
  return{init:init,afterRender:afterRender,version:VERSION,run:run,state:st,
    _t:{readUrl:readUrl,parseName:parseName,put:put,askName:askName,startReview:startReview,reset:()=>{ls.set(K,null);asked=false;started=0},restart:()=>{started=0;asked=false},ORIG:()=>ORIG}};
})();
/*@@end lc136*/
