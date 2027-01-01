/*@@module lc206*/
/* LC206 (build 9.141.0, asked by Kyenzo on 1 Jan 2027): the student behind a video, in the Creator Studio.
     "Na elke take vraagt hij me om het naar de student te sturen ... dit is niet logisch": nothing is asked after a take any more. The take remembers whose game it is
     (t.stu, kept with the take; a project made from a student's move has it too), and the export has one tick: "Send it to the student too".
     The video itself goes into their chat in the app (bucket lc147-videos, lc149_review_send / lc152_reel_send), never a link. Over 45 MB it is made smaller first.
     "vooral van personen die resultaat hebben geboekt, eerst op gewonnen Elo": the server gives the student who won the most since the first day here first
     (public._lc206_result); their Elo and that gain stand in the picture while he records (draw), as long as their game is on the board. Never a name.
   set(d)  d = {mode: game | moment | reel, game, moment, ref, kind, label, rating, res, opening, sans}
   SQL: sql/20270109100000_lc206_student_results.sql. Tests: node tests/lc206_unit.test.js, python3 tests/lc206_sql.test.py, python tests/run.py r9147. */
const LC206=(()=>{
  "use strict";
  const VERSION="9.141.0",KB="lc206-badge",MAX=45*1048576;
  const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const studio=()=>{try{return window.LanckrietStudio||null}catch(e){return null}};
  let CUR=null;
  /* ---------- pure: the words ---------- */
  function span(days){const d=Math.max(1,Math.round(+days||0));return d<14?d+" days":d<63?Math.round(d/7)+" weeks":Math.round(d/30.4)+" months"}
  const gainText=r=>r&&+r.gain>=10?"+"+Math.round(+r.gain)+" Elo in "+span(r.days):"";
  function line(d){return d?[d.rating?d.rating+" Elo":"",gainText(d.res)].filter(Boolean).join(" · "):""}
  const sig=sans=>(sans||[]).slice(0,12).join(" ");
  /* pure: is the game of this student (still) on the board? both lists start at move one; the shorter one decides, from four half-moves on */
  function same(a,b){const n=Math.min(a.length,b.length,12);return n>=4&&a.slice(0,n).every((x,i)=>x===b[i])}

  /* ---------- who is on the board ---------- */
  function set(d){CUR=d&&(d.game||d.moment||d.ref)?Object.assign({},d,{sans:(d.sans||[]).slice(0,12)}):null;try{const S=studio();if(S&&S.markDirty)S.markDirty()}catch(e){}return CUR}
  const boardSans=()=>{try{return(studio().board.moves||[]).map(m=>m.san)}catch(e){return[]}};
  function now(){if(!CUR)return null;if(CUR.ref)return CUR;return!CUR.sans.length||same(CUR.sans,boardSans())?CUR:null}
  const badgeOn=()=>{try{return localStorage.getItem(KB)!=="0"}catch(e){return true}};
  function setBadge(on){try{localStorage.setItem(KB,on?"1":"0")}catch(e){}}
  /* what stays with a take, a project and an export */
  const keep=d=>d?{mode:d.mode,game:d.game||null,moment:d.moment||null,ref:d.ref||"",kind:d.kind||"",label:String(d.label||"A student").slice(0,120),rating:d.rating||null,res:d.res||null,opening:d.opening||""}:null;
  function onTake(t,air){if(!t||/\((export|edited)\)/.test(String(t.name||"")))return;const d=air||now();if(!d)return;t.stu=keep(d);try{studio()._t.Takes.persistMeta(t)}catch(e){}}
  /* a project that was made from their move, else the first take of it that has one */
  function of(p,takeById){if(!p)return null;if(p.stu)return p.stu;const c=p.clips||[];for(let i=0;i<c.length;i++){const t=takeById(c[i].take);if(t&&t.stu)return t.stu}return null}

  /* ---------- in the picture: their Elo, and what they won ---------- */
  function draw(ctx,W,H){
    if(!(W>1&&H>1)||!badgeOn())return;const d=now();if(!d||d.ref)return;const g=gainText(d.res),e=d.rating?d.rating+" Elo":"";if(!e&&!g)return;
    let b=null;try{b=studio().layout().layers.board}catch(x){}if(!b||!b.on)return;
    const m=Math.min(W,H),f=(w,s)=>{ctx.font=w+" "+s+"px Inter, system-ui, sans-serif"};
    ctx.save();ctx.textBaseline="middle";ctx.textAlign="left";let fs,pad,h,w1,w2,gap,w;
    /* big enough to read on a phone; a long line gets smaller until it fits */
    for(let k=.046;k>.024;k-=.003){fs=Math.round(m*k);pad=fs*.55;h=Math.round(fs*1.7);f(700,fs);w1=e?ctx.measureText(e).width:0;w2=g?ctx.measureText(g).width:0;gap=e&&g?fs*.6:0;w=pad*2+w1+gap+w2;if(w<=Math.max(b.w*W,m*.5))break}
    /* above the board when there is room; with the board at the top (Split) under the captions on the seam, at the left of the camera; else on the bottom edge of the board */
    let x=Math.max(m*.03,b.x*W),y=b.y*H-h-m*.014;if(y<m*.02){const e2=(b.y+b.h)*H,u=e2+H*.07;y=u+h<H*.8?u:e2-h/2}if(y+h>H)y=H-h-m*.02;
    ctx.fillStyle="rgba(11,18,32,.9)";ctx.beginPath();if(ctx.roundRect)ctx.roundRect(x,y,w,h,h/2);else ctx.rect(x,y,w,h);ctx.fill();
    if(e){ctx.fillStyle="#f8fafc";ctx.fillText(e,x+pad,y+h/2+fs*.04)}if(g){ctx.fillStyle="#4ade80";ctx.fillText(g,x+pad+w1+gap,y+h/2+fs*.04)}ctx.restore();draw.last={x:x,y:y,w:w,h:h}}

  /* ---------- the video goes into their chat ---------- */
  async function send(o){
    const d=o&&o.stu,say=(o&&o.onMsg)||(()=>{});if(!d||!o.blob)throw new Error("There is no student with this video.");
    let b=o.blob;if(b.size>MAX){if(typeof LC205==="undefined")throw new Error("This video is too big for the chat (50 MB).");b=await LC205._t.shrink(b,p=>say("Making a smaller copy for the chat: "+p+" %. Keep the Studio open."),420);if(b.size>50*1048576)throw new Error("Even the smaller copy is over 50 MB. Keep the video under 2:30 for the chat.")}
    say("Sending the video…");const url=await LC148._t.upload(b);
    const r=d.ref?await LC155.rpc("lc152_reel_send",{p_ref:d.ref,p_url:url,p_note:(typeof LC150!=="undefined"&&LC150.reelNote)||""}):await LC155.rpc("lc149_review_send",{p_game:d.game||null,p_moment:d.moment||null,p_url:url,p_title:(d.moment?"Student moment":"Student review")+(d.opening?": "+d.opening:"")+(d.rating?" ("+d.rating+")":""),p_note:"",p_form:d.moment?"moment":"game"});
    if(!r||!r.ok)throw new Error(r&&r.error==="unknown"?"This student has no chat in the app.":"Not sent: "+(r&&r.error||"no answer from the server")+".");
    if(d.ref&&typeof LC150!=="undefined"&&LC150.sent)LC150.sent(d.ref);
    return r.to==="none"?"This student has no chat in the app. The video is in the Review Vault.":"The video is in their chat."}
  const tick=(d,on)=>d?'<label class="lc79-stu" title="'+E(d.label)+'"><input type="checkbox" data-stu'+(on?" checked":"")+"> Send it to the student too"+(line(d)?' <span class="lc79-hint">'+E(line(d))+"</span>":"")+"</label>":"";
  return{version:VERSION,set:set,clear:()=>{CUR=null},now:now,keep:keep,onTake:onTake,of:of,draw:draw,badgeOn:badgeOn,setBadge:setBadge,send:send,tick:tick,line:line,gainText:gainText,init:()=>{},afterRender:()=>{},_t:{span:span,same:same,sig:sig}};
})();
if(typeof module!=="undefined")module.exports=LC206;
/*@@end lc206*/
