/*@@module lc117*/
const LC117=(()=>{
  "use strict";
  /* LC117 (build 9.87.0): Turkish (tr) next to English.
     The app is written in English (every module builds its own HTML), so Turkish is a layer on top of the page, not a rewrite:
       1. A dictionary data/i18n/tr.json (hand-written: navigation, buttons, labels, coach steps, the review, tokens, the new pages).
          Keys are the English text with every number replaced by "#"; a Turkish value takes the numbers in order ("#") or by
          position ("#1", "#2") when Turkish needs another word order. Exact text first, then the number template, then a few
          rules (weekday / month dates). Text nodes and the placeholder / title / aria-label attributes are translated in place;
          the English original stays on the node, so switching back to English restores the page without a reload.
       2. What the dictionary does not cover (long lesson texts, course content) is translated on the device by the browser's own
          Translator (Chrome's built-in translation model, no server, no cost) when it exists; otherwise it stays English.
          Course content itself (content.json) is never changed.
       3. The AI coach (LC92, the player's own key) is told to answer in Turkish.
     The choice is kept on the device (localStorage lc117-lang) and on the member's profile (App.profile.lang and the database:
     lc117_lang_set / lc117_lang_get, sql/20261203100000_lc117_lc119_lc121_r2.sql), so it follows the member to another device.
     Switcher: Account menu > "Language / Dil" (#language), ?lang=tr / ?lang=en in any app address, and a one-time offer for a
     browser set to Turkish. English stays the default. Never touches chess notation, inputs, the board or the Creator Studio. */
  const VERSION="9.113.0";
  const KEY="lc117-lang",DKEY="lc117-dict-",MTKEY="lc117-mt",ASKED="lc117-asked";
  /* 9.95.0: [code, own name, English name, the code of Chrome's on-device translator (null = not offered there), right to left].
     tr has the full hand-written dictionary; the others a core one (menus, main buttons, Kids and Calm mode); the rest of the app is
     translated on the device by Chrome's Translator API where it exists (Chrome on a computer, the languages it supports), else English. */
  const LANGS=[["en","English","English",null,0],["nl","Nederlands","Dutch","nl",0],["fr","Français","French","fr",0],["de","Deutsch","German","de",0],
    ["es","Español","Spanish","es",0],["pt","Português","Portuguese","pt",0],["pl","Polski","Polish","pl",0],["hu","Magyar","Hungarian","hu",0],["hr","Hrvatski","Croatian","hr",0],["nb","Norsk","Norwegian","no",0],
    ["ru","Русский","Russian","ru",0],["uk","Українська","Ukrainian","uk",0],["ka","ქართული","Georgian",null,0],["hy","Հայերեն","Armenian",null,0],
    ["kk","Қазақша","Kazakh",null,0],["az","Azərbaycanca","Azerbaijani",null,0],["he","עברית","Hebrew","he",1],["hi","हिन्दी","Hindi (India)","hi",0],
    ["fil","Filipino","Filipino / Tagalog",null,0],["tr","Türkçe","Turkish","tr",0]];
  const L=l=>LANGS.find(x=>x[0]===l)||LANGS[0];
  const D=document,Q=(s,r)=>(r||D).querySelector(s);
  const rd=(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}};
  const wr=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
  const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const ROUTE="language";
  let lang="en",dict=null,mo=null,pend=new Set(),raf=0,writing=false,mtApi=null,mtTried=false,mtQ=[],mtBusy=false;
  const mtCache=rd(MTKEY,{})||{};

  /* ---------- pure helpers (tested in tests/lc117_unit.test.js) ---------- */
  const NUM=/\d+(?:[.,]\d+)?/g;
  function keyOf(s){const nums=[];const k=String(s).replace(NUM,m=>{nums.push(m);return"#"});return{k:k,nums:nums}}
  function fill(v,nums){
    if(/#\d/.test(v))return v.replace(/#(\d)/g,(m,i)=>nums[+i-1]!=null?nums[+i-1]:m);
    let i=0;return v.replace(/#/g,()=>nums[i]!=null?nums[i++]:"#");
  }
  const DAYS={Mon:"Pzt",Tue:"Sal",Wed:"Çar",Thu:"Per",Fri:"Cum",Sat:"Cmt",Sun:"Paz"};
  const MON={Jan:"Oca",Feb:"Şub",Mar:"Mar",Apr:"Nis",May:"May",Jun:"Haz",Jul:"Tem",Aug:"Ağu",Sep:"Eyl",Oct:"Eki",Nov:"Kas",Dec:"Ara",
    January:"Ocak",February:"Şubat",March:"Mart",April:"Nisan",June:"Haziran",July:"Temmuz",August:"Ağustos",September:"Eylül",October:"Ekim",November:"Kasım",December:"Aralık"};
  const RULES=[
    [/^(Mon|Tue|Wed|Thu|Fri|Sat|Sun) (\d+) ([A-Z][a-z]{2}) (\d{4}): no activity$/,m=>DAYS[m[1]]+" "+m[2]+" "+(MON[m[3]]||m[3])+" "+m[4]+": aktivite yok"],
    [/^(Mon|Tue|Wed|Thu|Fri|Sat|Sun) (\d+) ([A-Z][a-z]{2}) (\d{4}): (.+)$/,m=>DAYS[m[1]]+" "+m[2]+" "+(MON[m[3]]||m[3])+" "+m[4]+": "+tr1(m[5])],
    [/^(\d+) ([A-Z][a-z]{2,8})( \d{4})?$/,m=>MON[m[2]]?m[1]+" "+MON[m[2]]+(m[3]||""):null],
    [/^([A-Z][a-z]{2,8}) (\d{4})$/,m=>MON[m[1]]?MON[m[1]]+" "+m[2]:null],
    [/^(\d+) (days?|hours?|minutes?|games?|moves?|lines?|positions?|puzzles?|tokens?|chapters?) (left|ago)$/,m=>m[1]+" "+({day:"gün",days:"gün",hour:"saat",hours:"saat",minute:"dakika",minutes:"dakika",game:"oyun",games:"oyun",move:"hamle",moves:"hamle",line:"varyant",lines:"varyant",position:"pozisyon",positions:"pozisyon",puzzle:"bulmaca",puzzles:"bulmaca",token:"jeton",tokens:"jeton",chapter:"bölüm",chapters:"bölüm"})[m[2]]+" "+(m[3]==="left"?"kaldı":"önce")]
  ];
  /* one string -> Turkish, or null when nothing fits */
  function tr1(s,d){
    d=d||dict;if(!d||!s)return null;
    if(Object.prototype.hasOwnProperty.call(d,s))return d[s];
    const t=keyOf(s);if(t.nums.length&&Object.prototype.hasOwnProperty.call(d,t.k))return fill(d[t.k],t.nums);
    /* a trailing colon or full stop the dictionary does not have */
    const m=/^(.*?)([.:!?…]+)$/.exec(s);if(m&&m[1]){const a=tr1(m[1],d);if(a!=null)return a+m[2]}
    if(lang==="tr"||lang==="en")for(const r of RULES){   /* the date rules are Turkish */ const x=r[0].exec(s);if(x){const v=r[1](x);if(v)return v}}
    return null;
  }
  /* a text node's value: keep the spaces around it */
  function trText(v,d){
    const raw=String(v||"");const m=/^(\s*)([\s\S]*?)(\s*)$/.exec(raw);const core=m[2];
    if(!core||!/[A-Za-z]/.test(core))return null;
    const one=core.replace(/\s+/g," ");
    const out=tr1(one,d);return out==null?null:m[1]+out+m[3];
  }
  /* is it worth sending to the on-device translator: a sentence, not notation, a name or a number */
  function mtWorthy(s){
    s=String(s||"").trim();if(s.length<14||s.length>900)return false;
    if((s.match(/[A-Za-z]+/g)||[]).length<3)return false;
    if(/^[\s\d.,:;+\-–—#=xO!?()\/KQRBNa-h1-8]+$/.test(s))return false;
    if(/https?:\/\/|@\w|\{|\}|<|>/.test(s))return false;
    return true;
  }

  /* ---------- the dictionary ---------- */
  function cached(l){const c=rd(DKEY+l,null);return c&&c.v===VERSION&&c.d?c.d:null}
  async function loadDict(l){
    if(l==="en")return null;
    const c=cached(l);if(c)return c;
    try{
      const r=await fetch("/data/i18n/"+l+".json?v="+VERSION,{cache:"no-cache"});
      if(!r.ok)throw new Error("HTTP "+r.status);
      const d=await r.json();
      if(d&&typeof d==="object"){wr(DKEY+l,{v:VERSION,d:d});return d}
    }catch(e){console.error("lc117: the "+l+" dictionary could not load",e)}
    return rd(DKEY+l,{}).d||null;
  }

  /* ---------- the page ---------- */
  const SKIP_TAG=/^(SCRIPT|STYLE|TEXTAREA|CODE|PRE|NOSCRIPT|SVG|CANVAS|OPTION)$/;
  function skipEl(el){
    for(let e=el;e&&e!==D.body;e=e.parentElement){
      if(SKIP_TAG.test(e.tagName))return true;
      if(e.isContentEditable)return true;
      if(e.hasAttribute&&(e.hasAttribute("data-lc117-skip")||e.hasAttribute("data-lc117-keep")))return true;
      const c=e.classList;
      if(c&&(c.contains("notation-322f9")||c.contains("mv")||c.contains("gm36-mv")||c.contains("cp-line")||c.contains("lc117-keep")||e.id==="lc31-root"||e.id==="lc49-float"))return true;
    }
    return false;
  }
  function doText(n){
    const v=n.nodeValue;
    if(n.__lcTr!==undefined&&v===n.__lcTr)return;                   /* our own translation, unchanged */
    n.__lcEn=v;                                                      /* new English text from the app */
    if(lang==="en"){n.__lcTr=undefined;return}
    const out=trText(v);
    if(out!=null&&out!==v){n.__lcTr=out;writing=true;n.nodeValue=out;writing=false;return}
    n.__lcTr=undefined;
    const core=String(v).replace(/\s+/g," ").trim();
    if(mtCache[core]){const o=v.replace(core.length&&v.indexOf(core)>=0?core:v.trim(),mtCache[core]);n.__lcTr=o;writing=true;n.nodeValue=o;writing=false;return}
    if(mtWorthy(core))mtPush(n,core);
  }
  const ATTRS=["placeholder","title","aria-label"];
  function doAttrs(el){
    if(!el.getAttribute)return;
    for(const a of ATTRS){
      const v=el.getAttribute(a);if(v==null)continue;
      const st=el.__lcA||(el.__lcA={});
      if(st[a]&&v===st[a].tr)continue;
      st[a]={en:v,tr:undefined};
      if(lang==="en")continue;
      const out=tr1(String(v).trim());
      if(out!=null&&out!==v){st[a].tr=out;writing=true;el.setAttribute(a,out);writing=false}
    }
  }
  function walk(root){
    if(!root)return;
    if(root.nodeType===3){if(root.parentElement&&!skipEl(root.parentElement))doText(root);return}
    if(root.nodeType!==1||skipEl(root))return;
    doAttrs(root);
    root.querySelectorAll&&root.querySelectorAll("[placeholder],[title],[aria-label]").forEach(e=>{if(!skipEl(e))doAttrs(e)});
    const w=D.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode:n=>n.parentElement&&!skipEl(n.parentElement)?1:2});
    let n;while((n=w.nextNode()))doText(n);
  }
  /* back to English: every node we changed gets its English text back */
  function restore(root){
    const w=D.createTreeWalker(root||D.body,NodeFilter.SHOW_TEXT);let n;
    writing=true;
    while((n=w.nextNode())){if(n.__lcTr!==undefined&&n.nodeValue===n.__lcTr&&n.__lcEn!=null)n.nodeValue=n.__lcEn;n.__lcTr=undefined}
    (root||D.body).querySelectorAll("[placeholder],[title],[aria-label]").forEach(e=>{const st=e.__lcA;if(!st)return;for(const a in st){if(st[a].tr!==undefined&&e.getAttribute(a)===st[a].tr)e.setAttribute(a,st[a].en);st[a].tr=undefined}});
    writing=false;
  }
  function flush(){
    raf=0;const list=[...pend];pend.clear();
    for(const n of list){try{if(n.isConnected)walk(n)}catch(e){}}
  }
  function queue(n){pend.add(n);if(!raf)raf=requestAnimationFrame(flush)}
  function observe(){
    if(mo)return;
    mo=new MutationObserver(recs=>{
      if(writing||lang==="en")return;
      for(const r of recs){
        if(r.type==="characterData")queue(r.target);
        else if(r.type==="attributes")queue(r.target);
        else r.addedNodes.forEach(x=>queue(x));
      }
    });
    mo.observe(D.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:ATTRS});
  }

  /* ---------- on-device translator for what the dictionary does not cover ---------- */
  async function mtReady(){
    if(mtApi||mtTried)return mtApi;mtTried=true;
    try{
      const T=window.Translator;if(!T||typeof T.create!=="function")return null;
      const tl=L(lang)[3];if(!tl)return null;
      const av=await T.availability({sourceLanguage:"en",targetLanguage:tl});
      if(av==="unavailable"||av==="no")return null;
      mtApi=await T.create({sourceLanguage:"en",targetLanguage:tl});
    }catch(e){mtApi=null}
    return mtApi;
  }
  function mtPush(n,core){mtQ.push([n,core]);if(!mtBusy)mtRun()}
  async function mtRun(){
    mtBusy=true;
    try{
      /* 9.113.0: the lines of AUTOMATIC DM messages go to LC146 first on every device: its hand-made translations win, then the
         shared cache / the translate function. Only what is left goes to the on-device translator. */
      if(typeof LC146!=="undefined"&&LC146.mt){
        const qa=[],rest=[];mtQ.splice(0).forEach(x=>{if(x[0].isConnected&&LC146.autoNode(x[0]))qa.push(x);else rest.push(x)});mtQ.push.apply(mtQ,rest);
        if(qa.length){const map=await LC146.mt(lang,qa.map(x=>x[1]));
          qa.forEach(([n,core])=>{const out=map[core];if(!out)return;
            if(n.isConnected&&String(n.nodeValue).replace(/\s+/g," ").trim()===core){const v=n.nodeValue,o=v.replace(v.trim(),out);n.__lcTr=o;writing=true;n.nodeValue=o;writing=false}})}
      }
      const api=await mtReady();
      if(!api){const keep=mtQ.filter(x=>x[0].isConnected&&typeof LC146!=="undefined"&&LC146.autoNode&&LC146.autoNode(x[0]));mtQ.length=0;   /* lines that came in meanwhile: their own round */
        if(keep.length){mtQ.push.apply(mtQ,keep);setTimeout(()=>{if(!mtBusy)mtRun()},50)}return}
      let saved=0;
      while(mtQ.length&&lang!=="en"){
        const [n,core]=mtQ.shift();
        if(!n.isConnected||n.__lcEn==null||String(n.nodeValue).replace(/\s+/g," ").trim()!==core)continue;
        let out=mtCache[core];
        if(!out){try{out=String(await api.translate(core)||"")}catch(e){out=""}if(out){mtCache[core]=out;saved++}}
        if(out&&n.isConnected&&String(n.nodeValue).replace(/\s+/g," ").trim()===core){const v=n.nodeValue,o=v.replace(v.trim(),out);n.__lcTr=o;writing=true;n.nodeValue=o;writing=false}
      }
      if(saved){const keys=Object.keys(mtCache);if(keys.length>2500)keys.slice(0,keys.length-2500).forEach(k=>delete mtCache[k]);wr(MTKEY,mtCache)}
    }finally{mtBusy=false}
  }

  /* ---------- choosing a language ---------- */
  const valid=l=>LANGS.some(x=>x[0]===l);
  function current(){return lang}
  async function apply(l,why){
    if(!valid(l))l="en";
    const was=lang;lang=l;
    try{D.documentElement.setAttribute("lang",l);D.documentElement.setAttribute("dir",L(l)[4]?"rtl":"ltr")}catch(e){}
    if(l==="en"){if(was!=="en")restore();return}
    if(was!=="en"&&was!==l)restore();
    dict=await loadDict(l);
    if(!dict){lang=was;D.documentElement.setAttribute("lang",was);D.documentElement.setAttribute("dir",L(was)[4]?"rtl":"ltr");try{toast("The "+L(l)[2]+" texts could not load. Check your connection and try again.","bad")}catch(e){}return}
    mtTried=false;mtApi=null;
    observe();walk(D.body);
  }
  async function set(l,opts){
    opts=opts||{};if(!valid(l))return;
    wr(KEY,{l:l,at:Date.now()});
    try{App.profile=App.profile||{};App.profile.lang=l;App.save()}catch(e){}
    await apply(l,"set");
    if(!opts.quiet){try{toast(l==="tr"?"Dil: Türkçe. İstediğin zaman Hesap menüsünden değiştirebilirsin.":(tr1("Language")||"Language")+": "+L(l)[1]+".","good")}catch(e){}}
    if(!opts.noServer)saveServer(l);
    try{if(typeof Nav5!=="undefined"&&Nav5.render)Nav5.render(String(location.hash||"").replace(/^#/,""))}catch(e){}
  }
  async function saveServer(l){
    try{if(typeof LC30==="undefined")return;await LC30.authed("lc117_lang_set",{p_lang:l})}catch(e){}
  }
  async function fromServer(){
    try{
      if(typeof LC30==="undefined")return;
      const r=await LC30.authed("lc117_lang_get",{});
      if(!r||!r.ok||!valid(r.lang))return;
      const mine=rd(KEY,null),at=r.at?Date.parse(r.at):0;
      if(!mine||(at&&at>(+mine.at||0)+1000)){if(r.lang!==lang){wr(KEY,{l:r.lang,at:at||Date.now()});await apply(r.lang,"server")}}
      else if(mine&&mine.l&&mine.l!==r.lang)saveServer(mine.l);
    }catch(e){}
  }

  /* ---------- the page #language and the menu row ---------- */
  function pageHTML(){
    const mt=!!(window.Translator&&typeof window.Translator.create==="function");
    return '<section class="section lc117" data-lc117-keep><header class="page-head"><h1>Language</h1><p class="muted">English is the default.</p></header>'
      +'<div class="lc117-list" role="radiogroup" aria-label="Language">'+LANGS.map(x=>'<button type="button" class="lc117-opt'+(x[0]===lang?" is-on":"")+'" role="radio" aria-checked="'+(x[0]===lang)+'" data-lc117-set="'+x[0]+'" lang="'+x[0]+'"'+(x[4]?' dir="rtl"':"")+'><b>'+E(x[1])+'</b><small>'+E(x[2])+"</small></button>").join("")+"</div>"
      +'<div class="panel pad lc117-note"><p><b>What is translated</b>: Türkçe covers the whole app. The other languages cover the menus, the main buttons, Kids mode and Calm mode. '
      +(mt?'On this device the rest is translated by your browser’s own translator (no server, no cost) for '+LANGS.filter(x=>x[3]&&x[0]!=="en").map(x=>x[1]).join(", ")+'.':'On a computer with Chrome the rest can be translated by the browser’s own translator; on this device the rest stays in English.')
      +' Chess moves (e4, Nf3) and the MSPC words stay as they are. The AI coach (with your own key) answers in your language.</p>'
      +'<p class="muted small">Your choice is saved on this device and, when you are signed in, on your account.</p></div></section>';
  }
  function mount(view){
    view.innerHTML=pageHTML();
    const on=e=>{const b=e.target.closest&&e.target.closest("[data-lc117-set]");if(!b)return;e.preventDefault();set(b.getAttribute("data-lc117-set")).then(()=>{try{view.innerHTML=pageHTML()}catch(x){}})};
    view.addEventListener("click",on);
    return()=>view.removeEventListener("click",on);
  }
  function css(){
    if(Q("#lc117-css"))return;const s=D.createElement("style");s.id="lc117-css";
    s.textContent=".lc117-list{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px;margin:12px 0}html[dir=rtl] .board-b72b1,html[dir=rtl] .k-board,html[dir=rtl] [data-kb],html[dir=rtl] .chessboard-63f37,html[dir=rtl] svg{direction:ltr}.lc117-opt{display:grid;gap:2px;text-align:left;min-height:64px;padding:12px 14px;border-radius:12px;border:1px solid #334155;background:#1e293b;color:#e2e8f0}.lc117-opt.is-on{border-color:#38bdf8;box-shadow:0 0 0 2px rgba(56,189,248,.25)}.lc117-opt small{color:#94a3b8}.lc117-note p{margin:0 0 8px}.lc117-offer{position:fixed;left:50%;bottom:14px;transform:translateX(-50%);z-index:95;width:min(92vw,420px);display:flex;gap:8px;align-items:center;padding:10px 12px;border-radius:14px;background:#1e293b;border:1px solid #38bdf8;box-shadow:0 10px 30px rgba(0,0,0,.45);color:#e2e8f0;font-size:14px}.lc117-offer span{flex:1}.lc117-offer button{min-height:44px}";
    D.head.appendChild(s);
  }
  /* a browser in Turkish that never chose: one small offer, never a pop-up over a sheet */
  function offer(){
    try{
      if(rd(KEY,null)||rd(ASKED,0))return;
      const nav=String((navigator.languages&&navigator.languages[0])||navigator.language||"").toLowerCase();
      const code=(nav.split("-")[0]==="no"||nav.split("-")[0]==="nn")?"nb":nav.indexOf("tl")===0?"fil":nav.split("-")[0];
      if(code==="en"||!valid(code))return;
      wr(ASKED,Date.now());
      const b=D.createElement("div");b.className="lc117-offer";b.setAttribute("data-lc117-keep","");b.setAttribute("role","dialog");b.setAttribute("aria-label","Language");
      b.innerHTML=(code==="tr"?'<span>Uygulamayı Türkçe kullanmak ister misin?</span>':'<span>'+E(L(code)[1])+'?</span>')+'<button type="button" class="btn btn-primary btn-sm" data-lc117-offer="'+code+'" lang="'+code+'">'+E(L(code)[1])+'</button><button type="button" class="btn btn-ghost btn-sm" data-lc117-offer="en">English</button>';
      D.body.appendChild(b);
      b.addEventListener("click",e=>{const x=e.target.closest("[data-lc117-offer]");if(!x)return;const l=x.getAttribute("data-lc117-offer");b.remove();set(l,{quiet:l==="en"})});
      setTimeout(()=>{try{b.remove()}catch(e){}},30000);
    }catch(e){}
  }
  /* the AI coach answers in the chosen language */
  function wrapAI(){
    try{
      if(typeof LC92==="undefined"||!LC92.complete||LC92.complete.__lc117)return;
      const o=LC92.complete;
      const w=function(cfg,sys,user,opts){if(lang!=="en")sys=String(sys||"")+"\n\nLanguage: answer in "+L(lang)[2]+" ("+L(lang)[1]+"). Keep chess notation (e4, Nf3, Bxh7+) and the words MSPC, Move, Specifics, Priorities, Calculation as they are.";return o.call(this,cfg,sys,user,opts)};
      w.__lc117=true;LC92.complete=w;
    }catch(e){}
  }
  function init(){
    try{
      css();
      if(typeof MOUNT!=="undefined"){MOUNT[ROUTE]=mount;try{DOC_TITLES[ROUTE]="Language";ROUTE_TITLES[ROUTE]="the language page"}catch(e){}}
      try{const lv=LC26.levels,o=lv.minLevel;if(lv&&!lv.__lc117){lv.__lc117=1;lv.minLevel=r=>r===ROUTE?1:o(r)}}catch(e){}
      try{if(typeof PM_ITEMS!=="undefined"&&!PM_ITEMS.some(x=>x[0]==="#"+ROUTE)){const i=PM_ITEMS.findIndex(x=>x[0]==="#upgrades");PM_ITEMS.splice(i>=0?i+1:PM_ITEMS.length,0,["#"+ROUTE,"language","Language"])}}catch(e){}
      wrapAI();
      /* ?lang=tr in the address wins, then the saved choice, then the profile */
      let want=null;
      try{const u=new URL(location.href),q=(u.searchParams.get("lang")||"").toLowerCase();if(valid(q)){want=q;u.searchParams.delete("lang");history.replaceState(null,"",u.pathname+(u.search||"")+u.hash);wr(KEY,{l:q,at:Date.now()})}}catch(e){}
      if(!want){const s=rd(KEY,null);if(s&&valid(s.l))want=s.l}
      if(!want){try{const p=App.profile&&App.profile.lang;if(valid(p))want=p}catch(e){}}
      if(want&&want!=="en")apply(want,"boot");else lang="en";
      if(want&&rd(KEY,null))setTimeout(()=>saveServer(want),4000);
      window.addEventListener("lc39-signed-in",()=>{setTimeout(fromServer,800)});
      setTimeout(fromServer,6000);
      setTimeout(offer,3500);
      D.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("[data-lc117-set]");if(b&&!Q("#view .lc117")){e.preventDefault();set(b.getAttribute("data-lc117-set"))}},true);
    }catch(e){console.error("lc117",e)}
  }
  function afterRender(){try{wrapAI();if(lang!=="en"&&dict){walk(D.body)}}catch(e){}}
  return{init:init,afterRender:afterRender,mount:mount,set:set,current:current,lang:current,langs:()=>LANGS.map(x=>x.slice()),t:s=>lang==="en"?s:(tr1(s)||s),version:VERSION,
    _t:{keyOf:keyOf,fill:fill,tr1:tr1,trText:trText,mtWorthy:mtWorthy,walk:walk,restore:restore,apply:apply,useDict:d=>{dict=d},RULES:RULES}};
})();
/*@@end lc117*/
