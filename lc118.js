/*@@module lc118*/
const LC118=(()=>{
  "use strict";
  /* LC118 (build 9.87.0): a free game review, deep coaching for one token.
     1. The Trim review itself (Stockfish on the device: every move classified Brilliant !!, Great !, Best ★, Good ✓, Inaccuracy ?!,
        Mistake ?, Blunder ??, Missed, the accuracy, the key moments with the better move) is FREE and unlimited: V34.trimGate no
        longer takes a token, and LC39's library starts the review by itself again. The report opens with a "Move classifications"
        table per side (the same icons as the move list, V6Core.reviewIcon).
     2. Deep coaching costs 1 token per game: the Interrogation (M -> S -> P -> C on every mistake, then "Where your thinking broke")
        and the "✨ Deeper with AI" explanation in Trim. The token is taken once per game (Quota.spend: the Arena server, daily pocket
        first, then the bonus pocket; the same game on the same day is never charged twice; this device also remembers the games it
        paid for, 30 days). Before the charge a sheet says what it costs and how many tokens are left; at 0 tokens it shows when the
        next daily token arrives, the Token Refill Shop and Pro. Owner, admin and unlimited (VIP) members pay nothing.
     3. LC118.charge(ref, what) is the one way to take a token for a feature (LC63's Weakness Challenger uses it). */
  const VERSION="9.87.0";
  const D=document,Q=(s,r)=>(r||D).querySelector(s);
  const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const ic=n=>{try{return icon(n)}catch(e){return""}};
  const say=(m,k)=>{try{toast(m,k||"")}catch(e){}};
  const rd=(k,d)=>{try{const v=Store.get(k,d);return v==null?d:v}catch(e){return d}},wr=(k,v)=>{try{Store.set(k,v)}catch(e){}};
  const PAID="lc118-paid",COST=1,KEEP=30*864e5;
  const route=()=>String(location.hash||"").replace(/^#/,"").split(/[?&\/]/)[0];

  /* ---------- tokens ---------- */
  function free(){try{if(Admin.active)return true}catch(e){}try{if(Quota.unlimited())return true}catch(e){}return false}
  function balance(){
    if(free())return Infinity;
    let n=0;try{n=Math.max(0,+Quota.leftNow()||0)+Math.max(0,+Quota.bonusNow()||0)}catch(e){try{n=Credits.balance()}catch(x){n=0}}
    return Number.isFinite(n)?n:0;
  }
  const paidList=()=>{const o=rd(PAID,{})||{},now=Date.now();Object.keys(o).forEach(k=>{if(now-(+o[k]||0)>KEEP)delete o[k]});return o};
  const isPaid=ref=>!!paidList()[ref];
  function markPaid(ref){const o=paidList();o[ref]=Date.now();wr(PAID,o)}
  /* one token for one thing; never throws. {ok:true} | {ok:false, blocked:true, resetsAt} | {ok:false, error} */
  async function charge(ref,what){
    ref=String(ref||"").replace(/[^\w:|.-]/g,"").slice(0,110)||("x"+Date.now().toString(36));
    if(free())return{ok:true,free:true};
    if(isPaid(ref))return{ok:true,again:true};
    let r=null;try{r=await Quota.spend("interrogation","c:"+ref)}catch(e){r=null}
    if(r&&r.ok){markPaid(ref);try{Credits.resetIfNeeded();Quota.refreshChip&&Quota.refreshChip()}catch(e){}try{Telemetry.log({e:"tok",x:"lc118-"+(what||"coach")})}catch(e){}return{ok:true,charged:r.charged!==false}}
    if(r&&r.blocked)return{ok:false,blocked:true,resetsAt:r.resetsAt};
    return{ok:false,error:"server"};
  }
  function whenNext(at){const mins=Math.max(1,Math.ceil(((+at||0)-Date.now())/6e4));return mins>=90?Math.round(mins/60)+" hours":mins+" minutes"}
  /* the sheet before a charge: resolves true (go) or false (not now) */
  function confirm(o){
    return new Promise(res=>{
      const n=balance();let done=false;const fin=v=>{if(done)return;done=true;res(v)};
      if(n===Infinity){fin(true);return}
      const empty=n<COST;let next="";try{next=whenNext(Quota.resetsAt())}catch(e){}
      const html='<div class="lc118-sheet" data-lc118-sheet>'
        +'<p class="lc118-what">'+E(o.what)+'</p>'
        +'<div class="lc118-bal"><span>'+ic("coins")+' Your tokens</span><b data-lc118-bal>'+n+'</b></div>'
        +(empty
          ?'<p><b>You have no tokens left right now.</b> Your next daily token arrives in '+E(next)+' (00:00 UTC). Tokens you buy never expire.</p>'
            +'<div class="btn-row"><button type="button" class="btn btn-primary" data-lc118-go="shop">'+ic("coins")+' Open the Token Refill Shop</button><button type="button" class="btn btn-gold" data-lc118-go="pro">'+ic("crown")+' Upgrade to Pro: 10 tokens a day</button>'+(o.alt?'<button type="button" class="btn btn-ghost" data-lc118-go="alt">'+E(o.alt)+'</button>':'')+'</div>'
          :'<p>'+E(o.cost||"This costs 1 token.")+' You keep '+(n-COST)+' after it.</p>'
            +'<div class="btn-row"><button type="button" class="btn btn-primary" data-lc118-go="yes">'+E(o.yes||"Use 1 token")+'</button><button type="button" class="btn btn-ghost" data-lc118-go="no">'+E(o.no||"Not now")+'</button>'+(o.alt?'<button type="button" class="btn btn-ghost" data-lc118-go="alt">'+E(o.alt)+'</button>':'')+'</div>')
        +'</div>';
      const sh=openSheet({title:o.title||"Deep coaching",cls:"lc118-wrap",noFocus:true,html:html,onClose:()=>fin(false),onMount(s){
        s.el.addEventListener("click",e=>{
          const b=e.target.closest&&e.target.closest("[data-lc118-go]");if(!b)return;const g=b.getAttribute("data-lc118-go");
          if(g==="yes"){fin(true);s.close()}
          else if(g==="no"){fin(false);s.close()}
          else if(g==="alt"){fin("alt");s.close()}
          else if(g==="shop"){fin(false);s.close();try{LC44.shop()}catch(x){location.hash="#upgrades"}}
          else if(g==="pro"){fin(false);s.close();try{LC85.upgrade({src:"tokens"})}catch(x){location.hash="#upgrades"}}
        });
      }});
      if(!sh)fin(false);
    });
  }
  /* ask, then charge: true when the feature may run */
  async function gate(ref,o){
    if(free()||isPaid(ref))return true;
    const go=await confirm(o);
    if(go==="alt")return"alt";
    if(!go)return false;
    const r=await charge(ref,o.kind);
    if(r.ok){say(r.again?"Already paid for this game: no token taken.":"1 token used. "+(o.ok||"Let's go."),"good");return true}
    if(r.blocked){const again=await confirm(Object.assign({},o,{what:"Your tokens ran out on the server."}));return again==="alt"?"alt":false}
    say("The token could not be taken right now. Check your connection and try again.","bad");return false;
  }

  /* ---------- 1. the free review ---------- */
  const KINDS=[["brilliant","!!","Brilliant"],["great","!","Great"],["best","★","Best"],["good","✓","Good"],["missed","⟳","Missed chance"],["inaccuracy","?!","Inaccuracy"],["mistake","?","Mistake"],["blunder","??","Blunder"]];
  function counts(items){
    const out={w:{},b:{},acc:{w:[],b:[]}};KINDS.forEach(k=>{out.w[k[0]]=0;out.b[k[0]]=0});
    (items||[]).forEach((it,i)=>{
      let k=null;try{const r=V6Core.reviewIcon(it,items[i-1],cp=>Engine.winPct(cp));k=r&&r.k}catch(e){k=it.brill||it.cls}
      const c=it.color==="b"?"b":"w";if(k&&out[c][k]!=null)out[c][k]++;
      if(Number.isFinite(+it.acc))out.acc[c].push(+it.acc);
    });
    const avg=a=>a.length?Math.round(a.reduce((s,x)=>s+x,0)/a.length):null;
    out.accW=avg(out.acc.w);out.accB=avg(out.acc.b);return out;
  }
  function tableHTML(A){
    if(!A||!A.review||!A.review.items)return"";
    const c=counts(A.review.items),h=A.headers||{};
    const nm=(s,d)=>E(String(s||d).slice(0,24));
    return'<section class="lc118-cls" aria-label="Move classifications"><div class="lc118-cls-h"><h3>'+ic("chess")+' Move classifications</h3><span class="lc118-free">Free</span></div>'
      +'<table><thead><tr><th></th><th>'+nm(h.White,"White")+(A.user==="w"?" (you)":"")+'</th><th>'+nm(h.Black,"Black")+(A.user==="b"?" (you)":"")+'</th></tr></thead><tbody>'
      +(c.accW!=null||c.accB!=null?'<tr class="lc118-acc"><td>Accuracy</td><td>'+(c.accW!=null?c.accW+"%":"–")+'</td><td>'+(c.accB!=null?c.accB+"%":"–")+'</td></tr>':'')
      +KINDS.map(k=>'<tr><td><span class="t v6-k v6-k-'+k[0]+'">'+E(k[1])+'</span> '+E(k[2])+'</td><td>'+c.w[k[0]]+'</td><td>'+c.b[k[0]]+'</td></tr>').join("")
      +'</tbody></table><p class="small muted">Stockfish on your device classified every move. Reviews are free and unlimited.</p></section>';
  }
  function coachCardHTML(A){
    if(!A||!A.review)return"";
    const mine=A.review.items.filter(it=>it.color===A.user&&(it.cls==="blunder"||it.cls==="mistake"));
    const sig=(()=>{try{return gameSig(A)}catch(e){return""}})(),paid=free()||isPaid(sig),n=balance();
    return'<section class="lc118-coach" aria-label="Deep coaching"><h3>'+ic("graduation-cap")+' Deep coaching for this game</h3>'
      +'<p class="small">Coach Lanckriet walks you through '+(mine.length?(mine.length===1?"your mistake":"your "+mine.length+" mistakes"):"the key moments")+' with MSPC before Stockfish shows the answer, then tells you where your thinking broke'+((typeof LC92!=="undefined"&&LC92.on&&LC92.on())?", and your AI key explains each one deeper":"")+'.</p>'
      +'<div class="btn-row"><button type="button" class="btn btn-primary btn-sm" data-lc118="coach"'+(mine.length?"":" disabled")+'>'+ic("circle-question")+(paid?" Start deep coaching":" Start deep coaching · 1 token")+'</button><span class="small muted" data-lc118-tok>'+(n===Infinity?"Unlimited":"You have "+n+" token"+(n===1?"":"s"))+'</span></div>'
      +(mine.length?"":'<p class="small muted">No mistakes or blunders on your side: nothing to coach in this game.</p>')+'</section>';
  }
  function wrapV34(){
    try{
      if(typeof V34==="undefined"||V34.__lc118)return;V34.__lc118=true;
      V34.__trimGatePaid=V34.trimGate;
      V34.trimGate=async function(T){try{V34.paintQuota(T)}catch(e){}return true};
      V34.quotaText=function(){const n=balance();return"Game review: free and unlimited. Deep coaching: 1 token per game ("+(n===Infinity?"unlimited":n+" token"+(n===1?"":"s")+" left")+")."};
      const ox=V34.reportExtra;
      V34.reportExtra=function(T){let rest="";try{rest=ox.call(V34,T)||""}catch(e){}const A=T&&T.A;return tableHTML(A)+coachCardHTML(A)+rest};
    }catch(e){console.error("lc118 v34",e)}
  }
  /* ---------- 2. deep coaching behind one token ---------- */
  function wrapIQ(){
    try{
      if(typeof TrimInterrogation!=="function"||TrimInterrogation.__lc118)return;
      const orig=TrimInterrogation;
      const w=function(T){
        const iq=orig(T),start=iq.start;
        iq.start=async function(){
          const A=T&&T.A;let sig="";try{sig=gameSig(A)}catch(e){}
          const ok=await gate(sig,{kind:"coach",title:"Deep coaching",what:"Coach Lanckriet walks through every mistake of this game with you: Move, Specifics, Priorities, Calculation, then where your thinking broke.",cost:"Deep coaching for this game costs 1 token, once.",yes:"Start · 1 token",ok:"Deep coaching is open for this game."});
          if(ok!==true)return;
          try{repaint(T)}catch(e){}
          return start.apply(this,arguments);
        };
        return iq;
      };
      w.__lc118=true;TrimInterrogation=w;
    }catch(e){console.error("lc118 iq",e)}
  }
  function repaint(T){
    const A=T&&T.A;if(!A)return;const c=Q(".lc118-coach",T.view);if(c){const t=D.createElement("div");t.innerHTML=coachCardHTML(A);c.replaceWith(t.firstElementChild)}
  }
  let passing=false;
  async function onClick(e){
    const b=e.target.closest&&e.target.closest("[data-lc118]");
    if(b&&b.getAttribute("data-lc118")==="coach"){
      e.preventDefault();const T=V34.curT;if(!T||!T.iq){say("Run the review first.");return}
      T.iq.start();return;
    }
    /* the ✨ AI explanation inside Trim is deep coaching too */
    const x=e.target.closest&&e.target.closest('[data-lc92="explain"]');
    if(x&&!passing&&route()==="trim"){
      const T=V34.curT,A=T&&T.A;let sig="";try{sig=A&&A.moves.length?gameSig(A):""}catch(er){}
      if(!sig||free()||isPaid(sig))return;
      e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();
      const ok=await gate(sig,{kind:"ai",title:"Deep coaching",what:"A deeper explanation of this mistake by your AI key, built on the board and Stockfish's lines. Paying once opens deep coaching for this whole game.",cost:"Deep coaching for this game costs 1 token, once.",yes:"Explain · 1 token"});
      if(ok===true){passing=true;try{x.click()}finally{passing=false}try{repaint(T)}catch(er){}}
    }
  }
  function css(){
    if(Q("#lc118-css"))return;const s=D.createElement("style");s.id="lc118-css";
    s.textContent=".lc118-cls,.lc118-coach{border:1px solid #334155;background:#0f172a;border-radius:12px;padding:12px 14px;margin:0 0 12px}.lc118-cls-h{display:flex;align-items:center;justify-content:space-between;gap:8px}.lc118-cls h3,.lc118-coach h3{margin:0 0 6px;font-size:16px}.lc118-free{font-size:12px;font-weight:700;color:#4ade80;border:1px solid #166534;border-radius:999px;padding:2px 10px}.lc118-cls table{width:100%;border-collapse:collapse;font-size:14px}.lc118-cls th,.lc118-cls td{padding:5px 6px;border-bottom:1px solid #1e293b;text-align:right}.lc118-cls th:first-child,.lc118-cls td:first-child{text-align:left}.lc118-cls .lc118-acc td{font-weight:700;color:#38bdf8}.lc118-cls th{color:#94a3b8;font-weight:600;max-width:120px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.lc118-coach .btn-row{align-items:center}.lc118-sheet .lc118-bal{display:flex;justify-content:space-between;align-items:center;padding:10px 12px;border-radius:10px;background:#0f172a;border:1px solid #334155;margin:8px 0}.lc118-sheet .lc118-bal b{font-size:20px;color:#fbbf24}.lc118-sheet .btn{min-height:44px}.lc118-what{margin:0}";
    D.head.appendChild(s);
  }
  function init(){
    try{css();wrapV34();wrapIQ();D.addEventListener("click",onClick,true)}catch(e){console.error("lc118",e)}
  }
  function afterRender(r){try{wrapV34();wrapIQ();if(r==="trim"){const el=Q("#an-quota");if(el)el.textContent=V34.quotaText()}}catch(e){}}
  return{init:init,afterRender:afterRender,charge:charge,gate:gate,confirm:confirm,balance:balance,isPaid:isPaid,version:VERSION,_t:{counts:counts,tableHTML:tableHTML,coachCardHTML:coachCardHTML,KINDS:KINDS,markPaid:markPaid}};
})();
/*@@end lc118*/
