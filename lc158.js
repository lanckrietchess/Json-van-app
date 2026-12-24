/*@@module lc158*/
/* LC158 (9.125.0): play it out. A reviewed mistake is no longer only text: "What happens" plays the move and Stockfish's answer on the
   board as far as the result, "The better move" plays the better line. Step with ‹ ›, ↺ goes back to the position. The moves come with
   the diagnosis (LC83.diagnose: line.refU / refN and line.bestU / bestN), so there is no engine call, no AI and no waiting.
     bar(d, o)            the two buttons and the step line as HTML (o: {fen, flip}); used under a board that is already there
     attach(host, {set})  host holds a bar; set(fen, move, kind) moves that board; without it the bar opens its own small board
     frames(fen, ucis)    pure: every position on the way with the name of the move
   Used by the first review (LC42), the review in the DM (LC135), Trim's coach card (LC61) and the training schedule (LC138).
   Suites: node tests/lc158_unit.test.js, python tests/run.py r9125. */
const LC158=(()=>{
  "use strict";
  const VERSION="9.125.0",STEP=900;
  const D=typeof document!=="undefined"?document:null;
  const Q=(s,r)=>(r||D).querySelector(s);
  const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const ic=n=>{try{return icon(n)}catch(e){return""}};
  function frames(fen,ucis,Ch){
    Ch=Ch||(typeof Chess!=="undefined"?Chess:null);const out=[];if(!Ch)return out;let g=null;try{g=new Ch(fen)}catch(e){return out}
    (ucis||[]).forEach((u,i)=>{if(out.length<i)return;const no=String(g.fen()).split(" ")[5],w=g.turn()==="w";let m=null;try{m=g.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]||"q"})}catch(e){m=null}
      if(m)out.push({fen:g.fen(),from:m.from,to:m.to,san:m.san,color:m.color,label:no+(w?".":"...")+m.san})});
    return out;
  }
  /* the two lines of a diagnosis, each as far as its point */
  function linesOf(d,played){
    const L=d&&d.line||{},p=played?(typeof played==="string"?played:played.from+played.to+(played.promotion&&played.promotion!=="q"?played.promotion:"")):"";
    return{bad:p?[p].concat((L.refU||[]).slice(0,L.refN||4)):[],good:(L.bestU||[]).slice(0,L.bestN||4)};
  }
  const endOf=(d,k)=>k==="bad"?(d.id==="allowedMate"?(d.line&&d.line.net<=-99?"Checkmate.":"This is a forced mate."):d.line&&d.line.lost?d.line.lost.replace(/^you lose/,"You lose")+".":d.state||"Here Stockfish’s line stops."):(d.line&&d.line.won?d.line.won.replace(/^you win/,"You win").replace(/^it mates/,"Checkmate")+".":(m=>m&&!/worse|losing|lost/.test(m[1])?"You stay "+m[1]+".":"Here Stockfish’s line stops.")(/^You were (.*?);/.exec(d.state||"")));
  function bar(d,o){
    o=o||{};if(!d||!d.line)return"";const l=linesOf(d,o.played);if(!l.bad.length&&!l.good.length)return"";
    const data=E(JSON.stringify({fen:o.fen,flip:!!o.flip,bad:l.bad,good:l.good,eb:endOf(d,"bad"),eg:endOf(d,"good")}));
    return'<div class="lc158" data-lc158="'+data+'"><div class="lc158-b">'
      +(l.bad.length>1?'<button type="button" class="btn btn-ghost btn-sm" data-lc158-play="bad">'+ic("play")+" What happens</button>":"")
      +(l.good.length?'<button type="button" class="btn btn-ghost btn-sm" data-lc158-play="good">'+ic("play")+" The better move</button>":"")
      +'</div><div class="lc158-s" hidden><button type="button" class="lc158-i" data-lc158-go="-1" aria-label="Previous move">‹</button><span data-lc158-t role="status" aria-live="polite"></span><button type="button" class="lc158-i" data-lc158-go="1" aria-label="Next move">›</button><button type="button" class="lc158-i" data-lc158-go="0" aria-label="Back to the position">↺</button></div><div class="lc158-own" data-lc158-own hidden></div></div>';
  }
  const calm=()=>{try{return matchMedia("(prefers-reduced-motion: reduce)").matches}catch(e){return false}};
  const speed=()=>Math.max(60,STEP*((typeof window!=="undefined"&&+window.__lc158Speed)||1));
  function state(el){
    if(el.__lc158)return el.__lc158;let p=null;try{p=JSON.parse(el.getAttribute("data-lc158")||"null")}catch(e){p=null}if(!p)return null;
    return el.__lc158={p:p,k:"",f:[],i:0,t:0,set:null};
  }
  function attach(host,o){const el=host&&(host.matches&&host.matches("[data-lc158]")?host:Q("[data-lc158]",host));const s=el&&state(el);if(s&&o&&o.set)s.set=o.set;return s}
  function draw(el,s){
    const x=s.i>0?s.f[s.i-1]:null,fen=x?x.fen:s.p.fen,box=Q("[data-lc158-own]",el),t=Q("[data-lc158-t]",el),last=s.i>=s.f.length&&s.f.length>0;
    if(s.set){try{s.set(fen,x,s.k)}catch(e){}}
    else if(box){let svg="";try{const mine=x&&x.color===String(s.p.fen).split(" ")[1];svg=LC126._t.boardSvg(Object.assign({fen:fen,flip:s.p.flip,size:300,showBest:true},x?(mine&&(s.k==="good"||s.i>1)?{bfrom:x.from,bto:x.to}:{from:x.from,to:x.to}):{}))||""}catch(e){svg=""}box.hidden=!svg;box.innerHTML=svg}
    if(t)t.innerHTML=x?"<b>"+E(x.label)+"</b>"+(last?" "+E(s.k==="bad"?s.p.eb:s.p.eg):" <small>"+s.i+" of "+s.f.length+"</small>"):"The position before your move.";
    const b=Q(".lc158-s",el);if(b)b.hidden=false;
    el.querySelectorAll("[data-lc158-go]").forEach(q=>{const g=+q.getAttribute("data-lc158-go");q.disabled=g===-1?s.i<=0:g===1?s.i>=s.f.length:false});
  }
  function stop(s){clearInterval(s.t);s.t=0}
  const mark=(el,k)=>el.querySelectorAll("[data-lc158-play]").forEach(b=>b.setAttribute("aria-pressed",String(b.getAttribute("data-lc158-play")===k)));
  const run=(el,s)=>{s.t=setInterval(()=>{if(!el.isConnected||s.i>=s.f.length){stop(s);return}s.i++;draw(el,s)},speed())};
  function play(el,k){
    const s=state(el);if(!s)return;stop(s);s.k=k;s.f=frames(s.p.fen,s.p[k]);s.i=0;if(!s.f.length)return;mark(el,k);
    s.i=1;draw(el,s);if(!s.set){const b=Q("[data-lc158-own]",el);if(b&&!b.hidden)try{b.scrollIntoView({block:"nearest",behavior:calm()?"auto":"smooth"})}catch(e){}}
    if(!calm())run(el,s);
  }
  /* a page that draws itself again (the DM asks for new messages) keeps the line that is on its board: const back=LC158.hold(old); … back(fresh) */
  function hold(root){
    const L=root?[].slice.call(root.querySelectorAll("[data-lc158]")).filter(e=>e.__lc158&&e.__lc158.f.length).map(e=>({a:e.getAttribute("data-lc158"),s:e.__lc158,live:!!e.__lc158.t})):[];
    return n=>{if(!n||!L.length)return;[].slice.call(n.querySelectorAll("[data-lc158]")).forEach(e=>{const h=L.filter(x=>x.a===e.getAttribute("data-lc158"))[0];if(!h||h.s.set)return;stop(h.s);
      const s=e.__lc158=Object.assign({},h.s,{t:0});mark(e,s.k);draw(e,s);if(h.live)run(e,s)})};
  }
  function go(el,n){const s=state(el);if(!s)return;stop(s);if(!s.f.length){s.k=s.p.bad.length>1?"bad":"good";s.f=frames(s.p.fen,s.p[s.k])}s.i=n===0?0:Math.max(0,Math.min(s.f.length,s.i+n));draw(el,s)}
  function onClick(e){
    const t=e.target;if(!t||!t.closest)return;const b=t.closest("[data-lc158-play],[data-lc158-go]");if(!b)return;const el=b.closest("[data-lc158]");if(!el)return;
    e.preventDefault();e.stopPropagation();if(b.hasAttribute("data-lc158-play"))play(el,b.getAttribute("data-lc158-play"));else go(el,+b.getAttribute("data-lc158-go"));
  }
  function css(){
    if(!D||Q("#lc158-css"))return;const s=D.createElement("style");s.id="lc158-css";
    s.textContent=".lc158{display:grid;gap:8px;margin:8px 0}.lc158-b{display:flex;flex-wrap:wrap;gap:8px}.lc158-b .btn{flex:1 1 128px;min-height:44px;white-space:normal;padding-left:8px;padding-right:8px;font-size:14px}.lc158-b [aria-pressed=true]{border-color:#38bdf8;color:#e0f2fe}"
      +".lc158-s{display:flex;align-items:center;gap:6px;background:#0f172a;border:1px solid #334155;border-radius:12px;padding:6px 8px}.lc158-s[hidden]{display:none}.lc158-s span{flex:1;min-width:0;overflow-wrap:anywhere;font-size:14px;line-height:1.4}.lc158-s small{color:#94a3b8}"
      +".lc158-i{flex:none;width:44px;height:40px;border-radius:10px;border:1px solid #334155;background:#1e293b;color:#e2e8f0;font-size:18px;cursor:pointer}.lc158-i:disabled{opacity:.4;cursor:default}"
      +".lc158-own{max-width:320px;margin:0 auto;width:100%}.lc158-own[hidden]{display:none}.lc158-own svg{width:100%;height:auto;display:block;border-radius:8px}";
    D.head.appendChild(s);
  }
  function init(){try{css();D.addEventListener("click",onClick,true)}catch(e){console.error("lc158",e)}}
  function afterRender(){}
  return{init:init,afterRender:afterRender,version:VERSION,frames:frames,linesOf:linesOf,bar:bar,attach:attach,play:play,go:go,hold:hold,_t:{endOf:endOf,state:state}};
})();
/*@@end lc158*/
