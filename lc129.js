/*@@module lc129*/
/* LC129 (9.95.0): the DM funnel end to end, on top of the personal invite link of LC126 (sql/20261209100000_lc129_dm_funnel_triggers.sql).
   1. A person who opens the app through the invite link (?inv=, kept by LC126 in localStorage lc126-inv) "arrives" (lc129_arrive):
      Kyenzo's welcome is in their thread at once, the chip "Kyenzo" (bottom left) opens it. No sign-in needed (value first): the thread
      lives with the invite until they sign in, then it moves into the coach chat (#coach-chat) with the Instagram / TikTok chat.
   2. The first review (LC42, the LAST LOST game first) gives the biggest mistake: LC129 sends its board card and the Trimbot's review
      draft (reviewDraft: the mistake, the better and often counter-intuitive move with its rank on instinct, one practical rule for the
      next game) with lc129_card. Exactly 3 minutes after the arrival the server (lc129_tick, every minute) prepares the feedback:
      a draft for Kyenzo in #dm-funnel (default) or sent by itself (auto). Then the follow-up: free feedback in the app, Pro, "send PRO".
   3. Trigger words: a message that IS a word (PRO, VIP, VAULT, BOOK, KIDS, COACHING, LIST, or Kyenzo's own) gets the details, the
      video / link and the list of every product with its word, in the guest thread and in the coach chat (a database trigger there).
   4. Owner: #dm-funnel (owner menu > DM funnel & trigger words): the flow (on / off, delays, draft or auto, the texts), the words
      (add, edit, on / off, a test box), every invite with its thread, the drafts (Send / Edit / Delete) and his own extra message.
   Suite: python tests/run.py r995, python3 tests/lc129_sql.test.py. */
const LC129=(()=>{
  "use strict";
  const VERSION="9.110.0",ROUTE="dm-funnel",K_INV="lc126-inv",K_SEEN="lc129-seen";
  const D=document,W=window,Q=(s,r)=>(r||D).querySelector(s),QA=(s,r)=>Array.from((r||D).querySelectorAll(s));
  const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const ic=n=>{try{return icon(n)}catch(e){return""}};
  const say=(m,k)=>{try{toast(m,k||"")}catch(e){}};
  const ls={get:(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
  const route=()=>{let h="";try{h=decodeURIComponent(String(location.hash||"").replace(/^#/,"")).toLowerCase()}catch(e){h=""}return h.split(/[\/?&]/)[0]};
  const owner=()=>{try{return !!(LC49.owner()||Admin.active)}catch(e){return false}};
  const sess=()=>{try{return LC26.sync.session()}catch(e){return null}};
  async function tok(){try{return await LC26.sync.token()}catch(e){return""}}
  async function rpc(fn,args){
    try{const t=await tok();if(!t)return{status:401,data:null};
      return await LC26.sync.http("/rest/v1/rpc/"+fn,{method:"POST",headers:{Authorization:"Bearer "+t},body:JSON.stringify(args||{})})}catch(e){return{status:0,data:null}}
  }
  function endpoint(){let u="",k="";try{const c=CONFIG.features.supabase;u=c.url;k=c.anonKey}catch(e){}return/^https:\/\//.test(u||"")&&k?{u:String(u).replace(/\/+$/,""),k:k}:null}
  async function anon(fn,args){
    const ep=endpoint();if(!ep)return null;
    try{const r=await fetch(ep.u+"/rest/v1/rpc/"+fn,{method:"POST",credentials:"omit",headers:{"Content-Type":"application/json",apikey:ep.k,Authorization:"Bearer "+ep.k},body:JSON.stringify(args||{})});return r.ok?await r.json():null}catch(e){return null}
  }
  const dev=()=>{try{return deviceId()}catch(e){return""}};
  const inv=()=>{const v=ls.get(K_INV,null);return v&&v.t&&/^[A-Za-z0-9_-]{8,24}$/.test(v.t)?v:null};
  const fresh=v=>v&&Date.now()-(+v.at||0)<21*864e5;

  /* ================= the Trimbot's review draft (pure) ================= */
  /* 9.96.0: the draft ends with what to do in the next game, per MSPC letter (the same words as LC126's Pre-Game Focus) */
  const FOCUS={
    M:{wp:"See what their last move changed",alarm:"Their last move attacks something of yours or opens a line.",thought:"What does their last move threaten?"},
    S:{wp:"Keep every piece defended",alarm:"A piece of yours has no defender.",thought:"Which of my pieces is loose after my move?"},
    P:{wp:"Checks, captures and attacks first",alarm:"You have a check or a capture you did not look at.",thought:"My checks, captures and attacks first, then theirs."},
    C:{wp:"Calculate one move deeper",alarm:"The line is forcing and you stopped after two moves.",thought:"What is their best reply?"},
    T:{wp:"Time for the moments that decide",alarm:"Under a third of your time is left.",thought:"Is this a critical moment? Then take your time."}};
  /* the other big mistakes of the game: "move 23 (Nf3)" */
  function othersOf(list,card){
    return(list||[]).filter(x=>x&&x.fen&&x.fen!==card.fen).sort((a,b)=>(+b.loss||0)-(+a.loss||0)).slice(0,2).map(x=>{
      const f=x.fen.split(" "),no=+f[5]||0,b=f[1]==="b";let san="";
      try{const c=new Chess(x.fen),u=String(x.played||""),m=/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(u)?c.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]||"q"}):c.move(u,{sloppy:true});if(m)san=m.san}catch(e){}
      return"move "+no+(b?"...":".")+(san||"")}).filter(Boolean);
  }
  function reviewDraft(card,info){
    info=info||{};if(!card||!card.fen)return"";
    const no=+card.no||0,side=card.side==="b"?"b":"w",mv=no?no+(side==="w"?".":"...")+String(card.san||"").replace(/[?!]+$/,""):String(card.san||"");
    const out=[];
    out.push((info.opening?"The game: "+info.opening+(info.result?", "+info.result:"")+". ":"")+"The moment that decided it: move "+mv+".");
    if(card.text)out.push(String(card.text).replace(/\s+/g," ").trim());
    if(card.best)out.push("The better move was "+card.best+"."+(info.better?" "+String(info.better).replace(/\s+/g," ").trim():""));
    if(info.ask)out.push("The question that finds it: "+String(info.ask).replace(/\s+/g," ").trim());
    if(info.others&&info.others.length)out.push("Other mistakes in this game: "+info.others.join(", ")+".");
    const f=FOCUS[info.k]||FOCUS.M;
    out.push("Your Working Point: "+f.wp+".\nAlarm signal: "+f.alarm+"\nActive thought for the next game: “"+f.thought+"”");
    return out.join("\n").slice(0,1300);
  }
  /* the onboarding review's facts around the card: the game, what the better move does, the question that finds it, the MSPC letter */
  function infoFor(card){
    const o={};
    try{const s=Store.get("lc42-onb",null)||{},g=s.g1||{};
      const res=String(g.result||g.res||"").toLowerCase();o.lost=/^(lost|loss|0-1|1-0|resigned|checkmated|timeout)$/.test(res)||g.lost===true||g.win===false;
      o.result=/lost|loss|resign|checkmated|timeout/.test(res)?"lost":res==="won"||res==="win"?"won":res==="draw"?"draw":o.lost?"lost":"";
      o.opening=String(g.opening||g.eco||"").slice(0,60);o.site=String(g.site||g.src||"").slice(0,12);o.when=String(g.date||g.end||"").slice(0,20);
      const b=(s.m&&s.m.list||[]).filter(x=>x&&x.fen===card.fen)[0];
      if(b){try{const d=LC83.diagnose(LC83.item(b,card.side));if(d){o.k=d.k;o.better=d.better||"";o.ask=d.ask||""}}catch(e){}
        if(!o.k)o.k=b.k||"";}
      o.others=othersOf(s.m&&s.m.list,card);
    }catch(e){}
    return o;
  }
  function firstCard(){try{return LC126._t.firstCard()}catch(e){return null}}

  /* ================= the person's side ================= */
  let TH=null,poll=0,busy=false;
  async function arrive(){
    const v=inv();if(!v||!fresh(v)||owner())return;
    if(W.LC210&&W.LC210.on())return;              /* 9.144.0: they are talking already */
    if(v.done&&v.result==="ok")return;            /* signed in: the coach chat has it all */
    const r=await anon("lc129_arrive",{p_token:v.t,p_device:dev()});
    if(r&&!r.ok&&r.error==="unknown"){gone(v.t);return}
    if(r&&r.ok){TH=r;v.arrived=v.arrived||Date.now();ls.set(K_INV,v);chip();if(r.first)setTimeout(()=>{
      /* 9.139.0: never off the schedule, or any page they opened in the meantime (a quick reader of the first review was pulled back into the chat) */
      if(/^(|home|dm|trim|quests)$/.test(route())&&!(typeof LC132!=="undefined"&&LC132.running())&&!(typeof LC140!=="undefined"&&LC140.holdDm()))openSheet()},1400)}
  }
  /* 9.125.1: this device still holds the code of a conversation that is gone on the server (a tester's thread is wiped after 6 hours, somebody
     had his data deleted). Before, the DM then stayed empty for good: no welcome, no answer. Forget the code and start a new one, once per visit. */
  let lost=false;
  function gone(t){
    if(lost)return;lost=true;TH=null;
    try{
      const v=inv();if(v&&v.t===t)ls.set(K_INV,null);
      const s=ls.get("lc136-start",null)||{v:1,platform:"",source:"direct",via:"lc129"};
      if(!s.token||s.token===t||s.lead===t){Object.assign(s,{at:Date.now(),done:0,token:"",lead:"",ok:false,kind:"general",named:"",limited:0});ls.set("lc136-start",s)}
      setTimeout(()=>{try{if(typeof LC136!=="undefined")LC136.run("again")}catch(e){}},0);
    }catch(e){}
  }
  async function sendCard(){
    const v=inv();if(!v||v.cardSent||!v.arrived||!fresh(v))return false;
    const card=firstCard();if(!card)return false;
    const info=infoFor(card),review=reviewDraft(card,info);
    const r=await anon("lc129_card",{p_token:v.t,p_card:card,p_review:review,p_game:{result:info.result||"",site:info.site||"",opening:info.opening||"",lost:!!info.lost,when:info.when||""}});
    if(r&&(r.ok||r.error==="done")){v.cardSent=Date.now();ls.set(K_INV,v);return true}
    return false;
  }
  async function refresh(){
    const v=inv();if(!v||busy)return;busy=true;
    try{const r=await anon("lc129_thread",{p_token:v.t});if(r&&!r.ok&&r.error==="unknown"){gone(v.t);return}if(r&&r.ok){TH=Object.assign(TH||{},r);if(r.claimed){v.done=v.done||Date.now();v.result="ok";ls.set(K_INV,v)}chip();paintSheet(true)}}finally{busy=false}
  }
  const unread=()=>{const m=(TH&&TH.messages)||[],s=+ls.get(K_SEEN,0)||0;return m.filter(x=>x.owner&&x.kind!=="import"&&x.kind!=="start"&&x.id>s).length};   /* 9.100.0: the imported Instagram / Messenger chat is not "new" */
  const mine=()=>{const m=(TH&&TH.messages)||[],s=+ls.get(K_SEEN,0)||0;return m.some(x=>x.owner&&x.kind==="owner"&&x.id>s)};   /* 9.132.0: Kyenzo wrote himself (not an automatic message): that one is shown on every page */
  function chip(){
    const v=inv();let c=Q("#lc129-chip");
    if(W.LC210&&W.LC210.on()){if(c)c.remove();W.LC210.chip();return}
    /* 9.130.1: not on the pages where somebody works (the Social Media Manager and its log-in, the Creator Studio ...): a partner or a reviewer sees his tool there */
    if(!v||!fresh(v)||owner()||!TH||route()===DMR||typeof LC88!=="undefined"&&LC88.work&&LC88.work(route())){if(c)c.remove();return}
    if(!c){c=D.createElement("button");c.type="button";c.id="lc129-chip";c.setAttribute("data-lc129-open","1");D.body.appendChild(c)}
    const n=unread();c.innerHTML=(face(30,"lc129-cf"))+" <span>Kyenzo</span>"+(n?'<b class="lc129-n">'+n+"</b>":"");
    c.setAttribute("aria-label","Messages from Kyenzo"+(n?", "+n+" new":""));c.classList.toggle("is-own",mine());
    try{if(typeof LC135!=="undefined")LC135.onUnread(n)}catch(e){}
  }
  function bubble(m){
    return'<div class="lc129-m'+(m.owner?"":" is-me")+(m.kind==="import"?" is-import":"")+'"><p'+(!m.owner||m.kind==="owner"||m.kind==="import"?" data-lc117-keep":"")+">"+E(m.body).replace(/\n/g,"<br>")+"</p>"
      +(m.cta&&m.cta.card?'<figure data-lc126-card="'+E(JSON.stringify(m.cta.card))+'"></figure>':"")
      +(m.cta&&m.cta.video&&typeof LC147!=="undefined"?LC147.videoHTML(m.cta):"")   /* 9.112.0: Kyenzo's framework video */
      +(m.cta&&m.cta.href?'<a class="btn btn-gold btn-sm" href="'+E(m.cta.href)+'"'+(/^https:/.test(m.cta.href)?' target="_blank" rel="noopener noreferrer"':"")+" data-lc129-cta>"+E(m.cta.label||"Open")+"</a>":"")
      +(m.cta&&m.cta.lc138&&typeof LC138!=="undefined"?LC138.ctaHTML(m):"")   /* 9.102.0: the tour buttons, the schedule card, the Pro offer, the book / free choice */
      +(m.cta&&Array.isArray(m.cta.opts)&&m.cta.opts.length?'<div class="lc129-opts">'+m.cta.opts.slice(0,6).map(o=>'<button type="button" class="btn btn-ghost btn-sm" data-lc129-opt="'+E(String(o.say||"").slice(0,20))+'">'+E(String(o.label||o.say||"").slice(0,40))+"</button>").join("")+"</div>":"")
      +(m.kind==="start"?"":"<small>"+(m.owner&&m.kind!=="owner"&&m.kind!=="import"?"<i class=\"lc129-auto\">Automatic</i> · ":"")+E(new Date(m.at).toLocaleString("en-GB",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"}))+"</small>")+"</div>";   /* 9.134.0: what the app sends says so */
  }
  /* 9.144.0 (LC210): the talk of his link stands in the messages, question by question; one line above it says that the questions are automatic */
  const startLine=(m,i)=>m[i].kind==="start"&&!(i&&m[i-1].kind==="start")?'<p class="lc129-day">'+E(new Date(m[i].at).toLocaleDateString("en-GB",{day:"numeric",month:"long"}))+" · the questions are automatic, your answers go to me</p>":"";
  /* 9.110.0: the DM is a real page (#dm), never a pop-up. The page uses the same markup with .lc129-page, so every module that
     looks for .lc129-sheet (LC135, LC138, LC140, LC141) works on it unchanged. */
  const DMR="dm";
  /* 9.125.0: his face next to his name (LC48: the small photo, 6 KB), the comments icon until the list of photos is known */
  const face=(px,cls)=>{try{return LC48.coach.img("happy",10,px||44,cls||"lc129-face")||ic("comments")}catch(e){return ic("comments")}};
  function sheetHTML(page){
    if(page===undefined){const o=Q(".lc129-sheet");page=o?o.classList.contains("lc129-page"):route()===DMR}
    const v=inv(),m=(TH&&TH.messages)||[],claimed=!!(TH&&TH.claimed);
    return(page?'<div class="lc129-sheet lc129-page" role="region" aria-label="Messages from Kyenzo"><div class="lc129-box"><header><span class="lc129-who">'+face()+'<b>Kyenzo <small class="lc129-sub">Coach · usually answers within a day</small></b></span><a class="btn btn-ghost btn-sm" href="#feedback" data-lc129-fb>'+ic("star")+" Feedback</a></header>"
      :'<div class="lc129-sheet" role="dialog" aria-modal="true" aria-label="Messages from Kyenzo"><div class="lc129-box"><header><span class="lc129-who">'+face()+"<b>Kyenzo</b></span><button type=\"button\" class=\"btn btn-quiet btn-sm\" data-lc129-close aria-label=\"Close\">×</button></header>")
      +'<div class="lc129-top">'+(typeof LC135!=="undefined"?LC135.topHTML():"")+"</div>"
      +'<div class="lc129-list" data-lc129-list>'+(typeof LC135!=="undefined"?LC135.listTop():"")+(m.length?m.map((x,i)=>startLine(m,i)+bubble(x)).join(""):'<p class="small muted">Your messages with Kyenzo show here.</p>')+(typeof LC140!=="undefined"?LC140.dmBottom():"")+"</div>"
      +(claimed?'<p class="small">Your chat is in the coach chat now. <a href="#coach-chat" data-lc129-close>Open it</a></p>'
        :'<form class="lc129-form" data-lc129-say><input name="t" maxlength="1000" autocomplete="off" placeholder="Write to Kyenzo…" aria-label="Your message"><button class="btn btn-primary btn-sm" type="submit">Send</button></form>'
        +(sess()?"":'<p class="small muted">Tip: sign in (Account) to keep this chat with your progress.</p>'))
      +"</div></div>";
  }
  function openSheet(){
    if(Q(".lc129-sheet"))return;
    if(W.__lcHoldDm&&W.__lcHoldDm())return;   /* 9.124.1: never off the New Year offer page by itself */
    if(typeof MOUNT!=="undefined"&&MOUNT[DMR]===mountDm){
      if(route()!==DMR){location.hash="#"+DMR;return}
      const v=Q("#view");if(v){v.innerHTML=sheetHTML(true);afterOpen()}return;   /* the page was taken away while on #dm: draw it again */
    }
    const w=D.createElement("div");w.innerHTML=sheetHTML(false);D.body.appendChild(w.firstChild);afterOpen();
  }
  function mountDm(el){
    if(W.LC210&&W.LC210.mount(el)){D.documentElement.classList.add("lc129-dmr");return()=>{D.documentElement.classList.remove("lc129-dmr");W.LC210.leave()}}   /* 9.144.0: the conversation of his link runs on this page */
    /* a signed-in member talks to Kyenzo in the coach chat; a guest (and a simulation) here */
    if(sess()&&!owner()&&!W.__lcSim&&(!inv()||(TH&&TH.claimed))){setTimeout(()=>{location.replace("#coach-chat")},0);el.innerHTML='<p class="small muted">Opening your messages…</p>';return}
    el.innerHTML=sheetHTML(true);afterOpen();
    D.documentElement.classList.add("lc129-dmr");
    return()=>{D.documentElement.classList.remove("lc129-dmr")};
  }
  /* the page's chat box ends just above the bottom of the screen, whatever the app bar above it measures */
  function fitPage(){const b=Q(".lc129-page .lc129-box");if(!b)return;const top=b.getBoundingClientRect().top+W.scrollY;b.style.height=Math.max(420,Math.round(W.innerHeight-top-14))+"px"}
  function afterOpen(){
    fitPage();
    seen();
    /* the review card at the top of the list is read first; after that the newest message */
    const rv=Q(".lc129-sheet [data-lc135-rev]");if(rv&&!ls.get("lc129-revseen",0)){ls.set("lc129-revseen",1);const l=Q("[data-lc129-list]");if(l)l.scrollTop=0}else scrollEnd();
    refresh().catch(()=>{});
  }
  /* the poll (soft) draws again only when something changed, and a line that is playing on a board (LC158) goes on after it */
  let DRAWN="";
  function paintSheet(soft){const s=Q(".lc129-sheet");if(!s)return;const h=sheetHTML(s.classList.contains("lc129-page"));if(soft===true&&h===DRAWN){seen();return}DRAWN=h;
    let back=null;try{back=typeof LC158!=="undefined"?LC158.hold(s):null}catch(e){back=null}
    const f=Q("[data-lc129-say] input",s),typed=f?f.value:"",l0=Q("[data-lc129-list]",s),y=l0?l0.scrollTop:0,end=!l0||l0.scrollTop+l0.clientHeight>=l0.scrollHeight-40;
    const ask=Q("[data-lc166-ask]",s);s.outerHTML=h;if(back)try{back(Q(".lc129-sheet"))}catch(e){}if(ask){const g=Q(".lc129-sheet [data-lc129-say]");if(g)g.insertAdjacentElement("beforebegin",ask)}   /* the question of LC166 stays where it is */
    fitPage();const n=Q("[data-lc129-say] input");if(n&&typed)n.value=typed;seen();if(end)scrollEnd();else{const l=Q("[data-lc129-list]");if(l)l.scrollTop=y}}
  function seen(){if(Q(".lc129-sheet [data-lc135-rev]"))ls.set("lc129-revon",1);const m=(TH&&TH.messages)||[];if(m.length&&Q(".lc129-sheet")){ls.set(K_SEEN,Math.max(...m.map(x=>+x.id||0)));chip()}}
  function scrollEnd(){const l=Q("[data-lc129-list]");if(l)l.scrollTop=l.scrollHeight}
  function closeSheet(){const s=Q(".lc129-sheet");if(s&&!s.classList.contains("lc129-page"))s.remove()}

  /* ================= #dm-funnel (owner) ================= */
  let AD=null,DAYS=30,OPEN="";
  async function load(){const r=await rpc("lc129_admin",{p_days:DAYS});try{if(typeof LC135!=="undefined")await LC135.ownerLoad(DAYS)}catch(e){}try{if(typeof LC138!=="undefined")await LC138.ownerLoad()}catch(e){}AD=r&&r.data&&r.data.ok?r.data:{error:(r&&r.data&&(r.data.message||r.data.error))||"Could not load"};paint()}
  const ago=t=>{if(!t)return"";const s=(Date.now()-Date.parse(t))/1000;return s<90?"just now":s<5400?Math.round(s/60)+" min ago":s<172800?Math.round(s/3600)+" h ago":Math.round(s/86400)+" days ago"};
  function flowHTML(c){
    const tg=(k,l)=>'<label class="lc129-sw"><input type="checkbox" name="'+k+'"'+(c[k]!==false?" checked":"")+"> "+E(l)+"</label>";
    const mode=(k)=>'<select name="'+k+'"><option value="draft"'+(c[k]!=="auto"?" selected":"")+'>Draft: I check and send</option><option value="auto"'+(c[k]==="auto"?" selected":"")+">Send by itself</option></select>";
    return'<form class="lc129-card" data-lc129-cfg><h2>'+ic("route")+" The flow</h2>"
      +'<div class="lc129-step"><b>1. Welcome</b> (at once, when they open the link)'+tg("welcome_on","On")+'<textarea name="welcome_body" rows="2" maxlength="1500">'+E(c.welcome_body)+"</textarea></div>"
      +'<div class="lc129-step"><b>2. Game feedback</b> '+tg("feedback_on","On")+'<span>after <input type="number" name="feedback_delay_min" min="0" max="120" value="'+E(c.feedback_delay_min)+'"> minutes</span> '+mode("feedback_mode")
      +'<textarea name="feedback_body" rows="3" maxlength="1500">'+E(c.feedback_body)+'</textarea><small>{review} = the Trimbot draft of their last lost game, {name} = their first name. The board card goes with it.</small></div>'
      +'<div class="lc129-step"><b>3. Follow-up: Pro</b> '+tg("pro_on","On")+'<span><input type="number" name="pro_delay_min" min="0" max="1440" value="'+E(c.pro_delay_min)+'"> minutes after the feedback was sent</span> '+mode("pro_mode")
      +'<textarea name="pro_body" rows="3" maxlength="1500">'+E(c.pro_body)+"</textarea></div>"
      +'<div class="lc129-step"><b>4. Trigger words</b> '+tg("triggers_on","On")+'<small>List intro</small><input name="list_intro" maxlength="200" value="'+E(c.list_intro)+'"></div>'
      +'<div class="btn-row"><button class="btn btn-primary btn-sm" type="submit">Save the flow</button></div></form>';
  }
  function wordsHTML(ts){
    return'<div class="lc129-card"><h2>'+ic("hashtag")+' Trigger words</h2><p class="small muted">A message that is the word ("pro", "Pro!") or has it in capitals ("PRO please") gets the text, the video, the button and the list of every product. Once per word per 6 hours per person, at most 4 an hour.</p>'
      +'<div class="lc129-words">'+ts.map(t=>wordForm(t)).join("")+wordForm({id:"",word:"",kind:"product",title:"",body:"",video_url:"",link_href:"",link_label:"",enabled:true,sort:100,hits:0})+"</div>"
      +'<form class="lc129-test" data-lc129-test><input name="t" placeholder="Test a message, e.g. PRO please"><button class="btn btn-ghost btn-sm" type="submit">Test</button><div data-lc129-testout class="small"></div></form></div>';
  }
  /* a menu word: its options (the person replies 1, 2, 3 or taps a button); an empty label drops the option */
  function optRows(o){
    const rows=[0,1,2,3].map(i=>{const x=o[i]||{};return'<fieldset class="lc129-opt"><legend>Option '+(i+1)+'</legend><div class="lc129-wrow"><input name="o'+i+'_label" maxlength="30" placeholder="Label (e.g. Video)" value="'+E(x.label||"")+'"><input name="o'+i+'_video_url" placeholder="Video (https://…)" value="'+E(x.video_url||"")+'"><input name="o'+i+'_href" placeholder="#pro-tour or https://…" value="'+E(x.href||"")+'"><input name="o'+i+'_link_label" maxlength="40" placeholder="Button text" value="'+E(x.link_label||"")+'"></div><textarea name="o'+i+'_body" rows="2" maxlength="1200" placeholder="What they get">'+E(x.body||"")+"</textarea></fieldset>"}).join("");
    return'<div class="lc129-opts-edit"><p class="small muted">The menu text is the details above; the options follow as 1, 2, 3 with buttons. A Video option without a link says the video is on its way and offers the tour.</p>'+rows+"</div>";
  }
  function wordForm(t){
    return'<form class="lc129-word'+(t.enabled?"":" is-off")+'" data-lc129-word="'+E(t.id||"")+'"><div class="lc129-wrow"><input name="word" maxlength="20" placeholder="WORD" value="'+E(t.word)+'" aria-label="Word">'
      +'<input name="title" maxlength="60" placeholder="Title in the list" value="'+E(t.title)+'" aria-label="Title">'
      +'<select name="kind" aria-label="Kind"><option value="product"'+(t.kind==="product"||!t.kind?" selected":"")+'>Product</option><option value="menu"'+(t.kind==="menu"?" selected":"")+'>Choice menu (1, 2, 3)</option><option value="list"'+(t.kind==="list"?" selected":"")+">The list only</option></select>"
      +'<label class="lc129-sw"><input type="checkbox" name="enabled"'+(t.enabled?" checked":"")+"> On</label>"+(t.id?'<small>'+(+t.hits||0)+" answers</small>":"<small>new word</small>")+"</div>"
      +'<textarea name="body" rows="2" maxlength="1200" placeholder="The details">'+E(t.body)+"</textarea>"
      +'<div class="lc129-wrow"><input name="video_url" placeholder="Video (https://…)" value="'+E(t.video_url)+'" aria-label="Video"><input name="link_href" placeholder="#upgrades or https://…" value="'+E(t.link_href)+'" aria-label="Button link"><input name="link_label" maxlength="40" placeholder="Button text" value="'+E(t.link_label)+'" aria-label="Button text"><input name="sort" type="number" min="0" max="999" value="'+E(t.sort)+'" aria-label="Order" style="width:70px"></div>'
      +(t.kind==="menu"?optRows(t.options||[]):"")
      +'<div class="btn-row"><button class="btn btn-ghost btn-sm" type="submit">'+(t.id?"Save":"Add the word")+"</button>"+(t.id?'<button type="button" class="btn btn-quiet btn-sm" data-lc129-wdel="'+E(t.id)+'">Delete</button>':"")+"</div></form>";
  }
  /* 9.96.0: Kyenzo steps in at any moment: the PRO menu, one of its options, or the product list */
  const QUICK=[["PRO",0,"PRO menu"],["PRO",1,"1 · Explanation"],["PRO",2,"2 · Video"],["PRO",3,"3 · Tour"],["LIST",0,"Product list"]];
  function threadsHTML(th){
    const st=t=>t.claimed?'<em class="lc129-tag is-ok">signed in</em>':t.feedback_at?'<em class="lc129-tag is-ok">feedback</em>':t.card?'<em class="lc129-tag">review ready</em>':t.arrived_at?'<em class="lc129-tag">in the app</em>':'<em class="lc129-tag is-dim">link sent</em>';
    return'<div class="lc129-card"><h2>'+ic("comments")+" People from the DMs</h2>"
      +'<div class="lc129-bar"><label>Period <select data-lc129-days><option value="7"'+(DAYS===7?" selected":"")+'>7 days</option><option value="30"'+(DAYS===30?" selected":"")+'>30 days</option><option value="90"'+(DAYS===90?" selected":"")+">90 days</option></select></label><button type=\"button\" class=\"btn btn-ghost btn-sm\" data-lc129-reload>"+ic("rotate")+" Refresh</button></div>"
      +(th.length?th.map(t=>{const drafts=(t.messages||[]).filter(m=>m.status==="draft"),open=OPEN===t.token||drafts.length;
        return'<details class="lc129-th"'+(open?" open":"")+' data-lc129-th="'+E(t.token)+'"><summary><b>'+E(t.name||t.username||"Someone")+"</b> "+(t.username?'<span class="muted">'+E(t.username)+" · "+E(t.site||"")+"</span> ":"")+st(t)+(drafts.length?'<em class="lc129-tag is-new">'+drafts.length+" to send</em>":"")+(t.unread?'<em class="lc129-tag is-new">'+t.unread+" new</em>":"")+(typeof LC135!=="undefined"?LC135.threadTags(t.token):"")+'<small>'+E(ago(t.arrived_at||t.created_at))+"</small></summary>"
          +(t.review?'<div class="lc129-rev"><b>Trimbot draft of their last '+(t.game&&t.game.lost?"lost ":"")+"game</b><p>"+E(t.review).replace(/\n/g,"<br>")+"</p>"+(t.card?'<figure data-lc126-card="'+E(JSON.stringify(t.card))+'"></figure>':"")+"</div>":t.arrived_at?'<p class="small muted">Waiting for the review of their last lost game in the app.</p>':"")
          +'<div class="lc129-list">'+(t.messages||[]).map(m=>m.status==="draft"
            ?'<form class="lc129-m is-draft" data-lc129-draft="'+m.id+'"><b>Draft · '+E(m.kind)+'</b><textarea name="b" rows="4" maxlength="2000">'+E(m.body)+'</textarea><div class="btn-row"><button class="btn btn-primary btn-sm" type="submit">Send</button><button type="button" class="btn btn-quiet btn-sm" data-lc129-ddel="'+m.id+'">Delete</button></div></form>'
            :'<div class="lc129-m'+(m.owner?"":" is-me")+'"><small>'+E(m.owner?(m.kind==="owner"?"You":"Auto · "+m.kind):"Them")+" · "+E(ago(m.at))+"</small><p>"+E(m.body).replace(/\n/g,"<br>")+"</p></div>").join("")+"</div>"
          +'<div class="lc129-quick"><small>Send as Kyenzo:</small>'+QUICK.map(x=>'<button type="button" class="btn btn-quiet btn-sm" data-lc129-send="'+E(x[0])+'" data-n="'+(x[1]||"")+'" data-token="'+E(t.token)+'">'+E(x[2])+"</button>").join("")+"</div>"
          +'<form class="lc129-form" data-lc129-reply="'+E(t.token)+'"><input name="t" maxlength="2000" placeholder="Your own extra message"><button class="btn btn-ghost btn-sm" type="submit">Send as Kyenzo</button></form></details>'}).join("")
        :'<p class="small muted">Nobody yet. Make a personal app link in the Social Media Manager (Inbox › Personal app link) and send it in the DM.</p>')+"</div>";
  }
  function pageHTML(){
    if(!owner())return'<div class="lc129"><p>This page is for the owner.</p></div>';
    if(!AD)return'<div class="lc129"><p class="muted">Loading…</p></div>';
    if(AD.error)return'<div class="lc129"><p class="lc129-err">'+E(AD.error)+'</p><button type="button" class="btn btn-ghost btn-sm" data-lc129-reload>Try again</button></div>';
    return'<div class="lc129" data-lc129-page><p class="lc129-k">Owner · DM funnel</p><h1>DM funnel & trigger words</h1>'
      +'<p class="small muted">From the DM to the app: the personal link, the welcome, the review of their last lost game after '+E(AD.cfg.feedback_delay_min)+" minutes, the Pro follow-up and the trigger words. "+(AD.drafts?"<b>"+AD.drafts+" draft"+(AD.drafts===1?"":"s")+" to send.</b>":"")+"</p>"
      +threadsHTML(AD.threads||[])+flowHTML(AD.cfg||{})+(typeof LC140!=="undefined"?LC140.ownerHTML():"")+(typeof LC141!=="undefined"?LC141.ownerHTML():"")+(typeof LC135!=="undefined"?LC135.ownerHTML():"")+(typeof LC138!=="undefined"?LC138.ownerHTML():"")+wordsHTML(AD.triggers||[])+"</div>";
  }
  function paint(){const v=Q("[data-lc129-root]");if(v){const y=W.scrollY;v.innerHTML=pageHTML();try{W.scrollTo(0,y)}catch(e){}}}
  function mount(el){el.innerHTML='<div data-lc129-root>'+pageHTML()+"</div>";if(owner())load()}
  const val=(f,n)=>{const x=f.elements[n];return x?(x.type==="checkbox"?x.checked:x.value):undefined};

  async function onSubmit(e){
    const f=e.target;if(!f||!f.matches)return;
    if(f.matches("[data-lc129-say]")){e.preventDefault();const v=inv(),t=String(val(f,"t")||"").trim();if(!v||!t)return;f.elements.t.value="";
      const r=await anon("lc129_say",{p_token:v.t,p_text:t});
      if(r&&r.ok){TH=Object.assign(TH||{},{messages:r.messages});paintSheet()}else say(r&&r.error==="rate"?"Slow down a little: Kyenzo reads every message.":r&&r.error==="claimed"?"Your chat moved to the coach chat.":"Could not send. Try again.","bad");return}
    if(!owner())return;
    if(f.matches("[data-lc129-cfg]")){e.preventDefault();const p={};["welcome_on","feedback_on","pro_on","triggers_on"].forEach(k=>p[k]=!!val(f,k));
      ["welcome_body","feedback_body","pro_body","list_intro","feedback_mode","pro_mode"].forEach(k=>p[k]=val(f,k));p.feedback_delay_min=+val(f,"feedback_delay_min");p.pro_delay_min=+val(f,"pro_delay_min");
      const r=await rpc("lc129_cfg_save",{p:p});if(r.data&&r.data.ok){say("Flow saved.","good");load()}else say("Not saved: "+((r.data&&(r.data.error||r.data.message))||"error"),"bad");return}
    if(f.matches("[data-lc129-word]")){e.preventDefault();const p={id:f.getAttribute("data-lc129-word")||""};["word","title","kind","body","video_url","link_href","link_label","sort"].forEach(k=>p[k]=val(f,k));p.enabled=!!val(f,"enabled");
      if(f.elements.o0_label)p.options=[0,1,2,3].map(i=>({label:val(f,"o"+i+"_label"),body:val(f,"o"+i+"_body"),video_url:val(f,"o"+i+"_video_url"),href:val(f,"o"+i+"_href"),link_label:val(f,"o"+i+"_link_label")})).filter(x=>String(x.label||"").trim());
      const r=await rpc("lc129_trigger_save",{p:p});if(r.data&&r.data.ok){say("Word "+r.data.trigger.word+" saved.","good");load()}else say({word:"A word is 2 to 20 letters or digits.",duplicate:"That word exists already.",video_url:"The video must start with https://",link_href:"The button goes to #page or https://"}[r.data&&r.data.error]||"Not saved.","bad");return}
    if(f.matches("[data-lc129-test]")){e.preventDefault();const r=await rpc("lc129_trigger_test",{p_text:val(f,"t")});const o=Q("[data-lc129-testout]",f);if(o)o.innerHTML=r.data&&r.data.word?"<b>"+E(r.data.word)+"</b>: "+E(r.data.body).replace(/\n/g,"<br>")+(r.data.options||[]).map((x,i)=>x?"<p><b>"+(i+1)+"</b>: "+E(x.body).replace(/\n/g,"<br>")+"</p>":"").join(""):"No word: no automatic answer.";return}
    if(f.matches("[data-lc129-draft]")){e.preventDefault();const r=await rpc("lc129_draft",{p_id:+f.getAttribute("data-lc129-draft"),p_action:"send",p_body:val(f,"b")});if(r.data&&r.data.ok){say(r.data.to==="coach_chat"?"Sent in the coach chat.":"Sent.","good");load()}else say("Not sent.","bad");return}
    if(f.matches("[data-lc129-reply]")){e.preventDefault();const tk=f.getAttribute("data-lc129-reply");OPEN=tk;const r=await rpc("lc129_owner_say",{p_token:tk,p_body:val(f,"t")});if(r.data&&r.data.ok){say("Sent.","good");load()}else say("Not sent.","bad");return}
  }
  async function onClick(e){
    const t=e.target;if(!t||!t.closest)return;
    if(t.closest("[data-lc129-open]")){e.preventDefault();const v=inv();if(v&&v.done&&v.result==="ok"){location.hash="#coach-chat";return}openSheet();return}
    if(t.closest("[data-lc129-close]")){closeSheet();return}
    if(t.closest("[data-lc129-cta]")){closeSheet();return}
    const op=t.closest("[data-lc129-opt]");if(op){e.preventDefault();const v=inv(),x=op.getAttribute("data-lc129-opt");if(!v||!x)return;op.disabled=true;
      const r=await anon("lc129_say",{p_token:v.t,p_text:x});if(r&&r.ok){TH=Object.assign(TH||{},{messages:r.messages});paintSheet()}else{op.disabled=false;say("Could not send. Try again.","bad")}return}
    if(t.classList&&t.classList.contains("lc129-sheet")){closeSheet();return}
    if(!owner())return;
    if(t.closest("[data-lc129-reload]")){load();return}
    const qs=t.closest("[data-lc129-send]");if(qs){const tk=qs.getAttribute("data-token"),n=+qs.getAttribute("data-n")||null;OPEN=tk;qs.disabled=true;
      const r=await rpc("lc129_owner_send",{p_token:tk,p_uid:null,p_word:qs.getAttribute("data-lc129-send"),p_n:n});
      if(r.data&&r.data.ok){say(r.data.to==="coach_chat"?"Sent in the coach chat.":"Sent.","good");load()}else{qs.disabled=false;say("Not sent: "+((r.data&&r.data.error)||"error"),"bad")}return}
    const dd=t.closest("[data-lc129-ddel]");if(dd){if(!confirm("Delete this draft? It is not sent."))return;await rpc("lc129_draft",{p_id:+dd.getAttribute("data-lc129-ddel"),p_action:"delete",p_body:""});load();return}
    const wd=t.closest("[data-lc129-wdel]");if(wd){if(!confirm("Delete this trigger word?"))return;await rpc("lc129_trigger_delete",{p_id:wd.getAttribute("data-lc129-wdel")});load();return}
  }
  function onChange(e){if(e.target&&e.target.matches&&e.target.matches("[data-lc129-days]")){DAYS=+e.target.value||30;load()}}
  function ownerRow(){
    try{
      const m=Q("#lc49-menu");if(!m||Q("[data-lc129-ownrow]",m)||!owner())return;
      const ref=Q("[data-lc113-ownrow]",m)||Q("[data-lc110-ownrow]",m)||Q("[data-lc85-own]",m)||Q("[data-lc59-admin]",m);if(!ref)return;
      const b=D.createElement("a");b.href="#"+ROUTE;b.className="lc49-mi lc49-tool";b.setAttribute("data-lc129-ownrow","1");
      b.innerHTML="<span><b>DM funnel & trigger words</b><small>Welcome, feedback after 3 minutes, Pro follow-up, PRO / VIP / LIST answers</small></span>";
      b.addEventListener("click",()=>{try{const mm=Q("#lc49-menu");if(mm)mm.remove()}catch(x){}});
      ref.insertAdjacentElement("beforebegin",b);
    }catch(e){}
  }
  function css(){
    if(Q("#lc129-css"))return;const s=D.createElement("style");s.id="lc129-css";
    s.textContent="#lc129-chip{position:fixed;left:12px;bottom:84px;z-index:85;display:inline-flex;align-items:center;gap:6px;min-height:44px;padding:0 14px 0 7px;border-radius:999px;border:1px solid #38bdf8;background:#0f172a;color:#e2e8f0;font-weight:700;box-shadow:0 6px 20px rgba(0,0,0,.4)}.lc129-cf{width:30px;height:30px;border-radius:50%;object-fit:cover;flex:none}"
      /* 9.129.0: on a phone his face in the corner instead of a wide button over the text, and one row (language + the content switch) above the messages, so the messages get the screen */
      +"@media(max-width:760px){#lc129-chip{left:auto;right:12px;bottom:18px;width:52px;height:52px;padding:0;justify-content:center;background:#0f172a;gap:0}#lc129-chip>span{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}#lc129-chip .lc129-cf{width:48px;height:48px}#lc129-chip>i{font-size:20px}body:has(.sheet-wrap,.lc140-backfix.is-on,#lc132-card,#lc150-ask,.lc148-fb,.lc117-offer,.lc69-bubble,.lc72-note,.lc42-claim) #lc129-chip{display:none!important}#lc129-chip .lc129-n{position:absolute;top:-4px;right:-4px;border:2px solid #0f172a;min-width:22px;height:22px}"
      +".lc129-page .lc129-top{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 8px;align-items:stretch}.lc129-page .lc129-top .lc135-top{margin:0;flex:1 1 100%}.lc129-page .lc129-top:has(.lc141-bar) .lc135-top{flex:0 0 auto}.lc129-page .lc129-top:has(.lc141-bar) .lc135-lang label>span{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}.lc129-page .lc129-top:has(.lc141-bar) .lc135-lang,.lc129-page .lc129-top:has(.lc141-bar) .lc135-lang label{height:100%}.lc129-page .lc129-top:has(.lc141-bar) .lc135-lang label>i{display:none}.lc129-page .lc129-top:has(.lc141-bar) .lc135-lang select{width:96px;flex:none}.lc129-page .lc129-top .lc141-bar{flex:1 1 180px;margin:0;padding:4px 8px;min-width:0}.lc129-page .lc129-top .lc141-bar:has(.lc141-parts){flex:1 1 100%}.lc129-page .lc129-top .lc141-ask{flex:1 1 100%;margin:0}}"
      +"#lc129-chip .lc129-n{background:#38bdf8;color:#0f172a;border-radius:999px;min-width:20px;height:20px;display:inline-grid;place-items:center;font-size:12px;padding:0 5px}"
      +".lc129-sheet{position:fixed;inset:0;z-index:120;background:rgba(2,6,23,.6);display:flex;align-items:flex-end;justify-content:center}.lc129-box{width:min(560px,100%);height:min(88vh,880px);max-height:88vh;background:#1e293b;border:1px solid #334155;border-radius:16px 16px 0 0;display:flex;flex-direction:column;padding:12px;gap:8px}"
      +".lc129-page{position:static;inset:auto;z-index:auto;background:none;display:block;padding:0}.lc129-page .lc129-box{width:min(760px,100%);margin:0 auto;height:calc(100dvh - 140px);min-height:440px;max-height:none;border-radius:16px}"
      +".lc129-page header b{display:flex;flex-direction:column;gap:1px}.lc129-sub{font-weight:400;color:#94a3b8;font-size:12px}html.lc129-dmr #lc88,html.lc129-dmr #lc129-chip{display:none!important}.lc129-who{display:flex;align-items:center;gap:10px;min-width:0}.lc129-face{width:44px;height:44px;border-radius:50%;object-fit:cover;flex:none}"
      +"@media(max-width:560px){html.lc129-dmr .top-actions{display:none!important}:root.lc129-dmr{--head:98px}}"   /* the DM has its own Feedback button: the chat gets that row */
      +".lc129-box header{display:flex;justify-content:space-between;align-items:center}.lc129-list{overflow:auto;display:grid;align-content:start;gap:8px;padding:4px 2px;min-height:80px;flex:1 1 auto}@media (min-width:700px){.lc129-sheet{align-items:center}.lc129-box{border-radius:16px}}"
      +".lc129-day{margin:4px 0 6px;text-align:center;color:#94a3b8;font-size:12.5px}.lc129-m{background:#0f172a;border:1px solid #334155;border-radius:12px;padding:8px 10px;max-width:92%;min-width:0}.lc129-m p{margin:0 0 4px;overflow-wrap:anywhere}.lc129-m small{color:#94a3b8;font-size:11px;display:block}.lc129-auto{font-style:normal}.lc129-m.is-me{justify-self:end;background:#0c4a6e;border-color:#0369a1}"
      +".lc129-m.is-draft{border-style:dashed;border-color:#fbbf24;max-width:100%}.lc129-m textarea,.lc129 textarea,.lc129 input,.lc129 select{width:100%;background:#0f172a;color:#e2e8f0;border:1px solid #334155;border-radius:10px;padding:8px;font:inherit}"
      +".lc129-form{display:flex;gap:8px}.lc129-form input{flex:1;min-width:0;min-height:44px;background:#0f172a;color:#e2e8f0;border:1px solid #334155;border-radius:10px;padding:0 10px}"
      +".lc129{display:grid;gap:14px;max-width:920px;margin:0 auto}.lc129 h1{margin:2px 0 0}.lc129-k{margin:0;font-size:12px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:#38bdf8}"
      +".lc129-card{background:#1e293b;border:1px solid #334155;border-radius:14px;padding:14px 16px;display:grid;gap:10px;min-width:0}.lc129-card h2{margin:0;font-size:17px}"
      +".lc129-step{display:grid;gap:6px;border:1px solid #334155;border-radius:12px;padding:10px;background:#0f172a}.lc129-step input[type=number]{width:72px;display:inline-block}.lc129-step small{color:#94a3b8}"
      +".lc129-sw{display:inline-flex;gap:6px;align-items:center;min-height:36px}.lc129-sw input{width:auto}.lc129-words{display:grid;gap:10px}.lc129-word{display:grid;gap:6px;border:1px solid #334155;border-radius:12px;padding:10px;background:#0f172a}.lc129-word.is-off{opacity:.6}"
      +".lc129-wrow{display:flex;gap:6px;flex-wrap:wrap;align-items:center}.lc129-wrow input,.lc129-wrow select{flex:1 1 140px;min-height:40px}.lc129-wrow input[name=word]{flex:0 1 120px;text-transform:uppercase;font-weight:800}"
      +".lc129-test{display:grid;gap:6px}.lc129-th{border:1px solid #334155;border-radius:12px;background:#0f172a;padding:8px 10px}.lc129-th summary{cursor:pointer;display:flex;gap:6px;flex-wrap:wrap;align-items:center;min-height:40px}.lc129-th summary small{margin-left:auto;color:#94a3b8}"
      +".lc129-opts{display:flex;flex-wrap:wrap;gap:6px;margin:4px 0}.lc129-opts .btn{margin:0}.lc129-quick{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:6px 0}.lc129-quick small{color:#94a3b8}"
      +".lc129-opt{border:1px solid #334155;border-radius:10px;padding:6px 8px;margin:6px 0}.lc129-opt legend{font-size:12px;color:#94a3b8;padding:0 4px}"
      +".lc129-m.is-import{opacity:.78}.lc129-m.is-import p{font-size:13px}.lc129-tag{font-style:normal;font-size:11px;border:1px solid #334155;border-radius:999px;padding:1px 7px;color:#cbd5e1}.lc129-tag.is-ok{color:#4ade80;border-color:rgba(74,222,128,.4)}.lc129-tag.is-new{color:#fbbf24;border-color:rgba(251,191,36,.5)}.lc129-tag.is-dim{color:#64748b}"
      +".lc129-rev{border-left:3px solid #38bdf8;padding:4px 10px;margin:6px 0}.lc129-rev p{margin:4px 0}.lc129-bar{display:flex;gap:10px;align-items:center;flex-wrap:wrap}.lc129-err{color:#f87171}";
    D.head.appendChild(s);
  }

  /* ================= wiring ================= */
  function tick(){
    const v=inv();if(!v||!fresh(v)||owner())return;
    if(!v.arrived){arrive().catch(()=>{});return}
    if(!v.cardSent)sendCard().catch(()=>{});
    if(!(v.done&&v.result==="ok"))refresh().catch(()=>{});
  }
  function afterRender(r){css();setTimeout(ownerRow,300);chip()}
  function init(){
    try{
      css();D.addEventListener("click",onClick);D.addEventListener("submit",onSubmit);D.addEventListener("change",onChange);
      if(typeof MOUNT!=="undefined"){MOUNT[ROUTE]=mount;MOUNT[DMR]=mountDm;try{DOC_TITLES[ROUTE]="DM funnel";ROUTE_TITLES[ROUTE]="DM funnel";DOC_TITLES[DMR]="Messages";ROUTE_TITLES[DMR]="Messages"}catch(e){}}
      try{const lv=LC26.levels,o=lv.minLevel;if(lv&&!lv.__lc129){lv.__lc129=1;lv.minLevel=r=>(r===ROUTE||r===DMR)?1:o(r)}}catch(e){}
      D.addEventListener("keydown",e=>{if(e.key==="Escape")closeSheet()});
      W.addEventListener("resize",()=>{fitPage()});
      setTimeout(tick,1200);
      poll=setInterval(()=>{if(D.visibilityState==="visible")tick()},20000);
      setInterval(()=>{const v=inv();if(v&&v.arrived&&!v.cardSent&&fresh(v))sendCard().catch(()=>{})},5000);
      let t=0;new MutationObserver(()=>{if(t)return;t=setTimeout(()=>{t=0;if(Q("#lc49-menu")&&!Q("[data-lc129-ownrow]"))ownerRow()},250)}).observe(D.body,{childList:true});
    }catch(e){console.error("lc129",e)}
  }
  return{init:init,afterRender:afterRender,mount:mount,version:VERSION,open:openSheet,
    _t:{reviewDraft:reviewDraft,othersOf:othersOf,FOCUS:FOCUS,infoFor:infoFor,arrive:arrive,sendCard:sendCard,refresh:refresh,sheetHTML:sheetHTML,pageHTML:pageHTML,load:load,th:()=>TH,setTH:x=>{TH=x;chip();paintSheet()},setAD:x=>{AD=x;paint()}}};
})();
/*@@end lc129*/
