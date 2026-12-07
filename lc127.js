/*@@module lc127*/
const LC127=(()=>{
  "use strict";
  /* LC127 (build 9.94.0): #premove, the endgame and premove trainer on the clock. Six won endgames everybody must finish fast
     (queen mate, rook mate, the two-rook ladder, queen and rook ladder, the back-rank mate, king and queen from the centre), each with
     its technique and the rules for safe premoves. The clock follows the rating: 60 s under 1000, then 45 / 35 / 25 / 20 s. The
     defending king plays the toughest simple defence (stays central, keeps its squares, takes a piece you leave hanging). Moves made
     while the king "thinks" are premoves: they are played at once when they are legal, else dropped (like Lichess). Win = mate in
     time; lost = time out, stalemate, a piece lost, or 50 moves. Practice mode has no clock. Best times stay on the device (lc127).
     Uses LC126's board. No server, no engine needed. Suite: python tests/run.py r994. */
  const VERSION="9.94.0",ROUTE="premove";
  const D=document,Q=(s,r)=>(r||D).querySelector(s);
  const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const ic=n=>{try{return icon(n)}catch(e){return""}};
  const ls={get:(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
  const route=()=>{let h="";try{h=decodeURIComponent(String(location.hash||"").replace(/^#/,"")).toLowerCase()}catch(e){h=""}return h.split(/[\/?&]/)[0]};
  const rating=()=>{try{const r=+V34.myRating();if(r>0)return r}catch(e){}try{return +(App.profile||{}).elo||0}catch(e){return 0}};
  /* the clock by rating (pure) */
  const secondsFor=r=>r>=2200?20:r>=1800?25:r>=1400?35:r>=1000?45:60;
  const EG=[
    {id:"kq",title:"Queen mate",fens:["8/8/8/4k3/8/8/8/3QK3 w - - 0 1","8/8/3k4/8/8/8/1Q6/6K1 w - - 0 1","8/5k2/8/8/8/2Q5/8/K7 w - - 0 1"],
      how:["Keep the queen a knight's jump away from their king: it cuts the box smaller with every move.","When their king is on the edge, stop: bring your king next to it.","Mate with the queen next to their king, protected by yours."],
      pre:["Premove the queen's box move only when their king has ONE square left.","Before you premove, count their king's moves: zero moves without check = stalemate."]},
    {id:"kr",title:"Rook mate",fens:["8/8/8/4k3/8/8/8/R3K3 w - - 0 1","8/2k5/8/8/8/8/8/4K2R w - - 0 1","8/8/5k2/8/8/8/8/R5K1 w - - 0 1"],
      how:["Cut their king off with the rook on a rank or a file.","Walk your king up. When the kings stand face to face (opposition), check: the box gets one line smaller.","Not in opposition? A waiting rook move (along the cut line) makes it happen."],
      pre:["Waiting moves are safe premoves: the rook stays on its line, far from their king.","Never premove a king step into the square next to their king."]},
    {id:"rr",title:"Two-rook ladder",fens:["8/8/8/4k3/8/8/8/R6R w - - 0 1","6k1/8/8/8/8/8/R7/1R4K1 w - - 0 1","8/8/3k4/8/8/8/8/RR4K1 w - - 0 1"],
      how:["One rook cuts a rank, the other checks on the next one: the king must step back.","Keep the rooks far from their king (on the other side of the board).","Repeat until the edge: mate."],
      pre:["In the ladder, the next check is always safe to premove: the other rook guards the rank.","If their king comes close to a rook, move it to the far side first (no premove)."]},
    {id:"qr",title:"Queen and rook ladder",fens:["8/8/8/3k4/8/8/8/Q3R1K1 w - - 0 1","5k2/8/8/8/8/8/8/R2Q2K1 w - - 0 1"],
      how:["Same ladder as two rooks: the queen and the rook take turns giving check on the next rank.","Keep both far from their king."],
      pre:["Premove the next ladder check: it is forced every time.","Watch out: the queen checks from far, never next to their king without protection."]},
    {id:"br",title:"The back-rank mate",fens:["6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1","1k6/ppp5/8/8/8/8/8/6RK w - - 0 1","6k1/5pp1/7p/8/8/8/8/3R2K1 w - - 0 1"],
      how:["Their king is locked in by its own pawns.","Give check on the last rank with the rook: if nothing can block or take, it is mate.","Luft (h6 for them) breaks it: then cut the king off first."],
      pre:["A back-rank mate is a one-move shot: look before the premove, then play it at once.","Do not premove when they can push a pawn to give their king air."]},
    {id:"kq2",title:"King and queen from the centre",fens:["8/8/8/3k4/8/8/2Q5/7K w - - 0 1","8/8/4k3/8/8/1Q6/8/K7 w - - 0 1"],
      how:["Start with the queen's box from far away.","Your king walks the whole way: count its steps, they are part of the plan.","Mate on the edge, the queen protected by the king."],
      pre:["Premove the king's walk while the queen keeps the box: those moves are safe.","Stop premoving when their king has two squares or fewer."]}
  ];
  const ST=()=>Object.assign({won:{},tries:0,mode:"clock"},ls.get("lc127",{}));
  const save=s=>ls.set("lc127",s);
  /* the defending king (pure): take a hanging piece; else the move that keeps the most room (distance from the edge, own moves next) */
  function defend(fen,rnd){
    rnd=rnd||Math.random;const g=new Chess();if(!g.load(fen))return null;
    const ms=g.moves({verbose:true});if(!ms.length)return null;
    const edge=sq=>{const f="abcdefgh".indexOf(sq[0]),r=+sq[1]-1;return Math.min(f,7-f,r,7-r)};
    let best=null,bs=-1e9;
    ms.forEach(m=>{
      let sc=0;
      if(m.captured){const t=new Chess(g.fen());t.move(m);const safe=!t.moves({verbose:true}).some(x=>x.to===m.to&&x.captured);sc+=safe?1000:200}
      const t=new Chess(g.fen());t.move(m);
      if(t.in_checkmate())sc+=5000;
      sc+=edge(m.to)*10;
      const f=t.fen().split(" ");f[1]="b";f[3]="-";const t2=new Chess();const mob=t2.load(f.join(" "))?t2.moves().length:0;sc+=mob*2;
      sc+=rnd();
      if(sc>bs){bs=sc;best=m}
    });
    return best?{from:best.from,to:best.to,promotion:best.promotion||"q"}:null;
  }
  /* material of the attacker (pure): a lost piece ends the try */
  const pieces=(fen,c)=>{const b=String(fen).split(" ")[0];let n=0;for(const ch of b)if(/[qrbn]/i.test(ch)&&((ch===ch.toUpperCase())===(c==="w")))n++;return n};
  let cur=null,timer=null;
  function stop(){clearInterval(timer);timer=null;cur=null}
  function listHTML(){
    const s=ST(),secs=secondsFor(rating());
    return'<section class="lc127" data-lc127-list><h1>'+ic("stopwatch")+' Endgames on the clock</h1><p>Six won endgames you must finish fast. Your clock: <b>'+secs+' seconds</b> each'+(rating()?" (your rating "+rating()+")":"")+'. Moves you make while their king thinks are <b>premoves</b>: played at once if they are legal.</p>'
      +'<div class="btn-row"><button type="button" class="btn btn-'+(s.mode==="clock"?"primary":"quiet")+' btn-sm" data-lc127-mode="clock">'+ic("stopwatch")+' On the clock</button><button type="button" class="btn btn-'+(s.mode==="practice"?"primary":"quiet")+' btn-sm" data-lc127-mode="practice">Practice (no clock)</button></div>'
      +'<div class="lc127-grid">'+EG.map(e=>{const w=s.won[e.id];return'<button type="button" class="panel lc127-eg'+(w?" is-won":"")+'" data-lc127-go="'+e.id+'"><b>'+E(e.title)+"</b><small>"+(w?ic("trophy")+" best "+w.best.toFixed(1)+" s left":"Not won yet")+"</small></button>"}).join("")+"</div></section>";
  }
  function playHTML(e){
    return'<section class="lc127" data-lc127-play><div class="btn-row"><button type="button" class="btn btn-quiet btn-sm" data-lc127-back>← All endgames</button></div><h1>'+E(e.title)+'</h1><div class="lc127-top"><span class="lc127-clock" data-lc127-clock></span><span class="small muted" data-lc127-msg>You are White. Mate the king.</span></div>'
      +'<div class="lc127-bw" data-lc127-board></div><div class="btn-row"><button type="button" class="btn btn-ghost btn-sm" data-lc127-again>'+ic("rotate-left")+' Start again</button></div>'
      +'<details class="lc127-how" open><summary>'+ic("lightbulb")+" The technique</summary><ol>"+e.how.map(x=>"<li>"+E(x)+"</li>").join("")+'</ol></details><details class="lc127-how"><summary>'+ic("forward-fast")+" Safe premoves</summary><ul>"+e.pre.map(x=>"<li>"+E(x)+"</li>").join("")+"</ul></details></section>";
  }
  function start(v,id){
    const e=EG.filter(x=>x.id===id)[0];if(!e)return;stop();
    const s=ST(),practice=s.mode==="practice",fen=e.fens[Math.floor(Math.random()*e.fens.length)];
    v.innerHTML=playHTML(e);
    const clock=Q("[data-lc127-clock]",v),msg=Q("[data-lc127-msg]",v);
    let left=secondsFor(rating()),over=false,thinking=false,moves=0,last=Date.now();
    const show=()=>{clock.textContent=practice?"Practice":left.toFixed(1)+" s";clock.className="lc127-clock"+(practice?"":left<10?" is-low":"")};
    const end=(won,why)=>{if(over)return;over=true;clearInterval(timer);
      const x=ST();x.tries=(+x.tries||0)+1;
      if(won&&!practice){const b=x.won[e.id];if(!b||left>b.best)x.won[e.id]={best:Math.max(0,left),at:Date.now()};try{if(typeof V6!=="undefined"&&V6.addXp)V6.addXp("theory",15,{noBench:true,noFw:true})}catch(z){}}
      save(x);
      msg.innerHTML=won?"<b>Mate"+(practice?"":" with "+left.toFixed(1)+" s left")+"!</b>"+(practice?" Now try it on the clock.":""):"<b>"+E(why)+"</b> Start again.";
      msg.className="small "+(won?"lc127-ok":"lc127-bad");
      if(cur)cur.over=true;
    };
    const tick=()=>{if(over||thinking||practice)return;const n=Date.now();left-=(n-last)/1000;last=n;if(left<=0){left=0;show();end(false,"Time is up.")}else show()};
    const B=LC126.board(Q("[data-lc127-board]",v),fen,{side:"w",premove:true,locked:()=>over,onMove:(m,g)=>{after(g);return true}});
    cur={id:id,B:B,over:false};
    function after(g){
      moves++;
      if(g.in_checkmate()){end(true);return}
      if(g.in_stalemate()){end(false,"Stalemate: their king has no move and is not in check. That is a draw.");return}
      if(g.in_draw()||g.in_threefold_repetition()||moves>=50){end(false,"A draw: too many moves.");return}
      thinking=true;
      setTimeout(()=>{
        if(over)return;
        const d=defend(g.fen());if(!d){end(false,"A draw.");return}
        const before=pieces(g.fen(),"w");B.move(d);
        if(pieces(B.g.fen(),"w")<before){thinking=false;end(false,"Their king took your piece.");return}
        if(B.g.in_draw()){thinking=false;end(false,"A draw: not enough material left.");return}
        thinking=false;last=Date.now();
        const pm=B.premove();
        if(pm){const r=B.playPre();if(r){left-=0.1;show();after(B.g);return}msg.textContent="Premove dropped: it was not legal any more."}
      },350+Math.round(Math.random()*350));
    }
    show();timer=setInterval(tick,100);
  }
  function mount(v){
    v.innerHTML=listHTML();
    v.addEventListener("click",e=>{
      const g=e.target.closest("[data-lc127-go]");if(g){start(v,g.getAttribute("data-lc127-go"));return}
      if(e.target.closest("[data-lc127-again]")&&cur){start(v,cur.id);return}
      if(e.target.closest("[data-lc127-back]")){stop();v.innerHTML=listHTML();return}
      const m=e.target.closest("[data-lc127-mode]");if(m){const s=ST();s.mode=m.getAttribute("data-lc127-mode");save(s);v.innerHTML=listHTML()}
    });
    return()=>stop();
  }
  function css(){
    if(Q("#lc127-css"))return;const s=D.createElement("style");s.id="lc127-css";
    s.textContent=".lc127{display:grid;gap:10px}.lc127 h1{margin:0;font-size:1.3rem}.lc127 p{margin:0}.lc127-grid{display:grid;gap:8px;grid-template-columns:repeat(auto-fit,minmax(150px,1fr))}"
      +".lc127-eg{display:grid;gap:2px;text-align:left;padding:12px;cursor:pointer;color:#e2e8f0}.lc127-eg.is-won{border-color:#4ade80}.lc127-eg small{color:#94a3b8}"
      +".lc127-top{display:flex;gap:10px;align-items:center;flex-wrap:wrap}.lc127-clock{font-variant-numeric:tabular-nums;font-weight:800;font-size:1.4rem;background:#1e293b;border:1px solid #334155;border-radius:10px;padding:2px 12px}.lc127-clock.is-low{color:#f87171;border-color:#f87171}"
      +".lc127-bw{width:min(100%,420px)}.lc127-how summary{cursor:pointer;font-weight:700}.lc127-how ol,.lc127-how ul{margin:6px 0;padding-left:18px;font-size:14px}.lc127-ok{color:#4ade80}.lc127-bad{color:#fca5a5}";
    D.head.appendChild(s);
  }
  function afterRender(r){if(String(r||"")!==ROUTE)stop()}
  function init(){
    css();
    try{if(typeof MOUNT!=="undefined"){MOUNT[ROUTE]=mount;try{DOC_TITLES[ROUTE]="Endgames on the clock"}catch(x){}}}catch(e){}
    try{const lv=LC26.levels,o=lv.minLevel;if(!lv.__lc127){lv.__lc127=1;lv.minLevel=r=>r===ROUTE?1:o(r)}}catch(e){}
  }
  return{init:init,afterRender:afterRender,mount:mount,version:VERSION,_t:{secondsFor:secondsFor,defend:defend,pieces:pieces,EG:EG,cur:()=>cur}};
})();
/*@@end lc127*/
