/*@@module lc104*/
const LC104=(()=>{
  "use strict";
  /* LC104 (build 9.72.0, small courses since 9.137.0): which openings the player plays. With White one of my two courses (Colle-Koltanowski first, or Vienna & 1.e4, or both), or one
     of the two small ones (London System, Bird's Opening). Against 1.d4 the Semi-Slav first, or the small Dutch Defence. Against 1.e4 always the Caro-Kann.
     The Shuffle Trainer, Ranked, the free line of the day and today's session only draw lines from these courses, so nobody is ranked down on an opening he does not play.
     Default until the player picks: the profile's "What do you play with White?" answer (1.e4 -> e4), otherwise the Colle and the Semi-Slav. No pop-up: the card itself asks. */
  const VERSION="9.137.0",KEY="lc104-rep",KEYB="lc104-repb";
  const WHITE={d4:["Colle-Koltanowski","Colle Model Games"],e4:["Vienna & 1.e4"],london:["London System"],bird:["Bird's Opening"]};
  const BLACK={semi:["Semi-Slav"],dutch:["Dutch Defence"]};
  const LABEL={d4:"1.d4 · Colle-Koltanowski",e4:"1.e4 · Vienna",both:"Both",london:"1.d4 · London",bird:"1.f4 · Bird",semi:"Semi-Slav",dutch:"Dutch"};
  const LONG={d4:"the Colle-Koltanowski (1.d4)",e4:"Vienna & 1.e4",both:"both big White courses",london:"the London System",bird:"Bird's Opening",semi:"the Semi-Slav",dutch:"the Dutch Defence"};
  const ROUTES={openings:1,ranked:1};
  const Q=(s,r)=>(r||document).querySelector(s);
  const has=g=>{try{return Trees.all().some(t=>t.group===g)}catch(e){return false}};
  const ok=v=>v==="both"||!!WHITE[v],okB=v=>!!BLACK[v];
  const H=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  function saved(){
    try{const s=App.settings&&App.settings.repWhite;if(ok(s))return s}catch(e){}
    try{const v=localStorage.getItem(KEY);if(ok(v))return v}catch(e){}
    return "";
  }
  function fallback(){try{const w=App.profile&&App.profile.rep&&App.profile.rep.w;if(w==="e4")return"e4"}catch(e){}return"d4"}
  const choice=()=>saved()||fallback();
  const picked=()=>!!saved();
  function black(){try{const s=App.settings&&App.settings.repBlack;if(okB(s))return s}catch(e){}try{const v=localStorage.getItem(KEYB);if(okB(v))return v}catch(e){}return"semi"}
  function set(v){
    const b=okB(v);if(!b&&!ok(v))return false;
    try{App.settings[b?"repBlack":"repWhite"]=v;App.save()}catch(e){}
    try{localStorage.setItem(b?KEYB:KEY,v)}catch(e){}
    return true;
  }
  const allWhite=()=>[].concat.apply([],Object.keys(WHITE).map(k=>WHITE[k])),allBlack=()=>[].concat.apply([],Object.keys(BLACK).map(k=>BLACK[k]));
  function groups(v){v=ok(v)?v:choice();return v==="both"?WHITE.d4.concat(WHITE.e4):WHITE[v].slice()}
  const blackGroups=()=>["Caro-Kann"].concat(BLACK[black()]);
  /* shufflePool asks this for every course line: false = leave it out of the Shuffle Trainer and Ranked. */
  function inPool(o){
    if(!o)return true;const g=String(o.group||"");
    if(o.side==="b")return allBlack().indexOf(g)<0||BLACK[black()].indexOf(g)>=0;
    return allWhite().indexOf(g)<0||groups().indexOf(g)>=0;
  }
  function cardHTML(route){
    const v=choice(),p=picked(),bl=black(),small=["london","bird"].filter(k=>has(WHITE[k][0])),du=has(BLACK.dutch[0]);
    const btn=(k,on)=>'<button type="button" class="btn btn-sm '+(on?"btn-primary":"btn-quiet")+'" data-lc104-pick="'+k+'" aria-pressed="'+on+'">'+H(LABEL[k])+"</button>";
    const row=(t,keys,on)=>'<div><p class="small" style="margin:0 0 6px;font-weight:600">'+t+'</p><div class="btn-row" style="display:flex;flex-wrap:wrap;gap:6px">'+keys.map(k=>btn(k,on(k))).join("")+"</div></div>";
    const lead=route==="ranked"?"Your Openings rank only tests what you play.":"Pick what you play. Ranked and the Shuffle Trainer test only that.";
    return '<div class="panel" style="display:grid;gap:12px;padding:12px 14px;border-color:'+(p?"var(--rule)":"var(--accent-line)")+'">'+
      '<div><p style="margin:0;font-weight:700">'+(typeof icon==="function"?icon("chess-pawn")+" ":"")+"Your openings</p>"+
      '<p class="small muted" style="margin:4px 0 0">'+H(lead)+" Not sure? Take the first one of each row: they lead to the same kind of game.</p></div>"+
      row("With White",["d4","e4","both"].concat(small),k=>k===v)+(du?row("Against 1.d4",["semi","dutch"],k=>k===bl):"")+
      '<p class="small muted" style="margin:0" data-lc104-note>'+(p?"You play "+H(LONG[v])+" with White":"Not picked yet, so you train "+H(LONG[v])+" with White")+", the Caro-Kann against 1.e4 and "+H(LONG[bl])+" against 1.d4.</p>"+
      (route==="openings"?'<a class="small" href="#opening-path">Master one opening: the middlegames and endgames it leads to →</a>':"")+"</div>";
  }
  function paint(route){
    const view=Q("#view");if(!view||!ROUTES[route])return;
    let box=Q("[data-lc104]",view);
    if(!box){
      box=document.createElement("section");box.className="section";box.setAttribute("data-lc104","");box.style.marginBottom="12px";
      /* Theory > Openings: under Instant Play and the stats (the board-first layout of LC56 keeps Instant Play near the top);
         Ranked: under the page title */
      const after=route==="openings"?(Q('#theory-root [id^="metrics-"]',view)||Q(".lc56-instant",view)):null;
      const h=Q("h1",view),anchor=after||(h?h.closest("header,section,div")||h:null);
      if(anchor&&anchor.parentNode)anchor.parentNode.insertBefore(box,anchor.nextSibling);
      else view.insertBefore(box,view.firstChild);
    }
    box.innerHTML=cardHTML(route);
  }
  let cur="";
  function afterRender(route){cur=String(route||"");if(ROUTES[cur])try{paint(cur)}catch(e){console.error("lc104",e)}}
  function onClick(e){
    const b=e.target&&e.target.closest&&e.target.closest("[data-lc104-pick]");if(!b)return;
    const v=b.getAttribute("data-lc104-pick");if(!set(v))return;
    paint(cur);
    try{toast(okB(v)?"Against 1.d4 you now train "+LONG[v]+".":"With White you now train "+LONG[v]+".","good")}catch(e){}
  }
  function init(){
    try{
      document.addEventListener("click",onClick);
      /* the Ranked page renders part of itself later: put the card back when it was wiped (a throttle, see LC100) */
      let t=0;new MutationObserver(()=>{if(t||!ROUTES[cur])return;t=setTimeout(()=>{t=0;const v=Q("#view");if(v&&!Q("[data-lc104]",v))paint(cur)},300)}).observe(document.body,{childList:true,subtree:true});
    }catch(e){console.error("lc104",e)}
  }
  return{init:init,afterRender:afterRender,version:VERSION,choice:choice,picked:picked,set:set,groups:groups,inPool:inPool,black:black,blackGroups:blackGroups,label:k=>LABEL[k]||"",
    _t:{WHITE:WHITE,cardHTML:cardHTML,fallback:fallback}};
})(); /*@@end lc104*/
