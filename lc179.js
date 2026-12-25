/*@@module lc179*/
/* LC179 (9.130.0, asked by Kyenzo on 24 Dec 2026: "dat ik vanuit mijn app content kan posten en schedulen ... en aan mijn business partners deze sterke tool kan geven"): one video, every channel.
   The Content tab of the Social Media Manager (LC122 hands it the workspace, its accounts and its posts):
     1. choose a video (it goes straight to a private folder of this workspace; functions/social/content.js), or take one from the Creator Studio (LC179.withBlob)
     2. the text, and a title for YouTube (empty = the first line of the text)
     3. where: Instagram, YouTube, TikTok, each to the workspace's own account
     4. now, or at a time. Instagram and TikTok are sent by the server at that time; YouTube keeps the time itself
   Under it: what is coming, what is posted, with a link, and per channel "I posted it" and "Copy the text and open" for whoever has no connection yet.
   TikTok's rules for a post from another app (their review looks at exactly this screen): it shows the name of the account it goes to; who may see it has NO choice made beforehand; comments,
   duet and stitch are off until they are switched on, and greyed when the account forbids them; advertising is a switch with its two kinds and the label it gives; the music sentence with its
   box; a preview of the video; the text can still be changed; the app puts no mark of its own on the video. The server refuses a post without those choices too. */
const LC179=(()=>{
  "use strict";
  const VERSION="9.130.0",D=typeof document!=="undefined"?document:null,W=typeof window!=="undefined"?window:{},MB=1048576,MAX=50*MB,KIND={"video/mp4":"MP4","video/quicktime":"MOV","video/webm":"WebM"};
  const Q=(s,r)=>(r||D).querySelector(s),QA=(s,r)=>[].slice.call((r||D).querySelectorAll(s)),E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const ic=n=>{try{return icon(n)}catch(e){return""}},say=(m,k)=>{try{toast(m,k||"")}catch(e){}};
  const NAME={ig:"Instagram",yt:"YouTube",tt:"TikTok"},ICON={ig:"instagram",yt:"youtube",tt:"tiktok"},PLAT={ig:"instagram",yt:"youtube",tt:"tiktok"},SEE={PUBLIC_TO_EVERYONE:"Everyone",MUTUAL_FOLLOW_FRIENDS:"Friends",FOLLOWER_OF_CREATOR:"Followers",SELF_ONLY:"Only me"};
  let A=null,DR=null,TI=null,TIws="";
  const fresh=()=>({id:null,path:"",link:"",file:null,url:"",secs:0,w:0,h:0,title:"",caption:"",ch:{ig:true,yt:true,tt:false},ytp:"public",ytk:false,tt:{privacy:"",comment:false,duet:false,stitch:false,promo:false,own:false,paid:false,music:false},when:"now",at:"",busy:"",prog:0,res:null});
  const acc=p=>((A&&A.accounts)||[]).filter(a=>a.platform===PLAT[p]&&a.status==="connected")[0]||null;
  /* Google keeps every video of an app it has not audited yet private (functions/social/youtube.js): said beforehand, and off until somebody switches it on */
  const ytPub=()=>{const a=acc("yt");return !!(a&&a.stats&&a.stats.public)};
  const pad=n=>String(n).padStart(2,"0"),local=d=>d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate())+"T"+pad(d.getHours())+":"+pad(d.getMinutes());
  const short=t=>{const d=new Date(t);return isNaN(d)?"":d.toLocaleString("en-GB",{weekday:"short",day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"})};

  /* ---------- pure: what is wrong with this video for a channel ("" = fine); hard = it cannot go there ---------- */
  function videoNote(v,ch,max){
    if(!v||!v.type)return null;const tall=v.h>v.w;
    if(ch==="ig"&&v.type==="video/webm")return{hard:true,t:"Instagram takes MP4 or MOV, this is WebM."};
    if(ch==="tt"&&max&&v.secs>max)return{hard:true,t:"TikTok lets this account post up to "+Math.round(max/60)+" minutes."};
    if(ch==="ig"&&v.secs>900)return{hard:true,t:"Instagram takes up to 15 minutes."};
    if(ch==="ig"&&v.secs&&v.secs<3)return{hard:true,t:"Instagram wants at least 3 seconds."};
    if(ch==="ig"&&v.secs>90)return{t:"Longer than 90 seconds: it will not show in the Reels tab."};
    if(ch==="yt"&&v.w&&(!tall||v.secs>180))return{t:"This becomes a normal video. A Short stands up and is at most 3 minutes."};
    if(v.w&&!tall)return{t:"This video lies down. Standing (9:16) fills the phone."};
    return null;
  }
  /* pure: the first thing that still has to be done before the button works */
  function missing(d,conn,ti,now){
    if(!d.file&&!d.path&&!d.link)return"Choose a video first.";
    if(!String(d.caption||"").trim()&&!String(d.title||"").trim())return"Write a text.";
    const on=["ig","yt","tt"].filter(c=>d.ch[c]&&conn[c]);if(!on.length)return"Switch on at least one channel.";
    const v=d.file?{type:d.file.type,secs:d.secs,w:d.w,h:d.h}:null;for(const c of on){const n=videoNote(v,c,ti&&ti.max);if(n&&n.hard)return n.t}
    if(d.when==="at"){const t=Date.parse(d.at);if(!t||t<(now||Date.now())+12e4)return"Pick a time that still has to come.";if(on.indexOf("yt")>=0&&conn.yt&&!(conn.yt.stats&&conn.yt.stats.public))return"YouTube cannot be planned yet: switch it off, or choose Now.";if(t>(now||Date.now())+75*864e5)return"At most 75 days ahead."}
    if(on.indexOf("tt")>=0&&ti&&ti.direct){const o=d.tt;if(!o.privacy)return"TikTok: choose who can see it.";if(o.promo&&!o.own&&!o.paid)return"TikTok: say what the video promotes.";if(o.promo&&o.paid&&o.privacy==="SELF_ONLY")return"TikTok: a paid partnership cannot be for only you.";if(!o.music)return"TikTok: tick the sentence about the music."}
    return"";
  }
  /* pure: what one post is doing, for the list */
  function stateOf(c){
    const s=["ig","yt","tt"].map(k=>((c[k]||{}).status)||"idle"),any=f=>s.some(f);
    return any(x=>/^(scheduled|sending|container|processing)$/.test(x))?"coming":any(x=>/^(published|private|manual|draft)$/.test(x))?"posted":"draft";
  }

  /* ---------- the screen ---------- */
  const WORD={scheduled:"Planned",sending:"On its way",container:"Instagram is working on it",processing:"TikTok is working on it",published:"Posted",manual:"Posted by you",draft:"In your TikTok inbox",private:"On YouTube, private",error:"Not posted"};
  function whereRow(c){
    const a=acc(c),d=DR,n=d.file?videoNote({type:d.file.type,secs:d.secs,w:d.w,h:d.h},c,TI&&TI.max):null,done=d.doneCh&&d.doneCh[c],on=!!(a&&d.ch[c]&&!done);
    const who=c==="tt"&&TI&&TI.name?TI.name:a?(a.username?"@"+a.username:(a.stats&&a.stats.channel_title)||""):"";
    let h='<div class="lc179-ch'+(on?" is-on":"")+(a?"":" is-off")+'" data-c="'+c+'"><label class="lc179-sw"><input type="checkbox" data-lc179-ch="'+c+'"'+(on?" checked":"")+(a&&!done?"":" disabled")+'><i class="lc179-tg" aria-hidden="true"></i><span class="lc179-ic">'+ic(ICON[c])+"</span><span><b>"+NAME[c]+"</b><small>"+(done?"already posted there":a?E(who):"not connected yet")+"</small></span></label>"
      +(a?"":'<button type="button" class="btn btn-ghost btn-sm" data-lc179-go="ai">Connect</button>');
    if(on&&n)h+='<p class="lc179-note'+(n.hard?" is-bad":"")+'">'+E(n.t)+"</p>";
    if(on&&c==="yt"&&!ytPub())h+='<p class="lc179-note">Google has not checked this app yet. Until then YouTube keeps every video from it private, also afterwards. For a public video: “Copy the text and open”, and upload it in YouTube yourself.</p>';
    else if(on&&c==="yt")h+=(d.when==="at"?'<p class="lc179-note is-calm">YouTube makes it public at your time, by itself.</p>':'<label class="lc179-f"><span>Who can see it</span><select data-lc179-ytp><option value="public"'+(d.ytp==="public"?" selected":"")+'>Everyone</option><option value="unlisted"'+(d.ytp==="unlisted"?" selected":"")+'>People with the link</option><option value="private"'+(d.ytp==="private"?" selected":"")+">Only me</option></select></label>")
      +'<label class="lc179-ck"><input type="checkbox" data-lc179-ytk'+(d.ytk?" checked":"")+'> <span>This video is made for children <small>(YouTube asks everybody)</small></span></label><p class="lc179-note is-calm">By posting, you confirm that the video follows YouTube’s <a href="https://www.youtube.com/t/terms" target="_blank" rel="noopener">Terms of Service</a> and <a href="https://www.youtube.com/howyoutubeworks/policies/community-guidelines/" target="_blank" rel="noopener">Community Guidelines</a>.</p>';
    if(on&&c==="tt")h+=ttHTML();
    return h+"</div>";
  }
  function ttHTML(){
    const o=DR.tt,t=TI;if(!t)return'<p class="lc179-note">Asking TikTok what this account may do…</p>';
    if(t.error)return'<p class="lc179-note is-bad">'+E(t.error)+"</p>";
    if(!t.direct)return'<p class="lc179-note">'+(t.draft?"It goes to your TikTok inbox. You add the sound and press Post in TikTok.":"TikTok has not approved this app for posting yet. After you press the button you get the text to copy, and you post it in TikTok yourself.")+"</p>";
    const box=(k,l,off)=>'<label class="lc179-ck'+(off?" is-off":"")+'"><input type="checkbox" data-lc179-tt="'+k+'"'+(o[k]&&!off?" checked":"")+(off?" disabled":"")+"> "+l+(off?" <small>(off in your TikTok settings)</small>":"")+"</label>";
    return'<div class="lc179-tt">'
      +'<p class="lc179-to">'+(t.avatar?'<img src="'+E(t.avatar)+'" alt="" referrerpolicy="no-referrer">':"")+"Posting to <b>"+E(t.name)+"</b></p>"
      +'<label class="lc179-f"><span>Who can see this video</span><select data-lc179-ttp><option value=""'+(o.privacy?"":" selected")+">Choose…</option>"+t.privacy.map(p=>'<option value="'+E(p)+'"'+(o.privacy===p?" selected":"")+(o.promo&&o.paid&&p==="SELF_ONLY"?" disabled":"")+">"+E(SEE[p]||p)+"</option>").join("")+"</select></label>"
      +'<fieldset><legend>Allow people to</legend>'+box("comment","Comment",t.comment_off)+box("duet","Duet",t.duet_off)+box("stitch","Stitch",t.stitch_off)+"</fieldset>"
      +box("promo","This video promotes a brand, a product or a service")
      +(o.promo?'<div class="lc179-promo">'+box("own","Your brand: you promote yourself or your own business")+box("paid","Branded content: you promote somebody else, and get something for it")+'<p class="lc179-note">'+(o.paid?"TikTok labels it “Paid partnership”. ":o.own?"TikTok labels it “Promotional content”. ":"Choose at least one. ")+"The label cannot be changed after posting.</p></div>":"")
      +'<label class="lc179-ck"><input type="checkbox" data-lc179-tt="music"'+(o.music?" checked":"")+'> <span>By posting, you agree to TikTok’s '+(o.promo&&o.paid?'<a href="https://www.tiktok.com/legal/page/global/bc-policy/en" target="_blank" rel="noopener">Branded Content Policy</a> and ':"")+'<a href="https://www.tiktok.com/legal/page/global/music-usage-confirmation/en" target="_blank" rel="noopener">Music Usage Confirmation</a>.</span></label></div>';
  }
  function composerHTML(){
    const d=DR,conn={ig:acc("ig"),yt:acc("yt"),tt:acc("tt")},m=missing(d,conn,TI),n=["ig","yt","tt"].filter(c=>d.ch[c]&&conn[c]&&!(d.doneCh&&d.doneCh[c])).length,has=d.file||d.path||d.link,dflt=d.at||local(new Date(Date.now()+36e5));
    if(d.res)return resHTML();
    return'<section class="lc122-card lc179-c" data-lc179-c><p class="lc179-k">'+(d.id?"Post it on another channel":"Post a video")+'</p><h2>One video, every channel.</h2>'
      +'<div class="lc179-step"><b>1. The video</b>'+(has?'<div class="lc179-vid">'+(d.url?'<video src="'+E(d.url)+'" controls muted playsinline preload="metadata"></video>':'<span class="lc179-film">'+ic("film")+"</span>")+"<div><b>"+E(d.file?d.file.name||"Your video":"The video of this post")+"</b><small>"+(d.file?(KIND[d.file.type]||"")+" · "+(d.file.size/MB).toFixed(1)+" MB"+(d.secs?" · "+Math.round(d.secs)+" s":"")+(d.w?" · "+d.w+" × "+d.h:""):"")+"</small>"+(d.id?"":'<button type="button" class="btn btn-quiet btn-sm" data-lc179-pick>Choose another one</button>')+"</div></div>"
          :'<button type="button" class="lc179-drop" data-lc179-pick>'+ic("cloud-arrow-up")+"<b>Choose a video</b><small>MP4 or MOV, up to 50 MB. Standing (9:16) works best.</small></button>")+"</div>"
      +'<div class="lc179-step"><b>2. The text</b><textarea rows="4" maxlength="2200" data-lc179-in="caption" placeholder="The first line decides if they stop. Then one idea. Then what they can do.">'+E(d.caption)+'</textarea><small class="lc179-cnt" data-lc179-cnt>'+d.caption.length+' / 2,200</small><label class="lc179-f"><span>Title on YouTube</span><input maxlength="100" data-lc179-in="title" value="'+E(d.title)+'" placeholder="Empty: the first line of your text"></label></div>'
      +'<div class="lc179-step"><b>3. Where</b>'+["ig","yt","tt"].map(whereRow).join("")+"</div>"
      +'<div class="lc179-step"><b>4. When</b><div class="lc179-when"><label><input type="radio" name="lc179w" value="now" data-lc179-when'+(d.when==="now"?" checked":"")+'> Now</label><label><input type="radio" name="lc179w" value="at" data-lc179-when'+(d.when==="at"?" checked":"")+"> At a time</label>"+(d.when==="at"?'<input type="datetime-local" data-lc179-at value="'+E(dflt)+'" min="'+local(new Date())+'">':"")+"</div></div>"
      +(d.busy?'<div class="lc179-busy" role="status"><b>'+E(d.busy)+'</b><span class="lc179-bar"><i style="width:'+Math.round(d.prog*100)+'%"></i></span></div>':'<button type="button" class="btn btn-primary lc179-send" data-lc179-send'+(m?" disabled":"")+">"+(d.when==="at"?"Plan it":"Post it")+(n>1?" on "+n+" channels":n?" on "+NAME[["ig","yt","tt"].filter(c=>d.ch[c]&&conn[c]&&!(d.doneCh&&d.doneCh[c]))[0]]:"")+'</button><p class="lc179-miss" data-lc179-miss>'+E(m)+"</p>")
      +(d.id||has||d.caption?'<button type="button" class="btn btn-quiet btn-sm" data-lc179-new>Start again</button>':"")+"</section>";
  }
  function resHTML(){
    const d=DR;return'<section class="lc122-card lc179-c" data-lc179-c><p class="lc179-k">Done</p><h2>'+(Object.keys(d.res).every(c=>d.res[c].ok)?(d.when==="at"?"It is planned.":"It is on its way."):"Not everything worked.")+'</h2><ul class="lc179-res">'
      +Object.keys(d.res).map(c=>{const r=d.res[c];return'<li class="'+(r.ok?"is-ok":"is-bad")+'">'+ic(ICON[c])+"<div><b>"+NAME[c]+"</b><span>"+E(r.ok?(r.scheduled||r.status==="scheduled"?"Planned for "+short(r.at)+".":"")+(r.note?" "+r.note:r.status==="published"?" Posted.":""):r.error||"It did not work.")+"</span>"+(r.permalink?'<a href="'+E(r.permalink)+'" target="_blank" rel="noopener">Open it</a>':"")+(!r.ok&&r.manual?'<button type="button" class="btn btn-ghost btn-sm" data-lc179-copy="'+c+'">Copy the text and open '+NAME[c]+"</button>":"")+"</div></li>"}).join("")
      +'</ul><button type="button" class="btn btn-primary" data-lc179-new>Post another one</button></section>';
  }
  function chRow(c,k){
    const x=c[k]||{},s=x.status||"idle",a=acc(k),bits=[];
    if(WORD[s])bits.push('<em class="lc122-tag'+(s==="error"?" is-bad":/published|private|manual|draft/.test(s)?" is-ok":"")+'">'+WORD[s]+(x.at&&/scheduled|published|private/.test(s)?" · "+E(short(x.at)):"")+"</em>");
    if(x.permalink)bits.push('<a href="'+E(x.permalink)+'" target="_blank" rel="noopener">Open</a>');
    if(x.note)bits.push('<small class="lc179-note">'+E(x.note)+"</small>");if(x.error)bits.push('<small class="lc179-note is-bad">'+E(x.error)+"</small>");
    const act=[];if(A.can){
      if(s==="container")act.push('<button type="button" class="btn btn-quiet btn-sm" data-lc179-chk="ig">Look again</button>');if(s==="processing")act.push('<button type="button" class="btn btn-quiet btn-sm" data-lc179-chk="tt">Look again</button>');
      if(s==="scheduled"&&k!=="yt")act.push('<button type="button" class="btn btn-quiet btn-sm" data-lc179-mark="'+k+'|idle">Cancel</button>');if(s==="scheduled"&&k==="yt"&&x.video_id)act.push('<a class="btn btn-quiet btn-sm" href="https://studio.youtube.com/video/'+E(x.video_id)+'/edit" target="_blank" rel="noopener">Change it in YouTube Studio</a>');
      if(s==="idle"||s==="error"||s==="private")act.push('<button type="button" class="btn btn-quiet btn-sm" data-lc179-copy="'+k+'">Copy the text and open</button>','<button type="button" class="btn btn-quiet btn-sm" data-lc179-mark="'+k+'|manual">I posted it</button>');
    }
    return'<div class="lc179-r"><span class="lc179-ic">'+ic(ICON[k])+"</span><div><b>"+NAME[k]+"</b> "+(bits.join(" ")||'<small class="muted">not yet'+(a?"":", not connected")+"</small>")+(act.length?'<div class="btn-row">'+act.join("")+"</div>":"")+"</div></div>";
  }
  function itemHTML(c){
    const open=["ig","yt","tt"].filter(k=>{const s=(c[k]||{}).status||"idle";return(s==="idle"||s==="error")&&acc(k)}),vid=c.video_path||c.video_url||c.library_id;
    return'<article class="lc122-card lc179-i" data-lc179-i="'+E(c.id)+'"><h3>'+E(c.title||String(c.caption||"").split("\n")[0]||"A video")+"</h3>"+(c.caption&&c.title?'<p class="lc179-cap">'+E(c.caption)+"</p>":"")+["ig","yt","tt"].map(k=>chRow(c,k)).join("")
      +(A.can?'<div class="btn-row">'+(vid&&open.length?'<button type="button" class="btn btn-ghost btn-sm" data-lc179-again>'+ic("share-nodes")+" Post it on "+(open.length>1?"another channel":NAME[open[0]])+"</button>":"")+(c.video_path&&stateOf(c)!=="coming"?'<button type="button" class="btn btn-quiet btn-sm" data-lc179-drop>Remove the file</button>':"")+'<button type="button" class="btn btn-quiet btn-sm" data-lc179-del>Remove from this list</button></div>':"")+"</article>";
  }
  function html(api){
    A=api;if(!DR)DR=fresh();if(!DR.touched&&!DR.file&&!DR.id)DR.ch.yt=ytPub();css();picker();if(TIws!==A.ws){TIws=A.ws;TI=null}
    if(acc("tt")&&!TI&&A.can)setTimeout(askTt,0);
    const L=A.items||[],by=s=>L.filter(c=>stateOf(c)===s),part=(t,l,more)=>l.length?'<h2 class="lc179-h">'+t+" <small>"+l.length+"</small></h2>"+l.slice(0,more||50).map(itemHTML).join(""):"";
    return'<div class="lc179" data-lc179>'+(A.can?composerHTML():"")+(A.error?'<p class="lc122-err">'+E(A.error)+"</p>":A.items?part("Coming up",by("coming"))+part("Not sent yet",by("draft"))+part("Posted",by("posted"),20)+(L.length?"":'<p class="muted">Your posts show here: what is coming, and what is out.</p>'):'<p class="muted">Loading…</p>')+"</div>";
  }
  let asking=false;
  async function askTt(){if(asking||TI||!A)return;asking=true;const w=A.ws,r=await A.fn("/content/ttinfo",{ws:w}).catch(()=>null);asking=false;if(!A||A.ws!==w)return;TI=r&&r.ok?r:{direct:false,draft:false,error:(r&&r.error)||"TikTok did not answer. Try again in a minute."};if(TI.connected&&(TI.direct||TI.draft)&&DR&&!DR.file&&!DR.touched)DR.ch.tt=true;paint()}
  /* only our own part is drawn again, and a field somebody is typing in keeps its cursor */
  function paint(){
    const el=D&&Q("[data-lc179]");if(!el||!A)return;const f=D.activeElement,k=f&&el.contains(f)&&(f.getAttribute("data-lc179-in")||(f.hasAttribute("data-lc179-at")?"at":"")),p=k&&f.selectionStart!=null?f.selectionStart:null,v=Q("video",el),t=v&&!v.paused?v.currentTime:0;
    const w=D.createElement("div");w.innerHTML=html(A);el.replaceWith(w.firstChild);
    if(k){const n=k==="at"?Q("[data-lc179-at]"):Q('[data-lc179-in="'+k+'"]');if(n){n.focus();try{if(p!=null)n.setSelectionRange(p,p)}catch(e){}}}
    if(t){const n=Q("[data-lc179] video");if(n){n.currentTime=t}}
  }
  function light(){const m=missing(DR,{ig:acc("ig"),yt:acc("yt"),tt:acc("tt")},TI),b=Q("[data-lc179-send]"),x=Q("[data-lc179-miss]"),c=Q("[data-lc179-cnt]");if(b)b.disabled=!!m;if(x)x.textContent=m;if(c)c.textContent=DR.caption.length+" / 2,200"}

  /* ---------- the video ---------- */
  /* the file box lives outside the part that is drawn again: with the phone's own picker open, an answer of TikTok redrew the page and the chosen video was lost */
  function picker(){let i=Q("#lc179-file");if(!i){i=D.createElement("input");i.type="file";i.id="lc179-file";i.accept="video/mp4,video/quicktime,video/webm";i.hidden=true;i.addEventListener("change",()=>{const f=i.files&&i.files[0];take(f);i.value=""});D.body.appendChild(i)}return i}
  function take(file){
    if(!file)return;const type=String(file.type||"").split(";")[0].toLowerCase()||(/\.mov$/i.test(file.name||"")?"video/quicktime":/\.webm$/i.test(file.name||"")?"video/webm":/\.mp4$/i.test(file.name||"")?"video/mp4":"");
    if(!KIND[type]){say("Pick an MP4 or MOV video.","bad");return}
    if(file.size>MAX){say("This video is "+Math.round(file.size/MB)+" MB. The limit is 50 MB: export it at 1080p, or a little shorter.","bad");return}
    if(DR.url)try{URL.revokeObjectURL(DR.url)}catch(e){}
    DR.file=type===file.type?file:new File([file],file.name||"video",{type:type});DR.path="";DR.link="";DR.url=URL.createObjectURL(file);DR.secs=0;DR.w=0;DR.h=0;DR.touched=true;
    const v=D.createElement("video");v.preload="metadata";v.muted=true;v.onloadedmetadata=()=>{const fin=()=>{DR.secs=isFinite(v.duration)?v.duration:0;DR.w=v.videoWidth;DR.h=v.videoHeight;paint()};
      if(isFinite(v.duration))fin();else{v.ontimeupdate=()=>{v.ontimeupdate=null;fin()};v.currentTime=1e7}};v.onerror=()=>paint();v.src=DR.url;paint();
  }
  const put=(url,file,on)=>new Promise((ok,no)=>{const x=new XMLHttpRequest();x.open("PUT",url);x.setRequestHeader("Content-Type",file.type);x.setRequestHeader("x-upsert","true");x.upload.onprogress=e=>{if(e.lengthComputable)on(e.loaded/e.total)};x.onload=()=>x.status<300?ok():no(new Error("The video did not arrive ("+x.status+"). Try again."));x.onerror=()=>no(new Error("The connection broke while the video went up. Try again."));x.send(file)});
  async function send(){
    const d=DR,conn={ig:acc("ig"),yt:acc("yt"),tt:acc("tt")};if(d.busy||missing(d,conn,TI))return;const step=(t,p)=>{d.busy=t;d.prog=p;paint()},at=d.when==="at"?new Date(d.at||Q("[data-lc179-at]").value).toISOString():null,fail=m=>{d.busy="";paint();say(m,"bad")};
    try{
      if(d.file&&!d.path){step("Your video goes up…",0);const u=await A.fn("/content/upload",{ws:A.ws,name:d.file.name||"",mime:d.file.type,bytes:d.file.size});if(!u||!u.ok)return fail((u&&u.error)||"The video could not go up.");let last=0;
        await put(u.url,d.file,f=>{d.prog=f*.7;const n=Date.now();if(n-last>250){last=n;const b=Q(".lc179-bar i");if(b)b.style.width=Math.round(d.prog*100)+"%"}});d.path=u.path}
      if(!d.id){step("Saving…",.75);const s=await A.rpc("smm_content_save",{p_ws:A.ws,p_item:{title:d.title.trim(),caption:d.caption.trim(),video_path:d.path,video_url:d.link}});if(!s||!s.ok)return fail("Saving did not work. Try again.");d.id=s.id}
      const L=["ig","yt","tt"].filter(c=>d.ch[c]&&conn[c]&&!(d.doneCh&&d.doneCh[c])),res={};
      for(let i=0;i<L.length;i++){const c=L[i];step(NAME[c]+"…",.78+.2*i/L.length);
        const b={ws:A.ws,id:d.id};if(at)b.at=at;if(c==="yt"){b.privacy=d.ytp;b.title=d.title.trim();b.kids=d.ytk}if(c==="tt"){b.mode=TI&&TI.direct?"direct":"draft";if(TI&&TI.direct)b.opts=d.tt}
        const r=await A.fn("/content/"+c,b).catch(e=>({ok:false,error:"The server did not answer. Look in the list before you try again."}));res[c]=Object.assign({ok:false},r||{});if(at&&res[c].ok&&!res[c].at)res[c].at=at}
      d.busy="";d.res=res;if(d.done)try{d.done(L.filter(c=>res[c].ok).map(c=>PLAT[c]),at||new Date().toISOString())}catch(x){}await A.reload();paint();const el=Q("[data-lc179-c]");if(el)el.scrollIntoView({block:"start",behavior:"smooth"});
    }catch(e){fail(String((e&&e.message)||"It did not work. Try again."))}
  }
  const OPEN={ig:"https://www.instagram.com/",yt:"https://studio.youtube.com/",tt:"https://www.tiktok.com/upload"};
  const find=id=>((A&&A.items)||[]).filter(c=>c.id===id)[0];
  async function onClick(e){
    const t=e.target&&e.target.closest?e.target:null;if(!t||!t.closest("[data-lc179]")||!A)return;const b=t.closest("button");if(!b)return;const it=b.closest("[data-lc179-i]"),c=it&&find(it.getAttribute("data-lc179-i"));
    if(b.hasAttribute("data-lc179-pick")){picker().click();return}
    if(b.hasAttribute("data-lc179-go")){A.go(b.getAttribute("data-lc179-go"));return}
    if(b.hasAttribute("data-lc179-send")){send();return}
    if(b.hasAttribute("data-lc179-new")){if(DR.url)try{URL.revokeObjectURL(DR.url)}catch(x){}DR=fresh();if(TI&&(TI.direct||TI.draft))DR.ch.tt=true;paint();return}
    if(b.hasAttribute("data-lc179-again")&&c){DR=fresh();Object.assign(DR,{id:c.id,path:c.video_path||"",link:c.video_url||(c.library_id?"library":""),title:c.title||"",caption:c.caption||"",doneCh:{}});["ig","yt","tt"].forEach(k=>{const s=(c[k]||{}).status||"idle";DR.doneCh[k]=!(s==="idle"||s==="error");DR.ch[k]=!DR.doneCh[k]&&!!acc(k)&&(k!=="tt"||!!(TI&&(TI.direct||TI.draft)))&&(k!=="yt"||ytPub())});paint();Q("[data-lc179-c]").scrollIntoView({block:"start",behavior:"smooth"});return}
    if(b.hasAttribute("data-lc179-copy")){const k=b.getAttribute("data-lc179-copy"),x=c||DR,w=window.open(OPEN[k],"_blank","noopener");let ok=false;try{await navigator.clipboard.writeText(x.caption||x.title||"");ok=true}catch(z){}say(ok?"The text is copied: paste it in "+NAME[k]+".":"Copying did not work here.",ok?"good":"bad");return}
    if(b.hasAttribute("data-lc179-mark")&&c){const p=b.getAttribute("data-lc179-mark").split("|");b.disabled=true;await A.rpc("smm_content_mark",{p_ws:A.ws,p_id:c.id,p_channel:p[0],p_status:p[1]});await A.reload();paint();return}
    if(b.hasAttribute("data-lc179-chk")&&c){b.disabled=true;const r=await A.fn(b.getAttribute("data-lc179-chk")==="tt"?"/content/ttcheck":"/content/check",{ws:A.ws,id:c.id});if(r&&!r.ok)say(r.error||"No answer yet.","bad");await A.reload();paint();return}
    if((b.hasAttribute("data-lc179-drop")||b.hasAttribute("data-lc179-del"))&&c){const del=b.hasAttribute("data-lc179-del");if(!confirm(del?"Remove this post from the list? What is already on Instagram, YouTube or TikTok stays there.":"Remove the video file from the app? What is already posted stays."))return;b.disabled=true;
      if(c.video_path){const r=await A.fn("/content/drop",{ws:A.ws,id:c.id});if(!r||!r.ok){say((r&&r.error)||"It could not be removed now.","bad");b.disabled=false;return}}
      if(del){const r=await A.rpc("smm_content_delete",{p_ws:A.ws,p_id:c.id});if(!r||!r.ok)say("It could not be removed now.","bad")}await A.reload();paint();return}
  }
  function onInput(e){
    const t=e.target;if(!t||!t.closest||!t.closest("[data-lc179]")||!DR)return;const g=k=>t.getAttribute(k);
    if(e.type==="input"){if(g("data-lc179-in")){DR[g("data-lc179-in")]=t.value;DR.touched=true;light()}else if(t.hasAttribute("data-lc179-at")){DR.at=t.value;light()}return}
    if(g("data-lc179-ch")){DR.ch[g("data-lc179-ch")]=t.checked;DR.touched=true;paint();return}
    if(t.hasAttribute("data-lc179-ytp")){DR.ytp=t.value;return}
    if(t.hasAttribute("data-lc179-ytk")){DR.ytk=t.checked;return}
    if(t.hasAttribute("data-lc179-ttp")){DR.tt.privacy=t.value;light();return}
    if(g("data-lc179-tt")){const k=g("data-lc179-tt");DR.tt[k]=t.checked;if(k==="promo"&&!t.checked){DR.tt.own=false;DR.tt.paid=false}if(k==="paid"&&t.checked&&DR.tt.privacy==="SELF_ONLY"){DR.tt.privacy="";say("A paid partnership cannot be for only you: choose who can see it.")}if(k==="promo"||k==="paid"||k==="own")paint();else light();return}
    if(t.hasAttribute("data-lc179-when")){DR.when=t.value;if(DR.when==="at"&&!DR.at)DR.at=local(new Date(Date.now()+36e5));paint()}
  }
  /* a finished video of the Creator Studio comes straight in here */
  function withBlob(blob,o){DR=fresh();o=o||{};DR.title=String(o.title||"").slice(0,100);DR.caption=String(o.caption||"").slice(0,2200);DR.done=typeof o.done==="function"?o.done:null;const ty=String(blob.type||"video/mp4").split(";")[0],f=new File([blob],(o.title||"video").replace(/[^\w -]+/g,"").trim().slice(0,60)+"."+(ty==="video/webm"?"webm":ty==="video/quicktime"?"mov":"mp4"),{type:ty});try{localStorage.setItem("lc122-tab","content")}catch(e){}take(f);location.hash="#smm";return true}

  function css(){
    if(!D||Q("#lc179-css"))return;const s=D.createElement("style");s.id="lc179-css";
    s.textContent=".lc179{display:grid;gap:14px;max-width:720px}.lc179-c{display:grid;gap:16px}.lc179-c>*{margin:0}.lc179-k{color:#38bdf8;font-weight:800;font-size:12px;letter-spacing:.05em;text-transform:uppercase}.lc179-c h2{font-size:22px;line-height:1.25}.lc179-step{display:grid;gap:8px}.lc179-step>b{font-size:14px;color:#cbd5e1}"
      +".lc179-drop{display:grid;gap:4px;justify-items:center;padding:26px 16px;border:1.5px dashed #475569;border-radius:16px;background:#0f172a;color:#e2e8f0;cursor:pointer;font:inherit;width:100%}.lc179-drop:hover,.lc179-drop:focus-visible,.lc179-drop.is-over{border-color:#38bdf8}.lc179-drop i,.lc179-drop svg{font-size:26px;color:#38bdf8}.lc179-drop small{color:#94a3b8}"
      +".lc179-vid{display:flex;gap:12px;align-items:center;padding:10px;border-radius:14px;background:#0f172a;border:1px solid #334155}.lc179-vid video{width:92px;max-height:164px;border-radius:10px;background:#000;flex:none}.lc179-film{display:grid;place-items:center;width:64px;height:64px;border-radius:12px;background:#1e293b;color:#38bdf8;font-size:22px;flex:none}.lc179-vid>div{display:grid;gap:4px;min-width:0;justify-items:start}.lc179-vid b{overflow-wrap:anywhere}.lc179-vid small{color:#94a3b8}"
      +".lc179 textarea,.lc179 input:not([type=checkbox]):not([type=radio]),.lc179 select{width:100%;min-height:44px;background:#0f172a;color:#e2e8f0;border:1px solid #334155;border-radius:12px;padding:10px 12px;font:inherit;font-size:16px}.lc179-cnt{justify-self:end;color:#94a3b8;font-size:12px}.lc179-f{display:grid;gap:4px}.lc179-f>span{font-size:13px;color:#94a3b8}"
      +".lc179-ch{display:grid;gap:10px;padding:10px 12px;border:1px solid #334155;border-radius:14px;background:#0f172a}.lc179-ch.is-on{border-color:#38bdf8}.lc179-ch.is-off{grid-template-columns:1fr auto;align-items:center}.lc179-sw{display:flex;align-items:center;gap:12px;min-height:44px;cursor:pointer;position:relative}.lc179-ch.is-off .lc179-sw{cursor:default;opacity:.7}.lc179-sw input{position:absolute;opacity:0;width:44px;height:44px;margin:0}.lc179-sw small{display:block;color:#94a3b8}"
      +".lc179-tg{width:42px;height:24px;border-radius:12px;background:#475569;position:relative;flex:none;transition:background .15s}.lc179-tg:after{content:'';position:absolute;left:3px;top:3px;width:18px;height:18px;border-radius:50%;background:#fff;transition:left .15s}.lc179-sw input:checked+.lc179-tg{background:#38bdf8}.lc179-sw input:checked+.lc179-tg:after{left:21px}.lc179-sw input:focus-visible+.lc179-tg{outline:2px solid #38bdf8;outline-offset:2px}"
      +".lc179-ic{font-size:20px;width:24px;text-align:center;flex:none}.lc179-note{margin:0;font-size:13px;color:#fbbf24}.lc179-note.is-bad{color:#fca5a5}.lc179-note.is-calm{color:#94a3b8}.lc179-note a,.lc179-ck a{color:#7dd3fc}.lc179-tt{display:grid;gap:10px;border-top:1px solid #334155;padding-top:10px}.lc179-to{display:flex;gap:8px;align-items:center;margin:0}.lc179-to img{width:28px;height:28px;border-radius:50%}.lc179-tt fieldset{border:0;padding:0;margin:0;display:flex;flex-wrap:wrap;gap:4px 16px}.lc179-tt legend{font-size:13px;color:#94a3b8;padding:0;margin:0 0 2px}"
      +".lc179-ck{display:flex;gap:10px;align-items:flex-start;min-height:36px;padding:6px 0;font-size:14px;cursor:pointer}.lc179-ck input{width:20px;height:20px;min-height:0;margin:1px 0 0;flex:none;accent-color:#38bdf8}.lc179-ck.is-off{opacity:.6}.lc179-promo{border-left:3px solid #334155;padding-left:12px}.lc179-when{display:flex;flex-wrap:wrap;gap:8px 18px;align-items:center}.lc179-when label{display:flex;gap:8px;align-items:center;min-height:44px}.lc179-when input[type=radio]{width:20px;height:20px;min-height:0;accent-color:#38bdf8}.lc179-when input[type=datetime-local]{width:auto;flex:1 1 200px}"
      +".lc179-send{min-height:52px;font-size:17px;width:100%;justify-content:center}.lc179-miss{margin:0;color:#94a3b8;font-size:13px;text-align:center;min-height:18px}.lc179-busy{display:grid;gap:8px}.lc179-bar{height:8px;border-radius:4px;background:#334155;overflow:hidden}.lc179-bar i{display:block;height:100%;background:#38bdf8;transition:width .25s}"
      +".lc179-res{list-style:none;margin:0;padding:0;display:grid;gap:10px}.lc179-res li{display:flex;gap:12px;padding:12px;border-radius:14px;background:#0f172a;border:1px solid #334155}.lc179-res li>i,.lc179-res li>svg{font-size:20px;width:24px}.lc179-res li>div{display:grid;gap:4px;min-width:0;justify-items:start}.lc179-res .is-ok{border-color:rgba(34,197,94,.5)}.lc179-res .is-bad{border-color:rgba(248,113,113,.5)}.lc179-h{margin:8px 0 0;font-size:17px}.lc179-h small{color:#94a3b8;font-weight:400}"
      +".lc179-i{display:grid;gap:10px}.lc179-i>*{margin:0}.lc179-i h3{font-size:16px}.lc179-cap{color:#cbd5e1;font-size:14px;white-space:pre-line;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}.lc179-r{display:flex;gap:12px;padding:8px 0;border-top:1px solid #1e293b}.lc179-r>div{min-width:0;flex:1;display:flex;flex-wrap:wrap;gap:6px;align-items:center}.lc179-r .btn-row{flex:1 1 100%;margin:0}.lc179 .btn-sm{min-height:44px;display:inline-flex;align-items:center}";
    D.head.appendChild(s);
  }
  function init(){if(!D)return;D.addEventListener("click",onClick);D.addEventListener("change",onInput);D.addEventListener("input",onInput);
    D.addEventListener("dragover",e=>{const b=e.target.closest&&e.target.closest(".lc179-drop");if(b){e.preventDefault();b.classList.add("is-over")}});D.addEventListener("dragleave",e=>{const b=e.target.closest&&e.target.closest(".lc179-drop");if(b)b.classList.remove("is-over")});
    D.addEventListener("drop",e=>{const b=e.target.closest&&e.target.closest(".lc179-drop");if(b){e.preventDefault();b.classList.remove("is-over");take(e.dataTransfer&&e.dataTransfer.files[0])}})}
  function afterRender(){}
  return{init:init,afterRender:afterRender,version:VERSION,html:html,withBlob:withBlob,_t:{videoNote:videoNote,missing:missing,stateOf:stateOf,fresh:fresh,take:take,set:(d,t)=>{if(d)DR=Object.assign(fresh(),d);if(t!==undefined)TI=t;paint()},draft:()=>DR,info:()=>TI}};
})();
/*@@end lc179*/
