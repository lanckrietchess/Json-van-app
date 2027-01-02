/*@@module lc210*/
(function(){
  "use strict";
  /* LC210 (9.144.0, asked by Kyenzo on 2 Jan 2027: "ik stuur de link, ze openen het en dan zitten ze in de app ... heel die conversatie binnenin de app"):
     the conversation of his one link (/start, LC203) is a part of the app: the page with his messages.
       1. the link      learn.html shows the menu of the app on top and the conversation under it, within half a second. The app itself (2 MB) comes in behind it
                        and is there as soon as somebody taps the menu or goes on to his own game. (Tried first: the whole app around the chat from the first
                        second. On a slower phone the first question came after 2.3 seconds instead of 0.2, and the first tap felt dead for 8.)
       2. in the app    as long as that conversation is not finished (localStorage lc210, two weeks) #dm shows it, in a frame of our own site: the same page, the
                        same words, at the point where they were. On another page one button brings them back. The app opens on it on a later visit too.
       3. the way on    everything the chat opens goes through out(): the review of their last lost game starts on this same page, without loading the app again;
                        the payment page opens in the whole window.
       4. their messages every answer also stands in the DM (sql/20270111100000_lc210_chat_in_app.sql): after the chat the whole talk is there, also for Kyenzo.
     While it is on, nothing else of the app comes in front of it: up() (LC155 __lcOwnPage), and the questions for a new person (LC140, LC30, LC80) stay away.
     First thing in the <body>, so it is there before the app. ?lc210=0 = off for one tab. Suites: python tests/run.py r9151, node tests/lc210_unit.test.js. */
  var W=window,D=document,L=location,K="lc210",KEEP=14*864e5;
  if(W.LC210)return;
  var q={};try{new URLSearchParams(L.search).forEach(function(v,k){q[k]=v})}catch(e){}
  function rd(k){try{return JSON.parse(localStorage.getItem(k)||"null")}catch(e){return null}}
  function wr(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
  function ss(k){try{return sessionStorage.getItem(k)}catch(e){return null}}
  function route(){var h="";try{h=decodeURIComponent((L.hash||"").replace(/^#/,""))}catch(e){}return h.split(/[\/?&]/)[0].toLowerCase()}
  var TOK=/^[A-Za-z0-9_-]{8,24}$/,slug=function(v){return String(v||"").toLowerCase().replace(/[^a-z0-9_-]/g,"").slice(0,24)};
  var PL={ig:"instagram",insta:"instagram",instagram:"instagram",dm_ig:"instagram",tt:"tiktok",tk:"tiktok",tiktok:"tiktok",dm_tt:"tiktok",fb:"messenger",facebook:"messenger",messenger:"messenger",dm_fb:"messenger"};
  function member(){var a=(rd("lc-hub-v2")||{}).access||{};return!!a.tier&&a.tier!=="free"}
  /* pure: what the address and the device say. "go" = a conversation that is not finished, "over" = they went on another road, "" = not here */
  function kind(q,S,o){
    if(o.off||!S||S.v!==1||S.over||o.now-(+S.at||0)>KEEP)return"";
    if(q.u||q.lead||q.inv||q.start||q.demo||q.paid||q.gift||q.withdraw||q.film||q.signin)return"over";   /* another link took over: that road goes first */
    return o.member?"over":"go"}
  /* pure: the address of the chat in the frame */
  function src(q,S){var p=["start=1","in=app"];if(S.src)p.push("src="+encodeURIComponent(S.src));if(S.t)p.push("t="+encodeURIComponent(S.t));if(q.lc94==="0"||q.test==="1")p.push("lc94=0");return"/learn.html?"+p.join("&")}
  var S=rd(K),off=q.lc210==="0"||ss("lc210-off")==="1";if(q.lc210==="0")try{sessionStorage.setItem("lc210-off","1")}catch(e){}
  var KD=kind(q,S,{off:off,now:Date.now(),member:member()}),host=null,fr=null,READY=0,SHOWN=false,HELD=null,THERE=false;
  if(KD==="over"){S.over=Date.now();wr(K,S);KD=""}
  function on(){return!!KD&&!!S&&!S.over}
  function up(){return on()&&SHOWN}
  function css(){if(D.getElementById("lc210-css"))return;var s=D.createElement("style");s.id="lc210-css";
    s.textContent="#lc210{position:fixed;left:0;right:0;bottom:0;top:53px;z-index:38;background:#0f172a;display:none}html.lc210-on #lc210{display:block}#lc210 iframe{display:block;width:100%;height:100%;border:0;background:#0f172a}html.lc210-on,html.lc210-on body{overflow:hidden}.lc210-slot{height:40vh}"
      +"#lc210-chip{position:fixed;left:12px;bottom:calc(14px + env(safe-area-inset-bottom));z-index:39;display:flex;align-items:center;gap:8px;min-height:48px;padding:6px 16px 6px 8px;border-radius:999px;border:1px solid #38bdf8;background:#1e293b;color:#f8fafc;font-weight:700;box-shadow:0 8px 24px rgba(2,6,23,.5)}#lc210-chip img{width:34px;height:34px;border-radius:50%;object-fit:cover}html.lc210-on #lc210-chip{display:none}";
    (D.head||D.documentElement).appendChild(s)}
  /* under the menu of the app, whatever that measures on this phone */
  function place(){if(!host)return;var t=D.getElementById("topbar"),b=t?Math.round(t.getBoundingClientRect().bottom):0;host.style.top=(b>20&&b<160?b:53)+"px"}
  function show(){
    if(!on())return;css();
    if(!host){host=D.createElement("section");host.id="lc210";host.setAttribute("aria-label","Your conversation with Kyenzo");host.setAttribute("data-lc117-skip","");
      fr=D.createElement("iframe");fr.title="Your conversation with Kyenzo";fr.allow="autoplay; clipboard-write; web-share; fullscreen";fr.src=src(q,S);host.appendChild(fr);(D.body||D.documentElement).appendChild(host);
      W.addEventListener("resize",place)}
    SHOWN=true;D.documentElement.classList.add("lc210-on");place();[200,800,2000,4000].forEach(function(ms){setTimeout(place,ms)})}
  function hide(){SHOWN=false;D.documentElement.classList.remove("lc210-on")}
  function over(){if(S){S.over=Date.now();wr(K,S)}KD="";hide();chip();go()}
  /* they look around in the app: one tap brings them back to where they were */
  function chip(){var c=D.getElementById("lc210-chip"),want=on()&&READY&&route()!=="dm";if(!want){if(c)c.remove();return}if(c)return;
    css();c=D.createElement("button");c.type="button";c.id="lc210-chip";c.innerHTML='<img src="assets/images/coach/small/happy/10.webp" alt="" width="34" height="34"><span>Back to our chat</span>';c.addEventListener("click",function(){L.hash="#dm"});D.body.appendChild(c)}
  /* the app waits with its own start until the chat stands there (at most 2.5 seconds): on a slow phone both at once made the first tap feel dead */
  function go(){if(HELD){var f=HELD;HELD=null;f()}}
  function hold(f){if(!SHOWN||THERE)return f();HELD=f;setTimeout(go,2500)}
  function seen(){THERE=true;setTimeout(go,60)}

  /* ================= from the chat into the app ================= */
  /* pure: where an address of the chat leads. {k: "page" | "road" | "top", ...} */
  function way(u,base){
    var x;try{x=new URL(u,base)}catch(e){return{k:"none"}}
    var b=new URL(base);if(x.origin!==b.origin||!/^\/app(\.html)?$/.test(x.pathname))return{k:"top",u:x.href};
    var p=x.searchParams,g=function(k){return p.get(k)||""};
    if(!g("u")&&!g("inv")&&!g("lead")&&!g("start")&&!g("demo"))return{k:"page",h:x.hash||"#community",u:x.href};
    return{k:"road",u:x.href,name:/^[A-Za-z0-9_-]{2,30}$/.test(g("u"))?g("u"):"",site:g("site")==="lichess"?"lichess":"chesscom",inv:TOK.test(g("inv"))?g("inv"):"",lead:TOK.test(g("lead"))?g("lead"):"",
      platform:PL[g("platform")]||PL[g("src")]||"",source:slug(g("source")||g("src"))||"start",demo:+g("demo")||0}}
  function out(u){
    var w=way(u,L.href);if(w.k==="none")return;
    if(w.k==="top"){L.href=w.u;return}
    over();
    if(!READY){L.href=w.u;return}
    if(w.k==="page"){if(L.hash===w.h){try{rerender()}catch(e){}}else L.hash=w.h;return}
    road(w)}
  /* the same start as a link with a name in it (LC136, LC140), on this page: their last lost game, then the schedule */
  function road(w){
    var o={v:1,at:Date.now(),lead:w.lead,platform:w.platform,source:w.source,bad:"",via:"lc210"};
    if(!w.lead&&w.inv){o.token=w.inv;o.kind="resume";o.ok=true}
    wr("lc136-start",o);if(w.inv){var v=rd("lc126-inv");if(!v||v.t!==w.inv)wr("lc126-inv",{t:w.inv,at:Date.now(),via:"start"})}
    try{
      if(route()!=="dm")L.hash="#dm";else rerender();
      if(w.demo){LC148.demoStart(w.demo).then(function(ok){if(!ok)L.href=w.u}).catch(function(){L.href=w.u});return}
      if(w.name){if(LC140._t.claimWith(w.site==="lichess"?"":w.name,w.site==="lichess"?w.name:"",null)===false)L.href=w.u;return}
      LC136.run("boot")
    }catch(e){console.error("lc210",e);L.href=w.u}}

  /* ================= what the rest of the app asks ================= */
  /* LC94.deepStart: this is where somebody starts, nothing of the first-run questions */
  function boot(){READY=Date.now();try{App.onboarded=true;App.save()}catch(e){}try{LC94.step("dm_open")}catch(e){}if(route()==="dm")show();chip();menu();return true}
  /* they tapped the menu of the first page (learn.html): the same menu opens here */
  function menu(){var m=String(q.menu||"");if(!/^(social|3t|ranked|learn)$/.test(m))return;q.menu="";try{var x=new URL(L.href);x.searchParams.delete("menu");history.replaceState(history.state,"",x.pathname+x.search+x.hash)}catch(e){}
    /* the first pages of the app draw once or twice, and every draw closes an open menu: look a few times in the first seconds, and stop as soon as they touch something */
    var n=0,stop=false,sel='#tabs [data-n5="'+m+'"]',t=setInterval(function(){var b=D.querySelector(sel);if(stop||++n>14){clearInterval(t);return}if(b&&b.getAttribute("aria-expanded")!=="true")b.click()},300);
    ["pointerdown","keydown"].forEach(function(e){D.addEventListener(e,function(){stop=true},{once:true,capture:true})})}
  /* LC129: the page with the messages, while the conversation still runs */
  function mount(el){if(!on())return false;el.innerHTML='<div class="lc210-slot" data-lc210-slot></div>';show();return true}
  W.LC210={version:"9.144.0",on:on,up:up,boot:boot,mount:mount,leave:hide,out:out,hold:hold,seen:seen,chip:chip,_t:{kind:kind,src:src,way:way,S:function(){return S}}};
  if(on()&&/^(dm|home|)$/.test(route())){if(route()!=="dm")try{history.replaceState(history.state,"",L.pathname+L.search+"#dm")}catch(e){}try{show()}catch(e){KD="";hide()}}
  W.addEventListener("hashchange",function(){chip()});
})();
/*@@end lc210*/
