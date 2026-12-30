/*@@module lc193*/
/* LC193 (9.138.0, asked by Kyenzo on 26 Dec 2026): the opening report. #my-openings, out of the player's own games (LC119 keeps them on the device): what they score with every
   opening, with White and with Black, which one costs the most points, and the move where they and Kyenzo's lines part, with the button that teaches it.
   Names come from the site itself (Chess.com's opening address, Lichess' Opening header), never from a guess; a number only from five games on, "a few games" is said.
   No engine, no server. Links: Theory > Openings (More), the schedule. */
const LC193=(()=>{
  "use strict";
  const VERSION="9.138.0",ROUTE="my-openings",D=typeof document!=="undefined"?document:null;
  const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])),Q=(s,r)=>(r||D).querySelector(s),ic=n=>{try{return icon(n)}catch(e){return""}};
  const hdr=(pgn,k)=>{const m=new RegExp('\\[\\s*'+k+'\\s+"([^"]*)"\\]').exec(pgn||"");return m?m[1]:""};
  const FEW=5,SOME=10;

  /* ================= one game ================= */
  /* "https://www.chess.com/openings/Caro-Kann-Defense-Advance-Variation-3...Bf5" or "Caro-Kann Defense: Advance Variation" -> "Caro-Kann Defense" */
  function family(pgn){
    let s=hdr(pgn,"Opening").split(/[:,]/)[0];
    if(!s||s==="?"){s=String(hdr(pgn,"ECOUrl")).split("/").pop()||"";try{s=decodeURIComponent(s)}catch(e){}s=s.replace(/-/g," ").replace(/\s\d+\..*$/,"")}
    s=s.replace(/\s+/g," ").trim();if(!s||/^(undefined|unknown)/i.test(s))return"";
    const m=/^(.*?\b(?:Defen[sc]e|Opening|Game|Gambit|Attack|System|Lopez))\b/i.exec(s);s=(m?m[1]:s.split(" ").slice(0,3).join(" "));
    return s.replace(/\bCaro Kann\b/i,"Caro-Kann").replace(/\b(King|Queen|Bishop|Bird|Petrov|Alekhine|Van t Kruij)s\b/g,"$1’s").replace(/^Nimzowitsch Larsen/i,"Nimzowitsch-Larsen").replace(/^Van ?'?t Kruij.*$/i,"Van ’t Kruijs Opening").replace(/^Slav.*$/i,"Slav Defense").slice(0,44);
  }
  const sans=pgn=>{const t=String(pgn||"").replace(/^\s*(?:\[[^\n]*\]\s*\n?)+/,"").replace(/\{[^}]*\}|\([^)]*\)|\$\d+/g," ").replace(/\d+\.(?:\.\.)?/g," ").replace(/\b(1-0|0-1|1\/2-1\/2)\b|\*/g," ");return t.split(/\s+/).filter(Boolean).slice(0,60)};

  /* ================= all games ================= */
  const pct=x=>Math.round((x.win+x.draw/2)/x.n*100);
  /* exit(sans, color) -> LC126's openingExit; lines are found later */
  function report(games,exit){
    const G=(games||[]).filter(x=>x&&x.pgn&&(x.color==="w"||x.color==="b")&&/^(win|loss|draw)$/.test(x.res||"")&&!(x.ana&&x.ana.skip==="fast")).sort((a,b)=>(+b.t||0)-(+a.t||0)).slice(0,200),R={n:G.length,w:[],b:[],exits:[],worst:null,best:null},M={},X={};
    G.forEach(x=>{
      const f=family(x.pgn)||"Other openings",k=x.color+"|"+f,r=M[k]||(M[k]={color:x.color,name:f,n:0,win:0,loss:0,draw:0,early:0});r.n++;r[x.res]++;
      if(x.ana&&(x.ana.worst||[]).some(w=>w&&w.ph==="opening"))r.early++;
      let e=null;try{e=exit&&exit(sans(x.pgn),x.color)}catch(z){e=null}
      if(e&&e.mine&&e.played&&e.course&&e.course.length&&e.no>=2){const q=e.path+"|"+e.played,y=X[q]||(X[q]={n:0,win:0,draw:0,ex:e});y.n++;if(x.res==="win")y.win++;if(x.res==="draw")y.draw++}
    });
    Object.keys(M).forEach(k=>{const r=M[k];r.pct=pct(r);R[r.color].push(r)});["w","b"].forEach(c=>R[c].sort((a,b)=>b.n-a.n));
    const all=R.w.concat(R.b).filter(r=>r.n>=FEW&&r.name!=="Other openings");
    if(all.length>1){const s=all.slice().sort((a,b)=>a.pct-b.pct||b.n-a.n);R.worst=s[0];R.best=s[s.length-1];if(R.best.pct-R.worst.pct<12)R.worst=R.best=null}
    R.exits=Object.keys(X).map(k=>X[k]).filter(y=>y.n>=2).sort((a,b)=>b.n-a.n).slice(0,4);
    return R;
  }
  const withC=c=>c==="w"?"with White":"with Black";
  /* the first sentence of the page: only what was counted */
  function head(R){
    if(R.n<FEW)return"I need a few more games for this. Play five, and come back.";
    if(!R.worst)return"No opening costs you clearly more than another one. So your points go somewhere else: look at your schedule.";
    return"The "+R.worst.name+", "+withC(R.worst.color)+", costs you the most: "+R.worst.pct+" % from "+R.worst.n+" games"+(R.worst.n<SOME?", so far":"")+". Your best is the "+R.best.name+", "+withC(R.best.color)+": "+R.best.pct+" %.";
  }
  function row(r,R){
    const bad=R.worst===r,good=R.best===r;
    return'<li class="'+(bad?"is-bad":good?"is-good":"")+'"><div><b>'+E(r.name)+"</b><small>"+r.n+(r.n===1?" game":" games")+(r.early>=2?" · a big mistake in the opening in "+r.early+" of them":"")+'</small></div>'
      +(r.n>=FEW?'<span class="lc193-p"><b>'+r.pct+' %</b><i aria-hidden="true"><u style="width:'+r.pct+'%"></u></i></span>':'<span class="lc193-p is-few">a few games</span>')+"</li>";
  }
  function list(L,R,t){return L.length?"<h2>"+t+'</h2><ul class="lc193-l">'+L.slice(0,6).map(r=>row(r,R)).join("")+"</ul>":""}
  function exitHTML(y,line){
    const e=y.ex;return'<li><p><b>'+E(e.label)+" "+E(e.played)+"</b> in "+y.n+" games. In my "+E(e.group)+" course I play <b>"+E(e.course.join(" or "))+"</b> there.</p>"+(line?'<button type="button" class="btn btn-ghost" data-lc193-line="'+E(line.id)+'">Learn this move</button>':"")+"</li>";
  }
  function pageHTML(R,find,out){
    return'<section class="section lc193" data-lc193><header class="page-head"><h1>Your openings</h1><p class="muted">'+(R.n?"Counted in your last "+R.n+" games."+(out?" "+E(out):""):"")+'</p></header><p class="lc193-h">'+E(head(R))+"</p>"
      +(R.n<FEW?'<p><a class="btn btn-primary" href="#import-games">Get my games</a></p>':list(R.w,R,"With White")+list(R.b,R,"With Black")
      +(R.exits.length?'<h2>Where you and my lines part</h2><ul class="lc193-x">'+R.exits.map(y=>exitHTML(y,find?find(y.ex):null)).join("")+"</ul>":"")
      +'<p class="lc193-w">What I would do: '+(R.exits.length?"learn the first move of that last list. You meet it all the time.":"keep what works, and learn one line of the opening that costs you the most.")+' <a href="#openings">All my openings</a></p>')+"</section>";
  }

  /* ================= the page ================= */
  const route=()=>location.hash.replace(/^#/,"").split("?")[0];
  let LN=[];
  function mount(v){
    v.innerHTML='<section class="section lc193" data-lc193><h1>Your openings</h1><p class="muted">Counting your games…</p></section>';let dead=false;
    (async()=>{
      let g=[];try{g=await LC119._t.all()}catch(e){}if(dead||route()!==ROUTE)return;const T=LC126._t;let tr=[];LN=[];try{tr=Trees.all();LN=Trees.lines()}catch(e){}
      const R=report(g,(s,c)=>T.openingExit(s,c,tr));let out="";try{out=LC192.outText(LC192.leftOut(g))}catch(e){}
      v.innerHTML=pageHTML(R,ex=>{try{return T.exitLine(ex,LN)}catch(e){return null}},out);
    })();
    return()=>{dead=true};
  }
  function click(e){const b=e.target&&e.target.closest&&e.target.closest("[data-lc193-line]");if(!b)return;const l=LN.filter(x=>x.id===b.getAttribute("data-lc193-line"))[0];if(!l)return;e.preventDefault();
    try{App.ui.op=Object.assign({repId:null,engine:false},App.ui.op||{},{tab:l.group,screen:"train",lineId:l.id,mode:"learn",only:false});App.save&&App.save()}catch(x){}location.hash="#openings"}
  /* one quiet row on Theory > Openings, only when there are games to count */
  async function link(){
    if(route()!=="openings"||Q("[data-lc193-row]"))return;const g=Q('[data-lc189-g="more"]');if(!g)return;let n=0;try{n=(await LC119._t.all()).filter(x=>x&&x.res&&x.color).length}catch(e){}
    if(n<FEW||route()!=="openings"||Q("[data-lc193-row]")||!g.isConnected)return;
    const a=D.createElement("a");a.className="lc189-row";a.href="#"+ROUTE;a.setAttribute("data-lc193-row","");a.innerHTML="<span><b>Your openings in numbers</b><small>What you score with each of them, from your own games</small></span>"+ic("chevron-right");
    const t=Q("h2",g);if(t)t.after(a);else g.insertBefore(a,g.firstChild);
  }
  const CSS=".lc193{max-width:640px}.lc193-h{font-size:19px;line-height:1.45;color:#fff;margin:0 0 6px}.lc193 h2{font-size:15px;font-weight:600;color:#94a3b8;margin:30px 0 4px}.lc193 ul{list-style:none;margin:0;padding:0}.lc193-l li{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:14px;align-items:center;padding:13px 0;border-top:1px solid rgba(148,163,184,.18)}.lc193 li:last-child{border-bottom:1px solid rgba(148,163,184,.18)}"
    +".lc193-l b{color:#e2e8f0;font-weight:600}.lc193-l small{display:block;color:#94a3b8;font-size:13.5px}.lc193-p{display:grid;gap:6px;justify-items:end;min-width:84px;font-variant-numeric:tabular-nums}.lc193-p i{display:block;width:84px;height:4px;border-radius:2px;background:rgba(148,163,184,.2);overflow:hidden}.lc193-p u{display:block;height:100%;background:#7dd3fc;text-decoration:none}.is-bad .lc193-p u{background:#fb7185}.is-bad .lc193-p b{color:#fda4af}.is-good .lc193-p u{background:#34d399}.lc193-p.is-few{color:#94a3b8;font-size:13.5px}"
    +".lc193-x li{padding:14px 0;border-top:1px solid rgba(148,163,184,.18)}.lc193-x p{margin:0 0 10px}.lc193-w{margin:26px 0 0;color:#cbd5e1}";
  function init(){
    if(!D)return;const s=D.createElement("style");s.id="lc193-css";s.textContent=CSS;D.head.appendChild(s);try{MOUNT[ROUTE]=mount}catch(e){}D.addEventListener("click",click);
    try{const f=LC26.levels.minLevel;if(typeof f==="function"&&!f.__lc193){const w=function(r){return r===ROUTE?1:f.apply(this,arguments)};Object.keys(f).forEach(k=>{w[k]=f[k]});w.__lc193=1;LC26.levels.minLevel=w}}catch(e){}
  }
  function afterRender(r){if(r==="openings")[500,1500,3500].forEach(ms=>setTimeout(link,ms))}
  return{init:init,afterRender:afterRender,version:VERSION,_t:{family:family,sans:sans,report:report,head:head,pageHTML:pageHTML}};
})();
/*@@end lc193*/
