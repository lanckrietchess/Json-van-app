/*@@module lc189*/
const LC189=(()=>{
  "use strict";
  /* LC189 (9.135.0, asked by Kyenzo on 26 Dec 2026: "de app rustiger en luxueuzer, doe dit nu direct"): the calm layer over every page. Nothing is taken away;
     it decides what stands in front.
       one look      one accent colour, thin lines instead of blue outlines, lighter titles, one filled button per screen, no pulsing rings, no bar with your level
       one start     on Openings, Middlegame and Endgame: the button that starts, then the chapters as a short list (a tap opens one, ▶ trains it), and everything
                     else as quiet rows under "More" (rows())
       one guide     the banner that stood on top of every page only shows on the start page, as one line; a purchase that waits and "keep this review" still show
                     everywhere (LC88)
       one page      the start page is today's session (LC188), then "More for today" folded, then the community; Account is a list of rows
       letters       Account > Letter size: normal, large, extra large (phones). Boards: a few to earn (LOOKS), the snow board for who joined the giveaway.
     Wrapped blocks keep their own code and handlers: they are only moved into a <details>. ?lc189=0 shows the old arrangement for one tab.
     Suites: python tests/run.py r9138, node tests/lc188_unit.test.js. */
  const VERSION="9.135.0",K="lc189",W=typeof window!=="undefined"?window:{},D=typeof document!=="undefined"?document:null;
  const Q=(s,r)=>(r||D).querySelector(s),QA=(s,r)=>Array.from((r||D).querySelectorAll(s));
  const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const ls={get(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
  const st=()=>ls.get(K,{})||{},put=o=>ls.set(K,Object.assign(st(),o));
  const route=()=>String(location.hash||"").replace(/^#/,"").split(/[?&\/]/)[0].toLowerCase()||"home";
  const off=()=>{try{return /[?&]lc189=0/.test(location.search)||ls.get("lc189-off",0)===1}catch(e){return false}};
  const OPEN=new Set();

  /* ================= rows: a block becomes one quiet line that opens ================= */
  function fold(el,t,s,key){
    if(!el||el.closest("details.lc189-f"))return null;const d=D.createElement("details");d.className="lc189-f";d.setAttribute("data-lc189-f",key);d.open=OPEN.has(key);
    d.innerHTML='<summary><span><b>'+E(t)+"</b>"+(s?"<small>"+E(s)+"</small>":"")+'</span></summary><div class="lc189-fb"></div>';el.parentNode.insertBefore(d,el);d.lastElementChild.appendChild(el);
    d.addEventListener("toggle",()=>{if(d.open)OPEN.add(key);else OPEN.delete(key)});return d;
  }
  /* rows that belong together, in their own order, under one small title */
  function group(host,key,title,after){
    let g=Q('[data-lc189-g="'+key+'"]',host);if(!g){g=D.createElement("section");g.className="lc189-g";g.setAttribute("data-lc189-g",key);if(title)g.innerHTML='<h2 class="lc189-gt">'+E(title)+"</h2>";if(after&&after.parentNode)after.parentNode.insertBefore(g,after.nextSibling);else host.appendChild(g)}return g;
  }
  function rows(host,g,L){L.forEach(x=>{const el=Q(x[0],host)||(x[4]&&Q(x[0],x[4]));if(!el||el.closest("details.lc189-f")||el.closest("[data-lc189-g]"))return;if(!String(el.textContent||"").trim())return;const d=fold(el,typeof x[1]==="function"?x[1](el):x[1],typeof x[2]==="function"?x[2](el):x[2],x[3]);if(d)g.appendChild(d)})}

  /* ================= the pages ================= */
  const busy=root=>!!Q(".back-bar",root);
  function theory(v,r){
    const root=Q("#theory-root",v);if(!root)return;D.documentElement.classList.toggle("lc189-in",busy(root));if(busy(root))return;
    if(r==="openings"){
      const body=Q("#op-body",root),chips=body&&body.previousElementSibling;if(!body)return;
      const pick=group(root,"white","",null);if(chips&&pick.nextElementSibling!==chips&&chips.parentNode)chips.parentNode.insertBefore(pick,chips);
      rows(root,pick,[["[data-lc104]","Your openings",()=>{try{const c=LC104.choice();return(c==="both"?"Colle and Vienna":LC104.label(c).replace(/^.*· /,""))+", Caro-Kann, "+LC104.label(LC104.black())}catch(e){return""}},"white"]]);
      const g=group(root,"more","More",body);
      rows(root,g,[["[data-lc124]","Free line of the day","A new one every day, up to Advanced","free"],["#lc67-mspc","MSPC in your openings","What to ask yourself on every move of a line","mspc"],[".v9-hero","About this course","","hero"],["#metrics-openings","My numbers","Accuracy, streak and rank","nums"]]);
      QA(".ch37.lv39-card",body).forEach(c=>chapter(c,Q(".ch37-h",c),c.getAttribute("data-lv-card")));
      const b=Q(".btn-row",body);if(b&&!b.hasAttribute("data-lc189")){b.setAttribute("data-lc189","1");b.classList.add("lc189-quiet")}
    }else{
      const last=QA(".rm-chap",root).pop()||Q(".cta-strip",root);const g=group(root,"more","More",last);
      const mg=r==="middlegame";
      rows(root,g,[["[data-lc108-card]",mg?"Middlegame Lab":"Endgame Lab",mg?"Sacrifices, and a plan for every pawn structure":"Every rule of my endgame book, with positions","lab"],["[data-lc105-card]","For your openings","The lessons your own openings lead to","mine"],[".lc100-card[data-lc100-phase]","From my own games",mg?"Middlegames I solved, and some I did not":"Endgames I solved, and some I did not","kg",v],[".rm-shuffle","Mixed positions","Every open chapter, scored for your rank","mix"],["#egcat-"+r+"-more","More positions",el=>{const n=QA(".rows>*",el).length;return n?n+" positions without a chapter of their own":""},"loose"],["#metrics-"+r,"My numbers","Accuracy, streak and rank","nums"]]);
      QA(".rm-chap",root).forEach(c=>chapter(c,Q(".rm-head",c),c.id));
    }
  }
  /* a chapter: the title opens it, the round button trains it */
  function chapter(c,h,key){
    if(!h||c.hasAttribute("data-lc189-ch"))return;c.setAttribute("data-lc189-ch",key||"");const on=OPEN.has("ch:"+key);c.classList.toggle("lc189-open",on);
    h.setAttribute("role","button");h.setAttribute("tabindex","0");h.setAttribute("aria-expanded",String(on));
  }
  function toggle(c){const k="ch:"+c.getAttribute("data-lc189-ch"),on=!c.classList.contains("lc189-open");c.classList.toggle("lc189-open",on);if(on)OPEN.add(k);else OPEN.delete(k);const h=Q('[aria-expanded]',c);if(h)h.setAttribute("aria-expanded",String(on))}
  function trim(v){
    const grid=Q(".an-grid",v);if(!grid)return;const g=group(v,"trim","More",grid);
    rows(v,g,[[":scope>.lc100-card[data-lc100-gemcard]","My best games","Brilliant moves and biggest upsets, from 304 to 2105","gems"],[":scope>#lc73-pga","Send a game to me","I review it myself","pga"]]);
    const c=Q("#coach",v),vb=c&&Q("[data-lc79-tone-sel]",c);if(vb&&!vb.closest("details.lc189-f"))fold(vb,"Coach voice","How direct the coach talks to you","voice");
  }
  /* the start page: the promos become one line, below today; the guide too */
  function home(v){
    const card=Q(":scope>[data-lc188-card]",v),p=Q(":scope>[data-lc155-cards]",v),b=Q(":scope>#lc88",v),mem=Q(":scope>[data-lc151-note]",v);
    if(!card)return;let at=card;[b,p].forEach(x=>{if(x){if(at.nextElementSibling!==x)v.insertBefore(x,at.nextSibling);at=x}});
    const t=Q("[data-lc153-today]",v);if(t&&!t.hasAttribute("data-lc189")){t.setAttribute("data-lc189","1");const k=Q(".lc153-k",t);if(k)k.textContent="More for today";
      if(ls.get("lc153-today-min",null)===null){t.classList.add("is-min");const m=Q("[data-lc153-todaymin]",t);if(m){m.textContent="Show";m.setAttribute("aria-expanded","false")}}}
  }
  /* the trainer: the board first. One line about it, the +400 puzzle becomes a row under it */
  function think(v){
    const box=Q(":scope>.lc95",v);if(!box)return;const p=Q(".lc95-hd p.muted",box);
    if(p&&!p.hasAttribute("data-lc189")){p.setAttribute("data-lc189","1");p.innerHTML='From my own games, checked by Stockfish. New here? <a href="#learn-mspc">Learn MSPC first</a>'}
    const g=group(v,"think","More",box);rows(v,g,[[":scope>[data-lc64-rankbar]","A puzzle above your level","From Lichess, about 400 points above your rating","rank"]]);
    if(!Q("[data-lc189-steps]",g)){const a=D.createElement("a");a.className="lc189-row";a.href="#steps";a.setAttribute("data-lc189-steps","");a.innerHTML="<span><b>One step at a time</b><small>Train only M, S, P or C, five positions a round</small></span>"+ic("chevron-right");g.appendChild(a)}
  }
  /* Account: the plan and the name stay open, everything else is a row with its own title */
  const signIn=x=>{const y=!!Q("[data-lc39-google]",x)&&!!Q(".lc39-gate",x);if(y)x.classList.add("lc189-in1");return y};   /* somebody who is not signed in: that card stays open, on top */
  const KEEP=/lc72-perks|lc45-plan|lc79-plan|lc160|lc182|lc173|lc155|lc113|lc99/;
  function account(v){
    const pg=Q("#v6-page",v),hero=pg&&Q(".v6-hero3",pg),bd=pg&&Q("#v6-body",pg);
    if(bd&&!bd.closest("details.lc189-f")){const w=D.createElement("div");bd.parentNode.insertBefore(w,hero||bd);if(hero)w.appendChild(hero);w.appendChild(bd);let lv="";try{lv=LC61.getUserLevel().long}catch(e){}fold(w,"My level and ranks",lv,"ranks")}
    const L=QA(":scope>section,:scope>.panel,:scope>details",v).filter(x=>!x.closest(".lc189-f")&&!x.classList.contains("lc189-g")&&!KEEP.test(x.className)&&!signIn(x));if(!L.length)return;
    const g=group(v,"acc","",null);
    L.forEach((x,i)=>{const h=Q("h2,h3",x);if(!h||h.closest("details"))return;const t=h.cloneNode(true);QA("button,.lc29-q,.lc85-fb,small,i",t).forEach(y=>y.remove());const n=String(t.textContent||"").replace(/\s+/g," ").trim();if(!n||n.length>44)return;
      const w=Q("[data-lc59=open]",x),d=fold(x,n,w?String(w.textContent||"").replace(/\s+/g," ").trim()+", it is waiting for you":"","acc:"+n);if(d){h.classList.add("lc189-hid");g.appendChild(d)}});
    if(typeof LC199!=="undefined"&&!Q("[data-lc199-row]",g)){const n=D.createElement("a");n.className="lc189-row";n.href="#whats-new";n.setAttribute("data-lc199-row","");n.innerHTML='<span><b>What’s new</b><small>One sentence per update</small></span><i class="fa-solid fa-chevron-right" aria-hidden="true"></i>';g.appendChild(n)}
    if(!Q("[data-lc189-help]",g)){const h=D.createElement("a");h.className="lc189-row";h.href="/help";h.target="_blank";h.rel="noopener";h.setAttribute("data-lc189-help","");h.innerHTML='<span><b>Help</b><small>Installing, paying, cancelling, and nine other short answers</small></span><i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i>';g.appendChild(h)}
    const del=Q('[data-lc189-f="acc:Delete my account"]',g);if(del&&g.lastElementChild!==del)g.appendChild(del);
  }

  /* ================= letters and boards ================= */
  const SIZES=[["","Normal"],["l","Large"],["xl","Extra large"]];
  const LOOKS=[["","Slate","The one you know","",["#dde5ee","#7890aa"]],["sand","Sand","Ten sessions done",()=>sessions()>=10,["#ece3d2","#a88f70"]],["pine","Pine","Three full weeks in a row",()=>weeks()>=3,["#e4eadf","#6f8d74"]],["night","Night","Fifty of your own mistakes fixed for good",()=>fixed()>=50,["#94a3b8","#475569"]],["snow","Snow","For who joined the giveaway",()=>giveaway(),["#f8fbff","#a9c6e6"]]];
  const sessions=()=>{const w=ls.get("lc188",{})&&ls.get("lc188",{}).w||{};return Object.keys(w).reduce((a,k)=>a+(w[k]||[]).length,0)};
  const weeks=()=>{const w=ls.get("lc188",{})&&ls.get("lc188",{}).w||{},ks=Object.keys(w).filter(k=>(w[k]||[]).length>=3).sort();let best=0,run=0,prev="";const num=k=>{const m=/^(\d+)-W(\d+)$/.exec(k);return m?+m[1]*53+ +m[2]:0};ks.forEach(k=>{run=prev&&num(k)-num(prev)<=2&&num(k)-num(prev)>0?run+1:1;prev=k;best=Math.max(best,run)});return best};
  const fixed=()=>{try{return +(ls.get("lc161",{})||{}).fixed||0}catch(e){return 0}};
  const giveaway=()=>{try{return !!(ls.get("lc155",{})||{}).race||!!ls.get("lc155-race",null)}catch(e){return false}};
  const has=x=>{try{return typeof x[3]!=="function"||!!x[3]()||(st().got||[]).indexOf(x[0])>=0}catch(e){return false}};
  function wear(){
    if(!D)return;const s=st(),L=LOOKS.filter(x=>x[0]===(s.board||""))[0]||LOOKS[0],h=D.documentElement;if(s.size)h.setAttribute("data-lc189-size",s.size);else h.removeAttribute("data-lc189-size");
    if(L[0]){h.style.setProperty("--sq-light",L[4][0]);h.style.setProperty("--sq-dark",L[4][1])}else{h.style.removeProperty("--sq-light");h.style.removeProperty("--sq-dark")}
  }
  function looksHTML(){
    const s=st();return'<section class="panel pad lc189-looks" data-lc189-looks><h3>Letters and board</h3><p class="lc189-l">Letter size</p><div class="lc189-chips" role="group" aria-label="Letter size">'+SIZES.map(x=>'<button type="button" class="lc188-chip'+((s.size||"")===x[0]?" on":"")+'" data-lc189-size="'+x[0]+'" aria-pressed="'+((s.size||"")===x[0])+'">'+x[1]+"</button>").join("")+'</div><p class="lc189-l">Board</p><div class="lc189-bds">'
      +LOOKS.map(x=>{const ok=has(x),on=(s.board||"")===x[0];return'<button type="button" class="lc189-bd'+(on?" on":"")+'" data-lc189-board="'+x[0]+'"'+(ok?"":' aria-disabled="true"')+' aria-pressed="'+on+'"><span class="lc189-sq" style="--a:'+x[4][0]+";--b:"+x[4][1]+'"></span><b>'+E(x[1])+"</b><small>"+E(on?"You use this one":ok?"Tap to use it":x[2])+"</small></button>"}).join("")+"</div></section>";
  }
  function looks(v){if(route()!=="account"||Q("[data-lc189-looks]",v))return;const x=D.createElement("div");x.innerHTML=looksHTML();const s=x.firstChild,g=Q('[data-lc189-g="acc"]',v);if(g)g.insertBefore(s,g.firstChild);else v.appendChild(s);const d=fold(s,"Letters and board","Letter size, and the boards you earn","looks");if(d)Q("h3",s).classList.add("lc189-hid")}

  /* ================= apply ================= */
  function apply(){
    if(!D||off())return;const v=Q("#view");if(!v)return;const r=route();
    try{if(r==="openings"||r==="middlegame"||r==="endgame")theory(v,r);else D.documentElement.classList.remove("lc189-in")}catch(e){}
    try{if(r==="community"||r==="home")home(v)}catch(e){}
    try{if(r==="account"){account(v);looks(v)}}catch(e){}
    try{if(r==="trim")trim(v)}catch(e){}
    try{if(r==="think"||r==="kgames")think(v)}catch(e){}
    try{if(r==="system"&&Q(":scope>[data-lc64-rankbar]",v))rows(v,group(v,"sys","More",Q(":scope>[data-lc160-sys]",v)),[[":scope>[data-lc64-rankbar]","A puzzle above your level","From Lichess, about 400 points above your rating","rank"]])}catch(e){}
  }
  let wait=0,mo=null;
  const soon=()=>{if(wait)return;wait=setTimeout(()=>{wait=0;apply()},90)};
  function click(e){
    const t=e.target;if(!t||!t.closest)return;
    const b=t.closest("[data-lc189-size],[data-lc189-board]");
    if(b){e.preventDefault();if(b.hasAttribute("data-lc189-size"))put({size:b.getAttribute("data-lc189-size")});else{const x=LOOKS.filter(y=>y[0]===b.getAttribute("data-lc189-board"))[0];if(!has(x)){try{toast(x[1]+": "+x[2].charAt(0).toLowerCase()+x[2].slice(1)+", then it is yours.")}catch(z){}return}put({board:x[0],got:(st().got||[]).concat(x[0]).filter((y,i,a)=>a.indexOf(y)===i)})}
      wear();const o=Q("[data-lc189-looks]");if(o){const n=D.createElement("div");n.innerHTML=looksHTML();o.innerHTML=n.firstChild.innerHTML;Q("h3",o).classList.add("lc189-hid")}return}
    const c=t.closest("[data-lc189-ch]");if(c&&t.closest('[aria-expanded]')===Q("[aria-expanded]",c)&&!t.closest("button,a"))toggle(c);
  }
  function key(e){if(e.key!=="Enter"&&e.key!==" ")return;const h=e.target&&e.target.matches&&e.target.matches("[data-lc189-ch] [aria-expanded][role=button]")?e.target:null;if(h){e.preventDefault();toggle(h.closest("[data-lc189-ch]"))}}
  /* a badge for having an account ("Status unlocked: OG") is no reason for confetti over the page: it goes to the bell, the badge is theirs either way */
  function quietBadges(){try{if(typeof Celebrate==="undefined"||Celebrate.__lc189||typeof Celebrate.badge!=="function")return;const f=Celebrate.badge;Celebrate.__lc189=1;Celebrate.badge=function(t,x){if(/^Status unlocked/.test(String(t||""))&&typeof Quiet!=="undefined"){try{Quiet.push("badge",String(t),String(x||""))}catch(e){}return}return f.apply(this,arguments)}}catch(e){}}
  /* whoever leads somebody to something inside a closed row, opens the row: a button "Enter the key now" may not end on a closed line */
  function unfold(el){
    try{const c=el&&el.closest&&el.closest("[data-lc189-ch]:not(.lc189-open)");if(c&&c!==el&&!el.closest("[aria-expanded]"))toggle(c)}catch(e){}   /* a lesson inside a closed chapter */
    try{let d=el&&el.parentElement&&el.parentElement.closest("details.lc189-f:not([open])"),k=0;while(d&&k++<4){d.open=true;d=d.parentElement&&d.parentElement.closest("details.lc189-f:not([open])")}}catch(e){}}
  function openRow(key){OPEN.add(key);let n=0;const go=()=>{const d=Q('[data-lc189-f="'+key+'"]');if(d){d.open=true;try{d.scrollIntoView({block:"start"});W.scrollBy(0,-90)}catch(e){}}else if(n++<12)setTimeout(go,250)};setTimeout(go,300)}
  function lead(){
    try{const P=W.Element&&W.Element.prototype,o=P&&P.scrollIntoView;if(o&&!o.__lc189){P.scrollIntoView=function(){unfold(this);return o.apply(this,arguments)};P.scrollIntoView.__lc189=1}}catch(e){}
    try{if(typeof scrollToEl==="function"&&!scrollToEl.__lc189){const f=scrollToEl;scrollToEl=function(el){unfold(el);return f.apply(this,arguments)};scrollToEl.__lc189=1}}catch(e){}
  }
  let wired=false;
  function init(){
    if(wired||!D)return;wired=true;if(off())return;D.documentElement.classList.add("lc189");wear();quietBadges();lead();
    const s=D.createElement("style");s.id="lc189-css";s.textContent=CSS;D.head.appendChild(s);D.addEventListener("click",click);D.addEventListener("keydown",key);
    const v=Q("#view");if(v&&W.MutationObserver){mo=new MutationObserver(soon);mo.observe(v,{childList:true,subtree:true})}
  }
  function afterRender(){apply()}
  const CSS=`
html.lc189{--surface:#141d31;--raised:#1a2540;--rule:rgba(148,163,184,.2);--hair:rgba(148,163,184,.12);--accent-line:rgba(148,163,184,.2);--r-lg:20px;--r:14px}
html.lc189[data-lc25-theme="tech"]{--surface:#131c2f;--raised:#19243d;--rule:rgba(148,163,184,.2);--hair:rgba(148,163,184,.12);--accent-line:rgba(148,163,184,.22)}
html.lc189[data-lc25-theme="tech"] body{background-image:none}
html.lc189 .btn{font-weight:600}
html.lc189 .btn-primary,html.lc189 .btn-gold{background:var(--accent);color:var(--accent-ink);border-color:transparent;box-shadow:none}
html.lc189 .btn-ghost{border-color:var(--rule);background:rgba(148,163,184,.06)}
html.lc189 .btn-quiet{font-weight:500;color:var(--fog)}
html.lc189 .page-head h1,html.lc189 #view h1{font-weight:650;letter-spacing:-.022em}
html.lc189 #view h2,html.lc189 #view h3{font-weight:650}
html.lc189 .lc29-q,html.lc189 .lc85-fb{animation:none!important;box-shadow:none!important;background:none;border:1px solid var(--rule);color:var(--fog)}
html.lc189 .lc29-q::after,html.lc189 .lc29-q::before{animation:none!important;box-shadow:none!important}
html.lc189 .lc85-fb{display:none}
html.lc189 #lc30-xp{display:none}html.lc189{--head:118px}@media(max-width:640px){html.lc189{--head:66px}}
html.lc189 .n5-tab,html.lc189 #tabs *{animation:none!important}html.lc189[data-lc39-grp] .n5-tab[data-n5]{box-shadow:none!important}
html.lc189 #tabs .lc84-pulse,html.lc189 .lc84-pulse,html.lc189 .is-pulse{box-shadow:none!important;animation:none!important}
html.lc189 #v6-page.v6-page{padding-bottom:0;margin-bottom:0}html.lc189 #view.lc160-account>.lc189-in1{order:-1;margin:0 0 20px}html.lc189 #v6-page+.lc189-g{margin-top:0}html.lc189 .lc95-tag,html.lc189 .lc145-snav>.lc145-k{display:none}html.lc189 .lc145-snav{padding:0;margin:0 0 18px;border:0;background:none}html.lc189 .lc145-snav a{color:var(--fog)}html.lc189 .lc145-snav a.is-on{background:var(--raised);color:var(--chalk)}.lc189-row{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:60px;padding:10px 6px 10px 2px;border-top:1px solid var(--hair);color:var(--chalk);text-decoration:none}.lc189-row b{display:block;font-weight:600}.lc189-row small{color:var(--fog);font-size:13.5px}.lc189-row i{color:var(--fog);font-size:13px}.lc189-g{display:grid;margin:26px 0 0;min-width:0}.lc189-g:empty{display:none}.lc189-gt{margin:0 0 4px;font-size:15px!important;font-weight:600!important;color:var(--fog);letter-spacing:0}
.lc189-f{border-top:1px solid var(--hair);min-width:0}.lc189-g>.lc189-f:last-child{border-bottom:1px solid var(--hair)}
.lc189-f>summary{display:flex;align-items:center;justify-content:space-between;gap:14px;min-height:60px;padding:10px 2px;cursor:pointer;list-style:none}.lc189-f>summary::-webkit-details-marker{display:none}
.lc189-f>summary span{min-width:0}.lc189-f>summary b{display:block;font-weight:600;line-height:1.35}.lc189-f>summary small{display:block;color:var(--fog);font-size:14px;line-height:1.4}
.lc189-f>summary::after{content:"";flex:none;width:8px;height:8px;margin:0 6px;border-right:2px solid var(--dim);border-bottom:2px solid var(--dim);transform:rotate(-45deg);transition:transform .16s}.lc189-f[open]>summary::after{transform:rotate(45deg)}
.lc189-fb{padding:2px 0 22px;min-width:0}.lc189-fb>*{margin-top:0!important}.lc189-hid{display:none!important}
.lc189-f>summary:focus-visible,[data-lc189-ch] [aria-expanded]:focus-visible{outline:2px solid var(--accent);outline-offset:2px;border-radius:8px}
html.lc189 #view .ch37.lv39-card,html.lc189 #view .rm-chap{margin:0;padding:0;border:0;border-top:1px solid var(--hair);border-radius:0;background:none;box-shadow:none}
html.lc189 .ch37.lv39-card .ch37-h{display:grid;grid-template-columns:30px minmax(0,1fr) auto;gap:2px 10px;align-items:center;min-height:62px;margin:0;padding:9px 0;cursor:pointer;font-size:16px;font-weight:600}
html.lc189 .ch37-h .ch37-n{grid-row:1/3;width:auto;height:auto;padding:0;border:0;background:none;color:var(--dim);font-weight:500;font-size:14.5px;text-align:left}
html.lc189 .ch37-h .ch37-t{grid-column:2;font-size:16px;line-height:1.35;overflow-wrap:anywhere}html.lc189 .ch37-h small{grid-column:2;margin:0;color:var(--fog);font-weight:400;font-size:13.5px}
html.lc189 [data-lc189-ch] .rm-instant{grid-column:3;grid-row:1/3;width:44px;min-width:44px;height:44px;min-height:44px;flex:none;padding:0;border-radius:50%;font-size:0;background:rgba(56,189,248,.13);color:var(--accent);margin:0}html.lc189 [data-lc189-ch] .rm-instant i{font-size:15px;margin:0}html.lc189 [data-lc189-ch] .rm-instant i::before{content:"\\f04b"}
html.lc189 [data-lc189-ch]:not(.lc189-open) .lv39-card-body,html.lc189 [data-lc189-ch]:not(.lc189-open)>.rm-phase,html.lc189 [data-lc189-ch]:not(.lc189-open)>.rm-foot{display:none}
html.lc189 .rm-chap .rm-head{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px 12px;align-items:center;min-height:66px;margin:0;padding:11px 0;border:0;cursor:pointer}html.lc189 .rm-chap .rm-head .rm-instant{grid-column:2;grid-row:1}html.lc189 .rm-chap .rm-head h3{margin:0;font-size:16.5px;font-weight:600}html.lc189 .rm-chap .rm-head .st-kicker{margin:0;color:var(--fog);font-weight:400;font-size:13.5px;letter-spacing:0;text-transform:none}html.lc189 .rm-chap .rm-head .rm-prog{grid-column:1/-1}html.lc189 [data-lc189-ch]:not(.lc189-open) .rm-prog{display:none}
html.lc189 [data-lc189-ch].lc189-open{padding-bottom:20px!important}
html.lc189 #view .lc100-card[data-lc100-phase]{display:none}html.lc189 #view .lc189-fb>.lc100-card[data-lc100-phase]{display:flex}
html.lc189 .lc56-instant-wrap{margin:4px 0 22px}html.lc189 .lc56-instant{width:100%;min-height:54px;font-size:17px}
html.lc189 .lc189-quiet{display:flex;flex-wrap:wrap;gap:6px 18px}html.lc189 .lc189-quiet .btn{min-height:44px;padding:0;border:0;background:none;color:var(--accent);font-weight:500}
html.lc189:not(.lc189-in) #view>#lc25-bar{display:none}
html.lc189 #lc88{margin:0 0 14px;padding:12px 14px;border:0;border-radius:16px;background:var(--surface);box-shadow:none}html.lc189 #lc88 .btn-primary{background:rgba(56,189,248,.13);color:var(--accent)}
html.lc189 .lc155-cards{display:grid;gap:0;padding:0;margin:0 0 18px;border:0;background:none}html.lc189 .lc155-mini{padding:12px 34px 12px 0;border:0;border-top:1px solid var(--hair);border-radius:0;background:none;box-shadow:none}html.lc189 .lc155-mini b{font-weight:600}
html.lc189 .lc155-mini small{color:var(--fog)}html.lc189 .ch37-sum>i{display:none}
html.lc189 #view .egx-tabhead{margin:4px 0 10px;padding:0;border:0;background:none;box-shadow:none}html.lc189 .egx-tabhead h2{font-size:21px}html.lc189 .egx-tabhead .st-kicker{color:var(--fog);font-weight:400;letter-spacing:0;text-transform:none}html.lc189 .egx-tabhead .egx-more{border:0;background:none;padding:0;margin:8px 0 0}html.lc189 .egx-tabhead .egx-more>summary{padding:8px 0;color:var(--fog);font-weight:500}
html.lc189 .egx-sticky{background:var(--ink)}
html.lc189 #lc39-lib{border:0}html.lc189 #lc39-lib .btn-row,html.lc189 .lc39-lib .btn{margin-top:8px}html.lc189 .lc39-lib .btn-gold{background:rgba(148,163,184,.08);color:var(--chalk);border-color:var(--rule)}
html.lc189 .lc153-ban{padding:0;border:0;background:none;box-shadow:none}html.lc189 .lc153-ban>i{display:none}html.lc189 .lc153-ban .btn-primary{background:rgba(56,189,248,.13);color:var(--accent)}
html.lc188-home .lc153 .lc153-hd h1{font-size:22px}html.lc188-home .lc153-today{padding:0;background:none}
.lc189-l{margin:14px 0 8px;color:var(--fog);font-size:14px}.lc189-chips{display:flex;flex-wrap:wrap;gap:8px}.lc189-bds{display:grid;grid-template-columns:repeat(auto-fill,minmax(136px,1fr));gap:10px}.lc189-bd{display:grid;gap:3px;padding:12px;text-align:left;border-radius:14px;border:1px solid var(--hair);background:none;color:var(--chalk);font:inherit;cursor:pointer}.lc189-bd.on{border-color:var(--accent)}.lc189-bd[aria-disabled=true]{opacity:.62}.lc189-bd small{color:var(--fog);font-size:13px;line-height:1.35}
.lc189-sq{height:46px;border-radius:9px;margin-bottom:6px;background:conic-gradient(var(--b) 25%,var(--a) 0 50%,var(--b) 0 75%,var(--a) 0) 0 0/46px 46px}
html[data-lc189-size=l]{-webkit-text-size-adjust:112%;text-size-adjust:112%}html[data-lc189-size=xl]{-webkit-text-size-adjust:125%;text-size-adjust:125%}
@media(prefers-reduced-motion:reduce){.lc189-f>summary::after{transition:none}}
`;
  return{init:init,openRow:openRow,afterRender:afterRender,version:VERSION,apply:apply,_t:{fold:fold,LOOKS:LOOKS,sessions:sessions,weeks:weeks,has:has,wear:wear,off:off}};
})();
/*@@end lc189*/
