/*@@module lc166*/
/* LC166 (9.127.0, P4 of the list of 24 Dec 2026, asked by Kyenzo: "na een win of verlies om echt een personal coach experience te geven"):
   the coach writes first, also when the app is closed (Web Push).
     The ask comes after value: under a finished review, and on Home in the installed app. One tap, the browser asks once, and one message arrives at
     once so the person sees that it works. "Not now" = again after a week, three times at most. On an iPhone it only works from the app on the Home
     Screen: there the card says so and helps with that first.
     Two switches on Account: after my games / messages from Kyenzo (his answers, the training days). Off = the address is removed from the server.
     The owner gets a message when a player or a member writes to him.
     Server: functions/push (push.js), sql/20261224700000_lc166_push.sql. As long as the server has no key pair (lc166_pub says not_ready) nothing of
     this shows. ?lc166=0 switches it off for one visit. Suite: python tests/run.py r9128; node tests/push.test.mjs; python3 tests/lc166_sql.test.py. */
const LC166=(()=>{
  "use strict";
  const VERSION="9.127.0",K="lc166",D=document,W=window,DAY=864e5;
  const Q=(s,r)=>(r||D).querySelector(s);
  const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const ic=n=>{try{return icon(n)}catch(e){return""}};
  const say=(m,k)=>{try{toast(m,k||"")}catch(e){}};
  const st=()=>{try{const s=JSON.parse(localStorage.getItem(K)||"{}");return s&&typeof s==="object"?s:{}}catch(e){return{}}};
  const put=o=>{const s=Object.assign(st(),o);try{localStorage.setItem(K,JSON.stringify(s))}catch(e){}return s};
  const route=()=>{let h="";try{h=decodeURIComponent(String(location.hash||"").replace(/^#/,"")).toLowerCase()}catch(e){h=""}return h.split(/[\/?&]/)[0]};
  const owner=()=>{try{return !!LC49.owner()}catch(e){return false}};
  const sess=()=>{try{return LC26.sync.session()}catch(e){return null}};
  const sim=()=>{try{return !!W.__lcSim||localStorage.getItem("lc67-sim")==="1"}catch(e){return false}};
  const dev=()=>{try{return deviceId()}catch(e){return""}};
  const tok=()=>{try{const v=JSON.parse(localStorage.getItem("lc126-inv")||"null");return v?(typeof v==="object"?v.t||v.token||"":String(v)):""}catch(e){return""}};
  const alone=()=>{try{return !!(W.matchMedia&&W.matchMedia("(display-mode: standalone)").matches)||navigator.standalone===true}catch(e){return false}};
  const ios=()=>{try{return !!(W.LC87&&W.LC87.ios)||/iP(hone|ad|od)/.test(navigator.userAgent)}catch(e){return false}};
  const can=()=>{try{return "serviceWorker" in navigator&&"PushManager" in W&&"Notification" in W}catch(e){return false}};
  let off=false,KEY="",BUSY=false;try{off=/[?&]lc166=0(&|$)/.test(location.search)}catch(e){}

  function endpoint(){let u="",k="";try{const c=CONFIG.features.supabase;u=c.url;k=c.anonKey}catch(e){}return/^https:\/\//.test(u||"")&&k?{u:String(u).replace(/\/+$/,""),k:k}:null}
  async function call(fn,args){
    try{if(sess()){const t=await LC26.sync.token();if(t){const r=await LC26.sync.http("/rest/v1/rpc/"+fn,{method:"POST",headers:{Authorization:"Bearer "+t},body:JSON.stringify(args||{})});if(r&&r.data)return r.data}}}catch(e){}
    const ep=endpoint();if(!ep)return null;
    try{const r=await fetch(ep.u+"/rest/v1/rpc/"+fn,{method:"POST",credentials:"omit",headers:{"Content-Type":"application/json",apikey:ep.k,Authorization:"Bearer "+ep.k},body:JSON.stringify(args||{})});return r.ok?await r.json():null}catch(e){return null}
  }
  /* the public half of the key; asked at most once a visit, remembered for a day */
  let KP=null;
  function key(){
    if(KEY)return Promise.resolve(KEY);const s=st();if(s.key&&Date.now()-(+s.keyAt||0)<DAY){KEY=s.key;return Promise.resolve(KEY)}
    if(!KP)KP=call("lc166_pub").then(r=>{KEY=r&&r.ok&&/^[A-Za-z0-9_-]{80,100}$/.test(r.key||"")?r.key:"";if(KEY)put({key:KEY,keyAt:Date.now()});return KEY});
    return KP;
  }
  const bytes=s=>{const t=atob(String(s).replace(/-/g,"+").replace(/_/g,"/")+"===".slice((String(s).length+3)%4)),a=new Uint8Array(t.length);for(let i=0;i<t.length;i++)a[i]=t.charCodeAt(i);return a};
  const same=(a,b)=>{try{const x=new Uint8Array(a);return x.length===b.length&&b.every((v,i)=>x[i]===v)}catch(e){return true}};
  const reg=()=>Promise.race([navigator.serviceWorker.ready,new Promise(r=>setTimeout(()=>r(null),6000))]);
  /* whose games: the linked account, else the name typed in the DM */
  function who(){
    try{for(const s of ["chesscom","lichess"]){const a=Elo.acct(s);if(a&&a.user)return{site:s,username:a.user}}}catch(e){}
    try{const p=App.profile||{};if(p.chess_com_username)return{site:"chesscom",username:p.chess_com_username};if(p.lichess_username)return{site:"lichess",username:p.lichess_username}}catch(e){}
    return{site:"",username:""};
  }
  const on=()=>!!(st().on&&can()&&Notification.permission==="granted");

  async function save(sub,o){
    const j=sub.toJSON?sub.toJSON():{},k=j.keys||{},w=who();let tz="";try{tz=Intl.DateTimeFormat().resolvedOptions().timeZone||""}catch(e){}
    const s=st(),p=Object.assign({endpoint:sub.endpoint,p256dh:String(k.p256dh||"").replace(/=+$/,""),auth:String(k.auth||"").replace(/=+$/,""),tz:tz,games:s.games!==false,messages:s.messages!==false},w,o||{});
    const r=await call("lc166_sub",{p_device:dev(),p_token:tok()||null,p:p});
    if(r&&r.ok)put({on:true,ep:sub.endpoint,games:r.games!==false,messages:r.messages!==false,name:r.username||"",at:Date.now(),uid:(sess()||{}).uid||(sess()||{}).email||""});
    return r;
  }
  async function hello(ep){const e=endpoint();if(!e)return null;try{const r=await fetch(e.u+"/functions/v1/push/hello",{method:"POST",credentials:"omit",headers:{"Content-Type":"application/json",apikey:e.k,Authorization:"Bearer "+e.k},body:JSON.stringify({device:dev(),endpoint:ep})});return await r.json()}catch(x){return null}}
  /* the tap: browser permission, address, server, first message */
  async function turnOn(o){
    if(BUSY)return"busy";BUSY=true;
    try{
      if(!can()){if(ios()&&!alone()){try{LC107.install()}catch(e){}return"install"}say("This browser cannot show messages. Try the installed app.","bad");return"no"}
      if(!(await key())){say("Messages are not ready yet. Try again tomorrow.","bad");return"not_ready"}
      const perm=Notification.permission==="granted"?"granted":await Notification.requestPermission();
      if(perm!=="granted"){put({denied:Date.now()});say(perm==="denied"?"Your browser blocks messages of this app. Allow them in its settings, then try again.":"No problem. You find it under Account when you want it.");return"denied"}
      const r=await reg();if(!r||!r.pushManager){say("Open the app once more and try again.","bad");return"no_worker"}
      const kb=bytes(KEY);let sub=await r.pushManager.getSubscription();
      if(sub&&sub.options&&sub.options.applicationServerKey&&!same(sub.options.applicationServerKey,kb)){try{await sub.unsubscribe()}catch(e){}sub=null}
      if(!sub)sub=await r.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:kb});
      const x=await save(sub,o);if(!x||!x.ok){say("It did not reach the server. Check your connection and try again.","bad");return"server"}
      hello(sub.endpoint);return"on";
    }catch(e){console.error("lc166",e);say("Your browser refused. Try it from the installed app.","bad");return"error"}
    finally{BUSY=false}
  }
  async function turnOff(){
    const ep=st().ep;put({on:false,ep:""});
    try{const r=await reg(),sub=r&&r.pushManager&&await r.pushManager.getSubscription();if(sub)await sub.unsubscribe()}catch(e){}
    if(ep)await call("lc166_off",{p_device:dev(),p_endpoint:ep});
  }
  /* once a day, and when the account or the chess name changed: the server knows where to write */
  async function sync(){
    const s=st();if(!can()||Notification.permission!=="granted"||sim())return;
    if(!s.on&&!(s.on===undefined&&alone()))return;   /* an older yes in the installed app (before 9.127.0) counts, a "no" stays a no */
    const uid=(sess()||{}).uid||(sess()||{}).email||"",w=who();
    if(s.on&&Date.now()-(+s.at||0)<DAY&&String(s.uid||"")===String(uid)&&String(s.name||"").toLowerCase()===String(w.username||"").toLowerCase())return;
    if(!(await key()))return;const r=await reg(),sub=r&&r.pushManager&&(await r.pushManager.getSubscription()||(s.on===undefined?await r.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:bytes(KEY)}).catch(()=>null):null));
    if(sub)await save(sub);else if(s.on)put({on:false,ep:""});
  }

  /* ---------- the question ---------- */
  const due=()=>{const s=st();return !on()&&!off&&!sim()&&!owner()&&(+s.no||0)<3&&Date.now()-(+s.noAt||0)>7*DAY&&!(can()&&Notification.permission==="denied")&&(can()||(ios()&&!alone()))};
  function askHTML(k){                                          /* k "dm" (9.134.0, LC187): in the chat, after their own message */
    const inst=!can(),dm=k==="dm";
    return'<section class="lc166-ask'+(dm?" is-dm":"")+'" data-lc166-ask><span class="lc166-i" aria-hidden="true">'+ic("bell")+'</span><div><h3>'+(dm?"Shall your phone ring when I answer?":"Shall I write to you after your next game?")+'</h3><p>'
      +(dm?(inst?"On an iPhone this works from the app on your Home Screen.":"I answer myself. One short message when I do."):inst?"Win or lose, one short message. On an iPhone this works from the app on your Home Screen.":"Win or lose, one short message, and your review is ready when you tap it. Also when the app is closed.")+'</p><div class="btn-row"><button type="button" class="btn btn-primary" data-lc166="'+(inst?"install":"on")+'">'+(inst?"Add the app first":dm?"Yes":"Yes, write to me")+'</button><button type="button" class="btn btn-ghost" data-lc166="no">Not now</button></div></div></section>';
  }
  async function askIn(host,where,k){
    if(!host||!host.isConnected||!due()||Q("[data-lc166-ask]"))return false;
    if(!(await key())||!host.isConnected||!due()||Q("[data-lc166-ask]"))return false;
    host.insertAdjacentHTML(where||"beforeend",askHTML(k));return true;
  }
  const askHome=box=>{if(alone())askIn(box,"beforeend")};
  const askDM=(el,where)=>askIn(el,where,"dm"),askSched=box=>askIn(box,"beforeend");
  function afterReview(){const b=Q("#view [data-lc162]");if(!b||Q("[data-lc162-run]",b)||!Q("h2",b))return;askIn(b,"afterend")}

  /* ---------- Account ---------- */
  const row=(k,o,l,s)=>'<label class="lc166-sw"><input type="checkbox" data-lc166-k="'+k+'"'+(o?" checked":"")+'><span class="lc166-tg" aria-hidden="true"></span><span><b>'+E(l)+"</b><small>"+E(s)+"</small></span></label>";
  function accHTML(){
    const s=st(),o=on(),w=who();
    return'<h2>Messages on this device</h2><p class="muted">Kyenzo’s app writes to you, also when it is closed.</p>'
      +(owner()?row("messages",o&&s.messages!==false,"When a player writes to me","The DM and the coach chat")
        :row("games",o&&s.games!==false,"After my games",w.username?"One message when you stop playing ("+w.username+")":"Add your Chess.com or Lichess name first")+row("messages",o&&s.messages!==false,"Messages from Kyenzo","His answers and your training days"))
      +(can()&&Notification.permission==="denied"?'<p class="small muted">Your browser blocks messages of this app. Allow them in its settings first.</p>':"");
  }
  async function account(){
    const v=Q("#view");if(!v||route()!=="account"||off||sim()||Q("[data-lc166-acc]",v)||(!can()&&!(ios()&&!alone())))return;
    if(!(await key())||route()!=="account"||Q("[data-lc166-acc]",v))return;
    const s=D.createElement("section");s.className="panel pad";s.setAttribute("data-lc166-acc","");s.innerHTML=accHTML();
    const a=Q("[data-lc141-acc]",v);if(a)a.insertAdjacentElement("beforebegin",s);else v.appendChild(s);
  }
  const redraw=()=>{const s=Q("[data-lc166-acc]");if(s)s.innerHTML=accHTML()};
  async function onChange(e){
    const i=e.target&&e.target.closest&&e.target.closest("[data-lc166-k]");if(!i)return;const k=i.getAttribute("data-lc166-k"),v=i.checked;
    if(!on()){if(!v)return;const o={games:false,messages:false};o[k]=true;put({games:o.games,messages:o.messages});const r=await turnOn(o);if(r==="on")say("Done. A first message is on its way.","good");redraw();return}
    const n=put({[k]:v});if(n.games===false&&n.messages===false||(owner()&&!v)){await turnOff();say("Messages are off on this device.");redraw();return}
    const r=await reg(),sub=r&&r.pushManager&&await r.pushManager.getSubscription();if(sub)await save(sub,{games:n.games!==false,messages:n.messages!==false});redraw();
  }
  function onClick(e){
    const b=e.target&&e.target.closest&&e.target.closest("[data-lc166]");if(!b)return;e.preventDefault();const a=b.getAttribute("data-lc166"),box=b.closest("[data-lc166-ask]");
    if(a==="no"){const s=st();put({no:(+s.no||0)+1,noAt:Date.now()});if(box)box.remove();return}
    if(a==="install"){try{LC107.install()}catch(x){}return}
    b.disabled=true;turnOn().then(r=>{b.disabled=false;if(r==="on"&&box)box.outerHTML='<p class="lc166-done"><i class="fa-solid fa-circle-check" aria-hidden="true"></i> Done. A first message is on its way. Change it any time under Account.</p>';else if(r==="denied"&&box)box.remove()});
  }
  function css(){
    if(Q("#lc166-css"))return;const s=D.createElement("style");s.id="lc166-css";
    s.textContent=".lc166-ask{display:flex;gap:14px;align-items:flex-start;margin:12px 0;padding:16px;border-radius:16px;border:1px solid rgba(56,189,248,.45);background:linear-gradient(135deg,rgba(56,189,248,.14),rgba(251,191,36,.07) 70%),#1e293b}.lc166-ask h3{margin:0 0 4px;font-size:1.08rem;line-height:1.3}.lc166-ask p{margin:0 0 12px;color:#cbd5e1;font-size:.92rem}.lc166-ask .btn{min-height:44px}.lc166-ask.is-dm{margin:8px 0;padding:10px 12px;border-radius:14px}.lc166-ask.is-dm .lc166-i{display:none}.lc166-ask.is-dm>div{width:100%}.lc166-ask.is-dm h3{font-size:.98rem;margin:0}.lc166-ask.is-dm p{font-size:.85rem;margin:2px 0 8px}"
      +".lc166-i{flex:none;width:44px;height:44px;border-radius:14px;display:grid;place-items:center;background:#38bdf8;color:#0f172a;font-size:18px}.lc166-done{margin:12px 0;padding:12px 14px;border-radius:12px;background:rgba(74,222,128,.1);border:1px solid rgba(74,222,128,.35);color:#bbf7d0;font-size:.92rem}"
      +".lc166-sw{display:flex;align-items:center;gap:12px;min-height:52px;cursor:pointer}.lc166-sw input{position:absolute;opacity:0;width:1px;height:1px}.lc166-sw b{display:block;font-size:.95rem}.lc166-sw small{display:block;color:#94a3b8;font-size:.8rem}"
      +".lc166-tg{flex:none;width:44px;height:26px;border-radius:13px;background:#475569;position:relative;transition:background .15s}.lc166-tg:after{content:'';position:absolute;left:3px;top:3px;width:20px;height:20px;border-radius:50%;background:#fff;transition:left .15s}.lc166-sw input:checked+.lc166-tg{background:#38bdf8}.lc166-sw input:checked+.lc166-tg:after{left:21px}.lc166-sw input:focus-visible+.lc166-tg{outline:2px solid #38bdf8;outline-offset:2px}"
      +"@media(max-width:420px){.lc166-ask{flex-direction:column}.lc166-ask .btn{flex:1 1 100%}.lc166-ask.is-dm .btn{flex:1 1 40%}}#view.lc160-account>[data-lc166-acc]{order:1}";
    D.head.appendChild(s);
  }
  function init(){
    if(W.__lc166Up||off)return;W.__lc166Up=true;css();
    D.addEventListener("click",onClick,true);D.addEventListener("change",onChange,true);
    W.addEventListener("lc39-signed-in",()=>setTimeout(()=>{sync().catch(()=>{})},4000));
    setTimeout(()=>{sync().catch(()=>{})},9000);
  }
  let T=0;
  function afterRender(){
    if(off)return;const r=route();
    if(r==="account")setTimeout(()=>{account().catch(()=>{})},350);
    clearInterval(T);if(r==="trim"&&due()){let n=0;T=setInterval(()=>{if(++n>240||route()!=="trim"||Q("[data-lc166-ask]")){clearInterval(T);return}afterReview()},1500)}
  }
  return{init:init,afterRender:afterRender,version:VERSION,on:on,askHome:askHome,askDM:askDM,askSched:askSched,turnOn:turnOn,turnOff:turnOff,sync:sync,_t:{st:st,due:due,who:who,askHTML:askHTML,accHTML:accHTML,bytes:bytes}};
})();
/*@@end lc166*/
