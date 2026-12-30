/*@@module lc192*/
/* LC192 (9.138.0, asked by Kyenzo on 26 Dec 2026): how long did you think? Chess.com and Lichess write the clock behind every move, and nobody tells a player what
   it says: "7 of your last 10 big mistakes took you less than 5 seconds, and you still had four minutes."
   1. clocks / times: the clock and the time per move out of a game as it came from the site (LC119 keeps it). No engine, nothing leaves the device.
   2. read(games): over the last big mistakes: played too fast with time left, or played with no time left; where the time went in the first 15 moves. Only games of five
      minutes and longer, only with enough mistakes (six), and it also says so when time is NOT the problem.
   3. at(pgn, fen): one line under a mistake in a review: how long they thought and what stood on the clock.
   4. keep / skipFast: under 2000 the coach reads the longer games, not the blitz ("they teach you speed, not thinking"). Whoever only plays blitz still gets a review and a
      schedule: then blitz is all there is. */
const LC192=(()=>{
  "use strict";
  const VERSION="9.138.0",D=typeof document!=="undefined"?document:null,W=typeof window!=="undefined"?window:{};
  const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const FAST=5,MIN=6,LAST=10;

  /* ================= the clock of a game ================= */
  const hdr=(pgn,k)=>{const m=new RegExp('\\[\\s*'+k+'\\s+"([^"]*)"\\]').exec(pgn||"");return m?m[1]:""};
  function clocks(pgn){
    const body=String(pgn||"").replace(/^\s*(?:\[[^\n]*\]\s*\n?)+/,""),out=[],re=/\[%clk\s+(\d+):(\d{1,2}):(\d{1,2}(?:\.\d+)?)\]/g;let m;
    while((m=re.exec(body)))out.push(+m[1]*3600+ +m[2]*60+ +m[3]);return out;
  }
  function control(pgn){const m=/^(\d+)(?:\+(\d+))?$/.exec(hdr(pgn,"TimeControl"));return m?{base:+m[1],inc:+m[2]||0}:null}   /* "1/259200" is a game over days: no clock to talk about */
  /* per half-move: what stood on the clock before it, and what it took */
  function times(pgn){
    const c=clocks(pgn),t=control(pgn);if(!t||c.length<2)return null;
    return{base:t.base,inc:t.inc,at:c.map((x,i)=>{const b=i>1?c[i-2]:t.base;return{left:b,took:Math.max(0,Math.round((b-x+t.inc)*10)/10)}})};
  }
  const plyOf=fen=>{const p=String(fen||"").split(" ");return p.length>5?(Math.max(1,+p[5]||1)-1)*2+(p[1]==="b"?1:0):-1};
  const mmss=s=>{s=Math.max(0,Math.round(s));return Math.floor(s/60)+":"+String(s%60).padStart(2,"0")};
  const secs=s=>s<1?"less than a second":s<1.5?"1 second":s<60?Math.round(s)+" seconds":mmss(s)+" minutes";

  /* ================= one move ================= */
  function lineOf(x){
    if(!x)return"";const l=x.left,t=x.took;
    if(l<30)return"You had "+secs(l)+" left on the clock here.";
    if(t<FAST&&l>=60)return"You played this in "+secs(t)+", with "+mmss(l)+" on the clock.";
    if(t>=60)return"You thought "+mmss(t)+" about this move.";
    return"You took "+secs(t)+" for this move. "+mmss(l)+" stood on the clock.";
  }
  function at(pgn,fen){const T=times(pgn),i=plyOf(fen);return T&&T.base>=180&&i>=2&&T.at[i]?lineOf(T.at[i]):""}
  const lineHTML=(pgn,fen)=>{const l=at(pgn,fen);return l?'<p class="lc192-l" data-lc192-line>'+(typeof icon==="function"?icon("clock"):"")+" "+E(l)+"</p>":""};

  /* ================= over the last games ================= */
  const med=a=>{const b=a.slice().sort((x,y)=>x-y),n=b.length;return n?(n%2?b[(n-1)/2]:(b[n/2-1]+b[n/2])/2):0};
  function read(games){
    const G=(games||[]).filter(x=>x&&x.ana&&x.ana.v&&x.pgn&&(x.color==="w"||x.color==="b")).sort((a,b)=>(+b.t||0)-(+a.t||0)),M=[],used=[];let seen=0;
    for(const x of G){
      const T=times(x.pgn);if(!T||T.base+40*T.inc<300)continue;seen++;
      const own=T.at.filter((y,i)=>(i%2===0)===(x.color==="w"));
      if(own.length>=25&&T.inc<=2){const spent=own.slice(0,15).reduce((s,y)=>s+y.took,0);used.push(Math.min(1,spent/T.base))}
      (x.ana.worst||[]).filter(w=>w&&(w.cls==="blunder"||w.cls==="mistake")&&+w.i>=2&&T.at[+w.i]).forEach(w=>{if(M.length<LAST)M.push({took:T.at[+w.i].took,left:T.at[+w.i].left,base:T.base,cls:w.cls,k:w.k})});
      if(M.length>=LAST&&seen>=5)break;
    }
    if(M.length<MIN)return null;
    const low=M.filter(m=>m.left<Math.min(60,m.base*.1)),fast=M.filter(m=>m.took<FAST&&low.indexOf(m)<0&&m.left>=Math.max(45,m.base*.15)),n=M.length;
    const kind=fast.length/n>=.4&&fast.length>=low.length?"fast":low.length/n>=.3?"low":"ok";
    return{kind:kind,n:n,games:seen,fast:fast.length,low:low.length,left:Math.round(med(fast.map(m=>m.left))),took:Math.round(med(M.map(m=>m.took))),first:used.length>=3?Math.round(med(used)*100):null,dots:M.map(m=>fast.indexOf(m)>=0?"f":low.indexOf(m)>=0?"l":"")};
  }
  /* what it says, and the one thing to do. True for these games, never a guess about why */
  function words(R){
    if(!R)return null;const of=" of your last "+R.n+" big mistakes ";
    if(R.kind==="fast")return{h:R.fast+of+"took you less than "+FAST+" seconds.",p:"And you had time: "+mmss(R.left)+" on the clock, in the middle of them.",
      r:"Before you let go of a piece, count to five and ask what their last move changed.",go:["#steps","Train that first look"]};
    if(R.kind==="low")return{h:R.low+of+"came when your clock was almost empty.",p:R.first!=null&&R.first>=45?"You used "+R.first+" % of your time on the first 15 moves.":"The mistakes came at the end, when there was nothing left to think with.",
      r:"Be at move 15 with at least half your time. Moves you know by heart cost no time.",go:["#openings","Learn your lines by heart"]};
    return{h:"The clock is not your problem.",p:"Before a big mistake you thought "+secs(R.took)+", in the middle of your last "+R.n+".",r:"So do not play slower. Train what you look at while you think.",go:["#steps","Train what to look at"]};
  }
  function html(R){
    const w=words(R);if(!w)return"";
    return'<section class="lc192" data-lc192="'+R.kind+'"><h4>Your clock</h4><p class="lc192-h">'+E(w.h)+"</p>"+(R.kind==="ok"?"":'<p class="lc192-d" aria-hidden="true">'+R.dots.map(d=>'<i class="'+(d?"is-on":"")+'"></i>').join("")+"</p>")
      +"<p>"+E(w.p)+"</p><p><b>"+E(w.r)+'</b></p><a href="'+w.go[0]+'">'+E(w.go[1])+"</a></section>";
  }

  /* ================= which games does the coach read ================= */
  const quick=t=>/^(ultra)?bullet$/i.test(t||"")?2:/^blitz$/i.test(t||"")?1:0;
  const eloIn=(pgn,c)=>+hdr(pgn,c==="b"?"BlackElo":"WhiteElo")||0;
  function rating(list){const x=(list||[]).filter(y=>y&&y.pgn&&y.color).sort((a,b)=>(+b.t||0)-(+a.t||0));for(const y of x.slice(0,8)){const e=eloIn(y.pgn,y.color);if(e>=100)return e}try{return +App.profile.elo||0}catch(e){return 0}}
  /* 0 = everything, 1 = no bullet, 2 = no blitz and no bullet. Under 2000, as soon as there are ten slower games to read */
  function level(list){const l=(list||[]).slice().sort((a,b)=>(+b.t||0)-(+a.t||0)).slice(0,100);if(rating(l)>=2000)return 0;const slow=l.filter(x=>!quick(x.tc)).length,blitz=l.filter(x=>quick(x.tc)===1).length;return slow>=10?2:slow+blitz>=10?1:0}
  const drop=(x,lv)=>lv>0&&quick(x&&x.tc)>=(lv===2?1:2);
  function keep(list,max){const lv=level(list);return(list||[]).filter(x=>!drop(x,lv)).slice(0,max||1e9)}
  /* the first review: the newest slower game first (under 2000). The one that passes a newer blitz game says so itself (slow) */
  function slowFirst(list){const l=(list||[]).slice();if(!l.length||rating(l)>=2000||!quick(l[0].tc))return l;const s=l.filter(x=>!quick(x.tc));if(s.length)s[0].slow=1;return s.concat(l.filter(x=>quick(x.tc)))}
  /* "10-minute", "daily": the kind of game in one word, from its own time control */
  function kindOf(pgn){const t=control(pgn);if(t)return t.base>=60?Math.round(t.base/60)+"-minute":"";return /^1\/\d+/.test(hdr(pgn,"TimeControl"))?"daily":""}
  const skipFast=(x,all)=>drop(x,level(all));
  const leftOut=all=>(all||[]).filter(x=>x&&x.ana&&x.ana.skip==="fast").length;
  const outText=n=>n?n+" blitz and bullet "+(n===1?"game":"games")+" left out. Under 2000 they train your speed, not your thinking.":"";

  /* ================= on the schedule ================= */
  let busy=false,kept="";
  const slot='<div data-lc192-slot></div>';
  async function paint(){
    if(!D||busy)return;const S=[...D.querySelectorAll("[data-lc192-slot]")];if(!S.length)return;busy=true;
    try{const all=await LC119._t.all(),h=html(read(all)),o=outText(leftOut(all));kept=h+(o?'<p class="lc192-o">'+E(o)+"</p>":"");
      [...D.querySelectorAll("[data-lc192-slot]")].forEach(s=>{if(s.innerHTML!==kept)s.innerHTML=kept})}catch(e){}finally{busy=false}
  }
  const CSS=".lc192{margin:18px 0 6px;padding:16px 0 0;border-top:1px solid rgba(148,163,184,.18)}.lc192 h4{margin:0 0 6px;font-size:15px;color:#94a3b8;font-weight:600}.lc192 p{margin:0 0 8px}.lc192-h{font-size:19px;line-height:1.35;color:#fff;font-weight:600}"
    +".lc192-d{display:flex;gap:7px;margin:2px 0 12px!important}.lc192-d i{width:13px;height:13px;border-radius:50%;background:rgba(148,163,184,.28)}.lc192-d i.is-on{background:#fb7185}.lc192-l{margin:0 0 10px;color:#cbd5e1;font-size:15px}.lc192-l i,.lc192-l svg{color:#7dd3fc;margin-right:4px}.lc192-o{margin:10px 0 0;color:#94a3b8;font-size:14px}";
  function init(){
    if(!D)return;const s=D.createElement("style");s.id="lc192-css";s.textContent=CSS;D.head.appendChild(s);
    let t=0;["lc119-game","lc138-built"].forEach(n=>W.addEventListener(n,()=>{clearTimeout(t);t=setTimeout(paint,700)}));
  }
  function afterRender(){[200,1200,3000].forEach(ms=>setTimeout(paint,ms))}
  return{init:init,afterRender:afterRender,version:VERSION,slot:slot,at:at,lineHTML:lineHTML,read:read,keep:keep,slowFirst:slowFirst,kindOf:kindOf,skipFast:skipFast,level:level,quick:quick,outText:outText,leftOut:leftOut,paint:paint,
    _t:{clocks:clocks,control:control,times:times,plyOf:plyOf,lineOf:lineOf,words:words,html:html,rating:rating,mmss:mmss,secs:secs}};
})();
/*@@end lc192*/
