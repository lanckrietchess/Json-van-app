/*@@module lc205*/
/* LC205 (build 9.140.0, asked by Kyenzo on 1 Jan 2027). What comes after the lesson on /start, in the app:
     askHTML()      "Ask somebody to buy it": a first name, the wish and a few words make the link /for/<code> (for.html): a page for a parent, a partner or a
                    friend who does not play chess. The gift goes straight to who asked (LC171, public.lc205_wish_make)
     remindHTML()   "Remind me": in a week, the 1st of the month or a day they pick. One message in their own chat with Kyenzo, and one mail when they want it
     ownerHTML()    on #lesson-links (LC203): the hello video that stands on top of /start instead of an automatic text, what people took out of the lesson in
                    their own words, and who asked for a reminder
   Server: sql/20270108110000_lc205_after_the_lesson.sql. Suites: python tests/run.py r9146, python3 tests/lc205_sql.test.py, node tests/lc205_unit.test.js. */
const LC205=(()=>{
  "use strict";
  const VERSION="9.140.0",W=typeof window!=="undefined"?window:{},D=typeof document!=="undefined"?document:null,DAY=864e5;
  const Q=(s,r)=>(r||D).querySelector(s),QA=(s,r)=>Array.from((r||D).querySelectorAll(s));
  const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const ic=n=>'<i class="fa-solid fa-'+n+'" aria-hidden="true"></i>';
  const eur=c=>"€"+(c%100?(c/100).toFixed(2):String(c/100));
  const ls={get(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
  const route=()=>String(location.hash||"").replace(/^#/,"").split(/[?&]/)[0].toLowerCase()||"home";
  const say=(t,k)=>{try{toast(t,k||"good")}catch(e){}};
  const owner=()=>{try{return !!((typeof LC49!=="undefined"&&LC49.owner())||Admin.active)}catch(e){return false}};
  const sess=()=>{try{const s=LC26.sync.session();return s&&(s.access_token||s.user)?s:null}catch(e){return null}};
  const dev=()=>{try{return deviceId()}catch(e){return""}},SITE=()=>W.__lcSite||"https://lanckrietchess.com";
  const tok=()=>{const v=ls.get("lc126-inv",null);return v&&v.t||""};
  const paying=()=>{try{const a=App.access||{};return !!a.tier&&a.tier!=="free"}catch(e){return false}};
  const ep=()=>{try{const c=CONFIG.features.supabase;return c&&c.url?{u:String(c.url).replace(/\/+$/,""),k:c.anonKey}:null}catch(e){return null}};
  async function rpc(fn,a){const c=ep();if(!c)return null;let t="";try{t=sess()?await LC26.sync.token()||"":""}catch(e){}
    try{const r=await fetch(c.u+"/rest/v1/rpc/"+fn,{method:"POST",credentials:"omit",headers:{"Content-Type":"application/json",apikey:c.k,Authorization:"Bearer "+(t||c.k)},body:JSON.stringify(a||{})});return r.ok?await r.json():null}catch(e){return null}}
  const first=()=>{let n="";try{n=App.profile&&App.profile.name||""}catch(e){}n=String(n||(ls.get("lc187",{})||{}).name||"").trim().split(/\s+/)[0]||"";return/^[\p{L}'.-]{2,20}$/u.test(n)&&!/^(member|player)$/i.test(n)?n:""};

  /* ================= "Ask somebody to buy it" ================= */
  const askHTML=t=>'<button type="button" class="lc173-lnk" data-lc205-ask>'+E(t||"Ask somebody to buy it for me")+"</button>";
  const prices=()=>{let l=0,m=0;try{if(LC204.on())l=+LC204.offer().full_cents}catch(e){}try{const o=LC155.state().offer;if(o&&o.why!=="off")m=+o.first_cents||0}catch(e){}return{life:l,month:m}};
  /* pure: the message that goes with the link */
  const askText=(link)=>"I want to get good at chess, and this is the training I would love to have. Would you give it to me? You don’t have to know anything about chess, the page explains it: "+link;
  let SH=null;
  function askForm(w){const p=prices(),x=w||ls.get("lc205",{}).wish||{},pl=x.plan==="month"&&p.month||!p.life?"month":"life",r=(k,t,c)=>c?'<label><input type="radio" name="plan" value="'+k+'"'+(pl===k?" checked":"")+"><span>"+t+"</span><b>"+E(eur(c))+"</b></label>":"";
    return'<form class="lc205-f" data-lc205-wish><p>A parent, your partner, a friend: they get a page that explains it in plain words, also when they never played chess. They pay there, and it shows up here.</p>'
      +'<label class="field"><span class="field-label">Your first name</span><input class="input" name="name" maxlength="20" autocomplete="given-name" required value="'+E(x.name||first())+'"></label>'
      +(p.life&&p.month?'<fieldset class="lc205-o"><legend class="field-label">What would you like?</legend>'+r("life","Lifetime access",p.life)+r("month","One month of Pro",p.month)+"</fieldset>":"")
      +'<label class="field"><span class="field-label">A few words (you may leave this empty)</span><textarea class="input" name="note" rows="2" maxlength="240" placeholder="I want to beat my brother this year.">'+E(x.note||"")+'</textarea></label><p class="lc205-err" role="alert"></p><button type="submit" class="btn btn-primary lc205-go">Make my link</button></form>'}
  function askDone(w){const l=SITE()+"/for/"+w.code;return'<div class="lc205-d"><h3>Your link is ready.</h3><p>Send it to one person who would love to help you. As soon as it is paid, you read it here in the chat.</p><div class="lc205-l"><input class="input" readonly value="'+E(l)+'" aria-label="Your link"><button type="button" class="btn btn-ghost" data-lc205-copy="'+E(l)+'">Copy</button></div><div class="btn-row"><button type="button" class="btn btn-primary" data-lc205-share="'+E(l)+'">'+ic("share-nodes")+' Send it</button><a class="btn btn-ghost" href="'+E(l)+'" target="_blank" rel="noopener">See the page</a></div><button type="button" class="lc173-lnk" data-lc205-edit>Change something</button></div>'}
  function ask(){if(typeof openSheet!=="function")return;openSheet({title:"Ask somebody to buy it",cls:"lc205-sheet",noFocus:true,html:'<div data-lc205-box>'+askForm()+"</div>",onMount(s){SH=s},onClose(){SH=null}});try{LC139.reason("offer","ask_gift")}catch(e){}
    if(!prices().month)LC155.load().then(()=>{const f=Q("[data-lc205-wish]");if(f&&!f.contains(D.activeElement))Q("[data-lc205-box]").innerHTML=askForm()}).catch(()=>{})}
  async function wish(f){const er=Q(".lc205-err",f),b=Q("button",f),n=f.elements.name.value.trim();er.textContent="";if(n.length<2){er.textContent="Type your first name, so they know who asks.";f.elements.name.focus();return}
    b.disabled=true;const p={name:n,note:f.elements.note.value.trim(),plan:f.elements.plan?f.elements.plan.value:prices().life?"life":"month",tok:tok()},r=await rpc("lc205_wish_make",{p_device:dev(),p:p});b.disabled=false;
    if(!r||!r.ok){er.textContent=r&&r.error==="name"?"Type your first name with letters.":r&&r.error==="slow_down"?"Too many links today. Use the one you have.":"That did not work. Check your connection and try again.";return}
    ls.set("lc205",Object.assign(ls.get("lc205",{}),{wish:{name:r.name,note:r.note,plan:r.plan,code:r.code}}));const box=f.closest("[data-lc205-box]");if(box)box.innerHTML=askDone(r)}

  /* ================= "Remind me" ================= */
  const brus=t=>{const p=new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Brussels",year:"numeric",month:"2-digit",day:"2-digit"}).format(t||Date.now()).split("-").map(Number);return{y:p[0],m:p[1],d:p[2]}};
  /* pure: "1 February", the first day of the next month in Brussels */
  function nextFirst(t){const b=brus(t),m=b.m%12,y=b.y+(b.m===12?1:0);return new Date(Date.UTC(y,m,1))}
  const dm=d=>new Date(d).toLocaleDateString("en-GB",{day:"numeric",month:"long",timeZone:"UTC"});
  const iso=d=>new Date(d).toISOString().slice(0,10);
  const remindHTML=(what,t)=>'<button type="button" class="lc173-lnk" data-lc205-remind="'+(what==="train"?"train":"pro")+'">'+E(t||"Remind me later")+"</button>";
  function remindForm(what){const n=Date.now();return'<div data-lc205-rb="'+what+'"><p>'+(what==="train"?"When do you want to train again?":"No problem. When should I ask you again?")+'</p><div class="lc205-r"><button type="button" class="btn btn-ghost" data-lc205-when="week">In a week</button><button type="button" class="btn btn-ghost" data-lc205-when="first">On '+E(dm(nextFirst(n)))+'</button><label class="lc205-day"><span>Another day</span><input type="date" class="input" data-lc205-date min="'+iso(n+DAY)+'" max="'+iso(n+190*DAY)+'"></label></div><p class="lc205-err" role="alert"></p></div>'}
  function remindDone(r,what){const g=!sess();return'<div data-lc205-rb="'+what+'"><h3>Good. On '+E(dm(r.at))+" I write to you.</h3><p>"+(g?"The message comes in your chat with me, here on this device.":"The message comes in your chat with me.")+"</p>"+(r.mail&&!r.email?'<form class="lc205-f" data-lc205-mail data-at="'+E(r.at)+'"><label class="field"><span class="field-label">In your mailbox too? One mail, nothing else.</span><input class="input" name="m" type="email" inputmode="email" autocomplete="email" autocapitalize="off" spellcheck="false" maxlength="130" placeholder="you@example.com" value="'+E(sess()&&sess().email||"")+'"></label><p class="lc205-err" role="alert"></p><button type="submit" class="btn btn-ghost">Mail me that day too</button></form>':r.email?"<p>And one mail that day.</p>":"")+'<div class="btn-row"><button type="button" class="btn btn-primary" data-close>Done</button><button type="button" class="btn btn-quiet btn-sm" data-lc205-off>No reminder</button></div></div>'}
  let RS=null;
  function remind(what){if(typeof openSheet!=="function")return;const w=what==="train"?"train":"pro";openSheet({title:"Remind me",cls:"lc205-sheet",noFocus:true,html:'<div data-lc205-rbox>'+remindForm(w)+"</div>",onMount(s){RS=s},onClose(){RS=null}});
    rpc("lc205_remind",{p_device:dev(),p:{what:w}}).then(r=>{const b=Q("[data-lc205-rbox]");if(r&&r.ok&&r.at&&b&&Q("[data-lc205-when]",b))b.innerHTML=remindDone(r,w)})}
  async function when(v,what,mail,err){const r=await rpc("lc205_remind",{p_device:dev(),p:{what:what,when:v,tok:tok(),email:mail||undefined}}),b=Q("[data-lc205-rbox]");if(!b)return;
    if(r&&r.ok){b.innerHTML=remindDone(r,what);return}
    if(r&&r.error==="where"){b.innerHTML='<form class="lc205-f" data-lc205-mail data-at="'+E(v)+'" data-lc205-rb="'+what+'"><label class="field"><span class="field-label">Where can I reach you that day? One mail, nothing else.</span><input class="input" name="m" type="email" inputmode="email" autocomplete="email" autocapitalize="off" spellcheck="false" maxlength="130" placeholder="you@example.com"></label><p class="lc205-err" role="alert"></p><button type="submit" class="btn btn-primary">Remind me</button></form>';return}
    const m={bad_email:"That does not look like an e-mail address.",bad_day:"Pick a day in the next six months.",slow_down:"Too many tries. Wait an hour."}[r&&r.error]||"That did not work. Check your connection and try again.";if(err)err.textContent=m;else say(m,"bad")}

  /* the chat itself: one quiet line under the box to write in (not for Kyenzo, not for who has Pro, not while the username is asked) */
  function chatLine(){const r=route();if(r!=="dm"&&r!=="coach-chat"||owner()||paying())return;const f=Q("[data-lc129-say]")||Q("#view form textarea, #view form input[name=t]")&&Q("#view form");if(!f||Q("[data-lc205-chat]"))return;
    const p=D.createElement("p");p.className="lc205-chat";p.setAttribute("data-lc205-chat","");p.innerHTML=remindHTML("pro","Remind me another day");f.after(p)}

  /* ================= the owner (#lesson-links) ================= */
  /* pure: his reel, his sentence: a quote may only be shown when they said so, and then without the name */
  function learnedHTML(L){if(!L||!L.length)return"";const ok=L.filter(x=>x.ok).length;return'<details class="lc205-le"><summary>What they took out of the lesson ('+L.length+")</summary><p class=\"small muted\">"+(ok?ok+" of them may be shown, without the name.":"Nobody gave permission to show it yet.")+"</p><ul>"+L.map(x=>"<li><blockquote>"+E(x.text)+"</blockquote><small>"+E(x.who)+(x.score?", gave "+(x.score===8?"an 8":"a "+x.score):"")+(x.ok?' <b class="lc205-ok">'+ic("circle-check")+" You may show it</b>":" Not to show")+"</small></li>").join("")+"</ul></details>"}
  function remindList(L){return L&&L.length?'<p class="small"><b>'+L.length+" "+(L.length===1?"person asked":"people asked")+" for a reminder.</b> Next: "+L.slice(0,4).map(x=>E(x.who)+" on "+E(dm(x.at))).join(", ")+". The app writes to them that day.</p>":""}
  function helloHTML(c){const v=c&&c.hello_video||"",on=!c||c.hello_on!==false;return'<div class="lc205-he" data-lc205-he><h3>Your hello on the page</h3><p class="small muted">A short video of you, 10 to 20 seconds, on top of the link instead of a text. Say who you are, ask how their chess is going, and that they only have to tap a number. It also stands on the welcome in the app.</p>'+(v?'<video src="'+E(v)+'#t=0.1" controls playsinline preload="metadata"></video>':"")+'<div class="btn-row"><label class="btn btn-'+(v?"ghost":"primary")+' btn-sm">'+ic("video")+" "+(v?"Another video":"Choose or film a video")+'<input type="file" accept="video/*" data-lc205-vid hidden></label>'+(v?'<button type="button" class="btn btn-ghost btn-sm" data-lc205-hon="'+(on?0:1)+'">'+(on?"Hide it for now":"Show it again")+"</button>":"")+'</div><p class="small" data-lc205-vm role="status"></p></div>'}
  function ownerHTML(a){return a&&a.ok?helloHTML(a.cfg||{})+learnedHTML(a.learned)+remindList(a.remind)+(a.wishes?'<p class="small"><b>'+E(a.wishes)+"</b> asked somebody to buy it for them, <b>"+E(a.wishes_given)+"</b> got it.</p>":""):""}
  const mimeOf=()=>{const L=["video/mp4;codecs=avc1.42E01F,mp4a.40.2","video/mp4","video/webm;codecs=vp9,opus","video/webm"];try{return L.find(x=>MediaRecorder.isTypeSupported(x))||""}catch(e){return""}};
  /* every phone must be able to play it: a file that is not a small mp4 is played once and recorded again, at most 720 pixels wide */
  function shrink(file,tick,max){return new Promise((ok,no)=>{
    const u=URL.createObjectURL(file),v=D.createElement("video");v.src=u;v.playsInline=true;v.preload="auto";const end=e=>{URL.revokeObjectURL(u);no(e)};v.onerror=()=>end(new Error("This phone cannot read that video. Film it again in the camera app, or send me the file."));
    v.onloadedmetadata=async()=>{try{
      if(v.duration>(max||90))throw new Error(max?"This video is longer than "+Math.round(max/60)+" minutes.":"Keep it under 90 seconds. 10 to 20 works best.");const m=mimeOf();if(!m)throw new Error("This browser cannot make the video smaller. Try it in Chrome.");
      const k=Math.min(1,720/Math.min(v.videoWidth,v.videoHeight)),c=D.createElement("canvas");c.width=Math.round(v.videoWidth*k/2)*2;c.height=Math.round(v.videoHeight*k/2)*2;const x=c.getContext("2d"),st=c.captureStream(30),AC=W.AudioContext||W.webkitAudioContext,ac=new AC(),src=ac.createMediaElementSource(v),out=ac.createMediaStreamDestination();src.connect(out);out.stream.getAudioTracks().forEach(t=>st.addTrack(t));
      const rec=new MediaRecorder(st,{mimeType:m,videoBitsPerSecond:2200000,audioBitsPerSecond:96000}),P=[];rec.ondataavailable=e=>{if(e.data&&e.data.size)P.push(e.data)};rec.onstop=()=>{URL.revokeObjectURL(u);try{ac.close()}catch(e){}ok(new Blob(P,{type:m.split(";")[0]}))};
      let go=true;const draw=()=>{if(!go)return;x.drawImage(v,0,0,c.width,c.height);tick&&tick(Math.round(100*v.currentTime/v.duration));requestAnimationFrame(draw)};v.onended=()=>{go=false;setTimeout(()=>rec.stop(),150)};await ac.resume();rec.start(500);await v.play();draw()}catch(e){end(e)}}})}
  async function video(inp){const f=inp.files&&inp.files[0],m=Q("[data-lc205-vm]");if(!f||!m)return;try{
      let b=f;if(f.type!=="video/mp4"||f.size>14e6){m.textContent="Making it ready for every phone…";b=await shrink(f,p=>{m.textContent="Making it ready for every phone: "+p+" %. Keep this page open."})}
      m.textContent="Uploading…";const url=await LC148._t.upload(b),r=await rpc("lc205_save",{p:{hello_video:url,hello_on:true}});if(!r||!r.ok)throw new Error("Not saved. Try again.");say("It stands on top of your link now.");refreshOwner(r.cfg)}catch(e){m.textContent=String(e&&e.message||e)}}
  function refreshOwner(c){const b=Q("[data-lc205-he]");if(b)b.outerHTML=helloHTML(c)}

  /* ================= glue ================= */
  async function copy(t){try{await navigator.clipboard.writeText(t);say("Link copied.")}catch(e){const i=Q(".lc205-l input");if(i){i.select();try{D.execCommand("copy");say("Link copied.")}catch(x){}}}}
  function onClick(e){const t=e.target;if(!t||!t.closest)return;let b;
    if(t.closest("[data-lc205-ask]")){e.preventDefault();return ask()}
    if(b=t.closest("[data-lc205-copy]"))return void copy(b.getAttribute("data-lc205-copy"));
    if(b=t.closest("[data-lc205-share]")){const l=b.getAttribute("data-lc205-share"),x=askText(l);if(navigator.share)return void navigator.share({text:x}).catch(()=>{});location.href="https://wa.me/?text="+encodeURIComponent(x);return}
    if(t.closest("[data-lc205-edit]")){const x=Q("[data-lc205-box]");if(x)x.innerHTML=askForm();return}
    if(b=t.closest("[data-lc205-remind]")){e.preventDefault();return remind(b.getAttribute("data-lc205-remind"))}
    if(b=t.closest("[data-lc205-when]")){QA("[data-lc205-when]").forEach(x=>{x.disabled=true});const w=b.closest("[data-lc205-rb]");return void when(b.getAttribute("data-lc205-when"),w.getAttribute("data-lc205-rb"),"",Q(".lc205-err",w)).finally(()=>QA("[data-lc205-when]").forEach(x=>{x.disabled=false}))}
    if(b=t.closest("[data-lc205-off]")){const w=b.closest("[data-lc205-rb]").getAttribute("data-lc205-rb");return void rpc("lc205_remind",{p_device:dev(),p:{what:w,off:true}}).then(()=>{if(RS)RS.close();say("No reminder any more.")})}
    if(b=t.closest("[data-lc205-hon]")){b.disabled=true;return void rpc("lc205_save",{p:{hello_on:b.getAttribute("data-lc205-hon")==="1"}}).then(r=>{if(r&&r.ok)refreshOwner(r.cfg);else{b.disabled=false;say("Not saved. Try again.","bad")}})}}
  function onSubmit(e){const f=e.target;if(!f||!f.matches)return;if(f.matches("[data-lc205-wish]")){e.preventDefault();return void wish(f)}
    if(f.matches("[data-lc205-mail]")){e.preventDefault();const m=f.elements.m.value.trim(),er=Q(".lc205-err",f);if(!/^[^\s@]{1,64}@[^\s@]+\.[^\s@]{2,24}$/.test(m)){er.textContent="That does not look like an e-mail address.";f.elements.m.focus();return}const w=f.getAttribute("data-lc205-rb")||f.closest("[data-lc205-rb]").getAttribute("data-lc205-rb");when(f.getAttribute("data-at"),w,m,er)}}
  function onChange(e){const c=e.target;if(!c||!c.matches)return;if(c.matches("[data-lc205-vid]"))return void video(c);if(c.matches("[data-lc205-date]")&&/^\d{4}-\d\d-\d\d$/.test(c.value)){const w=c.closest("[data-lc205-rb]");when(c.value,w.getAttribute("data-lc205-rb"),"",Q(".lc205-err",w))}}
  function css(){if(Q("#lc205-css"))return;const s=D.createElement("style");s.id="lc205-css";
    s.textContent=".lc205-f,.lc205-d,.lc205-r{display:grid;gap:14px}.lc205-f>*,.lc205-d>*{margin:0}.lc205-go{min-height:52px}.lc205-err{color:#fca5a5;font-weight:600;margin:0}.lc205-err:empty{display:none}.lc205-o{border:0;margin:0;padding:0;display:grid;gap:8px}.lc205-o label{display:grid;grid-template-columns:22px 1fr auto;gap:12px;align-items:center;min-height:54px;padding:0 14px;border-radius:14px;background:#0f172a;box-shadow:inset 0 0 0 1px #475569;cursor:pointer}.lc205-o label:has(input:checked){background:#0c2a40;box-shadow:inset 0 0 0 2px #38bdf8}.lc205-o input{width:20px;height:20px;accent-color:#38bdf8}.lc205-o b{font-size:19px}"
      +"[data-lc205-rb]:not(form){display:grid;gap:14px}[data-lc205-rb]>*{margin:0}.lc205-o .field-label{margin-bottom:6px}.lc205-l{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px}.lc205-r .btn{min-height:52px}.lc205-day{display:grid;gap:6px;color:#cbd5e1}.lc205-day .input{min-height:48px;color-scheme:dark}.lc205-d .lc173-lnk{justify-self:start}.lc205-sheet h3{margin:0 0 6px;font-size:1.3rem}"
      +".lc205-chat{margin:0;text-align:center;line-height:1}.lc140-wait .lc205-chat{display:none}.lc205-chat .lc173-lnk{font-size:14px;color:#94a3b8;min-height:40px}"
      +".lc205-he video{display:block;width:min(200px,60%);border-radius:16px;margin:0 0 12px;background:#0b1220}.lc205-he .btn{min-height:44px}.lc205-le ul{list-style:none;margin:0;padding:0;display:grid;gap:12px}.lc205-le blockquote{margin:0;padding-left:12px;border-left:3px solid #38bdf8;color:#f1f5f9;overflow-wrap:anywhere}.lc205-le small{color:#94a3b8}.lc205-ok{color:#86efac;font-weight:600}";
    D.head.appendChild(s)}
  function init(){try{css();D.addEventListener("click",onClick);D.addEventListener("submit",onSubmit);D.addEventListener("change",onChange)}catch(e){console.error("lc205",e)}}
  function afterRender(){try{const r=route();if(r==="dm"||r==="coach-chat")[300,1200,3000].forEach(ms=>setTimeout(chatLine,ms))}catch(e){}}
  return{init:init,afterRender:afterRender,version:VERSION,askHTML:askHTML,remindHTML:remindHTML,ask:ask,remind:remind,ownerHTML:ownerHTML,_t:{rpc:rpc,dev:dev,first:first,askText:askText,nextFirst:nextFirst,dm:dm,learnedHTML:learnedHTML,remindList:remindList,helloHTML:helloHTML,askForm:askForm,askDone:askDone,remindForm:remindForm,remindDone:remindDone,shrink:shrink}};
})();
if(typeof module!=="undefined")module.exports=LC205;
/*@@end lc205*/
