/*@@module lc41*/
const LC41=(()=>{
  "use strict";
  /* LC41: the upgrade page answers "What do I get with Pro / VIP?" with fixed text and the questions people ask before they join. No bot, no AI cost. */
  const Q=(s,r)=>(r||document).querySelector(s);
  const PRO=[
    "The whole library: every repertoire (Colle-Koltanowski, Caro-Kann, Semi-Slav, Vienna & 1.e4, and small courses on the London, the Bird and the Dutch), the Middlegame Foundations and Masterclass, the Opening Vault and the endgames",
    "The MSPC trainer on Kyenzo’s own games without a daily limit, the Labs, Ranked MSPC and the Blunder Bootcamp",
    "10 tokens a day (about 300 a month): deep coaching on 10 of your own games. They refresh every day: use them or lose them",
    "Your questions about your own games in the community, answered by Kyenzo",
    "No ads"];
  const VIP=[
    "Everything in Pro",
    "Your tokens upfront: 500 for every paid month, or 7,000 at once for every paid year. They do not expire",
    "The Lanckriet Chess Student title and a blue profile border, for as long as your subscription is active",
    "Priority in live streams and the community"];
  const FAQ=[
    ["Which one should I pick, Pro or VIP?","Pro is the right start for most players: the whole library and 10 tokens a day cover regular training. Pick VIP if you want deep coaching on many games in one go, for example after a tournament weekend, because your tokens arrive upfront and never expire, and you want the Student title and the priority."],
    ["What is a token?","A game review is always free. A token pays for the deep coaching on one game: the questions that find why you played the move. Free gives you 1 a day (3 a day in your first week), Pro gives you 10 a day, and you can add more any time with token packs, starting at 3 tokens for €1."],
    ["I am not sure this works for my level.","The app is built for players from beginner to 2000 ELO, and every course has levels, so you start where you are. The method comes from Kyenzo, who went from 304 to 2105 Rapid on Chess.com in 2 years and 10 months. One of his students gained 650 rating points in 2 months."],
    ["Can I try it before I pay?","Yes. Every game review is free, and the Free plan includes a training schedule from your own mistakes and level 1 of every course. Use them, see what the app finds in your own games, then decide."],
    ["How is this different from videos and puzzle apps?","Videos show you how a strong player thinks. Puzzle apps give you positions. This app looks at your own games, shows the exact move where you lose, and trains the habit that stops it: MSPC (Move, Specifics, Priorities, Calculation)."],
    ["Is it worth it next to a private coach?","A private coach costs around €80 an hour and is not there at 2 a.m. after a painful loss. Pro costs less a month than one hour of coaching, is there day and night, and works on your own games. It does not replace a coach who watches you live: it gives you guided practice every single day."],
    ["Can I cancel?","Yes, any time, with the subscription link in your membership. Your plan stays active until the end of the period you paid for."],
    ["Does the price go up later?","You see every amount and every date before you pay: your first month, and what a month costs after it. The first month comes off the price of lifetime access, as long as there are places. A yearly launch price stays the same for as long as your subscription stays active."],
    ["How do I get access after I pay?","Sign in with the same email you used at checkout. Your membership switches on by itself, and VIP tokens appear in your wallet when you sign in."],
    ["Can I give it to a friend?","Yes, as a surprise: a month of Pro or lifetime access, paid once, nothing renews. You get a card with a secret link to send or print, and their time only starts when they open it (Gift a Friend on this page)."],
    ["My question is not here.","Send a message to @lanckrietchess on Instagram. Kyenzo reads them himself."]];
  const E=v=>String(v==null?"":v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const li=a=>"<ul>"+a.map(x=>"<li>"+E(x)+"</li>").join("")+"</ul>";
  function css(){
    if(Q("#lc41-css"))return;const s=document.createElement("style");s.id="lc41-css";
    s.textContent='.lc41-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:12px;margin:12px 0}'
    +'.lc41-card{border:1px solid rgba(148,163,184,.25);border-radius:14px;padding:14px;background:rgba(15,23,42,.35)}.lc41-card.vip{border-color:rgba(251,191,36,.55)}'
    +'.lc41-card h4{margin:0 0 4px}.lc41-card .lc41-price{margin:0 0 8px;font-size:.9rem;opacity:.85}.lc41-card ul{margin:0;padding-left:1.1rem;display:grid;gap:6px}'
    +'.lc41-note{font-size:.85rem;opacity:.8;margin:6px 0 14px}.lc41 details{border-top:1px solid rgba(148,163,184,.2)}.lc41 summary{min-height:44px;display:flex;align-items:center;cursor:pointer;font-weight:700}'
    +'.lc41 details p{margin:0 0 12px}.lc41 .btn-row{margin-top:14px}';
    document.head.appendChild(s);
  }
  /* 9.126.0: today's prices (LC34, the live pricing call), the later price in words */
  function price(vip){
    if(!vip)try{if(LC173.kind()==="first")return LC173.line()}catch(e){}   /* 9.129.0: the first month first */
    let p=null;try{p=LC34._t.pricingNow();if(vip)p=p.vip}catch(e){}
    const e=c=>"€"+(c/100).toFixed(c%100?2:0),Y=p&&p.yearly,t=p&&p.tranche||4,y=Y&&(+Y[t-1]||+p.base),b=p&&+p.base,m=p&&+p.monthly;
    if(!(y&&m)||(vip?b<59000:b<39900))return vip?"€59 a month, or €299.50 a year for the first 100 members (€599 after the first 300)":"€39 a month, or €199.50 a year for the first 100 members (€399 after the first 300)";
    return e(m)+" a month, or "+e(y)+" a year"+(y<b?" (now; "+e(b)+" after the first 300 members)":"");
  }
  function body(inSheet){
    return'<div class="lc41"><h3>What do I get with Pro and VIP?</h3>'
      +'<div class="lc41-grid"><article class="lc41-card"><h4>Pro</h4><p class="lc41-price">'+price(0)+'</p>'+li(PRO)+'</article>'
      +'<article class="lc41-card vip"><h4>VIP</h4><p class="lc41-price">'+price(1)+'</p>'+li(VIP)+'</article></div>'
      
      +'<h3>Questions people ask before they join</h3>'
      +FAQ.map(x=>"<details><summary>"+E(x[0])+"</summary><p>"+E(x[1])+"</p></details>").join("")
      +'<div class="btn-row">'+(inSheet?'<a class="btn btn-primary" href="#upgrades" data-close>See the plans</a>':'<button type="button" class="btn btn-primary" data-scroll="up-paths">See the plans</button>')+'</div></div>';
  }
  function html(){css();return'<section class="section" id="up-bot"><div class="panel pad">'+body(false)+'</div></section>'}
  function sheet(){css();if(typeof openSheet==="function")openSheet({title:"Pro and VIP",cls:"lc41-sheet",noFocus:true,html:body(true)})}
  return{html:html,sheet:sheet,_t:{FAQ:FAQ}};
})();
/*@@end lc41*/
