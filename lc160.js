/*@@module lc160*/
const LC160=(()=>{
  "use strict";
  /* LC160 (build 9.125.0): one page, one decision. The Upgrades page had grown to eleven phone screens with five different prices for Pro
     (€16.63, €199.50, €39, €399 and €9.99), "Gift a Friend" as the first thing to buy and no buy button on the Pro card itself.
     1. For someone who is not a member yet the page starts with ONE question, "How do you want to start?", and at most two answers:
        the lowest first step that is open for this account (the New Year price, else the entry price, else the free trial, else the month)
        and the best price per week (the live yearly rate). VIP, the book and Free stay one quiet line under it. Every number comes from the
        server (LC155's offer, LC34's live pricing); with no answer a price is left out, never guessed.
     2. Under it: what is inside Pro (LC148), the comparison (LC128), what each plan gives, the questions. Blocks that say the same again are
        hidden, and keys, tokens, the community rights and the road sit behind one tap. Only the order and the visibility change (CSS): every
        module keeps drawing its own block, personal offers (the Sprint, "Your €25 counts", the trial status) stay on top.
     3. The Pro and VIP cards get a button that really leads to Pro and VIP.
     4. On the money pages (Upgrades, VIP, New Year, the Review Vault) the guide banner (LC88) steps aside.
     Members keep the page as it was. ?lc160=0 switches it off for one tab.
     5. Home (15 blocks, seven phone screens) starts with today's work for everyone who has reviewed a game or signed in: the session, the
        puzzle from their own mistakes, the missions and the Working Point. What a new visitor needs (the welcome text, the tour, the
        method, the leaderboard, Kyenzo's story) sits behind one tap at the bottom. */
  const VERSION="9.125.0";
  const W=typeof window!=="undefined"?window:{},D=typeof document!=="undefined"?document:null;
  const Q=(s,r)=>(r||D).querySelector(s),QA=(s,r)=>Array.from((r||D).querySelectorAll(s));
  const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const ic=n=>{try{return typeof icon==="function"?icon(n):""}catch(e){return""}};
  const eur=c=>"€"+(c/100).toFixed(2).replace(/\.00$/,"");
  const route=()=>{try{return decodeURIComponent(String(location.hash||"").replace(/^#/,"")).toLowerCase().split("?")[0]}catch(e){return""}};
  const member=()=>{try{return String(App.access&&App.access.tier||"free")!=="free"}catch(e){return false}};
  const editing=()=>{try{return!!(Admin&&Admin.editing&&Admin.editing())}catch(e){return false}};
  const off=(()=>{try{return/[?&]lc160=0(&|$)/.test(location.search)}catch(e){return false}})();
  const day=iso=>{try{return new Date(Date.parse(iso)-1000).toLocaleDateString("en-GB",{day:"numeric",month:"long",timeZone:"Europe/Brussels"})}catch(e){return""}};

  /* ---------------- 1. the decision (pure) ----------------
     o: LC155's offer for this account {why, newyear, first_cents, std_cents, ends_at, trial_ok, trial_days} or null; p: LC34's pricing or null;
     trial: true / false / null (LC97: may this account still start the free trial?) */
  /* 9.129.0 (asked by Kyenzo on 24 Dec 2026): always the first month of Pro. The year is offered after it; here only to somebody who had the first month before */
  function choices(o,p,trial,life){
    const out=[],ok=p&&p.ok&&Array.isArray(p.yearly),t=ok?(p.tranche||4):4,y=ok?+p.yearly[t-1]||+p.base||0:0,m=ok?+p.monthly||0:0;
    const open=o&&(o.why==="ok"||o.why==="sign_in")&&+o.first_cents>0&&+o.std_cents>0,free=open&&(o.trial_ok||o.why==="sign_in")?+o.trial_days||0:0;
    /* 9.140.0 (LC204): lifetime access first, as long as there are places; the first month next to it */
    if(life)out.push({id:"life",best:1,k:"Lifetime access",price:eur(+life.cents),per:"once",lines:["No subscription, nothing renews.",life.ladder,+life.credit_cents>0?"What you already paid for Pro is taken off.":"All of Pro, for as long as Lanckriet Chess exists."],cta:"Get lifetime access",act:"life"});
    if(open){const cut=+o.first_cents<+o.std_cents,ny=!!o.newyear;
      out.push({id:"start",k:ny?"New Year sale"+(o.ends_at?" · until "+day(o.ends_at):""):cut?"Your first month":"The entry price",price:eur(+o.first_cents),per:cut?"your first month":"a month",
        lines:[cut?"Then "+eur(+o.std_cents)+" a month, until you cancel.":"Every month, until you cancel.",free?(o.why==="sign_in"?"A new account gets "+free+" free days first.":free+" free days first: you pay €0 today."):"","Full Pro. Once per account."+(life?" It comes off the lifetime price later.":"")].filter(Boolean),
        cta:free&&o.why!=="sign_in"?"Start for €0 today":cut?"Start for "+eur(+o.first_cents):"Start Pro",act:"offer"})}
    else if(trial!==false&&!(o&&o.why==="used"))out.push({id:"trial",k:"Try it first",price:"€0",per:"for 14 days",lines:["Full Pro. You see the price and the date before you confirm.","Cancel in the free days and you pay nothing."],cta:"Try Pro free",act:"trial"});
    else if(m)out.push({id:"month",k:"Month by month",price:eur(m),per:"a month",lines:["Full Pro, every month until you cancel."],cta:"Start Pro",act:"month"});
    if(y&&o&&o.why==="used"&&!life){const cap=p.caps&&p.caps[t-1]||100,left=p.left&&p.left[t-1],taken=left!=null?cap-left:0;
      out.push({id:"year",best:1,k:"The lowest price: "+eur(Math.round(y/52))+" a week",price:eur(y),per:"a year",
        lines:["Paid once a year, until you cancel.",t===1?"Founding rate, only for the first "+cap+" members"+(taken>=10&&left>0?": "+left+" places left.":"."):t<4&&left>0?"Launch rate for "+cap+" members"+(taken>=10?": "+left+" places left.":"."):"",t<4?"Your price stays the same for as long as your subscription stays active.":""].filter(Boolean),
        cta:"Get the whole year",act:"year"})}
    return out;
  }
  const fx=t=>{try{const n=Math.round(parseFloat(String(t).replace(/[^0-9.]/g,""))*100);return n>0?LC173.localHTML(n):""}catch(e){return""}};
  function boxHTML(L,p){
    const m=p&&p.ok&&+p.monthly||0,hasMonth=L.some(x=>x.id==="month");
    return'<section class="lc160-box" data-lc160-box aria-labelledby="lc160-h"><h2 id="lc160-h">'+(L.length>1?"How do you want to start?":"Start with one month")+'</h2><div class="lc160-two'+(L.length>1?"":" is-one")+'">'
      +L.map(x=>'<article class="lc160-c'+(x.best?" is-best":"")+'"><p class="lc160-k">'+E(x.k)+'</p><p class="lc160-p"><b>'+E(x.price)+"</b> <span>"+E(x.per)+"</span>"+fx(x.price)+"</p><ul>"+x.lines.map(l=>"<li>"+E(l)+"</li>").join("")+'</ul><button type="button" class="btn '+(x.id==="year"&&L.length>1||L[0].id==="life"&&x.id!=="life"?"btn-ghost":"btn-primary")+'" data-lc160="'+x.act+'">'+E(x.cta)+"</button></article>").join("")
      +'</div><p class="lc160-more">'+(m&&!hasMonth&&!L.some(x=>x.id==="start")?'<button type="button" data-lc160="month">Or '+E(eur(m))+" a month</button>":"")
      +'<a href="#vip">VIP: your tokens upfront, first access to new courses</a><a href="/buy/ebook?src=upgrades">Just the book, €9.99</a><a href="#trim">Stay on Free: every review is free</a></p>'
      +'<p class="small muted">Secure payment with Stripe. You read the terms and tick the box before you pay. <b>Not happy in the first 14 days? You get all your money back.</b></p></section>'}

  /* ---------------- 5. Home ---------------- */
  /* its older sections have no name of their own: they are found by their title */
  const HOME=[["next",/^Before your next game/i],["missions",/complete today$/i],["system",/^Your MSPC system/i],["point",/^Your working point/i],["about",/^The 3T Method/i],["about",/^Where are you losing rating/i],["about",/^\d{3} (→ )?2105/]];
  const started=()=>{try{if(LC94._t.reviewDone())return true}catch(e){}try{const s=LC26.sync.session();return!!(s&&s.email)}catch(e){return false}};
  function home(){
    const v=view();if(!v)return;const yes=!off&&route()==="home"&&started()&&!editing();
    v.classList.toggle("lc160-home",yes);
    if(!yes){const b=Q("[data-lc160-about]",v);if(b)b.remove();return}
    Array.from(v.children).forEach(c=>{if(c.__lc160h||!c.matches||!c.matches("section.section"))return;const t=String(c.textContent||"").replace(/\s+/g," ").trim().slice(0,400),h=(Array.from(c.querySelectorAll("h2,h3,.eyebrow,.kicker,p")).slice(0,3).map(x=>String(x.textContent||"").replace(/\s+/g," ").trim()).concat([t]));
      const m=HOME.filter(x=>h.some(z=>x[1].test(z)))[0];if(m){c.setAttribute("data-lc160-home",m[0]);c.__lc160h=1}});
    if(!Q("[data-lc160-about]",v)){const b=D.createElement("button");b.type="button";b.className="lc160-fold";b.setAttribute("data-lc160-about","");b.setAttribute("aria-expanded","false");b.innerHTML='<span>The method, the tour and the leaderboard</span><i aria-hidden="true">＋</i>';v.appendChild(b)}
  }

  /* ---------------- 2. the page ---------------- */
  /* what sits behind one tap, in this order; the scroll buttons of the page open their part first */
  const FOLD=[["road","[data-lc139-ladderbox]","The road: from your free review to Pro"],["community","[data-lc153-upcard]","What each plan may do in the community"],
    ["tokens","#lc44-shop","Buy extra tokens"],["key","#up-access","I have a key or a creator code"]];
  let P=null,busy=false;
  const view=()=>Q("#view");
  const on=()=>!off&&route()==="upgrades"&&!member()&&!editing();
  function opened(v){return String(v.getAttribute("data-lc160-open")||"").split(" ").filter(Boolean)}
  function toggle(id,force){const v=view();if(!v)return;const L=opened(v),i=L.indexOf(id),want=force==null?i<0:force;if(want&&i<0)L.push(id);if(!want&&i>=0)L.splice(i,1);v.setAttribute("data-lc160-open",L.join(" "));QA("[data-lc160-fold]",v).forEach(b=>b.setAttribute("aria-expanded",L.indexOf(b.getAttribute("data-lc160-fold"))>=0?"true":"false"))}
  function trial(){try{return LC97.trialEligible()}catch(e){return null}}
  const life=()=>{try{return LC204.on()?Object.assign({ladder:LC204._t.ladder(LC204.offer())},LC204.offer()):null}catch(e){return null}};
  function offer(){try{const s=LC155.state();return s&&s.offer||null}catch(e){return null}}
  function paint(){
    const v=view();if(!v)return;
    if(!on()){v.classList.remove("lc160");QA("[data-lc160-box],[data-lc160-fold]",v).forEach(x=>x.remove());return}
    v.classList.add("lc160");
    const L=choices(offer(),P,trial(),life()),h=boxHTML(L,P);let b=Q("[data-lc160-box]",v);
    if(!b){const t=D.createElement("div");t.innerHTML=h;b=t.firstElementChild;b.__h=h;v.appendChild(b)}
    else if(b.__h!==h){const t=D.createElement("div");t.innerHTML=h;const n=t.firstElementChild;n.__h=h;b.replaceWith(n)}
    FOLD.forEach(f=>{let x=Q('[data-lc160-fold="'+f[0]+'"]',v);if(!x){x=D.createElement("button");x.type="button";x.className="lc160-fold is-"+f[0];x.setAttribute("data-lc160-fold",f[0]);x.setAttribute("aria-expanded","false");x.innerHTML="<span>"+E(f[2])+'</span><i aria-hidden="true">＋</i>';v.appendChild(x)}
      x.hidden=!Q(f[1],v)});
    /* the plan cards: the button did not lead to the plan */
    const R=QA(".ladder .rung",v),rb=(el,txt,act)=>{const x=el&&Q("button[data-scroll]",el);if(x){x.removeAttribute("data-scroll");x.setAttribute("data-lc160",act);x.textContent=txt}};
    rb(R[1],"Get Pro","pro");rb(R[2],"See VIP","vip");
    const pl=R[1]&&Q("p.small.muted",R[1]);if(pl&&P&&P.ok&&Array.isArray(P.yearly)){const c=+P.yearly[(P.tranche||4)-1]||+P.base||0,w=offer(),t=w&&(w.why==="ok"||w.why==="sign_in")&&+w.first_cents<+w.std_cents?eur(+w.first_cents)+" your first month, then "+eur(+w.std_cents)+" a month":w&&w.why==="used"?eur(+P.monthly||3900)+" a month, or "+eur(c)+" for a whole year":eur(+P.monthly||3900)+" a month";if(c&&pl.textContent!==t)pl.textContent=t}
    const vl=R[2]&&Q("p.small.muted",R[2]),V=P&&P.ok&&P.vip;if(vl&&V&&Array.isArray(V.yearly)&&+V.monthly){const c=+V.yearly[(V.tranche||4)-1]||+V.base||0,t=eur(+V.monthly)+" a month, or "+eur(c)+" for a whole year";if(c&&vl.textContent!==t)vl.textContent=t}
  }
  async function load(){
    if(busy)return;busy=true;
    try{const r=await Promise.all([Promise.race([LC34._t.pricing(),new Promise(z=>setTimeout(()=>z(null),6000))]).catch(()=>null),LC155.load().catch(()=>null),typeof LC204!=="undefined"?LC204.load().catch(()=>null):0]);if(r[0])P=r[0]}catch(e){}
    finally{busy=false}
    paint();
  }
  function go(act){
    if(act==="life"){location.hash="#lifetime";return}
    if(act==="offer"&&life())try{LC204.setPick("month")}catch(e){}
    if(act==="offer"||act==="pro"){try{LC173.open({from:"upgrades"})}catch(e){location.hash="#new-year"}return}
    if(act==="vip"){location.hash="#vip";return}
    if(act==="trial"){try{LC90.open({from:"upgrades"})}catch(e){}return}
    try{LC44.checkout(act==="month"?"monthly":"yearly",2,{go:true,year:act==="year"})}catch(e){console.error("lc160",e)}
  }
  function onClick(e){
    const t=e.target&&e.target.closest?e.target:null;if(!t)return;
    const a=t.closest("[data-lc160]");if(a){e.preventDefault();e.stopPropagation();go(a.getAttribute("data-lc160"));return}
    const f=t.closest("[data-lc160-fold]");if(f){e.preventDefault();toggle(f.getAttribute("data-lc160-fold"));return}
    const ab=t.closest("[data-lc160-about]");if(ab){e.preventDefault();const v=view(),o=!v.classList.contains("lc160-all");v.classList.toggle("lc160-all",o);ab.setAttribute("aria-expanded",o?"true":"false");return}
    const sy=t.closest("[data-lc160-sys]");if(sy){e.preventDefault();const v=view(),o=!v.classList.contains("lc160-sysall");v.classList.toggle("lc160-sysall",o);try{localStorage.setItem("lc160-sys",o?"1":"0")}catch(x){}sy.setAttribute("aria-expanded",o?"true":"false");return}
    const gm=t.closest("[data-lc160-games]");if(gm){e.preventDefault();const l=Q("#lc39-lib [data-lc39-list]");if(l){l.classList.toggle("is-all");games()}return}
    const s=t.closest("[data-scroll]");if(s&&on()){if(s.getAttribute("data-scroll")==="up-access")toggle("key",true)}
  }
  function css(){
    if(!D||Q("#lc160-css"))return;const s=D.createElement("style");s.id="lc160-css";
    const o=(sel,n)=>"#view.lc160>"+sel+"{order:"+n+"}",hide=(id,sel)=>'#view.lc160:not([data-lc160-open~="'+id+'"])>'+sel+"{display:none!important}";
    s.textContent="html.lc160-money #lc88,html.lc160-money .lc88{display:none!important}"
      +"#view.lc160{display:flex;flex-direction:column;align-items:stretch}#view.lc160>*{min-width:0;max-width:100%}"
      +o(".page-head",1)+o(".lc30-member",2)+o("[data-lc160-box]",3)+o("[data-lc148-inside]",10)+o("[data-lc128-up]",11)+o("#up-paths",12)+o("#up-bot",13)+o("[data-lc128-gift]",14)
      +FOLD.map((f,i)=>o(".is-"+f[0],20+i*2)+o(f[1],21+i*2)+hide(f[0],f[1])).join("")+o("[data-lc99-wdlink]",40)+"#view.lc160>[data-lc128-gift]{margin:16px 0}"
      /* the same offers again: LC155's cards, the old price block and the three pillars; the "Try Pro free / questions / key" row of the old page */
      +"#view.lc160>[data-lc155-cards],#view.lc160 .lc128-pricebox,#view.lc160 [data-lc34-up],#view.lc160 #up-paths>.section-head,#view.lc160 #up-paths>.panel.pad.stack,#view.lc160>.section:has(>.pillars3),#view.lc160>.page-head+.btn-row,#view.lc160>.lc30-member+.btn-row,#view.lc160 #up-bot .lc41>h3:first-child,#view.lc160 #up-bot .lc41-grid,#view.lc160 #up-bot .lc41-note{display:none!important}"
      /* the VIP page opens with VIP, not with the rights of every plan */
      +"[data-lc128-vip]{display:flex;flex-direction:column;align-items:stretch}[data-lc128-vip]>*{min-width:0}[data-lc128-vip]>[data-lc153-upcard]{order:1}[data-lc128-vip]>[data-lc128-gps]{order:2}[data-lc128-vip]>[data-lc128-b2b]{order:3}"
      +"#view.lc160-home{display:flex;flex-direction:column;align-items:stretch}#view.lc160-home>*{min-width:0;max-width:100%}#view.lc160-home>[data-lc126-home]{order:1}#view.lc160-home>[data-lc148-home]{order:2}#view.lc160-home>[data-lc149-motd]{order:3}#view.lc160-home>[data-lc160-home=point]{order:4}#view.lc160-home>[data-lc160-home=missions]{order:5}#view.lc160-home>[data-lc160-home=system]{order:6}#view.lc160-home>[data-lc160-home=next]{order:7}#view.lc160-home>[data-lc155-cards]{order:8}#view.lc160-home>[data-lc128-homegift]{order:9}"
      +"#view.lc160-home>[data-lc160-about]{order:20;margin-top:16px}#view.lc160-home>.hero,#view.lc160-home>#home-lb,#view.lc160-home>[data-lc160-home=about]{order:21}#view.lc160-home:not(.lc160-all)>.hero,#view.lc160-home:not(.lc160-all)>#home-lb,#view.lc160-home:not(.lc160-all)>[data-lc160-home=about]{display:none!important}"
      +".lc160-box{display:grid;gap:14px;padding:18px 16px;margin:6px 0 18px;border-radius:18px;background:#1e293b;border:1px solid #38bdf8;min-width:0}.lc160-box h2{margin:0;font-size:22px;line-height:1.2}.lc160-two{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,250px),1fr));gap:12px}"
      +".lc160-c{display:grid;grid-template-rows:auto auto 1fr auto;gap:8px;padding:14px;border-radius:14px;background:#0f172a;border:1px solid #334155;min-width:0}.lc160-c.is-best{border-color:#fbbf24}.lc160-k{margin:0;font-size:13px;font-weight:700;color:#fbbf24}.lc160-p{margin:0}.lc160-p b{font-size:34px;line-height:1;letter-spacing:-.02em}.lc160-p span{color:#cbd5e1}"
      +".lc160-c ul{margin:0;padding:0;list-style:none;display:grid;gap:4px;font-size:14.5px;color:#cbd5e1}.lc160-c .btn{width:100%;min-height:48px;justify-content:center}.lc160-more{display:flex;flex-wrap:wrap;gap:4px 18px;margin:0}.lc160-more a,.lc160-more button{display:inline-flex;align-items:center;min-height:40px;padding:0;background:none;border:0;color:#38bdf8;font:inherit;font-size:14.5px;cursor:pointer;text-decoration:underline;text-align:left}"
      /* the schedule page: the schedule first, then what each leak costs, then the system behind it; the empty schedule asks for one thing */
      +"#view.lc160-system{display:flex;flex-direction:column;align-items:stretch}#view.lc160-system>*{min-width:0;max-width:100%}#view.lc160-system>[data-lc145-snav]{order:1}#view.lc160-system>[data-lc140-sched]{order:2}#view.lc160-system>[data-lc126-sys]{order:3}#view.lc160-system:has([data-lc145-empty])>[data-lc126-sys]{display:none}#view.lc160-system>[data-lc160-sys]{order:4}#view.lc160-system>[data-lc61-top]{order:5}#view.lc160-system>#v6-page{order:6}#view.lc160-system>[data-lc64-rankbar]{order:7}#view.lc160-system>.lc71-mission{order:8}#view.lc160-system:not(.lc160-sysall)>[data-lc61-top],#view.lc160-system:not(.lc160-sysall)>#v6-page{display:none!important}#view.lc160-system>.lc39-mailcard{display:none!important}#view.lc160-system:has([data-lc145-empty])>[data-lc61-top]{display:none!important}"
      +"#view.lc160-account{display:flex;flex-direction:column;align-items:stretch}#view.lc160-account>*{min-width:0;max-width:100%}#view.lc160-account>.lc39-mailcard{order:1}#view.lc160-account>[data-lc141-acc],#view.lc160-account>[data-lc36-install],#view.lc160-account>[data-lc36-consent],#view.lc160-account>[data-lc36-acct],#view.lc160-account>.lc71-mission,#view.lc160-account>[data-lc99-wdlink]{order:2}#view.lc160-account>.panel{margin:0 0 12px}.lc160-acc{display:grid;gap:8px;justify-items:start;padding:14px 16px;margin:0 0 16px;border-radius:14px;background:#1e293b;border:1px solid #334155}.lc160-acc span{color:#cbd5e1;font-size:14.5px;overflow-wrap:anywhere}"
      +"#lc39-lib [data-lc39-list]:not(.is-all)>[data-lc39-game]:nth-child(n+7){display:none!important}.lc160-games{width:100%;min-height:44px;margin:8px 0;justify-content:center}"
      +".lc160-fold{display:flex;justify-content:space-between;align-items:center;gap:12px;width:100%;min-height:52px;margin:0 0 10px;padding:8px 16px;border-radius:14px;background:#1e293b;border:1px solid #334155;color:#e2e8f0;font:inherit;font-weight:600;text-align:left;cursor:pointer}.lc160-fold[hidden]{display:none}.lc160-fold i{font-style:normal;color:#38bdf8;transition:transform .15s}.lc160-fold[aria-expanded=true] i{transform:rotate(45deg)}";
    D.head.appendChild(s)}
  const MONEY=/^(upgrades|vip|new-year|review-vault)$/;
  /* Trim: the six newest games, the others behind one button (on a phone the list was longer than the whole review) */
  function games(){
    const l=Q("#lc39-lib [data-lc39-list]");if(!l||off)return;const n=QA("[data-lc39-game]",l).length;let b=Q("[data-lc160-games]");
    if(n<8){if(b)b.remove();return}if(!b){b=D.createElement("button");b.type="button";b.className="btn btn-ghost btn-sm lc160-games";b.setAttribute("data-lc160-games","");l.after(b)}
    const t=l.classList.contains("is-all")?"Show fewer games":"Show all "+n+" games";if(b.textContent!==t)b.textContent=t}
  function trim(n){if(route()!=="trim"||off||typeof MutationObserver==="undefined")return;const L=Q("#lc39-lib");if(!L){if((n=+n||0)<12)setTimeout(()=>trim(n+1),350);return}if(L.__lc160)return;L.__lc160=1;games();new MutationObserver(games).observe(L,{childList:true,subtree:true})}
  /* the schedule page: the system behind it (alarm signals, framework, every Working Point) is one tap away; once opened it stays open,
     and a tour that points at it opens it */
  function system(){
    const v=view();if(!v||route()!=="system"||off||editing())return;let keep=0;try{keep=+localStorage.getItem("lc160-sys")||0}catch(e){}
    if(keep||Q("#lc132-card"))v.classList.add("lc160-sysall");let b=Q("[data-lc160-sys]",v);
    if(!b){b=D.createElement("button");b.type="button";b.className="lc160-fold";b.setAttribute("data-lc160-sys","");b.innerHTML="<span>My MSPC system, alarm signals and all Working Points</span><i aria-hidden=\"true\">+</i>";v.appendChild(b)}
    b.setAttribute("aria-expanded",v.classList.contains("lc160-sysall")?"true":"false")}
  /* Account: which account and which plan this is, first (a guest has the sign-in card there, a paying member LC155's subscription card) */
  function account(){
    const v=view();if(!v)return;const r=route();v.classList.toggle("lc160-account",!off&&r==="account");v.classList.toggle("lc160-system",!off&&r==="system"&&!editing());if(r!=="system")v.classList.remove("lc160-sysall");if(off||route()!=="account"||member()||editing()||Q("[data-lc160-acc]",v))return;let em="";try{const s=LC26.sync.session();em=s&&s.email||""}catch(e){}if(!em)return;
    const d=D.createElement("section");d.className="lc160-acc";d.setAttribute("data-lc160-acc","");
    d.innerHTML="<b>Free plan</b><span>Signed in as "+E(em)+". Paid with another e-mail? Sign in with that one.</span><a class=\"btn btn-ghost btn-sm\" href=\"#upgrades\">What Pro adds</a>";
    const g=Q(".lc88",v);if(g&&g.parentNode===v)g.after(d);else v.prepend(d)}
  function init(){
    try{css();D.addEventListener("click",onClick,true)}catch(e){console.error("lc160",e)}
    /* the three views of one schedule each have their own name in the browser tab */
    try{DOC_TITLES.system="My training schedule";DOC_TITLES["my-plan"]="My full plan";DOC_TITLES.schedule="My training week"}catch(e){}
  }
  let MO=null,T=0;
  /* the other modules draw their blocks after their own data: the plan cards and the folds follow (no loop: a paint that changes nothing adds no node) */
  function watch(){const v=view();if(!v||typeof MutationObserver==="undefined"||(MO&&MO.__v===v))return;if(MO)MO.disconnect();MO=new MutationObserver(()=>{const h=route()==="home";if(T||!(on()||h))return;T=setTimeout(()=>{T=0;try{if(h)home();else paint()}catch(e){}},120)});MO.__v=v;MO.observe(v,{childList:true})}
  function afterRender(){try{const r=route();D.documentElement.classList.toggle("lc160-money",MONEY.test(r)&&!off);const v=view();if(v&&r!=="upgrades"){v.classList.remove("lc160");v.removeAttribute("data-lc160-open")}if(v&&r!=="home")v.classList.remove("lc160-home","lc160-all");watch();if(r==="home")home();account();system();trim();if(on()){paint();load()}}catch(e){console.error("lc160",e)}}
  return{init:init,afterRender:afterRender,version:VERSION,open:id=>toggle(id,true),_t:{choices:choices,boxHTML:boxHTML,FOLD:FOLD,paint:paint,set:p=>{P=p}}};
})();
if(typeof module!=="undefined"&&module.exports)module.exports=LC160;
/*@@end lc160*/
