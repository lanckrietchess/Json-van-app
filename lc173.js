/*@@module lc173*/
/* LC173 (build 9.129.0, asked by Kyenzo on 24 Dec 2026): "dat hij altijd de eerste maand pro verkoopt in plaats van het jaarplan, en daarna,
   na die maand, pas het jaarplan aanreikt." ONE offer, the same on every screen:
   1. open({cat, elo, from}): the sheet behind every Pro button. The player's own leak on top, the price of the first month with the normal price
      next to it (LC155's plan: the server decides every number), what the month brings, one true quote, the money back, and the payment itself
      (LC155.payHTML: the unticked box, the same route). The year is not in it: it is offered after the first month (LC155.openAfter, LC174).
      Somebody who had the first month before sees the normal month and the year; a member sees no offer.
   2. A net under every older button: LC44.checkout / buy, LC36.support.checkout and LC90.open lead here for Pro, unless the caller says
      {year: true} (after the month) or the account had its first month already. VIP, tokens, books and gifts are untouched.
   3. local(cents): the price in the visitor's own money, "about £8.90" (rates of the European Central Bank from the stripe function's `pricing`,
      with 3% for Stripe's exchange). Stripe itself charges in that currency (adaptive pricing, functions/stripe/stripe.js).
   4. The short road (road()): after the first review the training schedule opens at once, the app tour is a choice. Measured on 16-24 Dec: 12 people
      saw their review, 2 took the tour that came before the schedule, 1 saw the schedule and an offer. LC138, LC140 and LC135 ask it.
   Suites: node tests/lc173_unit.test.js, python tests/run.py r9131. */
const LC173=(()=>{
  "use strict";
  const VERSION="9.132.0",W=typeof window!=="undefined"?window:{},D=typeof document!=="undefined"?document:null;
  const Q=(s,r)=>(r||D).querySelector(s),QA=(s,r)=>Array.from((r||D).querySelectorAll(s));
  const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const ic=n=>'<i class="fa-solid fa-'+n+'" aria-hidden="true"></i>';
  const eur=c=>"€"+(c%100?(c/100).toFixed(2):String(c/100));
  const ls={get(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
  const say=(t,k)=>{try{toast(t,k||"good")}catch(e){}};
  const owner=()=>{try{return !!((typeof LC49!=="undefined"&&LC49.owner())||Admin.active)}catch(e){return false}};
  const member=()=>{try{return typeof LC145!=="undefined"&&LC145.paying()}catch(e){return false}};
  const day=iso=>new Date(iso).toLocaleDateString("en-GB",{day:"numeric",month:"long",timeZone:"Europe/Brussels"});

  /* ---------- 3. the visitor's own money ---------- */
  const TZ={"Europe/London":"GBP","Europe/Belfast":"GBP","Europe/Jersey":"GBP","Europe/Guernsey":"GBP","Europe/Isle_of_Man":"GBP","Europe/Oslo":"NOK","Arctic/Longyearbyen":"NOK","Europe/Stockholm":"SEK","Europe/Copenhagen":"DKK","Atlantic/Faroe":"DKK","Atlantic/Reykjavik":"ISK","Europe/Warsaw":"PLN","Europe/Prague":"CZK","Europe/Budapest":"HUF","Europe/Bucharest":"RON","Europe/Zurich":"CHF","Europe/Vaduz":"CHF","Europe/Istanbul":"TRY",
    "Asia/Kolkata":"INR","Asia/Calcutta":"INR","Asia/Tokyo":"JPY","Asia/Seoul":"KRW","Asia/Shanghai":"CNY","Asia/Hong_Kong":"HKD","Asia/Singapore":"SGD","Asia/Manila":"PHP","Asia/Kuala_Lumpur":"MYR","Asia/Bangkok":"THB","Asia/Jakarta":"IDR","Asia/Jerusalem":"ILS","Asia/Tel_Aviv":"ILS","Africa/Johannesburg":"ZAR","Pacific/Auckland":"NZD","Pacific/Honolulu":"USD",
    "America/Toronto":"CAD","America/Montreal":"CAD","America/Vancouver":"CAD","America/Edmonton":"CAD","America/Winnipeg":"CAD","America/Halifax":"CAD","America/Regina":"CAD","America/St_Johns":"CAD","America/Moncton":"CAD","America/Whitehorse":"CAD","America/Mexico_City":"MXN","America/Monterrey":"MXN","America/Tijuana":"MXN","America/Cancun":"MXN","America/Merida":"MXN","America/Chihuahua":"MXN",
    "America/Sao_Paulo":"BRL","America/Bahia":"BRL","America/Fortaleza":"BRL","America/Recife":"BRL","America/Manaus":"BRL","America/Belem":"BRL","America/Cuiaba":"BRL","America/New_York":"USD","America/Chicago":"USD","America/Denver":"USD","America/Los_Angeles":"USD","America/Phoenix":"USD","America/Detroit":"USD","America/Anchorage":"USD","America/Boise":"USD","America/Juneau":"USD","America/Puerto_Rico":"USD"};
  function currencyOf(tz){tz=String(tz||"");return TZ[tz]||(/^Australia\//.test(tz)?"AUD":/^America\/(Indiana|Kentucky|North_Dakota)\//.test(tz)?"USD":"")}   /* "" = euro, or a country without a daily rate */
  function currency(){try{return currencyOf(Intl.DateTimeFormat().resolvedOptions().timeZone)}catch(e){return""}}
  const rates=()=>{const m=ls.get("lc155-month",null);return m&&m.fx&&typeof m.fx==="object"?m.fx:null};
  /* pure: "£8.90" for 999 cents, or "" */
  function convert(cents,cur,fx,loc){
    const r=fx&&+fx[cur];if(!cur||!(r>0)||!(cents>0))return"";const v=cents/100*r*1.03,big=v>=1000||/^(JPY|KRW|HUF|IDR|ISK)$/.test(cur);
    try{return new Intl.NumberFormat(loc||undefined,{style:"currency",currency:cur,minimumFractionDigits:big?0:2,maximumFractionDigits:big?0:2}).format(big?Math.round(v):Math.ceil(v*10)/10)}catch(e){return""}}
  const local=cents=>{const t=convert(cents,currency(),rates());return t?"about "+t:""};
  const localHTML=cents=>{const t=local(cents);return t?' <small class="lc173-fx">'+E(t)+"</small>":""};
  const payIn=()=>{const c=currency(),fx=rates();return c&&fx&&fx[c]?"You pay in "+c+". The exact amount is on the payment page.":""};

  /* ---------- 1. the offer ---------- */
  const offer=()=>{try{const s=LC155.state();return s&&s.offer||null}catch(e){return null}};
  const normal=()=>{const m=ls.get("lc155-month",null);return m&&+m.c>0?+m.c:3900};
  /* pure: which offer this account sees. first = the first month (once per account), back = had it before, member = has Pro, off = the first month is switched off */
  function kindOf(o,paying){if(paying||o&&o.why==="already_member")return"member";try{if(LC155.paused&&LC155.paused())return"member"}catch(e){}   /* LC191: a pause is not a moment to sell */
    if(!o)return"wait";if(o.why==="used")return"back";return o.why==="ok"||o.why==="sign_in"?"first":"off"}
  function plan(o){try{return LC155._t.plan(o.why==="sign_in"?Object.assign({},o,{trial_ok:true}):o,Date.now())}catch(e){return null}}
  /* one line for a chat, a card or a tour: always the month, never a number that is not the server's */
  function line(){const o=offer(),k=kindOf(o,false),l=typeof LC204!=="undefined"?LC204.line():"";if(k==="first"){const p=plan(o);if(p&&l)return l+" Or one month first, for "+eur(p.first)+".";if(p)return"Your first month of Pro: "+eur(p.first)+(p.cut?", then "+eur(p.std)+" a month":" a month")+". Cancel any time."}return"Pro: "+eur(normal())+" a month. Cancel any time."}
  /* 9.130.0: the smaller Pro buttons (a locked position, a round that is over, the community). "Try Pro free" only while this account still has its free days */
  function small(){const o=offer(),k=kindOf(o,false),p=k==="first"&&plan(o);return p&&!p.days?"Start for "+eur(p.first):k==="back"?"Start Pro":"Try Pro free"}
  const smallHTML=()=>'<span data-lc173-small>'+E(small())+"</span>";
  function cta(){const o=offer(),k=kindOf(o,false),p=k==="first"&&plan(o);return p&&typeof LC204!=="undefined"&&LC204.on()?"Open everything":p?(p.days?"Start with "+p.days+" free days":"Start my first month · "+eur(p.first)):"Start Pro"}

  /* true words only. The two TikTok quotes: from DMs to Kyenzo, December 2026, without a name because their yes for a name was not asked */
  const PROOF=[{t:"I actually think your MSPC is more advanced, and in my opinion works better than CCA.",by:"A player on TikTok. CCA: checks, captures, attacks",on:"think"},{t:"There are lots of mistakes I did and didn't notice until now.",by:"A player on TikTok, after trying the app",on:"trim"},
    {n:"+650 Elo",t:"in 2 months, with the same system.",by:"Mathijs, my first student who used all of it",on:"theory"}];
  function proof(ttt){return PROOF.find(x=>x.on===ttt)||PROOF[1]}
  const quoteHTML=q=>'<figure class="lc173-q"><blockquote>'+(q.n?"<b>"+E(q.n)+"</b> "+E(q.t):"“"+E(q.t)+"”")+"</blockquote><figcaption>"+E(q.by)+"</figcaption></figure>";
  const cat=c=>{try{const C=LC145._t.CATS;return C[c]||null}catch(e){return null}};
  const ROUTE_CAT={openings:"opening","opening-path":"opening",middlegame:"middlegame","mg-lab":"middlegame",endgame:"endgame","eg-lab":"endgame",kgames:"tactics",think:"tactics","ranked-mspc":"tactics",themes:"tactics",premove:"clock"};
  const nf=v=>Number(v||0).toLocaleString("en-GB");
  /* 9.132.0 (asked by Kyenzo on 25 Dec 2026): what is in it, the same list as his New Year message: counted from the app (LC155.counts), never typed in. x = the counts */
  function getsOf(c,x){
    const L=[c?c.promise+".":""];
    if(x&&x.op)L.push("My full opening repertoire: "+nf(x.groups)+" openings, "+nf(x.op)+" chapters, "+nf(x.lines)+" lines",x.mg?nf(x.mg)+" middlegame chapters, so you always have a plan":"",x.eg?nf(x.eg)+" endgame chapters, so you know how to finish a winning game":"",x.games?nf(x.games)+" of my own games as examples, with positions to solve":"");
    else L.push("Every course and every level open.");
    L.push("My MSPC thinking system, and a training schedule that follows every game you play, with 10 deep reviews a day","After a month you see your own numbers: before and after");
    return L.filter(Boolean)}
  function getsHTML(c){let x=null;try{x=LC155.counts()}catch(e){}
    return'<ul class="lc173-get">'+getsOf(c&&c.promise?c:c?cat(c):null,x).map(t=>"<li>"+ic("check")+" <span>"+E(t)+"</span></li>").join("")+"</ul>"}
  /* 9.134.0 (asked by Kyenzo on 26 Dec 2026): the proof stands next to the price. His own climb and his best friend's, both on Chess.com (docs/HISTORY.md has the dates) */
  const goalHTML=()=>'<p class="lc173-goal">What you get out of it: fewer big mistakes, and less chaos on every move.</p>';
  const byHTML=()=>'<p class="lc173-by"><img src="assets/images/coach/small/happy/10.webp" alt="" width="44" height="44" loading="lazy" decoding="async"><span><b>304 → 2105.</b> That is my own climb. Then I taught my best friend: <b>+650 Elo in 2 months.</b> It is all in this app.</span></p>';
  function priceHTML(o,p){
    return'<div class="lc173-price"><p class="lc173-k">'+(p.ny?"New Year price · until "+E(day(new Date(Date.parse(o.ends_at)-1000))):"Your first month")+'</p><p class="lc173-now"><b>'+E(eur(p.first))+"</b>"+(p.cut?" <s>"+E(eur(p.std))+"</s>":"")+localHTML(p.first)+"</p>"+goalHTML()+'<p class="lc173-then">'+(p.days?"<b>"+p.days+" free days first</b>, then "+(p.cut?"your first month for "+E(eur(p.first))+". After that "+E(eur(p.std)):E(eur(p.std)))+" a month, until you cancel.":"<b>One month of full Pro.</b> "+(p.cut?"Then "+E(eur(p.std))+" a month, until you cancel.":"A month, until you cancel."))+"</p>"+(p.first<8000?'<p class="lc173-anchor">One hour with a private coach costs about €80. This is a whole month of everything.</p>':"")+byHTML()+"</div>"}
  const priceNow=()=>{const o=offer(),p=o&&plan(o);return p?priceHTML(o,p):""};   /* the price block for the page of LC186 */
  /* pure on its input (tests): m = {kind, o, p, cat, elo, gain, year, month} */
  function sheetHTML(m){
    const c=m.cat,q=proof(c&&c.ttt),head=m.label?'<p class="lc173-leak is-lock">'+ic("lock")+" <span>"+E(m.label)+" is part of Pro.</span></p>":c?'<p class="lc173-leak">'+ic("triangle-exclamation")+" <span>"+E(c.pain)+(m.elo?" <b>≈ "+E(m.elo)+" Elo</b>":"")+"</span></p>":"";
    const foot='<p class="lc173-foot"><button type="button" class="lc173-lnk" data-lc173-tour>2-minute tour first</button><button type="button" class="lc173-lnk" data-lc173-ask>Ask me a question</button>'+(typeof LC205!=="undefined"?LC205.askHTML():"")+"</p>";
    if(m.kind==="first"&&m.p){const L=m.life,wr=h=>L?L.wrap(h):h,h3=c&&!m.label?"Give this one month.":"One month. Your own games. Every course.",go=E(m.p.days?"Start with "+m.p.days+" free days":"Start for "+eur(m.p.first));
      /* 9.140.0 (LC204): two ways to pay, one choice: once (lifetime access) or one month first */
      return'<div class="lc173" data-lc173="first">'+head+"<h3>"+(L?L.alt("All of Pro. You pay once.",h3):h3)+"</h3>"+(L?L.choiceHTML(eur(m.p.first))+L.priceHTML():"")+wr(priceHTML(m.o,m.p))+(m.gain||"")+getsHTML(c)+quoteHTML(q)+(L?L.payHTML():"")+wr(m.pay||"")+foot+(m.pay?'<div class="lc173-stick" data-lc173-stick><button type="button" class="btn btn-primary" data-lc173-jump>'+(L?L.alt("Get it for "+E(L.eur(+L.offer().cents)),go):go)+'</button></div>':"")+"</div>"}
    return'<div class="lc173" data-lc173="'+E(m.kind)+'">'+head+"<h3>"+(m.kind==="back"?"Good to see you back.":"Full Pro, every course.")+'</h3><div class="lc173-price"><p class="lc173-now"><b>'+E(eur(m.month))+"</b> <span>a month</span>"+localHTML(m.month)+"</p>"+goalHTML()+'<p class="lc173-then">Until you cancel. Not happy in the first 14 days? You get all your money back.</p>'+byHTML()+"</div>"+(m.gain||"")+getsHTML(c)+quoteHTML(q)+(m.life&&m.kind==="back"?m.life.raw():"")
      +'<button type="button" class="btn '+(m.life&&m.kind==="back"?"btn-ghost":"btn-primary")+' lc173-go" data-lc173-buy="monthly">'+ic("lock")+" Start Pro for "+E(eur(m.month))+" a month</button>"+(m.kind==="back"&&m.year&&!m.life?'<button type="button" class="btn btn-ghost lc173-go" data-lc173-buy="yearly">Or a whole year for '+E(eur(m.year))+"</button>":"")+foot+"</div>"}
  const yearNow=()=>{const m=ls.get("lc155-month",null);return m&&+m.y>0?+m.y:19950};
  let SH=null,OPT=null;
  function modelOf(o){const f=offer(),k=kindOf(f,false);let gain="",pay="";try{gain=LC145.gainHTML()}catch(e){}try{pay=LC155.payHTML()}catch(e){}
    return{kind:k==="wait"?"off":k,o:f,p:k==="first"?plan(f):null,cat:cat(o.cat||ROUTE_CAT[String(o.route||"")]),label:String(o.label||"").slice(0,60),life:typeof LC204!=="undefined"&&LC204.on()?LC204:null,elo:+o.elo||0,gain:gain,pay:pay,month:normal(),year:yearNow()}}
  async function open(o){
    o=o||{};OPT=o;if(member()&&!owner()){say("You already have Pro. Enjoy it.");return null}
    try{if(typeof LC139!=="undefined")LC139.reason("offer","open_"+String(o.from||"button").replace(/[^a-z0-9_]/gi,"_").toLowerCase().slice(0,24))}catch(e){}
    try{if(typeof LC94!=="undefined")LC94.step("paywall_seen")}catch(e){}
    let done=false;const wait=setTimeout(()=>{if(!done)say("One moment…","")},900);
    try{await Promise.race([Promise.all([LC155.load(),typeof LC204!=="undefined"?LC204.load():0,Promise.resolve(typeof LC145!=="undefined"&&LC145.refreshGain?LC145.refreshGain():0).catch(()=>0)]),new Promise(r=>setTimeout(r,4000))])}catch(e){}done=true;clearTimeout(wait);
    const m=modelOf(o);if(m.kind==="member"){say("You already have Pro. Enjoy it.");return null}
    if(typeof openSheet!=="function"){location.hash="#new-year";return null}
    openSheet({title:o.title||"Pro",cls:"lc173-sheet",noFocus:true,html:'<div data-lc173-box>'+sheetHTML(m)+"</div>",onMount(s){SH=s;stick()},onClose(){SH=null;if(o.onClose)o.onClose()}});
    return SH}
  function repaint(){
    /* cards and buttons that were drawn before the server's answer: the words "Pro, €39 a month" become the first month */
    try{QA("[data-lc173-card]").forEach(c=>{if(c.contains(D.activeElement))return;const h=cardHTML({cat:c.getAttribute("data-c")||"",from:c.getAttribute("data-f")||""});if(h){const x=D.createElement("div");x.innerHTML=h;if(x.firstElementChild&&x.firstElementChild.outerHTML!==c.outerHTML)c.replaceWith(x.firstElementChild)}});
      QA("[data-lc173-cta]").forEach(x=>{if(x.textContent!==cta())x.textContent=cta()});QA("[data-lc173-line]").forEach(x=>{if(x.textContent!==line())x.textContent=line()});QA("[data-lc173-small]").forEach(x=>{if(x.textContent!==small())x.textContent=small()})}catch(e){}
    try{if(typeof LC186!=="undefined")LC186.repaint()}catch(e){}
    const b=Q("[data-lc173-box]");if(b&&OPT&&!b.contains(D.activeElement)){b.innerHTML=sheetHTML(modelOf(OPT));stick()}}
  /* the start button stays in reach at the bottom of the sheet and steps aside when the real pay button (or the sign-in button) is on screen */
  let IO=null;
  function stick(){
    setTimeout(()=>{const k=Q("[data-lc173-stick]"),pay=QA("[data-lc173-box] .lc155-pay").find(x=>x.offsetParent)||Q("[data-lc173-box] .lc155-pay");if(IO){IO.disconnect();IO=null}if(!k||!pay||!W.IntersectionObserver)return;
      const t=Q("[data-lc155-ok],[data-lc204-ok]",pay)||Q("button",pay);IO=new IntersectionObserver(l=>{k.classList.toggle("is-off",l[l.length-1].isIntersecting)},{threshold:.4});IO.observe(t)},60)}
  /* the card on the schedule and in the chat: the leak, the month, one button */
  function cardHTML(o){
    o=o||{};if(member()&&!o.preview)return"";const f=offer(),k=kindOf(f,false),p=k==="first"&&plan(f),c=cat(o.cat),l=p&&typeof LC204!=="undefined"&&LC204.on()?LC204:null;let g="";try{g=LC145.gainHTML()}catch(e){}
    return'<aside class="lc173-card" data-lc173-card data-c="'+E(o.cat||"")+'" data-f="'+E(o.from||"card")+'"><p class="lc173-k">'+ic("route")+" "+(o.from==="my-month"?"Start your month":c?"The fastest way to fix this":"The fastest way to fix these leaks")+"</p><h3>"+(l?E(l.eur(+l.offer().cents))+" once, or "+E(eur(p.first))+" for one month":p?"One month of Pro for "+E(eur(p.first)):"Pro, "+E(eur(normal()))+" a month")+(l?"":localHTML(p?p.first:normal()))+"</h3><p>"+E(c?c.promise+".":(o.from==="my-month"?"Every course and every level":"Every course and level that closes the leaks above")+", and 10 deep reviews of your own games a day.")+"</p>"+g
      +(p&&p.days&&!l?'<p class="lc173-then"><b>'+p.days+" free days first.</b> Not happy in the 14 days after you start? You get all your money back.</p>":'<p class="lc173-then">Not happy in the first 14 days? You get all your money back.</p>')
      +'<div class="btn-row"><button type="button" class="btn btn-primary" data-lc173-open="'+E(o.from||"card")+'" data-c="'+E(o.cat||"")+'">'+E(cta())+'</button><button type="button" class="btn btn-quiet btn-sm" data-lc173-tour>See it first: 2-minute tour</button></div></aside>'}

  /* ---------- 2. the net under the older buttons ---------- */
  /* may this Pro checkout go to Stripe as it is? The year only after the first month (o.year) or for somebody who had it; the normal month only then too */
  function passes(tier,o,k){return Number(tier)===3||!!(o&&(o.year||o.go))||k==="back"||k==="off"||k==="wait"&&!!(o&&o.confirmed)}
  function net(){
    try{if(typeof LC44!=="undefined"&&LC44.checkout&&!LC44.__lc173){LC44.__lc173=true;const co=LC44.checkout,buy=LC44.buy;
      LC44.checkout=async function(pl,tier,o){if(!owner()){try{await LC155.load()}catch(e){}if(!passes(tier,o,kindOf(offer(),false))){open({from:"checkout"});return false}}return co.call(LC44,pl,tier,o)};
      LC44.buy=function(pl){if(!owner()&&!passes(2,null,kindOf(offer(),false))){open({from:"buy"});return true}return buy.apply(LC44,arguments)};
      if(typeof LC36!=="undefined"&&LC36.support)LC36.support.checkout=LC44.checkout}}catch(e){console.error("lc173 net",e)}
    try{if(typeof LC90!=="undefined"&&!LC90.__lc173){LC90.__lc173=true;const op=LC90.open;LC90.open=function(o){if(o&&(o.preview||o.cfg||o.from==="vip"||o.vip))return op.apply(LC90,arguments);const k=kindOf(offer(),false);if(k==="off")return op.apply(LC90,arguments);return open({from:o&&(o.from||o.src)||"trial"})}}}catch(e){}
  }

  /* ---------- 4. the short road ---------- */
  const road=()=>{try{const c=LC140.cfg&&LC140.cfg();return c&&c.road==="tour"?"tour":"short"}catch(e){return"short"}};
  const short=()=>road()==="short";

  function onClick(e){const t=e.target;if(!t||!t.closest)return;let b;
    if(b=t.closest("[data-lc173-open]")){e.preventDefault();e.stopPropagation();try{if(typeof LC138!=="undefined")LC138.step("pro_click").catch(()=>{})}catch(x){}open({from:b.getAttribute("data-lc173-open"),cat:b.getAttribute("data-c")||"",elo:+b.getAttribute("data-elo")||0});return}
    if(t.closest("[data-lc173-jump]")){e.preventDefault();const x=QA("[data-lc173-box] .lc155-pay").find(y=>y.offsetParent);if(x){/* 9.140.0: to the payment, also without an account (it opened the sign-in) */x.scrollIntoView({block:"start",behavior:W.matchMedia&&matchMedia("(prefers-reduced-motion:reduce)").matches?"auto":"smooth"});const c=Q("[data-lc155-ok],[data-lc204-ok]",x);if(c)setTimeout(()=>c.focus({preventScroll:true}),420)}return}
    if(b=t.closest("[data-lc173-buy]")){e.preventDefault();const y=b.getAttribute("data-lc173-buy")==="yearly";try{if(SH)SH.close()}catch(x){}try{LC44.checkout(y?"yearly":"monthly",2,{go:true,year:y})}catch(x){location.hash="#upgrades"}return}
    if(t.closest("[data-lc173-tour]")){e.preventDefault();try{if(SH)SH.close()}catch(x){}try{LC132.start("offer","","pro")}catch(x){location.hash="#pro-tour"}return}
    if(t.closest("[data-lc173-ask]")){e.preventDefault();try{if(SH)SH.close()}catch(x){}setTimeout(()=>{try{LC129.open()}catch(x){location.hash="#coach-chat"}},120)}
  }
  function css(){if(Q("#lc173-css"))return;const s=D.createElement("style");s.id="lc173-css";
    s.textContent=".lc173{display:grid;gap:18px}.lc173>*{margin:0}.lc173 h3{font-size:clamp(24px,6.4vw,30px);line-height:1.15;letter-spacing:-.01em;color:#f8fafc;text-wrap:balance}.lc173-leak{display:flex;gap:10px;align-items:baseline;color:#fecaca}.lc173-leak i{color:#f87171}.lc173-leak b{white-space:nowrap;color:#fca5a5}.lc173-leak.is-lock,.lc173-leak.is-lock i{color:#7dd3fc}"
      +".lc173-price{border-radius:18px;padding:18px;background:linear-gradient(160deg,#0c2a40,#0f172a 70%);box-shadow:inset 0 0 0 1px rgba(56,189,248,.45)}.lc173-price p{margin:0}.lc173-k{color:#7dd3fc;font-weight:600;font-size:15px}.lc173-now{display:flex;flex-wrap:wrap;gap:4px 12px;align-items:baseline;color:#94a3b8}.lc173-now b{font-size:46px;line-height:1.1;letter-spacing:-.03em;color:#f8fafc}.lc173-now s{font-size:22px;color:#94a3b8}.lc173-fx{color:#94a3b8;font-size:15px;font-weight:400}.lc173-then{color:#cbd5e1}.lc173-price .lc173-then{margin-top:6px}.lc173-price .lc173-goal{margin:6px 0 0!important;font-size:17px;font-weight:600;color:#f8fafc}.lc173-by{display:flex;gap:12px;align-items:center;margin-top:12px!important;padding-top:12px;border-top:1px solid rgba(56,189,248,.25);color:#cbd5e1;font-size:15px;line-height:1.45}.lc173-by img{width:44px;height:44px;border-radius:50%;object-fit:cover;flex:none}.lc173-by b{color:#f8fafc}.lc173-anchor{margin-top:10px;padding-top:10px;border-top:1px solid rgba(56,189,248,.25);color:#94a3b8;font-size:15px}"
      +".lc173-get{list-style:none;padding:0;display:grid;gap:10px}.lc173-get li{display:flex;gap:12px;align-items:baseline;color:#e2e8f0;line-height:1.45}.lc173-get i{color:#38bdf8}.lc173-q{margin:0;padding:2px 0 2px 16px;border-left:3px solid #38bdf8}.lc173-q blockquote{margin:0;font-size:18px;line-height:1.4;color:#f1f5f9}.lc173-q b{font-size:22px;color:#7dd3fc}.lc173-q figcaption{margin-top:4px;color:#94a3b8;font-size:14px}"
      +".lc173 .lc155-pay{scroll-margin-top:84px}.lc173-stick{position:sticky;bottom:-20px;z-index:2;margin:0 -20px -20px!important;padding:22px 20px 18px;background:linear-gradient(rgba(16,24,40,0),#101828 30%);transition:opacity .18s}.lc173-stick .btn{width:100%;min-height:54px;font-size:17px}.lc173-stick.is-off{opacity:0;pointer-events:none;visibility:hidden}.lc173-go{width:100%;min-height:54px;font-size:17px}.lc173-foot{display:flex;flex-wrap:wrap;gap:4px 20px;justify-content:center}.lc173-lnk{min-height:44px;padding:0 4px;border:0;background:none;color:#7dd3fc;font:inherit;font-size:15px;text-decoration:underline;text-underline-offset:3px;cursor:pointer}"
      +".lc173-card{display:grid;gap:12px;margin:18px 0;padding:20px;border-radius:18px;background:linear-gradient(160deg,#0c2a40,#0f172a 70%);box-shadow:inset 0 0 0 1px rgba(56,189,248,.45)}.lc173-card>*{margin:0}.lc173-card h3{font-size:24px;line-height:1.2;color:#f8fafc}.lc173-card .btn-primary{min-height:52px}@media(max-width:520px){.lc173-card .btn{width:100%}}";
    D.head.appendChild(s)}
  function init(){try{css();net();D.addEventListener("click",onClick,true)}catch(e){console.error("lc173",e)}}
  /* the pages with the offer on them ask for the price right away (home, community, upgrades and account do that in LC155) */
  function afterRender(){const r=String(location.hash||"").replace(/^#/,"").split(/[?&\/]/)[0];if(/^(my-plan|system|schedule|dm|coach-chat|pro-tour|openings|middlegame|endgame|kgames|ranked-mspc|vip)$/.test(r)&&!offer())setTimeout(()=>{try{LC155.load()}catch(e){}},250)}
  return{init:init,afterRender:afterRender,version:VERSION,open:open,cardHTML:cardHTML,line:line,cta:cta,small:small,smallHTML:smallHTML,local:local,localHTML:localHTML,payIn:payIn,quoteHTML:quoteHTML,proof:proof,byHTML:byHTML,priceHTML:priceNow,getsHTML:getsHTML,repaint:repaint,short:short,kind:()=>kindOf(offer(),member()),
    _t:{getsOf:getsOf,kindOf:kindOf,passes:passes,convert:convert,currencyOf:currencyOf,sheetHTML:sheetHTML,PROOF:PROOF,eur:eur}};
})();
/*@@end lc173*/
