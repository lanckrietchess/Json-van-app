/* LC199: what's new. Which sentence shows, for whom, and the list itself. */
const fs=require('fs'),path=require('path');let ok=0,bad=0;const L=require('../lc199.js'),T=L._t;
const is=(n,a,b)=>{const x=JSON.stringify(a)===JSON.stringify(b);x?ok++:(bad++,console.log('NOT RIGHT',n,'\n  got ',JSON.stringify(a),'\n  want',JSON.stringify(b)))};
const N=JSON.parse(fs.readFileSync(path.join(__dirname,'../data/news.json'),'utf8')).items;
is('versions compare as numbers',[T.cmp('9.135.0','9.99.0')>0,T.cmp('9.135.0','9.135.0'),T.cmp('9.9.9','10.0.0')<0,T.cmp('','1.0.0')<0],[true,0,true,true]);
is('the newest one, once',[T.due(N,{v:'9.130.0'},false).v,T.due(N,{v:N[0].v},false),T.due([],{v:'1.0.0'},false)],[N[0].v,null,null]);
is('a new player sees none, an older one without a mark does',[T.due(N,{},true),T.due(N,{},false).v],[null,N[0].v]);
is('newest first',N.slice(1).every((x,i)=>T.cmp(N[i].v,x.v)>=0&&N[i].d>=x.d),true);
is('one plain sentence each',N.filter(x=>x.t.length>95||!/[.!]$/.test(x.t)||(x.t.match(/[.!?](\s|$)/g)||[]).length!==1).map(x=>x.t),[]);
is('every address is a page of ours',N.filter(x=>!T.link(x.href)).map(x=>x.href),[]);is('no other address gets in',[T.link('https://x.y'),T.link('javascript:alert(1)'),T.link('//evil.com/x')],['','','']);
const app=fs.readFileSync(path.join(__dirname,'../app.html'),'utf8');
is('every page exists',N.filter(x=>x.href[0]==='#').map(x=>x.href.slice(1)).filter((r,i,a)=>a.indexOf(r)===i&&!(new RegExp('MOUNT\\[?\\.?["\']?'+r+'["\']?\\]?\\s*=|["\'\\s,{]'+r.replace(/-/g,'\\-')+'["\']?\\s*:|"#?'+r+'"').test(app))),[]);
is('texts are escaped',/<script/.test(T.html([{v:'1.0.0',d:'2026-01-01',t:'<script>x</script>.',href:''}])),false);
console.log(ok+' passed, '+bad+' failed');process.exit(bad?1:0);
