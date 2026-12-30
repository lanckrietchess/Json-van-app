/*@@module lc198*/
/* LC198 (9.138.0, asked by Kyenzo on 26 Dec 2026): a lesson has one goal, and its last exercise tests exactly that.
   - data/lesson-goals.json holds one plain sentence per middlegame / endgame lesson. It stands above the lesson.
   - Try first, then the explanation: in a lesson you have not learned yet, the idea and the theory stay closed until you have tried its position (the lesson screen in app.html asks
     LC198.first). A lesson without a position, and a lesson you know already, open as before.
   - The last exercise of a lesson carries "The test of this lesson" with the goal. Right at the first try = goal reached (localStorage lc198 {lesson: time}); the lesson keeps a tick.
   - Two positions like it: after a set of your own mistakes (LC161) the same ideas from other people's games, two per idea, from the theme trainer (Lichess's own theme tags; the idea
     is the one the checked coach found, LC83 diag.train).
   Test: node tests/lc198_unit.test.js, python tests/run.py r9140. */
const LC198=(()=>{
  "use strict";
  const VERSION="9.138.0",KEY="lc198",D=typeof document!=="undefined"?document:null;
  const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const ic=n=>'<i class="fa-solid fa-'+n+'" aria-hidden="true"></i>';
  const Q=(s,r)=>(r||D).querySelector(s),QA=(s,r)=>[...(r||D).querySelectorAll(s)];
  const read=()=>{try{const o=JSON.parse(localStorage.getItem(KEY));return o&&typeof o==="object"&&!Array.isArray(o)?o:{}}catch(e){return{}}};
  const route=()=>String(location.hash||"").replace(/^#/,"").split(/[?&\/]/)[0].toLowerCase();
  let G=null,P=null;
  const load=()=>P||(P=fetch("data/lesson-goals.json?v="+VERSION).then(r=>r.ok?r.json():null).then(j=>{G=j&&j.goals||{};return G}).catch(()=>{P=null;return{}}));
  const goal=th=>G&&th&&G[th.id]||"";
  const has=th=>!!(th&&read()[th.id]);
  /* the exercise that tests the lesson: the last hard one, else the last simple one */
  const testId=th=>{const a=th&&(th.hardIds&&th.hardIds.length?th.hardIds:th.simpleIds)||[];return a.length?a[a.length-1]:""};
  const first=(th,anchor,learned)=>!!(anchor&&!learned);
  const goalHTML=th=>'<p class="lc198-g" data-lc198-g="'+E(th.id)+'">'+inner(th)+"</p>";
  const inner=th=>{const g=goal(th);return g?"<b>"+(has(th)?ic("circle-check")+" Goal reached":ic("bullseye")+" Your goal")+"</b> "+E(g):""};
  /* the puzzle screen: th = the lesson of this exercise */
  const testHTML=(th,id)=>{if(!th||testId(th)!==id||!goal(th))return"";return'<p class="lc198-t"><b>'+ic("flag-checkered")+" The test of this lesson</b> "+E(goal(th))+"</p>"};
  const doneHTML=(th,id,perfect)=>{if(!th||testId(th)!==id||!goal(th))return"";return perfect?'<p class="lc198-d is-ok"><b>'+ic("circle-check")+" Goal reached.</b> "+E(goal(th))+"</p>":'<p class="lc198-d"><b>Not yet.</b> Read the idea once more and play this position again. Right at the first try, and the goal is yours.</p>'};
  const perfect=v=>!!(v&&v.finished&&(+v.total>0?v.clean===v.total&&!v.hints&&!v.mistakes:true));
  function result(th,id,perfect){if(!th||testId(th)!==id||!perfect||has(th))return false;const o=read();o[th.id]=Date.now();try{localStorage.setItem(KEY,JSON.stringify(o))}catch(e){}return true}
  /* the ideas behind a set of own mistakes, the most frequent first */
  function like(L,known){const n={};(L||[]).forEach(t=>{if(t&&(!known||known(t)))n[t]=(n[t]||0)+1});return Object.keys(n).sort((a,b)=>n[b]-n[a]).slice(0,3)}
  const likeHTML=L=>{if(!L.length)return"";const N=L.map(id=>{try{return ThemePuzzles.theme(id).label}catch(e){return""}}).filter(Boolean);if(!N.length)return"";
    return'<div class="lc198-l"><b>See the same idea in other games</b><p>'+(N.length===1?"Two positions with this idea: "+E(N[0].toLowerCase()):"Two positions for each idea: "+E(N.slice(0,-1).join(", ").toLowerCase()+" and "+N[N.length-1].toLowerCase()))+'.</p><button type="button" class="btn btn-ghost" data-lc198-like="'+E(L.join(","))+'">'+ic("clone")+" Solve "+L.length*2+" positions</button></div>"};
  function paint(){QA("[data-lc198-g]").forEach(p=>{const id=p.getAttribute("data-lc198-g"),h=inner({id:id});if(p.innerHTML!==h)p.innerHTML=h;p.hidden=!h})}
  function onClick(e){const b=e.target&&e.target.closest&&e.target.closest("[data-lc198-like]");if(!b)return;e.preventDefault();try{sessionStorage.setItem("lc-tp-open",b.getAttribute("data-lc198-like")+"|2|#my-mistakes")}catch(x){}location.hash="#themes"}
  const CSS=".lc198-g{margin:8px 0 0;padding:10px 14px;border-left:3px solid #38bdf8;background:rgba(56,189,248,.07);border-radius:0 12px 12px 0;line-height:1.45}.lc198-g[hidden]{display:none}.lc198-g b,.lc198-t b{color:#38bdf8;margin-right:6px}.lc198-t{margin:8px 0;line-height:1.45}.lc198-d{margin:10px 0;padding:10px 14px;border-radius:12px;background:#0f172a;border:1px solid #334155;line-height:1.45}.lc198-d.is-ok{border-color:#4ade80}.lc198-d.is-ok b{color:#4ade80}.lc198-l{display:grid;gap:8px;justify-items:start;padding-top:14px;margin-top:4px;border-top:1px solid #334155}.lc198-l p{margin:0;color:#cbd5e1}.lc198-try{color:#cbd5e1;margin:8px 0 0}";
  function init(){if(!D)return;const s=D.createElement("style");s.id="lc198-css";s.textContent=CSS;D.head.appendChild(s);D.addEventListener("click",onClick)}
  function afterRender(){const r=route();if(r==="middlegame"||r==="endgame")load().then(paint)}
  return{init:init,afterRender:afterRender,version:VERSION,load:load,goal:goal,has:has,testId:testId,first:first,goalHTML:goalHTML,testHTML:testHTML,doneHTML:doneHTML,result:result,perfect:perfect,like:like,likeHTML:likeHTML,paint:paint,_t:{set:o=>{G=o},read:read,inner:inner}};
})();
if(typeof module!=="undefined"&&module.exports)module.exports=LC198;
/*@@end lc198*/
