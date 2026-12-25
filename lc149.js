/*@@module lc149*/
const LC149=(()=>{
  "use strict";
  /* LC149 (build 9.114.0, asked by Kyenzo on 18 Dec 2026): the Move of the day and friend requests.
     1. Move of the day (Home, every player): one move a STUDENT found (lc149_motd_get, the same move for everyone per UTC day).
        Kyenzo picks it in the Creator Studio (Student moment > "⭐ Move of the day"), otherwise the server takes a brilliant,
        then a great move that Stockfish confirmed (the Studio, or "Check student moves" on Home for the owner); never an unchecked one. The name is shown only when the student allows it and only with a
        confirmed great / brilliant move; otherwise "a student rated N". A mistake is never a Move of the day.
     2. Friend requests (on top of #friends, above the older friend codes): send from the Move of the day (only when the name is shown) and from a member's page; accept /
        decline, message a friend (the community's direct messages), remove; "Let people send me friend requests" on / off.
        Brakes on the server: 20 a day per sender, 10 new a day per receiver, 30 waiting at most, a "no" holds 30 days. New
        requests come as ONE line in the bell ("3 people want to be your friend"), never one ping each.
     3. For the Creator Studio (LC79): classify(id, cls) stores what the scan saw (great / brilliant / good / bad), setMotd(id). */
  const VERSION="9.114.0",W=window,D=document;
  const Q=(s,r)=>(r||D).querySelector(s);
  const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const ic=n=>'<i class="fa-solid fa-'+n+'" aria-hidden="true"></i>';
  const ls={get(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
  const K="lc149",st=()=>ls.get(K,{})||{},put=o=>{const s=Object.assign(st(),o);ls.set(K,s);return s};
  const route=()=>String(location.hash||"").replace(/^#/,"").split("?")[0].toLowerCase()||"home";
  /* 9.119.0: the daily cards also show in the "Today" block on top of the community (LC153), the page the app opens on */
  const dailyHost=()=>{const r=route();if(r==="home")return Q("#view");if(r==="community"){try{return window.__lcDailyHost?window.__lcDailyHost():null}catch(e){return null}}return null};
  const utc=()=>new Date().toISOString().slice(0,10);
  const toast2=(t,k)=>{try{toast(t,k||"good")}catch(e){}};
  const sess=()=>{try{return LC26.sync.session()}catch(e){return null}};
  const signed=()=>{const s=sess();return !!(s&&(s.access_token||s.user))};
  function endpoint(){let u="",k="";try{const c=CONFIG.features.supabase;u=c.url;k=c.anonKey}catch(e){}return/^https:\/\//.test(u||"")&&k?{u:String(u).replace(/\/+$/,""),k:k}:null}
  async function anon(fn,args){const ep=endpoint();if(!ep)return null;
    try{const r=await fetch(ep.u+"/rest/v1/rpc/"+fn,{method:"POST",credentials:"omit",headers:{"Content-Type":"application/json",apikey:ep.k,Authorization:"Bearer "+ep.k},body:JSON.stringify(args||{})});return r.ok?await r.json():null}catch(e){return null}}
  async function rpc(fn,args){try{const t=await LC26.sync.token();if(!t)return null;const r=await LC26.sync.http("/rest/v1/rpc/"+fn,{method:"POST",headers:{Authorization:"Bearer "+t},body:JSON.stringify(args||{})});return r&&r.data}catch(e){return null}}
  const xp=n=>{try{if(typeof V6!=="undefined"&&V6.addXp)V6.addXp("think",n,{noBench:true,noFw:true})}catch(e){}};
  const ERR={auth:"Sign in first.",closed:"This player does not take friend requests.",busy:"This player has many requests right now. Try again tomorrow.",
    slow_down:"That is enough requests for today. Try again tomorrow.",declined:"This player said no for now.",anonymous:"This player stays anonymous.",no_account:"This player has no account yet.",bad_input:"That did not work."};

  /* ---------------- 1. the Creator Studio side ---------------- */
  async function classify(id,cls){
    const r=await rpc("lc149_moment_set",{p_id:+id,p_cls:cls});
    try{const p=typeof LC79!=="undefined"&&LC79.posState?LC79.posState().pz:null;if(p&&p.stid===+id){p.cls=cls;p.stName=r&&r.name||"";p.stNameOk=!!(r&&r.name)}}catch(e){}
    return r;
  }
  async function setMotd(id,cls){return await rpc("lc149_motd_set",{p_moment:+id,p_cls:cls||""})}
  /* Kyenzo's "Check student moves": Stockfish on his device runs the same instructive check as the Studio over the student moves
     nobody checked yet; great / brilliant / good is stored, a move that is not counter-intuitive is hidden. Only checked
     great or brilliant moves can become the automatic Move of the day. */
  let CHK=null;
  async function checkMoves(max,onTick){
    if(CHK)return CHK;if(!owner())return{ok:false,error:"owner"};
    if(typeof LC103==="undefined"||!LC103.scan||!LC103._t||!LC103._t.instructive)return{ok:false,error:"no_scan"};
    CHK=(async()=>{const r=await rpc("lc149_unchecked",{p_limit:+max||8});if(!r||!r.ok)return{ok:false,error:r&&r.error||"no answer"};
      const it=r.items||[];let great=0,good=0,hid=0;
      for(let k=0;k<it.length;k++){const x=it[k];if(onTick)try{onTick(k,it.length)}catch(e){}
        let cls="";try{const cur=await LC103.scan(x.pgn,{depth:"deep",side:x.color==="b"?"b":"w",only:[+x.ply]});
          const m=(cur&&cur.moments||[]).find(j=>(j.i===+x.ply||j.i===+x.ply-1)&&(!j.color||j.color===x.color)&&!/blunder|mistake|inaccuracy/.test((j.types||[]).join(" "))&&LC103._t.instructive(j).ok);
          if(m){const ty=(m.types||[]).join(" ");cls=/brilliant/.test(ty)?"brilliant":/great/.test(ty)?"great":"good"}}catch(e){if(/stopped|engine|Stockfish/.test(String(e&&e.message)))break;continue}
        if(cls){await classify(x.id,cls);if(cls==="good")good++;else great++}else{await rpc("lc147_mark",{p_id:+x.id,p_what:"hide"});hid++}}
      return{ok:true,done:it.length,great:great,good:good,hidden:hid,waiting:Math.max(0,(+r.waiting||0)-it.length)}})();
    try{return await CHK}finally{CHK=null}
  }
  const owner=()=>{try{return !!((typeof LC49!=="undefined"&&LC49.owner())||Admin.active)}catch(e){return false}};

  /* ---------------- 2. the Move of the day ---------------- */
  let MOTD=null,MOTDAT=0;
  async function motd(force){
    const c=st().motd;
    if(!force&&c&&c.day===utc()&&Date.now()-(c.at||0)<36e5)return c.d;
    if(!force&&MOTD&&Date.now()-MOTDAT<6e4)return MOTD;
    let r=signed()?await rpc("lc149_motd_get",{}):null;if(!r)r=await anon("lc149_motd_get",{});
    if(r&&r.ok){MOTD=r;MOTDAT=Date.now();put({motd:{day:utc(),at:Date.now(),d:r}})}
    return r;
  }
  function credit(m){
    const who=m.name?'<b>'+E(m.name)+'</b>':"a Lanckriet Chess student";
    return (m.cls==="brilliant"?"A brilliant move":m.cls==="great"?"A great move":"A strong move")+" found by "+who+(m.rating?" (rated "+m.rating+")":"")+"."}
  function thumb(fen){try{return LC126._t.boardSvg({fen:fen,flip:String(fen).split(" ")[1]==="b",size:120})}catch(e){return""}}
  async function paintHome(){
    const v=dailyHost();if(!v)return;
    const m=await motd(false);let box=Q("[data-lc149-motd]",v);
    const own=owner()?'<p class="lc149-own small" data-lc149-own>'+(CHK?"Checking student moves with Stockfish…":'<button type="button" class="lc149-link" data-lc149-check>'+ic("magnifying-glass-chart")+" Kyenzo: check 8 student moves for the Move of the day</button>")+"</p>":"";
    if(!m||!m.ok||m.empty||!m.fen){
      if(!own){if(box)box.remove();return}
      const h0='<div class="lc149-card lc149-empty"><span><b>'+ic("star")+' Move of the day</b><small>No checked great or brilliant student move yet. Only moves Stockfish confirmed on your device are shown.</small>'+own+"</span></div>";
      if(!box){box=D.createElement("section");box.className="lc149-home";box.setAttribute("data-lc149-motd","");const after=Q("[data-lc148-home]",v)||Q("[data-lc88]",v)||Q(".lc88",v);if(after&&after.parentNode===v)after.after(box);else v.prepend(box)}
      if(box.innerHTML!==h0)box.innerHTML=h0;return}
    const done=(st().solved||{})[m.day];
    const h='<div class="lc149-card"><span class="lc149-th">'+thumb(m.fen)+'</span><span><b>'+ic("star")+" Move of the day"+(done?": solved ✓":"")+'</b><small>'+(done?credit(m):"Find the move a student found. "+(String(m.fen).split(" ")[1]==="b"?"Black":"White")+" to play.")+'</small>'
      +'<span class="lc149-row"><button type="button" class="btn '+(done?"btn-ghost":"btn-primary")+' btn-sm" data-lc149-motd-open>'+ic(done?"eye":"chess-knight")+(done?" See it again":" Find it")+'</button>'
      +(done&&m.can_friend&&!m.mine?'<button type="button" class="btn btn-ghost btn-sm" data-lc149-motd-friend>'+ic("user-plus")+" Add "+E(m.name)+"</button>":"")+"</span>"+own+"</span></div>";
    if(!box){box=D.createElement("section");box.className="lc149-home";box.setAttribute("data-lc149-motd","");
      const after=Q("[data-lc148-home]",v)||Q("[data-lc88]",v)||Q(".lc88",v);if(after&&after.parentNode===v)after.after(box);else v.prepend(box)}
    if(box.innerHTML!==h)box.innerHTML=h;
  }
  function solveMotd(){
    const m=MOTD||(st().motd||{}).d;if(!m||!m.fen||typeof openSheet!=="function"||typeof LC126==="undefined"||!LC126.board)return;
    const side=String(m.fen).split(" ")[1]==="b"?"b":"w";let tries=0;
    const done=()=>{const s=Object.assign({},st().solved||{});const first=!s[m.day];s[m.day]=1;put({solved:s});if(first)xp(10);paintHome();return first};
    const after=()=>'<p class="small">'+credit(m)+(m.mine?" That is your move: well played.":"")+'</p>'
      +(m.can_friend&&!m.mine?'<div class="btn-row"><button type="button" class="btn btn-ghost btn-sm" data-lc149-motd-friend>'+ic("user-plus")+" Add "+E(m.name)+" as a friend</button></div>":"");
    const sh=openSheet({title:"Move of the day",cls:"lc149-sheet",noFocus:true,html:'<p class="small">A student found this move in a real game'+(m.opening?" ("+E(m.opening)+")":"")+". "+(side==="w"?"White":"Black")+' to play: what did they play?</p><div class="lc149-board" data-lc149-board></div><p class="lc149-msg" data-lc149-msg aria-live="polite"></p><div data-lc149-after></div>'});
    const el=sh&&sh.el;if(!el)return;const host=Q("[data-lc149-board]",el),msg=Q("[data-lc149-msg]",el),aft=Q("[data-lc149-after]",el);
    if((st().solved||{})[m.day]){msg.innerHTML="The move was <b>"+E(m.san)+"</b>.";aft.innerHTML=after()}
    LC126.board(host,m.fen,{side:side,flip:side==="b",onMove(x){
      if(x.san===m.san||x.san.replace(/[+#]/g,"")===String(m.san).replace(/[+#]/g,"")){const first=done();msg.innerHTML="<b>"+ic("check")+" Yes: "+E(m.san)+".</b>"+(first?" +10 XP.":"");aft.innerHTML=after();return true}
      tries++;if(tries>=3){done();msg.innerHTML="The move was <b>"+E(m.san)+"</b>. Play it on the board and see why it works.";aft.innerHTML=after()}else msg.innerHTML="Not this one. "+(3-tries)+" more "+(3-tries===1?"try.":"tries.");
      return false}});
  }
  async function friendMotd(btn){
    const m=MOTD||(st().motd||{}).d;if(!m)return;
    if(!signed()){toast2("Sign in first: friends live on your account.","bad");return}
    if(btn)btn.disabled=true;const r=await rpc("lc149_friend_request_motd",{p_day:m.day});
    if(r&&r.ok){toast2(r.status==="friends"?"You are friends now.":"Friend request sent to "+(m.name||"this player")+".");if(btn){btn.textContent=r.status==="friends"?"✓ Friends":"✓ Request sent"}}
    else{toast2(ERR[r&&r.error]||"That did not work.","bad");if(btn)btn.disabled=false}
  }

  /* ---------------- 3. friends ---------------- */
  /* #friends already holds the friend codes (compare progress on this device): the account friends go on top of it */
  let FPAINT=0;
  function mountFriends(){
    const v=Q("#view");if(!v||route()!=="friends")return;if(Q("[data-lc149-friends]",v))return;
    const sec=D.createElement("section");sec.className="section lc149-page";sec.setAttribute("data-lc149-friends","");
    sec.innerHTML='<h1>'+ic("user-group")+' Friends in the app</h1><div data-lc149-fbody><p class="muted">Loading…</p></div>';
    v.prepend(sec);FPAINT=Date.now();paintFriends(v);
  }
  async function paintFriends(v){
    const host=Q("[data-lc149-fbody]",v||D);if(!host)return;
    if(!signed()){host.innerHTML='<p>Friends live on your account, so you keep them on every device.</p><div class="btn-row"><button type="button" class="btn btn-primary lc39-google" data-lc39-google>'+ic("shield-halved")+' Sign in with Google</button></div>';return}
    const r=await rpc("lc149_friends_get",{});
    if(!r||!r.ok){host.innerHTML='<p class="form-msg is-bad">Your friends could not load'+(r&&r.error?": "+E(r.error):"")+'.</p>';return}
    put({seenIn:(r.incoming||[]).length});
    const inc=r.incoming||[],fr=r.friends||[];
    host.innerHTML=(inc.length?'<h2>Requests</h2><ul class="lc149-list">'+inc.map(x=>'<li data-lc149-uid="'+E(x.uid)+'"><span><b>'+E(x.name)+'</b><small>'+(x.via==="motd"?"Saw your Move of the day":"Wants to be your friend")+'</small></span><span class="lc149-row"><button type="button" class="btn btn-primary btn-sm" data-lc149-yes>Accept</button><button type="button" class="btn btn-quiet btn-sm" data-lc149-no>Not now</button></span></li>').join("")+"</ul>":"")
      +'<h2>Your friends</h2>'+(fr.length?'<ul class="lc149-list">'+fr.map(x=>'<li data-lc149-uid="'+E(x.uid)+'" data-lc149-name="'+E(x.name)+'"><span><b>'+E(x.name)+'</b><small>Friends since '+E(String(x.since||"").slice(0,10))+'</small></span><span class="lc149-row"><button type="button" class="btn btn-ghost btn-sm" data-lc149-msg>'+ic("comment")+' Message</button><button type="button" class="btn btn-quiet btn-sm" data-lc149-rm aria-label="Remove '+E(x.name)+'">Remove</button></span></li>').join("")+"</ul>"
        :'<p class="muted small">No friends yet. Solve the Move of the day: when the student who found it shares their name, you can add them. Or meet people in the community.</p>')
      +(r.outgoing?'<p class="small muted">'+r.outgoing+" of your requests "+(r.outgoing===1?"is":"are")+" waiting for an answer.</p>":"")
      +'<label class="lc149-sw"><input type="checkbox" data-lc149-allow'+(r.allow?" checked":"")+'> Let people send me friend requests</label>'
      +'<p class="small muted">Requests are limited: at most 10 new ones a day reach you, and a “Not now” holds 30 days. Your name only shows next to a Move of the day when you allow your username in the permission bar of Kyenzo’s messages.</p>'
      +'<div class="btn-row"><a class="btn btn-ghost btn-sm" href="#community">'+ic("users")+' Community</a></div><p class="small muted">Below: friend codes, to compare your weekly progress with friends on this device.</p>';
  }
  async function answer(li,yes){
    const uid=li.getAttribute("data-lc149-uid");const r=await rpc("lc149_friend_answer",{p_other:uid,p_accept:!!yes});
    if(r&&r.ok){toast2(yes?"You are friends now.":"Done.");paintFriends()}else toast2(ERR[r&&r.error]||"That did not work.","bad");
  }
  async function bell(){
    if(!signed())return;const s=st();if(Date.now()-(s.bellAt||0)<10*6e4)return;put({bellAt:Date.now()});
    const r=await rpc("lc149_friends_get",{});if(!r||!r.ok)return;const n=(r.incoming||[]).length;
    if(n>(+s.seenIn||0)){put({seenIn:n});try{Quiet.push("rank",n===1?"A friend request":n+" friend requests",(n===1?(r.incoming[0].name||"Someone")+" wants":n+" people want")+" to be your friend. Open Friends to answer.")}catch(e){}}
    else if(n<(+s.seenIn||0))put({seenIn:n});
    paintBadge(n);
  }
  function paintBadge(n){
    if(route()!=="community")return;const v=Q("#view");if(!v)return;let b=Q("[data-lc149-cbar]",v);
    const h='<a class="lc149-cbar" href="#friends">'+ic("user-group")+" Friends"+(n?' <span class="lc149-badge">'+n+"</span>":"")+"</a>";
    if(!b){b=D.createElement("div");b.setAttribute("data-lc149-cbar","");const h1=Q(".lc153-hd",v);if(h1)h1.after(b);else v.prepend(b)}/* 9.130.0: under the title, not above it */if(b.innerHTML!==h)b.innerHTML=h;
  }

  function onClick(e){
    const t=e.target&&e.target.closest?e.target:null;if(!t)return;
    if(t.closest("[data-lc149-motd-open]")){e.preventDefault();solveMotd();return}
    if(t.closest("[data-lc149-check]")){e.preventDefault();const p=Q("[data-lc149-own]");
      checkMoves(8,(k,n)=>{if(p)p.textContent="Checking student move "+(k+1)+" of "+n+" with Stockfish…"}).then(r=>{
        toast2(r&&r.ok?"Checked "+r.done+": "+r.great+" great or brilliant, "+r.good+" good, "+r.hidden+" not counter-intuitive (hidden)."+(r.waiting?" "+r.waiting+" still waiting.":""):"Not checked: "+(r&&r.error||"no answer"),r&&r.ok?"good":"bad");
        motd(true).then(paintHome)});if(p)p.textContent="Checking student moves with Stockfish…";return}
    const f=t.closest("[data-lc149-motd-friend]");if(f){e.preventDefault();friendMotd(f);return}
    const li=t.closest("[data-lc149-uid]");
    if(li&&t.closest("[data-lc149-yes]")){answer(li,true);return}
    if(li&&t.closest("[data-lc149-no]")){answer(li,false);return}
    if(li&&t.closest("[data-lc149-msg]")){try{if(typeof LC46!=="undefined"&&LC46._t&&LC46._t.showThread){location.hash="#community";setTimeout(()=>LC46._t.showThread(li.getAttribute("data-lc149-uid"),li.getAttribute("data-lc149-name")),400)}else location.hash="#community"}catch(x){}return}
    if(li&&t.closest("[data-lc149-rm]")){const b=t.closest("[data-lc149-rm]");if(!b.__sure){b.__sure=1;b.textContent="Tap again to remove";return}
      rpc("lc149_friend_remove",{p_other:li.getAttribute("data-lc149-uid")}).then(()=>paintFriends());return}
  }
  function onChange(e){const t=e.target;if(t&&t.matches&&t.matches("[data-lc149-allow]")){rpc("lc149_friend_prefs_set",{p_allow:!!t.checked}).then(r=>toast2(r&&r.ok?(t.checked?"People can send you friend requests.":"Friend requests are off."):"That did not work.",r&&r.ok?"good":"bad"))}}
  function css(){
    if(Q("#lc149-css"))return;const s=D.createElement("style");s.id="lc149-css";
    s.textContent=".lc149-home{margin:0 0 12px}.lc149-card{display:grid;grid-template-columns:auto 1fr;gap:12px;align-items:center;padding:12px;border-radius:14px;background:#1e293b;border:1px solid #fbbf24}.lc149-card b{display:block}.lc149-card small{display:block;color:#94a3b8;margin:2px 0 8px}.lc149-th svg{display:block;width:96px;height:96px;border-radius:8px}.lc149-row{display:flex;flex-wrap:wrap;gap:8px}.lc149-row .btn{min-height:44px}.lc149-board{max-width:420px;margin:8px auto}.lc149-msg{min-height:22px}.lc149-page h2{font-size:16px;margin:16px 0 8px}.lc149-list{list-style:none;margin:0;padding:0;display:grid;gap:8px}.lc149-list li{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;padding:10px 12px;border-radius:12px;background:#1e293b;border:1px solid #334155}.lc149-list small{display:block;color:#94a3b8}.lc149-sw{display:flex;align-items:center;gap:10px;min-height:44px;margin-top:14px}.lc149-sw input{width:20px;height:20px}.lc149-cbar{display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:0 14px;margin:0 0 10px;border-radius:999px;background:#1e293b;border:1px solid #38bdf8;color:#e2e8f0;text-decoration:none}.lc149-own{margin:8px 0 0}.lc149-link{background:none;border:0;padding:6px 0;min-height:44px;color:#fbbf24;text-decoration:underline;cursor:pointer;text-align:left;font:inherit}.lc149-empty{grid-template-columns:1fr}.lc149-badge{background:#f87171;color:#0f172a;border-radius:999px;padding:0 7px;font-weight:700;font-size:12px}@media(max-width:420px){.lc149-th svg{width:76px;height:76px}}";
    D.head.appendChild(s);
  }
  function init(){
    try{css();D.addEventListener("click",onClick);D.addEventListener("change",onChange);
      W.addEventListener("lc39-signed-in",()=>{put({bellAt:0});setTimeout(bell,1500)});
      setTimeout(bell,6000);setInterval(bell,11*6e4);
    }catch(e){console.error("lc149",e)}
  }
  function afterRender(r){
    try{const rt=route();if(rt==="home")paintHome();if(rt==="friends")mountFriends();if(rt==="community"){paintBadge(+st().seenIn||0);bell();setTimeout(paintHome,350)}}catch(e){}
  }
  return{init:init,afterRender:afterRender,version:VERSION,daily:()=>paintHome().catch(()=>{}),classify:classify,setMotd:setMotd,checkMoves:checkMoves,motd:motd,solveMotd:solveMotd,
    _t:{credit:credit,paintHome:paintHome,paintFriends:paintFriends,bell:bell,st:st,put:put,ERR:ERR}};
})();
/*@@end lc149*/
