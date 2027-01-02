/*@@module lc209*/
/* LC209 (build 9.143.0, asked by Kyenzo on 1 Jan 2027): a lighter app for players. The tools of Kyenzo and his business partners (the Creator Studio, the
   Social Media Manager, the Content Studio: a sixth of the app) live in owner.js, and only the people who use them download it.
   1. Who: the owner's account, a business account or partner, somebody he gave the Social Media Manager to (lc122-tool). start(go) runs at the end of app.html:
      on such a device the file is there before the app starts, so nothing changes for them (localStorage "lc-own" keeps that for 30 days after the last visit);
      everybody else starts at once. Signs one of them in on a new device, or does somebody open #studio, #smm or #content-studio: need() loads it then.
      The service worker always asks for the newest one first (sw.js), and the file says its own version (window.__lcOwnerV).
      It is no lock: the code of this app is public, every server call checks the account itself.
   2. What LC150 did for PLAYERS stays here: ONE short feedback question at the right moment (a clean game, a new rating record, 10+ days on the schedule),
      "your problem or favourite feature" and "the result you notice", with an UNTICKED box "Kyenzo may read this out in a video (without my name)"
      (lc150_feedback_add), once per moment and at most once a week; and a signed-in member's schedule as history (lc150_plan_put).
   Pure parts for the tests: askDue, fresh. Suites: node tests/lc209_unit.test.js, python tests/run.py r9150. */
const LC209=(()=>{
  "use strict";
  const VERSION="9.143.0",D=typeof document!=="undefined"?document:null,W=typeof window!=="undefined"?window:{},K="lc150",OWN="lc-own",KEEP=30*864e5,WAIT=8000;
  const Q=(s,r)=>(r||D).querySelector(s);
  const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const ls={get(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
  const route=()=>String(location.hash||"").replace(/^#/,"").split("?")[0].toLowerCase()||"home";
  const toast2=(t,k)=>{try{toast(t,k||"good")}catch(e){}};
  const owner=()=>{try{return !!((typeof LC49!=="undefined"&&LC49.owner())||Admin.active)}catch(e){return false}};
  const sess=()=>{try{return LC26.sync.session()}catch(e){return null}};
  const signed=()=>{const s=sess();return !!(s&&(s.access_token||s.user))};
  const device=()=>{try{return deviceId()}catch(e){return ls.get("lc-hub-device","")||""}};
  const inv=()=>{const v=ls.get("lc126-inv",null);return v&&v.t&&/^[A-Za-z0-9_-]{8,24}$/.test(v.t)?v:null};
  function endpoint(){let u="",k="";try{const c=CONFIG.features.supabase;u=c.url;k=c.anonKey}catch(e){}return/^https:\/\//.test(u||"")&&k?{u:String(u).replace(/\/+$/,""),k:k}:null}
  async function anon(fn,args){const ep=endpoint();if(!ep)return null;
    try{const r=await fetch(ep.u+"/rest/v1/rpc/"+fn,{method:"POST",credentials:"omit",headers:{"Content-Type":"application/json",apikey:ep.k,Authorization:"Bearer "+ep.k},body:JSON.stringify(args||{})});return r.ok?await r.json():null}catch(e){return null}}
  async function rpc(fn,args){try{const t=await LC26.sync.token();if(!t)return null;const r=await LC26.sync.http("/rest/v1/rpc/"+fn,{method:"POST",headers:{Authorization:"Bearer "+t},body:JSON.stringify(args||{})});return r&&r.data}catch(e){return null}}

  /* ================= 1. the tools of Kyenzo and his partners ================= */
  /* in the order in which app.html starts them */
  const mods=()=>[typeof LC79!=="undefined"?LC79:0,typeof LC122!=="undefined"?LC122:0,typeof LC150!=="undefined"?LC150:0,typeof LC202!=="undefined"?LC202:0,typeof LC206!=="undefined"?LC206:0].filter(Boolean);
  const ROUTES={studio:1,smm:1,"content-studio":1};
  const fresh=(at,now)=>{at=+at||0;now=now||Date.now();return at>0&&at<=now+6e4&&now-at<KEEP};
  const mail=()=>{const s=sess();return String(s&&s.email||"").toLowerCase()};
  /* does somebody who works with these tools sit here? (also while the owner looks through a player's eyes) */
  function may(){
    try{if(typeof LC49!=="undefined"&&(LC49.owner()||LC49.ownerAccount()||LC49.hard()))return true}catch(e){}
    try{if(Admin.active)return true}catch(e){}
    try{if(V71.studio().business)return true}catch(e){}
    try{const m=mail();if(m&&ls.get("lc122-tool","")===m)return true}catch(e){}
    try{if(sessionStorage.getItem("lc150-film"))return true}catch(e){}
    return false;
  }
  const flag=()=>{try{return fresh(localStorage.getItem(OWN))}catch(e){return false}};
  const stamp=()=>{try{if(Date.now()-(+localStorage.getItem(OWN)||0)>36e5)localStorage.setItem(OWN,String(Date.now()))}catch(e){}};
  const ready=()=>!!(W.LanckrietStudio&&W.__lcOwnerV);
  const build=()=>{try{return String(CONFIG.version)}catch(e){return VERSION}};
  let P=null,started=false,inited=false,why="";
  function file(again){
    return new Promise(ok=>{const s=D.createElement("script");s.src="owner.js?v="+build()+(again?"&r="+Date.now():"");
      s.onload=()=>ok(true);s.onerror=()=>{s.remove();ok(false)};(D.head||D.documentElement).appendChild(s)});
  }
  /* the file, once (two copies cannot run in one page), with one more try when it does not come through */
  function load(){
    if(ready())return Promise.resolve(true);if(P)return P;
    P=(async()=>{
      for(let i=0;i<2;i++){const ok=await file(i>0);if(ok&&ready()){if(W.__lcOwnerV!==build())console.warn("owner.js is "+W.__lcOwnerV+", the app is "+build());return true}}
      why=navigator.onLine===false?"You are offline.":"The file did not come through.";P=null;return false})();
    return P;
  }
  function initAll(){if(inited)return;inited=true;mods().forEach(m=>{try{if(m.init)m.init()}catch(e){console.error(e)}})}
  const after=r=>mods().forEach(m=>{try{if(m.afterRender)m.afterRender(r)}catch(e){console.error(e)}});
  /* after the app has started: fetch it, start its modules, and draw what now exists */
  async function need(){
    const ok=await load();if(!ok)return false;if(started&&!inited){initAll();if(ROUTES[route()]&&!Q(".sheet-wrap"))try{render()}catch(e){console.error(e)}else after(route())}return true;
  }
  /* the end of app.html: go() starts every module and draws the first page */
  function start(go){
    let ran=false;const run=()=>{if(ran)return;ran=true;inited=ready();go();started=true;if(!inited&&ready())need()};
    if(!may()&&!flag())return W.LC210?W.LC210.hold(run):run();   /* 9.144.0: the first question of the conversation first */
    if(may())stamp();
    const t=setTimeout(run,WAIT);load().then(()=>{clearTimeout(t);if(ran)need();else run()});
  }
  /* #studio, #smm, #content-studio before the file is there */
  function wait(host){
    if(!host)return null;const draw=bad=>{host.innerHTML='<div class="card" data-lc209-wait style="max-width:30rem;margin:3rem auto;text-align:center"><p>'+(bad?E(why)+" Your work is safe.":"Opening your tools…")+"</p>"+(bad?'<button type="button" class="btn btn-primary" data-lc209-again>Try again</button>':"")+"</div>"};
    const go=()=>{draw(false);need().then(ok=>{if(!ok&&D.body.contains(host))draw(true);else if(ok&&Q("[data-lc209-wait]",host))try{render()}catch(e){console.error(e)}})};
    host.onclick=e=>{if(e.target&&e.target.closest&&e.target.closest("[data-lc209-again]"))go()};go();
    return()=>{host.onclick=null};
  }

  /* ================= 2. the feedback question in the app (was part of LC150) ================= */
  const TRIG={good_game:"After a clean game",record:"After a new rating record",schedule:"After 10+ days on the schedule"};
  /* pure: may this trigger ask now? s = lc150 state on the device */
  function askDue(s,trig,now){
    s=s||{};now=now||Date.now();
    if(!TRIG[trig])return false;if((s.asked||{})[trig])return false;
    if(s.first&&now-s.first<86400000)return false;                       /* never on the first day */
    if(s.last&&now-s.last<7*86400000)return false;                      /* at most once a week */
    if(s.sent&&now-s.sent<30*86400000)return false;                     /* they answered in the last 30 days */
    return true;
  }
  const st=()=>ls.get(K,{})||{},put=o=>{const s=Object.assign(st(),o);ls.set(K,s);return s};
  function busyNow(){try{if(Q(".sheet-wrap")||Q("#lc132-lock")||Q("#lc150-ask")||W.__lc42Busy||W.__lcSim)return true;if(typeof LC132!=="undefined"&&LC132.running&&LC132.running())return true}catch(e){}return/^(studio|content-studio|dm|coach-chat)$/.test(route())}
  let PEND=null;
  function ask(trig,o){
    o=o||{};if(owner()||W.__lcSim)return false;const s=st();if(!askDue(s,trig))return false;
    if(busyNow()){PEND={trig:trig,o:o};return false}
    put({last:Date.now(),asked:Object.assign({},s.asked||{},{[trig]:Date.now()})});
    const el=D.createElement("div");el.id="lc150-ask";el.setAttribute("role","dialog");el.setAttribute("aria-label","A quick question from Kyenzo");
    el.innerHTML='<style>#lc150-ask{position:fixed;left:50%;bottom:max(14px,env(safe-area-inset-bottom));transform:translateX(-50%);width:min(440px,calc(100vw - 20px));z-index:9000;background:#0f172a;border:1px solid #38bdf8;border-radius:16px;padding:14px;box-shadow:0 20px 50px rgba(0,0,0,.55);color:#e2e8f0}'
      +'#lc150-ask h3{margin:0 0 4px;font-size:1rem;font-weight:800}#lc150-ask p{margin:0 0 8px;font-size:.82rem;color:#94a3b8}#lc150-ask label{display:block;font-size:.8rem;color:#cbd5e1;margin:.45rem 0 .2rem}'
      +'#lc150-ask input[type=text]{width:100%;background:#1e293b;border:1px solid #334155;color:#e2e8f0;border-radius:10px;padding:.5rem;font-size:.9rem;min-height:40px}#lc150-ask .ck{display:flex;gap:.5rem;align-items:flex-start;font-size:.8rem;color:#cbd5e1;margin:.6rem 0}'
      +'#lc150-ask .ck input{width:18px;height:18px;accent-color:#38bdf8;margin-top:1px}#lc150-ask .bt{display:flex;gap:8px;justify-content:flex-end}#lc150-ask button{border-radius:10px;padding:.45rem .8rem;font-weight:700;font-size:.85rem;min-height:40px;border:1px solid #334155;background:#1e293b;color:#e2e8f0;cursor:pointer}#lc150-ask button.pri{background:#38bdf8;color:#04111f;border-color:#38bdf8}</style>'
      +"<h3>A quick question from Kyenzo</h3><p>"+E(o.lead||"One short sentence is enough. It helps me build what you need.")+"</p>"
      +'<label for="lc150-a1">What was your problem, or your favourite feature?</label><input id="lc150-a1" type="text" maxlength="400" data-lc150-a1 placeholder="For example: I kept hanging pieces">'
      +'<label for="lc150-a2">What result do you notice already?</label><input id="lc150-a2" type="text" maxlength="400" data-lc150-a2 placeholder="For example: fewer blunders, +40 Elo">'
      +'<label class="ck"><input type="checkbox" data-lc150-q> <span>Kyenzo may read this out in a video (without my name)</span></label>'
      +'<div class="bt"><button type="button" data-lc150-later>Not now</button><button type="button" class="pri" data-lc150-send>Send</button></div>';
    D.body.appendChild(el);
    el.addEventListener("click",async e=>{
      if(e.target.closest("[data-lc150-later]")){el.remove();return}
      if(!e.target.closest("[data-lc150-send]"))return;
      const a1=(Q("[data-lc150-a1]",el).value||"").trim(),a2=(Q("[data-lc150-a2]",el).value||"").trim();
      if(a1.length<3&&a2.length<3){toast2("Write one short sentence first.","info");return}
      const b=e.target.closest("button");b.disabled=true;
      const v=inv(),r=await anon("lc150_feedback_add",{p_device:device(),p_token:v?v.t:null,p:{problem:a1,result:a2,trigger:trig,quote_ok:!!Q("[data-lc150-q]",el).checked,feature:o.feature||""}});
      if(r&&r.ok){put({sent:Date.now()});el.remove();toast2("Thank you. I read every answer myself.")}else{b.disabled=false;toast2("That did not send. Try again in a moment.","warn")}
    });
    return true;
  }
  /* the moments */
  function onGame(e){
    try{const x=e&&e.detail&&e.detail.x,a=x&&x.ana;if(!a)return;if((+a.bl||0)===0&&(+a.mi||0)<=1&&(+a.acc||0)>=80)setTimeout(()=>ask("good_game",{lead:"Your last game was clean: no blunders. Nice work.",feature:"review"}),2500)}catch(x){}
  }
  function ratingNow(){try{const r=+V34.myRating();if(r>0)return r}catch(e){}try{return +(App.profile||{}).elo||0}catch(e){return 0}}
  function checkRecord(){
    const r=ratingNow();if(!(r>0))return;const s=st();
    if(!s.peak){put({peak:r});return}
    if(r>=s.peak+10){put({peak:r});ask("record",{lead:"New rating record: "+Math.round(r)+" Elo. Well done.",feature:"rating"})}
  }
  function checkSchedule(){
    const p=ls.get("lc126-plan",null);if(!p||!p.at||Date.now()-p.at<10*86400000)return;
    const done=Object.keys(p.done||{}).length;if(done<3)return;ask("schedule",{lead:"You have been on your training schedule for "+Math.floor((Date.now()-p.at)/86400000)+" days.",feature:"schedule"});
  }
  /* a signed-in member's schedule into the history (the DM road sends its own through LC147) */
  let PUT=0;
  async function putPlan(M){
    if(!M||M.example||owner()||W.__lcSim||inv()||!signed()||Date.now()-PUT<120000)return false;
    let s=null;try{s=LC147._t.snapshot(M)}catch(e){s=null}if(!s||(!s.analysed&&!(s.mistakes||[]).length))return false;
    PUT=Date.now();const r=await rpc("lc150_plan_put",{p_device:device(),p_plan:s});return!!(r&&r.ok);
  }

  function init(){
    if(!ready()){
      try{["smm","content-studio"].forEach(r=>{if(!MOUNT[r])MOUNT[r]=h=>wait(h)})}catch(e){}
      try{const lv=LC26.levels,o=lv.minLevel;if(!lv.__lc209){lv.__lc209=1;lv.minLevel=r=>ROUTES[r]&&r!=="studio"&&!ready()?1:o(r)}}catch(e){}
    }
    W.addEventListener("lc119-game",onGame);
    W.addEventListener("lc138-built",e=>{putPlan(e&&e.detail).catch(()=>{})});
    const s=st();if(!s.first)put({first:Date.now()});
    setTimeout(()=>{checkRecord();checkSchedule()},20000);
    setInterval(()=>{checkRecord();checkSchedule()},30*60000);
  }
  function afterRender(){
    try{if(may()){stamp();if(!ready()&&!P)need()}}catch(e){}
    if(PEND&&!busyNow()){const p=PEND;PEND=null;setTimeout(()=>ask(p.trig,p.o),1500)}
  }
  return{init:init,afterRender:afterRender,version:VERSION,start:start,need:need,ready:ready,wait:wait,may:may,ask:ask,_t:{askDue:askDue,fresh:fresh,putPlan:putPlan,load:load,KEEP:KEEP,OWN:OWN}};
})();
if(typeof module!=="undefined"&&module.exports)module.exports=LC209;
/*@@end lc209*/
