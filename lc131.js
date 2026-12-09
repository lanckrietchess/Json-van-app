/*@@module lc131*/
/* LC131 (9.95.0): Calm mode, the chess course for later life (#seniors; landing page seniors.html = /seniors).
   A quiet full-screen layer (the app bar and the guide banner hidden while it is open): big type (text size L / XL), one thing on the
   screen at a time, no clock, no badges, no sales cards. The road: 1. Learn the rules, 2. The basic ideas (the lessons of
   data/kids.json, played with LC125's task player), 3. A calm computer (LC125's bot from 100 to 500, any move can be taken back),
   4. Play people (two people on one screen, or Chess.com / Lichess with a short guide), then the full app.
   Slow pace with repetition: a lesson counts as learned after it was done on two different days; "Today" first shows the lessons to
   repeat. Movement: after every lesson and every game a 2-minute movement break (stand up and sit down, walk, shoulder and ankle
   circles; a seated version), recommended by default, or required (the next step waits for the timer) in the settings.
   Family: "Send an update" shares the week (lessons, games, movement breaks) through the phone's own share sheet or an e-mail;
   nothing goes to a server. Everything stays on this device (localStorage lc131). Suite: python tests/run.py r995. */
const LC131=(()=>{
  "use strict";
  const VERSION="9.95.0",ROUTE="seniors",K="lc131";
  const D=document,W=window,Q=(s,r)=>(r||D).querySelector(s),QA=(s,r)=>Array.from((r||D).querySelectorAll(s));
  const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const ic=n=>{try{return icon(n)}catch(e){return""}};
  const say=(m,k)=>{try{toast(m,k||"")}catch(e){}};
  const ls={get:(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
  const LEVELS=[100,200,300,400,500];
  const MOVES=[
    {t:"Stand up and sit down",d:"Stand up from your chair and sit down again, slowly, 5 to 10 times. Use your hands on the armrests if you need them."},
    {t:"A short walk",d:"Walk to a window or another room and back, twice. Look outside for a moment."},
    {t:"Shoulder circles",d:"Sitting or standing: roll your shoulders backwards 10 times, then forwards 10 times. Breathe out slowly."},
    {t:"Ankles and toes",d:"Sitting: lift one foot, draw 10 slow circles with the ankle, then the other foot. Then stand on your toes 10 times, holding the chair."},
    {t:"Reach up",d:"Stand tall, hold the chair with one hand and reach up with the other, 5 times each side. Then a few deep breaths."}];
  const SEATED={t:"Seated version",d:"Stay seated: march with your feet on the floor for one minute, then roll your shoulders and turn your head gently left and right."};
  const today=()=>{const d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};
  const blank=()=>({v:1,done:{},level:100,games:[],breaks:{},size:"l",breakMode:"recommended",voice:true,name:""});
  function st(){const s=ls.get(K,null),b=blank();if(!s||typeof s!=="object")return b;return Object.assign(b,s)}
  function save(s){ls.set(K,s)}
  /* repetition (pure): learned = done on 2 different days; to repeat today = done once, on an earlier day */
  function learned(s,id){const d=(s.done||{})[id]||[];return new Set(d).size>=2}
  function toRepeat(s,ids,day){return ids.filter(id=>{const d=(s.done||{})[id]||[];return d.length&&!learned(s,id)&&d.indexOf(day)<0})}
  function weekOf(s,now){
    const since=new Date((now||Date.now())-6*864e5);since.setHours(0,0,0,0);const key=since.getFullYear()+"-"+String(since.getMonth()+1).padStart(2,"0")+"-"+String(since.getDate()).padStart(2,"0");
    let lessons=0;Object.keys(s.done||{}).forEach(id=>{lessons+=(s.done[id]||[]).filter(d=>d>=key).length});
    const games=(s.games||[]).filter(g=>String(g.at||"").slice(0,10)>=key),breaks=Object.keys(s.breaks||{}).filter(d=>d>=key).reduce((a,d)=>a+(+s.breaks[d]||0),0);
    return{lessons:lessons,games:games.length,wins:games.filter(g=>g.res==="win").length,breaks:breaks,level:s.level};
  }
  function shareText(s,now){const w=weekOf(s,now);return(s.name?s.name+"'s":"My")+" chess week in Calm mode: "+w.lessons+" lesson"+(w.lessons===1?"":"s")+", "+w.games+" game"+(w.games===1?"":"s")+(w.games?" ("+w.wins+" won)":"")+", "+w.breaks+" movement break"+(w.breaks===1?"":"s")+". The computer is at level "+w.level+". Fancy a game together?"}

  let view=null,DATA=null;
  async function data(){if(DATA)return DATA;try{DATA=await LC125.data()}catch(e){DATA=null}if(!DATA){try{const r=await fetch("data/kids.json?v="+VERSION);DATA=await r.json()}catch(e){DATA={rules:[],basics:[]}}}return DATA}
  const body=()=>Q("[data-cbody]",view);
  function shell(){const s=st();return'<div class="lc131 is-'+(s.size==="xl"?"xl":"l")+'" data-lc131><header class="c-top"><button type="button" class="c-b" data-cgo="home" aria-label="Home">'+ic("house")+' Home</button><b class="c-brand">Calm chess</b><button type="button" class="c-b" data-cgo="settings" aria-label="Settings">'+ic("gear")+"</button></header><main class=\"c-body\" data-cbody></main></div>"}
  function homeHTML(d){
    const s=st(),day=today(),ids=(d.rules||[]).map(x=>x.id).concat((d.basics||[]).map(x=>x.id)),rep=toRepeat(s,ids,day);
    const n=k=>(d[k]||[]).filter(x=>learned(s,x.id)).length,tot=k=>(d[k]||[]).length;
    const nextL=(d.rules||[]).concat(d.basics||[]).find(x=>!((s.done||{})[x.id]||[]).length);
    return'<h1>'+(s.name?"Good day, "+E(s.name)+".":"Good day.")+'</h1>'
      +(rep.length?'<section class="c-card is-today"><h2>Today: repeat</h2><p>Yesterday’s lesson comes back once, so it stays.</p>'+rep.slice(0,3).map(id=>{const L=(d.rules||[]).concat(d.basics||[]).find(x=>x.id===id);return L?'<button type="button" class="c-big" data-clesson="'+E(id)+'">'+E(L.title)+"</button>":""}).join("")+"</section>"
        :nextL?'<section class="c-card is-today"><h2>Today</h2><p>Your next lesson: <b>'+E(nextL.title)+'</b>.</p><button type="button" class="c-big" data-clesson="'+E(nextL.id)+'">Start the lesson</button></section>':"")
      +'<ol class="c-road">'
      +'<li><button type="button" data-cgo="rules"><b>1. Learn the rules</b><small>'+n("rules")+" of "+tot("rules")+" learned</small></button></li>"
      +'<li><button type="button" data-cgo="basics"><b>2. The basic ideas</b><small>'+n("basics")+" of "+tot("basics")+" learned</small></button></li>"
      +'<li><button type="button" data-cgo="bot"><b>3. A calm computer</b><small>Level '+s.level+", no clock, take back any move</small></button></li>"
      +'<li><button type="button" data-cgo="people"><b>4. Play people</b><small>Together on this screen, or online</small></button></li></ol>'
      +'<div class="c-row"><button type="button" class="c-btn is-q" data-cshare>'+ic("share-nodes")+' Send an update to family</button><button type="button" class="c-btn is-q" data-cleave>Leave Calm mode</button></div>';
  }
  function listHTML(d,kind){
    const s=st(),L=d[kind]||[];
    return'<h1>'+(kind==="rules"?"Learn the rules":"The basic ideas")+'</h1><div class="c-list">'+L.map(x=>{const n=new Set((s.done||{})[x.id]||[]).size;
      return'<button type="button" class="c-big'+(n>=2?" is-done":"")+'" data-clesson="'+E(x.id)+'"><span>'+E(x.title)+"</span><small>"+(n>=2?"learned":n===1?"repeat once more":"new")+"</small></button>"}).join("")+"</div>";
  }
  function speak(t){try{if(!st().voice||!W.speechSynthesis)return;W.speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(String(t||"").slice(0,800));u.rate=.9;try{u.lang=(typeof LC117!=="undefined"&&LC117.lang)?LC117.lang():"en"}catch(e){}W.speechSynthesis.speak(u)}catch(e){}}
  async function lesson(id){
    const d=await data(),L=(d.rules||[]).concat(d.basics||[]).find(x=>x.id===id),b=body();if(!L||!b)return go("home");
    let ti=0;
    const next=()=>{
      if(ti>=(L.tasks||[]).length){const s=st(),day=today();s.done=Object.assign({},s.done);s.done[id]=((s.done[id]||[]).filter(x=>x!==day)).concat([day]).slice(-6);save(s);
        try{if(typeof V6!=="undefined"&&V6.addXp)V6.addXp("theory",10,{noBench:true,noFw:true})}catch(e){}
        const n=new Set(s.done[id]).size;
        b.innerHTML='<section class="c-card"><h2>'+ic("circle-check")+" Done: "+E(L.title)+'</h2><p>'+(n>=2?"Learned. Well done.":"Good. This lesson comes back tomorrow once, so it stays.")+'</p></section>';
        moveBreak(b,()=>go(L.id.indexOf("r-")===0?"rules":"basics"));return}
      try{LC125.task(L.tasks[ti],b,()=>{ti++;next()},L,ti);const say1=Q(".k-say",b);if(say1)speak(say1.textContent)}catch(e){b.innerHTML='<p>This lesson could not open.</p>'}
    };
    b.innerHTML='<h1>'+E(L.title)+'</h1><p class="c-text">'+E(L.text)+'</p><div class="c-row"><button type="button" class="c-btn" data-cstart>Try it on the board</button><button type="button" class="c-btn is-q" data-cread>'+ic("volume-high")+" Read it to me</button></div>";
    Q("[data-cstart]",b).onclick=next;Q("[data-cread]",b).onclick=()=>speak(L.title+". "+L.text);
  }
  /* the movement break: 2 minutes; required = the next step waits for the timer */
  function moveBreak(host,then){
    const s=st(),m=MOVES[(Object.keys(s.breaks||{}).reduce((a,k)=>a+(+s.breaks[k]||0),0))%MOVES.length],req=s.breakMode==="required";
    const box=D.createElement("section");box.className="c-card is-move";box.setAttribute("data-cmove","1");
    box.innerHTML='<h2>'+ic("person-walking")+' Time to move: 2 minutes</h2><p class="c-move-t"><b>'+E(m.t)+"</b></p><p>"+E(m.d)+'</p><p class="c-small">Only what feels comfortable. Hold on to a chair or a table.</p><p class="c-timer" data-ctimer>2:00</p>'
      +'<div class="c-row"><button type="button" class="c-btn" data-cmstart>Start the 2 minutes</button><button type="button" class="c-btn is-q" data-cseat>Seated version</button>'+(req?"":'<button type="button" class="c-btn is-q" data-cmskip>Not now</button>')+'</div><div class="c-row"><button type="button" class="c-btn" data-cmdone'+(req?" disabled":"")+">Done, continue</button></div>";
    host.appendChild(box);speak("Time to move. "+m.t+". "+m.d);
    let left=120,iv=0;const tEl=Q("[data-ctimer]",box),done=Q("[data-cmdone]",box);
    const fin=(counted)=>{clearInterval(iv);if(counted){const x=st(),d=today();x.breaks=Object.assign({},x.breaks);x.breaks[d]=(+x.breaks[d]||0)+1;
      Object.keys(x.breaks).forEach(k=>{if(k<new Date(Date.now()-60*864e5).toISOString().slice(0,10))delete x.breaks[k]});save(x)}then()};
    Q("[data-cmstart]",box).onclick=e=>{e.target.disabled=true;iv=setInterval(()=>{left--;tEl.textContent=Math.floor(left/60)+":"+String(left%60).padStart(2,"0");if(left<=0){clearInterval(iv);tEl.textContent="Well done!";done.disabled=false;speak("Well done.")}},1000)};
    Q("[data-cseat]",box).onclick=()=>{Q(".c-move-t",box).innerHTML="<b>"+E(SEATED.t)+"</b>";box.querySelectorAll("p")[1].textContent=SEATED.d;speak(SEATED.d)};
    const sk=Q("[data-cmskip]",box);if(sk)sk.onclick=()=>fin(false);
    done.onclick=()=>fin(true);
    try{box.scrollIntoView({behavior:"smooth",block:"start"})}catch(e){}
  }
  function botHTML(){
    const s=st();
    return'<h1>A calm computer</h1><p class="c-text">No clock. Take as long as you like, and take back any move. It gets stronger only when you win.</p><div class="c-list">'
      +LEVELS.map(lv=>{const open=lv<=s.level;return'<button type="button" class="c-big'+(open?"":" is-lock")+'" data-cbot="'+lv+'"'+(open?"":" disabled")+'><span>Level '+lv+"</span><small>"+(open?(lv===s.level?"your level":"done"):"win level "+(lv-100)+" first")+"</small></button>"}).join("")+"</div>";
  }
  function play(lv,two){
    const b=body();if(!b)return;const me=two?"w":"w";let over=false,busy=false,hist=[];
    b.innerHTML='<h1>'+(two?"Two players, one screen":"Level "+lv)+'</h1><p class="c-text" data-cfb>'+(two?"White starts. Pass the screen after every move.":"You are White. Your move.")+'</p><div class="k-bwrap c-board" data-cbhost></div><div class="c-row"><button type="button" class="c-btn is-q" data-cundo>'+ic("rotate-left")+' Take back</button><button type="button" class="c-btn is-q" data-cend>End the game</button></div>';
    const fb=Q("[data-cfb]",b);
    const end=(res,why)=>{if(over)return;over=true;
      if(!two){const s=st();s.games=(s.games||[]).concat([{lv:lv,res:res,at:new Date().toISOString()}]).slice(-60);if(res==="win"&&lv>=s.level&&lv<500)s.level=lv+100;save(s)}
      fb.innerHTML="<b>"+E(why)+"</b>";moveBreak(b,()=>go(two?"people":"bot"))};
    const check=g=>{if(g.in_checkmate()){end(two?"draw":(g.turn()===me?"loss":"win"),two?(g.turn()==="w"?"Black":"White")+" wins: checkmate.":g.turn()===me?"Checkmate: the computer won this one.":"Checkmate: you won!");return true}
      if(g.in_draw()||g.in_stalemate()||g.in_threefold_repetition()){end("draw","A draw.");return true}return false};
    const B=LC125.playBoard(Q("[data-cbhost]",b),"rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",{locked:()=>over||busy||(!two&&B&&B.g.turn()!==me),onMove:(m,g)=>{
      hist.push(g.fen());if(check(g))return true;
      if(two){fb.textContent=(g.turn()==="w"?"White":"Black")+" to move."+(g.in_check()?" Check!":"");return true}
      busy=true;fb.textContent="The computer is thinking…";
      setTimeout(()=>{const mv=LC125._t.botMove(B.g.fen(),lv);if(mv)B.move(mv);hist.push(B.g.fen());busy=false;fb.textContent=B.g.in_check()?"Check: protect your king.":"Your move.";check(B.g)},900);return true}});
    Q("[data-cundo]",b).onclick=()=>{if(over||busy)return;const back=two?1:2;for(let i=0;i<back;i++)B.g.undo();hist=hist.slice(0,Math.max(0,hist.length-back));B.draw();fb.textContent=two?(B.g.turn()==="w"?"White":"Black")+" to move.":"Your move."};
    Q("[data-cend]",b).onclick=()=>end(two?"draw":"loss",two?"Game ended.":"Game ended. Try again whenever you like.");
  }
  function peopleHTML(){
    return'<h1>Play people</h1><section class="c-card"><h2>Together on this screen</h2><p>A grandchild, a friend or your partner: sit together and pass the screen after every move.</p><button type="button" class="c-big" data-ctwo>Start a game for two</button></section>'
      +'<section class="c-card"><h2>Online, from home</h2><ol class="c-steps"><li>Open <b>Chess.com</b> or <b>Lichess.org</b> (Lichess is free and has no ads).</li><li>Make a free account with your e-mail address.</li><li>Choose a slow game: 15 minutes or more for each player.</li><li>Ask family to add you as a friend, so you can play each other.</li></ol>'
      +'<div class="c-row"><a class="c-btn" href="https://lichess.org" target="_blank" rel="noopener noreferrer">Lichess.org</a><a class="c-btn" href="https://www.chess.com" target="_blank" rel="noopener noreferrer">Chess.com</a></div></section>'
      +'<section class="c-card"><h2>After a game</h2><p>The full app looks at your game and shows the one moment to learn from.</p><button type="button" class="c-btn is-q" data-cleave>Open the full app</button></section>';
  }
  function settingsHTML(){
    const s=st();
    return'<h1>Settings</h1><section class="c-card"><label class="c-lab">Your first name<input class="c-in" data-cname maxlength="30" value="'+E(s.name)+'"></label>'
      +'<p class="c-lab">Text size</p><div class="c-row"><button type="button" class="c-btn'+(s.size!=="xl"?"":" is-q")+'" data-csize="l">Large</button><button type="button" class="c-btn'+(s.size==="xl"?"":" is-q")+'" data-csize="xl">Extra large</button></div>'
      +'<p class="c-lab">Movement break between games and lessons</p><div class="c-row"><button type="button" class="c-btn'+(s.breakMode!=="required"?"":" is-q")+'" data-cbm="recommended">Recommended</button><button type="button" class="c-btn'+(s.breakMode==="required"?"":" is-q")+'" data-cbm="required">Required (wait for the timer)</button></div>'
      +'<label class="c-ck"><input type="checkbox" data-cvoice'+(s.voice?" checked":"")+"> Read the lessons out loud</label>"
      +'<p class="c-small">Everything you do here stays on this device.</p></section>'
      +'<section class="c-card"><h2>This week</h2><p>'+E(shareText(s))+'</p><div class="c-row"><button type="button" class="c-btn" data-cshare>'+ic("share-nodes")+" Send it to family</button></div></section>";
  }
  async function go(k,arg){
    const b=body();if(!b)return;const d=await data();try{W.speechSynthesis&&W.speechSynthesis.cancel()}catch(e){}
    if(k==="home")b.innerHTML=homeHTML(d);else if(k==="rules"||k==="basics")b.innerHTML=listHTML(d,k);else if(k==="bot")b.innerHTML=botHTML();
    else if(k==="people")b.innerHTML=peopleHTML();else if(k==="settings")b.innerHTML=settingsHTML();
    try{b.scrollTop=0;W.scrollTo(0,0)}catch(e){}
  }
  async function share(){
    const t=shareText(st());
    try{if(navigator.share){await navigator.share({title:"Calm chess",text:t});return}}catch(e){if(e&&e.name==="AbortError")return}
    try{await navigator.clipboard.writeText(t);say("Copied. Paste it in a message to your family.","good")}catch(e){location.href="mailto:?subject="+encodeURIComponent("My chess week")+"&body="+encodeURIComponent(t)}
  }
  function leave(){D.documentElement.classList.remove("lc-calm");ls.set("lc131-seen",true);location.hash="#home"}
  function onClick(e){
    const t=e.target;if(!t||!t.closest||!view||!view.contains(t))return;
    const g=t.closest("[data-cgo]");if(g){go(g.getAttribute("data-cgo"));return}
    const l=t.closest("[data-clesson]");if(l){lesson(l.getAttribute("data-clesson"));return}
    const bt=t.closest("[data-cbot]");if(bt&&!bt.disabled){play(+bt.getAttribute("data-cbot"),false);return}
    if(t.closest("[data-ctwo]")){play(0,true);return}
    if(t.closest("[data-cshare]")){share();return}
    if(t.closest("[data-cleave]")){leave();return}
    const sz=t.closest("[data-csize]");if(sz){const s=st();s.size=sz.getAttribute("data-csize");save(s);const r=Q("[data-lc131]");if(r)r.className="lc131 is-"+s.size;go("settings");return}
    const bm=t.closest("[data-cbm]");if(bm){const s=st();s.breakMode=bm.getAttribute("data-cbm");save(s);go("settings");return}
  }
  function onChange(e){
    const t=e.target;if(!t||!view||!view.contains(t))return;
    if(t.matches("[data-cname]")){const s=st();s.name=String(t.value||"").replace(/[<>]/g,"").trim().slice(0,30);save(s)}
    if(t.matches("[data-cvoice]")){const s=st();s.voice=!!t.checked;save(s)}
  }
  function mount(v){
    try{LC125.css()}catch(e){}css();
    D.documentElement.classList.add("lc-calm");view=v;v.innerHTML=shell();go("home");
    return()=>{D.documentElement.classList.remove("lc-calm");try{W.speechSynthesis&&W.speechSynthesis.cancel()}catch(e){}view=null};
  }
  function css(){
    if(Q("#lc131-css"))return;const s=D.createElement("style");s.id="lc131-css";
    s.textContent="html.lc-calm #topbar,html.lc-calm #lc88,html.lc-calm #lc129-chip,html.lc-calm #lc119-pill,html.lc-calm #lc125-pill{display:none!important}html.lc-calm body{overflow:auto}"
      +".lc131{min-height:100vh;background:#0f172a;color:#f8fafc;font-size:21px;line-height:1.6}.lc131.is-xl{font-size:25px}.lc131 h1{font-size:1.6em;margin:.3em 0 .5em;line-height:1.25}.lc131 h2{font-size:1.15em;margin:0 0 .3em}"
      +".c-top{position:sticky;top:0;z-index:2;display:flex;align-items:center;gap:10px;padding:10px 14px;padding-top:max(10px,env(safe-area-inset-top));background:#0f172a;border-bottom:1px solid #1e293b}.c-brand{flex:1;text-align:center;color:#7dd3fc}"
      +".c-b{min-height:52px;padding:0 16px;border-radius:14px;border:1px solid #334155;background:#1e293b;color:#f8fafc;font-size:.9em;display:inline-flex;gap:8px;align-items:center}"
      +".c-body{max-width:760px;margin:0 auto;padding:14px 16px 60px;display:grid;gap:16px}.c-text{margin:0}.c-small{font-size:.8em;color:#cbd5e1}"
      +".c-card{background:#1e293b;border:1px solid #334155;border-radius:18px;padding:18px;display:grid;gap:10px}.c-card p{margin:0}.c-card.is-today{border-color:#38bdf8}.c-card.is-move{border:2px solid #4ade80}"
      +".c-road{list-style:none;margin:0;padding:0;display:grid;gap:12px}.c-road button{width:100%;text-align:left;display:grid;gap:2px;padding:18px 20px;border-radius:18px;border:1px solid #334155;background:#1e293b;color:#f8fafc;font-size:1em;min-height:76px}.c-road small,.c-big small{color:#cbd5e1;font-size:.8em}"
      +".c-list{display:grid;gap:12px}.c-big{width:100%;display:flex;justify-content:space-between;align-items:center;gap:10px;text-align:left;min-height:68px;padding:12px 20px;border-radius:16px;border:2px solid #38bdf8;background:#0f172a;color:#f8fafc;font-size:1em;font-weight:700}.c-big.is-done{border-color:#4ade80}.c-big.is-lock{opacity:.5;border-color:#334155}"
      +".c-row{display:flex;flex-wrap:wrap;gap:12px}.c-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:60px;padding:0 22px;border-radius:16px;border:0;background:#38bdf8;color:#0f172a;font-weight:800;font-size:.95em;text-decoration:none;cursor:pointer}.c-btn.is-q{background:#1e293b;color:#f8fafc;border:1px solid #475569}.c-btn[disabled]{opacity:.45}"
      +".c-timer{font-size:2em;font-weight:800;color:#4ade80;margin:0}.c-steps{margin:0;padding-left:1.2em;display:grid;gap:8px}.c-lab{display:grid;gap:6px;margin:0;font-weight:700}.c-in{min-height:56px;border-radius:14px;border:1px solid #475569;background:#0f172a;color:#fff;padding:0 14px;font-size:1em}"
      +".c-ck{display:flex;gap:10px;align-items:center;min-height:52px}.c-ck input{width:28px;height:28px}.c-board{width:min(94vw,600px)}.lc131 .k-say{font-size:1.05em}.lc131 .k-btn{min-height:60px;font-size:.95em;border-radius:16px}.lc131 .k-sq.is-d{background:#94a3b8}.lc131 .k-fb{font-size:1em}"
      +".lc131 :focus-visible{outline:3px solid #fbbf24;outline-offset:3px}.lc131m{display:grid;gap:14px;max-width:760px;margin:0 auto}.lc131m-c{border:1px solid #334155;border-radius:14px;background:#0f172a;padding:14px;display:grid;gap:8px}.lc131m-c h2{margin:0;font-size:18px}.lc131m-c p{margin:0}.lc131m-in{min-height:44px;width:110px;border-radius:10px;border:1px solid #334155;background:#0f172a;color:#fff;padding:0 10px}";
    D.head.appendChild(s);
  }
  /* #modes (Account menu > "Kids & Calm mode"): the discreet switch. Kids mode sits behind the grown-ups sum (a child cannot leave
     Kids mode or enter it by themselves on a shared device); Calm mode opens at once. The way back is inside each mode. */
  let GATE=null;
  function modesHTML(){
    try{GATE=LC125._t.gateSum()}catch(e){GATE={q:"6 × 7",a:42}}
    return'<section class="panel pad lc131m"><h1>'+ic("sliders")+' Kids & Calm mode</h1>'
      +'<div class="lc131m-c"><h2>'+ic("chess-knight")+' Kids mode</h2><p>For children: the rules, the basics, puzzles, a friendly bot, reward time and reports for the parent. On this device the app can open in Kids mode by itself (Grown-ups corner).</p>'
      +'<p class="small">For grown-ups: what is '+E(GATE.q)+'?</p><div class="btn-row"><input type="number" inputmode="numeric" class="lc131m-in" data-cmgate aria-label="The answer"><button type="button" class="btn btn-primary" data-cmkids>Open Kids mode</button></div><p class="small"><a href="/kids">What is Kids mode?</a></p></div>'
      +'<div class="lc131m-c"><h2>'+ic("mug-hot")+' Calm mode</h2><p>For later life: big type, slow steps with repetition, a calm computer without a clock and a movement break between games.</p><div class="btn-row"><a class="btn btn-primary" href="#seniors">Open Calm mode</a><a class="btn btn-ghost" href="/seniors">What is Calm mode?</a></div></div></section>';
  }
  function mountModes(v){v.innerHTML=modesHTML();
    const go2=()=>{const i=Q("[data-cmgate]",v);if(i&&+i.value===GATE.a){try{const x=JSON.parse(localStorage.getItem("lc125")||"{}");localStorage.setItem("lc125",JSON.stringify(x))}catch(e){}location.hash="#kids"}else{if(i)i.value="";say("Not quite: ask a grown-up.","bad")}};
    const b=Q("[data-cmkids]",v);if(b)b.onclick=go2;const i=Q("[data-cmgate]",v);if(i)i.onkeydown=e=>{if(e.key==="Enter")go2()};
  }
  function afterRender(){}
  function init(){
    try{
      css();D.addEventListener("click",onClick);D.addEventListener("change",onChange);D.addEventListener("input",onChange);
      if(typeof MOUNT!=="undefined"){MOUNT[ROUTE]=mount;MOUNT.modes=mountModes;try{DOC_TITLES[ROUTE]="Calm chess";DOC_TITLES.modes="Kids & Calm mode";ROUTE_TITLES[ROUTE]="Calm mode";ROUTE_TITLES.modes="Kids & Calm mode"}catch(e){}}
      try{if(typeof PM_ITEMS!=="undefined"&&!PM_ITEMS.some(x=>x[0]==="#modes")){const i=PM_ITEMS.findIndex(x=>x[0]==="#language");PM_ITEMS.splice(i>=0?i+1:PM_ITEMS.length,0,["#modes","sliders","Kids & Calm mode"])}}catch(e){}
      try{const lv=LC26.levels,o=lv.minLevel;if(lv&&!lv.__lc131){lv.__lc131=1;lv.minLevel=r=>r===ROUTE||r==="modes"?1:o(r)}}catch(e){}
    }catch(e){console.error("lc131",e)}
  }
  return{init:init,afterRender:afterRender,mount:mount,version:VERSION,_t:{modesHTML:modesHTML,gate:()=>GATE,learned:learned,toRepeat:toRepeat,weekOf:weekOf,shareText:shareText,st:st,MOVES:MOVES}};
})();
/*@@end lc131*/
