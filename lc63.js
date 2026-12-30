/*@@module lc63*/ const LC63=(()=>{
  "use strict";
  /* LC63 (build 9.33.0): the two sparring modes on the bot page (#bot) and their token price.
     a) "Normal bot game" (was "Spot My Weaknesses"): a normal game at the chosen level, FREE since 9.87.0. Afterwards Trim sharpens your Alarm Signals and Working Points.
     b) "Weakness Challenger" (was "Be My Sparring Partner"), 1 token since 9.87.0, taken by LC118.gate before the game: reads your most urgent Working Point and the Alarm Signal that belongs to it. The bot plays a solid game
        with NO random slips until that alarm is on the board (LC61.detect). Then, once, it plays its second-best move (a subtle slip) to see
        whether you punish it. The bot's move choice is patched in botTurn (LC63.sparTurn / LC63.used).
     9.87.0: the token goes through LC118.charge (the Arena server, daily pocket first; never in admin mode). */
  const Q=(s,r)=>(r||document).querySelector(s);
  const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const say=(m,k)=>{try{toast(m,k||"")}catch(e){}};
  const route=()=>String(location.hash||"").replace(/^#/,"").split(/[?&\/]/)[0];
  const COST=1;
  let mode="plain",target=null,errAt=0,fromPanel=false;

  function topAlarm(){
    let p=null;try{p=Framework.ranked()[0]}catch(e){}
    const A=LC61.ALARM;let id="";
    try{const map=Store.get("lc61-al",{})||{};if(p&&map[p.id]&&A[map[p.id]])id=map[p.id]}catch(e){}
    if(!id&&p){id=Object.keys(A).filter(k=>k!=="loose"&&A[k].letter===p.cat)[0]||""}
    if(!id)id="tension";
    const pt=p?String(p.text||""):"";return{id:id,label:A[id].label,point:pt,letter:/endgame/i.test(pt)?"E":p&&/^[MSPCT]$/.test(p.cat)?p.cat:"P"};
  }
  const why=t=>{try{return LC201.why(t.letter)}catch(e){return""}};
  /* called by the bot before every bot move: {solid:true} = no random slips, {err:true} = play the subtle slip now */
  function sparTurn(fen,studentSide,plies){
    if(mode!=="spar"||!target)return null;
    const out={solid:true,letter:target.letter};                      /* 9.138.0: LC201 picks human moves that ask this question */
    if(errAt)return out;
    if(plies<8)return out;                                           /* never in the first moves: the game must be solid and equal first */
    let al=[];try{al=LC61.detect(fen,studentSide)}catch(e){}
    if(al.some(a=>a.id===target.id))out.err=true;
    return out;
  }
  function used(plies){errAt=plies||1;say("Sparring: your alarm “"+(target&&target.label||"")+"” is on the board. I just gave you a chance. Did you see it?","")}

  /* 9.87.0: a normal bot game is FREE; the Weakness Challenger (the sparring mode that waits for YOUR detected weakness) costs 1 token,
     checked and taken before the game starts (LC118.gate: what it targets, your balance, the token; at 0 tokens the shop and Pro). */
  function hasWeakness(){try{return !!Framework.ranked()[0]}catch(e){return false}}
  async function charge(m){
    if(m!=="spar")return true;
    try{if(Admin.active)return true}catch(e){}
    const t=topAlarm();
    if(!hasWeakness()){
      try{
        openSheet({title:"Weakness Challenger",cls:"lc118-wrap",noFocus:true,html:'<div class="lc118-sheet"><p>The Weakness Challenger plays against <b>your</b> detected weaknesses, and none are detected yet.</p><p class="small muted">Review one of your games first (free). Your weaknesses become Working Points, and the Challenger targets the most urgent one.</p><div class="btn-row"><a class="btn btn-primary" href="#trim" data-close>Review a game (free)</a><button type="button" class="btn btn-ghost" data-lc63="plain" data-close>Play a normal bot game (free)</button></div></div>'});
      }catch(e){}
      return false;
    }
    if(typeof LC118==="undefined"){
      let bal=0;try{bal=Credits.balance()}catch(e){bal=0}
      if(!(bal>=COST)){say("You need "+COST+" token for the Weakness Challenger.","bad");try{location.hash="#upgrades"}catch(e){}return false}
      try{Credits.spend(COST);App.save()}catch(e){return false}
      return true;
    }
    const ok=await LC118.gate("wc"+Date.now().toString(36),{kind:"bot",title:"Weakness Challenger",
      what:"A full game against a bot that plays like a person and looks for your weak spot"+(t.point?", “"+t.point+"”":"")+". "+why(t)+" And when your alarm “"+t.label+"” is on the board, it gives you one chance.",
      cost:"One Weakness Challenger game costs 1 token.",yes:"Start the Challenger · 1 token",alt:"Play a normal bot game (free)",ok:"The Weakness Challenger is on."});
    if(ok==="alt"){start("plain");return false}
    return ok===true;
  }
  async function start(m){
    if(!(await charge(m)))return;
    mode=m;errAt=0;target=m==="spar"?topAlarm():null;
    const b=Q('[data-bt="new"]');if(!b){say("Open the bot page first.");return}
    fromPanel=true;b.click();fromPanel=false;
    say(m==="spar"?"Weakness Challenger started. Watch for your alarm: “"+target.label+"”.":"Normal bot game started. It is free. I will find your weak spots afterwards.","good");
    paint();
  }
  function paint(){
    if(route()!=="bot")return;
    const bt=Q("#bt");if(!bt)return;                                   /* inside the bot page's own column: the page orders its children board-first on phones */
    let c=Q("[data-lc63-modes]");
    const t=topAlarm();
    const html='<div class="lc63-row"><button type="button" class="btn btn-primary" data-lc63="plain">Normal bot game · Free</button><button type="button" class="btn btn-gold" data-lc63="spar">Weakness Challenger · 1 token</button></div>'
      +'<details class="lc63-why"'+(window.innerWidth>=960?" open":"")+'><summary>How does this bot play?</summary><p class="small muted">Up to 1900 it plays like a person of the rating you pick: it learned from millions of games between real players of that level, so it also makes their mistakes. A normal game is free and unlimited. The Weakness Challenger targets '+(t.point?'your top Working Point “'+esc(t.point)+'”':'your detected weaknesses')+'. '+esc(why(t))+' When “'+esc(t.label)+'” is on the board, you get one chance to punish it. 1 token per game, checked before it starts.'+(mode==="spar"?' <b>Active now.</b>':'')+'</p></details>';
    if(c&&c.parentNode!==bt){c.remove();c=null}
    if(!c){c=document.createElement("section");c.className="panel pad lc63-modes";c.setAttribute("data-lc63-modes","");const ref=bt.firstElementChild;if(ref)ref.insertAdjacentElement("afterend",c);else bt.appendChild(c)}
    if(c.__h!==html){c.__h=html;c.innerHTML=html}   /* compared as text: an opened explanation stays open, and no repaint loop */
  }
  function css(){
    if(Q("#lc63-css"))return;
    const s=document.createElement("style");s.id="lc63-css";
    s.textContent=".lc63-modes{order:-1;display:grid;gap:6px;padding:10px 12px}.lc63-modes .btn{min-height:44px;flex:1 1 140px;white-space:normal;text-align:center;line-height:1.2}.lc63-row{display:flex;gap:8px;flex-wrap:wrap}.lc63-modes p{margin:0}.lc63-why summary{cursor:pointer;color:#94a3b8;font-size:.86rem;min-height:24px}@media(min-width:960px){.lc63-why summary{display:none}}"
      /* 9.125.0, phone: the board comes first. "New game" above is the free game already, so only the Challenger stays, and the guide banner steps aside while you play */
      +"@media(max-width:959px){.lc63-modes{padding:8px 12px;gap:4px}.lc63-modes [data-lc63=plain]{display:none}#view:has(#bt)>#lc88{display:none}#bt-bar .bt-meta{display:none}}";
    document.head.appendChild(s);
  }
  let timer=0;
  function afterRender(){clearTimeout(timer);timer=setTimeout(()=>{try{paint();if(route()==="bot"&&typeof LC201!=="undefined"){const L=Q("[data-bt-sel=level]");LC201.warm(LC201.levelOf(L&&L.selectedOptions[0]?{label:L.selectedOptions[0].textContent}:null))}}catch(e){}},500)}
  function init(){
    css();
    let deb=0;new MutationObserver(()=>{clearTimeout(deb);deb=setTimeout(()=>{try{paint()}catch(e){}},300)}).observe(document.body,{childList:true,subtree:true});
    document.addEventListener("click",e=>{
      const b=e.target.closest&&e.target.closest("[data-lc63]");
      if(b){e.preventDefault();e.stopPropagation();start(b.getAttribute("data-lc63"));return}
      const n=e.target.closest&&e.target.closest('[data-bt="new"]');
      if(n&&!fromPanel){mode="plain";target=null}
    },true);
  }
  return{init:init,afterRender:afterRender,sparTurn:sparTurn,used:used,start:start,mode:()=>mode,COST:COST,version:"9.87.0"};
})(); /*@@end lc63*/
