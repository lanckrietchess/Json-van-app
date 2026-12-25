/*@@module lc185*/
const LC185=(()=>{
  "use strict";
  /* LC185 (9.131.0, approved by Kyenzo on 25 Dec 2026): their name in the link. From 16 to 24 December 44 people opened his DM in the app and 12 typed
     their Chess.com or Lichess name there: the biggest loss of the whole road. Asked in the chat itself, the name is already in the link, and the review
     of their own last lost game starts by itself.
     #review-link ("Review link", owner and business partners; Business menu, Admin menu, the links hub and the partner dashboard):
       1 Ask    the question to copy.
       2 Name   paste the answer (a name, a profile link or the whole sentence): this page finds the site (on both = the account that played last),
                the rating and the last lost game (public Chess.com / Lichess data).
       3 Send   the message with their own link: /r/<name> (short for /l/dm1/<name>; a partner's own code: /l/<code>/<name>) and, a few seconds later, the
                move that cost them that game with a picture of the position (Stockfish on this device, the same scan as the first review: LC42), without the
                better move: that is what the link shows. Nothing is sent by the app: he copies, pastes and sends.
     Names made here stay on this device (lc185); "opened" comes from the link's own clicks (lc109_people). The owner also sees if it helps (lc185_report).
     The Social Media Manager asks the same question in its drafts: sql/20261230100000_lc185_name_first.sql. Suite: python tests/run.py r9134
     9.132.0 (asked by Kyenzo on 25 Dec 2026: "ik denk dat allebei de flows werken"): two ways on one page.
       The app does it all    one message with one link (/l/<code>). The app asks the name, reviews the last lost game, makes the schedule and offers the first
                              month (LC186); here he copies the message, sees what they see, and how far people come (lc186_road).
       I talk to them myself  the three steps above, and then 4 Talk about their game (what happened, the better move and why from LC83, a question; up to five
                              more games on this device tell if it is a habit) and 5 Sell the first month (what is in it, counted; the price of today; the link). */
  const VERSION="9.132.0",W=typeof window!=="undefined"?window:{},D=typeof document!=="undefined"?document:null,ROUTE="review-link",K="lc185",CODE="dm1",MAX=12;
  const Q=(s,r)=>(r||D).querySelector(s);
  const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const ic=n=>'<i class="fa-solid fa-'+n+'" aria-hidden="true"></i>';
  const route=()=>String(location.hash||"").replace(/^#/,"").split("?")[0].toLowerCase()||"home";
  const say=(t,k)=>{try{toast(t,k||"good")}catch(e){}};
  const PROD=(W.__lcSite||"https://lanckrietchesstrainerhub.vercel.app");
  const ls={get(){try{return JSON.parse(localStorage.getItem(K)||"null")||{}}catch(e){return{}}},set(v){try{localStorage.setItem(K,JSON.stringify(v))}catch(e){}}};
  const owner=()=>{try{return !!((typeof LC49!=="undefined"&&LC49.owner())||Admin.active)}catch(e){return false}};
  const partner=()=>{try{const m=typeof LC151!=="undefined"&&LC151.isPartner()&&LC151._t.me();return m&&m.partner&&m.partner.slug?m.partner:null}catch(e){return null}};
  const mine=()=>owner()?CODE:(partner()||{}).slug||"";
  const conf=()=>{try{const c=CONFIG.features.supabase;return/^https:\/\//.test(c.url||"")&&c.anonKey?{u:String(c.url).replace(/\/+$/,""),k:c.anonKey}:null}catch(e){return null}};
  async function rpc(fn,args){const c=conf();if(!c)return null;let t="";try{t=await LC26.sync.token()||""}catch(e){}if(!t)return null;
    try{const r=await fetch(c.u+"/rest/v1/rpc/"+fn,{method:"POST",credentials:"omit",headers:{"Content-Type":"application/json",apikey:c.k,Authorization:"Bearer "+t},body:JSON.stringify(args||{})});return r.ok?await r.json():null}catch(e){return null}}

  /* ================= pure ================= */
  const ASK="What's your Chess.com or Lichess username? I'll look up your last lost game and show you the move that cost you the game.";
  const NAME=/^[A-Za-z0-9][A-Za-z0-9_-]{1,29}$/,SITE={chesscom:"Chess.com",lichess:"Lichess"};
  /* the name in what he pastes: a profile link, "my username is X", or the one word that can be it */
  function pick(v){
    let t=String(v||"").trim();if(!t)return null;
    const m=t.match(/(chess\.com\/(?:[a-z-]+\/)?(?:member|players?)\/|lichess\.org\/(?:@\/)?)([A-Za-z0-9_-]{2,30})/i);if(m)return{u:m[2],site:/lichess/i.test(m[1])?"lichess":"chesscom"};
    const cc=/chess\.? ?com\b/i.test(t),li=/lichess/i.test(t),site=li&&!cc?"lichess":cc&&!li?"chesscom":"";
    t=t.replace(/https?:\/\/\S+/gi," ").replace(/chess\.? ?com\b|lichess(\.org)?/gi," ");
    const n=t.match(/(?:user ?name|gebruikers ?naam|nick(?:name)?|account|handle)\s*(?:on|op)?\s*(?:is|=|:|-)*\s*["'“‘@(]*([A-Za-z0-9][A-Za-z0-9_-]{1,29})/i);if(n&&!/^(on|op|is|and|the)$/i.test(n[1]))return{u:n[1],site:site};
    const w=t.split(/[^A-Za-z0-9_-]+/).map(x=>x.replace(/^-+|-+$/g,"")).filter(x=>NAME.test(x));
    if(w.length===1)return{u:w[0],site:site};
    const l=w.filter(x=>x.length>3&&(/[0-9_]/.test(x)||/[a-z][A-Z]/.test(x))&&/[A-Za-z].*[A-Za-z]/.test(x)&&!/^\d+(min|elo|k|st|nd|rd|th)$/i.test(x));
    if(l.length===1)return{u:l[0],site:site};
    const o=w.filter(x=>!/^(sure|yes|yeah|yep|ok|okay|thanks|thank|you|please|hey|hi|hello|its|it|s|is|mine|my|name|on|in|at|the|bro|man|sir|cool|great|nice|ofc|of|course|here|ja|graag|oke|dank|je|mijn|naam|op)$/i.test(x));
    return o.length===1?{u:o[0],site:site}:null;
  }
  /* "today", "yesterday", "on Tuesday", "on 23 December" */
  function when(t,now){
    const a=new Date(t),b=new Date(now||Date.now());if(!t||isNaN(a))return"";const d0=x=>new Date(x.getFullYear(),x.getMonth(),x.getDate()).getTime(),n=Math.round((d0(b)-d0(a))/864e5);
    return n<=0?"today":n===1?"yesterday":n<7?"on "+a.toLocaleDateString("en-GB",{weekday:"long"}):"on "+a.toLocaleDateString("en-GB",{day:"numeric",month:"long"});
  }
  const linkOf=(code,u,site)=>PROD+(code===CODE?"/r/":"/l/"+code+"/")+(site==="lichess"?"lc/":"")+u;
  /* the message. o: link, g (game: res, oppR, t), m (moment: no, san), now */
  function msgOf(o){
    const g=o.g,m=o.m,w=g?when(g.t,o.now):"",vs=g&&g.oppR?" a "+g.oppR:"",end=" Do you see the better move? Open this and I show you: "+o.link;
    if(m&&g&&g.res==="loss")return"Got it! I looked at your last lost game"+(vs?", against"+vs:"")+(w?" "+w:"")+". On move "+m.no+" you played "+m.san+", and that is where it went wrong."+end;
    if(m&&g)return"Got it! I looked at your game "+(w||"")+". You didn't lose it, but on move "+m.no+" "+m.san+" was a big mistake."+end;
    if(g&&g.res==="loss")return"Got it! I see you lost"+(vs?" to"+vs:" a game")+(w?" "+w:"")+". Open this and I show you the move that cost you that game: "+o.link;
    return"Got it! Open this and I show you the biggest mistake of your last games: "+o.link;
  }

  /* ---------- 9.132.0: the texts of both ways (pure) ---------- */
  /* the habit, said to them in the chat */
  const HABIT={M:"you miss what their last move threatens",P:"you miss a check or a capture",S:"you don't know what to do next and just make a move",C:"you stop calculating one move too early",T:"you run out of time"};
  const TRAIN={M:"before every move you ask what their last move threatens",P:"you look at the checks and captures first, theirs and yours",S:"you know your opening and the plan that comes after it",C:"you calculate one move further than you do now",T:"you keep time for the moments that matter"};
  const appMsg=l=>"Hey! I'll review your last lost game for free and show you the move that cost you the game. You also get a training schedule made from it. Open this and type your username: "+l;
  /* o: no, side, played, best, punish, better (one sentence each, from LC83), k (letter), more {n, hits} */
  function talkMsg(o){
    const mv=o.no+(o.side==="b"?"...":". ")+o.played,h=HABIT[o.k]||"",m=o.more,same=m&&h&&m.hits>=2&&m.hits*2>=m.n;
    return(same?"I looked at your last "+m.n+" games. In "+m.hits+" of them your biggest mistake was the same kind: "+h+". Take "+mv+". ":"About that game: you played "+mv+". ")+(o.punish?o.punish+" ":"")+(o.best?"Better was "+o.best+(o.better?(o.better.indexOf(o.best+" ")===0?": it "+o.better.slice(o.best.length+1):". "+o.better):".")+" ":"")
      +(same?"The good news: it's one habit, so you can fix it. Do you recognise it?":h?"Does it happen more often that "+h+"?":"Do you see why?");
  }
  /* c: counts (LC155), p: {first, std, days, last ("10 January", "" = no end), cut} */
  function offerMsg(k,c,p){
    const L=[];if(c&&c.op)L.push(c.groups+" openings with "+c.op+" chapters");if(c&&c.mg)L.push(c.mg+" middlegame chapters");if(c&&c.eg)L.push(c.eg+" endgame chapters");L.push("a training schedule that follows every game you play");
    const all=L.length>1?L.slice(0,-1).join(", ")+" and "+L[L.length-1]:L[0];
    return(TRAIN[k]?"That is exactly what I train in Pro: "+TRAIN[k]+". ":"")+"You get everything I use myself: "+all+"."
      +(p?" Your first month is "+p.first+(p.cut?" instead of "+p.std:"")+(p.last?" (until "+p.last+")":"")+"."+(p.days?" Never had the free trial? Then you get "+p.days+" free days first and pay €0 today.":""):"")
      +" Not happy in the first 14 days? You get all your money back. Shall I send you the link?";
  }
  const yesMsg=l=>"Here it is: "+l+" You only need your e-mail address, and everything is open right away. Start with your training schedule. Questions? Just reply, I answer myself.";

  /* ================= state ================= */
  const fresh=()=>({v:"",u:"",site:"",alt:null,prof:null,games:null,g:null,m:null,mg:null,png:"",busy:"",err:"",pct:0,msg:null,done:false});
  let S=fresh(),RUN=0,REP=null,PPL=null,T=0,ROAD=null,TAB="app";
  const appLink=()=>PROD+"/l/"+(mine()||CODE);
  const price=()=>{try{const o=LC155.state().offer,g=o&&(o.why==="off"?null:Object.assign({},o,{trial_ok:+o.trial_days>0})),p=g&&LC155._t.plan(g,Date.now()),e=c=>LC155._t.eur(c);return p?{first:e(p.first),std:e(p.std),days:p.days,cut:p.cut,last:p.ny?LC155._t.lastDay(o.ends_at):"",ny:p.ny}:null}catch(e){return null}};
  const counts=()=>{try{return LC155.counts()}catch(e){return null}};
  const offerLink=()=>{const p=price();return PROD+(p&&p.ny?"/newyear":"/pro")+"?src="+(mine()||CODE)};
  const talk=()=>S.d?talkMsg(Object.assign({more:S.more&&!S.more.busy?S.more:null},S.d)):"";
  const TX={app:()=>S.msgA!=null?S.msgA:appMsg(appLink()),talk:()=>S.msgT!=null?S.msgT:talk(),offer:()=>S.msgO!=null?S.msgO:offerMsg(S.d?S.d.k:"",counts(),price()),yes:()=>S.msgY!=null?S.msgY:yesMsg(offerLink())},TV={app:"msgA",talk:"msgT",offer:"msgO",yes:"msgY"};
  const link=()=>linkOf(mine()||CODE,S.u,S.site);
  const msg=()=>S.msg!=null?S.msg:msgOf({link:link(),g:S.mg||S.g,m:S.m});

  /* ================= look the name up, then find the move ================= */
  const gamesOf=async(site,u)=>{try{return await LC39._t.games(site,u,10)||[]}catch(e){return[]}};
  async function look(v,force){
    const p=pick(v);S.v=v;
    if(!p){if(String(v||"").trim()){RUN++;const k=S.v;S=fresh();S.v=k;S.err="I can't read a username in that. Paste only the name, or the link of their profile.";paintOut()}return}
    if(!force&&S.u&&S.u.toLowerCase()===p.u.toLowerCase()&&(!p.site||p.site===S.site)&&(S.prof||S.busy))return;
    const id=++RUN;S=fresh();S.v=v;S.busy="Looking up "+p.u+"…";paintOut();
    const site=force||p.site,ask=async s=>{try{return await Elo.fetchProfile(s,p.u)}catch(e){return null}};
    const [a,b]=await Promise.all([site==="lichess"?null:ask("chesscom"),site==="chesscom"?null:ask("lichess")]);if(id!==RUN)return;
    if(!a&&!b){S.busy="";S.err="“"+p.u+"” is not on "+(site?SITE[site]:"Chess.com or Lichess")+". Check the spelling, or ask for the link of their profile.";paintOut();return}
    const [ga,gb]=await Promise.all([a?gamesOf("chesscom",a.user||p.u):null,b?gamesOf("lichess",b.user||p.u):null]);if(id!==RUN)return;
    const last=g=>g&&g[0]?+g[0].t||0:0,li=b&&(!a||last(gb)>last(ga));
    S.site=li?"lichess":"chesscom";S.prof=li?b:a;S.games=(li?gb:ga)||[];S.u=/^[A-Za-z0-9_-]{2,30}$/.test(S.prof.user||"")&&S.prof.user.toLowerCase()===p.u.toLowerCase()?(p.u===p.u.toLowerCase()?S.prof.user:p.u):p.u;S.alt=a&&b?(li?"chesscom":"lichess"):null;
    S.g=S.games.find(x=>x.res==="loss"&&x.pgn)||S.games.find(x=>x.pgn)||null;S.busy="";
    if(!S.games.length)S.err="No finished games found for this name in the last months. The link works, but there is nothing to review yet.";
    paintOut();if(S.g)moment(id);
  }
  /* the same scan as somebody's first review (LC42): up to three games, lost ones first, until one has a real mistake */
  async function moment(id){
    const alive=()=>id===RUN&&route()===ROUTE,list=(()=>{try{return LC42._t.gameOrder(S.games).slice(0,3)}catch(e){return[]}})();S.pct=1;paintProg();
    try{
      for(let k=0;k<list.length;k++){
        W.__lc42Busy=true;const x=await LC42._t.firstMistake(list[k],p=>{S.pct=Math.max(1,Math.round((k+Math.min(1,p))/list.length*100));paintProg()},alive);
        if(!alive())return;
        if(x&&!x.none&&x.played){S.m={no:x.no,san:x.played.san,side:list[k].color};S.mg=list[k];S.d=wordsOf(x,list[k].color);
          try{S.png=await LC126.cardPng({fen:x.fen,from:x.played.from,to:x.played.to,side:list[k].color,title:"You played "+x.played.san+" here",text:"There was a much better move. Can you see it?"},{showBest:false,big:true,foot:"red = the move you played"})}catch(e){S.png=""}
          break}
      }
    }catch(e){}finally{W.__lc42Busy=false}
    if(!alive())return;S.pct=100;S.done=true;paintOut(true);
  }

  /* what happened on that move, in the words of the review (LC83 through LC145.concrete): the same sentences they read in the app */
  function wordsOf(x,color){try{const c=LC145.concrete(x);return c?{no:x.no,side:color,played:x.played.san,best:String(c.best||"").replace(/^\d+\.+\s*/,""),punish:c.punish||"",better:c.bestWhy||"",k:c.k||"",tag:(c.tags||[])[0]||""}:null}catch(e){return null}}
  /* is it a habit? The biggest mistake of up to five more games (lost ones first), on this device. It stops when he leaves the page or looks up somebody else */
  async function more(){
    if(!S.d||S.more&&S.more.busy)return;const id=RUN,alive=()=>id===RUN&&route()===ROUTE,L=(()=>{try{return LC42._t.gameOrder(S.games).filter(g=>g!==S.mg).slice(0,5)}catch(e){return[]}})();
    const m=S.more={n:1,hits:1,busy:true,at:0,of:L.length,k:{}};m.k[S.d.k]=1;paintMore();
    for(let i=0;i<L.length;i++){
      let x=null;try{W.__lc42Busy=true;x=await LC42._t.firstMistake(L[i],p=>{m.at=(i+Math.min(1,p))/L.length;paintMore()},alive)}catch(e){}finally{W.__lc42Busy=false}
      if(!alive())return;m.n++;const d=x&&!x.none&&x.played?wordsOf(x,L[i].color):null;if(d&&d.k)m.k[d.k]=(m.k[d.k]||0)+1;
    }
    m.busy=false;m.hits=m.k[S.d.k]||1;S.msgT=null;paintOut();
  }

  /* ================= drawing ================= */
  const sign=x=>x?(x.rapid?x.rapid+" rapid":x.blitz?x.blitz+" blitz":x.bullet?x.bullet+" bullet":""):"";
  function foundHTML(){
    if(S.busy)return'<p class="muted" role="status">'+ic("spinner fa-spin")+" "+E(S.busy)+"</p>";
    let h=S.prof?'<p class="lc185-who" data-lc185-who>'+ic("circle-check")+" <b>"+E(S.u)+"</b> on "+SITE[S.site]+(sign(S.prof)?", "+E(sign(S.prof)):"")+"</p>":"";
    if(S.prof&&S.alt)h+='<p class="small muted">This name is also on '+SITE[S.alt]+'; this account played last. <button type="button" class="lc185-lk" data-lc185-alt="'+S.alt+'">Use '+SITE[S.alt]+"</button></p>";
    if(S.g)h+='<p class="small muted" data-lc185-game>'+(S.g.res==="loss"?"Last lost game: ":"No lost game in the last 10. Newest game: ")+E(when(S.g.t).replace(/^on /,""))+(S.g.oppR?", against a "+E(S.g.oppR):"")+(S.g.tc?" ("+E(S.g.tc)+")":"")+".</p>";
    if(S.err)h+='<p class="lc185-err" role="alert">'+E(S.err)+"</p>";
    return h;
  }
  function progHTML(){
    if(!S.g||S.done)return S.done&&!S.m?'<p class="small muted">No big mistake in these games, so no picture. The message is ready.</p>':"";
    return'<p class="small muted" role="status">'+ic("spinner fa-spin")+" Finding the move that cost them the game… "+S.pct+' %. You can already send the message.</p><div class="lc185-bar" aria-hidden="true"><i style="width:'+S.pct+'%"></i></div>';
  }
  const canShare=()=>{try{return !!(navigator.canShare&&navigator.canShare({files:[new File([new Blob(["x"],{type:"image/png"})],"x.png",{type:"image/png"})]}))}catch(e){return false}};
  function sendHTML(){
    if(!S.prof)return"";
    return'<section class="panel pad lc185-s" data-lc185-send><h2><span>3</span> Send this</h2><textarea class="input" rows="3" data-lc185-msg aria-label="Your message">'+E(msg())+'</textarea>'
      +'<div class="btn-row"><button type="button" class="btn btn-primary" data-lc185-copy="msg">'+ic("copy")+' Copy the message</button><button type="button" class="btn btn-ghost" data-lc185-copy="link">'+ic("link")+" Only the link</button></div>"
      +'<div data-lc185-prog>'+progHTML()+"</div>"
      +(S.png?'<div class="lc185-pic"><img src="'+S.png+'" alt="'+E("The position where they played "+S.m.san)+'" width="240"><div><p><b>Send the picture first.</b> They see their own game, and the question makes them open the link.</p><div class="btn-row">'
        +(canShare()?'<button type="button" class="btn btn-ghost" data-lc185-share>'+ic("share-nodes")+" Share the picture</button>":"")
        +'<a class="btn btn-ghost" href="'+S.png+'" download="your-move-'+E(S.m.no)+'.png">'+ic("download")+" Save</a>"
        +(typeof ClipboardItem!=="undefined"&&!canShare()?'<button type="button" class="btn btn-ghost" data-lc185-img>'+ic("copy")+" Copy the picture</button>":"")+"</div></div></div>":"")+"</section>";
  }
  const box=(w,label,rows)=>'<textarea class="input" rows="'+(rows||4)+'" data-lc185-t="'+w+'" aria-label="'+E(label)+'">'+E(TX[w]())+'</textarea><div class="btn-row"><button type="button" class="btn btn-primary" data-lc185-copy="'+w+'">'+ic("copy")+" Copy</button></div>";
  function moreHTML(){const m=S.more;if(!S.d)return"";
    if(!m)return'<button type="button" class="btn btn-ghost" data-lc185-more>'+ic("magnifying-glass-chart")+" Is it a habit? Look at 5 more games</button><p class=\"small muted\">Takes about a minute on this device.</p>";
    if(m.busy)return'<p class="small muted" role="status">'+ic("spinner fa-spin")+" Looking at "+m.of+" more games… "+Math.round(m.at*100)+' %</p><div class="lc185-bar" aria-hidden="true"><i style="width:'+Math.round(m.at*100)+'%"></i></div>';
    return'<p class="small" data-lc185-habit>'+ic("circle-check")+" "+(m.hits>=2&&m.hits*2>=m.n?"The same kind of mistake in <b>"+m.hits+" of "+m.n+"</b> games. The message above says it.":"No clear habit in "+m.n+" games. Stay with this one game.")+"</p>"}
  function paintMore(){const b=Q("[data-lc185-morebox]");if(b)b.innerHTML=moreHTML()}
  function talkHTML(){
    if(!S.prof)return"";const wait=S.g&&!S.done;
    return(S.d?'<section class="panel pad lc185-s" data-lc185-talk><h2><span>4</span> Talk about their game</h2><p class="small muted">When they answer: what happened on that move, and one question about their habit.</p>'+box("talk","What to say about their game",6)+'<div data-lc185-morebox>'+moreHTML()+"</div></section>"
        :wait?'<section class="panel pad lc185-s"><h2><span>4</span> Talk about their game</h2><p class="small muted">Comes as soon as the move is found.</p></section>':"")
      +'<section class="panel pad lc185-s" data-lc185-offer><h2><span>5</span> Sell the first month</h2><p class="small muted">When they recognise it. What is in it is counted, the price is the price of today.</p>'+box("offer","The offer",7)+'<p><b>They say yes:</b></p>'+box("yes","The link to pay",3)+"</section>";
  }
  function tabsHTML(){return'<div class="lc185-tabs" role="tablist">'+[["app","The app does it all","One link. No work for you"],["talk","I talk to them myself","More time, more personal"]].map(x=>'<button type="button" role="tab" aria-selected="'+(TAB===x[0])+'" class="'+(TAB===x[0]?"is-on":"")+'" data-lc185-tab="'+x[0]+'"><b>'+x[1]+"</b><small>"+x[2]+"</small></button>").join("")+"</div>"}
  function roadHTML(){const r=ROAD;if(!r||!r.ok||!r.opened)return r&&r.ok?'<p class="small muted">Nobody opened it in the last '+r.days+" days.</p>":"";
    return'<ol class="lc185-road">'+[["Opened your link",r.opened],["Gave their username",r.named],["Saw their mistake",r.seen],["Saw their schedule",r.plan],["Saw the first month",r.offer],["Went to pay",r.pay],["Paid or started free",r.paid]].map(x=>'<li><span>'+x[0]+"</span><b>"+x[1]+'</b><i aria-hidden="true"><u style="width:'+Math.max(x[1]?2:0,Math.round(x[1]/r.opened*100))+'%"></u></i></li>').join("")+'</ol><p class="small muted">Last '+r.days+" days"+(r.all?", everybody who came through a DM link":"")+". Test devices are not counted.</p>"}
  function appHTML(){const p=price();
    return'<section class="panel pad lc185-s" data-lc185-app><h2><span>1</span> Send this</h2>'+box("app","Your message",4).replace("</div>",'<button type="button" class="btn btn-ghost" data-lc185-copy="applink">'+ic("link")+" Only the link</button></div>")+'<p class="small muted">In a chat, a story or your bio. The same link for everybody.</p></section>'
      +'<section class="panel pad lc185-s"><h2><span>2</span> What they see</h2><ol class="lc185-see"><li><b>One question: their username.</b> No e-mail, no password.</li><li><b>Their last lost game.</b> What they played, what was better and why.</li><li><b>Their training schedule.</b> What costs them the most, and four weeks that fix it.</li><li data-lc185-price><b>Their first month of Pro'+(p?": "+E(p.first)+(p.cut?" instead of "+E(p.std):"")+(p.last?" until "+E(p.last):""):"")+".</b> "+(p&&p.days?p.days+" free days first. ":"")+"They pay with only an e-mail address.</li></ol><p class=\"small muted\">See it yourself: open the link in a private window.</p></section>"
      +'<section class="panel pad lc185-s" data-lc185-roadbox><h2><span>3</span> How far they come</h2>'+(roadHTML()||'<p class="small muted">'+ic("spinner fa-spin")+" Loading…</p>")+"</section>"}
  function recentHTML(){
    const L=ls.get().recent||[];if(!L.length)return"";const seen=n=>(PPL||[]).find(p=>String(p.name||"").toLowerCase()===String(n).toLowerCase());
    return'<section class="panel pad lc185-s"><h2>Your last links</h2><ul class="lc185-log">'+L.map((x,i)=>{const s=seen(x.u);
      return"<li><div><b>"+E(x.u)+"</b><small>"+E(SITE[x.site]||"")+" · made "+E(when(x.at))+'</small></div><em class="'+(s?"is-on":"")+'">'+(s?ic("eye")+" Opened":PPL?"Not opened yet":"")+'</em><button type="button" class="btn btn-ghost btn-sm" data-lc185-again="'+i+'">Copy again</button></li>'}).join("")+"</ul></section>";
  }
  function repHTML(){
    const r=REP;if(!r||!r.ok)return"";const a=r.link||{},b=r.ask||{},pc=(x,y)=>y?Math.round(x/y*100)+" %":"0 %";if(!(a.n||b.n))return"";
    return'<p class="small muted" data-lc185-rep>Last 30 days. With their name in the link: '+(a.n?"<b>"+a.seen+" of "+a.n+"</b> saw their mistake ("+pc(a.seen,a.n)+")":"nobody yet")+". Typing it in the app: <b>"+b.seen+" of "+b.n+"</b> ("+pc(b.seen,b.n)+").</p>";
  }
  function html(){
    if(!mine())return'<div class="panel pad"><h1>Review link</h1><p>This page is for Kyenzo and his business partners. Sign in with your own account first.</p></div>';
    const head='<div class="lc185-page"><header><h1>Review link</h1><p class="muted">Two ways, one goal: their first month of Pro.</p></header>'+tabsHTML();
    if(TAB==="app")return head+appHTML()+"</div>";
    return head+'<section class="panel pad lc185-s"><h2><span>1</span> Ask</h2><p class="lc185-ask">'+E(ASK)+'</p><button type="button" class="btn btn-ghost" data-lc185-copy="ask">'+ic("copy")+" Copy the question</button></section>"
      +'<form class="panel pad lc185-s" data-lc185-form autocomplete="off"><h2><span>2</span> Their answer</h2><div class="lc185-in"><input class="input" name="v" value="'+E(S.v)+'" placeholder="Username or profile link" aria-label="Their username or profile link" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="search" maxlength="300"><button type="button" class="btn btn-ghost" data-lc185-paste>'+ic("paste")+' Paste</button></div><div data-lc185-found aria-live="polite">'+foundHTML()+"</div></form>"
      +"<div data-lc185-out>"+sendHTML()+"</div><div data-lc185-out2>"+talkHTML()+"</div><div data-lc185-rec>"+recentHTML()+"</div><div data-lc185-repbox>"+repHTML()+"</div></div>";
  }
  function fit(){[].forEach.call(D.querySelectorAll("[data-lc185-msg],[data-lc185-t]"),t=>{t.style.height="auto";t.style.height=Math.min(520,t.scrollHeight+4)+"px"})}
  function paintProg(){const b=Q("[data-lc185-prog]");if(b)b.innerHTML=progHTML()}
  function paintOut(keep){const f=Q("[data-lc185-found]"),o=Q("[data-lc185-out]");if(f)f.innerHTML=foundHTML();if(!o)return;const a=D.activeElement,typing=keep&&a&&a.matches&&a.matches("[data-lc185-msg]");if(typing)S.msg=a.value;o.innerHTML=sendHTML();const o2=Q("[data-lc185-out2]");if(o2&&!(keep&&a&&o2.contains(a)&&a.matches("textarea")))o2.innerHTML=talkHTML();fit();if(typing){const n=Q("[data-lc185-msg]");if(n)n.focus({preventScroll:true})}}
  function paintRest(){const r=Q("[data-lc185-rec]"),p=Q("[data-lc185-repbox]");if(r)r.innerHTML=recentHTML();if(p)p.innerHTML=repHTML()}
  async function loadRoad(){const c=mine();if(!c)return;const r=await rpc("lc186_road",{p_code:c,p_days:14});ROAD=r&&r.ok?r:{ok:false};const b=Q("[data-lc185-roadbox]");if(b){if(ROAD.ok)b.innerHTML='<h2><span>3</span> How far they come</h2>'+roadHTML();else b.remove()}}
  /* the prices come from the server: the texts that name them are made again when they are there */
  function withPrices(){try{LC155.load().then(()=>{if(route()!==ROUTE)return;if(TAB==="app"){const li=Q("[data-lc185-price]");if(li){const x=D.createElement("div");x.innerHTML=appHTML();const n=x.querySelector("[data-lc185-price]");if(n)li.replaceWith(n)}}else{const o=Q("[data-lc185-out2]"),a=D.activeElement;if(o&&!(a&&o.contains(a))){o.innerHTML=talkHTML();fit()}}},()=>{})}catch(e){}}
  async function load(){const c=mine();if(!c)return;withPrices();if(TAB==="app")return loadRoad();const [p,r]=await Promise.all([rpc("lc109_people",{p_code:c,p_days:60}),owner()?rpc("lc185_report",{p_days:30}):null]);if(p&&p.ok)PPL=p.rows||[];if(r&&r.ok)REP=r;paintRest()}

  /* ================= doing ================= */
  async function copy(t,ok){try{await navigator.clipboard.writeText(t);say(ok)}catch(e){try{prompt("Copy this:",t)}catch(x){}}}
  function remember(){if(!S.u)return;const st=ls.get(),L=(st.recent||[]).filter(x=>x.u.toLowerCase()!==S.u.toLowerCase());L.unshift({u:S.u,site:S.site,at:Date.now(),t:msg().slice(0,600)});st.recent=L.slice(0,MAX);ls.set(st);paintRest()}
  const file=async()=>new File([await(await fetch(S.png)).blob()],"your-move-"+S.m.no+".png",{type:"image/png"});
  async function onClick(e){
    const t=e.target;if(!t||!t.closest)return;let b;
    if(route()!==ROUTE)return;
    if(b=t.closest("[data-lc185-copy]")){const w=b.getAttribute("data-lc185-copy"),ta=Q("[data-lc185-msg]");if(ta&&ta.value!==msg())S.msg=ta.value;
      if(TX[w])return copy(TX[w](),"Copied. Paste it in the chat.");if(w==="applink")return copy(appLink(),"Link copied.");
      if(w==="ask")return copy(ASK,"Copied. Paste it in the chat.");remember();return copy(w==="link"?link():msg(),w==="link"?"Link copied.":"Copied. Paste it in the chat.")}
    if(b=t.closest("[data-lc185-tab]")){const w=b.getAttribute("data-lc185-tab");if(w!==TAB){const st=ls.get();st.tab=w;ls.set(st);const v=Q("#view");if(v)mount(v)}return}
    if(t.closest("[data-lc185-more]"))return more();
    if(b=t.closest("[data-lc185-alt]"))return look(S.u,b.getAttribute("data-lc185-alt"));
    if(b=t.closest("[data-lc185-again]")){const x=(ls.get().recent||[])[+b.getAttribute("data-lc185-again")];if(x)copy(x.t||linkOf(mine(),x.u,x.site),"Copied. Paste it in the chat.");return}
    if(t.closest("[data-lc185-paste]")){let v="";try{v=await navigator.clipboard.readText()}catch(x){say("Hold the field and choose Paste.","");const i=Q("[data-lc185-form] input");if(i)i.focus();return}const i=Q("[data-lc185-form] input");if(i)i.value=v.slice(0,300);look(v.slice(0,300));return}
    if(t.closest("[data-lc185-share]")){remember();try{const f=await file();try{await navigator.clipboard.writeText(msg())}catch(x){}await navigator.share({files:[f]});say("The message is copied too: paste it under the picture.")}catch(x){}return}
    if(t.closest("[data-lc185-img]")){remember();try{const f=await file();await navigator.clipboard.write([new ClipboardItem({"image/png":f})]);say("Picture copied. Paste it in the chat, then copy the message.")}catch(x){say("This browser can't copy pictures. Use Save.","bad")}}
  }
  function onInput(e){const t=e.target;if(route()!==ROUTE||!t||!t.closest)return;if(t.closest("[data-lc185-form]")){clearTimeout(T);const v=t.value;T=setTimeout(()=>look(v),700)}else if(t.matches("[data-lc185-msg]")){S.msg=t.value;fit()}else if(t.matches("[data-lc185-t]")){S[TV[t.getAttribute("data-lc185-t")]]=t.value;fit()}}
  function onSubmit(e){const f=e.target;if(f&&f.matches&&f.matches("[data-lc185-form]")){e.preventDefault();clearTimeout(T);look(f.elements.v.value)}}
  /* a line for the hub and the partner dashboard */
  function hubHTML(){return'<div class="lc185-hub"><b>'+ic("wand-magic-sparkles")+' Two ways to win a player</b><p class="small muted">One link and the app does the rest: review, training schedule, first month of Pro. Or you ask their username, talk about their game and sell the first month yourself.</p><a class="btn btn-primary btn-sm" href="#'+ROUTE+'">Open Review link</a></div>'}
  /* from a chat in the Social Media Manager: straight to "I talk to them myself", with their name when it is known */
  function openFor(name){const st=ls.get();st.tab="talk";ls.set(st);GOTO=String(name||"").slice(0,80);if(route()===ROUTE){const v=Q("#view");if(v)mount(v)}else location.hash="#"+ROUTE}
  let GOTO="";
  function css(){if(Q("#lc185-css"))return;const s=D.createElement("style");s.id="lc185-css";
    s.textContent=".lc185-tabs{display:grid;grid-template-columns:1fr 1fr;gap:10px}.lc185-tabs button{display:grid;gap:2px;text-align:left;padding:14px 16px;min-height:64px;border-radius:14px;border:1px solid #334155;background:#131e33;color:#e2e8f0;font:inherit;cursor:pointer}.lc185-tabs button small{color:#94a3b8}.lc185-tabs button.is-on{border-color:#38bdf8;background:#0b2234}.lc185-tabs button.is-on small{color:#bae6fd}.lc185-tabs button:focus-visible{outline:2px solid #38bdf8;outline-offset:2px}"
      +".lc185-see{margin:0;padding:0 0 0 20px;display:grid;gap:10px;line-height:1.5}.lc185-see li::marker{color:#38bdf8;font-weight:700}.lc185-road{list-style:none;margin:0;padding:0;display:grid;gap:12px}.lc185-road li{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 12px}.lc185-road i{grid-column:1/-1;height:6px;border-radius:6px;background:#0f172a;overflow:hidden}.lc185-road u{display:block;height:100%;background:#38bdf8;border-radius:6px}[data-lc185-morebox]{display:grid;gap:8px;justify-items:start}[data-lc185-morebox] .lc185-bar{width:100%}[data-lc185-out2]{display:grid;gap:18px}[data-lc185-out2]:empty{display:none}"
      +".lc185-page{max-width:680px;margin:0 auto;display:grid;gap:18px}.lc185-page header h1{margin:0 0 4px}.lc185-page header p,.lc185-s p,.lc185-s h2{margin:0}.lc185-s{display:grid;gap:14px}.lc185-s h2{font-size:18px;display:flex;align-items:center;gap:10px}.lc185-s h2 span{display:grid;place-items:center;width:28px;height:28px;border-radius:50%;background:#0b2234;color:#38bdf8;font-size:15px}.lc185-s>.btn{justify-self:start}"
      +".lc185-ask{border-left:3px solid #38bdf8;padding:2px 0 2px 14px;color:#e2e8f0;line-height:1.5}.lc185-in{display:flex;gap:10px}.lc185-in .input{flex:1 1 auto;min-width:0;width:100%}.lc185-in .btn{flex:none}[data-lc185-found]{display:grid;gap:8px}[data-lc185-found]:empty,[data-lc185-prog]:empty,[data-lc185-out]:empty,[data-lc185-rec]:empty,[data-lc185-repbox]:empty{display:none}"
      +".lc185-who i{color:#4ade80}.lc185-err{color:#fca5a5;font-weight:600}.lc185-lk{background:none;border:0;padding:6px 0;color:#7dd3fc;font:inherit;text-decoration:underline;cursor:pointer}.lc185-s textarea{width:100%;line-height:1.5;resize:vertical}"
      +".lc185-bar{height:6px;border-radius:6px;background:#0f172a;overflow:hidden;margin-top:8px}.lc185-bar i{display:block;height:100%;background:#38bdf8;transition:width .3s}.lc185-pic{display:flex;gap:18px;align-items:center;border-top:1px solid #334155;padding-top:16px}.lc185-pic img{width:min(240px,42vw);height:auto;border-radius:10px;flex:none}.lc185-pic>div{display:grid;gap:12px;min-width:0}"
      +".lc185-log{list-style:none;margin:0;padding:0}.lc185-log li{display:flex;flex-wrap:wrap;gap:6px 14px;align-items:center;padding:12px 0;border-top:1px solid #334155}.lc185-log li:first-child{border-top:0;padding-top:0}.lc185-log li>div{flex:1 1 180px;display:grid;overflow-wrap:anywhere}.lc185-log small{color:#94a3b8}.lc185-log em{font-style:normal;font-size:14px;color:#94a3b8}.lc185-log em.is-on{color:#4ade80}"
      +".lc185-hub{display:grid;gap:8px;justify-items:start;border:1px solid #38bdf8;border-radius:14px;padding:14px;margin:0 0 14px}.lc185-hub p{margin:0}.lc185-hub b i{color:#38bdf8}@media(max-width:520px){.lc185-pic{flex-direction:column;align-items:stretch}.lc185-pic img{width:100%;max-width:320px;justify-self:center}}";
    D.head.appendChild(s)}
  function mount(v){RUN++;S=fresh();TAB=ls.get().tab==="talk"?"talk":"app";v.innerHTML=html();if(!mine())return;fit();load();if(GOTO&&TAB==="talk"){const n=GOTO;GOTO="";const x=Q("[data-lc185-form] input");if(x)x.value=n;look(n);return}const i=Q("[data-lc185-form] input");if(i&&matchMedia("(pointer:fine)").matches)i.focus({preventScroll:true})}
  function init(){try{css();if(typeof MOUNT!=="undefined")MOUNT[ROUTE]=v=>{mount(v);return()=>{RUN++}};if(typeof DOC_TITLES!=="undefined")DOC_TITLES[ROUTE]="Review link";
      try{const lv=LC26.levels,o=lv.minLevel;lv.minLevel=r=>r===ROUTE?1:o(r)}catch(e){}
      try{const it=Nav5._t.BIZ.sections[0].items;if(!it.some(x=>x.href==="#"+ROUTE))it.push({href:"#"+ROUTE,icon:"link",label:"Review link",note:"One link that sells the first month, or talk about their game yourself",when:()=>!!mine()})}catch(e){}
      W.addEventListener("lc39-signed-in",()=>setTimeout(()=>{if(route()===ROUTE&&!Q("[data-lc185-form]")&&mine()){const v=Q("#view");if(v)mount(v)}},1500));
      D.addEventListener("click",onClick);D.addEventListener("input",onInput);D.addEventListener("submit",onSubmit)}catch(e){console.error("lc185",e)}}
  function afterRender(){}
  return{init:init,afterRender:afterRender,version:VERSION,hubHTML:hubHTML,openFor:openFor,_t:{appMsg:appMsg,talkMsg:talkMsg,offerMsg:offerMsg,yesMsg:yesMsg,pick:pick,when:when,msgOf:msgOf,linkOf:linkOf,ASK:ASK,look:look,state:()=>S}};
})();
if(typeof module!=="undefined")module.exports=LC185;
/*@@end lc185*/
