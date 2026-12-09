/*@@module lc132*/
/* LC132 (9.96.0): the interactive Pro tour (#pro-tour), the third option of the PRO menu in the DMs and the coach chat.
   Guided coach pop-ups over the real app: Kyenzo's card walks through the opening courses Pro opens (#openings), the Trimbot
   (#trim), how Pro sends you to the right course (#system: Working Points -> the course for the top one) and the Pro offer
   (#upgrades: the 7-day trial for EUR 0 through LC90, or "Ask me in the chat"). Each step opens its page, waits for it to render,
   lights up the part it talks about (a soft outline, never a blocking layer: the page stays usable) and shows Back / Next / End.
   Esc or End closes it; the step is kept for 2 hours (localStorage lc132-tour), so a reload or a tap on another tab can resume it.
   Starts / finishes are counted on the device (lc132-tour.stats). No server, no AI. Suite: python tests/run.py r996. */
const LC132=(()=>{
  "use strict";
  const VERSION="9.96.0",ROUTE="pro-tour",K="lc132-tour";
  const D=document,W=window,Q=(s,r)=>(r||D).querySelector(s);
  const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const ic=n=>{try{return icon(n)}catch(e){return""}};
  const ls={get:(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
  const face=()=>{try{return LC67.face(["calm"],44)}catch(e){return'<span aria-hidden="true">♞</span>'}};
  /* the steps: the page, what to light up (first visible match), the coach's words */
  const STEPS=[
    {route:"",title:"One minute, three things",text:"I show you what Pro opens for you: my opening courses, the Trimbot that reviews your games, and how Pro sends you to the exact course you need. Tap Next."},
    {route:"openings",sel:["[data-lc124-card]","[data-lc104-card]",".lc104",".course-grid","#view h1"],title:"My opening courses",text:"Pro opens every level of my repertoire: the Colle and the Vienna for White, the Caro-Kann and the Semi-Slav for Black, from Beginner to Master. Free players get Level 1 and my 3 most played chapters."},
    {route:"trim",sel:["[data-lc39-lib]",".lc39-lib","#an-report","#view h1"],title:"The Trimbot",text:"Every game you play gets reviewed: the moment that decided it, why you played it (your MSPC leak), the better move and an alarm signal for the next game. The review is free; Pro adds the deep coaching on every game."},
    {route:"system",sel:[".fw-pt","[data-lc126-lesson]",".fw","#view h1"],title:"Pro picks your next course",text:"Your mistakes become Working Points. Pro sends you to the lesson that fixes the top one, with a schedule of 3 sessions a week, and shows what each leak costs you in rating."},
    {route:"upgrades",sel:["[data-lc97-slot]","[data-lc128-week]",".lc85-plans","#view h1"],title:"Try it yourself",text:"Pro is EUR 199.50 a year (about EUR 3.84 a week) or EUR 39 a month, and you can try it 7 days for EUR 0. Questions? Ask me in the chat.",last:true}];
  let T=null,box=null,ring=null,timer=null;
  const cur=()=>{const s=ls.get(K,{});return s&&s.on&&Date.now()-(+s.at||0)<2*36e5?s:null};
  function stats(k){const s=ls.get(K,{})||{};s.stats=s.stats||{};s.stats[k]=(+s.stats[k]||0)+1;ls.set(K,s)}
  function save(i){const s=ls.get(K,{})||{};ls.set(K,Object.assign(s,{on:true,i:i,at:Date.now()}))}
  function start(from){stats("start");save(0);T={i:0,from:from||""};show()}
  function end(done){const s=ls.get(K,{})||{};s.on=false;ls.set(K,s);if(done)stats("done");T=null;clear();if(box){box.remove();box=null}}
  function clear(){clearTimeout(timer);if(ring){ring.remove();ring=null}}
  function go(i){if(!T)return;T.i=Math.max(0,Math.min(STEPS.length-1,i));save(T.i);show()}
  function show(){
    if(!T)return;const st=STEPS[T.i];clear();
    const want=st.route?"#"+st.route:null;
    if(want&&location.hash.split("?")[0]!==want){try{location.hash=want}catch(e){}}
    card(st);
    let n=0;const find=()=>{if(!T||STEPS[T.i]!==st)return;const el=target(st);if(el){light(el);return}if(++n<25)timer=setTimeout(find,120)};
    if(st.sel)timer=setTimeout(find,want?250:0);
  }
  function target(st){for(const s of st.sel||[]){let el=null;try{el=Q(s)}catch(e){}if(el&&el.offsetParent!==null&&el.getBoundingClientRect().height>0)return el}return null}
  function light(el){
    clear();try{el.scrollIntoView({block:"center",behavior:"smooth"})}catch(e){}
    ring=D.createElement("div");ring.className="lc132-ring";ring.setAttribute("aria-hidden","true");D.body.appendChild(ring);
    const place=()=>{if(!ring)return;const r=el.getBoundingClientRect();ring.style.cssText="top:"+(r.top-6)+"px;left:"+(r.left-6)+"px;width:"+(r.width+12)+"px;height:"+(Math.min(r.height,W.innerHeight*0.6)+12)+"px"};
    place();setTimeout(place,400);setTimeout(place,900);
  }
  function card(st){
    if(!box){box=D.createElement("div");box.id="lc132-card";box.setAttribute("role","dialog");box.setAttribute("aria-live","polite");D.body.appendChild(box)}
    const i=T.i,n=STEPS.length;
    box.innerHTML='<div class="lc132-top"><span class="lc132-face">'+face()+'</span><div><p class="lc132-k">Pro tour · '+(i+1)+" of "+n+'</p><h3>'+E(st.title)+'</h3></div><button type="button" class="lc132-x" data-lc132="end" aria-label="End the tour">×</button></div>'
      +'<p>'+E(st.text)+'</p><div class="lc132-dots">'+STEPS.map((x,k)=>'<i class="'+(k===i?"is-on":"")+'"></i>').join("")+"</div>"
      +'<div class="btn-row">'+(i>0?'<button type="button" class="btn btn-ghost btn-sm" data-lc132="back">Back</button>':"")
      +(st.last?'<button type="button" class="btn btn-gold btn-sm" data-lc132="trial">'+ic("star")+' Try Pro free</button><a class="btn btn-primary btn-sm" href="#coach-chat" data-lc132="chat">Ask me in the chat</a>'
        :'<button type="button" class="btn btn-primary btn-sm" data-lc132="next">Next</button>')+"</div>";
  }
  function onClick(e){
    const t=e.target&&e.target.closest&&e.target.closest("[data-lc132]");if(!t)return;const a=t.getAttribute("data-lc132");
    if(a==="start"){e.preventDefault();start("page");return}
    if(!T)return;
    if(a==="next")go(T.i+1);else if(a==="back")go(T.i-1);else if(a==="end")end(false);
    else if(a==="chat")end(true);
    else if(a==="trial"){end(true);try{LC90.open({from:"pro-tour"})}catch(x){location.hash="#upgrades"}}
  }
  function onKey(e){if(T&&e.key==="Escape")end(false)}
  function mount(el){
    el.innerHTML='<div class="panel pad lc132-page"><span class="lc132-face">'+face()+'</span><h1>The Pro tour</h1><p>One minute: the opening courses Pro opens, the Trimbot that reviews your games, and how Pro sends you to the right course. You can stop at any moment.</p><div class="btn-row"><button type="button" class="btn btn-primary" data-lc132="start">'+ic("play")+' Start the tour</button><a class="btn btn-ghost" href="#upgrades">See Pro</a></div></div>';
    if(!T)setTimeout(()=>{if(!T&&location.hash.split("?")[0]==="#"+ROUTE)start("link")},350);
    return null;
  }
  function afterRender(){
    /* a tour left open (reload, another tab) continues on its own page; on another page the card waits, without the ring */
    if(!T){const s=cur();if(s){T={i:+s.i||0,from:"resume"}}}
    if(!T||!box&&!cur())return;
    const st=STEPS[T.i],here=location.hash.split("?")[0];
    if(st.route&&here==="#"+st.route){card(st);clear();let n=0;const find=()=>{if(!T||STEPS[T.i]!==st)return;const el=target(st);if(el){light(el);return}if(++n<25)timer=setTimeout(find,120)};timer=setTimeout(find,150)}
    else if(!box)card(st);
  }
  function css(){
    if(Q("#lc132-css"))return;const s=D.createElement("style");s.id="lc132-css";
    s.textContent="#lc132-card{position:fixed;z-index:95;left:50%;bottom:calc(16px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);width:min(420px,calc(100vw - 24px));background:#1e293b;border:1px solid #38bdf8;border-radius:16px;padding:14px 16px;box-shadow:0 18px 40px rgba(0,0,0,.45);color:#e2e8f0}"
      +"#lc132-card h3{margin:0;font-size:1.05rem}#lc132-card p{margin:.4rem 0;line-height:1.45;font-size:.95rem}.lc132-k{margin:0!important;font-size:.72rem!important;letter-spacing:.06em;text-transform:uppercase;color:#38bdf8}"
      +".lc132-top{display:flex;gap:10px;align-items:center}.lc132-top>div{flex:1}.lc132-face{display:inline-flex;width:44px;height:44px;border-radius:50%;overflow:hidden;flex:none}"
      +".lc132-x{background:none;border:0;color:#94a3b8;font-size:1.4rem;line-height:1;cursor:pointer;padding:4px 8px}.lc132-dots{display:flex;gap:6px;margin:.3rem 0 .6rem}.lc132-dots i{width:7px;height:7px;border-radius:50%;background:#334155}.lc132-dots i.is-on{background:#38bdf8}"
      +".lc132-ring{position:fixed;z-index:94;border:2px solid #38bdf8;border-radius:14px;box-shadow:0 0 0 4px rgba(56,189,248,.18);pointer-events:none;transition:all .25s ease}"
      +".lc132-page{max-width:560px;margin:16px auto;text-align:center}.lc132-page .btn-row{justify-content:center}"
      +"@media (max-width:420px){#lc132-card{bottom:calc(8px + env(safe-area-inset-bottom,0px))}}";
    D.head.appendChild(s);
  }
  function init(){
    try{
      css();D.addEventListener("click",onClick);D.addEventListener("keydown",onKey);
      if(typeof MOUNT!=="undefined"){MOUNT[ROUTE]=mount;try{DOC_TITLES[ROUTE]="The Pro tour";ROUTE_TITLES[ROUTE]="Pro tour"}catch(e){}}
      try{const lv=LC26.levels,o=lv.minLevel;if(lv&&!lv.__lc132){lv.__lc132=1;lv.minLevel=r=>r===ROUTE?1:o(r)}}catch(e){}
    }catch(e){console.error("lc132",e)}
  }
  return{init:init,afterRender:afterRender,mount:mount,start:start,end:end,version:VERSION,_t:{STEPS:STEPS,cur:cur,go:go,state:()=>T}};
})();
/*@@end lc132*/
