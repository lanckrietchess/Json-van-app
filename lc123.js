/*@@module lc123*/
const LC123=(()=>{
  "use strict";
  /* LC123 (build 9.93.0): the Admin button in the top bar (LC30's .lc30-admin-pill) opens a dropdown with direct links to every
     admin part, grouped: Overview, Data Manager, Link Manager, Walkthrough & landing, Users & Tiers, Kids / Funnel, Social & content,
     Courses & texts. A link is a route (#…), a section of the Admin sheet (CMS, data-m="…", after its own sign-in), a page address
     (/?edit=1, /kids) or a small action (the walkthrough video link, "View the app as"). Routes that are not in this build are
     left out. A search box filters the list; Esc, a click outside or a route change closes it. Owner only (the pill only exists
     in admin mode). No server, no data: it only opens what was already there. Suite: python tests/run.py r993. */
  const VERSION="9.101.0";
  const D=document,Q=(s,r)=>(r||D).querySelector(s),QA=(s,r)=>Array.from((r||D).querySelectorAll(s));
  const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const ic=n=>{try{return icon(n)}catch(e){return""}};
  /* [label, what, sub] ; what = "#route" | "cms:<data-m>" | "url:/path" | "fn:<name>" */
  const GROUPS=[
    ["Overview","gauge",[["How is it going?","#overview","Who trains, who needs a nudge, the map, sales, remarks, the month"],["Growth dashboard","#growth","1 reel a day, outreach, the DM funnel, 4 Pro a week, A/B, imports"],["Admin dashboard (Data Briefing)","#admin-lc30","Members, money, the growth summary"],["Funnel Command Center","#analytics","Landing → review → sign-in → paid"]]],
    ["Data Manager","database",[["Nightly copy of the database","#backups","What is saved; take a copy home"],["Data management & backups","cms:data","Export, import, back up the content"],["Insights","cms:insights","What players do"],["Live data (GitHub)","cms:sync","The content feed"],["Export master JSON","cms:masterexport",""],["Publish","cms:publish","Make admin edits live"]]],
    ["Link Manager","link",[["Free lessons","#lesson-links","One per struggle: the message and the link to send, and what people did with it"],["Review link","#review-link","Their username in the link: the review of their last lost game starts by itself"],["All Links & Checkout Hub","fn:links","Onboarding, book, New Year, Pro, campaign and partner links"],["Short links, sources & partners","#analytics","LC73 links, ManyChat fill-in"],["Sources & lanes","#lanes","Copy a tracked link per source"],["DM Sales & Stripe Links","#dm-sales","/buy/pro, /buy/vip, /buy/ebook"]]],
    ["Walkthrough & landing","video",[["Walkthrough video link","fn:walk","The video on the landing page and in the app"],["Landing videos per Elo","#seg-videos","One YouTube video per rating"],["Landing page editor","url:/?edit=1","Edit the texts in place"],["Wall of Love","#wall-cms","People, screenshots, chats"]]],
    ["Users & Tiers","users",[["Give access","#give-access","Pro, VIP, Kids, e-book, Vault or tokens for any e-mail address"],["View the app as… (Free / Pro / VIP)","fn:viewas","POV or admin view"],["License keys","cms:licenses","Keys, payment status, end date"],["Levels and gating","cms:gating","What is free, what is Pro"],["Core view & Level 20","#features","Which features new players see"],["Trial & Downsell Simulator","#trial-lab",""],["Paywall & Founding Offer","#paywall-editor",""],["Withdrawals & consents","#consents",""],["Shared games","#contrib",""],["2-Week Rating Sprint","#sprint",""]]],
    ["Kids / Funnel","child",[["Kids: parents & progress","#kids-admin","Kids accounts, weekly mails, milestones"],["Kids landing page","url:/kids","The Christmas page for parents"],["Pop-up & Funnel Manager","cms:funnel51",""],["Day pop-ups (7-day loop)","cms:dayfunnel",""],["Popup Manager","cms:pophub",""]]],
    ["Social & content","comments",[["Community Mod Queue","#mod-queue","Reports, paused members, one-tap decisions"],["Social Media Manager","#smm","Inbox, Playbook, Content, KPIs"],["My Instagram & TikTok","#my-socials","Posts, queue, winner rules"],["Creator Studio","#studio",""],["Content Studio (reels)","#content-studio","Best picks, schedule / proof / feedback scenes, pop-out Stage"],["Business partners (profit split)","#partners-admin","Partners, their links and students, the 50/50 ledger, payouts"],["Coach inbox","#coach-chat",""]]],
    ["Courses & texts","book",[["Texts","cms:copy",""],["Opening Tree Editor","cms:treeedit",""],["Import ChessTempo trees","cms:treeimport",""],["Review Queue","#review-queue",""]]]
  ];
  const routeOk=r=>{try{if(typeof MOUNT==="undefined")return true;const k=r.replace(/^#/,"").split("?")[0];return !!MOUNT[k]||["admin-lc30","analytics","studio","coach-chat","review-queue","smm","kids-admin"].indexOf(k)>=0}catch(e){return true}};
  /* the items that exist in this build (pure, _t) */
  function items(q){
    q=String(q||"").trim().toLowerCase();
    return GROUPS.map(g=>[g[0],g[1],g[2].filter(x=>(x[1].charAt(0)!=="#"||routeOk(x[1]))&&(!q||(g[0]+" "+x[0]+" "+x[2]).toLowerCase().indexOf(q)>=0))]).filter(g=>g[2].length);
  }
  let menu=null,anchor=null;
  function close(){if(menu){menu.remove();menu=null}if(anchor)anchor.setAttribute("aria-expanded","false");anchor=null}
  function listHTML(q){
    const gs=items(q);
    if(!gs.length)return'<p class="lc123-none">Nothing matches.</p>';
    return gs.map(g=>'<div class="lc123-g"><div class="lc123-h">'+ic(g[1])+" "+E(g[0])+"</div>"+g[2].map(x=>'<button type="button" role="menuitem" class="lc123-i" data-lc123-go="'+E(x[1])+'"><b>'+E(x[0])+"</b>"+(x[2]?"<small>"+E(x[2])+"</small>":"")+"</button>").join("")+"</div>").join("");
  }
  function open(a){
    if(menu){const same=anchor===a;close();if(same)return}
    anchor=a;a.setAttribute("aria-expanded","true");
    menu=D.createElement("div");menu.id="lc123-menu";menu.className="lc123";menu.setAttribute("role","menu");menu.setAttribute("aria-label","Admin");
    menu.innerHTML='<div class="lc123-top"><input type="search" placeholder="Find an admin page…" aria-label="Find an admin page" data-lc123-q><a class="lc123-all" href="#admin-lc30" data-lc123-go="#admin-lc30">'+ic("shield-halved")+" Dashboard</a></div><div class=\"lc123-list\" data-lc123-list>"+listHTML("")+"</div>";
    D.body.appendChild(menu);place();
    const inp=Q("[data-lc123-q]",menu);inp.addEventListener("input",()=>{Q("[data-lc123-list]",menu).innerHTML=listHTML(inp.value)});
    try{inp.focus({preventScroll:true})}catch(e){}
  }
  function place(){
    if(!menu||!anchor)return;const r=anchor.getBoundingClientRect(),w=Math.min(380,window.innerWidth-16);
    menu.style.width=w+"px";menu.style.top=Math.round(r.bottom+6)+"px";
    menu.style.left=Math.max(8,Math.min(window.innerWidth-w-8,Math.round(r.right-w)))+"px";
    menu.style.maxHeight=Math.max(220,window.innerHeight-r.bottom-18)+"px";
  }
  function cmsOpen(id){
    try{if(typeof CMS==="undefined"||!CMS.gate){location.hash="#admin-lc30";return}CMS.gate()}catch(e){return}
    let n=0;const t=setInterval(()=>{const b=Q('[data-m="'+id+'"]');if(b){clearInterval(t);b.click()}else if(++n>40)clearInterval(t)},150);
  }
  function go(what){
    close();
    if(what.charAt(0)==="#"){if(location.hash===what){try{window.dispatchEvent(new HashChangeEvent("hashchange"))}catch(e){}}location.hash=what;return}
    if(what.indexOf("url:")===0){location.href=what.slice(4);return}
    if(what.indexOf("cms:")===0){cmsOpen(what.slice(4));return}
    if(what==="fn:links"){try{localStorage.setItem("lc122-tab","automations")}catch(e){}if(/^#smm/.test(location.hash)){const t=Q('[data-lc122-tab="automations"]');if(t)t.click()}else location.hash="#smm";return}
    if(what==="fn:walk"){const b=D.createElement("button");b.type="button";b.setAttribute("data-lc39-video","");b.style.display="none";D.body.appendChild(b);b.click();setTimeout(()=>b.remove(),50);return}
    if(what==="fn:viewas"){try{const p=Q(".lc30-admin-pill")||Q("#lc49-float");if(typeof LC49!=="undefined"&&LC49.openMenu)LC49.openMenu(p);else if(typeof LC49!=="undefined")LC49.open()}catch(e){}return}
  }
  function onClick(e){
    const t=e.target;if(!t||!t.closest)return;
    const pill=t.closest(".lc30-admin-pill");
    if(pill){e.preventDefault();e.stopPropagation();open(pill);return}
    if(!menu)return;
    const g=t.closest("[data-lc123-go]");if(g&&menu.contains(g)){e.preventDefault();go(g.getAttribute("data-lc123-go"));return}
    if(!menu.contains(t))close();
  }
  function css(){
    if(Q("#lc123-css"))return;const s=D.createElement("style");s.id="lc123-css";
    s.textContent=".lc123{position:fixed;z-index:95;background:#1e293b;border:1px solid #334155;border-radius:14px;box-shadow:0 18px 50px rgba(0,0,0,.5);display:flex;flex-direction:column;overflow:hidden}"
      +".lc123-top{display:flex;gap:6px;padding:8px;border-bottom:1px solid #334155}.lc123-top input{flex:1;min-width:0;min-height:38px;border-radius:10px;background:#0f172a;color:#e2e8f0;border:1px solid #334155;padding:6px 10px;font-size:15px}"
      +".lc123-all{display:inline-flex;align-items:center;gap:6px;padding:0 10px;border-radius:10px;background:rgba(56,189,248,.12);color:#38bdf8;font-weight:800;font-size:13px;text-decoration:none;white-space:nowrap}"
      +".lc123-list{overflow:auto;padding:4px 6px 8px}.lc123-g{padding:4px 0}.lc123-h{font-size:11px;font-weight:800;letter-spacing:.07em;text-transform:uppercase;color:#38bdf8;padding:6px 8px 2px}"
      +".lc123-i{display:grid;width:100%;text-align:left;background:none;border:0;border-radius:10px;padding:7px 10px;color:#e2e8f0;cursor:pointer;min-height:40px}.lc123-i:hover,.lc123-i:focus{background:#0f172a;outline:none}.lc123-i b{font-size:14px}.lc123-i small{color:#94a3b8;font-size:12px}"
      +".lc123-none{padding:12px;color:#94a3b8;margin:0}.lc30-admin-pill{cursor:pointer}";
    D.head.appendChild(s);
  }
  function afterRender(){close()}
  function init(){
    css();
    D.addEventListener("click",onClick,true);
    D.addEventListener("keydown",e=>{if(e.key==="Escape"&&menu)close()});
    window.addEventListener("resize",place);window.addEventListener("scroll",()=>{if(menu)place()},{passive:true});
    try{const pill=Q(".lc30-admin-pill");if(pill){pill.setAttribute("aria-haspopup","menu");pill.setAttribute("aria-expanded","false")}}catch(e){}
    let mo=0;try{new MutationObserver(()=>{if(mo)return;mo=setTimeout(()=>{mo=0;const p=Q(".lc30-admin-pill:not([aria-haspopup])");if(p){p.setAttribute("aria-haspopup","menu");p.setAttribute("aria-expanded","false")}},300)}).observe(D.body,{childList:true,subtree:true})}catch(e){}
  }
  return{init:init,afterRender:afterRender,version:VERSION,open:open,close:close,_t:{items:items,GROUPS:GROUPS}};
})();
/*@@end lc123*/
