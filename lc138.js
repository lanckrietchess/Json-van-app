/*@@module lc138*/
/* LC138 (9.102.0): from the game review to Pro, calm and in one order (sql/20261210600000_lc138_plan_offer_flow.sql).
   The DM itself (the opener, "what holds you back from +200 Elo?", "what did you already try?", the answer per method and the free
   Game Review link) lives in the Social Media Manager (Playbook > Conversation script). In the app, after the personal link:
   1. LC135 shows the complete review of their last lost game (every mistake, Triple-T and MSPC explained in the text, a Working
      Point / Alarm Signal / Active Thought per mistake). "I've seen my review" = lc138_step('review_done'): ONE message in the DM
      (the schedule and the last 10 to 100 games take a moment, take the Pro Tour meanwhile: automatic / manual).
   2. After the tour (LC132 -> LC135.tourDone -> step 'tour_done') ONE message with a card that opens #my-plan.
   3. #my-plan, the personal training schedule: As-Is (a rating estimate that stays within 75 points of the rating they have, the
      three phases, strengths and weaknesses from their analysed games), Mistakes & Working Points (only real positions from their
      games, every move checked with chess.js; never an invented move), What To Do Next (the roadmap of their rating segment, the
      lesson for their biggest leak, a 4-week plan after the book's 30 days, 3 sessions a week). "Download my plan" saves one
      self-contained .html file (boards as SVG), "Print" prints it.
   4. Opening the plan = step 'plan_open': ONE Pro offer in the DM (the weakness the plan found, the founding price, under EUR 4 a
      week), the big blue "Upgrade to Pro" and "Maybe another offer fits me better". The bonus clock (10 tokens for joining within the
      hour) starts on the server the first time the offer is on screen ('offer_seen'); the card counts down from the server's time.
   5. "Maybe another offer" = ONE message with the choice: the book (EUR 9.99) or the free trial / free version. The road ends there.
   Every message is posted once by the server; the app only says what happened. Owner: #dm-funnel gets the texts (lc138_cfg_save).
   Suites: python tests/run.py r9102, node tests/lc138_unit.test.js, python3 tests/lc138_sql.test.py. */
const LC138=(()=>{
  "use strict";
  const VERSION="9.113.0",ROUTE="my-plan",K="lc138",K_INV="lc126-inv";
  const D=document,W=window,Q=(s,r)=>(r||D).querySelector(s),QA=(s,r)=>Array.from((r||D).querySelectorAll(s));
  const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const ic=n=>{try{return icon(n)}catch(e){return""}};
  const say=(m,k)=>{try{toast(m,k||"")}catch(e){}};
  const ls={get:(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
  const owner=()=>{try{return !!(LC49.owner()||Admin.active)}catch(e){return false}};
  const route=()=>{let h="";try{h=decodeURIComponent(String(location.hash||"").replace(/^#/,"")).toLowerCase()}catch(e){h=""}return h.split(/[\/?&]/)[0]};
  function endpoint(){let u="",k="";try{const c=CONFIG.features.supabase;u=c.url;k=c.anonKey}catch(e){}return/^https:\/\//.test(u||"")&&k?{u:String(u).replace(/\/+$/,""),k:k}:null}
  async function anon(fn,args){
    const ep=endpoint();if(!ep)return null;
    try{const r=await fetch(ep.u+"/rest/v1/rpc/"+fn,{method:"POST",credentials:"omit",keepalive:true,headers:{"Content-Type":"application/json",apikey:ep.k,Authorization:"Bearer "+ep.k},body:JSON.stringify(args||{})});return r.ok?await r.json():null}catch(e){return null}
  }
  async function rpc(fn,args){
    try{const t=await LC26.sync.token();if(!t)return{status:401,data:null};
      return await LC26.sync.http("/rest/v1/rpc/"+fn,{method:"POST",headers:{Authorization:"Bearer "+t},body:JSON.stringify(args||{})})}catch(e){return{status:0,data:null}}
  }
  const inv=()=>{const v=ls.get(K_INV,null);return v&&v.t&&/^[A-Za-z0-9_-]{8,24}$/.test(v.t)?v:null};
  const st=()=>{const s=ls.get(K,{})||{};return s&&typeof s==="object"?s:{}};
  const put=o=>{const s=Object.assign(st(),o);ls.set(K,s);return s};
  const once=(k)=>{const v=inv(),key=k+":"+(v?v.t:"");const s=st();if(s[key])return false;const o={};o[key]=Date.now();put(o);return true};

  /* ================= pure helpers (node tests: _t) ================= */
  const LETTER={M:"Move",S:"Specifics",P:"Priorities",C:"Calculation",T:"Clock"};
  const PLAIN={M:"seeing what their last move does: what it attacks, threatens or stopped defending",S:"reading the whole board: material, loose pieces, king safety and the pawn structure",
    P:"checking your checks, captures and attacks before any quiet move",C:"calculating the line to the end against their best reply",T:"the clock in the moments that decide"};
  const FOCUS={M:{wp:"Their move first",alarm:"Their last move attacks, threatens or stops defending something.",thought:"What does their last move want, and what did it stop defending?"},
    S:{wp:"Loose pieces",alarm:"A piece of yours (or theirs) stands without a defender, or the king has lost its cover.",thought:"Which pieces are loose, and what does the pawn structure ask me to do?"},
    P:{wp:"Forcing moves first",alarm:"You are about to play a quiet move while checks, captures or attacks are on the board.",thought:"What are my checks, captures and attacks, and theirs?"},
    C:{wp:"Check the line to the end",alarm:"You found a move you like and want to play it at once.",thought:"What is their best reply, and where does the line end?"},
    T:{wp:"Clock discipline",alarm:"You have less than a third of your time left, or the position gets sharp.",thought:"Is this a moment to spend time, or to play the safe move fast?"}};
  const PHASES=[["opening","Opening"],["middlegame","Middlegame"],["endgame","Endgame"]];
  const SEGS=[["0-800","0 - 800 Elo",800],["800-1200","800 - 1200 Elo",1200],["1200-1600","1200 - 1600 Elo",1600],["1600-2000","1600 - 2000 Elo",2000],["2000-plus","2000+ Elo",99999]];
  const SEGFOCUS={"0-800":"Keep every piece safe: Move and Specifics before every move, then the basic mates.",
    "800-1200":"Stop giving material away and punish their loose pieces: your checks, captures and attacks (Priorities) on every move.",
    "1200-1600":"Plans and endgames: read the pawn structure (Specifics) and learn the basic rook and pawn endgames.",
    "1600-2000":"Calculation and structures: forcing lines to the end, and the middlegame plans of your openings.",
    "2000-plus":"Precision: a deep repertoire and a review of every loss."};
  const segOf=r=>{r=+r;if(!(r>0))return"";for(const s of SEGS)if(r<s[2])return s[0];return"2000-plus"};
  const segLabel=id=>(SEGS.filter(s=>s[0]===id)[0]||[0,""])[1];
  const round5=x=>Math.round(x/5)*5;
  function hdr(pgn,tag){const m=new RegExp("\\["+tag+' "([^"]*)"\\]').exec(String(pgn||""));return m?m[1]:""}
  /* the player's own rating and the opponent's in every game that has them: [{me, opp, res, t}] */
  function ratingsFrom(games){
    const out=[],seen={};
    (games||[]).forEach(g=>{if(!g||!g.pgn)return;const key=String(g.pgn).replace(/\s+/g," ").slice(0,300);if(seen[key])return;seen[key]=1;
      const c=g.color==="b"?"b":g.color==="w"?"w":"";if(!c)return;
      const me=+hdr(g.pgn,c==="w"?"WhiteElo":"BlackElo")||0,op=+hdr(g.pgn,c==="w"?"BlackElo":"WhiteElo")||+g.oppR||0;
      let res=g.res||"";if(!res){const r=hdr(g.pgn,"Result");res=r==="1/2-1/2"?"draw":r==="1-0"?(c==="w"?"win":"loss"):r==="0-1"?(c==="b"?"win":"loss"):""}
      if(me>0)out.push({me:me,opp:op>0?op:0,res:res,t:+g.t||Date.parse(String(hdr(g.pgn,"UTCDate")||hdr(g.pgn,"Date")).replace(/\./g,"-"))||0})});
    return out.sort((a,b)=>b.t-a.t);
  }
  /* the estimate: the rating they have (known, else the median of their latest game ratings), nudged by how the last games were
     played (a performance rating), never more than 75 points away, rounded to 5 */
  function estimate(known,rows){
    rows=(rows||[]).slice(0,30);
    const med=l=>{const s=l.slice().sort((a,b)=>a-b);return s.length?s[Math.floor((s.length-1)/2)]:0};
    const base=+known>0?+known:med(rows.slice(0,10).map(r=>r.me));
    if(!(base>0))return null;
    const scored=rows.filter(r=>r.opp>0&&/^(win|loss|draw)$/.test(r.res));
    let perf=null,adj=0;
    if(scored.length>=3){
      const n=scored.length,avg=scored.reduce((s,r)=>s+r.opp,0)/n,w=scored.filter(r=>r.res==="win").length,l=scored.filter(r=>r.res==="loss").length;
      perf=Math.round(avg+400*(w-l)/n);
      adj=Math.max(-75,Math.min(75,(perf-base)*Math.min(1,n/20)*0.3));
    }
    const est=round5(base+adj),band=scored.length>=10?50:75;
    return{est:est,low:round5(est-band),high:round5(est+band),base:Math.round(base),perf:perf,n:scored.length,from:+known>0?"known":"games"};
  }
  /* the phase of a position: few pieces = endgame, the first 12 moves = opening */
  function phaseOfFen(fen){
    const f=String(fen||"").split(" "),b=f[0]||"",no=+f[5]||1;
    const big=(b.match(/[qrbnQRBN]/g)||[]).length,q=(b.match(/[qQ]/g)||[]).length;
    if(big<=6||(big<=8&&q===0))return"endgame";
    return no<=12?"opening":"middlegame";
  }
  /* the three phases: from the analysed games (weighted errors per game: a blunder 2, a mistake 1), else from the reviewed game */
  function phases(P,list,reach){
    if(P&&P.games>=3&&P.ph){
      /* 9.125.0: per game that really reached the phase. "Your endgame is your strongest phase: 0 errors" was said to players whose games
         ended before the endgame */
      const rows=PHASES.map(p=>{const g=P.phg?+P.phg[p[0]]||0:P.games;if(g<3)return{k:p[0],label:p[1],perGame:0,n:g,src:"games",verdict:"Too few games"};
        const pg=(+P.ph[p[0]]||0)/g;return{k:p[0],label:p[1],perGame:Math.round(pg*10)/10,n:g,src:"games",verdict:pg<0.6?"Strong":pg<1.5?"Okay":"Leak"}});
      const worst=rows.slice().sort((a,b)=>b.perGame-a.perGame)[0];if(worst&&worst.perGame>=0.6)worst.worst=true;
      return rows;
    }
    const L=list||[];if(!L.length)return[];
    return PHASES.map(p=>{const n=L.filter(x=>(x.ph||phaseOfFen(x.fen))===p[0]).length;
      if(!n&&reach&&!reach[p[0]])return{k:p[0],label:p[1],count:0,src:"game",verdict:"Not reached in this game",worst:false};
      return{k:p[0],label:p[1],count:n,src:"game",verdict:n===0?"No mistake in this game":n===1?"One mistake":"Leak",worst:false}});
  }
  /* 9.117.0: where the games are lost. Per lost game the phase of its biggest mistake (LC119's worst moment), else the phase with the most
     weighted errors (a blunder 2, a mistake 1); games without a result or an analysis are left out. Pure. */
  function lostBy(games){
    const g=(games||[]).filter(x=>x&&x.ana&&x.ana.v),o={games:g.length,lost:0,won:0,drawn:0,by:{opening:0,middlegame:0,endgame:0},most:""};
    g.forEach(x=>{const r=x.res;if(r==="win"){o.won++;return}if(r==="draw"){o.drawn++;return}if(r!=="loss")return;o.lost++;
      let ph=String((x.ana.worst&&x.ana.worst[0]&&x.ana.worst[0].ph)||"");
      if(!(ph in o.by)){const p=x.ana.ph||{},w=Object.keys(o.by).map(k=>[k,((p[k]||{}).bl||0)*2+((p[k]||{}).mi||0)]).sort((a,b)=>b[1]-a[1])[0];ph=w&&w[1]>0?w[0]:""}
      if(ph)o.by[ph]++});
    const top=Object.keys(o.by).sort((a,b)=>o.by[b]-o.by[a])[0];if(top&&o.by[top]>0)o.most=top;
    return o;
  }
  /* the share of the mistakes per MSPC letter (all five, rounded), from LC119's profile. Pure. */
  function lettersOf(P){
    if(!P||!P.lk)return null;const t=Object.keys(P.lk).reduce((a,k)=>a+(+P.lk[k]||0),0);if(!t)return null;
    const o={};Object.keys(P.lk).forEach(k=>{o[k]=Math.round((+P.lk[k]||0)/t*100)/100});return o;
  }
  /* costs per MSPC letter (LC126's rule: the win chance given away per game, half of a swing becomes a lost result) */
  function costsOf(P){
    if(!P||!P.games)return[];
    try{if(typeof LC126!=="undefined")return LC126._t.costs(P)}catch(e){}
    const wl=P.wl||{},lk=P.lk||{};let tot=0;
    const rows=Object.keys(LETTER).map(k=>{const w=wl[k]!=null?+wl[k]:(+lk[k]||0)*15;tot+=w;return{k:k,w:w}});
    return rows.filter(r=>r.w>0).map(r=>{const pg=r.w/P.games,dS=Math.max(0,Math.min(.5,pg/100*.5));return{k:r.k,perGame:Math.round(pg*10)/10,elo:Math.min(400,Math.round(dS/0.00144/5)*5),share:tot?r.w/tot:0}}).sort((a,b)=>b.elo-a.elo||b.share-a.share);
  }
  /* strengths and weaknesses: only what the data shows */
  /* the phases a game really reached (5 own moves in it), from its moves; null when the moves cannot be read */
  function reachOf(pgn,color,ChessCtor){
    const Ch=ChessCtor||(typeof Chess!=="undefined"?Chess:null);if(!Ch||!pgn)return null;
    try{const g=new Ch();if(!g.load_pgn(String(pgn),{sloppy:true}))return null;const H=g.history(),q=new Ch(),n={opening:0,middlegame:0,endgame:0};if(!H.length)return null;
      H.forEach(m=>{if(q.turn()===(color==="b"?"b":"w"))n[phaseOfFen(q.fen())]++;q.move(m,{sloppy:true})});return{opening:n.opening>0,middlegame:n.middlegame>=5,endgame:n.endgame>=5}}catch(e){return null}
  }
  function strengths(P,ph,C,list,reach){
    const s=[],w=[];
    if(P&&P.games>=3){
      const g=P.games;
      const best=(ph||[]).filter(r=>r.src==="games"&&r.verdict==="Strong").slice().sort((a,b)=>a.perGame-b.perGame)[0];
      if(best&&best.verdict==="Strong")s.push("Your "+best.label.toLowerCase()+" is your strongest phase: "+best.perGame+" errors per game.");
      if(P.acc!=null&&P.acc>=80)s.push("Accuracy "+P.acc+"% over "+g+" games.");
      const ops=Object.keys(P.ops||{}).map(n=>Object.assign({name:n},P.ops[n])).filter(o=>o.n>=3&&o.name!=="Other");
      const top=ops.map(o=>Object.assign(o,{score:Math.round((o.win+(o.draw||0)/2)/o.n*100)})).sort((a,b)=>b.score-a.score);
      if(top[0]&&top[0].score>=55)s.push(top[0].name+": "+top[0].score+"% score in "+top[0].n+" games.");
      if(P.recent!=null&&P.older!=null&&P.recent<P.older)s.push("Fewer mistakes in your recent games: "+P.recent+" per game, was "+P.older+".");
      const tot=["M","S","P","C"].reduce((t,k)=>t+(+P.lk[k]||0),0);
      if(g>=5&&tot>0){const lo=["M","S","P","C"].sort((a,b)=>(+P.lk[a]||0)-(+P.lk[b]||0))[0];if((+P.lk[lo]||0)/tot<0.12)s.push("Few "+LETTER[lo]+" mistakes ("+PLAIN[lo].split(":")[0]+").")}
      (C||[]).slice(0,2).forEach(c=>w.push(LETTER[c.k]+" ("+PLAIN[c.k].split(":")[0]+"): about "+c.elo+" Elo a game slips away here."));
      const worst=(ph||[]).filter(r=>r.worst)[0];if(worst)w.push("The "+worst.label.toLowerCase()+": "+worst.perGame+" errors per game.");
      const bad=top.slice().sort((a,b)=>a.score-b.score)[0];if(bad&&bad.score<=40&&(!top[0]||bad.name!==top[0].name))w.push(bad.name+": "+bad.score+"% score in "+bad.n+" games.");
      const bpg=Math.round((P.bl||0)/g*10)/10;if(bpg>=1)w.push(bpg+" blunders per game.");
    }else if((list||[]).length){
      const L=list,cnt={};L.forEach(x=>{const k=LETTER[x.k]?x.k:"S";cnt[k]=(cnt[k]||0)+1});
      const k=Object.keys(cnt).sort((a,b)=>cnt[b]-cnt[a])[0];
      w.push(LETTER[k]+" ("+PLAIN[k].split(":")[0]+"): "+cnt[k]+" of the "+L.length+" mistakes in your game.");
      const ok=PHASES.filter(p=>(!reach||reach[p[0]])&&!L.some(x=>(x.ph||phaseOfFen(x.fen))===p[0]));
      ok.forEach(p=>s.push("No mistake in the "+p[1].toLowerCase()+" of this game."));
    }
    return{s:s.slice(0,4),w:w.slice(0,4)};
  }
  /* the words the plan sends to the server for the offer: "What costs you the most right now: {weak}." (9.130.0: a sentence, no longer
     "Move: seeing what their last move does"; the five lines are translated in data/i18n/auto) */
  const WEAK={M:"missing what their last move threatens",S:"moving before you have read the whole board",P:"playing a quiet move while a check or a capture was there",C:"stopping your calculation one move too early",T:"the clock in the moments that decide"};
  function weakLine(C,list){
    if(C&&C[0]&&WEAK[C[0].k])return WEAK[C[0].k];
    const n={};(list||[]).forEach(x=>{const k=WEAK[x&&x.k]?x.k:"S";n[k]=(n[k]||0)+1});const k=Object.keys(n).sort((a,b)=>n[b]-n[a])[0];return k?WEAK[k]:"";
  }
  const norm=s=>String(s||"").replace(/[+#?!]+$/,"");
  /* the mistakes: from the reviewed game (LC42) and the analysed games (LC119), every move checked on its position with chess.js */
  function mistakesFrom(review,games,ChessCtor){
    const Ch=ChessCtor||(typeof Chess!=="undefined"?Chess:null);if(!Ch)return[];
    const out=[],seen={};
    const add=(o)=>{
      if(!o||!o.fen||!o.san)return;
      const key=String(o.fen).split(" ").slice(0,4).join(" ")+"|"+norm(o.san);if(seen[key])return;
      let c=null;try{c=new Ch(o.fen)}catch(e){return}
      let mv=null;try{mv=c.move(o.san,{sloppy:true})}catch(e){mv=null}
      if(!mv)return;                                   /* a move that is not legal there is never shown */
      let best="",bf="",bt="";
      if(o.best){try{const c2=new Ch(o.fen);const b=c2.move(o.best,{sloppy:true});if(b&&norm(b.san)!==norm(mv.san)){best=b.san;bf=b.from;bt=b.to}}catch(e){}}
      seen[key]=1;
      out.push({fen:o.fen,san:mv.san,from:mv.from,to:mv.to,best:best,bfrom:bf,bto:bt,loss:Math.max(0,Math.round(+o.loss||0)),k:LETTER[o.k]&&o.k!=="T"?o.k:"S",
        t:String(o.t||""),b:String(o.b||""),l:o.l||null,ph:o.ph||phaseOfFen(o.fen),no:+String(o.fen).split(" ")[5]||0,side:String(o.fen).split(" ")[1]==="b"?"b":"w",src:o.src,when:+o.when||0,op:o.op||""});
    };
    /* 9.125.0: every mistake says what happened (LC83.diagnose for the reviewed game, the sentence LC119 kept for the other games) */
    const read=x=>{try{const d=LC83.diagnose(LC83.item(x));return d?{t:d.what,b:d.better,l:{u:d.line.refU.slice(0,d.line.refN),v:d.line.bestU.slice(0,d.line.bestN)}}:{}}catch(e){return{}}};
    (review||[]).forEach(x=>add(Object.assign(read(x),{fen:x.fen,san:x.played&&(x.played.san||((x.played.from||"")+(x.played.to||""))),best:x.bestSan||x.bestUci,loss:x.loss,k:x.k,src:"review"})));
    (games||[]).filter(g=>g&&g.ana&&g.ana.v&&Array.isArray(g.ana.worst)).sort((a,b)=>(+b.t||0)-(+a.t||0)).slice(0,100)
      .forEach(g=>g.ana.worst.forEach(x=>add({fen:x.fen,san:x.san,best:x.best,loss:x.loss,k:x.k,ph:x.ph,t:x.t,b:x.b,l:x.l,src:"games",when:g.t,op:g.ana.op})));
    return out.sort((a,b)=>(a.src==="review"?0:1)-(b.src==="review"?0:1)||b.loss-a.loss).slice(0,8);
  }
  /* Working Points: LC119's points from the games, else the letters of the reviewed game */
  function workingPoints(P,C,list){
    let pts=[];
    try{if(P&&typeof LC119!=="undefined")pts=LC119._t.points(P)||[]}catch(e){pts=[]}
    if(!pts.length&&C&&C.length)pts=C.slice(0,2).map(c=>({k:c.k,share:c.share}));
    if(!pts.length&&(list||[]).length){const cnt={};list.forEach(x=>cnt[x.k]=(cnt[x.k]||0)+1);pts=Object.keys(cnt).sort((a,b)=>cnt[b]-cnt[a]).slice(0,2).map(k=>({k:k,share:cnt[k]/list.length}))}
    return pts.slice(0,3).map(p=>{const c=(C||[]).filter(x=>x.k===p.k)[0];return Object.assign({k:p.k,letter:LETTER[p.k],plain:PLAIN[p.k],share:Math.round((+p.share||0)*100),elo:c?c.elo:null},focusFor(p.k))});
  }
  function focusFor(k){try{const F=LC129._t.FOCUS,f=F&&F[k];if(f&&f.alarm&&f.thought)return{wp:f.wp||FOCUS[k].wp,alarm:f.alarm,thought:f.thought}}catch(e){}return FOCUS[k]||FOCUS.S}
  /* the 4 weeks, after the book's first 30 days (LC109), aimed at their leak */
  function weeks(k,ch,seg){
    const L=LETTER[k]||"Move";
    return[{w:1,title:"Think",text:"Say MSPC on every move, "+L+" out loud. 10 positions a day in the MSPC trainer and one slow game against the bot.",href:"#think",link:"MSPC trainer"},
      {w:2,title:"Trim",text:"Two games a session, Review both and interrogate the worst moment. Write down the Alarm Signal you missed.",href:"#trim",link:"Trim"},
      {w:3,title:"Theory",text:ch&&ch.title?"The lesson “"+ch.title+"”: learn it, then train it. Plus the opening line where your games leave the course.":"One lesson for your leak, plus the opening line where your games leave the course.",href:ch&&ch.href||"#middlegame",link:ch&&ch.title?"Open the lesson":"Theory"},
      {w:4,title:"Proof",text:"Play, review and compare: blunders and mistakes per game against week 1. "+(SEGFOCUS[seg]||""),href:"#progress",link:"My progress"}];
  }
  /* the 3 sessions of a week (LC126's planFor when it is there) */
  function sessions(k,ch){
    try{if(typeof LC126!=="undefined"){const p=LC126._t.planFor({k:k,text:""},ch,[1,3,6]);if(p&&p.s)return p.s}}catch(e){}
    return[{id:"A",title:"Think: "+(LETTER[k]||k),min:20,steps:["10 positions in the MSPC trainer","5 of your own mistakes"],href:"#think"},
      {id:"B",title:"Theory: "+(ch&&ch.title||"your opening"),min:25,steps:["One lesson, learn then train"],href:ch&&ch.href||"#openings"},
      {id:"C",title:"Play and review",min:30,steps:["One rapid game (10+ minutes)","Review it and fix its worst moment"],href:"#trim"}];
  }
  /* the offer card's clock: "59:12" while it runs, "" when the hour is over */
  function timerText(ms){if(!(ms>0))return"";const s=Math.ceil(ms/1000),m=Math.floor(s/60),r=s%60;return(m<10?"0":"")+m+":"+(r<10?"0":"")+r}
  /* a small board as SVG, self-contained (for the page and the downloaded file) */
  const GLYPH={K:"♔",Q:"♕",R:"♖",B:"♗",N:"♘",P:"♙",k:"♚",q:"♛",r:"♜",b:"♝",n:"♞",p:"♟"};
  function boardSvg(fen,o){
    o=o||{};
    /* 9.132.0: the real pieces with the two arrows (LC126), as on every other board. The letters below looked different on every phone, and are only the fallback */
    try{if(typeof LC126!=="undefined"){const s=LC126._t.boardSvg({fen:fen,from:o.from,to:o.to,bfrom:o.bfrom,bto:o.bto,flip:o.flip,size:+o.size||240});if(s)return s.replace("<svg ",'<svg role="img" aria-label="Board" ')}}catch(e){}
    const flip=!!o.flip,sz=+o.size||240,sq=sz/8,rows=String(fen||"").split(" ")[0].split("/");if(rows.length!==8)return"";
    const at=(f,r)=>{const x=flip?7-f:f,y=flip?r:7-r;return[x*sq,y*sq]};
    const name=(f,r)=>"abcdefgh"[f]+(r+1);
    let h='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+sz+" "+sz+'" width="'+sz+'" height="'+sz+'" role="img" aria-label="Board">';
    for(let r=0;r<8;r++)for(let f=0;f<8;f++){const p=at(f,r),n=name(f,r),hi=n===o.from||n===o.to?"#f87171":n===o.bfrom||n===o.bto?"#4ade80":"";
      h+='<rect x="'+p[0]+'" y="'+p[1]+'" width="'+sq+'" height="'+sq+'" fill="'+((f+r)%2?"#e2e8f0":"#64748b")+'"/>';
      if(hi)h+='<rect x="'+p[0]+'" y="'+p[1]+'" width="'+sq+'" height="'+sq+'" fill="'+hi+'" fill-opacity=".55"/>'}
    rows.forEach((row,ri)=>{let f=0;const r=7-ri;for(const ch of row){if(/\d/.test(ch)){f+=+ch;continue}const p=at(f,r);
      h+='<text x="'+(p[0]+sq/2)+'" y="'+(p[1]+sq*0.8)+'" font-size="'+(sq*0.82)+'" text-anchor="middle" fill="'+(ch===ch.toUpperCase()?"#fff":"#0f172a")+'" stroke="'+(ch===ch.toUpperCase()?"#0f172a":"none")+'" stroke-width="'+(sq*0.02)+'" font-family="DejaVu Sans,Segoe UI Symbol,Noto Sans Symbols2,sans-serif">'+GLYPH[ch]+"</text>";f++}});
    return h+"</svg>";
  }
  function moveLabel(x){return x.no?x.no+(x.side==="b"?"...":".")+x.san:x.san}

  /* ================= the model ================= */
  function review(){let s=null;try{s=Store.get("lc42-onb",null)}catch(e){s=ls.get("lc42-onb",null)}return s&&s.m&&Array.isArray(s.m.list)?s.m.list.filter(x=>x&&x.fen&&x.played):[]}
  function reviewGame(){let s=null;try{s=Store.get("lc42-onb",null)}catch(e){s=ls.get("lc42-onb",null)}return s||{}}
  function known(){
    try{const e=+(App.profile&&App.profile.elo);if(e>0)return e}catch(e){}
    try{const r=+V34.myRating();if(r>0)return r}catch(e){}
    try{const v=inv();for(const site of[(v&&v.site)||"chesscom","chesscom","lichess"]){const a=Elo.acct(site);if(a&&+a.rating>0)return+a.rating}}catch(e){}
    return 0;
  }
  async function allGames(){try{return typeof LC119!=="undefined"?(await LC119._t.all())||[]:[]}catch(e){return[]}}
  async function build(){
    const games=await allGames(),done=games.filter(g=>g&&g.ana&&g.ana.v).sort((a,b)=>(+b.t||0)-(+a.t||0)).slice(0,100),rv=review(),og=reviewGame();   /* 9.111.0: the 100 most recent games */
    let P=null;try{if(done.length&&typeof LC119!=="undefined")P=LC119._t.profile(done)}catch(e){P=null}
    const extra=[];if(og.g1&&og.g1.pgn)extra.push({pgn:og.g1.pgn,color:og.g1.color});
    try{(ls.get("lc42-games",[])||[]).forEach(g=>extra.push(g))}catch(e){}
    const kn=known(),est=estimate(kn,ratingsFrom(games.concat(extra)));
    const C=costsOf(P),list=mistakesFrom(rv,done);
    const reach=P&&P.games>=3||!og.g1?null:reachOf(og.g1.pgn,og.g1.color);
    const ph=phases(P&&P.games>=3?P:null,list,reach),sw=strengths(P&&P.games>=3?P:null,ph,C,list,reach);
    const wps=workingPoints(P&&P.games>=3?P:null,C,list);
    let ch=null;try{if(typeof LC126!=="undefined"){const R=await Promise.race([LC126.recommendation(),new Promise(r=>setTimeout(()=>r(null),2500))]);ch=R&&R.ch||null}}catch(e){ch=null}
    const leak=(wps[0]&&wps[0].k)||(C[0]&&C[0].k)||(list[0]&&list[0].k)||"",lead=leak||"M",seg=segOf(est&&est.est||kn);
    const v=inv()||{},target=Math.min(100,Math.max(10,games.length));
    const M0={at:Date.now(),name:v.n||v.name||og.user||"",user:v.u||og.user||"",site:v.site||og.site||"",known:kn,est:est,P:P&&P.games>=3?P:null,games:games.length,analysed:done.length,target:target,
      phases:ph,sw:sw,costs:C,mistakes:list,wps:wps,lead:lead,leak:leak,ch:ch,seg:seg,weeks:weeks(lead,ch,seg),sessions:sessions(lead,ch),weak:weakLine(C,list.length?list:rv.map(x=>({k:x.k}))),
      lost:lostBy(done),letters:lettersOf(P&&P.games>=3?P:null)};
    try{W.dispatchEvent(new CustomEvent("lc138-built",{detail:M0}))}catch(e){}   /* 9.112.0: LC147 keeps a small snapshot for Kyenzo's framework video */
    return M0;
  }

  /* 9.111.0 (LC145): where each leak is fixed: one short tag per mistake, Working Point and leaking phase */
  const L145=()=>typeof LC145!=="undefined"?LC145:null;
  function tag(o,forDoc){try{const L=L145();if(!L)return"";if(forDoc){const t=L.solFor(o);return' <small class="lc145-doctag">('+E(t.tag)+")</small>"}return" "+L.tagHTML(o)}catch(e){return""}}
  function leak(o){try{const L=L145();return L&&L.leakHTML?L.leakHTML(o):tag(o)}catch(e){return""}}
  function recOf(list,x){return(x.k==="M"||x.k==="P")&&(list||[]).filter(y=>y.k===x.k).length>=2}
  function proHTML(M,from){try{const L=L145();if(!L||!M||M.example)return"";const w=(M.wps||[])[0];
    let cat="";try{cat=w?L.solFor({k:w.k,ph:w.ph||""}).cat:""}catch(e){}
    return L.proCardHTML({from:from||"plan",cat:cat})}catch(e){return""}}
  function mspcStrip(M){try{const L=L145();return L&&M?L.mspcHTML({lead:M.leak!=null?M.leak:M.lead,games:M.analysed,at:M.at}):""}catch(e){return""}}
  const hasData=M=>!!(M&&(M.analysed>0||(M.mistakes&&M.mistakes.length)));

  /* ================= the page: #my-plan ================= */
  let MODEL=null,TAB="asis",TICK=0;
  const TABS=[["asis","As-Is situation"],["mist","Mistakes & Working Points"],["next","What to do next"]];
  function progressHTML(M){
    if(M.analysed>=M.target&&M.analysed>0)return'<p class="small muted" data-lc138-prog>Built from '+M.analysed+" analysed games"+(M.mistakes.some(x=>x.src==="review")?" and your reviewed game":"")+".</p>";
    try{const w=L145().waitHTML(M);if(w)return'<div data-lc138-prog>'+w+"</div>"}catch(e){}   /* 9.133.0 */
    return'<p class="lc138-prog" data-lc138-prog>'+ic("spinner")+" "+M.analysed+" of "+M.target+" games analysed on this device. The plan gets sharper as they come in: keep the app open."+(M.analysed?' <button type="button" class="btn btn-quiet btn-sm" data-lc138-refresh>Refresh</button>':"")+"</p>";
  }
  function asisHTML(M,forDoc){
    const e=M.est;let h='<section class="lc138-sec"><h3>Your rating</h3>';
    if(e){h+='<p class="lc138-big">≈ '+e.est+' <small>('+e.low+" – "+e.high+")</small></p>"
      +"<p>"+(e.from==="known"?"Your rating now: "+e.base+". ":"From your latest games: "+e.base+". ")+(e.perf!=null?"Your last "+e.n+" rated games played like about "+e.perf+". ":"")
      +"The estimate stays close to your real rating: it only moves when your results say so.</p>"}
    else h+='<p class="muted">No rating yet: link your Chess.com or Lichess account, or play a rated game first.</p>';
    h+='</section><section class="lc138-sec"><h3>Opening, middlegame, endgame</h3>';
    if(M.phases.length)h+='<div class="lc138-ph">'+M.phases.map(r=>'<div class="lc138-phc'+(r.worst||r.verdict==="Leak"?" is-leak":r.verdict==="Strong"||/No mistake/.test(r.verdict)?" is-ok":"")+'"><b>'+E(r.label)+"</b><span>"+E(r.verdict)+"</span><small>"+(r.verdict==="Too few games"?(r.n?"only "+r.n+" of your games got this far":"none of your games got this far yet"):/^Not reached/.test(r.verdict)?"the game ended before it":r.src==="games"?r.perGame+" errors per game"+(r.k==="endgame"&&M.P&&r.n<M.P.games?" that got there":""):r.count+" mistake"+(r.count===1?"":"s")+" in your game")+"</small>"+(r.worst||r.verdict==="Leak"?'<span class="lc138-phtag">'+tag({ph:r.k,phase:true},forDoc)+"</span>":"")+"</div>").join("")+"</div>"
      +(M.phases[0]&&M.phases[0].src==="game"?'<p class="small muted">From your reviewed game only, until your other games are analysed.</p>':!forDoc&&typeof LC193!=="undefined"?'<p class="small"><a href="#my-openings">Your openings in numbers</a></p>':"");
    else h+='<p class="muted">Not enough data yet: your games are being analysed.</p>';
    h+='</section><section class="lc138-sec lc138-sw"><div><h3>'+ic("thumbs-up")+" Strengths</h3>"+(M.sw.s.length?"<ul>"+M.sw.s.map(x=>"<li>"+E(x)+"</li>").join("")+"</ul>":'<p class="muted small">They show up once a few more games are analysed.</p>')
      +"</div><div><h3>"+ic("triangle-exclamation")+" Weaknesses</h3>"+(M.sw.w.length?"<ul>"+M.sw.w.map(x=>"<li>"+E(x)+"</li>").join("")+"</ul>":'<p class="muted small">No clear weakness in the data yet.</p>')+"</div></section>";
    if(!forDoc&&typeof LC192!=="undefined")h+=LC192.slot;   /* 9.138.0: how long they thought, painted from their own games */
    return h;
  }
  function wpHTML(w){return'<div class="lc138-wp"><p><b>Working Point</b> <span>(the habit to fix)</span> '+E(w.wp)+'</p><p><b>Alarm Signal</b> <span>(when to switch it on)</span> '+E(w.alarm)+'</p><p><b>Active Thought</b> <span>(what you ask yourself)</span> '+E(w.thought)+"</p></div>"}
  /* 9.125.0: play the mistake out (LC158), when its two lines are known */
  function playBar(x){try{return x.l&&typeof LC158!=="undefined"?LC158.bar({id:"",better:x.b,line:{refU:x.l.u,refN:(x.l.u||[]).length,bestU:x.l.v,bestN:(x.l.v||[]).length}},{fen:x.fen,flip:x.side==="b",played:x.from+x.to}):""}catch(e){return""}}
  function mistHTML(M,forDoc){
    let h='<section class="lc138-sec"><h3>Your mistakes</h3>';
    if(!M.mistakes.length)h+='<p class="muted">No mistakes to show yet: they appear as soon as a game is reviewed or analysed. Nothing here is made up: every move comes from your own games.</p>';
    else h+='<p class="small muted">Only real positions from your games. Red = your move, green = the better move.</p><div class="lc138-ml">'+M.mistakes.map(x=>{const f=focusFor(x.k);
      return'<article class="lc138-m"><div class="lc138-mb">'+boardSvg(x.fen,{flip:x.side==="b",from:x.from,to:x.to,bfrom:x.bfrom,bto:x.bto,size:forDoc?200:180})+"</div><div><p><b>"+E(moveLabel(x))+"</b>"+(x.loss?' <small class="lc138-loss">−'+(x.loss>=20?(x.loss/100).toFixed(1):x.loss)+"</small>":"")+' <small class="muted">'+E(x.ph)+(x.src==="review"?" · your reviewed game":x.op?" · "+E(x.op):"")+"</small>"+tag({k:x.k,ph:x.ph,rec:recOf(M.mistakes,x)},forDoc)+"</p>"
        +(x.t?"<p>"+E(x.t)+"</p>":"")+(x.best?"<p>Better: <b>"+E(x.best)+"</b>."+(x.b?" "+E(x.b):"")+"</p>":"")+(forDoc?"":playBar(x))+(x.t?"":"<p>"+E(LETTER[x.k])+": "+E(PLAIN[x.k])+".</p>")+wpHTML(f)+"</div></article>"}).join("")+"</div>";
    h+='</section><section class="lc138-sec"><h3>Your Working Points</h3>';
    h+=M.wps.length?M.wps.map((w,i)=>'<div class="lc138-wpc"><p><b>'+(i+1)+". "+E(w.letter)+"</b> · "+E(w.plain)+(w.elo?' <span class="lc138-elo">≈ '+w.elo+" Elo</span>":"")+(forDoc?tag({k:w.k,rec:w.k==="M"},forDoc):"")+"</p>"+(forDoc?"":leak({k:w.k,rec:w.k==="M",elo:w.elo}))+wpHTML(w)+"</div>").join(""):'<p class="muted">Your Working Points appear after the first analysed games.</p>';
    return h+"</section>";
  }
  function nextHTML(M,forDoc){
    let h='<section class="lc138-sec"><h3>Your road: '+E(segLabel(M.seg)||"the 2000 Elo Roadmap")+"</h3><p>"+E(SEGFOCUS[M.seg]||"Pick your rating to see your part of the roadmap.")+"</p>"
      +(forDoc?"":'<div class="btn-row"><button type="button" class="btn btn-ghost btn-sm" data-lc138-roadmap>'+ic("route")+" Watch my roadmap video</button></div>")+"</section>";
    h+='<section class="lc138-sec"><h3>Your first lesson</h3>'+(M.ch?"<p><b>"+E(M.ch.title)+"</b>"+(M.ch.why?": "+E(M.ch.why):"")+"</p>"+(forDoc?"":'<div class="btn-row"><button type="button" class="btn btn-primary btn-sm" data-lc138-lesson>'+ic("graduation-cap")+" Open the lesson</button></div>"):"<p>"+E("Your lesson follows from your biggest leak: "+LETTER[M.lead]+".")+"</p>")+"</section>";
    h+='<section class="lc138-sec"><h3>The next 4 weeks</h3><ol class="lc138-wk">'+M.weeks.map(w=>"<li><b>Week "+w.w+" · "+E(w.title)+"</b> "+E(w.text)+(forDoc?"":' <a href="'+E(w.href)+'">'+E(w.link)+"</a>")+"</li>").join("")+"</ol></section>";
    h+='<section class="lc138-sec"><h3>Every week: 3 sessions</h3><div class="lc138-ses">'+M.sessions.map(s=>'<div class="lc138-sc"><b>'+E(s.id)+" · "+E(s.title)+"</b> <small>"+(+s.min||0)+" min</small><ul>"+(s.steps||[]).map(x=>"<li>"+E(x)+"</li>").join("")+"</ul></div>").join("")+"</div>"
      +(forDoc?"":'<div class="btn-row"><a class="btn btn-ghost btn-sm" href="#schedule">'+ic("calendar-check")+" Pick my 3 days</a></div>")+"</section>";
    const f=focusFor(M.lead);
    h+='<section class="lc138-sec"><h3>Before every game</h3><p>'+E("Your Working Point: "+f.wp+". Alarm Signal: "+f.alarm+" Active Thought: "+f.thought)+"</p></section>";
    return h;
  }
  function pageHTML(M){
    if(!M)return'<section class="lc138-page"><p class="muted">Building your plan…</p></section>';
    if(!hasData(M)&&!M.example){try{const L=L145();if(L)return'<section class="lc138-page" data-lc138-page data-lc138-empty>'+L.emptyHTML({})+"</section>"}catch(e){}}
    const panel=TAB==="mist"?mistHTML(M):TAB==="next"?nextHTML(M):asisHTML(M);
    return'<section class="lc138-page" data-lc138-page><header class="lc138-hd"><div><p class="lc138-k">Your personal training schedule</p><h1>'+(M.name?E(M.name)+"’s plan":"My training plan")+"</h1></div>"
      +'<div class="btn-row"><button type="button" class="btn btn-primary btn-sm" data-lc138-dl>'+ic("download")+' Download my plan</button><button type="button" class="btn btn-ghost btn-sm" data-lc138-print>'+ic("print")+" Print</button></div></header>"
      +progressHTML(M)+mspcStrip(M)
      +'<p class="lc138-live small" data-lc138-live>'+ic("rotate")+' Always the newest version: your <a href="#system">MSPC System page</a> follows every game you play and keeps this schedule up to date.</p>'
      +'<div class="lc138-tabs" role="tablist">'+TABS.map(t=>'<button type="button" role="tab" id="lc138-tab-'+t[0]+'" aria-selected="'+(t[0]===TAB)+'" aria-controls="lc138-panel" class="lc138-tab'+(t[0]===TAB?" is-on":"")+'" data-lc138-tab="'+t[0]+'">'+E(t[1])+"</button>").join("")+"</div>"
      +'<div class="lc138-panel" id="lc138-panel" role="tabpanel" aria-labelledby="lc138-tab-'+TAB+'" data-lc138-panel="'+TAB+'">'+panel+"</div>"+proHTML(M,"plan")+"</section>";
  }
  /* the downloadable file: one self-contained HTML page with all three parts */
  function docHTML(M){
    const css="body{font:15px/1.5 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;background:#fff;color:#0f172a;max-width:820px;margin:24px auto;padding:0 16px}h1{margin:0 0 4px}h2{border-bottom:2px solid #38bdf8;padding-bottom:4px;margin-top:28px}h3{margin:18px 0 6px}"
      +".lc138-big{font-size:28px;font-weight:800;margin:0}.lc138-ph{display:flex;gap:8px;flex-wrap:wrap}.lc138-phc{border:1px solid #cbd5e1;border-radius:8px;padding:8px 10px;display:grid;min-width:140px}.lc138-phc.is-leak{border-color:#f87171}.lc138-phc.is-ok{border-color:#4ade80}"
      +".lc138-m{display:grid;grid-template-columns:200px 1fr;gap:12px;border:1px solid #e2e8f0;border-radius:10px;padding:10px;margin:8px 0;break-inside:avoid}.lc138-wp{border-left:3px solid #fbbf24;padding-left:8px}.lc138-wp span,.muted{color:#64748b}.lc138-loss{color:#dc2626}.lc138-sc{border:1px solid #e2e8f0;border-radius:8px;padding:8px;margin:6px 0}svg{max-width:100%;height:auto}";
    const e=E;
    return"<!DOCTYPE html><html lang=\"en\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>"+e((M.name?M.name+"'s ":"My ")+"training plan · Lanckriet Chess")+"</title><style>"+css+"</style></head><body>"
      +"<h1>"+e((M.name?M.name+"’s":"My")+" training plan")+"</h1><p class=\"muted\">Lanckriet Chess · made "+e(new Date(M.at||Date.now()).toLocaleDateString("en-GB",{day:"numeric",month:"long",year:"numeric"}))+" · "+M.analysed+" analysed games</p>"
      +"<h2>1. As-Is situation</h2>"+asisHTML(M,true)+"<h2>2. Mistakes & Working Points</h2>"+mistHTML(M,true)+"<h2>3. What to do next</h2>"+nextHTML(M,true)
      +"<p class=\"muted\">Open the app for the live version: "+(typeof window!=="undefined"&&window.__lcSite||"https://lanckrietchess.com")+"/app.html#my-plan</p></body></html>";
  }
  function fileName(M){return"lanckriet-training-plan"+(M&&M.user?"-"+String(M.user).toLowerCase().replace(/[^a-z0-9_-]/g,"").slice(0,30):"")+".html"}
  function download(){
    if(!MODEL)return false;
    try{const b=new Blob([docHTML(MODEL)],{type:"text/html"}),a=D.createElement("a");a.href=URL.createObjectURL(b);a.download=fileName(MODEL);a.setAttribute("data-lc138-file","1");D.body.appendChild(a);a.click();
      setTimeout(()=>{try{URL.revokeObjectURL(a.href)}catch(e){}a.remove()},4000);W.__lc138Last={name:a.download,size:b.size};say("Your plan is downloaded.","good");return true}
    catch(e){say("The download did not work on this device. Use Print instead.","bad");return false}
  }
  function printPlan(){
    if(!MODEL)return;const w=W.open("","_blank");
    if(!w){say("Your browser blocked the print window. Use Download instead.","bad");return}
    w.document.open();w.document.write(docHTML(MODEL));w.document.close();setTimeout(()=>{try{w.focus();w.print()}catch(e){}},400);
  }
  async function mount(view){
    view.innerHTML=pageHTML(null);
    let M=null;try{M=await build()}catch(e){M=null}
    if(route()!==ROUTE)return null;
    if(!M){let h="";try{if(L145())h=L145().emptyHTML({})}catch(e){h=""}
      view.innerHTML='<section class="lc138-page" data-lc138-page data-lc138-empty>'+(h||'<p>Your plan could not be built on this device. <a href="#trim">Review a game first</a>.</p>')+"</section>";return null}
    MODEL=M;view.innerHTML=pageHTML(M);
    analyseMore(M);
    /* opening the plan is what brings the offer: once per link, a moment after it is on screen */
    if(inv()&&!st()["open:"+inv().t])setTimeout(()=>{if(route()===ROUTE&&once("open"))step("plan_open",{weak:M.weak}).catch(()=>{})},2500);
    clearInterval(TICK);TICK=setInterval(watchProgress,15000);
    return null;
  }
  async function watchProgress(){
    if(route()!==ROUTE){clearInterval(TICK);return}
    if(!MODEL||MODEL.analysed>=MODEL.target)return;
    const g=await allGames(),n=g.filter(x=>x&&x.ana&&x.ana.v).length;
    if(n>MODEL.analysed)refresh();
  }
  /* 9.111.0: the schedule follows the newest games by itself: a new analysed game (LC119's lc119-game) rebuilds it in place,
     on the same tab and at the same scroll position, at most once every 4 seconds; never while a sheet or the tour is open */
  let RF=0,RF_BUSY=false;
  function refresh(){
    clearTimeout(RF);RF=setTimeout(async()=>{
      if(route()!==ROUTE||RF_BUSY)return;
      if(Q(".sheet-wrap")||(typeof LC132!=="undefined"&&LC132.running&&LC132.running())){refresh();return}
      RF_BUSY=true;try{const M=await build();if(route()!==ROUTE||!M)return;const v=Q("#view");if(!v)return;
        const y=W.scrollY||0;MODEL=M;v.innerHTML=pageHTML(M);try{W.scrollTo(0,y)}catch(e){}W.__lc138Refreshed=(W.__lc138Refreshed||0)+1}catch(e){}finally{RF_BUSY=false}
    },+W.__lc138RefreshMs||4000);
  }
  /* the 10 to 100 games: analysed in the background (LC119, one by one), started once per 6 hours */
  function analyseMore(M){
    const v=inv()||{},og=reviewGame(),user=(M&&M.user)||v.u||og.user,site=(M&&M.site)||v.site||og.site;
    if(!user||!/^(chesscom|lichess)$/.test(site||"")||typeof LC126==="undefined"||!LC126.makeFramework)return false;
    const s=st();if((+s.mf||0)>Date.now()-6*36e5)return false;put({mf:Date.now()});
    try{if(typeof LC140!=="undefined"&&LC140.framework){LC140.framework(user,site);return true}}catch(e){}
    try{LC126.makeFramework(user,site,10).then(()=>LC126.makeFramework(user,site,100)).catch(()=>{})}catch(e){}return true;
  }

  /* ================= the messages: server steps and the chat cards ================= */
  let STATE=null,STATE_AT=0,SKEW=0;
  async function step(e,data){
    const v=inv();if(!v)return null;
    const r=await anon("lc138_step",{p_token:v.t,p_event:e,p_data:data||{}});
    if(r&&r.ok){if(r.state)setState(r.state);
      if(Array.isArray(r.messages)&&r.messages.length&&typeof LC129!=="undefined"){try{const th=LC129._t.th()||{};LC129._t.setTH(Object.assign({},th,{messages:r.messages}))}catch(x){}}
      else if(r.posted&&route()==="coach-chat"){try{LC72.paintChat&&LC72.paintChat(true)}catch(x){}}}
    return r;
  }
  function setState(s){STATE=s;STATE_AT=Date.now();const n=Date.parse(s&&s.now);if(n)SKEW=n-Date.now()}
  async function loadState(force){
    const v=inv();if(!v)return null;if(!force&&STATE&&Date.now()-STATE_AT<30000)return STATE;
    const r=await anon("lc138_state",{p_token:v.t});if(r&&r.ok&&r.state)setState(r.state);return STATE;
  }
  const bonusLeft=()=>{const u=Date.parse(STATE&&STATE.bonus_until);return u?u-(Date.now()+SKEW):-1};
  /* 9.129.0: always the first month (LC173 reads the server's own price); the year comes after it */
  function priceLine(){try{return LC173.line()}catch(e){return""}}
  const short=()=>{try{return LC173.short()}catch(e){return false}};
  const proCta=()=>{try{return LC173.cta()}catch(e){return"Start Pro"}};
  function ctaHTML(m){
    const c=m&&m.cta||{},k=c.lc138;
    if(k==="tour"){
      let done=false;try{done=!!(STATE&&STATE.tour_done)||(typeof LC135!=="undefined"&&LC135.unlocked())}catch(e){}
      /* 9.129.0, the short road: the schedule opens at once, the tour is a choice (of 12 people who saw their review, 2 took the tour that came first) */
      if(short())return'<div class="lc138-cta" data-lc138-cta="tour"><a class="lc138-card" href="#my-plan" data-lc138-open><span class="lc138-ci">'+ic("calendar-check")+'</span><span><b>Open my training schedule</b><small>Made from your own games. It gets sharper while I read the other ones.</small></span><span class="lc138-go">Open</span></a>'
        +(done?"":'<button type="button" class="btn btn-quiet btn-sm" data-lc135-tour="auto">'+ic("play")+" Or first a 2-minute tour of the app</button>")+"</div>";
      return'<div class="lc138-cta" data-lc138-cta="tour">'+(done?'<p class="small">'+ic("check")+" Tour done.</p>":'<div class="btn-row"><button type="button" class="btn btn-primary btn-sm" data-lc135-tour="auto">'+ic("play")+' Automatic · with my voice</button><button type="button" class="btn btn-ghost btn-sm" data-lc135-tour="manual">'+ic("hand-pointer")+" Manual · I tap Next</button></div>")+"</div>";
    }
    if(k==="plan")return'<a class="lc138-card" href="#my-plan" data-lc138-open><span class="lc138-ci">'+ic("calendar-check")+'</span><span><b>Continue to my training schedule</b><small>Where you stand · your mistakes and Working Points · what to do next</small></span><span class="lc138-go">Continue</span></a>';
    if(k==="offer"){
      const paying=STATE&&STATE.paying,other=STATE&&STATE.other,tok=STATE&&+STATE.bonus_tokens||10;
      if(paying)return'<div class="lc138-offer" data-lc138-offer><p class="small">'+ic("check")+" You are Pro. Thank you.</p></div>";
      /* 9.105.0 (LC140): Kyenzo's three buttons: Upgrade right now, Go on to the Pro Tour, Maybe I'm interested in another offer */
      return'<div class="lc138-offer" data-lc138-offer><button type="button" class="lc138-pro" data-lc138-pro>'+ic("bolt")+" <span data-lc173-cta>"+E(proCta())+"</span></button>"
        +'<p class="lc138-price" data-lc138-price data-lc173-line>'+E(priceLine())+"</p>"
        +(typeof LC145!=="undefined"&&LC145.gainLine&&LC145.gainLine()?'<p class="small lc138-gain">'+E(LC145.gainLine())+" <small>An estimate from your own games, not a promise.</small></p>":"")
        +'<p class="lc138-timer" data-lc138-timer data-tok="'+tok+'" aria-live="polite"></p>'
        +'<button type="button" class="btn btn-ghost btn-sm lc138-ptour" data-lc138-protour>'+ic("route")+" Go on to the Pro Tour</button>"
        +'<button type="button" class="btn btn-quiet btn-sm lc138-other" data-lc138-other'+(other?" disabled":"")+">"+(other?"Other options: see the message below":"Maybe I'm interested in another offer")+"</button></div>";
    }
    if(k==="choice"){
      const href=/^(\/|https:\/\/|#)/.test(c.book_href||"")?c.book_href:"/buy/ebook?src=dm_offer",ch=STATE&&STATE.choice;
      return'<div class="lc138-choice" data-lc138-choicebox><a class="btn btn-gold btn-sm" href="'+E(href)+'" data-lc138-choice="book">'+ic("book")+" "+E(c.book_label||"Get the book · EUR 9.99")+"</a>"
        +'<button type="button" class="btn btn-ghost btn-sm" data-lc138-choice="trial">'+ic("check")+" Keep the free version</button>"+(ch?'<p class="small muted">You picked: '+(ch==="book"?"the book":"the free road")+".</p>":"")+(typeof LC148!=="undefined"?LC148.whyHTML():"")+"</div>";
    }
    return"";
  }
  /* every second: the offer clock; the first time an offer card is on screen = offer_seen (the server starts the hour) */
  function visible(el){try{const r=el.getBoundingClientRect();return r.width>0&&r.height>0&&r.bottom>0&&r.top<(W.innerHeight||D.documentElement.clientHeight)}catch(e){return false}}
  let SEEN_REQ=false;
  async function tick(){
    const offers=QA("[data-lc138-offer]");if(!offers.length)return;
    if(!SEEN_REQ&&inv()&&offers.some(visible)&&!(STATE&&STATE.offer_seen_at)){
      SEEN_REQ=true;await step("offer_seen");if(!(STATE&&STATE.offer_seen_at))await loadState(true);
      if(!(STATE&&STATE.offer_seen_at))SEEN_REQ=false;
    }else if(!STATE)await loadState();
    const left=bonusLeft(),t=timerText(left);
    QA("[data-lc138-timer]").forEach(p=>{const tok=+p.getAttribute("data-tok")||(STATE&&STATE.bonus_tokens)||10;
      if(STATE&&STATE.bonus)p.textContent="Your "+tok+" bonus tokens are on your account.";
      else if(t){p.innerHTML="Join within <b>"+t+"</b> and get <b>"+tok+" free tokens</b> on top.";p.classList.remove("is-over")}
      else if(STATE&&STATE.offer_seen_at){p.textContent="The bonus hour is over. The price above stays.";p.classList.add("is-over")}
      else p.textContent=""});
  }
  const closeSheet=()=>{const s=Q(".lc129-sheet");if(s&&!s.classList.contains("lc129-page"))s.remove()};   /* 9.110.0: the #dm page stays */
  async function onClick(e){
    const t=e.target;if(!t||!t.closest)return;
    const tb=t.closest("[data-lc138-tab]");if(tb){e.preventDefault();TAB=tb.getAttribute("data-lc138-tab");const v=Q("#view");if(v&&MODEL&&route()===ROUTE)v.innerHTML=pageHTML(MODEL);const n=Q('[data-lc138-tab="'+TAB+'"]');if(n)n.focus();return}
    if(t.closest("[data-lc138-dl]")){e.preventDefault();download();return}
    if(t.closest("[data-lc138-print]")){e.preventDefault();printPlan();return}
    if(t.closest("[data-lc138-refresh]")){e.preventDefault();const v=Q("#view");if(v)mount(v);return}
    if(t.closest("[data-lc138-roadmap]")){e.preventDefault();try{LC107.watch(MODEL&&MODEL.seg)}catch(x){location.hash="#roadmap"}return}
    if(t.closest("[data-lc138-lesson]")){e.preventDefault();const ch=MODEL&&MODEL.ch;if(!ch){location.hash="#middlegame";return}
      if(ch.kind==="route"){location.hash=ch.href;return}try{sessionStorage.setItem("lc105-focus",JSON.stringify({id:ch.id,title:ch.title,lvl:ch.lvl||1}))}catch(x){}location.hash=ch.kind==="eg"?"#endgame":"#middlegame";return}
    if(t.closest("[data-lc138-open]")){e.preventDefault();e.stopPropagation();closeSheet();if(route()===ROUTE){const v=Q("#view");if(v)mount(v)}else location.hash="#"+ROUTE;return}
    if(t.closest("[data-lc138-pro]")){e.preventDefault();e.stopPropagation();step("pro_click").catch(()=>{});closeSheet();
      let cat="";try{const w=MODEL&&!MODEL.example&&(MODEL.wps||[])[0];cat=w?LC145.solFor({k:w.k,ph:w.ph||""}).cat:""}catch(x){}
      try{LC173.open({from:"dm_offer",cat:cat})}catch(x){location.hash="#new-year"}return}
    if(t.closest("[data-lc138-protour]")){e.preventDefault();e.stopPropagation();closeSheet();
      try{if(typeof LC140!=="undefined")LC140.funnel("pro_tour_start")}catch(x){}
      try{if(typeof LC132!=="undefined"){LC132.start("dm","","pro");return}}catch(x){}location.hash="#pro-tour";return}
    const ot=t.closest("[data-lc138-other]");if(ot){e.preventDefault();e.stopPropagation();if(ot.disabled)return;ot.disabled=true;
      const r=await step("other_offer");if(r&&r.ok){ot.textContent="Other options: see the message below";if(r.posted!=="choice"&&!(r.messages||[]).length)say("Your options are in the messages.","")}else{ot.disabled=false;say("Could not send. Try again.","bad")}return}
    const chs=t.closest("[data-lc138-choice]");if(chs){const k=chs.getAttribute("data-lc138-choice");
      if(k==="book"){e.preventDefault();const href=chs.getAttribute("href");await Promise.race([step("choice_book"),new Promise(r=>setTimeout(r,1500))]);location.href=href;return}
      /* 9.130.0: no is no. The message says "keep the free version", so no offer opens again (the free days are in the first offer already) */
      e.preventDefault();e.stopPropagation();step("choice_trial").catch(()=>{});closeSheet();
      say("You keep the free version. Everything free stays open, and Kyenzo is one message away.","good");location.hash="#home";return}
  }
  /* ================= owner: the texts in #dm-funnel ================= */
  let OC=null;
  function ownerHTML(){
    if(!owner()||!OC)return"";const c=OC,ta=(k,l,r)=>'<label>'+E(l)+'<textarea name="'+k+'" rows="'+(r||3)+'" maxlength="1500">'+E(c[k]||"")+"</textarea></label>";
    return'<form class="lc129-card" data-lc138-cfg><h2>'+ic("route")+" Review → tour → schedule → Pro offer</h2>"
      +'<p class="small muted">Each message goes once per person, posted by the server. {name} = first name, {weak} = the weakness the schedule found, {price} = the price line, {tokens} / {minutes} = the bonus.</p>'
      +'<label class="lc129-sw"><input type="checkbox" name="on"'+(c.on!==false?" checked":"")+"> On</label>"
      +ta("wait_body","1. After the review (with the two tour buttons)",4)+ta("plan_body","2. After the tour (with the schedule card)",2)+ta("offer_body","3. After the schedule: the Pro offer",5)
      +'<div class="lc129-wrow"><label>Price line<input name="price_line" maxlength="60" value="'+E(c.price_line||"")+'"></label><label>Bonus tokens<input type="number" name="bonus_tokens" min="0" max="100" value="'+E(c.bonus_tokens)+'"></label><label>Bonus minutes<input type="number" name="bonus_minutes" min="5" max="1440" value="'+E(c.bonus_minutes)+'"></label></div>'
      +ta("choice_body","4. “Maybe another offer”: the book or the free road",4)
      +'<div class="lc129-wrow"><label>Book button<input name="book_label" maxlength="60" value="'+E(c.book_label||"")+'"></label><label>Book link<input name="book_href" maxlength="300" value="'+E(c.book_href||"")+'"></label><label>Pro link (fallback)<input name="pro_href" maxlength="300" value="'+E(c.pro_href||"")+'"></label></div>'
      +ta("bonus_body","5. After a Pro payment inside the bonus time",2)
      +'<div class="btn-row"><button class="btn btn-primary btn-sm" type="submit">Save</button></div></form>';
  }
  async function ownerLoad(){
    let r=null;try{r=await rpc("lc135_admin",{p_days:30})}catch(e){r=null}
    OC=r&&r.data&&r.data.ok&&r.data.cfg138?r.data.cfg138:null;return OC;
  }
  async function saveCfg(f){
    const v=n=>{const x=f.elements[n];return x?(x.type==="checkbox"?x.checked:x.value):undefined};
    const p={on:!!v("on")};["wait_body","plan_body","offer_body","choice_body","bonus_body","price_line","book_label","book_href","pro_href"].forEach(k=>{if(v(k)!=null)p[k]=v(k)});
    ["bonus_tokens","bonus_minutes"].forEach(k=>{if(v(k)!=null&&v(k)!=="")p[k]=+v(k)});
    const r=await rpc("lc138_cfg_save",{p:p});
    if(r.data&&r.data.ok){OC=r.data.cfg;say("Saved.","good")}
    else say({href:"A link must be #page, /path or https://…",empty:"A text cannot be empty.",lifetime:"Never “lifetime”, “for life” or “forever”."}[r.data&&r.data.error]||"Not saved.","bad");
  }
  function onSubmit(e){const f=e.target;if(f&&f.matches&&f.matches("[data-lc138-cfg]")){e.preventDefault();if(owner())saveCfg(f)}}
  function css(){
    if(Q("#lc138-css"))return;const s=D.createElement("style");s.id="lc138-css";
    s.textContent=".lc138-page{max-width:880px;margin:0 auto;padding:4px 0 24px}.lc138-hd{display:flex;flex-wrap:wrap;gap:10px;align-items:flex-end;justify-content:space-between}.lc138-hd h1{margin:0;font-size:22px}.lc138-k{margin:0;color:#38bdf8;font-weight:800;font-size:11px;letter-spacing:.06em;text-transform:uppercase}"
      +".lc138-prog{font-size:13px;color:#fde68a;margin:8px 0}.lc138-tabs{display:flex;gap:6px;overflow-x:auto;margin:10px 0;border-bottom:1px solid #334155}.lc138-tab{flex:0 0 auto;border:0;background:none;color:#94a3b8;font:inherit;font-weight:700;font-size:14px;padding:8px 10px;border-bottom:3px solid transparent;cursor:pointer}.lc138-tab.is-on{color:#e2e8f0;border-bottom-color:#38bdf8}"
      +".lc138-sec{background:#1e293b;border:1px solid #334155;border-radius:12px;padding:12px;margin:0 0 10px}.lc138-sec h3{margin:0 0 6px;font-size:16px}.lc138-sec p{margin:0 0 6px}.lc138-big{font-size:28px;font-weight:800}.lc138-big small{font-size:14px;color:#94a3b8;font-weight:600}"
      +".lc138-ph{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.lc138-phc{display:grid;gap:2px;border:1px solid #334155;border-radius:10px;padding:8px;background:#0f172a}.lc138-phc span{font-weight:700}.lc138-phc small{color:#94a3b8}.lc138-phtag .lc145-tag{margin:4px 0 0}.lc138-phc.is-leak{border-color:#f87171}.lc138-phc.is-leak span{color:#f87171}.lc138-phc.is-ok span{color:#4ade80}"
      +".lc138-sw{display:grid;grid-template-columns:1fr 1fr;gap:12px}.lc138-sw ul{margin:0;padding-left:18px}@media(max-width:560px){.lc138-sw,.lc138-ph{grid-template-columns:1fr}.lc138-m{grid-template-columns:1fr!important}.lc138-mb{max-width:240px}}"
      +".lc138-m{display:grid;grid-template-columns:180px minmax(0,1fr);gap:10px;border-top:1px solid #334155;padding:10px 0}.lc138-mb svg{display:block;width:100%;height:auto;border-radius:6px}.lc138-loss{color:#f87171}.lc138-wp{border-left:3px solid #fbbf24;padding-left:9px;margin-top:4px}.lc138-wp p{margin:0 0 3px;font-size:14px}.lc138-wp span{color:#94a3b8;font-size:12px}"
      +".lc138-wpc{border-top:1px solid #334155;padding:8px 0}.lc138-elo{color:#fbbf24;font-weight:700;font-size:13px}.lc138-wk{margin:0;padding-left:20px;display:grid;gap:6px}.lc138-ses{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:8px}.lc138-sc{background:#0f172a;border:1px solid #334155;border-radius:10px;padding:8px}.lc138-sc ul{margin:4px 0 0;padding-left:18px;font-size:13px}"
      +".lc138-card{display:flex;align-items:center;gap:10px;margin-top:8px;padding:10px 12px;border-radius:12px;border:1px solid #38bdf8;background:rgba(56,189,248,.12);color:#e2e8f0;text-decoration:none}.lc138-card b{display:block}.lc138-card small{display:block;color:#94a3b8;font-size:12px}.lc138-ci{font-size:22px;color:#38bdf8}.lc138-go{margin-left:auto;font-weight:800;color:#38bdf8}"
      +".lc138-offer{display:grid;gap:6px;margin-top:8px}.lc138-pro{width:100%;border:0;border-radius:12px;background:#0ea5e9;background:linear-gradient(180deg,#38bdf8,#0284c7);color:#fff;font:inherit;font-size:18px;font-weight:800;padding:14px 16px;cursor:pointer;box-shadow:0 6px 20px rgba(56,189,248,.35)}.lc138-pro:focus-visible{outline:3px solid #fde68a;outline-offset:2px}"
      +".lc138-timer{margin:0;font-size:13px;color:#fde68a;text-align:center;min-height:1em}.lc138-timer.is-over{color:#94a3b8}.lc138-other{justify-self:center}.lc138-ptour{justify-self:stretch}.lc138-price{margin:0;text-align:center;font-size:13px;color:#cbd5e1}.lc138-live{margin:6px 0 10px;color:#94a3b8}.lc138-choice{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.lc138-cta{margin-top:8px}"
      +"@media print{#topbar,.lc49-float,#lc129-chip{display:none!important}}";
    D.head.appendChild(s);
  }
  function afterRender(){
    if(route()!==ROUTE)clearInterval(TICK);
  }
  let IV=0;
  function init(){
    css();
    try{if(typeof MOUNT!=="undefined")MOUNT[ROUTE]=mount}catch(e){}
    D.addEventListener("click",onClick,true);D.addEventListener("submit",onSubmit);
    IV=setInterval(()=>{tick().catch(()=>{})},1000);
    W.addEventListener("lc119-game",()=>{if(route()===ROUTE)refresh()});
  }
  return{init:init,afterRender:afterRender,mount:mount,version:VERSION,step:step,state:loadState,ctaHTML:ctaHTML,download:download,analyseMore:analyseMore,ownerHTML:ownerHTML,ownerLoad:ownerLoad,
    _t:{reachOf:reachOf,lostBy:lostBy,lettersOf:lettersOf,estimate:estimate,ratingsFrom:ratingsFrom,phaseOfFen:phaseOfFen,phases:phases,strengths:strengths,mistakesFrom:mistakesFrom,workingPoints:workingPoints,weeks:weeks,sessions:sessions,
      timerText:timerText,boardSvg:boardSvg,docHTML:docHTML,pageHTML:pageHTML,asisHTML:asisHTML,mistHTML:mistHTML,nextHTML:nextHTML,weakLine:weakLine,costsOf:costsOf,build:build,segOf:segOf,fileName:fileName,
      setState:setState,st:()=>STATE,tab:v=>{if(v)TAB=v;return TAB},model:()=>MODEL,SEGS:SEGS,FOCUS:FOCUS,LETTER:LETTER,refresh:refresh,proHTML:proHTML,mspcStrip:mspcStrip,hasData:hasData,tag:tag}};
})();
/*@@end lc138*/
