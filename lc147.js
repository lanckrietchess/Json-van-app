/*@@module lc147*/
/* LC147 (9.112.0, asked by Kyenzo on 17 Dec 2026): the players' games become Kyenzo's content, and Kyenzo records a personal
   framework video in two taps.
   1. Student games for the Creator Studio: after LC119 analyses games (lc119-game), the app sends the analysed games with their
      moments (up to 2 mistakes: the biggest loss; up to 2 good moments: Stockfish's move that instinct ranks 3rd or lower) to
      lc147_put. Only with the content permission (LC141: "Kyenzo can use my games", on by default); the chess username only when
      that part is on; the opponent's name never leaves the device (the server writes White / Black itself: the player = the
      username or "Student", the other side "Opponent"). Never from the owner's devices. The Studio's "♞ Position" card gets a
      source switch "My games / Student games" (lc79.js): a student's good or bad moment, buyers first (Pro / VIP, a Payment Link
      purchase, a book, a token pack: lc147_pick), loaded on the Studio board through the normal Game-to-Script scan; a project
      made from it marks the moment used (lc147_mark).
   2. The schedule snapshot: every time LC138 builds a training schedule (lc138-built) for a DM-funnel person (an invite), a small
      copy (rating estimate, leaks with their Elo cost, up to 4 mistakes, the phases) goes to lc126_invites.plan (lc147_plan_put).
   3. "🎥 Record framework video" on every DM thread in #dm-funnel opens #fw-record?t=<token> (owner only): their schedule as
      vertical slides (9:16, 720 x 1280: overview of the leaks with the tags, every mistake on a board with what happened, how Pro
      fixes it with Think / Theory / Trim), Kyenzo's camera as a round bubble and his microphone, recorded in the browser
      (MediaRecorder on the canvas). "Send to <name>" uploads the video to the bucket lc147-videos and posts it in their DM
      (lc147_send_video: the guest thread, or the coach chat once they signed in). The DM shows it as a playable video.
   Suites: node tests/lc147_unit.test.js, python tests/run.py r9112, python3 tests/lc147_sql.test.py. */
const LC147=(()=>{
  "use strict";
  const VERSION="9.114.0",K="lc147",ROUTE="fw-record",W720=720,H1280=1280;
  const D=typeof document!=="undefined"?document:null,W=typeof window!=="undefined"?window:{};
  const Q=(s,r)=>(r||D).querySelector(s),QA=(s,r)=>Array.from((r||D).querySelectorAll(s));
  const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const ic=n=>{try{return icon(n)}catch(e){return""}};
  const say=(m,k)=>{try{toast(m,k||"")}catch(e){}};
  const ls={get:(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
  const owner=()=>{try{return !!((typeof LC49!=="undefined"&&LC49.owner())||Admin.active)}catch(e){return false}};
  const route=()=>{let h="";try{h=decodeURIComponent(String(location.hash||"").replace(/^#/,"")).toLowerCase()}catch(e){h=""}return h.split(/[\/?&]/)[0]};
  /* the router takes the whole (lower-cased) hash as the route, so #fw-record?t=<token> is turned into #fw-record with the token
     kept in sessionStorage (tokens are case-sensitive) */
  const param=k=>{try{const m=new RegExp("[?&]"+k+"=([^&]+)").exec(String(location.hash||""));if(m)return decodeURIComponent(m[1]);return k==="t"?(sessionStorage.getItem("lc147-t")||""):""}catch(e){return""}};
  function takeToken(){try{const h=String(location.hash||"");if(!/^#fw-record\?/i.test(h))return;const m=/[?&]t=([^&]+)/.exec(h);if(m)sessionStorage.setItem("lc147-t",decodeURIComponent(m[1]));history.replaceState(null,"",location.pathname+location.search+"#fw-record");W.dispatchEvent(new HashChangeEvent("hashchange"))}catch(e){}}
  function endpoint(){let u="",k="";try{const c=CONFIG.features.supabase;u=c.url;k=c.anonKey}catch(e){}return/^https:\/\//.test(u||"")&&k?{u:String(u).replace(/\/+$/,""),k:k}:null}
  async function anon(fn,args){const ep=endpoint();if(!ep)return null;
    try{const r=await fetch(ep.u+"/rest/v1/rpc/"+fn,{method:"POST",credentials:"omit",headers:{"Content-Type":"application/json",apikey:ep.k,Authorization:"Bearer "+ep.k},body:JSON.stringify(args||{})});return r.ok?await r.json():null}catch(e){return null}}
  async function rpc(fn,args){try{const t=await LC26.sync.token();if(!t)return null;const r=await LC26.sync.http("/rest/v1/rpc/"+fn,{method:"POST",headers:{Authorization:"Bearer "+t},body:JSON.stringify(args||{})});return r&&r.data}catch(e){return null}}
  const device=()=>{try{return deviceId()}catch(e){return ls.get("lc-hub-device","")||""}};
  const inv=()=>{const v=ls.get("lc126-inv",null);return v&&v.t&&/^[A-Za-z0-9_-]{8,24}$/.test(v.t)?v:null};
  /* LC141's permission on this device: games on by default, the username only when switched on */
  function consent(){const s=ls.get("lc141",null)||{},c=s.c||{};return{game:c.master!==false&&c.game!==false,username:c.master!==false&&c.username===true}}

  /* ================= 1. the games and their moments ================= */
  const hdr=(pgn,tag)=>{const m=new RegExp("\\["+tag+' "([^"]*)"\\]').exec(String(pgn||""));return m?m[1]:""};
  /* pure: one LC119 game record -> what the server gets (no opponent name: the server writes the White / Black headers itself) */
  function payload(x,username){
    if(!x||!x.pgn||!x.ana||!x.ana.v)return null;
    const color=x.color==="b"?"b":"w",a=x.ana,moments=[];
    (a.worst||[]).slice(0,2).forEach(w=>{if(w&&w.fen&&w.i>=0)moments.push({ply:w.i,fen:w.fen,san:w.san||"",best:w.best||"",kind:"bad",loss:Math.round(+w.loss||0),k:w.k||"",ph:w.ph||""})});
    (a.top||[]).slice(0,2).forEach(w=>{if(w&&w.fen&&w.i>=0)moments.push({ply:w.i,fen:w.fen,san:w.san||"",best:w.san||"",kind:"good",loss:0,k:"",ph:w.ph||""})});
    if(!moments.length)return null;
    /* names, links and titles never leave the device (the server cleans again): the player as their username only with that permission */
    const me=color==="w"?"White":"Black",them=color==="w"?"Black":"White";
    /* 9.114.0: only a short list of headers leaves the device (Termination, Tournament and the like named the players or led to them);
       the player is always "Student" in the PGN: a name is only shown by the server, and only with the permission */
    const src=String(x.pgn),KEEP=["Date","Result","WhiteElo","BlackElo","TimeControl","ECO"],hd=[];
    KEEP.forEach(k=>{const m=new RegExp('^\\['+k+'\\s+"([^"]*)"\\]','m').exec(src);if(m)hd.push('['+k+' "'+m[1].replace(/[^0-9A-Za-z.:+\/\-*? ]/g,"")+'"]')});
    const moves=src.replace(/^\s*(\[[^\]\n]*\]\s*)+/,"").replace(/\{[^}]*\}/g,"").replace(/[ \t]+/g," ").trim();
    const pgn=('[White "'+(color==="w"?"Student":"Opponent")+'"]\n[Black "'+(color==="b"?"Student":"Opponent")+'"]\n'+hd.join("\n")+"\n\n"+moves).slice(0,19000);
    return{key:String(x.id||"").slice(0,120),site:x.site==="lichess"?"lichess":x.site==="chesscom"?"chesscom":"pgn",color:color,result:x.res||"",
      rating:+hdr(pgn,color==="w"?"WhiteElo":"BlackElo")||null,opening:String(a.op||"").slice(0,60),t:+x.t||null,pgn:pgn,username:username||"",moments:moments};
  }
  let UP=0,UP_BUSY=false;
  function scheduleUpload(ms){clearTimeout(UP);UP=setTimeout(()=>{upload().catch(()=>{})},ms==null?20000:ms)}
  async function upload(){
    if(UP_BUSY||owner()||W.__lcSim)return 0;const c=consent();if(!c.game)return 0;
    if(typeof LC119==="undefined"||!LC119._t||!LC119._t.all)return 0;const dev=device();if(!/^[A-Za-z0-9_-]{8,64}$/.test(dev||""))return 0;
    UP_BUSY=true;
    try{
      const st=ls.get(K,{})||{},sent=st.sent||{};
      const v=inv()||{},user=c.username?(v.u||(()=>{try{return App.profile.chess_com_username||App.profile.lichess_username||""}catch(e){return""}})()):"";
      const all=(await LC119._t.all())||[];
      const todo=all.filter(x=>x&&x.id&&x.ana&&x.ana.v&&!sent[x.id]).sort((a,b)=>(+b.t||0)-(+a.t||0)).slice(0,20).map(x=>payload(x,user)).filter(Boolean);
      if(!todo.length)return 0;
      const r=await anon("lc147_put",{p_device:dev,p_token:v.t||null,p_games:todo});
      if(r&&r.ok){todo.forEach(g=>sent[g.key]=Date.now());const ks=Object.keys(sent);if(ks.length>600)ks.slice(0,ks.length-600).forEach(k=>delete sent[k]);ls.set(K,Object.assign(st,{sent:sent,at:Date.now()}));
        if(all.filter(x=>x&&x.ana&&x.ana.v&&!sent[x.id]).length)scheduleUpload(5000)}
      return r&&r.ok?todo.length:0;
    }finally{UP_BUSY=false}
  }
  /* the owner's Studio: a student's moment, buyers first */
  async function pick(kind,o){o=o||{};return rpc("lc147_pick",{p_kind:kind==="good"?"good":"bad",p_buyers_first:o.buyers!==false,p_exclude_used:o.fresh!==false})}
  async function mark(id,what){return rpc("lc147_mark",{p_id:+id,p_what:what||"used"})}

  /* ================= 2. the schedule snapshot ================= */
  /* pure: LC138's model -> the small copy Kyenzo's framework video needs (no PGN, no opponent) */
  function snapshot(M){
    if(!M)return null;
    return{name:String(M.name||"").slice(0,40),user:String(M.user||"").slice(0,40),est:M.est?{est:M.est.est,low:M.est.low,high:M.est.high}:null,analysed:+M.analysed||0,lead:M.lead||"",
      wps:(M.wps||[]).slice(0,3).map(w=>({k:w.k,letter:w.letter,elo:w.elo||null,share:w.share||0})),
      phases:(M.phases||[]).map(p=>({k:p.k,label:p.label,verdict:p.verdict,worst:!!p.worst,perGame:p.perGame!=null?+p.perGame:null,src:p.src||""})),
      lost:M.lost&&M.lost.games?{games:+M.lost.games,lost:+M.lost.lost,won:+M.lost.won,drawn:+M.lost.drawn,by:Object.assign({},M.lost.by),most:M.lost.most||""}:null,letters:M.letters||null,
      mistakes:(M.mistakes||[]).slice(0,4).map(x=>({fen:x.fen,san:x.san,from:x.from,to:x.to,best:x.best||"",bfrom:x.bfrom||"",bto:x.bto||"",loss:x.loss||0,k:x.k,ph:x.ph,side:x.side,no:x.no||0,t:String(x.t||"").slice(0,260),b:String(x.b||"").slice(0,160)})),
      weak:String(M.weak||"").slice(0,120),seg:M.seg||"",at:Date.now()};
  }
  async function putPlan(M){
    const v=inv();if(!v||owner()||W.__lcSim||!M||M.example)return false;
    const s=snapshot(M);if(!s||(!s.analysed&&!s.mistakes.length))return false;
    const r=await anon("lc147_plan_put",{p_token:v.t,p_device:device(),p_plan:s});return!!(r&&r.ok);
  }

  /* ================= 3. the framework video (#fw-record, owner) ================= */
  const LET={M:"Move",S:"Specifics",P:"Priorities",C:"Calculation",T:"Clock"};
  /* pure: the slides of the video */
  function slides(P,name){
    const p=P||{},out=[],nm=name||p.name||"you";
    out.push({kind:"intro",title:nm+"’s training schedule",lines:[p.est?"Estimated rating ≈ "+p.est.est+" ("+p.est.low+"–"+p.est.high+")":"",p.analysed?"Built from your "+p.analysed+" most recent games":"Built from your reviewed game"].filter(Boolean),
      leaks:(p.wps||[]).map(w=>{let s=null;try{s=LC145.solFor({k:w.k,rec:w.k==="M"})}catch(e){}return{letter:w.k,name:LET[w.k]||w.k,elo:w.elo,pain:s?s.pain:"",tag:s?s.tag:"Fully covered in Pro"}})});
    (p.mistakes||[]).slice(0,3).forEach((x,i)=>{let c=null;try{c=LC145.concrete({fen:x.fen,no:x.no,played:{san:x.san,from:x.from,to:x.to},bestSan:x.best,loss:x.loss,k:x.k})}catch(e){c=null}
      out.push({kind:"mistake",title:"Mistake "+(i+1)+": "+(x.no?x.no+(x.side==="b"?"...":". "):"")+x.san,fen:x.fen,from:x.from,to:x.to,bfrom:x.bfrom,bto:x.bto,flip:x.side==="b",
        lines:[x.t||c&&c.punish||"",x.best?"Better: "+x.best+"."+(x.b?" "+x.b:""):"",c&&c.fix||""].filter(Boolean)})});
    out.push({kind:"pro",title:"How we fix this together",lines:["Think: think correctly with less chaos (the MSPC trainer on my games).","Theory: my whole repertoire and my courses, to convert what you get.","Trim: every game becomes a lesson (10 deep reviews a day).","Start with one month of Pro and see your own numbers change."]});
    return out;
  }
  function wrap(ctx,text,maxW){const words=String(text||"").split(/\s+/),lines=[];let cur="";words.forEach(w=>{const t=cur?cur+" "+w:w;if(ctx.measureText(t).width>maxW&&cur){lines.push(cur);cur=w}else cur=t});if(cur)lines.push(cur);return lines}
  const R={tok:"",data:null,slides:[],i:0,cam:null,mic:null,rec:null,chunks:[],blob:null,raf:0,imgs:{},started:0};
  function boardImg(s){
    const key=s.fen+"|"+s.from+s.to;if(R.imgs[key])return R.imgs[key];
    let svg="";try{svg=LC126._t.boardSvg({fen:s.fen,from:s.from,to:s.to,flip:!!s.flip,size:600,showBest:false})||""}catch(e){svg=""}
    if(!svg)return null;const im=new Image();im.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(svg);R.imgs[key]=im;return im;
  }
  function draw(){
    const cv=Q("#lc147-cv");if(!cv)return;const ctx=cv.getContext("2d"),s=R.slides[R.i]||{};
    ctx.fillStyle="#0f172a";ctx.fillRect(0,0,W720,H1280);
    ctx.fillStyle="#38bdf8";ctx.font="800 26px system-ui,sans-serif";ctx.fillText("LANCKRIET CHESS · TRAINING SCHEDULE",40,70);
    ctx.fillStyle="#fff";ctx.font="800 46px system-ui,sans-serif";let y=140;wrap(ctx,s.title||"",640).forEach(l=>{ctx.fillText(l,40,y);y+=56});
    ctx.font="500 30px system-ui,sans-serif";ctx.fillStyle="#cbd5e1";
    if(s.kind==="mistake"){const im=boardImg(s);if(im&&im.complete)ctx.drawImage(im,60,y+10,600,600);y+=640}
    (s.lines||[]).forEach(t=>{wrap(ctx,t,640).forEach(l=>{ctx.fillText(l,40,y);y+=40});y+=10});
    if(s.kind==="intro")(s.leaks||[]).forEach(L=>{y+=16;ctx.fillStyle="#f87171";ctx.font="800 32px system-ui,sans-serif";ctx.fillText(L.letter+" · "+L.name+(L.elo?"  ≈ "+L.elo+" Elo":""),40,y);y+=40;
      ctx.fillStyle="#fecaca";ctx.font="500 28px system-ui,sans-serif";wrap(ctx,L.pain,640).forEach(l=>{ctx.fillText(l,40,y);y+=36});
      ctx.fillStyle="#7dd3fc";ctx.font="700 26px system-ui,sans-serif";ctx.fillText("→ "+L.tag,40,y);y+=34});
    /* the camera: a round bubble, bottom right */
    const v=Q("#lc147-camv");if(v&&R.cam&&v.readyState>=2){const d=300,x=W720-d-30,yy=H1280-d-40;ctx.save();ctx.beginPath();ctx.arc(x+d/2,yy+d/2,d/2,0,Math.PI*2);ctx.closePath();ctx.clip();
      const vw=v.videoWidth||640,vh=v.videoHeight||480,sz=Math.min(vw,vh);ctx.drawImage(v,(vw-sz)/2,(vh-sz)/2,sz,sz,x,yy,d,d);ctx.restore();ctx.strokeStyle="#38bdf8";ctx.lineWidth=6;ctx.beginPath();ctx.arc(x+d/2,yy+d/2,d/2,0,Math.PI*2);ctx.stroke()}
    ctx.fillStyle="#64748b";ctx.font="600 22px system-ui,sans-serif";ctx.fillText((R.i+1)+" / "+R.slides.length,40,H1280-40);
  }
  function loop(){draw();R.raf=requestAnimationFrame(loop)}
  async function camOn(){
    try{const st=await navigator.mediaDevices.getUserMedia({video:{width:640,height:640},audio:true});R.cam=st;const v=Q("#lc147-camv");if(v){v.srcObject=st;v.muted=true;await v.play().catch(()=>{})}
      paintCtl();say("Camera and microphone on.","good")}catch(e){say("The camera or microphone was refused: "+(e&&e.message||e),"bad")}
  }
  function pickType(){const t=["video/webm;codecs=vp9,opus","video/webm;codecs=vp8,opus","video/webm","video/mp4"];for(const x of t){try{if(MediaRecorder.isTypeSupported(x))return x}catch(e){}}return""}
  function recStart(){
    const cv=Q("#lc147-cv");if(!cv||typeof MediaRecorder==="undefined"){say("This browser cannot record. Use Chrome on a computer.","bad");return}
    const st=cv.captureStream(30);if(R.cam)R.cam.getAudioTracks().forEach(t=>st.addTrack(t));
    const type=pickType();R.chunks=[];R.blob=null;
    try{R.rec=new MediaRecorder(st,type?{mimeType:type,videoBitsPerSecond:1500000}:{videoBitsPerSecond:1500000})}catch(e){say("Recording could not start: "+e.message,"bad");return}
    R.rec.ondataavailable=e=>{if(e.data&&e.data.size)R.chunks.push(e.data)};
    R.rec.onstop=()=>{R.blob=new Blob(R.chunks,{type:(R.rec&&R.rec.mimeType)||type||"video/webm"});R.rec=null;paintCtl();const p=Q("#lc147-play");if(p){p.src=URL.createObjectURL(R.blob);p.hidden=false}};
    R.rec.start(1000);R.started=Date.now();paintCtl();
  }
  function recStop(){if(R.rec&&R.rec.state!=="inactive")R.rec.stop()}
  async function send(){
    if(!R.blob){say("Record the video first.","bad");return}
    const ep=endpoint();let tok=null;try{tok=await LC26.sync.token()}catch(e){}
    if(!ep||!tok){say("Sign in as the owner first.","bad");return}
    const ext=/mp4/.test(R.blob.type)?"mp4":"webm",rand=Array.from(crypto.getRandomValues(new Uint8Array(12))).map(b=>b.toString(16).padStart(2,"0")).join("");
    const path=R.tok+"/"+rand+"."+ext,b=Q("[data-lc147=send]");if(b){b.disabled=true;b.textContent="Uploading…"}
    try{
      const r=await fetch(ep.u+"/storage/v1/object/lc147-videos/"+path,{method:"POST",headers:{apikey:ep.k,Authorization:"Bearer "+tok,"Content-Type":R.blob.type.split(";")[0]||"video/webm","x-upsert":"false"},body:R.blob});
      if(!r.ok){const t=await r.text().catch(()=>"");throw new Error("Upload refused (HTTP "+r.status+"): "+t.slice(0,160))}
      const url=ep.u+"/storage/v1/object/public/lc147-videos/"+path,note=String((Q("[data-lc147-note]")||{}).value||"");
      const s=await rpc("lc147_send_video",{p_token:R.tok,p_url:url,p_note:note});
      if(!s||!s.ok)throw new Error("The message was not posted: "+(s&&s.error||"no answer"));
      say("Sent to "+((R.data&&R.data.name)||"them")+".","good");if(b)b.textContent="✓ Sent";
    }catch(e){say(String(e&&e.message||e),"bad");if(b){b.disabled=false;b.textContent="Send to "+((R.data&&R.data.name)||"them")}}
  }
  function paintCtl(){
    const c=Q("[data-lc147-ctl]");if(!c)return;const recOn=!!(R.rec&&R.rec.state==="recording"),nm=(R.data&&R.data.name)||"them";
    c.innerHTML='<div class="btn-row"><button type="button" class="btn btn-ghost btn-sm" data-lc147="prev">‹ Slide</button><span class="small">Slide '+(R.i+1)+" of "+R.slides.length+'</span><button type="button" class="btn btn-ghost btn-sm" data-lc147="next">Slide ›</button></div>'
      +'<div class="btn-row">'+(R.cam?"":'<button type="button" class="btn btn-ghost btn-sm" data-lc147="cam">'+ic("video")+" Camera + microphone on</button>")
      +(recOn?'<button type="button" class="btn btn-danger btn-sm" data-lc147="stop">■ Stop</button>':'<button type="button" class="btn btn-primary btn-sm" data-lc147="rec">● Record</button>')+"</div>"
      +(R.blob?'<label class="lc147-f"><span>Message with the video</span><textarea data-lc147-note rows="2" maxlength="1500">I looked at your games and recorded this for you: your biggest leaks and how we fix them.</textarea></label><div class="btn-row"><button type="button" class="btn btn-gold btn-sm" data-lc147="send">Send to '+E(nm)+'</button><a class="btn btn-quiet btn-sm" download="framework-'+E(R.tok)+'.webm" href="'+(R.blob?URL.createObjectURL(R.blob):"#")+'">Download</a></div>':"");
  }
  async function mount(view){
    if(!owner()){view.innerHTML='<section class="panel pad"><p>This page is for Kyenzo only.</p></section>';return null}
    R.tok=param("t");view.innerHTML='<section class="lc147-page"><p class="muted">Loading their schedule…</p></section>';
    const r=await rpc("lc147_plan_get",{p_token:R.tok});
    if(!r||!r.ok){view.innerHTML='<section class="lc147-page panel pad"><p>This person was not found ('+E(r&&r.error||"no answer")+").</p></section>";return null}
    R.data=r;R.slides=slides(r.plan||{},(r.name||"").split(" ")[0]);R.i=0;
    view.innerHTML='<section class="lc147-page"><header><p class="lc147-k">'+ic("video")+' Framework video</p><h1>'+E(r.name||r.username||"Someone")+"</h1>"
      +(r.plan?'<p class="small muted">Their schedule from '+E(new Date(r.plan_at||Date.now()).toLocaleString("en-GB",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"}))+(r.video_at?" · a video was sent "+E(new Date(r.video_at).toLocaleDateString("en-GB")):"")+"</p>"
        :'<p class="small lc147-warn">No schedule from them yet (they have not opened it). The video only has the Pro slide.</p>')
      +'</header><div class="lc147-grid"><div class="lc147-stage"><canvas id="lc147-cv" width="'+W720+'" height="'+H1280+'"></canvas><video id="lc147-camv" playsinline muted hidden></video></div>'
      +'<div class="lc147-side"><p class="small">Talk them through their leaks, slide by slide, and say how Pro fixes them. 60 to 120 seconds is enough. Keys: ← → slides.</p><div data-lc147-ctl></div><video id="lc147-play" controls playsinline hidden></video></div></div></section>';
    paintCtl();cancelAnimationFrame(R.raf);loop();
    return()=>{cancelAnimationFrame(R.raf);recStop();if(R.cam){R.cam.getTracks().forEach(t=>t.stop());R.cam=null}};
  }
  function onClick(e){
    const t=e.target;if(!t||!t.closest)return;const b=t.closest("[data-lc147]");if(!b)return;const a=b.getAttribute("data-lc147");e.preventDefault();
    if(a==="prev"){R.i=Math.max(0,R.i-1);paintCtl()}else if(a==="next"){R.i=Math.min(R.slides.length-1,R.i+1);paintCtl()}
    else if(a==="cam")camOn();else if(a==="rec")recStart();else if(a==="stop")recStop();else if(a==="send")send();
  }
  function onKey(e){if(route()!==ROUTE||/input|textarea/i.test((e.target&&e.target.tagName)||""))return;if(e.key==="ArrowRight"){R.i=Math.min(R.slides.length-1,R.i+1);paintCtl()}else if(e.key==="ArrowLeft"){R.i=Math.max(0,R.i-1);paintCtl()}}
  /* #dm-funnel: a button on every DM thread */
  function decorate(){
    if(!owner())return;QA("form[data-lc129-reply]").forEach(f=>{if(f.previousElementSibling&&f.previousElementSibling.hasAttribute&&f.previousElementSibling.hasAttribute("data-lc147-rec"))return;
      const a=D.createElement("a");a.className="btn btn-gold btn-sm lc147-recbtn";a.setAttribute("data-lc147-rec","");a.href="#fw-record?t="+encodeURIComponent(f.getAttribute("data-lc129-reply"));a.innerHTML=ic("video")+" Record framework video";f.parentNode.insertBefore(a,f)});
  }
  /* a video in a DM bubble (LC129 / LC72) */
  const VID=/^https:\/\/[A-Za-z0-9.-]+\.supabase\.co\/storage\/v1\/object\/public\/lc147-videos\/[A-Za-z0-9\/_.-]{8,200}$/;
  /* 9.113.0: a student review can also be the unlisted YouTube video of Kyenzo's stream (a long take is over the 50 MB upload) */
  const YT=/^https:\/\/(www\.)?(youtube\.com\/(watch\?v=|live\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{6,20})/;
  function videoHTML(cta){const v=String(cta&&cta.video||"");if(VID.test(v))return'<video class="lc147-vid" controls playsinline preload="metadata" src="'+E(v)+'"></video>';
    const m=YT.exec(v);return m?'<div class="lc147-yt"><iframe src="https://www.youtube-nocookie.com/embed/'+E(m[4])+'" title="Kyenzo\'s review" allow="encrypted-media; picture-in-picture; fullscreen" allowfullscreen loading="lazy"></iframe></div>':""}
  function css(){
    if(!D||Q("#lc147-css"))return;const s=D.createElement("style");s.id="lc147-css";
    s.textContent=".lc147-page{max-width:1100px;margin:0 auto}.lc147-k{margin:0;color:#38bdf8;font-weight:800;font-size:11px;letter-spacing:.06em;text-transform:uppercase}.lc147-yt{position:relative;width:100%;max-width:420px;aspect-ratio:16/9;margin-top:6px}.lc147-yt iframe{position:absolute;inset:0;width:100%;height:100%;border:0;border-radius:10px}.lc147-warn{color:#fde68a}"
      +".lc147-grid{display:grid;grid-template-columns:minmax(0,360px) minmax(0,1fr);gap:16px;align-items:start}.lc147-stage canvas{width:100%;height:auto;border-radius:14px;border:1px solid #334155;display:block}"
      +".lc147-side .btn-row{margin:6px 0}.lc147-f{display:grid;gap:4px;margin:8px 0}.lc147-f textarea{width:100%;background:#0f172a;color:#e2e8f0;border:1px solid #334155;border-radius:8px;padding:8px}#lc147-play{width:100%;max-width:320px;border-radius:10px;margin-top:8px}"
      +".lc147-vid{display:block;width:100%;max-width:320px;border-radius:12px;margin:6px 0;background:#000}.lc147-recbtn{margin:6px 0}@media(max-width:700px){.lc147-grid{grid-template-columns:1fr}}";
    D.head.appendChild(s);
  }
  let DEC=0;
  function afterRender(){if(route()==="dm-funnel"){clearInterval(DEC);decorate();DEC=setInterval(()=>{if(route()!=="dm-funnel"){clearInterval(DEC);return}decorate()},1500)}}
  function init(){
    try{
      css();D.addEventListener("click",onClick);D.addEventListener("keydown",onKey);
      if(typeof MOUNT!=="undefined"){MOUNT[ROUTE]=mount;try{DOC_TITLES[ROUTE]="Framework video";ROUTE_TITLES[ROUTE]="Framework video"}catch(e){}}
      try{const lv=LC26.levels,o=lv.minLevel;if(lv&&!lv.__lc147){lv.__lc147=1;lv.minLevel=r=>r===ROUTE?1:o(r)}}catch(e){}
      W.addEventListener("lc119-game",()=>scheduleUpload());
      takeToken();W.addEventListener("hashchange",()=>{takeToken();if(route()!==ROUTE&&(R.cam||R.raf)){cancelAnimationFrame(R.raf);R.raf=0;recStop();if(R.cam){R.cam.getTracks().forEach(t=>t.stop());R.cam=null}}});
      W.addEventListener("lc138-built",e=>{putPlan(e&&e.detail).catch(()=>{})});
      setTimeout(()=>scheduleUpload(0),30000);
    }catch(e){console.error("lc147",e)}
  }
  return{init:init,afterRender:afterRender,mount:mount,version:VERSION,pick:pick,mark:mark,upload:upload,putPlan:putPlan,videoHTML:videoHTML,
    _t:{YT:YT,payload:payload,snapshot:snapshot,slides:slides,consent:consent,wrap:wrap,VID:VID,R:R,decorate:decorate}};
})();
/*@@end lc147*/
