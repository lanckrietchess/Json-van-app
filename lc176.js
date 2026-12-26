/*@@module lc176*/
/* LC176 (9.129.0): our own web address, lanckrietchess.com, without losing anybody's progress.
   A browser keeps the progress of a guest (games, mistakes, schedule, streak) per web address, so on the new address the app would look empty. After the owner has
   moved the links (sql/20261227100000_lc176_site.sql, lc176_move), the old address asks once a day which address is ours (lc176_site) and shows one calm card on
   Home and in the messages page: "Take my progress along". One tap packs what this browser knows into the link itself (behind the #, so it never goes to a server) and opens the
   app on the new address, which unpacks it before it starts. Never packed: the sign-in, the player's AI key and big caches. What the new address already knows stays.
   The old address keeps working for everybody who does nothing.
   Test: node tests/lc176_unit.test.js, python3 tests/lc176_sql.test.py */
const LC176=(()=>{
  "use strict";
  const VERSION="9.129.0",W=window,D=document,NEW="https://lanckrietchess.com",OLD=/^lanckrietchesstrainerhub\.vercel\.app$/i,OWN=/(^|\.)lanckrietchess\.com$/i,K="lc176",MAX=900000;
  const Q=(s,r)=>(r||D).querySelector(s),E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const get=()=>{try{return JSON.parse(localStorage.getItem(K)||"{}")||{}}catch(e){return{}}},put=o=>{try{localStorage.setItem(K,JSON.stringify(Object.assign(get(),o)))}catch(e){}};
  /* never leaves this browser: the sign-in, keys, one-time codes, what belongs to this device or address, and caches that come back by themselves */
  const NEVER=/auth|token|secret|password|lc92-ai|lc-hub-device|lc-pwa|lc176|lc87|lc94-excluded|lc143|cache|-mt$|^lc98-|lc103-scans|lc79-projects|lc79-exports|lc89-|lc140-cfg|lc153-me|lc151-|lc155-|lc170/i;
  function pick(store){
    const o={};let n=0;const keys=[];for(let i=0;i<store.length;i++){const k=store.key(i);if(k&&/^lc/i.test(k)&&!NEVER.test(k))keys.push(k)}
    keys.map(k=>[k,String(store.getItem(k)||"")]).sort((a,b)=>a[1].length-b[1].length).forEach(x=>{if(n+x[1].length<=MAX*3){o[x[0]]=x[1];n+=x[1].length}});return o}
  const b64=u=>{let s="";for(let i=0;i<u.length;i+=0x8000)s+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return btoa(s).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"")};
  const un64=s=>{const b=atob(String(s).replace(/-/g,"+").replace(/_/g,"/")),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u};
  const through=async(u,t)=>new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(t)).arrayBuffer());
  async function pack(o){const u=new TextEncoder().encode(JSON.stringify({v:1,at:Date.now(),d:o}));return typeof CompressionStream==="function"?"z"+b64(await through(u,new CompressionStream("deflate-raw"))):"p"+b64(u)}
  async function unpack(s){s=String(s||"");const u=un64(s.slice(1)),r=s[0]==="z"?await through(u,new DecompressionStream("deflate-raw")):u,j=JSON.parse(new TextDecoder().decode(r));return j&&j.v===1&&j.d&&typeof j.d==="object"?j.d:null}
  /* only our own keys, only text, only what is not there yet (a fresh install has a few settings of its own: those may be replaced by the real ones) */
  const FRESH=/^lc-hub-v2$|^lc-tour|^lc30|^lc129|^lc136|^lc140$|^lc126-inv$/i;
  /* somebody who already trains on the new address keeps everything that is there: then only what is missing is added */
  const isNew=store=>!/"onboarded":true/.test(String(store.getItem("lc-hub-v2")||""))&&!store.getItem("lc119");
  function takeOver(o,store){let n=0;const fresh=isNew(store);Object.keys(o||{}).forEach(k=>{const v=o[k];if(!/^lc[\w.:-]{1,80}$/i.test(k)||NEVER.test(k)||typeof v!=="string"||v.length>2e6)return;const has=store.getItem(k);if(has!=null&&!(fresh&&FRESH.test(k)))return;try{store.setItem(k,v);n++}catch(e){}});return n}
  async function link(){let o=pick(localStorage),s=await pack(o);
    while(s.length>MAX&&Object.keys(o).length){const big=Object.keys(o).sort((a,b)=>o[b].length-o[a].length)[0];delete o[big];s=await pack(o)}
    return NEW+"/app.html#move="+s}
  const moved=()=>get().site===NEW&&OLD.test(location.hostname);
  async function ask(){
    const s=get();if(!OLD.test(location.hostname)||s.at&&Date.now()-s.at<864e5)return;
    try{const f=CONFIG.features.supabase,r=await fetch(f.url+"/rest/v1/rpc/lc176_site",{method:"POST",headers:{apikey:f.anonKey,Authorization:"Bearer "+f.anonKey,"Content-Type":"application/json"},body:"{}"});const j=r.ok?await r.json():null;put({at:Date.now(),site:j&&j.site||""})}catch(e){}}
  const cardHTML=()=>'<section class="panel lc176" data-lc176><button type="button" class="lc176-x" data-lc176-x aria-label="Later">×</button><p class="lc176-k">Our own address</p><h2>lanckrietchess.com</h2><p>The app lives on its own address now. Your games, mistakes and schedule come along in one tap. This old address keeps working too.</p>'
    +'<button type="button" class="btn btn-primary" data-lc176-go>Take my progress along</button><p class="small muted">Signed in before? Sign in once more over there with the same e-mail. On a phone: add the app to your home screen again.</p></section>';
  function card(){
    const v=Q("#view"),r=(location.hash.replace(/^#/,"")||"home").split(/[?&/]/)[0];if(!v||Q("[data-lc176]",v))return;const s=get();
    if(!moved()||s.gone||s.later&&Date.now()-s.later<3*864e5||!/^(home|community|dm|account)$/.test(r))return;const a=Q("[data-lc88]",v)||Q(".lc88",v);
    if(a)a.insertAdjacentHTML("afterend",cardHTML());else v.insertAdjacentHTML("afterbegin",cardHTML())}
  function css(){if(D.getElementById("lc176-css"))return;const s=D.createElement("style");s.id="lc176-css";s.textContent=".panel.lc176{position:relative;border:1px solid var(--accent,#38bdf8);margin:0 0 16px;padding:18px 20px}.lc176 p{margin:0 0 12px}.lc176 .small{margin:12px 0 0}.lc176 .lc176-k{margin:0 40px 0 0;color:var(--accent,#38bdf8);font-weight:700;font-size:13px}.lc176 h2{margin:2px 0 6px}.lc176-x{position:absolute;top:6px;right:6px;width:44px;height:44px;border:0;background:none;color:inherit;font-size:22px;cursor:pointer}";D.head.appendChild(s)}
  async function onClick(e){
    const t=e.target&&e.target.closest?e.target:null;if(!t)return;
    if(t.closest("[data-lc176-x]")){put({later:Date.now()});const c=Q("[data-lc176]");if(c)c.remove();return}
    const g=t.closest("[data-lc176-go]");if(!g)return;e.preventDefault();g.disabled=true;g.textContent="Packing…";
    let u=NEW+"/app.html";try{u=await link()}catch(x){console.error("lc176",x)}put({gone:Date.now()});location.href=u}
  /* on the new address: unpack before anybody works with an empty app, then start again with it */
  async function arrive(){
    const m=/[#&]move=([zp][\w-]+)/.exec(W.__lcMove||location.hash);if(!m||!(OWN.test(location.hostname)||/^(localhost|127\.0\.0\.1)$/.test(location.hostname)))return false;
    try{history.replaceState(null,"",location.pathname+location.search+"#home")}catch(e){}
    /* a link that did not come from our old address could be anybody's: then the person decides */
    if(!/^https:\/\/lanckrietchesstrainerhub\.vercel\.app\//.test(D.referrer||"")&&!W.confirm("This link brings chess progress from another browser into this app. Is it yours?"))return false;
    try{const o=await unpack(m[1]),n=takeOver(o,localStorage);put({came:Date.now(),n:n});if(n){sessionStorage.setItem("lc176-hi",String(n));location.reload();return true}}catch(e){console.error("lc176",e)}return false}
  function hello(){let n=0;try{n=+sessionStorage.getItem("lc176-hi")||0;sessionStorage.removeItem("lc176-hi")}catch(e){}if(n&&typeof toast==="function")setTimeout(()=>toast("Welcome to lanckrietchess.com. Your progress came along.","good"),1200)}
  function init(){try{css();D.addEventListener("click",onClick);arrive();hello();setTimeout(()=>{ask().then(card)},4000)}catch(e){console.error("lc176",e)}}
  function afterRender(){setTimeout(card,900)}
  return{init:init,afterRender:afterRender,version:VERSION,_t:{pick:pick,pack:pack,unpack:unpack,takeOver:takeOver,NEVER:NEVER,link:link,card:card}}})();
if(typeof module!=="undefined"&&module.exports)module.exports=LC176;
/*@@end lc176*/
