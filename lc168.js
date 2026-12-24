/*@@module lc168*/
/* LC168 (9.127.0, S1): the owner's page for the nightly copy of the database (#backups, Admin menu > Data Manager). The Supabase free plan keeps no
     backup. The function "backup" (functions/backup/backup.js) copies every table each night into a private bucket; here Kyenzo sees that it worked and
     takes a copy home, so it also exists outside Supabase. A quiet line in the bell when he has not done that for 30 days, or when three nights failed.
     Server: sql/20261224800000_lc168_backup.sql; back in: tools/restore_backup.py. Suites: node tests/backup.test.mjs, python tests/run.py r9128. */
const LC168=(()=>{
  "use strict";
  const VERSION="9.127.0",K="lc168",D=document,W=window,DAY=864e5;
  const Q=(s,r)=>(r||D).querySelector(s),E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const ic=n=>{try{return icon(n)}catch(e){return""}},route=()=>String(location.hash||"").replace(/^#/,"").split(/[\/?&]/)[0];
  const owner=()=>{try{return !!LC49.owner()}catch(e){return false}},st=()=>{try{return JSON.parse(localStorage.getItem(K)||"{}")||{}}catch(e){return{}}},put=o=>{try{localStorage.setItem(K,JSON.stringify(Object.assign(st(),o)))}catch(e){}};
  async function rpc(){try{const t=await LC26.sync.token();if(!t)return null;const r=await LC26.sync.http("/rest/v1/rpc/lc168_status",{method:"POST",headers:{Authorization:"Bearer "+t},body:"{}"});return r&&r.data||null}catch(e){return null}}
  const mb=n=>n>=1e6?(n/1e6).toFixed(1)+" MB":Math.max(1,Math.round(n/1e3))+" KB",num=n=>Number(n||0).toLocaleString("en-GB"),nice=d=>new Date(d+"T12:00:00Z").toLocaleDateString("en-GB",{weekday:"short",day:"numeric",month:"long"});
  const ago=t=>{const n=Math.floor((Date.now()-new Date(t))/DAY);return n<1?"today":n===1?"yesterday":n+" days ago"};
  function html(r){
    if(!r)return'<p class="muted">The server gives no answer. Sign in with the owner account and try again.</p>';
    if(r.ok===false||!Array.isArray(r.days))return'<p class="muted">Not set up on the server yet: run sql/20261224800000_lc168_backup.sql and deploy the function “backup”.</p>';
    const L=r.days,last=L[0],late=!last||Date.now()-new Date(last.at)>2*DAY;
    return'<div class="lc168-now'+(late?" is-late":"")+'">'+ic(late?"triangle-exclamation":"shield-halved")+"<div><b>"+(last?(late?"The last copy is of "+E(nice(last.day)):"Last night’s copy is safe"):"No copy yet")+"</b><small>"+(last?num(last.rows)+" rows in "+last.tables+" tables, "+mb(+last.bytes)+". ":"The first one is made between 03:00 and 04:00 tonight. ")+(r.got_at?"You took one home "+ago(r.got_at)+".":last?"You have no copy on your own computer yet.":"")+"</small></div></div>"
      +(r.errors||[]).slice(0,4).map(x=>'<p class="small lc168-err">'+E(x.day)+" · "+E(x.tbl)+": "+E(x.error)+"</p>").join("")
      +(L.length?'<ul class="lc168-l">'+L.map((x,i)=>"<li><span><b>"+E(nice(x.day))+"</b><small>"+num(x.rows)+" rows · "+mb(+x.bytes)+'</small></span><button type="button" class="btn '+(i?"btn-ghost":"btn-primary")+' btn-sm" data-lc168="'+E(x.day)+'">'+ic("download")+" Download</button></li>").join("")+"</ul>":"")
      +'<p class="small muted">Every night: accounts, messages, purchases, progress, partners and content. Not in it: videos and pictures, what can be made again (your analysed games) and passwords or keys. The last 14 nights stay, and the Mondays of 8 weeks. Keep a downloaded copy private: it holds people’s data.</p>';
  }
  function mount(v){
    if(!owner()){v.innerHTML='<p class="muted">Only for the owner.</p>';return null}css();
    v.innerHTML='<section class="panel pad lc168"><h1>'+ic("database")+' Nightly copy</h1><div data-lc168-b><p class="muted">Loading…</p></div></section>';
    rpc().then(r=>{const b=Q("[data-lc168-b]",v);if(b)b.innerHTML=html(r)});return null;
  }
  async function get(b){
    const d=b.getAttribute("data-lc168"),h=b.innerHTML;b.disabled=true;b.textContent="Downloading…";
    try{const t=await LC26.sync.token(),c=CONFIG.features.supabase,r=await fetch(String(c.url).replace(/\/+$/,"")+"/functions/v1/backup/day",{method:"POST",credentials:"omit",headers:{"Content-Type":"application/json",apikey:c.anonKey,Authorization:"Bearer "+t},body:JSON.stringify({day:d})});
      if(!r.ok){const x=await r.json().catch(()=>({}));throw new Error(x.error==="not_allowed"?"Sign in with the owner account.":"HTTP "+r.status+(x.error?" "+x.error:""))}
      const f=await r.blob(),a=D.createElement("a");a.href=URL.createObjectURL(f);a.download="lanckriet-chess-"+d+".tar";D.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),9000);b.textContent="✓ "+mb(f.size);
    }catch(e){b.disabled=false;b.innerHTML=h;try{toast("The download failed: "+String(e&&e.message||e).slice(0,120),"bad")}catch(x){}}
  }
  /* once a week a quiet look; one line in the bell when something needs him */
  async function look(){
    if(!owner()||Date.now()-(+st().at||0)<7*DAY)return;const r=await rpc();if(!r||!r.ok)return;put({at:Date.now()});const last=(r.days||[])[0];
    const m=!last||Date.now()-new Date(last.at)>3*DAY?["The nightly copy did not run","The last good one is "+(last?ago(last.at):"missing")+". Open Admin > Nightly copy."]:!r.got_at||Date.now()-new Date(r.got_at)>30*DAY?["Take a copy home","One tap a month: Admin > Nightly copy > Download."]:null;
    if(m)try{Quiet.push("rank",m[0],m[1])}catch(e){}
  }
  function css(){if(Q("#lc168-css"))return;const s=D.createElement("style");s.id="lc168-css";s.textContent=".lc168-now{margin-top:12px;display:flex;gap:14px;align-items:center;padding:16px;border-radius:16px;background:rgba(74,222,128,.1);border:1px solid rgba(74,222,128,.35);font-size:1.05rem}.lc168-now i,.lc168-now svg{color:#4ade80;font-size:24px}.lc168-now.is-late{background:rgba(251,191,36,.1);border-color:rgba(251,191,36,.45)}.lc168-now.is-late i{color:#fbbf24}.lc168-now small,.lc168-l small{display:block;color:#94a3b8;font-size:.85rem;margin-top:2px}.lc168-l{list-style:none;margin:14px 0;padding:0}.lc168-l li{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 0;border-top:1px solid rgba(148,163,184,.18)}.lc168-l .btn{min-height:44px}.lc168-err{color:#fca5a5;margin:8px 0 0}";D.head.appendChild(s)}
  function init(){
    if(W.__lc168Up)return;W.__lc168Up=true;try{if(typeof MOUNT!=="undefined"){MOUNT.backups=mount;try{DOC_TITLES.backups="Nightly copy"}catch(e){}}const lv=LC26.levels,o=lv.minLevel;if(lv&&!lv.__lc168){lv.__lc168=1;lv.minLevel=r=>r==="backups"?1:o(r)}}catch(e){}
    D.addEventListener("click",e=>{const b=e.target&&e.target.closest&&e.target.closest("[data-lc168]");if(b&&!b.disabled){e.preventDefault();get(b)}});setTimeout(()=>{look().catch(()=>{})},25000);
  }
  return{init:init,afterRender:()=>{},version:VERSION,_t:{html:html,look:look,route:route}};
})();
/*@@end lc168*/
