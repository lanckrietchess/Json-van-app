const fs=require('fs');const {Chess}=require('chess.js');global.Chess=Chess;
global.Store={m:{},get(k,d){return k in this.m?this.m[k]:d},set(k,v){this.m[k]=v}};global.toast=()=>{};
global.window=global;global.location={hash:"",host:"lanckrietchesstrainerhub.vercel.app"};global.document={querySelector:()=>null,querySelectorAll:()=>[]};
/* 9.125.0: the motif of a mistake comes from the verified coach (LC83.diagnose) */
global.LC83=new Function(fs.readFileSync(require('path').join(__dirname,'..','lc83.js'),'utf8')+';return LC83;')();
const src=fs.readFileSync(require('path').join(__dirname,'..','lc79.js'),'utf8');const LC79=new Function(src.replace('/*@@module lc79*/','').replace('/*@@end lc79*/','')+';return LC79;')();
let pass=0,fail=0;const ok=(c,m)=>{c?pass++:fail++;console.log((c?'PASS ':'FAIL ')+m)};
// alignLive: speech 1.0-2.5s and 3.0-4.0s; captions start in silence
const env=[];for(let i=0;i<50;i++){const t=i*.1;env.push((t>=1&&t<2.5)||(t>=3&&t<4)?-20:-60)}
const out=LC79.alignLive([{s:.5,e:2.2,t:"hello there my friend"},{s:2.6,e:3.6,t:"second line"}],env,-45);
ok(Math.abs(out[0].s-1.0)<.01,'caption 1 snapped to voice onset 1.0 (got '+out[0].s+')');
ok(out[0].e>=2.5&&out[0].e<=2.8,'caption 1 ends at the voice end, held a moment (got '+out[0].e+')');
ok(Math.abs(out[1].s-3.0)<.01,'caption 2 snapped to 3.0 (got '+out[1].s+')');
ok(out[0].e<=out[1].s,'no overlap');
const keepLoud=LC79.alignLive([{s:1.5,e:2.0,t:"mid speech"}],env,-45);ok(keepLoud[0].s>=1&&keepLoud[0].s<=1.5&&keepLoud[0].e>2,'a caption inside speech stays on that speech ('+keepLoud[0].s+'-'+keepLoud[0].e+')');
ok(LC79.alignLive([],env).length===0&&LC79.alignLive([{s:0,e:1,t:"x"}],[]).length===1,'empty input safe');
// motif: fork. White plays 1.e4 e5 2.Nf3 Nc6 3.Bc4 Nd4?? ... construct: knight fork Nc7+ style
function G(pgn){const g=new Chess();g.load_pgn(pgn);const h=g.history({verbose:true});const r=new Chess();const fens=[r.fen()],moves=[];h.forEach(m=>{r.move(m.san);moves.push({san:m.san,color:m.color,from:m.from,to:m.to,num:Math.ceil((moves.length+1)/2)});fens.push(r.fen())});return{moves,fens,headers:{White:"A",Black:"B",WhiteElo:"1210",BlackElo:"1190"}}}
// Black blunders 3...Qe7?? allowing ... simpler: classic fork: 1.e4 e5 2.Nf3 d6 3.Bc4 Bg4 4.Nc3 g6?? 5.Nxe5 (Legal's) ; use knight fork: 1.e4 e5 2.Nf3 Nc6 3.Bc4 Nd4 4.Nxe5 Qg5 5.Nxf7?? Qxg2
let g=G("1.e4 e5 2.Nf3 Nc6 3.Bc4 Nd4 4.Nxe5 Qg5 5.Nxf7 Qxg2");
let it={i:8,color:"w",san:"Nxf7",num:5,best:"e5f3",reply:"g5g2",replySan:"Qxg2",loss:40,cls:"blunder",bestSan:"Nf3"};
let mo=LC79.motifOf(g,it);ok(!!mo&&!!mo.id,'motif found: '+mo.id+' / '+mo.text);
// fork test: position where reply Nc2+ forks king and rook
g=G("1.e4 e5 2.Nf3 Nc6 3.Bc4 Nd4 4.Nxe5 Qg5 5.Bxf7+ Ke7 6.d4 Qxg2 7.Rf1 Qxe4+ 8.Be2 Nf3#");
// the rook steps into a knight fork; only their first move is known, so LC83 plays the fork out itself and proves it
const f1="4k3/8/8/8/3n4/8/7P/3RK3 w - - 0 1";const a=new Chess(f1);const m1=a.move("Ra1");
const g2={moves:[{san:"Ra1",color:"w",from:"d1",to:"a1",num:1}],fens:[f1,a.fen()],headers:{}};
mo=LC79.motifOf(g2,{i:0,color:"w",san:"Ra1",num:1,best:null,reply:"d4c2",replySan:"Nc2+"});
ok(mo.id==="fork"&&/Nc2\+ forks your king on e1 and your rook on a1/.test(mo.text),'knight fork proven from one move: '+mo.id+' / '+mo.text);
const e1=LC79.motifOf({moves:[{san:"h3",color:"w",from:"h2",to:"h3",num:1}],fens:["4k3/8/8/8/3n4/8/7P/3RK3 w - - 0 1","4k3/8/8/8/3n4/7P/8/3RK3 b - - 0 1"],headers:{}},{i:0,color:"w",san:"h3",num:1,best:"d1d4",reply:"d4c2",replySan:"Nc2+"});
ok(e1.id==="missedTactic"&&/Rxd4/.test(e1.text),'a check that wins nothing is not called a fork; the free knight is named: '+e1.id+' / '+e1.text);
// hanging piece
const f3="4k3/8/8/3q4/8/8/8/3QK3 w - - 0 1";const b3=new Chess(f3);b3.move("Qd4");
mo=LC79.motifOf({moves:[{san:"Qd4",color:"w",from:"d1",to:"d4",num:1}],fens:[f3,b3.fen()],headers:{}},{i:0,color:"w",san:"Qd4",num:1,reply:"d5d4",replySan:"Qxd4"});
ok(mo.id==="hanging",'hanging piece: '+mo.id);
// mate missed
const f4="6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1";const b4=new Chess(f4);b4.move("Kf1");
mo=LC79.motifOf({moves:[{san:"Kf1",color:"w",from:"g1",to:"f1",num:1}],fens:[f4,b4.fen()],headers:{}},{i:0,color:"w",san:"Kf1",num:1,best:"a1a8",reply:null});
ok(mo.id==="missedMate",'missed mate in 1: '+mo.label);
// trimmed pgn
g=G("1.e4 e5 2.Nf3 Nc6 3.Bc4 Nd4 4.Nxe5 Qg5 5.Nxf7 Qxg2 6.Rf1");
const tp=LC79.trimmedPgn(g,{i:8,color:"w",san:"Nxf7",num:5,cls:"blunder",bestSan:"Nf3",replySan:"Qxg2"});
ok(/5\. Nxf7\?\? \(5\. Nf3\) \{Punished by Qxg2\} Qxg2/.test(tp),'trimmed PGN marks the mistake: '+tp.split('\n').pop());
const plain=LC79.trimmedPgn(g,{i:8,color:"w",san:"Nxf7",num:5},true);const cc=new Chess();ok(cc.load_pgn(plain),'plain trimmed PGN loads in chess.js: '+plain);
// callout
const c=LC79.makeCallout(LC79.BUILT[0],1.2);ok(c.text==="2105 ELO Coach"&&c.sound==="ping"&&c.arrow&&c.t===1.2,'authority preset callout');
// ---- Studio 2.0 NLE: silences, split, trim, delete, ripple, captions ----
const TK={};global.LanckrietStudio={_t:{Takes:{list:[],get:id=>TK[id]||null,persistMeta(){}},Trim:{thr:-45}}};
// 20 s take: voice 0-2, silence 2-7 (5 s), voice 7-9, silence 9-11.5 (2.5 s), voice 11.5-14, silence 14-20 (6 s, trailing)
const envT=[];for(let i=0;i<200;i++){const t=i*.1;envT.push((t<2)||(t>=7&&t<9)||(t>=11.5&&t<14)?-18:-62)}
const thr=LC79.envThr(envT,-45);ok(thr>-62&&thr<-18,'adaptive threshold sits between floor and voice ('+thr+')');
ok(LC79.envThr([-50,-50,-50,-50,-50,-50,-50,-50,-50,-50,-50],-45)===-45,'flat level track falls back to the Trim threshold');
const q4=LC79.findQuiet(envT,thr,4,0,20);ok(q4.length===2&&Math.abs(q4[0].s-2)<.01&&Math.abs(q4[0].e-7)<.01&&Math.abs(q4[1].s-14)<.01,'silences over 4 s: 2-7 and the trailing 14-20 ('+JSON.stringify(q4)+')');
const k4=LC79.speechRanges(envT,0,20,4,thr);
ok(k4.length===2&&k4[0].s===0&&Math.abs(k4[0].e-2.2)<.01&&Math.abs(k4[1].s-6.8)<.01&&Math.abs(k4[1].e-14.2)<.01,'speech pieces at 4 s keep 0.2 s of air and cut the trailing silence ('+JSON.stringify(k4)+')');
const k15=LC79.speechRanges(envT,0,20,1.5,thr);ok(k15.length===3,'at 1.5 s the 2.5 s pause is cut too (3 pieces)');
ok(JSON.stringify(LC79.complement([{s:1,e:2},{s:3,e:4}],0,5))==='[{"s":0,"e":1},{"s":2,"e":3},{"s":4,"e":5}]','complement of keep ranges = cuts');
ok(JSON.stringify(LC79.minus([{s:0,e:10}],[{s:2,e:3},{s:2.5,e:4},{s:9,e:12}]))==='[{"s":0,"e":2},{"s":4,"e":9}]','ranges minus overlapping cuts');
TK.a={id:"a",name:"Take 1",url:"blob:a",durationMs:20000,env:envT.slice(),cuts:[],trimIn:0,trimOut:20,captions:[{s:7.2,e:8.6,t:"second piece"}]};
const sil=LC79.autoSilence(TK.a,4);ok(sil.n===2&&TK.a.cuts.length===2&&TK.a.cuts.every(c=>c.auto&&c.lc79),'after a take: 2 silences over 4 s become auto cuts ('+sil.sec+' s)');
ok(LC79.autoSilence(TK.a,4).n===0,'running it again adds nothing');
const P={id:"p",clips:[],callouts:[],useCuts:true};
P.clips=LC79.clipsFor(TK.a,P);ok(P.clips.length===2&&P.clips.every(c=>c.raw),'the take comes in as 2 blocks (its voice pieces)');
let segs=LC79.segments(P);ok(segs.length===2&&Math.abs(segs[1].T0-2.2)<.01,'ripple: block 2 starts right after block 1 (T0 '+segs[1].T0+')');
const tot0=segs.total;
const r15=LC79.cutSilences(P,1.5,-45);ok(r15.places===1&&P.clips.length===3&&Math.abs(r15.removed-2.1)<.05,'Cut silences 1.5 s: the 2.5 s pause goes, '+r15.removed+' s shorter');
ok(LC79.cutSilences(P,1.5,-45).places===0,'cutting again finds nothing');
const nb=LC79.splitAt(P,1.0);ok(nb&&P.clips.length===4&&Math.abs(P.clips[0].out-1)<.001&&Math.abs(P.clips[1].in-1)<.001,'blade at 1.0 s splits block 1 in two');
ok(LC79.splitAt(P,0)===null,'no split on an edge');
const before=LC79.segments(P).total;LC79.trimClip(P,P.clips[1].id,"r",1.5);segs=LC79.segments(P);
ok(Math.abs(before-segs.total-.7)<.01&&Math.abs(segs[2].T0-1.5)<.01,'trim the end: the next block moves up, no gap ('+segs[2].T0+')');
LC79.trimClip(P,P.clips[1].id,"l",5);ok(P.clips[1].in<=P.clips[1].out-.1+1e-9,'trim never makes a block shorter than 0.1 s');
const del=P.clips[2].id;ok(LC79.deleteClip(P,del)&&P.clips.length===3,'delete removes the block');
segs=LC79.segments(P);let gap=0;for(let i=1;i<segs.length;i++)gap=Math.max(gap,Math.abs(segs[i].T0-(segs[i-1].T0+segs[i-1].e-segs[i-1].s)));ok(gap<1e-9,'magnetic: no gap anywhere after split, trim and delete');
ok(LC79.capLine(TK.a,8).t==="second piece"&&LC79.capLine(TK.a,9)===null,'captions are timed on the take, so they follow the cut blocks');
const st=LC79.capStyle({cap:{x:.3,scale:1.5}},1080,1920);ok(st.x===.3&&st.scale===1.5&&st.y===.78&&st.box===true,'caption box style: own place and size, defaults for the rest');
// drawCaption on a stub canvas: box follows x/y and scale
const calls=[];const cg={save(){},restore(){},measureText:t=>({width:String(t).length*10}),fillText(){},strokeText(){},beginPath(){},moveTo(){},arcTo(){},closePath(){},fill(){calls.push('fill')},set font(v){},set textAlign(v){},set textBaseline(v){},set fillStyle(v){},set globalAlpha(v){},set shadowColor(v){},set shadowBlur(v){},set lineJoin(v){},set lineWidth(v){},set strokeStyle(v){}};
const b1=LC79.drawCaption(cg,1080,1920,{t:"hello there"},LC79.capStyle({cap:{x:.5,y:.5}},1080,1920),0),b2=LC79.drawCaption(cg,1080,1920,{t:"hello there"},LC79.capStyle({cap:{x:.5,y:.5,scale:2}},1080,1920),0);
ok(b1&&Math.abs(b1.y+b1.h/2-960)<1&&b2.h>b1.h*1.5&&calls.length===2,'caption box centred on its place, scale makes it bigger, background drawn');
ok(LC79.drawCaption(cg,1080,1920,{t:"x"},LC79.capStyle({cap:{box:false}},1080,1920),0)&&calls.length===2,'box off: no background');
const ev=LC79.envOf({numberOfChannels:1,length:4410,sampleRate:44100,getChannelData:()=>{const a=new Float32Array(4410);for(let i=0;i<2205;i++)a[i]=.5*Math.sin(i/5);return a}});ok(ev.length===1&&ev[0]<-6&&ev[0]>-20,'decoded audio gives an RMS level in dB per 0.1 s ('+ev[0]+')');
ok(LC79.envDt({env:new Array(95),durationMs:10000})>0.104&&LC79.envDt({env:new Array(100),durationMs:10000})===.1,'level timing stretches to the real take length when the timer drifted');
// 9.54.0: hidden layers stay in the project but leave the video
TK.hid={id:"hid",name:"Take H",durationMs:10000,cuts:[],trimIn:0,trimOut:null,env:[]};
const ph={clips:[{id:"c1",take:"hid",in:0,out:4},{id:"c2",take:"hid",in:4,out:7},{id:"c3",take:"hid",in:7,out:10}],callouts:[],useCuts:true};
ok(Math.abs(LC79.segments(ph).total-10)<.01,'three visible blocks: 10 s');
ph.clips[1].hidden=true;const sh=LC79.segments(ph);ok(Math.abs(sh.total-7)<.01&&sh.every(x=>x.clip.id!=="c2")&&ph.clips.length===3,'a hidden block is left out of the video but stays in the project (7 s)');
ph.clips.forEach(c=>{c.hidden=true});ok(LC79.segments(ph).length===0,'every block hidden: nothing to play');
// 9.55.0: tracks, captions on the timeline, versions
TK.cap={id:"cap",name:"Take C",durationMs:10000,cuts:[],trimIn:0,trimOut:null,env:[],captions:[{s:1,e:2,t:"one"},{s:5,e:6,t:"two"},{s:8,e:9,t:"three"}]};
const pt={clips:[{id:"k1",take:"cap",in:0,out:3},{id:"k2",take:"cap",in:7,out:10}],callouts:[{id:"a",t:1,dur:2},{id:"b",t:2,dur:2,track:"gone"}],useCuts:true};
ok(LC79.tracksOf(pt).length===1&&pt.callouts.every(c=>c.track==="o1"),'an old project gets track V2 and every callout lands on it');
const ci=LC79.capItems(pt);ok(ci.length===2&&ci[0].T0===1&&Math.abs(ci[1].T0-4)<1e-6&&ci.every(x=>x.c.t!=="two"),'captions follow the cut: "two" sits in a cut part, "three" moves to 0:04');
pt.tracks.push({id:"o2",name:"V3"});pt.callouts[1].track="o2";pt.tracks[1].hidden=true;
ok(LC79.coOn(pt,pt.callouts[0])&&!LC79.coOn(pt,pt.callouts[1]),'a hidden track hides its callouts');
const va=LC79.visOf(pt);pt.tracks[1].hidden=false;pt.tracks[0].hidden=true;LC79.applyVis(pt,va);ok(!pt.tracks[0].hidden&&pt.tracks[1].hidden&&va.tracks.join()==="o2",'a version brings back exactly its hidden tracks');

// ---- 9.78.0: captions on the voice, clusters, scene places ----
{const env2=[];for(let i=0;i<300;i++){const t=i*.1;env2.push((t>=2&&t<6)||(t>=9&&t<14)||(t>=20&&t<25)?-20:-60)}
 /* the speech service's burst: the lines of the first two sentences arrive together at the end of each sentence */
 const burst=[{s:5.5,e:6.2,t:"so this is the first idea"},{s:6.2,e:6.4,t:"about the opening"},{s:13.5,e:13.9,t:"now the second part where"},{s:13.9,e:14.1,t:"we look at the middlegame"},{s:14.1,e:14.3,t:"and its plans"},{s:25.2,e:25.8,t:"last line to finish the video"}];
 const f0=LC79.capFit(burst,env2,-45);ok(f0.bad,'a burst of live captions is seen as badly timed ('+JSON.stringify(f0)+')');
 const rt=LC79.retimeCaps(burst,env2,{thr:-45});const f1=LC79.capFit(rt,env2,-45);
 ok(!f1.bad&&f1.silence===0&&f1.piled===0,'after timing: no caption starts in silence or piles up ('+JSON.stringify(f1)+')');
 ok(Math.abs(rt[0].s-2)<.05&&rt[1].e<=6.4&&Math.abs(rt[2].s-9)<.05&&Math.abs(rt[5].s-20)<.05,'each sentence starts where its voice starts (2.0 / 9.0 / 20.0 s)');
 ok(rt.every((c,i)=>!i||c.s>=rt[i-1].e-1e-6),'no overlaps after timing');
 ok(rt.filter(c=>c.w).every(c=>c.w.length===c.t.split(" ").length&&c.w[0].s>=c.s-1e-6),'every word gets its own time (karaoke)');
 ok(rt.map(c=>c.t).join("|")===burst.map(c=>c.t).join("|"),'the text and the order stay the same');
 /* already well timed (whisper-like): the check leaves it alone */
 ok(!LC79.capFit([{s:2,e:5.9,t:"a"},{s:9,e:13.8,t:"b"},{s:20,e:24.9,t:"c"}],env2,-45).bad,'well-timed captions are not flagged');
 /* the clip of the edit studio: captions follow cut silences, no slivers on the edge of a cut */
 TK.r={id:"r",name:"Take R",url:"blob:r",durationMs:30000,env:env2.slice(),cuts:[],trimIn:0,trimOut:30,captions:burst.map(c=>Object.assign({},c))};
 const PR={id:"pr",clips:[{id:"c1",take:"r"}],callouts:[],useCuts:true};LC79.cutSilences(PR,1.5,-45);
 const before=LC79.capItems(PR);const slv=before.filter(x=>x.T1-x.T0<.3).length;
 TK.r.captions=LC79.retimeCaps(TK.r.captions,TK.r.env,{thr:-45});const after=LC79.capItems(PR);
 ok(slv===0,'capItems: no sliver on the edge of a cut (every caption piece is 0.3 s or more)');
 ok(after.length===6&&after.every((x,i)=>!i||x.T0>=after[i-1].T1-.01),'after timing, all 6 captions are on the cut timeline, in order ('+after.map(x=>x.T0.toFixed(1)).join(",")+')');
 /* clusters: own look for a group, the rest keeps the project look */
 PR.cap={y:.86};const g=LC79.makeGroup(PR,[{take:"r",i:2},{take:"r",i:3}],"Board part");g.st={y:.2,scale:1.4};
 const st2=LC79.capStyleAt(PR,1080,1920,TK.r,0,TK.r.captions[2]),st0=LC79.capStyleAt(PR,1080,1920,TK.r,0,TK.r.captions[0]);
 ok(st2._src==="group"&&st2.y===.2&&st2.scale===1.4,'a caption in a cluster takes the cluster look');
 ok(st0._src==="project"&&st0.y===.86,'a caption outside it keeps the project look');
 ok(LC79.groupOf(PR,TK.r,TK.r.captions[4])===null,'the neighbour after the cluster is not in it');
 const g2=LC79.makeGroup(PR,[{take:"r",i:3}],"Solo");ok(LC79.groupOf(PR,TK.r,TK.r.captions[3])===g2&&LC79.groupOf(PR,TK.r,TK.r.captions[2])===g,'moving one caption to a new cluster takes it out of the old one only');
 /* scene places: the take's scene log decides, a cluster still wins */
 TK.r.scenes=[{t:0,scene:"classic",z:null},{t:8,scene:"split",z:{x:.5,y:.6,w:.92}}];
 const sA=LC79.capStyleAt(PR,1080,1920,TK.r,0,TK.r.captions[0]),sB=LC79.capStyleAt(PR,1080,1920,TK.r,0,TK.r.captions[5]);
 ok(sA._src==="project"&&sB._src==="scene"&&sB.y===.6&&sB.w===.92,'captions spoken in Split take the Split place, the Classic ones the project look');
 ok(LC79.capStyleAt(PR,1080,1920,TK.r,0,TK.r.captions[2])._src==="group",'a cluster wins over the scene place');
 PR.capSc={split:{y:.3}};ok(LC79.capStyleAt(PR,1080,1920,TK.r,0,TK.r.captions[5]).y===.3,'the project can overrule a scene place');
 PR.capScOff=true;ok(LC79.capStyleAt(PR,1080,1920,TK.r,0,TK.r.captions[5])._src==="project",'scene places can be switched off for a project');
 /* 9.92.0: moving a caption in a scene without a Scene Builder place (Classic) moves only that scene, never the other scenes */
 {PR.capScOff=false;PR.capSc={};PR.cap={y:.86};
  const e=LC79.capEditObj(PR,1080,1920,TK.r,0,TK.r.captions[0]);e.obj.y=.15;
  const cA=LC79.capStyleAt(PR,1080,1920,TK.r,0,TK.r.captions[0]),cB=LC79.capStyleAt(PR,1080,1920,TK.r,0,TK.r.captions[5]);
  ok(e.kind==="scene"&&e.scene==="classic"&&e.made,'dragging a Classic caption edits the Classic scene box (got '+e.kind+' '+e.scene+')');
  ok(cA.y===.15&&cB.y!==.15&&PR.cap.y===.86,'the Classic captions moved, the Split captions and the project look stayed ('+cA.y+' / '+cB.y+' / '+PR.cap.y+')');
  const e2=LC79.capEditObj(PR,1080,1920,TK.r,0,TK.r.captions[5]);e2.obj.y=.4;
  ok(e2.kind==="scene"&&e2.scene==="split"&&LC79.capStyleAt(PR,1080,1920,TK.r,0,TK.r.captions[0]).y===.15&&LC79.capStyleAt(PR,1080,1920,TK.r,0,TK.r.captions[5]).y===.4,'each scene keeps its own saved box');
  const T0={id:"old",captions:[{s:0,e:1,t:"x"}]};ok(LC79.capEditObj(PR,1080,1920,T0,0,T0.captions[0]).kind==="project",'a take without a scene log still edits the project look');
  PR.capScOff=true;ok(LC79.capEditObj(PR,1080,1920,TK.r,0,TK.r.captions[0]).kind==="project",'with scene places off, the project look is edited');PR.capScOff=false;}
 {const beep=[];for(let i=0;i<40;i++)beep.push(i%10===4?-4:-90);const cc=[{s:.2,e:1.7,t:"Every move starts with the opponent"},{s:2,e:3.5,t:"What did their last move change?"}];
  ok(!LC79.capFit(cc,beep).bad&&JSON.stringify(LC79.retimeCaps(cc,beep))===JSON.stringify(cc),'a beep track (no voice) never squeezes the captions: they are left as they are')}
 ok(LC79.autoZone("split",9/16).y===.6&&LC79.autoZone("pip",9/16).y<.2&&LC79.autoZone("classic",9/16)===null,'auto places: the seam in Split, the top in Bubble, the project look in Classic');
}

// 9.86.0: automatic caption place: a caption steps out of a callout on screen at the same moment, never off the frame
{
  const fake=()=>{let font="800 40px Sora";return{save(){},restore(){},set font(v){font=v},get font(){return font},measureText(t){const m=/(\d+)px/.exec(font);return{width:String(t).length*(m?+m[1]:20)*.55}},setTransform(){}}};
  const g=fake(),W=1080,H=1920,take={id:"t1",captions:[{s:0,e:2,t:"Look at this fork"}]},ln=take.captions[0];
  const p={cap:{y:.78},tracks:[{id:"V2"}],callouts:[{id:"c1",track:"V2",t:0,dur:3,x:.5,y:.78,text:"FREE COURSE IN BIO",bg:"#38bdf8",fg:"#000"}]};
  const st=LC79.capAuto(g,W,H,p,take,1,1,ln);
  const cb=LC79.calloutBox(g,W,H,p.callouts[0],1),bx=LC79.drawCaption(g,W,H,ln,st,1,true);
  const over=!(bx.x+bx.w<=cb.x||cb.x+cb.w<=bx.x||bx.y+bx.h<=cb.y||cb.y+cb.h<=bx.y);
  ok(st.y!==.78&&!over,'caption moved off the callout (y '+st.y+')');
  ok(bx.y>=0&&bx.y+bx.h<=H&&bx.x>=0&&bx.x+bx.w<=W,'caption stays on the frame');
  const later=LC79.capAuto(g,W,H,p,take,1,5,ln);ok(later.y===.78,'callout gone: the caption keeps its own place');
  ok(LC79.capAuto(g,W,H,Object.assign({},p,{capAutoOff:true}),take,1,1,ln).y===.78,'Auto place off keeps it where it is set');
  const long={s:0,e:1,t:"Supercalifragilisticexpialidocious-ultralongword"};const lb=LC79.drawCaption(g,540,960,long,{x:.5,y:.8,w:.86,scale:1},.5,true);
  ok(lb.x>=0&&lb.x+lb.w<=540,'one very long word shrinks instead of running off a 540 px frame ('+Math.round(lb.w)+' px)');
}
console.log('RESULT',pass,'passed',fail,'failed');process.exit(fail?1:0);
