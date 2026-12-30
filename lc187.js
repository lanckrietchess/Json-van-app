/*@@module lc187*/
const LC187=(()=>{
  "use strict";
  /* LC187 (9.134.0, asked by Kyenzo on 26 Dec 2026: "ze moeten al een resultaat hebben van je gratis dingen ... van elke struggle wil ik een soort sample ... zorg
     dan dat ik alle linken kan terugvinden en gebruiken"). The free lessons themselves are a light page of their own: learn.html, data/learn/*.json, made and
     checked by tools/learn_build.py. This module is what the app does with them:
       #lesson-links   one card per struggle with the message and the link to copy (also for a partner, with his own code), what they did with it, the four
                       messages after a review (day 1, 3, 7, 14), and whether this phone rings
       in a chat       "Free lesson" next to the quick replies of the Social Media Manager: the message with that person's own link
       for a player    the lesson he just did becomes the first line of his chat with Kyenzo (lc187_attach); after his own message the app asks once if it may
                       ring when Kyenzo answers (LC166)
     Server: sql/20270101100000_lc187_free_lessons.sql, functions/push. Suites: python tests/run.py r9137, python3 tests/lc187_sql.test.py. */
  const VERSION="9.134.0",ROUTE="lesson-links",W=typeof window!=="undefined"?window:{},D=typeof document!=="undefined"?document:null;
  const Q=(s,r)=>(r||D).querySelector(s),QA=(s,r)=>Array.from((r||D).querySelectorAll(s));
  const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const ic=n=>'<i class="fa-solid fa-'+n+'" aria-hidden="true"></i>';
  const route=()=>String(location.hash||"").replace(/^#/,"").split(/[?&\/]/)[0].toLowerCase()||"home";
  const say=(t,k)=>{try{toast(t,k||"good")}catch(e){}};
  const rd=k=>{try{return JSON.parse(localStorage.getItem(k)||"null")}catch(e){return null}},wr=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
  const SITE=()=>W.__lcSite||"https://lanckrietchess.com";
  const owner=()=>{try{return !!((typeof LC49!=="undefined"&&LC49.owner())||Admin.active)}catch(e){return false}};
  const partner=()=>{try{const m=typeof LC151!=="undefined"&&LC151.isPartner()&&LC151._t.me();return m&&m.partner&&m.partner.slug?m.partner.slug:""}catch(e){return""}};
  const conf=()=>{try{const c=CONFIG.features.supabase;return/^https:\/\//.test(c.url||"")&&c.anonKey?{u:String(c.url).replace(/\/+$/,""),k:c.anonKey}:null}catch(e){return null}};
  async function rpc(fn,args,anon){const c=conf();if(!c)return null;let t="";if(!anon){try{t=await LC26.sync.token()||""}catch(e){}if(!t)return null}
    try{const r=await fetch(c.u+"/rest/v1/rpc/"+fn,{method:"POST",credentials:"omit",headers:{"Content-Type":"application/json",apikey:c.k,Authorization:"Bearer "+(t||c.k)},body:JSON.stringify(args||{})});return r.ok?await r.json():null}catch(e){return null}}

  /* the lessons: what somebody says, and the message that goes with the link ({link}). The same words as _lc187_msgs_cfg on the server */
  const KINDS=[
    {k:"think",t:"Think before you move",says:"I keep blundering · I miss things · I play too fast",m:"Most games are lost on a move you didn't look at. I made a short lesson about how I think on every move, with three positions at the end. 5 minutes, free: {link}"},
    {k:"openings",t:"One picture, three openings",says:"I forget my openings · I don't know any theory",m:"I never learned openings by heart. I learned one picture, and I use it with both colours. Here I show it to you and you build it yourself. 5 minutes, free: {link}"},
    {k:"plans",t:"What to do when nothing happens",says:"I have no plan · I don't know what to do in the middlegame",m:"When nothing happens on the board I ask myself two questions. Here I show you which ones, and then you find three plans yourself. 5 minutes, free: {link}"},
    {k:"endgames",t:"Endgames without counting",says:"I throw away winning positions · I'm bad at endgames",m:"I don't count in endgames, I use three pictures. Here you learn them, and then you win three endgames from my own games. 6 minutes, free: {link}"},
    {k:"review",t:"Review a lost game in 3 questions",says:"I don't know why I lose · I keep making the same mistakes",m:"Here I show you how I review a lost game with three questions, on games I lost myself. After that you can do it with your own. 5 minutes, free: {link}"},
    {k:"time",t:"A whole training in 5 minutes",says:"I have no time · I can’t focus · Work, school, exams",m:"Then you need short sessions that hit the right thing. I made one for you: one mistake, one opening and one endgame. It takes 5 minutes, free: {link}"}];
  const linkOf=(k,code)=>SITE()+"/learn/"+k+(code?"?src="+encodeURIComponent(code):"");
  const msgOf=(k,m,code)=>String(m||KINDS.find(x=>x.k===k).m).replace("{link}",linkOf(k,code));

  /* ================= the page with the links ================= */
  let ST=null,MSGS=null,WS="",LOAD=0;
  const code=()=>owner()?"":partner();
  const num=k=>{const s=ST&&ST.ok&&ST.kinds&&ST.kinds[k];if(!owner())return"";if(!ST)return'<p class="small muted">'+ic("spinner fa-spin")+" Loading…</p>";if(!s)return'<p class="small muted">Nobody opened it yet.</p>';
    return'<p class="small lc187-n"><b>'+s.opened+"</b> opened, <b>"+s.finished+"</b> finished"+(s.mins?" (about "+s.mins+" min)":"")+", <b>"+s.named+"</b> gave their username, <b>"+s.review+"</b> saw their own mistake"+(s.paid?", <b>"+s.paid+"</b> bought":"")+".</p>"};
  function card(x){const m=msgOf(x.k,MSGS&&MSGS[x.k],code());
    return'<section class="panel pad lc185-s lc187-c" data-lc187-c="'+x.k+'"><h2>'+E(x.t)+'</h2><p class="small muted">'+ic("quote-left")+" "+E(x.says)+'</p><textarea class="input" rows="4" data-lc187-m="'+x.k+'" aria-label="Message for the lesson '+E(x.t)+'">'+E(m)+'</textarea><div class="btn-row"><button type="button" class="btn btn-primary" data-lc187-copy="'+x.k+'">'+ic("copy")+' Copy the message</button><button type="button" class="btn btn-ghost" data-lc187-link="'+x.k+'">'+ic("link")+' Only the link</button><a class="btn btn-quiet" href="/learn/'+x.k+'?lc94=0" target="_blank" rel="noopener">Try it</a></div>'+num(x.k)+"</section>"}
  function phoneHTML(){
    if(typeof LC166==="undefined")return"";const on=LC166.on();
    return'<section class="panel pad lc185-s" data-lc187-phone><h2>'+ic("bell")+" On your phone</h2><p>"+(on?"This device rings at every sale, when somebody writes, finishes a lesson or says yes without paying, and once a day when messages wait for you.":"This device does not ring yet. Switch it on in the installed app on your phone, then you hear every sale, and when somebody writes, finishes a lesson or says yes without paying.")+"</p>"+(on?"":'<div class="btn-row"><button type="button" class="btn btn-primary" data-lc187-ring>'+ic("bell")+" Ring on this device</button></div>")
      +(ST&&ST.ok?'<p class="small muted">Devices of yours that ring: '+(ST.push||0)+". Players who asked for a message on their phone: "+(ST.push_players||0)+".</p>":"")+"</section>"}
  const DAYS=[["1","Day 1: the position from their own game"],["2","Day 3: the result of your best friend"],["3","Day 7: the lesson for their weakest point"],["4","Day 14: the last one"]];
  function followHTML(){
    if(!owner()||!ST||!ST.ok)return"";const c=ST.cfg||{},f=ST.follow||[],row=n=>f.find(x=>+x.n===+n)||{};
    return'<section class="panel pad lc185-s"><h2>'+ic("calendar-day")+" After their review</h2><p>Somebody who saw his own mistake and did not buy gets four messages: in the app by itself, and for a chat on Instagram, Messenger or TikTok as a draft that you send. Nobody gets one after a no, after buying, or in the middle of a conversation.</p>"
      +'<ul class="lc187-f">'+DAYS.map(d=>{const r=row(d[0]);return"<li><b>"+d[1]+"</b><small>"+(r.sent?r.app+" in the app, "+r.drafts+" drafts"+(+r.back?", "+r.back+" wrote back":""):"nobody yet")+"</small></li>"}).join("")+"</ul>"
      +'<details><summary>Change the messages</summary><form data-lc187-cfg><label class="lc187-sw"><input type="checkbox" name="on"'+(c.on!==false?" checked":"")+"> Send them</label>"
      +'<label class="lc187-sw"><input type="checkbox" name="draft_on"'+(c.draft_on!==false?" checked":"")+"> Also write a draft for my chats</label>"
      +DAYS.map(d=>'<fieldset><legend>'+d[1]+'</legend><label>In the app<textarea class="input" name="a'+d[0]+'" rows="3" maxlength="700">'+E(c["a"+d[0]]||"")+'</textarea></label><label>In your chat<textarea class="input" name="m'+d[0]+'" rows="3" maxlength="700">'+E(c["m"+d[0]]||"")+"</textarea></label></fieldset>").join("")
      +'<p class="small muted">{name} = their first name, {app_link} = their own link to the app, {learn_link} = the lesson that fits. Empty = the text of the app.</p><button class="btn btn-primary" type="submit">Save</button></form></details></section>'}
  function lastHTML(){
    if(!owner()||!ST||!ST.ok||!(ST.last||[]).length)return"";const T=Object.fromEntries(KINDS.map(x=>[x.k,x.t]));
    return'<section class="panel pad lc185-s"><h2>Who did a lesson</h2><ul class="lc185-log">'+ST.last.map(x=>"<li><div><b>"+E(x.who==="Somebody"?"Somebody without a name":x.who)+"</b><small>"+E(T[x.kind]||x.kind)+" · "+E(new Date(x.at).toLocaleDateString("en-GB",{day:"numeric",month:"short"}))+"</small></div><em class=\""+(x.done?"is-on":"")+'">'+(x.done?ic("circle-check")+" "+E(x.after||"Finished"):x.steps?"Step "+(x.step+1)+" of "+x.steps:"Opened")+(x.named?" · gave a username":"")+"</em></li>").join("")+"</ul></section>"}
  function html(){
    if(!owner()&&!partner())return'<div class="panel pad"><h1>Free lessons</h1><p>This page is for Kyenzo and his business partners. Sign in with your own account first.</p></div>';
    let nl="";try{nl=LC185._t.appMsg(SITE()+"/l/"+(code()||"dm1"))}catch(e){}
    return'<div class="lc185-page lc187-page"><header><h1>Free lessons</h1><p class="muted">Send the one that fits what they say. In five minutes they can do something they could not do before, and then they want to see it in their own games.</p></header>'
      +(owner()&&typeof LC203!=="undefined"?LC203.ownerHTML():"")
      +KINDS.map(card).join("")
      +(nl?'<section class="panel pad lc185-s" data-lc187-c="none"><h2>They don’t know what goes wrong</h2><p class="small muted">'+ic("quote-left")+' No idea · I just lose</p><textarea class="input" rows="4" data-lc187-m="none" aria-label="Message for the free review">'+E(nl)+'</textarea><div class="btn-row"><button type="button" class="btn btn-primary" data-lc187-copy="none">'+ic("copy")+' Copy the message</button><a class="btn btn-quiet" href="#review-link">More about this link</a></div></section>':"")
      +'<section class="panel pad lc185-s"><h2>'+ic("route")+' What happens after a lesson</h2><ol class="lc185-see"><li>They see what they could do before and what they can do now.</li><li>They give their chess a number, say where they want to be, and you ask if they want to invest in it.</li><li>A yes: their first month of Pro, on the same page. A no: their username, the move that lost their last game, and their training schedule.</li></ol><p class="small muted">In a chat of the Social Media Manager, “Free lesson” makes the link with their own name in it. Then you also see how far they came, and your next message is written when they finish.</p></section>'
      +(owner()?phoneHTML():"")+followHTML()+(typeof LC188!=="undefined"?LC188.textsHTML():"")+lastHTML()+"</div>";
  }
  function fit(){QA("[data-lc187-m]").forEach(t=>{t.style.height="auto";t.style.height=Math.min(420,t.scrollHeight+4)+"px"})}
  function mount(v){v.innerHTML=html();fit();load().catch(()=>{})}
  async function load(){
    if(!owner()||LOAD)return;LOAD=1;
    try{const s=await rpc("lc187_stats",{p_days:30});ST=s&&s.ok?s:{ok:false};if(ST.ok){WS=s.ws||"";MSGS=s.msgs||{}}
      if(route()===ROUTE){const v=Q("#view"),a=D.activeElement;if(v&&!(a&&a.matches&&a.matches("textarea,input")&&v.contains(a))){const y=W.scrollY;v.innerHTML=html();fit();W.scrollTo(0,y)}}
    }finally{LOAD=0}
  }
  async function copy(t,ok){try{await navigator.clipboard.writeText(t);say(ok)}catch(e){try{prompt("Copy this:",t)}catch(x){}}}

  /* ================= in the links hub, and in a chat of the Social Media Manager ================= */
  function hubHTML(){return'<div class="lc185-hub" data-lc187-hub><b>'+ic("graduation-cap")+' A free lesson for what they say</b><p class="small muted">Blunders, openings, plans, endgames, reviewing or no time: five minutes, a result, and then their own game.</p><div class="lc187-row">'+KINDS.map(x=>'<button type="button" class="btn btn-ghost btn-sm" data-lc187-copy="'+x.k+'" title="Copy the message with the link">'+ic("copy")+" "+E({think:"Blunders",openings:"Openings",plans:"No plan",endgames:"Endgames",review:"Why I lose",time:"No time"}[x.k])+"</button>").join("")+'</div><a class="btn btn-quiet btn-sm" href="#'+ROUTE+'">All lessons and numbers</a></div>'}
  const chatHTML=(l,ws)=>'<select data-lc187-chat="'+E(l.id)+'" data-ws="'+E(ws||"")+'" aria-label="Free lesson"><option value="">Free lesson…</option>'+KINDS.map(x=>'<option value="'+x.k+'">'+E({think:"Blunders, playing too fast",openings:"Openings",plans:"No plan",endgames:"Endgames",review:"Why do I lose?",time:"No time, no focus"}[x.k])+"</option>").join("")+"</select>";
  async function chatPick(s){
    const c=s.closest("[data-lc122-compose]"),ta=c&&Q("textarea",c),k=s.value,id=s.getAttribute("data-lc187-chat");if(!k||!ta)return;s.disabled=true;
    const r=await rpc("smm_learn_link",{p_ws:s.getAttribute("data-ws"),p_lead:id,p_kind:k});s.disabled=false;s.value="";
    if(!r||!r.ok){say("The link could not be made. Try again.","bad");return}
    ta.value=(ta.value.trim()?ta.value.replace(/\s+$/,"")+"\n":"")+r.message;ta.dispatchEvent(new Event("input",{bubbles:true}));ta.focus();say("The message with their own link is in the box. Read it, then send.")
  }

  /* ================= for a player ================= */
  /* the result of a lesson goes along into his chat: once per chat and per set of finished lessons */
  let AT="";
  async function attach(){
    const s=rd("lc187"),inv=rd("lc126-inv"),t=inv&&(typeof inv==="object"?inv.t:inv);if(!s||s.v!==1||!s.r||!t)return false;
    const done=Object.keys(s.r).filter(k=>s.r[k]&&s.r[k].run),key=t+"|"+done.map(k=>k+(s.r[k].done?1:0)).join(",");if(!done.length||s.att===key||AT===key)return false;AT=key;
    const r=await rpc("lc187_attach",{p_device:(()=>{try{return deviceId()}catch(e){return""}})(),p_token:t},true);if(!r||!r.ok)return false;
    const n=rd("lc187")||s;n.att=key;wr("lc187",n);if(r.lines)try{LC129._t.refresh()}catch(e){}return true;
  }
  /* after his own message: may the phone ring when Kyenzo answers? One card, under the chat box, and LC166 remembers a no */
  function askDM(){
    if(typeof LC166==="undefined"||!LC166.askDM)return;const r=route();if(r!=="dm"&&r!=="coach-chat")return;
    const mine=QA("#view .lc129-m.is-me:not(.is-import),#view .lc72-msg.is-me:not(.is-import)");if(!mine.length)return;
    const f=Q("#view .lc129-page form,#view [data-lc72-chat] form");LC166.askDM(f||mine[mine.length-1],f?"beforebegin":"afterend").then(ok=>{const l=ok&&Q("[data-lc129-list]");if(l)l.scrollTop=l.scrollHeight});
  }

  /* ================= doing ================= */
  function onClick(e){
    const t=e.target;if(!t||!t.closest)return;let b;
    if(b=t.closest("[data-lc187-copy]")){const k=b.getAttribute("data-lc187-copy"),ta=Q('[data-lc187-m="'+k+'"]');copy(ta?ta.value:msgOf(k,MSGS&&MSGS[k],code()),"Copied. Paste it in the chat.");
      if(ta&&k!=="none"&&owner()&&WS&&ta.value.indexOf(linkOf(k,code()))>=0){const v=ta.value.replace(linkOf(k,code()),"{link}"),x=KINDS.find(y=>y.k===k);if(v!==(MSGS&&MSGS[k]||x.m)){MSGS=Object.assign({},MSGS,{[k]:v===x.m?"":v});rpc("smm_learn_msgs_save",{p_ws:WS,p:MSGS})}}return}
    if(b=t.closest("[data-lc187-link]")){copy(linkOf(b.getAttribute("data-lc187-link"),code()),"Link copied.");return}
    if(b=t.closest("[data-lc187-ring]")){b.disabled=true;LC166.turnOn().then(()=>{b.disabled=false;const p=Q("[data-lc187-phone]");if(p)p.outerHTML=phoneHTML();else{const h=Q("[data-lc187-bar]");if(h&&LC166.on())h.remove()}}).catch(()=>{b.disabled=false});return}
    if(t.closest("[data-lc187-barx]")){try{sessionStorage.setItem("lc187-bar","1")}catch(x){}const h=Q("[data-lc187-bar]");if(h)h.remove()}
  }
  function onChange(e){const t=e.target;if(t&&t.matches&&t.matches("[data-lc187-chat]"))chatPick(t)}
  function onInput(e){const t=e.target;if(t&&t.matches&&t.matches("[data-lc187-m]")){t.style.height="auto";t.style.height=Math.min(420,t.scrollHeight+4)+"px"}}
  async function onSubmit(e){const f=e.target;if(!f||!f.matches||!f.matches("[data-lc187-cfg]"))return;e.preventDefault();
    const p={on:f.elements.on.checked,draft_on:f.elements.draft_on.checked},c=(ST&&ST.cfg)||{};DAYS.forEach(d=>["a","m"].forEach(x=>{const n=x+d[0],v=f.elements[n].value.trim();p[n]=v}));
    const r=await rpc("lc187_cfg_save",{p:p});if(r&&r.ok){if(ST)ST.cfg=r.cfg;say("Saved.")}else say(r&&r.error==="too_long"?"One text is too long.":"Not saved. Try again.","bad")}
  /* the owner's inbox on a phone that does not ring: one line on top, until he switches it on or closes it for this visit */
  function bar(){
    if(route()!=="smm"||!owner()||typeof LC166==="undefined"||LC166.on()||Q("[data-lc187-bar]"))return;try{if(sessionStorage.getItem("lc187-bar")||!("Notification"in W)||Notification.permission==="denied")return}catch(e){return}
    const v=Q("#view");if(!v||!v.firstElementChild)return;v.insertAdjacentHTML("afterbegin",'<div class="lc187-bar" data-lc187-bar>'+ic("bell")+'<span>This device does not ring when somebody writes to you.</span><button type="button" class="btn btn-primary btn-sm" data-lc187-ring>Switch it on</button><button type="button" class="lc187-x" data-lc187-barx aria-label="Close">×</button></div>')}
  function css(){if(Q("#lc187-css"))return;const s=D.createElement("style");s.id="lc187-css";
    s.textContent=".lc187-row{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0}.lc187-n{margin:6px 0 0;color:#cbd5e1}.lc187-c h2{margin-bottom:2px}.lc187-f{list-style:none;margin:0;padding:0;display:grid;gap:8px}.lc187-f li{display:flex;flex-wrap:wrap;justify-content:space-between;gap:2px 12px;border-top:1px solid #334155;padding-top:8px}.lc187-f small{color:#94a3b8}"
      +"[data-lc187-cfg]{display:grid;gap:12px;margin-top:12px}[data-lc187-cfg] fieldset{border:1px solid #334155;border-radius:14px;padding:10px 14px;display:grid;gap:8px}[data-lc187-cfg] legend{font-weight:700;padding:0 6px}[data-lc187-cfg] label{display:grid;gap:4px;font-size:.9rem;color:#cbd5e1}.lc187-sw{display:flex!important;align-items:center;gap:10px!important;min-height:44px;color:#e2e8f0!important}.lc187-sw input{width:20px;height:20px;flex:none}"
      +".lc187-bar{display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin:0 0 12px;padding:10px 12px;border-radius:14px;border:1px solid rgba(56,189,248,.45);background:#10233b}.lc187-bar span{flex:1 1 200px}.lc187-x{min-width:44px;min-height:44px;background:none;border:0;color:#94a3b8;font-size:20px}";
    D.head.appendChild(s)}
  function init(){try{css();
      if(typeof MOUNT!=="undefined")MOUNT[ROUTE]=v=>{mount(v)};if(typeof DOC_TITLES!=="undefined")DOC_TITLES[ROUTE]="Free lessons";
      try{const lv=LC26.levels,o=lv.minLevel;lv.minLevel=r=>r===ROUTE?1:o(r)}catch(e){}
      try{const it=Nav5._t.BIZ.sections[0].items;if(!it.some(x=>x.href==="#"+ROUTE)){const i=it.findIndex(x=>x.href==="#review-link");it.splice(i<0?it.length:i,0,{href:"#"+ROUTE,icon:"graduation-cap",label:"Free lessons",note:"One per struggle: the message and the link to send",when:()=>owner()||!!partner()})}}catch(e){}
      D.addEventListener("click",onClick);D.addEventListener("change",onChange);D.addEventListener("input",onInput);D.addEventListener("submit",onSubmit);
      setTimeout(()=>{attach().catch(()=>{})},2500)}catch(e){console.error("lc187",e)}}
  let T=0;
  function afterRender(){const r=route();clearInterval(T);
    if(r==="dm"||r==="coach-chat"||r==="system"){setTimeout(()=>{attach().catch(()=>{})},1200)}
    if(r==="dm"||r==="coach-chat"){let n=0;T=setInterval(()=>{if(++n>200||route()!==r){clearInterval(T);return}askDM()},3000)}
    if(r==="smm")setTimeout(bar,900)}
  return{init:init,afterRender:afterRender,version:VERSION,hubHTML:hubHTML,chatHTML:chatHTML,_t:{KINDS:KINDS,linkOf:linkOf,msgOf:msgOf,attach:attach,html:html,state:()=>ST}};
})();
if(typeof module!=="undefined")module.exports=LC187;
/*@@end lc187*/
