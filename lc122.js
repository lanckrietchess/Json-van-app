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
     Suite: python tests/run.py smm988; engine: node tests/smm.test.mjs; SQL: python3 tests/lc122_sql.test.py. */
  const VERSION="9.88.0",ROUTE="smm";
  const D=document,Q=(s,r)=>(r||D).querySelector(s),QA=(s,r)=>Array.from((r||D).querySelectorAll(s));
  const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const ic=n=>{try{return icon(n)}catch(e){return""}};
  const say=(m,k)=>{try{toast(m,k||"")}catch(e){}};
  const isOwner=()=>{try{return !!((typeof LC49!=="undefined"&&LC49.owner())||Admin.active)}catch(e){return false}};
  const isBiz=()=>{try{return !!V71.studio().business}catch(e){return false}};
  const allowed=()=>isOwner()||isBiz();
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
  const SRC={inbound_dm:"Inbound DM",comment_keyword:"Comment keyword",follow_draft:"New follow",like_draft:"Post like",manual:"Manual",import:"Import",capture:"Capture"};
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
  async function boot(){
    B=await rpc("smm_bootstrap",{});
    if(!B||B.ok===false){paint();return}
    const list=B.workspaces||[];const keep=lsGet("lc122-ws","");
    WS=(list.find(w=>w.id===keep)||list[0]||{}).id||"";
    if(WS)await loadState();else paint();
  }
  async function loadState(){S=await rpc("smm_state",{p_ws:WS});if(S&&S.ok!==false)lsSet("lc122-ws",WS);paint();loadTab()}
  async function loadTab(){
    if(!WS||!S||S.ok===false)return;const my=++busy;const t=tab;
    try{
      if(t==="overview"){const sel=V.tf||lsGet("lc122-tf","30"),r=range(sel);
        const [k,w,m,lg,ab,an]=await Promise.all([rpc("smm_kpis",{p_ws:WS,p_from:r.from,p_to:r.to}),rpc("smm_kpis",{p_ws:WS,p_from:range("week").from,p_to:range("week").to}),rpc("smm_kpis",{p_ws:WS,p_from:range("month").from,p_to:range("month").to}),
          rpc("smm_log_list",{p_ws:WS,p_kinds:null,p_limit:12}),rpc("smm_abtests_report",{p_ws:WS}),rpc("smm_analysis",{p_ws:WS,p_days:60})]);
        V.kpi=k;V.week=w;V.month=m;V.log=lg;V.ab=ab;V.an=an}
      else if(t==="leads"){V.leads=await rpc("smm_lead_list",{p_ws:WS,p_filter:V.filter||{},p_limit:200,p_offset:0})}
      else if(t==="drafts"){V.drafts=await rpc("smm_draft_list",{p_ws:WS,p_status:V.dstatus||"pending"})}
      else if(t==="ab"){V.ab=await rpc("smm_abtests_report",{p_ws:WS})}
      else if(t==="analysis"){V.an=await rpc("smm_analysis",{p_ws:WS,p_days:+(V.days||60)})}
      else if(t==="log"){V.log=await rpc("smm_log_list",{p_ws:WS,p_kinds:V.lkind?[V.lkind]:null,p_limit:300})}
    }catch(e){console.error("lc122",e)}
    if(my===busy&&t===tab)paint();
  }

  /* ---------------- HTML ---------------- */
  const card=(label,value,sub,cls)=>'<div class="lc122-kc '+(cls||"")+'"><small>'+E(label)+"</small><b>"+value+"</b>"+(sub?"<span>"+sub+"</span>":"")+"</div>";
  const TABS=[["overview","chart-line","Overview"],["leads","users","Leads"],["drafts","inbox","Drafts"],["automations","bolt","Automations"],["steps","list-ol","Steps & timers"],["ab","flask","Scripts & A/B"],["analysis","magnifying-glass-chart","Analysis"],["accounts","plug","Accounts & AI"],["log","clock-rotate-left","Activity"],["import","file-import","Import"]];
  function head(){
    const list=(B&&B.workspaces)||[],c=(S&&S.counts)||{};
    return'<header class="lc122-top"><div><p class="lc122-k">Business</p><h1>'+ic("comments")+' Social Media Manager</h1><p class="muted small">DMs, comments and leads in one pipeline. Tokens and AI keys stay on the server.</p></div>'
      +(list.length>1?'<label class="lc122-ws">Workspace<select data-lc122-ws>'+list.map(w=>'<option value="'+E(w.id)+'"'+(w.id===WS?" selected":"")+">"+E(w.name)+(w.kind==="owner"?" (yours)":"")+"</option>").join("")+"</select></label>":"")
      +"</header>"
      +'<nav class="lc122-tabs" role="tablist">'+TABS.map(t=>'<button type="button" role="tab" data-lc122-tab="'+t[0]+'" aria-selected="'+(tab===t[0])+'">'+ic(t[1])+"<span>"+E(t[2])+"</span>"
        +(t[0]==="drafts"&&c.drafts?'<em>'+nf(c.drafts)+"</em>":t[0]==="leads"&&c.pinned?'<em class="is-pin">'+nf(c.pinned)+"</em>":"")+"</button>").join("")+"</nav>";
  }
  function testBanner(){
    const a=(S&&S.automations)||{},on=Object.keys(a).filter(k=>a[k].enabled&&!a[k].live&&(k==="comment_reply"||k==="dm_opener"));
    return on.length?'<p class="lc122-note">'+ic("flask")+" Test mode: "+on.map(k=>E((AUTO.find(x=>x[0]===k)||[k,k])[1])).join(", ")+' write drafts and "would send" lines only. Switch to Live in Automations when the drafts look right.</p>':"";
  }
  function overviewHTML(){
    const k=(V.kpi&&V.kpi.kpi)||{},sel=V.tf||lsGet("lc122-tf","30");
    if(!V.kpi)return'<p class="muted">Loading…</p>';
    if(V.kpi.ok===false)return'<p class="lc122-err">'+E(why(V.kpi))+"</p>";
    const st=k.active_by_stage||{},maxSt=Math.max(1,...[1,2,3,4,5].map(n=>+st[n]||0));
    const src=k.leads_by_source||{};
    let h='<div class="lc122-bar"><label>Time frame<select data-lc122-tf>'+[["7","Last 7 days"],["30","Last 30 days"],["90","Last 90 days"],["365","Last year"],["week","This week"],["month","This month"]].map(o=>'<option value="'+o[0]+'"'+(sel===o[0]?" selected":"")+">"+o[1]+"</option>").join("")+"</select></label>"
      +'<button type="button" class="btn btn-ghost btn-sm" data-lc122-refresh>'+ic("rotate")+" Refresh</button></div>"+testBanner();
    h+='<div class="lc122-kpis">'+card("Leads",nf(k.leads),Object.keys(src).map(s=>E(SRC[s]||s)+" "+nf(src[s])).join(" · ")||"none yet","is-main")
      +card("Openers sent",nf(k.openers),"first reply "+(k.reply_rate==null?"–":k.reply_rate+"%")+" ("+nf(k.first_replies)+")","is-main")
      +card("Qualified (step 3+)",nf(k.qualified))+card("Roadmaps delivered",nf(k.roadmaps))
      +card("Won / booked",nf(k.won),k.purchases!=null?"DM purchases (Stripe): "+nf(k.purchases):"","is-good")
      +card("Follow-ups","<span>"+nf(k.followups_pending)+" pending</span>",nf(k.followups_sent)+" sent · "+nf(k.pinned)+" pinned",k.followups_pending?"is-warn":"")
      +card("Response time",mins(k.response_minutes),"median, their message → your reply")+card("Pipeline velocity",k.velocity_days==null?"–":k.velocity_days+" d","opener → won")+card("Stalled",nf(k.stalled))+"</div>";
    h+='<div class="lc122-two"><section class="lc122-card"><h2>Active leads by step</h2>'+[1,2,3,4,5].map(n=>'<div class="lc122-st"><span>'+n+". "+E(stepName(n))+'</span><i style="width:'+Math.round(100*(+st[n]||0)/maxSt)+'%"></i><b>'+nf(st[n]||0)+"</b></div>").join("")+"</section>"
      +'<section class="lc122-card"><h2>Goals</h2>'+goalsHTML()+"</section></div>";
    const rules=diagnose(V.an||{});
    h+='<div class="lc122-two"><section class="lc122-card"><h2>Where leads drop</h2>'+(rules.length?rulesHTML(rules):'<p class="muted small">Needs a few leads that moved past their step timer.</p>')+"</section>"
      +'<section class="lc122-card"><h2>Content that brings leads</h2>'+((k.top_topics||[]).length?'<table class="lc122-tbl"><tr><th>Post / keyword</th><th>Leads</th><th>Replied</th><th>Won</th></tr>'+k.top_topics.map(x=>"<tr><td>"+E(String(x.topic||"").slice(0,48))+"</td><td>"+nf(x.leads)+"</td><td>"+nf(x.replied)+"</td><td>"+nf(x.won)+"</td></tr>").join("")+"</table>":'<p class="muted small">No leads in this time frame.</p>')+"</section></div>";
    const tests=((V.ab&&V.ab.tests)||[]).filter(t=>t.status==="running");
    h+='<div class="lc122-two"><section class="lc122-card"><h2>A/B tests running</h2>'+(tests.length?tests.map(t=>{const n=t.numbers||{},A=n.A||{},Bv=n.B||{};return'<p class="small"><b>'+E(t.name||t.target)+"</b> · A "+nf(A.sent)+" sent, "+(pct(A.replied,A.sent)==null?"–":pct(A.replied,A.sent)+"%")+" reply · B "+nf(Bv.sent)+" sent, "+(pct(Bv.replied,Bv.sent)==null?"–":pct(Bv.replied,Bv.sent)+"%")+" reply</p>"}).join(""):'<p class="muted small">None. Start one in Scripts & A/B.</p>')+"</section>"
      +'<section class="lc122-card"><h2>Last 24 hours</h2>'+digestHTML((V.log&&V.log.digest)||{})+((V.log&&V.log.log)||[]).slice(0,8).map(logRow).join("")+"</section></div>";
    return h;
  }
  const stepName=n=>{const s=((S&&S.stages)||[]).find(x=>x.n===n);return s?s.name:STEPN[n]};
  const GM=[["leads","Leads"],["openers","Openers sent"],["reply_rate","First-reply rate %"],["qualified","Qualified"],["roadmaps","Roadmaps delivered"],["won","Won / booked"],["followups_sent","Follow-ups sent"]];
  function goalsHTML(){
    const goals=(S&&S.goals)||[],g=(p,m)=>{const x=goals.find(y=>y.period===p&&y.metric===m);return x?+x.target:""};
    const act=(p,m)=>{const k=((p==="week"?V.week:V.month)||{}).kpi||{};return k[m]};
    const rows=GM.filter(m=>g("week",m[0])!==""||g("month",m[0])!=="");
    let h=rows.length?'<table class="lc122-tbl"><tr><th></th><th>This week</th><th>This month</th></tr>'+rows.map(m=>"<tr><td>"+E(m[1])+"</td>"+["week","month"].map(p=>{const t=g(p,m[0]),a=act(p,m[0]);if(t==="")return"<td>–</td>";const r=Math.min(100,Math.round(100*(+a||0)/(t||1)));return'<td><b>'+nf(a==null?0:a)+"</b> / "+nf(t)+'<i class="lc122-prog"><i style="width:'+r+'%"></i></i></td>'}).join("")+"</tr>").join("")+"</table>":'<p class="muted small">No goals set.</p>';
    if(canEdit())h+='<details class="lc122-det"><summary>Set goals</summary><form data-lc122-goals class="lc122-form"><table class="lc122-tbl"><tr><th></th><th>Per week</th><th>Per month</th></tr>'+GM.map(m=>"<tr><td>"+E(m[1])+'</td><td><input type="number" min="0" step="1" name="week.'+m[0]+'" value="'+E(g("week",m[0]))+'"></td><td><input type="number" min="0" step="1" name="month.'+m[0]+'" value="'+E(g("month",m[0]))+'"></td></tr>').join("")+'</table><button class="btn btn-primary btn-sm" type="submit">Save goals</button></form></details>';
    return h;
  }
  function rulesHTML(rules){
    return'<ul class="lc122-rules">'+rules.map(r=>"<li>"+(r.kind==="drop"?ic("arrow-trend-down")+" <b>Step "+r.stage+" ("+E(r.name)+")</b> loses "+r.drop+"% of the leads that reached it. Rework that message first."
      :r.kind==="objection"?ic("comment-slash")+" Most common objection: <b>"+E(r.objection)+"</b> ("+nf(r.leads)+" leads"+(r.stage?", mostly at step "+r.stage:"")+"). Answer it in the script before they raise it."
      :ic("filter")+" <b>"+E(SRC[r.best]||r.best)+"</b> replies "+r.best_rate+"%, <b>"+E(SRC[r.worst]||r.worst)+"</b> "+r.worst_rate+"%. Put more effort into the first.")+"</li>").join("")+"</ul>";
  }
  const LOGK={trigger:"Trigger",stage:"Step",pin:"Pinned",draft:"Draft",sent:"Sent",would_send:"Would send (test)",skipped_dup:"Skipped: duplicate",skipped_cap:"Skipped: cap",skipped_window:"Skipped: window",skipped_guard:"Skipped: off",tag:"Tag",sync:"Sync",ai:"AI",error:"Error",setting:"Setting"};
  const digestHTML=d=>'<div class="lc122-chips">'+Object.keys(d).sort((a,b)=>d[b]-d[a]).map(k=>'<span class="lc122-chip k-'+E(k)+'">'+E(LOGK[k]||k)+" "+nf(d[k])+"</span>").join("")+(Object.keys(d).length?"":'<span class="muted small">Nothing happened.</span>')+"</div>";
  const logRow=g=>'<div class="lc122-log k-'+E(g.kind)+'"><small>'+E(ago(g.at))+" · "+E(LOGK[g.kind]||g.kind)+(g.handle?' · <a href="#" data-lc122-lead="'+E(g.lead)+'">@'+E(g.handle)+"</a>":"")+"</small><span>"+E(g.detail)+"</span></div>";

  function leadsHTML(){
    const f=V.filter||{},L=(V.leads&&V.leads.leads)||[];
    let h='<form class="lc122-bar" data-lc122-filter><input name="q" placeholder="Search @name or notes" value="'+E(f.q||"")+'">'
      +'<select name="stage"><option value="">Every step</option>'+[0,1,2,3,4,5,6].map(n=>'<option value="'+n+'"'+(String(f.stage)===String(n)?" selected":"")+">"+(n?n+". "+E(stepName(n)):"0. New")+"</option>").join("")+"</select>"
      +'<select name="source"><option value="">Every source</option>'+Object.keys(SRC).map(s=>'<option value="'+s+'"'+(f.source===s?" selected":"")+">"+SRC[s]+"</option>").join("")+"</select>"
      +'<select name="intent"><option value="">Every intent</option>'+["roadmap","coaching","book","b2b","price"].map(s=>'<option'+(f.intent===s?" selected":"")+">"+s+"</option>").join("")+"</select>"
      +'<label class="lc122-ck"><input type="checkbox" name="pinned"'+(f.pinned?" checked":"")+"> Pinned</label>"
      +'<label class="lc122-ck"><input type="checkbox" name="active"'+(f.active?" checked":"")+"> Active</label>"
      +'<button class="btn btn-ghost btn-sm" type="submit">'+ic("filter")+" Filter</button>"+(canEdit()?'<button class="btn btn-primary btn-sm" type="button" data-lc122-newlead>'+ic("user-plus")+" Add lead</button>":"")+"</form>";
    if(!V.leads)return h+'<p class="muted">Loading…</p>';
    if(V.leads.ok===false)return h+'<p class="lc122-err">'+E(why(V.leads))+"</p>";
    if(!L.length)return h+'<p class="muted">No leads here yet. They come from comments and DMs (Instagram connected), the Import tab or "Add lead".</p>';
    return h+'<div class="lc122-leads">'+L.map(l=>'<button type="button" class="lc122-lead'+(l.pinned?" is-pin":"")+'" data-lc122-lead="'+E(l.id)+'"><span class="lc122-who">'+(l.pinned?ic("thumbtack")+" ":"")+"<b>@"+E(l.handle||"unknown")+"</b>"+(l.display_name?" <small>"+E(l.display_name)+"</small>":"")+"</span>"
      +'<span class="lc122-stg s'+(+l.stage)+'">'+(l.outcome?E(l.outcome):(+l.stage?l.stage+". "+E(stepName(+l.stage)):"New"))+"</span>"
      +'<small class="lc122-meta">'+E(SRC[l.source]||l.source)+(l.source_topic?" · "+E(l.source_topic):"")+((l.intents||[]).length?" · "+l.intents.map(E).join(", "):"")+((l.tags||[]).length?" · #"+l.tags.map(E).join(" #"):"")+"</small>"
      +'<small class="lc122-last">'+(l.last_text?(l.last_dir==="in"?"↙ ":"↗ ")+E(l.last_text):"No messages yet")+" · "+E(ago(l.updated_at))+(+l.drafts?' · <em>'+nf(l.drafts)+" draft"+(+l.drafts>1?"s":"")+"</em>":"")+(l.pinned_reason?' · <em class="is-pin">'+E(l.pinned_reason)+"</em>":"")+"</small></button>").join("")+"</div>";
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
    return h+(L.length?L.map(d=>draftHTML(d)).join(""):'<p class="muted">No drafts.</p>');
  }
  const lines=a=>(a||[]).join("\n"),csv=a=>(a||[]).join(", ");
  function autoHTML(){
    const A=(S&&S.automations)||{},w=(S&&S.workspace)||{},s=w.settings||{},acc=((S&&S.accounts)||[]).find(a=>a.platform==="instagram"&&a.status==="connected");
    const ro=canEdit()?"":" disabled";
    let h=(acc?"":'<p class="lc122-note">'+ic("plug")+" Instagram is not connected for this workspace"+(w.kind==="owner"?" (the owner workspace falls back to the account in My Instagram & TikTok)":"")+". Live automations then only write drafts.</p>")+testBanner();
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
      +'</fieldset>'+(canOwn()?'<button class="btn btn-primary btn-sm" type="submit">Save workspace</button>':"")+"</form>";
    return h;
  }
  function stepsHTML(){
    const st=(S&&S.stages)||[],ro=canEdit()?"":" disabled";
    return'<form data-lc122-steps class="lc122-steps"><p class="small muted">When a lead stays silent longer than the step\'s timer after your last message, it is pinned, tagged no_reply and gets the follow-up below as a draft. 0 = no timer.</p>'
      +st.map(s=>'<div class="lc122-card lc122-step" data-n="'+s.n+'"><div class="lc122-grid"><label>Step '+s.n+'<input name="name" maxlength="60" value="'+E(s.name)+'"'+ro+'></label><label>Timer (hours)<input name="timer" type="number" min="0" max="720" step="1" value="'+E(Math.round((+s.timer_minutes||0)/60))+'"'+ro+"></label></div>"
        +(s.n<6?'<label>Script<textarea name="script" rows="2"'+ro+">"+E(s.script)+'</textarea></label><label>Follow-up when silent<textarea name="followup" rows="2"'+ro+">"+E(s.followup)+"</textarea></label>":"")+"</div>").join("")
      +(canEdit()?'<button class="btn btn-primary" type="submit">Save steps</button>':"")+"</form>";
  }
  function abHTML(){
    const T=(V.ab&&V.ab.tests)||[];
    let h=canEdit()?'<details class="lc122-card lc122-det"'+(T.length?"":" open")+'><summary><b>'+ic("plus")+' New A/B test</b></summary><form data-lc122-abnew class="lc122-form"><div class="lc122-grid"><label>Name<input name="name" maxlength="80" placeholder="Opener: question vs offer"></label>'
      +'<label>What<select name="target"><option value="opener">Opener (first message)</option><option value="stage">A step\'s script</option><option value="followup">A step\'s follow-up</option></select></label>'
      +'<label>Step<select name="stage">'+[1,2,3,4,5].map(n=>'<option value="'+n+'">'+n+". "+E(stepName(n))+"</option>").join("")+'</select></label><label>Share of A<input name="split" type="number" min="10" max="90" value="50"> %</label></div>'
      +'<label>A<textarea name="a_text" rows="3" required></textarea></label><label>B<textarea name="b_text" rows="3" required></textarea></label>'
      +'<p class="small muted">Each lead gets one version for good (by its id). Openers: the automations and the follow / like drafts use it. Steps and follow-ups: the step timer\'s drafts use it. One running test per target and step: a new one pauses the old one.</p><button class="btn btn-primary btn-sm" type="submit">Start the test</button></form></details>':"";
    if(!V.ab)return h+'<p class="muted">Loading…</p>';
    if(V.ab.ok===false)return h+'<p class="lc122-err">'+E(why(V.ab))+"</p>";
    h+=T.length?T.map(t=>{const n=t.numbers||{},A=n.A||{},Bv=n.B||{},v=abVerdict(A,Bv,30);
      const col=(x,lab,txt)=>'<div class="lc122-abv'+(t.winner===lab?" is-win":"")+'"><b>'+lab+(t.winner===lab?" "+ic("trophy"):"")+'</b><p>'+E(txt)+'</p><table class="lc122-tbl"><tr><td>Sent</td><td>'+nf(x.sent)+"</td></tr><tr><td>Replied</td><td>"+nf(x.replied)+" ("+(pct(x.replied,x.sent)==null?"–":pct(x.replied,x.sent)+"%")+")</td></tr><tr><td>Went further</td><td>"+nf(x.progressed)+" ("+(pct(x.progressed,x.sent)==null?"–":pct(x.progressed,x.sent)+"%")+")</td></tr><tr><td>Stalled</td><td>"+nf(x.stalled)+"</td></tr><tr><td>Won</td><td>"+nf(x.won)+"</td></tr></table></div>";
      return'<section class="lc122-card"><div class="lc122-h"><h2>'+E(t.name||"Test")+"</h2><small>"+E(t.target==="opener"?"Opener":(t.target==="stage"?"Step ":"Follow-up of step ")+t.stage)+" · "+E(t.status)+" · A "+Math.round(100*(+t.split||.5))+"%</small></div>"
        +'<div class="lc122-ab">'+col(A,"A",t.a_text)+col(Bv,"B",t.b_text)+"</div>"
        +'<p class="small">'+(t.status==="done"?"Winner "+E(t.winner)+" is now the template.":v.ready?(v.sure?"<b>"+v.lead+" replies more, and the gap is real</b> (z = "+v.z+").":"No clear winner yet (z = "+v.z+"): keep it running."):"Sample: "+nf(+A.sent||0)+" + "+nf(+Bv.sent||0)+" sent. "+nf(v.need)+" more before the numbers say anything (30 per version)."+(v.lead?" "+v.lead+" leads so far.":""))+"</p>"
        +(canEdit()&&t.status!=="done"?'<div class="btn-row"><button type="button" class="btn btn-ghost btn-sm" data-lc122-win="'+E(t.id)+'|A">Declare A the winner</button><button type="button" class="btn btn-ghost btn-sm" data-lc122-win="'+E(t.id)+'|B">Declare B the winner</button><button type="button" class="btn btn-quiet btn-sm" data-lc122-abst="'+E(t.id)+"|"+(t.status==="running"?"paused":"running")+'">'+(t.status==="running"?"Pause":"Resume")+"</button></div>":"")+"</section>"}).join(""):'<p class="muted">No tests yet.</p>';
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
    let h='<section class="lc122-card"><h2>Accounts</h2>';
    const ig=acc("instagram"),noMsg=ig&&ig.status==="connected"&&ig.scopes&&!/manage_messages/.test(ig.scopes);
    h+='<div class="lc122-acc"><div><b>'+ic("camera-retro")+" Instagram</b> "+(ig&&ig.status==="connected"?'<span class="lc122-ok">@'+E(ig.username)+"</span>":ig&&ig.status==="error"?'<span class="lc122-err">error</span>':'<span class="muted">not connected</span>')
      +(ig?"<small>"+(ig.stats&&ig.stats.followers_count!=null?nf(ig.stats.followers_count)+" followers · "+nf(ig.stats.media_count)+" posts · ":"")+"synced "+E(ago(ig.last_sync_at)||"never")+(ig.last_error?' · <span class="lc122-err">'+E(ig.last_error)+"</span>":"")+"</small>":"<small>Comments, DMs, private replies and stats. Needs a professional (Business or Creator) account.</small>")
      +(noMsg?'<small class="lc122-err">Connected without DM permission: Reconnect to allow messages.</small>':"")+"</div>"
      +'<div class="btn-row">'+(canOwn()?'<button type="button" class="btn '+(ig&&ig.status==="connected"?"btn-ghost":"btn-primary")+' btn-sm" data-lc122-connect="instagram">'+ic("plug")+(ig?" Reconnect":" Connect")+"</button>":"")
      +(ig&&canEdit()?'<button type="button" class="btn btn-ghost btn-sm" data-lc122-sync>'+ic("rotate")+" Sync</button>":"")+(ig&&canOwn()?'<button type="button" class="btn btn-quiet btn-sm" data-lc122-disc="instagram">Disconnect</button>':"")+"</div></div>";
    if(!ig&&w.kind==="owner")h+='<p class="small muted">Until you connect here, the owner workspace uses the Instagram account of My Instagram & TikTok (reconnect it there once so it includes messages).</p>';
    ["tiktok","youtube","facebook"].forEach(p=>{const a=acc(p),nm={tiktok:"TikTok",youtube:"YouTube",facebook:"Facebook"}[p];
      h+='<form class="lc122-acc" data-lc122-manual="'+p+'"><div><b>'+E(nm)+'</b> <span class="muted small">manual: no DM API for this app</span><small>'+(a&&a.stats&&a.stats.followers!=null?nf(a.stats.followers)+" followers · updated "+E(ago(a.last_sync_at)):"Enter your numbers to keep them with the rest.")+"</small></div>"
        +(canEdit()?'<div class="lc122-mini"><input name="username" placeholder="@username" value="'+E(a?a.username:"")+'"><input name="followers" type="number" min="0" placeholder="followers" value="'+E(a&&a.stats?a.stats.followers||"":"")+'"><button class="btn btn-ghost btn-sm" type="submit">Save</button></div>':"")+"</form>"});
    h+="</section>";
    h+='<section class="lc122-card"><h2>'+ic("key")+" AI key</h2><p class=\"small muted\">Used on the server only, for rephrasing drafts, the next-message draft and the script analysis. It is stored encrypted (Supabase Vault) and never sent back to any browser: after saving you only see its last 4 characters. It is this workspace's own key, on its own bill.</p>"
      +(ai&&ai.has_key?'<p class="small">Saved: <b>'+E(ai.provider)+"</b> "+E(ai.key_hint)+(ai.model?" · "+E(ai.model):"")+" · "+(ai.validated_at?'<span class="lc122-ok">works ('+E(ago(ai.validated_at))+")</span>":ai.last_error?'<span class="lc122-err">'+E(ai.last_error)+"</span>":"not tested yet")+"</p>":'<p class="small muted">No key saved.</p>')
      +(canOwn()?'<form data-lc122-ai class="lc122-form"><div class="lc122-grid"><label>Provider<select name="provider">'+[["anthropic","Anthropic (Claude)"],["openai","OpenAI"],["gemini","Google Gemini"]].map(o=>'<option value="'+o[0]+'"'+(ai&&ai.provider===o[0]?" selected":"")+">"+o[1]+"</option>").join("")+"</select></label>"
        +'<label>Model (optional)<input name="model" maxlength="80" value="'+E(ai?ai.model:"")+'" placeholder="picked by Test"></label>'
        +'<label>API key<input name="key" type="password" autocomplete="off" spellcheck="false" placeholder="'+(ai&&ai.has_key?"leave empty to keep "+E(ai.key_hint):"paste the key")+'"></label></div>'
        +'<div class="btn-row"><button class="btn btn-primary btn-sm" type="submit">Save</button>'+(ai&&ai.has_key?'<button type="button" class="btn btn-ghost btn-sm" data-lc122-aitest>Test</button><button type="button" class="btn btn-quiet btn-sm" data-lc122-aidel>Delete the key</button>':"")+"</div></form>":"")+"</section>";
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
    return'<form class="lc122-card lc122-form" data-lc122-import><h2>Import follows and likes</h2><p class="small muted">One person per line: <code>username, follow|like, topic, name</code> (only the username is needed; a profile link works). Or pick a CSV. Each new person gets a lead card and an opener draft; people already in the pipeline are skipped.</p>'
      +'<label>Default event<select name="event"><option value="follow">Follow</option><option value="like">Like</option></select></label>'
      +'<textarea name="rows" rows="8" placeholder="anna.chess, like, The Vienna trap&#10;bob_1200"></textarea><input type="file" accept=".csv,.txt" data-lc122-file>'
      +'<div class="btn-row"><button class="btn btn-primary" type="submit"'+(canEdit()?"":" disabled")+'>'+ic("file-import")+" Import</button></div><p class=\"form-msg\" data-lc122-impmsg></p></form>";
  }
  function bodyHTML(){
    if(!allowed())return'<p class="muted">The Social Media Manager is part of the Business tools.</p>';
    if(!B)return'<p class="muted">Loading…</p>';
    if(B.ok===false)return'<p class="lc122-err">'+E(why(B))+"</p>";
    if(!WS)return'<p class="muted">No workspace yet. Business partners get one automatically; ask Kyenzo if yours is missing.</p>';
    if(!S)return'<p class="muted">Loading…</p>';
    if(S.ok===false)return'<p class="lc122-err">'+E(why(S))+"</p>";
    return({overview:overviewHTML,leads:leadsHTML,drafts:draftsHTML,automations:autoHTML,steps:stepsHTML,ab:abHTML,analysis:analysisHTML,accounts:accountsHTML,log:logHTML,import:importHTML}[tab]||overviewHTML)();
  }
  function pageHTML(){return'<section class="lc122">'+head()+'<div class="lc122-body" data-lc122-body>'+bodyHTML()+"</div></section>"}
  function paint(){const v=Q("[data-lc122-page]");if(v){const y=window.scrollY;v.innerHTML=pageHTML();try{window.scrollTo(0,y)}catch(e){}}}

  /* ---------------- the lead card ---------------- */
  async function openLead(id){
    const r=await rpc("smm_lead_get",{p_ws:WS,p_lead:id});
    if(!r||r.ok===false||!r.lead){say(why(r),"bad");return}
    const l=r.lead,ro=canEdit()?"":" disabled",ai=S&&S.ai&&S.ai.has_key;
    const msgs=(r.messages||[]).map(m=>'<div class="lc122-msg '+(m.dir==="in"?"is-in":"is-out")+'"><span>'+E(m.body)+"</span><small>"+E(ago(m.at))+(m.automated?" · auto":"")+(m.variant?" · "+E(m.variant):"")+(m.stage?" · step "+E(m.stage):"")+"</small></div>").join("")||'<p class="muted small">No messages yet.</p>';
    const pend=(r.drafts||[]).filter(d=>d.status==="pending");
    const html='<div class="lc122-sheet"><p class="small muted">'+E(SRC[l.source]||l.source)+(l.source_topic?" · "+E(l.source_topic):"")+" · since "+E(new Date(l.created_at).toLocaleDateString("en-GB"))+(l.platform==="instagram"&&l.handle?' · <a href="https://instagram.com/'+E(encodeURIComponent(l.handle))+'" target="_blank" rel="noopener">profile</a>':"")+"</p>"
      +'<form data-lc122-leadform data-id="'+E(l.id)+'" class="lc122-form"><div class="lc122-grid"><label>Step<select name="stage"'+ro+">"+[0,1,2,3,4,5,6].map(n=>'<option value="'+n+'"'+(+l.stage===n?" selected":"")+">"+(n?n+". "+E(stepName(n)):"0. New")+"</option>").join("")+"</select></label>"
      +'<label>Outcome<select name="outcome"'+ro+'><option value="">Open</option>'+["won","stalled","lost"].map(o=>'<option'+(l.outcome===o?" selected":"")+">"+o+"</option>").join("")+"</select></label>"
      +'<label>Name<input name="display_name" maxlength="80" value="'+E(l.display_name)+'"'+ro+'></label><label>Tags (comma)<input name="tags" value="'+E(csv(l.tags))+'"'+ro+"></label></div>"
      +'<label class="lc122-ck"><input type="checkbox" name="pinned"'+(l.pinned?" checked":"")+ro+"> Pinned"+(l.pinned_reason?" ("+E(l.pinned_reason)+")":"")+"</label>"
      +'<label>Notes<textarea name="notes" rows="2" maxlength="2000"'+ro+">"+E(l.notes)+"</textarea></label>"
      +'<p class="small muted">Intents: '+((l.intents||[]).map(E).join(", ")||"none")+" · follow-ups sent: "+nf(l.followups)+(l.variant?" · A/B variant "+E(l.variant):"")+"</p>"
      +(canEdit()?'<button class="btn btn-primary btn-sm" type="submit">Save</button>':"")+"</form>"
      +"<h3>Conversation</h3><div class=\"lc122-thread\">"+msgs+"</div>"
      +(canEdit()?'<form data-lc122-logmsg data-id="'+E(l.id)+'" class="lc122-mini"><select name="dir"><option value="in">They wrote</option><option value="out">I wrote</option></select><input name="body" placeholder="Log a message sent outside the app"><button class="btn btn-ghost btn-sm" type="submit">Log</button></form>':"")
      +"<h3>Drafts</h3>"+(pend.length?pend.map(d=>draftHTML(d,l)).join(""):'<p class="muted small">No pending drafts.</p>')
      +(canEdit()&&ai?'<button type="button" class="btn btn-ghost btn-sm" data-lc122-aidraft="'+E(l.id)+'">'+ic("wand-magic-sparkles")+" Draft the next message</button><div data-lc122-aiout></div>":"")+"</div>";
    /* an open lead card is refreshed in place (the app never stacks two sheets with the same title, LC88) */
    const live=V.sheet&&V.sheet.el&&V.sheet.el.isConnected&&!V.sheet.el.closest(".is-closing");
    if(live){const b=Q(".sheet-body",V.sheet.el),h=Q(".sheet-head h2",V.sheet.el);if(b)b.innerHTML=html;if(h)h.textContent="@"+(l.handle||"lead");V.sheetLead=id;return}
    try{if(V.sheet)V.sheet.close()}catch(e){}
    V.sheetLead=id;
    V.sheet=openSheet({title:"@"+(l.handle||"lead"),html:html,cls:"lc122-sh",noFocus:true,onClose:()=>{V.sheet=null;V.sheetLead=null}});
  }
  function newLead(){
    try{if(V.sheet)V.sheet.close()}catch(e){}V.sheet=null;
    V.sheet=openSheet({title:"Add a lead",cls:"lc122-sh",html:'<form data-lc122-addlead class="lc122-form"><label>Username<input name="handle" required maxlength="60" placeholder="@username"></label><div class="lc122-grid"><label>Platform<select name="platform"><option>instagram</option><option>tiktok</option><option>youtube</option><option>facebook</option><option>other</option></select></label><label>Source<select name="source"><option value="manual">Manual</option><option value="inbound_dm">Inbound DM</option><option value="comment_keyword">Comment</option><option value="follow_draft">Follow</option><option value="like_draft">Like</option></select></label></div><label>Topic / post<input name="source_topic" maxlength="120"></label><button class="btn btn-primary" type="submit">Add</button></form>',onClose:()=>{V.sheet=null}});
  }

  /* ---------------- actions ---------------- */
  const draftOf=el=>{const d=el.closest("[data-lc122-draft]");return d?{el:d,id:d.getAttribute("data-lc122-draft"),body:(Q("textarea",d)||{}).value||"",handle:d.getAttribute("data-lc122-handle"),plat:d.getAttribute("data-lc122-plat")}:null};
  async function refreshAfter(){const keep=V.sheetLead;S=await rpc("smm_state",{p_ws:WS});await loadTab();if(keep)openLead(keep)}
  async function onClick(e){
    const t=e.target;if(!t||!t.closest)return;
    if(!t.closest("[data-lc122-page]")&&!t.closest(".lc122-sh")&&!t.closest("[data-lc122-kpi]"))return;
    const tb=t.closest("[data-lc122-tab]");if(tb){tab=tb.getAttribute("data-lc122-tab");lsSet("lc122-tab",tab);V.aitext=V.aitext&&tab==="analysis"?V.aitext:"";paint();loadTab();return}
    const ld=t.closest("[data-lc122-lead]");if(ld){e.preventDefault();V.sheetLead=ld.getAttribute("data-lc122-lead");openLead(V.sheetLead);return}
    if(t.closest("[data-lc122-newlead]")){newLead();return}
    if(t.closest("[data-lc122-refresh]")){S=await rpc("smm_state",{p_ws:WS});loadTab();return}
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
    const ct=t.closest("[data-lc122-copytext]");if(ct){let ok=false;try{ok=await copyText(ct.getAttribute("data-lc122-copytext"))}catch(x){}say(ok?"Copied.":"Could not copy.");return}
    const cn=t.closest("[data-lc122-connect]");if(cn){const r=await fn("/connect",{ws:WS,platform:cn.getAttribute("data-lc122-connect")});if(r.ok&&r.url)location.href=r.url;else say(r.error||"Could not start the connection.","bad");return}
    if(t.closest("[data-lc122-sync]")){say("Syncing…");const r=await fn("/sync",{ws:WS});say(r.ok?"Synced "+nf(r.posts)+" posts.":"Sync: "+(r.error||"?"),r.ok?"good":"bad");refreshAfter();return}
    const dc=t.closest("[data-lc122-disc]");if(dc){if(!confirm("Disconnect this account? Its token is deleted; leads stay."))return;const r=await rpc("smm_account_disconnect",{p_ws:WS,p_platform:dc.getAttribute("data-lc122-disc")});say(r.ok?"Disconnected.":why(r),r.ok?"":"bad");refreshAfter();return}
    if(t.closest("[data-lc122-aitest]")){say("Testing the key…");const r=await fn("/ai",{ws:WS,action:"test"});say(r.ok?"The key works ("+r.model+").":"The provider said: "+(r.error||"?"),r.ok?"good":"bad");refreshAfter();return}
    if(t.closest("[data-lc122-aidel]")){if(!confirm("Delete the AI key? It is removed from the vault."))return;const r=await rpc("smm_ai_delete",{p_ws:WS});say(r.ok?"Key deleted.":why(r),r.ok?"":"bad");refreshAfter();return}
    if(t.closest("[data-lc122-aiana]")){const b=t.closest("button");b.disabled=true;say("The AI is reading the numbers…");const r=await fn("/ai",{ws:WS,action:"analyze",days:+(V.days||60)});b.disabled=false;
      V.aitext=r.ok?r.text:"";if(!r.ok)say("AI: "+(r.error||"no answer"),"bad");paint();return}
    const w=t.closest("[data-lc122-win]");if(w){const [id,v]=w.getAttribute("data-lc122-win").split("|");if(!confirm("Make "+v+" the template? The test ends."))return;const r=await rpc("smm_abtest_winner",{p_ws:WS,p_test:id,p_winner:v});say(r.ok?v+" is now the template.":why(r),r.ok?"good":"bad");refreshAfter();return}
    const ps=t.closest("[data-lc122-abst]");if(ps){const [id,st]=ps.getAttribute("data-lc122-abst").split("|");const r=await rpc("smm_abtest_save",{p_ws:WS,p_test:{id:id,status:st}});say(r.ok?"Saved.":why(r));refreshAfter();return}
  }
  async function onChange(e){
    const t=e.target;if(!t||!t.closest||!t.closest("[data-lc122-page]"))return;
    if(t.matches("[data-lc122-ws]")){WS=t.value;V={};S=null;paint();loadState();return}
    if(t.matches("[data-lc122-tf]")){V.tf=t.value;lsSet("lc122-tf",t.value);loadTab();return}
    if(t.matches("[data-lc122-dstatus]")){V.dstatus=t.value;V.drafts=null;paint();loadTab();return}
    if(t.matches("[data-lc122-days]")){V.days=+t.value;V.aitext="";loadTab();return}
    if(t.matches("[data-lc122-lkind]")){V.lkind=t.value;loadTab();return}
    if(t.matches("[data-lc122-file]")&&t.files&&t.files[0]){const f=t.files[0];if(f.size>2e6){say("That file is too large.","bad");return}const txt=await f.text(),ta=Q('[data-lc122-import] textarea[name="rows"]');if(ta)ta.value=txt;return}
    if(t.matches('[data-lc122-auto] input[name="enabled"]')){const s=t.parentElement&&Q("span",t.parentElement);if(s)s.textContent=t.checked?"On":"Off"}
  }
  const kv=txt=>{const o={};String(txt||"").split(/\r?\n/).forEach(l=>{const i=l.indexOf(":");if(i<1)return;const k=l.slice(0,i).trim().toLowerCase(),v=l.slice(i+1).split(",").map(s=>s.trim()).filter(Boolean);if(k&&v.length)o[k]=v});return o};
  async function onSubmit(e){
    const f=e.target;if(!f||!f.matches)return;const val=n=>{const x=f.elements[n];return x?(x.type==="checkbox"?x.checked:x.value):undefined};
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
    if(f.matches("[data-lc122-settings]")){e.preventDefault();const st={roadmap_link:val("roadmap_link"),offer_link:val("offer_link"),daily_cap_total:+val("daily_cap_total")||150,burst_per_minute:+val("burst_per_minute")||8,stage_rules:kv(val("stage_rules")),objections:kv(val("objections"))};
      const r=await rpc("smm_settings_save",{p_ws:WS,p_name:val("name"),p_settings:st});say(r.ok?"Saved.":why(r),r.ok?"good":"bad");if(r.ok){S=await rpc("smm_state",{p_ws:WS});paint()}return}
    if(f.matches("[data-lc122-steps]")){e.preventDefault();const arr=QA(".lc122-step",f).map(x=>({n:+x.getAttribute("data-n"),name:(Q('[name="name"]',x)||{}).value,timer_minutes:Math.round((+((Q('[name="timer"]',x)||{}).value)||0)*60),script:(Q('[name="script"]',x)||{value:""}).value,followup:(Q('[name="followup"]',x)||{value:""}).value}));
      const r=await rpc("smm_stages_save",{p_ws:WS,p_stages:arr});say(r.ok?"Steps saved.":why(r),r.ok?"good":"bad");if(r.ok){S=await rpc("smm_state",{p_ws:WS});paint()}return}
    if(f.matches("[data-lc122-goals]")){e.preventDefault();const g=[];QA("input",f).forEach(x=>{const [p,m]=x.name.split(".");if(+x.value>0)g.push({period:p,metric:m,target:+x.value})});
      const r=await rpc("smm_goals_save",{p_ws:WS,p_goals:g});say(r.ok?"Goals saved.":why(r),r.ok?"good":"bad");if(r.ok){S=await rpc("smm_state",{p_ws:WS});loadTab()}return}
    if(f.matches("[data-lc122-abnew]")){e.preventDefault();const tg=val("target");const r=await rpc("smm_abtest_save",{p_ws:WS,p_test:{name:val("name"),target:tg,stage:tg==="opener"?"":val("stage"),a_text:val("a_text"),b_text:val("b_text"),split:Math.max(.1,Math.min(.9,(+val("split")||50)/100))}});
      say(r.ok?"Test started.":why(r),r.ok?"good":"bad");if(r.ok){f.reset();refreshAfter()}return}
    if(f.matches("[data-lc122-ai]")){e.preventDefault();const r=await rpc("smm_ai_save",{p_ws:WS,p_provider:val("provider"),p_model:val("model"),p_key:val("key")||""});f.elements.key.value="";
      if(!r.ok){say(why(r),"bad");return}say("Saved. Testing…");const t2=await fn("/ai",{ws:WS,action:"test"});say(t2.ok?"The key works ("+t2.model+").":"Saved, but the provider said: "+(t2.error||"?"),t2.ok?"good":"bad");refreshAfter();return}
    if(f.matches("[data-lc122-manual]")){e.preventDefault();const p=f.getAttribute("data-lc122-manual");const r=await rpc("smm_account_manual",{p_ws:WS,p_platform:p,p_username:String(val("username")||"").replace(/^@/,""),p_stats:{followers:+val("followers")||0}});say(r.ok?"Saved.":why(r),r.ok?"good":"bad");refreshAfter();return}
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
  async function fillKpi(){
    const slots=QA("[data-lc122-kpi]:not([data-done])");if(!slots.length||kpiBusy)return;kpiBusy=true;
    try{
      slots.forEach(s=>s.setAttribute("data-done","1"));
      const b=await rpc("smm_bootstrap",{}),ws=b&&b.ok!==false&&(b.workspaces||[])[0];
      const html=!ws?'<p class="small muted">DM Sales: no Social Media Manager workspace yet.</p>':await (async()=>{
        const r=range("30"),k=((await rpc("smm_kpis",{p_ws:ws.id,p_from:r.from,p_to:r.to}))||{}).kpi;
        if(!k)return'<p class="small muted">DM Sales: not available (run the LC122 SQL).</p>';
        return'<h4>DM Sales, last 30 days</h4><div class="lc36-kpis">'+card("DM leads",nf(k.leads),"","is-main")+card("First-reply rate",k.reply_rate==null?"–":k.reply_rate+"%",nf(k.openers)+" openers")+card("Qualified",nf(k.qualified))+card("Roadmaps",nf(k.roadmaps))
          +card("Won / booked",nf(k.won),k.purchases!=null?nf(k.purchases)+" DM purchases":"","is-good")+card("Follow-ups due",nf(k.followups_pending),nf(k.followups_sent)+" sent")+"</div>"
          +'<p class="small"><a href="#smm">'+ic("comments")+" Open the Social Media Manager</a></p>"})();
      slots.forEach(s=>{s.innerHTML=html});
    }catch(e){console.error("lc122 kpi",e)}finally{kpiBusy=false}
  }

  function mount(view){
    tab=lsGet("lc122-tab","overview");if(!TABS.some(t=>t[0]===tab))tab="overview";
    view.innerHTML='<div data-lc122-page>'+pageHTML()+"</div>";
    try{const h=String(location.hash||""),m=h.match(/[?&](connected|error)=([^&]*)/);if(m){say(m[1]==="connected"?"Instagram is connected.":"Not connected: "+decodeURIComponent(m[2]),m[1]==="connected"?"good":"bad");history.replaceState(null,"",location.pathname+location.search+"#"+ROUTE);tab="accounts"}}catch(e){}
    if(allowed())boot();
    return()=>{try{if(V.sheet)V.sheet.close()}catch(e){}};
  }
  function css(){
    if(Q("#lc122-css"))return;const s=D.createElement("style");s.id="lc122-css";
    s.textContent=".lc122{display:grid;gap:12px;max-width:1100px;margin:0 auto;min-width:0}.lc122 h1{margin:2px 0}.lc122-k{margin:0;font-size:12px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:#38bdf8}"
      +".lc122-top{display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:flex-end}.lc122-ws{display:grid;gap:4px;font-size:13px;color:#cbd5e1}"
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
      +".lc122-note{margin:0;padding:8px 12px;border-radius:10px;background:rgba(56,189,248,.1);border:1px solid rgba(56,189,248,.35);font-size:13.5px}.lc122-err{color:#fbbf24}.lc122-ok{color:#4ade80}"
      +".lc122-leads{display:grid;gap:6px}.lc122-lead{display:grid;grid-template-columns:1fr auto;gap:2px 10px;text-align:left;background:#1e293b;border:1px solid #334155;border-radius:12px;padding:10px 12px;color:#e2e8f0;cursor:pointer;min-width:0}"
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
      +".lc122-mini{display:flex;gap:6px;flex-wrap:wrap;align-items:center}.lc122-mini input{flex:1 1 120px;min-width:0}.lc122-code{display:block;background:#0f172a;border-radius:8px;padding:6px 8px;font-size:12.5px;overflow-wrap:anywhere}"
      +".lc122-thread{display:grid;gap:6px;max-height:340px;overflow:auto;padding:4px}.lc122-msg{max-width:85%;padding:7px 10px;border-radius:12px;display:grid;gap:2px;font-size:14px;overflow-wrap:anywhere}.lc122-msg.is-in{background:#334155;justify-self:start}.lc122-msg.is-out{background:#0c4a6e;justify-self:end}.lc122-msg small{color:#94a3b8;font-size:11px}"
      +".lc122-sheet{display:grid;gap:8px}.lc122-det summary{cursor:pointer}@media(max-width:520px){.lc122-st{grid-template-columns:110px 1fr 30px}.lc122-tabs span{font-size:13px}}";
    D.head.appendChild(s);
  }
  function afterRender(route){css();if(Q("[data-lc122-kpi]:not([data-done])"))fillKpi()}
  function init(){
    try{
      css();D.addEventListener("click",onClick);D.addEventListener("change",onChange);D.addEventListener("submit",onSubmit,true);
      if(typeof MOUNT!=="undefined"){MOUNT[ROUTE]=mount;try{DOC_TITLES[ROUTE]="Social Media Manager";ROUTE_TITLES[ROUTE]="social media manager"}catch(e){}}
      try{const lv=LC26.levels,o=lv.minLevel;if(lv&&!lv.__lc122){lv.__lc122=1;lv.minLevel=r=>r===ROUTE?1:o(r)}}catch(e){}
      try{const it=Nav5._t.BIZ.sections[0].items;if(!it.some(x=>x.href==="#"+ROUTE))it.push({href:"#"+ROUTE,icon:"comments",label:"Social Media Manager",note:"DM pipeline, comment automations, A/B scripts, DM Sales KPIs",when:allowed})}catch(e){}
      let t=0;new MutationObserver(()=>{if(t)return;t=setTimeout(()=>{t=0;if(Q("[data-lc122-kpi]:not([data-done])"))fillKpi()},300)}).observe(D.body,{childList:true,subtree:true});
    }catch(e){console.error("lc122",e)}
  }
  return{init:init,afterRender:afterRender,mount:mount,version:VERSION,_t:{range:range,pct:pct,abVerdict:abVerdict,diagnose:diagnose,parseImport:parseImport,igLink:igLink,pageHTML:pageHTML,setState:(b,s,t)=>{B=b;S=s;WS=(b&&b.workspaces&&b.workspaces[0]||{}).id||"";if(t)tab=t;paint()},setView:x=>{Object.assign(V,x);paint()},V:()=>V}};
})(); /*@@end lc122*/
