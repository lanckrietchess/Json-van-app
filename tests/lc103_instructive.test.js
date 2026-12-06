// 9.92.0: Game-to-Script's "Instructive good moment" only keeps counter-intuitive good moves (LC103._t.instructive) and the
// moment scan never calls a recapture "great". Run: node tests/lc103_instructive.test.js (needs npm install in tests/ for chess.js)
const fs=require('fs'),path=require('path');const {Chess}=require('chess.js');global.Chess=Chess;global.window=global;
global.document={querySelector:()=>null,querySelectorAll:()=>[],addEventListener(){}};global.Store={get:(k,d)=>d,set(){}};global.toast=()=>{};
const src=fs.readFileSync(path.join(__dirname,'..','lc103.js'),'utf8');
const LC103=new Function(src.replace('/*@@module lc103*/','').replace('/*@@end lc103*/','')+';return LC103;')();
let pass=0,fail=0;const ok=(c,m)=>{c?pass++:fail++;console.log((c?'PASS ':'FAIL ')+m)};
const T=LC103._t,I=T.instructive;
ok(!I({types:["great"],tags:["recapture"],rank:2,legal:30,gap:40,inst:{san:"Qxb2",loss:40},san:"Nxd5"}).ok,'a recapture is never instructive, even at rank 2 with a big gap');
ok(!I({types:["great"],tags:["capture"],rank:1,legal:30,gap:40,inst:null,san:"Bxf7+"}).ok,'the first move instinct sees is not instructive');
ok(!I({types:["great"],tags:["free piece"],rank:2,legal:30,gap:40,inst:{san:"Kh1",loss:30},san:"Rxb2"}).ok,'grabbing a free piece is not instructive');
ok(!I({types:["great"],tags:["quiet"],rank:3,legal:3,gap:40,inst:{san:"Kh1",loss:30},san:"Kg1"}).ok,'a nearly forced position (3 legal moves) is not instructive');
ok(!I({types:["mistake"],tags:["quiet"],rank:5,legal:30,loss:25,san:"a3"}).ok,'a mistake is never an instructive GOOD move');
ok(!I({types:["great"],tags:["quiet"],rank:3,legal:30,gap:5,inst:{san:"Nxe5",loss:2},san:"Bb3"}).ok,'no contrast: the instinct move is about as good');
const a=I({types:["great"],tags:["retreat"],rank:5,legal:30,gap:25,inst:{san:"Rxb2",tag:"free piece",loss:35},san:"Bg6"});
ok(a.ok&&a.score>60,'a quiet retreat ranked #5 while the free piece loses 35: instructive (score '+a.score+')');
ok(I({types:["great"],tags:["check"],rank:2,legal:30,gap:20,inst:{san:"axb4",tag:"recapture",loss:22},san:"Nxf3+"}).ok,'rank 2 counts when the instinct move (the recapture) loses 15+');
ok(I({types:["brilliant"],tags:["gives material"],rank:2,legal:30,gap:10,inst:null,san:"Bxh7+"}).ok,'a real sacrifice counts');
// the instinct list on a real position from Kyenzo's games: 22...Bg6 is not what instinct plays (it grabs Rxb2)
const R=T.instinct("1r3rk1/4qpp1/p3p2Q/3pN2b/2pP4/2P3R1/PP3PPP/R5K1 b - - 0 22",null),ri=R.findIndex(x=>x.uci==="h5g6");
ok(ri>=2&&R[0].san==="Rxb2",'instinct ranks Bg6 #'+(ri+1)+' and Rxb2 first');
// a plain recapture gets the recapture tag at any rank
const pf="r1bqkbnr/pppp1ppp/2n5/4p3/3PP3/5N2/PPP2PPP/RNBQKB1R b KQkq - 0 3",g=new Chess(pf),pm=g.move("exd4");
const R2=T.instinct(g.fen(),pm),rc=R2.find(x=>x.uci==="f3d4");
ok(rc&&rc.tags.indexOf("recapture")>=0,'Nxd4 after exd4 is tagged a recapture (#'+(R2.indexOf(rc)+1)+')');
// judge source: a recapture can never be "great"
ok(/trivial=tg\.indexOf\("recapture"\)>=0/.test(src),'the moment scan treats every recapture as trivial');
console.log('RESULT '+pass+' passed '+fail+' failed');process.exit(fail?1:0);
