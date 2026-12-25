/*@@module lc177*/
(function(){
  "use strict";
  /* LC177 (9.129.0): when the app breaks on a player's phone, the owner hears about it (sql/20261227110000_lc177_errors.sql). Until now nobody did.
     Its own script in the <head> of app.html, right after LC87, so it also catches what breaks before or while the app starts:
       - an error or a refused promise: the text, the file and line, the page of the app, the version, the kind of phone. Never a name, a mail address or an address
         with its parameters: those are taken out here and once more on the server
       - "boot": the app is on the screen for 20 seconds and still shows nothing
     Each error once per device and version, at most 5 per visit. Nothing is sent from a preview, a local copy or a page checker, and nothing about what we cannot
     change: a lost connection, a browser extension, a video that may not play. The owner reads them on the Growth dashboard (LC139). */
  var W=window,D=document,L=location,K="lc177",MAX=5,Q=[],n=0,T=0,VERSION="9.129.0";
  var NOISE=/^Script error\.?$|ResizeObserver loop|(chrome|moz|safari-web|webkit-masked-url)(-extension)?:\/\/|AbortError|aborted|Failed to fetch|Load failed|NetworkError|network (error|connection)|play\(\)|NotAllowedError|messageHandlers|Java object is gone|navigator\.vibrate|_AutofillCallback|Non-Error|Loading (CSS )?chunk|importScripts|ServiceWorker|service worker/i;
  function get(k,d){try{var v=JSON.parse(localStorage.getItem(k));return v==null?d:v}catch(e){return d}}
  function clean(s){return String(s==null?"":s).replace(/https?:\/\/[^\s)'"]+/g,function(u){return u.split(/[?#]/)[0]}).replace(/[^\s@<>"']+@[^\s@<>"']+\.[a-z]{2,}/gi,"[mail]").replace(/\beyJ[\w.-]{20,}/g,"[key]").replace(/\b(access_token|refresh_token|token|apikey|inv|lead|u)=[^&\s"']+/gi,"$1=…")}
  function build(){var m=D.querySelector('link[rel="manifest"]');return((m&&/v=([\d.]+)/.exec(m.getAttribute("href")||""))||[])[1]||""}
  function live(){var h=L.hostname||"";return!!W.__lc177_test||(!/^(localhost|127\.|\[?::1)/.test(h)&&!/-lanckrietchess\.vercel\.app$/i.test(h)&&!navigator.webdriver&&!/bot|crawl|spider|preview|headless|lighthouse/i.test(navigator.userAgent||""))}
  function note(kind,msg,src,line,stack){
    try{
      msg=clean(msg).replace(/^Uncaught (\(in promise\) )?/,"").slice(0,300);stack=clean(stack).split("\n").slice(0,5).join("\n").slice(0,700);
      if(msg.length<3||NOISE.test(msg)||NOISE.test((src||"")+" "+stack)||n>=MAX||!live())return false;
      var b=build(),s=get(K,{}),sig=(kind+"|"+msg+"|"+(line||"")).slice(0,160);if(s.b!==b)s={b:b,s:[]};
      if(s.s.indexOf(sig)>=0)return false;s.s=s.s.concat([sig]).slice(-40);try{localStorage.setItem(K,JSON.stringify(s))}catch(e){}
      n++;Q.push({k:kind,m:msg,s:(clean(src).split("/").pop()||"").slice(0,60)+(line?":"+line:""),w:stack,r:String(L.hash||"").replace(/^#/,"").split(/[?&\/=]/)[0].slice(0,40)});
      clearTimeout(T);T=setTimeout(flush,2500);return true;
    }catch(e){return false}
  }
  function flush(){
    try{
      var u=D.querySelector('meta[name="lc-sb-url"]'),k=D.querySelector('meta[name="lc-sb-key"]');if(!Q.length||!u||!k||typeof fetch!=="function")return;
      u=u.getAttribute("content").replace(/\/+$/,"");k=k.getAttribute("content");var app=false;try{app=matchMedia("(display-mode: standalone)").matches||navigator.standalone===true}catch(e){}
      var body={p:{a:String(get("lc-hub-device","")||localStorage.getItem("lc-hub-device")||"").slice(0,64),b:build(),u:String(navigator.userAgent||"").slice(0,240),l:String(navigator.language||"").slice(0,12),i:app,e:Q.splice(0,Q.length)}};
      fetch(u+"/rest/v1/rpc/lc177_err",{method:"POST",credentials:"omit",keepalive:true,headers:{"Content-Type":"application/json",apikey:k,Authorization:"Bearer "+k},body:JSON.stringify(body)}).catch(function(){});
    }catch(e){}
  }
  W.addEventListener("error",function(e){if(!e||!e.message)return;note("js",e.message,e.filename,e.lineno,e.error&&e.error.stack)});
  W.addEventListener("unhandledrejection",function(e){var r=e&&e.reason;if(!r)return;note("promise",(r.name&&r.message?r.name+": ":"")+(r.message||(typeof r==="string"?r:"")),"","",r.stack)});
  W.addEventListener("pagehide",flush);
  setTimeout(function(){var v=D.getElementById("view");if(D.visibilityState==="visible"&&navigator.onLine!==false&&(!v||!v.children.length))note("boot","Nothing on the screen after 20 seconds","","","")},20000);
  W.LC177={version:VERSION,note:note,flush:flush,clean:clean,noise:function(s){return NOISE.test(s)}};
})();
/*@@end lc177*/
