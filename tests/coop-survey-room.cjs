'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {once}=require('node:events'),WS=require('ws');
const {startHost}=require('../scripts/coop/host.cjs'),{desktopSave,desktopStorage,listCoopSaves}=require('../scripts/coop/save.cjs');
const {COOP_PROTOCOL,SURVEY_POSTS}=require('../src/game/coopRoom.ts');
const delay=ms=>new Promise(r=>setTimeout(r,ms));
async function main(){
 const native=!!process.env.NATIVE_CP,dir=fs.mkdtempSync(path.join(os.tmpdir(),'coop-survey-')),clients=[];let h;
 const storage=desktopStorage(dir);const info=()=>listCoopSaves(storage);
 async function host(slot,mode){
  const saveSession=desktopSave({dir,slot,mode});
  h=native?await require('../evidence/native-transport.cjs').nativeHost({code:'724851',trainingAi:false,saveSession}):startHost({port:0,code:'724851',trainingAi:false,saveSession,onSaveError:e=>{throw Error(e);}});
  if(!native)await once(h.server,'listening');return 'ws://127.0.0.1:'+h.server.address().port;
 }
 function client(url,token){
  const ws=new WS(url),messages=[];clients.push(ws);ws.on('message',raw=>messages.push(JSON.parse(raw.toString())));ws.on('error',()=>{});
  const c={ws,messages,seq:0,actions:0,timer:null,pos:null,
   wait:async (pred,after=0)=>{for(let i=0;i<1000;i++){const m=messages.slice(after).find(pred);if(m)return m;await delay(10);}throw Error('timeout '+JSON.stringify(messages.slice(-2)));},
   send:m=>{if(ws.readyState===WS.OPEN)ws.send(JSON.stringify(m));},
   pose:()=>{if(c.pos)c.send({type:'pose',seq:++c.seq,face:Math.PI,pace:0,menu:false,blocked:false,...c.pos});},
   move:(p,extra={})=>{c.pos={x:p.x,y:p.y,z:p.z,...extra};c.pose();},
   start:()=>{c.timer=setInterval(c.pose,100);ws.once('close',()=>clearInterval(c.timer));},
   join:async()=>{if(ws.readyState!==WS.OPEN)await once(ws,'open');c.send({type:'join',version:COOP_PROTOCOL,code:'724851',...(token?{token}:{})});const w=await c.wait(m=>m.type==='welcome');c.id=w.id;c.token=w.token;return w;},
   mark:(stage,extra={})=>c.send({type:'survey',seq:++c.actions,stage,...extra}),
   state:()=>messages.filter(m=>m.type==='state').at(-1)
  };return c;
 }
 async function pair(url){const a=client(url),b=client(url);await a.join();await b.join();a.start();b.start();await delay(150);return [a,b];}
 async function close(){for(const ws of clients.splice(0))ws.terminate();await h.close();h=null;}
 const err=async(c,reason,send)=>{const after=c.messages.length;send();await c.wait(m=>m.type==='error'&&m.reason===reason,after);};
 const state=(c,pred,after=0)=>c.wait(m=>m.type==='state'&&pred(m.survey,m),after);
 const post0=SURVEY_POSTS[0],post1=SURVEY_POSTS[1];
 try{
  // Lock before the relay, even if both clients are already at the first post.
  let url=await host(2,'create'),[a,b]=await pair(url);a.move(post0);b.move(post0);await delay(160);
  await err(a,'survey unavailable',()=>a.mark(0));assert.equal(info()[1].record.version,1);await close();
  // Prepare a real legacy V1 checkpoint through the same persistence API.
  // The earlier real-socket relay suite separately verifies this prerequisite.
  let legacy=desktopSave({dir,slot:1,mode:'create'});assert(legacy.persist({foeHp:0,relayCompleted:true}));legacy.close();
  url=await host(1,'resume');[a,b]=await pair(url);
  assert.deepEqual(a.state().survey,{unlocked:true,stage:0,ready:[false,false]});
  await err(a,'survey unavailable',()=>a.mark(0)); // no fresh pose/near post
  a.move(post0);b.move(post0,{y:post0.y+2});await delay(140);
  await err(b,'survey unavailable',()=>b.mark(0));
  b.move(post0,{pace:4});await delay(140);await err(b,'survey unavailable',()=>b.mark(0));
  b.move(post0,{blocked:true});await delay(140);await err(b,'survey unavailable',()=>b.mark(0));
  b.move(post0);await delay(140);
  await err(a,'invalid survey intent',()=>a.mark(0,{id:1}));
  await err(a,'survey unavailable',()=>a.mark(1));
  await err(b,'unknown message',()=>b.send({type:'save',slot:1,progress:{foeHp:0,relayCompleted:true,survey:2}}));
  let after=b.messages.length;a.mark(0);await state(b,s=>s.ready[0]&&!s.ready[1],after);
  await err(a,'survey already ready',()=>a.mark(0));
  a.move({...post0,x:post0.x+3});await state(b,s=>!s.ready[0],b.messages.length);
  assert.equal(info()[0].record.version,1);
  a.move(post0);await delay(140);a.mark(0);await state(b,s=>s.ready[0],b.messages.length);
  clearInterval(a.timer);await state(b,s=>!s.ready[0],b.messages.length);a.start();await delay(150);
  a.mark(0);await state(b,s=>s.ready[0],b.messages.length);a.move(post0,{menu:true});await state(b,s=>!s.ready[0],b.messages.length);
  a.move(post0);await delay(140);a.mark(0);await state(b,s=>s.ready[0],b.messages.length);
  const oldToken=a.token;a.ws.close();await state(b,(s,m)=>!s.ready[0]&&m.players.some(p=>p.id===0&&!p.connected),b.messages.length);
  a=client(url,oldToken);await a.join();a.move(post0);a.start();await delay(140);
  a.mark(0);await state(b,s=>s.ready[0],b.messages.length);
  after=a.messages.length;b.mark(0);const first=await state(a,s=>s.stage===1,after);
  assert.deepEqual(first.survey,{unlocked:true,stage:1,ready:[false,false]});
  assert.deepEqual((await b.wait(m=>m.type==='state'&&m.revision===first.revision)).survey,first.survey);
  const saved=info()[0].record;assert.equal(saved.version,2);assert.equal(saved.progress.survey,1);assert.equal(info()[1].record.progress.foeHp,6);
  await close();
  url=await host(1,'resume');[a,b]=await pair(url);
  assert.deepEqual(b.state().survey,{unlocked:true,stage:1,ready:[false,false]});
  a.move(post1);b.move(post1);await delay(140);
  await err(a,'survey unavailable',()=>a.mark(0));
  a.mark(1);await state(b,s=>s.ready[0],b.messages.length);after=a.messages.length;b.mark(1);
  const completed=await state(a,s=>s.stage===2,after);
  assert.deepEqual(completed.survey,{unlocked:true,stage:2,ready:[false,false]});
  assert.deepEqual((await b.wait(m=>m.type==='state'&&m.revision===completed.revision)).survey,completed.survey);
  assert.equal(info()[0].record.progress.survey,2);assert(info()[0].record.revision>saved.revision);const finalRevision=info()[0].record.revision;
  await err(a,'survey unavailable',()=>a.mark(1));assert.equal(info()[0].record.revision,finalRevision);
  await close();url=await host(1,'resume');[a,b]=await pair(url);
  assert.equal(a.state().survey.stage,2);assert.equal(b.state().enemy.hp,0);assert.equal(info()[0].record.revision,finalRevision);
  assert.equal(info()[1].record.version,1);assert.equal(info()[2].status,'empty');
  console.log('PASS '+(native?'packaged AAR':'desktop')+' two-client shared real western post survey: relay lock, fresh grounded position and owner intent, readiness release on moving/stale/menu/disconnect, actual shared revisions, V1→V2 save migration and stage resume, no direct guest overwrite or repeat reward');
 }finally{if(h)await close();fs.rmSync(dir,{recursive:true,force:true});}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
