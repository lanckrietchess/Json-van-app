/*@@module lc122*/
const LC122=(()=>{
  "use strict";
  /* LC122 (build 9.88.0): the Social Media Manager, route #smm (Business menu > Social Media Manager). An in-house ManyChat-style hub for
     Kyenzo and B2B partners (one workspace each; the owner sees every workspace). Everything sensitive stays on the server: the
     Instagram tokens and the workspace's AI key (Supabase Vault) are only used by the `social` Edge Function (functions/social/smm.js);
     the page only shows "connected" and a masked key hint. The data model, the guards, the step timer and the KPIs are SQL
     (sql/20261204100000_lc122_social_media_manager.sql, every RPC checks the caller's role in the workspace).
     Tabs: Overview (DM Sales KPIs with a time frame, goals vs actuals, drop-off step, 24 h digest), Leads (filters, pinned first, a lead card
     with the thread, its drafts, step override, tags, notes), Drafts (the queue: Send through the API when Instagram allows it, otherwise
     Copy & open in Instagram + "I sent it"), Automations (comment -> public reply + DM, DM -> first reply, follow / like -> draft, intent
     tags, stall follow-ups; each with on / off, Test / Live, templates, caps), Steps & timers (the six DM steps), Scripts & A/B, Analysis
     (rules from the numbers + AI suggestions on the workspace's own key), Accounts & AI, Activity log, Import (follow / like lists).
     Instagram limits it follows: an app may only write to a person after they wrote (24 h, then 7 days with the human-agent tag) or once
     per comment (private reply); follows and likes have no webhook (import, or the capture endpoint); TikTok has no DM API (manual).
     Automations start in Test mode: they write drafts and "would send" lines until switched to Live.
     The Data Briefing's old "Paying share" card is replaced by this module's DM Sales card ([data-lc122-kpi]).
     9.89.0 (LC122b): the full DM history (Sync all DMs through the Instagram API, Import DM export: Instagram / TikTok "Download your
     data" JSON, CSV, paste; parsed here, stored with their real times and deduplicated by smm_import_dms), the DM Corpus tab (the
     snapshots of /smm/corpus: what works, what stalls and why per step, compared over time) and Champion vs Challenger (A = the locked
     champion, B = the challenger proposed by the corpus analysis with its hypothesis; launch only by "Approve & Launch", a winner only
     after the minimum sample; history log), on the Overview and in the Data Briefing's DM Sales card too.
     9.91.0 (LC122d): the Inbox tab (first): every person newest first (Unread, Needs a reply, Drafts, Pinned), the chat with who
     sent each message (them, Automation, you from this app, you in Instagram / TikTok, marked or logged by hand), the reply
     window the platform allows right now, and a composer with the pending draft: Send (official API, inside the window, pressed
     by you), Copy & open, I sent it. The Playbook tab (was Steps & timers): own steps (add / remove; the opener is first, the
     closing step last), per step what we do there, the Champion and the Challenger message, both editable (editing while its
     test runs restarts the test), the follow-up per step. TikTok can be connected per workspace (profile + videos; TikTok has
     no DM API for this app in the EEA: import + Copy & open). The Human Agent switch (Workspace) stays off until Meta approved it.
     9.93.0 (LC122e): a CRM. Playbook: every step shows its goal; step 1 has openers per trigger (comment with / without keywords,
     like, follow, story reply, first DM), each with a Champion (A), a Challenger (B, "Test B against A" 50/50 per person) and
     follow-up drafts per kind of answer (rating, yes, a question, no, anything else); "Generate B (Challenger)" asks the server
     (/smm/challenger: the AI on the workspace's own key in the owner's style, else the rules) and puts B in the box to edit.
     Every comment / like / follow / story reply is a New lead (tag new_lead) with its trigger opener as a draft; a commenter gets
     ONE private reply from the Inbox. Inbox views: New leads, DM flow IG / TT and (owner workspace, admin) VIP, Pro, E-book
     buyers, Trial / payment, Direct / referral customers without a DM lead; a profile card beside the chat (level from XP,
     Chess.com / Lichess with rating, plan, trial, e-book, payments, source, training; link a lead to an app e-mail). Content
     tab: concepts with Instagram Publish now / Schedule at (the server publishes, also when the page is closed) and TikTok
     Upload as draft (inbox; scope video.upload), with Copy caption & open as the manual way. Overview: the monthly KPI model
     worked back from the Pro target (default 16): target, by today, actual, needed per day, the step that lags.
     9.96.0 (LC132): Inbox "Fix tags now" (smm_retag) and "Draft for open leads" (smm_open_drafts: openers and suggested replies in
     your own writing style, never sent by themselves); the Playbook shows that style and the bridge to the app ({app_link} = a
     personal link per lead); the tab Bulk update: preview, confirm, one personal message per open DM, "Send N by API" in batches
     with pauses through /smm/bulk/run (only inside Instagram's 24 h window), the rest as a Copy & open list, Stop.
     9.97.0 (LC133): Accounts shows the Facebook Page and Instagram account the Meta login linked, Messenger, missing permissions and
     a refused Page token ("Check connection" = /smm/meta_check); Facebook Page + Messenger through the same Meta connection (Sync
     Messenger, the Inbox filter Messenger, replies by API inside Messenger's 24 h window); "Analyze & tag all leads" (/smm/tag_all:
     the rules for every lead, then the AI on the workspace's key) with the phase / ELO / struggle chips and the struggle line on
     the chat; Bulk update > "AI drafts for an app update" (/smm/ai_drafts: one draft per person in your own style, personal link).
     Suite: python tests/run.py smm988 r996 r997; engine: node tests/smm.test.mjs, tests/lc132_bulk.test.mjs; SQL: python3 tests/lc122_sql.test.py, tests/lc122b_sql.test.py, tests/lc132_sql.test.py. */
  const VERSION="9.103.0",ROUTE="smm";
  const D=document,Q=(s,r)=>(r||D).querySelector(s),QA=(s,r)=>Array.from((r||D).querySelectorAll(s));
  const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const ic=n=>{try{return icon(n)}catch(e){return""}};
  const say=(m,k)=>{try{toast(m,k||"")}catch(e){}};
  const isOwner=()=>{try{return !!((typeof LC49!=="undefined"&&LC49.owner())||Admin.active)}catch(e){return false}};
  const isBiz=()=>{try{return !!V71.studio().business}catch(e){return false}};
  const allowed=()=>isOwner()||isBiz()||toolOn();
  /* 9.130.0 (LC184): somebody the owner gave the tool to (a coach without a profit split, the account of the reviewers): the server says so, the
     device remembers it for that e-mail address, so the menu shows it */
  const mail=()=>{try{const s=LC26.sync.session();return s&&s.email?String(s.email).toLowerCase():""}catch(e){return""}};
  const toolOn=()=>{const m=mail();return !!m&&lsGet("lc122-tool","")===m};
  const cfg=()=>{try{return LC26.sync.cfg()}catch(e){return{url:"",key:""}}};
  async function tok(){try{return await LC26.sync.token()}catch(e){return""}}
  async function rpc(name,args){
    try{const t=await tok();if(!t)return{ok:false,error:"sign_in"};
      const r=await LC26.sync.http("/rest/v1/rpc/"+name,{method:"POST",headers:{Authorization:"Bearer "+t},body:JSON.stringify(args||{})});
      if(r&&r.status===200&&r.data&&typeof r.data==="object")return r.data;
      return{ok:false,error:r&&r.status===404?"sql":r&&r.status===401?"sign_in":"http_"+(r?r.status:0)}}catch(e){return{ok:false,error:"network"}}
  }
  async function fn(path,body){
    const c=cfg(),t=await tok();if(!c.url||!t)return{ok:false,error:"Sign in first."};
    try{const r=await fetch(c.url.replace(/\/+$/,"")+"/functions/v1/social/smm"+path,{method:"POST",headers:{Authorization:"Bearer "+t,apikey:c.key,"Content-Type":"application/json"},body:JSON.stringify(body||{})});
      let d=null;try{d=await r.json()}catch(e){d=null}
      return d||{ok:false,error:"HTTP "+r.status+(r.status===404?": the social function is not deployed":"")};
    }catch(e){return{ok:false,error:String(e&&e.message||e)}}
  }
  const ERR={sql:"The Social Media Manager tables are not in the database yet (sql/20261204100000_lc122_social_media_manager.sql).",sign_in:"Sign in first.",not_allowed:"Your account has no access to this workspace.",network:"No connection.",key_format:"That does not look like an API key.",no_key:"Add an AI key first (Accounts & AI).",handle:"Add a username.",texts:"Write both versions.",too_many:"At most 1,000 rows at a time.",done:"Already handled.",not_found:"Not found."};
  const why=r=>ERR[r&&r.error]||String((r&&r.error)||"No answer.");

  /* ---------------- pure helpers (tests) ---------------- */
  const STEPN={1:"Opener sent",2:"Elo asked",3:"Goal / gap",4:"Roadmap shared",5:"Offer",6:"Won / stalled"};
  const SRC={inbound_dm:"Inbound DM",comment_keyword:"Comment keyword",follow_draft:"New follow",like_draft:"Post like",manual:"Manual",import:"Import",capture:"Capture",dm_sync:"DM sync",dm_import:"DM import"};
  const AUTO=[["comment_reply","Comment → public reply + DM","Someone comments a keyword: a public reply under the comment and ONE private DM (Instagram's private reply, also when they never wrote you)."],
    ["dm_opener","Inbound DM → first reply","Someone writes you first: your opener goes out once per new conversation."],
    ["follow_draft","New follow → draft","Instagram has no follow webhook: imported or captured follows get a lead card and an opener draft. Never sent by itself."],
    ["like_draft","Post like → draft","Same for likes: a lead card with the post's topic and a draft. Never sent by itself."],
    ["intent_tag","Intent tags","Words in their messages tag the lead (roadmap, coaching, book, b2b, price) so you can filter and route."],
    ["stall_followup","Stall follow-ups","A lead that stays silent past the step's timer is pinned, tagged no_reply and gets a follow-up draft; after the maximum it is stalled."]];
  function range(sel,now){
    now=now?new Date(now):new Date();const to=new Date(now),f=new Date(now);
    if(sel==="week"){const d=(f.getDay()+6)%7;f.setDate(f.getDate()-d);f.setHours(0,0,0,0)}
    else if(sel==="month"){f.setDate(1);f.setHours(0,0,0,0)}
    else f.setTime(now.getTime()-(+sel||30)*86400e3);
    return{from:f.toISOString(),to:to.toISOString()};
  }
  function pct(a,b){a=+a||0;b=+b||0;return b?Math.round(1000*a/b)/10:null}
  /* two-proportion z-test on the reply rate: is the gap real yet? */
  function abVerdict(A,B,minN){
    minN=minN||30;A=A||{};B=B||{};const na=+A.sent||0,nb=+B.sent||0,ra=na?(+A.replied||0)/na:0,rb=nb?(+B.replied||0)/nb:0;
    if(na<minN||nb<minN)return{ready:false,need:Math.max(0,minN-na)+Math.max(0,minN-nb),lead:ra===rb?"":ra>rb?"A":"B",z:0};
    const p=((+A.replied||0)+(+B.replied||0))/(na+nb),se=Math.sqrt(p*(1-p)*(1/na+1/nb)),z=se?(ra-rb)/se:0;
    return{ready:true,need:0,lead:ra===rb?"":ra>rb?"A":"B",z:Math.round(z*100)/100,sure:Math.abs(z)>=1.96};
  }
  function diagnose(an){
    const out=[],f=(an&&an.funnel)||[];
    const ranked=f.filter(s=>(+s.mature)>=3).map(s=>Object.assign({drop:1-(+s.next||0)/Math.max(1,+s.mature)},s)).sort((a,b)=>b.drop-a.drop);
    if(ranked[0])out.push({kind:"drop",stage:ranked[0].stage,name:ranked[0].name,drop:Math.round(ranked[0].drop*100)});
    const obj=(an&&an.objections)||{},top=Object.keys(obj).sort((a,b)=>obj[b]-obj[a])[0];
    if(top)out.push({kind:"objection",objection:top,leads:obj[top],stage:((an.objection_stage||{})[top])||null});
    const src=((an&&an.by_source)||[]).filter(x=>x.leads>=3).map(x=>Object.assign({rate:x.replied/x.leads},x)).sort((a,b)=>b.rate-a.rate);
    if(src.length>1)out.push({kind:"source",best:src[0].source,best_rate:Math.round(src[0].rate*100),worst:src[src.length-1].source,worst_rate:Math.round(src[src.length-1].rate*100)});
    return out;
  }
  function parseImport(text,ev){
    const rows=[];String(text||"").split(/\r?\n/).forEach(line=>{
      const p=line.split(/[,;\t]/).map(s=>s.trim());let h=(p[0]||"").replace(/^https?:\/\/(www\.)?(instagram|tiktok)\.com\/@?/i,"").replace(/[/?#].*$/,"").replace(/^@/,"");
      if(!/^[\w.]{1,60}$/.test(h)||/^(handle|username|user)$/i.test(h))return;
      const e=/^(follow|like)$/i.test(p[1]||"")?p[1].toLowerCase():ev||"follow";
      rows.push({handle:h,event:e,topic:(p[2]||"").slice(0,120),name:(p[3]||"").slice(0,80)});
    });
    return rows;
  }
  const igLink=(platform,h)=>!h?"":platform==="tiktok"?"https://www.tiktok.com/@"+encodeURIComponent(h):"https://ig.me/m/"+encodeURIComponent(h);
  const ago=t=>{if(!t)return"";const s=(Date.now()-Date.parse(t))/1000;return s<90?"just now":s<5400?Math.round(s/60)+" min ago":s<129600?Math.round(s/3600)+" h ago":Math.round(s/86400)+" d ago"};
  const mins=m=>m==null?"–":m<90?Math.round(m)+" min":m<2880?Math.round(m/60)+" h":Math.round(m/1440)+" d";
  const nf=n=>n==null?"–":(+n||0).toLocaleString("en-GB");

  /* ---------------- state ---------------- */
  let B=null,WS="",S=null,tab="overview",V={},busy=0;
  const lsGet=(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:v}catch(e){return d}};
  const lsSet=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
  const role=()=>(S&&S.role)||"";
  const canEdit=()=>role()==="owner"||role()==="editor";
  const canOwn=()=>role()==="owner";
  /* one start at a time: the page is drawn twice while the app loads, the second drawing waits for the same answers */
  let booting=null;
  function boot(){if(!booting)booting=bootNow().catch(()=>{}).then(()=>{booting=null});return booting}
  async function bootNow(){
    B=await rpc("smm_bootstrap",{});
    if(!B||B.ok===false){paint();return}
    if((B.workspaces||[]).length&&!B.admin)lsSet("lc122-tool",mail());else if(toolOn())lsSet("lc122-tool","");
    try{Nav5.paintBiz()}catch(e){}
    const list=B.workspaces||[];const keep=lsGet("lc122-ws","");
    WS=(list.find(w=>w.id===keep)||list[0]||{}).id||"";
    if(WS)await loadState();else paint();
  }
  async function loadState(){S=await rpc("smm_state",{p_ws:WS});if(S&&S.ok!==false)lsSet("lc122-ws",WS);paint();loadTab()}
  async function loadTab(){
    if(!WS||!S||S.ok===false)return;const my=++busy;const t=tab;
    try{
      if(t==="overview"){const sel=V.tf||lsGet("lc122-tf","30"),r=range(sel);
        /* 9.101.0: the goals, the funnel, Pro pace and A/B come from the Growth dashboard (LC137); this tab keeps the DM operations */
        const [k,lg,an]=await Promise.all([rpc("smm_kpis",{p_ws:WS,p_from:r.from,p_to:r.to}),rpc("smm_log_list",{p_ws:WS,p_kinds:null,p_limit:12}),rpc("smm_analysis",{p_ws:WS,p_days:60})]);
        V.kpi=k;V.log=lg;V.an=an}
      else if(t==="inbox"){await loadInbox(true)}
      else if(t==="queue"){await loadQueue()}
      else if(t==="bulk"){V.bulk=await rpc("smm_bulk_list",{p_ws:WS});if(V.bjob)V.bitems=await rpc("smm_bulk_get",{p_ws:WS,p_id:V.bjob})}
      else if(t==="playbook"){const [ab,op,sty,scr]=await Promise.all([rpc("smm_abtests_report",{p_ws:WS}),rpc("smm_openers_list",{p_ws:WS}),rpc("smm_style",{p_ws:WS}),rpc("smm_script_get",{p_ws:WS})]);V.ab=ab;V.op=op;V.sty=sty;V.scr=scr}
      else if(t==="content"){V.ct=await rpc("smm_content_list",{p_ws:WS})}
      else if(t==="automations"){await loadOnb()}
      else if(t==="leads"){V.leads=await rpc("smm_lead_list",{p_ws:WS,p_filter:V.filter||{},p_limit:200,p_offset:0})}
      else if(t==="drafts"){V.drafts=await rpc("smm_draft_list",{p_ws:WS,p_status:V.dstatus||"pending"})}
      else if(t==="ab"){V.ab=await rpc("smm_abtests_report",{p_ws:WS})}
      else if(t==="analysis"){V.an=await rpc("smm_analysis",{p_ws:WS,p_days:+(V.days||60)})}
      else if(t==="log"){V.log=await rpc("smm_log_list",{p_ws:WS,p_kinds:V.lkind?[V.lkind]:null,p_limit:300})}
      else if(t==="corpus"){const [l,sy]=await Promise.all([rpc("smm_snapshot_list",{p_ws:WS}),rpc("smm_sync_list",{p_ws:WS})]);V.snaps=l;V.sync=sy;
        const first=((l&&l.snapshots)||[])[0],id=V.snapId&&((l&&l.snapshots)||[]).some(x=>x.id===V.snapId)?V.snapId:first&&first.id;
        if(id&&!(V.snap&&V.snap.snapshot&&V.snap.snapshot.id===id)){V.snapId=id;V.snap=await rpc("smm_snapshot_get",{p_ws:WS,p_id:id})}
        if(V.cmpId&&!(V.cmp&&V.cmp.snapshot&&V.cmp.snapshot.id===V.cmpId))V.cmp=await rpc("smm_snapshot_get",{p_ws:WS,p_id:V.cmpId})}
      else if(t==="accounts"||t==="import"){const own=t==="accounts"&&B&&B.admin&&wsKind()==="owner",[sy,al]=await Promise.all([rpc("smm_sync_list",{p_ws:WS}),own?rpc("smm_access_list",{}):null]);V.sync=sy;if(al)V.acl=al}
    }catch(e){console.error("lc122",e)}
    if(my===busy&&t===tab)paint();
  }

  const wsKind=()=>((S&&S.workspace)||{}).kind||"";
  /* ---------------- 9.130.0 (LC184): the log-in, who has the tool, who may look in ---------------- */
  function gateHTML(){
    const m=mail();
    if(!m)return'<section class="lc122-card lc122-login" data-lc122-gate="in"><h1>Log in to your workspace</h1><p>Your messages, comments, videos and numbers of Instagram, YouTube and TikTok in one place.</p>'
      +'<button type="button" class="btn btn-primary lc39-google" data-lc39-google>Continue with Google</button>'
      +'<p class="small muted lc122-or">or with an e-mail address and password</p>'
      +'<form data-lc122-login class="lc122-form"><label>E-mail address<input name="email" type="email" autocomplete="username" required maxlength="200"></label><label>Password<input name="password" type="password" autocomplete="current-password" required maxlength="200"></label>'
      +'<div class="btn-row"><button class="btn btn-ghost" type="submit">Log in</button></div><p class="small" data-lc122-loginmsg aria-live="polite"></p></form>'
      +'<p class="small muted">No workspace yet? <a href="/creators">See what it does and ask for one</a>.</p></section>';
    if(!B)return'<section class="lc122-card lc122-login" data-lc122-gate="wait"><p class="muted">One moment…</p></section>';
    if(B.ok===false)return'<section class="lc122-card lc122-login" data-lc122-gate="err"><p class="lc122-err">'+E(why(B))+"</p></section>";
    return'<section class="lc122-card lc122-login" data-lc122-gate="none"><h1>No workspace on this address</h1><p>You are signed in as <b>'+E(m)+'</b>. This address has no workspace yet, or its access was stopped.</p>'
      +'<div class="btn-row"><a class="btn btn-primary" href="/creators">Ask for a workspace</a><a class="btn btn-ghost" href="#account">Sign in with another address</a></div></section>';
  }
  const invite=p=>"Hi"+(p.name?" "+String(p.name).split(" ")[0]:"")+", your workspace is ready.\n\n1. Open "+APP_URL+"app.html#smm\n2. Press Continue with Google and pick "+p.email+"\n3. Go to Settings and connect your Instagram, YouTube and TikTok\n\nOnly you can open it. Questions? Just ask me.";
  function accessHTML(){
    if(!(B&&B.admin&&wsKind()==="owner"))return"";
    const L=(V.acl&&V.acl.people)||[],st=p=>!p.active?'<span class="lc122-err">access is off</span>':p.open?'<span class="lc122-ok">workspace open</span>'+(p.accounts&&p.accounts.length?" · "+E(p.accounts.map(a=>({instagram:"Instagram",tiktok:"TikTok",youtube:"YouTube",facebook:"Facebook"}[a]||a)).join(", ")):" · nothing connected yet"):p.signed_up?"signed in, has not opened it yet":"has not signed in yet";
    return'<section class="lc122-card" data-lc122-acl><h2>'+ic("handshake")+' Give this tool to a partner</h2><p class="small muted">Your partner gets an own workspace, with own accounts, leads and videos. You do not see what is in it, unless your partner lets you in. The people of Business partners have it by themselves.</p>'
      +'<form data-lc122-aclform class="lc122-form"><div class="lc122-grid"><label>Name<input name="name" maxlength="80" placeholder="Chess club Ostend"></label><label>E-mail address they sign in with<input name="email" type="email" required maxlength="200" placeholder="name@gmail.com"></label></div><div class="btn-row"><button class="btn btn-primary btn-sm" type="submit">Give access</button></div></form>'
      +(V.acl&&V.acl.ok===false?'<p class="lc122-err small">'+E(why(V.acl))+"</p>":L.length?L.map((p,i)=>'<div class="lc122-acc" data-lc122-aclrow="'+E(p.email)+'"><div><b>'+E(p.name||p.email)+"</b><small>"+(p.name?E(p.email)+" · ":"")+st(p)+(p.lets_you_in?" · lets you in":"")+"</small></div>"
          +'<div class="btn-row">'+(p.active?'<button type="button" class="btn btn-ghost btn-sm" data-lc122-aclcopy="'+i+'">'+ic("copy")+' Copy the invite</button><button type="button" class="btn btn-quiet btn-sm" data-lc122-aclstop="'+E(p.email)+'">Stop</button>':'<button type="button" class="btn btn-ghost btn-sm" data-lc122-aclon="'+E(p.email)+'">Switch on again</button>')+"</div></div>").join(""):V.acl?'<p class="small muted">Nobody yet.</p>':"")+"</section>";
  }
  function supportHTML(){
    if(!B||B.admin||wsKind()==="owner"||!canOwn())return"";
    const on=!!(((S&&S.workspace)||{}).settings||{}).support_access;
    return'<section class="lc122-card" data-lc122-support><h2>'+ic("lock")+' Who can open this workspace</h2><p class="small">'+(on?"You, and Lanckriet Chess to help you.":"Only you.")+'</p><label class="lc122-sw"><input type="checkbox" data-lc122-supportsw'+(on?" checked":"")+"> Let Lanckriet Chess look in to help me</label><p class=\"small muted\">Switch it off again when the question is solved.</p></section>";
  }

  /* ---------------- HTML ---------------- */
  const card=(label,value,sub,cls)=>'<div class="lc122-kc '+(cls||"")+'"><small>'+E(label)+"</small><b>"+value+"</b>"+(sub?"<span>"+sub+"</span>":"")+"</div>";
  /* 9.103.0: 15 tabs in 6 groups (the old tab ids stay, so links and bookmarks keep working): the group row first, then its sub-tabs */
  const GROUPS=[["g-inbox","comments","Inbox",["inbox","drafts"]],["g-out","paper-plane","Outreach",["queue","bulk","leads"]],["g-play","route","Playbook",["playbook","ab","corpus"]],
    ["g-grow","chart-line","Growth",["overview","analysis"]],["g-content","film","Content",["content"]],["g-set","gear","Settings",["accounts","automations","import","log"]]];
  const groupOf=t=>(GROUPS.filter(g=>g[3].indexOf(t)>=0)[0]||GROUPS[0]);
  const TABS=[["inbox","comments","Inbox"],["queue","list-check","Outbound queue"],["bulk","paper-plane","Bulk update"],["overview","chart-line","Overview"],["playbook","route","Playbook"],["content","film","Content"],["leads","users","Leads"],["drafts","pen-to-square","Drafts"],["automations","bolt","Automations"],["ab","flask","A/B tests"],["corpus","brain","DM Corpus"],["analysis","magnifying-glass-chart","Analysis"],["accounts","plug","Accounts & AI"],["log","clock-rotate-left","Activity"],["import","file-import","Import"]];
  function head(){
    const list=(B&&B.workspaces)||[],c=(S&&S.counts)||{};
    return'<header class="lc122-top"><div><p class="lc122-k">Business</p><h1>'+ic("comments")+' Social Media Manager</h1><p class="muted small">DMs, comments and leads in one pipeline. Tokens and AI keys stay on the server.</p></div>'
      +'<div class="lc122-topact">'+(canEdit()?'<button type="button" class="btn btn-primary btn-sm" data-lc122-syncall>'+ic("rotate")+" Update & Sync All Channels</button>":"")+'<small class="muted" data-lc122-syncallmsg>'+E(V.syncall||"")+"</small></div>"
      +(list.length>1?'<label class="lc122-ws">Workspace<select data-lc122-ws>'+list.map(w=>'<option value="'+E(w.id)+'"'+(w.id===WS?" selected":"")+">"+E(w.name)+(w.kind==="owner"?" (yours)":"")+"</option>").join("")+"</select></label>":"")
      +"</header>"
      +navHTML();
  }
  function badge(id){const c=(S&&S.counts)||{};
    return id==="inbox"&&V.ib&&V.ib.counts&&V.ib.counts.unread?'<em>'+nf(V.ib.counts.unread)+"</em>":id==="queue"&&V.q&&V.q.totals&&V.q.totals.open?'<em>'+nf(V.q.totals.open)+"</em>":id==="drafts"&&c.drafts?'<em>'+nf(c.drafts)+"</em>":id==="leads"&&c.pinned?'<em class="is-pin">'+nf(c.pinned)+"</em>":""}
  function navHTML(){
    const g=groupOf(tab);
    return'<nav class="lc122-groups" role="tablist" aria-label="Sections">'+GROUPS.map(x=>'<button type="button" role="tab" data-lc122-group="'+x[0]+'" data-lc122-tab="'+x[3][0]+'" aria-selected="'+(x===g)+'">'+ic(x[1])+"<span>"+E(x[2])+"</span>"+x[3].map(badge).join("")+"</button>").join("")+"</nav>"
      +'<nav class="lc122-tabs" role="tablist" aria-label="'+E(g[2])+'">'+TABS.map(t=>'<button type="button" role="tab" data-lc122-tab="'+t[0]+'" aria-selected="'+(tab===t[0])+'"'+(g[3].indexOf(t[0])<0||g[3].length<2?' hidden':"")+">"+ic(t[1])+"<span>"+E(t[2])+"</span>"+badge(t[0])+"</button>").join("")+"</nav>";
  }
  function testBanner(){
    const a=(S&&S.automations)||{},on=Object.keys(a).filter(k=>a[k].enabled&&!a[k].live&&(k==="comment_reply"||k==="dm_opener"));
    return on.length?'<p class="lc122-note">'+ic("flask")+" Test mode: "+on.map(k=>E((AUTO.find(x=>x[0]===k)||[k,k])[1])).join(", ")+' write drafts and "would send" lines only. Switch to Live in Automations when the drafts look right.</p>':"";
  }
  function overviewHTML(){
    const k=(V.kpi&&V.kpi.kpi)||{},sel=V.tf||lsGet("lc122-tf","30");
    if(!V.kpi)return'<p class="muted">Loading…</p>';
    if(V.kpi.ok===false)return'<p class="lc122-err">'+E(why(V.kpi))+"</p>";
    const st=k.active_by_stage||{},maxSt=Math.max(1,...workN().map(n=>+st[n]||0));
    let h='<div class="lc122-bar"><label>Time frame<select data-lc122-tf>'+[["7","Last 7 days"],["30","Last 30 days"],["90","Last 90 days"],["365","Last year"],["week","This week"],["month","This month"]].map(o=>'<option value="'+o[0]+'"'+(sel===o[0]?" selected":"")+">"+o[1]+"</option>").join("")+"</select></label>"
      +'<button type="button" class="btn btn-ghost btn-sm" data-lc122-refresh>'+ic("rotate")+" Refresh</button></div>"+testBanner();
    /* 9.101.0: the Growth dashboard (LC137): reels, outreach, the funnel and its biggest drop, Pro pace, books, A/B, the import log, goals */
    h+='<div data-lc137="full" data-head="0" data-ws="'+E(WS)+'" data-days="'+E(sel)+'"'+(canEdit()?' data-edit="1"':"")+"></div>";
    h+='<div class="lc122-kpis">'+card("Follow-ups","<span>"+nf(k.followups_pending)+" pending</span>",nf(k.followups_sent)+" sent · "+nf(k.pinned)+" pinned",k.followups_pending?"is-warn":"")
      +card("Response time",mins(k.response_minutes),"median, their message → your reply")+card("Pipeline velocity",k.velocity_days==null?"–":k.velocity_days+" d","opener → won")+card("Stalled",nf(k.stalled))+"</div>"+analyzeBar(true);
    const rules=diagnose(V.an||{});
    h+='<div class="lc122-two"><section class="lc122-card"><h2>Where leads drop</h2>'+(rules.length?rulesHTML(rules):'<p class="muted small">Needs a few leads that moved past their step timer.</p>')+"</section>"
      +'<section class="lc122-card"><h2>Content that brings leads</h2>'+((k.top_topics||[]).length?'<table class="lc122-tbl"><tr><th>Post / keyword</th><th>Leads</th><th>Replied</th><th>Won</th></tr>'+k.top_topics.map(x=>"<tr><td>"+E(String(x.topic||"").slice(0,48))+"</td><td>"+nf(x.leads)+"</td><td>"+nf(x.replied)+"</td><td>"+nf(x.won)+"</td></tr>").join("")+"</table>":'<p class="muted small">No leads in this time frame.</p>')+"</section></div>";
    h+='<div class="lc122-two"><section class="lc122-card"><h2>Active leads by step</h2>'+workN().map(n=>'<div class="lc122-st"><span>'+n+". "+E(stepName(n))+'</span><i style="width:'+Math.round(100*(+st[n]||0)/maxSt)+'%"></i><b>'+nf(st[n]||0)+"</b></div>").join("")+"</section>"
      +'<section class="lc122-card"><h2>Last 24 hours</h2>'+digestHTML((V.log&&V.log.digest)||{})+((V.log&&V.log.log)||[]).slice(0,8).map(logRow).join("")+"</section></div>";
    return h;
  }
  const stepName=n=>{const s=((S&&S.stages)||[]).find(x=>x.n===n);return s?s.name:STEPN[n]};
  /* 9.91.0: the workspace's own steps (1 = opener ... last = the closing step) */
  const stgs=()=>((S&&S.stages)||[]).slice().sort((a,b)=>a.n-b.n);
  const finalN=()=>{const s=stgs();return s.length?s[s.length-1].n:6};
  const workN=()=>{const a=[];for(let i=1;i<finalN();i++)a.push(i);return a};
  const allN=()=>{const a=[];for(let i=0;i<=finalN();i++)a.push(i);return a};
  function rulesHTML(rules){
    return'<ul class="lc122-rules">'+rules.map(r=>"<li>"+(r.kind==="drop"?ic("arrow-trend-down")+" <b>Step "+r.stage+" ("+E(r.name)+")</b> loses "+r.drop+"% of the leads that reached it. Rework that message first."
      :r.kind==="objection"?ic("comment-slash")+" Most common objection: <b>"+E(r.objection)+"</b> ("+nf(r.leads)+" leads"+(r.stage?", mostly at step "+r.stage:"")+"). Answer it in the script before they raise it."
      :ic("filter")+" <b>"+E(SRC[r.best]||r.best)+"</b> replies "+r.best_rate+"%, <b>"+E(SRC[r.worst]||r.worst)+"</b> "+r.worst_rate+"%. Put more effort into the first.")+"</li>").join("")+"</ul>";
  }
  const LOGK={trigger:"Trigger",stage:"Step",pin:"Pinned",draft:"Draft",sent:"Sent",would_send:"Would send (test)",skipped_dup:"Skipped: duplicate",skipped_cap:"Skipped: cap",skipped_window:"Skipped: window",skipped_guard:"Skipped: off",tag:"Tag",sync:"Sync",ai:"AI",error:"Error",setting:"Setting",analysis:"Analysis",ab:"A/B"};
  const digestHTML=d=>'<div class="lc122-chips">'+Object.keys(d).sort((a,b)=>d[b]-d[a]).map(k=>'<span class="lc122-chip k-'+E(k)+'">'+E(LOGK[k]||k)+" "+nf(d[k])+"</span>").join("")+(Object.keys(d).length?"":'<span class="muted small">Nothing happened.</span>')+"</div>";
  const logRow=g=>'<div class="lc122-log k-'+E(g.kind)+'"><small>'+E(ago(g.at))+" · "+E(LOGK[g.kind]||g.kind)+(g.handle?' · <a href="#" data-lc122-lead="'+E(g.lead)+'">@'+E(g.handle)+"</a>":"")+"</small><span>"+E(g.detail)+"</span></div>";

  /* 9.100.0: an Instagram / Messenger lead row gets "App link" beside it (one click: message + personal link copied) */
  function onbWrap(l,row){
    if(!onbOwn()||!canEdit()||(l.platform!=="instagram"&&l.platform!=="facebook"))return row;
    return'<div class="lc122-onbwrap lc122-onbhost">'+row+'<button type="button" class="btn btn-ghost btn-sm lc122-onbbtn" data-lc122-onblead="'+E(l.id)+'" data-mode="msg" title="Copy a message with their personal app link">'+ic("link")+" App link</button></div>";
  }
  function leadsHTML(){
    const f=V.filter||{},L=(V.leads&&V.leads.leads)||[];
    let h='<form class="lc122-bar" data-lc122-filter><input name="q" placeholder="Search @name or notes" value="'+E(f.q||"")+'">'
      +'<select name="stage"><option value="">Every step</option>'+allN().map(n=>'<option value="'+n+'"'+(String(f.stage)===String(n)?" selected":"")+">"+(n?n+". "+E(stepName(n)):"0. New")+"</option>").join("")+"</select>"
      +'<select name="source"><option value="">Every source</option>'+Object.keys(SRC).map(s=>'<option value="'+s+'"'+(f.source===s?" selected":"")+">"+SRC[s]+"</option>").join("")+"</select>"
      +'<select name="intent"><option value="">Every intent</option>'+["roadmap","coaching","book","b2b","price"].map(s=>'<option'+(f.intent===s?" selected":"")+">"+s+"</option>").join("")+"</select>"
      +'<label class="lc122-ck"><input type="checkbox" name="pinned"'+(f.pinned?" checked":"")+"> Pinned</label>"
      +'<label class="lc122-ck"><input type="checkbox" name="active"'+(f.active?" checked":"")+"> Active</label>"
      +'<button class="btn btn-ghost btn-sm" type="submit">'+ic("filter")+" Filter</button>"+(canEdit()?'<button class="btn btn-primary btn-sm" type="button" data-lc122-newlead>'+ic("user-plus")+" Add lead</button>":"")+"</form>";
    if(!V.leads)return h+'<p class="muted">Loading…</p>';
    if(V.leads.ok===false)return h+'<p class="lc122-err">'+E(why(V.leads))+"</p>";
    if(!L.length)return h+'<div class="lc122-empty"><p class="muted">No leads here yet. They come from comments and DMs (Instagram connected), the Import tab or "Add lead".</p><div class="btn-row"><button type="button" class="btn btn-ghost btn-sm" data-lc122-tab="accounts">Connect Instagram</button><button type="button" class="btn btn-quiet btn-sm" data-lc122-tab="import">Import an export</button></div></div>';
    return h+'<div class="lc122-leads">'+L.map(l=>onbWrap(l,'<button type="button" class="lc122-lead'+(l.pinned?" is-pin":"")+'" data-lc122-lead="'+E(l.id)+'"><span class="lc122-who">'+(l.pinned?ic("thumbtack")+" ":"")+"<b>@"+E(l.handle||"unknown")+"</b>"+(l.display_name?" <small>"+E(l.display_name)+"</small>":"")+"</span>"
      +'<span class="lc122-stg s'+(+l.stage)+'">'+(l.outcome?E(l.outcome):(+l.stage?l.stage+". "+E(stepName(+l.stage)):"New"))+"</span>"
      +'<small class="lc122-meta">'+E(SRC[l.source]||l.source)+(l.source_topic?" · "+E(l.source_topic):"")+((l.intents||[]).length?" · "+l.intents.map(E).join(", "):"")+((l.tags||[]).length?" · #"+l.tags.map(E).join(" #"):"")+"</small>"
      +'<small class="lc122-last">'+(l.last_text?(l.last_dir==="in"?"↙ ":"↗ ")+E(l.last_text):"No messages yet")+" · "+E(ago(l.updated_at))+(+l.drafts?' · <em>'+nf(l.drafts)+" draft"+(+l.drafts>1?"s":"")+"</em>":"")+(l.pinned_reason?' · <em class="is-pin">'+E(l.pinned_reason)+"</em>":"")+"</small></button>")).join("")+"</div>";
  }
  function draftHTML(d,lead){
    lead=lead||d.lead||{};const ai=S&&S.ai&&S.ai.has_key;
    return'<div class="lc122-draft" data-lc122-draft="'+E(d.id)+'" data-lc122-handle="'+E(lead.handle||"")+'" data-lc122-plat="'+E(lead.platform||"instagram")+'">'
      +'<small>'+E((d.kind||"").replace("_"," "))+(d.variant?" · variant "+E(d.variant):"")+(d.reason?" · "+E(d.reason):"")+(lead.handle&&d.lead?' · <a href="#" data-lc122-lead="'+E(lead.id)+'">@'+E(lead.handle)+"</a>"+(lead.stage?" (step "+E(lead.stage)+")":""):"")+" · "+E(ago(d.created_at))+"</small>"
      +'<textarea rows="3" maxlength="1000"'+(canEdit()?"":" readonly")+">"+E(d.body)+"</textarea>"
      +(canEdit()&&d.status==="pending"?'<div class="btn-row"><button type="button" class="btn btn-primary btn-sm" data-lc122-send>'+ic("paper-plane")+" Send</button>"
        +'<button type="button" class="btn btn-ghost btn-sm" data-lc122-copy>'+ic("copy")+" Copy & open</button>"
        +'<button type="button" class="btn btn-ghost btn-sm" data-lc122-sent>'+ic("check")+" I sent it</button>"
        +(ai?'<button type="button" class="btn btn-quiet btn-sm" data-lc122-rephrase>'+ic("wand-magic-sparkles")+" Rephrase</button>":"")
        +'<button type="button" class="btn btn-quiet btn-sm" data-lc122-discard>Discard</button></div>':"")+"</div>";
  }
  function draftsHTML(){
    const st=V.dstatus||"pending",L=(V.drafts&&V.drafts.drafts)||[];
    let h='<div class="lc122-bar"><select data-lc122-dstatus>'+[["pending","To send"],["sent","Sent"],["discarded","Discarded"]].map(o=>'<option value="'+o[0]+'"'+(st===o[0]?" selected":"")+">"+o[1]+"</option>").join("")+'</select><p class="small muted">Send uses the Instagram API when Instagram allows it (they wrote you in the last 24 hours, or 7 days for a person-written reply). Otherwise: Copy & open, send it in Instagram, then "I sent it".</p></div>'+testBanner();
    if(!V.drafts)return h+'<p class="muted">Loading…</p>';
    if(V.drafts.ok===false)return h+'<p class="lc122-err">'+E(why(V.drafts))+"</p>";
    return h+(L.length?L.map(d=>draftHTML(d)).join(""):'<div class="lc122-empty"><p class="muted">No drafts waiting. Drafts appear when a lead answers, an opener is due or a follow-up timer runs out.</p><div class="btn-row"><button type="button" class="btn btn-ghost btn-sm" data-lc122-tab="queue">Open the outbound queue</button><button type="button" class="btn btn-quiet btn-sm" data-lc122-tab="inbox">Open the inbox</button></div></div>');
  }
  const lines=a=>(a||[]).join("\n"),csv=a=>(a||[]).join(", ");
  /* ================= 9.100.0 LC136: Onboarding & DM Links ================= */
  const APP_URL=(typeof window!=="undefined"&&window.__lcSite||"https://lanckrietchess.com")+"/";
  const ONB_SRC=[["tiktok","TikTok"],["instagram","Instagram (bio, story)"],["messenger","Facebook / Messenger"],["youtube","YouTube"],["bio","Link in bio"]];
  const onbSlug=x=>String(x||"").toLowerCase().replace(/[^a-z0-9_-]/g,"").slice(0,24)||"direct";
  const onbOwn=()=>!!(S&&S.workspace&&S.workspace.kind==="owner");
  const generalUrl=src=>{const st=wsSet();if(!onbOwn()&&st.app_link)return st.app_link;return APP_URL+"?start=dm-onboarding&source="+onbSlug(src)+(/^[ab]$/.test(V.onbV||"")?"&v="+V.onbV:"")};
  const onbTpl=()=>{const st=wsSet();return{p:st.onboard_msg||"Here is your personal link, {first_name}: {link} It opens your last lost game with my review straight away, and our chat comes along into the app.",
    g:st.onboard_general_msg||"Here you go: {link} It finds your last lost game and shows you the moment it went wrong, with my review."}};
  const generalMsg=src=>{const u=generalUrl(src),m=onbTpl().g.replace(/\{first_name\},?\s?/g,"").replace(/\{link\}/g,u);return m.indexOf(u)<0?m+" "+u:m};
  async function loadOnb(){
    const [st,ib]=await Promise.all([rpc("smm_onboard_stats",{p_ws:WS,p_days:30}),onbOwn()?rpc("smm_inbox",{p_ws:WS,p_filter:{view:"all",q:V.onbQ||""},p_limit:80}):Promise.resolve(null)]);
    V.onbStats=st;V.onbLeads=ib;
  }
  const onbPlat=p=>p==="facebook"?"Messenger":p==="tiktok"?"TikTok":"Instagram";
  function onbMadeHTML(id){
    const r=(V.onbMade||{})[id];if(!r)return"";
    if(r.ok===false)return'<p class="lc122-err small">'+E(why(r))+"</p>";
    return'<p class="lc122-onbmade small"><input readonly value="'+E(r.url)+'" aria-label="The link" data-lc122-onbsel> '+(r.kind==="personal"?nf(r.messages||0)+" chat message"+((+r.messages||0)===1?"":"s")+" come along"+(r.username?" · review of "+E(r.username)+" starts at once":" · they type their chess name in the app")+(r.claimed?" · signed in":r.opened?" · opened":r.expires_at?" · valid until "+E(new Date(r.expires_at).toLocaleDateString("en-GB",{day:"numeric",month:"short"})):""):"TikTok has no chat to bring along: the general link")+"</p>";
  }
  function onbHTML(){
    const own=onbOwn(),src=V.onbSrc||"tiktok",known=ONB_SRC.some(x=>x[0]===src),url=generalUrl(src),T=onbTpl();
    const gs=(V.onbStats&&V.onbStats.general)||[],ps=(V.onbStats&&V.onbStats.personal)||{},g=gs.find(x=>x.source===onbSlug(src));
    const L=((V.onbLeads&&V.onbLeads.leads)||[]).filter(l=>l.platform==="instagram"||l.platform==="facebook").slice(0,30);
    let h='<section class="lc122-card lc122-onb" data-lc122-onbcard><h3>'+ic("link")+(own?" All Links &amp; Checkout Hub</h3>":" Onboarding &amp; DM Links</h3>")+(own&&typeof LC203!=="undefined"?LC203.hubHTML():"")+(own&&typeof LC185!=="undefined"?LC185.hubHTML():"")+(own&&typeof LC187!=="undefined"?LC187.hubHTML():"")+(own&&typeof LC155!=="undefined"?LC155.hubHTML()+'<h4>Onboarding links</h4>':"")
      +'<div class="lc122-onbpart"><h4>A. General DM onboarding link</h4><p class="small muted">For TikTok and every other outreach. Whoever taps it lands in the app in a DM with you: Kyenzo\'s welcome, their Chess.com / Lichess username (one question), the TrimBot review of their last lost game, then the Pro tour. Every new person becomes a lead here once they give their chess name.</p>'
      +'<div class="lc122-onbrow2"><label class="small">Source <select data-lc122-onbsrc>'+ONB_SRC.map(x=>'<option value="'+x[0]+'"'+(x[0]===src?" selected":"")+">"+E(x[1])+"</option>").join("")+'<option value="other"'+(known?"":" selected")+">Other…</option></select></label>"
      +(known?"":'<label class="small">Name <input data-lc122-onbother value="'+E(src)+'" maxlength="24" placeholder="e.g. youtube-shorts"></label>')
      +(own?'<label class="small" title="Post two versions of the link (e.g. two bios or two reels) and compare them on the Growth dashboard">A/B <select data-lc122-onbv><option value="">No variant</option><option value="a"'+(V.onbV==="a"?" selected":"")+'>Variant A</option><option value="b"'+(V.onbV==="b"?" selected":"")+">Variant B</option></select></label>":"")+"</div>"
      +'<input class="lc122-onburl" readonly value="'+E(url)+'" data-lc122-onburl aria-label="General link">'
      +'<div class="btn-row"><button type="button" class="btn btn-primary btn-sm" data-lc122-onbcopy="link">'+ic("copy")+' Copy general link</button><button type="button" class="btn btn-ghost btn-sm" data-lc122-onbcopy="msg">'+ic("comment")+" Copy message + link</button></div>"
      +(own?'<p class="small muted">Last 30 days via '+E(onbSlug(src))+": "+(g?nf(g.sessions)+" opened · "+nf(g.named)+" gave their chess name · "+nf(g.tour)+" finished the tour · "+nf(g.signed_in)+" signed in":"nobody yet")+(gs.length>1?" · all sources: "+gs.map(x=>E(x.source)+" "+nf(x.sessions)).join(", "):"")+"</p>":"")+"</div>";
    h+='<div class="lc122-onbpart"><h4>B. Personal lead link (Instagram &amp; Messenger)</h4>';
    if(!own)h+='<p class="small muted">Personal links bring the chat into the Lanckriet Chess app, so they exist in the Lanckriet Chess workspace only. Use your general link above.</p></div>';
    else{
      h+='<p class="small muted">One click per lead: a link that brings your Instagram or Messenger chat with them into the app\'s DM, starts the review of their last lost game and puts the Pro tour ready. The button "App link" is also on every Instagram / Messenger lead in the Inbox and the Leads tab. Each link is personal: only for this lead, a code instead of their id, valid 60 days until opened.</p>'
        +(ps.made!=null?'<p class="small">Last 30 days: '+nf(ps.made)+" personal links · "+nf(ps.opened)+" opened · "+nf(ps.signed_in)+" signed in · "+nf(ps.tour)+" finished the tour</p>":"")
        +'<form class="lc122-bar" data-lc122-onbq><input name="q" placeholder="Search a lead (@name)" value="'+E(V.onbQ||"")+'"><button class="btn btn-ghost btn-sm" type="submit">'+ic("magnifying-glass")+" Search</button></form>";
      if(!V.onbLeads)h+='<p class="muted small">Loading…</p>';
      else if(V.onbLeads.ok===false)h+='<p class="lc122-err">'+E(why(V.onbLeads))+"</p>";
      else if(!L.length)h+='<p class="muted small">No Instagram or Messenger leads'+(V.onbQ?" for that search":"")+" yet.</p>";
      else h+='<div class="lc122-onblist">'+L.map(l=>'<div class="lc122-onbli" data-lc122-onbli="'+E(l.id)+'"><span><b>@'+E(l.handle||l.display_name||"lead")+"</b> <small>"+E(onbPlat(l.platform))+(l.display_name&&l.handle?" · "+E(l.display_name):"")+"</small></span>"
        +(canEdit()?'<span class="btn-row"><button type="button" class="btn btn-primary btn-sm" data-lc122-onblead="'+E(l.id)+'" data-mode="msg">'+ic("copy")+' Copy message + link</button><button type="button" class="btn btn-ghost btn-sm" data-lc122-onblead="'+E(l.id)+'" data-mode="link">Link only</button></span>':"")
        +onbMadeHTML(l.id)+"</div>").join("")+"</div>";
      h+="</div>";
    }
    if(canEdit())h+='<details class="lc122-det"><summary class="small">'+ic("pen")+' The messages that go with the links</summary><form class="lc122-mini lc122-onbtpl" data-lc122-onbtpl><label class="small">Personal link ({first_name}, {link})<textarea name="p" rows="2" maxlength="600">'+E(T.p)+'</textarea></label><label class="small">General link ({link})<textarea name="g" rows="2" maxlength="600">'+E(T.g)+'</textarea></label><button class="btn btn-ghost btn-sm" type="submit">Save</button></form></details>';
    return h+"</section>";
  }
  /* one click: make (or reuse) the lead's link and copy it, with the message or alone */
  async function onbLead(id,mode,btn){
    if(btn)btn.disabled=true;
    try{
      const r=await rpc("smm_onboard_link",{p_ws:WS,p_lead:id});
      V.onbMade=V.onbMade||{};V.onbMade[id]=r;
      if(!r||r.ok===false){say(why(r||{}),"bad");return r}
      const txt=mode==="link"?r.url:r.message;let ok=false;try{ok=await copyText(txt)}catch(x){}
      const c=btn&&btn.closest("[data-lc122-chat]"),ta=c&&Q("[data-lc122-compose] textarea",c);
      if(ta&&mode!=="link"&&!ta.value.trim())ta.value=r.message;
      say((ok?"Copied":"Ready")+(mode==="link"?": the link":": message + link")+(r.kind==="personal"?" for @"+(r.handle||"lead")+" ("+(r.platform==="messenger"?"Messenger":"Instagram")+", "+nf(r.messages||0)+" chat messages come along)":" (general link)")+(ok?". Paste it in the chat.":". Copy it from the box."),"good");
      const li=Q('[data-lc122-onbli="'+id+'"]');if(li){const old=Q(".lc122-onbmade,.lc122-err",li);if(old)old.remove();li.insertAdjacentHTML("beforeend",onbMadeHTML(id))}
      else{const hd=btn&&btn.closest(".lc122-onbhost");if(hd){const old=Q(".lc122-onbmade",hd);if(old)old.remove();hd.insertAdjacentHTML("beforeend",onbMadeHTML(id))}}
      return r;
    }finally{if(btn)btn.disabled=false}
  }
  function autoHTML(){
    const A=(S&&S.automations)||{},w=(S&&S.workspace)||{},s=w.settings||{},acc=((S&&S.accounts)||[]).find(a=>a.platform==="instagram"&&a.status==="connected");
    const ro=canEdit()?"":" disabled";
    let h=onbHTML()+(acc?"":'<p class="lc122-note">'+ic("plug")+" Instagram is not connected for this workspace"+(w.kind==="owner"?" (the owner workspace falls back to the account in My Instagram & TikTok)":"")+". Live automations then only write drafts.</p>")+testBanner();
    h+=AUTO.map(([k,title,help])=>{const a=A[k]||{enabled:false,live:false,config:{}},c=a.config||{};
      let f="";
      if(k==="comment_reply")f='<label>Keywords (comma)<input name="keywords" value="'+E(csv(c.keywords))+'"></label><label class="lc122-ck"><input type="checkbox" name="any_comment"'+(c.any_comment?" checked":"")+"> Every comment (no keyword needed)</label>"
        +'<label class="lc122-ck"><input type="checkbox" name="public_reply"'+(c.public_reply?" checked":"")+'> Public reply under the comment</label><label>Public replies (one per line, picked in turn)<textarea name="public_templates" rows="2">'+E(lines(c.public_templates))+'</textarea></label>'
        +'<label>DM (private reply)<textarea name="dm_template" rows="3">'+E(c.dm_template||"")+"</textarea></label>";
      else if(k==="dm_opener")f='<label>First reply<textarea name="template" rows="3">'+E(c.template||"")+'</textarea></label><label class="lc122-ck"><input type="checkbox" name="only_new_threads"'+(c.only_new_threads!==false?" checked":"")+"> Only in a new conversation</label>";
      else if(k==="follow_draft"||k==="like_draft")f='<label>Draft<textarea name="template" rows="3">'+E(c.template||"")+"</textarea></label>";
      else if(k==="intent_tag")f='<label>Rules (one per line: tag: word, word)<textarea name="rules" rows="5">'+E(Object.keys(c.rules||{}).map(t=>t+": "+csv(c.rules[t])).join("\n"))+"</textarea></label>";
      else if(k==="stall_followup")f='<label>Follow-ups before a lead is stalled<input type="number" min="0" max="6" name="max_followups" value="'+E(c.max_followups==null?2:c.max_followups)+'"></label><p class="small muted">The timer per step is in Steps & timers.</p>';
      if(k==="comment_reply"||k==="dm_opener")f+='<div class="lc122-grid"><label>Cooldown per person (hours)<input type="number" min="1" max="2160" name="cooldown_hours" value="'+E(c.cooldown_hours||72)+'"></label><label>Daily cap<input type="number" min="1" max="1000" name="daily_cap" value="'+E(c.daily_cap||60)+'"></label></div>'
        +'<label class="lc122-ck"><input type="checkbox" name="ai_phrasing"'+(c.ai_phrasing?" checked":"")+"> Let the AI key rephrase each message (5 s, else the template)</label>";
      const live=k!=="follow_draft"&&k!=="like_draft"&&k!=="intent_tag";
      return'<form class="lc122-card lc122-auto" data-lc122-auto="'+k+'"><div class="lc122-h"><h2>'+E(title)+"</h2>"
        +'<label class="lc122-sw"><input type="checkbox" name="enabled"'+(a.enabled?" checked":"")+ro+'><span>'+(a.enabled?"On":"Off")+"</span></label></div>"
        +'<p class="small muted">'+E(help)+"</p>"
        +(live?'<label>Mode<select name="live"'+ro+'><option value="0"'+(a.live?"":" selected")+'>Test: drafts + "would send" lines</option><option value="1"'+(a.live?" selected":"")+">Live: send</option></select></label>":"")
        +'<fieldset'+ro+">"+f+"</fieldset>"+(canEdit()?'<button class="btn btn-primary btn-sm" type="submit">Save</button>':"")+"</form>"}).join("");
    const sr=s.stage_rules||{2:["rating","elo"],3:["goal","holding you back","want to reach"],4:["roadmap","#roadmap"],5:["/buy/","founding","checkout","the plan"]};
    const ob=s.objections||{price:["expensive","price","cost","how much","money"],time:["no time","busy","later","not now"],doubt:["does it work","scam","not sure","think about it"],coach:["already have a coach","my coach"],level:["too low","beginner","too good"]};
    h+='<form class="lc122-card" data-lc122-settings><h2>Workspace</h2><fieldset'+(canOwn()?"":" disabled")+'><div class="lc122-grid"><label>Name<input name="name" maxlength="80" value="'+E(w.name||"")+'"></label>'
      +'<label>{roadmap_link}<input name="roadmap_link" type="url" value="'+E(s.roadmap_link||"")+'"></label><label>{offer_link}<input name="offer_link" type="url" value="'+E(s.offer_link||"")+'"></label>'
      +'<label>Sends per day, all automations<input type="number" min="1" max="2000" name="daily_cap_total" value="'+E(s.daily_cap_total||150)+'"></label><label>Sends per minute (burst guard)<input type="number" min="1" max="60" name="burst_per_minute" value="'+E(s.burst_per_minute||8)+'"></label></div>'
      +'<p class="small muted">Placeholders: {first_name} {handle} {topic} {keyword} {roadmap_link} {offer_link}. Step words: a message you send that contains one of these words moves the lead to that step (never back).</p>'
      +'<label>Step words (one per line: step: word, word)<textarea name="stage_rules" rows="4">'+E(Object.keys(sr).map(n=>n+": "+csv(sr[n])).join("\n"))+"</textarea></label>"
      +'<label>Objection words (one per line: objection: word, word)<textarea name="objections" rows="4">'+E(Object.keys(ob).map(n=>n+": "+csv(ob[n])).join("\n"))+"</textarea></label>"
      +'<label class="lc122-ck"><input type="checkbox" name="human_agent"'+(s.human_agent?" checked":"")+'> Meta approved the Human Agent permission for this app (replies you write yourself, 24 h to 7 days after their last message)</label><p class="small muted">Leave this off until Meta\'s App Review approved Human Agent. Off: after 24 hours a reply goes through Copy & open in Instagram, never through the API.</p>'
      +'</fieldset>'+(canOwn()?'<button class="btn btn-primary btn-sm" type="submit">Save workspace</button>':"")+"</form>";
    return h;
  }
  function stepsHTML(){
    const st=(S&&S.stages)||[],ro=canEdit()?"":" disabled";
    return'<form data-lc122-steps class="lc122-steps"><p class="small muted">When a lead stays silent longer than the step\'s timer after your last message, it is pinned, tagged no_reply and gets the follow-up below as a draft. 0 = no timer.</p>'
      +st.map(s=>'<div class="lc122-card lc122-step" data-n="'+s.n+'"><div class="lc122-grid"><label>Step '+s.n+'<input name="name" maxlength="60" value="'+E(s.name)+'"'+ro+'></label><label>Timer (hours)<input name="timer" type="number" min="0" max="720" step="1" value="'+E(Math.round((+s.timer_minutes||0)/60))+'"'+ro+"></label></div>"
        +(s.n<finalN()?'<label>Script<textarea name="script" rows="2"'+ro+">"+E(s.script)+'</textarea></label><label>Follow-up when silent<textarea name="followup" rows="2"'+ro+">"+E(s.followup)+"</textarea></label>":"")+"</div>").join("")
      +(canEdit()?'<button class="btn btn-primary" type="submit">Save steps</button>':"")+"</form>";
  }
  function abHTML(){
    const T0=(V.ab&&V.ab.tests)||[],T=T0.filter(t=>t.kind!=="challenger"&&t.status!=="done"&&t.status!=="rejected"),st=(V.ab&&V.ab.settings)||{};
    let h=analyzeBar(true);
    if(V.ab&&V.ab.ok!==false)h+='<section class="lc122-card"><div class="lc122-h"><h2>'+ic("chess-king")+' Champion vs Challenger</h2></div><p class="small muted">The proven script is the Champion (A, locked). A Challenger (B) comes from the DM corpus analysis with its hypothesis, and goes live only after your OK. A winner can only be declared when both versions reached the minimum sample.</p>'
      +(canEdit()?'<form class="lc122-bar" data-lc122-abset><label>Leads per version before a winner<input type="number" name="min_n" min="5" max="5000" value="'+E(st.ab_min_n||30)+'"></label><label>Minimum lift<input type="number" name="min_lift" min="0" max="50" step="0.5" value="'+E(st.ab_min_lift==null?5:st.ab_min_lift)+'"> points</label><label class="lc122-ck"><input type="checkbox" name="loop"'+(st.ab_loop===false?"":" checked")+'> After a winner, offer the next challenger</label><button class="btn btn-ghost btn-sm" type="submit">Save</button></form>':"")
      +championPanel(true)+"</section>";
    h+=canEdit()?'<details class="lc122-card lc122-det"'+(T.length?"":" open")+'><summary><b>'+ic("plus")+' New manual A/B test</b></summary><form data-lc122-abnew class="lc122-form"><div class="lc122-grid"><label>Name<input name="name" maxlength="80" placeholder="Opener: question vs offer"></label>'
      +'<label>What<select name="target"><option value="opener">Opener (first message)</option><option value="stage">A step\'s script</option><option value="followup">A step\'s follow-up</option></select></label>'
      +'<label>Step<select name="stage">'+workN().map(n=>'<option value="'+n+'">'+n+". "+E(stepName(n))+"</option>").join("")+'</select></label><label>Share of A<input name="split" type="number" min="10" max="90" value="50"> %</label></div>'
      +'<label>A<textarea name="a_text" rows="3" required></textarea></label><label>B<textarea name="b_text" rows="3" required></textarea></label>'
      +'<p class="small muted">Each lead gets one version for good (by its id). Openers: the automations and the follow / like drafts use it. Steps and follow-ups: the step timer\'s drafts use it. One running test per target and step: a new one pauses the old one.</p><button class="btn btn-primary btn-sm" type="submit">Start the test</button></form></details>':"";
    if(!V.ab)return h+'<p class="muted">Loading…</p>';
    if(V.ab.ok===false)return h+'<p class="lc122-err">'+E(why(V.ab))+"</p>";
    h+=T.length?T.map(t=>{const n=t.numbers||{},A=n.A||{},Bv=n.B||{},v=abJudge(t,st);
      const col=(x,lab,txt)=>'<div class="lc122-abv'+(t.winner===lab?" is-win":"")+'"><b>'+lab+(t.winner===lab?" "+ic("trophy"):"")+'</b><p>'+E(txt)+'</p><table class="lc122-tbl"><tr><td>Sent</td><td>'+nf(x.sent)+"</td></tr><tr><td>Replied</td><td>"+nf(x.replied)+" ("+(pct(x.replied,x.sent)==null?"–":pct(x.replied,x.sent)+"%")+")</td></tr><tr><td>Went further</td><td>"+nf(x.progressed)+" ("+(pct(x.progressed,x.sent)==null?"–":pct(x.progressed,x.sent)+"%")+")</td></tr><tr><td>Stalled</td><td>"+nf(x.stalled)+"</td></tr><tr><td>Won</td><td>"+nf(x.won)+"</td></tr></table></div>";
      return'<section class="lc122-card"><div class="lc122-h"><h2>'+E(t.name||"Test")+"</h2><small>"+E(t.target==="opener"?"Opener":(t.target==="stage"?"Step ":"Follow-up of step ")+t.stage)+" · "+E(t.status)+" · A "+Math.round(100*(+t.split||.5))+"%</small></div>"
        +'<div class="lc122-ab">'+col(A,"A",t.a_text)+col(Bv,"B",t.b_text)+"</div>"
        +'<p class="small">'+(t.status==="done"?"Winner "+E(t.winner)+" is now the template.":v.ready?(v.sure?"<b>"+v.lead+" replies more, and the gap is real</b> (z = "+v.z+").":"No clear winner yet (z = "+v.z+"): keep it running."):"Sample: "+nf(+A.sent||0)+" + "+nf(+Bv.sent||0)+" sent. "+nf(v.need)+" more before the numbers say anything ("+v.minN+" per version)."+(v.lead?" "+v.lead+" leads so far.":""))+"</p>"
        +(canEdit()&&t.status!=="done"?'<div class="btn-row"><button type="button" class="btn btn-ghost btn-sm" data-lc122-win="'+E(t.id)+'|A"'+(v.canDeclare?"":" disabled")+'>Declare A the winner</button><button type="button" class="btn btn-ghost btn-sm" data-lc122-win="'+E(t.id)+'|B"'+(v.canDeclare?"":" disabled")+'>Declare B the winner</button><button type="button" class="btn btn-quiet btn-sm" data-lc122-abst="'+E(t.id)+"|"+(t.status==="running"?"paused":"running")+'">'+(t.status==="running"?"Pause":"Resume")+"</button></div>":"")+"</section>"}).join(""):'<p class="muted small">No manual tests running.</p>';
    h+='<section class="lc122-card"><h2>'+ic("clock-rotate-left")+" A/B history</h2>"+historyHTML()+"</section>";
    return h;
  }
  function analysisHTML(){
    const an=V.an,days=V.days||60,ai=S&&S.ai&&S.ai.has_key;
    let h='<div class="lc122-bar"><label>Look back<select data-lc122-days>'+[30,60,90,180,365].map(d=>'<option value="'+d+'"'+(+days===d?" selected":"")+">"+d+" days</option>").join("")+"</select></label>"
      +(canEdit()?'<button type="button" class="btn btn-primary btn-sm" data-lc122-aiana'+(ai?"":" disabled")+'>'+ic("wand-magic-sparkles")+" AI suggestions</button>"+(ai?"":'<small class="muted">Add an AI key in Accounts & AI.</small>'):"")+"</div>";
    if(!an)return h+'<p class="muted">Loading…</p>';
    if(an.ok===false)return h+'<p class="lc122-err">'+E(why(an))+"</p>";
    const f=an.funnel||[],rules=diagnose(an),worst=(rules.find(r=>r.kind==="drop")||{}).stage;
    h+='<section class="lc122-card"><h2>Step by step</h2><table class="lc122-tbl"><tr><th>Step</th><th>Reached</th><th>Went on</th><th>Drop</th><th>Stalled here</th><th>Median reply</th></tr>'
      +f.map(s=>{const d=+s.mature?Math.round(100*(1-(+s.next||0)/(+s.mature))):null;return'<tr'+(s.stage===worst?' class="is-worst"':"")+"><td>"+s.stage+". "+E(s.name)+"</td><td>"+nf(s.reached)+"</td><td>"+nf(s.next)+"</td><td>"+(d==null?"–":d+"%")+(s.stage===worst?" "+ic("triangle-exclamation"):"")+"</td><td>"+nf(s.stalled_here)+"</td><td>"+mins(s.reply_minutes)+"</td></tr>"}).join("")+"</table>"
      +'<p class="small muted">Drop counts only leads that had time: they moved on, ended, or their step timer (at least a day) ran out.</p></section>';
    h+='<section class="lc122-card"><h2>What works, what does not</h2>'+(rules.length?rulesHTML(rules):'<p class="muted small">Not enough leads yet.</p>')+"</section>";
    const ob=an.objections||{},hr=an.reply_hours||{},mx=Math.max(1,...Object.values(hr).map(Number));
    h+='<div class="lc122-two"><section class="lc122-card"><h2>Objections</h2>'+(Object.keys(ob).length?'<table class="lc122-tbl">'+Object.keys(ob).sort((a,b)=>ob[b]-ob[a]).map(k=>"<tr><td>"+E(k)+"</td><td>"+nf(ob[k])+" leads</td><td>"+((an.objection_stage||{})[k]?"step "+E(an.objection_stage[k]):"")+"</td></tr>").join("")+"</table>":'<p class="muted small">None found in their messages.</p>')+"</section>"
      +'<section class="lc122-card"><h2>When they answer</h2><div class="lc122-hours">'+Array.from({length:24},(_,i)=>'<i title="'+i+':00 · '+nf(hr[i]||0)+'" style="height:'+Math.round(100*(+hr[i]||0)/mx)+'%"></i>').join("")+'</div><p class="small muted">0:00 → 23:00 (server time, UTC)</p></section></div>';
    h+='<section class="lc122-card"><h2>By source</h2><table class="lc122-tbl"><tr><th>Source</th><th>Leads</th><th>Replied</th><th>Qualified</th><th>Won</th></tr>'+(an.by_source||[]).map(x=>"<tr><td>"+E(SRC[x.source]||x.source)+"</td><td>"+nf(x.leads)+"</td><td>"+nf(x.replied)+" ("+(pct(x.replied,x.leads)||0)+"%)</td><td>"+nf(x.qualified)+"</td><td>"+nf(x.won)+"</td></tr>").join("")+"</table></section>";
    if(V.aitext)h+='<section class="lc122-card lc122-ai"><h2>'+ic("wand-magic-sparkles")+' AI suggestions</h2><div class="lc122-pre">'+E(V.aitext)+'</div><p class="small muted">Written by your own key from the numbers above and anonymised messages (no names, links, e-mails or phone numbers). Check before you change a script.</p></section>';
    return h;
  }
  function accountsHTML(){
    const A=(S&&S.accounts)||[],ai=(S&&S.ai)||null,w=(S&&S.workspace)||{};
    const acc=p=>A.find(a=>a.platform===p);
    /* 9.130.1: what the login window said stays on the page until it is read (before: a short message, and only for whoever came back to this page) */
    let h=(V.conn?'<p class="lc122-note'+(V.conn.ok?"":" is-bad")+'" data-lc122-conn role="status"><span>'+E(V.conn.t)+'</span> <button type="button" class="btn btn-quiet btn-sm" data-lc122-connx>OK</button></p>':"")+'<section class="lc122-card"><h2>Accounts</h2>';
    const ig=acc("instagram"),noMsg=ig&&ig.status==="connected"&&ig.scopes&&!/manage_messages/.test(ig.scopes);
    h+='<div class="lc122-acc"><div><b>'+ic("camera-retro")+" Instagram</b> "+(ig&&ig.status==="connected"?'<span class="lc122-ok">@'+E(ig.username)+"</span>":ig&&ig.status==="error"?'<span class="lc122-err">error</span>':'<span class="muted">not connected</span>')
      +(ig?"<small>"+(ig.stats&&ig.stats.followers_count!=null?nf(ig.stats.followers_count)+" followers · "+nf(ig.stats.media_count)+" posts · ":"")+"synced "+E(ago(ig.last_sync_at)||"never")+(ig.last_error?' · <span class="lc122-err">'+E(ig.last_error)+"</span>":"")+"</small>":"<small>Comments, DMs, private replies and stats. Needs a professional (Business or Creator) account.</small>")
      +(noMsg?'<small class="lc122-err">Connected without DM permission: Reconnect to allow messages.</small>':"")+metaInfoHTML(ig)+"</div>"
      /* Meta wants the app to say this before the window opens (App Review, business_management) */
      +(canOwn()&&!(ig&&ig.status==="connected")?'<p class="small muted">In Meta\'s window: tick your Facebook Page and the Instagram account linked to it, and allow every permission. Without them your messages cannot come in.</p>':"")
      +'<div class="btn-row">'+(canOwn()?'<button type="button" class="btn '+(ig&&ig.status==="connected"?"btn-ghost":"btn-primary")+' btn-sm" data-lc122-connect="instagram">'+ic("plug")+(ig?" Reconnect":" Connect")+"</button>":"")
      +(ig&&canEdit()?'<button type="button" class="btn btn-ghost btn-sm" data-lc122-sync>'+ic("rotate")+" Sync</button>":"")+(ig&&canEdit()?'<button type="button" class="btn btn-quiet btn-sm" data-lc122-metachk>'+ic("stethoscope")+" Check connection</button>":"")+(ig&&canOwn()?'<button type="button" class="btn btn-quiet btn-sm" data-lc122-disc="instagram">Disconnect</button>':"")+"</div></div>";
    h+=syncCard();
    if(!ig&&w.kind==="owner")h+='<p class="small muted">Until you connect here, the owner workspace uses the Instagram account of My Instagram & TikTok (reconnect it there once so it includes messages).</p>';
    /* 9.91.0: TikTok through TikTok Login Kit: profile and videos; no DM API for this app (EEA) */
    const tt=acc("tiktok"),ttOn=tt&&tt.status==="connected";
    h+='<div class="lc122-acc"><div><b>'+ic("music")+" TikTok</b> "+(ttOn?'<span class="lc122-ok">@'+E(tt.username)+"</span>":tt&&tt.status==="error"?'<span class="lc122-err">error</span>':'<span class="muted">not connected</span>')
      +(ttOn?"<small>"+(tt.stats&&tt.stats.follower_count!=null?nf(tt.stats.follower_count)+" followers · "+nf(tt.stats.video_count)+" videos · ":"")+"synced "+E(ago(tt.last_sync_at)||"never")+(tt.last_error?' · <span class="lc122-err">'+E(tt.last_error)+"</span>":"")+"</small>":"<small>Profile numbers and your videos (views, likes, comments).</small>")
      +'<small class="muted">TikTok DMs: TikTok gives no message API to apps for accounts in the EU. Import your TikTok DMs (Import tab: TikTok data export) and answer them with Copy & open from the Inbox.</small></div>'
      +'<div class="btn-row">'+(canOwn()?'<button type="button" class="btn '+(ttOn?"btn-ghost":"btn-primary")+' btn-sm" data-lc122-connect="tiktok">'+ic("plug")+(tt&&tt.status!=="manual"?" Reconnect":" Connect")+"</button>":"")
      +(ttOn&&canEdit()?'<button type="button" class="btn btn-ghost btn-sm" data-lc122-sync="tiktok">'+ic("rotate")+" Sync</button>":"")+(ttOn&&canOwn()?'<button type="button" class="btn btn-quiet btn-sm" data-lc122-disc="tiktok">Disconnect</button>':"")
      +(canOwn()?'<button type="button" class="btn btn-quiet btn-sm" data-lc122-ttcheck>'+ic("stethoscope")+" Setup check</button>":"")+"</div>"+ttCheckHTML()+"</div>";
    /* 9.97.0: Facebook Page + Messenger come through the same Meta connection as Instagram */
    const igs=ig&&ig.stats||{};
    if(ig&&igs.page_id)h+='<div class="lc122-acc"><div><b>'+ic("facebook-messenger")+" Facebook Page · Messenger</b> "+(ig.status==="connected"&&igs.messenger?'<span class="lc122-ok">'+E(igs.page_name||igs.page_id)+"</span>":ig.status!=="connected"?'<span class="lc122-err">Reconnect needed</span>':'<span class="lc122-err">no Messenger permission</span>')
      +"<small>Same Meta connection as Instagram. Messenger chats come into the Inbox with their history, tags, drafts, personal app links and the bulk update; replies go by API inside Messenger's 24 h window, otherwise Copy & open.</small>"
      +(igs.messenger?"":'<small class="lc122-err">pages_messaging is not granted: add it to the Facebook Login for Business configuration, then Reconnect.</small>')+"</div>"
      +'<div class="btn-row">'+(canEdit()&&igs.messenger&&ig.status==="connected"?'<button type="button" class="btn btn-ghost btn-sm" data-lc122-syncfb>'+ic("rotate")+" Sync Messenger</button>":"")+"</div></div>";
    /* 9.130.0: YouTube through Google's own sign-in: upload and read only (functions/social/youtube.js) */
    const yt=acc("youtube"),ytOn=yt&&yt.status==="connected";
    h+='<div class="lc122-acc"><div><b>'+ic("youtube")+" YouTube</b> "+(ytOn?'<span class="lc122-ok">'+E((yt.stats&&yt.stats.channel_title)||yt.username)+"</span>":yt&&yt.status==="error"?'<span class="lc122-err">error</span>':'<span class="muted">not connected</span>')
      +(ytOn||yt&&yt.status==="error"?"<small>"+(yt.stats&&yt.stats.followers!=null?nf(yt.stats.followers)+" subscribers · "+nf(yt.stats.video_count)+" videos · ":"")+"synced "+E(ago(yt.last_sync_at)||"never")+(yt.last_error?' · <span class="lc122-err">'+E(yt.last_error)+"</span>":"")+"</small>":"<small>Post Shorts and videos, now or at a time, and see your views here.</small>")
      +(ytOn&&!(yt.stats&&yt.stats.public)?"<small>Google has not checked this app yet: your videos and numbers show here, but a video posted from the app stays private.</small>":"")
      +'<small class="muted">By connecting you agree to the <a href="https://www.youtube.com/t/terms" target="_blank" rel="noopener">YouTube Terms of Service</a>. What we keep is in our <a href="/privacy.html" target="_blank" rel="noopener">privacy policy</a> and in <a href="https://policies.google.com/privacy" target="_blank" rel="noopener">Google’s</a>. Stop any time: Disconnect, or in <a href="https://myaccount.google.com/permissions" target="_blank" rel="noopener">your Google account</a>.</small></div>'
      +'<div class="btn-row">'+(canOwn()?'<button type="button" class="btn '+(ytOn?"btn-ghost":"btn-primary")+' btn-sm" data-lc122-connect="youtube">'+ic("plug")+(ytOn||yt&&yt.status==="error"?" Reconnect":" Connect")+"</button>":"")
      +(ytOn&&canEdit()?'<button type="button" class="btn btn-ghost btn-sm" data-lc122-sync="youtube">'+ic("rotate")+" Sync</button>":"")+(ytOn&&canOwn()?'<button type="button" class="btn btn-quiet btn-sm" data-lc122-disc="youtube">Disconnect</button>':"")+"</div></div>";
    ["youtube","facebook"].filter(p=>!(p==="facebook"&&ig&&igs.page_id)&&!(p==="youtube"&&ytOn)).forEach(p=>{const a=acc(p),nm={tiktok:"TikTok",youtube:"YouTube",facebook:"Facebook"}[p];
      h+='<form class="lc122-acc" data-lc122-manual="'+p+'"><div><b>'+E(nm)+'</b> <span class="muted small">manual: no DM API for this app</span><small>'+(a&&a.stats&&a.stats.followers!=null?nf(a.stats.followers)+" followers · updated "+E(ago(a.last_sync_at)):"Enter your numbers to keep them with the rest.")+"</small></div>"
        +(canEdit()?'<div class="lc122-mini"><input name="username" placeholder="@username" value="'+E(a?a.username:"")+'"><input name="followers" type="number" min="0" placeholder="followers" value="'+E(a&&a.stats?a.stats.followers||"":"")+'"><button class="btn btn-ghost btn-sm" type="submit">Save</button></div>':"")+"</form>"});
    h+="</section>";
    h+='<section class="lc122-card"><h2>'+ic("key")+" AI key</h2><p class=\"small muted\">Used on the server only, for rephrasing drafts, the next-message draft and the script analysis. It is stored encrypted (Supabase Vault) and never sent back to any browser: after saving you only see its last 4 characters. It is this workspace's own key, on its own bill.</p>"
      +(ai&&ai.has_key?'<p class="small">Saved: <b>'+E(ai.provider)+"</b> "+E(ai.key_hint)+(ai.model?" · "+E(ai.model):"")+" · "+(ai.validated_at?'<span class="lc122-ok">works ('+E(ago(ai.validated_at))+")</span>":ai.last_error?'<span class="lc122-err">'+E(ai.last_error)+"</span>":"not tested yet")+"</p>":'<p class="small muted">No key saved.</p>')
      +(canOwn()?'<form data-lc122-ai class="lc122-form"><div class="lc122-grid"><label>Provider<select name="provider">'+[["anthropic","Anthropic (Claude)"],["openai","OpenAI"],["gemini","Google Gemini"]].map(o=>'<option value="'+o[0]+'"'+(ai&&ai.provider===o[0]?" selected":"")+">"+o[1]+"</option>").join("")+"</select></label>"
        +'<label>Model (optional)<input name="model" maxlength="80" value="'+E(ai?ai.model:"")+'" placeholder="picked by Test"></label>'
        +'<label>API key<input name="key" type="password" autocomplete="off" spellcheck="false" placeholder="'+(ai&&ai.has_key?"leave empty to keep "+E(ai.key_hint):"paste the key")+'"></label></div>'
        +'<div class="btn-row"><button class="btn btn-primary btn-sm" type="submit">Save</button>'+(ai&&ai.has_key?'<button type="button" class="btn btn-ghost btn-sm" data-lc122-aitest>Test</button><button type="button" class="btn btn-quiet btn-sm" data-lc122-aidel>Delete the key</button>':"")+"</div></form>":"")+"</section>";
    h+=accessHTML()+supportHTML();
    if(w.capture_key)h+='<section class="lc122-card"><h2>Capture endpoint</h2><p class="small muted">Follows and likes have no Instagram webhook. Another tool (Make, Zapier, a phone shortcut) can report them here; each one becomes a lead card with an opener draft (never sent by itself). Keep the key private.</p>'
      +'<code class="lc122-code">POST '+E(w.capture_url)+'</code><code class="lc122-code">{"key":"'+E(w.capture_key)+'","handle":"username","event":"follow","topic":"","post":""}</code><div class="btn-row"><button type="button" class="btn btn-ghost btn-sm" data-lc122-copytext="'+E(w.capture_key)+'">'+ic("copy")+" Copy the key</button></div></section>";
    return h;
  }
  function logHTML(){
    const L=(V.log&&V.log.log)||[];
    return'<div class="lc122-bar"><select data-lc122-lkind><option value="">Everything</option>'+Object.keys(LOGK).map(k=>'<option value="'+k+'"'+(V.lkind===k?" selected":"")+">"+E(LOGK[k])+"</option>").join("")+"</select></div>"
      +'<section class="lc122-card"><h2>Last 24 hours</h2>'+digestHTML((V.log&&V.log.digest)||{})+"</section>"
      +(!V.log?'<p class="muted">Loading…</p>':V.log.ok===false?'<p class="lc122-err">'+E(why(V.log))+"</p>":L.length?L.map(logRow).join(""):'<p class="muted">Nothing yet.</p>');
  }
  function importHTML(){
    return dmImportHTML()+'<form class="lc122-card lc122-form" data-lc122-import><h2>Import follows and likes</h2><p class="small muted">One person per line: <code>username, follow|like, topic, name</code> (only the username is needed; a profile link works). Or pick a CSV. Each new person gets a lead card and an opener draft; people already in the pipeline are skipped.</p>'
      +'<label>Default event<select name="event"><option value="follow">Follow</option><option value="like">Like</option></select></label>'
      +'<textarea name="rows" rows="8" placeholder="anna.chess, like, The Vienna trap&#10;bob_1200"></textarea><input type="file" accept=".csv,.txt" data-lc122-file>'
      +'<div class="btn-row"><button class="btn btn-primary" type="submit"'+(canEdit()?"":" disabled")+'>'+ic("file-import")+" Import</button></div><p class=\"form-msg\" data-lc122-impmsg></p></form>";
  }
  /* ================= 9.89.0 (LC122b): full DM history, the DM Corpus, Champion vs Challenger ================= */
  /* --- DM export parsers (pure, _t) --- */
  const fixMoji=s=>{s=String(s==null?"":s);if(!/[\u00c2-\u00f4][\u0080-\u00bf]/.test(s))return s;try{return decodeURIComponent(escape(s))}catch(e){return s}};
  /* a time from an export: epoch (s / ms), ISO, "YYYY-MM-DD HH:MM[:SS]" (TikTok: UTC; typed: local) or the European "DD/MM/YYYY HH:MM" (day first) */
  function tsOf(v,utc){
    if(typeof v==="number")return v>1e12?v:v*1000;
    const s=String(v||"").trim();if(!s)return 0;
    if(/^\d{10,13}$/.test(s))return tsOf(+s);
    let m=s.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})(?:[ T,]+(\d{1,2}):(\d\d)(?::(\d\d))?)?$/);
    if(m){const a=[+m[3],+m[2]-1,+m[1],+(m[4]||0),+(m[5]||0),+(m[6]||0)];return utc?Date.UTC.apply(null,a):new Date(a[0],a[1],a[2],a[3],a[4],a[5]).getTime()}
    m=s.match(/^(\d{4})-(\d\d)-(\d\d)[ T](\d\d):(\d\d)(?::(\d\d))?$/);
    if(m){const a=[+m[1],+m[2]-1,+m[3],+m[4],+m[5],+(m[6]||0)];return utc?Date.UTC.apply(null,a):new Date(a[0],a[1],a[2],a[3],a[4],a[5]).getTime()}
    const t=Date.parse(s);return isNaN(t)?0:t;
  }
  /* one Instagram "Download your information" messages file (inbox/<name>_<id>/message_1.json) */
  function igThread(o){
    if(!o||!Array.isArray(o.messages)||!Array.isArray(o.participants))return null;
    const slug=(String(o.thread_path||"").split("/").pop()||"").replace(/_\d+$/,"");
    return{kind:"ig",title:fixMoji(o.title||""),parts:o.participants.map(p=>fixMoji(p&&p.name)),slug:slug,
      msgs:o.messages.map(m=>({from:fixMoji(m.sender_name),at:+m.timestamp_ms||0,body:m.content!=null?fixMoji(m.content):(m.photos||m.videos||m.audio_files||m.share||m.files||m.gifs||m.sticker)?"[attachment]":""})).filter(m=>m.at&&m.body)};
  }
  /* TikTok "Download your data" (user_data.json): Direct Messages > ChatHistory > "Chat History with <user>:" */
  function ttThreads(o){
    let ch=null;const walk=(x,d)=>{if(!x||typeof x!=="object"||d>7||ch)return;if(!Array.isArray(x)&&Object.keys(x).some(k=>/^chat history with/i.test(k))){ch=x;return}for(const k of Object.keys(x))walk(x[k],d+1)};
    walk(o,0);if(!ch)return[];
    return Object.keys(ch).map(k=>({kind:"tt",title:k.replace(/^chat history with\s*/i,"").replace(/:\s*$/,"").trim(),slug:"",parts:[],
      msgs:(Array.isArray(ch[k])?ch[k]:[]).map(m=>({from:String(m.From||m.from||""),at:tsOf(m.Date||m.date,true),body:String(m.Content||m.content||m.Message||"")})).filter(m=>m.at&&m.body)}));
  }
  function csvRows(text){
    const lines=String(text||"").replace(/\r/g,"").split("\n").filter(l=>l.trim());if(!lines.length)return[];
    const d=[",",";","\t","|"].map(c=>[c,lines[0].split(c).length]).sort((a,b)=>b[1]-a[1])[0][0];
    const split=l=>{const out=[];let cur="",q=false;for(let i=0;i<l.length;i++){const c=l[i];if(q){if(c==='"'&&l[i+1]==='"'){cur+='"';i++}else if(c==='"')q=false;else cur+=c}else if(c==='"'&&!cur.trim())q=true;else if(c===d){out.push(cur);cur=""}else cur+=c}out.push(cur);return out.map(x=>x.trim())};
    return lines.map(l=>{const r=split(l);r.delim=d;return r});
  }
  /* CSV / paste: handle, direction (me / them), date and time, text [, name, outcome]; a header row may name the columns */
  function csvMsgs(text){
    const rows=csvRows(text);if(!rows.length)return[];
    const H=rows[0].map(x=>x.toLowerCase()),at=re=>H.findIndex(h=>re.test(h));
    let ix={h:at(/^(handle|username|user|lead|contact|thread|conversation|chat)/),d:at(/^(direction|dir|who|sender|from|side)/),t:at(/^(timestamp|date|time|at|created|sent)/),b:at(/^(text|message|body|content)/),n:at(/^(name|display)/),o:at(/^(outcome|result)/)},head=ix.h>=0&&ix.b>=0;
    return rows.slice(head?1:0).map(r=>{const body=head?(r[ix.b]||""):r.slice(3).join(r.delim===","?", ":r.delim);
      return{handle:String((head?r[ix.h]:r[0])||"").replace(/^@/,"").replace(/^https?:\/\/(www\.)?(instagram|tiktok)\.com\/@?/i,"").replace(/[/?#].*$/,""),dir:String((head?(ix.d>=0?r[ix.d]:""):r[1])||""),at:tsOf(head?(ix.t>=0?r[ix.t]:""):r[2]),body:body,
        name:head&&ix.n>=0?r[ix.n]||"":"",outcome:head&&ix.o>=0?r[ix.o]||"":""}}).filter(x=>x.handle&&x.at&&x.body);
  }
  const OUTW=/^(me|i|out|outgoing|sent|you|yours?|mine|ik|owner|coach)$/i,INW=/^(them|they|in|incoming|received|lead|contact|client)$/i;
  /* every source -> threads for smm_import_dms; "me" = your name(s) in the export (detected: the one person in every conversation) */
  function buildThreads(raw,meIn,platform){
    const me=new Set((meIn||[]).map(x=>String(x).trim().toLowerCase()).filter(Boolean)),conv=raw.filter(t=>t.kind!=="csv"),stats={threads:0,messages:0,first:0,last:0,groups:0,me:[...me],detected:false};
    if(!me.size&&conv.length>=2){const n=new Map();conv.forEach(t=>new Set((t.parts.length?t.parts:t.msgs.map(m=>m.from)).map(x=>String(x).toLowerCase())).forEach(x=>n.set(x,(n.get(x)||0)+1)));
      const all=[...n].filter(([,k])=>k===conv.length).map(([x])=>x);if(all.length===1){me.add(all[0]);stats.me=[all[0]];stats.detected=true}}
    const map=new Map();
    const put=(key,obj)=>{const k=key.toLowerCase();let t=map.get(k);if(!t){t={handle:key,name:obj.name||"",platform:platform,outcome:obj.outcome||"",messages:[]};map.set(k,t)}if(obj.outcome)t.outcome=obj.outcome;return t};
    for(const t of raw){
      if(t.kind==="csv"){for(const m of t.rows){const th=put(m.handle,{name:m.name,outcome:m.outcome});const dir=OUTW.test(m.dir)?"out":INW.test(m.dir)?"in":me.has(String(m.dir).toLowerCase())?"out":"in";th.messages.push({dir:dir,at:new Date(m.at).toISOString(),body:m.body.slice(0,4000)})}continue}
      const others=(t.parts.length?t.parts:[...new Set(t.msgs.map(m=>m.from))]).filter(p=>!me.has(String(p).toLowerCase()));
      if(others.length>1&&t.parts.length>2){stats.groups++;continue}
      const other=others[0]||t.title||"";
      const key=(t.slug||String(other).toLowerCase().replace(/[^\p{L}\p{N}._]+/gu,"")).slice(0,60);if(!key)continue;
      const th=put(key,{name:t.kind==="ig"?other:""});
      for(const m of t.msgs)th.messages.push({dir:me.has(String(m.from).toLowerCase())?"out":"in",at:new Date(m.at).toISOString(),body:String(m.body).slice(0,4000)});
    }
    const threads=[...map.values()].filter(t=>t.messages.length);
    threads.forEach(t=>{t.messages.sort((a,b)=>a.at<b.at?-1:1);stats.messages+=t.messages.length;const f=Date.parse(t.messages[0].at),l=Date.parse(t.messages[t.messages.length-1].at);stats.first=stats.first?Math.min(stats.first,f):f;stats.last=Math.max(stats.last,l)});
    stats.threads=threads.length;stats.noMe=!me.size&&conv.length>0;
    return{threads:threads,stats:stats};
  }
  function parseSources(files,paste){
    const raw=[],bad=[];
    for(const f of files){
      const txt=String(f.text||"");
      if(/\.json$/i.test(f.name)||/^\s*[\[{]/.test(txt)){
        let o=null;try{o=JSON.parse(txt)}catch(e){bad.push(f.name+": not valid JSON");continue}
        const ig=igThread(o);if(ig){raw.push(ig);continue}
        const tt=ttThreads(o);if(tt.length){raw.push(...tt);continue}
        if(Array.isArray(o)&&o.length&&o[0].messages){o.forEach(x=>{const r=igThread(x);if(r)raw.push(r)});continue}
        bad.push(f.name+": no messages found");
      }else{const rows=csvMsgs(txt);if(rows.length)raw.push({kind:"csv",rows:rows});else bad.push(f.name+": no rows (handle, direction, date, text)")}
    }
    if(String(paste||"").trim()){const rows=csvMsgs(paste);if(rows.length)raw.push({kind:"csv",rows:rows});else bad.push("Pasted text: no rows (handle, direction, date, text)")}
    return{raw:raw,bad:bad};
  }
  function chunks(threads,maxT,maxM){const out=[];let cur=[],n=0;for(const t of threads){const m=t.messages.slice(-5000);if(cur.length&&(cur.length>=maxT||n+m.length>maxM)){out.push(cur);cur=[];n=0}cur.push(Object.assign({},t,{messages:m}));n+=m.length}if(cur.length)out.push(cur);return out}

  /* --- Champion vs Challenger: judge a test (pure, _t) --- */
  function abJudge(t,st){
    const n=t.numbers||{},A=n.A||{},Bv=n.B||{},minN=+t.min_n_eff||+(st&&st.ab_min_n)||30,minLift=st&&st.ab_min_lift!=null?+st.ab_min_lift:5;
    const metric=(t.hypothesis&&t.hypothesis.metric)||(t.target==="stage"?"progress":"reply"),key=metric==="progress"?"progressed":"replied";
    const v=abVerdict({sent:A.sent,replied:A[key]},{sent:Bv.sent,replied:Bv[key]},minN),ra=pct(A[key],A.sent),rb=pct(Bv[key],Bv.sent);
    const lift=ra==null||rb==null?null:Math.round((rb-ra)*10)/10,canDeclare=(+A.sent||0)>=minN&&(+Bv.sent||0)>=minN;
    return Object.assign({},v,{minN:minN,minLift:minLift,metric:metric,key:key,ra:ra,rb:rb,lift:lift,canDeclare:canDeclare,practical:lift!=null&&Math.abs(lift)>=minLift,
      progA:Math.min(100,Math.round(100*(+A.sent||0)/minN)),progB:Math.min(100,Math.round(100*(+Bv.sent||0)/minN)),
      winner:canDeclare&&v.sure&&lift!=null&&Math.abs(lift)>=minLift?(lift>0?"B":"A"):null});
  }
  const whatOf=t=>t.target==="opener"?"Opener":t.target==="stage"?"Step "+t.stage+" ("+stepName(+t.stage)+")":"Follow-up of step "+t.stage;
  const metricName=j=>j.metric==="progress"?"went on":"replied";
  const bar=(p,label)=>'<div class="lc122-pb"><i style="width:'+Math.max(2,Math.min(100,p))+'%"></i></div><small>'+label+"</small>";
  function hypHTML(h,t){
    h=h||{};const row=(k,v)=>v?"<tr><td>"+E(k)+"</td><td>"+E(v)+"</td></tr>":"";
    const ev=(h.evidence||[]).map(x=>x&&x.text?"\u201c"+String(x.text).slice(0,80)+"\u201d"+(x.reply!=null?" "+x.reply+"% replies":"")+(x.n?" ("+x.n+")":""):x&&x.objection?"objection \u201c"+x.objection+"\u201d ("+x.leads+" leads)":x&&x.length?"length "+x.length.label+": "+x.length.reply+"%":"").filter(Boolean).join(" · ");
    return'<table class="lc122-tbl lc122-hyp">'+row("Bottleneck",h.bottleneck)+row("Why it should win",h.why)+row("Principle",h.principle)+row("Expected",h.expected)+row("Risk",h.risk)+row("Evidence",ev)
      +row("Written by",{ai:"AI on your key, from the corpus numbers",rules:"the rules (sales + copywriting), from the corpus numbers",data:"your own DMs (this message already won elsewhere)",human:"you"}[t.proposed_by]||t.proposed_by)+"</table>";
  }
  function ccCard(t,st,full){
    const j=abJudge(t,st),n=t.numbers||{},A=n.A||{},Bv=n.B||{},running=t.status==="running"||t.status==="paused";
    const head='<div class="lc122-h"><h2>'+ic("chess-king")+" Champion vs Challenger · "+E(whatOf(t))+'</h2><span class="lc122-stg">'+E(t.status==="proposed"?"needs your OK":t.status)+"</span></div>";
    if(t.status==="proposed"){
      return'<section class="lc122-card lc122-cc is-proposed" data-lc122-cc="'+E(t.id)+'">'+head
        +'<div class="lc122-ab"><div class="lc122-abv"><b>A · Champion '+ic("lock")+'</b><p>'+E(t.champion_now||t.a_text)+'</p><small class="muted">Locked: always the current winning script.</small></div>'
        +'<div class="lc122-abv is-chal"><b>B · Challenger</b>'+(canEdit()?'<textarea name="b_text" rows="4" maxlength="2000">'+E(t.b_text)+"</textarea>":"<p>"+E(t.b_text)+"</p>")+"</div></div>"
        +(full!==false?hypHTML(t.hypothesis,t):"")
        +(canEdit()?'<div class="lc122-grid"><label>Leads per version before a winner<input type="number" name="min_n" min="5" max="5000" value="'+E(t.min_n||(st&&st.ab_min_n)||30)+'"></label></div><div class="btn-row"><button type="button" class="btn btn-primary btn-sm" data-lc122-launch="'+E(t.id)+'">'+ic("rocket")+' Approve & Launch Challenger</button><button type="button" class="btn btn-quiet btn-sm" data-lc122-reject="'+E(t.id)+'">Reject</button></div>':"")
        +'<p class="small muted">Nothing goes out until you approve. Each new lead then gets A or B for good.</p></section>';
    }
    const stat=x=>(x.sent?nf(x.sent)+" leads · "+(pct(x[j.key],x.sent)==null?"–":pct(x[j.key],x.sent)+"% "+metricName(j)):"no leads yet");
    let verdict;
    if(t.status==="done")verdict=t.winner==="B"?ic("trophy")+" The challenger won and is the champion now.":t.winner==="A"?ic("shield")+" The champion held.":"Stopped: the champion stayed.";
    else if(!j.canDeclare)verdict="Sample: "+nf(+A.sent||0)+" + "+nf(+Bv.sent||0)+" sent. "+nf(j.need)+" more before the numbers say anything ("+j.minN+" per version)."+(j.lead?" "+j.lead+" leads so far.":"");
    else if(j.winner)verdict="<b>"+(j.winner==="B"?"The challenger":"The champion")+" wins</b>: "+j.rb+"% vs "+j.ra+"% "+metricName(j)+" ("+(j.lift>0?"+":"")+j.lift+" points, z = "+j.z+").";
    else verdict="No clear winner yet: "+(j.sure?"the gap is real (z = "+j.z+") but under "+j.minLift+" points":"the gap ("+(j.lift>0?"+":"")+j.lift+" points) can still be chance (z = "+j.z+")")+". Keep it running.";
    return'<section class="lc122-card lc122-cc" data-lc122-cc="'+E(t.id)+'">'+head
      +'<div class="lc122-ab"><div class="lc122-abv'+(t.winner==="A"?" is-win":"")+'"><b>A · Champion '+ic("lock")+'</b><p>'+E(t.a_text)+"</p>"+bar(j.progA,stat(A)+" · "+nf(+A.sent||0)+" / "+j.minN)+"</div>"
      +'<div class="lc122-abv is-chal'+(t.winner==="B"?" is-win":"")+'"><b>B · Challenger</b><p>'+E(t.b_text)+"</p>"+bar(j.progB,stat(Bv)+" · "+nf(+Bv.sent||0)+" / "+j.minN)+"</div></div>"
      +'<p class="small">'+verdict+"</p>"+(full!==false?'<details class="lc122-det"><summary>Hypothesis</summary>'+hypHTML(t.hypothesis,t)+"</details>":"")
      +(running&&t.ends_at?'<p class="small muted" data-lc122-abend>'+ic("calendar")+" Planned run: until "+E(new Date(t.ends_at).toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"}))+", "+nf(j.minN)+" leads per version needed. If that date comes with too few leads, the test stops without a winner and the champion stays.</p>":"")
      +(canEdit()&&running&&full!==false?'<div class="btn-row"><button type="button" class="btn btn-primary btn-sm" data-lc122-win="'+E(t.id)+"|"+(j.winner||"B")+'"'+(j.canDeclare?"":" disabled")+">"+(j.winner==="A"?"Keep the champion (A won)":"Promote B: the new champion")+"</button>"
        +(j.winner==="A"?"":'<button type="button" class="btn btn-ghost btn-sm" data-lc122-win="'+E(t.id)+'|A"'+(j.canDeclare?"":" disabled")+">A won: keep the champion</button>")
        +'<button type="button" class="btn btn-quiet btn-sm" data-lc122-abst="'+E(t.id)+"|"+(t.status==="running"?"paused":"running")+'">'+(t.status==="running"?"Pause":"Resume")+'</button><button type="button" class="btn btn-quiet btn-sm" data-lc122-abstop="'+E(t.id)+'">Stop: keep the champion</button></div>':"")
      +"</section>";
  }
  function analyzeBar(compact){
    const ai=S&&S.ai&&S.ai.has_key,st=(V.sync&&V.sync.stored)||null;
    return'<section class="lc122-card lc122-an"><div class="lc122-h"><h2>'+ic("wand-magic-sparkles")+" Analyze all DMs & generate the next A/B challenger</h2></div>"
      +(compact?"":'<p class="small muted">Reads every stored DM ('+(st?nf(st.threads)+" conversations, "+nf(st.messages)+" messages":"sync or import them first")+'), ranks what works and what stalls per step, saves a snapshot to compare later, and proposes ONE challenger for the step that loses the most leads. Nothing goes live before you approve it.</p>')
      +(canEdit()?'<div class="lc122-bar"><label>Look at<select data-lc122-cdays>'+[[90,"90 days"],[180,"180 days"],[365,"1 year"],[3650,"all"]].map(o=>'<option value="'+o[0]+'"'+(+(V.cdays||365)===o[0]?" selected":"")+">"+o[1]+"</option>").join("")+"</select></label>"
        +'<label class="lc122-ck"><input type="checkbox" data-lc122-cai'+(ai?(V.cai===false?"":" checked"):" disabled")+"> "+(ai?"Use my AI key (one call, numbers only)":"Rules only (add an AI key for AI suggestions)")+"</label>"
        +'<button type="button" class="btn btn-primary btn-sm" data-lc122-analyze="gen">'+ic("flask")+' Analyze & generate challenger</button><button type="button" class="btn btn-ghost btn-sm" data-lc122-analyze="only">Analyze only</button></div>':"")
      +'<p class="small" data-lc122-anmsg>'+E(V.anmsg||"")+"</p></section>";
  }
  function championPanel(full){
    const T=(V.ab&&V.ab.tests)||[],st=(V.ab&&V.ab.settings)||{},cc=T.filter(t=>t.kind==="challenger"&&(t.status==="proposed"||t.status==="running"||t.status==="paused"));
    return'<div class="lc122-ccwrap" data-lc122-champ>'+(cc.length?cc.map(t=>ccCard(t,st,full)).join(""):'<p class="small muted">No challenger running. '+(canEdit()?"Analyze your DMs to get the next one.":"")+"</p>")+"</div>";
  }
  function historyHTML(){
    const T=((V.ab&&V.ab.tests)||[]).filter(t=>t.status==="done"||t.status==="rejected"),st=(V.ab&&V.ab.settings)||{};
    if(!T.length)return'<p class="small muted">No finished tests yet.</p>';
    return'<table class="lc122-tbl"><tr><th>When</th><th>What</th><th>Result</th><th>A</th><th>B</th><th>Lift</th></tr>'+T.map(t=>{const j=abJudge(t,st),n=t.numbers||{};
      return"<tr><td>"+E(String(t.ended_at||t.created_at||"").slice(0,10))+"</td><td>"+E(whatOf(t))+(t.kind==="challenger"?" <small>(challenger)</small>":"")+"</td><td>"+(t.status==="rejected"?"Rejected":t.winner==="B"?(t.kind==="challenger"?"Challenger won":"B won"):t.winner==="A"?(t.kind==="challenger"?"Champion held":"A won"):"Stopped")
        +"</td><td>"+(j.ra==null?"–":j.ra+"%")+" <small>("+nf((n.A||{}).sent||0)+")</small></td><td>"+(j.rb==null?"–":j.rb+"%")+" <small>("+nf((n.B||{}).sent||0)+")</small></td><td>"+(j.lift==null?"–":(j.lift>0?"+":"")+j.lift)+"</td></tr>"}).join("")+"</table>";
  }

  /* --- the DM Corpus tab --- */
  const dlt=(a,b,unit)=>a==null||b==null?"":' <small class="'+(a-b>=0?"lc122-ok":"lc122-err")+'">'+(a-b>=0?"+":"")+Math.round((a-b)*10)/10+(unit||"")+"</small>";
  function corpusHTML(){
    const L=(V.snaps&&V.snaps.snapshots)||[],s=V.snap&&V.snap.snapshot,c=V.cmp&&V.cmp.snapshot;
    let h=analyzeBar();
    if(!V.snaps)return h+'<p class="muted">Loading…</p>';
    if(V.snaps.ok===false)return h+'<p class="lc122-err">'+E(why(V.snaps))+"</p>";
    if(!L.length)return h+'<p class="muted">No analysis yet. Sync or import your DMs (Accounts & AI, Import), then press Analyze.</p>';
    const opt=(x,sel)=>'<option value="'+E(x.id)+'"'+(sel?" selected":"")+">"+E(new Date(x.created_at).toLocaleString("en-GB",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"}))+" · "+nf((x.totals||{}).threads)+" threads · "+((x.totals||{}).reply_rate==null?"–":(x.totals||{}).reply_rate+"%")+" replies"+(x.ai?" · AI":"")+"</option>";
    h+='<div class="lc122-bar"><label>Snapshot<select data-lc122-snap>'+L.map(x=>opt(x,s&&x.id===s.id)).join("")+'</select></label><label>Compare with<select data-lc122-cmp><option value="">nothing</option>'+L.filter(x=>!s||x.id!==s.id).map(x=>opt(x,c&&x.id===c.id)).join("")+"</select></label></div>";
    if(!s)return h+'<p class="muted">Loading…</p>';
    const m=s.metrics||{},t=m.totals||{},ct=c?(c.metrics||{}).totals||{}:null;
    h+='<div class="lc122-kpis">'+card("Conversations",nf(t.threads),nf(t.inbound_first)+" started by them")+card("Messages",nf(t.messages),nf(t.in)+" in · "+nf(t.out)+" out")
      +card("Opener reply rate",(t.reply_rate==null?"–":t.reply_rate+"%")+(ct?dlt(t.reply_rate,ct.reply_rate," pts"):""),nf(t.openers)+" openers","is-main")
      +card("Won",nf(t.won)+(ct?dlt(t.won,ct.won):""),"","is-good")+card("First reply",t.median_first_reply_hours==null?"–":t.median_first_reply_hours+" h","median, opener → their answer")+"</div>";
    const ins=s.insights||[];
    h+='<section class="lc122-card"><h2>What works, what fails, and why</h2>'+(ins.length?'<ul class="lc122-rules">'+ins.map(i=>'<li class="sev'+(+i.severity||1)+'">'+(i.stage?'<span class="lc122-stg">Step '+E(i.stage)+"</span> ":"")+E(i.text)+"</li>").join("")+"</ul>":'<p class="small muted">Nothing stands out yet.</p>')
      +(s.ai_text?'<h3>'+ic("wand-magic-sparkles")+" From your AI key</h3><div class=\"lc122-pre\">"+E(s.ai_text)+"</div>":"")+"</section>";
    const cf=c?((c.metrics||{}).funnel||[]):[],cfo=n=>cf.find(x=>x.stage===n);
    h+='<section class="lc122-card"><h2>Step by step: where leads go cold</h2><table class="lc122-tbl"><tr><th>Step</th><th>Reached</th><th>Went on</th><th>Drop</th><th>Went cold</th><th>Your msgs answered</th><th>Time at step</th><th>Last message before silence</th></tr>'
      +(m.funnel||[]).map(f=>{const o=cfo(f.stage);return"<tr><td>"+f.stage+". "+E(f.name)+"</td><td>"+nf(f.reached)+"</td><td>"+nf(f.advanced)+"</td><td>"+(f.drop==null?"–":f.drop+"%")+(o?dlt(o.drop,f.drop," pts"):"")+"</td><td>"+nf(f.cold)+"</td><td>"+(f.reply==null?"–":f.reply+"%")+"</td><td>"+(f.median_hours==null?"–":f.median_hours+" h")+"</td><td>"
        +(f.dead_ends||[]).map(d=>"\u201c"+E(String(d.text).slice(0,70))+"\u201d ×"+d.n).join("<br>")+((f.objections||[]).length?'<br><small class="muted">objections: '+f.objections.map(o=>E(o.objection)+" ×"+o.n).join(", ")+"</small>":"")+"</td></tr>"}).join("")+"</table>"
      +(c?'<p class="small muted">Green / red: change since the snapshot you compare with (a lower drop is better).</p>':"")+"</section>";
    const rk=(title,rows,col,lab)=>'<section class="lc122-card"><h2>'+E(title)+"</h2>"+(rows&&rows.length?'<table class="lc122-tbl"><tr><th>Message</th><th>Sent</th><th>'+E(lab||"Replied")+"</th><th>Went on</th><th>Won</th></tr>"+rows.slice(0,8).map(r=>"<tr><td>"+(r.stage&&col?'<span class="lc122-stg">'+r.stage+"</span> ":"")+E(String(r.text).slice(0,140))+"</td><td>"+nf(r.n)+"</td><td>"+(r.reply==null?"–":r.reply+"%")+"</td><td>"+(r.progress==null?"–":r.progress+"%")+"</td><td>"+(r.won==null?"–":r.won+"%")+"</td></tr>").join("")+"</table>":'<p class="small muted">Not enough repeated messages yet.</p>')+"</section>";
    h+='<div class="lc122-two">'+rk("Openers, best first",m.openers)+rk("Questions that get answers",m.questions)+"</div>";
    h+='<div class="lc122-two">'+rk("Calls to action",m.ctas)+rk("Transitions per step (moves them on)",m.transitions,true)+"</div>";
    const ph=(title,rows,lab)=>'<section class="lc122-card"><h2>'+E(title)+"</h2>"+(rows&&rows.length?'<table class="lc122-tbl"><tr><th>Phrase</th><th>'+E(lab)+"</th><th>Elsewhere</th><th>Lift</th></tr>"+rows.map(r=>"<tr><td>\u201c"+E(r.phrase)+"\u201d</td><td>"+nf(r.in_these)+"</td><td>"+nf(r.in_others)+"</td><td>"+r.lift+"×</td></tr>").join("")+"</table>":'<p class="small muted">No clear pattern yet.</p>')+"</section>";
    h+='<div class="lc122-two">'+ph("Phrases that stall",m.stall_phrases,"In unanswered")+ph("Phrases that get answers",m.reply_phrases,"In answered")+"</div>";
    const tb=(title,rows,a,b)=>'<section class="lc122-card"><h2>'+E(title)+'</h2><table class="lc122-tbl"><tr><th></th><th>n</th><th>'+E(a[1])+"</th>"+(b?"<th>"+E(b[1])+"</th>":"")+"</tr>"+(rows||[]).map(r=>"<tr><td>"+E(r.label)+"</td><td>"+nf(r.n)+"</td><td>"+(r[a[0]]==null?"–":r[a[0]]+"%")+"</td>"+(b?"<td>"+(r[b[0]]==null?"–":r[b[0]]+"%")+"</td>":"")+"</tr>").join("")+"</table></section>";
    const q=m.question||{},p=m.personal||{},two=(x,lab)=>({label:lab,n:(x||{}).n,reply:(x||{}).reply});
    h+='<div class="lc122-two">'+tb("Your response time",m.response_time,["answered","They wrote back"],["progressed","Went on"])+tb("Message length",m.length,["reply","Replied"])+"</div>";
    h+='<div class="lc122-two">'+tb("Ending on a question",[two(q.with_question,"With a question"),two(q.without,"Without")],["reply","Replied"])+tb("Their name in the message",[two(p.with_name,"With their name"),two(p.without,"Without")],["reply","Replied"])+"</div>";
    h+='<section class="lc122-card"><h2>Objections</h2>'+((m.objections||[]).length?'<table class="lc122-tbl"><tr><th>Objection</th><th>Leads</th><th>Mostly at</th><th>Still went on</th></tr>'+m.objections.map(o=>"<tr><td>"+E(o.objection)+"</td><td>"+nf(o.leads)+"</td><td>"+(o.stage?"step "+o.stage:"–")+"</td><td>"+(o.recovered==null?"–":o.recovered+"%")+"</td></tr>").join("")+"</table>":'<p class="small muted">None found.</p>')+"</section>";
    return h;
  }
  function syncCard(){
    const J=((V.sync&&V.sync.jobs)||[]),api=J.find(j=>j.kind==="api"),st=(V.sync&&V.sync.stored)||{};
    return'<div class="lc122-acc"><div><b>'+ic("inbox")+" DM history</b><small>"+nf(st.threads||0)+" conversations · "+nf(st.messages||0)+" messages stored"+(st.first?" · "+E(String(st.first).slice(0,10))+" → "+E(String(st.last).slice(0,10)):"")+"</small>"
      +(api?"<small>Last sync: "+E(ago(api.finished_at||api.started_at))+" · "+nf(api.added)+" added, "+nf(api.duplicates)+" already known"+(api.last_error?' · <span class="lc122-err">'+E(api.last_error)+"</span>":"")+"</small>":"")
      +'<small class="muted">Instagram\'s API gives the most recent messages of each conversation; the full history comes in through Import DM export.</small><small data-lc122-syncmsg>'+E(V.syncmsg||"")+"</small></div>"
      +(canEdit()?'<div class="btn-row"><button type="button" class="btn btn-primary btn-sm" data-lc122-syncdms>'+ic("rotate")+' Sync all DMs</button><button type="button" class="btn btn-ghost btn-sm" data-lc122-tab="import">Import DM export</button></div>':"")+"</div>";
  }
  function dmImportHTML(){
    const pv=V.dmParsed,me=lsGet("lc122-me-"+WS,"");
    return'<form class="lc122-card lc122-form" data-lc122-dmimport><h2>'+ic("file-import")+" Import DM export</h2>"
      +'<p class="small muted"><b>Instagram:</b> Accounts Center → Your information and permissions → Download your information → format JSON, Messages. Unzip it and pick the <code>message_1.json</code> files (several at once is fine). <b>TikTok:</b> Settings → Account → Download your data → JSON, then pick <code>user_data.json</code>. <b>Anything else:</b> a CSV or paste with <code>handle, me|them, date time, text</code> (optional columns: name, outcome = won / lost / stalled). Re-importing the same file adds nothing.</p>'
      +'<div class="lc122-grid"><label>Platform<select name="platform"><option value="instagram">Instagram</option><option value="tiktok">TikTok</option><option value="facebook">Facebook</option><option value="other">Other</option></select></label>'
      +'<label>Your name(s) in the export<input name="me" value="'+E(me)+'" placeholder="found by itself when you pick 2+ conversations"></label></div>'
      +'<input type="file" multiple accept=".json,.csv,.txt" data-lc122-dmfiles><textarea name="paste" rows="4" placeholder="anna.chess, them, 2026-11-02 10:00, hi coach&#10;anna.chess, me, 2026-11-02 10:05, Hey Anna! What is your rating right now?"></textarea>'
      +'<div class="btn-row"><button type="button" class="btn btn-ghost" data-lc122-dmread>'+ic("eye")+' Read</button><button class="btn btn-primary" type="submit"'+(pv&&pv.threads.length&&canEdit()?"":" disabled")+">"+ic("cloud-arrow-up")+" Import"+(pv?" "+nf(pv.threads.length)+" conversations":"")+"</button></div>"
      +'<div data-lc122-dmprev>'+(pv?dmPreview(pv):"")+'</div><div class="lc122-pb" data-lc122-dmbar hidden><i style="width:0%"></i></div><p class="form-msg" data-lc122-dmmsg></p></form>';
  }
  function dmPreview(pv){
    const s=pv.stats;
    return'<p class="small">'+nf(s.threads)+" conversations, "+nf(s.messages)+" messages"+(s.first?", "+E(new Date(s.first).toISOString().slice(0,10))+" → "+E(new Date(s.last).toISOString().slice(0,10)):"")
      +(s.me.length?". You = <b>"+E(s.me.join(", "))+"</b>"+(s.detected?" (found by itself)":""):"")+(s.groups?". "+nf(s.groups)+" group chats skipped":"")+".</p>"
      +(s.noMe?'<p class="small lc122-err">Who are you in this export? Type your name as it appears in it, then Read again: otherwise every message counts as theirs.</p>':"")
      +((pv.bad||[]).length?'<p class="small lc122-err">'+pv.bad.map(E).join("<br>")+"</p>":"")
      +'<table class="lc122-tbl"><tr><th>Conversation</th><th>Messages</th><th>Yours</th><th>First</th></tr>'+pv.threads.slice(0,6).map(t=>"<tr><td>@"+E(t.handle)+(t.name?" <small>"+E(t.name)+"</small>":"")+"</td><td>"+nf(t.messages.length)+"</td><td>"+nf(t.messages.filter(m=>m.dir==="out").length)+"</td><td>"+E(t.messages[0].at.slice(0,10))+"</td></tr>").join("")+(pv.threads.length>6?'<tr><td colspan="4" class="muted">… and '+nf(pv.threads.length-6)+" more</td></tr>":"")+"</table>";
  }
  /* --- actions --- */
  async function runAnalyze(gen){
    const msg=t=>{V.anmsg=t;QA("[data-lc122-anmsg]").forEach(x=>{x.textContent=t})};
    QA("[data-lc122-analyze]").forEach(b=>{b.disabled=true});msg(gen?"Reading every DM, then writing the next challenger…":"Reading every DM…");
    const useAi=!!(S&&S.ai&&S.ai.has_key)&&V.cai!==false;
    const r=await fn("/corpus",{ws:WS,days:+(V.cdays||365),generate:!!gen,ai:useAi});
    QA("[data-lc122-analyze]").forEach(b=>{b.disabled=false});
    if(!r||!r.ok){msg("Not analysed: "+((r&&r.error)||"no answer"));say("Analysis failed: "+((r&&r.error)||"?"),"bad");return}
    const t=r.snapshot.metrics.totals||{};
    msg("Analysed "+nf(t.threads)+" conversations, "+nf(t.messages)+" messages."+(r.challenger?" A challenger for "+whatOf(r.challenger).toLowerCase()+" waits for your OK.":"")+(r.note?" "+r.note:""));
    V.snap={ok:true,snapshot:r.snapshot};V.snapId=r.snapshot.id;V.snaps=null;V.cmp=null;
    say(r.challenger?"Challenger proposed: check it and approve.":"Snapshot saved.","good");
    S=await rpc("smm_state",{p_ws:WS});
    if(r.challenger){tab="ab";lsSet("lc122-tab",tab)}else if(tab!=="corpus"){tab="corpus";lsSet("lc122-tab",tab)}
    paint();loadTab();
  }
  async function runSync(btn,plats){
    const put=t=>{V.syncmsg=t;QA("[data-lc122-syncmsg]").forEach(x=>{x.textContent=t})};
    /* 9.97.0: Instagram, then Messenger when the Meta connection has it */
    const ig=((S&&S.accounts)||[]).find(a=>a.platform==="instagram"),fbOn=!!(ig&&ig.stats&&ig.stats.page_id&&ig.stats.messenger);
    plats=plats||(fbOn?["instagram","facebook"]:["instagram"]);
    if(btn)btn.disabled=true;const done=[];let bad=false;
    for(const pf of plats){
      const nm=pf==="facebook"?"Messenger":"Instagram";let job=null,last=null;
      for(let i=0;i<80;i++){
        const r=await fn("/sync_dms",{ws:WS,job:job,platform:pf});last=r;
        if(!r||(!r.ok&&!r.job)){put(nm+": "+((r&&r.error)||"no answer"));break}
        job=r.job&&r.job.id;put(nm+": syncing… "+nf(r.job.threads)+" conversations, "+nf(r.job.added)+" new messages");
        if(r.done||!r.ok)break;
      }
      const lab=plats.length>1?nm+(last&&last.ok?" done: ":" stopped: "):(last&&last.ok?"Done: ":"Stopped: ");
      if(last&&last.job)done.push(lab+nf(last.job.threads)+" conversations, "+nf(last.job.added)+" new messages, "+nf(last.job.duplicates)+" already known"+(last.error?" ("+last.error+")":""));
      else if(last&&last.error)done.push(lab+last.error);
      if(!last||!last.ok)bad=true;
    }
    if(btn)btn.disabled=false;
    if(done.length){put(done.join(" · ")+".");say(bad?"Sync stopped: see the message.":"DMs synced.",bad?"bad":"good")}
    V.sync=await rpc("smm_sync_list",{p_ws:WS});S=await rpc("smm_state",{p_ws:WS});paint();
  }
  /* 9.97.0: the rules tag every lead at once; then the AI part on the workspace's key, in rounds, while people are left */
  async function qFiles(list){
    const out=[];for(const x of list){if(x.size>80e6){say(x.name+" is too large.","bad");continue}out.push({name:x.name,text:await x.text()})}
    V.qfiles=(V.qfiles||[]).concat(out);const f=Q("[data-lc122-qimp]");V.qparsed=parseQueue(V.qfiles,f?f.elements.paste.value:"",f?f.elements.platform.value:"instagram",f?f.elements.kind.value:"follow");
    const n=Q("[data-lc122-qn]");if(n)n.textContent=nf(V.qparsed.rows.length);const m=Q("[data-lc122-qimpmsg]");if(m)m.textContent=nf(V.qparsed.rows.length)+" people found in "+nf(V.qfiles.length)+" file(s). Press Import.";
  }
  async function runTagAll(btn){
    const put=t=>{V.tagmsg=t;QA("[data-lc122-tagmsg]").forEach(x=>{x.hidden=false;x.textContent=t})};
    if(btn)btn.disabled=true;put("Tagging every lead…");
    let r=await fn("/tag_all",{ws:WS}),n=0;
    if(!r||!r.ok){put("Not tagged: "+((r&&r.error)||"no answer"));if(btn)btn.disabled=false;return}
    const rules=r.tagged;let ai=r.ai||{},aiN=+ai.tagged||0;
    while(ai&&+ai.left>0&&!ai.capped&&!ai.error&&+ai.calls>0&&n<30){n++;put("Rules: "+nf(rules)+" leads tagged. AI reading conversations… "+nf(aiN)+" done, "+nf(ai.left)+" left");r=await fn("/tag_all",{ws:WS,ai_only:true});if(!r||!r.ok)break;ai=r.ai||{};aiN+=+ai.tagged||0}
    const c=(r&&r.counts)||{},top=Object.keys(c).filter(k=>/^Fase/.test(k)).sort().map(k=>k.replace(/^Fase (\d): /,"F$1 ")+": "+nf(c[k])).join(" · ");
    put("Tagged "+nf(rules)+" leads by the rules"+(aiN?", "+nf(aiN)+" read by the AI":"")+(ai&&ai.error==="no_key"?" (no AI key: rules only)":ai&&ai.error?" (AI: "+ai.error+")":ai&&ai.capped?" (AI daily limit reached, the rest follows tomorrow)":"")+". "+top);
    if(btn)btn.disabled=false;V.ib=null;await loadInbox(false);paint();say("Tags updated.","good");
  }
  async function runAiDrafts(f){
    const put=t=>{V.bamsg=t;QA("[data-lc122-bamsg]").forEach(x=>{x.hidden=false;x.textContent=t})};
    const b=V.baform||{};if(String(b.note||"").trim().length<10){put("Describe the update in a sentence first.");return}
    if(!confirm("The AI writes one draft per person (nothing is sent yet). Go on?"))return;
    const sb=Q('button[type="submit"]',f);if(sb)sb.disabled=true;put("Writing drafts…");
    let r=await fn("/ai_drafts",{ws:WS,confirm:true,name:b.name,note:b.note,filter:{view:b.view||"active",days:+b.days||60,platform:b.platform||null}}),tot=0,api=0,i=0;
    while(r&&r.ok){tot+=+r.drafted||0;api+=+r.api||0;put("Drafted "+nf(tot)+" messages ("+nf(api)+" can go by API now), "+nf(r.left)+" people left…");if(r.done||i++>40)break;r=await fn("/ai_drafts",{ws:WS,bulk:r.bulk})}
    if(sb)sb.disabled=false;
    put(r&&r.ok?"Ready: "+nf(tot)+" drafts ("+nf(api)+" by API now, the rest Copy & open). Check them in Updates below, then send.":"Stopped: "+((r&&r.error)||"no answer")+(tot?" ("+nf(tot)+" drafts made before)":""));
    V.bulk=await rpc("smm_bulk_list",{p_ws:WS});if(r&&r.bulk){V.bjob=r.bulk;V.bitems=await rpc("smm_bulk_get",{p_ws:WS,p_id:r.bulk})}paint();
  }
  async function readDm(f){
    const files=[];
    for(const x of V.dmFiles||[]){if(x.size>60e6){files.push({name:x.name,text:""});continue}files.push({name:x.name,text:await x.text()})}
    const p=parseSources(files,f.elements.paste.value),me=String(f.elements.me.value||"").split(/[,;]/).map(x=>x.trim()).filter(Boolean);
    lsSet("lc122-me-"+WS,f.elements.me.value||"");
    const b=buildThreads(p.raw,me,f.elements.platform.value);b.bad=p.bad;V.dmParsed=b;
    if(!me.length&&b.stats.detected){f.elements.me.value=b.stats.me.join(", ");lsSet("lc122-me-"+WS,f.elements.me.value)}
    const pv=Q("[data-lc122-dmprev]",f);if(pv)pv.innerHTML=dmPreview(b);
    const sb=Q('button[type="submit"]',f);if(sb){sb.disabled=!(b.threads.length&&canEdit());sb.innerHTML=ic("cloud-arrow-up")+" Import "+nf(b.threads.length)+" conversations"}
  }
  async function importDm(f){
    const pv=V.dmParsed;if(!pv||!pv.threads.length)return;
    if(pv.stats.noMe&&!confirm("You are not named in this export, so every message will count as theirs. Import anyway?"))return;
    const parts=chunks(pv.threads,100,5000),barEl=Q("[data-lc122-dmbar]",f),msg=Q("[data-lc122-dmmsg]",f),sb=Q('button[type="submit"]',f);
    if(barEl)barEl.hidden=false;if(sb)sb.disabled=true;let job=null,add=0,dup=0,nl=0;
    for(let i=0;i<parts.length;i++){
      const r=await rpc("smm_import_dms",{p_ws:WS,p_threads:parts[i],p_job:job,p_meta:{platform:f.elements.platform.value,label:"DM export ("+f.elements.platform.value+")",done:i===parts.length-1}});
      if(!r||r.ok===false){if(msg)msg.textContent="Stopped: "+why(r)+" ("+nf(add)+" messages were added before)";if(sb)sb.disabled=false;return}
      job=r.job;add+=r.added;dup+=r.duplicates;nl+=r.new_leads;
      if(barEl)Q("i",barEl).style.width=Math.round(100*(i+1)/parts.length)+"%";if(msg)msg.textContent="Importing… "+nf(add)+" messages added";
    }
    if(msg)msg.textContent="Done: "+nf(add)+" messages added, "+nf(dup)+" already known, "+nf(nl)+" new leads. Next: Analyze all DMs.";
    say("DM export imported.","good");V.dmParsed=null;V.sync=await rpc("smm_sync_list",{p_ws:WS});S=await rpc("smm_state",{p_ws:WS});
  }
  /* ================= 9.91.0 (LC122d): the Inbox, the Playbook (own steps, champion + challenger per step), TikTok ================= */
  const DEF_RULES={2:["rating","elo"],3:["goal","holding you back","want to reach"],4:["roadmap","#roadmap"],5:["/buy/","founding","checkout","the plan"]};
  const GOALS={1:"Start the talk: thank them, one easy question",2:"Learn their rating and how long they play",3:"Find their goal and what holds them back",4:"Share the roadmap for their rating",5:"Offer the plan that fits"};
  const wsSet=()=>((S&&S.workspace)||{}).settings||{};
  /* 9.94.0: the quick-reply library of the composer (workspace settings.quick_replies; these until the owner saves his own) */
  const QR_DEF=[
    {title:"Price: the first month",text:"Fair question! You start with one month, and you see the exact price before you pay: {app_link}. One hour with a private coach costs about €80. At the end of the month you see your own numbers, before and after. Not happy in the first 14 days? One button in the app and you get all your money back."},
    {title:"Chess.com already reviews my games",text:"Keep using it, I play there too! Their review shows you what went wrong in that game. Mine looks for what goes wrong in all your games, and gives you the one thing to train first. Try it on your last game, free: {app_link}. I also put both next to each other, honestly: https://lanckrietchess.com/compare"},
    {title:"Send the app link",text:"Here is your personal link: it opens the review of your last game right away, and our chat comes along. {app_link}"},
    {title:"Not now / no time",text:"No stress. Three sessions of 20 minutes a week is enough: the app builds the schedule for you around your biggest leak. Your review stays waiting here: {app_link}"},
    /* 9.138.0: ten fixed answers, for the questions that come back */
    {title:"What do I get with Pro?",text:"Everything I use myself. All my opening lines from start to finish, the middlegame and endgame courses, every position from my own games, and ten deep coaching sessions a day instead of one. You can walk through it first, it takes two minutes: {app_link}"},
    {title:"Is it for my level?",text:"It is made for 0 to 2000. The app reads your last games and starts where you lose points now, so a player of 700 gets something else than a player of 1600. Try the review of your last game, it is free: {app_link}"},
    {title:"How do I install it?",text:"Two taps, no store. On iPhone: open the link in Safari, tap Share, then Add to Home Screen. On Android: open it in Chrome, tap the three dots, then Install app. Here you see it step by step: https://lanckrietchess.com/help#install"},
    {title:"It does not open / no review",text:"That is often the little browser inside Instagram. Tap the three dots at the top and choose Open in browser, then it works. Still stuck? Send me your Chess.com name and I look at it myself."},
    {title:"I paid but I do not see Pro",text:"Thank you! Sign in with the same e-mail address you paid with, then it opens by itself. Did you pay with another address? Send me both and I put it right today."},
    {title:"Cancel, pause or money back",text:"You can do all three yourself, without asking me: open Account in the app and tap Manage subscription. Cancel whenever you want, pause it for your exams, and in the first 14 days you can get all your money back with one button."}];
  const qrList=()=>{const l=wsSet().quick_replies;return Array.isArray(l)&&l.length?l:QR_DEF};
  const qualN=()=>{const q=+wsSet().qualified_step||3;return Math.max(1,Math.min(finalN()-1,q))};
  /* who wrote a message, in plain words (pure, _t) */
  function whoOf(m,handle){
    if(!m)return"";if(m.dir==="in")return handle?"@"+handle:"Them";
    if(m.automated||m.sent_by==="auto")return"Automation";
    return{app:"You · from this app",instagram:"You · in Instagram",tiktok:"You · in TikTok",manual:"You · marked as sent",log:"Logged by hand",import:"You · imported"}[m.sent_by]||(m.origin==="import"?"You · imported":m.origin==="api"?"You · synced from Instagram":"You");
  }
  /* 9.97.0: which Page and Instagram account the Meta login linked, Messenger, missing permissions, a refused token */
  function metaInfoHTML(ig){
    const st=(ig&&ig.stats)||{};if(!ig||!(st.page_id||st.page_name))return"";
    const chk=V.metaChk,own=isOwner(),known=chk&&chk.ok&&chk.missing,miss=known?chk.missing:st.perm_missing||[],nice=(known?chk.nice:st.perm_nice)||[],extra=(known?chk.extra:st.perm_extra)||[],
      can={instagram_content_publish:"post reels",instagram_manage_comments:"read comments",instagram_manage_insights:"see reel views",pages_read_user_content:"read comments on your Page"},cannot=nice.filter(p=>can[p]);
    let h="<small>Facebook Page: <b>"+E(st.page_name||st.page_id)+"</b> · Instagram: <b>@"+E(ig.username||"")+"</b> · Messenger: "+(st.messenger?'<span class="lc122-ok">on</span>':'<span class="lc122-err">off</span>')+"</small>";
    if(st.needs_reconnect||ig.status==="error")h+='<small class="lc122-err">'+E(ig.last_error||"Meta refused the Page token: press Reconnect and tick your Page and Instagram account.")+"</small>";
    if(miss.length)h+='<small class="lc122-err">Missing in your Meta login: '+E(miss.join(", "))+(own?". Add them to the Facebook Login for Business configuration in the Meta app, then Reconnect.":". Press Reconnect and allow every permission.")+"</small>";
    if(cannot.length)h+='<small class="lc122-err">Not possible yet: '+E(cannot.map(p=>can[p]).join(", "))+(own?". Add "+E(cannot.join(", "))+" to that configuration, then Reconnect.":". Press Reconnect and allow every permission.")+"</small>";
    if(extra.length&&own)h+='<small class="lc122-err">The configuration also asks for '+E(extra.join(", "))+": this app never uses that. Take it out before Meta checks the app.</small>";
    h+='<small class="muted">New messages come in by themselves, within 15 minutes; comments and numbers every 6 hours. At once, the second somebody writes: when the Meta app is Live, its webhook is set up and Meta approved the app.</small>';
    if(chk)h+=chk.ok===false?'<small class="lc122-err">'+E(why(chk))+"</small>":'<small class="'+(chk.alive?"lc122-ok":"lc122-err")+'">'+(chk.alive?"Checked: the Page token works"+(chk.healed?" (renewed just now)":""):E(chk.error||"Meta refused the token"))+(!chk.alive&&chk.meta_error?" · Meta: "+E(chk.meta_error):"")+"</small>";
    return h;
  }
  /* what the platform lets the app send right now (pure, _t): the same rules as the server's /smm/send */
  function windowOf(l,humanAgent,now){
    now=now||Date.now();
    if(!l)return{k:"none",t:""};
    if(l.platform==="tiktok")return{k:"manual",t:"TikTok has no message API for this app: copy the message and send it in TikTok."};
    const fbm=l.platform==="facebook",app=fbm?"Messenger":"Instagram";
    if(l.platform!=="instagram"&&!fbm)return{k:"manual",t:"Send it in the app, then press I sent it."};
    if(!fbm&&l.ref_comment&&!l.last_in_at&&!l.private_reply_at&&l.ref_comment_at&&now-Date.parse(l.ref_comment_at)<7*864e5)return{k:"open",t:"They commented: Instagram allows ONE private reply to that comment (within 7 days). Send it from here."};
    if(!l.can_api&&!l.ext_user_id)return{k:"manual",t:"They have not written you yet: "+app+" does not let an app write first. Copy & open, send it in "+app+"."};
    const li=l.last_in_at?Date.parse(l.last_in_at):0,h=li?(now-li)/3600e3:1e9;
    if(h<24)return{k:"open",t:"Reply window open: "+Math.max(1,Math.floor(24-h))+" h left to send from here.",h:h};
    if(h<168&&humanAgent)return{k:"human",t:"Over 24 h: only a reply you write yourself (human agent), "+Math.max(1,Math.floor((168-h)/24))+" days left.",h:h};
    if(h<168)return{k:"manual",t:"Over 24 h since their last message: "+app+" only accepts it from the "+app+" app now. Copy & open.",h:h};
    return{k:"manual",t:"Their last message is more than 7 days old: send it in "+app+".",h:h};
  }
  /* 9.97.0: the tag engine's facts on a lead: phase, rating, budget, struggles (+ the one-line summary) */
  const PHASE=["","Fase 1: Opener","Fase 2: Vraag/Pijn","Fase 3: Review Link Gestuurd","Fase 4: In App / Review","Fase 5: Pro Aanbod","Fase 6: Klant/Pro"];
  function phaseOf(l){const t=(l.tags||[]).find(x=>/^Fase [1-6]: /.test(x));return t||(l.phase?PHASE[l.phase]:"")}
  function phaseChip(l){const p=phaseOf(l);return p?'<em class="lc122-tag is-phase">'+E(p.replace(/^Fase (\d): .*/,"F$1"))+"</em>":""}
  function tagLine(l){
    const tg=l.tags||[],p=phaseOf(l),el=l.elo||(((tg.find(x=>/^ELO /.test(x))||"").replace(/^ELO /,""))||""),st=tg.filter(x=>/^Struggle: /.test(x)),bud=tg.includes("Geen budget / Kan niet betalen");
    if(!p&&!el&&!st.length&&!bud&&!l.struggle_summary)return"";
    return'<small class="lc122-tagline">'+(p?'<em class="lc122-tag is-phase">'+E(p)+"</em>":"")+(el?'<em class="lc122-tag">ELO '+E(el)+"</em>":"")+st.map(x=>'<em class="lc122-tag">'+E(x)+"</em>").join("")+(bud?'<em class="lc122-tag is-bad">Geen budget / Kan niet betalen</em>':"")+"</small>"
      +(l.struggle_summary?'<small class="lc122-sum">'+E(l.struggle_summary)+"</small>":"");
  }
  const lastBy=l=>!l.last_text?"":l.last_dir==="in"?"":(l.last_auto||l.last_by==="auto")?"Auto: ":"You: ";
  function inboxHTML(){
    const f=V.ibf||{view:"all"},c=(V.ib&&V.ib.counts)||{},L=(V.ib&&V.ib.leads)||[],open=V.ibId;
    const chip=(k,lab)=>'<button type="button" class="lc122-ibv'+((f.view||"all")===k?" is-on":"")+'" data-lc122-ibview="'+k+'">'+E(lab)+(c[k]!=null?" <em>"+nf(c[k])+"</em>":"")+"</button>";
    let list='<div class="lc122-iblist"><form class="lc122-ibq" data-lc122-ibq><input name="q" placeholder="Search @name or notes" value="'+E(f.q||"")+'"><select name="platform"><option value="">All</option><option value="instagram"'+(f.platform==="instagram"?" selected":"")+'>Instagram</option><option value="facebook"'+(f.platform==="facebook"?" selected":"")+'>Messenger</option><option value="tiktok"'+(f.platform==="tiktok"?" selected":"")+">TikTok</option></select></form>"
      +'<div class="lc122-ibviews">'+chip("all","All")+chip("new","New leads")+chip("unread","Unread")+chip("reply","Needs a reply")+chip("drafts","Drafts")+chip("pinned","Pinned")+chip("dm_ig","DM flow IG")+chip("dm_tt","DM flow TT")
        +(V.ib&&V.ib.app?chip("vip","VIP")+chip("pro","Pro")+chip("ebook","E-book buyers")+chip("trial","Trial / payment")+chip("direct","Direct / referral"):"")+"</div>"+'<div class="lc122-ibtools"><button type="button" class="btn btn-ghost btn-sm" data-lc122-retag>'+ic("tags")+' Fix tags now</button><button type="button" class="btn btn-ghost btn-sm" data-lc122-opendrafts>'+ic("pen-to-square")+" Draft for open leads</button>"+(canEdit()?'<button type="button" class="btn btn-ghost btn-sm" data-lc122-tagall>'+ic("wand-magic-sparkles")+" Analyze & tag all leads</button>":"")+"</div>"+(V.tagmsg?'<p class="small" data-lc122-tagmsg>'+E(V.tagmsg)+"</p>":'<p class="small" data-lc122-tagmsg hidden></p>')+addTriggerHTML();
    if(!V.ib)list+='<p class="muted small">Loading…</p>';
    else if(V.ib.ok===false)list+='<p class="lc122-err">'+E(why(V.ib))+"</p>";
    else if(!L.length&&!((V.ib.members||[]).length))list+='<p class="muted small">Nobody here. People come in from DMs and comments (Instagram connected), Sync all DMs, the Import tab or Add lead.</p>';
    else list+=L.map(l=>'<button type="button" class="lc122-ibrow'+(l.id===open?" is-open":"")+(l.unread?" is-unread":"")+'" data-lc122-ibopen="'+E(l.id)+'"><span class="lc122-av">'+E(String(l.handle||l.display_name||"?").charAt(0).toUpperCase())+"</span>"
      +'<span class="lc122-ibmain"><b>@'+E(l.handle||"unknown")+"</b>"+(l.display_name?" <small>"+E(l.display_name)+"</small>":"")+'<small class="lc122-ibprev">'+E(lastBy(l))+E(l.last_text||(l.last_dir?"Message taken back or removed":"No messages yet"))+"</small></span>"
      +'<span class="lc122-ibside"><small>'+E(ago(l.last_at))+"</small>"+(l.unread?'<i class="lc122-dot" title="Unread"></i>':"")+(+l.drafts?'<em class="lc122-ibd">'+ic("pen")+" draft</em>":"")+(l.platform==="tiktok"?'<em class="lc122-ibp">TikTok</em>':l.platform==="facebook"?'<em class="lc122-ibp">Messenger</em>':"")+phaseChip(l)
      +'<em class="lc122-stg">'+(l.outcome?E(l.outcome):+l.stage?l.stage+". "+E(stepName(+l.stage)):"New")+"</em>"+(l.app_tier&&l.app_tier!=="free"?'<em class="lc122-tag is-ok">'+E(TIERN[l.app_tier]||l.app_tier)+"</em>":"")+(l.app_ebook?'<em class="lc122-tag">E-book</em>':"")+((l.tags||[]).includes("new_lead")?'<em class="lc122-tag is-new">New lead · '+(l.platform==="tiktok"?"TT":l.platform==="facebook"?"FB":"IG")+"</em>":"")+((l.tags||[]).includes("dm_funnel")?'<em class="lc122-tag is-ok">In the app</em>':"")+"</span></button>").join("");
    if(V.ib&&(V.ib.members||[]).length)list+='<p class="small muted lc122-ibsep">'+(f.view==="direct"?"Customers who came in directly or through a referral (no DM flow):":"Customers without a DM lead:")+"</p>"+V.ib.members.map(m=>{const a=m.app||{},mm=a.member||{};return'<button type="button" class="lc122-ibrow is-member'+(V.pfEmail===m.email?" is-open":"")+'" data-lc122-member="'+E(m.email)+'"><span class="lc122-av">'+E(String(mm.name||m.email||"?").charAt(0).toUpperCase())+'</span><span class="lc122-ibmain"><b>'+E(mm.name||m.email)+'</b><small class="lc122-ibprev">'+E(m.email)+(mm.attr_platform?" · "+E(mm.attr_platform):"")+(mm.referred?" · referral":"")+'</small></span><span class="lc122-ibside"><em class="lc122-tag is-ok">'+E(TIERN[a.tier]||"Free")+"</em>"+(a.ebook?'<em class="lc122-tag">E-book</em>':"")+(a.trialing?'<em class="lc122-tag is-new">Trial</em>':"")+"</span></button>"}).join("");
    list+="</div>";
    const pfOn=!!(open||V.pfEmail);
    return'<div class="lc122-ib'+(open?" has-open":"")+(pfOn?" has-pf":"")+(V.pfEmail&&!open?" has-member":"")+'">'+list+'<div class="lc122-chat" data-lc122-chat>'+chatHTML()+'</div><aside class="lc122-pfbox" data-lc122-pfbox>'+(pfOn?profileHTML():"")+"</aside></div>";
  }
  /* 9.130.0 (LC183): a message they took back ("unsend") or you removed shows that, never the words */
  const bodyOf=m=>m.unsent?'<span class="lc122-gone">'+(m.dir==="in"?"They took this message back.":"You took this message back.")+"</span>":m.removed?'<span class="lc122-gone">Removed from the app.</span>':"<span>"+E(m.body)+"</span>";
  function chatHTML(){
    if(!V.ibId)return'<div class="lc122-chatempty">'+ic("comments")+'<p class="muted">Pick a person on the left to read the chat, see the draft and answer.</p><p class="small muted">Sending from here uses the platform\'s official API, only to people who wrote you, inside the platform\'s reply window, one message at a time, pressed by you. Everything else is Copy & open: you send it in the Instagram or TikTok app yourself.</p></div>';
    const r=V.ibLead;if(!r)return'<p class="muted">Loading…</p>';if(r.ok===false)return'<p class="lc122-err">'+E(why(r))+"</p>";
    const l=r.lead||{},row=((V.ib&&V.ib.leads)||[]).find(x=>x.id===l.id)||{},win=windowOf(Object.assign({can_api:!!l.ext_user_id},l),!!wsSet().human_agent),ro=canEdit()?"":" disabled";
    const msgs=(r.messages||[]).map(m=>'<div class="lc122-msg '+(m.dir==="in"?"is-in":"is-out")+(m.automated||m.sent_by==="auto"?" is-auto":"")+(m.unsent||m.removed?" is-gone":"")+'"><small class="lc122-by">'+E(whoOf(m,l.handle))+(m.variant?" · version "+E(m.variant):"")+"</small>"+bodyOf(m)+"<small>"+E(new Date(m.at).toLocaleString("en-GB",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"}))+(m.stage?" · step "+E(m.stage):"")+(m.edited?" · changed by them":"")+(canEdit()&&!m.unsent&&!m.removed?' · <button type="button" class="lc122-rm" data-lc122-rmmsg="'+E(m.id)+'">Remove</button>':"")+"</small></div>").join("")||'<p class="muted small">No messages yet.</p>';
    const pend=(r.drafts||[]).filter(x=>x.status==="pending"),d=pend.find(x=>x.kind==="opener_reply")||pend[0],prof=l.handle?(l.platform==="tiktok"?"https://www.tiktok.com/@"+encodeURIComponent(l.handle):"https://instagram.com/"+encodeURIComponent(l.handle)):"";
    const steps=allN().map(n=>'<option value="'+n+'"'+(+l.stage===n?" selected":"")+">"+(n?n+". "+E(stepName(n)):"0. New")+"</option>").join("");
    return'<div class="lc122-chathead"><button type="button" class="btn btn-quiet btn-sm lc122-back" data-lc122-ibback>'+ic("arrow-left")+'</button><div><b>@'+E(l.handle||"lead")+"</b>"+(l.display_name?" <small>"+E(l.display_name)+"</small>":"")
      +tagLine(l)+'<small class="muted">'+E(l.platform==="tiktok"?"TikTok":l.platform==="facebook"?"Messenger":"Instagram")+" · "+E(SRC[l.source]||l.source)+(prof?' · <a href="'+E(prof)+'" target="_blank" rel="noopener">profile</a>':"")+"</small></div>"
      +'<div class="lc122-chatctl lc122-onbhost"><select data-lc122-ibstage="'+E(l.id)+'"'+ro+">"+steps+'</select>'+(onbOwn()&&canEdit()&&(l.platform==="instagram"||l.platform==="facebook")?'<button type="button" class="btn btn-ghost btn-sm" data-lc122-onblead="'+E(l.id)+'" data-mode="msg" title="Copy a message with their personal app link">'+ic("link")+" App link</button>":"")+(onbOwn()&&canEdit()&&typeof LC185!=="undefined"?'<button type="button" class="btn btn-ghost btn-sm" data-lc122-talk="'+E(l.chess_name||"")+'" title="Their username in the link, what happened in their game, and the first month: the texts to copy">'+ic("comments")+" Their game</button>":"")+'<button type="button" class="btn btn-ghost btn-sm" data-lc122-lead="'+E(l.id)+'" data-lc122-details>'+ic("id-card")+" Details</button></div></div>"
      +'<p class="lc122-win k-'+win.k+'">'+ic(win.k==="open"?"circle-check":win.k==="human"?"user-pen":"hand")+" "+E(win.t)+"</p>"+((l.tags||[]).indexOf("opt_out")>=0?'<p class="lc122-win k-manual">'+ic("hand")+" They asked you to stop. The app sends and drafts nothing for them any more. “Start” from them switches it on again.</p>":"")
      +'<div class="lc122-thread lc122-chatthread" data-lc122-thread>'+msgs+"</div>"
      +(canEdit()?'<div class="lc122-compose" data-lc122-compose data-lc122-handle="'+E(l.handle||"")+'" data-lc122-plat="'+E(l.platform||"instagram")+'"'+(d?' data-lc122-draft="'+E(d.id)+'"':"")+">"
        +(d?'<small class="muted">Draft: '+E((d.kind||"").replace("_"," "))+(d.variant?" · version "+E(d.variant):"")+(d.reason?" · "+E(d.reason):"")+"</small>":'<small class="muted">Write a reply. It goes out only when you press Send.</small>')
        +'<textarea rows="3" maxlength="1000" placeholder="Your message…">'+E(d?d.body:"")+"</textarea>"
        +'<div class="lc122-qrrow"><select data-lc122-qr aria-label="Quick reply"><option value="">Quick reply…</option>'+qrList().map((q,i)=>'<option value="'+i+'">'+E(q.title)+"</option>").join("")+"</select>"+(onbOwn()&&typeof LC187!=="undefined"?LC187.chatHTML(l,WS):"")   /* 9.134.0: the free lesson that fits, with their own link */
        +(S&&S.workspace&&S.workspace.kind==="owner"?'<details class="lc122-inv"><summary class="small">'+ic("link")+' Personal app link</summary><form class="lc122-mini" data-lc122-invform data-id="'+E(l.id)+'"><select name="site"><option value="chesscom">Chess.com</option><option value="lichess">Lichess</option></select><input name="user" placeholder="Their username (for the review)" autocapitalize="off" spellcheck="false"><button class="btn btn-ghost btn-sm" type="submit">Make the link</button></form><small class="muted">The link takes this chat along into the app. When they sign in, Kyenzo\'s first message there shows their biggest blunder as a picture.</small></details>':"")+"</div>"
        +'<div class="btn-row"><button type="button" class="btn btn-primary btn-sm" data-lc122-ibsend'+(win.k==="manual"?' title="This one goes through Copy & open"':"")+">"+ic(win.k==="manual"?"copy":"paper-plane")+(win.k==="manual"?" Copy & open":" Send")+"</button>"
        +(win.k!=="manual"?'<button type="button" class="btn btn-ghost btn-sm" data-lc122-ibcopy>'+ic("copy")+" Copy & open</button>":"")
        +'<button type="button" class="btn btn-ghost btn-sm" data-lc122-ibsent>'+ic("check")+" I sent it</button>"
        +(S&&S.ai&&S.ai.has_key?'<button type="button" class="btn btn-quiet btn-sm" data-lc122-ibai="'+E(l.id)+'">'+ic("wand-magic-sparkles")+" Suggest</button>":"")
        +(d?'<button type="button" class="btn btn-quiet btn-sm" data-lc122-ibdiscard>Discard draft</button>':"")+"</div>"
        +'<details class="lc122-det"><summary class="small">They wrote somewhere else? Log it</summary><form data-lc122-logmsg data-id="'+E(l.id)+'" class="lc122-mini"><select name="dir"><option value="in">They wrote</option><option value="out">I wrote</option></select><input name="body" placeholder="The message"><button class="btn btn-ghost btn-sm" type="submit">Log</button></form></details></div>':"");
  }
  async function loadInbox(keepOpen){
    const f=V.ibf||{view:"all"};V.ib=await rpc("smm_inbox",{p_ws:WS,p_filter:f,p_limit:300});
    if(keepOpen&&V.ibId)V.ibLead=await rpc("smm_lead_get",{p_ws:WS,p_lead:V.ibId});
  }
  async function openChat(id){
    V.ibId=id;V.ibLead=null;V.pfEmail=null;loadProfile(id,null);if(tab!=="inbox"){tab="inbox";lsSet("lc122-tab",tab)}paint();
    const [r]=await Promise.all([rpc("smm_lead_get",{p_ws:WS,p_lead:id}),rpc("smm_lead_seen",{p_ws:WS,p_lead:id})]);
    V.ibLead=r;if(!V.ib)await loadInbox(false);else{const x=(V.ib.leads||[]).find(y=>y.id===id);if(x&&x.unread){x.unread=false;if(V.ib.counts&&V.ib.counts.unread)V.ib.counts.unread--}}
    paint();const th=Q("[data-lc122-thread]");if(th)th.scrollTop=th.scrollHeight;
  }
  /* the composer: a typed reply becomes a draft first, then the same /send path as every draft (server checks the window) */
  async function composeSend(btn,mode){
    const c=btn.closest("[data-lc122-compose]");if(!c)return;const ta=Q("textarea",c),body=(ta&&ta.value||"").trim();if(!body){say("Write a message first.","bad");return}
    let did=c.getAttribute("data-lc122-draft");
    if(!did){const r=await rpc("smm_reply_draft",{p_ws:WS,p_lead:V.ibId,p_body:body});if(!r.ok){say(why(r),"bad");return}did=r.draft;c.setAttribute("data-lc122-draft",did)}
    const handle=c.getAttribute("data-lc122-handle"),plat=c.getAttribute("data-lc122-plat");
    if(mode==="sent"){const r=await rpc("smm_draft_update",{p_ws:WS,p_draft:did,p_body:body,p_status:"sent"});say(r.ok?"Marked as sent.":why(r),r.ok?"good":"bad");await afterChat();return}
    if(mode==="copy"){await rpc("smm_draft_update",{p_ws:WS,p_draft:did,p_body:body,p_status:null});let ok=false;try{ok=await copyText(body)}catch(x){}say(ok?"Copied. Paste it in the chat, send it, then press I sent it.":"Copy it by hand.");if(handle)window.open(igLink(plat,handle),"_blank","noopener");await afterChat();return}
    btn.disabled=true;const r=await fn("/send",{ws:WS,draft:did,text:body});btn.disabled=false;
    if(r.ok){say("Sent.","good");await afterChat();return}
    if(r.manual){let ok=false;try{ok=await copyText(body)}catch(x){}say((r.error||"Send it in the app.")+(ok?" (copied)":""),"");if(r.open||handle)window.open(r.open||igLink(plat,handle),"_blank","noopener");await afterChat();return}
    say("Not sent: "+(r.error||"?"),"bad");
  }
  async function linkApp(email){
    const lid=V.ibId;if(!lid)return;const r=await rpc("smm_lead_link",{p_ws:WS,p_lead:lid,p_email:email||null});
    say(r.ok?(email?"Linked to the app account.":"Unlinked."):r.error==="email"?"That is not an e-mail address.":why(r),r.ok?"good":"bad");if(r.ok)loadProfile(lid,null);
  }
  /* "Generate B (Challenger)": the server writes it (AI on the workspace key, else the rules); it lands in the box to edit, nothing is saved or sent */
  async function genB(btn){
    const [tg,nn]=btn.getAttribute("data-lc122-genb").split("|"),box=btn.closest("[data-lc122-msg]")||btn.closest("[data-lc122-opform]");if(!box)return;
    const champ=((Q("[data-lc122-champ]",box)||Q('[name="a_text"]',box))||{}).value||"",out=Q("[data-lc122-chal]",box)||Q('[name="b_text"]',box);
    const stp=(stgs().find(x=>x.n===+nn)||{}),goal=tg==="trigger"?"Start the talk: thank them for the "+(box.getAttribute("data-trigger")||"interaction")+" and ask one easy question":(stp.goal||GOALS[+nn]||"");
    btn.disabled=true;say("Writing a challenger…");
    const r=await fn("/challenger",{ws:WS,target:tg,stage:+nn||1,champion:champ,goal:goal,trigger:box.getAttribute("data-trigger")||""});btn.disabled=false;
    if(r.ok&&r.text&&out){out.value=r.text;try{out.focus()}catch(x){}const w=Q("[data-lc122-why]",box);if(w&&!w.value&&r.why)w.value=r.why;say((r.by==="ai"?"The AI wrote B in your style":"The rules wrote B (add an AI key for your own style)")+": edit it, then save or propose it.","good")}
    else say(r.error||"No challenger.","bad");
  }
  async function afterChat(){S=await rpc("smm_state",{p_ws:WS});await loadInbox(true);paint();const th=Q("[data-lc122-thread]");if(th)th.scrollTop=th.scrollHeight}

  /* --- the Playbook: per step what we do, the champion and the challenger, both editable; own steps --- */
  const champOf=(target,n)=>{if(target==="opener"){const a=(S&&S.automations&&S.automations.dm_opener)||{};return(a.config&&a.config.template)||""}const s=stgs().find(x=>x.n===n)||{};return target==="stage"?s.script||"":s.followup||""};
  const testOf=(target,n)=>((V.ab&&V.ab.tests)||[]).filter(t=>t.target===target&&(target==="opener"||+t.stage===+n)&&["proposed","running","paused"].indexOf(t.status)>=0).sort((a,b)=>(a.status==="proposed")-(b.status==="proposed"))[0]||null;
  function msgBlock(target,n,label,help){
    const key=target+"|"+(n||0),champ=champOf(target,n),t=testOf(target,n),st=(V.ab&&V.ab.settings)||{},ro=canEdit()?"":" readonly",live=t&&t.status!=="proposed",j=live?abJudge(t,st):null,num=t&&t.numbers||{};
    const stat=(x,p)=>bar(p,(x&&x.sent?nf(x.sent)+" leads · "+(pct(x[j.key],x.sent)==null?"–":pct(x[j.key],x.sent)+"% "+metricName(j)):"no leads yet")+" · "+nf(+((x||{}).sent)||0)+" / "+j.minN);
    let h='<div class="lc122-msgb"'+(t?' data-lc122-cc="'+E(t.id)+'"':"")+' data-lc122-msg="'+E(key)+'"><div class="lc122-h"><h3>'+E(label)+"</h3>"+(t?'<span class="lc122-stg'+(t.status==="proposed"?" is-wait":"")+'">'+(t.status==="proposed"?"challenger waits for your OK":t.status==="paused"?"test paused":"A/B test running")+"</span>":"")+"</div>"
      +(help?'<p class="small muted">'+E(help)+"</p>":"");
    h+='<div class="lc122-ab"><div class="lc122-abv"><b>'+ic("crown")+' Champion</b><small class="muted">'+(live?"Version A of the test: half of the new leads get it.":"The message that goes out now.")+"</small>"
      +'<textarea data-lc122-champ rows="4" maxlength="2000"'+ro+' placeholder="Write the message…">'+E(champ)+"</textarea>"
      +(live?stat(num.A,j.progA):"")
      +(canEdit()?'<div class="btn-row"><button type="button" class="btn btn-primary btn-sm" data-lc122-champsave="'+E(key)+'">Save champion</button></div>':"")+"</div>";
    h+='<div class="lc122-abv is-chal"><b>'+ic("flask")+" Challenger</b>";
    if(!t)h+=canEdit()?'<small class="muted">A new version to test against the champion. Nothing goes out before you press Approve & Launch.</small><textarea data-lc122-chal rows="4" maxlength="2000" placeholder="Write a version to test…"></textarea><input data-lc122-why maxlength="400" placeholder="Why should it win? (optional)"><div class="btn-row"><button type="button" class="btn btn-ghost btn-sm" data-lc122-genb="'+E(target+"|"+(n||1))+'">'+ic("wand-magic-sparkles")+' Generate B (Challenger)</button><button type="button" class="btn btn-ghost btn-sm" data-lc122-chalnew="'+E(key)+'">Propose challenger</button></div>':'<small class="muted">No challenger.</small>';
    else{
      h+='<small class="muted">'+(t.status==="proposed"?"Proposed by "+E({ai:"the AI",rules:"the rules",data:"your DMs",human:"you"}[t.proposed_by]||t.proposed_by||"you")+". Not live yet.":"Version B: the other half of the new leads.")+"</small>"
        +'<textarea name="b_text" rows="4" maxlength="2000"'+ro+">"+E(t.b_text)+"</textarea>"+(live?stat(num.B,j.progB):"")
        +(t.hypothesis&&t.hypothesis.why?'<small class="muted">Why: '+E(t.hypothesis.why)+"</small>":"");
      if(canEdit()){
        if(t.status==="proposed")h+='<div class="btn-row"><button type="button" class="btn btn-ghost btn-sm" data-lc122-genb="'+E(target+"|"+(n||1))+'">'+ic("wand-magic-sparkles")+' Generate B again</button></div><label class="small">Leads per version before a winner<input type="number" name="min_n" min="5" max="5000" value="'+E(t.min_n||st.ab_min_n||30)+'"></label><div class="btn-row"><button type="button" class="btn btn-primary btn-sm" data-lc122-launch="'+E(t.id)+'">'+ic("rocket")+' Approve & Launch</button><button type="button" class="btn btn-ghost btn-sm" data-lc122-chalsave="'+E(t.id)+'">Save</button><button type="button" class="btn btn-quiet btn-sm" data-lc122-reject="'+E(t.id)+'">Reject</button></div>';
        else h+='<div class="btn-row"><button type="button" class="btn btn-ghost btn-sm" data-lc122-chalsave="'+E(t.id)+'">Save challenger</button></div>';
      }
    }
    h+="</div></div>";
    if(live){
      const v=t.status==="paused"?"Paused.":!j.canDeclare?"Sample: "+nf(+((num.A||{}).sent)||0)+" + "+nf(+((num.B||{}).sent)||0)+". "+nf(j.need)+" more before the numbers say anything.":j.winner?"<b>"+(j.winner==="B"?"The challenger":"The champion")+" wins</b>: "+j.rb+"% vs "+j.ra+"% "+metricName(j)+".":"No clear winner yet: keep it running.";
      h+='<p class="small">'+v+"</p>"+(canEdit()?'<div class="btn-row"><button type="button" class="btn btn-primary btn-sm" data-lc122-win="'+E(t.id)+"|"+(j.winner||"B")+'"'+(j.canDeclare?"":" disabled")+">"+(j.winner==="A"?"Keep the champion":"Promote the challenger")+'</button><button type="button" class="btn btn-quiet btn-sm" data-lc122-abst="'+E(t.id)+"|"+(t.status==="running"?"paused":"running")+'">'+(t.status==="running"?"Pause":"Resume")+'</button><button type="button" class="btn btn-quiet btn-sm" data-lc122-abstop="'+E(t.id)+'">Stop: keep the champion</button></div>':"");
    }
    return h+"</div>";
  }
  function stepCard(s){
    const fin=finalN(),n=s.n,isFin=n===fin,ro=canEdit()?"":" disabled",sr=wsSet().stage_rules||DEF_RULES,words=(sr[n]||sr[String(n)]||[]).join(", ");
    let h='<section class="lc122-card lc122-pstep'+(isFin?" is-final":"")+'" data-lc122-pstep="'+n+'"><div class="lc122-h"><h2><span class="lc122-num">'+n+"</span> "+E(s.name)+(isFin?' <small class="muted">closing step</small>':n===1?' <small class="muted">first contact</small>':"")+"</h2>"
      +(canEdit()&&n>1&&!isFin?'<button type="button" class="btn btn-quiet btn-sm" data-lc122-rmstep="'+n+'">'+ic("trash")+" Remove</button>":"")+"</div>"
      +'<p class="lc122-goal">'+ic("bullseye")+' <b>Goal of this step:</b> '+E(s.goal||GOALS[n]||(isFin?"Won, stalled or lost: the talk ends here":"(write it below)"))+(s.goal?"":' <small class="muted">(default)</small>')+"</p>";
    h+='<form class="lc122-form" data-lc122-stepform="'+n+'"><div class="lc122-grid"><label>Name<input name="name" maxlength="60" value="'+E(s.name)+'"'+ro+"></label>"
      +(isFin?"":'<label>Follow-up after (hours of silence, 0 = never)<input name="timer" type="number" min="0" max="720" value="'+E(Math.round((+s.timer_minutes||0)/60))+'"'+ro+"></label>")+"</div>"
      +'<label>What we do at this step<textarea name="goal" rows="2" maxlength="600" placeholder="'+E(GOALS[n]||(isFin?"Won, stalled or lost: the talk ends here":"The aim of this step, in your words"))+'"'+ro+">"+E(s.goal||"")+"</textarea></label>"
      +(n>1&&!isFin?'<label>Step words (comma): a message you send with one of these moves the lead to this step<input name="words" value="'+E(words)+'"'+ro+"></label>":"")
      +(canEdit()?'<div class="btn-row"><button class="btn btn-ghost btn-sm" type="submit">Save step</button></div>':"")+"</form>";
    if(n===1)h+=msgBlock("opener",null,"Default first message (opener)","Goes out when someone writes you first and no trigger opener below fits (Automations: Inbound DM → first reply), and is the draft for new follows and likes without their own opener.")+openersHTML();
    if(!isFin)h+=msgBlock("stage",n,n===1?"Your answer when they reply to the opener":"Message at this step","Becomes the draft when a lead at this step answers you. Never sent by itself.");
    if(!isFin)h+=msgBlock("followup",n,"Follow-up when they go quiet","Becomes a draft when a lead stays silent longer than the follow-up time after your last message. Never sent by itself.");
    else h+='<p class="small muted">Leads end here as won, stalled or lost. No message at this step.</p>';
    return h+"</section>";
  }
  function playbookHTML(){
    const st=stgs(),fin=finalN(),ro=canEdit()?"":" disabled";
    if(!st.length)return'<p class="muted">No steps yet.</p>';
    let h=styleCardHTML()+scriptCardHTML()+'<section class="lc122-card"><h2>'+ic("route")+' Your DM playbook</h2><p class="small muted">Every step of the talk: what you do there, the message that works now (the Champion) and the one you test against it (the Challenger). Edit both here. A new challenger never goes out before you press Approve & Launch; editing a message while its test runs restarts the test (the numbers so far stay in the history).</p>'
      +'<div class="lc122-bar"><label>Counts as qualified from step<select data-lc122-qual'+ro+">"+workN().map(n=>'<option value="'+n+'"'+(qualN()===n?" selected":"")+">"+n+". "+E(stepName(n))+"</option>").join("")+'</select></label><button type="button" class="btn btn-ghost btn-sm" data-lc122-tab="ab">'+ic("clock-rotate-left")+" A/B history & settings</button></div></section>";
    if(!V.ab)h+='<p class="muted small">Loading the tests…</p>';
    st.forEach(s=>{h+=stepCard(s);if(canEdit()&&s.n<fin&&fin<12)h+='<div class="lc122-addstep"><button type="button" class="btn btn-ghost btn-sm" data-lc122-addstep="'+s.n+'">'+ic("plus")+" Add a step after step "+s.n+"</button></div>"});
    h+='<section class="lc122-card" data-lc122-qrcard><h2>'+ic("bolt")+' Quick replies</h2><p class="small muted">One tap in the Inbox composer. One per line: <code>Title | text</code>. {first_name} and {app_link} are filled in (the app link after you make one).</p>'
      +(canEdit()?'<form class="lc122-form" data-lc122-qrform><textarea name="qr" rows="6">'+E(qrList().map(q=>q.title+" | "+q.text).join("\n"))+'</textarea><div class="btn-row"><button class="btn btn-primary btn-sm" type="submit">Save quick replies</button></div></form>':'<ul>'+qrList().map(q=>"<li><b>"+E(q.title)+"</b></li>").join("")+"</ul>")+"</section>";
    return h;
  }
  /* ---------------- 9.93.0 (LC122e): openers per trigger, the CRM inbox + profile card, content concepts, the KPI model ---------------- */
  const TRIG=[["comment","Comment on a post / reel","comment"],["like","New like","heart"],["follow","New follow","user-plus"],["story","Story reply","circle-play"],["dm","First DM","envelope"]];
  const ANS=[["rating","They give a rating"],["yes","They say yes / interested"],["question","They ask a question"],["no","They say no / not now"],["any","Anything else"]];
  /* the level of an XP total, the same curve as the app's top bar (pure, _t) */
  const levelOfXp=xp=>{const v=Math.max(0,+xp||0);return 1+Math.floor(Math.sqrt(v/60))};
  /* --- Playbook: openers per trigger (step 1) --- */
  function openerCard(o){
    const ro=canEdit()?"":" readonly",n=o.numbers||{},A=n.A||{},Bn=n.B||{},id=o.id||"new-"+o.trigger,isNew=!o.id;
    const fu=t=>((o.followups||[]).find(x=>x.when===t)||{}).text||"";
    return'<form class="lc122-op" data-lc122-opform="'+E(id)+'"'+(o.id?' data-id="'+E(o.id)+'"':"")+' data-trigger="'+E(o.trigger)+'">'
      +'<div class="lc122-h"><b>'+ic((TRIG.find(x=>x[0]===o.trigger)||[])[2]||"bolt")+" "+E(o.name||(isNew?"New opener":"Opener"))+'</b><label class="lc122-ck"><input type="checkbox" name="enabled"'+(o.enabled!==false?" checked":"")+(ro?" disabled":"")+"> On</label></div>"
      +'<div class="lc122-grid"><label>Name<input name="name" maxlength="60" value="'+E(o.name||"")+'"'+ro+' placeholder="e.g. Reel CTA: roadmap"></label>'
      +(o.trigger==="comment"?'<label>Keywords (comma; empty = every comment)<input name="keywords" value="'+E((o.keywords||[]).join(", "))+'"'+ro+' placeholder="roadmap, plan, elo"></label>':"")+"</div>"
      +'<div class="lc122-ab"><div class="lc122-abv"><b>'+ic("crown")+' Champion (A)</b><textarea name="a_text" rows="3" maxlength="1000"'+ro+' placeholder="Hey {first_name}! …">'+E(o.a_text||"")+"</textarea>"+(o.id?'<small class="muted">'+nf(A.sent)+" sent · "+(pct(A.replied,A.sent)==null?"–":pct(A.replied,A.sent)+"%")+" answered · "+nf(A.won)+" won</small>":"")+"</div>"
      +'<div class="lc122-abv is-chal"><b>'+ic("flask")+' Challenger (B)</b><textarea name="b_text" rows="3" maxlength="1000"'+ro+' placeholder="A second version to test against A">'+E(o.b_text||"")+"</textarea>"
      +(o.id&&o.b_on?'<small class="muted">'+nf(Bn.sent)+" sent · "+(pct(Bn.replied,Bn.sent)==null?"–":pct(Bn.replied,Bn.sent)+"%")+" answered · "+nf(Bn.won)+" won</small>":"")
      +(canEdit()?'<div class="btn-row"><button type="button" class="btn btn-ghost btn-sm" data-lc122-genb="trigger|1">'+ic("wand-magic-sparkles")+' Generate B (Challenger)</button><label class="lc122-ck"><input type="checkbox" name="b_on"'+(o.b_on?" checked":"")+"> Test B against A (50/50)</label></div>":"")+"</div></div>"
      +'<details class="lc122-det"'+(fu("rating")||fu("yes")||fu("any")?"":" open")+'><summary>Follow-up drafts per answer (drafted when they answer this opener; never sent by itself)</summary><div class="lc122-grid">'
      +ANS.map(a=>'<label>'+E(a[1])+'<textarea name="fu_'+a[0]+'" rows="2" maxlength="1000"'+ro+">"+E(fu(a[0]))+"</textarea></label>").join("")+"</div></details>"
      +(canEdit()?'<div class="btn-row"><button class="btn btn-primary btn-sm" type="submit">Save opener</button>'+(o.id?'<button type="button" class="btn btn-quiet btn-sm" data-lc122-opdel="'+E(o.id)+'">'+ic("trash")+" Delete</button>":'<button type="button" class="btn btn-quiet btn-sm" data-lc122-opcancel>Cancel</button>')+"</div>":"")
      +"</form>";
  }
  function openersHTML(){
    const L=(V.op&&V.op.openers)||[];
    let h='<div class="lc122-ops" data-lc122-ops><h3>'+ic("bolt")+" Openers per trigger</h3><p class=\"small muted\">Each trigger gets its own first message. A comment, like, follow, story reply or first DM makes the person a <b>New lead</b> in the Inbox with this opener ready as a draft (Instagram only lets the app send it in a reply window: a comment gets one private reply, a DM a 24-hour window; likes and follows are always Copy & open). When they answer, the follow-up for their kind of answer is drafted. A comment opener with keywords wins over one without; without any opener the automations' own texts stay in use.</p>";
    if(!V.op)return h+'<p class="muted small">Loading…</p></div>';
    if(V.op.ok===false)return h+'<p class="lc122-err">'+E(why(V.op))+"</p></div>";
    TRIG.forEach(tr=>{
      const mine=L.filter(o=>o.trigger===tr[0]);
      h+='<div class="lc122-optr"><div class="lc122-h"><b>'+ic(tr[2])+" "+E(tr[1])+'</b><small class="muted">'+(mine.length?nf(mine.length)+" opener"+(mine.length>1?"s":""):"none yet")+"</small>"
        +(canEdit()?'<button type="button" class="btn btn-ghost btn-sm" data-lc122-opnew="'+tr[0]+'">'+ic("plus")+" New opener</button>":"")+"</div>"
        +mine.map(openerCard).join("")+(V.opNew===tr[0]?openerCard({trigger:tr[0],enabled:true}):"")+"</div>";
    });
    return h+"</div>";
  }
  /* --- Inbox: CRM views, members without a lead, the profile card --- */
  const TIERN={vip:"VIP",pro:"Pro",kids:"Kids",free:"Free"};
  function profileHTML(){
    const p=V.pf;if(!p)return'<p class="muted small">Loading the profile…</p>';
    if(p.ok===false)return'<p class="lc122-err">'+E(why(p))+"</p>";
    const l=p.lead||{},a=p.account||{},d=p.data||{},pr=d.progress||{},tr=a.trial||{},lic=a.licence||{},mem=a.member||{},pay=a.payments||{};
    let h='<div class="lc122-pf"><div class="lc122-h"><b>'+ic("id-card")+" Profile</b>"+(V.pfMember?'<button type="button" class="btn btn-quiet btn-sm lc122-back" data-lc122-pfclose>'+ic("xmark")+"</button>":"")+"</div>";
    if(l.id)h+='<p class="small">'+E(l.platform==="tiktok"?"TikTok":"Instagram")+" · "+E((TRIG.find(x=>x[0]===l.trigger)||[0,SRC[l.source]||l.source||""])[1])+"<br>"+(l.tags||[]).map(t=>'<em class="lc122-tag'+(t==="new_lead"?" is-new":"")+'">'+E(t==="new_lead"?"New lead":t)+"</em>").join(" ")+"</p>";
    if(!p.app)return h+'<p class="small muted">App data (level, rating, subscription) is only shown in the owner workspace.</p></div>';
    try{if(V.ph&&typeof LC188!=="undefined")h+=LC188.personHTML(V.ph)}catch(e){}
    if(!p.email){
      h+='<p class="small muted">Not linked to an app account yet.</p>'+((p.suggest||[]).length?'<p class="small"><b>Possible match</b></p>'+p.suggest.map(s=>'<button type="button" class="btn btn-ghost btn-sm" data-lc122-link="'+E(s.email)+'">'+E(s.email)+" <small>("+E(s.why)+")</small></button>").join(""):"")
        +(canEdit()&&l.id?'<form class="lc122-mini" data-lc122-linkform><input name="email" type="email" placeholder="Their app e-mail"><button class="btn btn-ghost btn-sm" type="submit">Link</button></form>':"");
      return h+"</div>";
    }
    const xp=+pr.xp||0,lv=levelOfXp(xp);
    h+='<p class="small"><b>'+E(mem.name||p.email)+"</b><br><small class=\"muted\">"+E(p.email)+(mem.created_at?" · in the app since "+E(new Date(mem.created_at).toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"})):"")+(mem.last_active_at?" · active "+E(ago(mem.last_active_at)):"")+"</small></p>"
      +'<div class="lc122-pfg">'+card("Level","Lv "+lv,nf(Math.round(xp))+" XP","is-main")+card("Plan",E(TIERN[a.tier]||"Free"),(lic.plan?E(lic.plan):"")+(lic.expires_at?" · until "+E(new Date(lic.expires_at).toLocaleDateString("en-GB",{day:"numeric",month:"short"})):""),a.tier==="vip"||a.tier==="pro"?"is-good":"")+"</div>";
    const ch=(d.chess||[]),pn=d.profile_names||{};
    h+='<p class="small"><b>Chess</b><br>'+(ch.length?ch.map(c=>E(c.site==="lichess"?"Lichess":"Chess.com")+': <a href="'+E(c.site==="lichess"?"https://lichess.org/@/"+c.uname:"https://www.chess.com/member/"+c.uname)+'" target="_blank" rel="noopener">'+E(c.uname)+"</a> · "+(c.rating?nf(c.rating)+" Elo":"rating unknown")+(c.peak&&c.peak>c.rating?" (peak "+nf(c.peak)+")":"")).join("<br>"):(pn.chesscom||pn.lichess?E([pn.chesscom&&"Chess.com: "+pn.chesscom,pn.lichess&&"Lichess: "+pn.lichess].filter(Boolean).join(" · "))+" (not verified)":'<span class="muted">No chess account linked.</span>'))+(mem.elo?"<br><small class=\"muted\">Rating in the app: "+nf(mem.elo)+"</small>":"")+"</p>";
    h+='<p class="small"><b>Subscription</b><br>'+E(TIERN[a.tier]||"Free")+(lic.source?" · via "+E(lic.source):"")+(a.trialing?' · <em class="lc122-tag is-new">trial now</em>':tr.trial_used?" · had a trial"+(tr.trial_converted_at?" (converted)":tr.trial_cancelled?" (cancelled)":""):"")+(a.ebook?' · <em class="lc122-tag">E-book</em>':"")
      +(pay.n?"<br><small class=\"muted\">"+nf(pay.n)+" payment"+(+pay.n>1?"s":"")+", €"+((+pay.cents||0)/100).toFixed(2)+(pay.dm?" · bought through a DM link":"")+"</small>":"")+"</p>";
    h+='<p class="small"><b>Source</b><br>'+E([mem.attr_platform,mem.attr_via].filter(Boolean).join(" · ")||"unknown")+(mem.referred?" · invited by a friend":"")+(l.id?" · DM lead":" · no DM flow")+"</p>";
    h+='<p class="small"><b>Training</b><br>'+nf(pr.chapters||0)+" chapters · "+nf(pr.trims||0)+" games reviewed"+(d.games!=null?" · "+nf(d.games)+" games synced":"")+(pr.quest&&pr.quest.level?" · onboarding level "+nf(pr.quest.level):"")
      +(d.sprint?"<br><small class=\"muted\">Sprint: "+E(d.sprint.status||"")+(d.sprint.start?" from "+nf(d.sprint.start):"")+(d.sprint.target?" to "+nf(d.sprint.target):"")+"</small>":"")+(d.kids?"<br><small class=\"muted\">Kids mode: "+nf(d.kids.done||0)+" steps done</small>":"")+"</p>";
    if(canEdit()&&l.id)h+='<button type="button" class="btn btn-quiet btn-sm" data-lc122-unlink>Unlink the app account</button>';
    if(!l.id&&canEdit())h+='<form class="lc122-mini" data-lc122-mlead><input name="handle" placeholder="Their @instagram"><button class="btn btn-ghost btn-sm" type="submit">Start a DM lead</button></form>';
    return h+"</div>";
  }
  async function loadProfile(lead,email){V.pf=null;V.ph=null;V.pfMember=!lead;paintPf();const k=lead||email;V.pfKey=k;V.pf=await rpc("smm_profile",{p_ws:WS,p_lead:lead||null,p_email:email||null});paintPf();if(!V.pf||!V.pf.app)return;const h=await rpc("lc188_person",{p_ws:WS,p_lead:lead||null,p_email:email||null});if(V.pfKey===k){V.ph=h;paintPf()}}   /* 9.135.0: what holds this person back (LC188) */
  function paintPf(){const el=Q("[data-lc122-pfbox]");if(el)el.innerHTML=profileHTML()}
  function addTriggerHTML(){
    if(!canEdit())return"";
    return'<details class="lc122-det lc122-addtr"><summary>'+ic("plus")+' Add a like, follow, story reply or comment by hand</summary><form class="lc122-mini" data-lc122-addtr><select name="trigger">'+TRIG.map(t=>'<option value="'+t[0]+'">'+E(t[1])+"</option>").join("")+'</select><input name="handle" placeholder="@username" required><select name="platform"><option value="instagram">Instagram</option><option value="tiktok">TikTok</option></select><input name="text" placeholder="Their comment / reply (optional)"><button class="btn btn-ghost btn-sm" type="submit">Add as new lead</button></form><p class="small muted">Instagram sends no webhook for likes and follows: add them here, import a list (Import) or send them from another tool to the capture address (Accounts & AI).</p></details>';
  }
  /* --- Content (9.130.0: LC179, one video for every channel) --- */
  function contentHTML(){
    const put=(a,r)=>{a.items=r&&r.ok!==false?r.items||[]:null;a.error=r&&r.ok===false?why(r):"";return a};
    const a=put({ws:WS,can:canEdit(),accounts:(S&&S.accounts)||[],rpc:rpc,fn:fn,go:()=>{tab="accounts";lsSet("lc122-tab",tab);paint();loadTab()}},V.ct);a.reload=async()=>{V.ct=await rpc("smm_content_list",{p_ws:a.ws});put(a,V.ct)};
    return LC179.html(a);
  }
  function bodyHTML(){
    if(!B)return'<p class="muted">Loading…</p>';
    if(B.ok===false)return'<p class="lc122-err">'+E(why(B))+"</p>";
    if(!WS)return'<p class="muted">No workspace yet. Ask Kyenzo.</p>';
    if(!S)return'<p class="muted">Loading…</p>';
    if(S.ok===false)return'<p class="lc122-err">'+E(why(S))+"</p>";
    return({inbox:inboxHTML,queue:queueHTML,bulk:bulkHTML,overview:overviewHTML,playbook:playbookHTML,content:contentHTML,steps:playbookHTML,leads:leadsHTML,drafts:draftsHTML,automations:autoHTML,ab:abHTML,corpus:corpusHTML,analysis:analysisHTML,accounts:accountsHTML,log:logHTML,import:importHTML}[tab]||overviewHTML)();
  }
  /* ---------------- 9.96.0: bulk update to every open DM ---------------- */
  const BULK_DEF="{hey|hi} {first_name}, huge update just dropped. My app is stronger than ever. Want a free review of your last game? You get a complete analysis of why you lost it: {app_link}";
  /* ---------------- 9.98.0 (LC134): the Outbound Lead Queue ---------------- */
  const PLN={instagram:"Instagram",tiktok:"TikTok",facebook:"Facebook"},KN={follow:"Follow",comment:"Comment",like:"Like"},KNS={follow:"Follows",comment:"Comments",like:"Likes"};
  async function loadQueue(){const f=V.qf||{};V.q=await rpc("smm_queue",{p_ws:WS,p:{platform:f.platform||null,kind:f.kind||null,view:f.view||"open",limit:300}})}
  /* where "Open profile / DM" goes (pure, _t) */
  function qLink(l){
    const h=String(l.handle||"").replace(/^@/,"");
    if(l.platform==="instagram")return h?"https://ig.me/m/"+encodeURIComponent(h):(l.permalink||"https://www.instagram.com/direct/inbox/");
    if(l.platform==="tiktok")return h?"https://www.tiktok.com/@"+encodeURIComponent(h):"https://www.tiktok.com/messages";
    if(l.permalink)return l.permalink;
    const id=String(l.ext_user_id||"");
    if(/^\d{5,}$/.test(id))return"https://www.facebook.com/"+id;
    return"https://www.facebook.com/search/people/?q="+encodeURIComponent(l.display_name||h||"");
  }
  const qCount=(pl,k)=>{const c=(V.q&&V.q.counts)||{};let n=0;Object.keys(c).forEach(x=>{const a=x.split(":");if((!pl||a[0]===pl)&&(!k||a[1]===k))n+=+c[x]||0});return n};
  function queueHTML(){
    const f=V.qf||{},q=V.q,tot=(q&&q.totals)||{},v=f.view||"open",items=(q&&q.items)||[];
    let h='<section class="lc122-card lc122-qtop"><div class="lc122-h"><h2>'+ic("list-check")+' Outbound queue</h2>'+(canEdit()?'<button type="button" class="btn btn-primary btn-sm" data-lc122-syncall>'+ic("rotate")+" Update & Sync All Channels</button>":"")+"</div>"
      +'<p class="small muted">Every new follow, comment and like of Instagram, TikTok and Facebook, once per person, without the people you already talk to in the DMs. Comments come in by themselves (live and from your recent posts); followers and likers are not given to apps by the platforms, so they come from your data exports (drop them below) or the capture endpoint. Private accounts and people who cannot get a DM are taken out at once, unless they commented (a comment can still get one private reply).</p>'
      +'<p class="small" data-lc122-syncallmsg>'+E(V.syncall||"")+"</p>"
      +(canEdit()?'<form class="lc122-qimp" data-lc122-qimp><label class="lc122-drop" data-lc122-qdrop>'+ic("cloud-arrow-up")+' <b>Drop your exports here</b> <small>Instagram followers_1.json · TikTok user_data.json · Facebook followers · CSV (platform, kind, username, comment, private, can_message)</small><input type="file" multiple accept=".json,.csv,.txt" data-lc122-qfile hidden></label>'
        +'<div class="lc122-grid"><label>Platform when the file does not say<select name="platform"><option value="instagram">Instagram</option><option value="tiktok">TikTok</option><option value="facebook">Facebook</option></select></label>'
        +'<label>Kind when the file does not say<select name="kind"><option value="follow">Follow</option><option value="like">Like</option><option value="comment">Comment</option></select></label></div>'
        +'<textarea name="paste" rows="2" placeholder="Or paste: one @username per line, or CSV with a header row"></textarea>'
        +'<div class="btn-row"><button class="btn btn-ghost btn-sm" type="submit">'+ic("file-import")+' Import <span data-lc122-qn>'+(V.qparsed?nf(V.qparsed.rows.length):"")+'</span></button><small class="muted" data-lc122-qimpmsg>'+E(V.qimpmsg||"")+"</small></div></form>":"")
      +"</section>";
    if(!q)return h+'<p class="muted">Loading…</p>';
    if(q.ok===false)return h+'<p class="lc122-err">'+E(why(q))+"</p>";
    const chip=(attr,val,lab,n,on)=>'<button type="button" class="lc122-ibv'+(on?" is-on":"")+'" '+attr+'="'+val+'">'+E(lab)+(n!=null?" <em>("+nf(n)+")</em>":"")+"</button>";
    h+='<div class="lc122-qnav"><div class="lc122-ibviews">'+chip("data-lc122-qpl","","All channels",qCount(),!f.platform)+["instagram","tiktok","facebook"].map(p=>chip("data-lc122-qpl",p,PLN[p],qCount(p),f.platform===p)).join("")+"</div>"
      +'<div class="lc122-ibviews">'+chip("data-lc122-qk","","Everything",qCount(f.platform),!f.kind)+["follow","comment","like"].map(k=>chip("data-lc122-qk",k,(f.platform?PLN[f.platform]+" ":"")+KNS[k],qCount(f.platform,k),f.kind===k)).join("")+"</div>"
      +'<div class="lc122-qbar"><span class="lc122-qday'+(+q.today>=+q.limit?" is-full":"")+'">'+ic("paper-plane")+" Today: <b>"+nf(q.today)+"</b> of "+(canEdit()?'<input type="number" min="1" max="500" value="'+E(q.limit)+'" data-lc122-qlimit aria-label="Daily DM limit">':nf(q.limit))+" openers"+(+q.today>=+q.limit?" · daily limit reached":"")+"</span>"
      +'<span class="lc122-ibviews">'+chip("data-lc122-qv","open","Open",tot.open,v==="open")+chip("data-lc122-qv","unreachable","Not reachable",tot.unreachable,v==="unreachable")+chip("data-lc122-qv","sent","Sent",tot.sent,v==="sent")+chip("data-lc122-qv","trashed","Trash",tot.trashed,v==="trashed")+"</span></div></div>";
    if(canEdit()&&(v==="open"||v==="unreachable")&&items.length)h+='<div class="lc122-qsel"><label class="lc122-chk"><input type="checkbox" data-lc122-qall> Select all</label><button type="button" class="btn btn-quiet btn-sm" data-lc122-qtrashsel>'+ic("trash")+' Trash selected</button><button type="button" class="btn btn-quiet btn-sm" data-lc122-qclear>'+ic("broom")+" Clear this list ("+nf(items.length)+")</button></div>";
    if(!items.length)return h+'<p class="muted small lc122-qempty">'+(v==="open"?"Nothing to do here. Press Update & Sync All Channels, or drop an export above.":"Nothing here.")+"</p>";
    h+='<div class="lc122-qlist">'+items.map(qRow).join("")+"</div>";
    return h;
  }
  function qRow(l){
    const v=(V.qf&&V.qf.view)||"open",hd=l.handle?"@"+l.handle:(l.display_name||"(no username)"),ed=canEdit()&&v==="open";
    const why2=l.state==="unreachable"?(l.is_private?"Private account":l.can_message===false?"Cannot get a DM":"Not reachable"):"";
    return'<div class="lc122-q" data-lc122-qrow="'+E(l.id)+'">'+(canEdit()&&(v==="open"||v==="unreachable")?'<input type="checkbox" data-lc122-qsel="'+E(l.id)+'" aria-label="Select">':"")
      +'<div class="lc122-qmain"><div class="lc122-qh"><b>'+E(hd)+"</b>"+(l.display_name&&l.handle?" <small>"+E(l.display_name)+"</small>":"")+'<em class="lc122-qsrc is-'+E(l.platform)+'">'+E(PLN[l.platform]||l.platform)+" · "+E(KN[l.kind]||l.kind)+"</em>"+(why2?'<em class="lc122-tag is-bad">'+E(why2)+"</em>":"")+'<small class="muted">'+E(ago(l.at))+"</small></div>"
      +(l.kind==="comment"&&l.comment?'<blockquote class="lc122-qc">'+E(l.comment)+"</blockquote>":"")+(l.post?'<small class="muted lc122-qpost">On: '+E(l.post)+"</small>":"")
      +(v==="open"||v==="unreachable"?'<textarea rows="2" maxlength="1000" data-lc122-qop="'+E(l.id)+'"'+(ed?"":" readonly")+">"+E(l.opener||"")+"</textarea>":"")
      +'<div class="btn-row lc122-qbtn">'+(l.handle?'<button type="button" class="btn btn-ghost btn-sm" data-lc122-qcu="'+E(l.handle)+'">'+ic("at")+" Copy @username</button>":"")
      +(v!=="sent"&&v!=="trashed"?'<button type="button" class="btn btn-ghost btn-sm" data-lc122-qco="'+E(l.id)+'">'+ic("copy")+" Copy opener</button>":"")
      +'<a class="btn btn-ghost btn-sm" href="'+E(qLink(l))+'" target="_blank" rel="noopener">'+ic("arrow-up-right-from-square")+" Open profile / DM</a>"
      +(ed?'<button type="button" class="btn btn-primary btn-sm" data-lc122-qsent="'+E(l.id)+'">'+ic("check")+" Sent</button>":"")
      +(canEdit()&&(v==="open"||v==="unreachable")?'<button type="button" class="btn btn-quiet btn-sm lc122-qtr" data-lc122-qtrash="'+E(l.id)+'" title="Move to the trash">'+ic("trash")+"</button>":"")
      +(canEdit()&&v==="trashed"?'<button type="button" class="btn btn-ghost btn-sm" data-lc122-qrestore="'+E(l.id)+'">'+ic("rotate-left")+" Restore</button>":"")+"</div></div></div>";
  }
  /* the exports and CSV / paste, read in the browser (pure, _t): rows for smm_queue_import */
  const qBool=x=>{const t=String(x==null?"":x).trim().toLowerCase();return t===""?undefined:/^(1|true|yes|y|ja|private|privé|prive)$/.test(t)?true:/^(0|false|no|n|nee|public)$/.test(t)?false:undefined};
  const qHandle=x=>String(x||"").trim().replace(/^https?:\/\/(www\.)?(instagram\.com|tiktok\.com\/@?|facebook\.com)\/?@?/i,"").replace(/[/?#].*$/,"").replace(/^@/,"").toLowerCase();
  function qCsvRow(line){const out=[];let cur="",inq=false;for(let i=0;i<line.length;i++){const c=line[i];if(inq){if(c==='"'&&line[i+1]==='"'){cur+='"';i++}else if(c==='"')inq=false;else cur+=c}else if(c==='"')inq=true;else if(c===","||c===";"||c==="\t"){out.push(cur);cur=""}else cur+=c}out.push(cur);return out.map(x=>x.trim())}
  function parseQueue(files,paste,defPlat,defKind){
    const rows=[],bad=[];const push=r=>{const h=qHandle(r.handle);if(!h&&!r.ext_user){bad.push(r.handle||"?");return}if(h&&!/^[a-z0-9._]{1,60}$/.test(h)){bad.push(r.handle);return}
      const o={platform:["instagram","tiktok","facebook"].indexOf(r.platform)>=0?r.platform:defPlat,kind:["follow","comment","like"].indexOf(r.kind)>=0?r.kind:defKind,handle:h};
      ["name","text","post_id","caption","permalink","at","ext_user","comment_id"].forEach(k=>{if(r[k])o[k]=String(r[k]).slice(0,k==="text"?2000:300)});
      if(r.is_private!==undefined)o.is_private=r.is_private;if(r.can_message!==undefined)o.can_message=r.can_message;rows.push(o)};
    const ts=x=>{if(x==null||x==="")return"";const n=+x;if(n>1e9&&n<1e10)return new Date(n*1000).toISOString();if(n>1e12)return new Date(n).toISOString();const d=Date.parse(String(x).replace(" ","T")+(/Z|[+-]\d\d:?\d\d$/.test(String(x))?"":"Z"));return isNaN(d)?"":new Date(d).toISOString()};
    const fromJson=(name,o)=>{
      /* Instagram: followers_1.json = [{string_list_data:[{value, href, timestamp}]}] (or {relationships_followers:[...]}) */
      const ig=Array.isArray(o)?o:o&&(o.relationships_followers||o.followers);
      if(Array.isArray(ig)&&ig.length&&ig[0]&&(ig[0].string_list_data||ig[0].title!==undefined)){ig.forEach(e=>{const d=(e.string_list_data||[])[0]||{};push({platform:"instagram",kind:/like/i.test(name)?"like":"follow",handle:d.value||e.title||(d.href||"").split("/").filter(Boolean).pop(),at:ts(d.timestamp)})});return true}
      /* TikTok: user_data.json > Activity > Follower List > FansList [{Date, UserName}] */
      const tt=o&&((o.Activity&&(o.Activity["Follower List"]||o.Activity["Follower list"]))||(o["Your Activity"]&&(o["Your Activity"]["Follower"]||o["Your Activity"]["Follower List"])));
      const fans=tt&&(tt.FansList||tt.List||tt.FollowerList);
      if(Array.isArray(fans)){fans.forEach(e=>push({platform:"tiktok",kind:"follow",handle:e.UserName||e.username||e.uniqueId,at:ts(e.Date||e.date)}));return true}
      /* Facebook: people who follow you = {followers_v3: [{name, timestamp}]} or [{name, timestamp}] */
      const fb=o&&(o.followers_v3||o.followers_v2||o.people_who_followed_you||o.followers)||(Array.isArray(o)?o:null);
      if(Array.isArray(fb)&&fb.length&&fb[0]&&fb[0].name!==undefined){fb.forEach(e=>push({platform:"facebook",kind:"follow",handle:"",ext_user:"name:"+String(e.name||"").toLowerCase().slice(0,80),name:e.name,at:ts(e.timestamp)}));return true}
      return false};
    const fromText=(txt)=>{const lines=String(txt||"").split(/\r?\n/).map(x=>x.trim()).filter(Boolean);if(!lines.length)return;
      const head=qCsvRow(lines[0]).map(x=>x.toLowerCase());const col=(...ns)=>head.findIndex(h=>ns.indexOf(h)>=0);
      const hi=col("username","handle","user","account","name_id");
      if(hi>=0){const ix={platform:col("platform","channel"),kind:col("kind","event","type","source"),name:col("name","display_name"),text:col("text","comment","message"),post:col("post","caption","post_caption"),url:col("permalink","url","link"),at:col("date","at","time","timestamp"),priv:col("private","is_private"),can:col("can_message","messageable","can_dm")};
        lines.slice(1).forEach(l=>{const c=qCsvRow(l),g=i=>i>=0?c[i]||"":"";const k=g(ix.kind).toLowerCase();push({platform:g(ix.platform).toLowerCase(),kind:/comment/.test(k)?"comment":/like/.test(k)?"like":/follow/.test(k)?"follow":"",handle:g(hi),name:g(ix.name),text:g(ix.text),caption:g(ix.post),permalink:g(ix.url),at:ts(g(ix.at)),is_private:qBool(g(ix.priv)),can_message:qBool(g(ix.can))})});return}
      lines.forEach(l=>{const c=qCsvRow(l),k=String(c[1]||"").toLowerCase();push({handle:c[0],kind:/comment/.test(k)?"comment":/like/.test(k)?"like":/follow/.test(k)?"follow":"",text:c[2]||"",is_private:qBool(c[3])})})};
    (files||[]).forEach(f=>{const t=String(f.text||"").trim();if(!t)return;if(/^[\[{]/.test(t)){try{if(fromJson(f.name||"",JSON.parse(t)))return}catch(e){}}fromText(t)});
    if(paste)fromText(paste);
    const seen=new Set(),uniq=[];rows.forEach(r=>{const k=r.platform+":"+r.kind+":"+(r.handle||r.ext_user);if(!seen.has(k)){seen.add(k);uniq.push(r)}});
    return{rows:uniq,bad:bad.length};
  }
  /* "Update & Sync All Channels": every source the connections allow, then the queue again */
  async function runSyncAll(){
    const put=t=>{V.syncall=t;QA("[data-lc122-syncallmsg]").forEach(x=>{x.textContent=t})};
    QA("[data-lc122-syncall]").forEach(b=>{b.disabled=true});
    const A=(S&&S.accounts)||[],ig=A.find(a=>a.platform==="instagram"&&a.status!=="disconnected"&&a.has_token),tt=A.find(a=>a.platform==="tiktok"&&a.status==="connected"),fb=!!(ig&&ig.stats&&ig.stats.page_id),out=[];
    const own=((S&&S.workspace)||{}).kind==="owner",t0=Date.now(),steps=[],num={rows:0,new_leads:0,duplicates:0};
    const step=(name,r)=>{const ok=!!(r&&r.ok!==false&&!r.error);steps.push({name:name,ok:ok,detail:String(ok?(r&&r.added!=null?nf(r.added)+" added":"done"):(r&&r.error)||"no answer").slice(0,120)});
      if(r&&r.job){num.rows+=+r.job.threads||0;num.new_leads+=+r.job.new_leads||0;num.duplicates+=+r.job.duplicates||0}else if(r&&r.added!=null)num.rows+=+r.added||0;return r};
    if(ig||own){
      put("Instagram: profile and posts…");const a=step("Instagram: profile and posts",await fn("/sync",{ws:WS}));
      put("Instagram: comments…");const c=step("Instagram: comments",await fn("/sync_comments",{ws:WS,platform:"instagram"}));out.push("Instagram: "+(c&&c.ok?nf(c.added)+" new comments":((c&&c.error)||(a&&a.error)||"not connected")));
      put("Instagram: DMs…");let j=null,lr=null;for(let i=0;i<40;i++){const r=await fn("/sync_dms",{ws:WS,job:j});lr=r;if(!r||!r.job||r.done||!r.ok)break;j=r.job.id}step("Instagram: DMs",lr);
    }
    if(fb){put("Facebook: Page comments…");const c=step("Facebook: Page comments",await fn("/sync_comments",{ws:WS,platform:"facebook"}));out.push("Facebook: "+(c&&c.ok?nf(c.added)+" new comments":(c&&c.error)||"?"));
      if(ig.stats.messenger){put("Messenger: chats…");let j=null,lr=null;for(let i=0;i<40;i++){const r=await fn("/sync_dms",{ws:WS,job:j,platform:"facebook"});lr=r;if(!r||!r.job||r.done||!r.ok)break;j=r.job.id}step("Messenger: chats",lr)}}
    else out.push("Facebook: connect the Page through Instagram (Facebook Login) for its comments");
    if(tt){put("TikTok: profile and videos…");const r=step("TikTok: profile and videos",await fn("/sync",{ws:WS,platform:"tiktok"}));out.push("TikTok: "+(r&&r.ok?"videos synced; followers and likes come from your data export":(r&&r.error)||"?"))}
    else out.push("TikTok: not connected (followers and likes come from your data export)");
    put("Cleaning the queue…");await rpc("smm_queue_refresh",{p_ws:WS});
    /* 9.101.0: one row in the Import & Sync log (Growth dashboard) */
    const failed=steps.filter(x=>!x.ok);
    try{await rpc("smm_import_log_add",{p_ws:WS,p:{label:"Update & Sync All Channels",rows:num.rows,new_leads:num.new_leads,duplicates:num.duplicates,failed:failed.length,error:failed.map(x=>x.name+": "+x.detail).join(" · ").slice(0,300),seconds:Math.round((Date.now()-t0)/1e3),steps:steps}})}catch(e){}
    try{if(typeof LC137!=="undefined")LC137.refresh()}catch(e){}
    S=await rpc("smm_state",{p_ws:WS});await loadQueue();
    put("Done "+new Date().toLocaleTimeString("en-GB",{hour:"2-digit",minute:"2-digit"})+" · "+out.join(" · ")+" · "+nf((V.q&&V.q.totals&&V.q.totals.open)||0)+" open in the queue");
    QA("[data-lc122-syncall]").forEach(b=>{b.disabled=false});paint();
  }
  async function qCopy(text,label){try{await navigator.clipboard.writeText(text);say("Copied "+label,"good")}catch(e){const ta=D.createElement("textarea");ta.value=text;D.body.appendChild(ta);ta.select();try{D.execCommand("copy");say("Copied "+label,"good")}catch(e2){say("Copy it by hand: "+text,"bad")}ta.remove()}}
  const qDrop=id=>{if(V.q&&V.q.items)V.q.items=V.q.items.filter(x=>x.id!==id)};
  async function qImport(f){
    const pv=parseQueue(V.qfiles||[],f.elements.paste.value,f.elements.platform.value,f.elements.kind.value),m=Q("[data-lc122-qimpmsg]",f);
    if(!pv.rows.length){if(m)m.textContent="Nothing found in that file."+(pv.bad?" "+nf(pv.bad)+" lines without a valid username.":"");return}
    let add=0,dup=0,un=0,dm=0,nl=0,pr=0;
    const meta={label:((V.qfiles||[]).map(x=>x.name).join(", ")||"Pasted list").slice(0,120),platform:f.elements.platform.value||""};
    for(let i=0;i<pv.rows.length;i+=1000){if(m)m.textContent="Importing "+nf(Math.min(i+1000,pv.rows.length))+" of "+nf(pv.rows.length)+"…";
      const r=await rpc("smm_queue_import",{p_ws:WS,p_rows:pv.rows.slice(i,i+1000),p_meta:meta});if(!r||r.ok===false){if(m)m.textContent="Stopped: "+why(r);return}add+=+r.added||0;dup+=+r.duplicates||0;un+=+r.unreachable||0;dm+=+r.in_dm||0;nl+=+r.new_leads||0;pr+=+r.private||0}
    V.qimpmsg=nf(nl)+" new leads · "+nf(add)+" rows added, "+nf(dup)+" already known, "+nf(dm)+" already in your DMs (left out), "+nf(un)+" not reachable (taken out"+(pr?", "+nf(pr)+" private":"")+")"+(pv.bad?", "+nf(pv.bad)+" lines skipped":"")+".";
    V.qfiles=[];V.qparsed=null;f.elements.paste.value="";await loadQueue();paint();say("Imported.","good");
  }
  /* 9.132.2: another page brings a message along (the New Year sale of the link hub, LC155): this tab opens with it filled in. Nothing is made before Preview and Confirm */
  function bulkWith(f){V.bform=Object.assign({},f);V.bpv=null;V.bjob=null;tab="bulk";lsSet("lc122-tab",tab);if(Q("[data-lc122-page]")){paint();loadTab();try{window.scrollTo(0,0)}catch(e){}}else location.hash="#"+ROUTE}
  function bulkHTML(){
    const f=V.bform||{},pv=V.bpv,jobs=(V.bulk&&V.bulk.jobs)||[],run=V.brun||null;
    let h='<section class="lc122-card"><h2>'+ic("paper-plane")+' Bulk update to your DMs</h2><p class="small muted">One message to every open conversation. Each person gets their own app link ({app_link}: it opens the review of their last game and brings your whole chat into the app). {hey|hi} picks one per person, {first_name} and {handle} are filled in. Instagram only lets the app send to people who wrote you in the last 24 hours: those go by API in small batches with a pause; everyone else gets a Copy & open draft. Nobody gets a bulk message twice within 7 days, and people who asked you to stop are left out.</p>'
      +'<form class="lc122-form" data-lc122-bform><label>Name<input name="name" maxlength="60" value="'+E(f.name||"Update "+new Date().toLocaleDateString("en-GB",{day:"numeric",month:"short"}))+'"></label>'
      +'<label>Message<textarea name="template" rows="4" maxlength="900">'+E(f.template||BULK_DEF)+"</textarea></label>"
      +'<div class="lc122-grid"><label>Who<select name="view">'+[["active","Talked in the last … days"],["replied","Replied at least once"],["all","Every conversation"]].map(o=>'<option value="'+o[0]+'"'+((f.view||"active")===o[0]?" selected":"")+">"+o[1]+"</option>").join("")+'</select></label><label>Days<input name="days" type="number" min="1" max="365" value="'+E(f.days||60)+'"></label>'
      +'<label>Platform<select name="platform"><option value="">All</option><option value="instagram"'+(f.platform==="instagram"?" selected":"")+'>Instagram</option><option value="facebook"'+(f.platform==="facebook"?" selected":"")+'>Messenger</option><option value="tiktok"'+(f.platform==="tiktok"?" selected":"")+">TikTok</option></select></label>"
      +'<label>Pause between messages (s)<input name="pause" type="number" min="2" max="60" value="'+E(f.pause||8)+'"></label></div>'
      +'<label>General link (used where no personal link can be made)<input name="fallback" value="'+E(f.fallback||APP_URL+"app.html?src=dm_ig")+'"></label>'
      +'<label class="lc122-chk"><input type="checkbox" name="replace"'+(f.replace===false?"":" checked")+'> Replace their pending follow-up draft (it is set aside, not deleted)</label>'
      +'<div class="btn-row"><button class="btn btn-primary btn-sm" type="submit">'+ic("eye")+" Preview</button></div></form>";
    if(pv){h+=pv.ok===false?'<p class="lc122-err">'+E(why(pv))+"</p>":'<div class="lc122-bpv"><p><b>'+nf(pv.total)+" people</b> · "+nf(pv.api)+" by API now (wrote you in the last 24 h) · "+nf(pv.manual)+" Copy & open"+(pv.personal?"":" · no personal links in this workspace (the general link is used)")+"</p>"
      +(pv.rows||[]).slice(0,12).map(x=>'<div class="lc122-bpvr"><b>@'+E(x.handle||"?")+'</b> <em class="lc122-ch is-'+E(x.channel)+'">'+(x.channel==="api"?"API":"Copy & open")+"</em><p>"+E(x.text)+"</p></div>").join("")
      +(pv.total>12?'<p class="small muted">… and '+nf(pv.total-12)+" more.</p>":"")
      +(pv.total?'<div class="btn-row"><button type="button" class="btn btn-gold btn-sm" data-lc122-bcreate>'+ic("check")+" Confirm: make "+nf(pv.total)+" messages</button></div>":"")+"</div>"}
    h+="</section>";
    /* 9.97.0: AI drafts in the owner's own voice, one per person, each with their personal review link */
    const ba=V.baform||{},hasAi=!!((S&&S.ai)||{}).has_key;
    h+='<section class="lc122-card"><h2>'+ic("wand-magic-sparkles")+' AI drafts for an app update</h2><p class="small muted">Your AI key writes ONE message per person in your own style (your own sent DMs are the examples), about what you describe below, using what they told you (rating, struggle, last question). Every message carries their personal game-review link. It becomes a bulk update like the one above: the API sends only to people who wrote you in the last 24 hours, the rest is Copy & open (TikTok always). Names, links, e-mails and phone numbers are left out of what the AI reads.</p>'
      +(hasAi?"":'<p class="lc122-err small">Save an AI key in Accounts & AI first (Anthropic / Claude recommended).</p>')
      +'<form class="lc122-form" data-lc122-baform><label>Name<input name="name" maxlength="60" value="'+E(ba.name||"AI update "+new Date().toLocaleDateString("en-GB",{day:"numeric",month:"short"}))+'"></label>'
      +'<label>What is new for them (one or two sentences)<textarea name="note" rows="3" maxlength="900" placeholder="The app now reviews your last game for free and shows the one move that cost you the game.">'+E(ba.note||"")+"</textarea></label>"
      +'<div class="lc122-grid"><label>Who<select name="view">'+[["active","Talked in the last … days"],["replied","Replied at least once"],["all","Every conversation"]].map(o=>'<option value="'+o[0]+'"'+((ba.view||"active")===o[0]?" selected":"")+">"+o[1]+"</option>").join("")+'</select></label><label>Days<input name="days" type="number" min="1" max="365" value="'+E(ba.days||60)+'"></label>'
      +'<label>Platform<select name="platform"><option value="">All</option><option value="instagram">Instagram</option><option value="facebook">Messenger</option><option value="tiktok">TikTok</option></select></label></div>'
      +'<div class="btn-row"><button class="btn btn-primary btn-sm" type="submit"'+(hasAi&&canEdit()?"":" disabled")+">"+ic("wand-magic-sparkles")+" Write the drafts</button></div>"
      +(V.bamsg?'<p class="small" data-lc122-bamsg>'+E(V.bamsg)+"</p>":'<p class="small" data-lc122-bamsg hidden></p>')+"</form></section>";
    h+='<section class="lc122-card"><h2>Updates</h2>'+(!V.bulk?'<p class="muted small">Loading…</p>':!jobs.length?'<p class="muted small">No bulk update yet.</p>':jobs.map(j=>{const c=j.counts||{},busy=run&&run.id===j.id;
      return'<div class="lc122-bjob'+(V.bjob===j.id?" is-open":"")+'"><div class="lc122-h"><b>'+E(j.name)+'</b><small class="muted">'+E(new Date(j.created_at).toLocaleString("en-GB",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"}))+" · "+E(j.status)+"</small></div>"
        +'<p class="small">'+nf(c.total)+" messages · "+nf(c.sent)+" sent · "+nf(c.pending)+" waiting ("+nf(c.api_now)+" by API now) · "+nf(j.clicked)+" opened the link · "+nf(j.claimed)+" signed in</p>"
        +(busy?'<p class="small"><b>'+E(run.msg||"Sending…")+'</b></p><div class="btn-row"><button type="button" class="btn btn-ghost btn-sm" data-lc122-bstop>Stop sending</button></div>'
          :'<div class="btn-row">'+(c.api_now&&j.status!=="cancelled"?'<button type="button" class="btn btn-primary btn-sm" data-lc122-brun="'+E(j.id)+'" data-batch="'+E(j.batch)+'">'+ic("paper-plane")+" Send "+nf(c.api_now)+" by API</button>":"")
          +'<button type="button" class="btn btn-ghost btn-sm" data-lc122-bopen="'+E(j.id)+'">'+(V.bjob===j.id?"Hide the list":"Copy & open list")+"</button>"
          +(c.pending&&j.status!=="cancelled"?'<button type="button" class="btn btn-quiet btn-sm" data-lc122-bcancel="'+E(j.id)+'">Stop this update</button>':"")+"</div>")
        +(V.bjob===j.id?bulkItemsHTML():"")+"</div>"}).join(""))+"</section>";
    return h;
  }
  function bulkItemsHTML(){
    const it=((V.bitems&&V.bitems.items)||[]).filter(x=>x.status==="pending"&&x.channel!=="api");
    if(!V.bitems)return'<p class="muted small">Loading…</p>';
    if(!it.length)return'<p class="muted small">Nothing to send by hand.</p>';
    return'<p class="small muted">Copy & open: the message is copied and the chat opens; send it there, then press I sent it.</p>'+it.map(x=>'<div class="lc122-draft" data-lc122-draft="'+E(x.draft)+'" data-lc122-handle="'+E(x.handle)+'" data-lc122-plat="'+E(x.platform)+'"><b>@'+E(x.handle)+"</b><textarea rows=\"3\" maxlength=\"1000\">"+E(x.body)+'</textarea><div class="btn-row"><button type="button" class="btn btn-primary btn-sm" data-lc122-copy>'+ic("copy")+' Copy & open</button><button type="button" class="btn btn-ghost btn-sm" data-lc122-sent>'+ic("check")+" I sent it</button></div></div>").join("");
  }
  async function bulkRun(id,batch){
    V.brun={id:id,msg:"Sending the first batch…",stop:false,sent:0};paint();
    for(let i=0;i<40&&V.brun&&!V.brun.stop;i++){
      const r=await fn("/bulk/run",{ws:WS,bulk:id,max:+batch||10});
      if(!r||r.ok===false){say("Stopped: "+((r&&r.error)||"no answer"),"bad");break}
      V.brun.sent+=+r.sent||0;V.brun.msg=V.brun.sent+" sent so far · "+r.api_left+" left by API · "+r.manual_left+" Copy & open"+(r.stopped==="burst"?" · short pause (per-minute cap)":"");paint();
      if(r.stopped==="daily_cap"){say("The daily send cap of this workspace is reached: the rest waits for tomorrow or Copy & open.","");break}
      if(!r.api_left)break;
      if(r.stopped==="burst")await new Promise(x=>setTimeout(x,61000));
    }
    const n=V.brun?V.brun.sent:0;V.brun=null;say(n+" sent by API.","good");await loadTab();
  }
  /* 9.96.0: the funnel card on the Playbook: openers in your own style, the bridge to the app */
  function styleCardHTML(){
    const s=V.sty;if(!s||s.ok===false)return"";const st=s.style||{};
    return'<section class="lc122-card"><h2>'+ic("pen-nib")+' Your writing style and the bridge to the app</h2>'
      +'<p class="small muted">Read from '+nf(st.n)+" of your own DMs: "+(st.n>=20?"greeting “"+E(st.greet||"none")+"”, "+(st.cap>=0.5?"a capital at the start":"lower case")+", "+(st.dot<0.2?"no full stop at the end":"a full stop at the end")+", about "+nf(st.len)+" characters.":"too few yet, the texts stay as written.")+' New openers and suggested replies follow it. Example: “'+E(s.sample)+"”</p>"
      +'<form class="lc122-form" data-lc122-funnel><label>The bridge: sent as a draft when they answer your “what is holding you back?” ({app_link} = their personal app link)<textarea name="bridge" rows="4" maxlength="700">'+E(s.bridge_custom?s.bridge:"")+'</textarea></label><p class="small muted">Empty = the default: “'+E(s.bridge_custom?"":s.bridge)+"”</p>"
      +'<label class="lc122-chk"><input type="checkbox" name="bridge_on"'+(s.bridge_on?" checked":"")+'> Draft the bridge automatically</label><label class="lc122-chk"><input type="checkbox" name="auto"'+(s.auto_open_drafts?" checked":"")+'> Every hour: a draft for open leads without one (never sent by itself)</label>'
      +'<div class="btn-row"><button class="btn btn-ghost btn-sm" type="submit">Save</button></div></form></section>';
  }
  /* 9.102.0: the conversation script: +200 Elo, "what did you already try?", your answer per method, then the free Game Review link */
  const SCRIPT_KEYS=[["puzzles","Puzzles / tactics"],["videos","YouTube / videos"],["openings","Opening theory"],["play","Just playing a lot"],["courses","Courses / books"],["coach","A coach / lessons"],["engine","The engine / game review"],["nothing","Nothing yet"],["other","Anything else"]];
  const SCRIPT_LES=[["lesson_after","They finished the lesson and gave no username ({result}, {app_link})"],["lesson_nudge","They stopped halfway, a day later ({link})"]];   /* 9.134.0, LC187 */
  const SCRIPT_NAME=[["ask","After your answer: the question for their username"],["named","They gave it: the message with their link ({app_link})"],["noname","They gave no name: the link anyway ({app_link})"],["quiet","They don't answer that question: the follow-up with the link ({app_link})"]];   /* 9.131.0, LC185 */
  function scriptCardHTML(){
    const r=V.scr;if(!r||r.ok===false)return"";const sc=r.script||{},cu=r.custom||{};
    const ta=(k,l,rows)=>'<label>'+E(l)+(cu[k]?' <em class="lc122-tag">your text</em>':' <span class="small muted">(default)</span>')+'<textarea name="'+k+'" rows="'+(rows||2)+'" maxlength="600">'+E(sc[k]||"")+"</textarea></label>";
    return'<section class="lc122-card" data-lc122-scriptcard><h2>'+ic("comments")+' Conversation script: want to see how I can help you? Yes, then the link</h2>'
      +'<p class="small muted">The order: your opener, then “Want to see how I can help you?” (the follow-ups of your opener, above). A yes gets the draft below, with their own link: the whole conversation goes on in the app. Every text is a draft you send yourself. Empty a field to go back to the default.</p>'
      +'<form class="lc122-form" data-lc122-script>'
      +ta("chat","They said yes: the message with the link ({chat_link} = their own link to the conversation in the app)",2)+'<h3>When you asked what holds them back yourself</h3><label class="lc122-chk"><input type="checkbox" name="on"'+(sc.on!==false?" checked":"")+'> Ask what they tried when you asked what holds them back</label>'+ta("tried","Their answer gets this question",2)+SCRIPT_KEYS.map(k=>ta(k[0],"When they tried: "+k[1],3)).join("")
      +'<label class="lc122-chk"><input type="checkbox" name="lesson_on"'+(sc.lesson_on!==false?" checked":"")+'> After your answer: the free lesson for what they told you (blunders, openings, plans, endgames, reviewing, no time). “I don\'t know” goes to the choice below. <a href="#lesson-links">The lessons</a></label>'+SCRIPT_LES.map(k=>ta(k[0],k[1],2)).join("")
      +'<fieldset class="lc122-two"><legend>When no lesson fits</legend>'
      +'<label><input type="radio" name="ask_on" value=""'+(sc.ask_on===true?"":" checked")+'> <span><b>The link. The app does it all</b><small>They type their name, see their last lost game and their schedule, and the app offers the first month. The text is “the bridge” above.</small></span></label>'
      +'<label><input type="radio" name="ask_on" value="1"'+(sc.ask_on===true?" checked":"")+'> <span><b>Ask their username. I talk to them myself</b><small>More time, more personal. The page <a href="#review-link">Review link</a> gives you what to say about their game. A name they already gave is not asked again.</small></span></label></fieldset>'
      +'<div data-lc122-askbox'+(sc.ask_on===true?"":" hidden")+">"+SCRIPT_NAME.map(k=>ta(k[0],k[1],2)).join("")+"</div>"
      +'<div class="btn-row"><button class="btn btn-ghost btn-sm" type="submit">Save the script</button></div></form></section>';
  }
  function pageHTML(){
    if((!allowed()&&!((B&&B.workspaces)||[]).length)||(B&&B.ok!==false&&!B.admin&&!(B.workspaces||[]).length))return'<section class="lc122">'+gateHTML()+"</section>";
    return'<section class="lc122">'+head()+'<div class="lc122-body" data-lc122-body>'+bodyHTML()+"</div></section>"}
  /* 9.95.0: TikTok's own login page only says "client_key": this panel says what TikTok accepts and what to fix */
  let TTCHK=null;
  function ttCheckHTML(){const c=TTCHK;if(!c)return"";
    const row=(ok,txt)=>'<li class="'+(ok===true?"is-ok":ok===false?"is-bad":"")+'">'+(ok===true?"✓ ":ok===false?"✗ ":"• ")+E(txt)+"</li>";
    return'<div class="lc122-ttchk" data-lc122-ttchk><b>TikTok setup check</b><ul>'
      +row(c.ready,c.ready?"Key and secret are set ("+(c.key_hint||"")+")":"Key or secret missing in the Supabase secrets")
      +row(null,"Mode: "+(c.mode==="sandbox"?"Sandbox (only target users can log in)":c.mode==="production"?"Production (the app must be approved by TikTok)":"no key"))
      +row(c.credentials_ok,c.credentials_ok===true?"TikTok accepts this key + secret":c.credentials_ok===false?(c.error||"TikTok refused this key + secret"):"Could not ask TikTok")
      +(c.scopes?row(null,"Asks: "+c.scopes):"")
      +(c.redirects||[]).map(u=>row(null,"Redirect URI to register: "+u)).join("")
      +(c.fix||[]).map(f=>row(null,f)).join("")+"</ul>"
      +'<div class="btn-row"><button type="button" class="btn btn-ghost btn-sm" data-lc122-connect="tiktok" data-basic="1">Connect with basic permissions</button></div></div>'}
  function paint(){const v=Q("[data-lc122-page]");if(v){const y=window.scrollY;v.innerHTML=pageHTML();try{window.scrollTo(0,y)}catch(e){}}}

  /* ---------------- the lead card ---------------- */
  async function openLead(id){
    const r=await rpc("smm_lead_get",{p_ws:WS,p_lead:id});
    if(!r||r.ok===false||!r.lead){say(why(r),"bad");return}
    const l=r.lead,ro=canEdit()?"":" disabled",ai=S&&S.ai&&S.ai.has_key;
    const msgs=(r.messages||[]).map(m=>'<div class="lc122-msg '+(m.dir==="in"?"is-in":"is-out")+(m.unsent||m.removed?" is-gone":"")+'">'+bodyOf(m)+"<small>"+E(ago(m.at))+(m.automated?" · auto":"")+(m.variant?" · "+E(m.variant):"")+(m.stage?" · step "+E(m.stage):"")+"</small></div>").join("")||'<p class="muted small">No messages yet.</p>';
    const pend=(r.drafts||[]).filter(d=>d.status==="pending");
    const html='<div class="lc122-sheet"><p class="small muted">'+E(SRC[l.source]||l.source)+(l.source_topic?" · "+E(l.source_topic):"")+" · since "+E(new Date(l.created_at).toLocaleDateString("en-GB"))+(l.platform==="instagram"&&l.handle?' · <a href="https://instagram.com/'+E(encodeURIComponent(l.handle))+'" target="_blank" rel="noopener">profile</a>':"")+"</p>"
      +'<form data-lc122-leadform data-id="'+E(l.id)+'" class="lc122-form"><div class="lc122-grid"><label>Step<select name="stage"'+ro+">"+allN().map(n=>'<option value="'+n+'"'+(+l.stage===n?" selected":"")+">"+(n?n+". "+E(stepName(n)):"0. New")+"</option>").join("")+"</select></label>"
      +'<label>Outcome<select name="outcome"'+ro+'><option value="">Open</option>'+["won","stalled","lost"].map(o=>'<option'+(l.outcome===o?" selected":"")+">"+o+"</option>").join("")+"</select></label>"
      +'<label>Name<input name="display_name" maxlength="80" value="'+E(l.display_name)+'"'+ro+'></label><label>Tags (comma)<input name="tags" value="'+E(csv(l.tags))+'"'+ro+"></label></div>"
      +'<label class="lc122-ck"><input type="checkbox" name="pinned"'+(l.pinned?" checked":"")+ro+"> Pinned"+(l.pinned_reason?" ("+E(l.pinned_reason)+")":"")+"</label>"
      +'<label>Notes<textarea name="notes" rows="2" maxlength="2000"'+ro+">"+E(l.notes)+"</textarea></label>"
      +'<p class="small muted">Intents: '+((l.intents||[]).map(E).join(", ")||"none")+" · follow-ups sent: "+nf(l.followups)+(l.variant?" · A/B variant "+E(l.variant):"")+"</p>"
      +(canEdit()?'<button class="btn btn-primary btn-sm" type="submit">Save</button>':"")+"</form>"
      +'<div class="lc122-funnel" data-lc137-leadhost></div>'
      +"<h3>Conversation</h3><div class=\"lc122-thread\">"+msgs+"</div>"
      +(canEdit()?'<form data-lc122-logmsg data-id="'+E(l.id)+'" class="lc122-mini"><select name="dir"><option value="in">They wrote</option><option value="out">I wrote</option></select><input name="body" placeholder="Log a message sent outside the app"><button class="btn btn-ghost btn-sm" type="submit">Log</button></form>':"")
      +"<h3>Drafts</h3>"+(pend.length?pend.map(d=>draftHTML(d,l)).join(""):'<p class="muted small">No pending drafts.</p>')
      +(canEdit()&&ai?'<button type="button" class="btn btn-ghost btn-sm" data-lc122-aidraft="'+E(l.id)+'">'+ic("wand-magic-sparkles")+" Draft the next message</button><div data-lc122-aiout></div>":"")
      +(canEdit()?'<details class="lc122-det"><summary class="small">They ask you to remove their data</summary><p class="small muted">Empties everything this app knows about this person: the messages, name, notes, tags and rating. The chat in Instagram, Messenger or TikTok stays there. This cannot be undone.</p><button type="button" class="btn btn-ghost btn-sm lc122-forget" data-lc122-forget="'+E(l.id)+'">'+ic("user-slash")+" Remove this person</button></details>":"")+"</div>";
    /* an open lead card is refreshed in place (the app never stacks two sheets with the same title, LC88) */
    const live=V.sheet&&V.sheet.el&&V.sheet.el.isConnected&&!V.sheet.el.closest(".is-closing");
    const funnel=()=>{try{if(typeof LC137!=="undefined"){const fh=Q("[data-lc137-leadhost]",V.sheet&&V.sheet.el||D);if(fh)LC137.leadPanel(fh,WS,id,canEdit())}}catch(e){}};
    if(live){const b=Q(".sheet-body",V.sheet.el),h=Q(".sheet-head h2",V.sheet.el);if(b)b.innerHTML=html;if(h)h.textContent="@"+(l.handle||"lead");V.sheetLead=id;funnel();return}
    try{if(V.sheet)V.sheet.close()}catch(e){}
    V.sheetLead=id;
    V.sheet=openSheet({title:"@"+(l.handle||"lead"),html:html,cls:"lc122-sh",noFocus:true,onClose:()=>{V.sheet=null;V.sheetLead=null}});
    funnel();
  }
  function newLead(){
    try{if(V.sheet)V.sheet.close()}catch(e){}V.sheet=null;
    V.sheet=openSheet({title:"Add a lead",cls:"lc122-sh",html:'<form data-lc122-addlead class="lc122-form"><label>Username<input name="handle" required maxlength="60" placeholder="@username"></label><div class="lc122-grid"><label>Platform<select name="platform"><option>instagram</option><option>tiktok</option><option>youtube</option><option>facebook</option><option>other</option></select></label><label>Source<select name="source"><option value="manual">Manual</option><option value="inbound_dm">Inbound DM</option><option value="comment_keyword">Comment</option><option value="follow_draft">Follow</option><option value="like_draft">Like</option></select></label></div><label>Topic / post<input name="source_topic" maxlength="120"></label><button class="btn btn-primary" type="submit">Add</button></form>',onClose:()=>{V.sheet=null}});
  }

  /* ---------------- actions ---------------- */
  const draftOf=el=>{const d=el.closest("[data-lc122-draft]");return d?{el:d,id:d.getAttribute("data-lc122-draft"),body:(Q("textarea",d)||{}).value||"",handle:d.getAttribute("data-lc122-handle"),plat:d.getAttribute("data-lc122-plat")}:null};
  async function reloadPlaybook(){S=await rpc("smm_state",{p_ws:WS});V.ab=await rpc("smm_abtests_report",{p_ws:WS});V.op=await rpc("smm_openers_list",{p_ws:WS});paint()}
  async function refreshAfter(){const keep=V.sheetLead;S=await rpc("smm_state",{p_ws:WS});if(tab==="inbox"&&V.ibId)V.ibLead=await rpc("smm_lead_get",{p_ws:WS,p_lead:V.ibId});await loadTab();if(keep)openLead(keep)}
  async function onClick(e){
    const t=e.target;if(!t||!t.closest)return;
    if(!t.closest("[data-lc122-page]")&&!t.closest(".lc122-sh")&&!t.closest("[data-lc122-kpi]"))return;
    const tb=t.closest("[data-lc122-tab]");if(tb){if(tb.hasAttribute("data-lc122-group")&&groupOf(tab)[0]===tb.getAttribute("data-lc122-group"))return;tab=tb.getAttribute("data-lc122-tab");lsSet("lc122-tab",tab);V.aitext=V.aitext&&tab==="analysis"?V.aitext:"";paint();loadTab();return}
    const ld=t.closest("[data-lc122-lead]");if(ld){e.preventDefault();const id=ld.getAttribute("data-lc122-lead");if(ld.hasAttribute("data-lc122-details")||t.closest(".lc122-sh")){V.sheetLead=id;openLead(id)}else{try{if(V.sheet)V.sheet.close()}catch(x){}openChat(id)}return}
    /* 9.100.0: Onboarding & DM Links */
    const tk=t.closest("[data-lc122-talk]");if(tk){e.preventDefault();LC185.openFor(tk.getAttribute("data-lc122-talk"));return}   /* 9.132.0: talk about their game himself (LC185) */
    const ob=t.closest("[data-lc122-onblead]");if(ob){e.preventDefault();e.stopPropagation();if(canEdit())onbLead(ob.getAttribute("data-lc122-onblead"),ob.getAttribute("data-mode")||"msg",ob);return}
    const oc=t.closest("[data-lc122-onbcopy]");if(oc){e.preventDefault();const src=V.onbSrc||"tiktok",txt=oc.getAttribute("data-lc122-onbcopy")==="msg"?generalMsg(src):generalUrl(src);let ok=false;try{ok=await copyText(txt)}catch(x){}
      say(ok?(oc.getAttribute("data-lc122-onbcopy")==="msg"?"Copied: message + general link.":"Copied: "+txt):"Copy it from the box.",ok?"good":"");if(!ok){const i=Q("[data-lc122-onburl]");if(i){i.focus();i.select()}}return}
    if(t.matches("[data-lc122-onbsel]")){t.select();return}
    /* 9.91.0: the inbox */
    const io=t.closest("[data-lc122-ibopen]");if(io){openChat(io.getAttribute("data-lc122-ibopen"));return}
    const iv=t.closest("[data-lc122-ibview]");if(iv){V.ibf=Object.assign({},V.ibf||{},{view:iv.getAttribute("data-lc122-ibview")});V.ib=null;paint();await loadInbox(false);paint();return}
    if(t.closest("[data-lc122-ibback]")){V.ibId=null;V.ibLead=null;V.pfEmail=null;paint();return}
    /* 9.96.0: tags, drafts for open leads, bulk update */
    if(t.closest("[data-lc122-syncall]")){runSyncAll();return}
    const qpl=t.closest("[data-lc122-qpl]");if(qpl){V.qf=Object.assign({},V.qf,{platform:qpl.getAttribute("data-lc122-qpl")||null,kind:null});await loadQueue();paint();return}
    const qk=t.closest("[data-lc122-qk]");if(qk){V.qf=Object.assign({},V.qf,{kind:qk.getAttribute("data-lc122-qk")||null});await loadQueue();paint();return}
    const qv=t.closest("[data-lc122-qv]");if(qv){V.qf=Object.assign({},V.qf,{view:qv.getAttribute("data-lc122-qv")});await loadQueue();paint();return}
    const qcu=t.closest("[data-lc122-qcu]");if(qcu){qCopy("@"+qcu.getAttribute("data-lc122-qcu"),"@"+qcu.getAttribute("data-lc122-qcu"));return}
    const qco=t.closest("[data-lc122-qco]");if(qco){const id=qco.getAttribute("data-lc122-qco"),ta=Q('[data-lc122-qop="'+id+'"]'),it=((V.q&&V.q.items)||[]).find(x=>x.id===id);qCopy(ta?ta.value:(it&&it.opener)||"","the opener");return}
    const qs=t.closest("[data-lc122-qsent]");if(qs){const id=qs.getAttribute("data-lc122-qsent"),ta=Q('[data-lc122-qop="'+id+'"]');qs.disabled=true;const r=await rpc("smm_queue_sent",{p_ws:WS,p_lead:id,p_text:ta?ta.value:""});
      if(r&&r.ok){qDrop(id);if(V.q){V.q.today=r.today!=null?r.today:(+V.q.today||0)+1;const tt=V.q.totals||{};tt.open=Math.max(0,(+tt.open||0)-1);tt.sent=(+tt.sent||0)+1}say("Marked as sent: in the pipeline now (step 1).","good");paint();loadQueue().then(()=>paint())}else{qs.disabled=false;say(why(r),"bad")}return}
    const qt=t.closest("[data-lc122-qtrash]");if(qt){const id=qt.getAttribute("data-lc122-qtrash"),r=await rpc("smm_queue_trash",{p_ws:WS,p_leads:[id]});if(r&&r.ok){qDrop(id);say("Moved to the trash.","good");paint();loadQueue().then(()=>paint())}else say(why(r),"bad");return}
    if(t.closest("[data-lc122-qtrashsel]")){const ids=QA("[data-lc122-qsel]:checked").map(x=>x.getAttribute("data-lc122-qsel"));if(!ids.length){say("Tick the people first.","bad");return}const r=await rpc("smm_queue_trash",{p_ws:WS,p_leads:ids});say(r&&r.ok?nf(r.trashed)+" moved to the trash.":why(r),r&&r.ok?"good":"bad");await loadQueue();paint();return}
    if(t.closest("[data-lc122-qclear]")){const f=V.qf||{},n=((V.q&&V.q.items)||[]).length;if(!confirm("Move all "+n+" people of this list to the trash?"))return;const r=await rpc("smm_queue_clear",{p_ws:WS,p:{platform:f.platform||null,kind:f.kind||null,view:f.view||"open",confirm:true}});say(r&&r.ok?nf(r.trashed)+" moved to the trash. The list is clean.":why(r),r&&r.ok?"good":"bad");await loadQueue();paint();return}
    const qre=t.closest("[data-lc122-qrestore]");if(qre){const r=await rpc("smm_queue_restore",{p_ws:WS,p_lead:qre.getAttribute("data-lc122-qrestore")});say(r&&r.ok?"Back in the queue.":why(r),r&&r.ok?"good":"bad");await loadQueue();paint();return}
    if(t.closest("[data-lc122-tagall]")){runTagAll(t.closest("[data-lc122-tagall]"));return}
    if(t.closest("[data-lc122-metachk]")){const b=t.closest("[data-lc122-metachk]");b.disabled=true;V.metaChk=await fn("/meta_check",{ws:WS});b.disabled=false;S=await rpc("smm_state",{p_ws:WS});paint();say(V.metaChk&&V.metaChk.alive?"The Meta connection works.":"Meta connection: "+((V.metaChk&&(V.metaChk.error||V.metaChk.meta_error))||"not working"),V.metaChk&&V.metaChk.alive?"good":"bad");return}
    if(t.closest("[data-lc122-syncfb]")){runSync(t.closest("[data-lc122-syncfb]"),["facebook"]);return}
    if(t.closest("[data-lc122-retag]")){const r=await rpc("smm_retag",{p_ws:WS});say(r.ok?"Tags checked: "+nf(r.changed)+" changed"+(r.linked?", "+nf(r.linked)+" linked to their app account":"")+".":why(r),r.ok?"good":"bad");if(r.ok){V.ib=null;await loadInbox(false);paint()}return}
    if(t.closest("[data-lc122-opendrafts]")){const r=await rpc("smm_open_drafts",{p_ws:WS});say(r.ok?nf(r.openers)+" openers and "+nf(r.replies)+" suggested replies drafted"+(r.seeded?" ("+nf(r.seeded)+" default openers added)":"")+". Nothing is sent by itself.":why(r),r.ok?"good":"bad");if(r.ok){S=await rpc("smm_state",{p_ws:WS});V.ib=null;await loadInbox(false);paint()}return}
    if(t.closest("[data-lc122-bcreate]")){const f=V.bform||{};if(!confirm("Make "+(V.bpv&&V.bpv.total)+" personal messages? Nothing is sent yet: you send the API ones with one more tap, the rest by Copy & open."))return;
      const r=await rpc("smm_bulk_create",{p_ws:WS,p:{confirm:true,name:f.name,template:f.template,fallback_url:f.fallback,replace_followups:f.replace!==false,pause_ms:Math.round((+f.pause||8)*1000),filter:{view:f.view,days:+f.days||60,platform:f.platform||null}}});
      if(r.ok){say(nf(r.drafts)+" messages ready: "+nf(r.api)+" by API, "+nf(r.manual)+" Copy & open.","good");V.bpv=null;V.bjob=r.id;await loadTab()}else say(r.error==="slow_down"?"At most 5 bulk updates a day.":r.error==="fallback_url"?"The general link must start with https://":why(r),"bad");return}
    const brn=t.closest("[data-lc122-brun]");if(brn){if(V.brun)return;await bulkRun(brn.getAttribute("data-lc122-brun"),brn.getAttribute("data-batch"));return}
    if(t.closest("[data-lc122-bstop]")){if(V.brun){V.brun.stop=true;V.brun.msg="Stopping after this batch…";paint()}return}
    const bo=t.closest("[data-lc122-bopen]");if(bo){const id=bo.getAttribute("data-lc122-bopen");if(V.bjob===id){V.bjob=null;V.bitems=null;paint();return}V.bjob=id;V.bitems=null;paint();V.bitems=await rpc("smm_bulk_get",{p_ws:WS,p_id:id});paint();return}
    const bc=t.closest("[data-lc122-bcancel]");if(bc){if(!confirm("Stop this update? The messages not sent yet are set aside (not deleted)."))return;const r=await rpc("smm_bulk_cancel",{p_ws:WS,p_id:bc.getAttribute("data-lc122-bcancel")});say(r.ok?nf(r.discarded)+" messages set aside.":why(r),r.ok?"good":"bad");await loadTab();return}
    /* 9.93.0: CRM inbox, profile card, openers, B generator, content, KPI model */
    const mb=t.closest("[data-lc122-member]");if(mb){V.ibId=null;V.ibLead=null;V.pfEmail=mb.getAttribute("data-lc122-member");paint();loadProfile(null,V.pfEmail);return}
    if(t.closest("[data-lc122-pfclose]")){V.pfEmail=null;V.pf=null;paint();return}
    const lk=t.closest("[data-lc122-link]");if(lk){await linkApp(lk.getAttribute("data-lc122-link"));return}
    if(t.closest("[data-lc122-unlink]")){if(!confirm("Unlink this app account from the lead?"))return;await linkApp(null);return}
    const opn=t.closest("[data-lc122-opnew]");if(opn){V.opNew=opn.getAttribute("data-lc122-opnew");paint();const f=Q('[data-lc122-opform="new-'+V.opNew+'"]');if(f)try{f.scrollIntoView({block:"center"})}catch(x){}return}
    if(t.closest("[data-lc122-opcancel]")){V.opNew=null;paint();return}
    const opd=t.closest("[data-lc122-opdel]");if(opd){if(!confirm("Delete this opener? Leads keep their messages."))return;const r=await rpc("smm_opener_delete",{p_ws:WS,p_id:opd.getAttribute("data-lc122-opdel")});say(r.ok?"Deleted.":why(r),r.ok?"":"bad");if(r.ok)await reloadPlaybook();return}
    const gb=t.closest("[data-lc122-genb]");if(gb){await genB(gb);return}
    const isn=t.closest("[data-lc122-ibsend]");if(isn){const w=windowOf(Object.assign({can_api:!!((V.ibLead&&V.ibLead.lead)||{}).ext_user_id},(V.ibLead&&V.ibLead.lead)||{}),!!wsSet().human_agent);composeSend(isn,w.k==="manual"?"copy":"send");return}
    const icp=t.closest("[data-lc122-ibcopy]");if(icp){composeSend(icp,"copy");return}
    const ist=t.closest("[data-lc122-ibsent]");if(ist){composeSend(ist,"sent");return}
    const idc=t.closest("[data-lc122-ibdiscard]");if(idc){const c=idc.closest("[data-lc122-compose]"),did=c&&c.getAttribute("data-lc122-draft");if(!did)return;const r=await rpc("smm_draft_update",{p_ws:WS,p_draft:did,p_body:null,p_status:"discarded"});say(r.ok?"Draft discarded.":why(r),r.ok?"":"bad");await afterChat();return}
    const iai=t.closest("[data-lc122-ibai]");if(iai){iai.disabled=true;const r=await fn("/ai",{ws:WS,action:"draft",lead:iai.getAttribute("data-lc122-ibai")});iai.disabled=false;const c=iai.closest("[data-lc122-compose]"),ta=c&&Q("textarea",c);if(r.ok&&r.text&&ta){ta.value=r.text;say("Suggestion in the box: check it before you send.","good")}else say("AI: "+(r.error||"no answer"),"bad");return}
    /* 9.91.0: the Playbook */
    const chs=t.closest("[data-lc122-champsave]");if(chs){const [tg,nn]=chs.getAttribute("data-lc122-champsave").split("|"),box=chs.closest("[data-lc122-msg]"),txt=(Q("[data-lc122-champ]",box)||{}).value||"";
      let r=await rpc("smm_champion_save",{p_ws:WS,p_target:tg,p_stage:tg==="opener"?null:+nn,p_text:txt,p_restart:false});
      if(r.ok===false&&r.error==="test_running"){if(!confirm("An A/B test runs on this message. Saving the champion restarts the test with this text as A (the numbers so far stay in the history). Go on?"))return;r=await rpc("smm_champion_save",{p_ws:WS,p_target:tg,p_stage:tg==="opener"?null:+nn,p_text:txt,p_restart:true})}
      say(r.ok?(r.restarted?"Champion saved; the test restarted.":"Champion saved."):r.error==="texts"?"Write the message first.":why(r),r.ok?"good":"bad");if(r.ok)await reloadPlaybook();return}
    const chn=t.closest("[data-lc122-chalnew]");if(chn){const [tg,nn]=chn.getAttribute("data-lc122-chalnew").split("|"),box=chn.closest("[data-lc122-msg]");
      const r=await rpc("smm_challenger_new",{p_ws:WS,p_target:tg,p_stage:tg==="opener"?null:+nn,p_b_text:(Q("[data-lc122-chal]",box)||{}).value||"",p_why:(Q("[data-lc122-why]",box)||{}).value||""});
      say(r.ok?"Challenger proposed: check it, then press Approve & Launch.":r.error==="no_champion"?"Save a champion message first.":r.error==="same_text"?"That is the same as the champion.":r.error==="busy"?"This message already has a challenger.":r.error==="texts"?"Write the challenger first.":why(r),r.ok?"good":"bad");if(r.ok)await reloadPlaybook();return}
    const chv=t.closest("[data-lc122-chalsave]");if(chv){const id=chv.getAttribute("data-lc122-chalsave"),box=chv.closest("[data-lc122-msg]"),tt=((V.ab&&V.ab.tests)||[]).find(x=>x.id===id)||{};
      if((tt.status==="running"||tt.status==="paused")&&!confirm("Changing a running challenger restarts the test (the numbers so far stay in the history). Go on?"))return;
      const r=await rpc("smm_challenger_edit",{p_ws:WS,p_test:id,p_b_text:(Q('[name="b_text"]',box)||{}).value||""});
      say(r.ok?(r.restarted?"Challenger saved; the test restarted.":"Challenger saved."):r.error==="same_text"?"That is the same as the champion.":why(r),r.ok?"good":"bad");if(r.ok)await reloadPlaybook();return}
    const ads=t.closest("[data-lc122-addstep]");if(ads){const nm=prompt("Name of the new step","New step");if(nm==null)return;const r=await rpc("smm_stage_add",{p_ws:WS,p_after:+ads.getAttribute("data-lc122-addstep"),p_name:nm});
      say(r.ok?"Step "+r.n+" added. Write what you do there and its message.":r.error==="max_steps"?"At most 12 steps.":why(r),r.ok?"good":"bad");if(r.ok)await reloadPlaybook();return}
    const rms=t.closest("[data-lc122-rmstep]");if(rms){const n=+rms.getAttribute("data-lc122-rmstep");if(!confirm("Remove step "+n+" ("+stepName(n)+")? Leads at this step move back one step; a test on it stops. The steps after it move up."))return;
      const r=await rpc("smm_stage_remove",{p_ws:WS,p_n:n});say(r.ok?"Step removed"+(r.moved?": "+nf(r.moved)+" leads moved back.":"."):why(r),r.ok?"good":"bad");if(r.ok)await reloadPlaybook();return}
    if(t.closest("[data-lc122-newlead]")){newLead();return}
    if(t.closest("[data-lc122-refresh]")){S=await rpc("smm_state",{p_ws:WS});loadTab();try{if(typeof LC137!=="undefined")LC137.refresh()}catch(e){}return}
    const d=draftOf(t);
    if(d&&t.closest("[data-lc122-send]")){const b=t.closest("button");b.disabled=true;
      const r=await fn("/send",{ws:WS,draft:d.id,text:d.body});b.disabled=false;
      if(r.ok){say("Sent.","good");refreshAfter();return}
      if(r.manual){say(r.error||"Send it in the app.","");try{await copyText(d.body)}catch(x){}if(r.open||d.handle)window.open(r.open||igLink(d.plat,d.handle),"_blank","noopener");return}
      say("Not sent: "+(r.error||"?"),"bad");return}
    if(d&&t.closest("[data-lc122-copy]")){let ok=false;try{ok=await copyText(d.body)}catch(x){}say(ok?"Copied. Paste it in the chat, then press I sent it.":"Copy it by hand.");if(d.handle)window.open(igLink(d.plat,d.handle),"_blank","noopener");return}
    if(d&&t.closest("[data-lc122-sent]")){const r=await rpc("smm_draft_update",{p_ws:WS,p_draft:d.id,p_body:d.body,p_status:"sent"});say(r.ok?"Marked as sent.":why(r),r.ok?"good":"bad");refreshAfter();return}
    if(d&&t.closest("[data-lc122-discard]")){const r=await rpc("smm_draft_update",{p_ws:WS,p_draft:d.id,p_body:null,p_status:"discarded"});say(r.ok?"Discarded.":why(r),r.ok?"":"bad");refreshAfter();return}
    if(d&&t.closest("[data-lc122-rephrase]")){const b=t.closest("button");b.disabled=true;const r=await fn("/ai",{ws:WS,action:"rephrase",text:d.body});b.disabled=false;
      if(r.ok&&r.text){const ta=Q("textarea",d.el);if(ta)ta.value=r.text;say("Rephrased. Check it, then send.","good")}else say("AI: "+(r.error||"no answer"),"bad");return}
    const ad=t.closest("[data-lc122-aidraft]");if(ad){ad.disabled=true;const r=await fn("/ai",{ws:WS,action:"draft",lead:ad.getAttribute("data-lc122-aidraft")});ad.disabled=false;
      const out=Q("[data-lc122-aiout]");if(out)out.innerHTML=r.ok?'<div class="lc122-pre">'+E(r.text)+'</div><button type="button" class="btn btn-ghost btn-sm" data-lc122-copytext="'+E(r.text)+'">'+ic("copy")+" Copy</button>":'<p class="lc122-err">'+E(r.error||"No answer")+"</p>";return}
    if(t.closest("[data-lc122-connx]")){V.conn=null;const x=Q("[data-lc122-conn]");if(x)x.remove();return}
    const ac=t.closest("[data-lc122-aclcopy]");if(ac){const p=((V.acl&&V.acl.people)||[])[+ac.getAttribute("data-lc122-aclcopy")];let ok=false;if(p)try{ok=await copyText(invite(p))}catch(x){}say(ok?"Copied. Paste it in a message.":"Could not copy.",ok?"good":"bad");return}
    const as=t.closest("[data-lc122-aclstop],[data-lc122-aclon]");if(as){const stop=as.hasAttribute("data-lc122-aclstop"),em=as.getAttribute(stop?"data-lc122-aclstop":"data-lc122-aclon");
      if(stop&&!confirm("Stop the access of "+em+"? The workspace closes and its accounts rest. Nothing in it is lost: switch it on again and it goes on."))return;
      const r=await rpc("smm_access_set",{p_email:em,p_name:"",p_on:!stop});say(r&&r.ok?(stop?"Access stopped.":"Access is on again."):why(r||{}),r&&r.ok?"good":"bad");V.acl=await rpc("smm_access_list",{});paint();return}
    const ct=t.closest("[data-lc122-copytext]");if(ct){let ok=false;try{ok=await copyText(ct.getAttribute("data-lc122-copytext"))}catch(x){}say(ok?"Copied.":"Could not copy.");return}
    const tc=t.closest("[data-lc122-ttcheck]");if(tc){const r=await fn("/connect",{ws:WS,platform:"tiktok_check"});TTCHK=r.check||{ready:false,error:r.error};paint();return}
    const cn=t.closest("[data-lc122-connect]");if(cn){const pf=cn.getAttribute("data-lc122-connect"),r=await fn("/connect",{ws:WS,platform:pf,basic:cn.getAttribute("data-basic")==="1"});
      if(r.check)TTCHK=r.check;
      if(r.ok&&r.url){if(pf==="tiktok"&&r.mode==="sandbox")say("Sandbox key: log in with a TikTok account that is a target user of the sandbox.");setTimeout(()=>{location.href=r.url},pf==="tiktok"?900:0)}
      else{say(r.error||"Could not start the connection.","bad");if(r.check)paint()}return}
    if(t.closest("[data-lc122-sync]")){const pf=t.closest("[data-lc122-sync]").getAttribute("data-lc122-sync")||"";say("Syncing…");const r=await fn("/sync",pf?{ws:WS,platform:pf}:{ws:WS});say(r.ok?"Synced "+nf(r.posts)+" posts.":"Sync: "+(r.error||"?"),r.ok?"good":"bad");refreshAfter();return}
    const rm=t.closest("[data-lc122-rmmsg]");if(rm){if(!confirm("Remove this message from the app? It stays in the platform's own chat."))return;const r=await rpc("smm_message_remove",{p_ws:WS,p_id:+rm.getAttribute("data-lc122-rmmsg")});say(r.ok?"Removed from the app.":why(r),r.ok?"":"bad");if(r.ok&&V.ibId){V.ibLead=await rpc("smm_lead_get",{p_ws:WS,p_lead:V.ibId});paint()}return}
    const fg=t.closest("[data-lc122-forget]");if(fg){if(!confirm("Remove everything about this person? This cannot be undone."))return;const r=await rpc("smm_lead_forget",{p_ws:WS,p_lead:fg.getAttribute("data-lc122-forget"),p_confirm:true});say(r.ok?"Done. "+nf(r.messages||0)+" messages emptied.":why(r),r.ok?"":"bad");if(r.ok){V.sheetLead=null;try{if(V.sheet)V.sheet.close()}catch(x){}V.ibId=null;V.ibLead=null;await refreshAfter()}return}
    /* 9.130.0: also ends it at the platform (functions/social/smm.js, disconnect); the database part alone when the server gives no answer */
    const dc=t.closest("[data-lc122-disc]");if(dc){const pf=dc.getAttribute("data-lc122-disc");if(!confirm("Disconnect this account? The connection ends at the platform too"+(pf==="youtube"||pf==="tiktok"?", and its videos and numbers leave the app.":". Your leads and chats stay.")))return;let r=await fn("/disconnect",{ws:WS,platform:pf});if(!r||r.ok===false&&!/not_allowed|not_connected/.test(String(r.error||"")))r=await rpc("smm_account_disconnect",{p_ws:WS,p_platform:pf});say(r.ok?"Disconnected.":why(r),r.ok?"":"bad");refreshAfter();return}
    if(t.closest("[data-lc122-aitest]")){say("Testing the key…");const r=await fn("/ai",{ws:WS,action:"test"});say(r.ok?"The key works ("+r.model+").":"The provider said: "+(r.error||"?"),r.ok?"good":"bad");refreshAfter();return}
    if(t.closest("[data-lc122-aidel]")){if(!confirm("Delete the AI key? It is removed from the vault."))return;const r=await rpc("smm_ai_delete",{p_ws:WS});say(r.ok?"Key deleted.":why(r),r.ok?"":"bad");refreshAfter();return}
    if(t.closest("[data-lc122-aiana]")){const b=t.closest("button");b.disabled=true;say("The AI is reading the numbers…");const r=await fn("/ai",{ws:WS,action:"analyze",days:+(V.days||60)});b.disabled=false;
      V.aitext=r.ok?r.text:"";if(!r.ok)say("AI: "+(r.error||"no answer"),"bad");paint();return}
    const w=t.closest("[data-lc122-win]");if(w){const [id,v]=w.getAttribute("data-lc122-win").split("|");const tt=((V.ab&&V.ab.tests)||[]).find(x=>x.id===id)||{},ch=tt.kind==="challenger";
      if(!confirm(ch?(v==="B"?"Promote the challenger? It becomes the new champion and the test ends.":"Keep the champion? The challenger is retired and the test ends."):"Make "+v+" the template? The test ends."))return;
      const r=await rpc("smm_abtest_winner",{p_ws:WS,p_test:id,p_winner:v});
      if(!r.ok&&r.error==="sample"){say("Not yet: each version needs "+r.need+" leads (A has "+r.a+", B has "+r.b+").","bad");return}
      say(r.ok?(ch?(v==="B"?"The challenger is the new champion.":"The champion stays."):v+" is now the template."):why(r),r.ok?"good":"bad");
      await refreshAfter();
      if(r.ok&&ch&&((V.ab&&V.ab.settings)||{}).ab_loop!==false&&canEdit()&&confirm("Analyze the DMs again and propose the next challenger?"))runAnalyze(true);
      return}
    const an=t.closest("[data-lc122-analyze]");if(an){runAnalyze(an.getAttribute("data-lc122-analyze")==="gen");return}
    const la=t.closest("[data-lc122-launch]");if(la){const id=la.getAttribute("data-lc122-launch"),cc=la.closest("[data-lc122-cc]"),bt=cc&&Q('[name="b_text"]',cc),mn=cc&&Q('[name="min_n"]',cc);
      if(!confirm("Launch this challenger? New leads get A or B from now on, and the winner is only declared after the minimum sample."))return;
      if(mn&&+mn.value){const s1=await rpc("smm_abtest_save",{p_ws:WS,p_test:{id:id,min_n:+mn.value}});if(s1.ok===false){say(why(s1),"bad");return}}
      const r=await rpc("smm_challenger_launch",{p_ws:WS,p_test:id,p_b_text:bt?bt.value:null,p_hypothesis:null});
      say(r.ok?"Challenger launched: A is the champion, B the challenger.":r.error==="same_text"?"B is the same as the champion: change it first.":why(r),r.ok?"good":"bad");refreshAfter();return}
    const rj=t.closest("[data-lc122-reject]");if(rj){if(!confirm("Reject this challenger?"))return;const r=await rpc("smm_challenger_reject",{p_ws:WS,p_test:rj.getAttribute("data-lc122-reject")});say(r.ok?"Rejected.":why(r),r.ok?"":"bad");refreshAfter();return}
    const sp=t.closest("[data-lc122-abstop]");if(sp){if(!confirm("Stop the test and keep the champion?"))return;const r=await rpc("smm_abtest_stop",{p_ws:WS,p_test:sp.getAttribute("data-lc122-abstop")});say(r.ok?"Stopped: the champion stays.":why(r),r.ok?"":"bad");refreshAfter();return}
    const sd=t.closest("[data-lc122-syncdms]");if(sd){runSync(sd);return}
    const dr=t.closest("[data-lc122-dmread]");if(dr){const f=dr.closest("form");if(f)readDm(f);return}
    const ps=t.closest("[data-lc122-abst]");if(ps){const [id,st]=ps.getAttribute("data-lc122-abst").split("|");const r=await rpc("smm_abtest_save",{p_ws:WS,p_test:{id:id,status:st}});say(r.ok?"Saved.":why(r));refreshAfter();return}
  }
  async function onChange(e){
    if(e.target&&e.target.matches&&e.target.matches("[data-lc122-script] [name=ask_on]")){const x=Q("[data-lc122-askbox]",e.target.form);if(x)x.hidden=e.target.value!=="1";return}
    const t=e.target;if(!t||!t.closest||!t.closest("[data-lc122-page]"))return;
    if(t.matches("[data-lc122-ws]")){WS=t.value;V={};S=null;paint();loadState();return}
    if(t.matches("[data-lc122-supportsw]")){const on=t.checked,r=await rpc("smm_support_access",{p_ws:WS,p_on:on});if(r&&r.ok){S.workspace.settings=Object.assign({},S.workspace.settings||{},{support_access:on});say(on?"Lanckriet Chess can look in now.":"Only you can open it again.","good")}else say(why(r||{}),"bad");paint();return}
    if(t.matches("[data-lc122-onbsrc]")){V.onbSrc=t.value==="other"?"other-source":t.value;paint();return}
    if(t.matches("[data-lc122-onbv]")){V.onbV=t.value;paint();return}
    if(t.matches("[data-lc122-onbother]")){V.onbSrc=onbSlug(t.value);paint();return}
    if(t.matches("[data-lc122-qfile]")&&t.files){await qFiles([...t.files]);return}
    if(t.matches("[data-lc122-qall]")){QA("[data-lc122-qsel]").forEach(x=>{x.checked=t.checked});return}
    if(t.matches("[data-lc122-qop]")){const r=await rpc("smm_queue_opener_save",{p_ws:WS,p_lead:t.getAttribute("data-lc122-qop"),p_text:t.value});const it=((V.q&&V.q.items)||[]).find(x=>x.id===t.getAttribute("data-lc122-qop"));if(it)it.opener=t.value;if(!r||!r.ok)say(why(r),"bad");return}
    if(t.matches("[data-lc122-qlimit]")){const r=await rpc("smm_queue_settings_save",{p_ws:WS,p:{queue_daily_limit:+t.value}});if(r&&r.ok&&V.q){V.q.limit=r.queue_daily_limit;say("Daily limit saved.","good");paint()}return}
    if(t.matches("[data-lc122-qr]")){const q=qrList()[+t.value],c=t.closest("[data-lc122-compose]"),ta=c&&Q("textarea",c);if(q&&ta){const fn=String((c.getAttribute("data-lc122-handle")||"").split(/[._]/)[0]||"");let txt=q.text.replace(/\{first_name\}/g,fn?fn.charAt(0).toUpperCase()+fn.slice(1):"").replace(/\{app_link\}/g,V.invUrl||APP_URL+"app.html");ta.value=ta.value.trim()?ta.value.trim()+"\n\n"+txt:txt;ta.focus()}t.value="";return}
    if(t.matches("[data-lc122-ibstage]")){const r=await rpc("smm_lead_save",{p_ws:WS,p_lead:{id:t.getAttribute("data-lc122-ibstage"),stage:+t.value}});say(r.ok?"Step changed.":why(r),r.ok?"good":"bad");await afterChat();return}
    if(t.matches("[data-lc122-qual]")){const r=await rpc("smm_settings_save",{p_ws:WS,p_name:null,p_settings:{qualified_step:+t.value}});say(r.ok?"Saved.":why(r),r.ok?"good":"bad");if(r.ok){S=await rpc("smm_state",{p_ws:WS});paint()}return}
    if(t.matches('[data-lc122-ibq] select')){const f=t.form;V.ibf=Object.assign({},V.ibf||{},{platform:t.value||""});V.ib=null;paint();await loadInbox(false);paint();return}
    if(t.matches("[data-lc122-tf]")){V.tf=t.value;lsSet("lc122-tf",t.value);loadTab();return}
    if(t.matches("[data-lc122-dstatus]")){V.dstatus=t.value;V.drafts=null;paint();loadTab();return}
    if(t.matches("[data-lc122-days]")){V.days=+t.value;V.aitext="";loadTab();return}
    if(t.matches("[data-lc122-lkind]")){V.lkind=t.value;loadTab();return}
    if(t.matches("[data-lc122-cdays]")){V.cdays=+t.value;return}
    if(t.matches("[data-lc122-cai]")){V.cai=t.checked;return}
    if(t.matches("[data-lc122-snap]")){V.snapId=t.value;V.snap=null;if(V.cmpId===t.value){V.cmpId="";V.cmp=null}paint();loadTab();return}
    if(t.matches("[data-lc122-cmp]")){V.cmpId=t.value;V.cmp=null;loadTab();if(!t.value)paint();return}
    if(t.matches("[data-lc122-dmfiles]")){V.dmFiles=Array.from(t.files||[]);V.dmParsed=null;const f=t.closest("form");if(f&&V.dmFiles.length)readDm(f);return}
    if(t.matches("[data-lc122-file]")&&t.files&&t.files[0]){const f=t.files[0];if(f.size>2e6){say("That file is too large.","bad");return}const txt=await f.text(),ta=Q('[data-lc122-import] textarea[name="rows"]');if(ta)ta.value=txt;return}
    if(t.matches('[data-lc122-auto] input[name="enabled"]')){const s=t.parentElement&&Q("span",t.parentElement);if(s)s.textContent=t.checked?"On":"Off"}
  }
  const kv=txt=>{const o={};String(txt||"").split(/\r?\n/).forEach(l=>{const i=l.indexOf(":");if(i<1)return;const k=l.slice(0,i).trim().toLowerCase(),v=l.slice(i+1).split(",").map(s=>s.trim()).filter(Boolean);if(k&&v.length)o[k]=v});return o};
  async function onSubmit(e){
    const f=e.target;if(!f||!f.matches)return;const val=n=>{const x=f.elements[n];return x?(x.type==="checkbox"?x.checked:x.value):undefined};
    if(f.matches("[data-lc122-login]")){e.preventDefault();const m=Q("[data-lc122-loginmsg]",f),b=Q("button[type=submit]",f);if(b)b.disabled=true;if(m)m.textContent="Logging in…";
      const r=await LC26.sync.password(val("email"),val("password"));f.elements.password.value="";if(b)b.disabled=false;
      if(!r.ok){if(m)m.textContent=r.error;return}
      B=null;try{await LC39.signedIn(r.email)}catch(x){}return}
    if(f.matches("[data-lc122-aclform]")){e.preventDefault();const r=await rpc("smm_access_set",{p_email:val("email"),p_name:val("name"),p_on:true});
      if(!r||!r.ok){say(r&&r.error==="email"?"That is not an e-mail address.":why(r||{}),"bad");return}
      V.acl=await rpc("smm_access_list",{});say("Done. Copy the invite and send it.","good");paint();return}
    if(f.matches("[data-lc122-qimp]")){e.preventDefault();qImport(f);return}
    if(f.matches("[data-lc122-onbq]")){e.preventDefault();V.onbQ=String(val("q")||"").trim();V.onbLeads=null;paint();await loadOnb();paint();return}
    if(f.matches("[data-lc122-onbtpl]")){e.preventDefault();const r=await rpc("smm_onboard_msg_save",{p_ws:WS,p_personal:val("p"),p_general:val("g")});
      if(r&&r.ok){S.workspace.settings=Object.assign({},S.workspace.settings||{},{onboard_msg:val("p"),onboard_general_msg:val("g")});say("Saved.","good");paint()}else say(r&&r.error==="no_link"?"Each message needs {link}.":why(r||{}),"bad");return}
    if(f.matches("[data-lc122-baform]")){e.preventDefault();V.baform={name:val("name"),note:val("note"),view:val("view"),days:val("days"),platform:val("platform")};runAiDrafts(f);return}
    if(f.matches("[data-lc122-bform]")){e.preventDefault();V.bform={name:val("name"),template:val("template"),view:val("view"),days:val("days"),platform:val("platform"),pause:val("pause"),fallback:val("fallback"),replace:!!val("replace")};
      V.bpv={ok:true,total:0,api:0,manual:0,rows:[],loading:true};V.bpv=await rpc("smm_bulk_preview",{p_ws:WS,p:{template:V.bform.template,view:V.bform.view,days:+V.bform.days||60,platform:V.bform.platform||null}});paint();return}
    if(f.matches("[data-lc122-script]")){e.preventDefault();const p={on:!!val("on"),ask_on:val("ask_on")==="1",lesson_on:!!val("lesson_on")},sc0=(V.scr&&V.scr.script)||{},cu0=(V.scr&&V.scr.custom)||{};["chat","tried"].concat(SCRIPT_KEYS.map(k=>k[0]),SCRIPT_NAME.map(k=>k[0]),SCRIPT_LES.map(k=>k[0])).forEach(k=>{const v=val(k);if(cu0[k]||String(v).trim()!==String(sc0[k]||"").trim())p[k]=v});   /* an unchanged default stays the default */
      const r=await rpc("smm_script_save",{p_ws:WS,p:p});say(r.ok?"Script saved.":r.error==="too_long"?"At most 600 characters per answer.":r.error==="needs_link"?"Keep {app_link}, {chat_link} or {link} in the message it belongs to.":why(r),r.ok?"good":"bad");if(r.ok){V.scr=await rpc("smm_script_get",{p_ws:WS});paint()}return}
    if(f.matches("[data-lc122-funnel]")){e.preventDefault();const r=await rpc("smm_funnel_save",{p_ws:WS,p:{bridge_text:val("bridge"),bridge_on:!!val("bridge_on"),auto_open_drafts:!!val("auto")}});say(r.ok?"Saved.":r.error==="too_long"?"At most 700 characters.":why(r),r.ok?"good":"bad");if(r.ok){V.sty=await rpc("smm_style",{p_ws:WS});paint()}return}
    if(f.matches("[data-lc122-invform]")){e.preventDefault();const r=await rpc("smm_invite_create",{p_ws:WS,p_lead:f.getAttribute("data-id"),p_paste:"",p_username:String(val("user")||"").trim(),p_site:val("site"),p_name:""});
      if(!r.ok){say(r.error==="bad_username"?"That username does not look right.":r.error==="owner_workspace_only"?"App links are for the Lanckriet Chess workspace.":why(r),"bad");return}
      V.invUrl=r.url;let ok=false;try{ok=await copyText(r.url)}catch(x){}
      const c=f.closest("[data-lc122-compose]"),ta=c&&Q("textarea",c);if(ta){ta.value=(ta.value.trim()?ta.value.trim()+"\n\n":"")+r.url}
      say("Link made"+(ok?" and copied":"")+": "+r.messages+" messages go along into the app"+(r.username?", the review of "+r.username+"'s last game starts at once":"")+".","good");return}
    if(f.matches("[data-lc122-qrform]")){e.preventDefault();const list=String(val("qr")||"").split(/\n/).map(x=>x.split("|")).filter(x=>x.length>=2&&x[0].trim()&&x.slice(1).join("|").trim()).map(x=>({title:x[0].trim(),text:x.slice(1).join("|").trim()}));
      const r=await rpc("smm_quick_replies_save",{p_ws:WS,p_list:list});say(r.ok?r.n+" quick replies saved.":why(r),r.ok?"good":"bad");if(r.ok){S=await rpc("smm_state",{p_ws:WS});paint()}return}
    if(f.matches("[data-lc122-opform]")){e.preventDefault();const o={id:f.getAttribute("data-id")||"",trigger:f.getAttribute("data-trigger"),name:val("name"),keywords:String(val("keywords")||"").split(",").map(x=>x.trim()).filter(Boolean),a_text:val("a_text"),b_text:val("b_text")||"",b_on:!!val("b_on"),enabled:!!val("enabled"),followups:ANS.map(a=>({when:a[0],text:val("fu_"+a[0])||""})).filter(x=>x.text.trim())};
      if(o.b_on&&!o.b_text.trim()){say("Write version B first (or press Generate B).","bad");return}
      const r=await rpc("smm_opener_save",{p_ws:WS,p_opener:o});say(r.ok?"Opener saved.":r.error==="texts"?"Write the champion (A) first.":why(r),r.ok?"good":"bad");if(r.ok){V.opNew=null;await reloadPlaybook()}return}
    if(f.matches("[data-lc122-linkform]")){e.preventDefault();await linkApp(val("email"));return}
    if(f.matches("[data-lc122-mlead]")){e.preventDefault();const r=await rpc("smm_member_lead",{p_ws:WS,p_email:V.pfEmail,p_handle:String(val("handle")||"").replace(/^@/,""),p_platform:"instagram"});say(r.ok?"DM lead made.":r.error==="handle"?"Add their Instagram username.":why(r),r.ok?"good":"bad");if(r.ok){await loadInbox(false);openChat(r.lead)}return}
    if(f.matches("[data-lc122-addtr]")){e.preventDefault();const r=await rpc("smm_trigger_add",{p_ws:WS,p_trigger:val("trigger"),p_platform:val("platform"),p_handle:String(val("handle")||"").replace(/^@/,""),p_text:val("text")||"",p_topic:""});
      say(r.ok?(r.draft?"New lead with its opener as the draft.":"New lead (no opener for this trigger yet: write one in the Playbook)."):r.error==="handle"?"That username does not look right.":why(r),r.ok?"good":"bad");if(r.ok){f.reset();V.ibf=Object.assign({},V.ibf||{},{view:"new"});await loadInbox(false);openChat(r.lead)}return}
    if(f.matches("[data-lc122-filter]")){e.preventDefault();const o={};if(val("q"))o.q=val("q");if(val("stage")!=="")o.stage=+val("stage");if(val("source"))o.source=val("source");if(val("intent"))o.intent=val("intent");if(val("pinned"))o.pinned=true;if(val("active"))o.active=true;V.filter=o;V.leads=null;paint();loadTab();return}
    if(f.matches("[data-lc122-auto]")){e.preventDefault();const k=f.getAttribute("data-lc122-auto"),cur=((S.automations||{})[k]||{}).config||{},c=Object.assign({},cur);
      if(k==="comment_reply"){c.keywords=String(val("keywords")||"").split(",").map(s=>s.trim()).filter(Boolean).slice(0,30);c.any_comment=!!val("any_comment");c.public_reply=!!val("public_reply");c.public_templates=String(val("public_templates")||"").split(/\r?\n/).map(s=>s.trim()).filter(Boolean).slice(0,10);c.dm_template=val("dm_template")}
      if(k==="dm_opener"){c.template=val("template");c.only_new_threads=!!val("only_new_threads")}
      if(k==="follow_draft"||k==="like_draft")c.template=val("template");
      if(k==="intent_tag")c.rules=kv(val("rules"));
      if(k==="stall_followup")c.max_followups=Math.max(0,Math.min(6,+val("max_followups")||0));
      if(k==="comment_reply"||k==="dm_opener"){c.cooldown_hours=Math.max(1,+val("cooldown_hours")||72);c.daily_cap=Math.max(1,+val("daily_cap")||60);c.ai_phrasing=!!val("ai_phrasing")}
      const live=f.elements.live?val("live")==="1":((S.automations||{})[k]||{}).live;
      if(live&&!((S.automations||{})[k]||{}).live&&!confirm("Switch to Live? Messages then go out by themselves (within the caps)."))return;
      const r=await rpc("smm_automation_save",{p_ws:WS,p_kind:k,p_enabled:!!val("enabled"),p_live:!!live,p_config:c});say(r.ok?"Saved.":why(r),r.ok?"good":"bad");if(r.ok){S=await rpc("smm_state",{p_ws:WS});paint()}return}
    if(f.matches("[data-lc122-settings]")){e.preventDefault();const st={roadmap_link:val("roadmap_link"),offer_link:val("offer_link"),daily_cap_total:+val("daily_cap_total")||150,burst_per_minute:+val("burst_per_minute")||8,stage_rules:kv(val("stage_rules")),objections:kv(val("objections")),human_agent:!!val("human_agent")};
      if(st.human_agent&&!wsSet().human_agent&&!confirm("Only switch this on when Meta approved the Human Agent permission for this app (App Review). Without that approval Instagram refuses these replies. Approved?"))return;
      const r=await rpc("smm_settings_save",{p_ws:WS,p_name:val("name"),p_settings:st});say(r.ok?"Saved.":why(r),r.ok?"good":"bad");if(r.ok){S=await rpc("smm_state",{p_ws:WS});paint()}return}
    if(f.matches("[data-lc122-steps]")){e.preventDefault();const arr=QA(".lc122-step",f).map(x=>({n:+x.getAttribute("data-n"),name:(Q('[name="name"]',x)||{}).value,timer_minutes:Math.round((+((Q('[name="timer"]',x)||{}).value)||0)*60),script:(Q('[name="script"]',x)||{value:""}).value,followup:(Q('[name="followup"]',x)||{value:""}).value}));
      const r=await rpc("smm_stages_save",{p_ws:WS,p_stages:arr});say(r.ok?"Steps saved.":why(r),r.ok?"good":"bad");if(r.ok){S=await rpc("smm_state",{p_ws:WS});paint()}return}
    if(f.matches("[data-lc122-ibq]")){e.preventDefault();V.ibf=Object.assign({},V.ibf||{},{q:val("q")||"",platform:val("platform")||""});V.ib=null;paint();await loadInbox(false);paint();return}
    if(f.matches("[data-lc122-stepform]")){e.preventDefault();const n=+f.getAttribute("data-lc122-stepform"),o={name:val("name"),goal:val("goal")};if(f.elements.timer)o.timer_minutes=Math.round((+val("timer")||0)*60);if(f.elements.words)o.words=String(val("words")||"").split(",").map(x=>x.trim()).filter(Boolean);
      const r=await rpc("smm_step_save",{p_ws:WS,p_n:n,p_step:o});say(r.ok?"Step "+n+" saved.":why(r),r.ok?"good":"bad");if(r.ok)await reloadPlaybook();return}
    if(f.matches("[data-lc122-abnew]")){e.preventDefault();const tg=val("target");const r=await rpc("smm_abtest_save",{p_ws:WS,p_test:{name:val("name"),target:tg,stage:tg==="opener"?"":val("stage"),a_text:val("a_text"),b_text:val("b_text"),split:Math.max(.1,Math.min(.9,(+val("split")||50)/100))}});
      say(r.ok?"Test started.":why(r),r.ok?"good":"bad");if(r.ok){f.reset();refreshAfter()}return}
    if(f.matches("[data-lc122-ai]")){e.preventDefault();const r=await rpc("smm_ai_save",{p_ws:WS,p_provider:val("provider"),p_model:val("model"),p_key:val("key")||""});f.elements.key.value="";
      if(!r.ok){say(why(r),"bad");return}say("Saved. Testing…");const t2=await fn("/ai",{ws:WS,action:"test"});say(t2.ok?"The key works ("+t2.model+").":"Saved, but the provider said: "+(t2.error||"?"),t2.ok?"good":"bad");refreshAfter();return}
    if(f.matches("[data-lc122-manual]")){e.preventDefault();const p=f.getAttribute("data-lc122-manual");const r=await rpc("smm_account_manual",{p_ws:WS,p_platform:p,p_username:String(val("username")||"").replace(/^@/,""),p_stats:{followers:+val("followers")||0}});say(r.ok?"Saved.":why(r),r.ok?"good":"bad");refreshAfter();return}
    if(f.matches("[data-lc122-dmimport]")){e.preventDefault();importDm(f);return}
    if(f.matches("[data-lc122-abset]")){e.preventDefault();const r=await rpc("smm_ab_settings_save",{p_ws:WS,p_min_n:+val("min_n")||30,p_min_lift:+val("min_lift"),p_loop:!!val("loop")});say(r.ok?"Saved.":why(r),r.ok?"good":"bad");if(r.ok)loadTab();return}
    if(f.matches("[data-lc122-import]")){e.preventDefault();const rows=parseImport(val("rows"),val("event")),m=Q("[data-lc122-impmsg]",f);
      if(!rows.length){if(m)m.textContent="No usernames found.";return}
      const r=await rpc("smm_import",{p_ws:WS,p_rows:rows});if(m)m.textContent=r.ok?nf(r.added)+" added, "+nf(r.skipped_duplicates)+" already known. The drafts are in Drafts.":why(r);if(r.ok){f.elements.rows.value="";S=await rpc("smm_state",{p_ws:WS});paint();const m2=Q("[data-lc122-impmsg]");if(m2)m2.textContent=nf(r.added)+" added, "+nf(r.skipped_duplicates)+" already known. The drafts are in Drafts."}return}
    if(f.matches("[data-lc122-leadform]")){e.preventDefault();const o={id:f.getAttribute("data-id"),stage:+val("stage"),outcome:val("outcome")||"",display_name:val("display_name"),notes:val("notes"),pinned:!!val("pinned"),tags:String(val("tags")||"").split(",").map(s=>s.trim().replace(/^#/,"")).filter(Boolean)};
      const r=await rpc("smm_lead_save",{p_ws:WS,p_lead:o});say(r.ok?"Saved.":why(r),r.ok?"good":"bad");refreshAfter();return}
    if(f.matches("[data-lc122-addlead]")){e.preventDefault();const r=await rpc("smm_lead_save",{p_ws:WS,p_lead:{handle:String(val("handle")||"").replace(/^@/,""),platform:val("platform"),source:val("source"),source_topic:val("source_topic")}});
      if(r.ok){V.sheetLead=r.id;say("Lead added.","good");S=await rpc("smm_state",{p_ws:WS});loadTab();openLead(r.id)}else say(why(r),"bad");return}
    if(f.matches("[data-lc122-logmsg]")){e.preventDefault();if(!val("body"))return;const r=await rpc("smm_message_log",{p_ws:WS,p_lead:f.getAttribute("data-id"),p_dir:val("dir"),p_body:val("body")});say(r.ok?"Logged.":why(r),r.ok?"good":"bad");refreshAfter();return}
  }

  /* ---------------- the Data Briefing's DM Sales card ---------------- */
  let kpiBusy=false;
  /* the Data Briefing slot (9.88.0 DM Sales card): since 9.101.0 the compact Growth dashboard (LC137) */
  async function fillKpi(){
    const slots=QA("[data-lc122-kpi]:not([data-done])");if(!slots.length||kpiBusy)return;kpiBusy=true;
    try{
      slots.forEach(s=>s.setAttribute("data-done","1"));
      const b=await rpc("smm_bootstrap",{}),L=(b&&b.ok!==false&&b.workspaces)||[],ws=L.find(w=>w.kind==="owner")||L[0];
      const html=!ws?'<p class="small muted">Growth: no Social Media Manager workspace yet.</p>':'<div data-lc137="compact" data-ws="'+E(ws.id)+'" data-days="30"></div>';
      slots.forEach(s=>{s.innerHTML=html});
    }catch(e){console.error("lc122 kpi",e)}finally{kpiBusy=false}
  }

  function mount(view){
    tab=lsGet("lc122-tab","inbox");if(tab==="steps")tab="playbook";if(!TABS.some(t=>t[0]===tab))tab="inbox";
    view.innerHTML='<div data-lc122-page>'+pageHTML()+"</div>";
    try{const h=String(location.hash||""),m=h.match(/[?&](connected|error)=([^&]*)/);if(m){const pl=/tiktok/.test(h)?"TikTok":/youtube/.test(h)?"YouTube":"Instagram";const good=m[1]==="connected",tx=good?pl+" is connected."+(pl==="Instagram"?" New messages come in by themselves, within 15 minutes. Press “Update & Sync All Channels” to get them now.":""):pl+" is not connected. "+decodeURIComponent(m[2]);V.conn={ok:good,t:tx};say(tx,good?"good":"bad");history.replaceState(null,"",location.pathname+location.search+"#"+ROUTE);tab="accounts";lsSet("lc122-tab",tab)/* the page may be drawn again a moment later */}}catch(e){}
    if(allowed()||mail())boot();
    const iv=setInterval(async()=>{try{
      if(tab!=="inbox"||!WS||D.visibilityState!=="visible"||!Q("[data-lc122-page]"))return;
      const ta=Q("[data-lc122-compose] textarea"),typing=ta&&(D.activeElement===ta||ta.value!==ta.defaultValue);
      await loadInbox(!typing);const list=Q(".lc122-iblist"),th=Q("[data-lc122-thread]"),atEnd=!th||th.scrollTop+th.clientHeight>=th.scrollHeight-8,sy=list?list.scrollTop:0;
      if(typing&&list){const tmp=D.createElement("div");tmp.innerHTML=inboxHTML();const nl=Q(".lc122-iblist",tmp);if(nl){list.replaceWith(nl);nl.scrollTop=sy}}
      else{const keep=th?th.scrollTop:0;paint();const t2=Q("[data-lc122-thread]");if(t2)t2.scrollTop=atEnd?t2.scrollHeight:keep;const l2=Q(".lc122-iblist");if(l2)l2.scrollTop=sy}
    }catch(e){}},45000);
    return()=>{clearInterval(iv);try{if(V.sheet)V.sheet.close()}catch(e){}};
  }
  function css(){
    if(Q("#lc122-css"))return;const s=D.createElement("style");s.id="lc122-css";
    s.textContent=".lc122-login{max-width:460px;margin:24px auto;padding:22px 18px;gap:12px}.lc122-login h1{font-size:22px;margin:0}.lc122-login p{margin:0}.lc122-or{text-align:center}.lc122-login .btn{min-height:48px}.lc122{display:grid;gap:12px;max-width:1100px;margin:0 auto;min-width:0}.lc122 h1{margin:2px 0}.lc122-k{margin:0;font-size:12px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:#38bdf8}"
      +".lc122-top{display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:flex-end}.lc122-ws{display:grid;gap:4px;font-size:13px;color:#cbd5e1}"
      +".lc122-groups{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:6px;margin-bottom:6px}.lc122-groups button{display:flex;flex-direction:column;gap:2px;align-items:center;justify-content:center;min-height:48px;padding:6px 4px;border-radius:12px;border:1px solid #334155;background:#1e293b;color:#cbd5e1;font-weight:800;font-size:13px}.lc122-groups button[aria-selected=true]{background:#38bdf8;color:#0f172a;border-color:#38bdf8}.lc122-groups em{font-style:normal;background:#0f172a;color:#38bdf8;border-radius:999px;padding:0 6px;font-size:11px}@media(max-width:520px){.lc122-groups{grid-template-columns:repeat(3,minmax(0,1fr))}.lc122-groups span{font-size:12px}}.lc122-tabs button[hidden]{display:none}"
      +".lc122-tabs{display:flex;gap:6px;overflow-x:auto;padding-bottom:4px;scrollbar-width:thin}.lc122-tabs button{flex:0 0 auto;display:flex;gap:6px;align-items:center;min-height:40px;padding:6px 12px;border-radius:999px;border:1px solid #334155;background:#1e293b;color:#cbd5e1;font-weight:700;font-size:14px}"
      +".lc122-tabs button[aria-selected=true]{background:#38bdf8;color:#0f172a;border-color:#38bdf8}.lc122-tabs em{font-style:normal;background:#0f172a;color:#38bdf8;border-radius:999px;padding:0 7px;font-size:12px}.lc122-tabs em.is-pin{color:#fbbf24}"
      +".lc122-body{display:grid;gap:12px;min-width:0}.lc122-card{background:#1e293b;border:1px solid #334155;border-radius:14px;padding:12px 14px;display:grid;gap:8px;min-width:0}.lc122-card h2{margin:0;font-size:16px}.lc122 h3{margin:10px 0 4px;font-size:15px}"
      +".lc122-kpis,.lc122-brief .lc36-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px}.lc122-kc{background:#1e293b;border:1px solid #334155;border-radius:12px;padding:10px 12px;display:grid;gap:2px;min-width:0}"
      +".lc122-kc small{color:#94a3b8;font-size:12px}.lc122-kc b{font-size:22px;color:#e2e8f0}.lc122-kc b span{font-size:22px}.lc122-kc>span{font-size:12px;color:#94a3b8}.lc122-kc.is-main b{color:#38bdf8}.lc122-kc.is-good b{color:#4ade80}.lc122-kc.is-warn b{color:#fbbf24}"
      +".lc122-two{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:12px}.lc122-st{display:grid;grid-template-columns:150px 1fr 36px;gap:8px;align-items:center;font-size:13px}.lc122-st i{display:block;height:10px;border-radius:6px;background:#38bdf8;min-width:2px}.lc122-st b{text-align:right}"
      +".lc122-bar{display:flex;gap:8px;flex-wrap:wrap;align-items:center}.lc122-bar label{display:flex;gap:6px;align-items:center;font-size:13px;color:#cbd5e1}.lc122 input,.lc122 select,.lc122 textarea,.lc122-sh input,.lc122-sh select,.lc122-sh textarea{min-height:40px;border-radius:10px;background:#0f172a;color:#e2e8f0;border:1px solid #334155;padding:6px 8px;font-size:15px;max-width:100%}"
      +".lc122 textarea,.lc122-sh textarea{width:100%;font-family:inherit}.lc122-bar input[name=q]{flex:1 1 160px}.lc122-ck{display:flex!important;gap:6px;align-items:center}.lc122-ck input{min-height:0}"
      +".lc122-tbl{width:100%;border-collapse:collapse;font-size:13.5px}.lc122-tbl th,.lc122-tbl td{padding:5px 6px;border-bottom:1px solid rgba(148,163,184,.18);text-align:left;vertical-align:top}.lc122-tbl tr.is-worst td{background:rgba(251,191,36,.08)}.lc122-tbl input{width:90px}"
      +".lc122-prog{display:block;height:5px;background:#0f172a;border-radius:4px;margin-top:3px}.lc122-prog i{display:block;height:5px;background:#4ade80;border-radius:4px}"
      +".lc122-goal{margin:0;padding:8px 10px;border-radius:10px;background:rgba(56,189,248,.08);border-left:3px solid #38bdf8;font-size:14px}"
      +".lc122-ops{display:grid;gap:10px;border-top:1px solid #334155;padding-top:10px}.lc122-optr{display:grid;gap:8px;padding:8px;border:1px solid #334155;border-radius:12px;background:rgba(15,23,42,.45)}.lc122-op{display:grid;gap:8px;padding:10px;border:1px dashed #475569;border-radius:10px}"
      +".lc122-tag{font-style:normal;font-size:11px;font-weight:800;padding:1px 7px;border-radius:999px;background:#334155;color:#e2e8f0;white-space:nowrap}.lc122-tag.is-new{background:rgba(56,189,248,.2);color:#38bdf8}.lc122-tag.is-ok{background:rgba(74,222,128,.15);color:#4ade80}.lc122-tag.is-bad{background:rgba(251,191,36,.15);color:#fbbf24}.lc122-topact{display:flex;flex-direction:column;align-items:flex-end;gap:4px;max-width:420px}.lc122-topact small{text-align:right}.lc122-drop{display:flex;flex-wrap:wrap;gap:6px;align-items:center;border:2px dashed #334155;border-radius:12px;padding:14px;cursor:pointer;margin:8px 0}.lc122-drop.is-over{border-color:#38bdf8;background:rgba(56,189,248,.08)}.lc122-drop small{flex-basis:100%;color:#94a3b8}.lc122-qnav{display:flex;flex-direction:column;gap:8px;margin:10px 0}.lc122-qbar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between}.lc122-qday input{width:64px;margin:0 4px}.lc122-qday.is-full{color:#fbbf24}.lc122-qsel{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:6px 0}.lc122-qlist{display:flex;flex-direction:column;gap:8px}.lc122-q{display:flex;gap:10px;align-items:flex-start;background:#1e293b;border:1px solid #334155;border-radius:12px;padding:10px 12px}.lc122-q>input{margin-top:6px}.lc122-qmain{flex:1;min-width:0}.lc122-qh{display:flex;flex-wrap:wrap;gap:6px;align-items:center}.lc122-qsrc{font-style:normal;font-size:11px;font-weight:800;padding:1px 8px;border-radius:999px;background:#334155;color:#e2e8f0}.lc122-qsrc.is-instagram{background:rgba(236,72,153,.18);color:#f9a8d4}.lc122-qsrc.is-tiktok{background:rgba(45,212,191,.16);color:#5eead4}.lc122-qsrc.is-facebook{background:rgba(59,130,246,.2);color:#93c5fd}.lc122-qc{margin:6px 0;padding:6px 10px;border-left:3px solid #38bdf8;background:#0f172a;border-radius:6px;white-space:pre-wrap;word-break:break-word}.lc122-qpost{display:block}.lc122-q textarea{width:100%;margin-top:6px}.lc122-qbtn{margin-top:6px}.lc122-qtr{margin-left:auto}.lc122-tag.is-phase{background:rgba(167,139,250,.18);color:#c4b5fd}.lc122-tagline{display:flex;flex-wrap:wrap;gap:4px;margin:3px 0}.lc122-sum{display:block;color:#cbd5e1;font-size:12px;margin-bottom:2px}"
      +".lc122-pfbox{display:none;min-width:0}.lc122-ib.has-pf .lc122-pfbox{display:block}.lc122-pf{display:grid;gap:6px;background:#1e293b;border:1px solid #334155;border-radius:14px;padding:10px 12px}.lc122-pf p{margin:0}.lc122-pfg{display:grid;grid-template-columns:1fr 1fr;gap:6px}.lc122-pfg .lc122-kc b{font-size:18px}"
      +"@media (min-width:1100px){.lc122-ib.has-pf{grid-template-columns:280px minmax(0,1fr) 270px!important}}@media (max-width:1099px){.lc122-ib.has-member .lc122-chat{display:none}.lc122-ib.has-pf:not(.has-member) .lc122-pfbox{grid-column:1/-1}}"
      +".lc122-ibrow.is-member{opacity:.95;border-style:dashed}.lc122-ibsep{margin:8px 4px 2px}.lc122-addtr{margin:4px 0}.lc122-mini{display:flex;gap:6px;flex-wrap:wrap;align-items:center}.lc122-mini input{flex:1 1 140px}"
      +".lc122-km .lc122-tbl td{vertical-align:middle}.lc122-kmini{display:grid;gap:4px;margin:4px 0 8px}"
      +".lc122-note{margin:0;padding:8px 12px;border-radius:10px;background:rgba(56,189,248,.1);border:1px solid rgba(56,189,248,.35);font-size:13.5px}.lc122-note.is-bad{background:rgba(251,191,36,.1);border-color:rgba(251,191,36,.45)}.lc122-err{color:#fbbf24}.lc122-ok{color:#4ade80}"
      +".lc122-leads{display:grid;gap:6px}.lc122-onbwrap{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:6px;align-items:stretch}.lc122-onbwrap>.lc122-onbmade{grid-column:1/-1}.lc122-onbbtn{align-self:center;white-space:nowrap}.lc122-onb{margin-bottom:12px;border-color:#38bdf8}.lc122-onb h3{margin:0}.lc122-onb h4{margin:4px 0;font-size:14px;color:#38bdf8}.lc122-onbpart{display:grid;gap:6px;border-top:1px solid #334155;padding-top:8px}.lc122-onbpart p{margin:0}.lc122-onbrow2{display:flex;gap:10px;flex-wrap:wrap}.lc122-onbrow2 label{display:grid;gap:2px}.lc122-onburl,.lc122-onbmade input{width:100%;min-width:0;background:#0f172a;color:#e2e8f0;border:1px solid #334155;border-radius:8px;padding:7px 9px;font:inherit;font-size:13px}.lc122-onblist{display:grid;gap:6px;max-height:420px;overflow:auto}.lc122-onbli{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 8px;align-items:center;border:1px solid #334155;border-radius:10px;padding:7px 9px;background:#0f172a}.lc122-onbli>span:first-child{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.lc122-onbli .lc122-onbmade,.lc122-onbli .lc122-err{grid-column:1/-1;margin:0}.lc122-onbmade{display:grid;gap:4px;color:#94a3b8}.lc122-onbtpl textarea{width:100%}@media(max-width:560px){.lc122-onbli,.lc122-onbwrap{grid-template-columns:1fr}.lc122-onbli .btn-row{justify-content:flex-start}}.lc122-lead{display:grid;grid-template-columns:1fr auto;gap:2px 10px;text-align:left;background:#1e293b;border:1px solid #334155;border-radius:12px;padding:10px 12px;color:#e2e8f0;cursor:pointer;min-width:0}"
      +".lc122-lead.is-pin{border-color:#fbbf24}.lc122-lead small{grid-column:1/-1;color:#94a3b8;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.lc122-lead em{font-style:normal;color:#38bdf8}.lc122-lead em.is-pin{color:#fbbf24}"
      +".lc122-stg{font-size:12px;font-weight:800;padding:2px 8px;border-radius:999px;background:#0f172a;color:#38bdf8;white-space:nowrap;align-self:start}"
      +".lc122-draft{display:grid;gap:6px;background:#0f172a;border:1px solid #334155;border-radius:12px;padding:10px}.lc122-draft small{color:#94a3b8}"
      +".lc122-chips{display:flex;flex-wrap:wrap;gap:6px}.lc122-chip{font-size:12px;padding:2px 8px;border-radius:999px;background:#0f172a;border:1px solid #334155}.lc122-chip.k-error{color:#fbbf24}.lc122-chip.k-sent{color:#4ade80}"
      +".lc122-log{display:grid;gap:1px;padding:6px 0;border-bottom:1px solid rgba(148,163,184,.15);font-size:13.5px;min-width:0}.lc122-log small{color:#94a3b8}.lc122-log span{overflow-wrap:anywhere}.lc122-log.k-error span{color:#fbbf24}"
      +".lc122-rules{margin:0;padding-left:18px;display:grid;gap:6px;font-size:14px}.lc122-auto fieldset{border:0;padding:0;margin:0;display:grid;gap:8px;min-width:0}.lc122-form,.lc122-auto,.lc122-steps{display:grid;gap:8px}.lc122-form label,.lc122-auto label,.lc122-step label{display:grid;gap:4px;font-size:13px;color:#cbd5e1}"
      +".lc122-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:8px}.lc122-h{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap}"
      +".lc122-sw{display:flex!important;gap:6px;align-items:center;font-weight:800}.lc122-sw input{width:20px;height:20px;min-height:0}"
      +".lc122-ab{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:8px}.lc122-abv{background:#0f172a;border:1px solid #334155;border-radius:12px;padding:10px}.lc122-abv.is-win{border-color:#4ade80}.lc122-abv p{white-space:pre-wrap;font-size:13.5px;color:#cbd5e1}"
      +".lc122-hours{display:flex;align-items:flex-end;gap:2px;height:80px}.lc122-hours i{flex:1;background:#38bdf8;border-radius:3px 3px 0 0;min-height:2px}.lc122-pre{white-space:pre-wrap;font-size:14px;line-height:1.5;background:#0f172a;border-radius:10px;padding:10px;overflow-wrap:anywhere}"
      +".lc122-acc{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;border:1px solid #334155;border-radius:12px;background:#0f172a;padding:10px 12px}.lc122-acc small{display:block;color:#94a3b8}"
      +".lc122-ttchk{flex-basis:100%;border-top:1px solid #334155;padding-top:8px;font-size:13px}.lc122-ttchk ul{margin:6px 0;padding:0;list-style:none}.lc122-ttchk li{color:#cbd5e1;margin:3px 0;overflow-wrap:anywhere}.lc122-ttchk li.is-ok{color:#4ade80}.lc122-ttchk li.is-bad{color:#f87171}"
      +".lc122-mini{display:flex;gap:6px;flex-wrap:wrap;align-items:center}.lc122-mini input{flex:1 1 120px;min-width:0}.lc122-code{display:block;background:#0f172a;border-radius:8px;padding:6px 8px;font-size:12.5px;overflow-wrap:anywhere}"
      +".lc122-thread{display:grid;gap:6px;max-height:340px;overflow:auto;padding:4px}.lc122-msg{max-width:85%;padding:7px 10px;border-radius:12px;display:grid;gap:2px;font-size:14px;overflow-wrap:anywhere}.lc122-msg.is-in{background:#334155;justify-self:start}.lc122-msg.is-out{background:#0c4a6e;justify-self:end}.lc122-msg small{color:#94a3b8;font-size:11px}.lc122-msg.is-gone{background:none;border:1px dashed #334155}.lc122-gone{color:#94a3b8;font-style:italic}.lc122-rm{background:none;border:0;padding:4px 2px;color:#94a3b8;font-size:11px;text-decoration:underline;cursor:pointer}.lc122-rm:hover{color:#fca5a5}"
      +".lc122-sheet{display:grid;gap:8px}.lc122-pb{height:8px;border-radius:6px;background:#0f172a;overflow:hidden;margin-top:6px}.lc122-pb i{display:block;height:8px;background:#38bdf8;border-radius:6px}"
      +".lc122-cc .is-chal{border-color:#38bdf8}.lc122-cc.is-proposed{border-color:#fbbf24}.lc122-cc textarea{min-height:90px}.lc122-hyp td:first-child{color:#94a3b8;white-space:nowrap;width:1%}.lc122-rules li.sev3{color:#fde68a}"
      +".lc122-kcc{display:grid;gap:4px;margin:8px 0;padding:10px 12px;border:1px solid #334155;border-radius:12px;background:#1e293b}.lc122-ccwrap{display:grid;gap:10px}.lc122-ov-cc .lc122-cc{background:#0f172a}.lc122-det summary{cursor:pointer}@media(max-width:520px){.lc122-st{grid-template-columns:110px 1fr 30px}.lc122-tabs span{font-size:13px}}"
      +".lc122-ibtools{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}.lc122-bpv{border:1px solid #334155;border-radius:12px;padding:10px;margin-top:10px}.lc122-bpvr{border-top:1px solid #334155;padding:6px 0}.lc122-bpvr p{margin:2px 0;font-size:13px;white-space:pre-wrap}"
      +".lc122-ch{font-style:normal;font-size:11px;border-radius:999px;padding:1px 7px;border:1px solid #334155}.lc122-ch.is-api{border-color:#38bdf8;color:#38bdf8}.lc122-bjob{border:1px solid #334155;border-radius:12px;padding:10px;margin:8px 0}.lc122-bjob.is-open{border-color:#38bdf8}.lc122-chk{display:flex;gap:8px;align-items:center}.lc122-two{border:0;margin:6px 0;padding:0;display:grid;gap:10px}.lc122-two legend{padding:0;margin:0 0 8px;font-weight:700;color:#f1f5f9}.lc122-two label{display:flex;gap:12px;align-items:flex-start;border:1px solid #334155;border-radius:12px;padding:12px 14px;cursor:pointer}.lc122-two label:has(input:checked){border-color:#38bdf8;background:#0b2234}.lc122-two input{margin-top:4px;flex:none;width:18px;height:18px}.lc122-two span{display:grid;gap:3px}.lc122-two small{color:#94a3b8;line-height:1.45}[data-lc122-askbox]{display:grid;gap:12px}[data-lc122-askbox][hidden]{display:none}"
      +".lc122-ib{display:grid;grid-template-columns:minmax(260px,340px) 1fr;gap:12px;min-height:60vh;align-items:start}.lc122-iblist{background:#1e293b;border:1px solid #334155;border-radius:14px;padding:8px;display:flex;flex-direction:column;gap:6px;max-height:78vh;overflow:auto;min-width:0}.lc122-ibq{display:flex;gap:6px}.lc122-ibq input{flex:1;min-width:0}.lc122-ibviews{display:flex;gap:4px;flex-wrap:wrap}.lc122-ibv{border:1px solid #334155;background:#0f172a;color:#cbd5e1;border-radius:999px;padding:4px 10px;font-size:12.5px;font-weight:700;min-height:32px}.lc122-ibv.is-on{background:#38bdf8;color:#0f172a;border-color:#38bdf8}.lc122-ibv em{font-style:normal;opacity:.8}.lc122-ibrow{display:grid;grid-template-columns:36px minmax(0,1fr) auto;gap:8px;align-items:center;text-align:left;background:#0f172a;border:1px solid transparent;border-radius:12px;padding:8px;color:#e2e8f0;cursor:pointer;min-width:0}.lc122-ibrow.is-open{border-color:#38bdf8}.lc122-ibrow.is-unread .lc122-ibprev{color:#e2e8f0;font-weight:700}.lc122-av{width:36px;height:36px;border-radius:50%;background:#334155;display:grid;place-items:center;font-weight:800;color:#38bdf8}.lc122-ibmain{display:grid;min-width:0}.lc122-ibmain small{color:#94a3b8}.lc122-ibprev{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.lc122-ibside{display:grid;justify-items:end;gap:2px;font-size:11px;color:#94a3b8}.lc122-ibside em{font-style:normal;font-size:11px}.lc122-dot{width:9px;height:9px;border-radius:50%;background:#38bdf8;display:inline-block}.lc122-ibd{color:#fbbf24}.lc122-ibp{color:#f472b6}.lc122-chat{background:#1e293b;border:1px solid #334155;border-radius:14px;padding:10px;display:flex;flex-direction:column;gap:8px;min-width:0;max-height:78vh}.lc122-chatempty{display:grid;place-items:center;text-align:center;gap:6px;padding:30px 16px;color:#94a3b8}.lc122-chathead{display:flex;gap:8px;align-items:center;justify-content:space-between;flex-wrap:wrap}.lc122-chathead>div{display:grid;min-width:0}.lc122-chatctl{display:flex;gap:6px;align-items:center;flex-wrap:wrap}.lc122-back{display:none}.lc122-win{margin:0;font-size:12.5px;padding:6px 10px;border-radius:10px;background:#0f172a}.lc122-win.k-open{color:#4ade80}.lc122-win.k-human{color:#fbbf24}.lc122-win.k-manual{color:#cbd5e1}.lc122-chatthread{flex:1;max-height:none;min-height:180px;overflow:auto}.lc122-msg .lc122-by{font-weight:700;color:#cbd5e1}.lc122-msg.is-auto{background:#3b0764}.lc122-compose{display:grid;gap:6px;border-top:1px solid #334155;padding-top:8px}.lc122-pstep{border-left:4px solid #38bdf8}.lc122-pstep.is-final{border-left-color:#4ade80}.lc122-num{display:inline-grid;place-items:center;width:28px;height:28px;border-radius:50%;background:#38bdf8;color:#0f172a;font-size:14px;margin-right:4px}.lc122-msgb{display:grid;gap:6px;background:#0f172a;border:1px solid #334155;border-radius:12px;padding:10px;min-width:0}.lc122-msgb h3{margin:0;font-size:14.5px}.lc122-msgb .lc122-abv{background:#1e293b;display:grid;gap:6px;min-width:0}.lc122-msgb .lc122-abv textarea{min-height:90px}.lc122-msgb input{width:100%}.lc122-stg.is-wait{color:#fbbf24}.lc122-qrrow{display:flex;gap:8px;flex-wrap:wrap;align-items:flex-start;margin:6px 0}.lc122-qrrow select{min-height:34px;border-radius:8px;background:#0f172a;color:#e2e8f0;border:1px solid #334155}.lc122-inv summary{cursor:pointer}.lc122-addstep{display:flex;justify-content:center}@media(max-width:760px){.lc122-ib{grid-template-columns:1fr}.lc122-ib.has-open .lc122-iblist{display:none}.lc122-ib:not(.has-open) .lc122-chat{display:none}.lc122-back{display:inline-flex}.lc122-chat,.lc122-iblist{max-height:none}}";
    D.head.appendChild(s);
  }
  function afterRender(route){css();if(Q("[data-lc122-kpi]:not([data-done])"))fillKpi()}
  function init(){
    try{
      css();D.addEventListener("click",onClick);D.addEventListener("change",onChange);D.addEventListener("submit",onSubmit,true);
      /* 9.98.0: drag an export onto the queue's drop zone */
      D.addEventListener("dragover",e=>{const z=e.target&&e.target.closest&&e.target.closest("[data-lc122-qdrop]");if(z){e.preventDefault();z.classList.add("is-over")}});
      D.addEventListener("dragleave",e=>{const z=e.target&&e.target.closest&&e.target.closest("[data-lc122-qdrop]");if(z)z.classList.remove("is-over")});
      D.addEventListener("drop",e=>{const z=e.target&&e.target.closest&&e.target.closest("[data-lc122-qdrop]");if(!z)return;e.preventDefault();z.classList.remove("is-over");if(e.dataTransfer&&e.dataTransfer.files&&e.dataTransfer.files.length)qFiles([...e.dataTransfer.files])});
      window.__lcTool=toolOn;   /* Nav5: the Business menu for somebody who has only this tool */
      if(typeof MOUNT!=="undefined"){MOUNT[ROUTE]=mount;try{DOC_TITLES[ROUTE]="Social Media Manager";ROUTE_TITLES[ROUTE]="social media manager"}catch(e){}}
      try{const lv=LC26.levels,o=lv.minLevel;if(lv&&!lv.__lc122){lv.__lc122=1;lv.minLevel=r=>r===ROUTE?1:o(r)}}catch(e){}
      try{const it=Nav5._t.BIZ.sections[0].items;if(!it.some(x=>x.href==="#"+ROUTE))it.push({href:"#"+ROUTE,icon:"comments",label:"Social Media Manager",note:"DM pipeline, comment automations, A/B scripts, DM Sales KPIs",when:allowed});
        /* somebody who has only this tool sees only this tool in the Business menu */
        it.forEach(x=>{if(x.href==="#"+ROUTE||x.__lc122)return;const o=x.when;x.__lc122=1;x.when=()=>(isOwner()||isBiz())&&(!o||!!o())})}catch(e){}
      let t=0;new MutationObserver(()=>{if(t)return;t=setTimeout(()=>{t=0;if(Q("[data-lc122-kpi]:not([data-done])"))fillKpi()},300)}).observe(D.body,{childList:true,subtree:true});
    }catch(e){console.error("lc122",e)}
  }
  return{init:init,afterRender:afterRender,mount:mount,version:VERSION,bulkWith:bulkWith,_t:{parseQueue:parseQueue,qLink:qLink,levelOfXp:levelOfXp,whoOf:whoOf,windowOf:windowOf,igThread:igThread,ttThreads:ttThreads,csvMsgs:csvMsgs,buildThreads:buildThreads,parseSources:parseSources,chunks:chunks,abJudge:abJudge,fixMoji:fixMoji,tsOf:tsOf,range:range,pct:pct,abVerdict:abVerdict,diagnose:diagnose,parseImport:parseImport,igLink:igLink,pageHTML:pageHTML,setState:(b,s,t)=>{B=b;S=s;WS=(b&&b.workspaces&&b.workspaces[0]||{}).id||"";if(t)tab=t;paint()},setView:x=>{Object.assign(V,x);paint()},V:()=>V}};
})(); /*@@end lc122*/
