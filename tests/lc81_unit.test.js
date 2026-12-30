/* LC81.train (9.138.0, R5): a line you know comes back before you forget it, one back and one new. With the real code out of app.html. */
const fs=require('fs'),path=require('path');let ok=0,bad=0;const is=(n,a,b)=>{const x=JSON.stringify(a)===JSON.stringify(b);x?ok++:(bad++,console.log('NOT RIGHT',n,'\n  got ',JSON.stringify(a),'\n  want',JSON.stringify(b)))};
const s=fs.readFileSync(path.join(__dirname,'../app.html'),'utf8'),i=s.indexOf('const LC81=(()=>{'),a=s.indexOf('  const train={',i),b=s.indexOf('\n  };',a)+5,src=s.slice(a,b);
const DAY=864e5,NOW=Date.now(),mem={},done={},solid=[],toasts=[];let picked='';
const env={esc:x=>x,icon:()=>'',txt:()=>'',toast:t=>toasts.push(t),go(){},rerender(){},routeFromHash:()=>'openings',bringBoard(){},location:{hash:''},Store:{get:(k,d)=>k in mem?JSON.parse(JSON.stringify(mem[k])):d,set:(k,v)=>{mem[k]=v}},
  App:{unlocked:()=>true,progress:{},ui:{}},SmartSkip:{CFG:{minAcc:.8},done:(id,m)=>m==='learn'?!!done[id]:solid.indexOf(id)>=0},LC61:{levelLines:L=>L,learnPasses:id=>done[id]?2:0},LC66:{flagged:()=>false},builtinGroup:()=>G};
const G={name:'Caro-Kann',lines:['a','b','c','d'].map(id=>({id,title:id.toUpperCase()}))};
const train=new Function(...Object.keys(env),src+';return train')(...Object.values(env));
const set=(o)=>{Object.keys(o).forEach(id=>{done[id]=true;if(solid.indexOf(id)<0)solid.push(id);env.App.progress[id]={runs:2,best:1,last:NOW-o[id]*DAY}})};
is('nothing known yet: learn the first line',[train.pick(G).line.id,train.pick(G).why],['a','learn']);
set({a:1});is('one day after you learned it: not yet',[train.pick(G).line.id,train.pick(G).why],['b','learn']);
set({a:4});is('four days: it comes back, although new lines are left',[train.pick(G).line.id,train.pick(G).why],['a','due']);
train.run('x');is('it counts once and the next one is new',[mem['lc81-back'],train.pick(G).why],[{n:{a:1},last:'due'},'learn']);is('it says so',/You know this one. It comes back before you forget it: A/.test(toasts[0]),true);
train.run('x');is('after a new one a known one may come again',mem['lc81-back'].last,'new');
is('the second time after ten days, not four',[train.pick(G).why,(set({a:11}),train.pick(G).why)],['learn','due']);
mem['lc81-back']={n:{a:3},last:'new'};set({a:45,b:5});is('the one that is the latest for its own rhythm first (b after 5 of 3 days, a after 45 of 60)',train.pick(G).line.id,'b');
set({a:200,b:5});is('and the other way round',train.pick(G).line.id,'a');
set({a:1,b:1,c:1,d:1});is('everything known and fresh: the one from longest ago',train.pick(G).why,'stale');
set({c:9});mem['lc81-back'].last='due';is('all known: a line that is due goes first, also twice in a row',[train.pick(G).line.id,train.pick(G).why],['c','due']);
solid.splice(solid.indexOf('b'),1);mem['lc81-back']={n:{b:2},last:'due'};train.run('x');is('missed it: trained again and its rhythm starts over',mem['lc81-back'],{n:{b:0},last:'new'});
mem['lc81-back']='x';is('a broken store does no harm',train.back(),{n:{},last:''});
console.log(ok+' passed, '+bad+' failed');process.exit(bad?1:0);
