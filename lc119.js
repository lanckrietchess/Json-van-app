/*@@module lc119*/
const LC119=(()=>{
  "use strict";
  /* LC119 (build 9.87.0): "Import All Games & Analyze" (#import-games) and the per-game MSPC analysis of every synced game.
     Sources: every game of a Chess.com account (the public monthly archives; last 3 months, last 12 months or everything), a Lichess
     account (the public game export, up to 3,000 games), a pasted PGN or a .pgn file (any size, split game by game), and the games
     saved in the Game Vault. The games live in IndexedDB on the device (db "lc119", store "games": too big for localStorage).
     Analysis runs in the background with Stockfish on the device (LC80.scan.analyseGame: every move classified, every mistake
     given its MSPC letter by LC80's categorize), one game at a time, only while the player is not training (LC58.busy), and it
     resumes after a reload. Each game keeps a small summary (MSPC letters, blunders / mistakes / inaccuracies, accuracy, phase,
     opening, its worst moments). From the summaries:
       - the Working Points are created / re-scored (severity = how costly, frequency = how often per game, persistence = old and
         recent games both), so the MSPC framework and the training calendar follow the real games (Framework.coachAdd / update);
       - the player's own mistakes go to "My mistakes" (MistakeLog.addReview), so "Train only my mistakes" trains them;
       - the page shows the profile: the share of each MSPC letter, per phase, per opening, recent versus older games, and the next
         steps (MSPC trainer, my mistakes, the calendar).
     Auto-sync: with a linked Chess.com / Lichess account, the newest 30 games are checked every 6 hours (when the app is open and
     idle) and every new game is analysed, so every game a member plays ends up in the profile. Switch: "Analyse new games
     automatically" on the page. Nothing is sent to a server; the only network calls are the public Chess.com / Lichess exports. */
  const VERSION="9.94.0",ROUTE="import-games";
  const D=document,Q=(s,r)=>(r||D).querySelector(s);
  const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const ic=n=>{try{return icon(n)}catch(e){return""}};
  const say=(m,k)=>{try{toast(m,k||"")}catch(e){}};
  const rd=(k,d)=>{try{const v=Store.get(k,d);return v==null?d:v}catch(e){return d}},wr=(k,v)=>{try{Store.set(k,v)}catch(e){}};
  const sleep=ms=>new Promise(r=>setTimeout(r,ms));
  const route=()=>String(location.hash||"").replace(/^#/,"").split(/[?&\/]/)[0];
  const SK="lc119",LETTERS={M:"Move",S:"Specifics",P:"Priorities",C:"Calculation",T:"Clock"};
  const LI_MAX=3000,SYNC_EVERY=6*3600e3,SYNC_N=30;
  const st=()=>Object.assign({auto:true,paused:false,lastSync:0,done:0,total:0,err:"",applied:0},rd(SK,{}));
  const put=o=>{wr(SK,Object.assign(st(),o));paint()};

  /* ---------------- IndexedDB ---------------- */
  let dbp=null;
  function db(){
    if(dbp)return dbp;
    dbp=new Promise((res,rej)=>{
      try{const r=indexedDB.open("lc119",1);r.onupgradeneeded=()=>{const d=r.result;if(!d.objectStoreNames.contains("games"))d.createObjectStore("games",{keyPath:"id"})};r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}catch(e){rej(e)}
    });
    return dbp;
  }
  let REV=0;   /* goes up with every write: LC126 reads the games again as soon as something changed */
  async function tx(mode,fn){if(mode==="readwrite")REV++;const d=await db();return new Promise((res,rej)=>{const t=d.transaction("games",mode),s=t.objectStore("games");let out;try{out=fn(s)}catch(e){rej(e);return}t.oncomplete=()=>res(out&&out.result!==undefined?out.result:out);t.onerror=()=>rej(t.error)})}
  const all=()=>tx("readonly",s=>s.getAll()).then(r=>Array.isArray(r)?r:[]).catch(()=>[]);
  const getOne=id=>tx("readonly",s=>s.get(id)).catch(()=>null);
  const putMany=list=>tx("readwrite",s=>{list.forEach(x=>s.put(x));return{result:list.length}}).catch(e=>{console.error("lc119 store",e);return 0});
  const clearAll=()=>tx("readwrite",s=>s.clear()).catch(()=>0);

  /* ---------------- pure helpers (tests/lc119_unit.test.js) ---------------- */
  function hash(s){let h=2166136261;s=String(s);for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return(h>>>0).toString(36)}
  /* a big PGN text -> one string per game (works for files of many MB, unlike LC80's 400 kB paste limit) */
  function splitPgn(text){
    const t=String(text||"").replace(/\r\n?/g,"\n").replace(/^﻿/,"");
    let parts=t.split(/\n(?=\s*\[Event\s+")/).map(x=>x.trim()).filter(Boolean);
    if(parts.length===1&&!/\[\s*\w+\s+"/.test(parts[0]))parts=parts[0].split(/\n\s*\n+/).map(x=>x.trim());
    return parts.filter(x=>/\d+\.\s*\S/.test(x));
  }
  const hdr=(pgn,k)=>{const m=new RegExp('\\[\\s*'+k+'\\s+"([^"]*)"\\]').exec(pgn||"");return m?m[1]:""};
  function sideOf(pgn,names){
    const w=hdr(pgn,"White").toLowerCase(),b=hdr(pgn,"Black").toLowerCase(),n=(names||[]).map(x=>String(x||"").toLowerCase()).filter(x=>x.length>1);
    if(n.indexOf(w)>=0&&n.indexOf(b)<0)return"w";if(n.indexOf(b)>=0&&n.indexOf(w)<0)return"b";return"";
  }
  function resultFor(pgn,c){const r=hdr(pgn,"Result");if(r==="1/2-1/2")return"draw";if(r==="1-0")return c==="w"?"win":c==="b"?"loss":"";if(r==="0-1")return c==="b"?"win":c==="w"?"loss":"";return""}
  function fromPgn(pgn,names,src){
    const c=sideOf(pgn,names),d=hdr(pgn,"UTCDate")||hdr(pgn,"Date"),t=Date.parse(String(d).replace(/\./g,"-"))||0;
    return{id:"p:"+hash(pgn.replace(/\s+/g," ").slice(0,4000)),site:src||"pgn",pgn:pgn.slice(0,60000),color:c,res:resultFor(pgn,c),opp:c==="w"?hdr(pgn,"Black"):c==="b"?hdr(pgn,"White"):"",tc:hdr(pgn,"TimeControl"),t:t,ana:null};
  }
  /* one analysed game -> its summary (only the player's own moves are in items: g.color is set) */
  function summarise(items,g,color){
    const lk={M:0,S:0,P:0,C:0,T:0},wl={M:0,S:0,P:0,C:0,T:0},ph={opening:{bl:0,mi:0,n:0},middlegame:{bl:0,mi:0,n:0},endgame:{bl:0,mi:0,n:0}};let bl=0,mi=0,ina=0,best=0,good=0;const acc=[],worst=[];
    (items||[]).forEach(it=>{
      if(!it||(color&&it.color!==color))return;
      if(Number.isFinite(+it.acc))acc.push(+it.acc);if(ph[it.phase])ph[it.phase].n++;   /* 9.125.0: how many own moves in each phase: "0 errors" in an endgame that never came is no strength */
      if(it.cls==="blunder")bl++;else if(it.cls==="mistake")mi++;else if(it.cls==="inaccuracy")ina++;else if(it.cls==="best")best++;else good++;
      if(it.cls==="blunder"||it.cls==="mistake"){
        const k=LETTERS[it.k]?it.k:"S";lk[k]+=it.cls==="blunder"?2:1;wl[k]+=Math.max(0,Math.min(100,+it.loss||0));   /* 9.94.0: the win chance given away, for LC126's Elo cost */
        const p=ph[it.phase]||ph.middlegame;if(it.cls==="blunder")p.bl++;else p.mi++;
        worst.push({i:it.i,san:it.san,best:it.bestSan||"",k:k,cls:it.cls,ph:it.phase||"",loss:Math.round(+it.loss||0),fen:g&&g.fens?g.fens[it.i]:"",
          t:it.diag&&it.diag.what?String(it.diag.what).slice(0,260):"",b:it.diag&&it.diag.better?String(it.diag.better).slice(0,160):"",l:it.diag&&it.diag.line?{u:(it.diag.line.refU||[]).slice(0,it.diag.line.refN||4),v:(it.diag.line.bestU||[]).slice(0,it.diag.line.bestN||4)}:null});
      }
    });
    worst.sort((a,b)=>b.loss-a.loss);
    /* 9.112.0 (LC147): the good moments too: Stockfish's own move that instinct would not play (LC103's instinct list, rank 3+, no
       recapture), outside the opening; they go (with the content permission) to Kyenzo's Creator Studio as "good moment" material */
    const top=[];
    try{if(typeof LC103!=="undefined"&&LC103._t&&LC103._t.instinct&&g&&g.fens&&g.moves)(items||[]).forEach(it=>{
      if(!it||it.cls!=="best"||(color&&it.color!==color)||it.phase==="opening"||top.length>=6)return;
      const m=g.moves[it.i];if(!m)return;const u=m.from+m.to+(m.promotion||"");
      const R=LC103._t.instinct(g.fens[it.i],g.moves[it.i-1]||null)||[],ri=R.findIndex(x=>x.uci===u);if(ri<2||R.length<4)return;
      const tg=R[ri].tags||[];if(tg.indexOf("recapture")>=0)return;
      top.push({i:it.i,san:it.san,rank:ri+1,ph:it.phase||"",fen:g.fens[it.i]})})}catch(e){}
    top.sort((a,b)=>b.rank-a.rank);
    let op="";try{op=detectOpening(g.moves.map(m=>m.san),g.headers).name||""}catch(e){op=hdr(g&&g.pgn,"Opening")}
    return{v:1,n:(items||[]).length,lk:lk,wl:wl,bl:bl,mi:mi,in:ina,best:best,good:good,acc:acc.length?Math.round(acc.reduce((s,x)=>s+x,0)/acc.length):null,ph:ph,op:String(op||"").slice(0,60),worst:worst.slice(0,3),top:top.slice(0,2),at:Date.now()};
  }
  /* every analysed game -> the profile */
  function profile(games){
    const done=(games||[]).filter(x=>x&&x.ana&&x.ana.v).sort((a,b)=>(a.t||0)-(b.t||0));
    const P={games:done.length,lk:{M:0,S:0,P:0,C:0,T:0},wl:{M:0,S:0,P:0,C:0,T:0},bl:0,mi:0,in:0,acc:null,ph:{opening:0,middlegame:0,endgame:0},phg:{opening:0,middlegame:0,endgame:0},ops:{},recent:null,older:null,with:{M:0,S:0,P:0,C:0,T:0},half:{a:{M:0,S:0,P:0,C:0,T:0},b:{M:0,S:0,P:0,C:0,T:0}}};
    if(!done.length)return P;
    const accs=[];
    done.forEach((x,i)=>{const a=x.ana,h=i<done.length/2?"a":"b";
      Object.keys(P.lk).forEach(k=>{P.lk[k]+=a.lk[k]||0;if(a.lk[k])P.with[k]++;P.half[h][k]+=a.lk[k]||0;P.wl[k]+=a.wl?(+a.wl[k]||0):(+a.lk[k]||0)*15});
      P.bl+=a.bl||0;P.mi+=a.mi||0;P.in+=a.in||0;if(a.acc!=null)accs.push(a.acc);
      Object.keys(P.ph).forEach(p=>{const q=a.ph&&a.ph[p];if(q)P.ph[p]+=(q.bl||0)*2+(q.mi||0);
        /* the games that really reached this phase (5 own moves in it); older summaries have no count: by the length of the game */
        const e=q&&((q.bl||0)+(q.mi||0))>0;if(e||(q&&q.n!=null?q.n>=5:p==="opening"||(+a.n||0)>=(p==="middlegame"?17:40)))P.phg[p]++});
      const o=a.op||"Other";const r=P.ops[o]||(P.ops[o]={n:0,win:0,loss:0,draw:0,err:0});r.n++;if(x.res)r[x.res]=(r[x.res]||0)+1;r.err+=(a.bl||0)*2+(a.mi||0);
    });
    P.acc=accs.length?Math.round(accs.reduce((s,x)=>s+x,0)/accs.length):null;
    const per=l=>l.length?Math.round(l.reduce((s,x)=>s+(x.ana.bl||0)+(x.ana.mi||0),0)/l.length*10)/10:null;
    const k=Math.min(20,Math.floor(done.length/2));if(k>=3){P.recent=per(done.slice(-k));P.older=per(done.slice(0,done.length-k))}
    return P;
  }
  /* the profile -> what the Working Points should be: [{k, sev, freq, pers, share}] for the letters that really cost games */
  function points(P){
    const tot=Object.keys(P.lk).reduce((s,k)=>s+P.lk[k],0);if(!tot||P.games<3)return[];
    return Object.keys(P.lk).map(k=>{
      const share=P.lk[k]/tot,rate=P.lk[k]/P.games,inGames=P.with[k]/P.games,both=P.half.a[k]>0&&P.half.b[k]>0;
      return{k:k,share:share,sev:rate>=1?3:rate>=.4?2:1,freq:inGames>=.5?3:inGames>=.2?2:1,pers:both&&inGames>=.3?3:both?2:1};
    }).filter(x=>x.share>=.15&&x.k!=="T"||x.k==="T"&&x.share>=.25).sort((a,b)=>b.share-a.share).slice(0,3);
  }

  /* ---------------- fetching ---------------- */
  async function fetchJson(url){const r=await fetch(url);if(!r.ok)throw new Error((url.indexOf("chess.com")>=0?"Chess.com":"Lichess")+" answered HTTP "+r.status);return r.json()}
  async function chesscom(user,months,prog,max){
    const base="https://api.chess.com/pub/player/"+encodeURIComponent(String(user).toLowerCase());
    const a=await fetchJson(base+"/games/archives");let urls=(a.archives||[]).slice();
    if(months>0)urls=urls.slice(-months);
    const out=[];let i=0;
    for(const url of urls.reverse()){
      i++;prog("Chess.com: month "+i+" of "+urls.length+" · "+out.length+" games");
      let g=null;try{g=await fetchJson(url)}catch(e){await sleep(1500);try{g=await fetchJson(url)}catch(x){continue}}
      (g.games||[]).forEach(x=>{
        if(!x||!x.pgn||(x.rules&&x.rules!=="chess"))return;
        const white=String(x.white&&x.white.username||"").toLowerCase()===String(user).toLowerCase(),me=white?x.white:x.black,op=white?x.black:x.white;
        const draw=["agreed","repetition","stalemate","insufficient","50move","timevsinsufficient"].indexOf(me&&me.result)>=0;
        out.push({id:"cc:"+(x.uuid||hash(x.url||x.pgn.slice(0,400))),site:"chesscom",pgn:x.pgn.slice(0,60000),color:white?"w":"b",res:me&&me.result==="win"?"win":draw?"draw":"loss",opp:op&&op.username||"",oppR:op&&op.rating||null,tc:x.time_class||"",t:(x.end_time||0)*1e3,ana:null});
      });
      await sleep(120);
      if(max&&out.length>=max)break;   /* 9.94.0: "Make my framework" stops at the last 200 games */
    }
    return out;
  }
  async function lichess(user,max,prog){
    const url="https://lichess.org/api/games/user/"+encodeURIComponent(user)+"?max="+max+"&pgnInJson=true&clocks=true&opening=true";
    const r=await fetch(url,{headers:{Accept:"application/x-ndjson"}});
    if(!r.ok)throw new Error("Lichess answered HTTP "+r.status);
    const out=[],me=String(user).toLowerCase();let buf="";
    const take=line=>{line=line.trim();if(!line)return;try{
      const x=JSON.parse(line),w=x.players&&x.players.white,b=x.players&&x.players.black;if(!x.pgn||x.variant&&x.variant!=="standard")return;
      const white=String(w&&w.user&&w.user.name||"").toLowerCase()===me,op=white?b:w;
      out.push({id:"li:"+x.id,site:"lichess",pgn:x.pgn.slice(0,60000),color:white?"w":"b",res:!x.winner?"draw":((x.winner==="white")===white?"win":"loss"),opp:op&&op.user&&op.user.name||"Anonymous",oppR:op&&op.rating||null,tc:x.speed||"",t:x.createdAt||0,ana:null});
    }catch(e){}};
    if(r.body&&r.body.getReader){
      const rd2=r.body.getReader(),dec=new TextDecoder();
      for(;;){const {done,value}=await rd2.read();if(done)break;buf+=dec.decode(value,{stream:true});const ls=buf.split("\n");buf=ls.pop();ls.forEach(take);prog("Lichess: "+out.length+" games")}
      take(buf);
    }else (await r.text()).split("\n").forEach(take);
    return out;
  }
  function names(){
    const n=[];try{const a=Elo.acct("chesscom");if(a&&a.user)n.push(a.user)}catch(e){}try{const a=Elo.acct("lichess");if(a&&a.user)n.push(a.user)}catch(e){}
    try{const p=App.profile||{};n.push(p.chess_com_username,p.lichess_username,p.name)}catch(e){}
    try{const h=LC79T.handles();n.push(h.cc,h.li)}catch(e){}
    return n.filter(Boolean);
  }
  function linked(){
    const o={cc:"",li:""};
    try{const a=Elo.acct("chesscom");if(a&&a.user)o.cc=a.user}catch(e){}try{const a=Elo.acct("lichess");if(a&&a.user)o.li=a.user}catch(e){}
    try{const p=App.profile||{};o.cc=o.cc||p.chess_com_username||"";o.li=o.li||p.lichess_username||""}catch(e){}
    return o;
  }
  /* add games we do not have yet; keep the analysis of the ones we have */
  async function addGames(list){
    if(!list.length)return 0;
    const have=new Set((await all()).map(x=>x.id)),fresh=list.filter(x=>x&&x.id&&!have.has(x.id));
    for(let i=0;i<fresh.length;i+=200)await putMany(fresh.slice(i,i+200));
    return fresh.length;
  }

  /* ---------------- the background analysis ---------------- */
  let running=false,stopNow=false,cur="",lastApply=0;
  /* 9.133.0: the finger comes first. Between two positions the background analysis rests while somebody swipes or taps (and a moment after), and on a phone
     it takes a short breath every time: Kyenzo's phone stuttered while 100 games were read. The game goes on where it was. */
  let hand=0;const phone=()=>{try{return matchMedia("(pointer:coarse)").matches}catch(e){return false}};
  async function soft(){for(let i=0;i<40&&!stopNow&&Date.now()-hand<900;i++)await sleep(200);if(phone())await sleep(60)}
  const handOn=()=>["touchstart","touchmove","wheel","scroll","keydown"].forEach(n=>D.addEventListener(n,()=>{hand=Date.now()},{passive:true,capture:true}));
  function busy(){
    try{if(D.hidden)return true}catch(e){}
    try{if(window.__lc42Busy)return true}catch(e){}   /* 9.109.0: the first review (LC42) has the engine to itself: no "superseded" */
    try{if(window.__lc119Rush)return false}catch(e){}  /* 9.109.0: the first 10 games of the schedule (LC140) run during the tour and the puzzles */
    try{if(window.__lc58&&window.__lc58.running)return true}catch(e){}
    try{if(typeof LC58!=="undefined"&&LC58.busy&&LC58.busy())return true}catch(e){}
    return false;
  }
  async function counts(){const g=await all(),out=g.filter(x=>x.ana&&x.ana.skip==="fast").length;return{out:out,total:g.length-out,done:g.filter(x=>x.ana&&x.ana.v).length,todo:g.filter(x=>!(x.ana&&(x.ana.v||x.ana.skip))),all:g}}
  async function run(){
    if(running)return;running=true;stopNow=false;
    try{
      for(;;){
        if(stopNow||st().paused)break;
        const c=await counts();put({done:c.done,total:c.total,out:c.out});
        const x=c.todo.sort((a,b)=>(b.t||0)-(a.t||0))[0];if(!x)break;
        while(busy()&&!stopNow){cur="waiting";paint();await sleep(3000)}
        if(stopNow||st().paused)break;
        if(typeof LC192!=="undefined"&&LC192.skipFast(x,c.all)){x.ana={skip:"fast"};await putMany([x]);continue}   /* 9.138.0: under 2000 the coach reads the slower games */
        cur=x.id;paint();
        let items=null,g=null,tries=0;
        try{
          if(!(await Engine.load()))throw new Error("engine");
          g=LC80.scan.parseGame(x.pgn);
          if(g){
            g.color=x.color||g.color||"";g.soft=soft;
            if(!g.color){x.ana={skip:"side"};await putMany([x]);continue}
            for(;;){
              try{items=await LC80.scan.analyseGame(g,(i,n)=>{progStep=Math.round(i/n*100);paintPill()},()=>stopNow||busy());break}
              catch(e){const m=String(e&&e.message);if(/cancelled|superseded|busy/.test(m)&&tries++<60&&!stopNow){await sleep(2500);while(busy()&&!stopNow)await sleep(2500);continue}throw e}
            }
          }
        }catch(e){if(/engine/.test(String(e&&e.message))){put({err:"Stockfish could not start. Reload the app and try again."});break}if(stopNow)break;items=null}
        if(stopNow)break;
        x.ana=g&&items?summarise(items,g,g.color):{skip:"parse"};
        await putMany([x]);
        if(g&&items){try{mistakes(g,items)}catch(e){}}
        try{window.dispatchEvent(new CustomEvent("lc119-game",{detail:{x:x}}))}catch(e){}   /* 9.94.0: LC126's note after every new game */
        const n2=await counts();put({done:n2.done,total:n2.total,out:n2.out,err:""});
        /* 9.94.0: a new game (last 14 days) updates the Working Points at once; a bulk import every 10 games */
        if(n2.done-st().applied>=10||!n2.todo.length||Date.now()-(+x.t||0)<14*864e5)await apply(false);
        await sleep(150);
      }
    }catch(e){console.error("lc119 run",e)}
    finally{running=false;cur="";progStep=0;paint();paintPill()}
  }
  let progStep=0;
  /* the player's own mistakes into "My mistakes" (the MistakeLog trains them) */
  function mistakes(g,items){
    if(typeof MistakeLog==="undefined"||!MistakeLog.addReview)return;
    const A={moves:g.moves,fens:g.fens,headers:g.headers,user:g.color,start:g.fens[0],review:{items:items.filter(it=>it.color===g.color)}};
    try{A.opening=detectOpening(g.moves.map(m=>m.san),g.headers)}catch(e){}
    MistakeLog.addReview(A);
  }
  /* the Working Points follow the profile */
  async function apply(loud){
    const games=await all(),P=profile(games),want=points(P);
    put({applied:P.games});
    if(!want.length||typeof Framework==="undefined")return{changed:[],P:P};
    const changed=[];
    for(const w of want){
      try{
        let p=Framework.active().filter(x=>x.cat===w.k&&x.src==="coach")[0];
        if(!p&&Framework.canAdd())p=Framework.coachAdd(w.k==="T"?"time":w.k,null,{sev:w.sev,freq:w.freq,pers:w.pers});
        if(p&&p.id){if(p.sev!==w.sev||p.freq!==w.freq||p.pers!==w.pers)Framework.update(p.id,{sev:w.sev,freq:w.freq,pers:w.pers});changed.push(w.k)}
      }catch(e){}
    }
    if(changed.length&&(loud||Date.now()-lastApply>3600e3)){lastApply=Date.now();if(loud||!Q(".sheet-wrap")&&route()!=="dm"&&!(typeof LC186!=="undefined"&&LC186.quiet()))say("Your Working Points now follow "+P.games+" analysed games. Biggest leak: "+LETTERS[want[0].k]+" ("+want[0].k+").","good")}
    return{changed:changed,P:P};
  }
  /* new games of the linked account, every 6 hours, analysed like the rest */
  async function autoSync(force){
    const s=st();if(!s.auto&&!force)return;
    if(!force&&Date.now()-(+s.lastSync||0)<SYNC_EVERY)return;
    const L=linked();if(!L.cc&&!L.li)return;
    put({lastSync:Date.now()});
    let got=[];
    try{if(L.cc)got=got.concat(await chesscom(L.cc,1,()=>{}))}catch(e){}
    try{if(L.li)got=got.concat(await lichess(L.li,SYNC_N,()=>{}))}catch(e){}
    got.sort((a,b)=>(b.t||0)-(a.t||0));
    const n=await addGames(got.slice(0,SYNC_N*2));
    if(n||!running)run();
  }

  /* ---------------- the page ---------------- */
  let importing=false,impMsg="";
  function pageHTML(){
    const s=st(),L=linked(),pct=s.total?Math.round(s.done/s.total*100):0;
    return'<section class="section lc119" data-lc119>'
      +'<header class="page-head"><h1>'+ic("cloud-arrow-down")+' Import All Games &amp; Analyze</h1><p class="muted">All your games in, every move analysed by Stockfish on your device, and your MSPC framework, Working Points and training plan built from what really happens in your games.</p></header>'
      +'<div class="panel pad lc119-src"><h2>1. Your games</h2>'
      +'<div class="lc119-grid"><label><span>Chess.com username</span><input type="text" data-lc119-f="cc" value="'+E(L.cc)+'" placeholder="Chess.com name" autocomplete="off" spellcheck="false"></label>'
      +'<label><span>Lichess username</span><input type="text" data-lc119-f="li" value="'+E(L.li)+'" placeholder="Lichess name" autocomplete="off" spellcheck="false"></label>'
      +'<label><span>How far back</span><select data-lc119-f="range"><option value="3">Last 3 months</option><option value="12" selected>Last 12 months</option><option value="0">Everything</option></select></label></div>'
      +'<div class="btn-row"><button type="button" class="btn btn-primary" data-lc119="import"'+(importing?" disabled":"")+'>'+ic("bolt")+' Import All Games &amp; Analyze</button>'
      +'<button type="button" class="btn btn-ghost" data-lc119="vault">'+ic("box-archive")+' Games from my Game Vault</button></div>'
      +'<details class="lc119-pgn"><summary>Or paste PGN / upload a .pgn file</summary><textarea data-lc119-f="pgn" rows="5" placeholder="Paste one or many games (PGN)"></textarea><div class="btn-row"><label class="btn btn-ghost btn-sm lc119-file">'+ic("file-import")+' Choose a .pgn file<input type="file" accept=".pgn,.txt,application/x-chess-pgn,text/plain" data-lc119-f="file" hidden></label><button type="button" class="btn btn-primary btn-sm" data-lc119="pgn">Import these games</button></div></details>'
      +'<p class="small muted" data-lc119-imp aria-live="polite">'+E(impMsg)+'</p></div>'
      +'<div class="panel pad lc119-prog"><h2>2. Analysis'+(running&&cur!=="waiting"?' <span class="lc119-live">running</span>':s.paused?' <span class="lc119-pause">paused</span>':'')+'</h2>'
      +'<div class="lc119-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+pct+'"><span style="width:'+pct+'%"></span></div>'
      +'<p><b data-lc119-count>'+s.done+' of '+s.total+'</b> games analysed'+(running?(cur==="waiting"?" · waiting while you train":" · game "+(progStep?progStep+"%":"starting")):"")+'.</p>'+(+s.out>0&&typeof LC192!=="undefined"?'<p class="small muted">'+E(LC192.outText(+s.out))+"</p>":"")
      +(s.err?'<p class="form-msg is-bad">'+E(s.err)+'</p>':'')
      +'<div class="btn-row">'+(s.paused?'<button type="button" class="btn btn-primary btn-sm" data-lc119="resume">Resume</button>':'<button type="button" class="btn btn-ghost btn-sm" data-lc119="pause">Pause</button>')
      +'<button type="button" class="btn btn-ghost btn-sm" data-lc119="sync">'+ic("rotate")+' Check for new games now</button></div>'
      +'<label class="switch-row"><span>Analyse new games automatically (every 6 hours, while the app is open)</span><input type="checkbox" data-lc119-f="auto"'+(s.auto?" checked":"")+'></label>'
      +'<p class="small muted">Stockfish runs on this device, so the analysis pauses while you train and continues when you stop. Close the app and it continues next time.</p></div>'
      +'<div data-lc119-res></div>'
      +'<p class="small muted"><button type="button" class="btn btn-quiet btn-sm" data-lc119="clear">Delete the imported games from this device</button></p>'
      +'</section>';
  }
  function bar(v,max,cls){const p=max?Math.round(v/max*100):0;return'<span class="lc119-mini '+(cls||"")+'"><span style="width:'+p+'%"></span></span>'}
  function resultsHTML(P,want){
    if(P.games<3)return'<div class="panel pad"><h2>3. Your MSPC profile</h2><p class="muted">Your profile appears after 3 analysed games.</p></div>';
    const tot=Object.keys(P.lk).reduce((s,k)=>s+P.lk[k],0)||1,maxL=Math.max.apply(null,Object.values(P.lk))||1;
    const ops=Object.keys(P.ops).map(k=>Object.assign({name:k},P.ops[k])).filter(o=>o.n>=3).sort((a,b)=>b.err/b.n-a.err/a.n).slice(0,5);
    const phMax=Math.max(P.ph.opening,P.ph.middlegame,P.ph.endgame)||1;
    const trend=P.recent!=null&&P.older!=null?(P.recent<P.older?'<p class="lc119-good">'+ic("arrow-trend-down")+' Your recent games have fewer mistakes: '+P.recent+' per game, was '+P.older+'.</p>':P.recent>P.older?'<p class="lc119-bad">'+ic("arrow-trend-up")+' Your recent games have more mistakes: '+P.recent+' per game, was '+P.older+'.</p>':'<p>'+P.recent+' mistakes per game, recent and older games alike.</p>'):"";
    return'<div class="panel pad lc119-res"><h2>3. Your MSPC profile · '+P.games+' games</h2>'
      +'<div class="lc119-kpi"><div><b>'+(P.acc!=null?P.acc+"%":"–")+'</b><span>Accuracy</span></div><div><b>'+Math.round((P.bl/P.games)*10)/10+'</b><span>Blunders per game</span></div><div><b>'+Math.round((P.mi/P.games)*10)/10+'</b><span>Mistakes per game</span></div></div>'
      +trend
      +'<h3>Where your points go (MSPC)</h3><ul class="lc119-ls">'+Object.keys(P.lk).filter(k=>P.lk[k]).sort((a,b)=>P.lk[b]-P.lk[a]).map(k=>'<li><b>'+k+'</b><span>'+E(LETTERS[k])+'</span>'+bar(P.lk[k],maxL,"k-"+k)+'<em>'+Math.round(P.lk[k]/tot*100)+'%</em></li>').join("")+'</ul>'
      +'<h3>By phase</h3><ul class="lc119-ls">'+["opening","middlegame","endgame"].map(p=>'<li><b></b><span>'+(p==="opening"?"Opening":p==="middlegame"?"Middlegame":"Endgame")+'</span>'+bar(P.ph[p],phMax,"")+'<em>'+P.ph[p]+'</em></li>').join("")+'</ul>'
      +(ops.length?'<h3>Openings that cost you most</h3><ul class="lc119-ops">'+ops.map(o=>'<li><b>'+E(o.name)+'</b><span>'+o.n+' games · '+(o.win||0)+' W / '+(o.draw||0)+' D / '+(o.loss||0)+' L · '+Math.round(o.err/o.n*10)/10+' error points per game</span></li>').join("")+'</ul>':'')
      +'<h3>Your Working Points</h3>'+(want.length?'<ul class="lc119-ops">'+want.map(w=>'<li><b>'+w.k+' · '+E(LETTERS[w.k])+'</b><span>'+Math.round(w.share*100)+'% of your mistakes · severity '+w.sev+', frequency '+w.freq+', persistence '+w.pers+'</span></li>').join("")+'</ul><p class="small muted">These are set in your MSPC framework (the scores come from your games), and your training calendar follows them.</p>':'<p class="muted small">No single MSPC step stands out yet.</p>')
      +'<div class="btn-row"><a class="btn btn-primary btn-sm" href="#my-mistakes">'+ic("crosshairs")+' Train my mistakes</a><a class="btn btn-ghost btn-sm" href="#system">'+ic("diagram-project")+' Open my MSPC system</a><a class="btn btn-ghost btn-sm" href="#calendar">'+ic("calendar")+' My training schedule</a><a class="btn btn-ghost btn-sm" href="#think">'+ic("brain")+' MSPC trainer</a></div></div>';
  }
  async function paintResults(){
    const host=Q("[data-lc119-res]");if(!host)return;
    const P=profile(await all());host.innerHTML=resultsHTML(P,points(P));
  }
  let pt=0;
  function paint(){
    if(pt)return;pt=setTimeout(()=>{pt=0;
      const v=Q("[data-lc119]");if(v&&route()===ROUTE){
        const s=st(),pct=s.total?Math.round(s.done/s.total*100):0,b=Q(".lc119-bar span",v),c=Q("[data-lc119-count]",v);
        if(b)b.style.width=pct+"%";if(c)c.textContent=s.done+" of "+s.total;
        const pr=Q(".lc119-prog",v);if(pr){const t=D.createElement("div");t.innerHTML=pageHTML();const np=Q(".lc119-prog",t);if(np&&pr.innerHTML!==np.innerHTML)pr.innerHTML=np.innerHTML}
      }
      paintPill();
    },250);
  }
  /* a small pill on other pages while the analysis runs */
  function paintPill(){
    let p=Q("#lc119-pill");const s=st(),show=running&&cur&&cur!=="waiting"&&route()!==ROUTE&&s.total>0;
    if(!show){if(p)p.remove();return}
    if(!p){p=D.createElement("a");p.id="lc119-pill";p.href="#"+ROUTE;p.className="lc119-pill";D.body.appendChild(p)}
    const t="Reading your games: "+s.done+" / "+s.total+" · you can go on";if(p.textContent!==t)p.textContent=t;
  }
  async function doImport(view){
    if(importing)return;
    const f=k=>Q('[data-lc119-f="'+k+'"]',view),cc=String(f("cc").value||"").trim(),li=String(f("li").value||"").trim(),months=+f("range").value||0;
    if(!cc&&!li){say("Type your Chess.com or Lichess username first.","bad");return}
    if(cc&&!/^[A-Za-z0-9_-]{2,30}$/.test(cc)||li&&!/^[A-Za-z0-9_-]{2,30}$/.test(li)){say("That username has characters Chess.com and Lichess do not use.","bad");return}
    importing=true;const msg=t=>{impMsg=t;const el=Q("[data-lc119-imp]");if(el)el.textContent=t};
    const btn=Q('[data-lc119="import"]',view);if(btn)btn.disabled=true;
    let got=[],errs=[];
    try{if(cc)got=got.concat(await chesscom(cc,months,msg))}catch(e){errs.push("Chess.com: "+(e&&e.message||e))}
    try{if(li)got=got.concat(await lichess(li,months===3?300:months===12?1200:LI_MAX,msg))}catch(e){errs.push("Lichess: "+(e&&e.message||e))}
    const n=await addGames(got);importing=false;if(btn)btn.disabled=false;
    msg((got.length?"Found "+got.length+" games, "+n+" new. ":"No games found. ")+(errs.length?errs.join(" · "):"")+(n?" The analysis runs in the background.":""));
    put({paused:false});run();paintResults();
    try{Telemetry.log({e:"q",x:"lc119-import"})}catch(e){}
  }
  async function doPgn(view,text){
    const parts=splitPgn(text);if(!parts.length){say("No games found in that PGN.","bad");return}
    const nm=names(),list=parts.map(p=>fromPgn(p,nm,"pgn"));
    const noSide=list.filter(x=>!x.color).length,n=await addGames(list);
    impMsg="Read "+parts.length+" games, "+n+" new."+(noSide?" "+noSide+" of them do not show your name as White or Black: add your Chess.com / Lichess name above so the app knows your side (those are skipped).":"");
    const el=Q("[data-lc119-imp]",view);if(el)el.textContent=impMsg;
    put({paused:false});run();paintResults();
  }
  async function doVault(view){
    let items=[];try{items=Vault.items().filter(x=>x&&x.type==="game"&&x.pgn)}catch(e){items=[]}
    if(!items.length){say("Your Game Vault has no games yet.");return}
    const nm=names(),list=items.map(x=>{const g=fromPgn(x.pgn,nm,"vault");if(!g.color&&(x.color==="w"||x.color==="b"))g.color=x.color;if(!g.color&&(x.side==="w"||x.side==="b"))g.color=x.side;return g});
    const n=await addGames(list);impMsg="Game Vault: "+items.length+" games, "+n+" new.";const el=Q("[data-lc119-imp]",view);if(el)el.textContent=impMsg;
    put({paused:false});run();paintResults();
  }
  function mount(view){
    view.innerHTML=pageHTML();paintResults();
    const onClick=async e=>{
      const b=e.target.closest&&e.target.closest("[data-lc119]");if(!b)return;e.preventDefault();const a=b.getAttribute("data-lc119");
      if(a==="import")doImport(view);
      else if(a==="pgn"){const t=Q('[data-lc119-f="pgn"]',view);doPgn(view,t&&t.value)}
      else if(a==="vault")doVault(view);
      else if(a==="pause"){stopNow=true;put({paused:true})}
      else if(a==="resume"){put({paused:false});run()}
      else if(a==="sync"){say("Checking for new games…");await autoSync(true);paintResults()}
      else if(a==="clear"){if(!b.__sure){b.__sure=1;b.textContent="Tap again to delete every imported game from this device";return}stopNow=true;await clearAll();put({done:0,total:0,applied:0});view.innerHTML=pageHTML();paintResults()}
    };
    const onChange=async e=>{
      const t=e.target;if(!t||!t.matches)return;
      if(t.matches('[data-lc119-f="auto"]'))put({auto:t.checked});
      if(t.matches('[data-lc119-f="file"]')&&t.files&&t.files[0]){const f=t.files[0];if(f.size>60e6){say("That file is over 60 MB. Split it into smaller files.","bad");return}doPgn(view,await f.text());t.value=""}
    };
    view.addEventListener("click",onClick);view.addEventListener("change",onChange);
    const iv=setInterval(()=>{if(running)paintResults()},20000);
    return()=>{view.removeEventListener("click",onClick);view.removeEventListener("change",onChange);clearInterval(iv)};
  }
  /* the button on Trim's library card and on the MSPC system page */
  function addButtons(r){
    try{
      if(r==="trim"){const lib=Q("#lc39-lib");if(lib&&!Q("[data-lc119-btn]",lib)){const a=D.createElement("a");a.href="#"+ROUTE;a.className="btn btn-gold btn-sm";a.setAttribute("data-lc119-btn","");a.innerHTML=ic("cloud-arrow-down")+" Import All Games &amp; Analyze";const row=Q(".btn-row",lib)||lib;row.appendChild(a)}}
      if(r==="system"||r==="ratings"){const v=Q("#view");if(v&&!Q("[data-lc119-card]",v)){const c=D.createElement("section");c.className="panel pad lc119-card";c.setAttribute("data-lc119-card","");c.innerHTML='<b>'+ic("cloud-arrow-down")+' Build your framework from ALL your games</b><p class="small muted">Import every game from Chess.com or Lichess. Each one is analysed in the background and your Working Points follow the real numbers.</p><a class="btn btn-primary btn-sm" href="#'+ROUTE+'">Import All Games &amp; Analyze</a>';const h=Q(".page-head",v);if(h&&h.nextSibling)h.parentNode.insertBefore(c,h.nextSibling);else v.prepend(c)}}
    }catch(e){}
  }
  function css(){
    if(Q("#lc119-css"))return;const s=D.createElement("style");s.id="lc119-css";
    s.textContent=".lc119 h2{font-size:17px;margin:0 0 8px}.lc119 h3{font-size:15px;margin:14px 0 6px}.lc119 .panel{margin-bottom:12px}.lc119-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;margin-bottom:10px}.lc119-grid label{display:grid;gap:4px;font-size:13px;color:#94a3b8}.lc119-grid input,.lc119-grid select,.lc119 textarea{font-size:16px;min-height:44px;width:100%;border-radius:10px;border:1px solid #334155;background:#0f172a;color:#e2e8f0;padding:8px 10px}.lc119-pgn{margin-top:10px}.lc119-pgn summary{cursor:pointer;min-height:44px;display:flex;align-items:center}.lc119-file{position:relative;overflow:hidden}.lc119-bar{height:10px;border-radius:999px;background:#0f172a;border:1px solid #334155;overflow:hidden;margin:6px 0}.lc119-bar span{display:block;height:100%;background:#38bdf8;transition:width .4s}.lc119-live{font-size:12px;color:#4ade80;border:1px solid #166534;border-radius:999px;padding:1px 8px;margin-left:6px}.lc119-pause{font-size:12px;color:#fbbf24;border:1px solid #92400e;border-radius:999px;padding:1px 8px;margin-left:6px}.lc119-kpi{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:8px 0}.lc119-kpi div{background:#0f172a;border:1px solid #334155;border-radius:10px;padding:8px;text-align:center}.lc119-kpi b{display:block;font-size:20px;color:#38bdf8}.lc119-kpi span{font-size:12px;color:#94a3b8}.lc119-ls{list-style:none;margin:0;padding:0;display:grid;gap:6px}.lc119-ls li{display:grid;grid-template-columns:22px 100px 1fr 46px;align-items:center;gap:8px;font-size:14px}.lc119-ls em{font-style:normal;text-align:right;color:#94a3b8}.lc119-mini{display:block;height:8px;border-radius:999px;background:#0f172a;overflow:hidden}.lc119-mini span{display:block;height:100%;background:#38bdf8}.lc119-mini.k-M span{background:#f87171}.lc119-mini.k-S span{background:#fbbf24}.lc119-mini.k-P span{background:#a78bfa}.lc119-mini.k-C span{background:#4ade80}.lc119-ops{list-style:none;margin:0;padding:0;display:grid;gap:6px}.lc119-ops li{display:grid;gap:2px;padding:8px 10px;border-radius:10px;background:#0f172a;border:1px solid #1e293b}.lc119-ops span{font-size:13px;color:#94a3b8}.lc119-good{color:#4ade80}.lc119-bad{color:#f87171}html.lc129-dmr #lc119-pill,body:has(.sheet-wrap) #lc119-pill{display:none}.lc119-pill{position:fixed;left:10px;bottom:10px;z-index:60;padding:8px 12px;border-radius:999px;background:#1e293b;border:1px solid #38bdf8;color:#e2e8f0;font-size:13px;text-decoration:none;box-shadow:0 6px 18px rgba(0,0,0,.4);max-width:70vw;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.lc119-card{display:grid;gap:6px;margin-bottom:12px}.lc119 .btn,.lc119-card .btn{min-height:44px}@media(max-width:420px){.lc119-ls li{grid-template-columns:20px 84px 1fr 40px}}";
    D.head.appendChild(s);
  }
  function init(){
    try{
      css();
      if(typeof MOUNT!=="undefined"){MOUNT[ROUTE]=mount;try{DOC_TITLES[ROUTE]="Import All Games & Analyze";ROUTE_TITLES[ROUTE]="Import All Games & Analyze"}catch(e){}}
      try{const lv=LC26.levels,o=lv.minLevel;if(lv&&!lv.__lc119){lv.__lc119=1;lv.minLevel=r=>r===ROUTE?1:o(r)}}catch(e){}
      try{if(typeof PM_ITEMS!=="undefined"&&!PM_ITEMS.some(x=>x[0]==="#"+ROUTE)){const i=PM_ITEMS.findIndex(x=>x[0]==="#ratings");PM_ITEMS.splice(i>=0?i+1:PM_ITEMS.length,0,["#"+ROUTE,"cloud-arrow-down","Import All Games & Analyze"])}}catch(e){}
      handOn();
      D.addEventListener("visibilitychange",()=>{if(!D.hidden){setTimeout(()=>{autoSync(false).catch(()=>{});if(!running&&!st().paused)run()},5000)}});
      setTimeout(()=>{if(!st().paused)run();autoSync(false).catch(()=>{})},15000);
    }catch(e){console.error("lc119",e)}
  }
  function afterRender(r){try{addButtons(r);paintPill();[400,1500,3500].forEach(ms=>setTimeout(()=>{try{if(route()===r)addButtons(r)}catch(e){}},ms))}catch(e){}}
  return{init:init,afterRender:afterRender,mount:mount,run:run,autoSync:autoSync,apply:apply,version:VERSION,
    _t:{rev:()=>REV,splitPgn:splitPgn,sideOf:sideOf,fromPgn:fromPgn,summarise:summarise,profile:profile,points:points,hash:hash,all:all,addGames:addGames,clearAll:clearAll,st:st,put:put,chesscom:chesscom,lichess:lichess,stop:()=>{stopNow=true}}};
})();
/*@@end lc119*/
