/*@@module lc150*/
const LC150=(()=>{
  "use strict";
  /* LC150 (build 9.115.0, asked by Kyenzo on 18 Dec 2026): the Content Studio, 1 to 5 reels a day (authority, proof, Pro).
     #content-studio (owner; Creator Studio menu "🎬 Content", Admin > Social & content) is the control screen:
     1. Best picks: the top 3 per list, ranked from real data (lc150_queue): Training schedules (the biggest, clearest pain:
        Elo leak, recurring mistakes on one letter, real positions), Proof (verified rating gain, speed, Working Points fixed, Pro
        with a measured result), Feedback (a concrete result, a named feature, a readable length). "Mark as recorded" per format
        (lc150_mark), so nothing is recorded twice. ONLY people whose content permission is on are in the queue (the server
        filters); a name only when they allow it, and only when Kyenzo ticks "Show the name" with the global Anonymize off.
     2. Format A, the schedule / MSPC diagnosis: the person, rating, the Working Point, the Elo leak and "Estimated potential gain
        over 12 months with Pro: +X Elo" (Kyenzo fine-tunes X live), every mistake one click away on a clean board with played vs
        better, the Alarm Signal, the Active Thought and where it is fixed (LC145's tags); Previous / Next. "Before vs now": the
        first schedule next to the newest, the Working Points that are gone ticked off.
     3. Format B, proof: before / after (start rating -> now, verified from the linked account; the support; the Working Points
        fixed) and "Result + what comes next" (what still costs them, which Pro modules fix it, the expectation).
     4. Format C, feedback: one big quote card with its tags (the problem, the rating and its change, the feature, the plan).
     5. The Stage: what the preview shows goes live to a second window (/stage.html, "Pop Out Stage"), through BroadcastChannel
        with a localStorage fallback; clicks and arrow keys on the stage come back. Board / Schedule (+ before vs now) / Proof /
        Feedback, 9:16, 4:5, 1:1 or 16:9, fullscreen with F. OBS: capture the pop-out WINDOW (Window Capture); a Browser Source
        is another browser and cannot hear the app.
     6. In the app (every player): ONE short feedback question at the right moment (a clean game, a new rating record, 10+ days
        on the training schedule): "your problem or favourite feature" and "the result you notice", with an UNTICKED box "Kyenzo
        may read this out in a video (without my name)" (lc150_feedback_add). Once per moment, at most once a week.
     7. A signed-in member's training schedule is kept as history too (lc150_plan_put), so "before vs now" also works for them.
     Without data the lists show EXAMPLE items; every example scene carries a ribbon "EXAMPLE · not a real student" that cannot be
     switched off, so an example is never recorded as real proof. The estimate line ("not a promise") stays on every scene with
     an expected gain. Ratings are always written as "1480 Elo" / "+120 Elo", never shortened. */
  const VERSION="9.115.0",W=window,D=document,ROUTE="content-studio",CH="lc150-stage",LSK="lc150-bus",K="lc150",KUI="lc150-ui";
  const Q=(s,r)=>(r||D).querySelector(s),QA=(s,r)=>Array.from((r||D).querySelectorAll(s));
  const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const ic=n=>'<i class="fa-solid fa-'+n+'" aria-hidden="true"></i>';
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

  /* ================= pure: words and numbers ================= */
  const LETTERS={M:"Move",S:"Specifics",P:"Priorities",C:"Calculation",T:"Clock"};
  const FOCUS0={M:{wp:"See what their last move changed",alarm:"Their last move attacks something of yours or opens a line.",thought:"What does their last move threaten?"},
    S:{wp:"Keep every piece defended",alarm:"A piece of yours has no defender.",thought:"Which of my pieces is loose after my move?"},
    P:{wp:"Checks, captures and attacks first",alarm:"You have a check or a capture you did not look at.",thought:"My checks, captures and attacks first, then theirs."},
    C:{wp:"Calculate one move deeper",alarm:"The line is forcing and you stopped after two moves.",thought:"What is their best reply?"},
    T:{wp:"Time for the moments that decide",alarm:"Under a third of your time is left.",thought:"Is this a critical moment? Then take your time."}};
  const focus=k=>{try{const f=LC129._t.FOCUS[k];if(f)return f}catch(e){}return FOCUS0[k]||FOCUS0.M};
  const CATS0={opening:{name:"Opening",tag:"Fully covered in Pro",promise:"My whole repertoire, every line and level, easy to train today",what:"Every chapter and level of my opening courses"},
    middlegame:{name:"Middlegame plans",tag:"Fully covered in Pro",promise:"My plans per pawn structure and the Middlegame Lab",what:"Middlegame plans per pawn structure and the Middlegame Lab"},
    endgame:{name:"Endgame",tag:"Fully covered in Pro",promise:"The Endgame Lab: the positions to know by heart, played out against Stockfish",what:"The Endgame Lab and every tier of the endgame Blueprint"},
    tactics:{name:"Tactics & calculation",tag:"Fully covered in Pro",promise:"The MSPC trainer on 5,000+ positions from my games and Ranked MSPC",what:"The MSPC trainer and Ranked MSPC"},
    clock:{name:"Clock",tag:"Fully covered in Pro",promise:"10 deep reviews a day of the games you lose on the clock, plus the premove trainer",what:"Deep reviews and the premove trainer"},
    review:{name:"Thinking system",tag:"Covered in Book",promise:"My MSPC thinking system, step by step in The 2000+ Blueprint (included in Pro)",what:"The 2000+ Blueprint"}};
  function solOf(k,ph){
    try{if(typeof LC145!=="undefined"&&LC145.solFor){const s=LC145.solFor({k:k,ph:ph});return{cat:s.cat,name:s.name,tag:s.tag,promise:s.promise,what:s.what}}}catch(e){}
    const cat=ph==="endgame"?"endgame":k==="T"?"clock":k==="S"?(ph==="opening"?"opening":"middlegame"):"tactics";const c=CATS0[cat];
    return{cat:cat,name:c.name,tag:c.tag,promise:c.promise,what:c.what};
  }
  const int=n=>{n=Math.round(+n||0);return String(n)};                                            /* never "1.4k" */
  const elo=n=>(+n>0?int(n)+" Elo":"");
  const delta=n=>{n=Math.round(+n||0);return(n>0?"+":n<0?"−":"±")+Math.abs(n)+" Elo"};
  const round10=n=>Math.round((+n||0)/10)*10;
  function fnv(s){let h=0x811c9dc5;s=String(s||"");for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,0x01000193)>>>0}return h>>>0}
  const alias=ref=>"Student #"+(100+fnv(ref)%900);
  /* who it is on screen: the name only when the person allows it, Kyenzo ticked it and Anonymize is off */
  function nameOf(it,ui){
    ui=ui||{};const n=it&&it.names||{},allowed=n.chess||n.dm||"";
    if(it&&it.example)return it.label||"Example student";
    if(!ui.anon&&allowed&&ui.showName&&ui.showName[it.ref])return allowed;
    return alias(it&&it.ref);
  }
  const sumElo=wps=>(wps||[]).reduce((s,w)=>s+Math.max(0,+w.elo||0),0);
  /* the expectation: a little over half of the measured leak, rounded to 10, capped at 400; Kyenzo fine-tunes it live */
  function potential(plan){const s=sumElo(plan&&plan.wps);return s?Math.min(400,Math.max(10,round10(s*0.6))):0}
  /* the Working Points that are gone: in the first snapshot, not in the newest (or their share fell by 60 %+) */
  function diffWps(first,last){
    const a=(first&&first.wps)||[],b=(last&&last.wps)||[],out=[];
    a.forEach(w=>{const n=b.find(x=>x.k===w.k);if(!n)out.push({k:w.k,st:"fixed",elo:+w.elo||0});else if((+w.share||0)>0&&(+n.share||0)<=(+w.share)*0.4)out.push({k:w.k,st:"fixed",elo:+w.elo||0,part:true});else out.push({k:w.k,st:"still",elo:+n.elo||0})});
    b.forEach(w=>{if(!a.find(x=>x.k===w.k))out.push({k:w.k,st:"new",elo:+w.elo||0})});
    return out;
  }

  /* ================= pure: ranking ================= */
  function scoreSchedule(it){
    const p=it&&it.plan||{},w=p.wps||[],m=(p.mistakes||[]).filter(x=>x&&x.fen),leak=sumElo(w),why=[];let s=0;
    s+=Math.min(40,leak/6);if(leak)why.push("≈ "+int(leak)+" Elo leak");
    s+=Math.min(24,m.length*6);if(m.length)why.push(m.length+" real position"+(m.length>1?"s":""));
    const sh=+(w[0]&&w[0].share)||0;s+=Math.min(18,sh*36);if(sh>=0.35)why.push(Math.round(sh*100)+" % on one letter");
    if(/opening|middlegame/.test(String((m[0]||{}).ph||"")))s+=6;
    if(+p.analysed>=10){s+=6;why.push(int(p.analysed)+" games")}
    if(it.first)s+=6;
    return{score:Math.round(s),why:why};
  }
  function scoreProof(it){
    const d=(+it.now||0)-(+it.start||0),days=Math.max(1,+it.days||30),why=[];let s=0;
    const fixed=diffWps(it.first,it.last).filter(x=>x.st==="fixed").length+(it.proofs||[]).filter(p=>p.kind==="fixed").length;
    if(d>0){s+=Math.min(45,d/4);why.push(delta(d))}
    if(d>0){const pm=d/days*30;s+=Math.min(20,pm/5);if(days<=60)why.push("in "+days+" day"+(days>1?"s":""))}
    if(fixed){s+=Math.min(24,fixed*8);why.push(fixed+" Working Point"+(fixed>1?"s":"")+" fixed")}
    if(/Pro|VIP/.test(it.tier||"")&&(d>0||fixed)){s+=10;why.push(it.tier+" member")}
    if((it.proofs||[]).some(p=>p.status==="approved"))s+=5;
    return{score:Math.round(s),why:why};
  }
  const CONCRETE=/[+]?\d{2,4}\s*(elo|points?|rating)|\b\d+\s*(weeks?|days?|months?)\b|\bgained\b|\bwon\b|\bfixed\b|\bstopped\b|\bno more\b|\bfinally\b/i;
  const FEATURE=/schedule|review|trim|mspc|course|opening|endgame|middlegame|puzzle|tour|framework|coach|working point|alarm|repertoire|lab\b/i;
  function quoteOf(it,field){const f=field&&it[field]?field:it.result?"result":it.praise?"praise":"problem";return{field:f,text:String(it[f]||"").trim()}}
  function scoreFeedback(it){
    const t=quoteOf(it).text,all=[it.result,it.praise,it.problem].join(" "),why=[];let s=0;
    if(CONCRETE.test(all)){s+=40;why.push("concrete result")}
    if(FEATURE.test(all)||it.feature){s+=20;why.push("names a feature")}
    if(t.length>=25&&t.length<=200){s+=20;why.push("easy to read")}else s+=5;
    if(+it.rating===5)s+=10;else if(+it.rating===4)s+=5;
    if(it.quote_ok)s+=10;
    if(+it.elo&&+it.start&&+it.elo>+it.start){s+=8;why.push(delta(+it.elo-(+it.start)))}
    return{score:Math.round(s),why:why};
  }
  const SCORE={schedules:scoreSchedule,proof:scoreProof,feedback:scoreFeedback},FORMAT={schedules:"schedule",proof:"proof",feedback:"feedback"};
  function tierOk(t,f){if(!f||f==="all")return true;t=String(t||"Free");if(f==="paid")return/Pro|VIP|Book|Bought|Tokens/.test(t);return t.toLowerCase().indexOf(f)===0}
  /* the list with scores, recorded ones out unless asked, best first */
  function rank(list,kind,o){
    o=o||{};const fmt=FORMAT[kind]||kind;
    return(list||[]).map(it=>{const r=SCORE[kind](it);return Object.assign({},it,{_score:r.score,_why:r.why,_rec:(it.recorded||[]).indexOf(fmt)>=0})})
      .filter(it=>(o.recorded||!it._rec)&&tierOk(it.tier,o.tier)&&(!o.q||JSON.stringify(it.names||{}).toLowerCase().indexOf(String(o.q).toLowerCase())>=0||String(it.ref).indexOf(o.q)>=0))
      .sort((a,b)=>b._score-a._score);
  }

  /* ================= example data (never real, always marked) ================= */
  const EXF=["r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 3 3","r1bqkb1r/pppp1ppp/2n2n2/4p1N1/2B1P3/8/PPPP1PPP/RNBQK2R b KQkq - 5 4","3r2k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1"];
  const EXPLAN={est:{est:1310,low:1260,high:1360},analysed:48,lead:"M",
    wps:[{k:"M",letter:"M",elo:120,share:0.46},{k:"S",letter:"S",elo:70,share:0.28},{k:"C",letter:"C",elo:40,share:0.16}],
    mistakes:[{fen:EXF[0],san:"Nf6",from:"g8",to:"f6",best:"g6",bfrom:"g7",bto:"g6",loss:90,k:"M",ph:"opening",side:"b",no:3},
      {fen:EXF[1],san:"Bc5",from:"f8",to:"c5",best:"d5",bfrom:"d7",bto:"d5",loss:35,k:"M",ph:"opening",side:"b",no:4},
      {fen:EXF[2],san:"Ra7",from:"a1",to:"a7",best:"h3",bfrom:"h2",bto:"h3",loss:95,k:"S",ph:"endgame",side:"w",no:1}]};
  function examples(){
    const first={wps:[{k:"M",elo:120,share:0.5},{k:"S",elo:70,share:0.3}],est:{est:1180}};
    return{schedules:[{ref:"x:sched",example:true,label:"Example student",plan:EXPLAN,first:first,snaps:2,rating:1310,tier:"Free",names:{},recorded:[]}],
      proof:[{ref:"x:proof",example:true,label:"Example student",start:1180,now:1310,peak:1325,days:42,site:"chesscom",tier:"Pro",proofs:[],first:first,last:{wps:[{k:"S",elo:60,share:0.4}],est:{est:1310}},names:{},recorded:[]}],
      feedback:[{ref:"x:fb",example:true,label:"Example student",result:"I followed the training schedule for 2 weeks and gained 80 Elo.",problem:"I kept missing what their last move threatened.",feature:"schedule",rating:5,elo:1420,start:1340,tier:"Pro",quote_ok:true,names:{},recorded:[]}]};
  }

  /* ================= the board ================= */
  function newBoard(fen,o){o=o||{};return{fen0:fen,fens:[fen],sans:[],idx:0,hl:{from:o.from||"",to:o.to||"",bfrom:o.bfrom||"",bto:o.bto||""},flip:!!o.flip,sel:"",lastFrom:"",lastTo:""}}
  function boardMove(B,from,to){
    if(!B||typeof Chess==="undefined")return false;
    try{const c=new Chess(B.fens[B.idx]);const m=c.move({from:from,to:to,promotion:"q"});if(!m)return false;
      B.fens=B.fens.slice(0,B.idx+1);B.sans=B.sans.slice(0,B.idx);B.fens.push(c.fen());B.sans.push(m.san);B.idx++;B.sel="";B.lastFrom=from;B.lastTo=to;return true}catch(e){return false}
  }
  function boardSq(B,sq){
    if(!B||!/^[a-h][1-8]$/.test(sq||"")||typeof Chess==="undefined")return false;
    let c;try{c=new Chess(B.fens[B.idx])}catch(e){return false}
    if(B.sel&&B.sel!==sq&&boardMove(B,B.sel,sq))return true;
    const p=c.get(sq);B.sel=p&&p.color===c.turn()?(B.sel===sq?"":sq):"";return true;
  }
  function boardNav(B,how){if(!B)return false;const n=B.fens.length-1,i=how==="first"?0:how==="last"?n:how==="prev"?B.idx-1:B.idx+1;if(i<0||i>n||i===B.idx)return false;B.idx=i;B.sel="";
    if(i>0){try{const c=new Chess(B.fens[i-1]);const m=c.move(B.sans[i-1]);B.lastFrom=m?m.from:"";B.lastTo=m?m.to:""}catch(e){}}else{B.lastFrom=B.lastTo=""}return true}
  function boardSvgOf(B,size){
    if(!B)return"";const at0=B.idx===0,o={fen:B.fens[B.idx],flip:B.flip,size:size||900};
    if(at0){o.from=B.hl.from;o.to=B.hl.to;o.bfrom=B.hl.bfrom;o.bto=B.hl.bto}else{o.bfrom=B.lastFrom;o.bto=B.lastTo;o.showBest=false}
    try{return LC126._t.boardSvg(o)||""}catch(e){return""}
  }
  function boardHTML(B){
    if(!B)return"";const F="abcdefgh";let g="";
    for(let r=0;r<8;r++)for(let f=0;f<8;f++){const file=B.flip?7-f:f,rank=B.flip?r+1:8-r,sq=F[file]+rank;g+='<i data-sq="'+sq+'"'+(B.sel===sq?' class="sel"':"")+"></i>"}
    return'<div class="s-board">'+boardSvgOf(B,900)+'<div class="s-grid">'+g+"</div></div>";
  }
  function movesLine(B){
    if(!B||!B.sans.length)return"";const c=new Chess(B.fen0);const w=c.turn()==="w";let h="",no=+(B.fen0.split(" ")[5])||1,white=w;
    B.sans.forEach((s,i)=>{if(white||i===0)h+='<b class="s-no">'+no+(white?".":"...")+"</b> ";h+='<span class="s-mv'+(i+1===B.idx?" on":"")+'">'+E(s)+"</span> ";if(!white)no++;white=!white});
    return'<div class="s-moves">'+h+"</div>";
  }

  /* ================= pure: scenes (what the stage shows) ================= */
  const STAGE_CSS=`.lc150-scene{position:relative;overflow:hidden;background:radial-gradient(130% 70% at 50% 0%,#0c2d52 0%,#0a1328 52%,#050914 100%);color:#e2e8f0;font-family:Inter,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;box-sizing:border-box;padding:72px 64px 56px;display:flex;flex-direction:column;gap:30px;-webkit-font-smoothing:antialiased}
.lc150-scene *{box-sizing:border-box}.lc150-scene.a916{width:1080px;height:1920px}.lc150-scene.a45{width:1080px;height:1350px;padding:56px 56px 44px;gap:22px}.lc150-scene.a11{width:1080px;height:1080px;padding:48px;gap:20px}.lc150-scene.a169{width:1920px;height:1080px;padding:56px 80px 44px;gap:22px}
.lc150-scene .s-brand{font-size:24px;letter-spacing:.24em;color:#38bdf8;font-weight:800;text-transform:uppercase}
.lc150-scene .s-who{font-size:62px;font-weight:850;line-height:1.05;letter-spacing:-.01em}.lc150-scene .s-sub{font-size:30px;color:#94a3b8}
.lc150-scene .s-pills{display:flex;flex-wrap:wrap;gap:12px}.lc150-scene .s-pill{display:inline-block;padding:8px 22px;border-radius:999px;background:rgba(56,189,248,.12);color:#7dd3fc;border:2px solid rgba(56,189,248,.45);font-size:28px;font-weight:750}
.lc150-scene .s-pill.pro{background:#38bdf8;color:#04111f;border-color:#38bdf8}.lc150-scene .s-pill.red{background:rgba(248,113,113,.12);color:#fca5a5;border-color:rgba(248,113,113,.5)}.lc150-scene .s-pill.green{background:rgba(74,222,128,.12);color:#86efac;border-color:rgba(74,222,128,.5)}
.lc150-scene .s-card{background:rgba(15,23,42,.78);border:2px solid rgba(56,189,248,.22);border-radius:28px;padding:28px 34px;box-shadow:0 20px 60px rgba(0,0,0,.35)}
.lc150-scene .s-card.hot{border-color:#38bdf8;box-shadow:0 0 0 2px rgba(56,189,248,.25),0 0 60px rgba(56,189,248,.25)}
.lc150-scene .s-k{font-size:24px;text-transform:uppercase;letter-spacing:.16em;color:#94a3b8;font-weight:800;margin-bottom:10px}
.lc150-scene .s-big{font-size:50px;font-weight:850;line-height:1.12}.lc150-scene .s-mid{font-size:36px;font-weight:700;line-height:1.25}.lc150-scene .s-txt{font-size:32px;line-height:1.35;color:#cbd5e1}
.lc150-scene .s-neon{color:#38bdf8;text-shadow:0 0 26px rgba(56,189,248,.55)}.lc150-scene .s-huge{font-size:150px;font-weight:900;line-height:1;letter-spacing:-.03em}
.lc150-scene .s-small{font-size:22px;color:#64748b}.lc150-scene .s-red{color:#f87171}.lc150-scene .s-green{color:#4ade80}
.lc150-scene .s-board{position:relative;width:100%;aspect-ratio:1/1;border-radius:18px;overflow:hidden;box-shadow:0 30px 80px rgba(0,0,0,.6),0 0 0 4px rgba(56,189,248,.35);flex:none}
.lc150-scene .s-board svg{width:100%;height:100%;display:block}.lc150-scene .s-grid{position:absolute;inset:0;display:grid;grid-template-columns:repeat(8,1fr);grid-template-rows:repeat(8,1fr)}
.lc150-scene .s-grid i{cursor:pointer}.lc150-scene .s-grid i.sel{box-shadow:inset 0 0 0 7px #38bdf8;background:rgba(56,189,248,.18)}
.lc150-scene .s-moves{font-size:30px;line-height:1.5;color:#94a3b8}.lc150-scene .s-moves .s-mv.on{color:#04111f;background:#38bdf8;border-radius:8px;padding:0 8px}.lc150-scene .s-no{color:#475569;font-weight:600}
.lc150-scene .s-list{display:flex;flex-direction:column;gap:14px}.lc150-scene .s-row{display:flex;align-items:center;gap:18px;font-size:32px;padding:16px 22px;border-radius:18px;background:rgba(30,41,59,.65)}
.lc150-scene .s-row.on{background:rgba(56,189,248,.18);outline:3px solid #38bdf8}.lc150-scene .s-row .s-tag{margin-left:auto;font-size:24px;color:#94a3b8}
.lc150-scene .s-row.fixed{color:#86efac}.lc150-scene .s-row.fixed b{text-decoration:line-through;text-decoration-thickness:3px}.lc150-scene .s-row.new{color:#fcd34d}
.lc150-scene .s-cols{display:grid;grid-template-columns:1fr 1fr;gap:24px}.lc150-scene .s-split{display:flex;flex-direction:column;gap:24px;min-height:0;flex:1}
.lc150-scene.a916 .s-split>.s-board{width:840px;align-self:center}.lc150-scene.a45 .s-split>.s-board{width:620px;align-self:center}.lc150-scene.a169 .s-split,.lc150-scene.a11 .s-split.wide{flex-direction:row;align-items:flex-start}.lc150-scene.a169 .s-split>.s-board{width:860px}.lc150-scene.a11 .s-split.wide>.s-board{width:560px}
.lc150-scene .s-center{flex:1;display:flex;flex-direction:column;justify-content:center;gap:30px;min-height:0}
.lc150-scene .s-side{display:flex;flex-direction:column;gap:18px;flex:1;min-width:0}
.lc150-scene .s-quote{font-size:64px;line-height:1.22;font-weight:800;letter-spacing:-.01em}.lc150-scene .s-quote:before{content:"“";color:#38bdf8;font-size:150px;line-height:.4;display:block;margin-bottom:-20px}
.lc150-scene.a169 .s-quote{font-size:58px}.lc150-scene.a11 .s-quote{font-size:52px}
.lc150-scene .s-foot{margin-top:auto;display:flex;justify-content:space-between;align-items:center;font-size:22px;color:#64748b;gap:20px}
.lc150-scene .s-ribbon{position:absolute;top:58px;right:-130px;transform:rotate(35deg);background:#f59e0b;color:#111;font-weight:900;font-size:26px;padding:10px 150px;letter-spacing:.08em;z-index:9;box-shadow:0 6px 20px rgba(0,0,0,.5)}
.lc150-scene.a45 .s-who,.lc150-scene.a11 .s-who{font-size:52px}.lc150-scene.a45 .s-huge,.lc150-scene.a11 .s-huge{font-size:118px}.lc150-scene.a45 .s-big,.lc150-scene.a11 .s-big{font-size:42px}
.lc150-scene.a45 .s-txt,.lc150-scene.a11 .s-txt{font-size:28px}.lc150-scene.a45 .s-row,.lc150-scene.a11 .s-row{font-size:28px;padding:12px 18px}
.lc150-scene.a45 .s-card,.lc150-scene.a11 .s-card{padding:20px 26px;border-radius:22px}`;
  const ASPECTS={"916":"9:16 Reel","45":"4:5 Feed","11":"1:1 Square","169":"16:9 YouTube"};
  const SIZES={"916":[1080,1920],"45":[1080,1350],"11":[1080,1080],"169":[1920,1080]};
  /* the frame every scene shares: brand line, the ribbon on an example, the footer */
  function frame(m,inner){
    const a=SIZES[m.aspect]?m.aspect:"916";
    return'<div class="lc150-scene a'+a+'" data-lc150-mode="'+E(m.mode)+'">'+(m.example?'<div class="s-ribbon">EXAMPLE · not a real student</div>':"")
      +'<div class="s-brand">Lanckriet Chess · '+E(m.title||"")+"</div>"+inner
      +'<div class="s-foot"><span>lanckrietchess</span><span>'+E(m.foot||"Coach Kyenzo · 2105 peak")+"</span></div></div>";
  }
  function whoLine(m){
    return'<div><div class="s-who">'+E(m.who)+'</div><div class="s-pills" style="margin-top:14px">'+(m.rating?'<span class="s-pill">'+E(elo(m.rating))+"</span>":"")+(m.tier?'<span class="s-pill'+(/Pro|VIP/.test(m.tier)?" pro":"")+'">'+E(m.tier)+"</span>":"")+(m.extra||"")+"</div></div>";
  }
  const estLine=(n)=>'<div class="s-small">An estimate from '+(n?int(n)+" analysed games":"their analysed games")+", not a promise.</div>";
  function sceneSchedule(m){
    const p=m.plan||{},w=p.wps||[],top=w[0],mi=m.mi,ms=(p.mistakes||[]).filter(x=>x&&x.fen);
    if(mi>=0&&ms[mi]){
      const x=ms[mi],f=focus(x.k),s=solOf(x.k,x.ph);
      const side='<div class="s-side"><div class="s-card"><div class="s-mid"><span class="s-red">You played '+E(x.san)+"</span>"+(x.best?' · <span class="s-green">Better: '+E(x.best)+"</span>":"")+'</div><div class="s-small" style="margin-top:8px">Mistake '+(mi+1)+" of "+ms.length+(x.no?" · move "+int(x.no):"")+(x.ph?" · "+E(x.ph):"")+" · "+E(LETTERS[x.k]||"")+"</div>"+movesLine(m.board)+"</div>"
        +'<div class="s-card"><div class="s-k">Alarm Signal</div><div class="s-txt">Every time you see this: '+E(f.alarm)+'</div><div class="s-k" style="margin-top:16px">Active Thought</div><div class="s-txt">Force this thought before you move: <b>'+E(f.thought)+"</b></div></div>"
        +'<div class="s-card hot"><div class="s-k">Where it is fixed</div><div class="s-txt"><b>'+E(s.name)+" → "+E(s.tag)+"</b><br>"+E(s.promise)+"</div></div></div>";
      return frame(Object.assign({title:"MSPC diagnosis"},m),'<div class="s-sub">'+E(m.who)+(m.rating?" · "+E(elo(m.rating)):"")+"</div>"+'<div class="s-split'+(m.aspect==="11"?" wide":"")+'">'+boardHTML(m.board)+side+"</div>");
    }
    const leak=sumElo(w);
    const list=ms.slice(0,4).map((x,i)=>'<div class="s-row"><b>'+(i+1)+"</b> "+E(x.san)+(x.best?' <span class="s-green">→ '+E(x.best)+"</span>":"")+'<span class="s-tag">'+E(LETTERS[x.k]||"")+(x.ph?" · "+E(x.ph):"")+"</span></div>").join("");
    return frame(Object.assign({title:"Training schedule"},m),whoLine(m)
      +(top?'<div class="s-card"><div class="s-k">Biggest leak · Working Point</div><div class="s-big">'+E(focus(top.k).wp)+'</div><div class="s-txt" style="margin-top:6px">'+E(LETTERS[top.k]||top.k)+(+top.elo?" · costs ≈ "+E(int(top.elo))+" Elo":"")+(+top.share?" · "+Math.round(top.share*100)+" % of the mistakes":"")+"</div></div>":"")
      +(leak?'<div class="s-card"><div class="s-k">Estimated Elo leak, every Working Point</div><div class="s-big s-red">≈ '+E(int(leak))+" Elo</div></div>":"")
      +(m.gain?'<div class="s-card hot"><div class="s-k">Estimated potential gain over 12 months with Pro</div><div class="s-huge s-neon">'+E(delta(m.gain))+"</div>"+estLine(p.analysed)+"</div>":"")
      +(list?'<div class="s-list">'+list+"</div>":""));
  }
  function sceneDiff(m){
    const d=diffWps(m.first,m.plan),fixed=d.filter(x=>x.st==="fixed").length;
    const at=t=>{try{return t?new Date(t).toLocaleDateString("en-GB",{day:"numeric",month:"short"}):""}catch(e){return""}};
    const col=(title,wps,kind)=>'<div class="s-card"><div class="s-k">'+E(title)+'</div><div class="s-list">'+(wps.length?wps.map(x=>{const st=kind==="now"?(x.st==="new"?"new":""):(x.st==="fixed"?"fixed":"");
      return'<div class="s-row '+st+'"><b>'+E(focus(x.k).wp)+'</b><span class="s-tag">'+(st==="fixed"?"✓ fixed":st==="new"?"new":E(LETTERS[x.k]||x.k))+"</span></div>"}).join(""):'<div class="s-txt">No Working Point left.</div>')+"</div></div>";
    const before=(m.first&&m.first.wps||[]).map(w=>Object.assign({},w,{st:(d.find(x=>x.k===w.k)||{}).st})),now=(m.plan&&m.plan.wps||[]).map(w=>Object.assign({},w,{st:(d.find(x=>x.k===w.k)||{}).st}));
    const e0=m.first&&m.first.est&&m.first.est.est,e1=m.plan&&m.plan.est&&m.plan.est.est;
    return frame(Object.assign({title:"Before vs now"},m),whoLine(m)
      +(m.first?'<div class="s-cols">'+col("Before"+(m.firstAt?" · "+at(m.firstAt):""),before,"before")+col("Now"+(m.at?" · "+at(m.at):""),now,"now")+"</div>":'<div class="s-card"><div class="s-txt">Only one schedule so far: the comparison comes with the next one.</div></div>')
      +(fixed?'<div class="s-card hot"><div class="s-k">Fixed since then</div><div class="s-huge s-neon">'+fixed+'</div><div class="s-txt">Working Point'+(fixed>1?"s":"")+" gone</div></div>":"")
      +(e0&&e1?'<div class="s-card"><div class="s-k">Rating estimate</div><div class="s-big">'+E(elo(e0))+" → "+E(elo(e1))+' <span class="'+(e1>=e0?"s-green":"s-red")+'">'+E(delta(e1-e0))+"</span></div></div>":""));
  }
  function sceneProof(m){
    const d=(+m.now||0)-(+m.start||0),df=diffWps(m.first,m.last||m.first),fixed=df.filter(x=>x.st==="fixed"),still=(m.last||m.first||{}).wps||[];
    const site=m.site==="lichess"?"Lichess":m.site==="chesscom"?"Chess.com":"";
    if(m.sub==="future"){
      const top=still[0],s=top?solOf(top.k,""):null;
      return frame(Object.assign({title:"Result + what comes next"},m),whoLine(m)
        +'<div class="s-card"><div class="s-k">Already reached</div><div class="s-big s-green">'+(d>0?E(delta(d)):"")+(fixed.length?(d>0?" · ":"")+fixed.length+" Working Point"+(fixed.length>1?"s":"")+" fixed":"")+(!(d>0)&&!fixed.length?"The first steps":"")+"</div></div>"
        +(top?'<div class="s-card"><div class="s-k">Still costs them</div><div class="s-big">'+E(focus(top.k).wp)+"</div>"+(+top.elo?'<div class="s-txt">≈ '+E(int(top.elo))+" Elo</div>":"")+"</div>":"")
        +(s?'<div class="s-card hot"><div class="s-k">What fixes it in Pro</div><div class="s-mid">'+E(s.what)+'</div><div class="s-txt" style="margin-top:6px">'+E(s.promise)+"</div></div>":"")
        +(m.gain?'<div class="s-card hot"><div class="s-k">My expectation over 12 months with Pro</div><div class="s-huge s-neon">'+E(delta(m.gain))+"</div>"+estLine(m.analysed)+"</div>":""));
    }
    return frame(Object.assign({title:"Result"},m),whoLine(m)
      +(m.start&&m.now?'<div class="s-card hot"><div class="s-k">'+(site?site+" rating":"Rating")+'</div><div class="s-big">'+E(elo(m.start))+" → "+E(elo(m.now))+'</div><div class="s-huge s-neon" style="margin-top:10px">'+E(delta(d))+'</div><div class="s-txt">'+(m.days?"in "+int(m.days)+" day"+(+m.days>1?"s":""):"")+(m.peak&&+m.peak>+m.now?" · peak "+E(elo(m.peak)):"")+"</div></div>":"")
      +'<div class="s-card"><div class="s-k">Their support</div><div class="s-mid">'+E(m.tier||"Free")+" · the training schedule"+(fixed.length?"":"")+"</div></div>"
      +(fixed.length?'<div class="s-card"><div class="s-k">Working Points fixed</div><div class="s-list">'+fixed.map(x=>'<div class="s-row fixed"><b>'+E(focus(x.k).wp)+'</b><span class="s-tag">✓ fixed</span></div>').join("")+"</div></div>":"")
      +(m.oldProblem?'<div class="s-card"><div class="s-k">Their old problem</div><div class="s-txt">'+E(m.oldProblem)+"</div></div>":""));
  }
  const FEAT={schedule:"Training schedule",review:"Game review",trim:"Trim review",mspc:"MSPC System",openings:"Opening courses",tour:"Pro Tour",puzzle:"Daily puzzle",lab:"Endgame Lab"};
  function sceneFeedback(m){
    const q=quoteOf(m,m.field),pills=[];
    if(m.rating)pills.push('<span class="s-pill">'+E(elo(m.rating))+"</span>");
    if(m.start&&m.rating&&+m.rating>+m.start)pills.push('<span class="s-pill green">'+E(delta(+m.rating-(+m.start)))+"</span>");
    if(m.tier)pills.push('<span class="s-pill'+(/Pro|VIP/.test(m.tier)?" pro":"")+'">'+E(m.tier)+"</span>");
    if(m.feature)pills.push('<span class="s-pill">'+E(FEAT[m.feature]||m.feature)+"</span>");
    const ctx=q.field!=="problem"&&m.problem?'<div class="s-card"><div class="s-k">Their problem</div><div class="s-txt">'+E(m.problem)+"</div></div>":"";
    return frame(Object.assign({title:"What students say"},m),'<div class="s-center"><div class="s-card hot" style="padding:44px 48px"><div class="s-quote">'+E(q.text)+'</div><div class="s-sub" style="margin-top:24px">— '+E(m.who)+"</div></div>"
      +'<div class="s-pills">'+pills.join("")+"</div>"+ctx+"</div>");
  }
  function sceneBoard(m){
    return frame(Object.assign({title:m.boardTitle||"Board"},m),(m.who?'<div class="s-sub">'+E(m.who)+(m.rating?" · "+E(elo(m.rating)):"")+"</div>":"")+'<div class="s-split">'+boardHTML(m.board)+'<div class="s-side">'+(m.caption?'<div class="s-card"><div class="s-mid">'+E(m.caption)+"</div></div>":"")+movesLine(m.board)+"</div></div>");
  }
  function sceneHTML(m){
    try{if(!m||!m.mode)return frame({aspect:m&&m.aspect,title:"Stage"},'<div class="s-card"><div class="s-big">Pick something in the Content Studio.</div></div>');
      if(m.mode==="schedule")return sceneSchedule(m);if(m.mode==="diff")return sceneDiff(m);if(m.mode==="proof")return sceneProof(m);if(m.mode==="feedback")return sceneFeedback(m);return sceneBoard(m)}
    catch(e){return frame({aspect:m.aspect,title:"Stage"},'<div class="s-card"><div class="s-txt">This scene could not be drawn: '+E(e&&e.message)+"</div></div>")}
  }

  /* ================= the bus between the two windows ================= */
  let BC=null,SEEN={};const LISTEN=[];
  function busOn(fn){if(LISTEN.indexOf(fn)<0)LISTEN.push(fn);busInit()}
  function busInit(){
    if(BC!==null)return;BC=false;
    try{if(typeof BroadcastChannel!=="undefined"){BC=new BroadcastChannel(CH);BC.onmessage=e=>recv(e.data)}}catch(e){BC=false}
    try{W.addEventListener("storage",e=>{if(e.key===LSK&&e.newValue)try{recv(JSON.parse(e.newValue))}catch(x){}})}catch(e){}
  }
  function recv(msg){if(!msg||!msg.id||SEEN[msg.id])return;SEEN[msg.id]=1;const ks=Object.keys(SEEN);if(ks.length>400)ks.slice(0,200).forEach(k=>delete SEEN[k]);LISTEN.forEach(f=>{try{f(msg)}catch(e){}})}
  function busSend(msg){
    busInit();msg=Object.assign({id:Date.now().toString(36)+Math.random().toString(36).slice(2,8),from:"studio"},msg);SEEN[msg.id]=1;
    try{if(BC)BC.postMessage(msg)}catch(e){}
    try{localStorage.setItem(LSK,JSON.stringify(msg))}catch(e){}   /* the fallback: the other window gets a storage event */
    return msg.id;
  }

  /* ================= the controller (#content-studio) ================= */
  const UI0={anon:true,aspect:"916",mode:"schedule",sel:{},mi:-1,gain:{},showName:{},sub:"result",field:{},notes:{},tier:"all",recorded:false,more:{}};
  let UI=null,DATA=null,LOADING=false,B=null,STAGE_AT=0,PUB=0,VIEW=null;
  const ui=()=>{if(!UI)UI=Object.assign({},UI0,ls.get(KUI,{})||{});return UI};
  const saveUI=()=>{const u=ui();ls.set(KUI,{anon:u.anon,aspect:u.aspect,mode:u.mode,sel:u.sel,gain:u.gain,showName:u.showName,sub:u.sub,field:u.field,notes:u.notes,tier:u.tier,recorded:u.recorded})};
  const LISTS=[["schedules","Top training schedules","calendar-check","schedule"],["proof","Top proof & results","chart-line","proof"],["feedback","Top feedback & quotes","quote-left","feedback"]];
  function all(kind){const d=DATA&&DATA[kind]||[];return d.length?d:examples()[kind]}
  function find(kind,ref){return all(kind).find(x=>x.ref===ref)||examples()[kind].find(x=>x.ref===ref)||null}
  function cur(kind){const u=ui();let it=u.sel[kind]?find(kind,u.sel[kind]):null;if(!it){it=rank(all(kind),kind,{recorded:true})[0]||null;if(it)u.sel[kind]=it.ref}return it}
  const kindOf=mode=>mode==="proof"?"proof":mode==="feedback"?"feedback":"schedules";
  async function load(force){
    if(LOADING)return;if(DATA&&!force&&Date.now()-DATA._at<60000)return;LOADING=true;
    try{const r=await rpc("lc150_queue",{});DATA=r&&r.ok?Object.assign(r,{_at:Date.now()}):{schedules:[],proof:[],feedback:[],hidden:{},_at:Date.now(),error:r&&r.error||(r?"no answer":"The queue could not be read (is the LC150 SQL live?)")}}
    finally{LOADING=false}
  }
  function mistakes(it){return(it&&it.plan&&it.plan.mistakes||[]).filter(x=>x&&x.fen)}
  function gainOf(it){const u=ui();if(it&&u.gain[it.ref]!=null)return +u.gain[it.ref];return potential(it&&(it.plan||it.last||it.first))}
  /* the model the scene is drawn from: display strings only, after the privacy rules */
  function model(){
    const u=ui(),mode=u.mode,kind=kindOf(mode),it=cur(kind)||{};
    const base={mode:mode,aspect:u.aspect,example:!!it.example,who:nameOf(it,u),tier:it.tier&&it.tier!=="Bought"&&it.tier!=="Tokens"?it.tier:(it.tier?"Member":"")};
    if(mode==="schedule"||mode==="diff"){
      const p=it.plan||{};return Object.assign(base,{rating:+it.rating||(p.est&&p.est.est)||0,plan:p,first:it.first,firstAt:it.first_at,at:it.at,mi:u.mi,board:B,gain:gainOf(it)});
    }
    if(mode==="proof")return Object.assign(base,{rating:+it.now||0,start:it.start,now:it.now,peak:it.peak,days:it.days,site:it.site,first:it.first,last:it.last,sub:u.sub,gain:gainOf(it),analysed:(it.last||it.first||{}).analysed});
    if(mode==="feedback")return Object.assign(base,{rating:+it.elo||0,start:it.start,result:it.result,problem:it.problem,praise:it.praise,feature:it.feature,field:u.field[it.ref]||""});
    return Object.assign(base,{who:B&&B.who||"",example:!!(B&&B.example),board:B,caption:B&&B.caption||"",boardTitle:"Board"});
  }
  function publish(){
    cancelAnimationFrame(PUB);PUB=requestAnimationFrame(()=>{
      const m=model(),html=sceneHTML(m);
      const pv=Q("[data-lc150-preview]");if(pv){pv.innerHTML='<div class="lc150-pvin">'+html+"</div>";fitPreview()}
      busSend({t:"scene",html:html,aspect:m.aspect,v:VERSION});
    });
  }
  function fitPreview(){
    const box=Q("[data-lc150-preview]");if(!box)return;const sc=Q(".lc150-scene",box),inn=Q(".lc150-pvin",box);if(!sc||!inn)return;const a=SIZES[ui().aspect]||SIZES["916"];
    const w=box.clientWidth||300,maxH=Math.max(260,Math.min(W.innerHeight*0.78,900)),s=Math.min(w/a[0],maxH/a[1]);
    sc.style.transform="scale("+s+")";sc.style.transformOrigin="top left";inn.style.width=Math.floor(a[0]*s)+"px";inn.style.height=Math.floor(a[1]*s)+"px";box.style.height=Math.floor(a[1]*s)+"px";
  }
  function stageOn(){return Date.now()-STAGE_AT<6000}
  function onBus(msg){
    if(!msg||msg.from!=="stage")return;STAGE_AT=msg.t==="bye"?0:Date.now();paintStatus();
    if(msg.t==="hello"){busSend({t:"css",css:STAGE_CSS,v:VERSION});publish()}
    else if(msg.t==="sq")square(msg.sq);
    else if(msg.t==="key")key(msg.key);
  }
  function paintStatus(){const s=Q("[data-lc150-status]");if(s){const on=stageOn();s.className="lc150-status"+(on?" on":"");s.textContent=on?"Stage connected":"Stage not open"}}
  function popOut(){
    const a=SIZES[ui().aspect]||SIZES["916"],h=Math.min(screen.availHeight||900,900),w=Math.round(h*a[0]/a[1]);
    let win=null;try{win=W.open("/stage.html?v="+VERSION,"lc150stage","popup=yes,width="+w+",height="+h)}catch(e){win=null}
    const n=Q("[data-lc150-popnote]");
    if(!win){if(n){n.hidden=false;n.innerHTML=ic("triangle-exclamation")+' The browser blocked the pop-up. <a href="/stage.html" target="_blank" rel="noopener" data-lc150-stagelink>Open the Stage yourself</a> (allow pop-ups for this site to use the button next time).'}return false}
    if(n)n.hidden=true;try{win.focus()}catch(e){}return true;
  }
  function selectMistake(i){
    const u=ui(),it=cur("schedules"),ms=mistakes(it);if(!ms.length){u.mi=-1;B=null;return}
    if(i<0||i>=ms.length){u.mi=-1;B=null;return}
    const x=ms[i];u.mi=i;B=newBoard(x.fen,{from:x.from,to:x.to,bfrom:x.bfrom,bto:x.bto,flip:x.side==="b"});B.who=nameOf(it,u);B.example=!!it.example;
  }
  function square(sq){if(!B)return;if(boardSq(B,sq)){publish();paintCtl()}}
  function key(k){
    const u=ui();
    if(B&&(u.mode==="board"||(u.mode==="schedule"&&u.mi>=0))&&(k==="ArrowUp"||k==="ArrowDown"||k==="Home"||k==="End"||(u.mode==="board"&&(k==="ArrowLeft"||k==="ArrowRight")))){
      boardNav(B,k==="ArrowLeft"||k==="ArrowUp"?"prev":k==="Home"?"first":k==="End"?"last":"next");publish();paintCtl();return}
    if(u.mode==="schedule"&&(k==="ArrowLeft"||k==="ArrowRight")){const n=mistakes(cur("schedules")).length;if(!n)return;let i=u.mi+(k==="ArrowRight"?1:-1);if(i>=n)i=n-1;if(i<-1)i=-1;selectMistake(i);publish();paintCtl()}
  }
  function setMode(m){const u=ui();u.mode=m;if(m==="schedule"&&u.mi>=0)selectMistake(u.mi);saveUI();paint()}
  function use(kind,ref){const u=ui();u.sel[kind]=ref;u.mode=kind==="proof"?"proof":kind==="feedback"?"feedback":"schedule";u.mi=-1;B=null;saveUI();paint();
    try{const c=Q("[data-lc150-ctl]");if(c&&c.scrollIntoView)c.scrollIntoView({behavior:"smooth",block:"start"})}catch(e){}}
  async function markRec(kind,ref,on){
    const it=find(kind,ref);if(!it)return;const f=FORMAT[kind];
    if(it.example){toast2("Examples are not saved.","info");return}
    const r=await rpc("lc150_mark",{p_ref:ref,p_format:f,p_on:!!on});
    if(r&&r.ok){it.recorded=r.formats||[];toast2(on?"Marked as recorded.":"Back in the queue.");paint()}else toast2("That did not work: "+(r&&r.error||"no answer"),"warn");
  }

  /* ---------- the page ---------- */
  const PAGE_CSS=`.lc150-page{max-width:1280px;margin:0 auto;padding:12px 12px 80px;color:#e2e8f0}
.lc150-page h1{font-size:1.35rem;font-weight:800;margin:0}.lc150-page h2{font-size:1rem;font-weight:800;margin:0 0 .5rem;color:#e2e8f0;display:flex;gap:.45rem;align-items:center}.lc150-page h2 i{color:#38bdf8}
.lc150-top{position:sticky;top:var(--lc-bar-h,56px);z-index:30;background:rgba(15,23,42,.96);backdrop-filter:blur(6px);border:1px solid #1e293b;border-radius:14px;padding:10px 12px;display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:12px}
.lc150-top .grow{flex:1}.lc150-status{font-size:.75rem;padding:3px 10px;border-radius:999px;background:#1e293b;color:#94a3b8}.lc150-status.on{background:rgba(74,222,128,.15);color:#86efac}
.lc150-btn{display:inline-flex;align-items:center;gap:.4rem;border:1px solid #334155;background:#1e293b;color:#e2e8f0;border-radius:10px;padding:.45rem .75rem;font-size:.85rem;font-weight:650;cursor:pointer;min-height:38px}
.lc150-btn:hover{border-color:#38bdf8}.lc150-btn.pri{background:#38bdf8;color:#04111f;border-color:#38bdf8}.lc150-btn.on{background:rgba(56,189,248,.18);border-color:#38bdf8;color:#7dd3fc}.lc150-btn.sm{padding:.25rem .55rem;min-height:32px;font-size:.78rem}
.lc150-btn:disabled{opacity:.45;cursor:not-allowed}
.lc150-sw{display:inline-flex;align-items:center;gap:.4rem;font-size:.85rem;color:#cbd5e1;cursor:pointer}.lc150-sw input{width:18px;height:18px;accent-color:#38bdf8}
.lc150-sel{background:#0f172a;border:1px solid #334155;color:#e2e8f0;border-radius:10px;padding:.4rem .5rem;font-size:.85rem;min-height:38px}
.lc150-picks{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-bottom:14px}
@media(max-width:980px){.lc150-picks{grid-template-columns:1fr}}
.lc150-col{background:#111c33;border:1px solid #1e293b;border-radius:14px;padding:12px}
.lc150-pick{display:flex;flex-direction:column;gap:4px;background:#0f172a;border:1px solid #1e293b;border-radius:12px;padding:10px;margin-top:8px}
.lc150-pick.cur{border-color:#38bdf8;box-shadow:0 0 0 1px rgba(56,189,248,.35)}.lc150-pick .r1{display:flex;gap:.5rem;align-items:center}.lc150-pick .sc{margin-left:auto;font-weight:800;color:#38bdf8;font-size:.9rem}
.lc150-pick .why{font-size:.75rem;color:#94a3b8}.lc150-pick .acts{display:flex;gap:6px;flex-wrap:wrap;margin-top:4px}.lc150-ex{font-size:.65rem;font-weight:800;background:#f59e0b;color:#111;border-radius:6px;padding:1px 6px}
.lc150-rec{font-size:.7rem;color:#86efac}.lc150-note{font-size:.78rem;color:#94a3b8;margin:.35rem 0 0}.lc150-warn{font-size:.82rem;color:#fcd34d;background:rgba(245,158,11,.1);border:1px solid rgba(245,158,11,.35);border-radius:10px;padding:.5rem .7rem;margin:.5rem 0}
.lc150-main{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.05fr);gap:14px;align-items:start}
@media(max-width:980px){.lc150-main{grid-template-columns:1fr}.lc150-pv{order:-1}}
.lc150-panel{background:#111c33;border:1px solid #1e293b;border-radius:14px;padding:12px}.lc150-tabs{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px}
.lc150-pv{position:sticky;top:calc(var(--lc-bar-h,56px) + 70px)}.lc150-pvbox{position:relative;width:100%;overflow:hidden;border-radius:12px;background:#000;display:flex;justify-content:center}.lc150-pvin{position:relative;overflow:hidden;flex:none}
.lc150-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:.45rem 0}.lc150-mi{display:flex;flex-direction:column;gap:6px}
.lc150-mi button{text-align:left}.lc150-gain{display:flex;align-items:center;gap:6px}.lc150-gain input{width:90px;background:#0f172a;border:1px solid #334155;color:#e2e8f0;border-radius:10px;padding:.4rem;font-weight:800;text-align:center;min-height:38px}
.lc150-notes textarea{width:100%;min-height:90px;background:#0f172a;border:1px solid #334155;color:#e2e8f0;border-radius:10px;padding:.5rem;font-size:.85rem}
.lc150-kbd{font-size:.72rem;color:#64748b}`;
  function css(){if(Q("#lc150-css"))return;const s=D.createElement("style");s.id="lc150-css";s.textContent=PAGE_CSS+"\n"+STAGE_CSS;D.head.appendChild(s)}
  function pickHTML(kind,it){
    const u=ui(),selRef=u.sel[kind],nm=nameOf(it,u);
    const sub=kind==="schedules"?(it.rating?elo(it.rating):""):kind==="proof"?(it.start&&it.now?elo(it.start)+" → "+elo(it.now):""):(it.elo?elo(it.elo):"");
    const q=kind==="feedback"?'<div class="why">“'+E(quoteOf(it).text.slice(0,90))+(quoteOf(it).text.length>90?"…":"")+"”</div>":"";
    return'<div class="lc150-pick'+(selRef===it.ref?" cur":"")+'" data-lc150-pick="'+E(it.ref)+'"><div class="r1"><b>'+E(nm)+"</b>"+(it.example?'<span class="lc150-ex">EXAMPLE</span>':"")+'<span class="sc" title="Score">'+int(it._score)+"</span></div>"
      +'<div class="why">'+E([sub,it.tier].filter(Boolean).join(" · "))+(it._why&&it._why.length?" · "+E(it._why.join(" · ")):"")+"</div>"+q
      +'<div class="acts"><button type="button" class="lc150-btn sm pri" data-lc150-use="'+kind+'" data-ref="'+E(it.ref)+'">'+ic("play")+" Use</button>"
      +(it.example?"":'<button type="button" class="lc150-btn sm'+(it._rec?" on":"")+'" data-lc150-mark="'+kind+'" data-ref="'+E(it.ref)+'" data-on="'+(it._rec?"0":"1")+'">'+ic("check")+(it._rec?" Recorded":" Mark as recorded")+"</button>")+"</div></div>";
  }
  function picksHTML(){
    const u=ui(),h=DATA&&DATA.hidden||{};
    return'<div class="lc150-picks">'+LISTS.map(L=>{
      const kind=L[0],real=DATA&&DATA[kind]||[],r=rank(all(kind),kind,{recorded:u.recorded,tier:u.tier}),n=u.more[kind]?12:3;
      return'<div class="lc150-col" data-lc150-list="'+kind+'"><h2>'+ic(L[2])+" "+E(L[1])+"</h2>"
        +(r.length?r.slice(0,n).map(it=>pickHTML(kind,it)).join(""):'<p class="lc150-note">Everything here is recorded. Tick “Show recorded” to see it again.</p>')
        +(r.length>3?'<button type="button" class="lc150-btn sm" style="margin-top:8px" data-lc150-more="'+kind+'">'+(u.more[kind]?"Show the top 3":"Show more ("+r.length+")")+"</button>":"")
        +(!real.length?'<p class="lc150-note">'+ic("circle-info")+" No real "+(kind==="schedules"?"schedules":kind==="proof"?"results":"feedback")+" with permission yet: the example shows the layout"+(kind==="feedback"?". The app asks for feedback at the right moment from now on.":".")+"</p>":"")
        +(+h[kind]?'<p class="lc150-note">'+ic("lock")+" "+int(h[kind])+" more without content permission (not shown).</p>":"")+"</div>"}).join("")+"</div>";
  }
  function ctlHTML(){
    const u=ui(),mode=u.mode,kind=kindOf(mode),it=cur(kind)||{},allowed=(it.names&&(it.names.chess||it.names.dm))||"";
    let h='<div class="lc150-tabs" role="tablist">'+[["schedule","A · Schedule","calendar-check"],["diff","A · Before vs now","code-compare"],["board","Board","chess-board"],["proof","B · Proof","chart-line"],["feedback","C · Feedback","quote-left"]]
      .map(t=>'<button type="button" role="tab" class="lc150-btn sm'+(mode===t[0]?" on":"")+'" data-lc150-mode="'+t[0]+'" aria-selected="'+(mode===t[0])+'">'+ic(t[2])+" "+E(t[1])+"</button>").join("")+"</div>";
    if(mode!=="board"){
      h+='<div class="lc150-row"><b>'+E(nameOf(it,u))+"</b>"+(it.example?' <span class="lc150-ex">EXAMPLE</span>':"")
        +'<label class="lc150-sw" title="'+(allowed?"They allow this name: "+E(allowed):"No name permission: they stay anonymous")+'"><input type="checkbox" data-lc150-showname'+(u.showName[it.ref]?" checked":"")+(!allowed||u.anon||it.example?" disabled":"")+"> Show the name"+(allowed?"":" (no permission)")+(u.anon&&allowed?" (Anonymize is on)":"")+"</label></div>";
    }
    if(mode==="schedule"){
      const ms=mistakes(it),w=(it.plan&&it.plan.wps)||[];
      h+='<div class="lc150-row lc150-gain"><span>Expected gain, 12 months with Pro:</span><button type="button" class="lc150-btn sm" data-lc150-gain="-10">−10</button><input type="number" step="10" min="0" max="800" data-lc150-gainv value="'+int(gainOf(it))+'" aria-label="Expected gain in Elo"><button type="button" class="lc150-btn sm" data-lc150-gain="10">+10</button><span>Elo</span></div>';
      h+='<p class="lc150-note">Working Points (tap one to open its first position):</p><div class="lc150-row">'+(w.length?w.map(x=>'<button type="button" class="lc150-btn sm" data-lc150-wp="'+E(x.k)+'">'+E(LETTERS[x.k]||x.k)+(+x.elo?" · ≈ "+int(x.elo)+" Elo":"")+"</button>").join(""):'<span class="lc150-note">None in this snapshot.</span>')+"</div>";
      h+='<div class="lc150-row"><button type="button" class="lc150-btn sm'+(u.mi<0?" on":"")+'" data-lc150-mi="-1">'+ic("list")+' Overview</button><button type="button" class="lc150-btn sm" data-lc150-step="-1" aria-label="Previous mistake">◀ Previous</button><button type="button" class="lc150-btn sm" data-lc150-step="1" aria-label="Next mistake">Next ▶</button></div>';
      h+='<div class="lc150-mi">'+ms.map((x,i)=>'<button type="button" class="lc150-btn sm'+(u.mi===i?" on":"")+'" data-lc150-mi="'+i+'">'+(i+1)+". "+E(x.san)+(x.best?" → "+E(x.best):"")+" · "+E(LETTERS[x.k]||"")+(x.ph?" · "+E(x.ph):"")+"</button>").join("")+"</div>";
      if(u.mi>=0&&B)h+=boardCtl();
    }else if(mode==="diff"){
      h+='<p class="lc150-note">'+(it.first?"The first schedule ("+E(it.snaps||2)+" snapshots) next to the newest. A Working Point that is gone is ticked off.":"Only one schedule of this person so far: the comparison appears with the next one.")+"</p>";
    }else if(mode==="board"){
      if(!B)h+='<p class="lc150-note">Open a mistake in A · Schedule, or “Show then on the board” in B · Proof, then come back here: the board stays.</p>';else h+=boardCtl();
    }else if(mode==="proof"){
      h+='<div class="lc150-row"><button type="button" class="lc150-btn sm'+(u.sub!=="future"?" on":"")+'" data-lc150-sub="result">Result</button><button type="button" class="lc150-btn sm'+(u.sub==="future"?" on":"")+'" data-lc150-sub="future">Result + what comes next (Pro)</button></div>';
      h+='<div class="lc150-row lc150-gain"><span>Expectation, 12 months with Pro:</span><button type="button" class="lc150-btn sm" data-lc150-gain="-10">−10</button><input type="number" step="10" min="0" max="800" data-lc150-gainv value="'+int(gainOf(it))+'" aria-label="Expected gain in Elo"><button type="button" class="lc150-btn sm" data-lc150-gain="10">+10</button><span>Elo</span></div>';
      const fm=(it.first&&it.first.mistakes||[]).filter(x=>x&&x.fen);
      h+=fm.length?'<div class="lc150-row"><button type="button" class="lc150-btn sm" data-lc150-then>'+ic("chess-board")+" Show “then” on the board (their old mistake)</button></div>":'<p class="lc150-note">No position from their first schedule to show on the board.</p>';
      if(it.site)h+='<p class="lc150-note">Ratings come from their linked '+(it.site==="lichess"?"Lichess":"Chess.com")+" account (read from the public profile).</p>";
    }else if(mode==="feedback"){
      const opts=[["result","The result"],["praise","What they like"],["problem","Their problem"]].filter(o=>it[o[0]]);
      h+='<div class="lc150-row">'+opts.map(o=>'<button type="button" class="lc150-btn sm'+((u.field[it.ref]||quoteOf(it).field)===o[0]?" on":"")+'" data-lc150-field="'+o[0]+'">'+E(o[1])+"</button>").join("")+"</div>";
      h+='<p class="lc150-note">'+(it.quote_ok?"They ticked “Kyenzo may read this out in a video”.":"Shared with the feedback permission.")+(it.trigger?" Asked after: "+E({good_game:"a clean game",record:"a new rating record",schedule:"10+ days on the schedule"}[it.trigger]||it.trigger)+".":"")+"</p>";
    }
    h+='<div class="lc150-notes" style="margin-top:10px"><label class="lc150-note" for="lc150-notes">My notes for this take (only here, never on the stage)</label><textarea id="lc150-notes" data-lc150-notes placeholder="Hook, the point, the CTA…">'+E(u.notes[(it&&it.ref)||"board"]||"")+"</textarea></div>";
    h+='<p class="lc150-kbd">Keys: ← → previous / next · ↑ ↓ move back / forward on the board · 1-5 the tabs · A Anonymize · P Pop out</p>';
    return h;
  }
  function boardCtl(){
    return'<div class="lc150-row"><button type="button" class="lc150-btn sm" data-lc150-nav="first" aria-label="Start">⏮</button><button type="button" class="lc150-btn sm" data-lc150-nav="prev" aria-label="Back">◀</button><button type="button" class="lc150-btn sm" data-lc150-nav="next" aria-label="Forward">▶</button><button type="button" class="lc150-btn sm" data-lc150-nav="last" aria-label="End">⏭</button>'
      +'<button type="button" class="lc150-btn sm" data-lc150-flip>'+ic("rotate")+" Flip</button>"+(B&&B.hl.bfrom?'<button type="button" class="lc150-btn sm" data-lc150-play="best">'+ic("check")+" Play the better move</button>":"")+(B&&B.hl.from?'<button type="button" class="lc150-btn sm" data-lc150-play="played">Play their move</button>':"")+"</div>"
      +'<p class="lc150-note">Tap two squares on the preview or the stage to play a move. Move '+(B?B.idx:0)+" of "+(B?B.sans.length:0)+".</p>";
  }
  function paintCtl(){const c=Q("[data-lc150-ctl]");if(c)c.innerHTML=ctlHTML()}
  function paintPicks(){const p=Q("[data-lc150-picks]");if(p)p.innerHTML=picksHTML()}
  function paint(){paintPicks();paintCtl();paintTop();publish()}
  function paintTop(){
    const u=ui(),t=Q("[data-lc150-topctl]");if(!t)return;
    QA("[data-lc150-anon]",t).forEach(x=>x.checked=!!u.anon);const a=Q("[data-lc150-aspect]",t);if(a)a.value=u.aspect;
  }
  function pageHTML(){
    const u=ui();
    return'<section class="lc150-page" data-lc150-page><div class="lc150-top" data-lc150-topctl><h1>'+ic("clapperboard")+" Content Studio</h1>"
      +'<span class="lc150-status" data-lc150-status>Stage not open</span><span class="grow"></span>'
      +'<label class="lc150-sw" title="Hide every name with one click"><input type="checkbox" data-lc150-anon'+(u.anon?" checked":"")+"> Anonymize</label>"
      +'<select class="lc150-sel" data-lc150-aspect aria-label="Format">'+Object.keys(ASPECTS).map(k=>'<option value="'+k+'"'+(u.aspect===k?" selected":"")+">"+E(ASPECTS[k])+"</option>").join("")+"</select>"
      +'<button type="button" class="lc150-btn pri" data-lc150-pop>'+ic("up-right-from-square")+" Pop Out Stage (Screen 2 / Fullscreen)</button>"
      +'<a class="lc150-btn" href="#studio">'+ic("video")+" Creator Studio</a></div>"
      +'<p class="lc150-warn" data-lc150-popnote hidden></p>'
      +(DATA&&DATA.error?'<p class="lc150-warn">'+ic("triangle-exclamation")+" "+E(DATA.error)+" The examples show the layout meanwhile.</p>":"")
      +'<div class="lc150-row"><b style="font-size:1.05rem">'+ic("trophy")+' Best picks</b><span class="grow"></span><label class="lc150-sw"><input type="checkbox" data-lc150-recorded'+(u.recorded?" checked":"")+"> Show recorded</label>"
      +'<select class="lc150-sel" data-lc150-tier aria-label="Plan">'+[["all","Every plan"],["free","Free"],["paid","Paying"],["pro","Pro"],["vip","VIP"],["book","Book"]].map(o=>'<option value="'+o[0]+'"'+(u.tier===o[0]?" selected":"")+">"+o[1]+"</option>").join("")+"</select>"
      +'<button type="button" class="lc150-btn sm" data-lc150-refresh>'+ic("rotate")+" Refresh</button></div>"
      +'<div data-lc150-picks>'+picksHTML()+"</div>"
      +'<div class="lc150-main"><div class="lc150-panel" data-lc150-ctl>'+ctlHTML()+'</div><div class="lc150-panel lc150-pv"><div class="lc150-row" style="margin-top:0"><b>Stage preview</b><span class="lc150-note" style="margin:0">exactly what Screen 2 shows · tap the board to play</span></div><div class="lc150-pvbox" data-lc150-preview></div>'
      +'<p class="lc150-note">OBS: capture the pop-out window with <b>Window Capture</b>. On Screen 2 press <b>F</b> for fullscreen. Add <code>?obs=1</code> to its address to hide its buttons.</p></div></div></section>';
  }
  function mount(view){
    css();VIEW=view;
    if(!owner()){view.innerHTML='<section class="lc150-page"><p class="lc150-warn">'+ic("lock")+" The Content Studio is Kyenzo’s page.</p></section>";return()=>{}}
    busOn(onBus);
    view.innerHTML=pageHTML();publish();paintStatus();
    load().then(()=>{if(VIEW===view&&Q("[data-lc150-page]",view)){view.innerHTML=pageHTML();publish();paintStatus()}});
    const t=setInterval(()=>{paintStatus();busSend({t:"ping"})},2500);
    const rs=()=>fitPreview();W.addEventListener("resize",rs);
    return()=>{clearInterval(t);W.removeEventListener("resize",rs);VIEW=null};
  }
  function onClick(e){
    const page=e.target.closest&&e.target.closest("[data-lc150-page]");if(!page)return;
    const t=e.target.closest("button,[data-sq],a,input,select");if(!t)return;const u=ui(),a=n=>t.hasAttribute(n),v=n=>t.getAttribute(n);
    if(a("data-sq")&&t.closest("[data-lc150-preview]")){square(v("data-sq"));return}
    if(a("data-lc150-pop")){popOut();return}
    if(a("data-lc150-refresh")){DATA=null;load(true).then(()=>{if(VIEW){VIEW.innerHTML=pageHTML();publish();paintStatus()}});return}
    if(a("data-lc150-use")){use(v("data-lc150-use"),v("data-ref"));return}
    if(a("data-lc150-mark")){markRec(v("data-lc150-mark"),v("data-ref"),v("data-on")==="1");return}
    if(a("data-lc150-more")){const k=v("data-lc150-more");u.more[k]=!u.more[k];paintPicks();return}
    if(a("data-lc150-mode")){setMode(v("data-lc150-mode"));return}
    if(a("data-lc150-mi")){selectMistake(+v("data-lc150-mi"));saveUI();paintCtl();publish();return}
    if(a("data-lc150-step")){key(+v("data-lc150-step")>0?"ArrowRight":"ArrowLeft");return}
    if(a("data-lc150-wp")){const k=v("data-lc150-wp"),ms=mistakes(cur("schedules")),i=ms.findIndex(x=>x.k===k);if(i<0){toast2("No position of this Working Point in the snapshot.","info");return}selectMistake(i);paintCtl();publish();return}
    if(a("data-lc150-gain")){const it=cur(kindOf(u.mode));if(!it)return;u.gain[it.ref]=Math.max(0,Math.min(800,gainOf(it)+(+v("data-lc150-gain"))));saveUI();paintCtl();publish();return}
    if(a("data-lc150-sub")){u.sub=v("data-lc150-sub");saveUI();paintCtl();publish();return}
    if(a("data-lc150-field")){const it=cur("feedback");if(it){u.field[it.ref]=v("data-lc150-field");saveUI();paintCtl();publish()}return}
    if(a("data-lc150-nav")){if(B&&boardNav(B,v("data-lc150-nav"))){paintCtl();publish()}return}
    if(a("data-lc150-flip")){if(B){B.flip=!B.flip;publish()}return}
    if(a("data-lc150-play")){if(!B)return;boardNav(B,"first");const p=v("data-lc150-play")==="best";boardMove(B,p?B.hl.bfrom:B.hl.from,p?B.hl.bto:B.hl.to);paintCtl();publish();return}
    if(a("data-lc150-then")){const it=cur("proof"),x=(it.first&&it.first.mistakes||[]).filter(m=>m&&m.fen)[0];if(!x)return;
      B=newBoard(x.fen,{from:x.from,to:x.to,bfrom:x.bfrom,bto:x.bto,flip:x.side==="b"});B.who=nameOf(it,u);B.example=!!it.example;B.caption="Then: "+x.san+(x.best?" · better "+x.best:"");u.mode="board";saveUI();paint();return}
  }
  function onChange(e){
    const page=e.target.closest&&e.target.closest("[data-lc150-page]");if(!page)return;const t=e.target,u=ui();
    if(t.hasAttribute("data-lc150-anon")){u.anon=!!t.checked;saveUI();paint();return}
    if(t.hasAttribute("data-lc150-aspect")){u.aspect=t.value;saveUI();publish();return}
    if(t.hasAttribute("data-lc150-recorded")){u.recorded=!!t.checked;saveUI();paintPicks();return}
    if(t.hasAttribute("data-lc150-tier")){u.tier=t.value;saveUI();paintPicks();return}
    if(t.hasAttribute("data-lc150-showname")){const it=cur(kindOf(u.mode));if(it){u.showName[it.ref]=!!t.checked;saveUI();if(B)B.who=nameOf(it,u);publish();paintPicks()}return}
    if(t.hasAttribute("data-lc150-gainv")){const it=cur(kindOf(u.mode));if(it){u.gain[it.ref]=Math.max(0,Math.min(800,Math.round(+t.value||0)));saveUI();publish()}return}
  }
  function onInput(e){const t=e.target;if(!t.hasAttribute||!t.hasAttribute("data-lc150-notes"))return;const u=ui(),it=cur(kindOf(u.mode));u.notes[(u.mode==="board"?"board":(it&&it.ref))||"board"]=String(t.value||"").slice(0,4000);saveUI()}
  function onKey(e){
    if(route()!==ROUTE||!Q("[data-lc150-page]"))return;const t=e.target;if(t&&(/INPUT|TEXTAREA|SELECT/.test(t.tagName)||t.isContentEditable))return;if(e.ctrlKey||e.metaKey||e.altKey)return;
    const k=e.key,u=ui();
    if(/^Arrow|^Home$|^End$/.test(k)){e.preventDefault();key(k);return}
    const m={"1":"schedule","2":"diff","3":"board","4":"proof","5":"feedback"}[k];if(m){setMode(m);return}
    if(k==="a"||k==="A"){u.anon=!u.anon;saveUI();paint();return}
    if(k==="p"||k==="P"){popOut();return}
  }

  /* ================= 6. the feedback question in the app ================= */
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
    if(r>=s.peak+10){put({peak:r});ask("record",{lead:"New rating record: "+elo(r)+". Well done.",feature:"rating"})}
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
    try{if(typeof MOUNT!=="undefined")MOUNT[ROUTE]=v=>mount(v)}catch(e){}
    D.addEventListener("click",onClick);D.addEventListener("change",onChange);D.addEventListener("input",onInput);D.addEventListener("keydown",onKey);
    /* the Creator Studio menu button sits in a shadow root */
    D.addEventListener("click",e=>{try{const p=e.composedPath?e.composedPath():[];for(const n of p){if(n&&n.hasAttribute&&n.hasAttribute("data-lc150-open")){location.hash="#"+ROUTE;return}}}catch(x){}},true);
    W.addEventListener("lc119-game",onGame);
    W.addEventListener("lc138-built",e=>{putPlan(e&&e.detail).catch(()=>{})});
    const s=st();if(!s.first)put({first:Date.now()});
    setTimeout(()=>{checkRecord();checkSchedule()},20000);
    setInterval(()=>{checkRecord();checkSchedule()},30*60000);
  }
  function afterRender(){
    if(PEND&&!busyNow()){const p=PEND;PEND=null;setTimeout(()=>ask(p.trig,p.o),1500)}
  }
  return{init:init,afterRender:afterRender,mount:mount,version:VERSION,ask:ask,sceneHTML:sceneHTML,STAGE_CSS:STAGE_CSS,
    _t:{scoreSchedule:scoreSchedule,scoreProof:scoreProof,scoreFeedback:scoreFeedback,rank:rank,diffWps:diffWps,alias:alias,nameOf:nameOf,potential:potential,
      elo:elo,delta:delta,examples:examples,askDue:askDue,newBoard:newBoard,boardSq:boardSq,boardNav:boardNav,boardMove:boardMove,model:model,ui:ui,
      setData:d=>{DATA=Object.assign({_at:Date.now()},d)},board:()=>B,busSend:busSend,quoteOf:quoteOf,solOf:solOf,ASPECTS:ASPECTS,SIZES:SIZES,CH:CH,LSK:LSK,stageOn:stageOn,putPlan:putPlan,select:selectMistake,key:key,square:square}};
})();
/*@@end lc150*/
