/*@@module lc175*/
/* LC175 (9.129.0): the board page on a phone. Before: on 390 px the board of an opening line started 620 px down, under six rows of settings, and the coach's words stood
   700 px under it, below the engine and the numbers. Now, below 760 px: title, mode (Learn / Drill / Model games / Explore), board, the coach's words. Everything else keeps
   its button and stands under that: next line, one line or the chapter, hint and XP, the engine in one line (tap it for the numbers), the levels, your statistics.
   Style rules only (flex order): nothing is moved in the page or taken away, a wider screen looks as before. The drills of the middlegame and the endgame, the ranked
   and the shuffle pages use the same order. The board stays in view while you read, when the screen is high enough for both.
   Suite: python tests/run.py r9131. */
const LC175=(()=>{
  "use strict";
  const VERSION="9.129.0",W=window,D=document,KEY="lc175-eng";
  const O="#op-body:not(.lc111-on)",P="#view :is(div,section):has(>.trainer>.board-col)";
  function css(){
    if(D.getElementById("lc175-css"))return;const s=D.createElement("style");s.id="lc175-css";
    s.textContent=".hud36:empty{display:none}"
      +"@media (max-width:760px){"
      /* any board page: the strip with the hint and the XP stands under the board and the words, not above them */
      +P+":not(#op-body){display:flex;flex-direction:column}"+P+":not(#op-body)>*{order:20;min-width:0}"+P+":not(#op-body)>:is(.back-bar,.lc79-top,h1,h2,.page-head){order:1}"+P+":not(#op-body)>.trainer{order:3}"+P+":not(#op-body)>.v6-strip{order:4;margin:10px 0 0}"
      /* the opening line */
      +O+"{display:flex;flex-direction:column;row-gap:8px}"+O+">*,"+O+" .board-col>*,"+O+">.tt40-bar>*{order:20;margin-top:0;margin-bottom:0;min-width:0}"
      +O+">.trainer,"+O+" .board-col,"+O+">.tt40-bar{display:contents}"
      +"#op-body.lc111-on{display:flex;flex-direction:column}#op-body.lc111-on>*{order:5}#op-body.lc111-on>.back-bar{order:1}#op-body.lc111-on>.tt40-bar{order:2}#op-body.lc111-on>#op-levels{order:9}#op-body>.tt40-bar>.seg:not(.tt40-scope) i{display:none}"
      +O+">.back-bar{order:1}"+O+">.tt40-bar>.seg{order:2}"+O+" .board-shell{order:3;gap:5px;margin-inline:-12px;width:auto;max-width:none}"+O+" .board-shell .evalbar{width:9px;border-radius:5px}"
      /* Kyenzo's model games: the same wide board as the line you came from */
      +"#op-body.lc111-on .board-shell{gap:5px;margin-inline:-12px;width:auto;max-width:none}#op-body.lc111-on .board-shell .evalbar{width:9px;border-radius:5px}"
      +O+" .board-tools{order:4;justify-content:space-between}.board-tools .icon-btn{width:38px;height:38px;min-height:38px}"+O+" .board-tree-pane{order:5}"+O+" #op-panel{order:6}"+O+" .tt-toolbar{order:7}"+O+">.tt40-bar>.tt40-scope{order:8}"+O+" .v6-strip{order:9}"+O+" .lrn5{order:10}"+O+" #op-levels{order:11}"
      /* what the page says already: the title is in the back row, the mode in the switch above the board */
      +"#op-body #op-panel :is(.learn36,.st-kicker,.st-title,.tt40-line){display:none}#op-body #op-panel{padding-top:12px}"
      +"#theory-root:has(#op-body>.trainer)>.chips{display:none}"
      /* the engine: one line, a tap opens the numbers */
      +"html:not(.lc175-eng) "+O+" .lrn5 :is(.lrn5-pv,.lrn5-note,.lrn5-top .btn,.lrn5-row .dim){display:none}html:not(.lc175-eng) "+O+" .lrn5{grid-template-columns:1fr auto;align-items:center;padding:10px 14px;gap:2px 12px;cursor:pointer}"
      +"html:not(.lc175-eng) "+O+" .lrn5-body{display:flex;align-items:baseline;gap:10px}html:not(.lc175-eng) "+O+" .lrn5-eval{font-size:16px}html:not(.lc175-eng) "+O+" .lrn5-body>:not(.lrn5-row,.lrn5-best){display:none}html:not(.lc175-eng) "+O+" .lrn5-best{font-size:0}html:not(.lc175-eng) "+O+" .lrn5-best b{font-size:14.5px}html:not(.lc175-eng) "+O+" .lrn5-name span{font-size:0}html:not(.lc175-eng) "+O+" .lrn5-name span::after{content:'Stockfish';font-size:13px}"
      +"#stu-aw{opacity:.045}}"
      /* the board stays while you read, when there is room for both */
      +"@media (max-width:760px) and (min-height:720px){"+O+" .board-shell{position:sticky;top:var(--lc32-top,71px);z-index:20;background:var(--ink,#0f172a);padding-block:4px}}";
    D.head.appendChild(s)}
  function onClick(e){const t=e.target&&e.target.closest?e.target:null;if(!t)return;const l=t.closest("#op-body .lrn5");if(!l||t.closest("button,a"))return;
    let small=true;try{small=matchMedia("(max-width:760px)").matches}catch(x){}if(!small)return;const on=D.documentElement.classList.toggle("lc175-eng");try{localStorage.setItem(KEY,on?"1":"")}catch(x){}}
  function init(){try{css();if(localStorage.getItem(KEY)==="1")D.documentElement.classList.add("lc175-eng");D.addEventListener("click",onClick)}catch(e){console.error("lc175",e)}}
  function afterRender(){}
  return{init:init,afterRender:afterRender,version:VERSION}})();
/*@@end lc175*/
