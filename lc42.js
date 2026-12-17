/*@@module lc42*/
const LC42=(()=>{
  "use strict";
  /* LC42: the first-time path, one road, no choices.
     Level 1: ONE mistake of the latest game, shown the moment it is found, on the app's own board: the person tries to find the better move. While they
              try, the Trim review of that game already runs by itself behind the card. When they are done they walk on to the full Trim (no waiting);
              only now the 9 other recent games are fetched and scanned in the background. A finished Trim review = Level 2.
     Level 2: overview of the leaks across the games + personal working points -> MSPC System: tap the ? and listen to Coach Lanckriet to the end = Level 3.
     Level 3: Game Library opens -> tap the ? on Trim and listen to the end -> trim one of the other games yourself = Level 4 (the normal quests continue).
     One saved state (Store lc42-onb). Steps: tease, first, sys, libq, second, done.
     9.44.0: Level 2 asks to save the progress with Google right in its own sheet (the LC53 gate, counted as LC53's one ask) and the strip
     keeps that button until the person is signed in. Level 4 hands over to LC84 (patterns, the blue sections, the Student Quests). */
  const Q=(s,r)=>(r||document).querySelector(s);
  const E=s=>{try{return esc(s)}catch(e){return String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}};
  const rd=(k,d)=>{try{const v=Store.get(k,d);return v==null?d:v}catch(e){return d}},wr=(k,v)=>{try{Store.set(k,v)}catch(e){}};
  const admin=()=>{try{return !!Admin.active}catch(e){return false}};
  const hashNow=()=>{let h="";try{h=decodeURIComponent((location.hash||"").replace(/^#/,"")).toLowerCase()}catch(e){h=""}return h.split("/")[0].split("?")[0]};
  const sleep=ms=>new Promise(r=>setTimeout(r,ms));
  /* 9.59.0: a mate score is not "99.6 pawns". Engine.toCp turns a mate into +-(10000 - 10 per move): say what it means instead. */
  const MATE=9000,pw=x=>(Math.round(Math.abs(+x||0)/10)/10).toFixed(1);
  const evalWords=cp=>{cp=+cp||0;return cp>=MATE?"winning by force (a checkmate was there)":cp<=-MATE?"getting checkmated":cp>=0?"about "+pw(cp)+" pawns better":"about "+pw(cp)+" pawns worse"};
  /* 9.74.0: the first review in the same frame as Kyenzo's reels: "instinct versus MSPC". LC103's instinct ranking says what kind of move
     the played one was (a recapture, a capture, a check, a quiet move ...) and where the better move sits on that list; nothing is
     claimed that the ranking did not find. Without LC103 the block is left out. */
  /* 9.75.0: system words out of the first review (the explanations come from LC83, which also serves the trained player) */
  function plain(t){
    return String(t==null?"":t)
      .replace(/\b(?:a|the|your)?\s*CCA scan\b/gi,"a look at every check, capture and attack").replace(/\bCCAs?\b/g,"checks, captures and attacks")
      .replace(/\bAlarm Signals\b/gi,"warning signs").replace(/\bAlarm Signal\b/gi,"warning sign").replace(/\bWorking Points\b/gi,"habits").replace(/\bWorking Point\b/gi,"habit")
      .replace(/\bAction Step\b/gi,"next step").replace(/\s*\((?:the )?[MSPC] of MSPC\)/g,"").replace(/\bthe [MSPC] of MSPC\b/g,"this step").replace(/\bMSPC\b ?(?:check|scan|steps?)?/g,"the check before you move")
      .replace(/\s{2,}/g," ").trim().replace(/(^|[.!?]\s+)([a-z])/g,(m,p,c)=>p+c.toUpperCase());
  }
  /* 9.75.0: the first review looks at the last LOST game first (a game that was won in two moves or played at 99 % has little to teach) */
  function gameOrder(gs){const l=(gs||[]).filter(g=>g&&g.pgn);return l.filter(g=>g.res==="loss").concat(l.filter(g=>g.res!=="loss"))}
  function instinctHTML(fen,r,ps,bestSan){
    try{
      const inst=typeof LC103!=="undefined"?(LC103.instinct||LC103._t&&LC103._t.instinct):null;   /* LC103 keeps it under _t */
      if(typeof inst!=="function")return"";
      const list=inst(fen,null)||[],uci=x=>String(x||"").slice(0,4);
      const pu=r.played&&(r.played.uci||((r.played.from||"")+(r.played.to||"")))||"",bu=String(r.bestUci||"");
      const pi=list.findIndex(m=>uci(m.uci)===uci(pu)),bi=list.findIndex(m=>uci(m.uci)===uci(bu));
      if(bi<0)return"";
      const tag=pi>=0&&list[pi].tags&&list[pi].tags.length?list[pi].tags[0]:"";
      const kind=tag&&tag!=="quiet"?" (a "+tag+")":"";
      const rank=bi>=2?" It is number "+(bi+1)+" of "+list.length+" on the list of moves that come to mind first: instinct skips it, one calm check before you move finds it.":bi===1?" It was the second move that comes to mind: one look at their reply would have shown it.":" It was right there: the first move that comes to mind. The check before playing is what was missing.";
      return'<h4>Your instinct versus the better move</h4><p><b>Your instinct played '+E(ps)+'</b>'+E(kind)+'. <b>The better move was '+E(bestSan)+'</b>.'+E(rank)+'</p>';
    }catch(e){return""}
  }
  /* 9.111.0: the concrete punishment and the better move under the headline (LC145: from the board and Stockfish's line, no guessing) */
  const punishHTML=r=>{try{if(typeof LC145==="undefined")return"";const c=LC145.concrete(r);if(!c||c.kind==="positional")return"";
    return'<p class="lc145-open lc42-pun" data-lc42-pun><b>The punishment:</b> '+E(c.punish)+(c.best?' <b>Better:</b> '+E(c.best)+(c.bestWhy&&c.punish.indexOf(c.bestWhy)<0?" "+E(c.bestWhy):"")+".":"")+"</p>"}catch(e){return""}};
  const costLine=(r,you)=>{const a=+r.after||0,b=+r.before||0,rs=String(r.replySan||"");
    if(a<=-MATE)return /#$/.test(rs)?"It allowed checkmate: "+rs+".":"It allowed a forced checkmate.";
    if(b>=MATE)return "It let a forced checkmate slip away.";
    return "It cost "+(you?"you ":"")+"about "+pw(r.loss)+" pawns.";};
  const KEY="lc42-onb",KG="lc42-games",XP=100;
  const NAMES={M:"Move",S:"Specifics",P:"Priorities",C:"Calculation"};
  const WHY={M:"You miss what your opponent just threatened or changed on the board.",S:"You overlook loose pieces, weak squares or the structure.",P:"You skip checks, captures and attacks before you decide.",C:"Your calculation stops early or misses their best reply."};
  const OWN=/^(tease|first|sys|libq|second)$/;
  const ENGINE=new Set(["think","mspc-rep","shuffle","themes","puzzles","vision","survival","bot","clinic","review-queue","ranked","brilliant"]);
  /* the engine is one shared worker: a new request cancels the running one. So the background scan stays away from exercise pages, from a running Trim review and from Trim while the person is touching the screen. */
  let lastTouch=0;
  const touch=()=>{lastTouch=Date.now()};
  const reviewing=()=>{const b=Q("#an-review-bar");return !!b&&!b.hidden};
  const engineBusy=()=>{const h=hashNow();return h==="trim"?(reviewing()||Date.now()-lastTouch<8000):ENGINE.has(h)};

  /* ---------- state ---------- */
  const blank=()=>({step:"",site:"",user:"",g1:null,base:null,base2:null,quiz:false,at:0,since:0,imported:0,scan:{done:0,tot:0,leaks:{},fin:false},pts:false});
  const st=()=>Object.assign(blank(),rd(KEY,{})||{});
  const put=p=>{const s=Object.assign(st(),p);wr(KEY,s);return s};
  const owns=()=>OWN.test(st().step);
  const quest=()=>rd("lc19-sw",null);
  const levelNow=()=>{const q=quest();return q&&q.on?(+q.level||1):5};
  const eligible=()=>!OWN.test(st().step);
  const trimCount=()=>{try{const s=Store.get("lc-hub-trim-stats-v1",{})||{};return Object.keys(s.games||{}).length}catch(e){return 0}};
  const mistakeCount=()=>{try{return MistakeLog.all().length}catch(e){return 0}};
  const xpNow=()=>{try{return LC26.sync.snapshot().xp||0}catch(e){return 0}};
  const helpSeen=id=>{try{return !!(rd("lc29-help-seen",{})||{})[id]}catch(e){return false}};
  const award=()=>{try{V6.addXp("think",XP,{noBench:true,noFw:true})}catch(e){}};
  const signedIn=()=>{try{return !!LC26.sync.session()}catch(e){return false}};
  const toast2=(m,k)=>{try{toast(m,k||"")}catch(e){}};
  /* only ever raises the quest level (never lowers it, never touches a finished or admin quest) */
  function setLevel(n){
    try{
      const q=quest();
      if(q&&q.on&&(+q.level||1)<n)wr("lc19-sw",Object.assign({},q,{level:Math.min(n,5),base:xpNow()}));
      try{LC19.quest._t.decorate()}catch(e){}
    }catch(e){}
  }
  const abort=()=>{put({step:"done",doneAt:Date.now()});const x=Q("#lc42-strip");if(x)x.remove()};

  /* ---------- 0. entry: right after the first-run questions and the Chess.com / Lichess connection ---------- */
  function begin(h){
    try{
      const cur=st().step;
      if(OWN.test(cur)){if(cur==="tease")setTimeout(()=>{try{teaser()}catch(e){}},350);return true}   /* already on the road */
      let user=String(h&&(h.cc||h.li)||""),site=h&&h.cc?"chesscom":h&&h.li?"lichess":"";
      if(!user){
        const tryS=x=>{try{const a=Elo.acct(x);return a&&a.user?String(a.user):""}catch(e){return ""}};
        const p=(()=>{try{return App.profile||{}}catch(e){return {}}})();
        if(p.chess_com_username||tryS("chesscom")){site="chesscom";user=String(p.chess_com_username||tryS("chesscom"))}
        else if(p.lichess_username||tryS("lichess")){site="lichess";user=String(p.lichess_username||tryS("lichess"))}
      }
      if(!site||!user)return false;
      try{if(typeof LC50!=="undefined")LC50.pre.start(site,user)}catch(e){}
      /* the road needs the quest levels: switch them on for a member who has no real progress yet (also a returning tester) */
      try{const q=quest();if((!q||!q.on)&&xpNow()<300){wr("lc19-sw",{on:true,level:1,base:xpNow(),t0:Date.now()});try{LC19.quest._t.decorate()}catch(e){}}else if(q&&q.on&&(+q.level||1)>1&&xpNow()<300){wr("lc19-sw",Object.assign({},q,{level:1,base:xpNow()}))}}catch(e){}
      try{Store.set(KG,[])}catch(e){}
      put(Object.assign(blank(),{step:"tease",site:site,user:user,at:Date.now(),since:Date.now()}));
      setTimeout(()=>{try{teaser()}catch(e){console.error("lc42",e)}},350);
      poll();
      return true;
    }catch(e){return false}
  }

  /* ---------- 1. the teaser: ONE mistake, shown the moment it is found ---------- */
  /* 9.27.0 value first: the road never asks for an email itself. LC53 asks once, in its own modal, after the first finished review
     and the lesson (this used to be a "Save my progress" box on the first cards, before any value was shown). */
  const saveBlock=()=>"";
  /* 9.103.0: two passes, so the biggest mistake shows within seconds: pass 1 reads every position quickly (depth 6, 70 % of the bar),
     pass 2 checks the three biggest drops at depth 10 and keeps the biggest that holds (same shape as before). The marathon scans the
     whole game from the start afterwards, so the earlier mistakes still come in. */
  async function firstMistake(g,onProg,alive){
    const ch=new Chess();if(!ch.load_pgn(g.pgn))return{none:true};
    const hist=ch.history({verbose:true}),b=new Chess(),fens=[b.fen()];
    hist.forEach(m=>{b.move(m.san);fens.push(b.fen())});
    if(!(await Engine.load()))throw new Error("engine");
    const cap=Math.min(hist.length,90),w=g.color==="w",ev=[],best=[],uciOf=m=>m.from+m.to+(m.promotion||"");
    /* 9.109.0: another job on the engine (the game import, a page) used to end the review with "superseded": now it waits and tries again */
    const look=async(i,depth)=>{const fin=LC39._t.endScore(fens[i]);if(fin!==null)return{ev:fin,best:null};
      let r=null;for(let k=0;;k++){try{r=await Engine.analyse(fens[i],{depth:depth,multipv:1});break}catch(e){if(/cancelled|superseded|busy/.test(String(e&&e.message))&&k<30&&alive()){await new Promise(z=>setTimeout(z,400));continue}throw e}}
      const l=r&&r.lines&&r.lines[0];return{ev:l?Engine.toCp(l):0,best:r&&r.best||null}};
    for(let i=0;i<=cap;i++){
      if(!alive())return null;
      const x=await look(i,6);ev[i]=x.ev;best[i]=x.best;
      onProg(i/Math.max(1,cap)*0.7,i,fens,1);
    }
    const cand=[];
    for(let p=6;p<cap;p++){
      if((p%2===0)!==w)continue;
      const pm=hist[p];if(/#$/.test(pm.san))continue;
      if(best[p]&&best[p]===uciOf(pm))continue;
      const before=w?ev[p]:-ev[p],after=w?ev[p+1]:-ev[p+1];
      if(before-after>=100&&before>-500)cand.push({p:p,loss:before-after});
    }
    cand.sort((a,b)=>b.loss-a.loss);
    let out=null;const top=cand.slice(0,3);
    for(let k=0;k<top.length;k++){
      if(!alive())return null;
      const p=top[k].p,i=p+1,pm=hist[p];
      const A=await look(p,10),B=await look(i,10);
      onProg(0.7+0.3*(k+1)/top.length,i,fens,2);
      if(A.best&&A.best===uciOf(pm))continue;
      const before=w?A.ev:-A.ev,after=w?B.ev:-B.ev,loss=before-after;
      if(!(loss>=150&&before>-500)||out&&out.loss>=loss)continue;
      const bu=A.best||"",ol=p>0?hist[p-1]:null,ru=B.best||"";
      let rcap=null;try{if(ru)rcap=(new Chess(fens[i]).move({from:ru.slice(0,2),to:ru.slice(2,4),promotion:ru[4]||"q"})||{}).captured||null}catch(e){}
      out={ply:p,loss:loss,before:before,after:after,played:pm,fen:fens[p],bestUci:bu,bestSan:bu?(Engine.uciToSan(fens[p],bu)||bu):"",no:Math.floor(p/2)+1,
        oppLast:ol?ol.san:"",replyUci:ru,replySan:ru?(Engine.uciToSan(fens[i],ru)||""):"",replyCap:rcap};
    }
    return out||{none:true};
  }
  /* 9.103.0: the reason behind a review that did not finish (LC139: the Growth dashboard shows them) */
  const failWhy=(code,detail)=>{try{if(typeof LC139!=="undefined")LC139.reason("review",code,detail)}catch(e){}};
  /* 9.103.0: the loading line says which game, which pass and how long */
  function gameLine(g,site){
    const h=t=>{const m=new RegExp("\\["+t+' "([^"]*)"\\]').exec(String(g&&g.pgn||""));return m?m[1]:""};
    const opp=g&&(g.opp||(g.color==="b"?h("White"):h("Black")))||"",date=(h("UTCDate")||h("Date")||"").replace(/\./g,"-");
    const res=g&&g.res==="loss"?"you lost":g&&g.res==="win"?"you won":g&&g.res?"a draw":"";
    const d=Date.parse(date),ds=d?new Date(d).toLocaleDateString("en-GB",{day:"numeric",month:"short"}):"";
    return(opp?"vs "+opp:"your game")+(ds?", "+ds:"")+(res?" ("+res+")":"")+(site==="kyenzo"?" (one of Kyenzo's own games)":site?" on "+(site==="lichess"?"Lichess":"Chess.com"):"");
  }
  let cur=null;
  function quizEnd(){
    const s=st();if(s.quiz)return;
    put({quiz:true});
    importRest();                                   /* only now: the 9 other games, while the person goes through the Trim */
    setTimeout(()=>{try{scanRest()}catch(e){}},1500);
    paint(hashNow());
  }
  /* the Trim of the game runs behind the card, so there is nothing to wait for afterwards */
  function startBackground(gg){
    try{App.ui.trimLoad={pgn:gg.pgn,id:null,user:gg.color,review:false}}catch(e){}
    put({step:"first",g1:gg,base:{t:trimCount(),m:mistakeCount()},quiz:false,since:Date.now()});
    location.hash="#trim";
    autoReview();poll();
  }
  const PN={p:"pawn",n:"knight",b:"bishop",r:"rook",q:"queen",k:"king"};
  /* 9.75.0: the first review speaks plain chess, no system words (MSPC, Alarm Signals, Working Points come later, in the app) */
  const THINKK={
    M:"Start every move with your opponent's last move: what did it change, and what does it threaten?",
    S:"Before you pick a plan, look at the whole board: which pieces are not protected, where is the tension, how safe are both kings?",
    P:"Before you decide, list your checks, captures and attacks. The strongest move is very often one of them.",
    C:"Look at their best reply to your move. If you only look at your own idea, you miss what they play next."};
  const NEXTK={
    M:"say out loud what your opponent's last move changed before you touch a piece.",
    S:"before every move, ask which of your pieces is not protected and what their next move threatens.",
    P:"write down your checks, captures and attacks first, then choose.",
    C:"look one move further: what is their best reply?"};
  /* what went wrong, in the app's own MSPC words (M / S / P / C) */
  function why(r){
    const bs=r.bestSan||"",ps=r.played.san,rs=r.replySan||"";
    if(r.replyCap&&rs){
      if(r.replyCap!=="p")return{k:"S",d:"After "+ps+", your "+(PN[r.replyCap]||"piece")+" was left loose and "+rs+" simply took it."};
      return{k:"S",d:"After "+ps+", "+rs+" wins a pawn."};
    }
    if(/[x+#]/.test(ps)&&rs)return{k:"C",d:ps+" started a forcing line that does not work. "+rs+" was the reply you needed to calculate."};
    if(/[x+#]/.test(bs))return{k:"P",d:bs+" was a "+(/[+#]/.test(bs)?"check":"capture")+" that gained more, and you played a quieter move first."};
    if(r.oppLast)return{k:"M",d:"Your opponent's last move ("+r.oppLast+") changed the position. "+ps+" did not deal with it"+(rs?", and "+rs+" followed.":".")};
    return{k:"S",d:ps+" did not fit what the position asked for."+(bs?" "+bs+" did.":"")};
  }
  function card(el,g,r){
    const w=g.color==="w",fen=r.fen,best=r.bestUci||"",bestSan=r.bestSan||"the best move",ps=r.played.san,y=why(r);
    el.innerHTML='<div class="lc52-card">'
      +'<p class="lc52-kick">Your first quick win · move '+r.no+'</p>'
      +'<h3 class="lc52-h">You played <b>'+E(ps)+'</b>. '+E(costLine(r,true))+'</h3>'
      +'<p class="lc52-lead">What were you thinking here? Look at the position, then move a piece on the board to try a better move.'+(r.oppLast?' Your opponent had just played <b>'+E(r.oppLast)+'</b>.':'')+'</p>'
      +'<div class="lc52-boardwrap"><div data-lc42-board class="lc25-pb lc52-board"></div></div>'
      +'<p data-lc42-fb aria-live="polite" class="lc52-fb"></p>'
      +'<div class="lc52-why" data-lc52-why hidden></div>'
      +'<div class="btn-row lc52-act" data-lc42-act><button type="button" class="btn btn-primary" data-lc42-show>Show me the better move</button><button type="button" class="btn btn-ghost lc42-full" data-lc42-full>Analyze whole game</button></div>'
      +'<p class="small muted lc52-bg">Your whole game is being imported and trimmed in the background. There is nothing to do for that.</p></div>';
    const fb=t=>{const x=Q("[data-lc42-fb]",el);if(x)x.innerHTML=t};
    const showWhy=()=>{
      const box=Q("[data-lc52-why]",el);if(!box)return;
      const bk=/#/.test(bestSan)?"gives checkmate":/\+/.test(bestSan)?"gives check":/x/.test(bestSan)?"is a capture":"is a quiet move";
      /* 9.56.0: THIS mistake, read from the board and Stockfish (LC83.diagnose); the stock lines are only the fallback */
      let dg=null;try{dg=LC83.diagnose({fen:fen,color:g.color,played:r.played,bestUci:r.bestUci,replyUci:r.replyUci})}catch(e){dg=null}
      box.innerHTML=instinctHTML(fen,r,ps,bestSan)+'<h4>What went wrong</h4><p>'+E(plain(dg&&dg.error||y.d))+'</p>'
        +'<h4>The better move: '+E(bestSan)+'</h4><p>'+E(bestSan)+' '+bk+'. Before your move you were '+E(evalWords(r.before))+'; after '+E(ps)+' you were '+E(evalWords(r.after))+'.</p>'
        +'<h4>How you could have found it</h4><p>'+E(plain(dg&&dg.find||THINKK[y.k]))+'</p>'
        +'<p class="lc52-next"><b>In your next game:</b> '+E(plain(dg?dg.action:NEXTK[y.k]))+'</p>';   /* 9.75.0: no LC61 tail (Alarm Signal / Working Point) in the first review */
      box.hidden=false;
    };
    let board=null,tries=0,finished=false;
    const fin=msg=>{
      if(finished)return;finished=true;try{board.setInteractive(null)}catch(e){}
      fb(msg);showWhy();
      const sh=Q("[data-lc42-show]",el);if(sh){sh.disabled=true;sh.textContent="Better move shown"}
    };
    const arrowBest=()=>{try{board.setArrows([{from:best.slice(0,2),to:best.slice(2,4),kind:"best"}])}catch(e){}};
    const reveal=()=>{arrowBest();fin("The better move was <b>"+E(bestSan)+"</b>. The explanation below shows why.")};
    cur={reveal:reveal};
    if(!best){fin("The engine preferred another move here. The explanation below shows what happened.");return}
    try{
      board=Board(Q("[data-lc42-board]",el),{fen:fen,orientation:w?"white":"black",onMove:m=>{
        if(finished)return;
        if((m.from+m.to).toLowerCase()===best.slice(0,4).toLowerCase()){try{board.setPosition(fen)}catch(e){}arrowBest();fin("<b>That is the move.</b> "+E(bestSan)+" is better than "+E(ps)+". Well found.");return}
        let ok=null;try{ok=new Chess(fen).move({from:m.from,to:m.to,promotion:m.promotion||"q"})}catch(e){}
        try{board.setPosition(fen)}catch(e){}
        if(!ok)return;
        tries++;try{board.shake&&board.shake()}catch(e){}
        if(ok.san===ps){fb("That is the move you played. Try something else.");return}
        if(tries>=3){reveal();return}
        fb("<b>"+E(ok.san)+"</b> does not keep your advantage"+(r.oppLast?". Look at <b>"+E(r.oppLast)+"</b> first: what did it change on the board?":".")+" Try again ("+(3-tries)+" left) or press Show me the better move.");
      }});
      board.setInteractive(g.color);
      try{board.setArrows([{from:r.played.from,to:r.played.to,kind:"bad"}])}catch(e){}      /* the move you played, in red */
    }catch(e){reveal()}
  }
  /* 9.36.0: a live preview: the game is replayed on a small board while Stockfish looks for the first mistake */
  function preview(el){
    let b=null,fk="",last=-1;
    return{set(fens,i,color){try{
      const host=Q("[data-lc42-prev]",el);if(!host||!fens||!fens.length)return;
      const k=fens[0]+"|"+fens.length,j=Math.max(0,Math.min(i|0,fens.length-1));
      if(!b||fk!==k||!host.firstChild){host.innerHTML="";b=Board(host,{fen:fens[j],orientation:color==="b"?"black":"white"});fk=k;last=j;return}
      if(j!==last){last=j;b.setPosition(fens[j])}
    }catch(e){}}};
  }
  async function teaser(){
    if(typeof openSheet!=="function")return;
    const s0=st();if(s0.step!=="tease")return;
    if(s0.m&&s0.m.list&&s0.m.list.length&&s0.g1&&s0.g1.pgn){       /* 9.43.0: the marathon was paused: pick it up where it stopped */
      if(Q(".lc42-tease"))return;
      const sh=openSheet({title:"Your game, mistake by mistake",cls:"lc42-sheet lc42-tease",noFocus:true,html:""});
      if(sh&&sh.el)marathon(sh.el,s0.g1,null);
      return;
    }
    let alive=true,ready=null,shown=false,stage="waiting";
    try{ready=LC50.pre.ready(s0.site,s0.user)}catch(e){}   /* the first mistake was found while the first-run questions were going: no loading screen */
    try{importRest()}catch(e){}                              /* 9.36.0: the other recent games are fetched right away (network only, no engine) */
    const sh=openSheet({title:"Your first win",cls:"lc42-sheet lc42-tease",noFocus:true,
      html:ready?'':'<p data-lc42-tmsg><b>Your last lost game is on its way.</b> I replay it with Stockfish right here, and the mistake that cost you shows up the moment I find it.</p><div data-lc42-prev class="lc42-prev"></div><div class="lc39-prog"><span data-lc42-prog></span></div><p class="small muted">Meanwhile your other recent games are fetched in the background.</p>'+saveBlock(),
      onClose:()=>{alive=false;if(!shown)failWhy("closed_early",stage);if(st().step==="first")quizEnd()}});
    const el=sh&&sh.el;if(!el)return;
    const pv=preview(el),bar=p=>{const x=Q("[data-lc42-prog]",el);if(x)x.style.width=Math.round(Math.max(0,Math.min(1,p))*100)+"%"};
    const stop=(t,code,det)=>{shown=true;failWhy(code||"stopped",det);el.innerHTML='<p>'+E(t)+'</p><div class="btn-row"><button type="button" class="btn btn-primary" data-lc42-abort data-close>Continue</button></div>'};
    const t0=Date.now();let etaG=null;
    const say=(g,frac,pass)=>{const m=Q("[data-lc42-tmsg]",el);if(!m||!g)return;
      if(etaG!==g){etaG=g;m.setAttribute("data-t0",String(Date.now()))}
      const st0=+m.getAttribute("data-t0")||t0,el2=(Date.now()-st0)/1000,left=frac>0.05?Math.max(1,Math.round(el2/frac*(1-frac))):null;
      m.innerHTML="<b>Reading "+E(gameLine(g,s0.site))+".</b> "+(pass===2?"Step 2 of 2: checking the biggest mistakes deeper.":"Step 1 of 2: a quick pass over every move.")+(left?" About "+left+" s left.":"")};
    const finish=(g,r)=>{shown=true;if(r&&r.none)failWhy("clean_games",String(s0.site||""));const gg={pgn:String(g.pgn).slice(0,60000),color:g.color==="b"?"b":"w"};put({g1:gg});if(r&&r.none)el.innerHTML='<p class="lc39-qwh">Clean games.</p><p>No big blunder in your latest games. Nice. Now let me show you the whole picture.</p><div class="btn-row"><button type="button" class="btn btn-primary lc42-full" data-lc42-full>Analyze the whole game</button></div>'+saveBlock();else{marathon(el,gg,r);return}startBackground(gg)};
    if(ready){finish(ready.g,ready.r);return}
    const pt=setInterval(()=>{try{const L=LC50.pre.live&&LC50.pre.live();if(L&&L.fens&&el.isConnected){pv.set(L.fens,L.i,L.color);bar(L.i/Math.max(1,L.fens.length-1))}}catch(e){}},300);
    try{const w=await LC50.pre.wait(s0.site,s0.user);if(w&&w.g&&w.r&&alive&&el.isConnected){clearInterval(pt);finish(w.g,w.r);return}}catch(e){}    /* a scan that is already running: wait for it, do not start a second one */
    clearInterval(pt);
    let gs=[],netErr=false;stage="games";
    try{gs=(await LC39._t.games(s0.site,s0.user,10))||[]}catch(e){gs=[];netErr=true}
    if(!alive||!el.isConnected)return;
    const list=gameOrder(gs).slice(0,3);
    if(!list.length){stop(netErr?(s0.site==="lichess"?"Lichess":"Chess.com")+" did not answer right now, so I could not load your games. Try again in a minute, or check the username later in your account. Continue."
      :"I could not find a finished rated game for "+s0.user+". Play one game, or check the username later in your account. Continue.",netErr?"site_unreachable":"no_games",String(s0.site||"")+": "+String(s0.user||"").slice(0,30));return}
    stage="engine";
    let g=list[0],r=null;
    for(let k=0;k<list.length;k++){        /* the last lost game, or the next one when it was clean (9.75.0: up to 3) */
      const x=list[k];let rr=null;
      try{window.__lc42Busy=true;rr=await firstMistake(x,(p,i,fens,pass)=>{bar(p);pv.set(fens,i,x.color);say(x,p,pass)},()=>alive&&el.isConnected)}
      catch(e){window.__lc42Busy=false;if(alive&&el.isConnected)stop("Stockfish could not start on this device, so I cannot scan your game. Continue.","engine",String(e&&e.message||e).slice(0,80));return}
      window.__lc42Busy=false;
      if(!alive||!el.isConnected||!rr)return;
      if(!r){g=x;r=rr}
      if(!rr.none){g=x;r=rr;break}
      if(list[k+1]){const m=Q("[data-lc42-tmsg]",el);if(m)m.innerHTML="<b>That game was clean.</b> Let me check another one…"}
    }
    finish(g,r);
  }


  /* ---------- 1b. 9.43.0: the MARATHON. Every mistake of the first game, one at a time, each with one pure MSPC breakdown (LC83: facts read off
     the board, never a guess). "Yes, I'll apply this" goes to the next one; the rest of the game is scanned in the background meanwhile, so
     there is nothing to wait for. No Level 2, no e-mail ask, no other pop-up until the last mistake is done (LC83 holds other sheets). ---------- */
  const MAXM=8;
  let MR=null;   /* {el,g,alive,scanning} for the open marathon sheet */
  function gameOf(g){
    const ch=new Chess();if(!ch.load_pgn(g.pgn))return null;
    const hist=ch.history({verbose:true}),b=new Chess(),fens=[b.fen()];hist.forEach(m=>{b.move(m.san);fens.push(b.fen())});
    return{hist:hist,fens:fens};
  }
  const uci=m=>m?m.from+m.to+(m.promotion||""):"";
  function enrich(r,G){
    const p=r.ply,h=G.hist[p],o=p>0?G.hist[p-1]:null;
    const x={ply:p,no:r.no||Math.floor(p/2)+1,loss:Math.round(+r.loss||0),before:Math.round(+r.before||0),after:Math.round(+r.after||0),fen:G.fens[p],
      played:{san:h.san,from:h.from,to:h.to,promotion:h.promotion||""},bestUci:r.bestUci||"",bestSan:r.bestSan||"",replyUci:r.replyUci||"",replySan:r.replySan||"",
      prevFen:p>0?G.fens[p-1]:"",oppUci:uci(o),oppSan:o?o.san:""};
    try{x.k=LC83.explain(Object.assign({color:h.color},x)).k}catch(e){x.k=why(Object.assign({},x,{played:x.played,oppLast:x.oppSan})).k}
    return x;
  }
  async function scanMore(g,from,found,alive){
    const G=gameOf(g);if(!G)return"end";
    if(!(await Engine.load()))throw new Error("engine");
    const hist=G.hist,fens=G.fens,cap=Math.min(hist.length,120),w=g.color==="w",ev=[],best=[];
    for(let i=Math.max(0,from);i<=cap;i++){
      if(!alive())return null;
      const fin=LC39._t.endScore(fens[i]);
      if(fin!==null){ev[i]=fin;best[i]=null}
      else{const r=await Engine.analyse(fens[i],{depth:10,multipv:1});const l=r&&r.lines&&r.lines[0];ev[i]=l?Engine.toCp(l):0;best[i]=r&&r.best||null}
      if(!alive())return null;
      const p=i-1;
      if(p>=from&&p>=6&&ev[p]!==undefined&&((p%2===0)===w)){
        const pm=hist[p],bu=best[p]||"";
        const before=w?ev[p]:-ev[p],after=w?ev[i]:-ev[i],loss=before-after;
        if(!/#$/.test(pm.san)&&bu&&bu!==uci(pm)&&loss>=150&&before>-500&&after<300){
          const ru=best[i]||"";
          const r={ply:p,loss:loss,before:before,after:after,bestUci:bu,bestSan:Engine.uciToSan(fens[p],bu)||bu,replyUci:ru,replySan:ru?(Engine.uciToSan(fens[i],ru)||""):"",no:Math.floor(p/2)+1};
          if(found(enrich(r,G),i)==="max")return"max";
        }
      }
      if(i%6===0){const s=st();if(s.m)put({m:Object.assign({},s.m,{from:i+1>s.m.from?i:s.m.from,pct:Math.round(i/cap*100)})})}
    }
    return"end";
  }
  function marathon(el,g,first){
    let s=st(),m=s.m;
    if(!m||!m.list||!m.list.length){
      const G=gameOf(g);if(!G||!first){el.innerHTML='<p>I could not read this game. Continue.</p><div class="btn-row"><button type="button" class="btn btn-primary" data-lc42-abort data-close>Continue</button></div>';return}
      const x=enrich(first,G);m={list:[x],idx:0,from:0,fin:false,pct:0,leaks:{},at:Date.now()};   /* 9.103.0: from 0: the first card is the biggest mistake, the scan adds the others */
      m.leaks[x.k]=1;put({g1:g,m:m});
    }
    try{const w=el.closest(".sheet-wrap");const t=w&&w.querySelector(".sheet-title,h2");if(t&&/first win/i.test(t.textContent))t.textContent="Your game, mistake by mistake"}catch(e){}
    MR={el:el,g:g,alive:true};
    const myMR=MR;
    const alive=()=>myMR.alive&&el.isConnected;
    mPaint();
    if(!st().m.fin){
      myMR.scanning=true;
      scanMore(g,st().m.from,(x,i)=>{
        const s2=st(),m2=Object.assign({},s2.m);if(m2.list.some(y=>y.ply===x.ply))return;
        m2.list=m2.list.concat([x]);m2.from=x.ply+1;m2.leaks=Object.assign({},m2.leaks);m2.leaks[x.k]=(m2.leaks[x.k]||0)+1;
        if(m2.list.length>=MAXM)m2.fin=true;
        put({m:m2});
        if(alive()&&MR===myMR&&(myMR.waiting||Q("[data-lc42-mstat]",el)))mPaint(true);
        return m2.fin?"max":"";
      },alive).then(res=>{
        myMR.scanning=false;
        if(res==="end"||res==="max"){const s3=st();put({m:Object.assign({},s3.m,{fin:true,pct:100})});if(alive()&&MR===myMR)mPaint(true)}
      }).catch(()=>{myMR.scanning=false;const s3=st();put({m:Object.assign({},s3.m,{fin:true})});if(alive()&&MR===myMR)mPaint(true)});
    }
    try{const w=el.closest(".sheet-wrap");if(w&&!w.__lc42m){w.__lc42m=1;new MutationObserver(()=>{if(!w.isConnected)myMR.alive=false}).observe(document.body,{childList:true})}}catch(e){}
  }
  const LETTER={M:"Move",S:"Specifics",P:"Priorities",C:"Calculation"};
  /* 9.75.0: the same four steps in plain words for the first review */
  const PLAIN={M:"Their last move",S:"The whole board",P:"Your checks and captures",C:"Their reply"};
  function mPaint(soft){
    if(!MR)return;const el=MR.el,s=st(),m=s.m,g=MR.g;if(!m||!el.isConnected)return;
    const n=m.list.length;
    if(m.idx>=n){
      if(!m.fin){                                   /* the next mistake is still being looked for */
        MR.waiting=true;
        el.innerHTML='<div class="lc42-m"><p class="lc52-kick">Mistake '+(n+1)+'</p><h3 class="lc52-h">Looking through the rest of your game…</h3><div class="lc39-prog"><span style="width:'+(+m.pct||0)+'%"></span></div><p class="small muted" data-lc42-mstat>Stockfish replays every move on this device. The next mistake shows up the moment it is found.</p></div>';
        return;
      }
      MR.waiting=false;
      const L=m.leaks||{},keys=Object.keys(L).filter(k=>LETTER[k]).sort((a,b)=>L[b]-L[a]);
      let signed=false;try{signed=!!LC26.sync.session()}catch(e){}
      el.innerHTML='<div class="lc42-m lc42-mend"><p class="lc52-kick">Game done</p><h3 class="lc52-h">You went through '+(n===1?"the one big mistake":"all "+n+" big mistakes")+' of this game.</h3>'
        +'<ul class="lc42-ov">'+keys.map(k=>'<li><b>'+PLAIN[k]+'</b> · '+L[k]+(L[k]===1?" mistake":" mistakes")+'<small>'+E(WHY[k])+'</small></li>').join("")+'</ul>'
        +(keys.length?'<p>The habit that cost you the most in this game: <b>'+PLAIN[keys[0]].toLowerCase()+'</b>. The app trains it with you from now on.</p>':"")
        +((()=>{try{return typeof LC140!=="undefined"&&LC140.oneStep&&LC140.oneStep()}catch(e){return""}})()||((()=>{try{return typeof LC107!=="undefined"&&LC107.giftHTML?LC107.giftHTML():""}catch(e){return""}})()
        +'<div class="btn-row"><button type="button" class="btn btn-primary" data-lc42-mclaim>Claim Level 2</button>'+(signed?"":'<button type="button" class="btn btn-ghost" data-lc42-msave>Save my progress</button>')+'</div>'
        +(signed?"":'<p class="small muted">Saving is optional. It keeps your progress and feedback on every device.</p>')))+'</div>';
      return;
    }
    if(soft&&!MR.waiting){const st2=Q("[data-lc42-mstat]",el);if(st2)st2.textContent=m.fin?(m.idx+1>=n?"That was the last one in this game.":(n-m.idx-1)+" more after this one."):"Still going through the rest of your game…";const k=Q(".lc52-kick",el);if(k)k.textContent="Mistake "+(m.idx+1)+(m.fin?" of "+n:"")+" · move "+m.list[m.idx].no;return}
    MR.waiting=false;
    const r=m.list[m.idx],w=g.color==="w";
    let X=null;try{X=LC83.explain(Object.assign({color:g.color},r))}catch(e){}
    if(!X){const y=why(Object.assign({},r,{oppLast:r.oppSan}));X={k:y.k,M:"",S:"",P:y.d,C:"",next:NEXTK[y.k]}}
    const row=(k,txt)=>txt?'<li class="lc42-ml'+(X.k===k?" is-k":"")+'"><b>'+PLAIN[k]+'</b>'+(X.k===k?' <span class="lc42-here">this is where it went wrong</span>':"")+'<p>'+E(plain(txt))+'</p></li>':"";
    el.innerHTML='<div class="lc42-m">'
      +'<p class="lc52-kick">Mistake '+(m.idx+1)+(m.fin?" of "+n:"")+' · move '+r.no+'</p>'
      +'<h3 class="lc52-h">You played <b>'+E(r.played.san)+'</b>. '+E(costLine(r))+'</h3>'
      +punishHTML(r)
      +'<div class="lc52-boardwrap"><div data-lc42-mb class="lc25-pb lc52-board"></div></div>'
      +'<p class="small muted lc42-leg"><span class="lc42-red">Red</span> your move · <span class="lc42-blue">Blue</span> the better move'+(r.oppSan?' · their last move '+E(r.oppSan)+' is highlighted':'')+'</p>'
      +'<ol class="lc42-mspc">'+row("M",X.M)+row("S",X.S)+row("P",X.P)+row("C",X.C)+'</ol>'
      +'<p class="lc52-next"><b>Your rule for the next game:</b> '+E(plain(X.next||NEXTK[X.k]))+'</p>'
      +'<div class="btn-row"><button type="button" class="btn btn-primary lc42-yes" data-lc42-next>Yes, I’ll apply this</button></div>'
      +'<p class="small muted" data-lc42-mstat>'+(m.fin?(m.idx+1>=n?"That was the last one in this game.":(n-m.idx-1)+" more after this one."):"Still going through the rest of your game…")+'</p></div>';
    try{
      const b=Board(Q("[data-lc42-mb]",el),{fen:r.fen,orientation:w?"white":"black"});
      try{if(r.oppUci)b.setPosition(r.fen,{lastMove:{from:r.oppUci.slice(0,2),to:r.oppUci.slice(2,4)}})}catch(e){}
      try{b.setInteractive(null)}catch(e){}
      const ar=[{from:r.played.from,to:r.played.to,kind:"bad"}];if(r.bestUci)ar.push({from:r.bestUci.slice(0,2),to:r.bestUci.slice(2,4),kind:"best"});
      try{b.setArrows(ar)}catch(e){}
    }catch(e){}
    try{el.closest(".sheet").scrollTop=0}catch(e){}
  }
  function mNext(){
    const s=st();if(!s.m)return;
    put({m:Object.assign({},s.m,{idx:s.m.idx+1})});
    try{V6.addXp("think",10,{noBench:true,noFw:true})}catch(e){}
    mPaint();
  }
  function closeSheetOf(t){try{const w=t&&t.closest&&t.closest(".sheet-wrap"),c=w&&w.querySelector("[data-close],.sheet-close");if(c)c.click();else if(w)w.remove()}catch(e){}}
  function mClaim(t){
    const s=st();if(s.step!=="tease"||!s.m)return;
    put({m:Object.assign({},s.m,{claimed:Date.now()})});
    if(MR)MR.alive=false;
    closeSheetOf(t);
    setTimeout(()=>{try{firstDone()}catch(e){console.error("lc42",e)}},450);
  }
  function mSave(t){
    closeSheetOf(t);
    setTimeout(()=>{try{LC53.ask()}catch(e){try{LC40._t.openAuth()}catch(x){}}},450);
  }

  /* ---------- 2. "Analyze the whole game": the Trim is already running ---------- */
  function autoReview(){
    let n=0;const t=setInterval(()=>{
      if(++n>60||hashNow()!=="trim"){clearInterval(t);return}
      const rv=Q('[data-act="review"]'),mv=Q("#an-moves");
      if(rv&&!rv.disabled&&mv&&mv.children.length&&!reviewing()){clearInterval(t);rv.click()}
    },400);
  }
  /* other callers (the old quick-win card of LC39) just open Trim with the game and start the review */
  function startFirst(g){
    g=g||{};
    const s=st();
    const gg=g.pgn?{pgn:String(g.pgn).slice(0,60000),color:g.color==="b"?"b":"w"}:s.g1;
    if(!gg||!gg.pgn)return false;
    try{App.ui.trimLoad={pgn:gg.pgn,id:null,user:gg.color,review:false}}catch(e){}
    location.hash="#trim";autoReview();
    return true;
  }
  /* the other recent games, fetched while the person is busy with the first one */
  async function importRest(){
    const s=st();if(!s.user)return;
    if((rd(KG,[])||[]).length)return;
    try{
      const list=await LC39._t.games(s.site,s.user,10);
      const keep=(list||[]).slice(0,10).map(x=>({pgn:String(x.pgn||"").slice(0,20000),color:x.color==="b"?"b":"w",res:x.res||"",opp:x.opp||"",t:+x.t||0})).filter(x=>x.pgn);
      wr(KG,keep);put({imported:keep.length});
    }catch(e){}
  }

  /* ---------- 3. background scan of the other games ---------- */
  let scanning=false;
  function bump(i,items,color){
    const s=st(),leaks=Object.assign({},s.scan.leaks);
    if(items)items.forEach(it=>{if(it&&it.color===color&&(it.cls==="blunder"||it.cls==="mistake")){const k=NAMES[it.k]?it.k:"S";leaks[k]=(leaks[k]||0)+1}});
    put({scan:{done:i,tot:s.scan.tot,leaks:leaks,fin:i>=s.scan.tot}});
    refreshOv();
    if(i>=s.scan.tot&&s.step!=="tease"&&s.step!=="first")addPoints();
  }
  /* every scanned game keeps its evaluation graph for the Game Library */
  function saveSeries(x,items){
    try{if(!(items&&items.series&&items.series.length))return;const all=rd(KG,[])||[],k=all.findIndex(y=>y&&y.pgn&&y.pgn.slice(0,200)===x.pgn.slice(0,200));if(k>=0){all[k].ev=items.series;wr(KG,all)}}catch(e){}
  }
  async function scanRest(){
    if(scanning)return;
    const s0=st();if(s0.scan&&s0.scan.fin)return;
    scanning=true;
    try{
      let all=rd(KG,[])||[];
      for(let w=0;w<20&&!all.length;w++){await sleep(1500);all=rd(KG,[])||[]}
      const g1=s0.g1&&s0.g1.pgn?s0.g1.pgn.slice(0,200):"";
      const rest=all.filter(x=>x.pgn.slice(0,200)!==g1).slice(0,9);
      put({scan:Object.assign({},st().scan,{tot:rest.length,fin:!rest.length})});
      if(!rest.length){refreshOv();return}
      const S=LC80.scan;let i=st().scan.done||0,tries=0;
      while(i<rest.length){
        while(engineBusy())await sleep(2500);
        const x=rest[i];let items=null;
        try{
          if(!(await Engine.load()))throw new Error("engine");
          const g=S.parseGame(x.pgn);
          if(g){g.color=x.color;items=await S.analyseGame(g,()=>{},()=>engineBusy());saveSeries(x,items)}
        }catch(e){
          if(/cancelled|superseded/.test(String(e&&e.message))&&tries++<40){await sleep(2500);continue}
          if(/engine/.test(String(e&&e.message)))break;
          items=null;
        }
        tries=0;i++;bump(i,items,x.color);
      }
    }catch(e){console.error("lc42",e)}finally{scanning=false}
  }

  /* ---------- 4. Level 2: the overview and the personal working points ---------- */
  function leaksAll(){
    const s=st(),L=Object.assign({},(s.scan&&s.scan.leaks)||{});
    try{const ml=(s.m&&s.m.leaks)||{};Object.keys(ml).forEach(k=>{if(NAMES[k])L[k]=(L[k]||0)+ml[k]})}catch(e){}
    try{MistakeLog.all().forEach(e=>{if(e&&(+e.t||0)>=(s.at||0)&&s.g1&&e.color===s.g1.color&&(e.cls==="blunder"||e.cls==="mistake")){const k=NAMES[e.k]?e.k:"S";L[k]=(L[k]||0)+1}})}catch(e){}
    return L;
  }
  const topKeys=()=>{const L=leaksAll();return Object.keys(L).filter(k=>NAMES[k]).sort((a,b)=>L[b]-L[a])};
  function addPoints(){
    try{const L=leaksAll();topKeys().slice(0,3).forEach(k=>{try{Framework.coachAdd(k,null,{sev:2,freq:L[k]>=3?3:2,pers:2})}catch(e){}});put({pts:true})}catch(e){}
  }
  function ovBody(){
    const s=st(),L=leaksAll(),keys=topKeys(),sc=s.scan||{},tot=(sc.tot||0)+1,done=Math.min(tot,(sc.done||0)+1);
    const rows=keys.length?keys.slice(0,4).map(k=>'<li><b>'+E(NAMES[k])+'</b> · '+L[k]+(L[k]===1?" mistake":" mistakes")+'<small>'+E(WHY[k])+'</small></li>').join(""):"<li>No repeated leak yet.</li>";
    const status=sc.fin?"I went through "+tot+(tot===1?" game.":" games."):"Still going through your other games: "+done+" of "+tot+" done. This list fills in by itself.";
    return{rows:rows,status:status};
  }
  function refreshOv(){
    try{const l=Q("[data-lc42-ovlist]"),t=Q("[data-lc42-ovstat]");if(!l||!t)return;const b=ovBody();l.innerHTML=b.rows;t.textContent=b.status}catch(e){}
  }
  function firstDone(){
    put({step:"sys",since:Date.now(),l2:Date.now()});
    award();setLevel(2);addPoints();
    try{scanRest()}catch(e){}
    const b=ovBody(),out=!signedIn()&&!admin();
    let gate="";
    if(out){try{gate=LC53.gateHTML();LC53.markAsked()}catch(e){gate=""}}
    const save=gate?'<p class="lc42-k"><b>Step 1: save your progress.</b> Sign in with Google so your levels, your games and your working points stay with you on every device.</p>'+gate:"";
    try{
      openSheet({title:"Level 2",cls:"lc25-sheet lc25-level lc42-sheet",noFocus:true,
        html:'<div class="lc25-pop"><h2>Level 2 unlocked</h2><p><b>+'+XP+' XP</b></p></div><p><b>Well done.</b> Your first full Trim is finished, and I checked your recent games too. This is where you lose the most points:</p><ul class="lc42-ov" data-lc42-ovlist>'+b.rows+'</ul><p class="small muted" data-lc42-ovstat>'+E(b.status)+'</p><p>I saved your top leaks as personal working points.</p>'+save+'<p class="lc42-k"><b>'+(gate?"Step 2: ":"Next: ")+'your MSPC System.</b> Open it, tap the <b>?</b> and listen to Coach Lanckriet to the end.</p><div class="btn-row"><button type="button" class="btn '+(gate?"btn-ghost":"btn-primary")+'" data-lc42-go="system">Open my MSPC System</button><button type="button" class="btn btn-quiet" data-close>Later</button></div>'});
    }catch(e){}
  }

  /* ---------- 5. Level 3 and 4: listen to Coach Lanckriet (the ? button), then do it yourself ---------- */
  function onListened(id){
    const s=st();
    if(s.step==="sys"&&id==="system"){
      put({step:"libq",since:Date.now()});award();setLevel(3);paint(hashNow());
      try{openSheet({title:"Level 3",cls:"lc25-sheet lc25-level lc42-sheet",noFocus:true,
        html:'<div class="lc25-pop"><h2>Level 3 unlocked</h2><p><b>+'+XP+' XP</b></p></div><p>Your Game Library is open. It holds your 10 latest games. Open it, tap the <b>?</b> and listen to Coach Lanckriet explain the Library and Trim.</p><div class="btn-row"><button type="button" class="btn btn-primary" data-lc42-go="trim">Open the Game Library</button><button type="button" class="btn btn-quiet" data-close>Later</button></div>'})}catch(e){}
    }else if(s.step==="libq"&&id==="trim"){
      put({step:"second",base2:{t:trimCount(),m:mistakeCount()},since:Date.now()});paint(hashNow());
      toast2("Now pick a game and trim it yourself.","good");
    }
  }
  function secondDone(){
    put({step:"done",doneAt:Date.now()});
    award();setLevel(4);
    let road=false;try{road=typeof LC84!=="undefined"&&LC84.begin()}catch(e){}
    try{openSheet({title:"Level 4",cls:"lc25-sheet lc25-level lc42-sheet",noFocus:true,
      html:road?'<div class="lc25-pop"><h2>Level 4 unlocked</h2><p><b>+'+XP+' XP</b></p></div><p>You trimmed a game on your own. Next: your patterns. I checked your last games with Stockfish and the MSPC steps, so you see where you lose the most points and pick the training that fits.</p><div class="btn-row"><button type="button" class="btn btn-primary" data-lc84-pat>See my patterns</button><button type="button" class="btn btn-quiet" data-close>Later</button></div>'
        :'<div class="lc25-pop"><h2>Level 4 unlocked</h2><p><b>+'+XP+' XP</b></p></div><p>You trimmed a game on your own. You know the way now. Your quests continue on the quest board.</p><div class="btn-row"><button type="button" class="btn btn-primary" data-lc42-go="quests">Open my quests</button><button type="button" class="btn btn-quiet" data-close>Later</button></div>'})}catch(e){}
    const x=Q("#lc42-strip");if(x)x.remove();
  }
  function claimBar(on){
    let b=Q("#lc42-claim");
    if(!on||hashNow()!=="trim"){if(b)b.remove();return}
    if(b)return;
    b=document.createElement("div");b.id="lc42-claim";b.className="lc42-claim";b.setAttribute("role","status");
    b.innerHTML='<span><b>Your review is done.</b> Look through your mistakes first, then claim your level.</span><button type="button" class="btn btn-primary" data-lc42-claim>Claim Level 2</button>';
    document.body.appendChild(b);
  }
  let pt=0;
  function poll(){clearInterval(pt);pt=setInterval(tick,2500);tick()}
  function tick(){
    const s=st();
    if(!OWN.test(s.step)){clearInterval(pt);return}
    if(s.step==="first"&&s.quiz&&s.base&&(trimCount()>s.base.t||mistakeCount()>s.base.m)){
      /* 9.36.0: Level 2 never jumps over the analysis: on Trim it waits until the person has looked at the result and claims it (or leaves Trim) */
      if(hashNow()==="trim"&&!s.claim){if(!s.ready2)put({ready2:Date.now()});claimBar(true);paint(hashNow());return}
      claimBar(false);return firstDone();
    }
    if(s.step!=="first")claimBar(false);
    if(s.step==="second"&&s.base2&&(trimCount()>s.base2.t||mistakeCount()>s.base2.m))return secondDone();
    paint(hashNow());
  }

  /* ---------- 6. the (?) help the Library and Working Points screens need (used only when the server help file has no entry) ---------- */
  const HELP={
    trim:{feature_id:"trim",title:"Game Library and Trim",
      what:"The Game Library lists your latest games from Chess.com or Lichess. Trim is the review: your Hub walks through the game and shows where it turned.",
      how:"Pick a game from the library and it loads into the review. Go through your mistakes one by one, and try to find the better move before you look at it. Every finished review earns XP.",
      why:"Trim follows MSPC: Move, Specifics, Priorities, Calculation. Seeing which step failed in your own games is how you stop repeating the same mistake."},
    games:{feature_id:"games",title:"Game Library",
      what:"Your saved and imported games live here, ready to review.",
      how:"Open a game and send it to Trim to review it move by move.",
      why:"Your own games show the leaks that cost you the most points."},
    system:{feature_id:"system",title:"Working Points",
      what:"Working points are the habits you decided to fix, such as always checking their threat before you move. They are the heart of your personal MSPC system. You see the ones that fit your rating and your own.",
      how:"Add a point yourself or from a game review. Your Hub brings it back in drills and reviews and marks it clean when you avoid it.",
      why:"One habit fixed at a time beats a long list of tips. Working points keep your training pointed at what actually costs you games."}
  };
  function fill(idx){try{Object.keys(HELP).forEach(k=>{if(!idx.has(k))idx.set(k,HELP[k])})}catch(e){}}

  /* ---------- 7. the quest strip: always says what the next step is ---------- */
  const ROUTES=new Set(["quests","home","trim","system","games","insights","my-mistakes"]);
  function stripHTML(s,route){
    const go=(to,label)=>route===to?"":'<button type="button" class="btn btn-primary" data-lc42-go="'+to+'">'+label+'</button>';
    const skipOn=id=>Date.now()-(s.since||0)>90000&&helpSeen(id);
    const skip=id=>skipOn(id)?'<button type="button" class="btn btn-quiet" data-lc42-skiplisten="'+id+'">I could not hear it: continue</button>':"";
    if(s.step==="tease"&&s.m&&s.m.list&&s.m.list.length){
      const m=s.m,n=m.list.length,end=m.fin&&m.idx>=n;
      return end?{k:"mend",t:"<b>You went through every mistake of your game.</b> Claim Level 2 when you are ready.",b:'<button type="button" class="btn btn-primary" data-lc42-mclaim>Claim Level 2</button>'}
        :{k:"m"+m.idx+"-"+n,t:"<b>Your game, mistake by mistake.</b> You are at mistake "+Math.min(n,m.idx+1)+(m.fin?" of "+n:"")+". It takes a minute.",b:'<button type="button" class="btn btn-primary" data-lc42-tease>Continue</button>'};
    }
    if(s.step==="tease")return{k:"tease",t:"<b>Your first quick win is waiting.</b> One mistake from your latest game.",b:'<button type="button" class="btn btn-primary" data-lc42-tease>Show me</button>'};
    if(s.step==="first")return route==="trim"?{k:"first"+(s.quiz?1:0)+(s.ready2?"r":""),t:s.quiz?(s.ready2?"<b>Your review is done.</b> Go through your mistakes on the board; press Claim Level 2 at the bottom when you are ready.":"<b>Level 1: your Trim.</b> Walk through your mistakes. When the review is done you reach Level 2."):"<b>Your Trim is already running.</b> First find the better move on the card.",b:""}:{k:"first2",t:"<b>Next:</b> finish the Trim of your game. It opens Level 2.",b:go("trim","Back to my Trim")};
    if(s.step==="sys"){const g=!signedIn()&&!admin();return{k:"sys"+route+(skipOn("system")?1:0)+(g?"g":""),t:(g?"<b>Level 2: save your progress with Google</b>, then your MSPC System. ":"<b>Level 2: your MSPC System.</b> ")+"Open it, tap the <b>?</b> and listen to Coach Lanckriet to the end. Then look around: the working points for your rating and your personal ones are in there.",b:(g?'<button type="button" class="btn btn-primary" data-lc39-google>Save with Google</button>':"")+go("system","Open my MSPC System")+skip("system")}}
    if(s.step==="libq")return{k:"libq"+route+(skipOn("trim")?1:0),t:"<b>Level 3: your Game Library.</b> Tap the <b>?</b> on this page and listen to Coach Lanckriet to the end.",b:go("trim","Open the Game Library")+skip("trim")};
    if(s.step==="second")return{k:"second"+route,t:"<b>Last step to Level 4.</b> Pick one of your other games in the Library and run the full Trim yourself.",b:go("trim","Open the Game Library")};
    return null;
  }
  function paint(route){
    try{
      const v=Q("#view");if(!v)return;
      const s=st();
      /* the Game Library opens at Level 3 */
      const lib=Q("#lc39-lib",v);if(lib)lib.style.display="";
      const on=Q("#lc42-strip",v);
      const want=OWN.test(s.step)&&ROUTES.has(route)&&!Q(".trainer",v)?stripHTML(s,route):null;
      if(!want){if(on)on.remove();return}
      if(on&&on.getAttribute("data-sig")===want.k)return;
      if(on)on.remove();
      const a=document.createElement("aside");a.id="lc42-strip";a.className="lc42-strip";a.setAttribute("role","note");a.setAttribute("data-sig",want.k);
      a.innerHTML='<p>'+want.t+'</p><div class="btn-row">'+want.b+'</div>';
      v.insertBefore(a,v.firstChild);
    }catch(e){}
  }
  function onClick(e){
    const t=e.target&&e.target.closest?e.target:null;if(!t)return;
    const full=t.closest("[data-lc42-full]");
    if(full&&OWN.test(st().step)){
      e.preventDefault();e.stopPropagation();
      const sh=full.closest(".sheet-wrap"),c=sh&&sh.querySelector("[data-close]");
      quizEnd();if(c)c.click();else{try{const x=sh&&sh.querySelector("[data-lc42-closer]");if(x)x.click()}catch(x){}}
      if(hashNow()!=="trim"){location.hash="#trim";autoReview()}
      return;
    }
    if(t.closest("[data-lc42-next]")){e.preventDefault();mNext();return}
    if(t.closest("[data-lc42-mclaim]")){e.preventDefault();mClaim(t);return}
    if(t.closest("[data-lc42-msave]")){e.preventDefault();mSave(t);return}
    if(t.closest("[data-lc42-claim]")){e.preventDefault();put({claim:true});claimBar(false);if(st().step==="first")firstDone();return}
    if(t.closest("[data-lc42-show]")){e.preventDefault();if(cur)cur.reveal();return}
    const go=t.closest("[data-lc42-go]");
    if(go){e.preventDefault();const to=go.getAttribute("data-lc42-go"),sh=go.closest(".sheet-wrap"),c=sh&&sh.querySelector("[data-close]");if(c)c.click();location.hash="#"+to;return}
    if(t.closest("[data-lc42-tease]")){e.preventDefault();teaser();return}
    const sl=t.closest("[data-lc42-skiplisten]");
    if(sl){e.preventDefault();onListened(sl.getAttribute("data-lc42-skiplisten"));return}
    if(t.closest("[data-lc42-abort]")){abort()}
  }

  let obs=null;
  function afterRender(route){
    try{
      if(obs){try{obs.disconnect()}catch(e){}obs=null}
      const s=st();if(!OWN.test(s.step))return;
      const run=()=>paint(hashNow());
      setTimeout(run,150);
      if(typeof MutationObserver==="function"){
        let b=false;const mine=obs=new MutationObserver(()=>{if(b)return;b=true;setTimeout(()=>{b=false;run()},150)});
        mine.observe(document.body,{childList:true,subtree:true});
        setTimeout(()=>{try{mine.disconnect()}catch(e){}if(obs===mine)obs=null},15000);
      }
    }catch(e){}
  }
  function css(){
    if(Q("#lc42-css"))return;const s=document.createElement("style");s.id="lc42-css";
    s.textContent='.lc42-strip{margin:0 0 12px;padding:12px;border:1px solid rgba(56,189,248,.45);background:rgba(56,189,248,.08);border-radius:12px;display:grid;gap:8px}.lc42-strip p{margin:0}.lc42-strip .btn,.lc42-sheet .btn{min-height:44px}'
    +'.lc42-code{margin:0}.lc42-code summary,.lc42-save summary{min-height:44px;display:flex;align-items:center;cursor:pointer;color:#38bdf8}.lc42-codeform{margin-top:6px}.lc42-codeform .btn{min-height:44px}.lc42-save{margin-top:10px}'
    +'.lc42-ov{list-style:none;padding:0;margin:8px 0;display:grid;gap:8px}.lc42-ov li{padding:8px 10px;border:1px solid rgba(148,163,184,.3);border-radius:10px}.lc42-ov small{display:block;opacity:.8}'
    +'.lc42-m{display:grid;gap:10px}.lc42-mspc{list-style:none;padding:0;margin:0;display:grid;gap:8px}.lc42-ml{padding:10px 12px;border-radius:12px;background:rgba(15,23,42,.6);border:1px solid rgba(148,163,184,.22)}'
    +'.lc42-ml p{margin:4px 0 0;line-height:1.5}.lc42-ml b{color:#e2e8f0}.lc42-ml.is-k{border-color:#fbbf24;background:rgba(251,191,36,.08)}.lc42-here{font-size:11px;font-weight:800;color:#fbbf24;text-transform:uppercase;letter-spacing:.04em}'
    +'.lc42-leg{margin:0}.lc42-red{color:#f87171;font-weight:800}.lc42-blue{color:#38bdf8;font-weight:800}.lc42-yes{min-height:48px;font-size:16px;flex:1}.lc42-m .lc39-prog{height:8px;border-radius:99px;background:#1e293b;overflow:hidden}.lc42-m .lc39-prog span{display:block;height:100%;background:#38bdf8}';
    document.head.appendChild(s);
  }
  function init(){
    try{
      css();
      document.addEventListener("click",onClick,true);
      ["pointerdown","keydown","touchstart"].forEach(n=>document.addEventListener(n,touch,true));
      window.addEventListener("lc29-listened",e=>{try{onListened(String(e.detail||""))}catch(x){}});
      const s=st();
      if(OWN.test(s.step)){
        poll();
        if(s.step!=="tease"&&!(s.scan&&s.scan.fin))setTimeout(()=>{try{scanRest()}catch(e){}},4000);
      }
    }catch(e){console.error("lc42",e)}
  }
  return{init:init,afterRender:afterRender,begin:begin,startFirst:startFirst,fill:fill,owns:owns,eligible:eligible,_t:{plain:plain,gameOrder:gameOrder,instinctHTML:instinctHTML,st:st,put:put,tick:tick,firstDone:firstDone,secondDone:secondDone,onListened:onListened,scanRest:scanRest,paint:paint,stripHTML:stripHTML,teaser:teaser,importRest:importRest,firstMistake:firstMistake,leaksAll:leaksAll,marathon:marathon,mNext:mNext,scanMore:scanMore,enrich:enrich}};
})();
/*@@end lc42*/
