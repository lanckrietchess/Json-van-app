/*@@module lc124*/
const LC124=(()=>{
  "use strict";
  /* LC124 (build 9.93.0): the free openings model.
     1. Per opening course the 3 chapters that players under 2000 reach most often (data/freemium.json, from tools/freemium.py on the
        Lichess explorer numbers of tools/course_popularity.json) are open to everyone up to Advanced (Level 4). Level 5 (Master)
        of those chapters and every other chapter above Level 1 keep the old rules (Level 2 in the intro week, 3-5 with Pro / VIP).
     2. "Free line of the day": one more line a day for everyone, the same for every player on that day (UTC), from the player's own
        courses (LC104's White choice + the Black courses), at most Advanced, never the deep core (at most 24 half-moves), the sharp
        ones first (checks and captures), never one of the 3 free chapters. A card on Theory > Openings opens it.
     Levels.open asks window.__lcAccess.freeOpen(level, item) BEFORE the trial hold and the tiers. Owner: v5.lc124 {on, maxLevel, daily}
     (whitelisted in V5Doc.clean). Like every app gate, this does not stop someone from reading the public content.json.
     Suite: python tests/run.py r993. */
  const VERSION="9.93.0";
  const D=document,Q=(s,r)=>(r||D).querySelector(s);
  const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const ic=n=>{try{return icon(n)}catch(e){return""}};
  const DEF={on:true,maxLevel:4,daily:true};
  function cfg(){let v={};try{v=(V5Doc.get()||{}).lc124||{}}catch(e){v={}}const o=Object.assign({},DEF);if(typeof v.on==="boolean")o.on=v.on;if(typeof v.daily==="boolean")o.daily=v.daily;const m=Math.round(+v.maxLevel);if(m>=2&&m<=5)o.maxLevel=m;return o}
  let DATA=null,loading=null;
  const CK="lc124-free";
  function cached(){try{const x=JSON.parse(localStorage.getItem(CK)||"null");return x&&x.groups?x:null}catch(e){return null}}
  function load(){
    if(DATA||loading)return loading;
    DATA=cached();
    loading=fetch("data/freemium.json?v="+VERSION,{cache:"no-cache"}).then(r=>r.ok?r.json():null).then(j=>{if(j&&j.groups){DATA=j;memo={k:"",s:{}};dayCache={d:-1,id:""};try{localStorage.setItem(CK,JSON.stringify({groups:j.groups,at:Date.now()}))}catch(e){}}}).catch(()=>{}).finally(()=>{loading=null;try{if(route==="openings")paint()}catch(e){}});
    return loading;
  }
  const trees=()=>{try{return Trees.all()}catch(e){return[]}};
  /* the free chapters per course: the data file, else the first 3 chapters of each course in the course order (pure-ish, _t) */
  function freeTrees(data,all){
    const out={},groups={};
    (all||[]).forEach(t=>{if(/model games/i.test(t.group||""))return;(groups[t.group]=groups[t.group]||[]).push(t.id)});
    Object.keys(groups).forEach(g=>{const want=(data&&data.groups&&data.groups[g])||null;const ids=want?want.filter(id=>groups[g].indexOf(id)>=0):[];out[g]=(ids.length?ids:groups[g]).slice(0,3)});
    return out;
  }
  let memo={k:"",s:{}};
  function freeSet(){const all=trees(),k=(DATA?"d":"-")+all.length;if(memo.k===k)return memo.s;const f=freeTrees(DATA,all),s={};Object.keys(f).forEach(g=>f[g].forEach(id=>{s[id]=1}));memo={k:k,s:s};return s}
  const dayNo=t=>Math.floor((t||Date.now())/864e5);
  const sharp=pgn=>(String(pgn||"").match(/[x+#]/g)||[]).length;
  const plies=pgn=>String(pgn||"").replace(/\{[^}]*\}/g,"").split(/\s+/).filter(x=>x&&!/^\d+\.+$/.test(x)).map(x=>x.replace(/^\d+\.+/,"")).filter(Boolean).length;
  /* today's free line (pure, _t): lines at Level 2 .. max, not in a free chapter, at most 24 half-moves, the sharpest third first */
  function dailyPick(lines,free,maxL,day){
    const c=(lines||[]).filter(l=>l&&l.tree&&!free[l.tree]&&+l.lvl>=2&&+l.lvl<=maxL&&!/model games/i.test(l.group||"")&&plies(l.pgn)>=6&&plies(l.pgn)<=24);
    if(!c.length)return null;
    c.sort((a,b)=>sharp(b.pgn)-sharp(a.pgn)||String(a.id).localeCompare(String(b.id)));
    const top=c.slice(0,Math.max(7,Math.ceil(c.length/3)));
    top.sort((a,b)=>String(a.id).localeCompare(String(b.id)));
    return top[((day%top.length)+top.length)%top.length];
  }
  const mine=l=>{try{return typeof LC104==="undefined"||LC104.inPool(l)}catch(e){return true}};
  function today(){const c=cfg();if(!c.on||!c.daily)return null;let ls=[];try{ls=Trees.lines()}catch(e){ls=[]}return dailyPick(ls.filter(mine),freeSet(),c.maxLevel,dayNo())}
  let dayCache={d:-1,id:""};
  function todayId(){const d=dayNo();if(dayCache.d!==d||!dayCache.id){const t=today();dayCache={d:d,id:t?t.id:""}}return dayCache.id}
  /* Levels.open's hook: true = open for everyone */
  function freeOpen(k,it){
    try{
      const c=cfg();if(!c.on||!it||+k>c.maxLevel)return false;
      const tid=it.tree||it.topicId;if(!tid)return false;
      if(freeSet()[tid])return true;
      return !!(c.daily&&it.id&&it.id===todayId());
    }catch(e){return false}
  }
  const full=()=>{try{if(Admin.active&&!(Admin.preview&&Admin.preview()))return true}catch(e){}try{return typeof App.isPro==="function"&&!!App.isPro()}catch(e){return false}};
  function left(){const n=864e5-(Date.now()%864e5),h=Math.floor(n/36e5),m=Math.floor(n%36e5/6e4);return h+" h "+m+" min"}
  function cardHTML(){
    const c=cfg();if(!c.on)return"";
    const f=freeTrees(DATA,trees()),t=today(),lv=k=>{try{return Levels.name(k)}catch(e){return"Level "+k}};
    const mineG=Object.keys(f).filter(g=>{const tr=trees().find(x=>x.group===g);return tr&&mine({group:g,side:tr.side})});
    let h='<div class="panel lc124" data-lc124-card><p class="lc124-k">'+ic("gift")+" Free for everyone</p>";
    if(t)h+='<div class="lc124-day"><div><b>Free line of the day</b><small class="muted">'+E(t.group)+" · "+E(t.title||t.subtitle||"")+" · "+E(lv(t.lvl))+" · new line in "+E(left())+'</small></div><button type="button" class="btn btn-primary btn-sm" data-lc124-line="'+E(t.id)+'">'+ic("play")+" Train it</button></div>";
    if(!full())h+='<p class="small" style="margin:0"><b>Up to '+E(lv(c.maxLevel))+'</b> in the 3 chapters players under 2000 meet most:</p><ul class="lc124-list">'+mineG.map(g=>"<li><b>"+E(g)+":</b> "+f[g].map(id=>{const tr=trees().find(x=>x.id===id)||{};return'<a href="#openings" data-lc124-ch="'+E(id)+'">'+E(tr.title||id)+"</a>"}).join(" · ")+"</li>").join("")+"</ul>";
    else h+='<p class="small muted" style="margin:0">Your plan opens every chapter. Free players get the 3 most played chapters per opening up to '+E(lv(c.maxLevel))+" and this line of the day.</p>";
    return h+"</div>";
  }
  let route="";
  function paint(){
    const view=Q("#view");if(!view||route!=="openings")return;
    let box=Q("[data-lc124]",view);const html=cardHTML();
    if(!html){if(box)box.remove();return}
    if(!box){box=D.createElement("section");box.className="section";box.setAttribute("data-lc124","");box.style.marginBottom="12px";
      const ref=Q("[data-lc104]",view)||Q('#theory-root [id^="metrics-"]',view)||Q(".lc56-instant",view);
      if(ref&&ref.parentNode)ref.parentNode.insertBefore(box,ref.nextSibling);else view.insertBefore(box,view.firstChild)}
    box.innerHTML=html;
  }
  function openLine(id){
    let l=null;try{l=Trees.line(id)}catch(e){l=null}if(!l)return;
    try{App.ui.op=Object.assign({repId:null,engine:false},App.ui.op||{},{tab:l.group,screen:"train",lineId:l.id,mode:"drill",lv:+l.lvl||0,lvLine:l.id});App.save&&App.save()}catch(e){}
    if(location.hash==="#openings"){try{render();bringBoard()}catch(e){location.hash="#openings"}}else location.hash="#openings";
  }
  function openChapter(tid){
    let ls=[];try{ls=Trees.lines().filter(l=>l.tree===tid)}catch(e){ls=[]}
    const c=cfg(),l=ls.filter(x=>+x.lvl<=c.maxLevel).sort((a,b)=>(+a.lvl||0)-(+b.lvl||0))[0]||ls[0];if(l)openLine(l.id);
  }
  function onClick(e){
    const t=e.target;if(!t||!t.closest)return;
    const a=t.closest("[data-lc124-line]");if(a){e.preventDefault();openLine(a.getAttribute("data-lc124-line"));return}
    const c=t.closest("[data-lc124-ch]");if(c){e.preventDefault();openChapter(c.getAttribute("data-lc124-ch"))}
  }
  function css(){
    if(Q("#lc124-css"))return;const s=D.createElement("style");s.id="lc124-css";
    s.textContent=".lc124{display:grid;gap:8px;padding:12px 14px;border-color:var(--accent-line,#38bdf8)}.lc124-k{margin:0;font-size:12px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:#4ade80}"
      +".lc124-day{display:flex;gap:10px;align-items:center;justify-content:space-between;flex-wrap:wrap;background:rgba(56,189,248,.08);border:1px solid rgba(56,189,248,.3);border-radius:12px;padding:8px 10px}.lc124-day>div{display:grid;min-width:0}"
      +".lc124-list{margin:0;padding-left:18px;display:grid;gap:3px;font-size:13.5px}.lc124-list a{color:#38bdf8}";
    D.head.appendChild(s);
  }
  function afterRender(r){route=String(r||"");if(route==="openings")try{load();paint()}catch(e){console.error("lc124",e)}}
  function init(){
    css();load();D.addEventListener("click",onClick);
    const A=window.__lcAccess||(window.__lcAccess={});A.freeOpen=freeOpen;
    let t=0;try{new MutationObserver(()=>{if(t||route!=="openings")return;t=setTimeout(()=>{t=0;const v=Q("#view");if(v&&!Q("[data-lc124]",v))paint()},300)}).observe(D.body,{childList:true,subtree:true})}catch(e){}
  }
  return{init:init,afterRender:afterRender,version:VERSION,freeOpen:freeOpen,today:today,cfg:cfg,_t:{data:()=>DATA,freeTrees:freeTrees,dailyPick:dailyPick,plies:plies,sharp:sharp,dayNo:dayNo,setData:d=>{DATA=d;dayCache={d:-1,id:""};memo={k:"",s:{}}}}};
})();
/*@@end lc124*/
