/*@@module lc202*/
/* LC202 (9.136.0, asked by Kyenzo on 27 Dec 2026: "een browser die ik kan knippen, croppen en verplaatsen om yt videos te maken van games die ik life speel"):
   film a browser in the Creator Studio. He plays on Chess.com or Lichess in another tab or window, and that picture stands in his video, next to his camera.
   1. 🌐 Browser (Studio menu): open Chess.com / Lichess / another address in a window of its own, then pick what to film (Chrome's own question). The scene "Browser" goes on.
   2. The board is found by itself (findBoard: eight by eight squares that alternate, whatever the colours) and cut out. One tap: board, board with the clocks, a piece he drags
      himself (✂ Cut out), or the whole page. When the page moves the board, the cut follows it.
   3. On the stage: drag the picture to move it, a corner to make it bigger, a side to cut that side off (or give it back). The camera moves the same way. The page keeps its own
      proportions, always. Two ready layouts: beside me, and full screen with my camera in the corner; both formats (16:9 and 9:16) remember their own places.
   4. The sound of the tab goes into the recording with its own volume. The recording goes on while he plays in the other tab (the Studio's clock runs in a worker), and small
      controls can stay on top of the game: time, record, pause, a mark at a good moment, and what the video shows.
   Nothing leaves the computer. Page UI is never in the recording. Pure parts in _t; tests: node tests/lc202_unit.test.js, python tests/run.py r9141. */
const LC202=(()=>{
  "use strict";
  const VERSION="9.136.0",K="lc202",D=typeof document!=="undefined"?document:null,W=typeof window!=="undefined"?window:{};
  const MINC=.05,MINW=.08,Q=(s,r)=>(r||D).querySelector(s);
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),num=(v,d)=>Number.isFinite(+v)?+v:d;
  const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

  /* ================= 1. the picture in its box (pure) =================
     v = {w, h} of what is filmed; c = the cut {l, t, r, b}, parts of the page that are left out; b = the box {x, y, w} in parts of the stage. Its height follows from the cut,
     so the page is never stretched. A = width / height of the stage. */
  const ALL={l:0,t:0,r:0,b:0};
  function cut(c){c=c||{};const o={l:clamp(num(c.l,0),0,1-MINC),t:clamp(num(c.t,0),0,1-MINC),r:clamp(num(c.r,0),0,1-MINC),b:clamp(num(c.b,0),0,1-MINC)};if(o.l+o.r>1-MINC)o.r=1-MINC-o.l;if(o.t+o.b>1-MINC)o.b=1-MINC-o.t;return o}
  const ratio=(v,c)=>((1-c.t-c.b)*v.h)/((1-c.l-c.r)*v.w);
  const rect=(b,A,v,c)=>({x:b.x,y:b.y,w:b.w,h:b.w*A*ratio(v,c)});
  /* the biggest box with these proportions inside an area; al = where it stands when there is room left (0 left, .5 middle, 1 right) */
  function fitIn(a,A,v,c,al){const q=A*ratio(v,c);let w=a.w;if(w*q>a.h)w=a.h/q;return{x:a.x+(a.w-w)*(al==null?.5:al),y:a.y+(a.h-w*q)/2,w:w}}
  const cover=(A,v,c)=>{const q=A*ratio(v,c),w=Math.max(1,1/q);return{x:(1-w)/2,y:(1-w*q)/2,w:w}};
  /* a side is dragged by d (parts of the stage): that side is cut off, or given back. The other sides stay where they are */
  function side(b,c,k,d,A,v){
    c=cut(c);const fw=b.w/(1-c.l-c.r),r=rect(b,A,v,c),fh=r.h/(1-c.t-c.b),n=Object.assign({},c),o={x:b.x,y:b.y,w:b.w};
    if(k==="e"){n.r=clamp(c.r-d/fw,0,1-c.l-MINC);o.w=fw*(1-c.l-n.r)}
    if(k==="w"){n.l=clamp(c.l+d/fw,0,1-c.r-MINC);o.x=b.x+fw*(n.l-c.l);o.w=fw*(1-n.l-c.r)}
    if(k==="s")n.b=clamp(c.b-d/fh,0,1-c.t-MINC);
    if(k==="n"){n.t=clamp(c.t+d/fh,0,1-c.b-MINC);o.y=b.y+fh*(n.t-c.t)}
    return{b:o,c:n};
  }
  /* a corner is dragged: bigger or smaller, the opposite corner stays */
  function corner(b,k,dx,dy,A,q0){
    const q=A*q0,sx=k.indexOf("e")>=0?1:-1,sy=k.indexOf("s")>=0?1:-1,a=b.w+dx*sx,z=b.w+dy*sy/q,w=clamp(Math.abs(a-b.w)>Math.abs(z-b.w)?a:z,MINW,4);
    return{x:sx>0?b.x:b.x+b.w-w,y:sy>0?b.y:b.y+(b.w-w)*q,w:w};
  }
  /* snap to the edges and the middle of the stage */
  function snap(r,t){const o={x:r.x,y:r.y},T=t||.012;[[0,"x","w"],[0,"y","h"]].forEach(z=>{const p=z[1],s=r[z[2]];if(Math.abs(r[p])<T)o[p]=0;else if(Math.abs(r[p]+s-1)<T)o[p]=1-s;else if(Math.abs(r[p]+s/2-.5)<T)o[p]=.5-s/2});return o}
  /* a rectangle dragged over the whole page (parts of the page) -> the cut */
  function cutOf(x0,y0,x1,y1){const l=clamp(Math.min(x0,x1),0,1),r=clamp(Math.max(x0,x1),0,1),t=clamp(Math.min(y0,y1),0,1),b=clamp(Math.max(y0,y1),0,1);return r-l<MINC||b-t<MINC?null:cut({l:l,t:t,r:1-r,b:1-b})}
  /* where everything stands. land: the page left, the camera right of it, as big as fits; port: the page on top, the camera under it. "full": the page fills, the camera in a corner */
  function layoutOf(kind,A,v,c){
    const port=A<1;
    if(kind==="full"){
      if(port)return{b:fitIn({x:0,y:.02,w:1,h:.72},A,v,c),cam:{x:.56,y:.7,w:.4,h:.4*A*1.2}};
      /* a page fills the whole picture; a cut-out that is much taller or wider than the video stands in it as a whole: half a board helps nobody */
      const q=A*ratio(v,c);if(Math.min(q,1/q)>.88)return{b:cover(A,v,c),cam:{x:.775,y:.66,w:.21,h:.21*A*.8}};
      const b=fitIn({x:0,y:0,w:1,h:1},A,v,c),m=(1-b.w)/2,w=clamp(m-.024,.16,.3);return{b:b,cam:{x:1-w-.012,y:1-w*A*.8-.02,w:w,h:w*A*.8}};
    }
    if(port){const b=fitIn({x:0,y:0,w:1,h:.62},A,v,c),h=b.w*A*ratio(v,c),y=Math.min(.02,.62-h);b.y=Math.max(0,y);const y0=b.y+h+.012;return{b:b,cam:{x:0,y:y0,w:1,h:Math.max(.2,1-y0)}}}
    const b=fitIn({x:.015,y:.025,w:.68,h:.95},A,v,c,0),x=b.x+b.w+.018,w=1-.015-x;
    if(w<.24)return{b:b,cam:{x:.775,y:.66,w:.21,h:.21*A*.8}};
    const h=Math.min(.95,w*A*.78);return{b:b,cam:{x:x,y:(1-h)/2,w:w,h:h}};
  }

  /* ================= 2. where is the board? (pure: pixels in, a square out) =================
     Every board has squares that alternate light and dark. A grid is tried at many places and sizes; near the corners of the squares (pieces stand in the middle) the two groups must
     differ clearly. The best grid is then put exactly on the lines. */
  function lum(px,n){const L=new Float32Array(n);for(let i=0,j=0;i<n;i++,j+=4)L[i]=.299*px[j]+.587*px[j+1]+.114*px[j+2];return L}
  const IN1=[.13,.87],IN2=[.08,.92];
  function score(L,w,h,x0,y0,q,step,pts){
    let n0=0,s0=0,z0=0,n1=0,s1=0,z1=0;
    for(let r=0;r<8;r+=step)for(let c=0;c<8;c++){const odd=(r+c)&1;for(let a=0;a<2;a++){const y=(y0+(r+pts[a])*q)|0;if(y<0||y>=h)return null;const o=y*w;for(let b=0;b<2;b++){const x=(x0+(c+pts[b])*q)|0;if(x<0||x>=w)return null;const v=L[o+x];if(odd){n1++;s1+=v;z1+=v*v}else{n0++;s0+=v;z0+=v*v}}}}
    const m0=s0/n0,m1=s1/n1,d=Math.abs(m0-m1);if(d<14)return{t:0,d:d};
    return{t:d/(Math.sqrt(Math.max(0,z0/n0-m0*m0))+Math.sqrt(Math.max(0,z1/n1-m1*m1))+5),d:d,m0:m0,m1:m1};
  }
  /* how many of the 256 spots belong to their own colour: a board has nearly all of them, also with the last move lit up */
  function share(L,w,h,x0,y0,q,s){let k=0,n=0;for(let r=0;r<8;r++)for(let c=0;c<8;c++)for(let a=0;a<2;a++)for(let b=0;b<2;b++){const x=(x0+(c+IN1[b])*q)|0,y=(y0+(r+IN1[a])*q)|0;if(x<0||y<0||x>=w||y>=h)return 0;const v=L[y*w+x],odd=(r+c)&1;n++;if(Math.abs(v-(odd?s.m1:s.m0))<Math.abs(v-(odd?s.m0:s.m1)))k++}return k/n}
  function climb(L,w,h,p,pts,steps){
    let best=p,bs=score(L,w,h,p.x,p.y,p.q,1,pts)||{t:0};
    steps.forEach(k=>{for(let it=0;it<14;it++){let up=false;const d=Math.max(.35,best.q*k),dq=Math.max(.05,best.q*k/6);
      [[d,0,0],[-d,0,0],[0,d,0],[0,-d,0],[0,0,dq],[0,0,-dq],[-4*dq,-4*dq,dq],[4*dq,4*dq,-dq],[-8*dq,0,dq],[8*dq,0,-dq],[0,-8*dq,dq],[0,8*dq,-dq]].forEach(m=>{const c={x:best.x+m[0],y:best.y+m[1],q:best.q+m[2]};if(c.q<4)return;const s=score(L,w,h,c.x,c.y,c.q,1,pts);if(s&&s.t>bs.t+1e-4){best=c;bs=s;up=true}});if(!up)break}});
    return Object.assign({s:bs},best);
  }
  /* the lines between the squares: the place where light and dark meet most sharply (x0 and q for the upright lines, y0 and q for the flat ones) */
  function lines(L,w,h,p){
    const at=(x,y)=>L[clamp(Math.round(y),0,h-1)*w+clamp(Math.round(x),0,w-1)],rows=[];for(let r=0;r<8;r++)rows.push(r+.12,r+.88);
    const run=(o,q,up)=>{let e=0;for(let i=1;i<8;i++){const l=o+i*q;for(const k of rows){const z=(up?p.y:p.x)+k*p.q;e+=up?Math.abs(at(l+1,z)-at(l-2,z)):Math.abs(at(z,l+1)-at(z,l-2))}}return e};
    const best=(o,up)=>{let b=[o,p.q,run(o,p.q,up)];const R=Math.max(2,p.q*.09),dq=Math.max(.4,p.q*.02);for(let q=p.q-dq;q<=p.q+dq+1e-6;q+=dq/6)for(let k=-R;k<=R;k+=.5){const x=o+k-4*(q-p.q),e=run(x,q,up);if(e>b[2]+1e-6)b=[x,q,e]}return b};
    const a=best(p.x,true),c=best(p.y,false);return{x:a[0],y:c[0],qx:a[1],qy:c[1]};
  }
  function findBoard(px,w,h){
    if(!px||w<60||h<60)return null;const L=lum(px,w*h),top=[],lo=Math.max(6.5,Math.min(w,h)*.2/8),hi=Math.min(w,h)/8;
    for(let q=hi;q>=lo;q/=1.035){const st=Math.max(1.4,q*.19);
      for(let y=0;y<=h-8*q+.01;y+=st)for(let x=0;x<=w-8*q+.01;x+=st){const s=score(L,w,h,x,y,q,4,IN1);if(!s||s.t<.55)continue;const f=score(L,w,h,x,y,q,1,IN1);if(!f||f.t<.6)continue;const v=f.t*Math.pow(q,.35);
        /* one candidate per place: otherwise twenty neighbours of the same grid push the real board out */
        const k=top.findIndex(p=>Math.abs(p.x-x)<q&&Math.abs(p.y-y)<q&&Math.abs(p.q/q-1)<.12);if(k>=0){if(top[k].v>=v)continue;top.splice(k,1)}
        top.push({x:x,y:y,q:q,v:v});top.sort((a,b)=>b.v-a.v);if(top.length>10)top.pop()}}
    let best=null;top.forEach(p=>{const c=climb(L,w,h,p,IN1,[.12,.05,.02]),v=c.s.t*Math.pow(c.q,.35);if(!best||v>best.v)best=Object.assign({v:v},c)});
    if(!best)return null;const f=climb(L,w,h,best,IN2,[.03,.012]),own=share(L,w,h,f.x,f.y,f.q,f.s);if(f.s.t<1.1||f.s.d<16||own<.86)return null;
    return outOf(lines(L,w,h,f),w,h,{q:f.q,score:f.s.t,own:own});
  }
  function outOf(l,w,h,o){const x0=clamp(l.x,0,w),y0=clamp(l.y,0,h),x1=clamp(l.x+8*l.qx,0,w),y1=clamp(l.y+8*l.qy,0,h);return Object.assign(o,{l:x0/w,t:y0/h,r:1-x1/w,b:1-y1/h})}
  /* the same board on a sharper picture: the lines to the pixel */
  function exact(px,w,h,f){const q=(1-f.l-f.r)*w/8;return outOf(lines(lum(px,w*h),w,h,{x:f.l*w,y:f.t*h,q:q}),w,h,{q:q,score:f.score,own:f.own})}
  /* the cut for a board: the board alone, or with a row above and below it (the names and the clocks) */
  function boardCut(f,names){const p=names?(1-f.t-f.b)/8*.86:0;return cut({l:f.l,r:f.r,t:Math.max(0,f.t-p),b:Math.max(0,f.b-p)})}
  const near=(a,b,e)=>["l","t","r","b"].every(k=>Math.abs(a[k]-b[k])<e);

  /* ================= 3. what he filmed and how it stands ================= */
  const DEF=()=>({mode:"all",vol:60,lay:"side",crop:ALL,box:{},cam:{},camOn:true});
  let MEM=null;   /* read once: the video asks for it thirty times a second */
  const st=()=>{if(!MEM){let o=null;try{o=JSON.parse(localStorage.getItem(K))}catch(e){}MEM=Object.assign(DEF(),o&&typeof o==="object"&&!Array.isArray(o)?o:{})}return MEM};
  const put=o=>{MEM=Object.assign({},st(),o);try{localStorage.setItem(K,JSON.stringify(MEM))}catch(e){}};
  const N={stream:null,v:null,hold:null,audio:null,win:null,src:null,g:null,dest:null,cutting:false,card:false,raf:0,watch:0,sel:"",miss:0,pip:null,note:"",n:0};
  const api=()=>{try{return W.LanckrietStudio||null}catch(e){return null}},T=()=>{const a=api();return a&&a._t||null},lay=()=>{try{return api().layout()}catch(e){return null}};
  const scene=()=>{try{return LC79.scene().scene}catch(e){return""}},on=()=>scene()==="web",asp=()=>{const L=lay();return L&&L.aspect==="9:16"?"9:16":"16:9"},Aof=a=>a==="9:16"?9/16:16/9;
  let RT=null;const root=()=>{if(RT&&RT.host&&RT.host.isConnected)return RT;try{RT=LC79.root()}catch(e){RT=null}return RT};
  const say=(m,k,ms)=>{try{LC79.say(m,k,ms)}catch(e){}};
  const rec=()=>{try{return api().rec.state}catch(e){return"idle"}},busy=()=>rec()==="recording"||rec()==="paused";
  const dims=()=>N.v&&N.v.videoWidth?{w:N.v.videoWidth,h:N.v.videoHeight}:N.hold?{w:N.hold.width,h:N.hold.height}:{w:1440,h:900};
  const pic=()=>N.v&&N.v.videoWidth?N.v:N.hold;
  const camLive=()=>{try{return!!T().Cam.active}catch(e){return false}};
  const redraw=()=>{try{LC79.redraw()}catch(e){}};
  /* the box and the camera of this format; without a place of his own: the layout */
  function place(){const s=st(),a=asp(),A=Aof(a),v=dims(),c=cut(s.crop),d=layoutOf(s.lay,A,v,c);return{a:a,A:A,v:v,c:c,b:s.box[a]||d.b,cam:s.cam[a]||d.cam,own:!!s.box[a]}}
  function setBox(b,a){const s=st();s.box=Object.assign({},s.box,{[a||asp()]:{x:b.x,y:b.y,w:b.w}});put({box:s.box})}
  function setCam(r,a){const s=st();s.cam=Object.assign({},s.cam,{[a||asp()]:r});put({cam:s.cam});camNow(r)}
  function camNow(r){try{const L=lay();if(!L||!on())return;const c=Object.assign(JSON.parse(JSON.stringify(L.layers.camera)),camLayer(r));api().lc54.apply({aspect:L.aspect,layers:{camera:c}})}catch(e){}}
  const camLayer=r=>({on:st().camOn!==false,fill:"pip",shape:"rect",ratio:"free",radius:6,x:clamp(r.x,0,1-r.w),y:clamp(r.y,0,1-r.h),w:clamp(r.w,.06,1),h:clamp(r.h,.06,1)});
  /* LC79.applyScene asks this for the scene "web" */
  const camRect=()=>camLayer(place().cam);
  /* back to the ready layout of this format (after another cut, or a tap on a layout) */
  function relay(o){const s=st(),a=asp();delete s.box[a];delete s.cam[a];put(Object.assign({box:s.box,cam:s.cam},o||{}));camNow(place().cam);redraw();paint()}

  /* ================= 4. in the video ================= */
  function draw(ctx,w,h){
    const p=pic();if(!p)return false;const o=place(),r=rect(o.b,o.A,o.v,o.c),x=r.x*w,y=r.y*h,bw=r.w*w,bh=r.h*h,full=x<=1&&y<=1&&x+bw>=w-1&&y+bh>=h-1;
    ctx.save();
    if(!full){const R=Math.min(bw,bh)*.014;ctx.beginPath();if(ctx.roundRect)ctx.roundRect(x,y,bw,bh,R);else ctx.rect(x,y,bw,bh);ctx.clip()}
    const q=ctx.imageSmoothingQuality;ctx.imageSmoothingQuality="high";
    try{ctx.drawImage(p,o.c.l*o.v.w,o.c.t*o.v.h,(1-o.c.l-o.c.r)*o.v.w,(1-o.c.t-o.c.b)*o.v.h,x,y,bw,bh)}catch(e){}
    ctx.imageSmoothingQuality=q;ctx.restore();return true;
  }

  /* ================= 5. filming ================= */
  const can=()=>{try{return!!(navigator.mediaDevices&&navigator.mediaDevices.getDisplayMedia)}catch(e){return false}};
  function openSite(url){
    let u=String(url||"").trim();if(!u)return null;if(!/^https?:\/\//i.test(u))u="https://"+u;try{const x=new URL(u);if(!/^https?:$/.test(x.protocol))return null;u=x.href}catch(e){return null}
    const w=Math.min(1280,(W.screen&&screen.availWidth||1280)-80),h=Math.min(980,(W.screen&&screen.availHeight||980)-60);
    try{N.win=W.open(u,"lc202game","popup=yes,width="+w+",height="+h+",left=40,top=30")}catch(e){N.win=null}
    if(!N.win){N.note="Your browser blocked the window. Allow pop-ups for this page, or open the site yourself in another tab.";card();return null}
    N.note="Your game window is open. Now press “Pick what to film” and choose it.";card();return u;
  }
  async function film(){
    if(!can()){N.note="Filming another window works in Chrome or Edge on a computer. This device can't share its screen.";card();return false}
    let s=null;const o={video:{frameRate:{ideal:30,max:60}},audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false},selfBrowserSurface:"exclude",surfaceSwitching:"include",monitorTypeSurfaces:"include"};
    /* stay here after the pick, so he sees how it stands in the video (Chrome would jump to the other window) */
    let cc=null;try{if(W.CaptureController){cc=new W.CaptureController();o.controller=cc}}catch(e){cc=null}
    try{s=await navigator.mediaDevices.getDisplayMedia(o);try{if(cc&&cc.setFocusBehavior)cc.setFocusBehavior("no-focus-change")}catch(e){}}
    catch(e){N.note=e&&e.name==="NotAllowedError"?"Nothing was picked. Press “Pick what to film” again and choose the tab or window with your game.":"Filming did not start: "+(e&&e.message||e)+".";card();return false}
    const v=D.createElement("video");v.muted=true;v.playsInline=true;v.srcObject=new MediaStream(s.getVideoTracks());try{await v.play()}catch(e){}
    for(let i=0;i<40&&!v.videoWidth;i++)await new Promise(z=>setTimeout(z,50));
    halt(true);N.stream=s;N.v=v;N.hold=null;N.cp=null;setTimeout(()=>{if(N.v===v)copy()},600);N.audio=s.getAudioTracks()[0]||null;N.note="";N.miss=0;
    s.getVideoTracks()[0].addEventListener("ended",()=>{if(N.stream!==s)return;keep();halt(true);say("The browser is no longer filmed. Press 🌐 Browser to pick it again.","err",5000);paint()});
    v.addEventListener("resize",()=>{if(N.v!==v)return;follow(true);redraw();[150,500,1200].forEach(z=>setTimeout(()=>{if(N.v===v)follow(true)},z))});   /* another size (Chrome's own "sharing this tab" line pushes the page down): the cut goes to the board at once, and again when the page has settled */
    hideCard();try{LC79.applyScene({scene:"web"})}catch(e){}
    /* room for the picture: only the stage and the record bar, and the camera he allowed before */
    try{if(!LC79.focusOn()&&W.innerWidth>=900){LC79.setFocus(true);N.focus=true}}catch(e){}try{LC150.fold()}catch(e){}camera();
    sound();loop();paint();redraw();
    /* a tab that stood in the background needs a moment before its first whole picture */
    let f=look();for(let i=0;i<8&&!f&&N.v===v;i++){await new Promise(z=>setTimeout(z,300));f=look()}if(N.v!==v)return false;
    if(f)found(f);else{relay({mode:"all",crop:ALL});N.auto=true;say("This is your browser. The board is cut out as soon as your game starts. Or press ✂ Cut out and drag over the part you want.","ok",6000)}
    return true;
  }
  function found(f){N.auto=false;relay({mode:"names",bd:f,crop:boardCut(f,true),lay:"side"});say("I found the board and cut it out. Drag it, pull a corner or a side, or pick “Page”.","ok",5000)}
  async function camera(){try{const t=T();if(!t||t.Cam.active||st().camOn===false||!navigator.permissions)return;const p=await navigator.permissions.query({name:"camera"});if(p.state!=="granted")return;await t.Cam.enable();if(!t.Mic.active)await t.Mic.enable();sound();redraw();paint()}catch(e){}}
  /* the last picture stays when the other window closes in the middle of a take */
  /* (a video whose source is gone can be black at once, so a copy is made every 2.5 s while it runs) */
  function copy(){try{const v=N.v;if(!v||!v.videoWidth)return;const c=N.cp||(N.cp=D.createElement("canvas"));if(c.width!==v.videoWidth||c.height!==v.videoHeight){c.width=v.videoWidth;c.height=v.videoHeight}c.getContext("2d").drawImage(v,0,0)}catch(e){}}
  function keep(){N.hold=N.cp&&N.cp.width>2?N.cp:null;N.cp=null}
  function halt(quiet){if(N.stream)N.stream.getTracks().forEach(t=>{try{t.stop()}catch(e){}});N.stream=null;N.v=null;N.audio=null;off();if(!quiet){N.hold=null;N.cp=null;redraw();paint()}}

  /* ---------- the sound of the tab, in the sound track of the recording (the Studio's own mixer) ---------- */
  function off(){try{if(N.src)N.src.disconnect();if(N.g)N.g.disconnect()}catch(e){}N.src=N.g=N.dest=null}
  function sound(){
    const t=T(),M=t&&t.Mic,tr=N.audio;if(!M||!tr||tr.readyState!=="live")return false;
    try{
      if(!M.dest){const AC=W.AudioContext||W.webkitAudioContext;if(!M.ctx)M.ctx=new AC;M.dest=M.ctx.createMediaStreamDestination()}
      if(N.dest!==M.dest||!N.src){off();N.src=M.ctx.createMediaStreamSource(new MediaStream([tr]));N.g=M.ctx.createGain();N.src.connect(N.g);N.g.connect(M.dest);N.dest=M.dest}
      N.g.gain.value=on()?clamp(num(st().vol,60),0,100)/100:0;return true;
    }catch(e){return false}
  }

  /* ---------- finding the board in the picture, and following it ---------- */
  let SM=null;
  function small(){
    const v=N.v;if(!v||!v.videoWidth)return null;const w=Math.min(560,v.videoWidth),h=Math.round(w*v.videoHeight/v.videoWidth);if(!SM)SM=D.createElement("canvas");if(SM.width!==w||SM.height!==h){SM.width=w;SM.height=h}
    const g=SM.getContext("2d",{willReadFrequently:true});g.imageSmoothingQuality="high";g.drawImage(v,0,0,w,h);return{px:g.getImageData(0,0,w,h).data,w:w,h:h};
  }
  function look(){
    try{const s=small(),f=s&&findBoard(s.px,s.w,s.h);if(!f)return null;const v=N.v,w=Math.min(1500,v.videoWidth);if(w<=s.w*1.3)return f;
      const h=Math.round(w*v.videoHeight/v.videoWidth),c=D.createElement("canvas");c.width=w;c.height=h;const g=c.getContext("2d",{willReadFrequently:true});g.drawImage(v,0,0,w,h);
      return exact(g.getImageData(0,0,w,h).data,w,h,f)}catch(e){return null}
  }
  /* is the board still where it was? (cheap: one grid) */
  function still(){try{const s=small(),f=st().bd;if(!s||!f)return true;const r=score(lum(s.px,s.w*s.h),s.w,s.h,f.l*s.w,f.t*s.h,(1-f.l-f.r)*s.w/8,1,IN1);return!!r&&r.t>.7}catch(e){return true}}
  function follow(now){
    const s=st();if(!on()||!N.v||N.cutting||N.drag)return;
    if(N.auto&&s.mode==="all"){if(!busy()){const f=look();if(f)found(f)}return}   /* there was no board yet (the lobby): it is there now */
    if(!(s.mode==="board"||s.mode==="names"))return;
    if(!now&&still()){N.miss=0;return}if(++N.miss<2&&!now)return;
    const f=look();if(!f){N.last=null;return}const c=boardCut(f,s.mode==="names");if(!now&&!(N.last&&near(N.last,c,.006))){N.last=c;return}
    N.last=null;N.miss=0;if(!near(c,cut(s.crop),.004)){put({crop:c,bd:f});redraw();paint()}
  }

  /* ================= 6. on the stage: drag, pull, cut (page UI, never in the recording) ================= */
  const H8=["nw","n","ne","e","se","s","sw","w"];
  function ui(){
    const sr=root(),sg=sr&&Q("#stage",sr);if(!sg)return null;let el=Q("#lc202-ui",sr);
    if(el&&el.parentNode===sg)return el;if(el)el.remove();
    if(!Q("#lc202-css",sr)){const s=D.createElement("style");s.id="lc202-css";s.textContent=CSS;sr.appendChild(s)}
    el=D.createElement("div");el.id="lc202-ui";
    el.innerHTML='<div class="wb" data-k="web" tabindex="0" role="group" aria-label="Your browser in the video. Drag to move, a corner to resize, a side to cut.">'+H8.map(h=>'<i data-h="'+h+'"></i>').join("")+'<span class="wt">Browser</span></div>'
      +'<div class="wb" data-k="cam" tabindex="0" role="group" aria-label="Your camera in the video. Drag to move, a corner to resize.">'+H8.filter(h=>h.length===2).map(h=>'<i data-h="'+h+'"></i>').join("")+'<span class="wt">Camera</span></div><div class="wx" id="lc202-cut" hidden></div>';
    sg.appendChild(el);el.addEventListener("pointerdown",down);el.addEventListener("wheel",wheel,{passive:false});el.addEventListener("keydown",keys);return el;
  }
  const box=()=>{const sr=root(),cv=sr&&Q("#stage-cv",sr),sg=sr&&Q("#stage",sr);if(!cv||!sg)return null;const a=cv.getBoundingClientRect(),b=sg.getBoundingClientRect();return a.width>2?{x:a.left-b.left,y:a.top-b.top,w:a.width,h:a.height,L:a.left,T:a.top}:null};
  function paint(quick){
    const bar=quick===true&&++N.n%16?()=>{}:tools;const el=on()?ui():(()=>{const sr=root();return sr&&Q("#lc202-ui",sr)})();if(!el)return bar();el.hidden=!on();if(!on())return bar();
    const g=box(),o=place();if(!g)return;const put_=(n,r,show)=>{const b=Q('[data-k="'+n+'"]',el);b.hidden=!show;if(!show)return;const s=b.style,x0=clamp(r.x,0,1),y0=clamp(r.y,0,1),x1=clamp(r.x+r.w,0,1),y1=clamp(r.y+r.h,0,1);s.left=(g.x+x0*g.w).toFixed(1)+"px";s.top=(g.y+y0*g.h).toFixed(1)+"px";s.width=((x1-x0)*g.w).toFixed(1)+"px";s.height=((y1-y0)*g.h).toFixed(1)+"px";b.classList.toggle("is-on",N.sel===n)};
    put_("web",rect(o.b,o.A,o.v,o.c),!!pic()&&!N.cutting);
    const L=lay(),c=L&&L.layers.camera;put_("cam",c||{x:0,y:0,w:0,h:0},!!(c&&c.on&&c.fill!=="full")&&!N.cutting&&camLive());bar();   /* no camera yet: the Studio's own "Connect camera" button must stay free */
  }
  function down(e){
    const b=e.target.closest&&e.target.closest(".wb"),P=pen();if(!b||e.button>0||(P&&P.on()))return;e.preventDefault();e.stopPropagation();const k=b.getAttribute("data-k"),h=e.target.getAttribute&&e.target.getAttribute("data-h")||"",g=box(),o=place();if(!g)return;
    N.sel=k;const L=lay(),cam=L&&L.layers.camera,s0=k==="web"?{b:Object.assign({},o.b),c:o.c}:{b:{x:cam.x,y:cam.y,w:cam.w,h:cam.h}},X=e.clientX,Y=e.clientY;N.drag=true;try{b.setPointerCapture(e.pointerId)}catch(x){}
    const mv=ev=>{const dx=(ev.clientX-X)/g.w,dy=(ev.clientY-Y)/g.h;
      if(k==="web"){
        if(!h){const r=rect(s0.b,o.A,o.v,s0.c),n=Object.assign({},r,{x:r.x+dx,y:r.y+dy}),z=ev.altKey?n:snap(n);setBox({x:clamp(z.x,.06-r.w,.94),y:clamp(z.y,.06-r.h,.94),w:r.w})}
        else if(h.length===2)setBox(corner(s0.b,h,dx,dy,o.A,ratio(o.v,s0.c)));
        else{const r=side(s0.b,s0.c,h,h==="e"||h==="w"?dx:dy,o.A,o.v);setBox(r.b);put({crop:r.c,mode:"own"})}
      }else{const r=Object.assign({},s0.b);if(!h){r.x+=dx;r.y+=dy;if(!ev.altKey)Object.assign(r,snap(r))}else{if(h.indexOf("e")>=0)r.w+=dx;else{r.x+=dx;r.w-=dx}if(h.indexOf("s")>=0)r.h+=dy;else{r.y+=dy;r.h-=dy}}
        r.w=clamp(r.w,.08,1);r.h=clamp(r.h,.08,1);r.x=clamp(r.x,0,1-r.w);r.y=clamp(r.y,0,1-r.h);setCam(r)}
      redraw();paint()};
    const up=()=>{N.drag=false;b.removeEventListener("pointermove",mv);b.removeEventListener("pointerup",up);b.removeEventListener("pointercancel",up);paint()};
    b.addEventListener("pointermove",mv);b.addEventListener("pointerup",up);b.addEventListener("pointercancel",up);
  }
  function wheel(e){const b=e.target.closest&&e.target.closest('[data-k="web"]');if(!b)return;e.preventDefault();const g=box(),o=place();if(!g)return;const f=Math.exp(-e.deltaY*.0012),w=clamp(o.b.w*f,MINW,4),k=w/o.b.w,px=(e.clientX-g.L)/g.w,py=(e.clientY-g.T)/g.h;setBox({x:px-(px-o.b.x)*k,y:py-(py-o.b.y)*k,w:w});redraw();paint()}
  function keys(e){const b=e.target.closest&&e.target.closest(".wb"),m={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(!b||!m)return;e.preventDefault();e.stopPropagation();const s=e.shiftKey?.05:.005,o=place();
    if(b.getAttribute("data-k")==="web")setBox({x:o.b.x+m[0]*s,y:o.b.y+m[1]*s,w:o.b.w});else setCam({x:o.cam.x+m[0]*s,y:o.cam.y+m[1]*s,w:o.cam.w,h:o.cam.h});redraw();paint()}
  /* ✂ Cut out: the whole page over the stage; drag a rectangle over the part that must stay */
  function cutter(go){
    const el=ui(),x=el&&Q(".wx",el);if(!x)return;N.cutting=!!go&&!!N.v;x.hidden=!N.cutting;if(!N.cutting){x.innerHTML="";paint();return}
    const v=dims(),g=box(),k=Math.min(g.w/v.w,g.h/v.h),w=v.w*k,h=v.h*k;x.style.cssText="left:"+g.x+"px;top:"+g.y+"px;width:"+g.w+"px;height:"+g.h+"px";
    x.innerHTML='<div class="wp" style="width:'+w.toFixed(1)+"px;height:"+h.toFixed(1)+'px"><div class="ws" hidden></div></div>';
    const p=Q(".wp",x),s=Q(".ws",x),m=D.createElement("video");m.muted=true;m.playsInline=true;m.srcObject=N.v.srcObject;p.insertBefore(m,s);m.play().catch(()=>{});paint();
    p.addEventListener("pointerdown",e=>{if(e.button>0)return;e.preventDefault();e.stopPropagation();const r=p.getBoundingClientRect(),at=ev=>[clamp((ev.clientX-r.left)/r.width,0,1),clamp((ev.clientY-r.top)/r.height,0,1)],a=at(e);let z=a;try{p.setPointerCapture(e.pointerId)}catch(q){}
      const mv=ev=>{z=at(ev);s.hidden=false;s.style.left=Math.min(a[0],z[0])*100+"%";s.style.top=Math.min(a[1],z[1])*100+"%";s.style.width=Math.abs(z[0]-a[0])*100+"%";s.style.height=Math.abs(z[1]-a[1])*100+"%"};
      const up=()=>{p.removeEventListener("pointermove",mv);p.removeEventListener("pointerup",up);p.removeEventListener("pointercancel",up);const c=cutOf(a[0],a[1],z[0],z[1]);if(!c)return;cutter(false);relay({mode:"own",crop:c})};
      p.addEventListener("pointermove",mv);p.addEventListener("pointerup",up);p.addEventListener("pointercancel",up)});
  }
  function mode(m){
    N.auto=false;
    if(m==="cut")return cutter(!N.cutting);cutter(false);
    if(m==="all")return relay({mode:"all",crop:ALL});
    const f=look();if(!f){say("I don't see a whole chess board in this window. Make sure all 64 squares are on the screen, or use ✂ Cut out.","err",5000);return}
    relay({mode:m,bd:f,crop:boardCut(f,m==="names")});
  }

  /* ---------- the bar with the choices, in the row above the stage ---------- */
  const TB=[["names","♟ Board + clocks","The board with a row above and below it"],["board","♟ Board","Only the board"],["cut","✂ Cut out","Drag over the part you want in your video"],["all","⬚ Page","Everything the window shows"]],LB=[["side","▥ Beside me","The page on one side, my camera next to it"],["full","⛶ Full","The page fills the video, my camera in the corner"]];
  const pen=()=>{try{return LC150.pen||null}catch(e){return null}};
  function tools(){
    const sr=root(),sg=sr&&Q("#stage",sr),wrap=sg&&sg.closest(".stage-wrap");let b=sr&&Q("#lc202-bar",sr);if(!wrap)return;if(!on()){if(b)b.remove();return}
    if(!b){b=D.createElement("div");b.id="lc202-bar";b.setAttribute("role","toolbar");b.setAttribute("aria-label","The browser in your video");b.addEventListener("click",tap);b.addEventListener("input",e=>{if(e.target.matches("[data-w=vol]")){put({vol:+e.target.value});sound()}})}
    if(b.nextElementSibling!==wrap)wrap.parentNode.insertBefore(b,wrap);
    const s=st(),live=!!N.v,bt=(k,v,t,x,p)=>'<button type="button" class="wn'+(p?" is-on":"")+(k==="card"?" is-go":"")+'" data-w="'+k+'" data-v="'+v+'"'+(x?' title="'+E(x)+'"':"")+(p==null?"":' aria-pressed="'+!!p+'"')+">"+t+"</button>";
    const P=pen(),dr=!!(P&&P.on()),nd=P?P.n():0;
    const h=live&&N.cutting?bt("mode","cut","✂ Cut out","",true)+'<b class="wh">Drag over the part you want in your video.</b>'+bt("nocut","","Leave it as it was","Esc")
      :live?TB.map(o=>bt("mode",o[0],o[1],o[2],o[0]==="cut"?s.mode==="own":s.mode===o[0])).join("")+'<span class="wq"></span>'+LB.map(o=>bt("lay",o[0],o[1],o[2],s.lay===o[0])).join("")+bt("asp","",asp()==="9:16"?"9:16":"16:9","The format of the video: 16:9 for YouTube, 9:16 for a Short or a reel")+'<span class="wq"></span>'
      +(N.audio?'<label class="wv" title="How loud the sound of the browser is in the recording">🔊 <input type="range" min="0" max="100" step="5" value="'+num(s.vol,60)+'" data-w="vol" aria-label="Sound of the browser in the recording"></label>':"")
      +bt("cam","","📷 Camera","My camera in this scene, on or off",s.camOn!==false)+(P?bt("draw","","✏️ Draw","Draw arrows and rings on your video (dragging with the right mouse button always draws)",dr)+[["undraw","↶","Undo the last drawing"],["clear","🗑","Clear every drawing"]].map(o=>bt(o[0],"",o[1],o[2]).replace("<button",nd?"<button":"<button disabled")).join(""):"")+(W.documentPictureInPicture?bt("pip","","⧉ On top","Small controls that stay above your game: time, record, pause, mark"):"")+bt("again","","⇄","Film another tab or window")+bt("stop","","✕ Stop","Stop filming the browser")
      :bt("card","","🌐 Pick a browser to film","");
    if(b._h!==h){b._h=h;const a=sr.activeElement&&sr.activeElement.matches&&sr.activeElement.matches("[data-w=vol]");if(!a)b.innerHTML=h}
  }
  function tap(e){const b=e.target.closest("[data-w]");if(!b||b.tagName==="INPUT")return;const k=b.getAttribute("data-w"),v=b.getAttribute("data-v");
    if(k==="nocut")return cutter(false);if(k==="mode")return mode(v);
    if(k==="asp"){if(busy())return say("Stop the recording first, then change the format.","err",3000);const L=lay();if(!L)return;const a=asp()==="9:16"?"16:9":"9:16";try{api().lc54.apply({aspect:a,layers:L.layers});LC79.applyScene({scene:"web"})}catch(x){}cutter(false);redraw();return paint()}
    if(k==="draw"||k==="undraw"||k==="clear"){const P=pen();if(P){if(k==="draw")P.set(!P.on());else if(k==="undraw")P.undo();else P.clear()}redraw();return paint()}if(k==="lay")return relay({lay:v});if(k==="again")return film();if(k==="stop"){halt();try{LC79.applyScene({scene:"classic"})}catch(x){}try{if(N.focus&&LC79.focusOn())LC79.setFocus(false)}catch(x){}N.focus=false;return paint()}if(k==="card")return start();if(k==="pip")return controls();
    if(k==="cam"){put({camOn:st().camOn===false});camNow(place().cam);redraw();return paint()}}

  /* ---------- the card: open your game, pick what to film ---------- */
  function start(){N.note="";card()}
  function hideCard(){N.card=false;const sr=root(),el=sr&&Q("#lc202-card",sr);if(el)el.remove()}
  function card(){
    const sr=root(),lcs=sr&&Q("#lcs",sr);if(!lcs)return;N.card=true;let el=Q("#lc202-card",sr);
    if(!Q("#lc202-css",sr)){const s=D.createElement("style");s.id="lc202-css";s.textContent=CSS;sr.appendChild(s)}
    if(!el){el=D.createElement("div");el.id="lc202-card";el.className="mb-pop";el.setAttribute("role","dialog");el.setAttribute("aria-label","Film a browser");lcs.appendChild(el);el.addEventListener("click",click);el.addEventListener("submit",e=>{e.preventDefault();openSite(e.target.elements.u.value)})}
    const bar_=Q("#lc79-menu",sr);if(bar_)el.style.top=(bar_.offsetTop+bar_.offsetHeight+6)+"px";
    el.innerHTML='<header><b>🌐 Film a browser</b><button type="button" class="mb-b" data-c="x" aria-label="Close">×</button></header>'
      +(can()?'<p>Play your game in another window. It stands in your video, next to your camera.</p><b>1. Open your game</b><div class="dv-row"><button type="button" class="mb-b" data-c="site" data-u="https://www.chess.com/play/online">Chess.com</button><button type="button" class="mb-b" data-c="site" data-u="https://lichess.org">Lichess</button></div>'
        +'<form class="dv-row"><input name="u" type="text" inputmode="url" autocomplete="off" placeholder="Another address" aria-label="Another address"><button class="mb-b">Open</button></form><p class="dv-hint">Is it open already? Go to step 2.</p>'
        +'<b>2. Pick it</b><button type="button" class="mb-b mb-pri" data-c="film">🎥 Pick what to film</button><p class="dv-hint">Your browser asks what to share. Choose the tab or the window with your game. Switch on “Also share tab audio” when you want the sound of the moves.</p>'
        +'<p class="dv-hint">Press Record, then go to your game: the recording goes on while you play.</p>'
        :'<p>Filming another window works in Chrome or Edge on a computer. This device can’t share its screen.</p>')
      +(N.note?'<p class="wo" role="status">'+E(N.note)+"</p>":"");
  }
  function click(e){const b=e.target.closest("[data-c]");if(!b)return;const k=b.getAttribute("data-c");if(k==="x")return hideCard();if(k==="site")return openSite(b.getAttribute("data-u"));if(k==="film")return film()}

  /* ---------- small controls that stay on top of the game (Chrome, Edge) ---------- */
  async function controls(){
    if(N.pip&&!N.pip.closed){N.pip.close();N.pip=null;return}let w=null;try{w=await W.documentPictureInPicture.requestWindow({width:330,height:300})}catch(e){say("The small window could not open.","err",3000);return}N.pip=w;const d=w.document;
    d.body.innerHTML='<style>body{margin:0;background:#0b1220;color:#e5e7eb;font:600 14px/1.3 system-ui,sans-serif;display:grid;gap:8px;padding:8px}canvas{width:100%;border-radius:8px;background:#000;display:block}div{display:flex;gap:6px;align-items:center}button{flex:1;min-height:40px;border:0;border-radius:10px;background:#1e293b;color:#fff;font:inherit;cursor:pointer}button.r{background:#dc2626}b{min-width:52px;font-variant-numeric:tabular-nums}</style><canvas width="640" height="360"></canvas><div><b>0:00</b><button data-p="rec" class="r">● Record</button><button data-p="pause">Pause</button><button data-p="mark">★ Mark</button></div>';
    const cv=d.querySelector("canvas"),g=cv.getContext("2d"),t=d.querySelector("b"),R=()=>api().rec;
    d.body.addEventListener("click",e=>{const b=e.target.closest("[data-p]");if(!b)return;const k=b.getAttribute("data-p"),r=R();try{if(k==="rec"){if(r.state==="idle")r.start();else r.stop()}else if(k==="pause"){if(r.state==="recording")r.pause();else if(r.state==="paused")r.resume()}else r.mark()}catch(x){}setTimeout(tick,60)});
    const tick=()=>{if(w.closed)return;const r=R(),s=r.state,ms=r.elapsed?r.elapsed():0,q=Math.floor(ms/1000);t.textContent=Math.floor(q/60)+":"+String(q%60).padStart(2,"0");
      const a=d.querySelector('[data-p="rec"]'),p=d.querySelector('[data-p="pause"]');a.textContent=s==="idle"?"● Record":s==="countdown"?"Starting…":"■ Stop";a.className=s==="idle"?"r":"";p.textContent=s==="paused"?"Go on":"Pause";p.disabled=s!=="recording"&&s!=="paused";d.querySelector('[data-p="mark"]').disabled=p.disabled;
      const v=asp()==="9:16",cw=v?270:640,ch=v?480:360;if(cv.width!==cw){cv.width=cw;cv.height=ch;cv.style.width=v?"46%":"100%";cv.style.margin="0 auto"}
      try{if(r.rc&&r.rc.width>2)g.drawImage(r.rc,0,0,cw,ch);else T().drawScene(g,cw,ch)}catch(e){}};
    tick();const iv=w.setInterval(tick,200);w.addEventListener("pagehide",()=>{try{w.clearInterval(iv)}catch(e){}N.pip=null});
  }

  /* ================= 7. the clockwork ================= */
  function loop(){
    if(N.raf||!D)return;let last=0;const f=t=>{if(!on()||!root()){N.raf=0;paint();return}N.raf=requestAnimationFrame(f);N.at=Date.now();if(t-last<31)return;last=t;if(N.v)redraw();if(!N.drag)paint(true)};N.raf=requestAnimationFrame(f);
    if(!N.watch)N.watch=setInterval(()=>{if(!on()){clearInterval(N.watch);N.watch=0;return}if(D.hidden&&!busy())return;copy();follow(false)},2500);
  }
  /* every 0.4 s from LC79: the Studio's page can be drawn again under us, and that stops running frames */
  function alive(){if(N.raf&&!D.hidden&&Date.now()-(N.at||0)>900)N.raf=0;loop()}
  /* LC79 calls this when a scene goes on or off, and when the Studio closes */
  function sync(){if(!D)return;try{D.documentElement.classList.toggle("lc202-on",on())}catch(e){}if(on())loop();else{cutter(false)}sound();paint()}
  function stop(){try{D.documentElement.classList.remove("lc202-on")}catch(e){}halt(true);N.hold=null;N.cp=null;if(N.raf)cancelAnimationFrame(N.raf);N.raf=0;clearInterval(N.watch);N.watch=0;hideCard();try{if(N.pip&&!N.pip.closed)N.pip.close()}catch(e){}N.pip=null}
  const CSS="#lc202-ui{position:absolute;inset:0;z-index:36;pointer-events:none;overflow:visible}#lc202-ui[hidden]{display:none}#lc202-ui .wb{position:absolute;box-sizing:border-box;pointer-events:auto;cursor:move;touch-action:none;outline:none;border-radius:6px;box-shadow:0 0 0 0 transparent;transition:box-shadow .12s}#lc202-ui .wb[hidden]{display:none}"
    +"#lc202-ui .wb:hover,#lc202-ui .wb.is-on,#lc202-ui .wb:focus-visible{box-shadow:0 0 0 2px #38bdf8}#lc202-ui .wb i{position:absolute;width:26px;height:26px;margin:-13px;opacity:0;touch-action:none;z-index:1}#lc202-ui .wb.is-on i{z-index:3}#lc202-ui i[data-h*=n]{margin-top:-5px!important}#lc202-ui i[data-h*=s]{margin-top:-21px!important}#lc202-ui i[data-h$=w]{margin-left:-5px!important}#lc202-ui i[data-h$=e]{margin-left:-21px!important}#lc202-ui .wb:hover i,#lc202-ui .wb.is-on i{opacity:1}#lc202-ui .wb i:after{content:'';position:absolute;inset:7px;border-radius:4px;background:#fff;box-shadow:0 0 0 1.5px #0369a1}"
    +"#lc202-ui i[data-h=nw]{left:0;top:0;cursor:nwse-resize}#lc202-ui i[data-h=ne]{left:100%;top:0;cursor:nesw-resize}#lc202-ui i[data-h=se]{left:100%;top:100%;cursor:nwse-resize}#lc202-ui i[data-h=sw]{left:0;top:100%;cursor:nesw-resize}#lc202-ui i[data-h=n]{left:50%;top:0;cursor:ns-resize}#lc202-ui i[data-h=s]{left:50%;top:100%;cursor:ns-resize}#lc202-ui i[data-h=e]{left:100%;top:50%;cursor:ew-resize}#lc202-ui i[data-h=w]{left:0;top:50%;cursor:ew-resize}"
    +"#lc202-ui i[data-h=n]:after,#lc202-ui i[data-h=s]:after{inset:9px 2px}#lc202-ui i[data-h=e]:after,#lc202-ui i[data-h=w]:after{inset:2px 9px}#lc202-ui .wt{position:absolute;left:6px;top:6px;padding:2px 7px;border-radius:6px;background:rgba(2,6,23,.78);color:#e0f2fe;font:600 11px/1.4 system-ui,sans-serif;opacity:0;pointer-events:none}#lc202-ui .wb:hover .wt,#lc202-ui .wb.is-on .wt{opacity:1}"
    +"#lc202-ui .wx{position:absolute;pointer-events:auto;background:rgba(2,6,23,.92);display:grid;place-items:center;border-radius:6px;overflow:hidden}#lc202-ui .wx[hidden]{display:none}#lc202-ui .wp{position:relative;cursor:crosshair;touch-action:none}#lc202-ui .wp video{display:block;width:100%;height:100%;object-fit:fill;pointer-events:none;opacity:.75}#lc202-ui .ws{position:absolute;box-sizing:border-box;border:2px solid #38bdf8;background:rgba(56,189,248,.2);pointer-events:none}#lc202-ui .ws[hidden]{display:none}"
    +"#lc202-bar{display:flex;flex-wrap:wrap;gap:4px;align-items:center;padding:8px 10px 0}#lc202-bar .wn{min-height:36px;padding:0 7px;border-radius:9px;border:1px solid rgba(255,255,255,.14);background:#14171d;color:#e5e7eb;font:600 12px/1 Sora,system-ui,sans-serif;cursor:pointer;white-space:nowrap}#lc202-bar .wn:hover{border-color:#38bdf8}#lc202-bar .wn:disabled{opacity:.4;cursor:default;border-color:rgba(255,255,255,.14)}#lc202-bar .wn.is-on{background:#0c4a6e;border-color:#38bdf8;color:#fff}#lc202-bar .wn.is-go{background:#38bdf8;border-color:#38bdf8;color:#082f49}@media(pointer:coarse){#lc202-bar .wn{min-height:44px}}#lc202-bar .wq{width:1px;height:22px;background:rgba(255,255,255,.18);margin:0 2px}#lc202-bar .wv{display:flex;align-items:center;gap:6px;color:#e5e7eb;font-size:13px}#lc202-bar .wv input{width:50px}#lc202-bar .wh{color:#e5e7eb;font:600 13px/1.3 Sora,system-ui,sans-serif;padding:0 6px}"
    +"#lc202-card p{margin:0}#lc202-card form{display:flex;gap:6px}#lc202-card input{flex:1;min-width:0;min-height:40px;border-radius:10px;border:1px solid rgba(255,255,255,.2);background:#0f172a;color:#fff;padding:0 10px;font:14px system-ui,sans-serif}#lc202-card .wo{color:#7dd3fc;font-weight:600}";
  function init(){if(!D)return;D.addEventListener("keydown",e=>{if(e.key==="Escape"&&N.cutting){e.stopPropagation();cutter(false)}},true)}
  return{init:init,afterRender:function(){},version:VERSION,start:start,film:film,draw:draw,camRect:camRect,sync:sync,alive:alive,sound:sound,stop:stop,on:on,live:()=>!!N.v,mode:mode,controls:controls,
    _t:{ALL:ALL,cut:cut,ratio:ratio,rect:rect,fitIn:fitIn,cover:cover,side:side,corner:corner,snap:snap,cutOf:cutOf,layoutOf:layoutOf,findBoard:findBoard,exact:exact,boardCut:boardCut,near:near,st:st,put:put,N:N,look:look,follow:follow,place:place,openSite:openSite,relay:relay}};
})();
if(typeof module!=="undefined"&&module.exports)module.exports=LC202;
/*@@end lc202*/
