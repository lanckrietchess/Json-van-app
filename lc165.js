/*@@module lc165*/
/* LC165 (9.126.0, P3 of the list of 24 Dec 2026, asked by Kyenzo): more board on a phone. The top of the app took 153 of the 844 pixels: the logo
   row with a rotating YouTube / TikTok button, the four menus, the level line and a row with "Send Feedback / Report Bugs".
     On a screen under 900 px: the rotating button and the button row step aside (the logo menu has the socials, the walkthrough and the feedback;
     the account menu gets a feedback row too), and the logo, the menus and the account button share ONE row when they fit (70 px in all).
     They do not fit with the owner's Admin button or on a very narrow screen: then the menus keep their own row (116 px).
     A live stream keeps its "Live now" button on screen. Computers are unchanged. ?lc165=0 switches it off for one visit. */
const LC165=(()=>{
  "use strict";
  const VERSION="9.126.0",W=window,D=document,H=D.documentElement;
  const Q=(s,r)=>(r||D).querySelector(s);
  let off=false,T=0,MO=null;
  try{off=/[?&]lc165=0(&|$)/.test(location.search)}catch(e){}
  const wide=e=>e?Math.ceil(e.getBoundingClientRect().width):0;
  /* do the logo, the menus and the account button fit in one row? 58 px per menu keeps the word under its icon readable */
  function fits(w,brand,tabs,right){return tabs>0&&(w-16-brand-right-12)/tabs>=58}
  function fit(){
    T=0;const small=!off&&W.innerWidth<900&&!D.body.classList.contains("lc30-l0");
    H.classList.toggle("lc165",small);
    if(!small){H.classList.remove("lc165-one");return}
    const live=H.classList.contains("has-live"),n=D.querySelectorAll("#tabs > *").length,r=Q(".topbar-right");
    const right=r?Array.from(r.children).reduce((a,c)=>a+wide(c)+(wide(c)?6:0),0):0;
    H.classList.toggle("lc165-one",!live&&fits(W.innerWidth,wide(Q("#brand-btn"))||32,n,right));
  }
  const soon=()=>{if(!T)T=setTimeout(()=>{try{fit()}catch(e){}},60)};
  function css(){
    if(Q("#lc165-css"))return;const s=D.createElement("style");s.id="lc165-css";
    s.textContent="@media (max-width:899px){"
      +"html.lc165{--head:116px!important}html.lc165.lc165-one{--head:70px!important}"
      +"html.lc165:not(.has-live) #lc30-hero,html.lc165 #top-actions{display:none!important}"
      +"html.lc165.lc165-one #topbar .topbar-inner{grid-template-columns:auto minmax(0,1fr) auto;grid-template-areas:\"brand tabs chip\";column-gap:4px;padding:0 8px;height:52px}"
      +"html.lc165.lc165-one #topbar .tabs,html.lc165.lc165-one #topbar .tabs>.tab{height:52px;min-height:0}html.lc165.lc165-one #topbar .tab{padding-left:2px;padding-right:2px}"
      +"html.lc165.lc165-one #topbar .tabs-wrap{padding:0}html.lc165.lc165-one #topbar .brand-name{display:none}"
      +"}";
    D.head.appendChild(s);
  }
  /* the account menu: feedback in reach for whoever does not know the logo menu */
  function menu(){
    try{const o=FeatureChecklist.menuHTML;if(FeatureChecklist.__lc165)return;FeatureChecklist.__lc165=true;
      FeatureChecklist.menuHTML=function(){let h="";try{h=o.apply(this,arguments)}catch(e){}
        return h+'<button type="button" role="menuitem" class="pm-item" data-feedback-open>'+icon("comment-dots")+"<span>Send feedback or report a bug</span></button>"}}catch(e){}
  }
  function init(){
    try{css();menu();fit();
      W.addEventListener("resize",soon);W.addEventListener("orientationchange",soon);
      const t=Q("#topbar");if(t&&typeof MutationObserver!=="undefined"){MO=new MutationObserver(soon);MO.observe(t,{childList:true,subtree:true,attributes:true,attributeFilter:["hidden"]})}
      [400,1500,4000].forEach(ms=>setTimeout(soon,ms))}catch(e){console.error("lc165",e)}
  }
  function afterRender(){soon()}
  return{init:init,afterRender:afterRender,version:VERSION,fit:fit,_t:{fits:fits}};
})();
/*@@end lc165*/
