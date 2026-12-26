'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {once}=require('node:events'),WS=require('ws');
const {startHost}=require('../scripts/coop/host.cjs'),{desktopSave,desktopStorage,listCoopSaves}=require('../scripts/coop/save.cjs');
const {COOP_PROTOCOL,SURVEY_POSTS}=require('../src/game/coopRoom.ts');
const delay=ms=>new Promise(r=>setTimeout(r,ms));
async function main(){
 const native=!!process.env.NATIVE_CP,dir=fs.mkdtempSync(path.join(os.tmpdir(),'coop-ping-')),clients=[];let h;
 const storage=desktopStorage(dir);const info=()=>listCoopSaves(storage);
 async function host(){
  const saveSession=desktopSave({dir,slot:2,mode:'resume'});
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
   ping:(extra={})=>c.send({type:'ping',seq:++c.actions,...extra}),
   state:()=>messages.filter(m=>m.type==='state').at(-1)
  };return c;
 }
 async function close(){for(const ws of clients.splice(0))ws.terminate();await h.close();h=null;}
 const err=async(c,reason,send)=>{const after=c.messages.length;send();await c.wait(m=>m.type==='error'&&m.reason===reason,after);};
 const state=(c,pred,after=0)=>c.wait(m=>m.type==='state'&&pred(m),after);
 try{
  const save=desktopSave({dir,slot:2,mode:'create'});assert(save.persist({foeHp:0,relayCompleted:true,survey:1}));save.close();const unchanged=info();
  const url=await host();let a=client(url),b=client(url);await a.join();await b.join();
  a.move(SURVEY_POSTS[0]);b.move(SURVEY_POSTS[1]);a.start();b.start();await delay(160);
  await err(a,'invalid ping intent',()=>a.ping({actor:1,x:80}));let i=b.messages.length;a.ping();
  const first=await state(b,m=>m.pings.length===1,i);assert.equal(first.pings[0].actor,0);assert.equal(first.pings[0].x,SURVEY_POSTS[0].x);
  assert.deepEqual((await a.wait(m=>m.type==='state'&&m.revision===first.revision)).pings,first.pings);
  i=a.messages.length;b.ping();const both=await state(a,m=>m.pings.length===2,i);assert.equal(both.pings[1].x,SURVEY_POSTS[1].x);
  a.move({...SURVEY_POSTS[0],x:-16});i=b.messages.length;
  const moved=await state(b,m=>m.players.some(p=>p.id===0&&p.x===-16),i);assert.equal(moved.pings[0].x,-15);
  i=b.messages.length;a.ping();await state(b,m=>m.pings.length===1&&m.pings[0].actor===1,i);
  await err(a,'ping cooling down',()=>a.ping());
  await delay(1050);a.ping();await state(b,m=>m.pings.length===2&&m.pings[0].x===-16);
  const oldToken=a.token;i=b.messages.length;a.ws.close();await state(b,m=>m.pings.length===0&&m.players.some(p=>p.id===0&&!p.connected),i);
  a=client(url,oldToken);await a.join();a.move(SURVEY_POSTS[0]);a.start();await delay(160);assert.equal(a.state().pings.length,0);
  assert.deepEqual(info(),unchanged);
  await close();const url2=await host();a=client(url2);b=client(url2);await a.join();await b.join();
  const restored=await state(a,m=>m.players.length===2);assert.equal(restored.pings.length,0);assert.equal(restored.survey.stage,1);assert.deepEqual(info(),unchanged);
  console.log('PASS '+(native?'packaged native AAR':'desktop')+' two-client shared owner marks, fixed place after moving, independent toggle and cooldown, strict forged intent rejection, disconnect/reconnect/restart ephemeral, exact unaffected V2 host save');
 }finally{if(h)await close();fs.rmSync(dir,{recursive:true,force:true});}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
