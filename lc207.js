/*@@module lc207*/
/* LC207 (9.141.0, asked by Kyenzo on 1 January 2027): your mistake as a puzzle for a friend.
   Under a mistake in the review (LC162) and after you fixed one (LC161): "Send this one to a friend". The app checks with Stockfish on this device which
   moves are good (more than two = no fair puzzle, and it says so), makes a link https://lanckrietchess.com/p/<code> (p.html -> /learn/friend/<code>) and
   opens the phone's own share sheet with a picture of the board. The friend finds the move on that page; then he may look at his own last game, free.
   The link holds the position, the two moves, what it cost and a first name when you type one: no opponent, no game, no username.
   You read here how many friends found it: on #my-mistakes, and one line in the bell when somebody did.
   Server: sql/20270109110000_lc207_friend_puzzle.sql. Pure parts for the tests: goodOf, costOf, sentLine, text.
   Suites: node tests/lc207_unit.test.js, python3 tests/lc207_sql.test.py, python tests/run.py r9147. */
const LC207=(()=>{
  "use strict";
  const VERSION="9.141.0",KEY="lc207",EVERY=6*36e5;
  const D=typeof document!=="undefined"?document:null,W=typeof window!=="undefined"?window:{};
  const Q=(s,r)=>(r||D).querySelector(s),E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const ls={get:(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
  const say=(m,k)=>{try{if(typeof toast==="function")toast(m,k||"",4200)}catch(e){}};
  const route=()=>{try{return decodeURIComponent(String(location.hash||"").replace(/^#/,"")).toLowerCase().split(/[?&\/]/)[0]}catch(e){return""}};
  const rpc=(f,a)=>LC205._t.rpc(f,a),dev=()=>LC205._t.dev(),SITE=()=>W.__lcSite||"https://lanckrietchess.com";

  /* ================= pure ================= */
  /* L = Stockfish's lines for the side to move, best first: [{uci, cp}] (cp seen by that side). Which moves count as found */
  function goodOf(L,played){const a=(L||[]).filter(x=>x&&x.uci);if(!a.length)return[];return a.filter((x,i)=>x.uci!==played&&(!i||LC161._t.tier(a[0].cp,x.cp)==="full")).map(x=>x.uci)}
  /* what the mistake cost in pawns, only when both numbers are a real count (a mate has none) */
  function costOf(b,a){const d=(+b-+a)/100;return Math.abs(+b)<1500&&Math.abs(+a)<1500&&d>=.5&&d<30?d.toFixed(1):""}
  const text=u=>"I missed this move in my own game. Do you see it? "+u;
  const list=n=>n.length>2?n.slice(0,2).join(", ")+" and "+(n.length-2)+" more":n.join(" and ");
  function sentLine(x){const t=+x.tried||0,f=+x.found||0,o=+x.opens||0;if(!t)return o?"Opened, not solved yet":"Not opened yet";if(!f)return t+(t===1?" friend":" friends")+" tried, nobody found it yet";
    return f+" of "+t+" found it"+((x.names||[]).length?": "+list(x.names):"")+(x.first?" · "+x.first+" at once":"")}

  /* ================= the link under a mistake ================= */
  function link(x,t){if(!x||!x.fen||!x.played||!x.best)return"";const o={fen:x.fen,played:x.played,best:x.best,san:x.san||"",no:x.no||0,cost:x.cost||""};return'<button type="button" class="lc173-lnk lc207-l" data-lc207="'+E(JSON.stringify(o))+'">'+E(t||"Send this one to a friend")+"</button>"}
  let S=null;
  const wait=ms=>new Promise(r=>setTimeout(r,ms));
  async function lines(fen){for(let i=0;i<6;i++){try{if(!(await Engine.load()))return null;const v=String(fen).split(" ")[1]==="b"?-1:1,a=await Engine.analyse(fen,{movetime:900,multipv:4});return(a&&a.lines||[]).filter(l=>l&&l.pv&&l.pv[0]).map(l=>({uci:l.pv[0],cp:Engine.toCp(l)*v}))}catch(e){if(!/supersed|cancel|busy/i.test(String(e&&e.message)))return null;await wait(500)}}return null}
  function open(o){if(typeof openSheet!=="function")return;const me=S={o:o,good:null,png:""},b=String(o.fen).split(" ")[1]==="b";
    openSheet({title:"Send it to a friend",cls:"lc207-sheet",noFocus:true,html:'<div data-lc207-box><div class="lc207-b">'+(LC126._t.boardSvg({fen:o.fen,flip:b,size:260})||"")+"</div><p>Your friend gets this position and has to find the better move. Nobody sees your username, your opponent or your game.</p>"
      +'<label class="field"><span class="field-label">Your first name (you may leave it empty)</span><input class="input" data-lc207-n maxlength="20" autocomplete="given-name" value="'+E(ls.get(KEY,{}).name||LC205._t.first())+'"></label><p class="lc207-m" role="status" data-lc207-m>One moment, I check that there is one best move…</p><button type="button" class="btn btn-primary lc205-go" data-lc207-go disabled>Send the puzzle</button></div>',onClose(){if(S===me)S=null}});
    LC126.cardPng({fen:o.fen,side:b?"b":"w",title:"Do you see it?",text:(b?"Black":"White")+" to play. I missed it."},{big:true,foot:"lanckrietchess.com"}).then(u=>{me.png=u||""});
    lines(o.fen).then(L=>{if(S!==me)return;const g=goodOf(L,o.played),m=Q("[data-lc207-m]"),go=Q("[data-lc207-go]");if(!m||!go)return;
      if(!g.length){m.textContent="Stockfish did not answer. Close this and try again.";return}
      if(g.length>2){m.textContent="There are "+g.length+" good moves here, so it is not a fair puzzle. Send another mistake.";go.remove();return}
      me.good=g;m.textContent="";go.disabled=false})}
  const file=async()=>{if(!S||!S.png)return null;try{const b=await(await fetch(S.png)).blob();return new File([b],"do-you-see-it.png",{type:"image/png"})}catch(e){return null}};
  async function send(btn){const me=S;if(!me||!me.good)return;const n=(Q("[data-lc207-n]")||{}).value||"",m=Q("[data-lc207-m]");btn.disabled=true;
    const r=await rpc("lc207_make",{p_device:dev(),p:{fen:me.o.fen,played:me.o.played,good:me.good,cost:me.o.cost||"",name:n.trim()}});btn.disabled=false;if(S!==me)return;
    if(!r||!r.ok){if(m)m.textContent=r&&r.error==="slow_down"?"That is enough for today. Try again tomorrow.":"That did not work. Check your connection and try again.";return}
    const u=SITE()+"/p/"+r.code,k=ls.get(KEY,{});ls.set(KEY,Object.assign(k,{name:r.name||"",n:(+k.n||0)+1,at:0}));me.url=u;
    const box=Q("[data-lc207-box]");if(box)box.innerHTML='<h3>Your puzzle is ready.</h3><p>You read on My mistakes who found it.</p><div class="lc205-l"><input class="input" readonly value="'+E(u)+'" aria-label="The link of your puzzle"><button type="button" class="btn btn-ghost" data-lc207-copy>Copy</button></div><div class="btn-row"><button type="button" class="btn btn-primary" data-lc207-share>Send it</button><a class="btn btn-ghost" href="https://wa.me/?text='+encodeURIComponent(text(u))+'" target="_blank" rel="noopener">WhatsApp</a></div>';
    share(true)}
  async function share(quiet){const me=S;if(!me||!me.url||!navigator.share){if(!quiet)copy();return}const f=await file(),d={text:text(me.url)};try{if(f&&navigator.canShare&&navigator.canShare({files:[f],text:d.text}))d.files=[f]}catch(e){}try{await navigator.share(d)}catch(e){if(!quiet&&e&&e.name!=="AbortError")copy()}}
  async function copy(){if(!S||!S.url)return;try{await navigator.clipboard.writeText(S.url);say("Link copied.")}catch(e){const i=Q("[data-lc207-box] input");if(i)i.select()}}

  /* ================= who found it ================= */
  let M=null;
  async function load(seen){if(!(+ls.get(KEY,{}).n>0))return null;const r=await rpc("lc207_mine",{p_device:dev(),p_seen:!!seen});if(r&&r.ok)M=r.items||[];return M}
  const mineHTML=L=>L&&L.length?'<section class="lc207-s" data-lc207-s><h3>Sent to friends</h3><ul>'+L.slice(0,6).map(x=>'<li><span class="lc207-t">'+(LC126._t.boardSvg({fen:x.fen,flip:String(x.fen).split(" ")[1]==="b",size:160})||"")+"</span><span><b>"+E(sentLine(x))+"</b><small>"+E(new Date(x.at).toLocaleDateString("en-GB",{day:"numeric",month:"long"}))+"</small></span></li>").join("")+"</ul></section>":"";
  function paint(){const b=route()==="my-mistakes"&&Q("[data-lc161-page]");if(!b||Q("[data-lc207-s]")||b.parentNode.classList.contains("lc161-on")||!M||!M.length)return;b.insertAdjacentHTML("afterend",mineHTML(M))}
  async function look(){const k=ls.get(KEY,{});if(!(+k.n>0)||Date.now()-(+k.at||0)<EVERY)return;ls.set(KEY,Object.assign(k,{at:Date.now()}));const L=await load(true),x=(L||[]).filter(z=>+z.new>0)[0];if(!x)return;
    try{Quiet.push("rank",(x.names||[]).length?list(x.names.slice(-2))+" found your move":"A friend found your move","The puzzle out of your own game. "+sentLine(x)+".")}catch(e){}paint()}

  /* ================= glue ================= */
  function onClick(e){const t=e.target&&e.target.closest?e.target:null;if(!t)return;const b=t.closest("[data-lc207]");
    if(b){e.preventDefault();e.stopPropagation();try{open(JSON.parse(b.getAttribute("data-lc207")))}catch(x){}return}
    const g=t.closest("[data-lc207-go]");if(g){e.preventDefault();send(g);return}if(t.closest("[data-lc207-share]")){e.preventDefault();share();return}if(t.closest("[data-lc207-copy]")){e.preventDefault();copy()}}
  function css(){if(Q("#lc207-css"))return;const s=D.createElement("style");s.id="lc207-css";s.textContent=`
.lc207-l{display:block;margin:10px 0 0}.lc207-b{display:flex;justify-content:center;margin:0 0 12px}.lc207-b svg{width:min(260px,70vw);height:auto;border-radius:10px;display:block}.lc207-m{min-height:1.5em;margin:10px 0;color:#cbd5e1}.lc207-sheet h3{margin:0 0 6px;font-size:1.1rem}.lc207-sheet .lc205-l{margin:14px 0}.lc207-sheet [data-lc207-go],.lc207-sheet [data-lc207-share]{width:100%}.lc207-sheet .btn-row>.btn-ghost{width:100%}
.lc207-s{margin:18px 0 0}.lc207-s h3{margin:0 0 10px;font-size:1.05rem}.lc207-s ul{list-style:none;margin:0;padding:0;display:grid;gap:10px}.lc207-s li{display:flex;gap:12px;align-items:center;background:#1e293b;border-radius:12px;padding:10px}.lc207-t svg{width:72px;height:72px;border-radius:6px;display:block}.lc207-s small{display:block;color:#94a3b8;margin-top:2px}`;D.head.appendChild(s)}
  function init(){if(!D)return;css();W.addEventListener("click",onClick,true);setTimeout(()=>{look().catch(()=>{})},25000)}
  function afterRender(){if(route()==="my-mistakes"){if(M)setTimeout(paint,60);else load(true).then(()=>setTimeout(paint,60)).catch(()=>{})}}
  return{version:VERSION,init:init,afterRender:afterRender,link:link,_t:{goodOf:goodOf,costOf:costOf,sentLine:sentLine,text:text,mineHTML:mineHTML,open:open,look:look}};
})();
if(typeof module!=="undefined")module.exports=LC207;
/*@@end lc207*/
