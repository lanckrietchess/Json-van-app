/*@@module lc196*/
/* LC196 (9.137.0, asked by Kyenzo on 26 Dec 2026): two small things around the opening courses.
   1. One card per opening: the idea, where every piece goes, the middlegame it leads to and the one question to ask, with the position it is about (data/opening-cards.json; the
      positions are positions of the course, checked by tests/course_moves.test.py). It is the first row above the chapters.
   2. After a level is learned: five positions from my own games in that opening (LC105's list), so the opening ends in real chess (LC67 shows the button). */
const LC196=(()=>{
  "use strict";
  const VERSION="9.137.0",W=typeof window!=="undefined"?window:{},D=typeof document!=="undefined"?document:null;
  const Q=(s,r)=>(r||D).querySelector(s);
  const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const ic=n=>'<i class="fa-solid fa-'+n+'" aria-hidden="true"></i>';
  const route=()=>String(location.hash||"").replace(/^#/,"").split(/[?&\/]/)[0].toLowerCase();
  let DATA=null,P=null;
  const load=()=>P||(P=fetch("data/opening-cards.json?v="+VERSION).then(r=>r.ok?r.json():null).then(j=>{DATA=j&&j.cards||[];return DATA}).catch(()=>{P=null;return[]}));
  const cardOf=g=>(DATA||[]).find(c=>c.group===g)||null;
  const groupOf=id=>{try{return Trees.info(id).group}catch(e){return""}};
  function html(c){
    let b="";try{b=LC126._t.boardSvg({fen:c.fen,flip:c.side==="b",size:640,ann:c.ann})||""}catch(e){}
    return'<div class="lc196"><div class="lc196-b">'+b+'</div><div><p class="lc196-i">'+E(c.idea)+"</p><h4>Where your pieces go</h4><ul>"+c.pieces.map(x=>"<li>"+E(x)+"</li>").join("")+"</ul><h4>The middlegame you get</h4><p>"+E(c.mid)+'</p><p class="lc196-q"><b>Ask yourself:</b> '+E(c.ask)+"</p></div></div>";
  }
  async function place(){
    if(route()!=="openings")return;const body=Q("#view #op-body"),first=body&&Q(".ch37.lv39-card",body);if(!first||Q("#theory-root .back-bar"))return;const g=groupOf(first.getAttribute("data-lv-card"));await load();
    const c=cardOf(g),old=Q("[data-lc196]",body);if(old){if(old.getAttribute("data-lc196")===g&&c)return;old.remove()}if(!c||!first.isConnected)return;
    const d=D.createElement("details");d.className="lc189-f lc196-f";d.setAttribute("data-lc196",g);d.innerHTML="<summary><span><b>The idea on one card</b><small>The plan, your pieces and the middlegame</small></span></summary><div class=\"lc189-fb\"></div>";
    d.addEventListener("toggle",()=>{const h=d.lastElementChild;if(d.open&&!h.firstChild)h.innerHTML=html(c)});first.parentNode.insertBefore(d,first);
  }
  /* LC67, when a level is clean: what comes after the lines */
  let AFTER=null;
  async function after(group){
    if(!AFTER)AFTER=fetch("data/opening-paths.json?v="+VERSION).then(r=>r.ok?r.json():null).catch(()=>null);const d=await AFTER,c=d&&(d.courses||[]).find(x=>x.group===group),ids=c&&c.mgIds||[];if(ids.length<5)return"";
    return'<span class="lc196-a"><b>This level is yours.</b> Now see what it is for: five positions from my own games in this opening.<button type="button" class="btn btn-primary btn-sm" data-lc196-go="'+E(group)+'">'+ic("chess-knight")+" Solve five positions</button></span>";
  }
  function go(group){
    if(!AFTER)return;AFTER.then(d=>{const c=d&&(d.courses||[]).find(x=>x.group===group);if(!c)return;let k=0;try{k=+localStorage.getItem("lc196-n")||0;localStorage.setItem("lc196-n",String(k+1))}catch(e){}
      const L=c.mgIds,n=Math.floor(L.length/5)||1,i=(k%n)*5;try{sessionStorage.setItem("lc95-open",JSON.stringify({ids:L.slice(i,i+5),label:"My games in the "+group}))}catch(e){}location.hash="#think"});
  }
  const CSS=".lc196{display:grid;gap:16px;padding:6px 0 14px}.lc196-b svg{display:block;width:100%;max-width:420px;height:auto;border-radius:12px;margin:0 auto}.lc196-i{font-size:18px;line-height:1.45;margin:0 0 6px;font-weight:600}.lc196 h4{margin:14px 0 4px;font-size:15px;color:#cbd5e1}.lc196 ul{margin:0;padding-left:18px;display:grid;gap:4px}.lc196 p{margin:0}.lc196-q{margin-top:14px!important;padding-top:12px;border-top:1px solid rgba(148,163,184,.18)}.lc196-a{display:grid;gap:10px;justify-items:start}@media(min-width:760px){.lc196{grid-template-columns:minmax(260px,360px) 1fr}}";
  function init(){if(!D)return;const s=D.createElement("style");s.id="lc196-css";s.textContent=CSS;D.head.appendChild(s);D.addEventListener("click",e=>{const b=e.target&&e.target.closest&&e.target.closest("[data-lc196-go]");if(b)go(b.getAttribute("data-lc196-go"))});
    let t=0;new MutationObserver(()=>{if(t||route()!=="openings")return;t=setTimeout(()=>{t=0;place()},350)}).observe(D.body,{childList:true,subtree:true})}
  function afterRender(){[500,1600].forEach(ms=>setTimeout(place,ms))}
  return{init:init,afterRender:afterRender,version:VERSION,after:after,_t:{html:html,cardOf:cardOf,load:load,place:place,go:go}};
})();
/*@@end lc196*/
