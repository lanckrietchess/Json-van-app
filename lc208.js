/*@@module lc208*/
/* LC208 (build 9.142.0, asked by Kyenzo on 1 Jan 2027): the Skills library of the Creator Studio, for him and his business partners.
     "ik wil ook meer focussen op mijn skills dan mijn scripts": twelve skills, each with what it is, the numbers behind it, what to do, ten minutes of practice and how you
     know you have it; four weeks; the playbook as a PDF; and a skill check that reads the captions of a take and says the facts: the words of the first sentence, when
     it is finished, the length, the words a minute and the ask at the end, next to what coaches and chess accounts do. No AI and nothing sent anywhere.
   The hooks, titles, outlines, ideas and weekly challenges that came out of the same analysis are rows in the shared library (table lc15_studio_items, filled by
     sql/20270110100000_lc208_studio_library.sql), so everybody can mark them flop, fine or viral. net() loads and reports with the signed-in account
     (lc208_library / lc208_report / lc208_outcome: the owner or an active partner); the older member route stays the way in without an account.
   Source of all of it: data/studio-library.json (python3 tools/studio_library.py writes the SQL and the PDF from it).
   Pure parts for the tests: words, measure, judge, trend, weekOf. Suites: node tests/lc208_unit.test.js, python3 tests/lc208_sql.test.py, python tests/run.py r9149. */
const LC208=(()=>{
  "use strict";
  const VERSION="9.142.0",KEY="lc208",W=window,PDF="/assets/studio/skills-playbook.pdf",GAP=.45;
  const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const rd=()=>{try{return JSON.parse(localStorage.getItem(KEY)||"null")||{}}catch(e){return{}}},wr=o=>{try{localStorage.setItem(KEY,JSON.stringify(Object.assign(rd(),o)))}catch(e){}};
  const studio=()=>{try{return W.LanckrietStudio||null}catch(e){return null}};
  /* ---------- pure: the facts of a take ---------- */
  /* the captions as single words with their time; a line without word times gets its time shared out by letters */
  function words(caps){const out=[];(caps||[]).forEach(c=>{const t=String(c&&c.t||"").trim().split(/\s+/).filter(Boolean);if(!t.length)return;
    const w=Array.isArray(c.w)&&c.w.length===t.length?c.w:null,n=t.reduce((a,x)=>a+x.length+1,0);let p=+c.s||0;const d=Math.max(.05,(+c.e||p)-p);
    t.forEach((x,i)=>{const s=w?+w[i].s:p,e=w?+w[i].e:p+d*(x.length+1)/n;p=e;out.push({t:x,s:s,e:e})})});return out.sort((a,b)=>a.s-b.s)}
  /* only what is kept: every block [{take, in, out}] of a video after the cuts, on its own clock */
  function onClock(list,segs){if(!segs||!segs.length)return list.slice();const out=[];let T=0;segs.forEach(g=>{const a=+g.in||0,b=+g.out||0;
    list.filter(w=>(g.take==null||w.take==null||w.take===g.take)&&(w.s+w.e)/2>=a&&(w.s+w.e)/2<b).forEach(w=>out.push({t:w.t,s:T+w.s-a,e:T+w.e-a}));T+=Math.max(0,b-a)});return out.sort((a,b)=>a.s-b.s)}
  const ASK=[["follow",/\b(follow|subscribe)\b/],["comment",/\b(comment|tell me|let me know|write (it|them|this|down)?\s*(it )?(below|down)|which (one|of the two)|in the comments)\b/],["link",/\b(link|download|app|website)\b/],["message",/\b(dm|dms|message me|send me)\b/]];
  const ANNOUNCE=/^(hi|hey|hello|welcome|what'?s up|today|so today|in this (video|reel|short|one)|my name|let me|i will|i'?ll|i am going to|i'?m going to|we are going to|i am kyenzo|i'?m kyenzo|a (student|friend) of mine claimed)\b/;
  function measure(caps,segs,len){
    const all=onClock(words(caps),segs);
    const L=len!=null?+len:segs&&segs.length?segs.reduce((a,g)=>a+Math.max(0,g.out-g.in),0):all.length?all[all.length-1].e:0;
    if(all.length<4)return{ok:false,len:+L.toFixed(1),n:all.length};
    const t0=all[0].s;let i=0;for(;i<all.length-1;i++){if(/[.?!…]["”’)]?$/.test(all[i].t))break;if(i>=2&&all[i+1].s-all[i].e>=GAP)break;if(i>=39)break}
    const first=all.slice(0,i+1),txt=first.map(x=>x.t).join(" "),low=txt.toLowerCase();
    const tail=all.filter(w=>w.s>=all[all.length-1].e-12).map(x=>x.t).join(" ").toLowerCase(),asks=ASK.filter(a=>a[1].test(tail)).map(a=>a[0]);
    return{ok:true,first:txt,fw:first.length,fs:+Math.max(0,all[i].e).toFixed(1),lead:+t0.toFixed(1),len:+L.toFixed(1),n:all.length,wpm:Math.round(all.length/Math.max(1,L)*60),asks:asks,announce:ANNOUNCE.test(low),you:/\b(you|your|you'?re|you'?ll)\b/.test(low)};
  }
  const clock=s=>{s=Math.max(0,Math.round(+s||0));return Math.floor(s/60)+":"+String(s%60).padStart(2,"0")};
  /* every row: [id, what, this video, what it should be, ok 1 | almost .5 | no 0, the skill that trains it, one line] */
  function judge(m){if(!m||!m.ok)return[];const r=[];
    r.push({id:"fw",k:"First sentence",v:m.fw+" words",want:"12 or fewer",g:m.announce?0:m.fw<=12?1:m.fw<=16?.5:0,skill:"first",tip:m.announce?"It announces the advice. Say the advice itself.":m.fw<=12?"":"Cut "+(m.fw-12)+" word"+(m.fw-12===1?"":"s")+", or stop after the first idea."});
    r.push({id:"fs",k:"Finished after",v:m.fs+" s",want:"4 s",g:m.fs<=4?1:m.fs<=6?.5:0,skill:"first",tip:m.fs<=4?"":m.lead>=1?"Your first word comes after "+m.lead+" s. Cut that.":"The people who stay decide in these seconds."});
    r.push({id:"len",k:"Length",v:clock(m.len),want:"about 1:00, a story 1:30 to 2:30",g:m.len<=100?1:m.len<=150?.5:0,skill:"short",tip:m.len<=100?"":m.len<=150?"Fine for a story, long for one piece of advice.":"Which half could be another video?"});
    r.push({id:"wpm",k:"Words a minute",v:String(m.wpm),want:"150 or more",g:m.wpm>=150?1:m.wpm>=125?.5:0,skill:"pace",tip:m.wpm>=150?"":"Cut silences, and think before you record."});
    r.push({id:"ask",k:"Last sentence",v:m.asks.length?m.asks.length===1?"one ask ("+m.asks[0]+")":m.asks.length+" asks ("+m.asks.join(", ")+")":"no ask",want:"one ask",g:m.asks.length===1?1:m.asks.length?.5:0,skill:"end",tip:m.asks.length===1?"":m.asks.length?"Choose one.":"Ask for one thing and say why."});
    return r}
  const score=m=>judge(m).filter(r=>r.g===1).length;
  /* the first three videos against the last three, the middle value of each; only from six on */
  const mid=a=>{a=a.slice().sort((x,y)=>x-y);return a.length?a[Math.floor((a.length-1)/2)]:0};
  function trend(h){h=(h||[]).filter(x=>x&&x.m&&x.m.ok);if(h.length<6)return null;const a=h.slice(0,3).map(x=>x.m),b=h.slice(-3).map(x=>x.m),f=k=>[mid(a.map(x=>x[k])),mid(b.map(x=>x[k]))];return{n:h.length,fw:f("fw"),fs:f("fs"),len:f("len"),wpm:f("wpm")}}
  const weekOf=(from,now)=>from?Math.min(4,1+Math.floor(Math.max(0,(now||Date.now())-from)/6048e5)):1;
  const day=t=>{const d=new Date(t||Date.now());return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};

  /* ---------- the server ---------- */
  async function rpc(fn,a){
    try{const jwt=await LC26.sync.token();if(!jwt)return{ok:false,error:"auth"};
      const r=await LC26.sync.http("/rest/v1/rpc/"+fn,{method:"POST",headers:{Authorization:"Bearer "+jwt},body:JSON.stringify(a||{})}),j=r&&r.data;
      return r.status>=200&&r.status<300&&j&&typeof j==="object"?j:{ok:false,error:r.status===401||r.status===403?"forbidden":r.status?"server":"network"}}catch(e){return{ok:false,error:"network"}}}
  const signed=()=>{try{return!!(LC26.sync&&LC26.sync.session&&LC26.sync.session())}catch(e){return false}};
  /* the library through the account; old() = the older member route */
  async function load(old){if(signed()){const r=await rpc("lc208_library",{});if(r&&r.ok)return r}return old()}
  async function report(item,outcome,note,old){if(signed()){const r=await rpc("lc208_report",{p_item:item,p_outcome:outcome,p_note:note||null});if(r&&(r.ok||r.error!=="forbidden"))return r}return old()}
  async function outcome(id,o,note,old){if(signed()){const r=await rpc("lc208_outcome",{p_report:id,p_outcome:o,p_note:note||null});if(r&&(r.ok||r.error!=="forbidden"))return r}return old()}
  const opener=x=>!/^(last|second)/i.test(String(x&&x.kind||""));

  /* ---------- the data ---------- */
  let D=null,P=null;
  const data=()=>D?Promise.resolve(D):P||(P=fetch("/data/studio-library.json?v="+VERSION).then(r=>r.ok?r.json():null).then(j=>{D=j;P=null;return j}).catch(()=>{P=null;return null}));

  /* ---------- what can be checked: the projects and the takes, newest first ---------- */
  const takes=()=>{try{return studio()._t.Takes.list||[]}catch(e){return[]}};
  const dur=t=>(+(t&&t.durationMs)||0)/1e3;
  function ofProject(p){const by={};takes().forEach(t=>{by[t.id]=t});const segs=(p.clips||[]).filter(c=>by[c.take]).map(c=>({take:c.take,in:+c.in||0,out:c.out!=null?+c.out:dur(by[c.take])})),seen={},list=[];
    segs.forEach(g=>{if(seen[g.take])return;seen[g.take]=1;words(by[g.take].captions).forEach(w=>list.push(Object.assign({take:g.take},w)))});return{words:list,segs:segs}}
  function segsOf(t){try{return LC79.clipsFor(t,null).map(c=>({in:c.in,out:c.out}))}catch(e){return null}}
  const mTake=t=>measure(t.captions,segsOf(t));
  function mProject(p){const x=ofProject(p),all=onClock(x.words,x.segs);return measureWords(all,x.segs.reduce((a,g)=>a+Math.max(0,g.out-g.in),0))}
  const measureWords=(list,len)=>measure(list.map(w=>({t:w.t,s:w.s,e:w.e,w:[{s:w.s,e:w.e}]})),null,len);
  function keep(id,name,m){if(!m||!m.ok)return;const h=(rd().h||[]).filter(x=>x.id!==id);h.push({id:id,name:String(name||"").slice(0,60),at:Date.now(),m:{ok:true,fw:m.fw,fs:m.fs,len:m.len,wpm:m.wpm,asks:m.asks,announce:m.announce}});wr({h:h.slice(-80)})}
  const mark=g=>g===1?'<span class="k8-y" title="Good">✓</span>':g?'<span class="k8-m" title="Almost">~</span>':'<span class="k8-n" title="Work on this">•</span>';
  function checkHTML(m,short){
    if(!m)return"";if(!m.ok)return'<p class="hint">No words to read yet. The check needs captions: open Captions in the Edit Studio and write them first.</p>';
    const r=judge(m),s=score(m);
    if(short){const bad=r.filter(x=>x.g!==1)[0];return'<p class="rv-skill" data-lc208-line><b>Skill check '+s+'/5</b> · first sentence '+m.fw+' words in '+m.fs+' s · '+clock(m.len)+' · '+m.wpm+' words a minute'+(bad?'<br><span>'+E(bad.k)+": "+E(bad.tip)+'</span>':'')+'</p>'}
    return'<p class="t">“'+E(m.first.slice(0,180))+'”</p><table class="k8-t" data-lc208-table><tbody>'+r.map(x=>'<tr data-g="'+x.g+'"><td>'+mark(x.g)+' '+E(x.k)+'</td><td><b>'+E(x.v)+'</b><small>'+E(x.want)+'</small>'+(x.tip?'<small class="k8-tip">'+E(x.tip)+' <a href="#" data-k8-skill="'+x.skill+'">Train it</a></small>':'')+'</td></tr>').join("")+'</tbody></table>'}
  /* the line in "Keep this take?" */
  function reviewLine(t){try{if(!t||!(t.captions||[]).length)return"";const m=mTake(t);keep(t.id,t.name,m);return m.ok?checkHTML(m,true):""}catch(e){return""}}

  /* ---------- the Skills tab ---------- */
  const CSS='.k8 p{margin:0 0 8px}.k8-t{width:100%;border-collapse:collapse;font-size:13px}.k8-t td,.k8-t th{padding:7px 6px;border-top:1px solid rgba(148,163,184,.18);text-align:left;vertical-align:top}.k8-t td:first-child{width:42%}.k8-t small{display:block;color:#94a3b8;font-size:12px;line-height:1.45}.k8-t .k8-tip{color:#cbd5e1}.k8 a{color:#7dd3fc}.k8-y{color:#4ade80}.k8-m{color:#fbbf24}.k8-n{color:#f87171}'
    +'.k8 details.lib-item>summary{cursor:pointer;font-weight:600;display:flex;gap:8px;align-items:center;justify-content:space-between;min-height:32px}.k8 details .lbl2{display:block;margin:10px 0 3px;color:#7dd3fc;font-size:12px;font-weight:600}.k8 details p,.k8 details li{font-size:13.5px;line-height:1.55;color:#cbd5e1}.k8 ol{margin:0 0 6px;padding-left:20px}.k8 summary .pill{flex:none;white-space:nowrap}.k8 .k8-wk{display:flex;align-items:center;justify-content:space-between;gap:8px}.k8 select{width:100%;max-width:100%}';
  function render(box){
    box.textContent="";const root=document.createElement("div");root.className="k8";root.setAttribute("data-lc208","");root.innerHTML="<style>"+CSS+"</style><p class='hint'>Loading…</p>";box.appendChild(root);
    data().then(d=>{if(!root.isConnected)return;if(!d){root.innerHTML='<div class="empty"><b>The skills could not be loaded</b>Check your connection and open this tab again.</div>';return}
      if(!rd().from)wr({from:Date.now()});paint(root,d)})}
  function sources(){let pr=[];try{pr=(LC79.db().list||[]).filter(p=>(p.clips||[]).length).slice(-20).reverse()}catch(e){}
    return pr.map(p=>({v:"p|"+p.id,n:p.name})).concat(takes().filter(t=>!/\((export|edited)\)/.test(String(t.name||""))).slice(0,20).map(t=>({v:"t|"+t.id,n:t.name||"Take"})))}
  function checkOf(v){const k=String(v||"").split("|");if(k[0]==="p"){const p=LC79.db().list.filter(x=>x.id===k[1])[0];if(!p)return null;const m=mProject(p);keep(p.id,p.name,m);return m}
    const t=takes().filter(x=>x.id===k[1])[0];if(!t)return null;const m=mTake(t);keep(t.id,t.name,m);return m}
  const arrow=(l,a,u)=>l+" "+a[0]+(u||"")+" → "+a[1]+(u||"");
  function paint(root,d){
    const st=rd(),wk=st.week||weekOf(st.from),w=(d.weeks||[])[wk-1]||{},src=sources(),tr=trend(st.h),pr=st.pr||{},today=day();
    root.innerHTML='<style>'+CSS+'</style>'
      +'<div class="row wrap" style="margin-bottom:10px;gap:8px"><a class="btn sm pri" href="'+PDF+'" target="_blank" rel="noopener" data-lc208-pdf style="text-decoration:none">The playbook (PDF)</a><span class="hint">Twelve skills, four weeks, ten minutes a day.</span></div>'
      +'<div class="lib-item" data-k8="check"><div class="t">Skill check</div><p class="m">The facts of your own video, from its captions, next to what good teachers do.</p>'
      +(src.length?'<select aria-label="Which video" data-k8-src>'+src.map(x=>'<option value="'+E(x.v)+'">'+E(x.n)+'</option>').join("")+'</select><div data-k8-out style="margin-top:8px"></div>':'<p class="hint">Record a take first. The check opens by itself after that.</p>')
      +(tr?'<p class="hint" data-k8-trend>Your first three videos and your last three: '+[arrow("first sentence",tr.fw," words"),arrow("finished after",tr.fs," s"),arrow("words a minute",tr.wpm)].join(" · ")+'.</p>':'')+'</div>'
      +'<div class="lib-item" data-k8="week"><div class="k8-wk"><div class="t">Week '+wk+' · '+E(w.title)+'</div><span><button type="button" class="btn sm" data-k8-week="-1" aria-label="Week before"'+(wk<2?" disabled":"")+'>‹</button> <button type="button" class="btn sm" data-k8-week="1" aria-label="Next week"'+(wk>3?" disabled":"")+'>›</button></span></div><p class="m">'+E(w.text)+'</p></div>'
      +(d.skills||[]).slice().sort((a,b)=>(a.week===wk?0:1)-(b.week===wk?0:1)||a.week-b.week).map(s=>{const n=(pr[s.id]||[]).length,done=(pr[s.id]||[]).indexOf(today)>=0;
        return'<details class="lib-item" data-k8-id="'+E(s.id)+'"><summary><span>'+E(s.name)+'</span><span class="pill'+(s.week===wk?" cy":"")+'">'+(n?n+" day"+(n===1?"":"s"):"week "+s.week)+'</span></summary>'
          +'<p>'+E(s.what)+'</p><span class="lbl2">Why</span><p>'+E(s.why)+'</p><span class="lbl2">Do this</span><ol>'+(s.do||[]).map(x=>'<li>'+E(x)+'</li>').join("")+'</ol><span class="lbl2">Ten minutes</span><p>'+E(s.drill)+'</p><span class="lbl2">You have it when</span><p>'+E(s.check)+'</p>'
          +'<div class="a"><button type="button" class="btn sm'+(done?"":" pri")+'" data-k8-did="'+E(s.id)+'"'+(done?" disabled":"")+'>'+(done?"Practised today":"I practised this")+'</button></div></details>'}).join("")
      +'<details class="lib-item" data-k8="bench"><summary><span>The numbers behind this</span></summary><table class="k8-t"><thead><tr><th></th>'+d.bench.cols.map(c=>'<th>'+E(c)+'</th>').join("")+'</tr></thead><tbody>'+d.bench.rows.map(r=>'<tr>'+r.map((x,i)=>'<td>'+(i?'<b>'+E(x)+'</b>':E(x))+'</td>').join("")+'</tr>').join("")+'</tbody></table><p class="hint">'+E(d.bench.note)+' '+E(d.source)+'</p></details>';
    const sel=root.querySelector("[data-k8-src]"),out=root.querySelector("[data-k8-out]");
    const go=()=>{let m=null;try{m=checkOf(sel.value)}catch(e){}out.innerHTML=checkHTML(m)||'<p class="hint">This video could not be read.</p>'};
    if(sel){sel.addEventListener("change",go);go()}
    root.onclick=e=>{const b=e.target.closest("[data-k8-week],[data-k8-did],[data-k8-skill]");if(!b)return;
      if(b.hasAttribute("data-k8-week")){wr({week:Math.max(1,Math.min(4,wk+ +b.getAttribute("data-k8-week")))});return paint(root,d)}
      if(b.hasAttribute("data-k8-did")){const id=b.getAttribute("data-k8-did"),p=rd().pr||{};p[id]=(p[id]||[]).filter(x=>x!==today).concat(today).slice(-120);wr({pr:p});paint(root,d);const o=root.querySelector('[data-k8-id="'+id+'"]');if(o)o.open=true;return}
      e.preventDefault();const o=root.querySelector('[data-k8-id="'+b.getAttribute("data-k8-skill")+'"]');if(o){o.open=true;try{o.scrollIntoView({block:"start",behavior:"smooth"})}catch(x){}}};
  }
  return{version:VERSION,render:render,load:load,report:report,outcome:outcome,opener:opener,reviewLine:reviewLine,_t:{words:words,onClock:onClock,measure:measure,judge:judge,score:score,trend:trend,weekOf:weekOf,checkHTML:checkHTML,mProject:mProject,data:data,PDF:PDF}};
})();
/*@@end lc208*/
