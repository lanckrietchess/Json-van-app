/*@@module lc125*/
const LC125=(()=>{
  "use strict";
  /* LC125 (build 9.93.0): Kids mode, the parents' product (landing page /kids, Stripe route "kids", a tier-1 licence with flags.kids).
     #kids is a simple full-screen world for a child: (1) Learn the rules (12 lessons), (2) The basics (6 principles), (3) Puzzles
     (mate in one, win the free piece), (4) Play the bot (100 to 500 Elo). The content is data/kids.json (tools/kids_build.py: every
     board task, solution and puzzle is checked with python-chess there). The board is our own (chess.js 0.10.3 rules, the app's
     piece pictures), big squares, tap a piece then a square. The bot is a small JavaScript player per level (random → takes free
     pieces → avoids hanging pieces → sees mate in one and replies → looks two moves deep), never Stockfish, so a child can beat it.
     Progress lives on the device (lc125) and, when signed in, in kids_progress (kids_save: the server merges, clamps and decides the
     milestone); active minutes are counted while the page is visible and touched. Grown-ups (a small sum as the gate): the child's name,
     the parent's e-mail and the weekly report switch (the kids-mail function mails it every Sunday), this week's numbers, the plan,
     the 500 Elo milestone with its Pro code, "Kids mode as the start screen", and the way to the full app (step by step: the full
     app starts with only its core features, LC110) and back (a small "Kids mode" pill). Free without the Kids plan: the first 3 rules,
     10 puzzles and the 100 bot. Owner: #kids-admin (kids_admin: every child, the subscriptions, the mails; a test mail).
     Suite: python tests/run.py r993; unit: node tests/kids_unit.test.js; SQL: python3 tests/lc125_sql.test.py. */
  const VERSION="9.95.0",ROUTE="kids",AROUTE="kids-admin";
  const D=document,Q=(s,r)=>(r||D).querySelector(s),QA=(s,r)=>Array.from((r||D).querySelectorAll(s));
  const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const ic=n=>{try{return icon(n)}catch(e){return""}};
  const say=(m,k)=>{try{toast(m,k||"")}catch(e){}};
  const ls={get:(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
  const FREE={rules:3,puzzles:10,bot:100};
  const LEVELS=[100,200,300,400,500];

  /* ---------------- pure: the bot (tested) ---------------- */
  const PV={p:1,n:3,b:3,r:5,q:9,k:0};
  function material(g,side){let s=0;g.board().forEach(r=>r.forEach(x=>{if(x)s+=(x.color===side?1:-1)*PV[x.type]}));return s}
  /* can the piece that just moved to `sq` be taken for free (or by something cheaper)? */
  function hangs(g,sq){
    const mv=g.moves({verbose:true}).filter(m=>m.to===sq&&m.captured);if(!mv.length)return 0;
    const p=g.get(sq);if(!p)return 0;
    let worst=0;mv.forEach(m=>{const att=PV[m.piece]||0;g.move(m);const back=g.moves({verbose:true}).some(x=>x.to===sq);g.undo();const loss=back?Math.max(0,PV[p.type]-att):PV[p.type];if(loss>worst)worst=loss});
    return worst;
  }
  function centre(m){return["d4","e4","d5","e5"].indexOf(m.to)>=0?0.3:["c3","d3","e3","f3","c6","d6","e6","f6","c4","f4","c5","f5"].indexOf(m.to)>=0?0.1:0}
  /* the bot's move for a level: rnd = a function returning [0, 1) (tests pass a fixed one) */
  function botMove(fen,level,rnd){
    rnd=rnd||Math.random;const g=new Chess(fen),me=g.turn(),ms=g.moves({verbose:true});if(!ms.length)return null;
    const pick=a=>a[Math.floor(rnd()*a.length)];
    if(level<=100){const caps=ms.filter(m=>m.captured&&PV[m.captured]>=5);return(caps.length&&rnd()<0.3?pick(caps):pick(ms))}
    if(level<=200){const caps=ms.filter(m=>m.captured).sort((a,b)=>PV[b.captured]-PV[a.captured]);return caps.length&&rnd()<0.85?caps[0]:pick(ms)}
    const score=m=>{
      g.move(m);let s=0;
      if(g.in_checkmate()){g.undo();return 1000}
      if(g.in_draw()||g.in_stalemate())s-=material(g,me)>0?5:0;
      s+=material(g,me);
      if(level>=300)s-=hangs(g,m.to)*0.95;
      if(level>=400){
        /* their best answer: a mate in one, or the biggest capture */
        let worst=0;const rep=g.moves({verbose:true});
        for(const r of rep){g.move(r);if(g.in_checkmate()){worst=999}else if(r.captured){const v=PV[r.captured]-(level>=500?hangs(g,r.to)*0.9:0);if(v>worst)worst=v}g.undo();if(worst>=999)break}
        s-=worst;
        if(g.in_check())s+=0.2;
      }
      if(level>=500){s+=centre(m);if(/[nb]/.test(m.piece)&&/[18]/.test(m.from))s+=0.25;if(m.flags.indexOf("k")>=0||m.flags.indexOf("q")>=0)s+=0.4;if(m.piece==="q"&&g.history().length<10)s-=0.3}
      g.undo();return s;
    };
    const noise=level>=500?0.15:level>=400?0.35:0.6;
    let best=null,bs=-1e9;ms.forEach(m=>{const s=score(m)+rnd()*noise;if(s>bs){bs=s;best=m}});
    /* a weaker level sometimes plays a plain move */
    if(level<=300&&rnd()<0.18)return pick(ms);
    return best;
  }
  /* the milestone rule, the same as the server's _kids_milestone_ok (pure, tested) */
  function milestoneOk(st,data){
    const d=(st&&st.done)||[],rules=((data&&data.rules)||[]).length||12,basics=((data&&data.basics)||[]).length||6;
    const r=d.filter(x=>/^r-/.test(x)).length,b=d.filter(x=>/^b-/.test(x)).length;
    const g=(((st||{}).bot||{}).games||[]).filter(x=>+x.lv>=500).slice(-5),w=g.filter(x=>x.res==="win").length;
    return r>=rules&&b>=basics&&w>=3;
  }
  /* a level is open when the one below was beaten once (100 is always open) */
  function levelOpen(st,lv){if(lv<=100)return true;return(((st||{}).bot||{}).games||[]).some(x=>+x.lv===lv-100&&x.res==="win")}
  /* the parental gate: a small sum (pure) */
  function gateSum(rnd){rnd=rnd||Math.random;const a=3+Math.floor(rnd()*7),b=4+Math.floor(rnd()*6);return{q:a+" × "+b,a:a*b}}

  /* ---------------- state ---------------- */
  const K="lc125";
  const blank=()=>({v:1,done:[],puzzles:0,puzzle_ids:[],bot:{level:100,games:[],total:0},mins:{},start:false,name:"",rew:{on:true,cap:60,per_lesson:15,per_puzzle:3,apps:[],earned:{}}});
  function st(){const s=ls.get(K,null);const b=blank();if(!s||typeof s!=="object")return b;return Object.assign(b,s,{bot:Object.assign(b.bot,s.bot||{}),rew:Object.assign(b.rew,s.rew||{})})}
  function save(s){ls.set(K,s);queueSync()}
  /* 9.95.0 (LC130): reward time. A finished lesson / a solved puzzle earns minutes for the apps the parent picked, up to the daily cap.
     The web app cannot unlock another app: the parent gives the minutes in Family Link / Screen Time and taps "Given" (kids_reward_give). */
  const today=()=>{const d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};
  function earnFor(rew,kind,day){rew=rew||{};if(rew.on===false)return 0;const per=kind==="lesson"?(+rew.per_lesson||0):(+rew.per_puzzle||0),cap=Math.max(0,+rew.cap||0),had=+((rew.earned||{})[day])||0;return Math.max(0,Math.min(per,cap-had))}
  function earn(kind){
    const x=st(),d=today(),n=earnFor(x.rew,kind,d);if(!n)return 0;
    x.rew.earned=Object.assign({},x.rew.earned);x.rew.earned[d]=(+x.rew.earned[d]||0)+n;
    Object.keys(x.rew.earned).forEach(k=>{if(k<new Date(Date.now()-69*864e5).toISOString().slice(0,10))delete x.rew.earned[k]});
    save(x);
    const apps=(x.rew.apps||[]).slice(0,2).join(" or ");
    say("+"+n+" min reward time"+(apps?" for "+apps:"")+"!","good");
    return n;
  }
  const earnedTotal=r=>Object.keys((r&&r.earned)||{}).reduce((a,k)=>a+(+r.earned[k]||0),0);
  let GIVEN=0;
  const rewLeft=()=>Math.max(0,earnedTotal(st().rew)-GIVEN);
  let DATA=null,SRV=null,view=null,scr={k:"home"},syncT=0,pendMin=0,lastTouch=Date.now(),minT=0;
  async function data(){
    if(DATA)return DATA;
    try{const r=await fetch("data/kids.json?v="+VERSION,{cache:"no-cache"});DATA=await r.json()}catch(e){DATA={rules:[],basics:[],puzzles:[]}}
    return DATA;
  }
  const cfg=()=>{let v={};try{v=(V5Doc.get()||{}).lc125||{}}catch(e){}return{on:v.on!==false}};
  const owner=()=>{try{return !!((typeof LC49!=="undefined"&&LC49.owner())||Admin.active)}catch(e){return false}};
  const isPro=()=>{try{return typeof App.isPro==="function"&&!!App.isPro()}catch(e){return false}};
  const licensed=()=>owner()||isPro()||!!(SRV&&SRV.licensed)||!!ls.get("lc125-lic",false);
  async function rpc(name,args){
    try{const t=await LC26.sync.token();if(!t)return{ok:false,error:"sign_in"};
      const r=await LC26.sync.http("/rest/v1/rpc/"+name,{method:"POST",headers:{Authorization:"Bearer "+t},body:JSON.stringify(args||{})});
      return r&&r.status===200&&r.data&&typeof r.data==="object"?r.data:{ok:false,error:r&&r.status===404?"sql":"http_"+(r?r.status:0)}}catch(e){return{ok:false,error:"network"}}
  }
  async function loadServer(){
    const r=await rpc("kids_state",{});if(!r||r.ok===false)return;SRV=r;ls.set("lc125-lic",!!r.licensed);
    try{const rs=await rpc("kids_rew_state",{});if(rs&&rs.ok){GIVEN=+rs.given||0;SRV.report=rs.report;const x=st();if(rs.rew&&rs.rew.cap!=null){x.rew=Object.assign(x.rew,{on:rs.rew.on!==false,cap:+rs.rew.cap,per_lesson:+rs.rew.per_lesson,per_puzzle:+rs.rew.per_puzzle,apps:rs.rew.apps||x.rew.apps});
      const e=Object.assign({},x.rew.earned);Object.keys(rs.rew.earned||{}).forEach(k=>{e[k]=Math.max(+e[k]||0,+rs.rew.earned[k]||0)});x.rew.earned=e;ls.set(K,x)}}}catch(e){}
    /* merge the server's progress into this device (never backwards) */
    const p=r.progress;if(p&&p.data){const s=st(),d=p.data;
      s.done=Array.from(new Set((s.done||[]).concat(d.done||[])));s.puzzles=Math.max(+s.puzzles||0,+d.puzzles||0);s.puzzle_ids=Array.from(new Set((s.puzzle_ids||[]).concat(d.puzzle_ids||[])));
      if(d.bot){s.bot.level=Math.max(+s.bot.level||100,+d.bot.level||100);if((d.bot.games||[]).length>(s.bot.games||[]).length)s.bot.games=d.bot.games;s.bot.total=Math.max(+s.bot.total||0,+d.bot.total||0)}
      if(p.kid_name&&!s.name)s.name=p.kid_name;ls.set(K,s)}
  }
  function queueSync(){clearTimeout(syncT);syncT=setTimeout(sync,2500)}
  async function sync(){
    const s=st(),m=pendMin;pendMin=0;
    let lang="en";try{lang=String((typeof LC117!=="undefined"&&LC117.lang&&LC117.lang())||"en").slice(0,2)}catch(e){}
    const r=await rpc("kids_save",{p_data:{done:s.done,puzzles:s.puzzles,puzzle_ids:s.puzzle_ids.slice(-400),bot:{level:s.bot.level,games:(s.bot.games||[]).slice(-30),total:s.bot.total||0},rew:s.rew,lang:lang},p_minutes:Math.min(30,m)});
    if(r&&r.ok&&r.given!=null)GIVEN=+r.given||0;
    if(r&&r.ok===false){pendMin+=m;return}
    if(r&&r.milestone){if(SRV&&SRV.progress)SRV.progress.milestone_code=r.code;else SRV=Object.assign({},SRV||{},{progress:{milestone_code:r.code}});celebrate(r.code)}
  }
  function tick(){
    if(!view||!D.body.contains(view)||D.visibilityState!=="visible")return;
    if(Date.now()-lastTouch>120000)return;
    const s=st(),day=new Date().toISOString().slice(0,10);s.mins[day]=(+s.mins[day]||0)+1;
    Object.keys(s.mins).forEach(k=>{if(k<new Date(Date.now()-40*864e5).toISOString().slice(0,10))delete s.mins[k]});
    ls.set(K,s);pendMin++;if(pendMin>=5)sync();
  }

  /* ---------------- the board ---------------- */
  const img=p=>{try{const k=(p.color==="w"?"w":"b")+p.type.toUpperCase();return"data:image/svg+xml;utf8,"+encodeURIComponent(PIECE_SVG[k])}catch(e){return""}};
  function boardHTML(g,o){
    o=o||{};const flip=o.flip,b=g.board(),sel=o.sel||"",tg=o.targets||[],dots=o.dots||[],last=o.last||[];
    let h='<div class="k-board'+(flip?" is-flip":"")+'" data-kb>';
    for(let r=0;r<8;r++)for(let c=0;c<8;c++){
      const rr=flip?7-r:r,cc=flip?7-c:c,sq="abcdefgh"[cc]+(8-rr),p=b[rr][cc],dark=(rr+cc)%2===1;
      h+='<button type="button" class="k-sq'+(dark?" is-d":"")+(sel===sq?" is-sel":"")+(last.indexOf(sq)>=0?" is-last":"")+'" data-ksq="'+sq+'" aria-label="'+sq+(p?" "+p.color+p.type:"")+'">'
        +(tg.indexOf(sq)>=0?'<i class="k-star">★</i>':"")+(p?'<img src="'+img(p)+'" alt="">':"")+(dots.indexOf(sq)>=0?'<i class="k-dot'+(p?" is-cap":"")+'"></i>':"")
        +(c===0?'<em class="k-rk">'+(8-rr)+"</em>":"")+(r===7?'<em class="k-fl">'+"abcdefgh"[cc]+"</em>":"")+"</button>";
    }
    return h+"</div>";
  }
  /* a board that lets the child move; onMove(move, game) returns true to keep the move, false to undo it */
  function playBoard(host,fen,o){
    o=o||{};const g=new Chess();g.load(fen);let sel="",last=[];
    const draw=()=>{const dots=sel?g.moves({square:sel,verbose:true}).map(m=>m.to):[];host.innerHTML=boardHTML(g,{flip:o.flip,sel:sel,dots:dots,targets:o.targets?o.targets():[],last:last})};
    host.onclick=e=>{
      lastTouch=Date.now();const b=e.target.closest&&e.target.closest("[data-ksq]");if(!b||o.locked&&o.locked())return;
      const sq=b.getAttribute("data-ksq"),p=g.get(sq);
      if(sel&&sel!==sq){
        const mv=g.moves({square:sel,verbose:true}).find(m=>m.to===sq);
        if(mv){const r=g.move({from:sel,to:sq,promotion:"q"});sel="";last=[r.from,r.to];const keep=o.onMove?o.onMove(r,g):true;if(keep===false){g.undo();last=[]}draw();return}
      }
      sel=p&&p.color===g.turn()?(sel===sq?"":sq):"";draw();
    };
    draw();
    return{g:g,draw:draw,set:(f)=>{g.load(f);sel="";last=[];draw()},move:(m)=>{const r=g.move(m);if(r)last=[r.from,r.to];draw();return r}};
  }
  /* the other side "passes": the same position with the child to move again */
  function passTurn(g,me){const f=g.fen().split(" ");f[1]=me;f[3]="-";const t=new Chess();return t.load(f.join(" "))?t.fen():g.fen()}

  /* ---------------- screens ---------------- */
  const name=()=>st().name||(SRV&&SRV.progress&&SRV.progress.kid_name)||"";
  function homeHTML(d){
    const s=st(),r=(d.rules||[]).filter(x=>s.done.indexOf(x.id)>=0).length,b=(d.basics||[]).filter(x=>s.done.indexOf(x.id)>=0).length;
    const tile=(k,ico,title,sub,pct,col)=>'<button type="button" class="k-tile" style="--kc:'+col+'" data-kgo="'+k+'"><span class="k-ti">'+ic(ico)+'</span><b>'+E(title)+'</b><small>'+E(sub)+'</small><i class="k-pr"><i style="width:'+Math.round(pct)+'%"></i></i></button>';
    return'<div class="k-home"><div class="k-hi"><h1>'+(name()?"Hi "+E(name())+"!":"Let’s play chess!")+'</h1><p>Pick what you want to do.</p></div><div class="k-tiles">'
      +tile("rules","chess-rook","1. Learn the rules",r+" of "+(d.rules||[]).length+" done",100*r/Math.max(1,(d.rules||[]).length),"#38bdf8")
      +tile("basics","lightbulb","2. The basics",b+" of "+(d.basics||[]).length+" done",100*b/Math.max(1,(d.basics||[]).length),"#4ade80")
      +tile("puzzles","puzzle-piece","3. Puzzles",s.puzzles+" solved",Math.min(100,s.puzzles),"#fbbf24")
      +tile("bot","robot","4. Play the bot","Level "+s.bot.level+" Elo",100*LEVELS.indexOf(+s.bot.level)/4,"#f472b6")
      +tile("people","users","5. Play real people",s.bot.level>=300?"You are ready!":"After the 200 bot",s.bot.level>=500?100:100*Math.max(0,LEVELS.indexOf(+s.bot.level))/4,"#a78bfa")+"</div>"
      +(s.rew.on!==false&&(s.rew.apps||[]).length?'<div class="k-rew" data-krew>'+ic("hourglass-half")+" <b>"+rewLeft()+" min</b> reward time"+((s.rew.apps||[]).length?" for "+E(s.rew.apps.slice(0,3).join(", ")):"")+'<small>Finish a lesson: +'+(+s.rew.per_lesson||0)+' min · a puzzle right the first time: +'+(+s.rew.per_puzzle||0)+" min. Ask a grown-up to unlock it.</small></div>":"")
      +(milestoneOk(s,d)?'<p class="k-win">'+ic("trophy")+" You beat the 500 Elo bot and know every rule. You are a real chess player now!</p>":"")+"</div>";
  }
  function listHTML(d,kind){
    const s=st(),L=d[kind]||[],open=licensed(),max=kind==="rules"?(open?L.length:FREE.rules):(open?L.length:0);
    return'<div class="k-list"><h1>'+(kind==="rules"?"Learn the rules":"The basics")+'</h1>'+L.map((x,i)=>{const done=s.done.indexOf(x.id)>=0,lock=i>=max;
      return'<button type="button" class="k-item'+(done?" is-done":"")+(lock?" is-lock":"")+'" data-klesson="'+E(kind+"|"+x.id)+'"><span>'+ic(lock?"lock":done?"circle-check":x.icon||"chess-pawn")+"</span><b>"+E(x.title)+"</b>"+(done?"<small>done</small>":lock?"<small>ask a grown-up</small>":"")+"</button>"}).join("")+"</div>";
  }
  /* one lesson: the text, then its tasks one by one */
  async function lesson(kind,id){
    const d=await data(),L=(d[kind]||[]).find(x=>x.id===id);if(!L)return go("home");
    let ti=0;
    const body=Q("[data-kbody]",view);
    const next=()=>{
      if(ti>=L.tasks.length){const s=st();if(s.done.indexOf(L.id)<0){s.done.push(L.id);save(s);earn("lesson");try{if(typeof V6!=="undefined"&&V6.addXp)V6.addXp("theory",10,{noBench:true,noFw:true})}catch(e){}}
        body.innerHTML='<div class="k-done">'+ic("star")+'<h2>Great job!</h2><p>You finished “'+E(L.title)+'”.</p><div class="k-row"><button type="button" class="k-btn" data-kgo="'+kind+'">Next lesson</button><button type="button" class="k-btn is-q" data-kgo="home">Home</button></div></div>';return}
      task(L.tasks[ti],body,()=>{ti++;next()},L,ti);
    };
    body.innerHTML='<div class="k-lesson"><h1>'+ic(L.icon||"chess-pawn")+" "+E(L.title)+'</h1><p class="k-text">'+E(L.text)+'</p><button type="button" class="k-btn" data-kstart>Let’s try it</button></div>';
    Q("[data-kstart]",body).onclick=()=>next();
  }
  function task(t,host,done,L,i){
    const me=(t.fen.split(" ")[1]||"w");
    host.innerHTML='<div class="k-task"><p class="k-say">'+E(t.say||"")+'</p><div class="k-bwrap" data-kbhost></div><p class="k-fb" data-kfb></p>'+(t.kind==="choose"?'<div class="k-opts" data-kopts></div>':"")+'<div class="k-row"><button type="button" class="k-btn is-q" data-kreset>Start again</button></div></div>';
    const bh=Q("[data-kbhost]",host),fb=Q("[data-kfb]",host),tell=(m,k)=>{fb.textContent=m;fb.className="k-fb"+(k?" is-"+k:"")};
    const ok=()=>{tell("Yes! "+(t.why||"Well done."),"good");setTimeout(done,900)};
    let left=(t.targets||[]).slice(),B=null,cur=t.from;
    const NM={p:"pawn",n:"knight",b:"bishop",r:"rook",q:"queen",k:"king"},pname=t.from?(NM[((new Chess(t.fen)).get(t.from)||{}).type]||"piece"):"piece";
    const start=()=>{left=(t.targets||[]).slice();cur=t.from;tell("");
      if(t.kind==="choose"){
        const g=new Chess();g.load(t.fen);bh.innerHTML=boardHTML(g,{flip:me==="b"});
        const box=Q("[data-kopts]",host);box.innerHTML=t.options.map((o,j)=>{const x=new Chess();x.load(t.fen);const m=x.move({from:o.uci.slice(0,2),to:o.uci.slice(2,4),promotion:o.uci[4]||"q"});return'<button type="button" class="k-btn is-opt" data-kopt="'+j+'">'+E(m?m.san:o.uci)+"</button>"}).join("");
        box.onclick=e=>{const b=e.target.closest("[data-kopt]");if(!b)return;const o=t.options[+b.getAttribute("data-kopt")];
          const x=new Chess();x.load(t.fen);x.move({from:o.uci.slice(0,2),to:o.uci.slice(2,4),promotion:"q"});bh.innerHTML=boardHTML(x,{flip:me==="b",last:[o.uci.slice(0,2),o.uci.slice(2,4)]});
          if(o.ok){tell(o.why,"good");QA("[data-kopt]",box).forEach(z=>z.disabled=true);setTimeout(done,1600)}else{tell(o.why+" Try another move.","bad");b.disabled=true;setTimeout(()=>{const y=new Chess();y.load(t.fen);bh.innerHTML=boardHTML(y,{flip:me==="b"})},1400)}};
        return;
      }
      B=playBoard(bh,t.fen,{flip:me==="b",targets:()=>left,onMove:(m,g)=>{
        if(t.kind==="reach"){
          if(m.from!==cur){tell("Move the "+pname+"!","bad");return false}
          cur=m.to;
          if(left[0]===m.to){left.shift();if(!left.length){ok();return true}tell("Yes! Now the next star.","good")}
          setTimeout(()=>B.set(passTurn(g,me)),220);return true;
        }
        if(t.kind==="eat"){
          if(!m.captured){tell("Capture a pawn!","bad");setTimeout(()=>B.set(passTurn(g,me)),220);return true}
          left=left.filter(s=>s!==m.to);if(!left.length){ok();return true}
          tell("Yummy! "+left.length+" more.","good");setTimeout(()=>B.set(passTurn(g,me)),220);return true;
        }
        const u=m.from+m.to+(m.promotion&&t.moves.some(x=>x.length===5)?m.promotion:"");
        if(t.moves.indexOf(u)>=0||t.moves.indexOf(m.from+m.to)>=0||t.moves.some(x=>x.slice(0,4)===m.from+m.to)){ok();return true}
        tell("Not this one. Try again!","bad");setTimeout(()=>B.set(t.fen),700);return true;
      }});
    };
    Q("[data-kreset]",host).onclick=start;start();
  }
  /* puzzles: one after the other, the ones not solved yet first */
  async function puzzles(){
    const d=await data(),s=st(),all=d.puzzles||[],open=licensed(),pool=open?all:all.slice(0,FREE.puzzles);
    const body=Q("[data-kbody]",view);
    const todo=pool.filter(p=>s.puzzle_ids.indexOf(p.id)<0);
    if(!todo.length){body.innerHTML='<div class="k-done">'+ic("trophy")+"<h2>"+(open?"You solved every puzzle!":"You solved the free puzzles!")+"</h2><p>"+(open?"New puzzles come with the next update.":"Ask a grown-up for Kids mode to get all "+all.length+" puzzles.")+'</p><button type="button" class="k-btn" data-kgo="home">Home</button></div>';return}
    const p=todo[0],me=p.fen.split(" ")[1];let wrong=0;
    body.innerHTML='<div class="k-task"><p class="k-say">'+(p.kind==="mate"?"Find checkmate in one move!":"Win a piece for free!")+" You are "+(me==="w"?"White":"Black")+'.</p><div class="k-bwrap" data-kbhost></div><p class="k-fb" data-kfb></p><div class="k-row"><button type="button" class="k-btn is-q" data-kskip>Skip</button></div></div>';
    const fb=Q("[data-kfb]",body),bh=Q("[data-kbhost]",body);
    const B=playBoard(bh,p.fen,{flip:me==="b",onMove:(m,g)=>{
      if(p.moves.indexOf(m.from+m.to)>=0||p.moves.some(x=>x.slice(0,4)===m.from+m.to)){fb.textContent=p.kind==="mate"?"Checkmate! Brilliant!":"Yes! That piece was free.";fb.className="k-fb is-good";const x=st();x.puzzles++;x.puzzle_ids.push(p.id);save(x);if(!wrong)earn("puzzle");setTimeout(puzzles,1100);return true}
      wrong++;fb.textContent=wrong>=2?"Hint: look at the piece that is glowing.":"Not this one. Try again!";fb.className="k-fb is-bad";
      setTimeout(()=>{B.set(p.fen);if(wrong>=2){const sq=p.moves[0].slice(0,2),el=Q('[data-ksq="'+sq+'"]',bh);if(el)el.classList.add("is-hint")}},700);return true;
    }});
    Q("[data-kskip]",body).onclick=()=>{const x=st();x.puzzle_ids.push(p.id);ls.set(K,x);puzzles()};
  }
  /* 9.95.0: step 5, real people: a safe children's site first, the full app and Pro when they are ready */
  function peopleHTML(){
    const s=st(),ready=s.bot.level>=300;
    return'<div class="k-lesson"><h1>'+ic("users")+' Play real people</h1>'
      +(ready?'<p class="k-text">You beat the bot. Now play other children!</p>':'<p class="k-text">First beat the 200 bot in “Play the bot”. Then you are ready for real games.</p>')
      +'<section class="k-card"><h2>For grown-ups: where to play</h2><ol class="k-steps"><li><b>ChessKid.com</b> (by Chess.com) is made for children: a parent account, no open chat, games against kids of the same level.</li><li>Older children can play on <b>Chess.com</b> or <b>Lichess.org</b> with a parent’s account and the chat switched off.</li><li>After a game, open the full app: it reviews the game and shows the one mistake to fix.</li></ol>'
      +'<div class="k-row"><a class="k-btn" href="https://www.chesskid.com" target="_blank" rel="noopener noreferrer">ChessKid.com</a><button type="button" class="k-btn is-q" data-kfull2>The full app</button><a class="k-btn is-q" href="#upgrades">See Pro</a></div></section>'
      +'<button type="button" class="k-btn is-q" data-kgo="home">Back</button></div>';
  }
  /* the bot */
  function botHTML(){
    const s=st(),open=licensed();
    return'<div class="k-list"><h1>Play the bot</h1><p class="k-text">Beat a level to open the next one.</p>'+LEVELS.map(lv=>{const ok=levelOpen(s,lv)&&(open||lv<=FREE.bot),won=(s.bot.games||[]).filter(g=>+g.lv===lv&&g.res==="win").length;
      return'<button type="button" class="k-item'+(ok?"":" is-lock")+'" data-kbot="'+lv+'"><span>'+ic(ok?"robot":"lock")+"</span><b>Bot "+lv+" Elo</b><small>"+(won?won+" win"+(won>1?"s":""):ok?"":open?"beat "+(lv-100)+" first":"ask a grown-up")+"</small></button>"}).join("")+"</div>";
  }
  function play(lv){
    const body=Q("[data-kbody]",view),me=Math.random()<0.5?"w":"b";let over=false,busy=false;
    body.innerHTML='<div class="k-task"><p class="k-say">Bot '+lv+' Elo. You are <b>'+(me==="w"?"White: you start":"Black: the bot starts")+'</b>.</p><div class="k-bwrap" data-kbhost></div><p class="k-fb" data-kfb></p><div class="k-row"><button type="button" class="k-btn is-q" data-kresign>Give up</button></div></div>';
    const fb=Q("[data-kfb]",body);
    const end=(res,why)=>{if(over)return;over=true;const s=st();s.bot.games=(s.bot.games||[]).concat([{lv:lv,res:res,at:new Date().toISOString()}]).slice(-30);s.bot.total=(+s.bot.total||0)+1;
      if(res==="win"&&lv>=s.bot.level&&lv<500)s.bot.level=lv+100;save(s);
      fb.innerHTML='<b>'+(res==="win"?"You won! "+E(why):res==="draw"?"A draw. "+E(why):"The bot won. "+E(why)+" Try again!")+'</b>';fb.className="k-fb is-"+(res==="win"?"good":res==="draw"?"":"bad");
      const row=Q(".k-row",body);row.innerHTML='<button type="button" class="k-btn" data-kbot="'+lv+'">Play again</button>'+(res==="win"&&lv<500?'<button type="button" class="k-btn" data-kbot="'+(lv+100)+'">Bot '+(lv+100)+"</button>":"")+'<button type="button" class="k-btn is-q" data-kgo="bot">Levels</button>';
      if(res==="win"&&lv>=500&&milestoneOk(s,DATA))sync();
    };
    const check=g=>{if(g.in_checkmate()){end(g.turn()===me?"loss":"win","Checkmate!");return true}if(g.in_stalemate()){end("draw","Stalemate: no legal move.");return true}if(g.in_draw()||g.in_threefold_repetition()){end("draw","Nobody can win any more.");return true}return false};
    const botGo=()=>{busy=true;fb.textContent="The bot is thinking…";fb.className="k-fb";setTimeout(()=>{const m=botMove(B.g.fen(),lv);if(m)B.move(m);busy=false;fb.textContent=B.g.in_check()?"Check! Protect your king.":"Your move.";check(B.g)},450+Math.random()*350)};
    const B=playBoard(Q("[data-kbhost]",body),"rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",{flip:me==="b",locked:()=>over||busy||B&&B.g.turn()!==me,onMove:(m,g)=>{if(check(g))return true;botGo();return true}});
    Q("[data-kresign]",body).onclick=()=>end("loss","You gave up.");
    if(me==="b")botGo();
  }
  /* grown-ups: the gate, then the parent panel */
  function gate(){
    const g=gateSum(),body=Q("[data-kbody]",view);
    body.innerHTML='<div class="k-lesson"><h1>'+ic("user-shield")+' For grown-ups</h1><p class="k-text">What is '+g.q+'?</p><div class="k-row"><input type="number" inputmode="numeric" class="k-in" data-kans aria-label="The answer"><button type="button" class="k-btn" data-kgate>Go</button></div><button type="button" class="k-btn is-q" data-kgo="home">Back</button></div>';
    const inp=Q("[data-kans]",body),go2=()=>{if(+inp.value===g.a)parent();else{inp.value="";say("Not quite.","bad")}};Q("[data-kgate]",body).onclick=go2;inp.onkeydown=e=>{if(e.key==="Enter")go2()};try{inp.focus()}catch(e){}
  }
  function weekNums(){
    const s=st(),days=[];for(let i=0;i<7;i++)days.push(new Date(Date.now()-i*864e5).toISOString().slice(0,10));
    const mins=days.reduce((a,d)=>a+(+s.mins[d]||0),0),used=days.filter(d=>+s.mins[d]>0).length,since=Date.now()-7*864e5;
    const games=(s.bot.games||[]).filter(g=>Date.parse(g.at)>since);
    return{mins:mins,days:used,games:games.length,wins:games.filter(g=>g.res==="win").length};
  }
  async function parent(){
    const body=Q("[data-kbody]",view),s=st(),w=weekNums(),p=(SRV&&SRV.progress)||{},signed=!!(SRV&&SRV.ok);
    const code=p.milestone_code||"";
    body.innerHTML='<div class="k-parent"><h1>'+ic("user-shield")+' Grown-ups</h1>'
      +'<section class="k-card"><h2>This week</h2><p>'+(w.mins>=60?Math.floor(w.mins/60)+" h "+(w.mins%60)+" min":w.mins+" min")+" on "+w.days+" day"+(w.days===1?"":"s")+" · "+s.done.filter(x=>/^r-/.test(x)).length+" of 12 rules · "+s.done.filter(x=>/^b-/.test(x)).length+" of 6 basics · "+s.puzzles+" puzzles · "+w.games+" bot games ("+w.wins+" won) · bot level "+s.bot.level+" Elo</p></section>"
      +(code?'<section class="k-card is-win"><h2>'+ic("trophy")+' Milestone: the 500 Elo bot</h2><p>Your child learned every rule and the basics and beats the 500 Elo bot. Ready for the full app? <b>'+E(code)+'</b> gives 20% off the first Pro payment (with this e-mail, within 60 days).</p><div class="k-row"><a class="k-btn" href="#upgrades">See Pro</a></div></section>':"")
      +rewardHTML(signed)+reportsHTML(signed)
      +'<section class="k-card"><h2>'+(MAIL_ON?"Your child and the weekly report":"Your child")+'</h2>'+(signed?'<label>Child’s first name<input class="k-in" data-kname maxlength="40" value="'+E(s.name||p.kid_name||"")+'"></label><label>Your e-mail for the reports<input class="k-in" type="email" data-kmail value="'+E(p.parent_email||SRV.email||"")+'"></label><label class="k-ck"><input type="checkbox" data-kopt'+(p.parent_opt===false?"":" checked")+'> Send me the weekly report'+(MAIL_ON?" (every Sunday)":" once reports by e-mail are on")+'</label><button type="button" class="k-btn" data-ksave>Save</button>':'<p>Sign in with the e-mail you paid with to keep the progress on every device.</p><button type="button" class="k-btn" data-ksignin>Sign in</button>')+"</section>"
      +'<section class="k-card"><h2>Plan</h2><p>'+(licensed()?"Kids mode is fully open"+(SRV&&SRV.licence&&SRV.licence.until?" until "+E(new Date(SRV.licence.until).toLocaleDateString("en-GB",{day:"numeric",month:"long",year:"numeric"})):"")+".":"Free: the first "+FREE.rules+" rules, "+FREE.puzzles+" puzzles and the 100 bot. Kids mode opens everything.")+"</p>"+(licensed()?"":'<a class="k-btn" href="/kids">See Kids mode</a>')+"</section>"
      +'<section class="k-card"><h2>Start screen and the full app</h2><label class="k-ck"><input type="checkbox" data-kstartchk'+(s.start?" checked":"")+'> Open the app in Kids mode on this device</label><p class="small">When your child is ready, the full app opens step by step: first only its main features, more as they level up. You can come back here any time with the “Kids mode” button.</p><div class="k-row"><button type="button" class="k-btn is-q" data-kfull>Go to the full app</button><button type="button" class="k-btn is-q" data-kgo="home">Back to Kids mode</button></div></section></div>';
    bindReward(body);
    const sv=Q("[data-ksave]",body);if(sv)sv.onclick=async()=>{const nm=Q("[data-kname]",body).value.trim(),x=st();x.name=nm;ls.set(K,x);const r=await rpc("kids_parent_set",{p_parent_email:Q("[data-kmail]",body).value.trim(),p_kid_name:nm,p_opt:Q("[data-kopt]",body).checked});say(r.ok?"Saved.":r.error==="email"?"That e-mail does not look right.":"Not saved: "+(r.error||"?"),r.ok?"good":"bad");if(r.ok)loadServer()};
    const si=Q("[data-ksignin]",body);if(si)si.onclick=()=>{try{LC40._t.openAuth()}catch(e){location.hash="#account"}};
    Q("[data-kstartchk]",body).onchange=e=>{const x=st();x.start=!!e.target.checked;ls.set(K,x)};
    Q("[data-kfull]",body).onclick=()=>leave();
  }
  /* 9.95.0 (LC130): reward time for the apps the parent picked, and the reports */
  const APPS=["TikTok","YouTube","Instagram","Snapchat","Roblox","Games"];
  function rewardHTML(signed){
    const r=st().rew,left=rewLeft(),earned=earnedTotal(r),todayE=+((r.earned||{})[today()])||0;
    return'<section class="k-card" data-krewcard><h2>'+ic("hourglass-half")+' Reward time</h2>'
      +'<p>Your child earns screen time by learning: '+(+r.per_lesson||0)+" min per finished lesson, "+(+r.per_puzzle||0)+" min per puzzle solved at the first try, at most "+(+r.cap||0)+" min a day. Earned so far: <b>"+earned+" min</b> (today "+todayE+"), given: <b>"+GIVEN+" min</b>, left to give: <b>"+left+" min</b>.</p>"
      +'<label class="k-ck"><input type="checkbox" data-krew-on'+(r.on!==false?" checked":"")+"> Reward time is on</label>"
      +'<div class="k-row k-rewset"><label>Per lesson <input class="k-in k-num" type="number" min="0" max="60" data-krew-l value="'+(+r.per_lesson||0)+'"></label><label>Per puzzle <input class="k-in k-num" type="number" min="0" max="30" data-krew-p value="'+(+r.per_puzzle||0)+'"></label><label>Per day at most <input class="k-in k-num" type="number" min="0" max="240" data-krew-c value="'+(+r.cap||0)+'"></label></div>'
      +'<p class="small">The apps it unlocks:</p><div class="k-chips">'+APPS.concat((r.apps||[]).filter(a=>APPS.indexOf(a)<0)).map(a=>'<label class="k-chip"><input type="checkbox" data-krew-app="'+E(a)+'"'+((r.apps||[]).indexOf(a)>=0?" checked":"")+"> "+E(a)+"</label>").join("")+'<input class="k-in" data-krew-other maxlength="24" placeholder="Other app"></div>'
      +'<button type="button" class="k-btn" data-krew-save>Save the rules</button>'
      +(signed?'<div class="k-give"><b>Give minutes</b><div class="k-row"><input class="k-in k-num" type="number" min="1" max="240" value="'+Math.min(15,Math.max(1,left))+'" data-kgive-m aria-label="Minutes"><select class="k-in" data-kgive-how aria-label="How"><option value="family_link">Family Link bonus time</option><option value="screen_time">Screen Time (iPhone)</option><option value="by_hand">By hand</option></select><button type="button" class="k-btn" data-kgive'+(left?"":" disabled")+">Given</button></div></div>":'<p class="small">Sign in to log the minutes you give.</p>')
      +'<details class="k-how"><summary>How to block the apps and unlock the minutes</summary><p class="small"><b>Why not in this app?</b> Lanckriet Chess runs in the browser. No web app can open, block or unlock another app on a phone or tablet: Android and iPhone only allow that to their own parental controls. So the blocking stays with you; this page counts what your child earned.</p>'
      +'<p class="small"><b>Android (Google Family Link):</b> Family Link › your child › Controls › App limits › pick the app › Block, or set a time limit. To give earned minutes: Family Link › your child › Bonus time (or raise that app’s limit for today).</p>'
      +'<p class="small"><b>iPhone / iPad (Screen Time):</b> Settings › Screen Time › your child › App Limits › Add limit › pick the apps. When your child asks for more time on their device, tap “Approve for 15 minutes” (or pick another time).</p>'
      +'<p class="small">Then tap “Given” above: the reports show how much reward time your child earned and got.</p></details></section>';
  }
  /* 9.126.0: the kids-mail function sends nothing until a mail service is connected (RESEND_API_KEY + WELCOME_FROM). Until then the page says so and
     points to the numbers on this page. Mails on? Set this to true, and give kids.html its report card back. */
  const MAIL_ON=false;
  function reportsHTML(signed){
    const r=(SRV&&SRV.report)||{daily:false,weekly:true,monthly:true};
    return'<section class="k-card"><h2>'+ic("envelope")+' Reports by e-mail</h2>'+(signed?'<div class="k-row">'+["daily","weekly","monthly"].map(k=>'<label class="k-ck"><input type="checkbox" data-krep="'+k+'"'+(r[k]?" checked":"")+"> "+{daily:"Every day",weekly:"Every week (Sunday)",monthly:"Every month"}[k]+"</label>").join("")+'</div><p class="small">'+(MAIL_ON?"Time on the app, lessons, puzzles, bot games and reward time. Only for a period in which your child used Kids mode.":"This week’s numbers are at the top of this page, any time. Reports by e-mail are not switched on yet: pick how often you want them, and they start as soon as they are.")+'</p><button type="button" class="k-btn" data-krep-save>Save the reports</button>'
      :'<p>'+(MAIL_ON?"Sign in to get the reports.":"This week’s numbers are at the top of this page, any time.")+'</p>')+"</section>";
  }
  function bindReward(body){
    const sv=Q("[data-krew-save]",body);if(sv)sv.onclick=async()=>{
      const x=st(),apps=QA("[data-krew-app]",body).filter(i=>i.checked).map(i=>i.getAttribute("data-krew-app")),o=(Q("[data-krew-other]",body).value||"").trim().replace(/[<>]/g,"").slice(0,24);
      if(o&&apps.indexOf(o)<0)apps.push(o);
      x.rew=Object.assign(x.rew,{on:Q("[data-krew-on]",body).checked,per_lesson:Math.max(0,Math.min(60,+Q("[data-krew-l]",body).value||0)),per_puzzle:Math.max(0,Math.min(30,+Q("[data-krew-p]",body).value||0)),cap:Math.max(0,Math.min(240,+Q("[data-krew-c]",body).value||0)),apps:apps.slice(0,12)});
      ls.set(K,x);const r=await rpc("kids_parent_cfg",{p:{rew:{on:x.rew.on,per_lesson:x.rew.per_lesson,per_puzzle:x.rew.per_puzzle,cap:x.rew.cap,apps:x.rew.apps}}});
      say(r.ok||r.error==="sign_in"?"Saved"+(r.ok?"":" on this device")+".":"Not saved: "+(r.error||"?"),r.ok||r.error==="sign_in"?"good":"bad");parent()};
    const gv=Q("[data-kgive]",body);if(gv)gv.onclick=async()=>{
      const m=+Q("[data-kgive-m]",body).value||0,how=Q("[data-kgive-how]",body).value,app=(st().rew.apps||[])[0]||"";
      const r=await rpc("kids_reward_give",{p_mins:m,p_app:app,p_how:how});
      if(r.ok){GIVEN+=m;say(m+" min logged as given.","good");parent()}else say(r.error==="not_earned"?"Only "+(r.left||0)+" min are left to give.":"Not saved: "+(r.error||"?"),"bad")};
    const rs=Q("[data-krep-save]",body);if(rs)rs.onclick=async()=>{
      const rep={};QA("[data-krep]",body).forEach(i=>rep[i.getAttribute("data-krep")]=i.checked);
      let lang="en";try{lang=String((typeof LC117!=="undefined"&&LC117.lang&&LC117.lang())||"en").slice(0,2)}catch(e){}
      const r=await rpc("kids_parent_cfg",{p:{report:rep,lang:lang}});if(r.ok){SRV=Object.assign(SRV||{},{report:r.report});say("Reports saved.","good")}else say("Not saved: "+(r.error||"?"),"bad")};
  }
  function celebrate(code){
    try{openSheet({title:"A real chess player!",html:'<div class="k-cele">'+ic("trophy")+'<p>You know every rule, all the basics, and you beat the 500 Elo bot again and again. Amazing!</p><p class="small">Grown-ups: a Pro code is waiting in Grown-ups'+(code?" ("+E(code)+")":"")+'. Your child can keep playing here, or try the full app step by step.</p><div class="btn-row"><button type="button" class="btn btn-primary" data-close>Keep playing</button><button type="button" class="btn btn-ghost" data-close data-kfullgo>Try the full app</button></div></div>',onMount(sh){const b=Q("[data-kfullgo]",sh.el);if(b)b.addEventListener("click",()=>setTimeout(leave,250))}})}catch(e){}
  }
  function leave(){D.documentElement.classList.remove("lc-kids");ls.set("lc125-seen",true);location.hash="#home"}

  /* ---------------- the page ---------------- */
  function shell(){return'<div class="lc125" data-lc125><header class="k-top"><button type="button" class="k-home-b" data-kgo="home" aria-label="Home">'+ic("house")+'</button><b class="k-brand">'+ic("chess-knight")+' Kids</b><button type="button" class="k-gu" data-kgu>'+ic("user-shield")+' Grown-ups</button></header><main class="k-body" data-kbody><p class="k-text">Loading…</p></main></div>'}
  async function go(k,arg){
    scr={k:k,arg:arg};lastTouch=Date.now();const d=await data(),body=Q("[data-kbody]",view);if(!body)return;
    if(k==="home")body.innerHTML=homeHTML(d);
    else if(k==="rules"||k==="basics")body.innerHTML=listHTML(d,k);
    else if(k==="puzzles")puzzles();
    else if(k==="bot")body.innerHTML=botHTML();
    else if(k==="people")body.innerHTML=peopleHTML();
    try{body.scrollTop=0;window.scrollTo(0,0)}catch(e){}
  }
  function lockSheet(){try{openSheet({title:"Ask a grown-up",html:'<p>This part opens with Kids mode.</p><div class="btn-row"><a class="btn btn-primary" href="/kids">See Kids mode</a><button type="button" class="btn btn-ghost" data-close>OK</button></div>'})}catch(e){}}
  function onClick(e){
    const t=e.target;if(!t||!t.closest||!view||!view.contains(t))return;lastTouch=Date.now();
    const g=t.closest("[data-kgo]");if(g){go(g.getAttribute("data-kgo"));return}
    if(t.closest("[data-kgu]")){gate();return}
    if(t.closest("[data-kfull2]")){leave();return}
    if(t.closest("[data-krew]")){say("Show this to a grown-up: they unlock your reward time.","");return}
    const l=t.closest("[data-klesson]");if(l){if(l.classList.contains("is-lock")){lockSheet();return}const [k,id]=l.getAttribute("data-klesson").split("|");lesson(k,id);return}
    const b=t.closest("[data-kbot]");if(b){const lv=+b.getAttribute("data-kbot");if(b.classList.contains("is-lock")||!levelOpen(st(),lv)&&!owner()||(!licensed()&&lv>FREE.bot)){if(!licensed()&&lv>FREE.bot)lockSheet();else say("Beat the "+(lv-100)+" bot first!","");return}play(lv);return}
  }
  function mount(v){
    if(!cfg().on&&!owner()){v.innerHTML='<section class="panel pad"><h1>Kids mode</h1><p class="muted">Kids mode is not open yet.</p></section>';return null}
    D.documentElement.classList.add("lc-kids");view=v;v.innerHTML=shell();
    paidReturn();go("home");loadServer().then(()=>{if(scr.k==="home")go("home")});
    clearInterval(minT);minT=setInterval(tick,60000);
    return()=>{D.documentElement.classList.remove("lc-kids");clearInterval(minT);if(pendMin)sync();view=null};
  }
  /* back from Stripe: ?paid=kids */
  function paidReturn(){
    try{const u=new URL(location.href);if(u.searchParams.get("paid")!=="kids")return;
      ls.set("lc125-lic",true);ls.set("lc125-paid",{at:Date.now(),plan:u.searchParams.get("kplan")||""});
      u.searchParams.delete("paid");u.searchParams.delete("kplan");u.searchParams.delete("session_id");history.replaceState(null,"",u.pathname+(u.search||"")+"#kids");
      openSheet({title:"Welcome to Kids mode!",html:'<p>Thank you. Kids mode is open on this device.</p><p class="small">Sign in with the e-mail you paid with, so the progress is kept on every device.</p><div class="btn-row"><button type="button" class="btn btn-primary" data-close data-ksign>Sign in now</button><button type="button" class="btn btn-ghost" data-close>Later</button></div>',onMount(sh){const b=Q("[data-ksign]",sh.el);if(b)b.addEventListener("click",()=>setTimeout(()=>{try{LC40._t.openAuth()}catch(e){}},250))}});
    }catch(e){}
  }
  /* ---------------- owner: #kids-admin ---------------- */
  async function mountAdmin(v){
    if(!owner()){v.innerHTML='<section class="panel pad"><h1>Kids</h1><p class="muted">This page is for the owner.</p></section>';return null}
    v.innerHTML='<section class="lc125a"><p class="lc125a-k">Owner · Kids</p><h1>Kids: parents & progress</h1><p class="muted small">Every child in Kids mode, the Kids subscriptions and the parents’ mails (weekly on Sunday, the 500 Elo milestone within the hour). Prices: KIDS_MONTH_CENTS / KIDS_YEAR_CENTS on the stripe function. Mails: RESEND_API_KEY + WELCOME_FROM on kids-mail.</p><div class="btn-row"><a class="btn btn-ghost btn-sm" href="/kids" target="_blank" rel="noopener">Open the Kids landing page</a><button type="button" class="btn btn-ghost btn-sm" data-katest>Send me a test weekly mail</button><a class="btn btn-ghost btn-sm" href="#kids">Open Kids mode</a></div><div data-kadata><p class="muted">Loading…</p></div></section>';
    const r=await rpc("kids_admin",{}),box=Q("[data-kadata]",v);
    if(!r||r.ok===false){box.innerHTML='<p class="lc122-err">'+E(r&&r.error==="sql"?"Run sql/20261207210000_lc125_kids.sql first.":(r&&r.error)||"No answer")+"</p>";}
    else{const tb=(head,rows)=>'<div style="overflow:auto"><table class="lc125a-t"><tr>'+head.map(x=>"<th>"+E(x)+"</th>").join("")+"</tr>"+rows.join("")+"</table></div>";
      const dt=x=>x?new Date(x).toLocaleDateString("en-GB",{day:"numeric",month:"short"}):"–";
      box.innerHTML='<h2>Children ('+r.kids.length+')</h2>'+tb(["Account","Child","Parent","Plan","Lessons","Puzzles","Bot","Min / 7 d","Weekly mail","Milestone"],r.kids.map(k=>"<tr><td>"+E(k.email)+"</td><td>"+E(k.kid)+"</td><td>"+E(k.parent)+(k.opt?"":" (off)")+"</td><td>"+(k.licensed?"Kids":"free")+"</td><td>"+k.done+"/18</td><td>"+k.puzzles+"</td><td>"+k.bot+" ("+k.games+")</td><td>"+(k.week||0)+"</td><td>"+dt(k.weekly_sent_at)+"</td><td>"+(k.milestone_at?dt(k.milestone_at)+(k.milestone_used_at?" · used":""):"–")+"</td></tr>"))
        +'<h2>Subscriptions ('+r.subs.length+')</h2>'+tb(["E-mail","Plan","Status","€","Started","Paid"],r.subs.map(s=>"<tr><td>"+E(s.email)+"</td><td>"+E(s.plan)+"</td><td>"+E(s.status)+"</td><td>"+((+s.cents||0)/100).toFixed(2)+"</td><td>"+dt(s.created_at)+"</td><td>"+dt(s.paid_at)+"</td></tr>"))
        +'<h2>Mails</h2>'+tb(["Kind","To","Status","When"],r.mails.map(m=>"<tr><td>"+E(m.kind)+"</td><td>"+E(m.to)+"</td><td>"+E(m.status)+(m.error?" <small>"+E(String(m.error).slice(0,80))+"</small>":"")+"</td><td>"+dt(m.at)+"</td></tr>"))}
    const tb2=Q("[data-katest]",v);if(tb2)tb2.onclick=async()=>{tb2.disabled=true;try{const c=LC26.sync.cfg(),tk=await LC26.sync.token();const x=await fetch(c.url.replace(/\/+$/,"")+"/functions/v1/kids-mail/test",{method:"POST",headers:{Authorization:"Bearer "+tk,apikey:c.key,"Content-Type":"application/json"},body:"{}"});const j=await x.json().catch(()=>({}));say(j.ok?"Sent to your e-mail: "+(j.preview||""):j.status==="no_mail"?"Not sent: RESEND_API_KEY / WELCOME_FROM are not set on kids-mail.":"Not sent: "+(j.error||("HTTP "+x.status)),j.ok?"good":"bad")}catch(e){say("The kids-mail function is not deployed yet.","bad")}tb2.disabled=false};
    return null;
  }
  /* the "Kids mode" pill in the full app (only for a Kids account) and the start screen */
  function pill(route){
    let p=Q("#lc125-pill");const show=route!==ROUTE&&route!==AROUTE&&ls.get("lc125-lic",false)&&!owner();
    if(!show){if(p)p.remove();return}
    if(!p){p=D.createElement("a");p.id="lc125-pill";p.href="#kids";p.innerHTML=ic("chess-knight")+" Kids mode";D.body.appendChild(p)}
  }
  function css(){
    if(Q("#lc125-css"))return;const s=D.createElement("style");s.id="lc125-css";
    s.textContent=".k-rew{margin:12px 0;padding:12px 14px;border-radius:16px;background:#1e293b;border:2px dashed #fbbf24;font-size:18px;display:grid;gap:4px}.k-rew small{font-size:13px;color:#cbd5e1}.k-rewset label,.k-give label{display:grid;gap:4px}.k-num{width:90px}.k-chips{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.k-chip{display:inline-flex;gap:6px;align-items:center;border:1px solid #334155;border-radius:999px;padding:6px 12px;min-height:40px}.k-give{display:grid;gap:6px;margin-top:8px}.k-how summary{cursor:pointer;min-height:40px;display:flex;align-items:center}.k-steps{margin:6px 0;padding-left:20px;display:grid;gap:6px}"+"html.lc-kids body{overflow:hidden}html.lc-kids #topbar,html.lc-kids #lc88{display:none}.lc125{position:fixed;inset:0;z-index:45;background:linear-gradient(180deg,#0f172a,#172554);color:#f8fafc;display:flex;flex-direction:column;font-size:18px}"
      +".k-top{display:flex;align-items:center;gap:10px;padding:10px 14px;padding-top:max(10px,env(safe-area-inset-top));background:rgba(15,23,42,.85);border-bottom:1px solid #1e3a8a}.k-brand{flex:1;font-size:20px;color:#38bdf8}.k-home-b,.k-gu{min-height:44px;min-width:44px;border-radius:999px;border:1px solid #334155;background:#1e293b;color:#e2e8f0;font-weight:800;padding:0 14px;font-size:15px}"
      +".k-body{flex:1;overflow:auto;padding:16px 14px 40px;max-width:720px;width:100%;margin:0 auto}.k-hi h1,.k-list h1,.k-lesson h1,.k-parent h1{font-size:28px;margin:4px 0 6px}.k-hi p{margin:0 0 14px;color:#cbd5e1}"
      +".k-tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px}.k-tile{display:grid;gap:6px;justify-items:start;text-align:left;padding:16px;border-radius:20px;border:2px solid var(--kc);background:#1e293b;color:#fff;min-height:150px;cursor:pointer}.k-tile b{font-size:20px}.k-tile small{color:#cbd5e1;font-size:14px}.k-ti{font-size:34px;color:var(--kc)}"
      +".k-pr{display:block;width:100%;height:8px;border-radius:6px;background:#0f172a;overflow:hidden}.k-pr i{display:block;height:8px;background:var(--kc)}.k-win{margin:14px 0 0;padding:12px;border-radius:14px;background:rgba(74,222,128,.15);color:#4ade80;font-weight:800}"
      +".k-list{display:grid;gap:10px}.k-item{display:grid;grid-template-columns:40px 1fr auto;align-items:center;gap:10px;padding:14px;border-radius:16px;background:#1e293b;border:1px solid #334155;color:#fff;font-size:18px;text-align:left;min-height:60px}.k-item span{font-size:22px;color:#38bdf8}.k-item small{color:#94a3b8;font-size:13px}.k-item.is-done span{color:#4ade80}.k-item.is-lock{opacity:.6}"
      +".k-lesson,.k-task,.k-done,.k-parent{display:grid;gap:12px}.k-text{line-height:1.55;font-size:19px;margin:0}.k-say{font-size:20px;font-weight:800;margin:0}.k-fb{min-height:28px;margin:0;font-weight:800}.k-fb.is-good{color:#4ade80}.k-fb.is-bad{color:#fbbf24}"
      +".k-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:52px;padding:0 20px;border-radius:999px;border:0;background:#38bdf8;color:#0f172a;font-weight:900;font-size:18px;text-decoration:none;cursor:pointer}.k-btn.is-q{background:#1e293b;color:#e2e8f0;border:1px solid #334155}.k-btn.is-opt{background:#1e293b;color:#fff;border:2px solid #38bdf8;min-width:110px}.k-btn:disabled{opacity:.45}"
      +".k-row{display:flex;flex-wrap:wrap;gap:10px}.k-opts{display:flex;flex-wrap:wrap;gap:10px}.k-done{justify-items:center;text-align:center;padding:30px 10px}.k-done h2{font-size:30px;margin:0}.k-done>span,.k-done svg{font-size:54px;color:#fbbf24}"
      +".k-bwrap{width:min(92vw,520px);margin:0 auto}.k-board{display:grid;grid-template-columns:repeat(8,1fr);border-radius:12px;overflow:hidden;border:3px solid #334155;aspect-ratio:1;user-select:none}"
      +".k-sq{position:relative;border:0;padding:0;margin:0;background:#e2e8f0;aspect-ratio:1;display:grid;place-items:center;cursor:pointer}.k-sq.is-d{background:#64748b}.k-sq img{width:88%;height:88%;pointer-events:none}.k-sq.is-sel{box-shadow:inset 0 0 0 4px #38bdf8}.k-sq.is-last{background:#fde68a}.k-sq.is-d.is-last{background:#ca8a04}.k-sq.is-hint{animation:khint 1s infinite}"
      +"@keyframes khint{50%{box-shadow:inset 0 0 0 6px #f472b6}}.k-dot{position:absolute;width:28%;height:28%;border-radius:50%;background:rgba(56,189,248,.75)}.k-dot.is-cap{width:90%;height:90%;background:none;border:4px solid rgba(56,189,248,.8)}.k-star{position:absolute;font-style:normal;font-size:min(7vw,34px);color:#f59e0b;text-shadow:0 0 6px #fff}"
      +".k-rk,.k-fl{position:absolute;font-style:normal;font-size:10px;font-weight:800;color:#0f172a;opacity:.55}.k-rk{left:2px;top:1px}.k-fl{right:3px;bottom:0}"
      +".k-card{background:#1e293b;border:1px solid #334155;border-radius:16px;padding:14px;display:grid;gap:8px}.k-card h2{margin:0;font-size:19px}.k-card p{margin:0;line-height:1.5;font-size:16px}.k-card.is-win{border-color:#4ade80}.k-card label{display:grid;gap:4px;font-size:15px}.k-ck{display:flex!important;gap:8px;align-items:center}"
      +".k-in{min-height:48px;border-radius:12px;border:1px solid #334155;background:#0f172a;color:#fff;padding:0 12px;font-size:18px;max-width:100%}.k-cele{display:grid;gap:10px;text-align:center}.k-cele>svg{font-size:48px;color:#fbbf24;margin:0 auto}"
      +"#lc125-pill{position:fixed;left:12px;bottom:12px;z-index:60;display:inline-flex;gap:6px;align-items:center;min-height:40px;padding:0 14px;border-radius:999px;background:#f472b6;color:#0f172a;font-weight:900;text-decoration:none;box-shadow:0 8px 24px rgba(0,0,0,.4)}"
      +".lc125a{display:grid;gap:10px;max-width:1100px;margin:0 auto}.lc125a-k{margin:0;font-size:12px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:#f472b6}.lc125a-t{width:100%;border-collapse:collapse;font-size:13.5px}.lc125a-t th,.lc125a-t td{padding:5px 6px;border-bottom:1px solid rgba(148,163,184,.18);text-align:left}";
    D.head.appendChild(s);
  }
  let cur="";
  function afterRender(route){cur=String(route||"");try{pill(cur)}catch(e){}}
  function init(){
    css();D.addEventListener("click",onClick);
    if(typeof MOUNT!=="undefined"){MOUNT[ROUTE]=mount;MOUNT[AROUTE]=mountAdmin;try{DOC_TITLES[ROUTE]="Kids mode";DOC_TITLES[AROUTE]="Kids: parents & progress";ROUTE_TITLES[ROUTE]="Kids mode";ROUTE_TITLES[AROUTE]="the Kids page"}catch(e){}}
    try{const lv=LC26.levels,o=lv.minLevel;if(lv&&!lv.__lc125){lv.__lc125=1;lv.minLevel=r=>r===ROUTE||r===AROUTE?1:o(r)}}catch(e){}
    /* the start screen: a Kids device opens on #kids */
    try{const s=st(),h=String(location.hash||"").replace(/^#/,"");if(s.start&&(!h||h==="home")&&ls.get("lc125-lic",false))location.hash="#kids";if(/[?&]paid=kids/.test(location.search)&&h!=="kids")location.hash="#kids"}catch(e){}
    D.addEventListener("visibilitychange",()=>{if(D.visibilityState==="hidden"&&pendMin)sync()});
  }
  return{init:init,afterRender:afterRender,mount:mount,version:VERSION,task:task,playBoard:playBoard,boardHTML:boardHTML,data:data,css:css,_t:{earnFor:earnFor,earn:earn,rewLeft:rewLeft,peopleHTML:peopleHTML,rewardHTML:rewardHTML,botMove:botMove,hangs:hangs,material:material,milestoneOk:milestoneOk,levelOpen:levelOpen,gateSum:gateSum,passTurn:passTurn,boardHTML:boardHTML,st:st,FREE:FREE}};
})();
/*@@end lc125*/
