/*@@module lc137*/
/* LC137 (9.101.0): the Growth dashboard (sql/20261210500000_lc137_funnel_dashboard.sql, smm_growth).
   One calm page for the growth path: 1 reel a day, the daily outreach from the filtered queue, 4 Pro a week = 16 a month, the €9.99 book.
   1. KPI cards: reels (today / this week / streak, "Log a reel" when it was posted outside Instagram / TikTok sync), outreach today
      against the goal and the open queue, leads reached, Pro this week and this month with pacing, book downsells.
   2. The funnel: Outreach → Replies → Link clicks → Account linked → Tour done → Pro / Book, each step with its rate, the biggest drop
      marked (a step with under 10 people says so: watch, don't conclude), and the general link (TikTok, bio) on its own line.
   3. A/B per test and variant (openers, step messages, links with ?v=a|b, or set by hand), with a plain verdict: too little data
      (minimum per variant), B leads, A leads, no clear difference.
   4. Import & Sync log: every export import, DM sync and "Update & Sync All Channels" run (rows, duplicates, private / not reachable,
      new leads, errors, stopped runs), and how each funnel step was measured (app / API / Stripe vs import / by hand).
   5. Goals (editor): reels a day, Pro a week, Pro a month (= the KPI model's target), outreach a day (= the queue's daily limit).
   Where it shows: #growth (owner menu > Admin > Growth dashboard), the Social Media Manager's Overview tab (the period of its time
   frame), and compact on the Data Briefing (#admin-lc30, the old DM Sales card's slot). The lead card gets the lead's funnel record
   (leadPanel): every step with how it was measured, a step marked by hand (or undone), the A/B variant set by hand.
   Every number is guarded: 0 leads, a missing table or a partial answer shows an empty state, never an error.
   Suite: python tests/run.py r9101, node tests/lc137_unit.test.js, python3 tests/lc137_sql.test.py. */
const LC137=(()=>{
  "use strict";
  const VERSION="9.101.0",ROUTE="growth",D=typeof document!=="undefined"?document:null,Q=(s,r)=>(r||D).querySelector(s),QA=(s,r)=>[...(r||D).querySelectorAll(s)];
  const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const ic=n=>{try{return icon(n)}catch(e){return""}};
  const say=(m,k)=>{try{toast(m,k||"")}catch(e){}};
  const N=v=>{const n=Number(v);return isFinite(n)?n:0};
  const nf=v=>Math.round(N(v)).toLocaleString("en");
  const eur=c=>"€"+(N(c)/100).toLocaleString("en",{minimumFractionDigits:N(c)%100?2:0,maximumFractionDigits:2});
  const pct=(a,b)=>N(b)>0?Math.round(1000*Math.min(N(a),N(b))/N(b))/10:null;
  const STEPS=[["outreach_sent","Outreach","paper-plane"],["dm_replied","Replies","reply"],["link_clicked","Link clicks","link"],["account_linked","Account linked","chess-board"],["tour_completed","Tour done","route"],["converted_pro","Pro","crown"],["converted_book","Book","book"]];
  const VIA={app:["App","Measured in the app"],api:["API","From Instagram / Messenger / TikTok's own API"],stripe:["Stripe","A payment Stripe confirmed"],import:["Import","From an export file"],manual:["By hand","Marked by hand"]};
  const SRC={instagram:"Instagram",facebook:"Facebook",tiktok:"TikTok",youtube:"YouTube",direct:"Direct"};
  const ITYPE={follow:"Follow",comment:"Comment",like:"Like",story:"Story",dm:"DM",dm_import:"DM import",app_link:"App link"};
  const ago=t=>{if(!t)return"–";const s=(Date.now()-new Date(t).getTime())/1e3;return s<90?"just now":s<5400?Math.round(s/60)+" min ago":s<129600?Math.round(s/3600)+" h ago":Math.round(s/86400)+" d ago"};
  const when=t=>{try{return t?new Date(t).toLocaleString("en-GB",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"}):"–"}catch(e){return"–"}};

  /* ---------- data ---------- */
  async function rpc(name,args){
    try{const t=await LC26.sync.token();if(!t)return{ok:false,error:"sign_in"};
      const r=await LC26.sync.http("/rest/v1/rpc/"+name,{method:"POST",headers:{Authorization:"Bearer "+t},body:JSON.stringify(args||{})});
      if(r&&r.status===200&&r.data&&typeof r.data==="object")return r.data;
      return{ok:false,error:r&&r.status===404?"sql":r&&r.status===401?"sign_in":"http_"+(r?r.status:0)}}catch(e){return{ok:false,error:"network"}}
  }
  const ERR={sql:"The growth tables are not in the database yet (sql/20261210500000_lc137_funnel_dashboard.sql).",sign_in:"Sign in first.",not_allowed:"Your account has no access to this workspace.",network:"No connection.",measured:"That step was measured (not set by hand), so it stays.",no_test:"Give the test a name.",bad_day:"Pick today or a day in the last 60 days."};
  const why=r=>ERR[r&&r.error]||String((r&&r.error)||"No answer.");
  const cache={};
  async function load(ws,days,force){
    const k=ws+"|"+days,c=cache[k];
    if(!force&&c&&Date.now()-c.at<60e3)return c.d;
    const d=await rpc("smm_growth",{p_ws:ws,p_days:days});
    if(d&&d.ok!==false)cache[k]={at:Date.now(),d:d};
    return d;
  }
  const daysOf=tf=>({week:7,month:31}[tf]||Math.max(1,Math.min(365,parseInt(tf,10)||30)));

  /* ---------- pure parts (_t, node tests) ---------- */
  function verdict(t){
    t=t||{};const vs=t.variants||[],need=N(t.need)||30,z=t.z==null?null:N(t.z),m=t.metric==="click_rate"?"click rate":"reply rate";
    if(vs.length<2)return{k:"one",text:"Only one variant so far: add a B version to compare."};
    if(!t.enough)return{k:"few",text:"Too little data: "+need+" leads per variant needed, the smallest has "+nf(t.smallest)+". Don't pick a winner yet."};
    if(z!=null&&z>=1.96)return{k:"b",text:"B leads on "+m+" (z "+z.toFixed(2)+"): a real difference."};
    if(z!=null&&z<=-1.96)return{k:"a",text:"A leads on "+m+" (z "+z.toFixed(2)+"): a real difference."};
    return{k:"none",text:"No clear difference on "+m+" yet"+(z!=null?" (z "+z.toFixed(2)+")":"")+": keep both running."};
  }
  function reliance(via){
    via=via||{};const out=[];
    STEPS.forEach(s=>{const v=via[s[0]]||{},tot=["app","api","stripe","import","manual"].reduce((a,k)=>a+N(v[k]),0);if(!tot)return;
      const ext=N(v.import)+N(v.manual);out.push({step:s[0],label:s[1],total:tot,ext:ext,share:Math.round(100*ext/tot),v:v})});
    return out;
  }
  function pace(actual,goal,expected){
    const a=N(actual),g=Math.max(1,N(goal)),e=N(expected);
    return{a:a,g:g,e:e,pct:Math.min(100,Math.round(100*a/g)),mark:Math.min(100,Math.round(100*e/g)),on:a>=Math.floor(e),done:a>=g};
  }
  const bar=(p,label,cls)=>'<span class="lc137-bar'+(cls?" "+cls:"")+'"><i style="width:'+Math.max(0,Math.min(100,N(p)))+'%"></i></span>'+(label?'<small>'+label+"</small>":"");
  const pbar=(pc)=>'<span class="lc137-bar lc137-pbar'+(pc.done?" is-done":pc.on?" is-on":" is-behind")+'"><i style="width:'+pc.pct+'%"></i><b style="left:'+pc.mark+'%" title="where you should be by today"></b></span>';
  const card=(label,big,sub,cls,extra)=>'<div class="lc137-kc'+(cls?" "+cls:"")+'"><small>'+label+"</small><b>"+big+"</b>"+(sub?"<span>"+sub+"</span>":"")+(extra||"")+"</div>";

  function kpisHTML(d,edit){
    const g=d.goals||{},rh=d.rhythm||{},o=d.outreach||{},s=d.sales||{};
    const rd=N(g.reels_day)||1,wdays=Math.max(1,N(rh.week_days)||1),wgoal=rd*7;
    const prW=pace(s.pro_week,g.pro_week||4,s.pace_week),prM=pace(s.pro_month,g.pro_month||16,s.pace_month);
    const od=N(g.outreach_day)||40,ot=N(o.today);
    let h='<div class="lc137-kpis">';
    h+=card(ic("film")+" Reels today",nf(rh.today)+" / "+nf(rd),"This week "+nf(rh.week)+" / "+nf(wgoal)+" · "+(N(rh.streak)?nf(rh.streak)+" day"+(N(rh.streak)===1?"":"s")+" in a row":"no streak yet"),N(rh.today)>=rd?"is-good":N(rh.week)>=rd*wdays-1?"":"is-warn",
      edit?'<button type="button" class="btn btn-ghost btn-sm" data-lc137-reel>'+ic("plus")+" Log a reel</button>":"");
    h+=card(ic("paper-plane")+" Outreach today",nf(ot)+" / "+nf(od),"Queue: "+nf(o.queue_open)+" open · "+nf(o.queue_today)+" from the queue today · "+nf(o.week)+" this week",ot>=od||(!N(o.queue_open)&&ot>0)?"is-good":ot?"":"is-warn",
      '<a class="lc137-lnk" href="#smm" data-lc137-tab="queue">Open the queue</a>');
    h+=card(ic("users")+" Leads reached",nf(o.leads_period),nf(o.period)+" outreach messages in "+nf(d.days)+" days");
    h+=card(ic("crown")+" Pro this week",nf(s.pro_week)+" / "+nf(prW.g),pbar(prW)+(prW.done?"Goal reached":prW.on?"On pace":"Behind: "+nf(Math.ceil(prW.e))+" by today"),prW.done?"is-good":prW.on?"":"is-warn");
    h+=card(ic("calendar")+" Pro this month",nf(s.pro_month)+" / "+nf(prM.g),pbar(prM)+(prM.done?"Goal reached":(prM.on?"On pace":"Behind: "+nf(Math.ceil(prM.e))+" by today")+(s.need_per_day_month!=null&&!prM.done?" · "+N(s.need_per_day_month).toFixed(1)+" a day from now":""))+(N(s.pro_cents_month)?" · "+eur(s.pro_cents_month):""),prM.done?"is-good":prM.on?"":"is-warn");
    h+=card(ic("book")+" Book downsells (€9.99)",nf(s.book_week)+" this week",nf(s.book_month)+" this month"+(N(s.book_cents_month)?" · "+eur(s.book_cents_month):"")+(N(s.book_month_funnel)?" · "+nf(s.book_month_funnel)+" through the DM funnel":""));
    return h+"</div>";
  }
  function funnelHTML(d){
    const f=d.funnel||{},st=f.steps||[],w=f.worst,gen=d.general||{};
    const vals=[["Outreach",f.outreach],["Replies",f.replied],["Link clicks",f.clicked],["Account linked",f.linked],["Tour done",f.tour],["Pro / Book",f.paid]];
    const top=Math.max(1,...vals.map(v=>N(v[1])));
    let h='<section class="lc137-card"><div class="lc137-h"><h2>'+ic("filter")+" The DM funnel</h2><small class=\"muted\">People who entered in the last "+nf(d.days)+" days · "+nf(f.n)+" in all</small></div>";
    if(!N(f.n)&&!N(gen.clicked))return h+'<p class="lc137-empty">'+ic("seedling")+" No leads in this period yet. They come in through DMs, comments, follows and likes (Update & Sync All Channels), an export import, or a personal app link.</p></section>";
    h+='<div class="lc137-fun">';
    vals.forEach((v,i)=>{const s=i?st[i-1]||{}:null,isW=!!(w&&s&&w.to===s.to),rate=s?s.rate:null;
      h+='<div class="lc137-fs'+(isW?" is-worst":"")+'"><span class="lc137-fn">'+E(v[0])+'</span><span class="lc137-fb"><i style="width:'+Math.round(100*N(v[1])/top)+'%"></i></span><b>'+nf(v[1])+"</b>"
        +"<em>"+(s?(rate==null?"–":rate+"%")+(s.few&&N(s.prev)>0?' <small title="under 10 people">few</small>':""):"")+"</em></div>"});
    h+="</div>";
    if(w)h+='<p class="lc137-drop">'+ic("arrow-trend-down")+" Biggest drop: <b>"+E(w.from)+" → "+E(w.to)+"</b>: "+(w.rate==null?"–":w.rate+"%")+" go on, "+nf(w.lost)+" stop here."+(w.few?" Under 10 people at this step: watch it, don't conclude yet.":" "+E(ADVICE[w.to]||""))+"</p>";
    if(N(f.book))h+='<p class="small muted">Pro '+nf(f.pro)+" · Book "+nf(f.book)+" in this group.</p>";
    if(N(gen.clicked))h+='<p class="small lc137-gen">'+ic("link")+" General link (TikTok, bio): "+nf(gen.clicked)+" clicks → "+nf(gen.linked)+" accounts linked → "+nf(gen.tour)+" tours → "+nf(N(gen.pro)+N(gen.book))+" paid</p>";
    return h+"</section>";
  }
  const ADVICE={"Replies":"Test a new opener (Playbook > step 1) and answer comments within the hour.","Link clicks":"Send the personal app link sooner (Automations > App link), right after their first answer.","Account linked":"The first screen asks for the chess name: check that the link carries it (?u=) and that the review starts.","Tour done":"Make the review card point at the tour, and keep the tour short.","Pro / Book":"Offer the free trial right after the tour, and the €9.99 book to everyone who says no."};
  function abHTML(d){
    const ab=d.ab||[];
    let h='<section class="lc137-card"><div class="lc137-h"><h2>'+ic("flask")+" A/B tests per variant</h2><small class=\"muted\">All time · at least "+nf((d.goals||{}).ab_min_n||30)+" leads per variant</small></div>";
    if(!ab.length)return h+'<p class="lc137-empty">No variants yet. They come from openers with a B version (Playbook), step tests, general links with ?v=a / ?v=b, or a variant you set on a lead.</p></section>';
    ab.forEach(t=>{const v=verdict(t);
      h+='<div class="lc137-ab"><div class="lc137-h"><b>'+E(t.test)+'</b><span class="lc137-chip k-'+v.k+'">'+E(v.text)+"</span></div>"
        +'<div class="lc137-tw"><table class="lc137-tbl"><tr><th>Variant</th><th>Leads</th><th>Replies</th><th>Clicks</th><th>Linked</th><th>Tour</th><th>Pro / Book</th><th>'+(t.metric==="click_rate"?"Click rate":"Reply rate")+"</th></tr>"
        +(t.variants||[]).map(x=>{const r=t.metric==="click_rate"?x.click_rate:x.reply_rate,few=N(x.n)<N(t.need);
          return"<tr><td><b>"+E(x.variant)+"</b>"+(x.manual?' <small class="muted">by hand</small>':"")+"</td><td>"+nf(x.n)+(few?' <small class="lc137-few">few</small>':"")+"</td><td>"+nf(x.replied)+"</td><td>"+nf(x.clicked)+"</td><td>"+nf(x.linked)+"</td><td>"+nf(x.tour)+"</td><td>"+nf(x.pro)+" / "+nf(x.book)+"</td><td>"+(r==null?"–":r+"%")+"</td></tr>"}).join("")
        +"</table></div></div>"});
    return h+"</section>";
  }
  function sourceHTML(d){
    const rows=(d.by_source||[]).slice(0,12);if(!rows.length)return"";
    return'<section class="lc137-card"><div class="lc137-h"><h2>'+ic("diagram-project")+' Where they come from</h2></div><div class="lc137-tw"><table class="lc137-tbl"><tr><th>Source</th><th>Type</th><th>Leads</th><th>Replies</th><th>Clicks</th><th>Linked</th><th>Tour</th><th>Pro / Book</th></tr>'
      +rows.map(r=>"<tr><td>"+E(SRC[r.source]||r.source)+"</td><td>"+E(ITYPE[r.interaction_type]||r.interaction_type)+"</td><td>"+nf(r.n)+"</td><td>"+nf(r.replied)+"</td><td>"+nf(r.clicked)+"</td><td>"+nf(r.linked)+"</td><td>"+nf(r.tour)+"</td><td>"+nf(r.pro)+" / "+nf(r.book)+"</td></tr>").join("")+"</table></div></section>";
  }
  const STAT={done:["Done","is-good"],error:["Error","is-bad"],running:["Running",""],stopped:["Stopped","is-warn"]};
  const IMPSRC={queue_import:"Export import",dm_import:"DM export",sync_dms:"DM sync",sync_all:"Update & Sync All"};
  function importsHTML(d){
    const im=d.imports||{},p=im.period||{},runs=im.runs||[],rel=reliance(d.via);
    let h='<section class="lc137-card"><div class="lc137-h"><h2>'+ic("file-import")+" Import & Sync log</h2><small class=\"muted\">Last "+nf(d.days)+" days</small></div>";
    h+='<div class="lc137-chips"><span>'+nf(p.runs)+" runs</span><span>"+nf(p.rows)+" rows read</span><span>"+nf(p.duplicates)+" duplicates</span><span>"+nf(N(p.private)+N(p.unreachable))+" private / not reachable</span><span>"+nf(p.new_leads)+" new leads</span>"+(N(p.errors)?'<span class="is-bad">'+nf(p.errors)+" failed or stopped</span>":"")+"</div>";
    h+='<p class="small muted">Last sync of all channels: '+E(p.last_sync_all?ago(p.last_sync_all):"never")+" · last export import: "+E(p.last_import?ago(p.last_import):"never")+"</p>";
    if(rel.length){
      h+='<h3>How each step was measured</h3><div class="lc137-rel">'+rel.map(r=>'<div class="lc137-relr"><span>'+E(r.label)+'</span><span class="lc137-stack">'+["app","api","stripe","import","manual"].map(k=>N(r.v[k])?'<i class="k-'+k+'" style="width:'+(100*N(r.v[k])/r.total)+'%" title="'+E(VIA[k][0]+": "+nf(r.v[k]))+'"></i>':"").join("")+"</span><small>"+(r.share?r.share+"% import / by hand":"all measured")+"</small></div>").join("")+"</div>"
        +'<p class="lc137-legend">'+["app","api","stripe","import","manual"].map(k=>'<span><i class="k-'+k+'"></i>'+E(VIA[k][0])+"</span>").join("")+"</p>";
      const lean=rel.filter(r=>r.share>=50);
      if(lean.length)h+='<p class="lc137-note">'+ic("hand")+" Still leans on imports or hand marks: <b>"+lean.map(r=>E(r.label)).join(", ")+"</b>. "+(lean.some(r=>r.step==="dm_replied")?"Replies on TikTok and old DMs only come in through the export; connect Instagram / Messenger so new replies are measured. ":"")+(lean.some(r=>r.step==="outreach_sent")?"Messages sent from the native app are marked Sent by hand: that is expected for Copy & open. ":"")+"</p>";
    }
    if(!runs.length)return h+'<p class="lc137-empty">No imports or syncs yet. Press Update & Sync All Channels (Social Media Manager) or drop an export on the Outbound queue.</p></section>';
    h+='<div class="lc137-tw"><table class="lc137-tbl"><tr><th>When</th><th>What</th><th>Status</th><th>Rows</th><th>New leads</th><th>Dupl.</th><th>Private / unreach.</th></tr>'
      +runs.slice(0,15).map(r=>{const s=STAT[r.status]||[r.status,""];return"<tr><td>"+E(when(r.started_at))+"</td><td>"+E(r.label||IMPSRC[r.source]||r.source)+'<br><small class="muted">'+E(IMPSRC[r.source]||r.source||"")+" · "+E(r.platform||"")+"</small></td><td><span class=\"lc137-chip "+s[1]+"\">"+E(s[0])+"</span>"+(r.error?'<br><small class="lc137-err">'+E(String(r.error).slice(0,120))+"</small>":"")+"</td><td>"+nf(r.rows)+(N(r.messages)?'<br><small class="muted">'+nf(r.messages)+" msgs</small>":"")+"</td><td>"+nf(r.new_leads)+"</td><td>"+nf(r.duplicates)+"</td><td>"+nf(N(r.private)+N(r.unreachable))+"</td></tr>"}).join("")+"</table></div>";
    return h+"</section>";
  }
  function goalsHTML(d){
    const g=d.goals||{};
    return'<details class="lc137-det"><summary>'+ic("bullseye")+" Goals: "+nf(g.reels_day)+" reel a day · "+nf(g.outreach_day)+" outreach a day · "+nf(g.pro_week)+" Pro a week · "+nf(g.pro_month)+" a month</summary>"
      +'<form class="lc137-form" data-lc137-goals>'+[["reels_day","Reels a day"],["outreach_day","Outreach messages a day"],["pro_week","Pro a week"],["pro_month","Pro a month"]].map(x=>'<label>'+x[1]+'<input type="number" min="0" step="1" name="'+x[0]+'" value="'+E(g[x[0]])+'"></label>').join("")
      +'<button class="btn btn-primary btn-sm" type="submit">Save goals</button><small class="muted">Pro a month is also the monthly KPI model\'s target; outreach a day is the queue\'s daily limit.</small></form></details>';
  }
  /* the whole page or the compact card */
  function html(d,o){
    o=o||{};
    if(!d)return'<p class="muted small">Loading the growth dashboard…</p>';
    if(d.ok===false)return'<p class="lc137-err">'+E(why(d))+"</p>";
    let h="";
    if(o.mode!=="compact"&&o.head!==false)h+='<div class="lc137-top"><div><p class="lc137-k">Admin</p><h1>'+ic("chart-line")+' Growth dashboard</h1><p class="small muted">One reel a day, the queue worked through, 4 Pro a week. '+nf(d.records)+" leads tracked · updated "+E(ago(d.refreshed_at))+"</p></div>"
      +'<div class="lc137-act"><select data-lc137-days aria-label="Period">'+[7,30,90].map(n=>'<option value="'+n+'"'+(N(d.days)===n?" selected":"")+">Last "+n+" days</option>").join("")+'</select><button type="button" class="btn btn-ghost btn-sm" data-lc137-refresh>'+ic("rotate")+" Refresh</button></div></div>";
    if(o.mode==="compact")h+='<div class="lc137-h"><h3>'+ic("chart-line")+" Growth: "+nf((d.sales||{}).pro_week)+" / "+nf((d.goals||{}).pro_week)+" Pro this week</h3><small class=\"muted\">updated "+E(ago(d.refreshed_at))+"</small></div>";
    h+=kpisHTML(d,!!o.edit);
    h+=funnelHTML(d);
    if(o.mode==="compact")return h+'<p class="small"><a href="#growth">'+ic("chart-line")+" Open the Growth dashboard</a> · <a href=\"#smm\">"+ic("comments")+" Social Media Manager</a></p>";
    if(o.edit)h+=goalsHTML(d);
    h+=abHTML(d)+sourceHTML(d)+importsHTML(d);
    return h;
  }
  /* the lead card's funnel panel */
  function leadHTML(r,edit){
    if(!r)return'<p class="muted small">Loading the funnel…</p>';
    if(r.ok===false)return r.error==="sql"?"":'<p class="small muted">Funnel: '+E(why(r))+"</p>";
    const f=r.funnel||{};
    let h='<h3>'+ic("filter")+" Funnel</h3><div class=\"lc137-lsteps\">";
    STEPS.forEach(s=>{const at=f[s[0]+"_at"],via=f[s[0]+"_via"],meas=at&&via!=="manual",lab=VIA[via]||null;
      h+='<label class="lc137-ls'+(at?" is-on":"")+'"><input type="checkbox" data-lc137-mark="'+s[0]+'"'+(at?" checked":"")+(edit&&!meas?"":" disabled")+">"+ic(s[2])+" <span>"+E(s[1])+"</span>"
        +(at?'<small>'+E(when(at))+"</small>"+(lab?'<em class="lc137-via k-'+E(via)+'" title="'+E(lab[1])+'">'+E(lab[0])+"</em>":""):'<small class="muted">not yet</small>')+"</label>"});
    h+="</div>";
    if(N(f.pro_cents)||N(f.book_cents))h+='<p class="small muted">Paid: '+(N(f.pro_cents)?"Pro "+eur(f.pro_cents):"")+(N(f.pro_cents)&&N(f.book_cents)?" · ":"")+(N(f.book_cents)?"Book "+eur(f.book_cents):"")+"</p>";
    h+='<p class="small muted">'+E(SRC[f.source]||f.source||"")+" · "+E(ITYPE[f.interaction_type]||f.interaction_type||"")+(f.ab_test?" · A/B: "+E(f.ab_test)+" · variant <b>"+E(f.ab_variant)+"</b>"+(f.ab_manual?" (by hand)":""):"")+"</p>";
    if(edit)h+='<p class="small muted">Tick a step that happened outside the app (a TikTok reply, a sale paid another way). A step measured by the app, an API or Stripe cannot be unticked.</p>'
      +'<form class="lc137-mini" data-lc137-var><input name="test" maxlength="80" placeholder="A/B test, e.g. Offer message" value="'+E(f.ab_manual?f.ab_test||"":"")+'"><select name="variant"><option value="">No variant</option>'+["A","B"].map(v=>'<option'+(f.ab_manual&&f.ab_variant===v?" selected":"")+">"+v+"</option>").join("")+'</select><button class="btn btn-ghost btn-sm" type="submit">Set variant</button></form>';
    return h;
  }

  /* ---------- the live parts ---------- */
  let WS="",DAYS=30,EDIT=false,BOOT=null;
  async function boot(){
    if(BOOT&&Date.now()-BOOT.at<300e3)return BOOT.b;
    const b=await rpc("smm_bootstrap",{});BOOT={at:Date.now(),b:b};return b;
  }
  const wsPick=b=>{const L=(b&&b.workspaces)||[];return L.find(w=>w.kind==="owner")||L[0]||null};
  const canEditWs=w=>!!w&&["owner","editor"].includes(w.role);
  async function fill(el,force){
    const ws=el.getAttribute("data-ws")||WS,days=daysOf(el.getAttribute("data-days")||DAYS),mode=el.getAttribute("data-lc137")||"full",edit=el.getAttribute("data-edit")==="1";
    if(!ws){el.innerHTML='<p class="small muted">Growth: no Social Media Manager workspace yet.</p>';return}
    const k=ws+"|"+days;if(cache[k])el.innerHTML=html(cache[k].d,{mode:mode,edit:edit,head:el.getAttribute("data-head")!=="0"});else el.innerHTML=html(null);
    const d=await load(ws,days,force);
    if(el.isConnected)el.innerHTML=html(d,{mode:mode,edit:edit,head:el.getAttribute("data-head")!=="0"});
  }
  let busy=false;
  async function fillAll(){
    if(busy||!D)return;busy=true;
    try{for(const el of QA("[data-lc137]:not([data-done])")){el.setAttribute("data-done","1");await fill(el)}}catch(e){console.error("lc137",e)}finally{busy=false}
  }
  async function refreshAll(){QA("[data-lc137][data-done]").forEach(el=>el.removeAttribute("data-done"));Object.keys(cache).forEach(k=>delete cache[k]);await fillAll()}
  async function leadPanel(host,ws,lead,edit){
    if(!host)return;host.setAttribute("data-lc137-lead",lead);host.setAttribute("data-ws",ws);if(edit)host.setAttribute("data-edit","1");
    host.innerHTML=leadHTML(null);const r=await rpc("smm_funnel_get",{p_ws:ws,p_lead:lead});if(host.isConnected)host.innerHTML=leadHTML(r,edit);
  }
  async function onClick(e){
    const t=e.target.closest&&e.target.closest("[data-lc137-refresh],[data-lc137-reel],[data-lc137-tab]");if(!t)return;
    const root=t.closest("[data-lc137]");const ws=(root&&root.getAttribute("data-ws"))||WS;
    if(t.hasAttribute("data-lc137-refresh")){t.disabled=true;await refreshAll();return}
    if(t.hasAttribute("data-lc137-tab")){try{localStorage.setItem("lc122-tab",JSON.stringify(t.getAttribute("data-lc137-tab")))}catch(x){}return}
    if(t.hasAttribute("data-lc137-reel")){
      const d=(cache[ws+"|"+daysOf(root&&root.getAttribute("data-days")||DAYS)]||{}).d||{},today=N((d.rhythm||{}).today);
      t.disabled=true;const r=await rpc("smm_rhythm_set",{p_ws:ws,p_day:null,p_reels:today+1});
      if(r&&r.ok){say("Reel logged for today ("+nf(r.reels)+").","good");await refreshAll()}else{t.disabled=false;say(why(r),"bad")}
    }
  }
  async function onChange(e){
    const t=e.target;if(!t||!t.closest)return;
    if(t.matches("[data-lc137-days]")){DAYS=daysOf(t.value);const root=t.closest("[data-lc137]");if(root){root.setAttribute("data-days",String(DAYS));await fill(root)}return}
    if(t.matches("[data-lc137-mark]")){
      const host=t.closest("[data-lc137-lead]");if(!host)return;const ws=host.getAttribute("data-ws"),lead=host.getAttribute("data-lc137-lead");
      t.disabled=true;const r=await rpc("smm_funnel_mark",{p_ws:ws,p_lead:lead,p_step:t.getAttribute("data-lc137-mark"),p_on:t.checked,p_at:null,p_cents:null});
      if(!r||r.ok===false)say(why(r),"bad");else if(r.kept)say("Already measured ("+(VIA[r.via]||[r.via])[0]+"): kept.","");else say(t.checked?"Marked by hand.":"Unmarked.","good");
      Object.keys(cache).forEach(k=>delete cache[k]);await leadPanel(host,ws,lead,host.getAttribute("data-edit")==="1");
    }
  }
  async function onSubmit(e){
    const f=e.target;if(!f||!f.matches)return;
    if(f.matches("[data-lc137-goals]")){e.preventDefault();const root=f.closest("[data-lc137]"),ws=(root&&root.getAttribute("data-ws"))||WS,o={};
      ["reels_day","outreach_day","pro_week","pro_month"].forEach(k=>{const v=f.elements[k]&&f.elements[k].value;if(v!=="")o[k]=+v});
      const r=await rpc("smm_growth_goals_save",{p_ws:ws,p:o});if(r&&r.ok){say("Goals saved.","good");await refreshAll()}else say(why(r),"bad");return}
    if(f.matches("[data-lc137-var]")){e.preventDefault();const host=f.closest("[data-lc137-lead]");if(!host)return;const ws=host.getAttribute("data-ws"),lead=host.getAttribute("data-lc137-lead");
      const r=await rpc("smm_funnel_variant",{p_ws:ws,p_leads:[lead],p_test:f.elements.test.value,p_variant:f.elements.variant.value});
      if(r&&r.ok){say(f.elements.variant.value?"Variant set.":"Variant cleared.","good");Object.keys(cache).forEach(k=>delete cache[k]);await leadPanel(host,ws,lead,true)}else say(why(r),"bad")}
  }
  async function mount(view){
    css();view.innerHTML='<div class="lc137" data-lc137-page><p class="muted small">Loading…</p></div>';
    const b=await boot(),w=wsPick(b),host=Q("[data-lc137-page]",view);if(!host)return;
    if(!w){host.innerHTML='<h1>'+ic("chart-line")+' Growth dashboard</h1><p class="lc137-empty">'+(b&&b.ok===false?E(why(b)):"Only the owner and business accounts have a Social Media Manager workspace.")+"</p>";return}
    WS=w.id;EDIT=canEditWs(w);
    host.innerHTML='<div data-lc137="full" data-ws="'+E(w.id)+'" data-days="'+DAYS+'"'+(EDIT?' data-edit="1"':"")+"></div>";
    await fillAll();
  }
  function css(){
    if(!D||Q("#lc137-css"))return;const s=D.createElement("style");s.id="lc137-css";
    s.textContent=".lc137{display:grid;gap:12px;max-width:1100px;margin:0 auto;min-width:0}[data-lc137]{display:grid;gap:12px;min-width:0}.lc137-top{display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:flex-end}.lc137-top h1{margin:2px 0}.lc137-k{margin:0;font-size:12px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:#38bdf8}.lc137-act{display:flex;gap:6px;align-items:center}.lc137-act select{min-height:36px;border-radius:8px;background:#0f172a;color:#e2e8f0;border:1px solid #334155;padding:0 8px}"
      +".lc137-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:8px}.lc137-kc{background:#1e293b;border:1px solid #334155;border-radius:12px;padding:10px 12px;display:grid;gap:4px;min-width:0;align-content:start}.lc137-kc small{color:#94a3b8;font-size:12px;font-weight:700}.lc137-kc>b{font-size:22px;color:#f8fafc}.lc137-kc>span{font-size:12.5px;color:#cbd5e1;display:grid;gap:4px}.lc137-kc.is-good{border-color:#22c55e}.lc137-kc.is-good>b{color:#4ade80}.lc137-kc.is-warn{border-color:#f59e0b}.lc137-kc .btn{justify-self:start}.lc137-lnk{font-size:12.5px;color:#38bdf8}"
      +".lc137-bar{display:block;height:8px;border-radius:99px;background:#0f172a;position:relative;overflow:visible}.lc137-bar>i{display:block;height:100%;border-radius:99px;background:#38bdf8}.lc137-pbar.is-done>i,.lc137-pbar.is-on>i{background:#22c55e}.lc137-pbar.is-behind>i{background:#f59e0b}.lc137-pbar>b{position:absolute;top:-3px;width:2px;height:14px;background:#e2e8f0;border-radius:2px}"
      +".lc137-card{background:#1e293b;border:1px solid #334155;border-radius:14px;padding:12px;display:grid;gap:8px;min-width:0}.lc137-card h2{margin:0;font-size:16px}.lc137-card h3{margin:6px 0 0;font-size:14px}.lc137-h{display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;align-items:baseline}.lc137-h h3{margin:0;font-size:15px}"
      +".lc137-fun{display:grid;gap:6px}.lc137-fs{display:grid;grid-template-columns:118px 1fr 52px 70px;gap:8px;align-items:center;padding:4px 6px;border-radius:10px;border:1px solid transparent}.lc137-fs.is-worst{border-color:#ef4444;background:rgba(239,68,68,.08)}.lc137-fn{font-size:13px;color:#cbd5e1}.lc137-fb{height:14px;background:#0f172a;border-radius:6px;overflow:hidden}.lc137-fb i{display:block;height:100%;background:#38bdf8}.lc137-fs.is-worst .lc137-fb i{background:#ef4444}.lc137-fs b{text-align:right}.lc137-fs em{font-style:normal;font-size:12.5px;color:#94a3b8}.lc137-fs em small{color:#fbbf24}"
      +".lc137-drop{margin:0;padding:8px 10px;border-radius:10px;background:#0f172a;border-left:4px solid #ef4444;font-size:13.5px}.lc137-note{margin:0;padding:8px 10px;border-radius:10px;background:#0f172a;border-left:4px solid #f59e0b;font-size:13px}.lc137-gen{margin:0;color:#cbd5e1}.lc137-empty{margin:0;padding:12px;border:1px dashed #334155;border-radius:12px;color:#94a3b8;font-size:13.5px}.lc137-err{color:#fca5a5}"
      +".lc137-tw{overflow-x:auto}.lc137-tbl{width:100%;border-collapse:collapse;font-size:13px;min-width:520px}.lc137-tbl th,.lc137-tbl td{padding:5px 6px;border-bottom:1px solid #334155;text-align:left;vertical-align:top}.lc137-tbl th{color:#94a3b8;font-weight:700;font-size:12px}.lc137-few{color:#fbbf24}"
      +".lc137-ab{display:grid;gap:4px;border-top:1px solid #334155;padding-top:8px}.lc137-chip{font-size:12px;border-radius:999px;padding:2px 9px;border:1px solid #334155;color:#cbd5e1}.lc137-chip.k-few,.lc137-chip.is-warn{border-color:#f59e0b;color:#fbbf24}.lc137-chip.k-a,.lc137-chip.k-b,.lc137-chip.is-good{border-color:#22c55e;color:#4ade80}.lc137-chip.is-bad{border-color:#ef4444;color:#fca5a5}"
      +".lc137-chips{display:flex;gap:6px;flex-wrap:wrap}.lc137-chips span{font-size:12.5px;border:1px solid #334155;border-radius:999px;padding:2px 9px;color:#cbd5e1}.lc137-chips .is-bad{border-color:#ef4444;color:#fca5a5}"
      +".lc137-rel{display:grid;gap:5px}.lc137-relr{display:grid;grid-template-columns:118px 1fr 130px;gap:8px;align-items:center;font-size:13px}.lc137-relr small{color:#94a3b8}.lc137-stack{display:flex;height:12px;border-radius:6px;overflow:hidden;background:#0f172a}.lc137-stack i,.lc137-legend i{display:block;height:100%}.k-app{background:#22c55e}.k-api{background:#38bdf8}.k-stripe{background:#a78bfa}.k-import{background:#f59e0b}.k-manual{background:#94a3b8}.lc137-legend{display:flex;gap:10px;flex-wrap:wrap;margin:0;font-size:12px;color:#94a3b8}.lc137-legend span{display:flex;gap:4px;align-items:center}.lc137-legend i{width:10px;height:10px;border-radius:3px}"
      +".lc137-det summary{cursor:pointer;font-size:13.5px;color:#cbd5e1;padding:6px 0}.lc137-form{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;align-items:end;margin-top:6px}.lc137-form label{display:grid;gap:4px;font-size:12.5px;color:#cbd5e1}.lc137-form input{min-height:36px;border-radius:8px;background:#0f172a;color:#e2e8f0;border:1px solid #334155;padding:0 8px}"
      +".lc137-lsteps{display:grid;gap:4px}.lc137-ls{display:grid;grid-template-columns:22px 18px 1fr auto auto;gap:6px;align-items:center;font-size:13.5px;padding:4px 6px;border-radius:8px;background:#0f172a}.lc137-ls.is-on span{color:#f8fafc;font-weight:700}.lc137-ls small{color:#94a3b8;font-size:12px}.lc137-via{font-style:normal;font-size:11px;border-radius:999px;padding:1px 7px;color:#0f172a;font-weight:800}.lc137-mini{display:flex;gap:6px;flex-wrap:wrap}.lc137-mini input{flex:1;min-width:140px;min-height:34px;border-radius:8px;background:#0f172a;color:#e2e8f0;border:1px solid #334155;padding:0 8px}.lc137-mini select{min-height:34px;border-radius:8px;background:#0f172a;color:#e2e8f0;border:1px solid #334155}"
      +"@media(max-width:520px){.lc137-fs{grid-template-columns:92px 1fr 40px 56px;gap:6px}.lc137-relr{grid-template-columns:92px 1fr;}.lc137-relr small{grid-column:1/-1}.lc137-kc>b{font-size:20px}}";
    D.head.appendChild(s);
  }
  function afterRender(){css();if(Q("[data-lc137]:not([data-done])"))fillAll()}
  function init(){
    try{
      css();D.addEventListener("click",onClick);D.addEventListener("change",onChange);D.addEventListener("submit",onSubmit,true);
      if(typeof MOUNT!=="undefined"){MOUNT[ROUTE]=mount;try{DOC_TITLES[ROUTE]="Growth dashboard";ROUTE_TITLES[ROUTE]="growth dashboard"}catch(e){}}
      try{const lv=LC26.levels,o=lv.minLevel;if(lv&&!lv.__lc137){lv.__lc137=1;lv.minLevel=r=>r===ROUTE?1:o(r)}}catch(e){}
      let t=0;new MutationObserver(()=>{if(t)return;t=setTimeout(()=>{t=0;if(Q("[data-lc137]:not([data-done])"))fillAll()},250)}).observe(D.body,{childList:true,subtree:true});
    }catch(e){console.error("lc137",e)}
  }
  return{init:init,afterRender:afterRender,mount:mount,leadPanel:leadPanel,refresh:refreshAll,version:VERSION,_t:{html:html,leadHTML:leadHTML,verdict:verdict,reliance:reliance,pace:pace,daysOf:daysOf,STEPS:STEPS}};
})(); /*@@end lc137*/
