/*@@module lc114*/
const LC114=(()=>{
  "use strict";
  /* LC114 (build 9.85.0): Kyenzo's own Instagram and TikTok in the app (owner only), route #my-socials (owner menu > My Instagram & TikTok).
     The `social` Edge Function holds the tokens (Connect buttons below start its OAuth; the browser never sees a token), refreshes them,
     syncs the posts and their views every 15 minutes (pg_cron), publishes the queue and runs the winner rules (SQL lc114).
     1. Accounts: Connect / Reconnect / Disconnect, the user name, until when the token runs, the last error in the provider's own words.
     2. Posts and views: Instagram reels / posts (views, reach, likes, comments, shares, saves) and TikTok videos (views, likes, comments,
        shares), newest first, with "This is clip …" (which library clip a post is, so a winner can go to the other platform).
     3. Queue: a clip of the Creator Studio library (or an https video address), caption, date and time, batch name. Instagram: published as
        a reel at that time (two steps: Instagram processes the video, the next run publishes it). TikTok: until TikTok's audit the API
        may only put the video as a DRAFT in your TikTok inbox (you post it from the TikTok app, two taps); after the audit the
        function's TIKTOK_DIRECT=1 posts it publicly.
     4. Winner rules: "the posts of <day> on TikTok compete; at <time> the most viewed one goes to Instagram". Semi (default): the rule waits
        with "Post the winner" (pick another clip or caption first if you like); Auto: it is queued at once when its clip is known.
        TikTok drafts of a day are matched to the videos that appear that day in the same order (when the counts match), otherwise
        set "This is clip …" on the winner.
     No AI. Suite: python tests/run.py lc114 (+ node tests/social.test.mjs for the function). */
  const VERSION="9.85.0",ROUTE="my-socials";
  const D=document,W=window,Q=(s,r)=>(r||D).querySelector(s),QA=(s,r)=>Array.from((r||D).querySelectorAll(s));
  const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const ic=n=>{try{return icon(n)}catch(e){return""}};
  const say=(m,k)=>{try{toast(m,k||"")}catch(e){}};
  const owner=()=>{try{return !!(LC49.owner()||Admin.active)}catch(e){return false}};
  const cfg=()=>{try{return LC26.sync.cfg()}catch(e){return{url:"",key:""}}};
  async function tok(){try{return await LC26.sync.token()}catch(e){return""}}
  async function rpc(fn,args){
    try{const t=await tok();if(!t)return{status:401,data:null};
      return await LC26.sync.http("/rest/v1/rpc/"+fn,{method:"POST",headers:{Authorization:"Bearer "+t},body:JSON.stringify(args||{})})}catch(e){return{status:0,data:null}}
  }
  async function fn(path,body){
    const c=cfg(),t=await tok();if(!c.url||!t)return{ok:false,error:"Sign in with the owner account first."};
    try{const r=await fetch(c.url.replace(/\/+$/,"")+"/functions/v1/social"+path,{method:"POST",headers:{Authorization:"Bearer "+t,apikey:c.key,"Content-Type":"application/json"},body:JSON.stringify(body||{})});
      let d=null;try{d=await r.json()}catch(e){d=null}
      return d||{ok:false,error:"HTTP "+r.status+(r.status===404?": the social function is not deployed":"")};
    }catch(e){return{ok:false,error:String(e&&e.message||e)}}
  }
  const nf=n=>{n=+n||0;return n>=1e6?(n/1e6).toFixed(1)+"M":n>=1e4?Math.round(n/1e3)+"k":n>=1e3?(n/1e3).toFixed(1)+"k":String(n)};
  const when=t=>{try{return new Date(t).toLocaleString("en-GB",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"})}catch(e){return""}};
  const NAME={instagram:"Instagram",tiktok:"TikTok"};
  const STATUS={scheduled:"Scheduled",processing:"Instagram is processing",posted:"Posted",draft_sent:"In your TikTok inbox (post it in the app)",failed:"Failed",cancelled:"Cancelled",
    waiting:"Waiting",needs_approval:"Winner found: your OK",queued:"Winner queued",no_winner:"No posts that day"};

  /* pure: the local date-time input value -> ISO, and the next 9:00 */
  function isoOf(v){const t=Date.parse(v);return isFinite(t)?new Date(t).toISOString():null}
  function localInput(d){const p=n=>String(n).padStart(2,"0");return d.getFullYear()+"-"+p(d.getMonth()+1)+"-"+p(d.getDate())+"T"+p(d.getHours())+":"+p(d.getMinutes())}
  function tomorrowAt(h){const d=new Date();d.setDate(d.getDate()+1);d.setHours(h,0,0,0);return d}

  let S=null,busy=false;
  async function load(){
    if(busy)return;busy=true;
    try{const r=await rpc("social_state",{});S=r&&r.status===200?r.data:{ok:false,error:r&&r.status===401?"sign_in":r&&r.status===404?"sql":"no_answer"}}finally{busy=false}
    paint();
  }
  const lib=()=>(S&&S.library)||[];
  const clipName=id=>{const c=lib().find(x=>x.id===id);return c?(c.title||c.id):id};
  const clipSelect=(attr,sel,empty)=>'<select '+attr+'><option value="">'+E(empty||"No clip")+"</option>"+lib().map(c=>'<option value="'+E(c.id)+'"'+(c.id===sel?" selected":"")+">"+E((c.title||c.id).slice(0,60))+(c.fmt?" · "+E(c.fmt):"")+"</option>").join("")+"</select>";

  function accountsHTML(){
    const A=(S&&S.accounts)||[];
    return["instagram","tiktok"].map(p=>{
      const a=A.find(x=>x.platform===p);
      return'<div class="lc114-acc"><div><b>'+ic(p==="instagram"?"camera-retro":"music")+" "+NAME[p]+"</b>"
        +(a?' <span class="lc114-ok">'+ic("check")+" @"+E(a.username||"connected")+"</span><small>Token until "+E(when(a.expires_at))+(a.error?' · <span class="lc114-err">'+E(a.error)+"</span>":"")+"</small>"
           :'<small>Not connected.</small>')+"</div>"
        +'<div class="btn-row"><button type="button" class="btn '+(a?"btn-ghost":"btn-primary")+' btn-sm" data-lc114-connect="'+p+'">'+ic("plug")+(a?" Reconnect":" Connect")+"</button>"
        +(a?'<button type="button" class="btn btn-quiet btn-sm" data-lc114-disconnect="'+p+'">Disconnect</button>':"")+"</div></div>";
    }).join("");
  }
  function postsHTML(){
    const P=(S&&S.posts)||[];
    if(!P.length)return'<p class="muted">No posts yet. Connect an account, then Sync now.</p>';
    return'<div class="lc114-scroll"><table class="lc114-tbl"><thead><tr><th></th><th>Date</th><th>Post</th><th>Views</th><th>Likes</th><th>Comments</th><th>Shares</th><th>This is clip</th></tr></thead><tbody>'
      +P.map(x=>"<tr><td>"+E(x.platform==="instagram"?"IG":"TT")+"</td><td>"+E(when(x.posted_at))+'</td><td class="lc114-cap">'+(x.permalink?'<a href="'+E(x.permalink)+'" target="_blank" rel="noopener">':"")+E(String(x.caption||"(no caption)").slice(0,70))+(x.permalink?"</a>":"")
        +"</td><td><b>"+nf(x.views)+"</b></td><td>"+nf(x.likes)+"</td><td>"+nf(x.comments)+"</td><td>"+nf(x.shares)+"</td><td>"+clipSelect('data-lc114-link="'+E(x.platform)+'|'+E(x.post_id)+'"',x.content_id,"—")+"</td></tr>").join("")+"</tbody></table></div>";
  }
  function queueHTML(){
    const L=(S&&S.queue)||[];
    const t=tomorrowAt(9);
    return'<form class="lc114-form" data-lc114-qform><div class="lc114-grid">'
      +'<label>Where<select name="platform"><option value="tiktok">TikTok</option><option value="instagram">Instagram (reel)</option></select></label>'
      +"<label>Clip from your library"+clipSelect('name="content"',"","Pick a clip")+"</label>"
      +'<label>Or a video address<input name="url" type="url" placeholder="https://…mp4"></label>'
      +'<label>When<input name="at" type="datetime-local" value="'+E(localInput(t))+'"></label>'
      +'<label>Batch (optional)<input name="batch" maxlength="40" placeholder="Dec 1 batch"></label></div>'
      +'<label>Caption<textarea name="caption" rows="2" maxlength="2200"></textarea></label>'
      +'<div class="btn-row"><button type="submit" class="btn btn-primary btn-sm">'+ic("calendar-plus")+" Add to the queue</button></div></form>"
      +(L.length?'<div class="lc114-scroll"><table class="lc114-tbl"><thead><tr><th></th><th>When</th><th>Clip</th><th>Status</th><th></th></tr></thead><tbody>'
        +L.map(q=>"<tr><td>"+E(q.platform==="instagram"?"IG":"TT")+"</td><td>"+E(when(q.scheduled_at))+(q.batch?"<br><small>"+E(q.batch)+"</small>":"")+"</td><td>"+E(q.content_id?clipName(q.content_id):(q.video_url||"").slice(0,40))
          +"</td><td>"+E(STATUS[q.status]||q.status)+(q.status==="failed"&&q.result&&q.result.error?'<br><small class="lc114-err">'+E(q.result.error)+"</small>":"")+"</td><td>"
          +(q.status==="scheduled"||q.status==="failed"?'<button type="button" class="btn btn-quiet btn-sm" data-lc114-now="'+E(q.id)+'">Post now</button><button type="button" class="btn btn-quiet btn-sm" data-lc114-cancel="'+E(q.id)+'">Cancel</button>':"")+"</td></tr>").join("")+"</tbody></table></div>"
        :'<p class="muted small">Nothing queued.</p>');
  }
  function rulesHTML(){
    const R=(S&&S.rules)||[],d=new Date(),day=localInput(d).slice(0,10),ev=tomorrowAt(10);
    return'<form class="lc114-form" data-lc114-rform><div class="lc114-grid">'
      +'<label>Posts of<input name="day" type="date" value="'+E(day)+'"></label>'
      +'<label>From<select name="source"><option value="tiktok">TikTok</option><option value="instagram">Instagram</option></select></label>'
      +'<label>Decide at<input name="at" type="datetime-local" value="'+E(localInput(ev))+'"></label>'
      +'<label>Post the winner on<select name="target"><option value="instagram">Instagram</option><option value="tiktok">TikTok</option></select></label>'
      +'<label>Mode<select name="mode"><option value="semi">Ask me first</option><option value="auto">Automatic</option></select></label>'
      +'<label>Name<input name="name" maxlength="80" placeholder="Dec 1 TikToks → IG"></label></div>'
      +'<div class="btn-row"><button type="submit" class="btn btn-primary btn-sm">'+ic("trophy")+" Add the rule</button></div></form>"
      +(R.length?'<div class="lc114-rules">'+R.map(r=>{const w=r.winner||{};
        return'<div class="lc114-rule"><div><b>'+E(r.name||(NAME[r.source]+" "+r.source_day+" → "+NAME[r.target]))+"</b><small>"+E(NAME[r.source])+" posts of "+E(r.source_day)+" · decides "+E(when(r.evaluate_at))+" · "+E(r.mode==="auto"?"automatic":"asks you")+"</small>"
          +"<small>"+E(STATUS[r.status]||r.status)+(w.post_id?" · winner: "+E(String(w.caption||w.post_id).slice(0,50))+" ("+nf(w.views)+" views)":"")+"</small></div>"
          +(r.status==="needs_approval"||r.status==="no_winner"?'<div class="lc114-appr">'+(w.content_id?"":"<small>Which clip is it?</small>"+clipSelect('data-lc114-aclip="'+E(r.id)+'"',w.content_id||"","Pick the clip"))
            +'<button type="button" class="btn btn-primary btn-sm" data-lc114-approve="'+E(r.id)+'">'+ic("paper-plane")+" Post the winner on "+E(NAME[r.target])+"</button></div>":"")
          +(r.status==="waiting"||r.status==="needs_approval"?'<button type="button" class="btn btn-quiet btn-sm" data-lc114-rcancel="'+E(r.id)+'">Cancel</button>':"")+"</div>"}).join("")+"</div>"
        :'<p class="muted small">No rules yet.</p>');
  }
  function pageHTML(){
    if(!owner())return'<section class="lc114"><h1>My Instagram & TikTok</h1><p class="muted">This page is for the owner.</p></section>';
    const err=S&&S.ok===false?'<p class="lc114-err">'+E(S.error==="sql"?"The social tables are not in the database yet (sql/20261128220000_lc114_social.sql).":S.error==="sign_in"?"Sign in with the owner account.":S.error==="owner_only"?"Only the owner account.":"No answer ("+S.error+").")+"</p>":"";
    return'<section class="lc114"><p class="lc114-k">Owner</p><h1>'+ic("share-nodes")+" My Instagram & TikTok</h1>"
      +'<p class="muted">Your own accounts only. Views come in every 15 minutes; the queue and the winner rules run on the server, also when the app is closed.</p>'+err
      +'<div class="lc114-card"><h2>Accounts</h2>'+(S?accountsHTML():'<p class="muted">Loading…</p>')+'<p class="small muted">Connect needs your apps\' keys in Supabase > Edge Functions > Secrets: IG_APP_ID + IG_APP_SECRET, TIKTOK_CLIENT_KEY + TIKTOK_CLIENT_SECRET. Add the redirect address the Connect button shows to each app.</p></div>'
      +'<div class="lc114-card"><div class="lc114-h"><h2>Posts and views</h2><button type="button" class="btn btn-ghost btn-sm" data-lc114-sync>'+ic("rotate")+" Sync now</button></div>"+(S?postsHTML():"")+"</div>"
      +'<div class="lc114-card"><h2>Queue</h2><p class="small muted">Instagram: posted as a reel at that time. TikTok: until TikTok\'s audit, the video lands as a draft in your TikTok inbox and you post it from the TikTok app.</p>'+(S?queueHTML():"")+"</div>"
      +'<div class="lc114-card"><h2>Winner rules</h2><p class="small muted">Example: post 5 TikToks on 1 December, decide on 2 December at 10:00, the most viewed goes to Instagram.</p>'+(S?rulesHTML():"")+"</div></section>";
  }
  function paint(){const v=Q("[data-lc114-page]");if(v)v.innerHTML=pageHTML()}
  function mount(view){
    view.innerHTML='<div data-lc114-page>'+pageHTML()+"</div>";
    try{const h=String(location.hash||""),m=h.match(/[?&](connected|error)=([^&]*)/);if(m){say(m[1]==="connected"?NAME[m[2]]+" is connected.":"Not connected: "+decodeURIComponent(m[2]),m[1]==="connected"?"good":"bad");history.replaceState(null,"",location.pathname+location.search+"#"+ROUTE)}}catch(e){}
    if(owner())load();
    return()=>{};
  }
  async function onClick(e){
    const t=e.target;if(!t||!t.closest||!t.closest("[data-lc114-page]"))return;
    const c=t.closest("[data-lc114-connect]");
    if(c){const r=await fn("/connect",{platform:c.getAttribute("data-lc114-connect")});
      if(r.ok&&r.url){say("Redirect address for your app: "+r.redirect_uri);setTimeout(()=>{location.href=r.url},700)}else{say(String(r.error||"Could not start the connection."),"bad");
        if(r.check){const b=document.querySelector("[data-lc114-ttfix]")||document.createElement("div");b.setAttribute("data-lc114-ttfix","");b.className="card lc114-ttfix";b.innerHTML="<b>TikTok setup check</b><ul>"+[r.error].concat(r.check.fix||[]).concat((r.check.redirects||[]).map(u=>"Redirect URI: "+u)).map(x=>"<li>"+E(x)+"</li>").join("")+"</ul>";c.closest(".card,div").after(b)}}return}
    const dc=t.closest("[data-lc114-disconnect]");if(dc){if(!confirm("Disconnect "+NAME[dc.getAttribute("data-lc114-disconnect")]+"? The tokens are deleted."))return;await fn("/disconnect",{platform:dc.getAttribute("data-lc114-disconnect")});load();return}
    if(t.closest("[data-lc114-sync]")){say("Syncing…");const r=await fn("/run",{what:"sync"});say(r.ok?"Synced.":"Sync failed: "+(r.error||"?"),r.ok?"good":"bad");load();return}
    const now=t.closest("[data-lc114-now]");if(now){const r=await fn("/run",{what:"publish",id:now.getAttribute("data-lc114-now")});say(r.ok?"Sent: "+JSON.stringify((r.out&&r.out.publish)||[]).slice(0,120):"Failed: "+(r.error||"?"),r.ok?"good":"bad");load();return}
    const cn=t.closest("[data-lc114-cancel]");if(cn){await rpc("social_queue_cancel",{p_id:cn.getAttribute("data-lc114-cancel")});load();return}
    const rc=t.closest("[data-lc114-rcancel]");if(rc){await rpc("social_rule_cancel",{p_id:rc.getAttribute("data-lc114-rcancel")});load();return}
    const ap=t.closest("[data-lc114-approve]");
    if(ap){const id=ap.getAttribute("data-lc114-approve"),sel=Q('[data-lc114-aclip="'+id+'"]');
      const r=await rpc("social_rule_approve",{p_id:id,p_content:sel?sel.value:"",p_caption:""});
      if(r&&r.data&&r.data.ok){const p=await fn("/run",{what:"publish",id:r.data.queue_id});say(p.ok?"Queued and sent to Instagram.":"Queued; it goes out with the next run.","good")}else say("Not queued: "+((r&&r.data&&r.data.error)==="pick_a_clip"?"pick which clip the winner is":((r&&r.data&&r.data.error)||"no answer")),"bad");
      load();return}
  }
  async function onChange(e){
    const s=e.target&&e.target.closest&&e.target.closest("[data-lc114-link]");if(!s)return;
    const [p,id]=s.getAttribute("data-lc114-link").split("|");
    const r=await rpc("social_link_post",{p_platform:p,p_post:id,p_content:s.value});say(r&&r.data&&r.data.ok?"Saved.":"Not saved.",r&&r.data&&r.data.ok?"good":"bad");
  }
  async function onSubmit(e){
    const f=e.target;if(!f||!f.matches)return;
    if(f.matches("[data-lc114-qform]")){e.preventDefault();const v=Object.fromEntries(new FormData(f).entries());
      const r=await rpc("social_queue_add",{p_platform:v.platform,p_content:v.content||"",p_url:v.url||"",p_caption:v.caption||"",p_at:isoOf(v.at),p_batch:v.batch||""});
      say(r&&r.data&&r.data.ok?"Queued.":"Not queued: "+((r&&r.data&&r.data.error)==="no_video"?"pick a clip or paste a video address":((r&&r.data&&r.data.error)||"no answer")),r&&r.data&&r.data.ok?"good":"bad");load();return}
    if(f.matches("[data-lc114-rform]")){e.preventDefault();const v=Object.fromEntries(new FormData(f).entries());
      const r=await rpc("social_rule_add",{p_name:v.name||"",p_source:v.source,p_day:v.day,p_at:isoOf(v.at),p_target:v.target,p_mode:v.mode});
      say(r&&r.data&&r.data.ok?"Rule saved.":"Not saved: "+((r&&r.data&&r.data.error)||"no answer"),r&&r.data&&r.data.ok?"good":"bad");load()}
  }
  function ownerRow(){
    try{
      const m=Q("#lc49-menu");if(!m||Q("[data-lc114-ownrow]",m)||!owner())return;
      const ref=Q("[data-lc113-ownrow]",m)||Q("[data-lc110-ownrow]",m)||Q("[data-lc73-own]",m)||Q("[data-lc59-admin]",m);if(!ref)return;
      const b=D.createElement("a");b.href="#"+ROUTE;b.className="lc49-mi lc49-tool";b.setAttribute("data-lc114-ownrow","1");
      b.innerHTML="<span><b>My Instagram & TikTok</b><small>Views, the posting queue, winner rules</small></span>";
      b.addEventListener("click",()=>{try{const mm=Q("#lc49-menu");if(mm)mm.remove()}catch(x){}});
      ref.insertAdjacentElement("afterend",b);
    }catch(e){}
  }
  function css(){
    if(Q("#lc114-css"))return;const s=D.createElement("style");s.id="lc114-css";
    s.textContent=".lc114{display:grid;gap:14px;max-width:980px;margin:0 auto}.lc114 h1{margin:2px 0 0}.lc114-k{margin:0;font-size:12px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:#38bdf8}"
      +".lc114-card{background:#1e293b;border:1px solid #334155;border-radius:14px;padding:14px 16px;display:grid;gap:10px;min-width:0}.lc114-card h2{margin:0;font-size:17px}.lc114-h{display:flex;justify-content:space-between;align-items:center;gap:8px}"
      +".lc114-acc,.lc114-rule{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;border:1px solid #334155;border-radius:12px;background:#0f172a;padding:10px 12px}.lc114-acc small,.lc114-rule small{display:block;color:#94a3b8}"
      +".lc114-ok{color:#4ade80}.lc114-err{color:#fbbf24}.lc114-scroll{overflow-x:auto}.lc114-tbl{width:100%;border-collapse:collapse;font-size:13.5px}.lc114-tbl th,.lc114-tbl td{padding:6px 8px;border-bottom:1px solid rgba(148,163,184,.2);text-align:left;vertical-align:top}"
      +".lc114-cap{max-width:280px}.lc114-tbl select{max-width:180px}.lc114-form{display:grid;gap:8px}.lc114-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:8px}"
      +".lc114-form label{display:grid;gap:4px;font-size:13px;color:#cbd5e1}.lc114-form input,.lc114-form select,.lc114-form textarea,.lc114 select{min-height:40px;border-radius:10px;background:#0f172a;color:#e2e8f0;border:1px solid #334155;padding:6px 8px;font-size:15px}"
      +".lc114-rules{display:grid;gap:8px}.lc114-appr{display:grid;gap:6px}";
    D.head.appendChild(s);
  }
  function afterRender(){css();setTimeout(ownerRow,350)}
  function init(){
    try{
      css();D.addEventListener("click",onClick);D.addEventListener("change",onChange);D.addEventListener("submit",onSubmit,true);
      if(typeof MOUNT!=="undefined"){MOUNT[ROUTE]=mount;try{DOC_TITLES[ROUTE]="My Instagram & TikTok";ROUTE_TITLES[ROUTE]="my socials"}catch(e){}}
      try{const lv=LC26.levels,o=lv.minLevel;if(lv&&!lv.__lc114){lv.__lc114=1;lv.minLevel=r=>r===ROUTE?1:o(r)}}catch(e){}
      let t=0;new MutationObserver(()=>{if(t)return;t=setTimeout(()=>{t=0;if(Q("#lc49-menu")&&!Q("[data-lc114-ownrow]"))ownerRow()},250)}).observe(D.body,{childList:true});
    }catch(e){console.error("lc114",e)}
  }
  return{init:init,afterRender:afterRender,mount:mount,version:VERSION,_t:{isoOf:isoOf,localInput:localInput,pageHTML:pageHTML,setState:x=>{S=x;paint()},nf:nf}};
})(); /*@@end lc114*/
