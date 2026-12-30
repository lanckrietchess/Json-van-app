/* LC195 Guess my move: what a guess is worth, which game comes next, and every game in data/guess.json played through with chess.js. (needs npm install in tests/ for chess.js) */
const fs=require('fs'),path=require('path'),R=path.join(__dirname,'..');let ok=0,bad=0;
const is=(n,a,b)=>{const x=JSON.stringify(a)===JSON.stringify(b);x?ok++:(bad++,console.log('NOT RIGHT',n,'\n  got ',JSON.stringify(a).slice(0,600),'\n  want',JSON.stringify(b)))};
const src=fs.readFileSync(path.join(R,'lc195.js'),'utf8');const L=new Function(src+';return LC195;')();
const {judge,pick,cost,intro}=L._t,q=[17,{e5e4:0,c6c5:15,e8g8:24,f7f5:34,a7a8q:60}];
is('the same move',judge(q,'e5e4','e5e4'),{p:3,k:'same',cost:0});is('just as good',judge(q,'e5e4','c6c5'),{p:3,k:'good',cost:15});is('a little weaker',judge(q,'e5e4','f7f5'),{p:1,k:'near',cost:34});
is('not on the list',judge(q,'e5e4','h7h6'),{p:0,k:'off',cost:null});is('better than mine is never punished',judge(q,'f7f5','e5e4'),{p:3,k:'good',cost:0});is('a pawn that becomes a queen',judge(q,'e5e4','a7a8'),{p:1,k:'near',cost:60});
const G=[{id:'a',r:900},{id:'b',r:1300},{id:'c',r:1900}];
is('near your rating',[pick(G,850,{},'').id,pick(G,1950,{},'').id],['a','c']);is('not the one you just had',pick(G,850,{},'a').id,'b');is('one you played comes last',pick(G,900,{a:1,b:1},'').id,'c');is('nothing left is null',pick([],900,{},''),null);
is('words or numbers',[cost(null,true),cost(250,true),cost(120,true),cost(120,false),cost(null,false)],['That gives something away.','That is a lot worse.','That is clearly worse.','That costs 1.2 pawns.','That costs more than three pawns.']);
is('who sits where',intro({r:821,o:779,c:'b',op:'Pirc Defense'}),'I was rated 821 here, my opponent 779. I have Black, Pirc Defense.');
let Chess=null;try{Chess=require('chess.js').Chess||require('chess.js')}catch(e){}
const D=JSON.parse(fs.readFileSync(path.join(R,'data/guess.json'),'utf8')).games;
is('games there',D.length>=(process.env.LC_FEW?1:30),true);is('every id once',new Set(D.map(g=>g.id)).size,D.length);
is('no names, no addresses',D.filter(g=>/@|http|\.com/.test(JSON.stringify(g))||Object.keys(g).some(k=>'id r o t c op y a e m q'.split(' ').indexOf(k)<0)).length,0);is('ten to twelve moments',D.filter(g=>g.q.length<10||g.q.length>12).map(g=>g.id),[]);
if(Chess){const wrong=[];D.forEach(g=>{const b=new Chess(),M=g.m.split(' '),at={};g.q.forEach(x=>{at[x[0]]=x[1]});let i=0;for(;i<M.length;i++){if(at[i]){if((b.turn()==='w'?'w':'b')!==g.c)wrong.push(g.id+' '+i+' not my turn');const all=b.moves({verbose:true}).map(m=>m.from+m.to+(m.promotion||''));Object.keys(at[i]).forEach(u=>{if(all.indexOf(u)<0)wrong.push(g.id+' '+i+' '+u)})}
  let m=null;try{m=b.move(M[i],{sloppy:true})}catch(e){}if(!m){wrong.push(g.id+' '+i+' '+M[i]);break}if(at[i]){const c=at[i][m.from+m.to+(m.promotion||'')];if(c==null||c>25)wrong.push(g.id+' '+i+' my move costs '+c)}}});is('every game can be played, every answer is a legal move, my own move is good',wrong.slice(0,8),[])}
else console.log('chess.js is not here: the games were not played through');
console.log(ok+' passed, '+bad+' failed');process.exit(bad?1:0);
