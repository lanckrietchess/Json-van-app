/*@@module lc159*/
(function(){
  "use strict";
  /* LC159 (9.125.0): the first second. The app is 2.2 MB (compressed): on a slow phone the screen stayed EMPTY for 5 to 13 seconds before
     Kyenzo's welcome and the username box were there, and most visitors from Instagram and TikTok never got that far. This script is the
     first thing in the <body>, so it runs after about half a second:
       a new person (the DM road, LC140)   Kyenzo's welcome with the username box, usable at once, and it stays until they answer (9.132.0). The name is looked up on Chess.com and
                                           Lichess right here (typo = said at once, on both sites = pick one). It goes into the address as
                                           ?u=&site= when the app has not started yet (the same road as a ManyChat link, LC94), or to LC140
                                           when it has. It closes when the review opens, or with "Write to me first" (the DM page is behind it).
       a link with ?u=<name>               "Reading the games of <name>" from the first second
       everybody else                      a quiet loading screen (only when the start takes longer than 0.7 s)
     No library, no storage of its own, nothing sent anywhere. LC140 calls ready() when the app runs. ?lc159=0 switches it off for one tab.
     Suite: python tests/run.py r9125. */
  var W=window,D=document,L=location;
  if(W.LC159)return;
  var NAME=/^[A-Za-z0-9_-]{2,30}$/,q={};
  try{new URLSearchParams(L.search).forEach(function(v,k){q[k]=v})}catch(e){}
  function rd(k){try{return JSON.parse(localStorage.getItem(k)||"null")}catch(e){return null}}
  function ss(k){try{return JSON.parse(sessionStorage.getItem(k)||"null")}catch(e){return null}}
  function E(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
  var hash="";try{hash=decodeURIComponent((L.hash||"").replace(/^#/,"")).split("?")[0].split("/")[0].toLowerCase()}catch(e){}
  var S={kind:"",u:"",site:"",hook:null,typed:false,t0:Date.now(),ready:0,sent:false};
  function name(v){                                       /* the same names and links as LC140.parseName */
    v=String(v||"").trim();if(!v)return null;
    var m=v.match(/(chess\.com\/(?:member|players?)\/|lichess\.org\/@\/)([A-Za-z0-9_-]{2,30})/i);
    if(m)return{u:m[2],site:/lichess/i.test(m[1])?"lichess":"chesscom"};
    v=v.replace(/^@/,"");return NAME.test(v)?{u:v,site:""}:null;
  }
  function kind(){
    if(q.lc159==="0")return"";
    if(+q.demo>0&&+q.demo<3000){S.demo=+q.demo;S.fresh=true;return"busy"}   /* 9.144.0: no account, the rating was asked in the chat of his link (LC210) */
    if(W.LC210&&W.LC210.on()&&/^(|home|dm)$/.test(hash))return"";   /* 9.144.0: the conversation of his link stands there already */
    var hub=rd("lc-hub-v2"),onb=rd("lc42-onb"),flow=rd("lc136-start"),cfg=(rd("lc140-cfg")||{}).v||{},st=rd("lc140")||{},au=rd("lc26-auth");
    var kid=rd("lc125")||{};
    if(hash==="studio"||q.film)return"";
    if(kid.start&&rd("lc125-lic")&&(!hash||hash==="home"))return"load";      /* this device opens in Kids mode */
    if(q.paid||q.gift||q.withdraw)return"load";
    var dmOn=cfg.on!==false&&q.lc140!=="0"&&!ss("lc140-off"),has=!!(onb&&onb.m&&onb.m.list&&onb.m.list.length),fresh=!hub||hub.onboarded!==true,fl=!!(flow&&flow.v===1);
    S.fresh=fresh&&!fl;
    if(dmOn&&!(au&&au.access_token)&&!has&&(fresh||fl)&&(!hash||hash==="home"||hash==="dm")){
      var kn=name(q.u)||(fl&&NAME.test(flow.u||"")&&!st.err?{u:flow.u,site:flow.site}:null);
      if(kn&&!st.err){S.u=kn.u;S.site=q.u?(q.site==="lichess"?"lichess":kn.site||(q.site?"chesscom":"")):kn.site||"chesscom";return"busy"}
      return"box";
    }
    return"load";
  }
  var CSS="#lc159{position:fixed;inset:0;z-index:2147481000;background:#0f172a;color:#e2e8f0;overflow:auto;-webkit-overflow-scrolling:touch;font:16px/1.5 Inter,system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;display:flex;align-items:flex-start;justify-content:center;padding:max(18px,env(safe-area-inset-top)) 16px 24px;opacity:1;transition:opacity .16s}"
    +"#lc159.is-out{opacity:0;pointer-events:none}#lc159 *{box-sizing:border-box}#lc159 .b{width:100%;max-width:520px;margin:auto 0;background:#1e293b;border:1px solid #334155;border-radius:18px;padding:18px}"
    +"#lc159 .h{display:flex;align-items:center;gap:12px;margin:0 0 12px}#lc159 .h img{width:56px;height:56px;border-radius:50%;object-fit:cover;background:#0f172a;flex:none}#lc159 .h b{display:block;font-size:18px;color:#fff}#lc159 .h small{color:#94a3b8;font-size:13px}"
    +"#lc159 .m{margin:0 0 14px;background:#0f172a;border:1px solid #334155;border-radius:14px;padding:12px 14px}"
    +"#lc159 label{display:block;font-weight:700;font-size:14px;margin:0 0 6px}#lc159 input{width:100%;min-height:50px;padding:0 14px;border-radius:12px;border:1px solid #475569;background:#0b1222;color:#fff;font:inherit;font-size:17px}#lc159 input:focus-visible,#lc159 button:focus-visible{outline:3px solid #38bdf8;outline-offset:2px}"
    +"#lc159 .go{width:100%;min-height:52px;margin-top:10px;border:0;border-radius:12px;background:#38bdf8;color:#04121c;font:inherit;font-weight:800;font-size:17px;cursor:pointer}#lc159 .go:disabled{opacity:.6}"
    +"#lc159 .e{color:#fca5a5;margin:8px 0 0;font-size:14px;min-height:0}#lc159 .e:empty{display:none}#lc159 .n{color:#94a3b8;font-size:13px;margin:10px 0 0;text-align:center}#lc159 .l{display:block;margin:8px auto 0;padding:10px;background:none;border:0;color:#7dd3fc;font:inherit;font-size:14px;text-decoration:underline;cursor:pointer}"
    +"#lc159 .ls{display:grid;justify-items:center;margin-top:6px}#lc159 .ls .l{margin:0 auto;min-height:44px}#lc159 .dq{margin:8px 0 6px;font-size:14px;text-align:center}#lc159 .ch{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;width:100%}#lc159 .ch button{min-height:46px;border-radius:12px;border:1px solid #38bdf8;background:#0f172a;color:#e0f2fe;font:inherit;font-weight:700;cursor:pointer}"
    +"#lc159 .two{display:flex;gap:8px;margin-top:8px}#lc159 .two button{flex:1;min-height:48px;border-radius:12px;border:1px solid #38bdf8;background:#0f172a;color:#e0f2fe;font:inherit;font-weight:700;cursor:pointer}"
    +"#lc159 .bar{height:6px;border-radius:6px;background:#0f172a;overflow:hidden;margin:12px 0 0}#lc159 .bar i{display:block;height:100%;width:35%;border-radius:6px;background:#38bdf8;animation:lc159 1.3s ease-in-out infinite}@keyframes lc159{0%{margin-left:-35%}100%{margin-left:100%}}@media(prefers-reduced-motion:reduce){#lc159 .bar i{animation:none;width:100%;opacity:.5}}"
    +"#lc159.is-load{align-items:center;background:#0f172a;animation:lc159in 0s .7s both}@keyframes lc159in{from{visibility:hidden}to{visibility:visible}}#lc159.is-load .b{background:none;border:0;max-width:260px;text-align:center}#lc159.is-load img{width:64px;height:64px;border-radius:16px}";
  /* 9.132.0: two ways out under the box: one of my own games (LC148), or write to me first (the DM page behind this screen) */
  var MORE='<div class="ls" data-ls><button type="button" class="l" data-demo>No account? Look at one of my games</button><button type="button" class="l" data-more>Write to me first</button></div>';
  var el=null;
  function q1(s){return el&&el.querySelector(s)}
  var FACE='<div class="h"><img src="assets/images/coach/small/happy/10.webp" alt="" width="56" height="56" decoding="async"><div><b>Kyenzo</b><small>Chess coach · from 304 to 2105 Elo</small></div></div>';
  function boxHTML(v,err){
    return FACE+'<p class="m">So happy that you made it! I look up your last lost game and show you the move that cost you the game. Then I make your training schedule from it. <b>What’s your username?</b></p>'
      +'<form novalidate><label for="lc159-u">Your Chess.com or Lichess username</label><input id="lc159-u" name="u" value="'+E(v||"")+'" placeholder="Username or profile link" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" maxlength="80" enterkeyhint="go">'
      +'<p class="e" role="alert">'+E(err||"")+'</p><div data-two></div><button class="go" type="submit">Claim my free game review</button></form><p class="n">Free. No e-mail, no password: your games are public.</p>'+(S.ready?MORE:"");
  }
  function busyHTML(t,sub){return FACE+'<p class="m" role="status" aria-live="polite"><b>'+t+"</b>"+(sub?"<br>"+E(sub):"")+'</p><div class="bar" aria-hidden="true"><i></i></div>'}
  var SITE={chesscom:"Chess.com",lichess:"Lichess"};
  function paint(h,cls){if(!el)return;el.className=cls||"";q1(".b").innerHTML=h}
  function busy(){paint(busyHTML("Reading the games of "+E(S.u)+(S.site?" on "+(SITE[S.site]||"Chess.com"):"")+"…","Your last lost game opens in a moment, mistake by mistake."))}
  function box(v,err){S.kind="box";S.sent=false;paint(boxHTML(v,err));if(err){var i=q1("input");if(i)try{i.focus()}catch(e){}}}
  /* which site knows this name: 1 = yes, -1 = no, 0 = no answer */
  function ask(url,cb){var c=null,t=0,done=false,end=function(v){if(done)return;done=true;clearTimeout(t);cb(v)};
    try{c=typeof AbortController!=="undefined"?new AbortController():null}catch(e){}t=setTimeout(function(){try{c&&c.abort()}catch(e){}end(0)},2500);
    try{fetch(url,c?{signal:c.signal}:{}).then(function(r){end(r.ok?1:r.status===404?-1:0)},function(){end(0)})}catch(e){end(0)}}
  function look(u,cb){var a=null,b=null,go=function(){if(a===null||b===null)return;cb(a<0&&b<0?"none":a>0&&b>0?"both":b>0?"lichess":"chesscom")};
    ask("https://api.chess.com/pub/player/"+encodeURIComponent(u.toLowerCase()),function(v){a=v;go()});ask("https://lichess.org/api/user/"+encodeURIComponent(u),function(v){b=v;go()})}
  function start(u,site){
    S.u=u;S.site=site;S.kind="busy";S.sent=true;S.t1=Date.now();busy();warmUp();
    if(S.hook)return S.hook.claim(u,site);
    if(!S.fresh)return;                                    /* somebody who was here before: ready() hands the name over */
    /* the app has not started yet: the address carries the name, LC94 and LC140 read it when they start */
    try{var x=new URL(L.href);x.searchParams.set("u",u);x.searchParams.set("site",site);history.replaceState(history.state,"",x.pathname+x.search+x.hash)}catch(e){}
  }
  function submit(){
    var i=q1("input"),v=i?i.value:"",p=name(v),er=q1(".e"),b=q1(".go");
    if(!p){if(er)er.textContent=String(v||"").trim()?"That does not look like a username: letters, numbers, - and _ only.":"Type your Chess.com or your Lichess username.";if(i)try{i.focus()}catch(e){}return}
    if(p.site)return start(p.u,p.site);
    if(b)b.disabled=true;if(er)er.textContent="";if(b)b.textContent="Looking you up…";
    look(p.u,function(w){
      if(!el||S.sent)return;
      if(w==="none"){box(v,"I can't find “"+p.u+"” on Chess.com or Lichess. Check the spelling, or paste the link of your profile.");return}
      if(w==="both"){if(b){b.disabled=false;b.textContent="Claim my free game review"}var t=q1("[data-two]");
        if(t)t.innerHTML='<p style="margin:8px 0 0;font-size:14px"><b>'+E(p.u)+'</b> is on both sites. Which one is you?</p><div class="two"><button type="button" data-s="chesscom">Chess.com</button><button type="button" data-s="lichess">Lichess</button></div>';
        S.both=p.u;return}
      start(p.u,w)});
  }
  /* Stockfish (1.2 MB) comes in as soon as the app itself has been downloaded (side by side they only slow each other down); the
     engine's worker finds it in the browser's cache */
  var warm=false;
  function warmUp(){
    if(warm)return;warm=true;
    var go=function(){var n=null;try{if(navigator.connection&&navigator.connection.saveData)return;n=performance.getEntriesByType("navigation")[0]}catch(e){}
      if(D.readyState==="loading"&&!(n&&n.responseEnd>0)){setTimeout(go,250);return}
      try{fetch("engine/stockfish-19-lite-single.wasm").catch(function(){})}catch(e){}};
    go();
  }
  function close(){if(!el)return;var x=el;el=null;S.kind="";x.className+=" is-out";setTimeout(function(){try{x.remove()}catch(e){}},180);try{clearInterval(S.iv)}catch(e){}}
  /* every 0.15 s: is the real screen there? */
  function tick(){
    if(!el)return;
    var be=D.getElementById("boot-error");if(be&&!be.hidden)return close();
    var sheet=D.querySelector(".lc42-sheet,.sheet-wrap"),dm=D.querySelector(".lc129-sheet"),view=D.getElementById("view"),drawn=!!(view&&view.firstElementChild),age=Date.now()-S.t0;
    if(S.kind==="load"){if(drawn||sheet||age>30000)close();return}
    if(sheet&&!(S.kind==="box"&&!D.querySelector(".lc42-sheet")))return close();   /* 9.132.0: while the name is asked, only the review itself takes this screen away */
    /* the app went another way (a page, a mode, somebody who is known): never in its way. LC140 says whether the name is still the question */
    if(S.ready&&drawn&&!S.sent&&S.kind==="box"&&Date.now()-S.ready>2500){
      if(S.hook&&S.hook.still?S.hook.still():dm)S.away=0;
      else if(!S.away)S.away=Date.now();                                  /* the start of the app passes over a page or two before the DM is there */
      else if(Date.now()-S.away>1500)return close()}
    if(S.kind==="box")return;   /* 9.132.0: one question on the first screen, until it is answered. Before, the DM page took over as soon as it was there: a second box for the same name, the menus and three more buttons (44 people saw it, 12 gave their name) */
    if(S.kind==="busy"){
      if(S.ready&&D.querySelector("[data-lc140-claim]")&&Date.now()-Math.max(S.ready,S.t1||0)>1500)return close();   /* the DM asks again (no games, no answer): its own words are on screen */
      if(S.ready&&Date.now()-Math.max(S.ready,S.t1||0)>15000)return close();
    }
    if(!S.ready&&age>45000&&!S.slow){S.slow=1;var m=q1(".n")||q1(".m");if(m)m.insertAdjacentHTML("afterend",'<button type="button" class="l" data-reload>This takes longer than it should. Tap to load it again.</button>')}
  }
  W.LC159={version:"9.132.2",on:function(){return!!el},state:function(){return{kind:S.kind,u:S.u,site:S.site,sent:S.sent,typed:S.typed}},close:close,
    /* LC140: the app runs. h.claim(u, site) starts the review, h.type(text) looks a name up while it is typed */
    ready:function(h){S.hook=h||null;S.ready=Date.now();if(S.demo&&h&&h.demo){var dm=S.demo;S.demo=0;S.t1=Date.now();h.demo(dm);return}if(S.sent&&!S.fresh&&h&&h.claim){h.claim(S.u,S.site);return}if(el&&S.kind==="box"&&!q1("[data-more]")){var n=q1(".n");if(n)n.insertAdjacentHTML("afterend",MORE);var i=q1("input");if(i&&i.value&&h&&h.type)try{h.type(i.value)}catch(e){}}tick()},
    fail:function(msg,v){if(el)box(v==null?S.u:v,msg)},_t:{name:name,kind:kind}};
  S.kind=kind();if(!S.kind)return;
  try{
    var st=D.createElement("style");st.id="lc159-css";st.textContent=CSS;(D.head||D.documentElement).appendChild(st);
    el=D.createElement("div");el.id="lc159";el.setAttribute("data-lc117-skip","");el.innerHTML='<div class="b"></div>';
    if(S.kind!=="load"){el.setAttribute("role","dialog");el.setAttribute("aria-modal","true");el.setAttribute("aria-label","Kyenzo, chess coach")}
    if(S.kind==="box")paint(boxHTML("",""));else if(S.kind==="busy"){if(S.demo){S.u="Kyenzo";S.sent=true;paint(busyHTML("Opening one of my own lost games…","From when I played at about your rating."))}else busy();warmUp()}else paint('<img src="icons/icon-192.png" alt="" width="64" height="64"><p role="status">Loading your training…</p><div class="bar" aria-hidden="true"><i></i></div>',"is-load");
    (D.body||D.documentElement).appendChild(el);
    el.addEventListener("submit",function(e){e.preventDefault();submit()});
    el.addEventListener("input",function(e){S.typed=true;var t=q1("[data-two]");if(t)t.innerHTML="";var er=q1(".e");if(er)er.textContent="";if(S.hook&&S.hook.type)try{S.hook.type(e.target.value)}catch(x){}});
    el.addEventListener("focusin",function(e){if(e.target&&e.target.tagName==="INPUT")warmUp()});
    el.addEventListener("click",function(e){var t=e.target;if(!t||!t.closest)return;
      var s=t.closest("[data-s]");if(s&&S.both){start(S.both,s.getAttribute("data-s"));return}
      if(t.closest("[data-more]")){close();return}
      if(t.closest("[data-demo]")){var ls=q1("[data-ls]");if(ls)ls.innerHTML='<p class="dq">No problem. About what rating do you play at? A guess is fine.</p><div class="ch">'+[[400,"Under 500"],[700,"700"],[1000,"1000"],[1300,"1300"],[1600,"1600"],[1900,"1800+"]].map(function(r){return'<button type="button" data-rate="'+r[0]+'">'+r[1]+"</button>"}).join("")+"</div>";return}
      var rt=t.closest("[data-rate]");if(rt&&S.hook&&S.hook.demo){S.u="Kyenzo";S.site="";S.kind="busy";S.sent=true;S.t1=Date.now();paint(busyHTML("Opening one of my own lost games…","From when I played at about your rating."));warmUp();S.hook.demo(+rt.getAttribute("data-rate"));return}
      if(t.closest("[data-reload]"))L.reload()});
    S.iv=setInterval(tick,150);
  }catch(e){try{close()}catch(x){}}
})();
/*@@end lc159*/
