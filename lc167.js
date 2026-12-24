/*@@module lc167*/
/* LC167 (9.127.0, G3, asked by Kyenzo on 24 Dec 2026: "er zou nu al een wrapped moeten zijn"): Your chess week, for everyone.
     Every Monday the week before becomes a short story on the whole screen: the games one by one, the rating, the best move found, the letter that
     cost most, the mistake that hurt most, and ONE thing for the next week. Built from the player's own games as LC119 has them (all games for the
     count and the results, the analysed ones for the moves); a page only shows when there is something true to say, and nothing under 3 games.
     The card stands on Home and on "Today" from Monday to Thursday until it is opened or closed; #week opens it any time (My progress, the message of
     LC166). "Share" makes a 1080 x 1920 picture with the player's own invite link (LC19's QR code). The older VIP Wrapped (LC19) keeps the month.
     Everything on the device: no server, no AI, no cost. Suite: python tests/run.py r9129; node tests/lc167_unit.test.js.
     By mail too (LC170, functions/mail): a switch on the last page and under Account, off until the person taps it, and only shown to a signed-in
     player while the server has a mail server (lc170_get().ready). Every Monday, no games that week = no mail. */
const LC167=(()=>{
  "use strict";
  const VERSION="9.127.0",K="lc167",D=document,W=window,MIN=3;
  const Q=(s,r)=>(r||D).querySelector(s),QA=(s,r)=>Array.prototype.slice.call((r||D).querySelectorAll(s));
  const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const ic=n=>{try{return icon(n)}catch(e){return""}},say=(m,k)=>{try{toast(m,k||"")}catch(e){}};
  const st=()=>{try{const s=JSON.parse(localStorage.getItem(K)||"{}");return s&&typeof s==="object"?s:{}}catch(e){return{}}};
  const put=o=>{try{localStorage.setItem(K,JSON.stringify(Object.assign(st(),o)))}catch(e){}};
  const route=()=>{let h="";try{h=decodeURIComponent(String(location.hash||"").replace(/^#/,"")).toLowerCase()}catch(e){h=""}return h.split(/[\/?&]/)[0]};
  const LET={M:"Move",S:"Specifics",P:"Priorities",C:"Calculation",T:"Time"};
  const SITE={chesscom:"Chess.com",lichess:"Lichess"},TC={bullet:"Bullet",ultraBullet:"UltraBullet",blitz:"Blitz",rapid:"Rapid",classical:"Classical",daily:"Daily",correspondence:"Daily"};

  /* ================= the week, pure (tests/lc167_unit.test.js) ================= */
  const monday=ms=>{const d=new Date(ms);d.setHours(0,0,0,0);d.setDate(d.getDate()-((d.getDay()+6)%7));return+d};
  function range(now,back){const m=new Date(monday(now));m.setDate(m.getDate()-7*(back||0));const e=new Date(m);e.setDate(e.getDate()+7);return{from:+m,to:+e}}
  function span(r){const a=new Date(r.from),b=new Date(r.to-1),M=d=>d.toLocaleString("en-GB",{month:"long"});return a.getDate()+(a.getMonth()!==b.getMonth()?" "+M(a):"")+" – "+b.getDate()+" "+M(b)}
  const hdr=(pgn,k)=>{const m=new RegExp("\\["+k+' "([^"]*)"\\]').exec(String(pgn||""));return m?m[1]:""};
  const elo=g=>{const v=+hdr(g.pgn,g.color==="b"?"BlackElo":"WhiteElo");return v>=100&&v<4000?v:0};
  const round1=x=>Math.round(x*10)/10;
  function week(games,now,back){
    const r=range(now,back),key=g=>g.site+":"+(g.tc||""),all=(games||[]).filter(g=>g&&g.color&&+g.t>0).sort((a,b)=>a.t-b.t),L=all.filter(g=>g.t>=r.from&&g.t<r.to),A=L.filter(g=>g.ana&&g.ana.v);
    const c=x=>L.filter(g=>g.res===x).length,o={from:r.from,to:r.to,span:span(r),n:L.length,an:A.length,w:c("win"),d:c("draw"),l:c("loss"),row:L.slice(-60).map(g=>g.res==="win"?"w":g.res==="loss"?"l":"d"),streak:0,
      days:Object.keys(L.reduce((m,g)=>{m[new Date(g.t).toDateString()]=1;return m},{})).length,rating:null,beat:null,acc:null,err:null,lead:null,best:null,worst:null};
    let run=0;L.forEach(g=>{run=g.res==="win"?run+1:0;if(run>o.streak)o.streak=run});
    /* the rating where most games were played: from the last game before this week (or the first one of it) to the last one of it */
    const G={};L.forEach(g=>{if(elo(g))(G[key(g)]=G[key(g)]||[]).push(g)});const k=Object.keys(G).sort((a,b)=>G[b].length-G[a].length)[0];
    if(k){const q=G[k],b4=all.filter(g=>g.t<r.from&&key(g)===k&&elo(g)).slice(-1)[0],a=b4?elo(b4):q.length>1?elo(q[0]):0,z=elo(q[q.length-1]);if(a)o.rating={from:a,to:z,d:z-a,site:q[0].site,tc:q[0].tc||""}}
    const beat=L.filter(g=>g.res==="win"&&+g.oppR>0).sort((a,b)=>b.oppR-a.oppR)[0];if(beat)o.beat={elo:+beat.oppR,mine:elo(beat)};
    if(A.length){
      const ac=A.map(g=>g.ana.acc).filter(x=>x!=null);if(ac.length)o.acc=Math.round(ac.reduce((s,x)=>s+x,0)/ac.length);
      o.err=round1(A.reduce((s,g)=>s+(g.ana.bl||0)+(g.ana.mi||0),0)/A.length);
      const wl={};A.forEach(g=>Object.keys(LET).forEach(x=>{wl[x]=(wl[x]||0)+(g.ana.wl?+g.ana.wl[x]||0:(g.ana.lk&&+g.ana.lk[x]||0)*15)}));
      const tot=Object.keys(wl).reduce((s,x)=>s+wl[x],0),t=Object.keys(wl).sort((a,b)=>wl[b]-wl[a])[0];
      if(tot>=60&&A.length>=MIN&&wl[t]/tot>=.3)o.lead={k:t,share:Math.round(100*wl[t]/tot)};
      A.forEach(g=>{const id={id:g.id,color:g.color,opp:g.opp||""};
        (g.ana.top||[]).forEach(x=>{if(x&&x.fen&&x.san&&(!o.best||x.rank>o.best.rank))o.best=Object.assign({san:x.san,fen:x.fen,rank:+x.rank||0},id)});
        (g.ana.worst||[]).forEach(x=>{if(x&&x.fen&&x.san&&x.best&&(!o.worst||x.loss>o.worst.loss))o.worst=Object.assign({san:x.san,best:x.best,fen:x.fen,loss:+x.loss||0,k:x.k,t:x.t||""},id)})});
    }
    return o;
  }
  /* which pages there are: only what is true and worth a page */
  function pages(w,p){
    const P=[{k:"cover"},{k:"score"}];if(w.rating&&w.n>=MIN)P.push({k:"rating"});if(w.best)P.push({k:"best"});
    if(w.lead)P.push({k:"lead",was:p&&p.an>=5&&w.an>=5?p.err:null});if(w.worst&&w.worst.loss>=15)P.push({k:"worst"});P.push({k:"next"});return P;
  }
  /* "23. " / "23... " before a move, from the position it was played in */
  const no=fen=>{const f=String(fen).split(" ");return(+f[5]||1)+(f[1]==="b"?"…":". ")};
  const sq=(fen,san)=>{try{const c=new Chess(fen),m=c.move(san,{sloppy:true});return m?[m.from,m.to]:null}catch(e){return null}};
  function board(x,both){
    const a=sq(x.fen,x.san),b=both?sq(x.fen,x.best):null,o={fen:x.fen,flip:x.color==="b",size:560};if(both){if(a){o.from=a[0];o.to=a[1]}if(b){o.bfrom=b[0];o.bto=b[1]}}else if(a){o.bfrom=a[0];o.bto=a[1]}
    try{return LC126._t.boardSvg(o)||""}catch(e){return""}
  }
  const days=n=>["","one day","two days","three days","four days","five days","six days","every single day"][n]||n+" days";
  const sign=n=>(n>0?"+":n<0?"−":"±")+Math.abs(n);
  const thought=k=>{try{return LC129._t.FOCUS[k]}catch(e){return null}};

  function pageHTML(w,x){
    const H=(k,big,sub,rest)=>'<p class="lc167-k">'+k+'</p><p class="lc167-big">'+big+"</p>"+(sub?'<p class="lc167-sub">'+sub+"</p>":"")+(rest||"");
    if(x.k==="cover")return H(E(w.span),"Your chess week",E(w.n)+" games on "+E(days(w.days))+". Let’s look at it together.");
    if(x.k==="score"){
      const pct=Math.round(100*(w.w+w.d/2)/w.n),lines=[];if(w.streak>=3)lines.push("Your best run: "+w.streak+" wins in a row.");if(w.beat&&w.beat.mine&&w.beat.elo-w.beat.mine>=40)lines.push("You beat a "+w.beat.elo+".");
      return H("Every game you played",'<span class="lc167-w">'+w.w+'</span><i>won</i> <span class="lc167-l">'+w.l+"</span><i>lost</i>"+(w.d?' <span class="lc167-d">'+w.d+"</span><i>drawn</i>":""),pct+"% of the points."+(lines.length?" "+E(lines.join(" ")):""),
        '<ol class="lc167-row" aria-label="Your games in order">'+w.row.map((r,i)=>'<li class="is-'+r+'" style="animation-delay:'+Math.min(i*28,900)+'ms"><span class="lc167-sr">'+(r==="w"?"won":r==="l"?"lost":"drawn")+"</span></li>").join("")+"</ol>");
    }
    if(x.k==="rating"){const r=w.rating;return H((TC[r.tc]?TC[r.tc]+" · ":"")+(SITE[r.site]||"Your rating"),'<span class="'+(r.d>=0?"lc167-w":"lc167-l")+'">'+sign(r.d)+"</span>",r.from+" → <b>"+r.to+"</b>"+(r.d<0?". The next pages show where it went.":r.d>=20?". That is real work paying off.":"."))}
    if(x.k==="best")return H("Your best move",E(no(w.best.fen)+w.best.san),"Stockfish’s first choice, and not the move most players look at first.",'<figure class="lc167-b">'+board(w.best,false)+"</figure>");
    if(x.k==="lead"){const c=x.was==null||w.err==null?"":w.err<x.was?" Big mistakes per game: "+x.was+" the week before, "+w.err+" now. It works.":w.err>x.was?" Big mistakes per game: "+x.was+" the week before, "+w.err+" now.":"";
      return H(E(LET[w.lead.k])+" cost you most",'<span class="lc167-let">'+w.lead.k+"</span>",w.lead.share+"% of everything you gave away."+E(c))}
    if(x.k==="worst")return H("This one hurt most",E(no(w.worst.fen)+w.worst.san),"Better: <b>"+E(no(w.worst.fen)+w.worst.best)+"</b>",'<figure class="lc167-b">'+board(w.worst,true)+'</figure><p class="lc167-leg"><i class="is-l"></i>played <i class="is-w"></i>better</p>');
    const f=w.lead?thought(w.lead.k):null;
    return H("One thing for next week",f?"“"+E(f.thought)+"”":"Play, then look back.",f?"Ask it on every move. Only this one.":"One review after every session is enough.",
      '<div class="lc167-go"><button type="button" class="btn btn-primary" data-lc167="share">'+ic("share-nodes")+' Share my week</button><a class="btn btn-ghost" href="#schedule" data-lc167="train">My training for this week</a></div><div data-lc167-mb></div>');
  }

  /* ================= the story ================= */
  let S=null;
  function draw(){
    const b=Q("#lc167");if(!b||!S)return;const x=S.P[S.i];
    Q(".lc167-bars",b).innerHTML=S.P.map((_,i)=>'<span class="'+(i<S.i?"is-done":i===S.i?"is-on":"")+'"></span>').join("");
    const m=Q(".lc167-p",b);m.className="lc167-p is-"+x.k;m.innerHTML=pageHTML(S.w,x);
    const mb=Q("[data-lc167-mb]",m);if(mb)mail().then(r=>{if(r&&mb.isConnected)mb.innerHTML=mailHTML(r)});
    Q("[data-lc167=back]",b).disabled=S.i===0;const n=Q("[data-lc167=next]",b);n.hidden=S.i===S.P.length-1;Q(".lc167-n",b).textContent=(S.i+1)+" / "+S.P.length;
  }
  function open(w,prev){
    css();shut();S={w:w,P:pages(w,prev),i:0,back:D.activeElement};
    const b=D.createElement("div");b.id="lc167";b.setAttribute("role","dialog");b.setAttribute("aria-modal","true");b.setAttribute("aria-label","Your chess week");
    b.innerHTML='<div class="lc167-c"><div class="lc167-bars" aria-hidden="true"></div><div class="lc167-top"><span>Lanckriet Chess</span><button type="button" data-lc167="close" aria-label="Close">'+(ic("xmark")||"×")+'</button></div><div class="lc167-p" aria-live="polite"></div>'
      +'<div class="lc167-nav"><button type="button" class="btn btn-ghost" data-lc167="back" aria-label="Back">'+(ic("chevron-left")||"‹")+'</button><span class="lc167-n"></span><button type="button" class="btn btn-primary" data-lc167="next">Next</button></div></div>';
    D.body.appendChild(b);D.documentElement.classList.add("lc167-open");draw();const n=Q("[data-lc167=next]",b);if(n)n.focus({preventScroll:true});
    put({seen:w.from});QA("[data-lc167-card]").forEach(c=>c.remove());try{Telemetry.log({e:"lc167",x:"open"})}catch(e){}
  }
  function shut(){const b=Q("#lc167");if(!b)return;b.remove();D.documentElement.classList.remove("lc167-open");const r=S&&S.back;S=null;if(r&&r.isConnected&&r.focus)try{r.focus({preventScroll:true})}catch(e){}if(route()==="week")location.hash="#progress"}
  const step=d=>{if(!S)return;const i=S.i+d;if(i<0||i>=S.P.length)return;S.i=i;draw()};

  /* ================= by mail, every Monday (LC170) ================= */
  const rpc=async(fn,a)=>{try{const t=await LC26.sync.token();if(!t)return null;const r=await LC26.sync.http("/rest/v1/rpc/"+fn,{method:"POST",headers:{Authorization:"Bearer "+t},body:JSON.stringify(a||{})});return r&&r.data||null}catch(e){return null}};
  let MP=null,MU="";
  function mail(){
    let u="";try{const x=LC26.sync.session();u=x&&!W.__lcSim?String(x.uid||x.email||"1"):""}catch(e){}if(!u)return Promise.resolve(null);
    if(!MP||MU!==u){MU=u;MP=rpc("lc170_get").then(r=>{if(!r)MP=null;return r&&r.ok&&r.ready?r:null})}return MP;
  }
  const mailHTML=r=>'<label class="lc167-m"><input type="checkbox" data-lc167-mail'+(r.on?" checked":"")+'><span class="lc167-tg" aria-hidden="true"></span><span><b>My chess week by mail</b><small>Every Monday'+(r.email?" to "+E(r.email):"")+". One tap in the mail stops it.</small></span></label>";
  async function mailSet(i){
    const v=i.checked;i.disabled=true;let w={};try{w=LC166._t.who()}catch(e){}const r=await rpc("lc170_set",{p_on:v,p_site:w.site||"",p_username:w.username||""});i.disabled=false;
    if(r&&r.ok){MP=null;say(v?"Done. Every Monday, as long as you play.":"You get no more weekly mails.",v?"good":"");return}
    i.checked=!v;say(r&&r.error==="no_email"?"Confirm your e-mail address first, then try again.":"That did not work. Check your connection and try again.","bad");
  }
  async function account(){
    const v=Q("#view");if(!v||route()!=="account"||Q("[data-lc167-acc]",v))return;const r=await mail();if(!r||route()!=="account"||Q("[data-lc167-acc]",v))return;css();
    const s=D.createElement("section");s.className="panel pad";s.setAttribute("data-lc167-acc","");s.innerHTML=mailHTML(r);const a=Q("[data-lc166-acc]",v)||Q("[data-lc141-acc]",v);if(a)a.insertAdjacentElement(a.hasAttribute("data-lc166-acc")?"afterend":"beforebegin",s);else v.appendChild(s);
  }

  /* ================= the picture ================= */
  const svgImg=s=>new Promise(res=>{if(!s)return res(null);const i=new Image();i.onload=()=>res(i);i.onerror=()=>res(null);i.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(s)});
  async function picture(w){
    const X=1080,Y=1920,c=D.createElement("canvas");c.width=X;c.height=Y;const g=c.getContext("2d"),F=(s,b)=>(b||800)+" "+s+"px 'Schibsted Grotesk',system-ui,-apple-system,'Segoe UI',Roboto,sans-serif";
    const T=(s,x,y,f,col,al)=>{g.font=f;g.fillStyle=col;g.textAlign=al||"left";g.fillText(s,x,y)};
    let a=g.createLinearGradient(0,0,0,Y);a.addColorStop(0,"#0b1220");a.addColorStop(1,"#111c33");g.fillStyle=a;g.fillRect(0,0,X,Y);
    a=g.createRadialGradient(X*.85,180,40,X*.85,180,900);a.addColorStop(0,"rgba(56,189,248,.34)");a.addColorStop(1,"rgba(56,189,248,0)");g.fillStyle=a;g.fillRect(0,0,X,1200);
    T("MY CHESS WEEK",80,170,F(40),"#38bdf8");T(w.span,80,232,F(40,500),"#94a3b8");
    T(String(w.w),80,470,F(230),"#4ade80");let x=80+(g.measureText(String(w.w)).width)+24;T("won",x,470,F(48,600),"#cbd5e1");x+=g.measureText("won").width+50;
    g.font=F(230);T(String(w.l),x,470,F(230),"#f87171");x+=g.measureText(String(w.l)).width+24;T("lost",x,470,F(48,600),"#cbd5e1");
    const R=w.row.slice(-44),cw=Math.min(40,(X-160)/Math.max(R.length,1)-6);R.forEach((r,i)=>{g.fillStyle=r==="w"?"#4ade80":r==="l"?"#f87171":"#64748b";g.beginPath();const bx=80+i*(cw+6);if(g.roundRect)g.roundRect(bx,540,cw,54,Math.min(10,cw/3));else g.rect(bx,540,cw,54);g.fill()});
    let y=690;if(w.rating&&w.rating.d>0){T(sign(w.rating.d)+" rating",80,y,F(64),"#f8fafc");T(w.rating.from+" → "+w.rating.to,X-80,y,F(48,600),"#94a3b8","right");y+=90}
    const m=w.best||w.worst;if(m){T(w.best?"My best move: "+no(m.fen)+m.san:"I will not play this again: "+no(m.fen)+m.san,80,y+10,F(44,700),"#f8fafc");const i=await svgImg(board(m,!w.best));if(i)g.drawImage(i,220,y+50,640,640);y+=740}
    const f=w.lead?thought(w.lead.k):null;if(f&&y<1600){T("This week I ask on every move:",80,y+20,F(36,500),"#94a3b8");T("“"+f.thought+"”",80,y+72,F(f.thought.length>44?36:42,700),"#38bdf8")}
    T("Lanckriet Chess",80,Y-150,F(46),"#f8fafc");T("Train the way you actually lose games.",80,Y-96,F(32,500),"#94a3b8");
    try{const l=Friends.link();LC19.ui._t.drawQR(g,l,X-80-220,Y-76-220,220)}catch(e){}
    return new Promise(res=>c.toBlob(res,"image/png"));
  }
  async function share(b){
    if(!S)return;const w=S.w;if(b)b.disabled=true;
    try{const blob=await picture(w);if(!blob)throw new Error("no picture");const f=new File([blob],"my-chess-week.png",{type:"image/png"});
      if(navigator.canShare&&navigator.canShare({files:[f]})){try{await navigator.share({files:[f],title:"My chess week"});return}catch(e){if(e&&e.name==="AbortError")return}}
      const a=D.createElement("a");a.href=URL.createObjectURL(blob);a.download=f.name;D.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);say("Your picture is saved. Post it as a story and tag me.","good");
    }catch(e){say("The picture could not be made on this device.","bad")}finally{if(b)b.disabled=false}
  }

  /* ================= where it shows ================= */
  const load=async()=>{try{return await LC119._t.all()}catch(e){return[]}};
  /* the week that is over; a week over two months needs the older month too (LC119 only asks for the current one) */
  async function complete(){
    const n=Date.now(),r=range(n,1);if(new Date(r.from).getMonth()===new Date(n).getMonth()||st().two===r.from)return;put({two:r.from});
    try{const a=Elo.acct("chesscom"),u=a&&a.user||(App.profile||{}).chess_com_username;if(u)await LC119._t.addGames((await LC119._t.chesscom(u,2,()=>{})).filter(g=>g.t>=r.from-7*864e5&&g.t<r.to))}catch(e){}
  }
  async function show(){
    await complete();const G=await load(),n=Date.now();let w=week(G,n,1),p=week(G,n,2);if(w.n<MIN){w=week(G,n,0);p=week(G,n,1)}
    if(w.n<MIN)return false;open(w,p);return true;
  }
  function mount(v){
    v.innerHTML='<section class="panel pad lc167-pg"><h1>'+ic("calendar-week")+' Your chess week</h1><p class="muted" data-lc167-m>Putting your week together…</p></section>';
    show().then(ok=>{const m=Q("[data-lc167-m]",v);if(!m)return;m.textContent=ok?"":"Not enough games yet: play three games in a week and your story is here on Monday.";
      if(!ok)m.insertAdjacentHTML("afterend",'<div class="btn-row"><a class="btn btn-primary" href="#trim">Review a game</a><a class="btn btn-ghost" href="#progress">My progress</a></div>')}).catch(()=>{});
    return null;
  }
  const host=()=>{const r=route();if(r==="home")return Q("#view");if(r==="community"){try{return W.__lcDailyHost?W.__lcDailyHost():null}catch(e){return null}}return null};
  async function card(){
    const v=host(),n=Date.now(),d=(new Date(n).getDay()+6)%7;if(!v||d>3||Q("[data-lc167-card]",v))return;const r=range(n,1);if(st().seen>=r.from||st().no>=r.from)return;
    try{if(typeof LC140!=="undefined"&&LC140.dmFirst&&LC140.dmFirst())return}catch(e){}
    const w=week(await load(),n,1),h=host();if(w.n<MIN||!h||Q("[data-lc167-card]",h))return;css();
    const x=D.createElement("section");x.className="lc167-card";x.setAttribute("data-lc167-card","");
    x.innerHTML='<div><p class="lc167-k">Your chess week</p><h2>'+w.n+" games"+(w.rating&&w.rating.d>0?", "+sign(w.rating.d)+" rating":"")+'</h2><p>'+(w.best?"Your best move, the one that hurt, and one thing for this week.":"What went well, and one thing for this week.")+'</p><button type="button" class="btn btn-primary" data-lc167="open">See my week</button></div><button type="button" class="lc167-x" data-lc167="no" aria-label="Not now">×</button>';
    const g=route()==="home"?(Q("[data-lc88]",h)||Q(".lc88",h)):null;if(g&&g.parentNode===h)g.after(x);else h.prepend(x);
  }
  function link(){if(route()!=="progress")return;const p=Q("#view [data-lc126-prog] .btn-row");if(p&&!Q("[data-lc167-l]",p))p.insertAdjacentHTML("beforeend",'<a class="btn btn-ghost btn-sm" href="#week" data-lc167-l>My chess week</a>')}
  function onClick(e){
    const t=e.target&&e.target.closest&&e.target.closest("[data-lc167]");if(!t)return;const a=t.getAttribute("data-lc167");
    if(a==="train"){shut();return}e.preventDefault();
    if(a==="open"){t.disabled=true;show().then(()=>{t.disabled=false});return}if(a==="no"){put({no:range(Date.now(),1).from});const c=t.closest("[data-lc167-card]");if(c)c.remove();return}
    if(a==="close")return shut();if(a==="next")return step(1);if(a==="back")return step(-1);if(a==="share")return void share(t);
  }
  function onKey(e){
    if(!Q("#lc167"))return;if(e.key==="Escape"){e.preventDefault();shut()}else if(e.key==="ArrowRight"){e.preventDefault();step(1)}else if(e.key==="ArrowLeft"){e.preventDefault();step(-1)}
    else if(e.key==="Tab"){const f=QA("#lc167 button:not([disabled]):not([hidden]),#lc167 a[href],#lc167 input");if(!f.length)return;const i=f.indexOf(D.activeElement);if(e.shiftKey?i<=0:i===f.length-1){e.preventDefault();f[e.shiftKey?f.length-1:0].focus()}}
  }
  function css(){
    if(Q("#lc167-css"))return;const s=D.createElement("style");s.id="lc167-css";
    s.textContent="html.lc167-open{overflow:hidden}#lc167{position:fixed;inset:0;z-index:2147482000;background:rgba(2,6,23,.92);display:grid;place-items:center;font-variant-numeric:tabular-nums}.lc167-c{position:relative;display:flex;flex-direction:column;width:100%;height:100%;max-width:440px;max-height:860px;padding:calc(12px + env(safe-area-inset-top)) 22px calc(16px + env(safe-area-inset-bottom));background:radial-gradient(120% 60% at 90% 0%,rgba(56,189,248,.28),transparent 60%),linear-gradient(180deg,#0b1220,#111c33);color:#f8fafc;overflow:hidden}@media(min-width:480px) and (min-height:700px){.lc167-c{border-radius:28px;border:1px solid rgba(148,163,184,.25)}}"
      +".lc167-bars{display:flex;gap:5px}.lc167-bars span{flex:1;height:3px;border-radius:3px;background:rgba(148,163,184,.3)}.lc167-bars .is-done{background:#e2e8f0}.lc167-bars .is-on{background:#38bdf8}.lc167-top{display:flex;align-items:center;justify-content:space-between;margin-top:6px;color:#94a3b8;font-size:13px;font-weight:700;letter-spacing:.02em}.lc167-top button{width:44px;height:44px;margin-right:-12px;border:0;background:none;color:#e2e8f0;font-size:20px;cursor:pointer}"
      +".lc167-p{flex:1;min-height:0;overflow:auto;display:flex;flex-direction:column;justify-content:center;gap:6px;animation:lc167in .32s ease-out}.lc167-p p{margin:0}.lc167-k{color:#38bdf8;font-weight:800;font-size:15px}.lc167-big{font-weight:800;font-size:clamp(40px,12.4vw,58px);line-height:1.02;letter-spacing:-.02em;text-wrap:balance}.lc167-big i{font-style:normal;font-size:.36em;font-weight:600;color:#94a3b8;margin:0 .5em 0 .25em;letter-spacing:0}.is-score .lc167-big,.is-rating .lc167-big{font-size:clamp(64px,21vw,104px)}.is-next .lc167-big{font-size:clamp(28px,8.4vw,40px);line-height:1.14}.is-best .lc167-big,.is-worst .lc167-big{font-size:clamp(34px,10vw,46px)}"
      +".lc167-let{display:block;font-size:clamp(150px,52vw,250px);line-height:.82;color:#38bdf8}.lc167-w{color:#4ade80}.lc167-l{color:#f87171}.lc167-d{color:#94a3b8}.lc167-sub{color:#cbd5e1;font-size:17px;line-height:1.45;margin-top:8px!important}.lc167-sub b{color:#f8fafc}"
      +".lc167-row{list-style:none;display:flex;flex-wrap:wrap;gap:5px;margin:20px 0 0;padding:0}.lc167-row li{width:20px;height:30px;border-radius:6px;background:#64748b;animation:lc167pop .3s both}.lc167-row .is-w{background:#4ade80}.lc167-row .is-l{background:#f87171}.lc167-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}"
      +".lc167-b{margin:14px 0 0}.lc167-b svg{display:block;width:100%;height:auto;max-width:min(100%,46vh);border-radius:12px}.lc167-leg{color:#94a3b8;font-size:13px;margin-top:8px!important}.lc167-leg i{display:inline-block;width:10px;height:10px;border-radius:3px;margin:0 4px 0 10px}.lc167-leg i:first-child{margin-left:0}.lc167-leg .is-l{background:#ef4444}.lc167-leg .is-w{background:#22c55e}.lc167-go{display:grid;gap:10px;margin-top:22px}.lc167-go .btn{min-height:50px;justify-content:center}"
      +".lc167-nav{display:flex;align-items:center;justify-content:space-between;gap:12px;padding-top:10px}.lc167-nav .btn{min-height:48px;min-width:56px;justify-content:center}.lc167-nav [data-lc167=next]{min-width:128px}.lc167-nav [disabled]{opacity:.3}.lc167-nav [hidden]{visibility:hidden}.lc167-n{color:#64748b;font-size:13px}"
      +".lc167-card{position:relative;margin:12px 0;padding:18px;border-radius:20px;border:1px solid rgba(56,189,248,.4);background:radial-gradient(120% 140% at 100% 0%,rgba(56,189,248,.26),transparent 58%),#111c33}.lc167-card h2{margin:2px 0 4px;font-size:1.5rem;line-height:1.15}.lc167-card p{margin:0 0 12px;color:#cbd5e1}.lc167-card p.lc167-k{margin:0;color:#38bdf8;font-size:.85rem}.lc167-card .btn{min-height:46px}.lc167-x{position:absolute;right:6px;top:6px;width:44px;height:44px;border:0;background:none;color:#94a3b8;font-size:20px;cursor:pointer}"
      +".lc167-m{display:flex;align-items:center;gap:12px;min-height:52px;margin-top:16px;cursor:pointer;text-align:left}.lc167-m input{position:absolute;opacity:0;width:1px;height:1px}.lc167-m b{display:block;font-size:.95rem}.lc167-m small{display:block;color:#94a3b8;font-size:.8rem;overflow-wrap:anywhere}.lc167-tg{flex:none;width:44px;height:26px;border-radius:13px;background:#475569;position:relative;transition:background .15s}.lc167-tg:after{content:'';position:absolute;left:3px;top:3px;width:20px;height:20px;border-radius:50%;background:#fff;transition:left .15s}.lc167-m input:checked+.lc167-tg{background:#38bdf8}.lc167-m input:checked+.lc167-tg:after{left:21px}.lc167-m input:focus-visible+.lc167-tg{outline:2px solid #38bdf8;outline-offset:2px}[data-lc167-acc] .lc167-m{margin-top:0}#view.lc160-account>[data-lc167-acc]{order:1}"
      +"@keyframes lc167in{from{opacity:0;transform:translateY(10px)}}@keyframes lc167pop{from{opacity:0;transform:scaleY(.2)}}@media(prefers-reduced-motion:reduce){.lc167-p,.lc167-row li{animation:none}}";
    D.head.appendChild(s);
  }
  function init(){
    if(W.__lc167Up)return;W.__lc167Up=true;
    try{if(typeof MOUNT!=="undefined"){MOUNT.week=mount;try{DOC_TITLES.week="Your chess week";ROUTE_TITLES.week="your chess week"}catch(e){}}const lv=LC26.levels,o=lv.minLevel;if(lv&&!lv.__lc167){lv.__lc167=1;lv.minLevel=r=>r==="week"?1:o(r)}}catch(e){}
    D.addEventListener("click",onClick);D.addEventListener("keydown",onKey,true);D.addEventListener("change",e=>{const i=e.target;if(i&&i.matches&&i.matches("[data-lc167-mail]"))mailSet(i)});W.addEventListener("popstate",()=>{if(Q("#lc167")&&route()!=="week")shut()});
  }
  function afterRender(){const r=route();if(r==="home"||r==="community")setTimeout(()=>{card().catch(()=>{})},900);if(r==="progress")[500,1500].forEach(ms=>setTimeout(link,ms));if(r==="account")setTimeout(()=>{account().catch(()=>{})},700)}
  return{init:init,afterRender:afterRender,version:VERSION,show:show,_t:{week:week,pages:pages,pageHTML:pageHTML,range:range,span:span,elo:elo,picture:picture,open:open,card:card,state:()=>S}};
})();
if(typeof module!=="undefined"&&module.exports)module.exports=LC167;
/*@@end lc167*/
