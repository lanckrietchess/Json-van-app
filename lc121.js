/*@@module lc121*/
const LC121=(()=>{
  "use strict";
  /* LC121 (build 9.87.0): the client side of the Instagram / TikTok readiness (the server side is functions/social/webhooks.js).
     LC121.social is the one service module the app uses for the social APIs: status(), connect(platform), disconnect(platform),
     each a call to the social Edge Function with the member's own session, never a token in the page.
     While the server switch MEMBER_SOCIAL is off (the default until Meta and TikTok approve the apps), status() answers
     enabled:false and nothing shows. With it on, My Account gets a small "Your Instagram & TikTok" card (link / unlink), and the
     return from the provider (#account?social=connected) shows one toast. The owner's own accounts stay in LC114 (#my-socials). */
  const VERSION="9.87.0";
  const D=document,Q=(s,r)=>(r||D).querySelector(s);
  const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const say=(m,k)=>{try{toast(m,k||"")}catch(e){}};
  const NAME={instagram:"Instagram",tiktok:"TikTok"};
  async function call(path,body){
    try{
      const t=await LC26.sync.token();if(!t)return{ok:false,error:"sign_in"};
      const base=String((CONFIG.features&&CONFIG.features.supabase&&CONFIG.features.supabase.url)||"https://wllljllajadiwjdsageu.supabase.co").replace(/\/+$/,"");
      const r=await fetch(base+"/functions/v1/social"+path,{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+t},body:JSON.stringify(body||{})});
      const d=await r.json().catch(()=>null);
      return d||{ok:false,error:"HTTP "+r.status};
    }catch(e){return{ok:false,error:String(e&&e.message||e)}}
  }
  const social={
    status:()=>call("/member/status"),
    async connect(p){const r=await call("/member/connect",{platform:p});if(r&&r.ok&&r.url){location.href=r.url;return r}return r},
    disconnect:p=>call("/member/disconnect",{platform:p})
  };
  let last=null,lastAt=0;
  async function paint(){
    try{
      const v=Q("#view");if(!v||String(location.hash||"").replace(/^#/,"").split(/[?&\/]/)[0]!=="account")return;
      if(Date.now()-lastAt>60000){lastAt=Date.now();last=await social.status()}
      const r=last;let c=Q("[data-lc121]",v);
      if(!r||!r.ok||!r.enabled){if(c)c.remove();return}
      const have={};(r.links||[]).forEach(x=>{have[x.platform]=x});
      const html='<b>Your Instagram &amp; TikTok</b><p class="small muted">Link your accounts so your results and challenges can use them. Only your username is kept, never a password or a token.</p><div class="btn-row">'
        +["instagram","tiktok"].map(p=>have[p]?'<button type="button" class="btn btn-ghost btn-sm" data-lc121-off="'+p+'">'+NAME[p]+': @'+E(have[p].username||"linked")+' · Unlink</button>':'<button type="button" class="btn btn-primary btn-sm" data-lc121-on="'+p+'">Link '+NAME[p]+'</button>').join("")+'</div>';
      if(!c){c=D.createElement("section");c.className="panel pad lc121";c.setAttribute("data-lc121","");v.appendChild(c)}
      if(c.innerHTML!==html)c.innerHTML=html;
    }catch(e){}
  }
  function init(){
    try{
      D.addEventListener("click",async e=>{
        const on=e.target.closest&&e.target.closest("[data-lc121-on]"),off=e.target.closest&&e.target.closest("[data-lc121-off]");
        if(on){e.preventDefault();const r=await social.connect(on.getAttribute("data-lc121-on"));if(!r||!r.ok)say(r&&r.error==="not_enabled"?"Linking social accounts is not open yet.":"Could not open the link page: "+(r&&r.error||"unknown"),"bad")}
        if(off){e.preventDefault();await social.disconnect(off.getAttribute("data-lc121-off"));lastAt=0;paint()}
      });
      const m=/[?&]social=([a-z_]+)/.exec(String(location.hash||""));
      if(m)setTimeout(()=>say(m[1]==="connected"?"Your account is linked.":"Linking did not work ("+m[1].replace(/_/g," ")+").",m[1]==="connected"?"good":"bad"),1500);
    }catch(e){console.error("lc121",e)}
  }
  function afterRender(r){if(r==="account")setTimeout(paint,400)}
  return{init:init,afterRender:afterRender,social:social,version:VERSION};
})();
/*@@end lc121*/
