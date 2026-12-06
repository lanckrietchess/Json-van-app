// 9.92.1: two caption jobs at once (a background take + "Rewrite all") both finish (the second waits its turn instead of failing
// with "Already writing subtitles"), and a missing exact engine (no ELEVENLABS key) is asked once per session, not once per take.
// Run: node tests/captions_queue.test.js   (uses the REAL autoSubs text from app.html with stand-ins for the engines)
const fs=require('fs'),path=require('path');
const src=fs.readFileSync(path.join(__dirname,'..','app.html'),'utf8');
const i=src.indexOf('  async function autoSubs(t,onTick,engine,o){'),j=src.indexOf('  async function autoSubsSR(t,onTick){');
if(i<0||j<0){console.log('FAIL autoSubs not found');process.exit(1)}
let pass=0,fail=0;const ok=(c,m)=>{c?pass++:fail++;console.log((c?'PASS ':'FAIL ')+m)};
const calls={server:0,whisper:0};
const mk=(exactAnswer)=>new Function('S','decode16k','serverSubs','whisperSubs','autoSubsSR',
  'const autoState={busy:false,stop:null};'+src.slice(i,j)+';return{autoSubs,autoState};')(
  ()=>({engine:'exact',subLang:'en'}),async()=>({peak:.5,dur:2,pcm:new Float32Array(32000)}),
  async()=>{calls.server++;await new Promise(r=>setTimeout(r,50));return exactAnswer},
  async()=>{calls.whisper++;await new Promise(r=>setTimeout(r,120));return{ok:true,lines:[{s:0,e:1,t:'hi'}],engine:'device'}},
  async()=>({ok:false,error:'replay'}));
(async()=>{
  const M=mk({ok:false,soft:true,reason:'not_configured',error:'no key'});
  const [a,b]=await Promise.all([M.autoSubs({id:1}),M.autoSubs({id:2})]);
  ok(a.ok&&b.ok,'two jobs at once both finish ('+(a.error||'ok')+' / '+(b.error||'ok')+')');
  ok(calls.server===1&&calls.whisper===2,'the missing exact engine is asked once, then skipped (server '+calls.server+', device '+calls.whisper+')');
  ok(!M.autoState.busy,'not busy afterwards');
  const r=await M.autoSubs({id:3},null,undefined,{noSR:true,noWhisper:true});
  ok(!r.ok&&r.soft&&calls.whisper===2,'a background rewrite with no exact engine does no device work');
  calls.server=0;calls.whisper=0;
  const E=mk({ok:true,lines:[{s:0,e:1,t:'x'}],engine:'exact'});const e1=await E.autoSubs({id:4});
  ok(e1.ok&&e1.engine==='exact'&&calls.whisper===0,'with the exact engine set up, no device model runs');
  console.log('RESULT '+pass+' passed '+fail+' failed');process.exit(fail?1:0);
})();
