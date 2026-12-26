/*@@module lc135*/
/* LC135 (9.99.0): the in-app DM after the personal link, the conversion part (sql/20261210300000_lc135_dm_tour_checkin.sql).
   1. "Select your language" at the top of the DM (the LC129 guest thread and the coach chat): LC117 translates the page, the tour
      texts and the automatic messages; a language other than English or Dutch gets the note that Kyenzo himself only reads English
      and Dutch. Kyenzo's own messages and the person's own messages are never translated (data-lc117-keep). The tour voice is English.
   2. The complete review of their last lost game (LC42's first review, lc42-onb), since 9.102.0 with nothing locked: a bar with every
      mistake, Previous / Next ("Mistake i of n"); per mistake What went wrong (LC83.diagnose), Your thought process (the instinct list
      of LC103 and the blind spot), What you should have thought (MSPC step by step, each step explained in plain words in the text,
      Specifics with the pawn structure of the position: closed / open / half-open centre, an isolated pawn; LC93's board facts) and
      the Working Point with its Alarm Signal and Active Thought, each defined in one line. The board opens large (× to close).
      "I've seen my review: what's next?" = LC138.step('review_done'): the server posts ONE message (schedule + the Pro Tour).
   3. Pro tour (LC132, manual or automatic, the page locked around it); its end = LC138.step('tour_done'): the card that opens the
      personal training schedule (#my-plan, LC138). The last 10 to 100 games are analysed in the background from review_done on
      (LC126.makeFramework). The 9.99.0 gift / Pro / "Not for me" block is gone (LC138's offer replaces it); the check-in and the
      book downsell still come from the server (lc135_tick, triggers), once per link.
   4. Notifications: a new message from Kyenzo (the LC129 thread) or from a friend (LC46 DMs): a note, "(n)" in the tab title and the
      app badge; during the tour they wait until it is done.
   Owner: #dm-funnel gets the state per person and the check-in / downsell settings (lc135_admin, lc135_cfg_save).
   Suite: python tests/run.py r999, python3 tests/lc135_sql.test.py. */
const LC135=(()=>{
  "use strict";
  const VERSION="9.105.0",K="lc135",K_INV="lc126-inv",KEEP_LANGS=["en","nl"];
  const D=document,W=window,Q=(s,r)=>(r||D).querySelector(s),QA=(s,r)=>Array.from((r||D).querySelectorAll(s));
  const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const ic=n=>{try{return icon(n)}catch(e){return""}};
  const say=(m,k)=>{try{toast(m,k||"")}catch(e){}};
  const ls={get:(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
  const sess=()=>{try{return LC26.sync.session()}catch(e){return null}};
  const owner=()=>{try{return !!(LC49.owner()||Admin.active)}catch(e){return false}};
  const route=()=>{let h="";try{h=decodeURIComponent(String(location.hash||"").replace(/^#/,"")).toLowerCase()}catch(e){h=""}return h.split(/[\/?&]/)[0]};
  const tourOn=()=>{try{return typeof LC132!=="undefined"&&LC132.running()}catch(e){return false}};
  function endpoint(){let u="",k="";try{const c=CONFIG.features.supabase;u=c.url;k=c.anonKey}catch(e){}return/^https:\/\//.test(u||"")&&k?{u:String(u).replace(/\/+$/,""),k:k}:null}
  async function anon(fn,args){
    const ep=endpoint();if(!ep)return null;
    try{const r=await fetch(ep.u+"/rest/v1/rpc/"+fn,{method:"POST",credentials:"omit",headers:{"Content-Type":"application/json",apikey:ep.k,Authorization:"Bearer "+ep.k},body:JSON.stringify(args||{})});return r.ok?await r.json():null}catch(e){return null}
  }
  async function rpc(fn,args){
    try{const t=await LC26.sync.token();if(!t)return{status:401,data:null};
      return await LC26.sync.http("/rest/v1/rpc/"+fn,{method:"POST",headers:{Authorization:"Bearer "+t},body:JSON.stringify(args||{})})}catch(e){return{status:0,data:null}}
  }
  const inv=()=>{const v=ls.get(K_INV,null);return v&&v.t&&/^[A-Za-z0-9_-]{8,24}$/.test(v.t)?v:null};

  /* ---------- state per link (device) ---------- */
  const st=()=>{const s=ls.get(K,{})||{};return s&&typeof s==="object"?s:{}};
  const put=o=>{const s=Object.assign(st(),o);ls.set(K,s);return s};
  const unlocked=()=>{const s=st(),v=inv();return !!(s.unlocked&&(!v||!s.t||s.t===v.t))};
  async function event(e,data){
    const v=inv();if(!v)return null;
    const r=await anon("lc135_event",{p_token:v.t,p_event:e,p_data:data||{}});
    if(r&&r.ok&&Array.isArray(r.messages)&&r.messages.length&&typeof LC129!=="undefined"){try{const th=LC129._t.th()||{};LC129._t.setTH(Object.assign({},th,{messages:r.messages}))}catch(x){}}
    return r;
  }

  /* ================= 1. the language bar ================= */
  const NOTE="The automatic messages come in your language. If you want to talk to Kyenzo himself, write in English or Dutch: he answers only in those two languages.";
  const curLang=()=>{try{return LC117.current()||"en"}catch(e){return"en"}};
  function langHTML(){
    if(typeof LC117==="undefined")return"";
    const cur=curLang(),L=LC117.langs();
    return'<div class="lc135-lang" data-lc135-langbox><label data-lc117-keep>'+ic("language")+' <span>Select your language</span> <select data-lc135-lang aria-label="Select your language">'
      +L.map(x=>'<option value="'+E(x[0])+'"'+(x[0]===cur?" selected":"")+">"+E(x[1])+(x[2]&&x[2]!==x[1]?" · "+E(x[2]):"")+"</option>").join("")+"</select></label>"
      +(KEEP_LANGS.indexOf(cur)<0?'<p class="lc135-note" role="note" data-lc117-keep data-lc135-note>'+E(NOTE)+'</p><p class="lc135-note is-tr" data-lc135-note-tr>'+E(NOTE)+"</p>":"")+"</div>";
  }
  function repaintLang(){
    QA("[data-lc135-langbox]").forEach(b=>{b.outerHTML=langHTML()});
    /* the translated copy of the note only stays when it really differs from the English one */
    setTimeout(()=>QA("[data-lc135-note-tr]").forEach(p=>{if(p.textContent.trim()===NOTE)p.hidden=true}),2500);
  }
  async function setLang(code){
    if(typeof LC117==="undefined")return;
    try{await LC117.set(code)}catch(e){}
    repaintLang();event("lang",{lang:code}).catch(()=>{});
    if(KEEP_LANGS.indexOf(code)<0)say(NOTE,"");
  }

  /* ================= 2. the review card ================= */
  const NAMES={M:"Move: what their last move did",S:"Specifics: the whole board",P:"Priorities: your checks, captures and attacks",C:"Calculation: check the line"};
  /* 9.102.0: every MSPC step explained in plain words inside the text */
  const EXPLAIN={M:"Move, the 1st MSPC step, means: before anything else, look at what their last move did: what it attacks, threatens or stopped defending.",
    S:"Specifics, the 2nd step, means: read the whole board (material, loose pieces, king safety, the pawn structure) and make a plan from it.",
    P:"Priorities, the 3rd step, means: list your checks, captures and attacks first, because forcing moves decide most games.",
    C:"Calculation, the 4th step, means: before you play the move, follow the line to the end against their best reply."};
  const TRIPLE_T="This review follows my Triple-T method: Think (how you think during the game: MSPC on every move), Theory (what you need to know) and Trim (cutting your mistakes out by reviewing your own games, like this one).";
  const WP_DEF="Working Point = the one habit to fix first. Alarm Signal = the moment on the board that tells you to switch it on. Active Thought = the exact question you then ask yourself.";
  /* the pawn structure in the centre, for Specifics: closed / open / half-open, an isolated d-pawn */
  function structureOf(fen){
    const rows=String(fen||"").split(" ")[0].split("/");if(rows.length!==8)return null;
    const at={};rows.forEach((row,ri)=>{let f=0;for(const ch of row){if(/\d/.test(ch)){f+=+ch;continue}at["abcdefgh"[f]+(8-ri)]=ch;f++}});
    const pawns=(file,c)=>{const o=[];for(let r=1;r<=8;r++)if(at[file+r]===c)o.push(r);return o};
    const wd=pawns("d","P"),we=pawns("e","P"),bd=pawns("d","p"),be=pawns("e","p");
    /* 9.125.0: exactly what stands there (which file, whose pawn), nothing that needs a guess */
    const blocked=(w,b)=>w.some(r=>b.indexOf(r+1)>=0),dn=wd.length+bd.length,en=we.length+be.length;
    const iso=(c)=>pawns("d",c).length&&!pawns("c",c).length&&!pawns("e",c).length;
    if(blocked(wd,bd)&&blocked(we,be))return{k:"closed",text:"The centre is closed here: the d- and e-pawns block each other. Specifics then means playing on the wings with pawn breaks, and bringing the knights to good squares before the bishops."};
    if(!dn&&!en)return{k:"open",text:"The centre is open here (no pawns on the d- and e-file): Specifics then means open lines for the rooks and bishops, and a king that stays in the middle is easy to attack."};
    if(iso("P")||iso("p"))return{k:"iqp",text:(iso("P")?"White":"Black")+" has an isolated pawn on the d-file: no pawn can guard it. That side plays for activity, the other side blocks the square in front of it and trades pieces."};
    const open=[["d",dn],["e",en]].filter(x=>!x[1]).map(x=>x[0]);
    if(open.length)return{k:"file",text:"The "+open[0]+"-file is open: there are no pawns on it. Specifics then means: put a rook on it before they do."};
    const half=[["d",wd,bd],["e",we,be]].filter(x=>!x[1].length!==!x[2].length)[0];
    if(half)return{k:"half",text:"The "+half[0]+"-file is half-open: only "+(half[1].length?"White":"Black")+" has a pawn on it, so the rooks of "+(half[1].length?"Black":"White")+" can press against that pawn."};
    return{k:"fluid",text:"The centre is still fluid: both sides have a pawn on the d- and the e-file, so every pawn trade changes which lines open."};
  }
  function game(){try{return Store.get("lc42-onb",null)||null}catch(e){return ls.get("lc42-onb",null)}}
  function mistakes(){
    const s=game(),l=(s&&s.m&&Array.isArray(s.m.list)?s.m.list:[]).filter(x=>x&&x.fen&&x.bestUci&&x.played);
    return l.slice().sort((a,b)=>(+b.loss||0)-(+a.loss||0)).slice(0,8);
  }
  const side=()=>{const s=game();return s&&s.g1&&s.g1.color==="b"?"b":"w"};
  const sanOf=x=>(x.played&&(x.played.san||x.played.from+x.played.to))||"";
  const uciOf=p=>p?(typeof p==="string"?p:(p.from||"")+(p.to||"")+(p.promotion||"")):"";
  const moveNo=x=>{const n=+x.no||+String(x.fen).split(" ")[5]||0;return n?(n+(String(x.fen).split(" ")[1]==="b"?"...":".")):""};
  const CACHE={};
  function analyse(x){
    const key=x.fen+"|"+uciOf(x.played);if(CACHE[key])return CACHE[key];
    const a={x:x,d:null,facts:{}};
    try{if(typeof LC83!=="undefined")a.d=LC83.diagnose(LC83.item(x,side()))}catch(e){a.d=null}
    /* the four steps in facts of this position (LC83.explain, the same words as the first review): no stray tactic from move seven of a line */
    try{if(typeof LC83!=="undefined"&&LC83.explain){const e=LC83.explain(LC83.item(x,side())),L=a.d&&a.d.line||{},ps=sanOf(x),bs=a.d&&a.d.best||"";
      a.facts={M:[e.M],S:[e.S],P:[e.P],C:[(e.k==="C"?e.diag&&e.diag.what||"":""),L.ref?"After "+ps+" Stockfish plays "+L.ref+".":"",L.best&&bs?"With "+bs+": "+L.best+".":""]}}}catch(e){}
    return CACHE[key]=a;
  }
  const factText=f=>typeof f==="string"?f:f&&(f.text||f.t||f.say)||"";
  function focusOf(d){try{const F=LC129._t.FOCUS;return F[(d&&d.k)||"M"]||F.M}catch(e){return{alarm:"Their last move attacks something of yours.",thought:"What does their last move threaten?",wp:""}}}
  /* 9.111.0: the review in plain chess (LC145.concrete: what you played, the punishment, the better move and the MSPC step that finds it,
     all from the board and Stockfish's numbers, no guessing). The MSPC list shows the explanation of the step and facts of THIS position
     (LC83.explain), never a stock sentence, and marks the step where it went wrong. */
  function concreteOf(a){
    const x=a.x;if(a.cx!==undefined)return a.cx;
    let c=null;try{if(typeof LC145!=="undefined")c=LC145.concrete(Object.assign({},x,{played:x.played}))}catch(e){c=null}
    return a.cx=c;
  }
  /* 9.138.0: "Your last lost game", or "Your last lost 10-minute game" when a newer blitz game was passed over */
  function lastName(){try{const g=LC42._t.st().g1,k=g&&g.slow&&LC192.kindOf(g.pgn);return"Your last lost "+(k?k+" ":"")+"game"}catch(e){return"Your last lost game"}}
  function clockLine(x){try{const g=LC42._t.st().g1;return g&&g.pgn?LC192.lineHTML(g.pgn,x.fen):""}catch(e){return""}}
  function sectionsHTML(a){
    const x=a.x,d=a.d||{},best=x.bestSan||String(x.bestUci).slice(0,4),f=focusOf(d),c=concreteOf(a);
    const key=(c&&c.k)||d.k||x.k||"";
    let what="";
    if(c){try{what=LC145.concreteHTML(c)+clockLine(x)}catch(e){what=""}}
    if(!what){const pts=(+x.loss||0)>0?(+x.loss>=20?(+x.loss/100):(+x.loss)).toFixed(1):"";
      what="<p>"+E(d.error||d.why||x.text||("You played "+sanOf(x)+"; Stockfish prefers "+best+(pts?": about "+pts+" pawns better.":".")))+"</p>"}
    const mspc=["M","S","P","C"].map(k=>{const l=(a.facts[k]||[]).map(factText).filter(Boolean).slice(0,3);
      const st2=k==="S"?structureOf(x.fen):null,here=k===key;
      return'<li'+(here?' class="is-here"':"")+"><b>"+k+'</b><span><em>'+E(EXPLAIN[k])+"</em> "+(here?'<strong class="lc135-here">This is where it went wrong.</strong> ':"")+(st2?E(st2.text)+" ":"")+E(l.join(" "))+"</span></li>"}).join("");
    /* 9.112.0: the review makes its Working Point (the letter of the game's biggest mistake, once per game), names the pain and
       the fix, with ONE "Fix this with Pro" button (LC145's support sheet: Think / Theory / Trim, the coach anchor, the tour, checkout);
       and a ✨ "Explain it like a coach" on free AI (LC146: Chrome's own AI, or a free key in two taps) */
    let fix="",ai="";
    try{if(typeof LC145!=="undefined"){const all=mistakes(),top=all[0],tk=top&&(concreteOf(analyse(top))||{}).k||top&&top.k||key;
      const made=top?LC145.ensureWP(tk,"rev:"+String(top.fen).split(" ").slice(0,4).join(" ")):null;
      fix=(made?'<p class="small lc135-wpnew">'+ic("check")+" Added to your training schedule as a Working Point: <b>"+E(({M:"Move",S:"Specifics",P:"Priorities",C:"Calculation",T:"Clock"})[tk]||tk)+"</b>.</p>":"")
        +LC145.leakHTML({k:key,ph:x.ph||"",rec:false})}}catch(e){fix=""}
    try{if(typeof LC146!=="undefined"&&x.fen)ai=LC146.aiButton(a.d||{fen:x.fen,played:uciOf(x.played)||x.played,bestUci:x.bestUci,replyUci:x.replyUci},{fen:x.fen,color:side(),san:sanOf(x),num:+x.no||0})}catch(e){ai=""}
    let play="";try{if(typeof LC158!=="undefined"&&a.d)play=LC158.bar(a.d,{fen:x.fen,flip:side()==="b",played:x.played})}catch(e){play=""}   /* 9.125.0: both lines can be played on a board */
    return'<div class="lc135-sec"><h4>What happened</h4>'+what+play+ai+"</div>"
      +'<div class="lc135-sec"><h4>What you should have thought</h4><ol class="lc135-mspc">'+mspc+"</ol></div>"
      +'<div class="lc135-sec lc135-wp"><h4>Working Point'+(f.wp?": "+E(f.wp):"")+'</h4><p class="small muted">'+E(WP_DEF)+'</p><p><b>Alarm Signal</b> <span>(when)</span> '+E((d.alarm&&d.alarm.say)||f.alarm)+'</p><p><b>Active Thought</b> <span>(what you think)</span> '+E(f.thought)+"</p>"+fix+"</div>";
  }
  function thumbHTML(x){
    let svg="";const p=x.played||{};
    try{svg=LC126._t.boardSvg({fen:x.fen,from:p.from,to:p.to,flip:side()==="b",size:240,showBest:false})||""}catch(e){}
    return'<button type="button" class="lc135-thumb" data-lc135-board aria-label="Open the board large">'+(svg||'<span class="small">Open the board</span>')+'<span class="lc135-zoom">'+ic("expand")+" Tap to open</span></button>";
  }
  /* 9.111.0: the opening of the reviewed game: where it left the course (LC145 / LC126.openingExit), once per game */
  let OPEN=null;
  function openHTML(){const g=game()||{},p=g.g1&&g.g1.pgn;if(!p)return"";if(!OPEN||OPEN.p!==p){let t="";try{if(typeof LC145!=="undefined")t=LC145.openingLine(p,g.g1.color)}catch(e){t=""}OPEN={p:p,t:t}}
    return OPEN.t?'<p class="lc145-open" data-lc145-open>'+ic("book-open")+" "+E(OPEN.t)+"</p>":""}
  function reviewHTML(){
    const l=mistakes();if(!l.length)return"";
    /* 9.105.0 (LC140): before the app is installed only the biggest mistake is open; the rest and the next step wait for the install */
    let G=null;try{if(typeof LC140!=="undefined"&&LC140.gate)G=LC140.gate(l.length)}catch(e){G=null}
    const lockd=!!(G&&G.locked);
    const s=st();let sel=lockd?0:Math.max(0,Math.min(l.length-1,+s.sel||0));
    const a=analyse(l[sel]),done=reviewed();
    const chips=l.map((x,i)=>lockd&&i>0
      ?'<button type="button" class="lc135-chip is-locked" data-lc140-locked aria-disabled="true"><b>'+ic("lock")+" "+E(moveNo(x)+sanOf(x))+"</b></button>"
      :'<button type="button" class="lc135-chip'+(i===sel?" is-on":"")+'" data-lc135-pick="'+i+'" aria-pressed="'+(i===sel)+'"><b>'+E(moveNo(x)+sanOf(x))+"</b>"+((+x.loss||0)>0?"<small>−"+((+x.loss>=20?+x.loss/100:+x.loss)).toFixed(1)+"</small>":"")+"</button>").join("");
    return'<section class="lc135-rev" data-lc135-rev><p class="lc135-k">'+E(lastName())+' · complete review</p><h3>'+(l.length===1?"The mistake that cost you the game":"Every mistake of the game, the biggest first")+"</h3>"
      +'<p class="small lc135-tt">'+E(TRIPLE_T)+"</p>"+openHTML()
      +'<div class="lc135-bar" role="group" aria-label="The mistakes of the game">'+chips+"</div>"
      +'<div class="lc135-nav"><button type="button" class="btn btn-quiet btn-sm" data-lc135-step="-1"'+(sel===0?" disabled":"")+'>‹ Previous</button><span data-lc135-pos>Mistake '+(sel+1)+" of "+l.length+'</span><button type="button" class="btn btn-quiet btn-sm" data-lc135-step="1"'+(sel>=l.length-1||lockd?" disabled":"")+">Next ›</button></div>"
      +'<div class="lc135-grid">'+thumbHTML(a.x)+'<div class="lc135-secs">'+sectionsHTML(a)+"</div></div>"
      +(lockd?G.html:done?'<p class="lc135-after small" data-lc135-after>'+ic("check")+" Review done. Your training schedule is being built: see the message below.</p>"
        :(setTimeout(()=>{if(!AUTO&&!reviewed()){AUTO=true;reviewDone()}},1500),'<p class="lc135-after small" data-lc135-after>'+ic("check")+" Your training schedule is next: Kyenzo's message is right below.</p>"))
      +"</section>";
  }
  let AUTO=false;   /* 9.107.0: no "I've seen my review" button: the review is step 1, the next message comes by itself */
  const reviewed=()=>{const s=st(),v=inv();return !!(s.reviewed&&(!v||!s.t||s.t===v.t))};
  async function reviewDone(btn){
    if(btn)btn.disabled=true;
    put({reviewed:Date.now(),t:(inv()||{}).t||""});prefetch();
    const t0=Date.now()-6000;let r=null;try{if(typeof LC138!=="undefined")r=await LC138.step("review_done")}catch(e){r=null}
    repaint();
    setTimeout(()=>{if((+W.__lcChatAt||0)>t0)return;   /* reading the review: the card says that the next message is below */
      const ls2=Q("[data-lc129-list]");if(ls2)ls2.scrollTop=ls2.scrollHeight;const m=QA(".lc129-m, .lc72-msg");if(m.length)m[m.length-1].scrollIntoView({block:"end",behavior:"smooth"})},150);
    return r;
  }
  /* the founding yearly price: LC34's live pricing when it is loaded, else the default EUR 199.50 */
  let YEAR=19950;
  const eur=c=>"€"+(c/100).toFixed(2);
  const priceYear=()=>eur(YEAR);
  const priceWeek=()=>{try{const a=LC128._t.anchor(YEAR);return a&&a.week?eur(a.week):eur(Math.round(YEAR/52))}catch(e){return eur(Math.round(YEAR/52))}};
  async function loadPrice(){try{if(typeof LC34!=="undefined"&&LC34._t&&LC34._t.pricing){const p=await Promise.race([LC34._t.pricing(),new Promise(r=>setTimeout(()=>r(null),3000))]);
    if(p&&p.ok&&Array.isArray(p.yearly)){const c=+p.yearly[(p.tranche||4)-1]||+p.base||0;if(c>=1000&&c<100000)YEAR=c}}}catch(e){}}

  /* ---------- the large board ---------- */
  let BO=null;
  function openBoard(){
    const l=mistakes();if(!l.length)return;const s=st();const i=Math.max(0,Math.min(l.length-1,+s.sel||0)),x=l[i],flip=side()==="b";
    closeBoard();
    const o=D.createElement("div");o.id="lc135-ov";o.setAttribute("role","dialog");o.setAttribute("aria-modal","true");o.setAttribute("aria-label","The board");
    o.innerHTML='<div class="lc135-ovbox"><header><b>'+E(moveNo(x)+sanOf(x))+'</b><span class="small muted">Find the better move</span><button type="button" class="lc135-x" data-lc135-close aria-label="Close the board">×</button></header>'
      +'<div class="lc135-ovb" data-lc135-ovb></div><p class="lc135-ovs" data-lc135-ovs role="status">Your turn: which move is better than '+E(sanOf(x))+"?</p>"
      +'<div data-lc135-play></div><div class="btn-row" data-lc135-old><button type="button" class="btn btn-ghost btn-sm" data-lc135-show="played">Show my move</button><button type="button" class="btn btn-ghost btn-sm" data-lc135-show="best">Show the better move</button><button type="button" class="btn btn-quiet btn-sm" data-lc135-show="reset">Reset</button></div></div>';
    D.body.appendChild(o);
    const host=Q("[data-lc135-ovb]",o),stat=Q("[data-lc135-ovs]",o),best=String(x.bestUci).slice(0,4);
    try{BO=LC126.board(host,x.fen,{flip:flip,onMove:(r)=>{const u=r.from+r.to;
      if(u===best){stat.textContent="That's it: "+(x.bestSan||u)+". This is the move MSPC finds.";stat.className="lc135-ovs is-ok"}
      else{stat.textContent="Not this one. Try again, or tap The better move.";stat.className="lc135-ovs is-bad";setTimeout(()=>{try{BO&&BO.set(x.fen)}catch(e){}},900)}
      return true}})}catch(e){host.innerHTML='<p class="small">The board could not load.</p>'}
    o.__x=x;const cb=Q("[data-lc135-close]",o);if(cb)cb.focus();
    try{const d=analyse(x).d,pb=Q("[data-lc135-play]",o);if(d&&pb&&typeof LC158!=="undefined"){pb.innerHTML=LC158.bar(d,{fen:x.fen,flip:flip,played:x.played});if(pb.firstChild){const old=Q("[data-lc135-old]",o);if(old)old.remove()}LC158.attach(pb,{set:(fen,m)=>{if(BO)BO.set(fen,m?[m.from,m.to]:[])}})}}catch(e){}
  }
  function closeBoard(){const o=Q("#lc135-ov");if(o)o.remove();BO=null}
  function showMove(k){
    const o=Q("#lc135-ov");if(!o||!BO)return;const x=o.__x,stat=Q("[data-lc135-ovs]",o);
    try{BO.set(x.fen);if(k==="reset"){stat.textContent="Your turn: which move is better than "+sanOf(x)+"?";stat.className="lc135-ovs";return}
      const u=k==="best"?String(x.bestUci):uciOf(x.played);BO.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]||"q"});
      stat.textContent=k==="best"?"The better move: "+(x.bestSan||u)+".":"Your move in the game: "+sanOf(x)+".";stat.className="lc135-ovs "+(k==="best"?"is-ok":"is-bad")}catch(e){}
  }

  /* ---------- the games behind the training schedule: the last 100, analysed in the background ---------- */
  function who(){const v=inv()||{},s=game()||{};return{user:v.u||s.user||"",site:v.site||s.site||""}}
  function prefetch(){
    const w=who();if(!w.user||!/^(chesscom|lichess)$/.test(w.site)||typeof LC126==="undefined"||!LC126.makeFramework)return;
    if((+st().pre||0)>Date.now()-6*36e5)return;put({pre:Date.now()});
    try{if(typeof LC140!=="undefined"&&LC140.framework){LC140.framework(w.user,w.site);return}}catch(e){}   /* 9.109.0: LC140 runs the first 10, then the 100 */
    try{LC126.makeFramework(w.user,w.site,10).then(()=>LC126.makeFramework(w.user,w.site,100)).catch(()=>{})}catch(e){}
  }

  /* ================= 3. the tour, start and finish ================= */
  function startTour(mode){
    if(typeof LC132==="undefined")return;
    put({t:(inv()||{}).t||"",mode:mode});
    try{LC129._t&&D.querySelector(".lc129-sheet")&&D.querySelector(".lc129-sheet").remove()}catch(e){}
    event("tour_start",{mode:mode}).catch(()=>{});prefetch();
    LC132.start("dm",mode);
  }
  /* called by LC132 when the last stop is reached: everything opens, back to the messages */
  function tourDone(){
    put({unlocked:true,doneAt:Date.now(),t:(inv()||{}).t||st().t||""});
    event("tour_done").catch(()=>{});
    try{if(typeof LC138!=="undefined")LC138.step("tour_done").catch(()=>{})}catch(e){}
    flush();
    const v=inv();
    if(v&&v.done&&v.result==="ok"){location.hash="#coach-chat";return}
    try{if(typeof LC129!=="undefined"&&LC129.open)LC129.open()}catch(e){}
    setTimeout(()=>{const ls2=Q("[data-lc129-list]");if(ls2)ls2.scrollTop=ls2.scrollHeight},900);
  }

  /* ================= the top of the DM (LC129 sheet, coach chat) ================= */
  function topHTML(){return'<div class="lc135-top">'+langHTML()+"</div>"}
  function listTop(){try{return reviewHTML()}catch(e){return""}}
  function chatTop(){if(owner())return"";try{return'<div class="lc135-top is-chat">'+langHTML()+(inv()?reviewHTML():"")+"</div>"}catch(e){return""}}
  function repaint(){
    try{if(typeof LC129!=="undefined"&&Q(".lc129-sheet"))LC129._t.setTH(LC129._t.th())}catch(e){}
    QA("[data-lc135-rev]").forEach(r=>{if(!r.closest(".lc129-sheet")){const n=D.createElement("div");n.innerHTML=reviewHTML();if(n.firstChild)r.replaceWith(n.firstChild)}});
  }

  /* ================= 4. notifications ================= */
  let KN=-1,FN=-1,QUEUE=[],FPOLL=0;
  function title(){const t=Math.max(0,KN)+Math.max(0,FN);const base=D.title.replace(/^\(\d+\)\s*/,"");D.title=t>0?"("+t+") "+base:base;
    try{if(navigator.setAppBadge){t>0?navigator.setAppBadge(t):navigator.clearAppBadge&&navigator.clearAppBadge()}}catch(e){}}
  /* pages where a note would be in the way: the offer, a gift and, on the first day, the schedule they just opened (9.130.0; the bar "Kyenzo sent you a message" of LC140
     comes there by itself after a while, and the chat button has the number) */
  function calm(){const r=route();try{if(typeof LC186!=="undefined"&&LC186.trying())return true}catch(e){}if(/^(new-year|race|my-gift)$/.test(r)||typeof LC88!=="undefined"&&LC88.work&&LC88.work(r))return true;if(!/^(system|my-plan|schedule)$/.test(r))return false;
    const s=ls.get("lc140",null);return Date.now()-(+(s&&s.planOpen)||0)<864e5}
  function note(kind,label){
    if(tourOn()||calm()){/* 9.127.0: nothing slides over the offer page either; it comes on the next page */QUEUE=QUEUE.filter(q=>q.kind!==kind).concat([{kind:kind,label:label}]);return}
    if(kind==="kyenzo"&&Q(".lc129-sheet"))return;          /* the DM is open: the message is on screen already */
    const old=Q("#lc135-note");if(old)old.remove();
    const n=D.createElement("div");n.id="lc135-note";n.className="lc135-note-pop";n.setAttribute("role","status");n.setAttribute("aria-live","polite");
    n.innerHTML='<span class="lc135-dot" aria-hidden="true"></span><p><b>'+E(label)+'</b></p><button type="button" class="btn btn-primary btn-sm" data-lc135-nopen="'+E(kind)+'">Open</button><button type="button" class="lc135-x" data-lc135-nx aria-label="Close">×</button>';
    D.body.appendChild(n);setTimeout(()=>{if(n.isConnected)n.remove()},15000);
  }
  function flush(){const q=QUEUE;QUEUE=[];q.forEach((x,i)=>setTimeout(()=>note(x.kind,x.label),400+i*600))}
  /* LC129's chip calls this with its unread count (messages from Kyenzo in the guest thread) */
  function onUnread(n){
    n=+n||0;const prev=KN;KN=n;title();
    if(prev>=0&&n>prev&&!Q(".lc129-sheet"))note("kyenzo","New message from Kyenzo");
  }
  async function pollFriends(){
    if(D.hidden||!sess()||owner()||typeof Quota==="undefined")return;
    let r=null;try{r=await Quota.call("c46_dm_threads",{})}catch(e){return}
    const th=(r&&(r.threads||(r.data&&r.data.threads)))||[];if(!Array.isArray(th))return;
    const un=th.filter(t=>(+t.unread||0)>0),n=un.reduce((a,t)=>a+(+t.unread||0),0),prev=FN;FN=n;title();
    if(n>prev&&(prev>=0||n>0)&&route()!=="community"){const who=un[0]&&(un[0].name||un[0].handle||un[0].other_name)||"a friend";note("friend","New message from "+who)}
  }

  /* ================= owner: #dm-funnel ================= */
  let OA=null;
  async function ownerLoad(days){const r=await rpc("lc135_admin",{p_days:days||30});OA=r&&r.data&&r.data.ok?r.data:{error:(r&&r.data&&(r.data.message||r.data.error))||"Run sql/20261210300000_lc135_dm_tour_checkin.sql"};return OA}
  const rowOf=tk=>OA&&OA.rows?OA.rows.filter(r=>r.token===tk)[0]:null;
  function threadTags(tk){
    const r=rowOf(tk);if(!r)return"";const t=[];
    if(r.lang&&KEEP_LANGS.indexOf(r.lang)<0)t.push('<em class="lc129-tag is-warn">'+E(r.lang.toUpperCase())+" · write EN / NL</em>");else if(r.lang)t.push('<em class="lc129-tag">'+E(r.lang.toUpperCase())+"</em>");
    if(r.tour_done_at)t.push('<em class="lc129-tag is-ok">tour done'+(r.tour_mode?" · "+E(r.tour_mode):"")+"</em>");else if(r.tour_started_at)t.push('<em class="lc129-tag">tour started</em>');
    if(r.pro_click_at)t.push('<em class="lc129-tag is-ok">tapped Pro</em>');
    if(r.checkin_at)t.push('<em class="lc129-tag">check-in</em>');
    if(r.downsell_at)t.push('<em class="lc129-tag is-warn">book offered</em>');
    return t.join("");
  }
  function ownerHTML(){
    if(!owner()||!OA)return"";if(OA.error)return'<div class="lc129-card"><p class="lc129-err">'+E(OA.error)+"</p></div>";
    const c=OA.cfg||{},T=OA.totals||{},tg=(k,l)=>'<label class="lc129-sw"><input type="checkbox" name="'+k+'"'+(c[k]!==false?" checked":"")+"> "+E(l)+"</label>";
    return'<form class="lc129-card" data-lc135-cfg><h2>'+ic("route")+" After the review: tour, check-in and book</h2>"
      +'<p class="small muted">Last 30 days: '+(+T.arrived||0)+" arrived · "+(+T.tour_started||0)+" started the tour ("+(+T.auto||0)+" automatic) · "+(+T.tour_done||0)+" finished · "+(+T.pro_click||0)+" tapped Pro · "+(+T.checkin||0)+" check-ins · "+(+T.downsell||0)+" book offers. Your own messages never change this flow.</p>"
      +'<div class="lc129-step"><b>5. Check-in</b> '+tg("checkin_on","On")+'<span><input type="number" name="checkin_delay_min" min="1" max="1440" value="'+E(c.checkin_delay_min)+'"> minutes after the tour, when they did not pay or say no (a message in the last 5 minutes makes it wait)</span> <select name="checkin_mode"><option value="sent"'+(c.checkin_mode!=="draft"?" selected":"")+'>Send by itself</option><option value="draft"'+(c.checkin_mode==="draft"?" selected":"")+">Draft: I check and send</option></select>"
      +'<textarea name="checkin_body" rows="2" maxlength="1500">'+E(c.checkin_body)+"</textarea></div>"
      +'<div class="lc129-step"><b>6. No budget / not interested: the book</b> '+tg("downsell_on","On")+'<textarea name="downsell_body" rows="3" maxlength="1500">'+E(c.downsell_body)+'</textarea><div class="lc129-wrow"><input name="downsell_label" maxlength="40" value="'+E(c.downsell_label)+'" aria-label="Button text"><input name="downsell_href" maxlength="300" value="'+E(c.downsell_href)+'" aria-label="Button link"></div><small>Once per person: on "Not for me right now", or when they write no budget / too expensive / not interested (English or Dutch). Never for a paying member. {name} = first name.</small></div>'
      +'<div class="btn-row"><button class="btn btn-primary btn-sm" type="submit">Save</button></div></form>';
  }
  async function saveCfg(f){
    const v=n=>{const x=f.elements[n];return x?(x.type==="checkbox"?x.checked:x.value):undefined};
    const p={checkin_on:!!v("checkin_on"),downsell_on:!!v("downsell_on"),checkin_delay_min:+v("checkin_delay_min")||15,checkin_mode:v("checkin_mode"),checkin_body:v("checkin_body"),downsell_body:v("downsell_body"),downsell_label:v("downsell_label"),downsell_href:v("downsell_href")};
    const r=await rpc("lc135_cfg_save",{p:p});
    if(r.data&&r.data.ok){say("Saved.","good");try{LC129._t.load()}catch(e){}}else say({href:"The button link must be #page, /path or https://…",empty:"A text cannot be empty."}[r.data&&r.data.error]||"Not saved.","bad");
  }

  /* ================= events ================= */
  async function onClick(e){
    const t=e.target;if(!t||!t.closest)return;
    const pk=t.closest("[data-lc135-pick]");if(pk){e.preventDefault();e.stopPropagation();put({sel:+pk.getAttribute("data-lc135-pick")||0});repaint();return}
    const sp=t.closest("[data-lc135-step]");if(sp){e.preventDefault();e.stopPropagation();const n=mistakes().length,i=Math.max(0,Math.min(n-1,(+st().sel||0)+(+sp.getAttribute("data-lc135-step")||0)));put({sel:i});repaint();
      setTimeout(()=>{const r=Q("[data-lc135-rev]");if(r)r.scrollIntoView({block:"start"})},60);return}
    const nx=t.closest("[data-lc135-next]");if(nx){e.preventDefault();e.stopPropagation();reviewDone(nx);return}
    if(t.closest("[data-lc135-board]")){e.preventDefault();e.stopPropagation();openBoard();return}
    if(t.closest("[data-lc135-close]")){e.preventDefault();closeBoard();return}
    const sh=t.closest("[data-lc135-show]");if(sh){e.preventDefault();showMove(sh.getAttribute("data-lc135-show"));return}
    if(t.id==="lc135-ov"){closeBoard();return}
    const tr=t.closest("[data-lc135-tour]");if(tr){e.preventDefault();e.stopPropagation();startTour(tr.getAttribute("data-lc135-tour")==="auto"?"auto":"manual");return}
    const op=t.closest("[data-lc135-nopen]");if(op){const k=op.getAttribute("data-lc135-nopen");const n=Q("#lc135-note");if(n)n.remove();
      if(k==="friend"){try{location.hash="#community";setTimeout(()=>{try{LC46._t.showDMs()}catch(x){}},400)}catch(x){}}
      else{const v=inv();if(v&&v.done&&v.result==="ok"||!v)location.hash="#coach-chat";else try{LC129.open()}catch(x){}}return}
    if(t.closest("[data-lc135-nx]")){const n=Q("#lc135-note");if(n)n.remove();return}
  }
  function onChange(e){const s=e.target;if(s&&s.matches&&s.matches("[data-lc135-lang]"))setLang(s.value)}
  function onSubmit(e){const f=e.target;if(f&&f.matches&&f.matches("[data-lc135-cfg]")){e.preventDefault();if(owner())saveCfg(f)}}
  function onKey(e){if(e.key==="Escape"&&Q("#lc135-ov")){closeBoard();e.stopPropagation()}}

  function css(){
    if(Q("#lc135-css"))return;const s=D.createElement("style");s.id="lc135-css";
    s.textContent=".lc135-top{display:grid;gap:8px;margin:0 0 8px}.lc135-lang label{display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:13px;font-weight:700;color:#cbd5e1}.lc135-lang select{background:#0f172a;color:#e2e8f0;border:1px solid #334155;border-radius:8px;padding:5px 8px;font:inherit;font-weight:600;max-width:100%}"
      +"@media(max-width:560px){.lc135-lang label{flex-wrap:nowrap;font-size:12px}.lc135-lang label span{flex:none}.lc135-lang select{flex:1;min-width:0;min-height:40px}}"
      +".lc135-note{margin:6px 0 0;padding:8px 10px;border-radius:8px;background:rgba(251,191,36,.12);border:1px solid rgba(251,191,36,.45);color:#fde68a;font-size:13px}.lc135-note.is-tr{background:transparent;border-style:dashed;color:#cbd5e1}"
      +".lc135-rev{border:1px solid #334155;background:#0f172a;border-radius:12px;padding:12px;margin:4px 0 10px}.lc135-k{margin:0;color:#38bdf8;font-weight:800;font-size:11px;letter-spacing:.06em;text-transform:uppercase}.lc135-rev h3{margin:2px 0 8px;font-size:17px}"
      +".lc135-bar{display:flex;gap:6px;overflow-x:auto;padding-bottom:4px;scrollbar-width:thin}.lc135-chip{flex:0 0 auto;display:flex;gap:6px;align-items:baseline;border:1px solid #334155;background:#1e293b;color:#e2e8f0;border-radius:999px;padding:5px 10px;font:inherit;font-size:13px;cursor:pointer}.lc135-chip small{color:#f87171}.lc135-chip.is-on{border-color:#38bdf8;background:rgba(56,189,248,.14)}.lc135-chip.is-locked{opacity:.55;cursor:not-allowed}"
      +".lc135-lock{margin:8px 0;font-size:13px;color:#fbbf24}.lc135-lock.is-shake{animation:lc135sh .4s}@keyframes lc135sh{0%,100%{transform:none}25%{transform:translateX(-5px)}75%{transform:translateX(5px)}}"
      +".lc135-grid{display:grid;grid-template-columns:minmax(0,200px) minmax(0,1fr);gap:12px;align-items:start;margin-top:8px}@media(max-width:560px){.lc135-grid{grid-template-columns:1fr}.lc135-thumb{max-width:260px;margin:0 auto}}"
      +".lc135-thumb{position:relative;display:block;width:100%;padding:0;border:2px solid #334155;border-radius:10px;overflow:hidden;background:#1e293b;cursor:zoom-in}.lc135-thumb svg{display:block;width:100%;height:auto}.lc135-zoom{position:absolute;right:6px;bottom:6px;background:rgba(15,23,42,.85);color:#e2e8f0;font-size:11px;font-weight:700;padding:3px 7px;border-radius:999px}"
      +".lc135-sec{margin:0 0 10px}.lc135-sec h4{margin:0 0 3px;font-size:14px;color:#38bdf8}.lc135-sec p{margin:0 0 4px;font-size:14px;line-height:1.45}.lc135-mspc{margin:0;padding:0;list-style:none;display:grid;gap:5px}.lc135-mspc li{display:grid;grid-template-columns:24px 1fr;gap:6px;font-size:13.5px;line-height:1.4}.lc135-mspc li>b{display:grid;place-items:center;width:22px;height:22px;border-radius:6px;background:#1e293b;color:#38bdf8}.lc135-mspc em{display:block;font-style:normal;color:#94a3b8;font-size:12px}"
      +".lc135-wp{border-left:3px solid #fbbf24;padding-left:9px}.lc135-wp span{color:#94a3b8;font-size:12px}.lc135-tour,.lc135-pro{margin-top:8px;padding-top:8px;border-top:1px solid #1e293b}.lc135-tour .btn{width:100%}.lc135-nav{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:6px 0;font-size:13px;font-weight:700}.lc135-tt{margin:0 0 8px;color:#cbd5e1}.lc135-after{margin:8px 0 0;color:#4ade80}.lc135-tour p,.lc135-pro p{margin:0 0 6px;font-size:14px}.lc135-gift{width:100%;margin-top:6px}"
      +"#lc135-ov,#lc135-gift{position:fixed;inset:0;z-index:140;background:rgba(2,6,23,.82);display:grid;place-items:center;padding:12px}.lc135-ovbox{width:min(96vw,600px);max-height:94vh;overflow:auto;background:#0f172a;border:1px solid #334155;border-radius:14px;padding:12px}.lc135-ovbox header{display:flex;align-items:center;gap:8px;margin-bottom:8px}.lc135-ovbox header .small{flex:1}"
      +".lc135-x{border:0;background:#1e293b;color:#e2e8f0;width:36px;height:36px;border-radius:999px;font-size:22px;line-height:1;cursor:pointer;margin-left:auto}.lc135-ovb .lc126-bw,.lc135-ovb>div{width:min(100%,560px);margin:0 auto}.lc135-ovs{margin:8px 0;font-weight:700}.lc135-ovs.is-ok{color:#4ade80}.lc135-ovs.is-bad{color:#f87171}"
      +".lc135-tend{margin:6px 0 10px;padding-left:18px;display:grid;gap:4px}.lc135-note-pop{position:fixed;left:50%;top:calc(64px + env(safe-area-inset-top));transform:translateX(-50%);z-index:150;display:flex;align-items:center;gap:8px;background:#1e293b;border:1px solid #38bdf8;border-radius:12px;padding:8px 10px;box-shadow:0 10px 30px rgba(0,0,0,.45);width:max-content;max-width:min(94vw,440px)}.lc135-note-pop p{margin:0;flex:1;font-size:14px}.lc135-dot{width:10px;height:10px;border-radius:999px;background:#f87171;flex:0 0 auto}.lc135-note-pop .lc135-x{width:30px;height:30px;font-size:18px;margin:0}"
      +".lc129-tag.is-warn{background:rgba(251,191,36,.16);color:#fde68a}";
    D.head.appendChild(s);
  }
  function afterRender(){
    if(/^(dm|coach-chat)$/.test(route())){const n=Q("#lc135-note");if(n)n.remove()}   /* 9.130.0: the chat is open: its "new message" note goes */
    if(QUEUE.length&&!tourOn()&&!calm())setTimeout(flush,900);
    if(route()==="coach-chat"){/* the coach chat paints itself; its top is built by chatTop() */}
    if(!FPOLL&&sess()){FPOLL=setInterval(pollFriends,60000);setTimeout(pollFriends,4000)}
  }
  function init(){
    css();loadPrice();
    D.addEventListener("click",onClick,true);D.addEventListener("change",onChange);D.addEventListener("submit",onSubmit);D.addEventListener("keydown",onKey,true);
    W.addEventListener("lc132-done",()=>flush());
    D.addEventListener("visibilitychange",()=>{if(!D.hidden)pollFriends()});
  }
  return{init:init,afterRender:afterRender,version:VERSION,topHTML:topHTML,listTop:listTop,chatTop:chatTop,tourDone:tourDone,onUnread:onUnread,startTour:startTour,
    ownerLoad:ownerLoad,ownerHTML:ownerHTML,threadTags:threadTags,unlocked:unlocked,
    _t:{langHTML:langHTML,reviewHTML:reviewHTML,mistakes:mistakes,analyse:analyse,openBoard:openBoard,structureOf:structureOf,reviewDone:reviewDone,reviewed:reviewed,prefetch:prefetch,note:note,flush:flush,queue:()=>QUEUE.slice(),
      setLang:setLang,NOTE:NOTE,event:event,state:st,put:put,pollFriends:pollFriends,price:()=>({year:priceYear(),week:priceWeek()})}};
})();
/*@@end lc135*/
