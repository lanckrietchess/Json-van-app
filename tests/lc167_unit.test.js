/* LC167: your chess week, the pure part: which games count, the rating of the right kind of game, the letter that cost most, and which
   pages there are. Run: node tests/lc167_unit.test.js */
"use strict";
process.env.TZ="Europe/Brussels";
const path=require("path");
global.window={addEventListener(){}};global.document={};global.location={hash:""};global.localStorage={getItem(){return null},setItem(){}};
const L=require(path.join(__dirname,"..","lc167.js"))._t;
let n=0,bad=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log("FAIL",m)}};
const at=(d,h,m)=>new Date(2026,11,d,h==null?12:h,m||0).getTime();const now=at(28,9);   /* Monday 28 December 2026, 09:00 */

/* the week */
let r=L.range(now,1);ok(r.from===at(21,0)&&r.to===at(28,0)&&new Date(r.from).getDay()===1&&new Date(r.from).getDate()===21&&new Date(r.to).getDate()===28,"last week is Monday 21 to Sunday 27: "+new Date(r.from)+" "+new Date(r.to));
ok(L.span(r)==="21 – 27 December",L.span(r));
ok(L.span(L.range(new Date(2027,0,5,9).getTime(),1))==="28 December – 3 January","a week over New Year: "+L.span(L.range(new Date(2027,0,5,9).getTime(),1)));
const sum=L.range(new Date(2026,9,28,9).getTime(),1);ok((sum.to-sum.from)/36e5===169,"the week the clock goes back has one hour more: "+(sum.to-sum.from)/36e5);

/* games */
let id=0;const pgn=(w,b)=>'[Event "x"]\n[WhiteElo "'+w+'"]\n[BlackElo "'+b+'"]\n\n1. e4 e5 1-0';
const g=(t,res,my,o)=>{o=o||{};const c=o.color||"w";return Object.assign({id:"g"+(++id),site:"chesscom",tc:"rapid",color:c,res:res,t:t,opp:"rival",oppR:1400,pgn:c==="w"?pgn(my,1400):pgn(1400,my),ana:null},o)};
const ana=o=>Object.assign({v:1,acc:80,bl:1,mi:1,wl:{M:40,S:0,P:10,C:0,T:0},lk:{},top:[],worst:[]},o||{});
const F="r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5Q2/PPPP1PPP/RNB1K1NR w KQkq - 0 4";
const G=[g(at(18),"win",1400),g(at(20,23,59),"loss",1392),g(at(21,0,1),"win",1400,{ana:ana({acc:90,bl:0,mi:0,wl:{},top:[{san:"Qxf7#",fen:F,rank:3}]})}),g(at(22),"win",1408,{oppR:1520,ana:ana()}),
  g(at(22,20),"win",1416,{color:"b",ana:ana({worst:[{san:"Nxf7",best:"Bxf7+",fen:F,loss:44,k:"M"},{san:"d3",best:"d4",fen:F,loss:70,k:"P"}]})}),g(at(24),"draw",1417),g(at(27,23,58),"loss",1409,{ana:ana({top:[{san:"Qh5",fen:F,rank:9}]})}),
  g(at(28,0,1),"win",1417),g(at(23),"win",1700,{tc:"blitz"}),g(at(23),"win",900,{color:""})];
let w=L.week(G,now,1);
ok(w.n===6&&w.w===4&&w.d===1&&w.l===1,"six games of that week, not the minute before or after, nothing without a side: "+JSON.stringify([w.n,w.w,w.d,w.l]));
ok(w.row.join("")==="wwwwdl"&&w.streak===4&&w.days===5,"in order, four in a row, five days: "+w.row.join("")+" "+w.streak+" "+w.days);
ok(w.rating&&w.rating.tc==="rapid"&&w.rating.from===1392&&w.rating.to===1409&&w.rating.d===17,"rapid was played most; from the last game before this week: "+JSON.stringify(w.rating));
ok(w.beat.elo===1520&&w.beat.mine===1408,"the strongest player beaten: "+JSON.stringify(w.beat));
ok(w.an===4&&w.acc===83&&w.err===1.5,"only analysed games for accuracy and mistakes: "+JSON.stringify([w.an,w.acc,w.err]));
ok(w.lead&&w.lead.k==="M"&&w.lead.share===80,"Move cost most: "+JSON.stringify(w.lead));
ok(w.best.san==="Qh5"&&w.worst.san==="d3"&&w.worst.loss===70&&w.worst.color==="b","the hardest move found, the most expensive mistake: "+JSON.stringify([w.best.san,w.worst.san]));
ok(L.pages(w,L.week(G,now,2)).map(x=>x.k).join()==="cover,score,rating,best,lead,worst,next",L.pages(w,null).map(x=>x.k).join());

/* nothing is made up */
w=L.week([g(at(22),"win",1400),g(at(23),"loss",1390),g(at(24),"loss",1385)],now,1);
ok(w.rating.from===1400&&w.rating.to===1385&&w.rating.d===-15,"no game before this week: from the first one of it");
ok(!w.lead&&!w.best&&!w.worst&&w.err===null&&L.pages(w,null).map(x=>x.k).join()==="cover,score,rating,next","no analysed games: no moves, no letter: "+L.pages(w,null).map(x=>x.k).join());
w=L.week([g(at(22),"win",1400,{ana:ana({wl:{M:20,S:20,P:20,C:20,T:20}})}),g(at(23),"win",1400,{ana:ana({wl:{M:20,S:20,P:20,C:20,T:20}})}),g(at(24),"win",1400,{ana:ana({wl:{M:20,S:20,P:20,C:20,T:20}})})],now,1);
ok(!w.lead,"every letter the same: none is named");
w=L.week([g(at(22),"win",0,{pgn:"1. e4 *"})],now,1);ok(w.n===1&&!w.rating,"no rating in the game: no rating page");
ok(L.week([],now,1).n===0&&L.week(null,now,1).n===0,"no games");

/* the words */
const p=L.week(G,now,1),H=k=>L.pageHTML(p,Object.assign({k:k,was:null})).replace(/<[^>]+>/g," ").replace(/\s+/g," ").trim();
ok(/^21 – 27 December Your chess week 6 games on five days\./.test(H("cover")),H("cover"));
ok(/4 won 1 lost 1 drawn 75% of the points\. Your best run: 4 wins in a row\. You beat a 1520\./.test(H("score")),H("score"));
ok(/^Rapid · Chess\.com \+17 1392 → 1409/.test(H("rating")),H("rating"));
ok(/Your best move 4\. Qh5/.test(H("best")),H("best"));ok(/Better: 4\. d4/.test(H("worst")),H("worst"));
const X=L.pageHTML(Object.assign({},p,{an:6,err:1.5}),{k:"lead",was:2.5}).replace(/<[^>]+>/g," ");ok(/80% of everything you gave away\. Big mistakes per game: 2\.5 the week before, 1\.5 now\. It works\./.test(X),X);
const Z=L.pageHTML(Object.assign({},p,{an:6,err:2.5}),{k:"lead",was:1.5});ok(/1\.5 the week before, 2\.5 now\./.test(Z)&&!/It works/.test(Z),"worse is said as it is");
ok(!/<script|<img/.test(L.pageHTML(Object.assign({},p,{best:{san:"<img src=x>",fen:F}}),{k:"best"})),"no markup from a game");
console.log(n-bad+" passed, "+bad+" failed");process.exit(bad?1:0);
