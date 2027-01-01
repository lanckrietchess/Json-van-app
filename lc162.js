/*@@module lc162*/
/* LC162 (9.125.0): the review right under the board.
   On a phone a finished review said "Review complete." in small letters; the result stood two screens lower, and "Show" on a key moment
   moved the board while the explanation landed in the coach chat, three screens down. Now one panel under the board carries the review:
     running   what Stockfish is reading now, with the progress
     result    the one sentence that matters ("One move decided this game: 5. Nxf7"), accuracy, blunders and mistakes, and one button
     walk      your mistakes one by one, in the order of the game: the board jumps to the position, the four facts (what you played,
               what happens, what was better and why, the question that finds it), both lines playable on the same board (LC158), the rule
               for the next game, and "Find it yourself" / "Fix them on the board" (LC161).
   Every "Show" in the report and every step through the game that lands on one of your mistakes opens the same walk. The words come from
   the checked coach (LC83.diagnose through LC145.concrete, with the threat and the move before it), nothing is written here.
   decisive(): the last move after which you were never better than -1.5 again, while you were still in the game before it. It is only
   said when the evaluations of the whole game prove it.
   Pure parts for the tests: mistakes, biggest, decisive, verdict, itemOf. No engine call, no server, no cost.
   Suites: node tests/lc162_unit.test.js, python tests/run.py r9125. */
const LC162=(()=>{
  "use strict";
  const VERSION="9.125.0",IN=-150,OUT=-250;
  const D=typeof document!=="undefined"?document:null;
  const Q=(s,r)=>(r||D).querySelector(s);
  const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const ic=n=>{try{return typeof icon==="function"?icon(n):""}catch(e){return""}};
  const plural=(n,a)=>n+" "+a+(n===1?"":"s");
  const route=()=>{try{return decodeURIComponent(String(location.hash||"").replace(/^#/,"")).toLowerCase().split(/[?&\/]/)[0]}catch(e){return""}};
  const label=it=>it.num+(it.color==="b"?"...":". ")+it.san;

  /* ================= pure ================= */
  const pov=u=>u==="b"?-1:1;
  /* your blunders and mistakes in the order of the game */
  function mistakes(items,user){return(items||[]).filter(it=>it&&it.color===user&&(it.cls==="blunder"||it.cls==="mistake")&&it.best).sort((a,b)=>a.i-b.i)}
  function biggest(L){return L.slice().sort((a,b)=>(+b.loss||0)-(+a.loss||0)||a.i-b.i)[0]||null}
  function decisive(items,user){
    const v=pov(user),all=(items||[]).slice().sort((a,b)=>a.i-b.i),L=mistakes(items,user);
    for(let k=L.length-1;k>=0;k--){const m=L[k];if(!(m.before*v>IN&&m.after*v<=OUT))continue;return all.filter(x=>x.i>m.i).every(x=>x.after*v<=IN)?m:null}
    return null;
  }
  function verdict(items,user,result){
    const me=(items||[]).filter(it=>it.color===user),L=mistakes(items,user),acc=me.length?Math.round(me.reduce((s,it)=>s+(+it.acc||0),0)/me.length):0;
    const n=c=>me.filter(it=>it.cls===c).length,b=n("blunder"),m=n("mistake"),q=n("inaccuracy");
    const res=result==="1-0"?(user==="w"?"win":"loss"):result==="0-1"?(user==="b"?"win":"loss"):result==="1/2-1/2"?"draw":"";
    const counts=[b?plural(b,"blunder"):"",m?plural(m,"mistake"):"",!b&&!m&&q?(q===1?"1 inaccuracy":q+" inaccuracies"):""].filter(Boolean).join(", ")||"no blunders, no mistakes";
    const side=user==="b"?"Black":"White",sub=acc+"% accuracy as "+side+" · "+counts,big=biggest(L),dec=decisive(items,user);
    let h="";
    if(!L.length)h=res==="win"?"A clean win.":"A clean game: no blunders, no mistakes.";
    else if(dec&&(res==="loss"||!res))h="One move decided this game: "+label(dec);
    else if(dec)h="After "+label(dec)+" you were losing, and you still got "+(res==="win"?"the win":"a draw")+".";
    else h="Your biggest mistake: "+label(big);
    return{h:h,sub:sub,n:L.length,first:(dec||big||{}).i,acc:acc,result:res,dec:dec?dec.i:-1};
  }
  /* one item of the review as LC145.concrete wants it, with everything the coach may read: the move before, the threat, both lines */
  function itemOf(it,A){
    const v=pov(it.color),pm=it.i>0?A.moves[it.i-1]:null,mm=A.moves[it.i]||{},x={fen:A.fens[it.i],no:it.num,played:{san:it.san,from:it.from,to:it.to,promotion:mm.promotion||""},
      bestUci:it.best||"",bestPv:it.bestPv||null,replyUci:it.reply||"",replyPv:it.replyPv||null,replyMate:it.replyMate!=null?it.replyMate:null,before:it.before*v,after:it.after*v,
      prevFen:it.i>0?A.fens[it.i-1]:null,oppUci:pm&&pm.from?pm.from+pm.to+(pm.promotion||""):null,threatUci:it.threat&&it.threat.best||"",threatCp:it.threat&&it.threat.cp!=null?it.threat.cp*v:null};
    return x;
  }

  /* ================= the panel ================= */
  let T=null,mode="",cur=-1,MO=null,rev=null,who="";
  /* the first review (LC42) tells the story itself while its sheet is open. The moment it closes this panel takes over: someone who left the
     first review early and opened another game saw no progress and no result under the board */
  const owns=()=>{try{return typeof LC42!=="undefined"&&LC42.owns()&&!!Q(".lc42-sheet")}catch(e){return false}};
  let ow=0;function later(f){clearTimeout(ow);ow=setTimeout(()=>{if(route()!=="trim")return;if(owns())later(f);else f()},700)}
  function box(make){
    const v=T&&T.view;if(!v||!v.isConnected)return null;let b=Q("[data-lc162]",v);if(b||!make)return b;
    const nav=Q(".an-main>.nav-row",v)||Q(".nav-row",v);if(!nav||!nav.parentNode)return null;
    b=D.createElement("section");b.className="panel pad lc162";b.setAttribute("data-lc162","");b.setAttribute("aria-label","Your review");nav.parentNode.insertBefore(b,nav.nextSibling);return b;
  }
  function clear(){const b=box(false);if(b)b.remove();mode="";cur=-1}
  function running(){
    const v=T&&T.view,bar=v&&Q("#an-review-bar",v),st=v&&Q("#an-review-status",v);if(!bar||!st)return;if(owns()){later(running);return}
    if(bar.hidden){if(mode==="run")clear();return}
    const b=box(true);if(!b)return;mode="run";
    const w=(Q("span",bar)||{style:{}}).style.width||"0%",t=String(st.textContent||"");
    if(!Q("[data-lc162-run]",b))b.innerHTML='<p class="lc162-k" data-lc162-run>Your review is running</p><p data-lc162-t></p><div class="lc162-bar" aria-hidden="true"><span></span></div><p class="small muted">Stockfish reads every move on this device, then takes a second, deeper look at your mistakes.</p>';
    const x=Q("[data-lc162-t]",b);if(x&&x.textContent!==t)x.textContent=t;const f=Q(".lc162-bar span",b);if(f)f.style.width=w;
  }
  function result(){
    const A=T&&T.A;if(!A||!A.review){clear();return}if(owns()){clear();later(result);return}
    if(mode==="walk"&&rev===A.review&&who===A.user&&box(false))return;   /* the report was drawn again: the walk stays where it is */
    const fresh=mode==="run";rev=A.review;who=A.user;const b=box(true);if(!b)return;const V=verdict(A.review.items,A.user,(A.headers||{}).Result);mode="done";cur=-1;
    b.innerHTML='<p class="lc162-k">Your review is ready</p><h2>'+E(V.h)+'</h2><p class="lc162-sub">'+E(V.sub)+"</p>"
      +'<div class="btn-row">'+(V.n?'<button type="button" class="btn btn-primary" data-lc162="'+(V.n>1?"first":"open")+'" data-n="'+V.first+'">'+(V.n>1?"Walk through my "+V.n+" mistakes":"Show me what happened")+"</button>":'<button type="button" class="btn btn-primary" data-lc162="lib">Review another game</button>')
      +'<button type="button" class="btn btn-ghost" data-lc162="report">Full report</button></div>'+(V.n?"":nowHTML(null));
    if(!V.n)try{D.dispatchEvent(new CustomEvent("lc-part"))}catch(e){}
    if(fresh)setTimeout(()=>{try{   /* a review that just finished: the result has to be on the screen, the board above it as far as it fits */
      const r=b.getBoundingClientRect(),h=window.innerHeight;if(!b.isConnected||mode!=="done"||r.top>=100&&r.bottom<=h-12)return;
      window.scrollBy({top:r.bottom-(h-16)>0&&r.height<h-140?r.bottom-(h-16):r.top-130,behavior:"smooth"})}catch(e){}},700);
  }
  /* jump the board (the page's own "Show": arrows, position, coach chat); LC66.onGoto calls walk() for it */
  function jump(i){
    const v=T&&T.view;if(!v)return;const a=D.createElement("button");a.type="button";a.hidden=true;a.setAttribute("data-act","goto");a.setAttribute("data-i",String(i));v.appendChild(a);a.click();a.remove();
  }
  function arrows(it){try{T.board.setArrows([{from:it.from,to:it.to,kind:"bad"}].concat(it.best?[{from:it.best.slice(0,2),to:it.best.slice(2,4),kind:"good"}]:[]))}catch(e){}}
  const clockLine=(A,i)=>{try{return LC192.lineHTML(A.raw,A.fens[i])}catch(e){return""}};   /* 9.138.0: how long they thought (the game text as it was loaded) */
  function walk(i){
    const A=T&&T.A;if(!A||!A.review||owns())return;const it=A.review.items[i],L=mistakes(A.review.items,A.user),k=L.findIndex(x=>x.i===i);
    if(!it||it.color!==A.user||!it.best)return;
    const b=box(true);if(!b)return;let c=null;try{c=LC145.concrete(itemOf(it,A))}catch(e){c=null}
    mode="walk";cur=i;const n=L.length,last=k>=0&&k===n-1,ids=L.map(x=>x.i).join(",");
    b.innerHTML='<div class="lc162-top"><p class="lc162-k">'+(k>=0?(n>1?"Mistake "+(k+1)+" of "+n:"Your mistake"):"A small inaccuracy")+(it.phase?" · "+E(it.phase):"")+"</p>"
      +(n>1&&k>=0?'<span class="lc162-nav"><button type="button" data-lc162="go" data-n="'+(k>0?L[k-1].i:"")+'"'+(k>0?"":" disabled")+' aria-label="Previous mistake">‹</button><button type="button" data-lc162="go" data-n="'+(last?"":L[k+1].i)+'"'+(last?" disabled":"")+' aria-label="Next mistake">›</button></span>':"")+"</div>"
      +(c&&typeof LC158!=="undefined"?LC158.bar(c.diag,{fen:A.fens[i],flip:A.user==="b",played:{from:it.from,to:it.to,promotion:(A.moves[i]||{}).promotion||""}}):"")   /* right under the board: the lines play on it */
      +(c?LC145.concreteHTML(c,{}):"<p>"+E(it.text||"")+"</p>")+clockLine(A,i)
      +(c&&c.rule?'<p class="lc162-rule"><b>For your next game:</b> '+E(c.rule)+"</p>":"")
      +'<div class="btn-row">'+(k>=0&&!last?'<button type="button" class="btn btn-primary" data-lc162="go" data-n="'+L[k+1].i+'">Next mistake</button>':k>=0?'<button type="button" class="btn btn-primary" data-lc162="fix" data-ids="'+ids+'">'+(n>1?"Now fix them on the board":"Now fix it on the board")+"</button>":"")
      +'<button type="button" class="btn btn-ghost" data-lc162="report">Full report</button></div>'+(k>=0?friend(itemOf(it,A)):"")+(last?nowHTML(it):"");
    if(last)try{D.dispatchEvent(new CustomEvent("lc-part"))}catch(e){}   /* today's session (LC188): the review is read */
    try{if(typeof LC158!=="undefined"){const me=i;LC158.attach(b,{set:(f,m)=>{if(cur!==me||!T)return;if(!m&&f===T.A.fens[me]){T.board.setPosition(f,{});arrows(it);return}T.board.setArrows([]);T.board.setPosition(f,{lastMove:m?{from:m.from,to:m.to}:null})}})}}catch(e){}
  }
  /* LC207: this mistake as a puzzle for a friend */
  function friend(x){try{return typeof LC207!=="undefined"&&x.bestUci?LC207.link({fen:x.fen,played:x.played.from+x.played.to+(x.played.promotion||""),best:x.bestUci,san:x.played.san,no:x.no,cost:LC207._t.costOf(x.before,x.after)}):""}catch(e){return""}}
  /* 9.135.0: a review never ends without the next step: the free lesson for this kind of mistake, or the next game with one question in mind */
  const NOW={opening:"Learn the line you left","middlegame":"Find the plan in three positions like this",endgame:"Learn the rule behind it",tactics:"Three positions where you look at every check and capture",clock:"Win a won endgame with seconds left",review:"Read in five minutes how I look at every move"};
  function nowHTML(it){
    if(!it)return'<p class="lc162-now"><b>What now?</b> Play the next one the same way: before every move, one look at what their last move attacks.</p>';
    let s=null;try{s=LC145.solFor({k:it.k||it.letter||"",ph:it.phase||""})}catch(e){}if(!s||!NOW[s.cat])return"";
    return'<p class="lc162-now"><b>What now?</b> <a href="'+E((s.sample||[s.href])[0])+'">'+E(NOW[s.cat])+"</a>, then play your next game with that one thing in mind.</p>";
  }
  /* stepping through the game: the move just played (or about to be played) was one of your mistakes */
  function onStep(t,idx){
    if(!t||!t.A||!t.A.review||owns()||!box(false)&&!mode)return;T=t;
    const L=mistakes(t.A.review.items,t.A.user),m=L.filter(x=>x.i===idx-1)[0];if(m&&m.i!==cur)walk(m.i);
  }

  /* ================= hooks and events ================= */
  let hooked=false;
  function hook(){
    try{
      if(hooked||typeof V34==="undefined"||!V34.reportExtra||!V34.paintQuota)return;hooked=true;
      const re=V34.reportExtra;V34.reportExtra=function(t){const h=re.apply(V34,arguments);try{T=t;setTimeout(()=>{if(T===t&&route()==="trim")result()},0)}catch(e){}return h};Object.keys(re).forEach(k=>{V34.reportExtra[k]=re[k]});
      const pq=V34.paintQuota;V34.paintQuota=function(t){const r=pq.apply(V34,arguments);try{T=t;if(t&&t.A&&!t.A.review&&mode&&mode!=="run")clear();watch()}catch(e){}return r};Object.keys(pq).forEach(k=>{V34.paintQuota[k]=pq[k]});
      const os=V34.onStep;if(typeof os==="function"){V34.onStep=function(t,i){const r=os.apply(V34,arguments);try{onStep(t,+i)}catch(e){}return r};Object.keys(os).forEach(k=>{V34.onStep[k]=os[k]})}
      if(typeof LC66!=="undefined"&&LC66.onGoto){const og=LC66.onGoto;LC66.onGoto=function(fen,it){const r=og.apply(LC66,arguments);try{if(T&&it&&typeof it.i==="number")walk(it.i)}catch(e){}return r}}
    }catch(e){console.error("lc162 hook",e)}
  }
  /* the running review writes its progress in #an-review-status and #an-review-bar: mirror it under the board */
  function watch(){
    const v=T&&T.view,bar=v&&Q("#an-review-bar",v),st=v&&Q("#an-review-status",v);if(!bar||!st||typeof MutationObserver==="undefined"||bar.__lc162)return;
    bar.__lc162=1;if(MO)MO.disconnect();MO=new MutationObserver(()=>{try{running()}catch(e){}});
    MO.observe(st,{childList:true,characterData:true,subtree:true});MO.observe(bar,{attributes:true,attributeFilter:["hidden"]});
  }
  function onClick(e){
    const a=e.target&&e.target.closest?e.target.closest("[data-lc162]"):null;if(!a||!a.getAttribute("data-lc162"))return;e.preventDefault();e.stopPropagation();
    const act=a.getAttribute("data-lc162"),n=a.getAttribute("data-n"),v=T&&T.view;if(!v)return;
    if(act==="open"||act==="go"){if(n!=="")jump(+n);return}
    if(act==="first"){const L=mistakes(T.A.review&&T.A.review.items,T.A.user);if(L.length)jump(L[0].i);return}
    if(act==="report"){const r=Q("#an-report",v);if(r)r.scrollIntoView({behavior:"smooth",block:"start"});return}
    if(act==="lib"){const l=Q("#lc39-lib",v)||Q("#an-import",v);if(l){if(l.tagName==="DETAILS")l.open=true;l.scrollIntoView({behavior:"smooth",block:"start"})}return}
    if(act==="fix"){const f=Q("[data-lc161-fix]",v);if(f){f.click();return}location.hash="#my-mistakes"}
  }
  function css(){
    if(!D||Q("#lc162-css"))return;const s=D.createElement("style");s.id="lc162-css";
    s.textContent=".lc162{display:grid;gap:10px;border:1px solid rgba(56,189,248,.5);min-width:0;scroll-margin-top:120px}.lc162 p,.lc162 h2{margin:0}.lc162 h2{font-size:1.25rem;line-height:1.25}.lc162-k{color:#38bdf8;font-weight:700;font-size:.86rem}.lc162-sub{color:#cbd5e1}.lc162 .btn-row{margin-top:2px}.lc162 .btn-row .btn{min-height:46px}"
      +".lc162-bar{height:6px;border-radius:99px;background:#334155;overflow:hidden}.lc162-bar span{display:block;height:100%;width:0;border-radius:99px;background:#38bdf8;transition:width .3s}"
      +".lc162-top{display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:44px}.lc162-nav{display:flex;gap:6px}.lc162-nav button{width:44px;height:44px;border-radius:12px;border:1px solid #334155;background:#0f172a;color:#e2e8f0;font-size:1.3rem;line-height:1;cursor:pointer}.lc162-nav button:disabled{opacity:.35;cursor:default}.lc162-now{margin:14px 0 0;padding-top:12px;border-top:1px solid var(--hair);line-height:1.55}.lc162-rule{padding:10px 12px;border-radius:12px;background:rgba(56,189,248,.1);line-height:1.5}.lc162 .lc145-row:first-child{margin-top:0}"
      +"@media(max-width:959px){.an-main>.lc162{order:-1}}@media(prefers-reduced-motion:reduce){.lc162-bar span{transition:none}}";
    D.head.appendChild(s);
  }
  function init(){try{css();hook();D.addEventListener("click",onClick,true)}catch(e){console.error("lc162",e)}}
  function afterRender(){try{hook();if(route()!=="trim"){mode="";cur=-1;return}watch()}catch(e){console.error("lc162",e)}}
  return{init:init,afterRender:afterRender,version:VERSION,_t:{mistakes:mistakes,biggest:biggest,decisive:decisive,verdict:verdict,itemOf:itemOf,state:()=>({mode:mode,cur:cur}),walk:walk,result:result}};
})();
if(typeof module!=="undefined"&&module.exports)module.exports=LC162;
/*@@end lc162*/
