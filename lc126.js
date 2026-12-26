/*@@module lc126*/
const LC126=(()=>{
  "use strict";
  /* LC126 (build 9.94.0): the in-app DM funnel, the MSPC framework from every game, and the training results.
     0. Personal invite link (made in the Social Media Manager, sql lc126_invites): ?inv=<token> is kept on the device, the review of the
        last game runs (the link carries ?u=&site=), and when the person signs in the conversation from Instagram / TikTok / ManyChat is
        copied into the coach chat with Kyenzo, followed by his message with the board card of their biggest blunder (lc126_invite_claim).
        A card in the chat (cta.card) is drawn here as a PNG (canvas: board, red arrow = the move played, green = the better move, caption)
        with "Save image"; the card's button opens #fix-moment: find the better move yourself first, then Kyenzo's next message
        (inv_fixed: the tendency, "Make my training schedule"). Value first: the blunder, then the framework, the schedule, Pro.
     1. Framework: every analysed game (LC119) updates the Working Points; "Make my framework" on #system reads the last 200 games
        (Chess.com / Lichess) and analyses them in the background. ONE chapter for the primary Working Point (chapterFor: the MSPC
        letter, the rating, the phase), what each leak costs in Elo (eloCost: win chance lost per game -> rating points, an estimate),
        and after every Trim the exact spot in the opening course where the game left it (openingExit), with "Learn the right move".
     2. Onboarding: the Level 2 sheet of the first review shows the biggest tendency, the MSPC System page and "Make my training schedule"
        (#schedule: 3 sessions a week built from the Working Point and its chapter); a small puzzle while the first review loads; a note
        after every new game ("Move 23: a blunder, … See the full analysis" / "You left your opening course at move 7"), in the bell and
        as one LC88 step; Kyenzo's in-app messages on day 2 / 3 / 7 and at milestones (lc126_dm: the server decides, once each).
     3. Training: My Mistakes and today's session on Home, Pre-Game Focus ("I'm going to play a game": one Working Point, its alarm
        signal, one active thought for every move), weekly and monthly progress (#progress).
     Everything except the invite, the messages and the claim stays on the device. Suite: python tests/run.py r994. */
  const VERSION="9.113.0";
  const D=document,Q=(s,r)=>(r||D).querySelector(s),QA=(s,r)=>Array.from((r||D).querySelectorAll(s));
  const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const ic=n=>{try{return icon(n)}catch(e){return""}};
  const say=(m,k)=>{try{toast(m,k||"")}catch(e){}};
  const ls={get:(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
  const route=()=>{let h="";try{h=decodeURIComponent(String(location.hash||"").replace(/^#/,"")).toLowerCase()}catch(e){h=""}return h.split(/[\/?&]/)[0]};
  const owner=()=>{try{return !!(LC49.owner()||Admin.active)}catch(e){return false}};
  const sess=()=>{try{return LC26.sync.session()}catch(e){return null}};
  async function tok(){try{return await LC26.sync.token()}catch(e){return""}}
  async function rpc(fn,args){
    try{const t=await tok();if(!t)return{status:401,data:null};
      return await LC26.sync.http("/rest/v1/rpc/"+fn,{method:"POST",headers:{Authorization:"Bearer "+t},body:JSON.stringify(args||{})})}catch(e){return{status:0,data:null}}
  }
  function endpoint(){let u="",k="";try{const c=CONFIG.features.supabase;u=c.url;k=c.anonKey}catch(e){}return/^https:\/\//.test(u||"")&&k?{u:String(u).replace(/\/+$/,""),k:k}:null}
  async function anon(fn,args){
    const ep=endpoint();if(!ep)return null;
    try{const r=await fetch(ep.u+"/rest/v1/rpc/"+fn,{method:"POST",credentials:"omit",headers:{"Content-Type":"application/json",apikey:ep.k,Authorization:"Bearer "+ep.k},body:JSON.stringify(args||{})});return r.ok?await r.json():null}catch(e){return null}
  }
  const dev=()=>{try{return deviceId()}catch(e){return""}};
  const myName=()=>{try{return String((App.profile||{}).name||"").split(" ")[0].slice(0,40)}catch(e){return""}};
  const rating=()=>{try{const r=+V34.myRating();if(r>0)return r}catch(e){}try{return +(App.profile||{}).elo||0}catch(e){return 0}};
  const dayKey2=d=>{const x=d?new Date(d):new Date();return x.getFullYear()+"-"+String(x.getMonth()+1).padStart(2,"0")+"-"+String(x.getDate()).padStart(2,"0")};
  const LET={M:"Move",S:"Specifics",P:"Priorities",C:"Calculation",T:"Clock"};
  const csan=s=>{try{if(typeof cleanSan==="function")return cleanSan(s)}catch(e){}return String(s||"").replace(/[+#!?]+$/g,"")};

  /* ================= pure helpers (_t) ================= */
  /* win chance lost per game (percentage points) -> rating points: about half of a swing turns into a lost result, and around a 50 %
     score one point of expected score per game is worth about 694 Elo (d score / d Elo = ln10/400 * 0.25). An estimate, never a promise. */
  function eloCost(perGame){const dS=Math.max(0,Math.min(.5,(+perGame||0)/100*.5));return Math.min(400,Math.round(dS/0.00144/5)*5)}
  /* the LC119 profile -> what each letter costs: [{k, perGame, elo, share}] */
  function costs(P){
    if(!P||!P.games)return[];
    const wl=P.wl||{},lk=P.lk||{};let tot=0;
    const rows=Object.keys(LET).map(k=>{const w=wl[k]!=null?+wl[k]:(+lk[k]||0)*15;tot+=w;return{k:k,w:w}});
    return rows.filter(r=>r.w>0).map(r=>({k:r.k,perGame:Math.round(r.w/P.games*10)/10,elo:eloCost(r.w/P.games),share:tot?r.w/tot:0})).sort((a,b)=>b.elo-a.elo||b.share-a.share);
  }
  /* ONE lesson for the primary Working Point: [beginner, 1200+, 1600+, 2000+] per letter (lesson ids of lists.mgthemes) */
  const MG={
    M:["mgt-ch_t0_01","mgt-ch_t1_02","mgt-ch_t2_01","mgt-ch_t3b_01"],
    S:["mgt-ch_t0_04","mgt-ch_t0_06","mgt-ch_t2_05","mgt-ch_t3a_01"],
    P:["mgt-ch_t0_02","mgt-ch_t0_05","mgt-ch_t1_03","mgt-ch_t3b_04"],
    C:["mgt-ch_t0_05","mgt-ch_t1_03","mgt-ch_t3b_08","mgt-ch_t3b_08"]};
  const tierOf=r=>r>=2000?3:r>=1600?2:r>=1200?1:0;
  function chapterFor(k,r,phase,lists){
    const L=lists||{},mg=L.mgthemes||[],eg=L.egthemes||[];
    if(k==="T")return{kind:"route",id:"premove",href:"#premove",title:"Endgames on the clock (premove trainer)",why:"Your leak is the clock: win the basic endgames fast and safely, with premoves."};
    if(phase==="endgame"&&eg.length){
      const t=tierOf(r),pick=eg.filter(x=>+x.lvl===Math.min(5,t+1))[0]||eg[0];
      return{kind:"eg",id:pick.id,title:pick.title,chap:pick.chapTitle||"",lvl:+pick.lvl||1,href:"#endgame",why:"Most of your points go in the endgame."};
    }
    const ids=MG[k]||MG.S,id=ids[tierOf(r)],x=mg.filter(m=>m.id===id)[0]||mg.filter(m=>ids.indexOf(m.id)>=0)[0];
    if(!x)return null;
    return{kind:"mg",id:x.id,title:x.title,lvl:+x.lvl||1,href:"#middlegame",why:"Your biggest leak is "+(LET[k]||k)+" ("+k+" of MSPC). This lesson trains exactly that."};
  }
  /* where a game left the opening course: the deepest position of a course on the player's side that the game reached.
     trees = [{id, title, group, side, root, idx}]; sans = the game's moves; returns null when the course is not reached (under 4 plies) */
  function openingExit(sans,color,trees,clean){
    const cs=clean||csan,path=[];let best=null;
    const list=(trees||[]).filter(t=>t&&t.idx&&(!color||t.side===color)&&!/model games/i.test(t.group||""));
    for(let i=0;i<Math.min(sans.length,40);i++){
      path.push(cs(sans[i]));const p=path.join(" ");
      const hit=list.filter(t=>t.idx[p]);
      if(!hit.length)break;
      best={i:i,p:p,trees:hit};
    }
    if(!best||best.i<3)return null;
    const ply=best.i+1;   /* the first move NOT in the course (or the end of the game) */
    const t=best.trees[0],node=t.idx[best.p],kids=(node&&node.kids||[]).map(n=>n.san);
    if(!kids.length&&ply>=sans.length)return null;   /* the game ended inside the course */
    const no=Math.floor(ply/2)+1,side=ply%2===0?"w":"b",mine=side===color;
    return{tree:t.id,title:t.title,group:t.group,ply:ply,no:no,side:side,mine:mine,played:sans[ply]||"",course:kids.slice(0,3),path:best.p,
      label:no+(side==="w"?".":"...")};
  }
  /* the line of that chapter that goes through the course's move at the exit (the lowest level first) */
  function exitLine(ex,lines,clean){
    if(!ex)return null;const cs=clean||csan,want=ex.course.map(s=>ex.path+" "+cs(s));
    const ls=(lines||[]).filter(l=>l.tree===ex.tree&&l.treePath&&want.some(w=>l.treePath===w||l.treePath.indexOf(w+" ")===0)).sort((a,b)=>(+a.lvl||0)-(+b.lvl||0));
    return ls[0]||null;
  }
  /* the 3-session week: A = Think on the leak, B = Theory (the chapter), C = Play + Trim + My Mistakes */
  const DAYN=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
  function planFor(wp,ch,days){
    const k=wp&&wp.k||"M",d=(Array.isArray(days)&&days.length===3?days:[1,3,6]).map(x=>Math.max(0,Math.min(6,Math.round(+x)))).sort((a,b)=>a-b);
    return{v:1,at:Date.now(),k:k,wp:wp&&wp.text||LET[k],days:d,ch:ch||null,done:{},
      s:[{id:"A",title:"Think: "+(LET[k]||k),min:20,steps:["10 positions in the MSPC trainer, saying "+k+" out loud on every move","5 of your own mistakes (My Mistakes)"],href:"#think"},
         {id:"B",title:"Theory: "+(ch&&ch.title||"your opening"),min:25,steps:[ch?"The lesson "+ch.title+": learn, then train":"One chapter of your opening course","Your opening line where your last game left the course"],href:ch&&ch.href||"#openings"},
         {id:"C",title:"Play and review",min:30,steps:["Pre-Game Focus, then one rapid game (10+ minutes)","Trim that game and fix its worst moment"],href:"#trim"}]};
  }
  function sessionOn(plan,date){if(!plan||!plan.days)return null;const d=new Date(date||Date.now()).getDay(),i=plan.days.indexOf(d);return i<0?null:plan.s[i]}
  function planLine(plan){return plan&&plan.days?plan.days.map((d,i)=>DAYN[d]+" "+plan.s[i].title.split(":")[0]).join(", "):""}
  /* the biggest mistake of the first review (LC42's list, cp loss) as a chat card */
  function cardOf(x,side){
    if(!x||!x.fen)return null;
    const p=x.played||{},bu=String(x.bestUci||"");
    return{fen:x.fen,from:p.from||"",to:p.to||"",bfrom:bu.slice(0,2),bto:bu.slice(2,4),san:p.san||"",best:x.bestSan||"",no:+x.no||0,side:side||String(x.fen).split(" ")[1]||"w",
      title:"Move "+(+x.no||"?")+": "+(p.san||"")+(x.bestSan?" · better: "+x.bestSan:""),text:String(x.text||"").slice(0,300)};
  }
  function bestOf(list){return(list||[]).filter(x=>x&&x.fen).slice().sort((a,b)=>(+b.loss||0)-(+a.loss||0))[0]||null}
  /* an LC119 summary's worst moment (win% loss) as a card */
  function cardOfWorst(w,g){
    if(!w||!w.fen)return null;
    let from="",to="",bf="",bt="";
    try{const c=new Chess(w.fen),m=c.move(w.san,{sloppy:true});if(m){from=m.from;to=m.to}}catch(e){}
    try{if(w.best){const c=new Chess(w.fen),m=c.move(w.best,{sloppy:true});if(m){bf=m.from;bt=m.to}}}catch(e){}
    const no=Math.floor((+w.i||0)/2)+1,side=String(w.fen).split(" ")[1]||"w";
    return{fen:w.fen,from:from,to:to,bfrom:bf,bto:bt,san:w.san||"",best:w.best||"",no:no,side:side,title:"Move "+no+(side==="w"?".":"...")+w.san+(w.best?" · better: "+w.best:""),
      text:(w.cls==="blunder"?"A blunder":"A mistake")+" on "+(LET[w.k]||"Specifics")+" ("+w.k+" of MSPC)."};
  }

  /* ================= the board as SVG / PNG (the same drawing as functions/social/board.js) ================= */
  function boardSvg(o){
    o=o||{};let B=null;try{const c=new Chess();if(!c.load(o.fen))return null;B=c.board()}catch(e){return null}
    const size=Math.max(160,Math.min(1080,Math.round(+o.size||480))),s=size/8,flip=!!o.flip,F="abcdefgh";
    const xy=sq=>{const f=F.indexOf(sq[0]),r=+sq[1]-1;return flip?[(7-f)*s,r*s]:[f*s,(7-r)*s]};
    const ok=q=>/^[a-h][1-8]$/.test(q||"");
    let h='<svg xmlns="http://www.w3.org/2000/svg" width="'+size+'" height="'+size+'" viewBox="0 0 '+size+" "+size+'">';
    for(let r=0;r<8;r++)for(let f=0;f<8;f++)h+='<rect x="'+((flip?7-f:f)*s).toFixed(1)+'" y="'+((flip?7-r:r)*s).toFixed(1)+'" width="'+s.toFixed(1)+'" height="'+s.toFixed(1)+'" fill="'+((r+f)%2?"#64748b":"#e2e8f0")+'"/>';
    const hl=(q,c)=>{if(!ok(q))return"";const p=xy(q);return'<rect x="'+p[0].toFixed(1)+'" y="'+p[1].toFixed(1)+'" width="'+s.toFixed(1)+'" height="'+s.toFixed(1)+'" fill="'+c+'" opacity="0.45"/>'};
    if(ok(o.from)&&ok(o.to))h+=hl(o.from,"#f87171")+hl(o.to,"#f87171");
    if(ok(o.bfrom)&&ok(o.bto))h+=hl(o.bfrom,"#4ade80")+hl(o.bto,"#4ade80");
    for(let r=0;r<8;r++)for(let f=0;f<8;f++){const p=B[r][f];if(!p)continue;const k=p.color+p.type.toUpperCase(),svg=(typeof PIECE_SVG!=="undefined"&&PIECE_SVG[k])||"";if(!svg)continue;
      h+='<g transform="translate('+((flip?7-f:f)*s).toFixed(1)+","+((flip?7-r:r)*s).toFixed(1)+") scale("+(s/45).toFixed(4)+')">'+svg.replace(/^<svg[^>]*>/,"").replace(/<\/svg>$/,"")+"</g>"}
    const arrow=(a,b,c)=>{const p=xy(a),q=xy(b),ax=p[0]+s/2,ay=p[1]+s/2,bx=q[0]+s/2,by=q[1]+s/2,L=Math.hypot(bx-ax,by-ay)||1,ux=(bx-ax)/L,uy=(by-ay)/L,hd=s*.42,ex=bx-ux*hd*.55,ey=by-uy*hd*.55,px=-uy,py=ux;
      const t=[[bx,by],[ex-ux*hd*.45+px*hd*.5,ey-uy*hd*.45+py*hd*.5],[ex-ux*hd*.45-px*hd*.5,ey-uy*hd*.45-py*hd*.5]];
      return'<line x1="'+ax.toFixed(1)+'" y1="'+ay.toFixed(1)+'" x2="'+(ex-ux*hd*.4).toFixed(1)+'" y2="'+(ey-uy*hd*.4).toFixed(1)+'" stroke="'+c+'" stroke-width="'+(s*.14).toFixed(1)+'" stroke-linecap="round" opacity="0.85"/><polygon points="'+t.map(z=>z[0].toFixed(1)+","+z[1].toFixed(1)).join(" ")+'" fill="'+c+'" opacity="0.9"/>'};
    if(ok(o.from)&&ok(o.to))h+=arrow(o.from,o.to,"#ef4444");
    if(o.showBest!==false&&ok(o.bfrom)&&ok(o.bto))h+=arrow(o.bfrom,o.bto,"#22c55e");
    /* 9.138.0: a shape next to the colour, for who does not see red and green apart: a cross on the move from the game, a tick on the better one */
    const mark=(q,c,d)=>{const p=xy(q),r=s*.19,x=p[0]+s-r*1.02,y=p[1]+r*1.02;return'<circle cx="'+x.toFixed(1)+'" cy="'+y.toFixed(1)+'" r="'+r.toFixed(1)+'" fill="'+c+'"/><path d="'+d.map((l,i)=>l.map((z,j)=>(j?"L":"M")+(x+z[0]*r).toFixed(1)+" "+(y+z[1]*r).toFixed(1)).join("")).join("")+'" fill="none" stroke="#fff" stroke-width="'+(r*.26).toFixed(1)+'" stroke-linecap="round" stroke-linejoin="round"/>'},
      best=o.showBest!==false&&ok(o.bfrom)&&ok(o.bto);
    if(ok(o.from)&&ok(o.to)&&!(best&&o.bto===o.to))h+=mark(o.to,"#dc2626",[[[-.36,-.36],[.36,.36]],[[.36,-.36],[-.36,.36]]]);
    if(best)h+=mark(o.bto,"#15803d",[[[-.42,.02],[-.1,.34],[.44,-.32]]]);
    /* 9.117.0: drawn marks and arrows ({ann: [{f, t, c}] arrows, [{s, c}] rings}, colour = a hex) */
    const col=c=>/^#[0-9a-fA-F]{6}$/.test(c||"")?c:"#22c55e";
    (Array.isArray(o.ann)?o.ann:[]).slice(0,40).forEach(a=>{if(!a)return;
      if(ok(a.s)){const p=xy(a.s);h+='<circle cx="'+(p[0]+s/2).toFixed(1)+'" cy="'+(p[1]+s/2).toFixed(1)+'" r="'+(s*.44).toFixed(1)+'" fill="none" stroke="'+col(a.c)+'" stroke-width="'+(s*.09).toFixed(1)+'" opacity="0.9"/>'}
      else if(ok(a.f)&&ok(a.t)&&a.f!==a.t)h+=arrow(a.f,a.t,col(a.c))});
    return h+"</svg>";
  }
  /* the card as a PNG: the board (red = played, green = better) and a caption band */
  function wrapLines(ctx,text,maxW){const words=String(text||"").split(/\s+/).filter(Boolean),out=[];let cur="";words.forEach(w=>{const t=cur?cur+" "+w:w;if(ctx.measureText(t).width>maxW&&cur){out.push(cur);cur=w}else cur=t});if(cur)out.push(cur);return out}
  function cardPng(card,o){
    o=o||{};
    return new Promise(res=>{
      const svg=boardSvg({fen:card.fen,from:card.from,to:card.to,bfrom:card.bfrom,bto:card.bto,flip:card.side==="b",size:o.big?960:480,showBest:o.showBest!==false});if(!svg){res("");return}
      const img=new Image();
      img.onload=()=>{
        try{
          const cv=D.createElement("canvas");
          if(o.big){/* 9.131.0: a picture for a chat (LC185): sharp on a phone, and the words can be read at 250 pixels wide */
            const S=960,cap2=222;cv.width=S;cv.height=S+cap2;const c=cv.getContext("2d"),ff=" system-ui,-apple-system,Segoe UI,Roboto,sans-serif";c.fillStyle="#0f172a";c.fillRect(0,0,S,S+cap2);c.drawImage(img,0,0,S,S);
            c.fillStyle="#38bdf8";c.font="700 56px"+ff;c.fillText(String(card.title||"").slice(0,32),36,S+76);c.fillStyle="#e2e8f0";c.font="38px"+ff;wrapLines(c,card.text||"",S-72).slice(0,1).forEach(l=>c.fillText(l,36,S+134));
            c.fillStyle="#94a3b8";c.font="26px"+ff;c.fillText("Lanckriet Chess · "+(o.foot||""),36,S+192);res(cv.toDataURL("image/png"));return}
          const W=480,cap=card.text?120:76;cv.width=W;cv.height=W+cap;const g=cv.getContext("2d");
          g.fillStyle="#0f172a";g.fillRect(0,0,W,W+cap);g.drawImage(img,0,0,W,W);
          g.fillStyle="#38bdf8";g.font="700 20px system-ui,-apple-system,Segoe UI,Roboto,sans-serif";g.fillText(String(card.title||"Your biggest mistake").slice(0,48),16,W+32);
          g.fillStyle="#cbd5e1";g.font="15px system-ui,-apple-system,Segoe UI,Roboto,sans-serif";
          wrapLines(g,card.text||"",W-32).slice(0,3).forEach((l,i)=>g.fillText(l,16,W+58+i*20));
          g.fillStyle="#64748b";g.font="12px system-ui,sans-serif";g.fillText("Lanckriet Chess · "+(o.foot||"red = played, green = better"),16,W+cap-10);
          res(cv.toDataURL("image/png"));
        }catch(e){res("")}
      };
      img.onerror=()=>res("");
      img.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(svg);
    });
  }
  async function hydrate(){
    for(const f of QA("[data-lc126-card]:not([data-done])")){
      f.setAttribute("data-done","1");let card=null;try{card=JSON.parse(f.getAttribute("data-lc126-card"))}catch(e){}
      if(!card)continue;
      try{ls.set("lc126-card",{card:card,at:Date.now()})}catch(e){}
      const url=await cardPng(card,{showBest:false});
      if(!url){f.innerHTML='<p class="small muted">'+E(card.title||"")+"</p>";continue}
      f.innerHTML='<img src="'+url+'" alt="'+E("Board: "+(card.title||"your biggest mistake"))+'"><figcaption><a href="'+url+'" download="lanckriet-moment.png" class="small">'+ic("download")+" Save image</a></figcaption>";
    }
  }

  /* ================= the small board (click a piece, click a square; premoves while the other side thinks) ================= */
  function miniBoard(host,fen,o){
    o=o||{};const g=new Chess();g.load(fen);let sel="",last=[],pre=null,flip=!!o.flip;
    const img=p=>{try{return"data:image/svg+xml;utf8,"+encodeURIComponent(PIECE_SVG[p.color+p.type.toUpperCase()])}catch(e){return""}};
    const mine=()=>o.side?o.side:g.turn();
    function draw(){
      const b=g.board(),dots=sel?g.moves({square:sel,verbose:true}).map(m=>m.to):[];let h='<div class="lc126-b'+(flip?" is-flip":"")+'">';
      for(let r=0;r<8;r++)for(let c=0;c<8;c++){const rr=flip?7-r:r,cc=flip?7-c:c,sq="abcdefgh"[cc]+(8-rr),p=b[rr][cc];
        h+='<button type="button" class="lc126-sq'+((rr+cc)%2?" is-d":"")+(sel===sq?" is-sel":"")+(last.indexOf(sq)>=0?" is-last":"")+(pre&&(pre.from===sq||pre.to===sq)?" is-pre":"")+'" data-sq="'+sq+'" aria-label="'+sq+(p?" "+p.color+p.type:"")+'">'+(p?'<img src="'+img(p)+'" alt="">':"")+(dots.indexOf(sq)>=0?"<i></i>":"")+"</button>"}
      host.innerHTML=h+"</div>";
    }
    host.onclick=e=>{
      const t=e.target.closest&&e.target.closest("[data-sq]");if(!t)return;const sq=t.getAttribute("data-sq");
      if(o.locked&&o.locked())return;
      const myTurn=g.turn()===mine();
      if(!myTurn){   /* the other side is thinking: a premove */
        if(!o.premove)return;
        const p=g.get(sq);
        if(sel&&sel!==sq){pre={from:sel,to:sq};sel="";draw();if(o.onPremove)o.onPremove(pre);return}
        sel=p&&p.color===mine()?(sel===sq?"":sq):"";if(!sel&&pre){pre=null;if(o.onPremove)o.onPremove(null)}draw();return;
      }
      if(sel&&sel!==sq){const mv=g.moves({square:sel,verbose:true}).find(m=>m.to===sq);
        if(mv){const r=g.move({from:sel,to:sq,promotion:"q"});sel="";last=[r.from,r.to];const keep=o.onMove?o.onMove(r,g):true;if(keep===false){g.undo();last=[]}draw();return}}
      const p=g.get(sq);sel=p&&p.color===g.turn()?(sel===sq?"":sq):"";draw();
    };
    draw();
    return{g:g,draw:draw,
      set:(f,l)=>{g.load(f);sel="";last=Array.isArray(l)?l:[];pre=null;draw()},
      move:m=>{const r=g.move(m,{sloppy:true});if(r)last=[r.from,r.to];draw();return r},
      premove:()=>pre,clearPre:()=>{pre=null;draw()},
      /* play the queued premove when it is legal now, else drop it */
      playPre:()=>{if(!pre)return null;const p=pre;pre=null;const mv=g.moves({square:p.from,verbose:true}).find(m=>m.to===p.to);if(!mv){draw();return false}const r=g.move({from:p.from,to:p.to,promotion:"q"});last=[r.from,r.to];draw();return r},
      flip:f=>{flip=!!f;draw()}};
  }

  /* ================= 0. the invite ================= */
  const K_INV="lc126-inv";
  function readInvite(){
    try{
      const u=new URL(location.href),t=u.searchParams.get("inv");
      if(t&&/^[A-Za-z0-9_-]{8,24}$/.test(t)){
        const cur=ls.get(K_INV,null);if(!cur||cur.t!==t)ls.set(K_INV,{t:t,at:Date.now()});
        u.searchParams.delete("inv");history.replaceState(history.state,"",u.pathname+(u.searchParams.toString()?"?"+u.searchParams.toString():"")+u.hash);
        anon("lc126_invite_open",{p_token:t,p_device:dev()}).then(d=>{if(d&&d.ok){const x=ls.get(K_INV,{});x.name=d.name||"";x.user=d.username||"";x.site=d.site||"";x.msgs=+d.messages||0;ls.set(K_INV,x)}}).catch(()=>{});
      }
    }catch(e){}
  }
  function firstCard(){
    try{const s=Store.get("lc42-onb",null)||{},b=bestOf(s.m&&s.m.list);if(b){let text="";try{const d=LC83.diagnose(LC83.item(b));text=d&&d.what||""}catch(e){}
      return cardOf(Object.assign({},b,{text:text}),b.fen.split(" ")[1])}}catch(e){}
    try{const p=Store.get("lc50-pre",null);if(p&&p.r&&p.r.fen)return cardOf(p.r,p.g&&p.g.color)}catch(e){}
    return null;
  }
  let claiming=false;
  async function claim(){
    const v=ls.get(K_INV,null);if(!v||!v.t||v.done||claiming||!sess()||owner()||window.__lcSim)return;   /* 9.110.0: a simulation keeps the guest DM, never claims it into an account */
    const card=firstCard();if(!card&&Date.now()-(+v.at||0)<20*60e3)return;   /* wait for the first review's mistake (at most 20 minutes) */
    claiming=true;
    try{
      const r=await rpc("lc126_invite_claim",{p_token:v.t,p_card:card,p_ctx:{move:card?(card.no+(card.side==="w"?".":"...")+card.san):"",mistake:card&&card.text||""},p_name:myName()||v.name||""});
      const d=r&&r.data||{};
      if(d.ok||d.error==="claimed"||d.error==="unknown"||d.error==="owner"){v.done=Date.now();v.result=d.ok?"ok":d.error;ls.set(K_INV,v);if(d.ok&&(d.imported||d.sent))say("Your chat with Kyenzo is in the app now: Coach chat.","good")}
    }finally{claiming=false}
  }

  /* ================= #fix-moment: find the better move yourself ================= */
  function fixCard(){const c=ls.get("lc126-card",null);return c&&c.card||firstCard()}
  function mountFix(v){
    const card=fixCard();
    if(!card){v.innerHTML='<section class="panel pad"><h1>Your moment</h1><p class="muted">Review a game first: then your biggest mistake waits here for you.</p><a class="btn btn-primary" href="#trim">Review my last game</a></section>';return null}
    const before=(()=>{try{const c=new Chess();c.load(card.fen);return c.fen()}catch(e){return card.fen}})();
    v.innerHTML='<section class="lc126-page"><h1>'+ic("chess-board")+" Find the better move</h1><p>"+E(card.title||"")+(card.text?"<br><span class=\"muted small\">"+E(card.text)+"</span>":"")+'</p><p class="small">You are '+(card.side==="w"?"White":"Black")+". You played <b>"+E(card.san||"")+'</b>. What is better?</p><div class="lc126-bw" data-lc126-fixb></div><p class="lc126-fb" data-lc126-fb></p><div class="btn-row" data-lc126-fixrow><button type="button" class="btn btn-ghost btn-sm" data-lc126="fix-hint">'+ic("lightbulb")+' Hint</button><button type="button" class="btn btn-quiet btn-sm" data-lc126="fix-show">Show me</button></div></section>';
    let tries=0,hints=0;const fb=Q("[data-lc126-fb]",v);
    const done=async(solved)=>{
      const hb=habit(await profile()),k=topLetter();const tendency=hb?hb.text:(LET[k]?LET[k]+(topWp()&&topWp().text?": "+topWp().text:""):"one move, one lesson");
      fb.className="lc126-fb is-good";fb.innerHTML=(solved?"<b>Yes: "+E(card.best)+".</b> ":"<b>The better move: "+E(card.best)+".</b> ")+(hb?"This is not bad luck: "+E(hb.text)+".":"Your training schedule checks if this mistake keeps coming back in your other games.");
      Q("[data-lc126-fixrow]",v).innerHTML='<a class="btn btn-primary" href="#schedule">'+ic("calendar-check")+' Make my training schedule</a><a class="btn btn-ghost" href="#learn-mspc">'+ic("graduation-cap")+" What is MSPC?</a>";
      try{if(sess())await rpc("lc126_dm",{p_event:"inv_fixed",p_ctx:{tendency:tendency},p_name:myName()})}catch(e){}
      try{if(solved&&typeof V6!=="undefined"&&V6.addXp)V6.addXp("think",10,{noBench:true,noFw:true})}catch(e){}
    };
    const B=miniBoard(Q("[data-lc126-fixb]",v),before,{flip:card.side==="b",onMove:(m)=>{
      if(m.from===card.bfrom&&m.to===card.bto||csan(m.san)===csan(card.best)){done(true);return true}
      tries++;fb.className="lc126-fb is-bad";fb.textContent=m.from===card.from&&m.to===card.to?"That is the move from the game. Look again: what does it allow?":"Not this one. Check, captures, attacks: try again.";
      setTimeout(()=>B.set(before),700);return true}});
    v.addEventListener("click",e=>{const b=e.target.closest("[data-lc126]");if(!b)return;const a=b.getAttribute("data-lc126");
      if(a==="fix-hint"){hints=Math.min(3,hints+1);const h=LC194.hint(before,card.bfrom+card.bto,hints);if(h){if(h.sq){const el=Q('[data-sq="'+h.sq+'"]',v);if(el)el.classList.add("is-hint")}fb.className="lc126-fb";fb.textContent=h.t;b.lastChild.textContent=" "+LC194.hintLabel(hints);if(hints>=3)b.hidden=true}}
      if(a==="fix-show"){B.move({from:card.bfrom,to:card.bto,promotion:"q"});done(false)}});
    return null;
  }

  /* ================= 1. framework helpers ================= */
  const lists=()=>{try{return{mgthemes:CONTENT.mgthemes||[],egthemes:CONTENT.egthemes||[]}}catch(e){return{}}};
  function topWp(){try{const a=Framework.active().filter(p=>!p.arch);if(!a.length)return null;const sc=p=>(+p.sev||0)+(+p.freq||0)+(+p.pers||0);return a.slice().sort((x,y)=>sc(y)-sc(x))[0]}catch(e){return null}}
  function topLetter(){const w=topWp();if(w&&w.cat)return w.cat;try{const s=Store.get("lc42-onb",null),l=s&&s.m&&s.m.leaks;if(l){const k=Object.keys(l).sort((a,b)=>l[b]-l[a])[0];if(k&&l[k])return k}}catch(e){}return""}
  /* 9.125.0: "a pattern" needs more than one mistake: the analysed games when there are 5 or more, else the mistakes of the one reviewed game */
  function habit(P){
    const c=costs(P)[0];if(c&&P.games>=5)return{k:c.k,text:"in your last "+P.games+" analysed games, "+(LET[c.k]||c.k)+" cost you the most"};
    try{const l=(Store.get("lc42-onb",null)||{}).m.leaks||{},ks=Object.keys(l).sort((a,b)=>l[b]-l[a]),n=ks.reduce((a,k)=>a+(+l[k]||0),0);if(+l[ks[0]]>=2)return{k:ks[0],text:l[ks[0]]+" of the "+n+" mistakes in this game are the same step, "+(LET[ks[0]]||ks[0])}}catch(e){}
    return null;
  }
  let profC={at:0,P:null};
  async function profile(){
    const r=typeof LC119!=="undefined"&&LC119._t.rev?LC119._t.rev():0;if(profC.P&&profC.r===r&&Date.now()-profC.at<60e3)return profC.P;
    try{if(typeof LC119==="undefined")return null;const g=await LC119._t.all();const P=LC119._t.profile(g);profC={at:Date.now(),P:P,r:r};return P}catch(e){return null}
  }
  function phaseOf(P){if(!P||!P.ph)return"";const ph=P.ph,k=Object.keys(ph).sort((a,b)=>ph[b]-ph[a])[0];return ph[k]>0?k:""}
  async function recommendation(){
    /* 9.125.0: without one analysed game or reviewed mistake nothing is known yet: a first lesson for everyone, never "your biggest leak" */
    const P=await profile(),k0=topLetter();
    const c=costs(P),lead=c[0],known=!!(lead||k0),k=k0||"M";
    const ch=chapterFor(lead&&lead.k||k,rating(),P&&P.games>=5&&phaseOf(P)==="endgame"&&(P.ph.endgame>(P.ph.middlegame||0)*1.2)?"endgame":"",lists());
    if(!known&&ch)ch.why="A good first lesson at every rating. Once your games are analysed, the lesson for your own biggest leak stands here.";
    else if(ch&&ch.kind==="mg"&&!(P&&P.games>=5))ch.why="Most mistakes in the "+(P&&P.games>1?P.games+" games":"game")+" you had reviewed so far are on "+(LET[k]||k)+" ("+k+" of MSPC). This lesson trains exactly that.";
    return{k:lead&&lead.k||k,ch:ch,costs:c,P:P,known:known};
  }
  function openLesson(ch){
    if(!ch)return;
    if(ch.kind==="route"){location.hash=ch.href;return}
    try{sessionStorage.setItem("lc105-focus",JSON.stringify({id:ch.id,title:ch.title,lvl:ch.lvl||1}))}catch(e){}
    location.hash=ch.kind==="eg"?"#endgame":"#middlegame";
  }
  function openLine(line){if(!line)return;try{App.ui.op=Object.assign({repId:null,engine:false},App.ui.op||{},{tab:line.group,screen:"train",lineId:line.id,mode:"learn",only:false});App.save&&App.save()}catch(e){}location.hash="#openings"}
  function exitOf(sans,color){try{return openingExit(sans,color,Trees.all(),csan)}catch(e){return null}}
  function exitHTML(ex){
    if(!ex)return"";
    let line=null;try{line=exitLine(ex,Trees.lines(),csan)}catch(e){}
    /* 9.125.0: somebody who never took the course did not "leave" it: say what he played and what the course plays there */
    const head=ex.mine&&ex.played?"At move "+ex.no+" you played "+ex.played:"Your opponent left my "+ex.group+" course at move "+ex.no+(ex.played?" with "+ex.played:"");
    return'<div class="panel lc126-exit" data-lc126-exit><p class="lc126-k">'+ic("book-open")+" Your opening</p><p><b>"+E(head)+".</b> "+(ex.course.length?(ex.mine?"In my "+E(ex.group)+" course I play <b>"+E(ex.course.join(" or "))+"</b> there.":"The course expects <b>"+E(ex.course.join(" or "))+"</b> there."):"")+'</p><p class="small muted">'+E(ex.title||"")+"</p>"
      +(line?'<div class="btn-row"><button type="button" class="btn btn-primary btn-sm" data-lc126-line="'+E(line.id)+'">'+ic("graduation-cap")+" Learn the right move</button></div>":"")+"</div>";
  }

  /* ================= "Make my framework": the last 200 games ================= */
  let mfBusy=false;
  async function makeFramework(user,site,max){
    if(mfBusy||typeof LC119==="undefined")return{ok:false,why:"busy"};mfBusy=true;max=max||200;
    try{
      let got=[];const T=LC119._t;
      if(site==="lichess")got=await T.lichess(user,max,()=>{});
      else got=await T.chesscom(user,0,()=>{},max);
      got.sort((a,b)=>(b.t||0)-(a.t||0));
      const pick=typeof LC192!=="undefined"?LC192.keep(got,max):got.slice(0,max);   /* 9.138.0: under 2000 the newest slower games, no blitz when there are ten of them */
      const n=await T.addGames(pick);
      try{LC119.run()}catch(e){}
      ls.set("lc126-mf",{at:Date.now(),n:Math.min(max,got.length),added:n,user:user,site:site});
      return{ok:true,games:Math.min(max,got.length),added:n};
    }catch(e){return{ok:false,why:String(e&&e.message||e)}}
    finally{mfBusy=false}
  }
  function linked(){try{const L={cc:"",li:""};const a=Elo.acct("chesscom");if(a&&a.user)L.cc=a.user;const b=Elo.acct("lichess");if(b&&b.user)L.li=b.user;const p=App.profile||{};L.cc=L.cc||p.chess_com_username||"";L.li=L.li||p.lichess_username||"";return L}catch(e){return{cc:"",li:""}}}

  /* ================= cards on #system: chapter, costs, make my framework ================= */
  let sysBusy=false;
  async function paintSystem(){
    if(sysBusy||route()!=="system")return;sysBusy=true;
    let R=null;try{R=await recommendation()}finally{sysBusy=false}
    const v=Q("#view");if(!v||route()!=="system"||!R)return;
    let box=Q("[data-lc126-sys]",v);
    if(!R.known&&!ls.get("lc126-mf",null)&&Q("[data-lc145-empty],[data-lc145-form]",v)){if(box)box.remove();return}   /* the empty schedule on this page already asks for the name */
    if(!box){box=D.createElement("section");box.className="section";box.setAttribute("data-lc126-sys","");box.style.marginBottom="12px";const g=Q("#lc88",v);if(g&&g.parentNode===v)v.insertBefore(box,g.nextSibling);else v.insertBefore(box,v.firstChild)}
    const L=linked(),mf=ls.get("lc126-mf",null),c=R.costs,max=c.length?Math.max.apply(null,c.map(x=>x.elo)):0;
    let h='<div class="panel lc126-card"><p class="lc126-k">'+ic("bullseye")+" Your primary Working Point</p>";
    if(R.ch)h+="<p><b>"+E(LET[R.k]||R.k)+" ("+E(R.k)+")</b>: "+E(R.ch.why)+'</p><div class="lc126-rec"><div><small class="muted">Train this</small><b>'+E(R.ch.title)+"</b>"+(R.ch.chap?"<small>"+E(R.ch.chap)+"</small>":"")+'</div><button type="button" class="btn btn-primary btn-sm" data-lc126="rec">'+ic("play")+" Open the lesson</button></div>";
    else h+='<p class="muted">Review a game and your primary Working Point shows up here with the one lesson that trains it.</p>';
    if(c.length){h+='<p class="lc126-k" style="margin-top:10px">'+ic("chart-column")+" What each leak costs you</p><ul class=\"lc126-cost\">"+c.map(x=>'<li data-k="'+x.k+'"><span class="lc126-l">'+x.k+"</span><span class=\"lc126-cbar\"><i style=\"width:"+(max?Math.max(4,Math.round(x.elo/max*100)):0)+'%"></i></span><b>≈ '+x.elo+" Elo</b><small>"+E(LET[x.k])+" · "+x.perGame+"% win chance lost per game</small></li>").join("")+'</ul><p class="small muted">An estimate from '+R.P.games+" analysed games: the win chance your mistakes on each letter gave away, turned into rating points. Fix the top one first.</p>"}
    h+='<p class="lc126-k" style="margin-top:10px">'+ic("wand-magic-sparkles")+' Make my framework</p><p class="small">I read your last 200 games and build your whole framework from them: every Working Point, its cost and its lesson.</p>';
    h+='<form class="lc126-mf" data-lc126-mf><select name="site"><option value="chesscom"'+(L.cc||!L.li?" selected":"")+'>Chess.com</option><option value="lichess"'+(!L.cc&&L.li?" selected":"")+'>Lichess</option></select><input name="user" placeholder="Your username" value="'+E(L.cc||L.li||"")+'" autocapitalize="off" spellcheck="false"><button class="btn btn-gold btn-sm" type="submit">'+ic("magnifying-glass-chart")+" Make my framework</button></form>"
      +'<p class="small muted" data-lc126-mfmsg>'+(mf?"Last deep scan: "+mf.n+" games of "+E(mf.user)+" ("+new Date(mf.at).toLocaleDateString("en-GB",{day:"numeric",month:"short"})+"). The analysis keeps running in the background; your framework updates every 10 games.":"This deep scan takes a while: about 20 to 40 seconds per game on your device, so 200 games take one to two hours. Keep the app open and keep training: your framework updates every 10 games.")+"</p></div>";
    box.innerHTML=h;
    /* the cost on every Working Point card */
    QA(".fw-pt",v).forEach(a=>{const b=Q(".fw-badge",a),k=b&&b.textContent.trim(),x=c.filter(y=>y.k===k)[0];if(!x||Q(".lc126-chip",a))return;const hd=Q("header",a);if(hd)hd.insertAdjacentHTML("beforeend",'<span class="lc126-chip" title="Estimated rating points this leak costs">≈ '+x.elo+" Elo</span>")});
  }

  /* ================= after the first review: the tendency, MSPC Learn, the schedule ================= */
  function paintLevel2(){
    QA(".sheet-wrap").forEach(w=>{const ov=Q("[data-lc42-ovlist]",w);if(!ov||Q("[data-lc126-l2]",w))return;
      const k=topLetter(),wp=topWp();
      ov.insertAdjacentHTML("afterend",'<div class="lc126-l2" data-lc126-l2><p class="lc126-k">'+ic("compass")+(LET[k]?" Your biggest tendency</p><p><b>"+E(LET[k])+" ("+k+")</b>"+(wp&&wp.text?": "+E(wp.text):""):" Your next step</p><p>Four short questions before every move, trained three times a week.")+'</p><div class="btn-row"><a class="btn btn-ghost btn-sm" href="#learn-mspc" data-close>'+ic("graduation-cap")+' What MSPC means (2 min)</a><a class="btn btn-primary btn-sm" href="#schedule" data-close>'+ic("calendar-check")+" Make my training schedule</a></div></div>")});
  }

  /* ================= #schedule ================= */
  const K_PLAN="lc126-plan";
  const plan=()=>ls.get(K_PLAN,null);
  async function makePlan(days){
    const R=await recommendation(),wp=topWp(),p=planFor({k:R.k,text:wp&&wp.text||""},R.ch,days);if(!R.known)p.gen=1;
    const old=plan();if(old&&old.done)p.done=old.done;
    ls.set(K_PLAN,p);
    try{if(sess())rpc("lc126_dm",{p_event:"schedule",p_ctx:{schedule:planLine(p)},p_name:myName()})}catch(e){}
    return p;
  }
  function planHTML(p){
    const today=dayKey2(),ses=sessionOn(p);
    let h='<section class="lc126-page" data-lc126-plan><h1>'+ic("calendar-check")+" My training schedule</h1>";
    if(!p){h+='<p>Three short sessions a week, built around your biggest leak. Pick your three days:</p>'}
    else if(p.gen)h+="<p>Three sessions that work at every rating, starting with <b>Move</b>: what did their last move change? Once your games are analysed, tap “Update my days” and it is built around your own biggest leak.</p>";
    else h+="<p>Built around <b>"+E(LET[p.k]||p.k)+"</b>"+(p.wp?": "+E(p.wp):"")+'. <span class="muted small">Made '+new Date(p.at).toLocaleDateString("en-GB",{day:"numeric",month:"short"})+".</span></p>";
    const days=p?p.days:[1,3,6];
    h+='<form class="lc126-days" data-lc126-days>'+[1,2,3,4,5,6,0].map(d=>'<label><input type="checkbox" value="'+d+'"'+(days.indexOf(d)>=0?" checked":"")+"><span>"+DAYN[d]+"</span></label>").join("")+'<button class="btn btn-'+(p?"ghost":"primary")+' btn-sm" type="submit">'+(p?"Update my days":"Make my training schedule")+"</button></form>";
    if(p){
      h+='<div class="lc126-ses">'+p.s.map((s,i)=>{const isT=ses&&ses.id===s.id,doneT=p.done[today]===s.id;return'<article class="panel'+(isT?" is-today":"")+'"><header><b>'+DAYN[p.days[i]]+" · "+E(s.title)+"</b><small>"+s.min+" min</small></header><ol>"+s.steps.map(x=>"<li>"+E(x)+"</li>").join("")+'</ol><div class="btn-row">'+(s.id==="B"&&p.ch?'<button type="button" class="btn btn-primary btn-sm" data-lc126="rec">Open the lesson</button>':'<a class="btn btn-primary btn-sm" href="'+E(s.href)+'">Start</a>'+(s.id==="A"?'<a class="btn btn-ghost btn-sm" href="#my-mistakes" data-lc161-start>5 of my mistakes</a>':""))+(isT?'<button type="button" class="btn btn-ghost btn-sm" data-lc126-done="'+s.id+'"'+(doneT?" disabled":"")+">"+(doneT?ic("check")+" Done today":"Mark done")+"</button>":"")+"</div></article>"}).join("")+"</div>";
      const wk=Object.keys(p.done).filter(d=>Date.now()-Date.parse(d)<7*864e5).length;
      h+='<p class="small muted">This week: '+wk+" of 3 sessions done. Kyenzo checks in on how it goes.</p>";
    }
    return h+"</section>";
  }
  function mountPlan(v){v.innerHTML=planHTML(plan());return null}

  /* ================= #progress: weekly and monthly ================= */
  function snap(){
    const d=dayKey2();
    try{const x=ls.get("lc126-xp",{});if(x[d]==null){let tot=0;try{tot=+V6.state().total||0}catch(e){}x[d]=tot;const ks=Object.keys(x).sort();while(ks.length>120)delete x[ks.shift()];ls.set("lc126-xp",x)}}catch(e){}
    try{const r=rating();if(r>0){const x=ls.get("lc126-elo",{});if(x[d]==null||x[d]!==r){x[d]=r;const ks=Object.keys(x).sort();while(ks.length>200)delete x[ks.shift()];ls.set("lc126-elo",x)}}}catch(e){}
  }
  /* numbers for a window of n days and the window before it (pure: games, xp map, elo map, plan) */
  function windowStats(games,xp,elo,p,n,now){
    now=now||Date.now();const a=now-n*864e5,b=now-2*n*864e5;
    const inW=(t,x,y)=>t>=x&&t<y;
    const gs=(games||[]).filter(g=>g&&g.ana&&g.ana.v);
    const cur=gs.filter(g=>inW(g.t||g.ana.at||0,a,now+1)),prev=gs.filter(g=>inW(g.t||g.ana.at||0,b,a));
    const err=l=>l.length?Math.round(l.reduce((s,g)=>s+(g.ana.bl||0)+(g.ana.mi||0),0)/l.length*10)/10:null;
    const acc=l=>{const v=l.map(g=>g.ana.acc).filter(x=>x!=null);return v.length?Math.round(v.reduce((s,x)=>s+x,0)/v.length):null};
    const at=(map,t)=>{const ks=Object.keys(map||{}).sort();let v=null;ks.forEach(k=>{if(Date.parse(k)<=t)v=map[k]});return v};
    const xpGain=(()=>{const x0=at(xp,a),x1=at(xp,now);return x0!=null&&x1!=null?Math.max(0,x1-x0):null})();
    const e0=at(elo,a),e1=at(elo,now);
    const ses=p&&p.done?Object.keys(p.done).filter(d=>inW(Date.parse(d),a,now+1)).length:0;
    return{games:cur.length,prevGames:prev.length,err:err(cur),prevErr:err(prev),acc:acc(cur),prevAcc:acc(prev),xp:xpGain,elo:e0!=null&&e1!=null?e1-e0:null,eloNow:e1,sessions:ses,target:Math.round(n/7*3)};
  }
  async function progressHTML(){
    let games=[];try{games=await LC119._t.all()}catch(e){}
    const xp=ls.get("lc126-xp",{}),elo=ls.get("lc126-elo",{}),p=plan();
    const W=windowStats(games,xp,elo,p,7),M=windowStats(games,xp,elo,p,30);
    const arrow=(c,pv,lowGood)=>c==null||pv==null?"":c===pv?' <small class="muted">=</small>':((c<pv)===!!lowGood?' <small class="lc126-up">▲ better</small>':' <small class="lc126-down">▼</small>');
    const col=(t,S)=>'<article class="panel lc126-pc"><h2>'+t+"</h2><ul>"
      +"<li><b>"+S.games+"</b> games analysed"+(S.prevGames?' <small class="muted">('+S.prevGames+" before)</small>":"")+"</li>"
      +"<li><b>"+(S.err==null?"–":S.err)+"</b> blunders and mistakes per game"+arrow(S.err,S.prevErr,true)+"</li>"
      +"<li><b>"+(S.acc==null?"–":S.acc+"%")+"</b> accuracy"+arrow(S.acc,S.prevAcc,false)+"</li>"
      +"<li><b>"+(S.xp==null?"–":S.xp.toLocaleString("en-GB"))+"</b> XP trained</li>"
      +"<li><b>"+S.sessions+" / "+S.target+"</b> schedule sessions</li>"
      +"<li><b>"+(S.elo==null?"–":(S.elo>0?"+":"")+S.elo)+"</b> rating"+(S.eloNow?' <small class="muted">now '+S.eloNow+"</small>":"")+"</li></ul></article>";
    return'<section class="lc126-page" data-lc126-prog><h1>'+ic("chart-line")+' My progress</h1><div class="lc126-pg">'+col("This week",W)+col("This month",M)+'</div><p class="small muted">From the games analysed on this device, your XP and your rating. An arrow compares with the week or month before.</p><div class="btn-row"><a class="btn btn-primary btn-sm" href="#schedule">My schedule</a><a class="btn btn-ghost btn-sm" href="#my-mistakes">My Mistakes</a><a class="btn btn-ghost btn-sm" href="#import-games">Analyse more games</a></div></section>';
  }
  function mountProgress(v){v.innerHTML='<p class="muted">Loading…</p>';progressHTML().then(h=>{if(route()==="progress")v.innerHTML=h});return null}

  /* ================= Home: today's session, My Mistakes, Pre-Game Focus ================= */
  const ALARM={threats:["Their last move attacks something of yours.","What does their last move attack?"],checks:["They have a check or a capture now.","Every check and capture they have, before my move."],
    loose:["A piece of yours is not defended.","Which of my pieces is loose after my move?"],plan:["You cannot say why your move helps.","What is my plan, in one sentence?"],king:["Your king has fewer than two safe squares.","Is my king safe after this move?"],
    forcing:["You have a check or a capture you did not look at.","My checks and captures first."],initiative:["You can attack something with tempo.","Can I make a threat with this move?"],calc:["The line is forcing and you stopped after two moves.","One move deeper: what is their best answer?"],time:["Under a third of your time is left.","Spend the time on the critical moves only."]};
  function focusOf(){
    const wp=topWp(),k=wp&&wp.cat||topLetter(),pat=wp&&wp.pat||({M:"threats",S:"loose",P:"forcing",C:"calc",T:"time"}[k]),a=ALARM[pat]||ALARM.threats;
    return{k:k,wp:wp&&wp.text||LET[k],alarm:a[0],thought:a[1]};
  }
  function preGame(){
    const f=focusOf(),L=linked(),play=L.li&&!L.cc?"https://lichess.org/":"https://www.chess.com/play/online";
    try{openSheet({title:"Pre-Game Focus",cls:"lc126-sheet",noFocus:true,html:'<div class="lc126-pg1"><p class="lc126-k">'+ic("bullseye")+" One Working Point for this game</p><p><b>"+E(LET[f.k])+" ("+f.k+")</b>: "+E(f.wp)+'</p><p class="lc126-k">'+ic("bell")+" Your alarm signal</p><p>"+E(f.alarm)+'</p><p class="lc126-k">'+ic("brain")+" Your active thought, on every move</p><p class=\"lc126-q\">“"+E(f.thought)+"”</p>"
      +'<div class="btn-row"><a class="btn btn-primary" href="'+play+'" target="_blank" rel="noopener" data-lc126="played">'+ic("chess-knight")+' Got it, play</a><button type="button" class="btn btn-ghost" data-close>Close</button></div><p class="small muted">After the game: Review it here and check this one point first.</p></div>',
      onMount(sh){sh.el.addEventListener("click",e=>{if(e.target.closest('[data-lc126="played"]'))ls.set("lc126-played",{at:Date.now(),k:f.k})})}})}catch(e){}
  }
  function homeHTML(){
    const p=plan(),ses=sessionOn(p),today=dayKey2();let n=0,w=0;try{const c=LC161.count();n=c.due;w=c.wait}catch(e){try{n=MistakeLog.all().length}catch(x){}}   /* 9.125.0 (LC161): the ones that are due, and the button really starts them */
    let h='<div class="panel lc126-home" data-lc126-homecard><div class="lc126-hrow">';
    if(ses){const done=p.done[today]===ses.id;h+='<div><small class="muted">Today\'s session</small><b>'+E(ses.title)+"</b><small>"+ses.min+" min"+(done?" · done":"")+'</small></div><a class="btn btn-primary btn-sm" href="#schedule">'+(done?"See schedule":"Start")+"</a>"}
    else if(!p)h+='<div><small class="muted">Your week</small><b>3 short sessions around your biggest leak</b></div><a class="btn btn-primary btn-sm" href="#schedule">Make my schedule</a>';
    else h+='<div><small class="muted">Rest day</small><b>Next: '+E(DAYN[p.days.filter(d=>d>new Date().getDay())[0]!=null?p.days.filter(d=>d>new Date().getDay())[0]:p.days[0]])+"</b></div><a class=\"btn btn-ghost btn-sm\" href=\"#schedule\">Schedule</a>";
    h+='</div><div class="lc126-hrow"><div><small class="muted">My Mistakes</small><b>'+(n?n+" of your own mistakes to fix":w?"All fixed for today":"Your own mistakes, as puzzles")+'</b></div><a class="btn btn-ghost btn-sm" href="#my-mistakes"'+(n?" data-lc161-start":"")+">"+(n?n===1?"Fix it now":"Fix "+Math.min(5,n)+" now":"Open")+"</a></div>"
      +'<div class="btn-row"><button type="button" class="btn btn-ghost btn-sm" data-lc126="pregame">'+ic("chess-knight")+' I\'m going to play a game</button><a class="btn btn-quiet btn-sm" href="#progress">'+ic("chart-line")+" My progress</a></div></div>";
    return h;
  }
  /* 9.119.0: also in the "Today" block on top of the community (LC153), the page the app opens on */
  function paintHome(){
    const r=route();let v=null;if(r==="home")v=Q("#view");else if(r==="community"){try{v=window.__lcDailyHost?window.__lcDailyHost():null}catch(e){v=null}}
    if(!v||owner()&&!ls.get("lc126-ownerhome",false))return;
    let box=Q("[data-lc126-home]",v);
    if(!box){box=D.createElement("section");box.className="section";box.setAttribute("data-lc126-home","");box.style.marginBottom="12px";const g=Q("[data-lc106-home]",v)||Q("#lc88",v);if(g&&g.parentNode===v)v.insertBefore(box,g.nextSibling);else v.insertBefore(box,v.firstChild)}
    box.innerHTML=homeHTML();
  }

  /* ================= notes after every new game (LC119 analysed it) ================= */
  const K_NOTE="lc126-notes";
  function noteOf(x){
    if(!x||!x.ana||!x.ana.v)return null;
    if(Date.now()-(+x.t||0)>3*864e5)return null;   /* only new games, not a bulk import of old ones */
    let sans=[];try{const c=new Chess();c.load_pgn(x.pgn);sans=c.history()}catch(e){}
    const w=(x.ana.worst||[])[0],ex=sans.length?exitOf(sans,x.color):null;
    let text="",kind="";
    /* 9.113.0 (5.2): a loss says why, a win says whether the Working Point held */
    let wp=null;try{wp=topWp()}catch(e){wp=null}const wk=wp&&(wp.cat||wp.k)||"";
    if(x.res==="win"&&wk&&LET[wk]&&!(+((x.ana.lk||{})[wk])||0)){text="Congrats on the win! Your Working Point held this game: "+String(wp.text||LET[wk]).slice(0,90)+".";kind="held"}
    else if(w&&(w.cls==="blunder"||w.cls==="mistake")){const no=Math.floor((+w.i||0)/2)+1,side=(+w.i||0)%2===0?".":"...",mv="move "+no+side+w.san+" ("+(w.cls==="blunder"?"a blunder":"a mistake")+" on "+(LET[w.k]||"Specifics")+")"+(w.best?": "+w.best+" was better":"");
      text=(x.res==="loss"?"You lost because of "+mv+". Fix it in today's puzzle.":x.res==="win"?"Congrats on the win! One moment to fix: "+mv+".":"The moment to fix: "+mv+".");kind="move"}
    else if(ex&&ex.mine){text="Your opening: at move "+ex.no+(ex.played?" you played "+ex.played:"")+(ex.course.length?", my course plays "+ex.course.join(" or "):"")+". Learn the right move here.";kind="exit"}
    else return null;
    return{id:x.id,t:Date.now(),text:text,kind:kind,vs:x.opp||"",res:x.res||"",exit:ex?{tree:ex.tree}:null,pgn:String(x.pgn||"").slice(0,60000),color:x.color||"w",seen:false};
  }
  function onGame(e){
    try{const x=e&&e.detail&&e.detail.x,n=noteOf(x);if(!n)return;
      const L=ls.get(K_NOTE,[]);if(L.some(y=>y.id===n.id))return;L.push(n);ls.set(K_NOTE,L.slice(-12));
      try{Quiet.push("rank",(n.res==="win"?"Won":n.res==="loss"?"Lost":"Game")+(n.vs?" vs "+n.vs:""),n.text)}catch(x2){}
      try{if(typeof LC148!=="undefined")LC148.notify((n.res==="win"?"You won":n.res==="loss"?"You lost":"Your game")+(n.vs?" vs "+n.vs:""),n.text)}catch(x3){}
    }catch(x){}
  }
  function openNote(n){
    if(!n)return;
    const L=ls.get(K_NOTE,[]);L.forEach(y=>{if(y.id===n.id)y.seen=true});ls.set(K_NOTE,L);
    if(n.kind==="exit"&&n.pgn){try{const c=new Chess();c.load_pgn(n.pgn);const ex=exitOf(c.history(),n.color),line=ex&&exitLine(ex,Trees.lines(),csan);if(line){openLine(line);return}}catch(e){}}
    try{App.ui.trimLoad={pgn:n.pgn,id:null,user:n.color,review:false}}catch(e){}location.hash="#trim";
  }
  function guide(){
    try{
      if(route()==="trim")return null;
      const n=ls.get(K_NOTE,[]).filter(x=>!x.seen).pop();if(!n)return null;
      return{html:"<b>"+E(n.res==="loss"?"Your last game":"New game analysed")+(n.vs?" vs "+E(n.vs):"")+".</b> <span class=\"lc88-s\">"+E(n.text)+"</span>",
        acts:[{label:n.kind==="exit"?"Learn the right move":"See the analysis",run:()=>openNote(n),primary:true},{label:"×",dismiss:true,run:()=>{const L=ls.get(K_NOTE,[]);L.forEach(y=>{if(y.id===n.id)y.seen=true});ls.set(K_NOTE,L)}}],sig:"lc126-"+n.id};
    }catch(e){return null}
  }

  /* ================= Kyenzo's timed messages (the server decides; at most every 6 hours from here) ================= */
  async function dmCheck(force){
    if(!sess()||owner())return;
    const last=+ls.get("lc126-dm-at",0)||0;if(!force&&Date.now()-last<6*3600e3)return;ls.set("lc126-dm-at",Date.now());
    let card=null,move="",mistake="";
    try{const g=(await LC119._t.all()).filter(x=>x.ana&&x.ana.v).sort((a,b)=>(b.t||0)-(a.t||0))[0];const w=g&&(g.ana.worst||[])[0];if(w){card=cardOfWorst(w,g);move=card?card.no+(card.side==="w"?".":"...")+card.san:"";mistake=card?card.text:""}}catch(e){}
    if(!card){const c=firstCard();if(c){card=c;move=c.no+(c.side==="w"?".":"...")+c.san;mistake=c.text||""}}
    const p=plan(),R=await recommendation();
    const P=R.P,progress=P&&P.games&&!R.known?P.games+" games analysed, no repeating mistake found yet.":P&&P.games?P.games+" games analysed, your biggest leak is "+(LET[R.k]||R.k)+(R.costs[0]?" (about "+R.costs[0].elo+" Elo)":"")+".":"Your first review is done and your Working Points are set.";
    const ctx={move:move,mistake:mistake,card:card,schedule:p?planLine(p):"Make it in one tap under My schedule.",progress:progress};
    const evs=["day2","day3","day7"];
    for(const ev of evs){const r=await rpc("lc126_dm",{p_event:ev,p_ctx:ctx,p_name:myName()});const d=r&&r.data;if(d&&d.sent)break}
    /* milestones: +50 Elo since the first rating this device saw, and finished challenges */
    try{const e=ls.get("lc126-elo",{}),ks=Object.keys(e).sort();if(ks.length){const s0=+e[ks[0]],now=rating();if(now-s0>=50)await rpc("lc126_dm",{p_event:"elo50",p_ctx:{gain:now-s0,start:s0,now:now},p_name:myName()})}}catch(x){}
    try{const ch=challenges();for(const c of ch)await rpc("lc126_dm",{p_event:"challenge",p_ctx:{id:c.id,challenge:c.name},p_name:myName()})}catch(x){}
  }
  function challenges(){
    const out=[];
    try{const b=ls.get("lc109-b30",null);if(b&&b.days&&Object.keys(b.days).length>=30)out.push({id:"b30",name:"the 30-day Blueprint plan"})}catch(e){}
    try{const s=typeof LC106!=="undefined"&&LC106._t&&LC106._t.st&&LC106._t.st();if(s&&(s.xp_done||s.reward_at))out.push({id:"sprint",name:"the 2-Week Rating Sprint"})}catch(e){}
    try{const p=plan();if(p&&Object.keys(p.done||{}).length>=12)out.push({id:"plan4w",name:"4 weeks of your training schedule"})}catch(e){}
    try{const pm=ls.get("lc127",null);if(pm&&pm.won&&Object.keys(pm.won).length>=6)out.push({id:"premove6",name:"all six clock endgames"})}catch(e){}
    return out;
  }

  /* ================= a puzzle while the first review loads ================= */
  let kidsP=null;
  async function puzzles(){if(kidsP)return kidsP;kidsP=fetch("data/kids.json?v="+VERSION).then(r=>r.ok?r.json():null).then(j=>j&&j.puzzles||[]).catch(()=>[]);return kidsP}
  async function waitPuzzle(){
    const sh=Q(".lc42-tease");if(!sh||Q("[data-lc126-wait]",sh)||!Q("[data-lc42-prog]",sh))return;
    const L=await puzzles();if(!L.length||!Q("[data-lc42-prog]",sh)||Q("[data-lc126-wait]",sh))return;
    const p=L[Math.floor(Math.random()*Math.min(L.length,60))],me=p.fen.split(" ")[1];
    const box=D.createElement("div");box.className="lc126-wait";box.setAttribute("data-lc126-wait","");
    box.innerHTML='<p class="small"><b>While Stockfish replays your game:</b> '+(p.kind==="mate"?"find checkmate in one":"win a piece for free")+" ("+(me==="w"?"White":"Black")+' to move).</p><div class="lc126-bw sm" data-lc126-wb></div><p class="small muted" data-lc126-wfb>Loading your game… this takes about 20 seconds.</p>';
    const prog=Q(".lc39-prog",sh)||Q("[data-lc42-prog]",sh);(prog&&prog.parentNode?prog.parentNode:sh).insertBefore(box,prog&&prog.parentNode?prog.nextSibling:null);
    const fb=Q("[data-lc126-wfb]",box);
    const B=miniBoard(Q("[data-lc126-wb]",box),p.fen,{flip:me==="b",onMove:m=>{if((p.moves||[]).some(x=>x.slice(0,4)===m.from+m.to)){fb.textContent=p.kind==="mate"?"Checkmate! That is the C of MSPC: calculate the forcing move.":"Yes, that piece was free.";fb.className="small lc126-ok";return true}fb.textContent="Not this one. Try again.";setTimeout(()=>B.set(p.fen),600);return true}});
  }

  /* ================= the opening exit under every Trim report ================= */
  function wrapReport(){
    try{
      if(typeof V34==="undefined"||!V34.reportExtra||V34.reportExtra.__lc126)return;
      const ox=V34.reportExtra;
      V34.reportExtra=function(T){let h="";try{h=ox.call(V34,T)||""}catch(e){}
        try{const A=T&&T.A;if(A&&A.moves){const ex=exitOf(A.moves.map(m=>m.san),A.user);h=exitHTML(ex)+h}}catch(e){}
        return h};
      V34.reportExtra.__lc126=1;
    }catch(e){}
  }

  /* ================= css, events, init ================= */
  function css(){
    if(Q("#lc126-css"))return;const s=D.createElement("style");s.id="lc126-css";
    s.textContent=".lc126-k{margin:0 0 4px;font-size:12px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:#38bdf8}.lc126-card,.lc126-home,.lc126-exit{display:grid;gap:6px;padding:12px 14px}.lc126-card p,.lc126-home p,.lc126-exit p{margin:0}"
      +".lc126-rec,.lc126-hrow{display:flex;gap:10px;align-items:center;justify-content:space-between;flex-wrap:wrap;background:rgba(56,189,248,.07);border:1px solid rgba(56,189,248,.25);border-radius:12px;padding:8px 10px}.lc126-rec>div,.lc126-hrow>div{display:grid;min-width:0}.lc126-home .lc126-hrow{background:none;border:0;border-radius:0;padding:0 0 10px;border-bottom:1px solid rgba(148,163,184,.14)}.lc126-home .btn-row{margin-top:4px}"
      +".lc126-cost{list-style:none;margin:0;padding:0;display:grid;gap:6px}.lc126-cost li{display:grid;grid-template-columns:24px 1fr auto;gap:2px 8px;align-items:center}.lc126-cost small{grid-column:2/4;color:#94a3b8;font-size:12px}.lc126-l{display:inline-grid;place-items:center;width:22px;height:22px;border-radius:6px;background:#334155;font-weight:800;font-size:12px}"
      +".lc126-cbar{height:8px;border-radius:6px;background:rgba(148,163,184,.2);overflow:hidden}.lc126-cbar i{display:block;height:100%;background:linear-gradient(90deg,#f59e0b,#ef4444)}.lc126-chip{margin-left:auto;font-size:11px;font-weight:800;color:#fbbf24;background:rgba(251,191,36,.12);border:1px solid rgba(251,191,36,.35);border-radius:999px;padding:1px 8px;white-space:nowrap}"
      +".lc126-mf{display:flex;gap:6px;flex-wrap:wrap}.lc126-mf input,.lc126-mf select{min-height:36px;border-radius:10px;background:#0f172a;color:#e2e8f0;border:1px solid #334155;padding:4px 8px;min-width:0;flex:1}"
      +".lc126-page{display:grid;gap:10px}.lc126-page h1{font-size:1.3rem;margin:0}.lc126-bw{width:min(100%,420px)}.lc126-bw.sm{width:min(100%,280px)}"
      +".lc126-b{display:grid;grid-template-columns:repeat(8,1fr);border-radius:10px;overflow:hidden;border:2px solid #334155;aspect-ratio:1;user-select:none}"
      +".lc126-sq{position:relative;border:0;padding:0;margin:0;background:#e2e8f0;aspect-ratio:1;display:grid;place-items:center;cursor:pointer}.lc126-sq.is-d{background:#64748b}.lc126-sq.is-sel{box-shadow:inset 0 0 0 3px #38bdf8}.lc126-sq.is-last{background:#fde68a}.lc126-sq.is-d.is-last{background:#ca8a04}.lc126-sq.is-pre{box-shadow:inset 0 0 0 3px #a78bfa}.lc126-sq.is-hint{animation:lc126g 1s infinite}"
      +".lc126-sq img{width:90%;height:90%;pointer-events:none}.lc126-sq i{position:absolute;width:26%;height:26%;border-radius:50%;background:rgba(15,23,42,.35)}@keyframes lc126g{50%{box-shadow:inset 0 0 0 4px #4ade80}}"
      +".lc126-fb{margin:0;min-height:22px}.lc126-fb.is-good,.lc126-ok{color:#4ade80}.lc126-fb.is-bad{color:#fca5a5}.lc126-l2{border-top:1px solid #334155;margin-top:10px;padding-top:10px}.lc126-l2 p{margin:0 0 6px}"
      +".lc126-days{display:flex;gap:6px;flex-wrap:wrap;align-items:center}.lc126-days label{display:inline-flex;gap:4px;align-items:center;background:#1e293b;border:1px solid #334155;border-radius:999px;padding:4px 10px;font-size:14px}"
      +".lc126-ses{display:grid;gap:10px;grid-template-columns:repeat(auto-fit,minmax(240px,1fr))}.lc126-ses article{padding:12px}.lc126-ses article.is-today{border-color:#38bdf8}.lc126-ses header{display:flex;justify-content:space-between;gap:6px}.lc126-ses ol{margin:6px 0;padding-left:18px;font-size:14px}"
      +".lc126-pg{display:grid;gap:10px;grid-template-columns:repeat(auto-fit,minmax(240px,1fr))}.lc126-pc{padding:12px}.lc126-pc h2{margin:0 0 6px;font-size:1.05rem}.lc126-pc ul{margin:0;padding-left:16px;display:grid;gap:4px}.lc126-up{color:#4ade80}.lc126-down{color:#fca5a5}"
      +".lc126-q{font-size:1.1rem;font-weight:700;color:#e2e8f0}.lc126-pg1 p{margin:0 0 8px}.lc126-wait{display:grid;gap:6px;margin:8px 0}.lc126-wait p{margin:0}"
      +"figure[data-lc126-card]{margin:8px 0 4px;max-width:340px}figure[data-lc126-card] img{width:100%;border-radius:10px;border:1px solid #334155;display:block}figure[data-lc126-card] figcaption{margin-top:4px}";
    D.head.appendChild(s);
  }
  function onClick(e){
    const t=e.target;if(!t||!t.closest)return;
    const a=t.closest("[data-lc126]");
    if(a){const k=a.getAttribute("data-lc126");
      if(k==="rec"){e.preventDefault();recommendation().then(R=>openLesson(R.ch));return}
      if(k==="pregame"){e.preventDefault();preGame();return}}
    const l=t.closest("[data-lc126-line]");if(l){e.preventDefault();try{openLine(Trees.lines().filter(x=>x.id===l.getAttribute("data-lc126-line"))[0])}catch(x){}return}
    const dn=t.closest("[data-lc126-done]");if(dn){const p=plan();if(p){p.done[dayKey2()]=dn.getAttribute("data-lc126-done");ls.set(K_PLAN,p);try{if(typeof V6!=="undefined"&&V6.addXp)V6.addXp("think",15,{noBench:true,noFw:true})}catch(x){}const v=Q("#view");if(v&&route()==="schedule")mountPlan(v);say("Session done. +15 XP","good")}return}
  }
  async function onSubmit(e){
    const f=e.target;if(!f||!f.matches)return;
    if(f.matches("[data-lc126-days]")){e.preventDefault();const d=QA("input:checked",f).map(i=>+i.value);if(d.length!==3){say("Pick exactly three days.","bad");return}await makePlan(d);const v=Q("#view");if(v)mountPlan(v);say("Your schedule is ready.","good");return}
    if(f.matches("[data-lc126-mf]")){e.preventDefault();const user=String(f.elements.user.value||"").trim().replace(/^.*\/(member|@)\//,"").replace(/[\/?#].*$/,""),site=f.elements.site.value;
      if(!/^[A-Za-z0-9_-]{2,30}$/.test(user)){say("Type your username.","bad");return}
      const m=Q("[data-lc126-mfmsg]");if(m)m.textContent="Reading your last 200 games…";
      const r=await makeFramework(user,site,200);
      if(m)m.textContent=r.ok?"Found "+r.games+" games ("+r.added+" new). They are being analysed now, one by one on your device: about 20 to 40 seconds a game. Keep the app open; your framework updates every 10 games.":"Could not read the games: "+r.why;
      if(r.ok)say("Deep scan started: "+r.games+" games.","good")}
  }
  let route_="",mo=0;
  function afterRender(r){
    route_=String(r||"");snap();
    const h=route();   /* the hash, not the page key: #system renders on another page key */
    if(h==="system")setTimeout(()=>paintSystem().catch(()=>{}),300);
    if(h==="home"||h==="community")setTimeout(paintHome,250);
    claim().catch(()=>{});
  }
  function init(){
    css();readInvite();
    try{if(typeof MOUNT!=="undefined"){MOUNT["fix-moment"]=mountFix;MOUNT.schedule=mountPlan;MOUNT.progress=mountProgress;
      try{DOC_TITLES["fix-moment"]="Your moment";DOC_TITLES.schedule="My training schedule";DOC_TITLES.progress="My progress"}catch(x){}}}catch(e){}
    try{const lv=LC26.levels,o=lv.minLevel;if(!lv.__lc126){lv.__lc126=1;lv.minLevel=r=>/^(fix-moment|schedule|progress)$/.test(r)?1:o(r)}}catch(e){}
    wrapReport();
    D.addEventListener("click",onClick);D.addEventListener("submit",onSubmit);
    window.addEventListener("lc119-game",onGame);
    window.addEventListener("lc39-signed-in",()=>{setTimeout(()=>{claim().catch(()=>{});dmCheck(true).catch(()=>{})},1500)});
    try{new MutationObserver(()=>{if(mo)return;mo=setTimeout(()=>{mo=0;try{hydrate();paintLevel2();waitPuzzle();const h=route();if(h==="home"&&!Q("[data-lc126-home]")||h==="community"&&Q("[data-lc153-today] [data-lc126-home]:empty"))paintHome();if(h==="system"&&!Q("[data-lc126-sys]"))paintSystem().catch(()=>{})}catch(x){}},250)}).observe(D.body,{childList:true,subtree:true})}catch(e){}
    setTimeout(()=>{dmCheck(false).catch(()=>{})},20000);
  }
  return{init:init,afterRender:afterRender,version:VERSION,daily:paintHome,guide:guide,preGame:preGame,makeFramework:makeFramework,paintSystem:paintSystem,cardPng:cardPng,board:miniBoard,recommendation:recommendation,habit:habit,
    _t:{eloCost:eloCost,costs:costs,chapterFor:chapterFor,openingExit:openingExit,exitLine:exitLine,planFor:planFor,sessionOn:sessionOn,planLine:planLine,cardOf:cardOf,bestOf:bestOf,cardOfWorst:cardOfWorst,
      firstCard:firstCard,r:()=>route_,boardSvg:boardSvg,windowStats:windowStats,noteOf:noteOf,focusOf:focusOf,claim:claim,dmCheck:dmCheck,hydrate:hydrate,readInvite:readInvite,challenges:challenges,MG:MG,puzzles:puzzles}};
})();
/*@@end lc126*/
