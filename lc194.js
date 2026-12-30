/*@@module lc194*/
/* LC194 (9.138.0, asked by Kyenzo on 26 Dec 2026): small things that make learning easier, the same everywhere.
   1. hint(fen, uci, n): three steps. First where to look (the question of MSPC that finds this move), then the piece, then the square. Used by the trainer (LC95), the player's own
      mistakes (LC161) and #fix-moment (LC126). Every word comes from the move and the board: a check is a check, a capture is a capture.
   2. words for a number: under 1000 a review says "from equal to losing" instead of "+0.2 → −2.9". One tap switches it ("Show the numbers"), kept on the device.
   3. legend(): what the signs and the words mean (fork, outpost, tempo, each with a small board), folded, under a review and under the trainer. */
const LC194=(()=>{
  "use strict";
  const VERSION="9.138.0",K="lc194",D=typeof document!=="undefined"?document:null;
  const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])),Q=(s,r)=>(r||D).querySelector(s);
  const ls={get(d){try{const v=localStorage.getItem(K);return v==null?d:JSON.parse(v)}catch(e){return d}},set(v){try{localStorage.setItem(K,JSON.stringify(v))}catch(e){}}};
  const NAME={p:"pawn",n:"knight",b:"bishop",r:"rook",q:"queen",k:"king"},VAL={p:1,n:3,b:3,r:5,q:9,k:0};

  /* ================= 1. the hint in three steps ================= */
  const other=c=>c==="w"?"b":"w",turned=(fen,c)=>{const p=String(fen).split(" ");p[1]=c;p[3]="-";return p.join(" ")};
  /* pieces of side c that the other side can take right now without paying for it (cheapest attacker against an unguarded or dearer piece) */
  function loose(Ch,fen,c){
    /* the coach's own count when it is there: the whole exchange on the square is played out */
    try{if(typeof LC83!=="undefined"&&LC83.winnable)return LC83.winnable(LC83.parse(fen),c).filter(x=>x.t!=="p")}catch(e){}
    let g;try{g=new Ch(turned(fen,other(c)));if(!g.fen)return[]}catch(e){return[]}const seen={},out=[];
    g.moves({verbose:true}).filter(m=>m.captured&&m.captured!=="p"&&m.captured!=="k").forEach(m=>{
      const h=new Ch(g.fen());if(!h.move(m))return;const back=h.moves({verbose:true}).some(x=>x.to===m.to&&x.captured);
      if((!back||VAL[m.captured]>VAL[m.piece])&&!seen[m.to]){seen[m.to]=1;out.push({sq:m.to,t:m.captured})}});return out;
  }
  function kindOf(Ch,fen,uci){
    const g=new Ch(fen),me=g.turn(),was=g.in_check(),m=g.move({from:uci.slice(0,2),to:uci.slice(2,4),promotion:uci[4]||"q"});if(!m)return null;
    const o={m:m,me:me,was:was,mate:g.in_checkmate(),check:g.in_check(),cap:!!m.captured,promo:!!m.promotion,castle:/[kq]/.test(m.flags||"")};
    if(!o.mate&&!o.check&&!o.cap&&!was){const a=loose(Ch,fen,me),b=loose(Ch,g.fen(),me);o.saves=a.filter(x=>!b.some(y=>y.t===x.t&&(y.sq===x.sq||x.sq===m.from&&y.sq===m.to)))[0]||null;
      const t=loose(Ch,fen,other(me)).map(x=>x.sq),n=loose(Ch,g.fen(),other(me)).filter(x=>t.indexOf(x.sq)<0);o.hits=n[0]||null}
    return o;
  }
  function hint(fen,uci,n,Ch){
    Ch=Ch||(typeof Chess!=="undefined"?Chess:null);if(!Ch||!/^[a-h][1-8][a-h][1-8]/.test(String(uci||"")))return null;let o=null;try{o=kindOf(Ch,fen,uci)}catch(e){o=null}if(!o)return null;
    const p=NAME[o.m.piece],from=o.m.from,to=o.m.to;
    if(n<=1){
      const t=o.was&&!o.mate?["M","You are in check. Take that piece, put something in between, or move your king: which one is best?"]:o.mate?["C","Their king has almost no squares left. Which check takes the last one?"]:o.check?["P","Start with the checks. Which ones do you have, and where does their king go?"]
        :o.cap?["P","Look at what you can take. After each one: what do they take back?"]:o.promo?["P","A pawn that arrives is a new queen. Can one of yours arrive?"]
        :o.saves?["M","What did their last move attack? One of your pieces is in danger."]:o.hits?["P","No check and no capture. Which move attacks something they cannot guard well?"]
        :o.castle?["S","Look at your own king first. Is it safe where it stands?"]:["S","The answer is a quiet move. Which of your pieces can do more than it does now?"];
      return{n:1,k:t[0],t:t[1],sq:""};
    }
    if(n===2)return{n:2,k:"",t:o.castle?"It is a move with your king.":"It is a move with your "+p+" on "+from+".",sq:from};
    return{n:3,k:"",t:o.castle?"Castle.":"It goes to "+to+(o.mate?", and it is mate.":o.check?", with check.":"."),sq:to};
  }
  const hintLabel=n=>n<=0?"Hint":n===1?"Next hint":"Last hint";

  /* ================= 2. words instead of numbers ================= */
  const wordOf=cp=>{cp=+cp||0;return cp>=9000?"a forced mate for you":cp<=-9000?"getting mated":cp>=300?"winning":cp>=130?"clearly better":cp>=50?"a little better":cp>-50?"equal":cp>-130?"a little worse":cp>-300?"clearly worse":"losing"};
  function swing(a,b){if(!isFinite(+a)||!isFinite(+b))return"";const x=wordOf(a),y=wordOf(b);return x===y?"It made "+(x==="equal"?"an equal position":x==="winning"?"a winning position":"your position")+" harder.":"You went from "+x+" to "+y+"."}
  const elo=()=>{try{return +(App.profile&&App.profile.elo)||0}catch(e){return 0}};
  const simple=()=>{const s=ls.get({})||{};return s.num===1?false:s.num===0?true:(r=>r>0&&r<1000)(elo())};
  const switchHTML=()=>'<button type="button" class="lc194-sw" data-lc194-num>'+(simple()?"Show the numbers":"Say it in words")+"</button>";

  /* ================= 3. the signs ================= */
  const SIGNS=[["!!","Brilliant","A sacrifice that works, and that most people do not see"],["!","Great","The only good move, or the punishment of a mistake"],["★","Best","Stockfish's own first choice"],["?!","Inaccuracy","A little worse than the best move"],["?","Mistake","Costs you a clear part of your chances"],["??","Blunder","Turns the game around, or gives something away"]];
  const MARKS=[["#22c55e","Green arrow or ring","The better move, or the right answer"],["#f43f5e","Red arrow or ring","What you played, or a piece in danger"],["#facc15","Yellow squares","The last move"]];
  /* the words the coach uses, each with a small board: [word, sentence, position, arrows and rings] (checked in tests/lc194_unit.test.js: every board shows what the sentence says) */
  const G="#22c55e",R="#f43f5e";
  const WORDS=[
    ["Fork","One piece attacks two things at once. They can only save one.","r3k3/2N5/8/8/8/8/8/4K3 b - - 0 1",[{f:"c7",t:"e8",c:G},{f:"c7",t:"a8",c:G}]],
    ["Pin","A piece that cannot move, because something bigger stands behind it.","4k3/8/2n5/1B6/8/8/8/4K3 b - - 0 1",[{f:"b5",t:"e8",c:G},{s:"c6",c:R}]],
    ["Skewer","A pin the other way around: the big piece has to move, and the one behind it falls.","4q3/8/8/4k3/8/8/8/K3R3 b - - 0 1",[{f:"e1",t:"e8",c:G},{s:"e8",c:R}]],
    ["Discovered attack","One piece steps aside, and the piece behind it attacks.","4k3/8/8/4N3/8/8/8/K3R3 w - - 0 1",[{f:"e5",t:"c6",c:G},{f:"e1",t:"e8",c:R}]],
    ["Loose piece","A piece that nobody guards. Loose pieces fall off.","6k1/5ppp/8/8/6b1/8/5PPP/3Q2K1 w - - 0 1",[{f:"d1",t:"g4",c:G},{s:"g4",c:R}]],
    ["Tempo","A move with a threat. They have to answer, so you win a move.","rnb1kbnr/ppp1pppp/8/3q4/8/2N5/PPPP1PPP/R1BQKBNR b KQkq - 1 3",[{f:"c3",t:"d5",c:G}]],
    ["Outpost","A square for your knight that no enemy pawn can attack any more.","6k1/pp3ppp/3p4/3N4/4P3/8/PP3PPP/6K1 w - - 0 1",[{s:"d5",c:G}]],
    ["Open file","A file without pawns. That is where your rook belongs.","6k1/pp3ppp/8/8/8/8/PP3PPP/3R2K1 w - - 0 1",[{f:"d1",t:"d8",c:G}]],
    ["Passed pawn","No enemy pawn can stop it on its way to the other side.","6k1/pp3ppp/8/3P4/8/8/5PPP/6K1 w - - 0 1",[{f:"d5",t:"d8",c:G}]],
    ["Back rank","A king shut in by its own pawns. One rook on the last rank, and it is mate.","6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1",[{f:"d1",t:"d8",c:G},{s:"g8",c:R}]],
    ["Fianchetto","The bishop on the long diagonal, next to its own castled king.","rnbq1rk1/ppppppbp/5np1/8/2PP4/2N2N2/PP2PPPP/R1BQKB1R w KQ - 4 5",[{f:"g7",t:"d4",c:G}]],
    ["Opposition","The kings face each other with one square between them. Whoever has to move, gives way.","8/8/4k3/8/4K3/4P3/8/8 b - - 0 1",[{s:"e4",c:G},{s:"e6",c:R}]]];
  const board=(fen,ann)=>{try{return LC126._t.boardSvg({fen:fen,size:240,ann:ann,flip:false})||""}catch(e){return""}};
  function drawWords(d){const h=Q("[data-lc194-words]",d);if(!h||h.firstChild)return;h.innerHTML=WORDS.map(x=>'<figure role="group" aria-label="'+E(x[0])+'">'+board(x[2],x[3])+"<figcaption><b>"+E(x[0])+"</b> "+E(x[1])+"</figcaption></figure>").join("")}
  const legend=()=>'<details class="lc194-l" data-lc194-legend><summary>The signs and words I use</summary><dl>'+SIGNS.map(x=>"<div><dt>"+E(x[0])+"</dt><dd><b>"+x[1]+"</b> "+E(x[2])+"</dd></div>").join("")
    +MARKS.map(x=>'<div><dt><i style="background:'+x[0]+'"></i></dt><dd><b>'+x[1]+"</b> "+E(x[2])+"</dd></div>").join("")+'</dl><div class="lc194-w" data-lc194-words></div></details>';

  /* ================= runtime ================= */
  function click(e){const b=e.target&&e.target.closest&&e.target.closest("[data-lc194-num]");if(!b)return;e.preventDefault();const s=ls.get({})||{};s.num=simple()?1:0;ls.set(s);
    D.querySelectorAll("[data-lc194-w]").forEach(x=>{x.hidden=!simple()});D.querySelectorAll("[data-lc194-n]").forEach(x=>{x.hidden=simple()});D.querySelectorAll("[data-lc194-num]").forEach(x=>{x.textContent=simple()?"Show the numbers":"Say it in words"})}
  /* both versions stand in the page, one is hidden: the switch works on every open card at once */
  const both=(words,numbers)=>'<span data-lc194-w'+(simple()?"":" hidden")+">"+words+"</span><span data-lc194-n"+(simple()?" hidden":"")+">"+numbers+"</span>";
  function place(r){
    if(r!=="trim"&&r!=="think"&&r!=="kgames")return;if(Q("#view [data-lc194-legend]"))return;const at=r==="trim"?Q("#an-report"):Q("#view .lc95");
    if(!at||!at.children.length)return;const d=D.createElement("div");d.innerHTML=legend();if(r==="trim")at.after(d.firstChild);else at.appendChild(d.firstChild);
  }
  const CSS=".lc194-l{margin:18px 0 0;border-top:1px solid rgba(148,163,184,.18);border-bottom:1px solid rgba(148,163,184,.18)}.lc194-l summary{min-height:48px;display:flex;align-items:center;cursor:pointer;color:#cbd5e1;font-size:15px}.lc194-l dl{margin:0 0 14px;display:grid;gap:9px}.lc194-l dl>div{display:grid;grid-template-columns:38px minmax(0,1fr);gap:10px;align-items:baseline}.lc194-l dt{font-weight:700;color:#e2e8f0;text-align:center}.lc194-l dt i{display:inline-block;width:14px;height:14px;border-radius:4px}.lc194-l dd{margin:0;color:#94a3b8;font-size:14.5px}.lc194-l dd b{color:#e2e8f0;font-weight:600;margin-right:4px}.lc194-w{display:grid;grid-template-columns:repeat(auto-fill,minmax(148px,1fr));gap:16px;margin:0 0 16px}.lc194-w figure{margin:0}.lc194-w svg{display:block;width:100%;height:auto;border-radius:10px}.lc194-w figcaption{margin-top:7px;color:#94a3b8;font-size:14px;line-height:1.4}.lc194-w figcaption b{display:block;color:#e2e8f0;font-weight:600;font-size:15px}"
    +".lc194-sw{border:0;background:none;color:#7dd3fc;font:inherit;font-size:14px;padding:8px 0;min-height:40px;cursor:pointer;text-align:left}";
  function init(){if(!D)return;const s=D.createElement("style");s.id="lc194-css";s.textContent=CSS;D.head.appendChild(s);D.addEventListener("click",click);D.addEventListener("toggle",e=>{const d=e.target;if(d&&d.open&&d.matches&&d.matches("[data-lc194-legend]"))drawWords(d)},true)}
  function afterRender(r){[600,2500,6000].forEach(ms=>setTimeout(()=>{try{place(location.hash.replace(/^#/,"").split("?")[0]||r)}catch(e){}},ms))}
  return{init:init,afterRender:afterRender,version:VERSION,hint:hint,hintLabel:hintLabel,simple:simple,swing:swing,both:both,switchHTML:switchHTML,legend:legend,_t:{loose:loose,kindOf:kindOf,wordOf:wordOf,SIGNS:SIGNS,WORDS:WORDS}};
})();
/*@@end lc194*/
