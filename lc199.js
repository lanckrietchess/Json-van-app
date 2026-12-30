/*@@module lc199*/
/* LC199 (9.138.0, asked by Kyenzo on 26 Dec 2026): what's new, one sentence per update.
   data/news.json {items: [{v, d: "2026-12-27", t: "One sentence.", href}]}, newest first. On the start page one quiet line under today's card shows the newest sentence a player
   has not seen; a tap opens it, × puts it away, and after three days it goes by itself. A new player sees none: for them everything is new. The whole list: #whats-new
   (Account > What's new). Everything stays on the device (localStorage lc199 {v, days, at}). Every release adds one line to data/news.json, or none when nothing changed for players.
   Test: node tests/lc199_unit.test.js, python tests/run.py r9140. */
const LC199=(()=>{
  "use strict";
  const VERSION="9.138.0",KEY="lc199",R="whats-new",DAYS=3,D=typeof document!=="undefined"?document:null,W=typeof window!=="undefined"?window:{};
  const Q=(s,r)=>(r||D).querySelector(s);
  const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const ic=n=>'<i class="fa-solid fa-'+n+'" aria-hidden="true"></i>';
  const st=()=>{try{const o=JSON.parse(localStorage.getItem(KEY));return o&&typeof o==="object"&&!Array.isArray(o)?o:{}}catch(e){return{}}},put=o=>{try{localStorage.setItem(KEY,JSON.stringify(Object.assign(st(),o)))}catch(e){}};
  const route=()=>String(location.hash||"").replace(/^#/,"").split(/[?&\/]/)[0].toLowerCase(),ymd=t=>{const d=new Date(t);return d.getFullYear()+"-"+(d.getMonth()+1)+"-"+d.getDate()};
  const now=()=>{try{return typeof W.__lc188Now==="function"?W.__lc188Now():Date.now()}catch(e){return Date.now()}};
  const cmp=(a,b)=>{const x=String(a||"0").split(".").map(Number),y=String(b||"0").split(".").map(Number);for(let i=0;i<3;i++){const d=(x[i]||0)-(y[i]||0);if(d)return d}return 0};
  const link=h=>/^#[a-z0-9-]+$/i.test(h||"")||/^\/[a-z0-9\/-]*$/i.test(h||"")?h:"";
  const nice=d=>{const t=new Date(d+"T12:00:00");return isNaN(t)?"":t.toLocaleDateString("en-GB",{day:"numeric",month:"long",year:"numeric"})};
  let N=null,P=null;
  const load=()=>P||(P=fetch("data/news.json?v="+VERSION).then(r=>r.ok?r.json():null).then(j=>{N=(j&&j.items||[]).filter(x=>x&&x.v&&x.t);return N}).catch(()=>{P=null;return[]}));
  /* pure: which sentence to show. s = what the device knows; a first visit starts at the newest one, so nothing is "new" for a new player */
  function due(L,s,isNew){if(!L.length)return null;if(!s.v)return isNew?null:L[0];const n=L[0];if(cmp(n.v,s.v)<=0)return null;return n}
  function newcomer(){try{return!App.onboarded||!localStorage.getItem("lc42-onb")&&!(App.xp>0)&&!localStorage.getItem("lc161")}catch(e){return true}}
  function away(v){put({v:v,days:[]})}
  async function paint(){
    if(route()!=="community")return;const L=await load();if(route()!=="community"||!L.length)return;let s=st();
    if(!s.v&&newcomer()){away(L[0].v);return}
    const x=due(L,s,false),old=Q("[data-lc199]");if(!x){if(old)old.remove();return}
    const k=ymd(now()),days=(s.days||[]).filter(d=>d!==k);if(days.length>=DAYS){away(x.v);if(old)old.remove();return}
    if((s.days||[]).indexOf(k)<0)put({days:days.concat(k)});if(old)return;
    const at=Q("#view>[data-lc188-card]");if(!at)return;const h=link(x.href),p=D.createElement("p");p.className="lc199";p.setAttribute("data-lc199",x.v);
    p.innerHTML="<b>New</b> <span>"+E(x.t)+(h?' <a href="'+E(h)+'" data-lc199-go>Have a look</a>':"")+'</span><button type="button" data-lc199-x aria-label="Put away">'+ic("xmark")+"</button>";at.after(p);
  }
  function html(L){return'<section class="lc199-p"><header class="page-head"><h1>What’s new</h1></header>'+(L.length?"<ul>"+L.map(x=>{const h=link(x.href);return"<li><small>"+E(nice(x.d))+"</small><p>"+E(x.t)+(h?' <a href="'+E(h)+'">Open</a>':"")+"</p></li>"}).join("")+"</ul>":'<p class="muted">The list could not be loaded. Try again in a moment.</p>')+"</section>"}
  function mount(v){v=v||Q("#view");if(!v)return null;v.innerHTML='<section class="lc199-p"><p class="muted" aria-live="polite">One moment…</p></section>';load().then(L=>{if(route()!==R)return;v.innerHTML=html(L);if(L.length)away(L[0].v)});return()=>{}}
  function click(e){const t=e.target&&e.target.closest?e.target:null;if(!t)return;const b=t.closest("[data-lc199-x]")||t.closest("[data-lc199-go]");if(!b)return;const p=b.closest("[data-lc199]");if(p){away(p.getAttribute("data-lc199"));if(b.hasAttribute("data-lc199-x"))p.remove()}}
  const CSS=".lc199{display:flex;align-items:center;gap:10px;margin:0 0 18px;padding:6px 6px 6px 16px;border:1px solid rgba(148,163,184,.22);border-radius:14px;color:#cbd5e1;font-size:15px;line-height:1.45}.lc199>b{color:#38bdf8;font-weight:600}.lc199>span{flex:1;min-width:0}.lc199 a{color:#7dd3fc}.lc199 button{flex:none;width:44px;height:44px;border:0;background:none;color:#94a3b8;font-size:16px;cursor:pointer}.lc199-p{max-width:640px}.lc199-p ul{list-style:none;margin:0;padding:0}.lc199-p li{padding:16px 0;border-top:1px solid rgba(148,163,184,.18)}.lc199-p li small{color:#94a3b8}.lc199-p li p{margin:4px 0 0;line-height:1.5}";
  let wired=false;
  function init(){
    if(wired||!D)return;wired=true;try{MOUNT[R]=mount}catch(e){}const s=D.createElement("style");s.id="lc199-css";s.textContent=CSS;D.head.appendChild(s);D.addEventListener("click",click);
    try{const o=LC26.levels.minLevel;if(o&&!o.__lc199){LC26.levels.minLevel=function(r){return r===R?1:o.apply(this,arguments)};Object.keys(o).forEach(k=>{LC26.levels.minLevel[k]=o[k]});LC26.levels.minLevel.__lc199=1}}catch(e){}
  }
  function afterRender(){if(route()==="community")[900,2600].forEach(ms=>setTimeout(()=>{paint().catch(()=>{})},ms))}
  return{init:init,afterRender:afterRender,version:VERSION,mount:mount,_t:{due:due,cmp:cmp,link:link,html:html,paint:paint,st:st,load:load}};
})();
if(typeof module!=="undefined"&&module.exports)module.exports=LC199;
/*@@end lc199*/
