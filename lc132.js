/*@@module lc132*/
/* LC132 (9.96.0, rebuilt in 9.99.0): the app tour (the review card in the DM) and, since 9.105.0, the Pro Tour (#pro-tour, the PRO
   menu's option 3, "Go on to the Pro Tour" under the Pro offer in the DM). Two lists of stops (TOURS.app, TOURS.pro), one engine.
   Two modes, picked at the start: Manual (the player taps Next) or Automatic (the app opens every stop, Kyenzo's text is read aloud
   in English and the next stop comes when the voice and a minimum reading time are done; Pause / Resume). The voice is always
   English (speechSynthesis, en-GB); the card text is translated by LC117 like the rest of the page; 🔊 / 🔇 mutes it (kept on the
   device, lc132-mute); without a voice the reading time sets the pace.
   The page is locked while the tour runs: a full-screen layer above everything catches every tap and key outside the tour card
   (the lit part stays visible, but cannot be tapped), a route change that is not the tour's is undone, and a watchdog moves on
   when a stop takes too long, so the tour never breaks halfway. Esc or × ends it and unlocks at once.
   Stops: 1 Think (Triple-T and MSPC, #learn-mspc), 2 Theory (#openings, then the Ranked button, pointed at, not opened),
   3 Trim (10 deep reviews a day with Pro instead of 1), 4 Learn (the Vault #books, the player's own MSPC framework #system),
   5 Socials (#community, the Social menu), 6 back to the messages: from the DM, LC135.tourDone() tells the server (LC138), which
   posts the card that opens the personal training schedule (#my-plan); otherwise "Try Pro free" / "Ask me in the chat".
   The step is kept for 2 hours (localStorage lc132-tour): a reload resumes it. No server, no AI. Suites: r996, r999. */
const LC132=(()=>{
  "use strict";
  const VERSION="9.112.0",ROUTE="pro-tour",K="lc132-tour",KM="lc132-mute";
  const D=document,W=window,Q=(s,r)=>(r||D).querySelector(s);
  const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const ic=n=>{try{return icon(n)}catch(e){return""}};
  const ls={get:(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
  const face=()=>{try{return LC67.face(["calm"],44)}catch(e){return'<span aria-hidden="true">♞</span>'}};
  const here=()=>location.hash.split("?")[0];
  /* the stops: the page, what to light up (first visible match), Kyenzo's words (read aloud in English) */
  const APP=[
    {id:"mode",route:"",stop:0,title:"The app tour: about 2 minutes",text:"While your games are being analysed, I show you around the app, stop by stop, inside the real app. Pick how you want it: you tap Next yourself, or I talk you through it."},
    {id:"think",route:"learn-mspc",stop:1,sel:["[data-lc96-intro]",".lc96",".page-head","#view h1"],title:"1 · How you think: Triple-T and MSPC",text:"Everything here follows two frameworks. Triple-T: Think, Theory and Trim. And MSPC, for every move: their Move, the Specifics of the board, your Priorities, so checks, captures and attacks, and the Calculation. This is how I went from 304 to 2105.",say:"Everything here follows two frameworks. Triple-T: Think, Theory and Trim. And MSPC, for every move: their Move, the Specifics of the board, your Priorities, so checks, captures and attacks, and the Calculation. This is how I went from three-oh-four to twenty-one-oh-five."},
    {id:"theory",route:"openings",stop:2,sel:["[data-lc124-card]","[data-lc104-card]",".lc104",".course-grid","#view h1"],title:"2 · Theory",text:"Theory is what we teach you: openings, middlegames, endgames and puzzles. Here are my opening courses, every opening chapter by chapter, from Beginner to Master. Pro opens every chapter and every level."},
    {id:"ranked",route:"openings",stop:2,sel:['[data-n5="ranked"]'],point:true,title:"Ranked",text:"And this is Ranked: rated puzzles, openings and MSPC positions that measure your real level. I only point at it now. You can open it after the tour."},
    {id:"trim",route:"trim",stop:3,sel:["[data-lc39-lib]",".lc39-lib","#an-report","#view h1"],title:"3 · Trim: 10 reviews a day",text:"Trim reviews your own games. Free gives you 1 deep review a day, Pro gives you 10. Every review goes after one bad habit with a proven framework: active thoughts instead of passive ones, the right input to focus on, and the exact moment your thought process went wrong."},
    {id:"vault",route:"books",stop:4,sel:["[data-lc128-vault]","[data-lc107-lib]",".lc69-bh","#view h1"],title:"4 · Learn: the Vault",text:"Learn is the Vault: my books and courses, and the Review Vault with my own game reviews by theme."},
    {id:"framework",route:"system",stop:4,sel:[".fw-pt","[data-lc126-lesson]",".fw","#view h1"],title:"Your own MSPC framework",text:"This is your own MSPC framework. The app follows every game you play and keeps updating it with what you struggle with: your Working Points, what each leak costs you, and the one lesson to train next."},
    {id:"social",route:"community",stop:5,sel:['[data-n5="social"]',".lc46-list","#view h1"],point:true,title:"5 · Socials",text:"And Social: the community, your friends, challenges against them, and your referral link. When a friend joins, you both get tokens."},
    {id:"back",route:"",stop:6,last:true,title:"6 · Back to your messages",text:"That was the tour. Let's go back to your messages: I have one more thing to tell you, and your training schedule is waiting there.",say:"That was the tour. Let's go back to your messages: I have one more thing to tell you, and your training skedule is waiting there."}];
  /* 9.105.0: the Pro Tour, every Pro feature in the real app, and why it helps (only what Pro really opens; prices from the live offer) */
  const PRO=[
    {id:"mode",route:"",stop:0,title:"The Pro Tour: about 2 minutes",text:"I show you everything Pro adds, inside the real app, and why it gets you to 2000 faster. Pick how you want it: you tap Next yourself, or I talk you through it."},
    {id:"p-open",route:"openings",stop:1,sel:["[data-lc124-card]","[data-lc104-card]",".lc104",".course-grid","#view h1"],title:"1 · Every opening course, every level",text:"Free opens the first levels and the chapters players meet most. Pro opens every chapter of my repertoires, from Beginner to Master, with my own model games in every chapter. You stop losing the first fifteen moves to lines you have never seen."},
    {id:"p-think",route:"think",stop:2,sel:["[data-lc95-tab]","[data-lc95-k]","#view h1"],title:"2 · The MSPC trainer on my own games",text:"These positions come from more than five thousand of my own games. Free gives you three a day, Pro gives you all of them, by your rating, your opening and the kind of thinking. You train the exact way of thinking that took me from 304 to 2105.",say:"These positions come from more than five thousand of my own games. Free gives you three a day, Pro gives you all of them, by your rating, your opening and the kind of thinking. You train the exact way of thinking that took me from three-oh-four to twenty-one-oh-five."},
    {id:"p-trim",route:"trim",stop:3,sel:["[data-lc39-lib]",".lc39-lib","#an-report","#view h1"],title:"3 · Every game becomes a lesson",text:"Pro gives you 10 tokens a day. One token opens the deep coaching of a game: the interrogation and the explanation of every big mistake. So every game you play teaches you something, instead of only costing you rating."},
    {id:"p-system",route:"system",stop:4,sel:["[data-lc140-sched]",".fw-pt","[data-lc126-sys]","#view h1"],title:"4 · It follows every game you play",text:"This is your personal training schedule. Every game you play updates it: your mistakes, how often and how badly they cost you, and the one lesson that trains them. With Pro every lesson it points at is open, so you always know what to do next.",say:"This is your personal training skedule. Every game you play updates it: your mistakes, how often and how badly they cost you, and the one lesson that trains them. With Pro every lesson it points at is open, so you always know what to do next."},
    {id:"p-lab",route:"eg-lab",stop:5,sel:[".lc108-tabs",".lc108-row","#view h1"],title:"5 · The Endgame and Middlegame Labs",text:"The positions you must know by heart, a checklist per endgame and per sacrifice, plans per pawn structure, and you play them out against Stockfish. Free shows the basics, Pro opens every position."},
    {id:"p-ranked",route:"ranked-mspc",stop:6,sel:["[data-lc120-open]","[data-lc120-s]",".lc120-step","#view h1"],title:"6 · Ranked MSPC, without limits",text:"Rated rounds of eight positions from my games, scored step by step: Move, Specifics, Priorities, Calculation. Free gives you one round a day, Pro as many as you want, so you see your thinking get better in numbers."},
    {id:"p-end",route:"",stop:7,last:true,title:"That is Pro",text:"That is Pro. Start with one month, play your games, and see what changes in your own numbers. A private coach costs eighty euros for one hour."}];
  const TOURS={app:APP,pro:PRO};
  const STEPS=APP;                                                       /* kept for old callers (_t.STEPS) */
  const kindOf=k=>k==="pro"?"pro":"app";
  const steps=()=>TOURS[kindOf(T&&T.kind)];
  const stops=()=>steps().reduce((m,x)=>Math.max(m,x.stop||0),0);
  const label=()=>T&&T.kind==="pro"?"Pro Tour":"App tour";
  let T=null,box=null,ring=null,lock=null,timer=null,wd=null,auto=null,fix=0;
  const cur=()=>{const s=ls.get(K,{});return s&&s.on&&Date.now()-(+s.at||0)<2*36e5?s:null};
  const muted=()=>!!ls.get(KM,false);
  const speed=()=>{const f=+W.__lc132Speed;return f>0&&f<=1?f:1};          /* tests make the waits shorter */
  const fromDm=()=>{try{return typeof LC135!=="undefined"&&!!(ls.get("lc126-inv",null)||{}).t}catch(e){return false}};
  function stats(k){const s=ls.get(K,{})||{};s.stats=s.stats||{};s.stats[k]=(+s.stats[k]||0)+1;ls.set(K,s)}
  function save(){if(!T)return;const s=ls.get(K,{})||{};ls.set(K,Object.assign(s,{on:true,i:T.i,mode:T.mode||"",from:T.from||"",kind:kindOf(T.kind),at:Date.now()}))}

  /* 9.112.0: "schedule" is the right English spelling, but a British voice says "SHED-yool"; the spoken text (say) writes "skedule",
     so every voice says it the way Kyenzo does ("SKED-jool"). The card on screen keeps the normal spelling. */
  /* ---------- the voice: English only, ONE voice for the whole tour (9.111.0) ----------
     Before 9.111.0 the voice could change in the middle of a tour: (1) the first step was spoken before the device had listed its
     voices (the browser default) and the next ones with the en-GB voice found later, "voiceschanged" even reset the choice mid-tour;
     (2) a step whose recording could not play (an in-app browser blocks a NEW Audio element that a tap did not start) fell back to the
     device voice while the others were Coach Lanckriet's recordings. Now the tour picks its engine once (his recordings only when
     EVERY spoken step of this tour has a recording for exactly its words, else the device voice for all of them), plays the
     recordings through ONE audio element that the Automatic / Manual tap unlocks, and keeps one device voice (same name, rate and
     pitch) from the first step to the last. A recording that fails switches the rest of the tour to the device voice once, never back. */
  let VOICE=null,VNAME="",UTT=null;
  const PREF=[/^Google UK English Male$/i,/^Daniel/i,/^Microsoft Ryan/i,/^Arthur/i,/^Google UK English Female$/i,/en[-_]GB/i];
  function voice(){
    try{const v=W.speechSynthesis.getVoices()||[];if(!v.length)return VOICE;
      if(VNAME){const same=v.filter(x=>x.name===VNAME)[0];if(same)return VOICE=same}
      if(VOICE)return VOICE;
      let pick=null;for(const re of PREF){pick=v.filter(x=>/^en/i.test(x.lang)&&(re.test(x.name)||re.test(x.lang)))[0];if(pick)break}
      VOICE=pick||v.filter(x=>/^en/i.test(x.lang))[0]||null;VNAME=VOICE?VOICE.name:"";
    }catch(e){}return VOICE;
  }
  /* the device lists its voices late (Chrome on Android, iOS): wait for them once, at most 1.2 s, before the first spoken step */
  function voicesReady(){
    return new Promise(res=>{try{const s=W.speechSynthesis;if(!s||(s.getVoices()||[]).length){res();return}
      let done=false;const fin=()=>{if(!done){done=true;res()}};s.addEventListener&&s.addEventListener("voiceschanged",fin,{once:true});setTimeout(fin,1200)}catch(e){res()}});
  }
  /* 9.110.0: Coach Lanckriet's own voice. scripts/build-tour-audio.mjs makes one mp3 per step with ElevenLabs (the voice of the
     ? help clips) into assets/audio/tour/; index.json keeps the FNV-1a of the SPOKEN text each clip was made from (the step's say,
     else its text), so an edited step never plays an old recording. */
  let CLIPS=null,AUD=null,PLAYER=null,CLIPS_P=null;
  const SILENT="data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYwLjE2LjEwMAAAAAAAAAAAAAAA//NwwAAAAAAAAAAAAEluZm8AAAAPAAAABgAAAykAWlpaWlpaWlpaWlpaWlpaWnt7e3t7e3t7e3t7e3t7e3t7nJycnJycnJycnJycnJycnL29vb29vb29vb29vb29vb293t7e3t7e3t7e3t7e3t7e3t7/////////////////////AAAAAExhdmM2MC4zMQAAAAAAAAAAAAAAACQCowAAAAAAAAMpso+sIAAAAAAAAAAAAAAAAAD/80DEAAAAA0gAAAAATEFNRTMuMTAwVVVVVVVVVVVVVUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/zQsRbAAADSAAAAABVVVVVVVVVVVVVVVVVVVVVVVVVVUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/zQMSkAAADSAAAAABVVVVVVVVVVVVVVVVVVVVVVVVVTEFNRTMuMTAwVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NCxKMAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVTEFNRTMuMTAwVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NAxKQAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/80LEowAAA0gAAAAAVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVU=";   /* 0.1 s of silence (ffmpeg anullsrc): what the first tap plays to unlock the one audio element */
  const fnv=t=>{let h=2166136261;t=String(t||"");for(let i=0;i<t.length;i++){h^=t.charCodeAt(i);h=Math.imul(h,16777619)}return(h>>>0).toString(16)};
  function loadClips(){
    if(CLIPS_P)return CLIPS_P;CLIPS={};
    try{CLIPS_P=fetch("assets/audio/tour/index.json?v="+VERSION,{cache:"no-cache"}).then(r=>r.ok?r.json():null).then(j=>{if(j&&j.clips&&typeof j.clips==="object")CLIPS=j.clips}).catch(()=>{})}catch(e){CLIPS_P=Promise.resolve()}
    return CLIPS_P;
  }
  const clipOf=(key,text)=>{const c=key&&CLIPS&&CLIPS[key];return c&&c.h===fnv(text)&&/^[a-z0-9-]+\.mp3$/.test(c.file||"")?"assets/audio/tour/"+c.file:""};
  const spoken=st=>st&&(st.say||st.text)||"";
  /* the engine of this tour, decided once: "clip" only when every spoken step has its recording */
  function engine(){
    if(!T)return"device";if(T.eng)return T.eng;
    const list=steps().filter(x=>x.id!=="mode");
    T.eng=typeof Audio!=="undefined"&&list.length&&list.every(x=>clipOf(kindOf(T.kind)+"-"+x.id,spoken(x)))?"clip":"device";
    return T.eng;
  }
  /* one audio element for the whole tour, started inside the tap (in-app browsers only allow sound that a tap started) */
  function unlock(){
    try{if(typeof Audio==="undefined")return;if(!PLAYER){PLAYER=new Audio();PLAYER.preload="auto"}
      if(!PLAYER.src||PLAYER.paused){PLAYER.src=SILENT;
        const p=PLAYER.play();if(p&&p.catch)p.catch(()=>{})}}catch(e){}
    try{const s=W.speechSynthesis;if(s&&!s.speaking&&typeof SpeechSynthesisUtterance!=="undefined"){const u=new SpeechSynthesisUtterance(" ");u.volume=0;s.speak(u)}}catch(e){}
  }
  function hush(){try{if(W.speechSynthesis)W.speechSynthesis.cancel()}catch(e){}try{if(AUD){AUD.onended=AUD.onerror=null;AUD.pause()}}catch(e){}AUD=null;UTT=null}
  /* speaks the step's words (his recording when the tour runs on recordings); calls done() at the end (or at once when muted / no voice) */
  function speak(text,done,key){
    hush();let fired=false;const fin=()=>{if(fired)return;fired=true;done&&done()};
    if(muted()){fin();return false}
    const url=engine()==="clip"?clipOf(key,text):"";
    if(url){
      try{const a=PLAYER||(PLAYER=new Audio());AUD=a;const back=()=>{if(AUD!==a||fired)return;AUD=null;if(T)T.eng="device";if(!device())fin()};
        a.onended=()=>{if(AUD===a){AUD=null;fin()}};a.onerror=back;a.src=url;
        const p=a.play();if(p&&p.catch)p.catch(back);T&&(T.spoken=text);T&&(T.clip=url);return true}catch(e){}
    }
    return device();
    function device(){
    if(!W.speechSynthesis||typeof SpeechSynthesisUtterance==="undefined"){fin();return false}
    try{const u=new SpeechSynthesisUtterance(text);const v=voice();if(v){u.voice=v;u.lang=v.lang||"en-GB"}else u.lang="en-GB";u.rate=1;u.pitch=1;u.volume=1;u.onend=fin;u.onerror=fin;UTT=u;W.speechSynthesis.speak(u);T&&(T.spoken=text);T&&(T.voice=v?v.name:"");return true}catch(e){fin();return false}
    }
  }
  /* the time a reader needs (about 15 letters a second), between 4 and 20 seconds */
  const readMs=t=>Math.max(4000,Math.min(20000,String(t||"").length*65))*speed();

  /* ---------- the lock ---------- */
  function lockOn(){
    if(lock)return;lock=D.createElement("div");lock.id="lc132-lock";lock.setAttribute("aria-hidden","true");D.body.appendChild(lock);
    D.documentElement.classList.add("lc132-locked");
  }
  function lockOff(){if(lock){lock.remove();lock=null}D.documentElement.classList.remove("lc132-locked")}
  function nudge(){if(!box)return;box.classList.remove("is-nudge");void box.offsetWidth;box.classList.add("is-nudge")}

  /* ---------- running the tour ---------- */
  function start(from,mode,kind){
    unlock();stats("start");end(false,true);
    T={i:0,from:from||"",mode:mode==="auto"||mode==="manual"?mode:"",kind:kindOf(kind),paused:false};
    if(T.mode){T.i=1;stats(T.mode)}
    save();lockOn();show();
    try{W.dispatchEvent(new CustomEvent("lc132-start",{detail:{mode:T.mode,from:T.from,kind:T.kind}}))}catch(e){}
  }
  function setMode(m){if(!T)return;unlock();T.mode=m==="auto"?"auto":"manual";stats(T.mode);go(1);
    try{if(typeof LC135!=="undefined")LC135._t.event("tour_start",{mode:T.mode})}catch(e){}}
  function end(done,quiet){
    const was=!!T;hush();clearTimeout(timer);clearTimeout(wd);clearTimeout(auto);
    const s=ls.get(K,{})||{};s.on=false;ls.set(K,s);if(done)stats("done");
    const t=T;T=null;if(ring){ring.remove();ring=null}if(box){box.remove();box=null}lockOff();
    if(!was||quiet)return;
    if(!done&&t){try{if(typeof LC139!=="undefined")LC139.reason("tour","ended_at_"+((TOURS[kindOf(t.kind)][t.i]||{}).id||t.i))}catch(e){}}   /* 9.103.0: why the tour stopped early */
    try{W.dispatchEvent(new CustomEvent("lc132-done",{detail:{done:!!done,kind:t?kindOf(t.kind):"app",from:t?t.from:""}}))}catch(e){}
    if(done&&t&&kindOf(t.kind)==="app"&&(t.from==="dm"||fromDm())&&typeof LC135!=="undefined"){try{LC135.tourDone()}catch(e){}}
  }
  function go(i){
    if(!T)return;hush();clearTimeout(auto);clearTimeout(wd);
    T.i=Math.max(T.mode?1:0,Math.min(steps().length-1,i));fix=0;save();show();
  }
  function show(){
    if(!T)return;const st=steps()[T.i];clearTimeout(timer);if(ring){ring.remove();ring=null}
    lockOn();
    const want=st.route?"#"+st.route:null;
    if(want&&here()!==want){T.nav=want;try{location.hash=want}catch(e){}}
    card(st);
    let n=0;const find=()=>{if(!T||steps()[T.i]!==st)return;const el=target(st);if(el){light(el,st);return}if(++n<30)timer=setTimeout(find,120)};
    if(st.sel)timer=setTimeout(find,want?250:0);
    play(st);
    /* watchdog: a stop never takes longer than 40 s in automatic mode */
    clearTimeout(wd);if(T.mode==="auto"&&!st.last)wd=setTimeout(()=>{if(T&&steps()[T.i]===st&&!T.paused)go(T.i+1)},40000*speed());
  }
  /* the voice and, in automatic mode, the move to the next stop */
  function play(st,force){
    if(!T||!st||st.id==="mode")return;
    if(!force&&T.said===T.i&&Date.now()-(+T.saidAt||0)<1500)return;   /* the same step never starts its voice twice in a row */
    T.said=T.i;T.saidAt=Date.now();
    if(!T.ready){const mine0=T.i;Promise.all([voicesReady(),loadClips()]).then(()=>{if(T){T.ready=true;if(T.i===mine0&&!T.paused){T.said=-1;play(st)}}});return}
    const t0=Date.now(),min=readMs(st.text),mine=T.i;let said=false;
    const next=()=>{if(!T||T.i!==mine||T.paused)return;said=true;if(T.mode!=="auto")return;
      const rest=Math.max(0,min-(Date.now()-t0));clearTimeout(auto);auto=setTimeout(()=>{if(!T||T.i!==mine||T.paused)return;if(st.last)finish();else go(T.i+1)},Math.max(rest,600*speed()))};
    const spoke=speak(spoken(st),next,kindOf(T.kind)+"-"+st.id);
    if(!spoke&&T&&T.mode==="auto"){/* no voice: the reading time alone */}
    T.playing=spoke;
  }
  function pause(){if(!T||T.mode!=="auto")return;T.paused=true;hush();clearTimeout(auto);clearTimeout(wd);card(steps()[T.i])}
  function resume(){if(!T)return;unlock();T.paused=false;card(steps()[T.i]);play(steps()[T.i],true)}
  function finish(){end(true)}
  function target(st){for(const s of st.sel||[]){let el=null;try{el=Q(s)}catch(e){}if(el&&el.getClientRects().length&&el.getBoundingClientRect().height>0)return el}return null}
  function light(el,st){
    if(ring){ring.remove();ring=null}
    try{el.scrollIntoView({block:st&&st.point?"nearest":"center",inline:"nearest",behavior:"smooth"})}catch(e){}
    ring=D.createElement("div");ring.className="lc132-ring"+(st&&st.point?" is-point":"");ring.setAttribute("aria-hidden","true");D.body.appendChild(ring);
    /* 9.109.0: the ring follows its element every frame (smooth scroll, a list that renders later, a resize): it used to be placed at
       0.4 s and 0.9 s only and then sat next to the part it talks about; a tall element gets the ring on its visible part. 9.138.0: a page that is drawn
       again puts a new element there: the ring finds it (it stayed behind on the first line of the first stop) */
    const me=ring;
    const place=()=>{if(ring!==me)return;if(!el.isConnected){const n=target(st);if(!n)return;el=n;try{el.scrollIntoView({block:st&&st.point?"nearest":"center",inline:"nearest",behavior:"smooth"})}catch(e){}}const r=el.getBoundingClientRect(),vh=W.innerHeight,top=Math.max(r.top,6),bot=Math.min(r.bottom,vh-6),h=Math.max(20,bot-top);
      const css="top:"+Math.round(top-6)+"px;left:"+Math.round(r.left-6)+"px;width:"+Math.round(r.width+12)+"px;height:"+Math.round(h+12)+"px;transition:none";if(me.style.cssText!==css)me.style.cssText=css};
    const loop=()=>{if(ring!==me)return;place();requestAnimationFrame(loop)};loop();
  }
  function card(st){
    if(!T)return;
    if(!box){box=D.createElement("div");box.id="lc132-card";box.setAttribute("role","dialog");box.setAttribute("aria-label",label());box.setAttribute("aria-live","polite");D.body.appendChild(box)}
    const i=T.i,m=muted(),autoOn=T.mode==="auto",lang=(()=>{try{return LC117.current()}catch(e){return"en"}})();
    const head='<div class="lc132-top"><span class="lc132-face">'+face()+'</span><div><p class="lc132-k">'+(st.stop?label()+" · stop "+st.stop+" of "+stops():label())+(T.mode?" · "+(autoOn?"automatic":"manual"):"")+'</p><h3>'+E(st.title)+"</h3></div>"
      +'<button type="button" class="lc132-ic" data-lc132="mute" aria-pressed="'+(m?"true":"false")+'" aria-label="'+(m?"Turn the voice on":"Mute the voice")+'" title="'+(m?"Voice off":"Voice on (English)")+'">'+(m?"🔇":"🔊")+"</button>"
      +'<button type="button" class="lc132-x" data-lc132="end" aria-label="End the tour">×</button></div>';
    const dots='<div class="lc132-dots" aria-hidden="true">'+Array.from({length:stops()},(x,j)=>j+1).map(k=>'<i class="'+(k<st.stop?"is-done":k===st.stop?"is-on":"")+'"></i>').join("")+"</div>";
    let btns="";
    if(st.id==="mode")btns='<div class="lc132-modes"><button type="button" class="btn btn-primary btn-sm" data-lc132="auto">'+ic("play")+' Automatic · I talk you through it</button><button type="button" class="btn btn-ghost btn-sm" data-lc132="manual">'+ic("hand-pointer")+" Manual · I tap Next</button></div>";
    else if(st.last&&T.kind==="pro")btns='<div class="lc132-modes"><button type="button" class="btn btn-primary" data-lc132="up">'+ic("bolt")+" "+E(proCta())+"</button>"
      +(fromDm()||T.from==="dm"?'<button type="button" class="btn btn-ghost btn-sm" data-lc132="dm">'+ic("comments")+" Back to my messages</button>":"")
      +(i>1?'<button type="button" class="btn btn-quiet btn-sm" data-lc132="back">Back</button>':"")+"</div>";
    else if(st.last)btns='<div class="btn-row">'+(i>1?'<button type="button" class="btn btn-ghost btn-sm" data-lc132="back">Back</button>':"")
      +(fromDm()||T.from==="dm"?'<button type="button" class="btn btn-primary btn-sm" data-lc132="dm">'+ic("comments")+" Back to my messages</button>"
        :'<button type="button" class="btn btn-gold btn-sm" data-lc132="trial">'+ic("star")+' '+(typeof LC173!=="undefined"?LC173.smallHTML():"Try Pro free")+'</button><a class="btn btn-primary btn-sm" href="#coach-chat" data-lc132="chat">Ask me in the chat</a>')+"</div>";
    else btns='<div class="btn-row">'+(i>1?'<button type="button" class="btn btn-ghost btn-sm" data-lc132="back">Back</button>':"")
      +(autoOn?(T.paused?'<button type="button" class="btn btn-primary btn-sm" data-lc132="resume">'+ic("play")+" Resume</button>":'<button type="button" class="btn btn-ghost btn-sm" data-lc132="pause">'+ic("pause")+" Pause</button>")+'<button type="button" class="btn btn-quiet btn-sm" data-lc132="next">Skip</button>'
        :'<button type="button" class="btn btn-primary btn-sm" data-lc132="next">Next</button>')+"</div>";
    box.innerHTML=head+'<p class="lc132-text">'+E(st.text)+"</p>"+(st.stop?dots:"")+btns
      +(lang&&lang!=="en"&&st.id!=="mode"?'<p class="lc132-sub">Voice in English · the text above is in your language</p>':"");
  }

  const proCta=()=>{try{return LC173.cta()}catch(e){return"Start Pro"}};   /* 9.129.0: always the first month */
  /* ---------- the lock: nothing outside the card can be used ---------- */
  function onClick(e){
    const t=e.target;
    if(T&&lock&&!(box&&box.contains(t))){                 /* a tap outside the tour card: swallowed */
      if(t&&t.closest&&(t.closest("#lc132-card")))return;
      e.preventDefault();e.stopPropagation();if(e.stopImmediatePropagation)e.stopImmediatePropagation();nudge();return;
    }
    const b=t&&t.closest&&t.closest("[data-lc132]");if(!b)return;const a=b.getAttribute("data-lc132");
    if(a==="start"){e.preventDefault();unlock();start("page",b.getAttribute("data-mode")||"",b.getAttribute("data-kind")||"pro");return}
    if(!T)return;e.preventDefault();
    if(a==="next"||a==="back")unlock();
    if(a==="next")go(T.i+1);else if(a==="back")go(T.i-1);else if(a==="end")end(false);
    else if(a==="auto"||a==="manual")setMode(a);
    else if(a==="pause")pause();else if(a==="resume")resume();
    else if(a==="mute"){ls.set(KM,!muted());if(muted())hush();else unlock();card(steps()[T.i]);if(!muted()&&!T.paused)play(steps()[T.i],true);else if(T.mode==="auto"&&!T.paused){/* the reading time takes over */clearTimeout(auto);const mine=T.i,st=steps()[mine];auto=setTimeout(()=>{if(T&&T.i===mine&&!T.paused){if(st.last)finish();else go(mine+1)}},readMs(st.text)*0.6)}}
    else if(a==="dm")finish();
    else if(a==="chat"){end(true);location.hash="#coach-chat"}
    else if(a==="up"){end(true);try{W.dispatchEvent(new CustomEvent("lc132-upgrade",{detail:{from:"pro-tour"}}))}catch(x){}
      if(!W.__lc140Up){try{LC173.open({from:"pro_tour"})}catch(x){location.hash="#new-year"}}}
  }
  const OK_KEYS=["Tab","Escape","Enter"," ","Spacebar"];
  function onKey(e){
    if(!T)return;
    if(e.key==="Escape"){e.preventDefault();end(false);return}
    if(lock&&!(box&&box.contains(e.target))&&OK_KEYS.indexOf(e.key)<0){e.preventDefault();e.stopPropagation()}
    if(lock&&(e.key==="Enter"||e.key===" ")&&!(box&&box.contains(e.target))){e.preventDefault();e.stopPropagation()}
  }
  /* a route change that is not the tour's (the back button, a link): back to the stop's page */
  function onHash(){
    if(!T)return;const st=steps()[T.i],want=st&&st.route?"#"+st.route:null;
    if(T.nav&&here()===T.nav){T.nav=null;return}
    if(want&&here()!==want&&fix<3){fix++;T.nav=want;setTimeout(()=>{if(T&&here()!==want)location.hash=want},0)}
  }
  function guardFocus(e){if(T&&lock&&box&&e.target&&!box.contains(e.target)&&e.target!==D.body){try{const f=box.querySelector("button,a");if(f)f.focus({preventScroll:true})}catch(x){}}}

  function mount(el){
    el.innerHTML='<div class="panel pad lc132-page"><span class="lc132-face">'+face()+'</span><h1>The Pro Tour</h1><p>About 2 minutes inside the real app: every course and level, the MSPC trainer on my games, deep coaching on every game, the schedule that follows you, the Labs and Ranked MSPC. Automatic with my voice, or at your own pace.</p><div class="btn-row"><button type="button" class="btn btn-primary" data-lc132="start" data-mode="auto">'+ic("play")+' Automatic tour</button><button type="button" class="btn btn-ghost" data-lc132="start" data-mode="manual">Manual tour</button><a class="btn btn-quiet" href="#upgrades">See Pro</a></div></div>';
    if(!T)setTimeout(()=>{if(!T&&here()==="#"+ROUTE)start("link","","pro")},350);
    return null;
  }
  function afterRender(){
    /* a tour left open (reload) resumes where it was, locked again */
    if(!T){const s=cur();if(s){T={i:+s.i||0,from:s.from||"resume",mode:s.mode||"",kind:kindOf(s.kind),paused:s.mode==="auto"};if(!T.mode)T.i=0;lockOn();card(steps()[T.i])}}
    if(!T)return;
    const st=steps()[T.i];if(!st)return;
    if(st.route&&here()==="#"+st.route&&st.sel){clearTimeout(timer);let n=0;const find=()=>{if(!T||steps()[T.i]!==st)return;const el=target(st);if(el){light(el,st);return}if(++n<25)timer=setTimeout(find,120)};timer=setTimeout(find,150)}
  }
  function css(){
    if(Q("#lc132-css"))return;const s=D.createElement("style");s.id="lc132-css";
    const Z=2147483000;
    s.textContent="#lc132-lock{position:fixed;inset:0;z-index:"+Z+";background:transparent;cursor:not-allowed;touch-action:none}"
      +"#lc132-card{position:fixed;z-index:"+(Z+2)+";left:50%;bottom:calc(16px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);width:min(440px,calc(100vw - 24px));max-height:70vh;overflow:auto;background:#1e293b;border:1px solid #38bdf8;border-radius:16px;padding:14px 16px;box-shadow:0 18px 40px rgba(0,0,0,.55);color:#e2e8f0}"
      +"#lc132-card.is-nudge{animation:lc132n .35s}@keyframes lc132n{0%,100%{transform:translateX(-50%)}30%{transform:translateX(calc(-50% - 6px))}70%{transform:translateX(calc(-50% + 6px))}}"
      +"#lc132-card h3{margin:0;font-size:1.05rem}#lc132-card p{margin:.4rem 0;line-height:1.45;font-size:.95rem}.lc132-k{margin:0!important;font-size:.72rem!important;letter-spacing:.06em;text-transform:uppercase;color:#38bdf8}"
      +".lc132-top{display:flex;gap:8px;align-items:center}.lc132-top>div{flex:1;min-width:0}.lc132-face{display:inline-flex;width:44px;height:44px;border-radius:50%;overflow:hidden;flex:none}"
      +".lc132-x,.lc132-ic{background:none;border:0;color:#94a3b8;font-size:1.3rem;line-height:1;cursor:pointer;padding:6px 8px;border-radius:8px;min-width:36px;min-height:36px}.lc132-ic{font-size:1.1rem;background:#0f172a}"
      +".lc132-dots{display:flex;gap:6px;margin:.3rem 0 .6rem}.lc132-dots i{width:22px;height:5px;border-radius:3px;background:#334155}.lc132-dots i.is-on{background:#38bdf8}.lc132-dots i.is-done{background:#0ea5e9;opacity:.55}"
      +".lc132-modes{display:grid;gap:8px;margin-top:6px}.lc132-sub{font-size:.75rem!important;color:#94a3b8}"
      +".lc132-ring{position:fixed;z-index:"+(Z+1)+";border:2px solid #38bdf8;border-radius:14px;box-shadow:0 0 0 4px rgba(56,189,248,.25),0 0 0 9999px rgba(2,6,23,.45);pointer-events:none;transition:all .25s ease}.lc132-ring.is-point{border-color:#fbbf24;box-shadow:0 0 0 4px rgba(251,191,36,.3),0 0 0 9999px rgba(2,6,23,.45)}"
      +".lc132-page{max-width:560px;margin:16px auto;text-align:center}.lc132-page .btn-row{justify-content:center}"
      +"@media (max-width:420px){#lc132-card{bottom:calc(8px + env(safe-area-inset-bottom,0px))}}";
    D.head.appendChild(s);
  }
  function init(){
    try{
      css();loadClips();D.addEventListener("click",onClick,true);D.addEventListener("keydown",onKey,true);W.addEventListener("hashchange",onHash);D.addEventListener("focusin",guardFocus);
      ["pointerdown","mousedown","touchstart"].forEach(ev=>D.addEventListener(ev,e=>{if(T&&lock&&!(box&&box.contains(e.target))){e.stopPropagation()}},true));
      try{if(W.speechSynthesis&&W.speechSynthesis.addEventListener)W.speechSynthesis.addEventListener("voiceschanged",()=>{if(!T)VOICE=null})}catch(e){}
      if(typeof MOUNT!=="undefined"){MOUNT[ROUTE]=mount;try{DOC_TITLES[ROUTE]="The Pro Tour";ROUTE_TITLES[ROUTE]="Pro Tour"}catch(e){}}
      try{const lv=LC26.levels,o=lv.minLevel;if(lv&&!lv.__lc132){lv.__lc132=1;lv.minLevel=r=>r===ROUTE||(T&&steps().some(x=>x.route===r))?1:o(r)}}catch(e){}   /* 9.105.0: a tour stop is never locked by a level */
    }catch(e){console.error("lc132",e)}
  }
  return{init:init,afterRender:afterRender,mount:mount,start:start,end:end,running:()=>!!T,version:VERSION,
    _t:{STEPS:STEPS,TOURS:TOURS,fnv:fnv,clipOf:clipOf,setClips:c=>{CLIPS=c;CLIPS_P=Promise.resolve()},spoken:spoken,engine:engine,voice:voice,cur:cur,go:go,state:()=>T,setMode:setMode,pause:pause,resume:resume,readMs:readMs,muted:muted,locked:()=>!!lock}};
})();
/*@@end lc132*/
