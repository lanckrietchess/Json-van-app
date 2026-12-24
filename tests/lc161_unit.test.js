/* LC161: your own mistakes as training. The pure rules: which mistakes come now, when they come back, when one is fixed, and which
   other moves count as good. Run: node tests/lc161_unit.test.js */
"use strict";
const path=require("path");
const L=require(path.join(__dirname,"..","lc161.js"))._t;
let n=0,bad=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log("FAIL",m)}};
const DAY=L.DAY,now=new Date(2026,11,24,15,0,0).getTime(),mid=L.mid(now);
const F1="r1b1kbnr/pppp1ppp/8/4N1q1/2BnP3/8/PPPP1PPP/RNBQK2R w KQkq - 1 5",F2="r4rk1/pp4pp/4p1n1/3p1bq1/3Q4/2N5/PP2BPPP/2R2RK1 w - - 0 17",F3="8/8/8/8/8/4k3/4p3/4K3 b - - 0 60";
const x=(id,fen,san,o)=>Object.assign({id:id,fen:fen,san:san,best:"a2a3",color:"w",k:"M",t:1,before:0,after:-300,num:5},o||{});

/* one position once */
const U=L.uniq([x("a",F1,"Nxf7",{t:1}),x("b",F1,"Nxf7",{t:9}),x("c",F1,"d3",{t:3}),x("d",F2,"Bg4",{t:2}),x("a",F1,"Nxf7",{t:1}),{id:"e",fen:F2,san:"Bg4"},null]);
ok(U.length===3,"the same move in the same position is one puzzle: "+U.length);
const u=U.find(q=>q.san==="Nxf7");ok(u.times===2&&u.ids.length===2&&u.t===9,"it says in how many games, the newest game leads: "+JSON.stringify([u.times,u.ids,u.t]));
ok(U.find(q=>q.san==="d3").times===1,"another move in that position is another mistake");

/* the way back */
let r=L.grade(null,true,now);ok(r.ok===1&&r.due===mid+3*DAY&&r.n===1,"right at the first try: back after 3 days");
ok(L.status(r,now)==="wait"&&L.status(r,mid+3*DAY)==="due","it waits, then it is due");
r=L.grade(r,true,mid+3*DAY);ok(r.ok===2&&L.status(r,mid+90*DAY)==="fixed","right again: fixed for good");
ok(L.status(r,mid+9*DAY,mid+8*DAY)==="due","played again after it was fixed: open again");
ok(L.status(r,mid+9*DAY,1)==="fixed","an old game does not open it again");
r=L.grade({ok:1,n:1,at:now},false,now);ok(r.ok===0&&r.due===mid+DAY&&r.n===2,"wrong: back tomorrow and the count starts again");
ok(L.status(null,now)==="new"&&L.status({ok:0},now)==="new","never tried");

/* which ones first */
const m={};const A=[x("n1",F1,"Nxf7",{before:0,after:-900}),x("n2",F2,"Bg4",{before:0,after:-120}),x("n3",F1,"d3",{times:1,k:"C",before:30,after:-60}),x("n4",F3,"Kd3",{color:"b",before:50,after:400})];
let V=L.next(L.uniq(A),m,now,{n:5});ok(V[0].id==="n1"&&V.length===4,"the most expensive mistake first: "+V.map(q=>q.id));
ok(L.cost(A[3])>10,"black's loss is read from black's side: "+L.cost(A[3]).toFixed(1));
ok(L.cost(x("z",F3,"Kd3",{color:"b",before:50,after:-400}))===0,"a gain is no cost");
m.n2={ok:1,n:1,at:now-9*DAY,due:mid};V=L.next(L.uniq(A),m,now,{n:5});ok(V[0].id==="n2","what comes back today goes first: "+V.map(q=>q.id));
m.n1={ok:1,n:1,at:now,due:mid+3*DAY};V=L.next(L.uniq(A),m,now,{n:5});ok(V.every(q=>q.id!=="n1"),"what waits is not asked");
ok(L.next(L.uniq(A),{},now,{k:"C"}).map(q=>q.id).join()==="n3","one MSPC letter at a time");
ok(L.next(L.uniq(A),{},now,{n:2}).length===2,"never more than asked");
const B=L.uniq([x("p",F1,"Nxf7",{before:0,after:-200}),x("q",F2,"Bg4",{t:1,before:0,after:-150}),x("q2",F2,"Bg4",{t:2,before:0,after:-150})]);
ok(L.next(B,{},now,{})[0].san==="Bg4","the one made most often goes before the more expensive one");
const s=L.split(L.uniq(A),{n1:{ok:2,at:now,due:0},n2:{ok:1,at:now,due:now+DAY}},now);ok(s.fixed.length===1&&s.wait.length===1&&s.due.length===2,"due, waiting, fixed: "+[s.due.length,s.wait.length,s.fixed.length]);
/* a record under any of the games counts for the position */
ok(L.recOf({ids:["a","b"]},{a:{ok:1,at:5},b:{ok:2,at:9}}).ok===2,"the newest record of the position counts");

/* another good move */
ok(L.tier(30,10)==="full","almost the same evaluation is as good");
ok(L.tier(30,-60)==="close","a bit worse: look once more");
ok(L.tier(30,-300)==="off","a losing move is not good");
ok(L.tier(1200,700)==="full","still completely winning");
ok(L.tier(-700,-1200)==="full"||L.tier(-700,-1200)==="close","both lost: no harsh verdict");
console.log(bad?bad+" of "+n+" FAILED":"LC161 unit: "+n+" checks ok");process.exit(bad?1:0);
