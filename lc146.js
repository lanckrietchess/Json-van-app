/*@@module lc146*/
/* LC146 (9.112.0, asked by Kyenzo on 17 Dec 2026): Kyenzo's automatic messages in the person's language on every phone, and free AI
   for the reviews with as little friction as possible.
   1. Translation: LC117 translates the app with its dictionaries and, on a computer, Chrome's on-device translator. Phones have no
      on-device translator, so the automatic DM messages stayed English there. When the on-device translator is missing, LC117 now
      hands the lines of AUTOMATIC messages (the guest DM's .lc129-m and the coach chat's .lc72-msg.is-auto; never Kyenzo's own or
      the person's own messages, which carry data-lc117-keep) to mt(): the cache first (lc146_tr_get, anon), then the Edge Function
      `translate` (DeepL with the secret DEEPL_API_KEY, else MyMemory), which only translates lines of real automatic messages and
      stores every answer. The DM's language note says it plainly: the automatic messages come in your language, Kyenzo himself
      answers only in English or Dutch (LC135).
   2. Free AI: (a) Chrome's built-in AI (Gemini Nano, no key) is switched on by itself when the browser already has the model
      (availability "available"); (b) every ✨ button opens a 2-tap sheet instead of the long set-up: "Use the AI in your browser"
      where Chrome can, or "Get a free Google key" (AI Studio, no card) + "Paste my key" (the clipboard; the provider is read from
      the key: AIza = Gemini, gsk_ = Groq, sk-or- = OpenRouter, sk-ant- = Anthropic, sk- = OpenAI), tested and saved on this device
      only (LC92's own storage, lc92-ai); the full LC92 sheet stays one link away. The review card (LC135) gets "✨ Explain it like a
      coach" (LC92.block: every move the AI names is checked against the board). The key never reaches our server (9.82.0 rule).
   Suites: node tests/lc146_unit.test.js, python tests/run.py r9112. */
const LC146=(()=>{
  "use strict";
  const VERSION="9.113.0",KM="lc146-mt",KAI="lc92-ai";
  const D=typeof document!=="undefined"?document:null,W=typeof window!=="undefined"?window:{};
  const Q=(s,r)=>(r||D).querySelector(s);
  const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const ic=n=>{try{return icon(n)}catch(e){return""}};
  const ls={get:(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
  const say=(m,k)=>{try{toast(m,k||"")}catch(e){}};
  function endpoint(){let u="",k="";try{const c=CONFIG.features.supabase;u=c.url;k=c.anonKey}catch(e){}return/^https:\/\//.test(u||"")&&k?{u:String(u).replace(/\/+$/,""),k:k}:null}

  /* ================= 1. translation of the automatic messages ================= */
  const AUTO_SEL=".lc129-m,.lc72-msg.is-auto";
  /* is this text node part of an automatic message (never Kyenzo's own or the person's own words) */
  function autoNode(n){try{const el=n.parentElement;if(!el||el.closest("[data-lc117-keep]"))return false;return!!el.closest(AUTO_SEL)}catch(e){return false}}
  const MTMEM={};
  /* 9.113.0 (1.8): the fixed automatic messages are translated by hand, line by line, in data/i18n/auto/<lang>.json ({name}-style
     placeholders take the person's own words). Those win, on phones and computers; the cache and the translate function are only
     the fallback for a text Kyenzo changed himself. */
  const TPL={};
  const reEsc=t=>String(t).replace(/[.*+?^${}()|[\]\\]/g,"\\$&");
  async function tplLoad(lang){
    if(TPL[lang])return TPL[lang];TPL[lang]=[];
    try{const v=(()=>{try{return CONFIG.assetVersion||CONFIG.version||""}catch(e){return""}})();
      const r=await fetch("data/i18n/auto/"+lang+".json"+(v?"?v="+encodeURIComponent(v):""),{credentials:"omit"});const j=r.ok?await r.json():null;
      TPL[lang]=(j&&Array.isArray(j.lines)?j.lines:[]).filter(x=>Array.isArray(x)&&x[0]&&x[1]).map(x=>{const keys=[];
        const re=new RegExp("^"+reEsc(x[0].trim()).replace(/\\\{(\w+)\\\}/g,(m,k)=>{keys.push(k);return"(.+?)"})+"$");return{re:re,tr:String(x[1]).trim(),keys:keys}})}catch(e){TPL[lang]=[]}
    return TPL[lang];
  }
  /* a filled-in part that is itself a line of the list ({weak}: "missing what their last move threatens") is translated too (9.130.0) */
  function tplApply(L,text){const t=String(text||"").trim(),part=v=>{for(const y of L)if(!y.keys.length&&y.re.test(v))return y.tr;return v};for(const x of L){const m=x.re.exec(t);if(m){let o=x.tr;x.keys.forEach((k,i)=>{o=o.split("{"+k+"}").join(part(m[i+1]))});return o}}return null}
  async function mt(lang,texts){
    const out={};if(!lang||lang==="en")return out;
    try{const L=await tplLoad(lang);if(L.length)texts.forEach(t=>{const o=tplApply(L,t);if(o)out[String(t).trim()]=o});texts=texts.filter(t=>!out[String(t).trim()])}catch(e){}
    if(!texts.length)return out;
    const cache=ls.get(KM,{})||{},mine=cache[lang]||(cache[lang]={});
    let todo=[];texts.forEach(t=>{t=String(t||"").trim();if(!t)return;if(mine[t])out[t]=mine[t];else if(todo.indexOf(t)<0)todo.push(t)});
    if(!todo.length)return out;
    const ep=endpoint();if(!ep)return out;
    const H={"Content-Type":"application/json",apikey:ep.k,Authorization:"Bearer "+ep.k};
    try{const r=await fetch(ep.u+"/rest/v1/rpc/lc146_tr_get",{method:"POST",credentials:"omit",headers:H,body:JSON.stringify({p_lang:lang,p_texts:todo.slice(0,40)})});
      const j=r.ok?await r.json():null;if(j&&j.out)Object.keys(j.out).forEach(t=>{out[t]=mine[t]=j.out[t]})}catch(e){}
    todo=todo.filter(t=>!out[t]&&!MTMEM[lang+"|"+t]);
    if(todo.length){todo.forEach(t=>MTMEM[lang+"|"+t]=1);
      try{const r=await fetch(ep.u+"/functions/v1/translate",{method:"POST",credentials:"omit",headers:H,body:JSON.stringify({lang:lang,texts:todo.slice(0,20)})});
        const j=r.ok?await r.json():null;if(j&&j.out)Object.keys(j.out).forEach(t=>{out[t]=mine[t]=j.out[t]})}catch(e){}}
    const ks=Object.keys(mine);if(ks.length>800)ks.slice(0,ks.length-800).forEach(k=>delete mine[k]);
    ls.set(KM,cache);return out;
  }

  /* ================= 2. free AI, as few taps as possible ================= */
  const PREFIX=[[/^AIza[0-9A-Za-z_-]{20,}$/,"gemini"],[/^gsk_[0-9A-Za-z]{20,}$/,"groq"],[/^sk-or-[0-9A-Za-z-]{20,}$/,"openrouter"],[/^sk-ant-[0-9A-Za-z_-]{20,}$/,"anthropic"],[/^sk-[0-9A-Za-z_-]{20,}$/,"openai"]];
  function provOf(key){key=String(key||"").trim();for(const p of PREFIX)if(p[0].test(key))return p[1];return""}
  const aiOn=()=>{try{return typeof LC92!=="undefined"&&LC92.on()}catch(e){return false}};
  const OPTS={expectedInputs:[{type:"text",languages:["en"]}],expectedOutputs:[{type:"text",languages:["en"]}]};
  async function chromeState(){try{if(typeof LanguageModel==="undefined")return"none";return String(await LanguageModel.availability(OPTS))}catch(e){return"none"}}
  /* the browser already has its model: switch it on by itself (no key, nothing leaves the device) */
  async function autoChrome(){
    if(aiOn())return false;const s=ls.get(KAI,{})||{};if(s.off)return false;
    if(await chromeState()!=="available")return false;
    ls.set(KAI,{prov:"chrome",key:"",model:"Gemini Nano (in Chrome)",at:Date.now(),auto:true});return true;
  }
  async function save(prov,key){
    if(typeof LC92==="undefined")throw new Error("The AI module is missing in this build.");
    const r=await LC92.test({prov:prov,key:prov==="chrome"?"":key,model:""});
    ls.set(KAI,{prov:prov,key:prov==="chrome"?"":key,model:r.model,at:Date.now()});return r;
  }
  let PENDING=null;
  async function quickHTML(){
    const cs=await chromeState(),chrome=cs!=="none"&&cs!=="unavailable";
    return'<div class="lc146-q" data-lc146-q><p>Every review already works without AI. A free AI adds a deeper explanation in plain words, checked against the board. Your key stays on this device.</p>'
      +(chrome?'<div class="lc146-step"><b>'+ic("bolt")+' Fastest: the AI built into your browser</b><p class="small">Free, no key, no account.'+(cs==="available"?"":" Chrome downloads its model once (Wi-Fi).")+'</p><button type="button" class="btn btn-primary" data-lc146-chrome>Turn it on</button></div><p class="lc146-or">or</p>':"")
      +'<div class="lc146-step"><b>'+ic("key")+" A free Google key (1 minute, no card)</b><ol><li>"
      +'<a class="btn '+(chrome?"btn-ghost":"btn-primary")+' btn-sm" href="https://aistudio.google.com/apikey" target="_blank" rel="noopener noreferrer" data-lc146-get>Open Google AI Studio</a> and press “Create API key”.</li>'
      +'<li>Copy the key, come back and tap <button type="button" class="btn btn-primary btn-sm" data-lc146-paste>'+ic("paste")+" Paste my key</button></li></ol>"
      +'<form class="lc146-form" data-lc146-form autocomplete="off"><input class="input" name="k" placeholder="…or paste it here (starts with AIza)" spellcheck="false" autocapitalize="off"><button class="btn btn-ghost btn-sm" type="submit">Save</button></form></div>'
      +'<p class="small muted" data-lc146-st aria-live="polite"></p><p class="small"><a href="#ai-keys" data-close>Other providers (Groq, OpenRouter, Claude, OpenAI)</a></p></div>';
  }
  async function openQuick(btn){
    PENDING=btn||null;const html=await quickHTML();
    try{if(typeof openSheet==="function"){openSheet({title:"✨ Free AI for your reviews",cls:"lc146-sheet",noFocus:true,html:html});return}}catch(e){}
    location.hash="#ai-keys";
  }
  function st(t,bad){const p=Q("[data-lc146-st]");if(p){p.textContent=t;p.classList.toggle("is-bad",!!bad)}}
  async function finish(prov,key){
    st("Testing your AI…");
    try{const r=await save(prov,key);st("Done: "+(r.model||prov)+" is on for this device.");say("Free AI is on for your reviews.","good");
      setTimeout(()=>{try{D.querySelectorAll(".lc146-sheet [data-close], .sheet-wrap.lc146-sheet [data-close]").forEach(b=>b.click())}catch(e){}
        const b=PENDING;PENDING=null;if(b&&b.isConnected)b.click();},700)}
    catch(e){st(String(e&&e.message||e).slice(0,240),true)}
  }
  function aiButton(d,o){try{return typeof LC92!=="undefined"&&LC92.block?LC92.block(d,o).replace(/✨ Deeper with (your AI|AI \(free key\))/,"✨ Explain it like a coach"+(aiOn()?"":" (free AI)")):""}catch(e){return""}}
  async function onClick(e){
    const t=e.target;if(!t||!t.closest)return;
    const ex=t.closest('[data-lc92="explain"]');
    if(ex&&!aiOn()){e.preventDefault();e.stopPropagation();if(e.stopImmediatePropagation)e.stopImmediatePropagation();
      if(await autoChrome()){ex.click();return}openQuick(ex);return}
    if(t.closest("[data-lc146-chrome]")){e.preventDefault();finish("chrome","");return}
    if(t.closest("[data-lc146-paste]")){e.preventDefault();let k="";
      try{k=String(await navigator.clipboard.readText()||"").trim()}catch(x){k=""}
      if(!k){st("Your browser did not let me read the clipboard. Paste the key in the box below.",true);const i=Q("[data-lc146-form] input");if(i)i.focus();return}
      const p=provOf(k);if(!p){st("That does not look like an AI key. A Google key starts with AIza.",true);return}finish(p,k);return}
    if(t.closest("[data-lc146-quick]")){e.preventDefault();openQuick(null);return}
  }
  function onSubmit(e){const f=e.target;if(!f||!f.matches||!f.matches("[data-lc146-form]"))return;e.preventDefault();
    const k=String((f.querySelector("input")||{}).value||"").trim(),p=provOf(k);if(!p){st("That does not look like an AI key. A Google key starts with AIza.",true);return}finish(p,k)}
  /* #ai-keys: the 2-tap way on top of the full page */
  function afterRender(){
    try{if(String(location.hash).replace(/^#/,"").split(/[?&]/)[0]!=="ai-keys"||aiOn())return;const pg=Q("[data-lc92-page] header");if(!pg||Q("[data-lc146-top]"))return;
      const d=D.createElement("div");d.setAttribute("data-lc146-top","");d.className="lc146-top";d.innerHTML='<b>✨ The fastest way: free, in two taps</b><button type="button" class="btn btn-primary btn-sm" data-lc146-quick>Set up free AI</button>';pg.appendChild(d)}catch(e){}
  }
  function css(){
    if(!D||Q("#lc146-css"))return;const s=D.createElement("style");s.id="lc146-css";
    s.textContent=".lc146-q p{margin:0 0 8px}.lc146-step{border:1px solid #334155;border-radius:12px;padding:10px 12px;background:#0f172a;margin:0 0 8px}.lc146-step ol{margin:6px 0;padding-left:18px;display:grid;gap:8px}"
      +".lc146-or{text-align:center;color:#94a3b8;font-size:12px;margin:4px 0!important}.lc146-form{display:flex;gap:6px;flex-wrap:wrap}.lc146-form .input{flex:1 1 180px;min-width:0;min-height:44px}"
      +"[data-lc146-st].is-bad{color:#fca5a5}.lc146-top{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;margin-top:10px;padding:10px 12px;border:1px solid #38bdf8;border-radius:12px;background:rgba(56,189,248,.08)}"
      +"@media (pointer:coarse){.lc146-q .btn{min-height:44px}}";
    D.head.appendChild(s);
  }
  function init(){
    try{css();D.addEventListener("click",onClick,true);D.addEventListener("submit",onSubmit,true);setTimeout(()=>{autoChrome().catch(()=>{})},4000)}catch(e){console.error("lc146",e)}
  }
  return{init:init,afterRender:afterRender,version:VERSION,mt:mt,autoNode:autoNode,aiButton:aiButton,openQuick:openQuick,provOf:provOf,
    _t:{tplLoad:tplLoad,tplApply:tplApply,TPL:TPL,chromeState:chromeState,autoChrome:autoChrome,save:save,quickHTML:quickHTML,PREFIX:PREFIX}};
})();
/*@@end lc146*/
