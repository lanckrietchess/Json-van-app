/*@@module lc153*/
const LC153=(()=>{
  "use strict";
  /* LC153 (build 9.118.0, asked by Kyenzo on 19 Dec 2026): the community as the heart of the app.
     #community (MOUNT.community wraps LC39's feed) has four fixed channels, General Discussion & Polls (the default), Wins & Milestones,
     Blunders & Questions and Brilliant Moves, and People (members to meet: Add friend through LC149, Message through LC46).
     Rights per plan, decided by the server (sql/20261219300000_lc153_community_tiers_moderation.sql); the page shows what is allowed:
       free  reads every channel (owner switch: may reply in General, never start a thread); a banner with the way in.
       book  posts and replies (in the owner's book channels, default all four), likes and votes.
       pro   everything and polls (General); blue banner and blue posts.
       vip   everything; gold banner, gold posts, the Priority badge, a "VIP first" sort, first in Kyenzo's queue.
     Every post and comment can be reported (spam, toxic, off-topic, abuse). Enough unique reports restrict the author for a while
     (posts, replies, direct messages) and put the item in the owner's Mod Queue (#mod-queue): Approve & Lift Lock, Keep Restricted,
     Dismiss Reports. The owner also sees the questions he has not answered yet (VIP first) and the settings: the start screen
     (community / home), free replies in General, the book channels, the report thresholds and lock times.
     The app opens on #community (General) when it starts without an address, for a signed-in, onboarded person not on the DM road
     (?lc153=0 switches it off for one tab). A Community tab sits first in the top bar (a dot for new posts; for the owner the number
     of questions and reports waiting). Pushes toward it: under every Trim report, Home, #system, and on #upgrades / #vip what each
     plan may do there. */
  const VERSION="9.119.0";
  const D=document,Q=(s,r)=>(r||D).querySelector(s),QA=(s,r)=>[].slice.call((r||D).querySelectorAll(s));
  const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const ic=n=>'<i class="fa-solid fa-'+n+'" aria-hidden="true"></i>';
  const ls={get(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
  const ss={get(k){try{return JSON.parse(sessionStorage.getItem(k)||"null")}catch(e){return null}},set(k,v){try{if(v==null)sessionStorage.removeItem(k);else sessionStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
  const route=()=>String(location.hash||"").replace(/^#/,"").split("?")[0].split("/")[0].toLowerCase()||"home";
  const say=(t,k)=>{try{toast(t,k||"good")}catch(e){}};
  const owner=()=>{try{return !!((typeof LC49!=="undefined"&&LC49.owner())||Admin.active)}catch(e){return false}};
  const sess=()=>{try{return LC26.sync.session()}catch(e){return null}};
  const signed=()=>{const s=sess();return !!(s&&(s.access_token||s.user))};
  const uidNow=()=>{try{const s=sess();return(s&&s.user&&s.user.id)||""}catch(e){return""}};
  function endpoint(){let u="",k="";try{const c=CONFIG.features.supabase;u=c.url;k=c.anonKey}catch(e){}return/^https:\/\//.test(u||"")&&k?{u:String(u).replace(/\/+$/,""),k:k}:null}
  async function anon(fn,args){const ep=endpoint();if(!ep)return null;
    try{const r=await fetch(ep.u+"/rest/v1/rpc/"+fn,{method:"POST",credentials:"omit",headers:{"Content-Type":"application/json",apikey:ep.k,Authorization:"Bearer "+ep.k},body:JSON.stringify(args||{})});return r.ok?await r.json():null}catch(e){return null}}
  async function rpc(fn,args){try{const t=await LC26.sync.token();if(!t)return null;const r=await LC26.sync.http("/rest/v1/rpc/"+fn,{method:"POST",headers:{Authorization:"Bearer "+t},body:JSON.stringify(args||{})});return r&&r.data}catch(e){return null}}
  const KME="lc153-me",KSEEN="lc153-seen",KTAB="lc153-tab",KDRAFT="lc153-draft",KVIP="lc153-vipfirst";
  const START={hash:(()=>{try{return String(location.hash||"")}catch(e){return""}})(),search:(()=>{try{return String(location.search||"")}catch(e){return""}})()};

  /* ================= pure ================= */
  const CHANNELS=[
    {id:"general",name:"General Discussion & Polls",short:"General",icon:"comments",about:"Talk chess, ask the group, vote in polls.",empty:"Nothing here yet. Start the first discussion."},
    {id:"milestones",name:"Wins & Milestones",short:"Wins",icon:"trophy",about:"Rating peaks, finished streaks and feedback: real numbers only.",empty:"No milestones yet. Share your next rating peak or a finished streak."},
    {id:"blunders",name:"Blunders & Questions",short:"Questions",icon:"circle-question",about:"Post a game or a position from your reviews and ask. Kyenzo answers here.",empty:"No questions yet. Post a game from your reviews and ask about it."},
    {id:"brilliant",name:"Brilliant Moves",short:"Brilliant",icon:"wand-magic-sparkles",about:"A move you are proud of, with a short context: the position, why it works.",empty:"No brilliant moves yet. Share one from your games."}];
  const CH=id=>CHANNELS.find(c=>c.id===id)||CHANNELS[0];
  const BADGE={coach:["Coach","b-coach"],vip:["VIP · Priority","b-vip"],pro:["Pro","b-pro"],book:["Book","b-book"]};
  const badgeHTML=b=>BADGE[b]?'<span class="lc153-bdg '+BADGE[b][1]+'">'+BADGE[b][0]+"</span>":"";
  const REASONS=[["spam","Spam"],["toxic","Toxic"],["offtopic","Off-topic"],["abuse","Abuse"]];
  const ago=ms=>{if(!ms)return"";const d=Math.max(0,(Date.now()-(+ms||0))/1e3);if(d<3600)return Math.max(1,Math.floor(d/60))+" min ago";if(d<86400)return Math.floor(d/3600)+" h ago";const n=Math.floor(d/86400);return n+(n===1?" day ago":" days ago")};
  const untilText=ms=>{try{return new Date(+ms).toLocaleString("en-GB",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"})}catch(e){return""}};
  /* what a plan may do in a channel (the server checks the same; this only decides what to show) */
  function rights(tier,ch,cfg){
    cfg=cfg||{};const bc=Array.isArray(cfg.book_channels)?cfg.book_channels:["general","milestones","blunders","brilliant"];
    const full=tier==="admin"||tier==="pro"||tier==="vip";
    const book=tier==="book"&&bc.indexOf(ch)>=0;
    return{post:full||book,reply:full||book||(tier==="free"&&ch==="general"&&!!cfg.allow_free_replies_general),like:full||tier==="book",poll:full&&ch==="general",report:tier!=="none"};
  }
  /* the numbers worth showing: never a small number as marketing */
  function statLines(st){
    st=st||{};const out=[];
    if((+st.answered_7d||0)>=3)out.push(st.answered_7d+" questions answered by Kyenzo this week");
    if(st.answer_hours!=null&&(+st.answered_7d||0)>=3)out.push("Answered in about "+(st.answer_hours<1?"under an hour":Math.round(st.answer_hours)+(Math.round(st.answer_hours)===1?" hour":" hours"))+" (median)");
    if((+st.members||0)>=10)out.push(st.members+" Pro and VIP members");
    return out;
  }
  function startOk(o){
    o=o||{};
    if(o.off)return false;
    if(o.cfgStart&&o.cfgStart!=="community")return false;
    const h=String(o.hash||"").replace(/^#/,"");if(h)return false;
    const q=String(o.search||"").replace(/^\?/,"");
    if(q&&!/^(source|utm_source)=pwa(&|$)/.test(q))return false;
    if(!o.signed||!o.onboarded||o.dm||o.sim||o.film||o.kids)return false;
    return true;
  }
  /* a ready post about a Trim game: no names (colours and ratings only), the moves */
  function gameDraft(A,cat){
    A=A||{};const h=A.headers||{},me=A.user==="b"?"b":"w";
    const mine=me==="w"?h.WhiteElo:h.BlackElo,theirs=me==="w"?h.BlackElo:h.WhiteElo;
    const res=String(h.Result||"");const won=(res==="1-0"&&me==="w")||(res==="0-1"&&me==="b"),lost=(res==="1-0"&&me==="b")||(res==="0-1"&&me==="w");
    const out=won?"won":lost?"lost":res==="1/2-1/2"?"drew":"";
    const sans=(A.moves||[]).map(m=>m&&m.san).filter(Boolean);
    let mv="";for(let i=0;i<sans.length;i++){mv+=(i%2===0?(i/2+1)+".":"")+sans[i]+" ";if(mv.length>2600){mv+="…";break}}
    const who="I played "+(me==="w"?"White":"Black")+(mine?" ("+mine+")":"")+(theirs?" against a "+theirs:"")+(out?" and "+out:"");
    const side=(me==="w"?"White":"Black")+(out?", "+out:"");
    if(cat==="brilliant")return{cat:"brilliant",title:("A move I am proud of ("+side+")").slice(0,120),body:("The move: \nWhy it works: \n\n"+who+".\nThe moves: "+mv.trim()).slice(0,3900)};
    return{cat:"blunders",title:("Question about my game ("+side+")").slice(0,120),body:("My question: \n\n\n"+who+".\nThe moves: "+mv.trim()).slice(0,3900)};
  }
  function milestoneDraft(kind,v){
    if(kind==="peak")return{cat:"milestones",title:"New rating peak"+(v?": "+v:""),body:"New peak"+(v?": "+v+" Elo":"")+".\nWhat helped most: "};
    if(kind==="streak")return{cat:"milestones",title:"Streak finished"+(v?": "+v+" days":""),body:"I trained"+(v?" "+v+" days":"")+" in a row.\nWhat I did every day: "};
    return{cat:"milestones",title:"My feedback after training",body:"What changed in my games: \nWhat I would tell a new member: "};
  }

  /* ================= state ================= */
  const me=()=>ls.get(KME,null);
  const myTier=()=>{const m=me();return m&&m.uid===uidNow()&&signed()?m.tier||"free":signed()?"free":"none"};
  const myCfg=()=>{const m=me();return(m&&m.cfg)||{}};
  const can=(ch)=>rights(myTier(),ch,myCfg());
  let ORIG=null,BUSY=false;
  async function refreshMe(force){
    if(!signed())return null;const m=me(),uid=uidNow();
    if(!force&&m&&m.uid===uid&&Date.now()-m.at<5*60e3)return m;
    if(BUSY)return m;BUSY=true;
    try{const r=await rpc("lc153_me",{});if(!r||!r.ok)return m;
      const v=Object.assign({},r,{at:Date.now(),uid:uid});delete v.ok;ls.set(KME,v);paintNav();return v}
    finally{BUSY=false}
  }
  const seen=()=>+ls.get(KSEEN,0)||0;
  const markSeen=()=>{ls.set(KSEEN,Date.now());paintNav()};
  const unread=()=>{const m=me();return !!(m&&m.uid===uidNow()&&m.latest&&m.latest>seen())};

  /* ================= the top bar: Social (first) and its Community item =================
     9.119.0: no separate Community tab any more. The community lives under Social, the first menu
     of the top bar; the dot (new posts) or the owner's number (questions + reports) sits on the
     Social button and on the Community item inside the Social menu. */
  function navMark(){
    const m=me(),adm=m&&m.tier==="admin"&&m.uid===uidNow(),n=adm?(+m.unanswered||0)+(+m.modqueue||0):0;
    return n?'<em class="lc153-num" title="Questions and reports waiting">'+n+"</em>":unread()?'<em class="lc153-dot" aria-label="New posts"></em>':"";
  }
  function paintNav(){
    try{QA("[data-lc153-nav]").forEach(x=>x.remove())}catch(e){}   /* the 9.118.0 tab, if a cached page still has it */
    const h=navMark();
    const soc=Q('#tabs [data-n5="social"]');
    if(soc){let mk=Q("[data-lc153-mark]",soc);
      if(h){if(!mk){mk=D.createElement("span");mk.className="lc153-mk";mk.setAttribute("data-lc153-mark","");soc.appendChild(mk)}if(mk.__h!==h){mk.innerHTML=h;mk.__h=h}}
      else if(mk)mk.remove()}
    const it=Q('#n5-panel a[href="#community"]');
    if(it){let mk=Q("[data-lc153-mark]",it);
      if(h){if(!mk){mk=D.createElement("span");mk.className="lc153-mk";mk.setAttribute("data-lc153-mark","");it.appendChild(mk)}if(mk.__h!==h){mk.innerHTML=h;mk.__h=h}}
      else if(mk)mk.remove()}
  }

  /* ================= the server's answers ================= */
  const INFO={p:{},c:{}};
  let PENDPOLL=null;
  function wrapQuota(){
    try{
      if(typeof Quota==="undefined"||!Quota.call||Quota.call.__lc153)return;
      const o=Quota.call;
      const f=function(action,body){
        if(action==="c39_post"&&PENDPOLL)PENDPOLL.armed=true;
        const p=o.apply(this,arguments);
        return Promise.resolve(p).then(r=>{
          try{
            if(r&&r.ok===true){
              if(action==="c39_feed")(r.posts||[]).forEach(x=>{INFO.p[x.id]={b:x.badge||null,k:!!x.kyenzo,poll:x.poll||null,mine:!!x.mine}});
              if(action==="c39_post_get"&&r.post){INFO.p[r.post.id]={b:r.post.badge||null,k:!!r.post.kyenzo,poll:r.post.poll||null,mine:!!r.post.mine};(r.comments||[]).forEach(c=>{INFO.c[c.id]={b:c.badge||null,coach:!!c.coach,mine:!!c.mine}})}
              if(action==="c39_post"&&r.id&&PENDPOLL&&PENDPOLL.armed){const pp=PENDPOLL;PENDPOLL=null;rpc("lc153_poll_set",{p_post:r.id,p_options:pp.options}).then(x=>{if(!(x&&x.ok))say("The post is up, the poll could not be added.","bad");try{if(PAGE)paintTab(PAGE.tab)}catch(e){}})}
              if(action==="c39_post"||action==="c39_comment")setTimeout(()=>refreshMe(true),400);
            }else if(r&&(r.reason==="read_only"||r.reason==="needs_pro"||r.reason==="restricted")){
              if(action==="c39_post")PENDPOLL=null;
              upsell(r.reason,r);
            }
          }catch(e){}
          return r;
        });
      };
      f.__lc153=true;Quota.call=f;
    }catch(e){}
  }

  /* ================= sheets ================= */
  function proBtn(from,label){
    let trial=null;try{trial=typeof LC97!=="undefined"&&LC97.trialEligible?LC97.trialEligible():null}catch(e){}
    return'<button type="button" class="btn btn-primary" data-lc153-pro="'+E(from||"community")+'">'+(label||(trial===false?"Join with Pro":typeof LC173!=="undefined"?LC173.smallHTML():"Try Pro free"))+"</button>";
  }
  const BOOK="/buy/ebook?src=community";
  function upsell(reason,r){
    try{
      if(reason==="restricted"){openSheet({title:"Posting is paused",cls:"lc153-sheet",html:'<p>Members reported some of your posts. Until <b>'+E(untilText(r&&r.until))+"</b> you can read but not post, reply or send messages. Kyenzo looks at every case himself.</p>"});return}
      const np=reason==="needs_pro";
      openSheet({title:np?"This comes with Pro":"Join the conversation",cls:"lc153-sheet",html:'<div class="lc153-up">'
        +(np?"<p><b>Polls and every channel come with Pro or VIP.</b> With the book you post and reply in the basic channels.</p>"
           :"<p><b>Free members read every channel.</b> To post, reply, ask Kyenzo about your games and meet the members: the book, Pro or VIP.</p>")
        +'<ul class="lc153-why"><li>'+ic("book-open")+" <b>The book</b> “The 2000+ Blueprint”: post and reply.</li><li>"+ic("crown")+" <b>Pro</b>: everything, polls, the blue banner.</li><li>"+ic("star")+" <b>VIP</b>: everything, the gold banner, your questions first.</li></ul>"
        +'<div class="btn-row">'+proBtn("community-up")+(np?"":'<a class="btn btn-ghost" href="'+BOOK+'">Get the book (€9.99)</a>')+"</div></div>"});
    }catch(e){}
  }
  function reportSheet(kind,ref){
    try{openSheet({title:"Report this "+(kind==="c"?"comment":"post"),cls:"lc153-sheet",html:'<div class="lc153-rep" data-kind="'+kind+'" data-ref="'+(+ref)+'"><p class="small muted">Kyenzo sees every report. When several members report the same person, posting pauses until he decided.</p>'
      +'<div class="lc153-reasons">'+REASONS.map((x,i)=>'<label><input type="radio" name="lc153r" value="'+x[0]+'"'+(i?"":" checked")+"> "+x[1]+"</label>").join("")+"</div>"
      +'<textarea class="input" data-lc153-rnote rows="2" maxlength="300" placeholder="What is wrong? (optional)"></textarea><div class="btn-row"><button type="button" class="btn btn-primary" data-lc153-rsend>Send report</button></div><p class="form-msg" data-lc153-rmsg aria-live="polite"></p></div>'})}catch(e){}
  }
  async function ownerQueue(){
    try{
      const sh=openSheet({title:"Questions waiting for you",cls:"lc153-sheet",noFocus:true,html:'<p class="muted">Loading…</p>'});
      const r=await rpc("lc153_unanswered",{});
      if(!r||!r.ok){sh.el.innerHTML='<p class="form-msg is-bad">Could not read the list (is the LC153 SQL live? Are you signed in as the owner?)</p>';return}
      sh.el.innerHTML=r.posts.length?'<p class="small muted">Blunders & Questions of the last 30 days without a comment from you. VIP first, then the oldest.</p><ul class="lc153-q">'+r.posts.map(p=>'<li><div><b>'+E(p.title)+"</b> "+badgeHTML(p.badge)+"<small>"+E(p.name)+" · "+ago(p.created)+(p.comments?" · "+p.comments+(p.comments===1?" comment":" comments"):"")+'</small><p class="small">'+E(p.preview)+'</p></div><button type="button" class="btn btn-primary btn-sm" data-lc153-openpost="'+p.id+'" data-ch="blunders">Answer</button></li>').join("")+"</ul>"
        :"<p>Every question is answered.</p>";
    }catch(e){say("Could not open that.","bad")}
  }
  function ownerSettings(){
    const c=myCfg(),bc=Array.isArray(c.book_channels)?c.book_channels:CHANNELS.map(x=>x.id);
    const num=(k,label,v,min,max,blank)=>'<label>'+label+' <input class="input" type="number" min="'+min+'" max="'+max+'" data-lc153-c="'+k+'" value="'+(v==null?"":E(v))+'"'+(blank?' placeholder="same as everyone"':"")+"></label>";
    try{openSheet({title:"Community settings",cls:"lc153-sheet",html:'<div class="lc153-set">'
      +'<label>When the app opens <select class="input" data-lc153-c="start_screen"><option value="community"'+(c.start_screen!=="home"?" selected":"")+'>Community (General)</option><option value="home"'+(c.start_screen==="home"?" selected":"")+">Home</option></select></label>"
      +'<label class="lc153-ck"><input type="checkbox" data-lc153-c="allow_free_replies_general"'+(c.allow_free_replies_general?" checked":"")+"> Free members may reply in General (never start a thread)</label>"
      +'<fieldset><legend class="small">The book may post and reply in</legend>'+CHANNELS.map(x=>'<label class="lc153-ck"><input type="checkbox" data-lc153-bc="'+x.id+'"'+(bc.indexOf(x.id)>=0?" checked":"")+"> "+E(x.name)+"</label>").join("")+"</fieldset>"
      +'<fieldset><legend class="small">Reports</legend>'+num("report_threshold","Unique reports before posting pauses",c.report_threshold||3,1,50)+num("report_threshold_paid","For Pro / VIP",c.report_threshold_paid,1,50,true)
      +num("report_hours","Within hours",c.report_hours||24,1,720)+num("lock_hours","Pause in hours",c.lock_hours||24,1,720)+num("keep_days","Keep Restricted: days",c.keep_days||7,1,365)+"</fieldset>"
      +'<div class="btn-row"><button type="button" class="btn btn-primary" data-lc153-csave>Save</button></div><p class="form-msg" data-lc153-cmsg aria-live="polite"></p></div>'})}catch(e){}
  }

  /* ================= the page ================= */
  let PAGE=null;
  function headHTML(){
    const m=me()||{},adm=m.tier==="admin"&&m.uid===uidNow();
    return'<header class="lc153-hd"><div><h1>Community</h1><p class="muted small">Serious improvers, one place. Kyenzo answers in Blunders & Questions.</p></div><div class="lc153-hdb" data-lc153-hdb>'
      +(adm?'<button type="button" class="btn btn-ghost btn-sm" data-lc153-queue>'+ic("inbox")+" "+(+m.unanswered||0)+' questions</button><a class="btn btn-ghost btn-sm" href="#mod-queue">'+ic("shield-halved")+" Mod Queue "+(+m.modqueue||0)+'</a><button type="button" class="btn btn-quiet btn-sm" data-lc153-settings aria-label="Community settings">'+ic("gear")+"</button>":"")+"</div></header>";
  }
  function bannerHTML(){
    const m=me()||{},t=myTier();
    if(m.until&&m.until>Date.now()&&t!=="admin")return'<section class="lc153-ban b-locked">'+ic("pause")+" <span>Members reported some of your posts. Posting, replies and messages are paused until <b>"+E(untilText(m.until))+"</b>. Kyenzo looks at it himself.</span></section>";
    if(t==="vip")return'<section class="lc153-ban b-vip">'+ic("star")+" <span><b>VIP member</b> · Priority: your questions come first for Kyenzo. Everything is open to you.</span></section>";
    if(t==="pro")return'<section class="lc153-ban b-pro">'+ic("crown")+" <span><b>Pro member</b> · Post, reply and run polls in every channel.</span></section>";
    if(t==="admin")return'<section class="lc153-ban b-coach">'+ic("chess-king")+" <span><b>You are the coach here.</b> Your posts carry the Coach badge.</span></section>";
    if(t==="book")return'<section class="lc153-ban b-book">'+ic("book-open")+" <span><b>You post and reply with your book.</b> Polls and the Pro banner come with Pro.</span>"+proBtn("community-book","See Pro")+"</section>";
    if(t==="none")return"";
    const c=myCfg();
    return'<section class="lc153-ban b-free">'+ic("eye")+" <span><b>You are reading along.</b> Free members read every channel"+(c.allow_free_replies_general?" and reply in General":"")+". Post, ask Kyenzo about your games and meet the members with the book, Pro or VIP.</span>"+'<span class="lc153-banb"><a class="btn btn-ghost btn-sm" href="'+BOOK+'">The book</a>'+proBtn("community-free")+"</span></section>";
  }
  function tabsHTML(tab){
    const t=(id,label,icon)=>'<button type="button" role="tab" class="lc153-t'+(tab===id?" on":"")+'" data-lc153-tab="'+id+'" aria-selected="'+(tab===id)+'">'+ic(icon)+"<span>"+E(label)+"</span></button>";
    return'<div class="lc153-tabs" role="tablist" aria-label="Channels">'+CHANNELS.map(c=>t(c.id,c.name,c.icon)).join("")+t("people","People","user-group")+"</div>";
  }
  function chanHeadHTML(ch){
    const c=CH(ch),r=can(ch),t=myTier();
    let act="";
    if(ch==="milestones"&&r.post)act='<div class="lc153-quick"><button type="button" class="btn btn-ghost btn-sm" data-lc153-ms="peak">'+ic("chart-line")+' A rating peak</button><button type="button" class="btn btn-ghost btn-sm" data-lc153-ms="streak">'+ic("fire")+' A finished streak</button><button type="button" class="btn btn-ghost btn-sm" data-lc153-ms="feedback">'+ic("comment")+" My feedback</button></div>";
    if(ch==="blunders")act='<div class="lc153-quick">'+(r.post?'<button type="button" class="btn btn-ghost btn-sm" data-lc153-quick="blunders">'+ic("circle-question")+" Ask a question</button>":"")+'<a class="btn btn-ghost btn-sm" href="#trim">'+ic("scissors")+" Review a game first</a></div>";
    if(ch==="brilliant"&&r.post)act='<div class="lc153-quick"><button type="button" class="btn btn-ghost btn-sm" data-lc153-quick="brilliant">'+ic("wand-magic-sparkles")+' Share a move</button><a class="btn btn-ghost btn-sm" href="#trim">'+ic("scissors")+" Find one in your games</a></div>";
    const vip=t!=="none"?'<label class="lc153-ck small lc153-vipsort"><input type="checkbox" data-lc153-vipfirst'+(ls.get(KVIP,false)?" checked":"")+"> VIP first</label>":"";
    return'<section class="lc153-ch"><div><b>'+ic(c.icon)+" "+E(c.name)+'</b><p class="small muted">'+E(c.about)+"</p></div>"+vip+act+"</section>";
  }
  function peopleRow(p){
    let act="";
    if(p.friend==="friends")act='<span class="lc153-ok">'+ic("check")+" Friends</span>";
    else if(p.friend==="sent")act='<span class="small muted">Request sent</span>';
    else if(p.friend==="asked")act='<button type="button" class="btn btn-primary btn-sm" data-lc153-accept="'+E(p.uid)+'">Accept</button>';
    else if(p.allow!==false)act='<button type="button" class="btn btn-ghost btn-sm" data-lc153-add="'+E(p.uid)+'">'+ic("user-plus")+" Add friend</button>";
    return'<li class="'+(p.badge==="vip"?"is-vip":p.badge==="pro"?"is-pro":"")+'"><span class="lc153-av">'+E((p.name||"?").slice(0,1).toUpperCase())+"</span><div><b>"+E(p.name)+"</b> "+badgeHTML(p.badge)+"<small>"+(p.rating?p.rating+" Elo · ":"")+"active "+ago(p.active)+"</small></div>"
      +'<div class="lc153-pa">'+act+(p.friend==="friends"||p.badge==="coach"?'<button type="button" class="btn btn-quiet btn-sm" data-lc153-msg="'+E(p.uid)+'" data-name="'+E(p.name)+'">Message</button>':"")+"</div></li>";   /* 9.134.0: friends first, then private messages */
  }
  async function paintPeople(box){
    box.innerHTML='<p class="muted small">Loading…</p>';
    const q=(Q("[data-lc153-ppl-q]",PAGE&&PAGE.view)||{}).value||"",paid=!!(Q("[data-lc153-ppl-paid]",PAGE&&PAGE.view)||{}).checked;
    const r=await rpc("lc153_members",{p_q:q,p_paid:paid});
    if(!box.isConnected)return;
    box.innerHTML=r&&r.ok?(r.members.length?'<ul class="lc153-ppl">'+r.members.map(peopleRow).join("")+"</ul>":'<p class="small muted">'+(q?"Nobody with that name.":"No other members active yet.")+"</p>"):'<p class="form-msg is-bad">Could not load the members. Try again.</p>';
  }
  function feedHost(view){
    const host=Q("[data-lc153-feed]",view);if(!host||!ORIG)return;
    try{if(PAGE&&PAGE.inner)PAGE.inner()}catch(e){}
    try{Store.set("lc39-comm","main")}catch(e){}
    host.innerHTML="";
    let d=null;try{d=ORIG(host)}catch(e){console.error(e)}
    if(PAGE)PAGE.inner=typeof d==="function"?d:null;
  }
  function paintTab(tab,opt){
    if(!PAGE)return;const view=PAGE.view,body=Q("[data-lc153-body]",view);if(!body)return;
    if(!/^(general|milestones|blunders|brilliant|people)$/.test(tab))tab="general";
    PAGE.tab=tab;ls.set(KTAB,tab);
    const tb=Q(".lc153-tabs",view);if(tb)tb.outerHTML=tabsHTML(tab);
    const bn=Q("[data-lc153-ban]",view);if(bn)bn.innerHTML=bannerHTML();
    if(tab==="people"){body.innerHTML='<div class="lc153-pq"><input class="input" data-lc153-ppl-q placeholder="Search a name" aria-label="Search a name"><label class="lc153-ck small"><input type="checkbox" data-lc153-ppl-paid> Book, Pro and VIP members only</label></div><div data-lc153-ppl></div>';paintPeople(Q("[data-lc153-ppl]",body));return}
    body.innerHTML=chanHeadHTML(tab)+'<div data-lc153-chan></div><div class="lc153-feed" data-lc153-feed data-ch="'+tab+'"></div>';
    feedHost(view);markSeen();
    afterFeed(Object.assign({ch:tab},opt||{}));
  }
  /* once LC39 drew its feed: pick the channel, then a ready draft or a thread */
  function afterFeed(opt){
    opt=opt||{};let n=0,picked=false;
    const t=setInterval(()=>{
      n++;const host=PAGE&&Q("[data-lc153-feed]",PAGE.view);if(!host||n>80){clearInterval(t);return}
      if(!picked){const pill=Q('[data-c-cat="'+opt.ch+'"]',host);if(!pill)return;picked=true;pill.click();return}
      if(!Q("[data-c-feed]",host)||!Q('[data-c-cat="'+opt.ch+'"].on',host))return;
      clearInterval(t);
      if(opt.post){const b=D.createElement("button");b.type="button";b.hidden=true;b.setAttribute("data-open",String(opt.post));host.appendChild(b);b.click();b.remove();return}
      if(opt.draft||opt.compose)openComposer(host,opt.draft||{cat:opt.ch});
    },100);
  }
  function openComposer(host,dr){
    const open=Q("[data-c-open]",host);if(!open)return;open.click();
    const f=Q("[data-c-form]",host);if(!f)return;
    const sel=Q("[data-c-cat-sel]",f),ti=Q("[data-c-title]",f),tx=Q("[data-c-text]",f);
    if(sel&&dr.cat&&QA("option",sel).some(o=>o.value===dr.cat))sel.value=dr.cat;
    if(ti&&dr.title)ti.value=dr.title;
    if(tx&&dr.body){tx.value=dr.body;const i=dr.body.indexOf(": \n");try{tx.focus();if(i>=0)tx.setSelectionRange(i+2,i+2)}catch(e){}}else if(ti)try{ti.focus()}catch(e){}
    try{f.scrollIntoView({block:"center"})}catch(e){}
  }
  function pollHTML(id,poll,mayVote){
    if(!poll||!Array.isArray(poll.options))return"";
    const tot=(poll.counts||[]).reduce((a,b)=>a+(+b||0),0);
    return'<div class="lc153-poll" data-lc153-poll="'+E(id)+'">'+poll.options.map((o,i)=>{const n=+(poll.counts||[])[i]||0,pc=tot?Math.round(n/tot*100):0;
      return'<button type="button" class="lc153-opt'+(poll.my===i?" is-my":"")+'" data-lc153-vote="'+E(id)+'" data-opt="'+i+'"'+(mayVote?"":" disabled")+'><span class="lc153-fill" style="width:'+pc+'%"></span><span class="lc153-ot">'+E(o)+"</span><b>"+n+"</b></button>"}).join("")
      +'<small class="muted">'+tot+(tot===1?" vote":" votes")+(mayVote?"":" · members vote")+"</small></div>";
  }
  /* badges, banners, polls, report buttons, rights and empty states on what LC39 drew (every change is guarded: the page watches its own DOM) */
  function decorate(){
    if(!PAGE)return;const view=PAGE.view,host=Q("[data-lc153-feed]",view);
    const chan=Q("[data-lc153-chan]",view),bar=Q("#lc46-bar",view);if(chan&&bar&&bar.parentNode!==chan)chan.appendChild(bar);
    const bt=bar&&Q(".lc46-row b",bar);if(bt&&bt.textContent!=="Direct messages")bt.textContent="Direct messages";   /* the four channels replace LC46's chat channels here */
    const fb=Q("[data-lc149-cbar]",view),hd=Q("[data-lc153-hdb]",view);if(fb&&hd&&fb.parentNode!==hd)hd.appendChild(fb);
    if(!host)return;const ch=host.getAttribute("data-ch")||"general",r=can(ch),t=myTier();
    QA(".lc39-post",host).forEach(a=>{
      if(a.__lc153)return;const o=Q("[data-open]",a)||Q("[data-like]",a);const id=o&&(o.getAttribute("data-open")||o.getAttribute("data-like"));const inf=INFO.p[id];if(!inf)return;a.__lc153=1;
      const nm=Q(".lc39-pr b",a);if(nm&&inf.b)nm.insertAdjacentHTML("afterend"," "+badgeHTML(inf.b));
      if(inf.b)a.classList.add("lc153-p-"+inf.b);
      const act=Q(".lc39-act",a);
      if(inf.poll){const pt=Q(".lc39-pt",a)||Q(".lc39-bodytxt",a)||Q("h2",a);if(pt)pt.insertAdjacentHTML("afterend",pollHTML(id,inf.poll,r.like))}
      if(act&&inf.k&&inf.b!=="coach")act.insertAdjacentHTML("beforeend",'<span class="lc153-ans">'+ic("circle-check")+" Kyenzo answered</span>");
      if(act&&!inf.mine&&r.report)act.insertAdjacentHTML("beforeend",'<button type="button" class="lc153-flag" data-lc153-report="p" data-ref="'+E(id)+'" aria-label="Report this post">'+ic("flag")+"</button>");
      if(!r.like)QA("[data-like]",a).forEach(b=>{b.disabled=true;b.title="Members like and vote"});
    });
    QA(".lc39-cmt",host).forEach(c=>{
      if(c.__lc153)return;const l=Q('[data-like][data-k="c"]',c);const id=l&&l.getAttribute("data-like");const inf=id&&INFO.c[id];if(!inf)return;c.__lc153=1;
      const nm=Q("b",c);if(nm&&inf.b)nm.insertAdjacentHTML("afterend"," "+badgeHTML(inf.b));if(inf.coach)c.classList.add("lc153-coach");
      const act=Q(".lc39-act",c);if(act&&!inf.mine&&r.report)act.insertAdjacentHTML("beforeend",'<button type="button" class="lc153-flag" data-lc153-report="c" data-ref="'+E(id)+'" aria-label="Report this comment">'+ic("flag")+"</button>");
      if(!r.like)QA("[data-like]",c).forEach(b=>{b.disabled=true});
    });
    const comp=Q(".lc39-comp",host);
    if(comp){const want=!r.post;if(comp.hidden!==want)comp.hidden=want;
      if(r.poll&&!Q("[data-lc153-polladd]",comp)){const row=Q("[data-c-form] .btn-row",comp);if(row)row.insertAdjacentHTML("beforebegin",'<div class="lc153-pollmake" data-lc153-polladd><button type="button" class="btn btn-ghost btn-sm" data-lc153-polltoggle>'+ic("square-poll-vertical")+' Add a poll</button><div data-lc153-pollbox hidden><input class="input" data-lc153-po maxlength="80" placeholder="Option 1"><input class="input" data-lc153-po maxlength="80" placeholder="Option 2"><input class="input" data-lc153-po maxlength="80" placeholder="Option 3 (optional)"><input class="input" data-lc153-po maxlength="80" placeholder="Option 4 (optional)"></div></div>')}
      const sel=Q("[data-c-cat-sel]",comp);if(sel&&sel.value!==ch&&QA("option",sel).some(o=>o.value===ch))sel.value=ch}
    if(t==="free"&&!r.post&&!Q("[data-lc153-ro]",host)){const pills=Q(".lc39-pills",host);if(pills&&pills.parentNode){const d=D.createElement("div");d.setAttribute("data-lc153-ro","");d.className="lc153-ro small";d.innerHTML=ic("eye")+" You read along. "+'<button type="button" class="lc153-lnk" data-lc153-up>How to post here</button>';pills.parentNode.insertBefore(d,pills.nextSibling)}}
    const cf=Q(".lc39-cform",host);
    if(cf&&!r.reply&&!cf.__lc153){cf.__lc153=1;cf.innerHTML='<p class="small muted">'+ic("lock")+" Members reply here. "+'<button type="button" class="lc153-lnk" data-lc153-up>How to join the conversation</button></p>'}
    const em=Q(".lc39-empty",host);if(em&&!em.__lc153){em.__lc153=1;em.textContent=CH(ch).empty+(r.post?"":" Free members read along.")}
    const fd=Q("[data-c-feed]",host),posts=fd?QA(":scope>.lc39-post",fd).length:0;
    if(fd&&posts>0&&posts<3&&!Q("[data-lc153-few]",fd)){const d=D.createElement("p");d.className="small muted lc153-few";d.setAttribute("data-lc153-few","");d.textContent="This channel is just getting started."+(r.post?" Your post helps the next member.":"");fd.appendChild(d)}
    if(ls.get(KVIP,false))vipFirst(host);
  }
  function vipFirst(host){
    const feed=Q("[data-c-feed]",host);if(!feed||feed.__vip===feed.children.length)return;
    const posts=QA(":scope>.lc39-post",feed);const vip=posts.filter(p=>p.classList.contains("lc153-p-vip")&&!p.classList.contains("is-pin"));
    const firstNon=posts.find(p=>!p.classList.contains("is-pin"));feed.__vip=feed.children.length;if(!firstNon)return;
    vip.forEach(p=>{if(p!==firstNon)feed.insertBefore(p,firstNon)});
  }
  /* ================= Today: the daily cards on top of the community (9.119.0) =================
     The app opens on the community, so the daily things of Home show here too. LC148 (today's puzzle
     from your own mistakes + your latest game), LC149 (the Move of the day) and LC126 (today's training
     session, My Mistakes, the pre-game focus) paint into these empty boxes with their own code
     (window.__lcDailyHost); an empty box stays hidden, and the block hides when all are empty. */
  const KTMIN="lc153-today-min";
  function todayHTML(){
    const min=!!ls.get(KTMIN,false);
    return '<section class="lc153-today'+(min?" is-min":"")+'" data-lc153-today aria-label="Today" hidden><div class="lc153-todayhd"><p class="lc153-k">'+ic("sun")+' Today</p><button type="button" class="lc153-lnk small" data-lc153-todaymin aria-expanded="'+!min+'">'+(min?"Show":"Hide")+"</button></div>"
      +'<div class="lc153-todayb" data-lc153-todayb><section class="lc148-home" data-lc148-home></section><section class="lc149-home" data-lc149-motd></section><section class="section" data-lc126-home></section></div></section>';
  }
  function dailyHost(){
    if(route()!=="community")return null;const v=Q("#view"),b=v&&Q("[data-lc153-todayb]",v);return b||null;
  }
  function todayShow(view){
    const t=view&&Q("[data-lc153-today]",view);if(!t)return;
    const b=Q("[data-lc153-todayb]",t),any=!!b&&QA(":scope>*",b).some(x=>x.children.length||String(x.textContent||"").trim());
    if(t.hidden===any)t.hidden=!any;
  }
  function watchToday(view){
    const t=Q("[data-lc153-today]",view);if(!t)return()=>{};
    let mo=null;try{mo=new MutationObserver(()=>todayShow(view));mo.observe(t,{childList:true,subtree:true,characterData:true})}catch(e){}
    setTimeout(paintToday,60);
    return()=>{try{if(mo)mo.disconnect()}catch(e){}};
  }
  function paintToday(){
    try{if(typeof LC148!=="undefined"&&LC148.daily)LC148.daily()}catch(e){}
    try{if(typeof LC149!=="undefined"&&LC149.daily)LC149.daily()}catch(e){}
    try{if(typeof LC126!=="undefined"&&LC126.daily)LC126.daily()}catch(e){}
  }

  function mount(view){
    if(!signed()&&!owner()){
      view.innerHTML='<div class="lc153">'+headHTML()+todayHTML()+'<div data-lc153-lock><p class="muted">Loading…</p></div><div data-lc153-gate></div></div>';
      anon("lc153_teaser",{}).then(T=>{const b=Q("[data-lc153-lock]",view);if(!b)return;const st=statLines((T||{}).stats),ky=((T||{}).kyenzo||[]).slice(0,3);
        b.innerHTML='<section class="panel pad lc153-lock"><h2>Where serious improvers train together</h2><ul class="lc153-why">'+CHANNELS.map(c=>"<li>"+ic(c.icon)+" <span><b>"+E(c.name)+"</b>: "+E(c.about)+"</span></li>").join("")+"</ul>"
          +(st.length?'<p class="lc153-stats">'+st.map(E).join(" · ")+"</p>":"")+(ky.length?'<div class="lc153-peek"><b class="small">From Kyenzo</b>'+ky.map(x=>"<p>"+ic("chess-king")+" "+E(x.title)+' <small class="muted">'+ago(x.created)+"</small></p>").join("")+"</div>":"")+'<p class="small muted">Sign in to read every channel.</p></section>'});
      let d=null;try{if(ORIG)d=ORIG(Q("[data-lc153-gate]",view))}catch(e){}
      const wt=watchToday(view);
      return()=>{wt();try{if(typeof d==="function")d()}catch(e){}};
    }
    const draft=ss.get(KDRAFT);ss.set(KDRAFT,null);
    const go=ss.get("lc153-go");ss.set("lc153-go",null);
    let tab=(go&&go.tab)||(draft&&draft.cat)||ls.get(KTAB,"")||"general";
    view.innerHTML='<div class="lc153">'+headHTML()+todayHTML()+'<div data-lc153-ban>'+bannerHTML()+"</div>"+tabsHTML(tab)+"<div data-lc153-body></div></div>";
    PAGE={view:view,tab:tab,inner:null};
    const mo=new MutationObserver(()=>{try{decorate()}catch(e){}});mo.observe(view,{childList:true,subtree:true});PAGE.mo=mo;
    const opt={};if(draft&&can(draft.cat).post)opt.draft=draft;if(go&&go.post)opt.post=go.post;if(go&&go.compose)opt.compose=true;
    paintTab(tab,opt);
    if(draft&&!can(draft.cat).post)setTimeout(()=>upsell("read_only"),700);
    refreshMe().then(m=>{if(!PAGE||PAGE.view!==view||!m)return;
      const hd=Q(".lc153-hd",view);if(hd)hd.outerHTML=headHTML();const bn=Q("[data-lc153-ban]",view);if(bn)bn.innerHTML=bannerHTML()});
    const wt=watchToday(view);
    return()=>{wt();try{mo.disconnect()}catch(e){}try{if(PAGE&&PAGE.inner)PAGE.inner()}catch(e){}PAGE=null};
  }
  function wrapMount(){
    try{
      if(typeof MOUNT==="undefined")return;
      const cur=MOUNT.community;
      if(typeof cur==="function"&&!cur.__lc153){ORIG=cur;const f=function(v){return mount(v)};f.__lc153=true;MOUNT.community=f}
      if(!MOUNT["mod-queue"])MOUNT["mod-queue"]=mountQueue;
    }catch(e){}
  }

  /* ================= the Mod Queue (owner) ================= */
  function mountQueue(view){
    if(!owner()){view.innerHTML='<section class="panel pad"><h1>Mod Queue</h1><p>Only Kyenzo sees this page.</p></section>';return}
    view.innerHTML='<div class="lc153 lc153-mq"><header class="lc153-hd"><div><h1>Mod Queue</h1><p class="muted small">Reported posts and comments. A person is paused automatically after enough unique reports; you decide.</p></div><div class="lc153-hdb"><a class="btn btn-ghost btn-sm" href="#community">Community</a><button type="button" class="btn btn-quiet btn-sm" data-lc153-settings aria-label="Community settings">'+ic("gear")+'</button></div></header><div data-lc153-mq><p class="muted">Loading…</p></div></div>';
    paintQueue(view);
  }
  async function paintQueue(view){
    const box=Q("[data-lc153-mq]",view);if(!box)return;
    const r=await rpc("lc153_modqueue",{});if(!box.isConnected)return;
    if(!r||!r.ok){box.innerHTML='<p class="form-msg is-bad">Could not read the queue (is the LC153 SQL live? Are you signed in as the owner?)</p>';return}
    const RN={spam:"Spam",toxic:"Toxic",offtopic:"Off-topic",abuse:"Abuse"};
    box.innerHTML='<p class="small muted">'+r.items.length+(r.items.length===1?" item":" items")+" · "+(+r.locks||0)+(+r.locks===1?" person":" people")+" paused right now</p>"
      +(r.items.length?'<ul class="lc153-q">'+r.items.map(x=>'<li class="'+(x.locked?"is-locked":"")+'"><div><b>'+E(x.author)+"</b> "+badgeHTML(x.badge)+(x.locked?' <span class="lc153-bdg b-lock">Paused until '+E(untilText(x.until))+"</span>":"")
        +"<small>"+(x.kind==="c"?"Comment":"Post")+" in "+E(CH(x.channel).name)+" · "+x.reporters+(x.reporters===1?" person":" people")+" reported · "+Object.keys(x.reasons||{}).map(k=>E(RN[k]||k)+(x.reasons[k]>1?" ×"+x.reasons[k]:"")).join(", ")+" · "+ago(x.last_at)+"</small>"
        +'<p class="small lc153-mqbody">'+E(x.body||"(deleted)")+"</p>"+((x.notes||[]).length?'<p class="small muted">'+x.notes.map(E).join(" · ")+"</p>":"")+"</div>"
        +'<div class="lc153-mqa"><button type="button" class="btn btn-primary btn-sm" data-lc153-mod="approve" data-kind="'+x.kind+'" data-ref="'+x.ref+'">Approve & Lift Lock</button><button type="button" class="btn btn-ghost btn-sm" data-lc153-mod="keep" data-kind="'+x.kind+'" data-ref="'+x.ref+'">Keep Restricted</button><button type="button" class="btn btn-quiet btn-sm" data-lc153-mod="dismiss" data-kind="'+x.kind+'" data-ref="'+x.ref+'">Dismiss Reports</button>'
        +(x.post_id?'<button type="button" class="btn btn-quiet btn-sm" data-lc153-openpost="'+x.post_id+'" data-ch="'+E(x.channel)+'">Open</button>':"")+"</div></li>").join("")+"</ul>":"<p>Nothing to review. 🎉</p>");
  }

  /* ================= pushes toward the community ================= */
  let LASTA=null;
  function askCardHTML(){
    const r=can("blunders");
    return'<section class="panel pad lc153-ask"><p><b>'+ic("comments")+" Questions about this game?</b> "+(r.post?"Post it in Blunders & Questions: I answer there myself.":"In the community I answer questions about your games myself. Free members read along.")+"</p>"
      +'<div class="btn-row"><button type="button" class="btn btn-primary btn-sm" data-lc153-ask="blunders">'+(r.post?"Ask about this game":"Ask in the community")+"</button>"
      +(can("brilliant").post?'<button type="button" class="btn btn-ghost btn-sm" data-lc153-ask="brilliant">'+ic("wand-magic-sparkles")+" Share a move from it</button>":'<a class="btn btn-ghost btn-sm" href="#community" data-lc153-tab-go="blunders">See the questions</a>')+"</div></section>";
  }
  function wrapReport(){
    try{
      if(typeof V34==="undefined"||!V34.reportExtra||V34.reportExtra.__lc153)return;
      const ox=V34.reportExtra;
      V34.reportExtra=function(T){let h="";try{h=ox.call(V34,T)||""}catch(e){}
        try{if(T&&T.A&&T.A.moves&&T.A.moves.length){LASTA=T.A;h+=askCardHTML()}}catch(e){}
        return h};
      V34.reportExtra.__lc153=1;
    }catch(e){}
  }
  function homeCard(view){
    if(!signed()||Q("[data-lc153-home]",view))return;const m=me();if(!m||m.uid!==uidNow())return;
    const st=statLines(m.stats),un=unread(),w=can("general").post;
    const d=D.createElement("section");d.className="panel pad lc153-home";d.setAttribute("data-lc153-home","");
    d.innerHTML='<p class="lc153-k">'+ic("users")+" Community</p><p>"+(un?"<b>New posts since your last visit.</b> ":"")+(st.length?E(st[0])+". ":"")+(w?"Share a win, ask about a game or post a brilliant move.":"Read what serious improvers ask and what Kyenzo answers.")+'</p><div class="lc153-quick">'
      +CHANNELS.map(c=>'<a class="btn btn-ghost btn-sm" href="#community" data-lc153-tab-go="'+c.id+'">'+ic(c.icon)+" "+E(c.short)+"</a>").join("")+"</div>";
    const after=Q("[data-lc148-home]",view);
    if(after&&after.parentNode===view)after.insertAdjacentElement("afterend",d);else view.insertBefore(d,view.firstChild);
  }
  function sysLine(view){
    if(!signed()||Q("[data-lc153-sys]",view))return;
    const d=D.createElement("section");d.className="panel pad lc153-sys";d.setAttribute("data-lc153-sys","");
    d.innerHTML='<p class="small"><b>'+ic("comments")+" Stuck on a Working Point?</b> "+(can("blunders").post?"Ask me in Blunders & Questions.":"See what other members asked in Blunders & Questions.")+' <a class="lc153-lnk" href="#community" data-lc153-tab-go="blunders">Open it</a></p>';
    view.appendChild(d);
  }
  function upgradesCard(view,vip){
    if(Q("[data-lc153-upcard]",view))return;
    const d=D.createElement("section");d.className="panel pad lc153-upcard";d.setAttribute("data-lc153-upcard","");
    d.innerHTML='<p class="lc153-k">'+ic("users")+" The community</p><h3>Where serious improvers train together</h3>"
      +'<ul class="lc153-why"><li>'+ic("eye")+" <span><b>Free</b>: read every channel.</span></li><li>"+ic("book-open")+" <span><b>The book</b>: post and reply.</span></li><li>"+ic("crown")+" <span><b>Pro</b>: everything, polls, the blue banner. Ask me about your games: I answer myself.</span></li><li>"+ic("star")+" <span><b>VIP</b>: everything, the gold banner, the Priority badge: "+(vip?"your":"VIP")+" questions come first.</span></li></ul>";
    const first=Q("[data-lc148-inside]",view);if(first&&first.parentNode)first.insertAdjacentElement("afterend",d);else{const h=Q("h1",view);if(h&&h.parentNode)h.parentNode.insertBefore(d,h.nextSibling);else view.appendChild(d)}
  }

  /* ================= events ================= */
  function closeSheets(){try{D.querySelectorAll(".sheet-wrap [data-close]").forEach(x=>x.click())}catch(e){}}
  function goTab(tab,extra){ss.set("lc153-go",Object.assign({tab:tab},extra||{}));if(route()==="community"&&PAGE){const g=ss.get("lc153-go");ss.set("lc153-go",null);paintTab(tab,{post:g&&g.post,compose:g&&g.compose})}else location.hash="#community"}
  function draftTo(dr){if(!can(dr.cat).post){upsell("read_only");return}if(route()==="community"&&PAGE){paintTab(dr.cat,{draft:dr})}else{ss.set(KDRAFT,dr);location.hash="#community"}}
  async function onClick(e){
    const t=e.target&&e.target.closest?e.target:null;if(!t)return;
    const pro=t.closest("[data-lc153-pro]");if(pro){e.preventDefault();closeSheets();
      try{if(typeof LC90!=="undefined"&&LC90.open){LC90.open({from:pro.getAttribute("data-lc153-pro")||"community"});return}}catch(x){}location.hash="#upgrades";return}
    const tb=t.closest("[data-lc153-tab]");if(tb&&PAGE&&PAGE.view.contains(tb)){e.preventDefault();paintTab(tb.getAttribute("data-lc153-tab"));return}
    const tm=t.closest("[data-lc153-todaymin]");if(tm){e.preventDefault();const box=tm.closest("[data-lc153-today]"),min=!(box&&box.classList.contains("is-min"));ls.set(KTMIN,min);if(box){box.classList.toggle("is-min",min);tm.textContent=min?"Show":"Hide";tm.setAttribute("aria-expanded",String(!min))}return}
    const tg=t.closest("[data-lc153-tab-go]");if(tg){e.preventDefault();goTab(tg.getAttribute("data-lc153-tab-go"));return}
    const qk=t.closest("[data-lc153-quick]");if(qk){e.preventDefault();const ch=qk.getAttribute("data-lc153-quick");if(!can(ch).post){upsell("read_only");return}const h=PAGE&&Q("[data-lc153-feed]",PAGE.view);if(h)openComposer(h,{cat:ch});return}
    const ms=t.closest("[data-lc153-ms]");if(ms){e.preventDefault();const k=ms.getAttribute("data-lc153-ms");let v="";
      try{if(k==="peak"){const p=App.profile&&(App.profile.elo||App.profile.rating);v=p?String(p):""}if(k==="streak"){const s=App.streakDays&&App.streakDays();v=s?String(s):""}}catch(x){}
      const h=PAGE&&Q("[data-lc153-feed]",PAGE.view);if(h)openComposer(h,milestoneDraft(k,v));return}
    const ask=t.closest("[data-lc153-ask]");if(ask){e.preventDefault();const cat=ask.getAttribute("data-lc153-ask");if(!can(cat).post){upsell("read_only");return}draftTo(gameDraft(LASTA,cat));return}
    if(t.closest("[data-lc153-up]")){e.preventDefault();upsell("read_only");return}
    if(t.closest("[data-lc153-queue]")){e.preventDefault();ownerQueue();return}
    if(t.closest("[data-lc153-settings]")){e.preventDefault();ownerSettings();return}
    const op=t.closest("[data-lc153-openpost]");if(op){e.preventDefault();closeSheets();goTab(op.getAttribute("data-ch")||"blunders",{post:+op.getAttribute("data-lc153-openpost")});return}
    if(t.closest("[data-lc153-polltoggle]")){e.preventDefault();const b=Q("[data-lc153-pollbox]",t.closest("[data-lc153-polladd]"));if(b){b.hidden=!b.hidden;if(!b.hidden){const i=Q("input",b);if(i)i.focus()}}return}
    const vt=t.closest("[data-lc153-vote]");if(vt){e.preventDefault();if(vt.disabled)return;const id=vt.getAttribute("data-lc153-vote");
      const r=await rpc("lc153_poll_vote",{p_post:+id,p_opt:+vt.getAttribute("data-opt")});
      if(r&&r.ok){if(INFO.p[id])INFO.p[id].poll=r.poll;const box=vt.closest("[data-lc153-poll]");if(box)box.outerHTML=pollHTML(id,r.poll,true)}else if(r&&r.error==="read_only")upsell("read_only");else say("Could not save your vote.","bad");return}
    const rp=t.closest("[data-lc153-report]");if(rp){e.preventDefault();reportSheet(rp.getAttribute("data-lc153-report"),rp.getAttribute("data-ref"));return}
    if(t.closest("[data-lc153-rsend]")){e.preventDefault();const box=t.closest(".lc153-rep"),msg=Q("[data-lc153-rmsg]",box),why=(Q("input[name=lc153r]:checked",box)||{}).value||"spam";
      const r=await rpc("lc153_report",{p_kind:box.getAttribute("data-kind"),p_ref:+box.getAttribute("data-ref"),p_reason:why,p_note:(Q("[data-lc153-rnote]",box)||{}).value||""});
      if(r&&r.ok){msg.className="form-msg is-good";msg.textContent=r.already?"You reported this before. Thank you.":"Thank you. Kyenzo will look at it.";setTimeout(closeSheets,1200)}else{msg.className="form-msg is-bad";msg.textContent=r&&r.error==="slow_down"?"That is enough reports for today.":r&&r.error==="own"?"You cannot report yourself.":"Could not send the report."}return}
    const md=t.closest("[data-lc153-mod]");if(md){e.preventDefault();md.disabled=true;
      const r=await rpc("lc153_mod_action",{p_kind:md.getAttribute("data-kind"),p_ref:+md.getAttribute("data-ref"),p_action:md.getAttribute("data-lc153-mod")});
      if(r&&r.ok){say(r.status==="kept"?"Kept restricted, the item is hidden.":r.status==="approved"?"Approved: the lock is lifted.":"Reports dismissed.","good");refreshMe(true);const v=md.closest(".lc153-mq");if(v)paintQueue(v.parentNode)}else{md.disabled=false;say("Could not save that.","bad")}return}
    if(t.closest("[data-lc153-csave]")){e.preventDefault();const box=t.closest(".lc153-set"),msg=Q("[data-lc153-cmsg]",box),p={};
      QA("[data-lc153-c]",box).forEach(el=>{const k=el.getAttribute("data-lc153-c");p[k]=el.type==="checkbox"?el.checked:el.type==="number"?(el.value===""?"":String(Math.round(+el.value))):el.value});
      p.book_channels=QA("[data-lc153-bc]",box).filter(x=>x.checked).map(x=>x.getAttribute("data-lc153-bc"));
      const r=await rpc("lc153_cfg_save",{p:p});
      if(r&&r.ok){msg.className="form-msg is-good";msg.textContent="Saved.";refreshMe(true)}else{msg.className="form-msg is-bad";msg.textContent="Could not save (is the LC153 SQL live?)."}return}
    const ad=t.closest("[data-lc153-add]");if(ad){e.preventDefault();ad.disabled=true;const r=await rpc("lc149_friend_request",{p_to:ad.getAttribute("data-lc153-add"),p_via:"community"});
      if(r&&r.ok){ad.outerHTML='<span class="small muted">'+(r.status==="accepted"?"Friends":"Request sent")+"</span>"}else{ad.disabled=false;say(r&&r.error==="limit"?"That is enough requests for today.":"Could not send the request.","bad")}return}
    const ac=t.closest("[data-lc153-accept]");if(ac){e.preventDefault();const r=await rpc("lc149_friend_answer",{p_other:ac.getAttribute("data-lc153-accept"),p_accept:true});if(r&&r.ok)ac.outerHTML='<span class="lc153-ok">'+ic("check")+" Friends</span>";else say("Could not accept that.","bad");return}
    const mg=t.closest("[data-lc153-msg]");if(mg){e.preventDefault();try{LC46._t.showThread(mg.getAttribute("data-lc153-msg"),mg.getAttribute("data-name")||"")}catch(x){say("Messages are not available right now.","bad")}return}
  }
  /* before LC39 sends a post: keep the poll options, so the poll is added to the new post */
  function onCapture(e){
    const s=e.target&&e.target.closest&&e.target.closest("[data-lc153-feed] [data-c-send]");if(!s)return;
    const f=s.closest("[data-c-form]"),box=f&&Q("[data-lc153-pollbox]",f);PENDPOLL=null;
    if(box&&!box.hidden){const o=QA("[data-lc153-po]",box).map(i=>i.value.trim()).filter(Boolean);if(o.length>=2)PENDPOLL={options:o.slice(0,4)};else if(o.length===1){e.preventDefault();e.stopPropagation();say("A poll needs at least two options.","bad")}}
  }
  let PQ=0;
  function onInput(e){
    const q=e.target&&e.target.closest&&e.target.closest("[data-lc153-ppl-q],[data-lc153-ppl-paid]");if(q){clearTimeout(PQ);PQ=setTimeout(()=>{const b=PAGE&&Q("[data-lc153-ppl]",PAGE.view);if(b)paintPeople(b)},350);return}
    const v=e.target&&e.target.closest&&e.target.closest("[data-lc153-vipfirst]");if(v&&e.type==="change"){ls.set(KVIP,!!v.checked);if(PAGE)paintTab(PAGE.tab);return}
  }
  /* the app opens on the community (decided at the first render: App's state is loaded then) */
  let STARTED=false;
  function startScreen(){
    if(STARTED)return;STARTED=true;
    try{
      if(new URLSearchParams(location.search).get("lc153")==="0")ss.set("lc153-off",1);
      /* 9.119.0: the server's setting decides when it is known (start_screen community | home);
         without it (first open on this device, or the LC153 SQL not live yet) the community is the default */
      const m0=me(),m=m0&&m0.uid===uidNow()?m0:null;
      let dm=false,film=false,kids=false;
      try{dm=typeof LC140!=="undefined"&&LC140.dmFirst&&!!LC140.dmFirst()&&!(LC140.roadDone&&LC140.roadDone())}catch(e){}   /* 9.126.0: from the second day on a DM player starts here too */
      try{film=!!sessionStorage.getItem("lc150-film")}catch(e){}
      try{kids=String(location.hash||"").replace(/^#/,"")!==START.hash.replace(/^#/,"")}catch(e){}
      const ok=startOk({off:!!ss.get("lc153-off"),cfgStart:m&&m.cfg?m.cfg.start_screen:"community",hash:START.hash,search:START.search,signed:signed(),
        onboarded:(()=>{try{return !!App.onboarded}catch(e){return false}})(),dm:dm,sim:!!window.__lcSim,film:film,kids:kids});
      if(ok){ls.set(KTAB,"general");location.replace("#community")}
    }catch(e){}
  }
  function css(){
    if(Q("#lc153-css"))return;const s=D.createElement("style");s.id="lc153-css";
    s.textContent="#tabs [data-n5=social]{position:relative}#tabs [data-n5=social] .lc153-mk{position:absolute;top:4px;right:4px;line-height:1;pointer-events:none}#tabs [data-n5=social] .lc153-mk .lc153-dot{margin:0}#n5-panel a[href='#community'] .lc153-mk{margin-left:auto;align-self:center;flex:0 0 auto}"
      +".lc153-dot{display:inline-block;width:9px;height:9px;border-radius:50%;background:#38bdf8;box-shadow:0 0 0 2px #0f172a;margin-left:4px}.lc153-num{font-style:normal;font-size:11px;font-weight:800;background:#ef4444;color:#fff;border-radius:999px;padding:1px 6px;margin-left:4px}"
      +".lc153{display:grid;gap:12px;min-width:0}.lc153-hd{display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap}.lc153-hd h1{margin:0}.lc153-hd p{margin:2px 0 0}.lc153-hdb{display:flex;gap:6px;align-items:center;flex-wrap:wrap}"
      +".lc153-ban{display:flex;gap:10px;align-items:center;flex-wrap:wrap;padding:10px 14px;border-radius:12px;border:1px solid rgba(148,163,184,.3);background:#1e293b}.lc153-ban>span{flex:1;min-width:200px}.lc153-ban>span.lc153-banb{display:flex;gap:6px;flex:0 0 auto;min-width:0}"
      +".lc153-ban.b-pro{border-color:#38bdf8;background:linear-gradient(90deg,rgba(56,189,248,.22),rgba(56,189,248,.06))}.lc153-ban.b-pro>i{color:#38bdf8}"
      +".lc153-ban.b-vip{border-color:#fbbf24;background:linear-gradient(90deg,rgba(251,191,36,.25),rgba(251,191,36,.06))}.lc153-ban.b-vip>i{color:#fbbf24}"
      +".lc153-ban.b-coach{border-color:#fbbf24}.lc153-ban.b-book>i{color:#94a3b8}.lc153-ban.b-locked{border-color:#ef4444;background:rgba(239,68,68,.1)}"
      +".lc153-tabs{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;padding-bottom:2px;min-width:0}.lc153-tabs::-webkit-scrollbar{display:none}"
      +".lc153-t{flex:0 0 auto;display:flex;gap:6px;align-items:center;padding:8px 12px;min-height:44px;border-radius:999px;border:1px solid rgba(148,163,184,.25);background:#1e293b;color:#e2e8f0;font:inherit;font-weight:700;font-size:14px;cursor:pointer;white-space:nowrap}"
      +".lc153-t.on{border-color:#38bdf8;background:rgba(56,189,248,.15)}"
      +".lc153-ch{display:flex;gap:10px;justify-content:space-between;align-items:flex-start;flex-wrap:wrap}.lc153-ch p{margin:2px 0 0}.lc153-k{margin:0 0 4px;font-size:12px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:#38bdf8}"
      +".lc153-bdg{display:inline-block;font-size:10px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;border-radius:6px;padding:1px 6px;vertical-align:middle;margin-left:2px}"
      +".b-coach{background:#fbbf24;color:#0f172a}.b-vip{background:#fbbf24;color:#0f172a}.b-pro{background:#38bdf8;color:#0f172a}.b-book{background:#334155;color:#e2e8f0}.b-lock{background:#7f1d1d;color:#fecaca}"
      +".lc153-p-pro{border-left:3px solid #38bdf8!important}.lc153-p-vip{border-left:3px solid #fbbf24!important;background:linear-gradient(90deg,rgba(251,191,36,.08),transparent 60%)!important}.lc153-p-coach{border-color:rgba(251,191,36,.6)!important}"
      +".lc153-ans{font-size:12px;font-weight:700;color:#4ade80;margin-left:auto}.lc153-coach{border-left:3px solid #fbbf24;padding-left:8px;border-radius:4px;background:rgba(251,191,36,.06)}"
      +".lc153-flag{background:none;border:0;color:#64748b;cursor:pointer;min-width:36px;min-height:36px;font:inherit}.lc153-flag:hover{color:#f87171}"
      +".lc153-poll{display:grid;gap:6px;margin:8px 0}.lc153-opt{position:relative;display:flex;justify-content:space-between;gap:8px;padding:8px 10px;min-height:40px;border-radius:10px;border:1px solid rgba(148,163,184,.3);background:#0f172a;color:#e2e8f0;font:inherit;text-align:left;cursor:pointer;overflow:hidden}"
      +".lc153-opt:disabled{cursor:default}.lc153-opt.is-my{border-color:#38bdf8}.lc153-fill{position:absolute;inset:0 auto 0 0;background:rgba(56,189,248,.18)}.lc153-ot,.lc153-opt b{position:relative}"
      +".lc153-pollmake{display:grid;gap:6px;margin:6px 0}.lc153-pollmake [data-lc153-pollbox]{display:grid;gap:6px}.lc153-pollmake [data-lc153-pollbox][hidden]{display:none}"
      +".lc153-lock{display:grid;gap:10px}.lc153-lock h2{margin:0}.lc153-why{margin:0;padding:0;list-style:none;display:grid;gap:6px}.lc153-why li{display:flex;gap:8px;align-items:flex-start}.lc153-why i{color:#38bdf8;margin-top:3px}"
      +".lc153-stats{margin:0;font-weight:700;color:#38bdf8}.lc153-peek{display:grid;gap:4px;padding:10px;border-radius:10px;background:#0f172a}.lc153-peek p{margin:0}"
      +".lc153-quick{display:flex;gap:6px;flex-wrap:wrap}.lc153-ro{margin:4px 0;color:#cbd5e1}.lc153-few{margin:8px 0}"
      +".lc153-ppl{list-style:none;margin:0;padding:0;display:grid;gap:6px}.lc153-ppl li{display:flex;gap:10px;align-items:center;padding:8px 10px;border-radius:12px;border:1px solid rgba(148,163,184,.2);background:#1e293b}.lc153-ppl li.is-vip{border-color:rgba(251,191,36,.6)}.lc153-ppl li.is-pro{border-color:rgba(56,189,248,.5)}.lc153-ppl li>div{display:grid;min-width:0;flex:1}"
      +".lc153-ppl li>div.lc153-pa{display:flex;flex:0 0 auto;gap:6px;align-items:center}.lc153-av{width:34px;height:34px;border-radius:50%;display:grid;place-items:center;background:#334155;font-weight:800;flex:0 0 auto}.lc153-ok{color:#4ade80;font-size:13px;font-weight:700}"
      +".lc153-pq{display:grid;gap:6px}.lc153-pq .input{width:100%}.lc153-q{list-style:none;margin:0;padding:0;display:grid;gap:8px}.lc153-q li{display:flex;gap:10px;justify-content:space-between;align-items:flex-start;padding:10px;border-radius:10px;background:#0f172a;flex-wrap:wrap}.lc153-q li>div{flex:1;min-width:220px}.lc153-q li>div.lc153-mqa{flex:0 1 auto;min-width:0}.lc153-q li.is-locked{border-left:3px solid #ef4444}.lc153-q small{display:block;color:#94a3b8}.lc153-q p{margin:4px 0 0}.lc153-mqbody{white-space:pre-wrap;color:#cbd5e1}.lc153-mqa{display:flex;gap:6px;flex-wrap:wrap}"
      /* 9.130.0: one calm card with thin lines between its parts (before: a box in a box in a box) */
      +".lc153-today{display:grid;gap:12px;padding:16px 18px;border-radius:18px;border:0;background:#131d31;min-width:0}.lc153-today[hidden]{display:none}.lc153-todayhd{display:flex;justify-content:space-between;align-items:center;gap:8px}.lc153-todayhd .lc153-k{margin:0}"
      +".lc153-todayb{display:grid;gap:8px;min-width:0}.lc153-todayb>:empty{display:none}.lc153-todayb>section{margin:0!important}.lc153-todayb>section:not(:empty)~section:not(:empty){border-top:1px solid rgba(148,163,184,.14);padding-top:12px}.lc153-todayb .lc126-home,.lc153-todayb .lc148-card,.lc153-todayb .lc149-card{background:none;border:0;box-shadow:none;border-radius:0;padding:0}.lc153-today.is-min .lc153-todayb{display:none}"
      +".lc153-lnk{background:none;border:0;padding:0;color:#38bdf8;font:inherit;text-decoration:underline;cursor:pointer}"
      +".lc153 .lc39-ch>div:first-child{display:none}.lc153 [data-c-sw]{display:none!important}.lc153 .lc39-ch{justify-content:flex-end}.lc153 [data-lc153-feed] .lc39-pills{display:none}.lc153 [data-lc153-feed] [data-c-cat-sel]{display:none}.lc153 [data-lc46=channels]{display:none}"
      +".lc153-ask,.lc153-home,.lc153-sys,.lc153-upcard{display:grid;gap:6px;border:1px solid rgba(56,189,248,.35)}.lc153-ask p,.lc153-home p,.lc153-sys p{margin:0}.lc153-upcard h3{margin:0}"
      +".lc153-set{display:grid;gap:10px}.lc153-set label{display:grid;gap:4px}.lc153-set fieldset{display:grid;gap:6px;border:1px solid rgba(148,163,184,.25);border-radius:10px;padding:8px 10px}.lc153-ck{display:flex!important;gap:8px;align-items:center}.lc153-up p{margin:0 0 8px}"
      +".lc153-reasons{display:flex;gap:10px;flex-wrap:wrap;margin:6px 0}.lc153-reasons label{display:flex;gap:6px;align-items:center;min-height:40px}.lc153-rep .input{width:100%}"
      +".lc153 .btn,.lc153-sheet .btn{min-height:44px}"
      +"@media (max-width:560px){.lc153-t span{max-width:150px;overflow:hidden;text-overflow:ellipsis}.lc153-ppl li{flex-wrap:wrap}.lc153-ppl li>div.lc153-pa{width:100%;justify-content:flex-end}.lc153-ban>span.lc153-banb{width:100%}}"
      +"";
    D.head.appendChild(s);
  }
  function init(){
    window.__lcDailyHost=dailyHost;
    css();wrapMount();wrapQuota();wrapReport();
    D.addEventListener("click",onCapture,true);D.addEventListener("click",onClick);D.addEventListener("input",onInput);D.addEventListener("change",onInput);
    window.addEventListener("lc39-signed-in",()=>{refreshMe(true)});
    window.addEventListener("lc39-posted",()=>{setTimeout(()=>refreshMe(true),500)});
    D.addEventListener("visibilitychange",()=>{if(D.visibilityState==="visible")refreshMe()});
    setInterval(()=>{if(D.visibilityState==="visible")refreshMe()},5*60e3);
    try{const tabs=Q("#tabs");if(tabs)new MutationObserver(()=>{const soc=Q('[data-n5="social"]',tabs);if(soc&&!Q("[data-lc153-mark]",soc)&&navMark())paintNav()}).observe(tabs,{childList:true})}catch(e){}
    D.addEventListener("click",e=>{if(e.target&&e.target.closest&&e.target.closest("[data-n5]"))setTimeout(paintNav,40)});
    D.addEventListener("keydown",e=>{if(e.target&&e.target.closest&&e.target.closest("[data-n5]"))setTimeout(paintNav,60)});
    refreshMe().then(()=>{paintNav()});
    paintNav();
  }
  function afterRender(rt){
    try{if(!STARTED)startScreen()}catch(e){}
    try{wrapMount();wrapQuota();wrapReport();paintNav()}catch(e){}
    const view=Q("#view");if(!view)return;
    try{if(rt==="home")homeCard(view)}catch(e){}
    try{if(rt==="system")sysLine(view)}catch(e){}
    try{if(rt==="upgrades")upgradesCard(view,false);if(rt==="vip")upgradesCard(view,true)}catch(e){}
    try{if(rt==="community")refreshMe()}catch(e){}
  }
  return{init:init,afterRender:afterRender,version:VERSION,tier:myTier,refresh:refreshMe,open:goTab,
    _t:{CHANNELS:CHANNELS,peopleRow:peopleRow,rights:rights,statLines:statLines,startOk:startOk,gameDraft:gameDraft,milestoneDraft:milestoneDraft,badgeHTML:badgeHTML,pollHTML:pollHTML,INFO:INFO,me:me,START:START,upsell:upsell}};
})();
/*@@end lc153*/
