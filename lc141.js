/*@@module lc141*/
/* LC141 (9.106.0): "Kyenzo can use my games in his content" and the feedback page (asked by Kyenzo on 13 Dec 2026;
   sql/20261213200000_lc141_content_consent_feedback.sql).
   1. A bar at the top of Kyenzo's DM (the LC129 guest sheet through LC135.topHTML, the coach chat through LC135.chatTop):
      one switch "Kyenzo can use my games in his content" (on by default) and "Settings" with five parts:
      my username (off), my DM name (off), my games (on), our conversation (on), my feedback (on).
      Kept on the device (localStorage lc141) and on the server per device (lc141_consent_set; the account when signed in).
   2. #feedback: what to improve, what content they want, where they want more help in the app, what they like, a 1-5 rating
      (lc141_feedback_add, 5 a day per device). The server's thank-you message (lc141_tick, after the sale step) links here.
   4. (9.126.0, asked by Kyenzo on 24 Dec 2026) His games stay on by default, shown without a name. To show somebody's WORDS (the chat, the
      feedback) one card asks for a yes in one tap: right after the feedback is sent, and once in the DM from the second day. A switch that is
      on by default is not a valid yes for words in the EU, so the server keeps the answer itself (`said`,
      sql/20261224600000_lc141_said_yes.sql) and the Content Studio only lists feedback with such a yes.
   3. Owner (#dm-funnel): the thank-you text, label and link, on / off, who allows what, and every piece of feedback
      (lc141_admin, lc141_cfg_save). Suites: python tests/run.py r9106, python3 tests/lc141_sql.test.py. */
const LC141=(()=>{
  "use strict";
  const VERSION="9.125.0",K="lc141",ROUTE="feedback",K_INV="lc126-inv";
  const D=document,W=window,Q=(s,r)=>(r||D).querySelector(s);
  const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const say=(m,k)=>{try{toast(m,k||"")}catch(e){}};
  const ls={get:(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
  const owner=()=>{try{return !!(LC49.owner()||Admin.active)}catch(e){return false}};
  const sess=()=>{try{return LC26.sync.session()}catch(e){return null}};
  const route=()=>{let h="";try{h=decodeURIComponent(String(location.hash||"").replace(/^#/,"")).toLowerCase()}catch(e){h=""}return h.split(/[\/?&]/)[0]};
  const dev=()=>{try{return deviceId()}catch(e){return""}};
  const tok=()=>{const v=ls.get(K_INV,null);return v&&typeof v==="object"?(v.token||""):(typeof v==="string"?v:"")};
  function endpoint(){let u="",k="";try{const c=CONFIG.features.supabase;u=c.url;k=c.anonKey}catch(e){}return/^https:\/\//.test(u||"")&&k?{u:String(u).replace(/\/+$/,""),k:k}:null}
  async function call(fn,args){
    try{if(sess()){const t=await LC26.sync.token();if(t){const r=await LC26.sync.http("/rest/v1/rpc/"+fn,{method:"POST",headers:{Authorization:"Bearer "+t},body:JSON.stringify(args||{})});return r&&r.data}}}catch(e){}
    const ep=endpoint();if(!ep)return null;
    try{const r=await fetch(ep.u+"/rest/v1/rpc/"+fn,{method:"POST",credentials:"omit",headers:{"Content-Type":"application/json",apikey:ep.k,Authorization:"Bearer "+ep.k},body:JSON.stringify(args||{})});return r.ok?await r.json():null}catch(e){return null}
  }

  /* ================= the consent ================= */
  const DEF={master:true,username:false,dm_name:false,game:true,conversation:true,feedback:true};
  const PARTS=[["username","Use my chess username"],["dm_name","Use my DM name"],["game","Use my games"],["conversation","Use our conversation","I ask you before I show anything."],["feedback","Use my feedback","I ask you before I show anything."]];
  const SAID={name:"You said yes, with your name.",anon:"You said yes, without your name.",no:"You said no."};
  let OPEN=false,SYNCED=false;
  const st=()=>{const s=ls.get(K,{});return s&&typeof s==="object"?s:{}};
  const consent=()=>Object.assign({},DEF,st().c||{});
  async function save(c,changed){
    ls.set(K,Object.assign(st(),{c:c,changed:st().changed||!!changed,at:Date.now()}));
    const r=await call("lc141_consent_set",{p_device:dev(),p_token:tok()||null,p:Object.assign({},c,{changed:!!changed,said:st().ask||{}})});
    return !!(r&&r.ok);
  }
  async function sync(){   /* once a session: the server's choice wins (another device, a reinstall); a first visit stores the defaults */
    if(SYNCED||!dev())return;SYNCED=true;
    const r=await call("lc141_consent_get",{p_device:dev()});
    if(r&&r.ok&&r.saved){const c={};Object.keys(DEF).forEach(k=>{c[k]=r[k]!==false&&r[k]!==true?DEF[k]:r[k]});const mine=st().ask||{},theirs=r.said&&typeof r.said==="object"?r.said:{};
      ls.set(K,Object.assign(st(),{c:c,changed:!!r.changed,ask:Object.assign({},theirs,mine)}));if(Object.keys(mine).some(k=>theirs[k]!==mine[k]))save(c,true);repaint()}
    else if(r&&r.ok)save(consent(),false);
  }
  /* ---------- one tap: "May I show your words?" ---------- */
  const ASK={feedback:{t:"May I show your words to other players?",s:"In a video or on my page. It helps somebody who is stuck where you were."},
    conversation:{t:"May I show a piece of our chat in a video?",s:"Only the chess part. It helps somebody who has the same question."}};
  const asked=k=>!!(st().ask||{})[k];
  function askHTML(k){const a=ASK[k];
    return'<div class="lc141-ask" data-lc141-ask="'+k+'"><p class="lc141-askk"><i class="fa-solid fa-gem" aria-hidden="true"></i> One question from Kyenzo</p><h3>'+E(a.t)+"</h3><p>"+E(a.s)+'</p><div class="lc141-askb">'
      +'<button type="button" class="btn btn-gold" data-lc141-yes="name">Yes, with my name</button><button type="button" class="btn btn-ghost" data-lc141-yes="anon">Yes, without my name</button><button type="button" class="lc141-quiet" data-lc141-yes="no">Keep it private</button></div>'
      +'<p class="lc141-note">You can change this any time under Settings.</p></div>'}
  async function answer(k,v,box){
    const c=consent();c[k]=v!=="no";if(v!=="no")c.master=true;if(v==="name")c.dm_name=true;
    ls.set(K,Object.assign(st(),{ask:Object.assign({},st().ask||{},{[k]:v})}));
    const ok=await save(c,true);if(box)box.outerHTML='<p class="lc141-askd"><i class="fa-solid fa-circle-check" aria-hidden="true"></i> '+(v==="no"?"Noted. It stays between us.":"Thank you. That helps the next player. "+(v==="name"?"Your name is switched on under Settings.":"Your name stays out of it."))+"</p>";
    if(!ok)say("Saved on this device. It reaches Kyenzo when you are online.");repaint();
  }
  /* in the DM: once, from the second day, and only when they wrote something themselves */
  function askChat(){
    if(asked("conversation")||owner())return false;const v=ls.get(K_INV,null),at=+(v&&(v.arrived||v.at))||0;
    return at>0&&Date.now()-at>20*36e5&&!!Q(".lc129-m.is-me,.lc72-msg.is-me,.lc129-m.is-mine,.lc72-msg.is-mine");
  }
  const sw=(name,on,label,sub)=>'<label class="lc141-sw"><input type="checkbox" data-lc141-k="'+name+'"'+(on?" checked":"")+'><span class="lc141-tg" aria-hidden="true"></span><span><b>'+E(label)+"</b>"+(sub?'<small>'+E(sub)+"</small>":"")+"</span></label>";
  function barHTML(){
    if(owner())return"";
    const c=consent();
    return'<div class="lc141-bar" data-lc141 data-lc117-skip>'
      +sw("master",c.master,"Kyenzo can use my games in his content","Shown without your name. One player's mistake is another player's lesson.")
      +'<button type="button" class="lc141-more" data-lc141-more aria-expanded="'+(OPEN?"true":"false")+'" aria-label="'+(OPEN?"Hide settings":"Settings")+'">'+(OPEN?"Hide settings":'<span class="lc141-moret">Settings</span><i class="fa-solid fa-gear lc141-gear" aria-hidden="true"></i>')+"</button>"
      +(/^#coach-chat/.test(location.hash)?'<a class="lc141-more" href="#feedback" data-lc141-fb>Feedback</a>':"")   /* 9.110.0: the Feedback button Kyenzo's message points at (the #dm page has it in its header) */
      +(OPEN?'<div class="lc141-parts'+(c.master?"":" is-off")+'">'+PARTS.map(p=>sw(p[0],c.master&&c[p[0]],p[1],p[2]?(c.master&&c[p[0]]?SAID[(st().ask||{})[p[0]]]||p[2]:"Off: I never use it."):"")).join("")
        +'<p class="lc141-note">Your username and name stay hidden unless you switch them on. Before I show your words, I ask you. You can change this any time.</p>'
        +'<a href="#feedback" class="lc141-fb">Give Kyenzo feedback →</a></div>':"")
      +"</div>"+(/^(dm|coach-chat)$/.test(route())&&askChat()?askHTML("conversation"):"");
  }
  function repaint(){D.querySelectorAll("[data-lc141]").forEach(el=>{const t=D.createElement("div");t.innerHTML=barHTML();const n=t.firstChild;if(n)el.replaceWith(n);else el.remove()});if(asked("conversation"))D.querySelectorAll('[data-lc141-ask="conversation"]').forEach(x=>x.remove())}
  function onChange(ev){
    const i=ev.target&&ev.target.closest&&ev.target.closest("[data-lc141-k]");if(!i)return;
    const c=consent(),k=i.getAttribute("data-lc141-k");
    if(k==="master"){c.master=i.checked}
    else{c[k]=i.checked;if(i.checked)c.master=true;
      if(/^(conversation|feedback)$/.test(k))ls.set(K,Object.assign(st(),{ask:Object.assign({},st().ask||{},{[k]:i.checked?"anon":"no"})}))}   /* their own tap is an answer too */
    save(c,true).then(ok=>{if(!ok)say("Saved on this device. It reaches Kyenzo when you are online.")});
    repaint();
  }
  function onClick(ev){
    const b=ev.target&&ev.target.closest&&ev.target.closest("[data-lc141-more]");
    if(b){ev.preventDefault();OPEN=!OPEN;repaint();return}
    const y=ev.target&&ev.target.closest&&ev.target.closest("[data-lc141-yes]");
    if(y){ev.preventDefault();const box=y.closest("[data-lc141-ask]");if(box)answer(box.getAttribute("data-lc141-ask"),y.getAttribute("data-lc141-yes"),box);return}
    const own=ev.target&&ev.target.closest&&ev.target.closest("[data-lc141-ownsave]");
    if(own){ev.preventDefault();ownerSave()}
  }

  /* ================= #feedback ================= */
  function pageHTML(done){
    const c=consent();
    return'<section class="lc141-page"><h2>Help Kyenzo make the app better</h2>'
      +'<p class="muted">Use the app as much as you can, then tell me honestly what works and what does not. Every answer is read by me. I may do giveaways for the best results, the best feedback and the kindest words about the app.</p>'
      +(done?'<div class="lc141-done"><b>Thank you, that means the world to me.</b><p>Keep training and send more whenever something comes up.</p>'+(asked("feedback")?"":askHTML("feedback"))+'<button type="button" class="btn btn-ghost btn-sm" data-lc141-again>Send more feedback</button></div>'
      :'<form data-lc141-form class="lc141-form">'
        +'<label>How much does the app help you so far?<span class="lc141-stars">'+[1,2,3,4,5].map(n=>'<label><input type="radio" name="rating" value="'+n+'"><span>'+n+"</span></label>").join("")+"</span></label>"
        +'<label>What should I improve or change in the app?<textarea name="improve" maxlength="2000" rows="3" placeholder="Anything that is confusing, slow or missing"></textarea></label>'
        +'<label>What do you want content on?<textarea name="content" maxlength="2000" rows="3" placeholder="An opening, a type of mistake, an endgame…"></textarea></label>'
        +'<label>Where do you want more help in the app?<textarea name="help" maxlength="2000" rows="3"></textarea></label>'
        +'<label>Which features or resources do you like?<textarea name="praise" maxlength="2000" rows="3" placeholder="What helped you, what you would tell a friend"></textarea></label>'
        +'<p class="lc141-note">'+(asked("feedback")?(c.master&&c.feedback?"I may show your words to other players"+(c.dm_name?".":", without your name."):"Your feedback stays between us."):"Your feedback goes to me only. Before I show your words to anyone, I ask you.")+' <a href="#feedback" data-lc141-showset>Settings</a></p>'
        +'<button type="submit" class="btn btn-gold">Send my feedback</button></form>')
      +'<div class="lc141-set">'+barHTML()+"</div></section>";
  }
  function mount(view){view.innerHTML=pageHTML(false);return null}
  async function submit(f){
    const g=n=>{const el=f.elements[n];return el?String(el.value||"").trim():""};
    const r0=f.querySelector("input[name=rating]:checked");
    const p={improve:g("improve"),content:g("content"),help:g("help"),praise:g("praise"),rating:r0?r0.value:""};
    if(!p.improve&&!p.content&&!p.help&&!p.praise&&!p.rating){say("Write at least one answer first.");return}
    const b=f.querySelector("button[type=submit]");if(b){b.disabled=true;b.textContent="Sending…"}
    const r=await call("lc141_feedback_add",{p_device:dev(),p_token:tok()||null,p:p});
    if(r&&r.ok){const v=Q(".lc141-page");if(v)v.outerHTML=pageHTML(true);return}
    if(b){b.disabled=false;b.textContent="Send my feedback"}
    say(r&&r.error==="rate"?"That is a lot of feedback for one day. Send the rest tomorrow.":"It did not send. Check your connection and try again.");
  }

  /* ================= owner (#dm-funnel) ================= */
  let AD=null,LOADING=false;
  function ownerHTML(){
    if(!owner())return"";
    if(!AD)return'<div class="card lc141-own" data-lc141-own><h3>Content permission & feedback</h3><p class="muted small">Loading…</p></div>';
    const c=AD.cfg||{},t=AD.totals||{},pct=k=>t.people?Math.round(100*(t[k]||0)/t.people)+"%":"0%";
    const fb=(AD.feedback||[]).map(f=>'<li><b>'+E(f.who||"")+"</b> · "+E(new Date(f.at).toLocaleDateString("en-GB"))+(f.rating?" · "+E(f.rating)+"/5":"")+(f.praise_ok?' <span class="lc141-ok">may quote</span>':' <span class="lc141-no">private</span>')
      +[["improve","Improve"],["content","Content"],["help","More help"],["praise","Likes"]].map(x=>f[x[0]]?"<p><i>"+x[1]+":</i> "+E(f[x[0]])+"</p>":"").join("")+"</li>").join("");
    const pp=(AD.people||[]).slice(0,60).map(p=>"<tr><td>"+E(p.who)+(p.chess?" <small>("+E(p.chess)+")</small>":"")+"</td>"+["master","username","dm_name","game","conversation","feedback"].map(k=>"<td>"+(!(p.master&&(k==="master"||p[k]))?"–":/^(conversation|feedback)$/.test(k)&&!/^(name|anon)$/.test((p.said||{})[k]||"")?'<span title="Default, not asked yet">ask</span>':"✓")+"</td>").join("")+"</tr>").join("");
    return'<div class="card lc141-own" data-lc141-own data-loaded="1"><h3>Content permission & feedback</h3>'
      +'<p class="small">'+E(t.people||0)+" people · content on "+pct("master")+" · games "+pct("game")+" · conversation "+pct("conversation")+" · feedback "+pct("feedback")+" · username "+pct("username")+" · DM name "+pct("dm_name")+" · thank-you messages sent (30 days): "+E(AD.thanks_sent||0)+"</p>"
      +'<details><summary>The thank-you message after the sale step</summary><form data-lc141-ownform class="lc141-form">'
        +'<label><input type="checkbox" name="on"'+(c.on!==false?" checked":"")+"> Send it (once per person, 10 minutes after Pro / the book / free was chosen, or 24 hours after the offer)</label>"
        +'<label>Text ({name} = first name)<textarea name="thanks_body" rows="6" maxlength="1900">'+E(c.thanks_body||"")+"</textarea></label>"
        +'<label>Button<input name="thanks_label" maxlength="40" value="'+E(c.thanks_label||"")+'"></label>'
        +'<label>Link<input name="thanks_href" maxlength="300" value="'+E(c.thanks_href||"")+'"></label>'
        +'<button type="button" class="btn btn-gold btn-sm" data-lc141-ownsave>Save</button></form></details>'
      +"<details><summary>Feedback ("+E((AD.feedback||[]).length)+")</summary><ul class=\"lc141-fbl\">"+(fb||"<li class=\"muted\">No feedback yet.</li>")+"</ul></details>"
      +'<details><summary>Who allows what</summary><p class="small muted">Games: fine to use without a name. Chat and feedback: ✓ = said yes, “ask” = not asked yet. Ask first before you show those words.</p><div class="lc141-tw"><table><tr><th>Person</th><th>Content</th><th>Username</th><th>DM name</th><th>Games</th><th>Chat</th><th>Feedback</th></tr>'+pp+"</table></div></details></div>";
  }
  async function ownerLoad(){
    if(!owner())return;
    const r=await call("lc141_admin",{p_days:30});
    AD=r&&r.ok?r:{cfg:{},totals:{},people:[],feedback:[]};
    const box=Q("[data-lc141-own]");if(box)box.outerHTML=ownerHTML();
  }
  async function ownerSave(){
    const f=Q("[data-lc141-ownform]");if(!f)return;
    const p={on:!!f.elements.on.checked,thanks_body:f.elements.thanks_body.value.trim(),thanks_label:f.elements.thanks_label.value.trim(),thanks_href:f.elements.thanks_href.value.trim()};
    const r=await call("lc141_cfg_save",{p:p});
    if(r&&r.ok){say("Saved.");ownerLoad()}else say(r&&r.error==="bad_text"?"The text must be 20 to 1,900 characters.":r&&r.error==="bad_link"?"Use #page, /path or https:// for the link.":"Not saved.");
  }

  /* ================= hooks ================= */
  function hook(){
    if(typeof LC135==="undefined"||LC135.__lc141)return;
    const t=LC135.topHTML,c=LC135.chatTop;
    LC135.topHTML=function(){let h="";try{h=t.apply(this,arguments)}catch(e){}return h+barHTML()};
    LC135.chatTop=function(){let h="";try{h=c.apply(this,arguments)}catch(e){}return owner()?h:barHTML()+h};
    LC135.__lc141=true;
  }
  function css(){
    if(Q("#lc141-css"))return;const s=D.createElement("style");s.id="lc141-css";
    s.textContent=".lc141-ask{position:relative;margin:0 0 10px;padding:16px;border-radius:16px;border:1px solid rgba(251,191,36,.45);background:linear-gradient(135deg,rgba(251,191,36,.12),rgba(56,189,248,.08) 60%),#1e293b;box-shadow:0 10px 30px rgba(0,0,0,.25)}.lc141-ask h3{margin:0 0 4px;font-size:1.1rem;line-height:1.3}.lc141-ask p{margin:0 0 10px;color:#cbd5e1;font-size:.92rem}.lc141-ask .lc141-askk{color:#fbbf24;font-weight:700;font-size:.8rem;margin:0 0 6px}.lc141-askb{display:flex;flex-wrap:wrap;gap:8px}.lc141-askb .btn{min-height:44px;flex:1 1 150px}.lc141-quiet{background:none;border:0;color:#94a3b8;min-height:44px;padding:0 8px;font-size:.88rem;text-decoration:underline;flex:1 1 100%}.lc141-askd{margin:0 0 10px;padding:12px 14px;border-radius:12px;background:rgba(74,222,128,.1);border:1px solid rgba(74,222,128,.35);color:#bbf7d0;font-size:.92rem}"
      +".lc141-bar{background:linear-gradient(135deg,#1e293b,#0f172a);border:1px solid rgba(56,189,248,.35);border-radius:14px;padding:10px 12px;margin:0 0 10px;display:flex;flex-wrap:wrap;align-items:center;gap:8px}"
      +".lc141-sw{display:flex;align-items:center;gap:10px;cursor:pointer;flex:1 1 220px;min-width:0}.lc141-sw input{position:absolute;opacity:0;width:1px;height:1px}"
      +".lc141-tg{flex:none;width:38px;height:22px;border-radius:11px;background:#475569;position:relative;transition:background .15s}.lc141-tg:after{content:'';position:absolute;left:3px;top:3px;width:16px;height:16px;border-radius:50%;background:#fff;transition:left .15s}"
      +".lc141-sw input:checked+.lc141-tg{background:#38bdf8}.lc141-sw input:checked+.lc141-tg:after{left:19px}.lc141-sw input:focus-visible+.lc141-tg{outline:2px solid #38bdf8;outline-offset:2px}"
      +".lc141-sw b{display:block;font-size:.9rem;color:#e2e8f0}.lc141-sw small{display:block;color:#94a3b8;font-size:.75rem}"
      +".lc141-gear{display:none}.lc141-more{background:none;border:1px solid #334155;color:#38bdf8;border-radius:8px;padding:4px 10px;font-size:.8rem}"
      /* 9.125.0: on a phone the bar is one row, so the chat keeps the screen (the full text stays in Settings) */
      +"@media(max-width:560px){.lc141-bar{flex-wrap:wrap;padding:6px 10px;margin:0 0 8px;gap:6px}.lc141-bar>.lc141-sw{flex:1 1 0}.lc141-bar>.lc141-sw b{font-size:.8rem;line-height:1.25}.lc141-bar>.lc141-sw small{display:none}.lc141-more{min-height:40px;display:inline-flex;align-items:center}.lc129-top .lc141-moret{display:none}.lc129-top .lc141-gear{display:inline}.lc129-top .lc141-bar{flex-wrap:nowrap}.lc129-top .lc141-bar:has(.lc141-parts){flex-wrap:wrap}.lc129-top .lc141-bar>.lc141-sw{gap:8px}.lc129-top .lc141-bar>.lc141-sw b{font-size:.75rem;font-weight:600}}"
      +".lc141-parts{flex:1 1 100%;display:grid;gap:8px;padding-top:6px;border-top:1px solid #1e293b}.lc141-parts.is-off{opacity:.55}"
      +".lc141-note{color:#94a3b8;font-size:.75rem;margin:2px 0}.lc141-fb{color:#38bdf8;font-size:.85rem}"
      +".lc141-page{max-width:640px;margin:0 auto;padding:16px}.lc141-page h2{font-size:1.3rem;margin-bottom:6px}.lc141-form{display:grid;gap:12px;margin:14px 0}"
      +".lc141-form label{display:grid;gap:6px;font-size:.9rem}.lc141-form textarea,.lc141-form input:not([type=radio]):not([type=checkbox]){background:#0f172a;border:1px solid #334155;border-radius:8px;color:#e2e8f0;padding:8px;font:inherit}"
      +".lc141-stars{display:flex;gap:6px}.lc141-stars label{display:block}.lc141-stars input{position:absolute;opacity:0}.lc141-stars span{display:inline-block;width:40px;height:40px;line-height:40px;text-align:center;border:1px solid #334155;border-radius:8px}"
      +".lc141-stars input:checked+span{background:#38bdf8;color:#0f172a;font-weight:700}.lc141-stars input:focus-visible+span{outline:2px solid #38bdf8}"
      +".lc141-done{background:#1e293b;border-radius:12px;padding:14px;margin:14px 0}.lc141-set{margin-top:18px}"
      +".lc141-fbl{display:grid;gap:10px;padding:0;list-style:none}.lc141-fbl li{background:#0f172a;border-radius:8px;padding:8px}.lc141-fbl p{margin:4px 0;font-size:.85rem}"
      +".lc141-ok{color:#4ade80;font-size:.75rem}.lc141-no{color:#94a3b8;font-size:.75rem}.lc141-tw{overflow-x:auto}.lc141-tw table{font-size:.8rem;border-collapse:collapse}.lc141-tw td,.lc141-tw th{padding:3px 6px;border-bottom:1px solid #1e293b;text-align:left}";
    D.head.appendChild(s);
  }
  function init(){
    if(W.__lc141Up)return;W.__lc141Up=true;
    css();hook();
    try{if(typeof MOUNT!=="undefined")MOUNT[ROUTE]=mount}catch(e){}
    D.addEventListener("change",onChange,true);
    D.addEventListener("click",ev=>{
      onClick(ev);
      const a=ev.target&&ev.target.closest&&ev.target.closest("[data-lc141-again]");if(a){ev.preventDefault();const v=Q(".lc141-page");if(v)v.outerHTML=pageHTML(false)}
      const s=ev.target&&ev.target.closest&&ev.target.closest("[data-lc141-showset]");if(s){ev.preventDefault();OPEN=true;repaint();const b=Q(".lc141-set");if(b)b.scrollIntoView({block:"center"})}
    });
    D.addEventListener("submit",ev=>{const f=ev.target&&ev.target.closest&&ev.target.closest("[data-lc141-form]");if(f){ev.preventDefault();submit(f)}});
    setTimeout(sync,4000);
    W.addEventListener("lc39-signed-in",()=>{SYNCED=false;setTimeout(sync,1500)});
  }
  /* 9.125.0: the same switches in Account, so a permission is as easy to take back as to find */
  function account(){
    const v=Q("#view");if(!v||route()!=="account"||owner()||Q("[data-lc141-acc]",v))return;
    const s=D.createElement("section");s.className="panel pad";s.setAttribute("data-lc141-acc","");
    s.innerHTML='<h3>Your games in Kyenzo’s videos</h3><p class="small muted">Kyenzo teaches from real games. You are shown as “Student”; your name or username only appears when you switch it on. Switch off what you do not want.</p>'+barHTML();
    const at=Q("[data-lc36-consent]",v),end=Q("[data-lc36-acct]",v);if(at)at.after(s);else if(end)end.before(s);else v.appendChild(s);
  }
  function afterRender(){
    hook();try{account()}catch(e){}
    if(route()==="dm-funnel"&&owner()&&!AD&&!LOADING){LOADING=true;ownerLoad().catch(()=>{}).then(()=>{LOADING=false})}
  }
  return{init:init,afterRender:afterRender,version:VERSION,barHTML:barHTML,ownerHTML:ownerHTML,consent:consent,
    _t:{DEF:DEF,save:save,sync:sync,pageHTML:pageHTML,submit:submit,ownerLoad:ownerLoad}};
})();
/*@@end lc141*/
